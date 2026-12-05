// Portable deterministic simulation. No browser or engine imports.
export const CFG={"width":360,"height":400,"radius":14,"drift":7,"spawnEvery":0.65,"energyMax":100,"energyDrain":0.8,"capacity":8,"reserveCapacity":3,"attackMin":25,"attackMax":45,"hullDrain":1.6,"prices":[2,9,40,180],"fuel":[5,20,80,300],"dt":0.016666666666666666};
class Random {constructor(seed){this.state=seed>>>0;} next(){this.state=(Math.imul(this.state,1664525)+1013904223)>>>0;return this.state/4294967296;}}

function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}

function segmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;const t=d?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}

class LinePolicy {canMerge(items,all){const ids=new Set(items.map(x=>x.id));return items.slice(1).every((b,i)=>all.every(p=>ids.has(p.id)||segmentDistance(p,items[i],b)>p.r+2));}}

class FlingPolicy {canMerge(items){return items.some(a=>items.every(b=>a===b||distance(a,b)<=a.r+b.r+3));}}

class Session {
 constructor({seed=42,mode="line",config={}}={}){if(!["line","fling"].includes(mode))throw Error("Invalid mode");this.cfg={...CFG,...config};this.mode=mode;this.rng=new Random(seed);this.hazardRng=new Random(seed^0x9e3779b9);this.policy=mode==="line"?new LinePolicy():new FlingPolicy();this.items=[];this.cargo=Array(this.cfg.capacity).fill(null);this.reserve=Array(this.cfg.reserveCapacity).fill(null);this.energy=this.cfg.energyMax;this.hull=100;this.breach=0;this.time=0;this.nextSpawn=0;this.nextAttack=this.attackDelay();this.nextId=1;this.status="running";this.payout=0;this.reason="";this.listeners=new Set();this.processor=null;this.stats={merges:0,flings:0,nudges:0,repairs:0,expired:0};for(let i=0;i<12;i++)this.spawn(25+(i%4)*100,30+Math.floor(i/4)*75,["Fe","Cu","C"][i%3]);}
 subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 emit(type,data={}){for(const fn of this.listeners)fn({type,...data});}
 attackDelay(){return this.cfg.attackMin+this.hazardRng.next()*(this.cfg.attackMax-this.cfg.attackMin);}
 spawn(x,y,family){const r=this.cfg.radius;const item={id:this.nextId++,family:family??["Fe","Cu","C","C"][Math.floor(this.rng.next()*4)],tier:1,x:x??r+this.rng.next()*(this.cfg.width-2*r),y:y??-r,vx:0,vy:0,r,partner:null};this.items.push(item);return item;}
 get(id){return this.items.find(p=>p.id===id);}
 snapshot(){return {mode:this.mode,items:this.items.map(p=>({...p})),cargo:this.cargo.map(p=>p&&({...p})),reserve:this.reserve.map(p=>p&&({...p})),energy:this.energy,hull:this.hull,breach:this.breach,time:this.time,status:this.status,payout:this.payout,reason:this.reason,processor:this.processor&&({...this.processor}),value:this.cargo.reduce((s,p)=>s+(p?this.cfg.prices[p.tier-1]:0),0),stats:{...this.stats}};}
 result(ok,reason=""){if(!ok)this.emit("rejected",{reason});return {ok,reason};}
 matching(items){return items.length===3&&new Set(items.map(p=>p.id)).size===3&&items.every(p=>p.family===items[0].family&&p.tier===items[0].tier&&p.tier<this.cfg.prices.length&&p.family!=="Fuel");}
 preview(ids){const a=ids.map(id=>this.get(id));if(!a.length||a.some(p=>!p)||new Set(ids).size!==ids.length||a.some(p=>p.family!==a[0].family||p.tier!==a[0].tier)||a[0].tier===this.cfg.prices.length||a[0].family==="Fuel")return false;return this.policy.canMerge(a,this.items);}
 merge(ids,trigger="line"){if(this.status!=="running"||trigger!==this.mode||ids.length!==3)return this.result(false,"Unavailable");const a=ids.map(id=>this.get(id));if(a.some(p=>!p)||!this.matching(a)||!this.policy.canMerge(a,this.items))return this.result(false,"Blocked or incompatible merge");const last=a[2];this.items=this.items.filter(p=>!ids.includes(p.id));for(const p of this.items)if(ids.includes(p.partner))p.partner=null;const out=this.spawn(last.x,last.y,last.family);out.tier=last.tier+1;this.stats.merges++;this.emit("merged",{ids,item:{...out}});return this.result(true);}
 nudge(id){const p=this.get(id);if(this.status!=="running"||this.mode!=="line"||!p)return this.result(false,"Unavailable");const a=this.rng.next()*Math.PI*2;p.vx+=Math.cos(a)*95;p.vy+=Math.sin(a)*95;this.stats.nudges++;return this.result(true);}
 fling(id,dx,dy){const p=this.get(id);if(this.status!=="running"||this.mode!=="fling"||!p||!Number.isFinite(dx)||!Number.isFinite(dy))return this.result(false,"Unavailable");const d=Math.hypot(dx,dy);if(d<8)return this.result(false,"Swipe farther");const speed=Math.min(300,d*4);p.vx=dx/d*speed;p.vy=dy/d*speed;if(p.partner){const q=this.get(p.partner);if(q){q.vx=p.vx;q.vy=p.vy;}}this.stats.flings++;return this.result(true);}
 locate(id){const p=this.get(id);if(p)return {p,source:this.items,index:this.items.indexOf(p),field:true};for(const source of [this.cargo,this.reserve]){const index=source.findIndex(p=>p?.id===id);if(index>=0)return {p:source[index],source,index,field:false};}return null;}
 remove(loc){if(loc.field){loc.source.splice(loc.index,1);const q=this.get(loc.p.partner);if(q)q.partner=null;}else loc.source[loc.index]=null;loc.p.partner=null;}
 route(id,target,index){const loc=this.locate(id);if(this.status!=="running"||!loc)return this.result(false,"Item unavailable");const p=loc.p;const dest=target==="cargo"?this.cargo:target==="reserve"?this.reserve:null;let slot=index;if(dest){if(slot===undefined)slot=dest.findIndex(x=>!x);if(!Number.isInteger(slot)||slot<0||slot>=dest.length)return this.result(false,"Storage full");if(loc.source===dest&&loc.index===slot)return this.result(false,"Already stored");if(dest[slot]){if(target!=="cargo")return this.result(false,"Slot occupied");const old=dest[slot];this.remove(loc);this.returnToField(old);dest[slot]=p;}else{this.remove(loc);dest[slot]=p;}}
 else if(target==="reactor"&&(p.family==="C"||p.family==="Fuel")){this.remove(loc);this.energy=Math.min(this.cfg.energyMax,this.energy+(p.family==="Fuel"?45:this.cfg.fuel[p.tier-1]));}
 else if(target==="repair"&&p.family==="Fe"&&this.breach>0){this.remove(loc);this.breach=Math.max(0,this.breach-p.tier);this.hull=Math.min(100,this.hull+10*p.tier);this.stats.repairs++;}
 else if(target==="processor"&&(p.family==="C"||p.family==="Cu")&&p.tier===1){if(!this.processor){this.remove(loc);this.processor={family:p.family};}else if(this.processor.family!==p.family){this.remove(loc);this.processor=null;const out=this.spawn(this.cfg.width/2,this.cfg.height-35,"Fuel");out.tier=1;}else return this.result(false,"Needs the other ingredient");}
 else if(target==="field"&&!loc.field){this.remove(loc);this.returnToField(p);}
 else return this.result(false,"Incompatible destination");
 this.emit("routed",{item:{...p},target,index:slot});return this.result(true);}
 returnToField(p){Object.assign(p,{x:this.cfg.width/2,y:this.cfg.height-30,vx:0,vy:0,partner:null});this.items.push(p);}
 end(reason){if(this.status!=="running")return;this.status="ended";this.reason=reason;this.payout=this.snapshot().value;this.cargo.fill(null);this.emit("ended",{reason,payout:this.payout});}
 contacts(){const a=this.items;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const p=a[i],q=a[j];if(p.partner===q.id)continue;const d=distance(p,q);if(d>p.r+q.r)continue;const match=p.family===q.family&&p.tier===q.tier&&p.tier<this.cfg.prices.length&&p.family!=="Fuel";if(this.mode==="fling"&&match){const partner=this.get(p.partner??q.partner);if(partner&&partner.id!==p.id&&partner.id!==q.id&&(!p.partner||!q.partner)){const ids=p.partner?[p.id,partner.id,q.id]:[q.id,partner.id,p.id];if(this.merge(ids,"fling").ok)return;}else if(!p.partner&&!q.partner){p.partner=q.id;q.partner=p.id;const vx=(p.vx+q.vx)/2,vy=(p.vy+q.vy)/2;p.vx=q.vx=vx;p.vy=q.vy=vy;continue;}}
 const nx=d?(q.x-p.x)/d:1,ny=d?(q.y-p.y)/d:0,over=p.r+q.r-d;p.x-=nx*over/2;p.y-=ny*over/2;q.x+=nx*over/2;q.y+=ny*over/2;const rel=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;if(rel>0){p.vx-=rel*nx*.65;p.vy-=rel*ny*.65;q.vx+=rel*nx*.65;q.vy+=rel*ny*.65;}}}
 tick(){if(this.status!=="running")return;const dt=this.cfg.dt;this.time+=dt;this.energy=Math.max(0,this.energy-this.cfg.energyDrain*dt);if(this.time>=this.nextAttack){this.breach+=2;this.hull=Math.max(0,this.hull-8);this.nextAttack=this.time+this.attackDelay();this.emit("attack",{breach:this.breach});}this.hull=Math.max(0,this.hull-this.breach*this.cfg.hullDrain*dt);if(this.energy<=0||this.hull<=0){this.end(this.energy<=0?"Reactor depleted":"Hull lost");return;}if(this.time>=this.nextSpawn){this.spawn();this.nextSpawn=this.time+this.cfg.spawnEvery;}
 const decay=Math.exp(-2.3*dt);for(const p of this.items){p.x+=p.vx*dt;p.y+=(p.vy+this.cfg.drift)*dt;p.vx*=decay;p.vy*=decay;if(p.x<p.r||p.x>this.cfg.width-p.r){p.x=Math.max(p.r,Math.min(this.cfg.width-p.r,p.x));p.vx*=-.5;}if(p.y<-p.r){p.y=-p.r;p.vy=Math.abs(p.vy)*.5;}}
 this.contacts();for(const p of [...this.items])if(p.y>this.cfg.height+p.r){const loc=this.locate(p.id);if(loc){this.remove(loc);this.stats.expired++;}}}
}

function createSession(options){return new Session(options);}
export {createSession};
