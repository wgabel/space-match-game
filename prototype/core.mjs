// Portable deterministic simulation. No browser or engine imports.
import {createLegacyCatalog} from './legacy-catalog.mjs';
export const CFG={"recipeMode":"legacy","width":360,"height":392,"intakeHeight":56,"dropAnimation":0.35,"chuteWidth":64,"quotaFamily":"Fe","quotaTier":1,"quotaCount":3,"quotaWrongLimit":3,"quotaWrongFine":3,"quotaMissingFine":5,"radius":14,"drift":11,"spawnEvery":1.5,"initialCount":9,"maxFieldItems":22,"flingMaxSpeed":520,"flingStrength":6,"massDependentLaunch":true,"partialLifetime":0,"expiryScatterSpeed":55,"flingDamping":1.2,"shotMinSpeed":25,"minPull":8,"lineDamping":2.3,"motionSubsteps":2,"materialMass":{"Fe":1.3,"Cu":1,"C":0.7,"Fuel":1},"tierMassScale":[1,1.2,1.4,1.6],"mergeRetention":0.5,"completedMergeRetention":0.2,"completedMergeMaxSpeed":45,"restitution":0.3,"scatterRetention":0.7,"energyMax":100,"energyDrain":0.8,"capacity":8,"reserveCapacity":3,"attackMin":25,"attackMax":45,"hullDrain":1.6,"prices":[2,9,40,180],"fuel":[5,20,80,300],"dt":0.016666666666666666};
// Profiles tune the same simulation; they are not separate game implementations.
// Provisional metal-floor motion parameters in logical units and seconds.
// Profiles affect movement only; catalog masses, identities and recipes stay unchanged.
const SURFACE_PROFILES=Object.freeze({
 ore:Object.freeze({hop:1.05,retention:.77,friction:125,contact:.055}),
 crystal:Object.freeze({hop:.8,retention:.72,friction:145,contact:.06}),
 plate:Object.freeze({hop:.28,retention:.88,friction:100,contact:.065}),
 cell:Object.freeze({hop:.45,retention:.9,friction:75,contact:.045}),
 compound:Object.freeze({hop:.75,retention:.72,friction:155,contact:.065})
});
function surfaceProfile(p){
 if(p.units>1)return SURFACE_PROFILES.compound;
 if(p.family==='Fuel')return SURFACE_PROFILES.cell;
 if(p.family==='Steel'||(p.tier>=2&&['Fe','Cu'].includes(p.family)))return SURFACE_PROFILES.plate;
 if(p.family==='C')return SURFACE_PROFILES.crystal;
 return SURFACE_PROFILES.ore;
}
function clearSurfaceMotion(p){
 delete p.surfaceHeight;delete p.surfaceHopAge;delete p.surfaceHopDuration;delete p.surfaceHopPeak;delete p.surfaceContact;
}
const LEVELS=Object.freeze({
 1:Object.freeze({name:"Training",finiteDropBudget:24,initialCount:3,maxFieldItems:8,spawnEvery:5,attackMin:80,attackMax:110,energyDrain:.35}),
 2:Object.freeze({name:"Standard",finiteDropBudget:40,initialCount:6,maxFieldItems:14,spawnEvery:3,attackMin:45,attackMax:65,energyDrain:.55}),
 3:Object.freeze({name:"Busy",finiteDropBudget:80,initialCount:9,maxFieldItems:22,spawnEvery:1.5,attackMin:25,attackMax:45,energyDrain:.8})
});
class Random {constructor(seed){this.state=seed>>>0;} next(){this.state=(Math.imul(this.state,1664525)+1013904223)>>>0;return this.state/4294967296;}}

function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}

function segmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;const t=d?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}

// Convex, normalized mineral outlines. The adapter draws these same vertices.
const ROCK_SHAPES={
 Rock:[[-1,-.38],[-.7,-.85],[-.2,-1],[.48,-.9],[1,-.35],[.9,.55],[.45,1],[-.45,.9],[-1,.4]],
 Fe:[[-1,-.55],[-.65,-1],[.65,-1],[1,-.55],[1,.6],[.55,1],[-.65,1],[-1,.5]],
 Cu:[[-1,-.2],[-.52,-.9],[.16,-1],[.9,-.6],[1,.18],[.48,1],[-.48,.88],[-.89,.48]],
 C:[[-1,.15],[-.55,-.5],[.55,-1],[1,-.25],[0,1]],
 Fuel:[[-.65,-1],[.65,-1],[1,-.55],[1,.55],[.65,1],[-.65,1],[-1,.55],[-1,-.55]],
 Steel:[[-1,-.65],[-.65,-1],[.75,-1],[1,-.65],[1,.65],[.75,1],[-.65,1],[-1,.65]],
 Fe2:[[-1,-.65],[-.75,-1],[.75,-1],[1,-.65],[1,1],[-1,1]],
 Cu2:[[-1,-.65],[-.65,-1],[.65,-1],[1,-.65],[1,.65],[.65,1],[-.65,1],[-1,.65]],
 C2:[[-.5,-1],[.5,-1],[1,-.5],[1,.5],[.5,1],[-.5,1],[-1,.5],[-1,-.5]],
 Engine:[[-1,-.5],[-.55,-.8],[.65,-.8],[1,-.45],[1,.45],[.65,.8],[-.55,.8],[-1,.5]],
 Engine2:[[-1,-.5],[-.55,-.8],[.65,-.8],[1,-.45],[1,.45],[.65,.8],[-.55,.8],[-1,.5]]
};
function rockPieces(item){
 const parts=item.parts??Array.from({length:item.units===2?2:1},()=>item);
 const shapes=parts.map(p=>ROCK_SHAPES[p.shape??p.family]??ROCK_SHAPES.Fe);
 // Each original member contributes its own outline; order matches rendering.
 if(item.restorationTarget&&shapes.length===2)return [shapes[0],shapes[1].map(([x,y])=>[x*.3+.5,y*.3-.25])];
 return shapes.length===2?shapes.map((shape,i)=>shape.map(([x,y])=>[x*.75+(i===0?-.25:.25),y*.75+(i===0?-.25:.25)])):shapes;
}
function worldPieces(item){return rockPieces(item).map(poly=>poly.map(([x,y])=>({x:item.x+x*item.r,y:item.y+y*item.r})));}
function polygonContains(poly,p){
 let sign=0;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);if(Math.abs(cross)<1e-8)continue;const s=Math.sign(cross);if(sign&&sign!==s)return false;sign=s;}
 return true;
}
function rockHit(item,x,y,padding=0){const p={x,y};return worldPieces(item).some(poly=>polygonContains(poly,p)||poly.some((a,i)=>segmentDistance(p,a,poly[(i+1)%poly.length])<=padding));}
function segmentsCross(a,b,c,d){
 const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 return Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))<=Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))&&
 Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))<=Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))&&
 cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
}
function rockBlocks(item,a,b){return worldPieces(item).some(poly=>polygonContains(poly,a)||polygonContains(poly,b)||poly.some((p,i)=>{
 const q=poly[(i+1)%poly.length];return segmentsCross(a,b,p,q)||Math.min(segmentDistance(p,a,b),segmentDistance(q,a,b),segmentDistance(a,p,q),segmentDistance(b,p,q))<=2;
}));}
// Separating-axis theorem: only actual polygon overlap/contact counts.
function polygonContact(a,b,dx,dy){
 let result=null;
 for(const poly of [a,b])for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],ex=q.x-p.x,ey=q.y-p.y,len=Math.hypot(ex,ey);
  if(!len)continue;
  let nx=-ey/len,ny=ex/len;
  const project=points=>{let lo=Infinity,hi=-Infinity;for(const v of points){const n=v.x*nx+v.y*ny;lo=Math.min(lo,n);hi=Math.max(hi,n);}return [lo,hi];};
  const [alo,ahi]=project(a),[blo,bhi]=project(b);
  if(ahi<blo-1e-8||bhi<alo-1e-8)return null;
  const forward=ahi-blo,backward=bhi-alo;
  if(backward<forward||(Math.abs(backward-forward)<1e-8&&dx*nx+dy*ny<0)){nx=-nx;ny=-ny;}
  const over=Math.max(0,Math.min(forward,backward));
  if(!result||over<result.over)result={nx,ny,over};
 }
 return result;
}
function rockContact(a,b){
 if(Math.abs(a.x-b.x)>a.r+b.r||Math.abs(a.y-b.y)>a.r+b.r)return null;
 let result=null;
 for(const p of worldPieces(a))for(const q of worldPieces(b)){
  const hit=polygonContact(p,q,b.x-a.x,b.y-a.y);
  if(hit&&(!result||hit.over>result.over))result=hit;
 }
 return result;
}
class LinePolicy {canMerge(items,all){const ids=new Set(items.map(x=>x.id));return items.slice(1).every((b,i)=>all.every(p=>ids.has(p.id)||!rockBlocks(p,items[i],b)));}}

// Gravity-only tuning: keep older interaction experiments unchanged.
const GRAVITY_CFG=Object.freeze({radius:7,initialCount:54,maxFieldItems:60,gravityRadius:60,gravitySlots:2,gravityCapacity:9,gravityDuration:.8,gravityRecharge:1.5});
class Session {
 constructor({seed=42,mode="line",level=1,config={}}={}){if(!["line","fling","gravity"].includes(mode))throw Error("Invalid mode");if(!Object.hasOwn(LEVELS,level))throw Error("Invalid level");this.cfg={...CFG,...LEVELS[level],...(mode==="gravity"?{...GRAVITY_CFG,recipeMode:"direct",spawnEvery:[.65,.4,.25][Number(level)-1]}:{}),dropBudget:config.finiteIntake?LEVELS[level].finiteDropBudget:null,centerIntakeRadius:42,...config};if(this.cfg.dropBudget!==null&&(!Number.isSafeInteger(this.cfg.dropBudget)||this.cfg.dropBudget<0))throw Error("Invalid drop budget");if(mode==="gravity"){this.cfg.recipeMode="direct";for(const k of ["gravitySlots","gravityCapacity"])if(!Number.isInteger(this.cfg[k])||this.cfg[k]<1||this.cfg[k]>60)throw Error("Invalid "+k);for(const k of ["gravityRadius","gravityDuration","gravityRecharge"])if(!Number.isFinite(this.cfg[k])||this.cfg[k]<=0)throw Error("Invalid "+k);}if(!["legacy","mixed","direct","salvage"].includes(this.cfg.recipeMode))throw Error("Invalid recipe mode");if(this.cfg.recipeMode==="salvage"&&mode!=="fling")throw Error("Salvage requires fling mode");if(this.cfg.centerDrop){if(mode!=="fling")throw Error("Center drop requires fling");this.cfg.drift=0;}if(this.cfg.surfaceMotion===undefined)this.cfg.surfaceMotion="sliding";if(!["sliding","rugged"].includes(this.cfg.surfaceMotion)||(this.cfg.surfaceMotion==="rugged"&&!this.cfg.centerDrop))throw Error("Invalid surface motion");if(this.cfg.roughIntake&&!this.cfg.centerDrop)throw Error("Rough intake requires center drop");if(this.cfg.physicalCapacity&&!this.cfg.centerDrop)throw Error("Physical capacity requires center drop");if(this.cfg.physicalCapacity&&(!Number.isFinite(this.cfg.centerIntakeRadius)||this.cfg.centerIntakeRadius<=0))throw Error("Invalid center intake radius");this.catalog=createLegacyCatalog(this.cfg);if(!Number.isFinite(this.cfg.partialLifetime)||this.cfg.partialLifetime<0)throw Error("Invalid partial lifetime");this.level=Number(level);this.mode=mode;this.seed=seed;this.rng=new Random(seed);this.hazardRng=new Random(seed^0x9e3779b9);this.linePolicy=new LinePolicy();this.items=[];this.cargo=Array(this.cfg.capacity).fill(null);this.reserve=Array(this.cfg.reserveCapacity).fill(null);this.energy=this.cfg.energyMax;this.hull=100;this.breach=0;this.time=0;this.tickIndex=0;this.nextSpawn=this.cfg.spawnEvery;this.intakePlacementBlocked=false;this.nextAttack=this.attackDelay();this.nextId=1;this.nextMemberId=1;this.status="running";this.payout=0;this.grossSale=0;this.penalty=0;this.quota={family:this.cfg.quotaFamily,tier:this.cfg.quotaTier,required:this.cfg.quotaCount,delivered:0,wrong:0,wrongLimit:this.cfg.quotaWrongLimit};this.reason="";this.listeners=new Set();this.processor=null;this.stats={merges:0,flings:0,nudges:0,repairs:0,expired:0,destroyed:0,failedContacts:0,scattered:0};this.gravityPoints=[];this.gravityReady=Array(mode==="gravity"?this.cfg.gravitySlots:0).fill(0);this.nextGravityId=1;this.gravityStats={placed:0,batches:0,captured:0,recipes:0,bestBatch:0,blocked:0};this.metrics={drops:0,blockedDrops:0,blockedMerges:0,processorFuel:0,energyRestored:0,energyWasted:0,reactorInputs:{},recipeOutputs:{},peakBodies:this.cfg.initialCount,peakCargo:0,attacks:0};for(let i=0;i<this.cfg.initialCount;i++){if(mode==="gravity"){const cols=9,rows=Math.ceil(this.cfg.initialCount/cols);this.spawn(20+(i%cols)*(this.cfg.width-40)/(cols-1),65+Math.floor(i/cols)*Math.min(42,(this.cfg.height-90)/Math.max(1,rows-1)));}else if(this.cfg.centerDrop)this.dropOre(["Fe","Cu","C"][i%3]);else this.spawn(55+(i%3)*120,45+Math.floor(i/3)*85,["Fe","Cu","C"][(i+Math.floor(i/3))%3]);}if(this.cfg.recipeMode==="salvage"&&this.cfg.initialCount>0){this.spawn(180,275,"Engine");this.spawn(70,270,"Fe",2);this.spawn(290,270,"Cu",2);this.metrics.peakBodies=this.items.length;}}
 subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 emit(type,data={}){for(const fn of this.listeners)fn({type,...data});}
 attackDelay(){return this.cfg.attackMin+this.hazardRng.next()*(this.cfg.attackMax-this.cfg.attackMin);}
 // Instance identity is independent of the physical body ID used by commands.
 #newMember(definitionId){return Object.freeze({id:this.nextMemberId++,definitionId});}
 // Shared immutable geometry/presentation projection from original definitions.
 bodyForm(members){
  const defs=members.map(m=>this.catalog.definition(m.definitionId));
  const parts=Object.freeze(defs.map(d=>Object.freeze({family:d.family,tier:d.tier,shape:d.shape,name:d.name})));
  return {family:parts[0].family,tier:parts[0].tier,name:parts.map(p=>p.name).join(" + "),parts,units:parts.length,launchable:defs.every(d=>d.launchable),restorationTarget:defs.some(d=>d.target===true),r:this.cfg.radius*(defs[0].launchable===false?1.5:parts.length===2?1.22:1)};
 }
 spawn(x,y,family,tier=1,units=1){
  family=family??["Fe","Cu","C","C"][Math.floor(this.rng.next()*4)];
  return this.#spawnDefinition(x,y,this.catalog.form(family,tier),units);
 }
 #spawnDefinition(x,y,definition,units=1){
  if((units!==1&&units!==2)||(definition.family==="Rock"&&units!==1))throw Error("Invalid body member count");
  const radius=this.cfg.radius;
  const members=Object.freeze(Array.from({length:units},()=>this.#newMember(definition.id)));
  const item={id:this.nextId++,...this.bodyForm(members),x:x??radius+this.rng.next()*(this.cfg.width-2*radius),y:y??this.cfg.intakeHeight/2,vx:0,vy:0,members,shotActive:false};
  if(definition.family==="Rock"){item.hitsRemaining=2;item.contents=this.catalog.oreContents(definition.id);}
  this.items.push(item);return item;
 }
 // Drop from above the 2D plane onto an unoccupied position inside the visible intake.
 intakeCountFull(){return !this.cfg.physicalCapacity&&this.items.length>=this.cfg.maxFieldItems;}
 dropOre(family){
  if(this.intakeCountFull())return false;
  if(this.cfg.centerDrop){
   // Find a free landing spot outward from the central intake. Never
   // force overlap, delete ore, or introduce continuous field motion.
   family=family??["Fe","Cu","C","C"][Math.floor(this.rng.next()*4)];
   const cx=this.cfg.width/2,cy=this.cfg.height/2;
   const dropFamily=this.cfg.roughIntake?"Rock":family;
   const template=this.bodyForm([{definitionId:this.catalog.form(dropFamily,1).id}]);
   let landing=null;
   if(this.cfg.physicalCapacity){
    // The intake is a small central landing region, not the whole field.
    // Candidate centers remain within its visible logical radius.
    const radius=this.cfg.centerIntakeRadius,step=template.r/3;
    const valid=(x,y)=>this.fits({...template,x,y},this.items);
    if(valid(cx,cy))landing={x:cx,y:cy};
    for(let dist=step;!landing&&dist<=radius;dist+=step){
     const n=Math.max(8,Math.ceil(2*Math.PI*dist/step));
     for(let i=0;i<n;i++){const a=i*2*Math.PI/n+dist*.03,x=cx+Math.cos(a)*dist,y=cy+Math.sin(a)*dist;if(valid(x,y)){landing={x,y};break;}}
    }
    if(!landing&&radius%step!==0){
     const n=Math.ceil(2*Math.PI*radius/step);
     for(let i=0;i<n;i++){const a=i*2*Math.PI/n,x=cx+Math.cos(a)*radius,y=cy+Math.sin(a)*radius;if(valid(x,y)){landing={x,y};break;}}
    }
   }else search:for(let ring=0;ring<=5;ring++){
    const n=ring===0?1:Math.max(8,ring*8);
    for(let i=0;i<n;i++){
     const a=i*2*Math.PI/n+ring*.61,dist=ring*(2*template.r+5),x=cx+Math.cos(a)*dist,y=cy+Math.sin(a)*dist;
     if(!this.fits({...template,x,y},this.items)||this.items.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+template.r+3))continue;
     landing={x,y};break search;
    }
   }
   if(!landing)return false;
   const {x,y}=landing;
   const item=this.cfg.roughIntake?this.#spawnDefinition(x,y,this.catalog.oreFor(family,family!=="C"&&this.rng.next()<.3)):this.spawn(x,y,dropFamily);
   item.droppedAt=this.time;this.emit("dropped",{item:{...item}});return true;
  }
  const r=this.cfg.radius,y=this.cfg.intakeHeight/2;
  const lanes=Math.floor(this.cfg.width/(2*r+8));
  const offset=Math.floor(this.rng.next()*lanes);
  for(let i=0;i<lanes;i++){
   const x=( (offset+i)%lanes+.5)*this.cfg.width/lanes;
   if(this.items.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+r+4))continue;
   const item=this.spawn(x,y);item.droppedAt=this.time;this.emit("dropped",{item:{...item}});return true;
  }
  return false;
 }
 // Rock contents are fixed at successful arrival. Breaking never rerolls.
 strikeRock(id){
  const rock=this.get(id);
  if(this.status!=="running"||!rock||rock.family!=="Rock")return this.result(false,"No extractable rock");
  if(rock.hitsRemaining>1){rock.hitsRemaining--;this.emit("rockCracked",{item:{...rock}});return this.result(true);}
  const others=this.items.filter(p=>p!==rock),placements=[];
  // Plan every output before consuming the rock. Intake cap is a throttle,
  // not a reason to lose resources already present in the field.
  for(const [i,family] of rock.contents.entries()){
   const template=this.bodyForm([{definitionId:this.catalog.form(family,1).id}]);
   const angle=(rock.id%16)*Math.PI/8+i*Math.PI;
   const point={x:rock.x+Math.cos(angle)*this.cfg.radius*.9,y:rock.y+Math.sin(angle)*this.cfg.radius*.9};
   const candidate=this.openPlacement(template,point,[...others,...placements.map(p=>p.body)],angle);
   if(!candidate){this.emit("rockBlocked",{item:{...rock}});return this.result(false,"No space to extract");}
   placements.push({family,body:candidate,angle});
  }
  this.remove(this.locate(id));
  const outputs=placements.map(({family,body,angle})=>{
   const p=this.spawn(body.x,body.y,family);
   p.vx=Math.cos(angle)*42;p.vy=Math.sin(angle)*42;
   return p.id;
  });
  this.emit("rockBroken",{item:{...rock},outputs});return this.result(true);
 }
 get(id){return this.items.find(p=>p.id===id);}
 definitionFor(p){return this.catalog.definition(p.members[0].definitionId);}
 cargoBin(){return this.cfg.centerDrop?{width:240,height:76,left:this.cfg.width/2-56,right:this.cfg.width/2+56,open:this.cargo.some(p=>!p)}:null;}
 sideChutes(){const half=Math.min(48,this.cfg.height*.2),mid=this.cfg.height/2;return this.cfg.centerDrop?[{target:"reactor",side:"left",start:mid-half,end:mid+half,open:true},{target:"repair",side:"right",start:mid-half,end:mid+half,open:this.breach>0}]:[];}
 // The supply budget counts successful scheduled arrivals AFTER setup,
 // not placement attempts, extracted minerals, or direct test fixtures.
 intakeState(){
  const budget=this.cfg.dropBudget,dropsLeft=budget===null?null:Math.max(0,budget-this.metrics.drops);
  const state=this.status!=="running"?"stopped":dropsLeft===0?"exhausted":this.intakeCountFull()?"full":this.intakePlacementBlocked?"blocked":"ready";
  return {height:this.cfg.intakeHeight,animation:this.cfg.dropAnimation,interval:this.cfg.spawnEvery,capacity:this.cfg.physicalCapacity?null:this.cfg.maxFieldItems,radius:this.cfg.centerIntakeRadius,remaining:state==="exhausted"||state==="stopped"?0:Math.max(0,this.nextSpawn-this.time),budget,dropsLeft,state};
 }
 advanceIntake(){
  if(this.status!=="running"||(this.cfg.dropBudget!==null&&this.metrics.drops>=this.cfg.dropBudget)||this.time<this.nextSpawn)return;
  if(this.dropOre()){this.metrics.drops++;this.intakePlacementBlocked=false;}
  else{this.metrics.blockedDrops++;this.intakePlacementBlocked=!this.intakeCountFull();this.emit('intakeBlocked',{x:this.cfg.width/2,y:this.cfg.height/2});}
  this.nextSpawn=this.time+this.cfg.spawnEvery;
 }
 snapshot(){return {cargoBin:this.cargoBin(),sideChutes:this.sideChutes(),centerDrop:!!this.cfg.centerDrop,gravity:this.mode==="gravity"?{radius:this.cfg.gravityRadius,capacity:this.cfg.gravityCapacity,slots:this.gravityReady.map((ready,i)=>this.gravityPoints.some(p=>p.slot===i)?"active":Math.max(0,(ready-this.tickIndex)*this.cfg.dt)),points:this.gravityPoints.map(p=>({id:p.id,x:p.x,y:p.y,count:p.ids.length,progress:Math.min(1,(this.tickIndex-p.start)/(p.end-p.start)),blocked:p.blocked}))}:null,mode:this.mode,recipeMode:this.cfg.recipeMode,level:this.level,levelName:LEVELS[this.level].name,intake:this.intakeState(),items:this.items.map(p=>({...p,stability:p.expiresAtTick===undefined?null:Math.max(0,(p.expiresAtTick-this.tickIndex)/(p.expiresAtTick-p.createdAtTick))})),cargo:this.cargo.map(p=>p&&({...p,cargoPose:p.cargoPose?{...p.cargoPose}:undefined})),reserve:this.reserve.map(p=>p&&({...p})),energy:this.energy,hull:this.hull,breach:this.breach,time:this.time,tickIndex:this.tickIndex,partialLifetime:this.mode==="fling"?this.cfg.partialLifetime:0,status:this.status,payout:this.payout,grossSale:this.grossSale,penalty:this.penalty,quota:{...this.quota,name:this.catalog.form(this.quota.family,this.quota.tier).name,open:this.quota.delivered<this.quota.required,left:(this.cfg.width-this.cfg.chuteWidth)/2,right:(this.cfg.width+this.cfg.chuteWidth)/2,pendingFine:this.quota.wrong*this.cfg.quotaWrongFine},reason:this.reason,processor:this.processor&&({...this.processor}),value:this.cargo.reduce((s,p)=>s+(p?this.definitionFor(p).value:0),0),stats:{...this.stats}};}
 // On-demand detached diagnostic; never modifies the run or consumes RNG.
 playtestReport(){
  const s=this.snapshot(),round=x=>Math.round(x*100)/100,m=this.metrics;
  const inputs=Object.entries(m.reactorInputs).map(([id,count])=>{const d=this.catalog.definition(Number(id));return {item:d.name,count};});
  const outputs=Object.entries(m.recipeOutputs).map(([id,count])=>({recipeId:Number(id),product:this.catalog.recipeGuide.find(r=>r.id===Number(id)).outputs.map(o=>o.name).join(' + '),count}));
  return {version:1,seed:this.seed,centerDrop:!!this.cfg.centerDrop,mode:this.mode,recipeMode:this.cfg.recipeMode,level:s.level,partialLifetime:s.partialLifetime,
   seconds:round(s.time),status:s.status,reason:s.reason||null,energy:round(s.energy),hull:round(s.hull),breach:s.breach,
   quota:{required:s.quota.required,delivered:s.quota.delivered,wrong:s.quota.wrong},
   intake:{drops:m.drops,blockedDrops:m.blockedDrops,peakBodies:m.peakBodies,budget:s.intake.budget,dropsLeft:s.intake.dropsLeft,state:s.intake.state},
   crafting:{recipes:outputs,processorFuel:m.processorFuel,blockedMerges:m.blockedMerges},
   fuel:{inputs,restored:round(m.energyRestored),wasted:round(m.energyWasted)},
   cargo:{occupied:s.cargo.filter(Boolean).length,peak:m.peakCargo,value:s.value},
   attacks:m.attacks,actions:{...s.stats},gravity:this.mode==="gravity"?{...this.gravityStats}:null,
   settlement:s.status==="ended"?{gross:s.grossSale,fines:s.penalty,net:s.payout}:null};
 }
 result(ok,reason=""){if(!ok)this.emit("rejected",{reason});return {ok,reason};}
 // Line preview and commit use the same ranked resolver as physical contacts.
 linePlan(ids){
  if(this.status!=="running"||this.mode!=="line"||!ids.length||ids.length>3||new Set(ids).size!==ids.length)return null;
  const a=ids.map(id=>this.get(id));
  if(a.some(p=>!p||!p.launchable||p.members.length!==1)||!this.linePolicy.canMerge(a,this.items))return null;
  return this.catalog.resolveGroups(a);
 }
 preview(ids){
  const plan=this.linePlan(ids);
  return !!plan&&(ids.length===3?plan.kind==="complete":plan.kind==="partial");
 }
 // Candidate geometry is checked before consuming input or allocating IDs.
 fits(body,others){
  const {x,y,r}=body;
  return x>=r&&x<=this.cfg.width-r&&y>=r&&y<=this.cfg.height-r&&!others.some(o=>rockContact(body,o));
 }
 *placementCandidates(template,position,angle=0){
  const {r}=template;
  const at=(x,y)=>({...template,x:Math.max(r,Math.min(this.cfg.width-r,x)),y:Math.max(r,Math.min(this.cfg.height-r,y))});
  yield at(position.x,position.y);
  for(let ring=1;ring<=3;ring++)for(let step=0;step<16;step++){
   const a=angle+(step===0?0:Math.ceil(step/2)*(step%2?1:-1)*Math.PI/8);
   const distance=ring*(2*this.cfg.radius+2);
   yield at(position.x+Math.cos(a)*distance,position.y+Math.sin(a)*distance);
  }
 }
 openPlacement(template,position,others,angle=0){
  for(const candidate of this.placementCandidates(template,position,angle))if(this.fits(candidate,others))return candidate;
  return null;
 }
 // Live P5b supports one output and at most one original leftover. The
 // general resolver can describe more; the live adapter must not drop extras.
 completePlacement(plan,position,others,members,angle=0){
  if(plan.kind!=="complete"||plan.outputs.length!==1||plan.leftovers.length>1)throw Error("Unsupported live recipe plan");
  const def=this.catalog.definition(plan.outputs[0]);
  const output=this.bodyForm([{definitionId:def.id}]);
  const leftover=members.find(m=>plan.leftovers.includes(m.id));
  if(plan.leftovers.length&&!leftover)throw Error("Missing original leftover");
  for(const product of this.placementCandidates(output,position,angle)){
   if(!this.fits(product,others))continue;
   if(!leftover)return {product};
   const remainder=this.openPlacement(this.bodyForm([leftover]),product,[...others,product],angle);
   if(remainder)return {product,remainder,leftover};
  }
  return null;
 }
 // Both interaction modes commit the output definition selected by the resolver.
 refine(ids,position,definitionId,velocity={vx:0,vy:0},recipeId){
  const def=this.catalog.definition(definitionId);
  const out=this.spawn(position.x,position.y,def.family,def.tier);
  Object.assign(out,{vx:velocity.vx,vy:velocity.vy,shotActive:!!velocity.shotActive});
  this.stats.merges++;this.metrics.recipeOutputs[recipeId]=(this.metrics.recipeOutputs[recipeId]??0)+1;this.emit("merged",{ids,recipeId,item:{...out}});return out;
 }
 merge(ids){
  if(ids.length!==3)return this.result(false,"Unavailable");
  const plan=this.linePlan(ids);
  if(plan?.kind!=="complete")return this.result(false,"Blocked or incompatible merge");
  const a=ids.map(id=>this.get(id)),others=this.items.filter(p=>!ids.includes(p.id));
  const placement=this.completePlacement(plan,a[2],others,a.flatMap(p=>p.members));
  if(!placement){this.metrics.blockedMerges++;return this.result(false,"No space for recipe output");}
  this.items=others;this.refine(ids,placement.product,plan.outputs[0],undefined,plan.recipeId);
  return this.result(true);
 }
 // A partial merge is one physical body representing two unrefined units.
 // Merge impacts dissipate momentum; drift is independent of shot velocity.
 join(p,q,plan){
  const target=p.restorationTarget?p:q.restorationTarget?q:null;
  if(target)return this.restoreTarget(target,target===p?q:p,plan);
  const carrier=p.shotActive!==q.shotActive?(p.shotActive?p:q):Math.hypot(p.vx,p.vy)>=Math.hypot(q.vx,q.vy)?p:q;
  const other=carrier===p?q:p;
  const mp=this.bodyMass(p),mq=this.bodyMass(q),sum=mp+mq;
  const members=[...p.members,...q.members].sort((a,b)=>a.id-b.id);
  const partial=plan.kind==="partial";
  const retention=partial?this.cfg.mergeRetention:this.cfg.completedMergeRetention;
  let vx=(p.vx*mp+q.vx*mq)/sum*retention;
  let vy=(p.vy*mp+q.vy*mq)/sum*retention;
  const speed=Math.hypot(vx,vy);
  if(!partial&&speed>this.cfg.completedMergeMaxSpeed){const factor=this.cfg.completedMergeMaxSpeed/speed;vx*=factor;vy*=factor;}
  // Partial chains remain possible; a completed product cannot start
  // another merge or failed-contact breakup without a new player shot.
  const velocity={vx,vy,shotActive:partial&&Math.hypot(vx,vy)>=this.cfg.shotMinSpeed};
  const position={x:(p.x+q.x)/2,y:(p.y+q.y)/2};
  const others=this.items.filter(a=>a!==p&&a!==q);
  const angle=Math.atan2(other.y-carrier.y,other.x-carrier.x);
  if(partial){
   const placed=this.openPlacement(this.bodyForm(members),position,others,angle);
   if(!placed)return false;
   this.items=this.items.filter(a=>a.id!==other.id);
   Object.assign(carrier,placed,velocity,{members:Object.freeze(members)});clearSurfaceMotion(carrier);
   if(this.cfg.partialLifetime>0){
    carrier.createdAtTick=this.tickIndex;
    carrier.expiresAtTick=this.tickIndex+Math.ceil(this.cfg.partialLifetime/this.cfg.dt);
   }
   this.emit("joined",{ids:[p.id,q.id],item:{...carrier}});return true;
  }
  // Prefer the legacy contact midpoint (carrier center for pair + pair).
  // Commit only after product and original remainder both fit.
  const placement=this.completePlacement(plan,plan.leftovers.length?carrier:position,others,members,angle);
  if(!placement)return false;
  this.items=others;
  if(placement.leftover){
   Object.assign(other,placement.remainder,{members:Object.freeze([placement.leftover]),shotActive:false,vx:0,vy:0});
   this.clearStability(other);this.items.push(other);
  }
  this.refine([p.id,q.id],placement.product,plan.outputs[0],velocity,plan.recipeId);
  return true;
 }
 // Target recipes retain the physical target ID and never inherit shot velocity.
 restoreTarget(target,other,plan){
  const others=this.items.filter(p=>p!==target&&p!==other);
  const old=target.members.find(m=>this.catalog.definition(m.definitionId).target===true);
  const members=[old,...[...target.members,...other.members].filter(m=>m!==old).sort((a,b)=>a.id-b.id)];
  const ids=[target.id,other.id];
  if(plan.kind==="partial"){
   const shape=this.bodyForm(members),placed={...shape,x:target.x,y:target.y};
   if(!this.fits(placed,others))return false;
   this.items=this.items.filter(p=>p!==other);
   Object.assign(target,shape,{members:Object.freeze(members),shotActive:false});
   this.clearStability(target);this.emit("joined",{ids,item:{...target}});return true;
  }
  if(plan.outputs.length!==1||plan.leftovers.length)throw Error("Unsupported restoration output");
  const shape=this.bodyForm([{definitionId:plan.outputs[0]}]);
  if(!this.fits({...shape,x:target.x,y:target.y},others))return false;
  this.items=this.items.filter(p=>p!==other);
  Object.assign(target,shape,{members:Object.freeze([this.#newMember(plan.outputs[0])]),shotActive:false});
  this.clearStability(target);this.stats.merges++;this.metrics.recipeOutputs[plan.recipeId]=(this.metrics.recipeOutputs[plan.recipeId]??0)+1;
  this.emit("merged",{ids,recipeId:plan.recipeId,item:{...target}});return true;
 }
 nudge(id){const p=this.get(id);if(this.status!=="running"||this.mode!=="line"||!p)return this.result(false,"Unavailable");const a=this.rng.next()*Math.PI*2;p.vx+=Math.cos(a)*95;p.vy+=Math.sin(a)*95;this.stats.nudges++;return this.result(true);}
 // Pull is measured in logical coordinates, opposite to the shot direction.
 shotPreview(id,dx,dy){
  const p=this.get(id),d=Math.hypot(dx,dy);
  if(this.status!=="running"||this.mode!=="fling"||!p||!p.launchable||this.expiredPartial(p)||!Number.isFinite(d)||d<this.cfg.minPull)return null;
  const mass=this.cfg.massDependentLaunch?this.bodyMass(p):1;
  if(!Number.isFinite(mass)||mass<=0)return null;
  // Same pull produces the same impulse; heavier bodies accelerate less.
  const speed=Math.min(this.cfg.flingMaxSpeed,d*this.cfg.flingStrength/mass);
  if(speed<this.cfg.shotMinSpeed)return null;
  return {vx:-dx/d*speed,vy:-dy/d*speed,power:speed/this.cfg.flingMaxSpeed};
 }
 fling(id,dx,dy){
  const shot=this.shotPreview(id,dx,dy);if(!shot)return this.result(false,"Pull farther or select an available item");
  const p=this.get(id);if(this.cfg.surfaceMotion==="rugged"){clearSurfaceMotion(p);delete p.droppedAt;}p.vx=shot.vx;p.vy=shot.vy;p.shotActive=true;this.stats.flings++;return this.result(true);
 }
 locate(id){const p=this.get(id);if(p)return {p,source:this.items,index:this.items.indexOf(p),field:true};for(const source of [this.cargo,this.reserve]){const index=source.findIndex(p=>p?.id===id);if(index>=0)return {p:source[index],source,index,field:false};}return null;}
 remove(loc){if(loc.field)loc.source.splice(loc.index,1);else loc.source[loc.index]=null;delete loc.p.cargoPose;clearSurfaceMotion(loc.p);}
 route(id,target,index){const loc=this.locate(id);if(this.status!=="running"||!loc)return this.result(false,"Item unavailable");const p=loc.p;if(this.cfg.centerDrop&&target==="cargo")return this.result(false,"Fling into the top cargo chute");if(p.gravityPoint!==undefined)return this.result(false,"Item is being gathered");if(p.units>1)return this.result(false,"Complete the 2/3 merge first");const def=this.definitionFor(p);const dest=target==="cargo"?this.cargo:target==="reserve"?this.reserve:null;let slot=index;if(dest){if(!def.routes.includes(target))return this.result(false,"Incompatible destination");if(slot===undefined)slot=dest.findIndex(x=>!x);if(!Number.isInteger(slot)||slot<0||slot>=dest.length)return this.result(false,"Storage full");if(loc.source===dest&&loc.index===slot)return this.result(false,"Already stored");if(dest[slot]){if(target!=="cargo")return this.result(false,"Slot occupied");const old=dest[slot];this.remove(loc);this.returnToField(old);dest[slot]=p;}else{this.remove(loc);dest[slot]=p;}}
 else if(target==="reactor"||target==="repair"){
  if(this.cfg.centerDrop)return this.result(false,"Fling into the side chute");
  return this.#consumeMachine(loc,target);
 }
 else if(target==="processor"&&def.routes.includes("processor")){if(!this.processor){this.remove(loc);this.processor={family:p.family,members:p.members};}else if(this.processor.family!==p.family){this.remove(loc);this.processor=null;this.spawn(this.cfg.width/2,this.cfg.height-35,"Fuel");this.metrics.processorFuel++;}else return this.result(false,"Needs the other ingredient");}
 else if(target==="field"&&!loc.field){if(this.cfg.centerDrop){const place=this.openPlacement(p,{x:this.cfg.width/2,y:this.cfg.height-30},this.items);if(!place)return this.result(false,"No space on field");this.remove(loc);Object.assign(p,{x:place.x,y:place.y,vx:0,vy:0,shotActive:false});delete p.droppedAt;this.items.push(p);}else{this.remove(loc);this.returnToField(p);}}
 else return this.result(false,"Incompatible destination");
 this.metrics.peakCargo=Math.max(this.metrics.peakCargo,this.cargo.filter(Boolean).length);this.emit("routed",{item:{...p},target,index:slot});return this.result(true);}
 // Cargo remains count-limited; pose is independent of slot index and
 // never participates in field recipes. The bin runs on the same fixed clock.
 cargoBodies(){return this.cargo.filter(p=>p?.cargoPose).map(p=>({...p,...p.cargoPose,owner:p}));}
 resolveCargo(p){
  if(p.y>p.r||p.vy>=0)return false;
  const bin=this.cargoBin();if(!bin||p.x-p.r<bin.left||p.x+p.r>bin.right)return false;
  const slot=this.cargo.findIndex(x=>!x),r=p.r*.72;
  if(slot>=0&&p.units===1&&this.definitionFor(p).routes.includes("cargo")){
   const desired=bin.width/2+(p.x-this.cfg.width/2),others=this.cargoBodies();
   const candidates=[desired,...Array.from({length:25},(_,i)=>r+i*(bin.width-2*r)/24).sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired))];
   for(const x of candidates){const pose={x:Math.max(r,Math.min(bin.width-r,x)),y:r,vx:Math.max(-90,Math.min(90,p.vx*.35)),vy:45,r};
    if(others.some(q=>rockContact({...p,...pose},q)))continue;
    this.remove(this.locate(p.id));p.cargoPose=pose;p.shotActive=false;this.cargo[slot]=p;
    this.metrics.peakCargo=Math.max(this.metrics.peakCargo,this.cargo.filter(Boolean).length);
    this.emit("routed",{item:{...p,cargoPose:{...pose}},target:"cargo",index:slot});return true;
   }
  }
  p.y=p.r;p.vy=Math.max(35,Math.min(100,-p.vy*this.cfg.restitution));p.shotActive=false;
  this.emit("chuteRejected",{target:"cargo",item:{...p},x:p.x,y:p.y});return true;
 }
 advanceCargo(dt){
  const bin=this.cargoBin();if(!bin)return;
  const bodies=this.cargoBodies(),bound=p=>{const r=p.r;if(p.x<r||p.x>bin.width-r){p.x=Math.max(r,Math.min(bin.width-r,p.x));p.vx*= -.25;}if(p.y<r){p.y=r;p.vy=Math.max(0,p.vy);}if(p.y>bin.height-r){p.y=bin.height-r;p.vy=p.vy>15?-p.vy*.23:0;p.vx*=.8;}};
  for(const p of bodies){p.vy+=380*dt;p.vx*=Math.exp(-2.2*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;bound(p);}
  for(let pass=0;pass<4;pass++){for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){const a=bodies[i],b=bodies[j],hit=rockContact(a,b);if(hit&&hit.over>1e-6)this.bounce(a,b,hit);}for(const p of bodies)bound(p);}
  for(const p of bodies)p.owner.cargoPose={x:p.x,y:p.y,r:p.r,vx:p.vx,vy:p.vy};
 }
 // Shared admission/effect path for legacy drop zones and physical side chutes.
 #consumeMachine(loc,target){
  const p=loc.p,def=this.definitionFor(p);
  if(p.units!==1||!def.routes.includes(target)||(target==="repair"&&this.breach<=0))return this.result(false,"Incompatible destination");
  this.remove(loc);
  if(target==="reactor"){
   const restored=Math.min(this.cfg.energyMax-this.energy,def.fuelEnergy);this.energy+=restored;this.metrics.energyRestored+=restored;this.metrics.energyWasted+=def.fuelEnergy-restored;this.metrics.reactorInputs[def.id]=(this.metrics.reactorInputs[def.id]??0)+1;
  }else{
   this.breach=Math.max(0,this.breach-def.repairBreach);this.hull=Math.min(100,this.hull+def.repairHull);this.stats.repairs++;
  }
  this.emit("routed",{item:{...p},target});return this.result(true);
 }
 // Test the side aperture before clamping. Only outward motion may enter;
 // incomplete, wrong, or oversized bodies remain and bounce inward.
 resolveSide(p){
  const left=p.x<=p.r&&p.vx<0,right=p.x>=this.cfg.width-p.r&&p.vx>0;
  if(!left&&!right)return false;
  const chute=this.sideChutes().find(c=>c.side===(left?"left":"right")&&p.y-p.r>=c.start&&p.y+p.r<=c.end);
  if(!chute)return false;
  const def=this.definitionFor(p);
  if(chute.open&&p.units===1&&def.routes.includes(chute.target)){
   this.#consumeMachine(this.locate(p.id),chute.target);
   return true;
  }
  p.x=left?p.r:this.cfg.width-p.r;p.vx=(left?1:-1)*Math.max(35,Math.min(100,Math.abs(p.vx)*this.cfg.restitution));p.shotActive=false;
  this.emit("chuteRejected",{target:chute.target,item:{...p},x:p.x,y:p.y});
  return true;
 }
 returnToField(p){Object.assign(p,{x:this.cfg.width/2,y:this.cfg.height-30,vx:0,vy:0,shotActive:false});this.items.push(p);}
 end(reason){
  if(this.status!=="running")return;
  this.status="ended";this.reason=reason;
  this.grossSale=this.snapshot().value;
  this.penalty=this.quota.wrong*this.cfg.quotaWrongFine+(this.quota.required-this.quota.delivered)*this.cfg.quotaMissingFine;
  this.payout=this.grossSale-this.penalty;
  this.cargo.fill(null);
  this.emit("ended",{reason,payout:this.payout,grossSale:this.grossSale,penalty:this.penalty});
 }
 // The aperture is a physical destination, not a drag-to-route slot.
 // A body must fit through the gap; the closed chute acts as solid floor.
 resolveFloor(){
  for(const p of [...this.items]){
   if(this.status!=="running")break;
   if(p.gravityPoint!==undefined||p.y+p.r<this.cfg.height)continue;
   const left=(this.cfg.width-this.cfg.chuteWidth)/2,right=(this.cfg.width+this.cfg.chuteWidth)/2;
   if(this.quota.delivered<this.quota.required&&p.x-p.r>=left&&p.x+p.r<=right){
    if(p.units===1&&p.family===this.quota.family&&p.tier===this.quota.tier){
     this.remove(this.locate(p.id));
     this.quota.delivered++;
     this.emit("quotaDelivered",{item:{...p},delivered:this.quota.delivered,required:this.quota.required});
    }else{
     // Wrong material is physically rejected, not consumed. Only an
     // active shot incurs a strike; passive drift/impact cannot repeatedly
     // charge fines for an item resting against the closed admission gate.
     const deliberate=p.shotActive;
     const incoming=p.vy;
     p.y=this.cfg.height-p.r;
     p.shotActive=false;
     if(deliberate||incoming>=this.cfg.shotMinSpeed){
      p.vy=-Math.max(35,Math.min(100,Math.max(0,incoming)*this.cfg.restitution));
      this.emit("quotaRejected",{item:{...p},x:p.x,y:p.y});
     }else if(incoming+this.cfg.drift>=0)p.vy=0;
     if(deliberate){
      this.quota.wrong++;
      this.emit("quotaWrong",{item:{...p},wrong:this.quota.wrong,limit:this.quota.wrongLimit});
      if(this.quota.wrong>=this.quota.wrongLimit)this.end("Company quota violations");
     }
    }
   }else{
    p.y=this.cfg.height-p.r;
    if(p.vy+this.cfg.drift>=0){p.vy=0;p.shotActive=false;}
   }
  }
 }
 // Legacy same-family compounds retain individual catalog-bound instances.
 bodyMass(p){
  if(this.mode!=="fling")return 1;
  return p.members.reduce((mass,member)=>mass+this.catalog.definition(member.definitionId).mass,0);
 }
 bounce(p,q,hit){
  const {nx,ny,over}=hit,ip=1/this.bodyMass(p),iq=1/this.bodyMass(q),sum=ip+iq;
  p.x-=nx*over*ip/sum;p.y-=ny*over*ip/sum;
  q.x+=nx*over*iq/sum;q.y+=ny*over*iq/sum;
  const rel=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;
  if(rel>0){
   const impulse=(1+this.cfg.restitution)*rel/sum;
   p.vx-=impulse*ip*nx;p.vy-=impulse*ip*ny;
   q.vx+=impulse*iq*nx;q.vy+=impulse*iq*ny;
  }
 }
 // Plan all constituent placements before changing ownership. A full board
 // may block breakup; never discard represented units to make room.
 scatter(p,q,hit){
  return this.releaseMembers([p,q],(p.x+q.x)/2,(p.y+q.y)/2,Math.atan2(hit.ny,hit.nx));
 }
 clearStability(p){delete p.createdAtTick;delete p.expiresAtTick;}
 expiredPartial(p){return p.units>1&&p.expiresAtTick!==undefined&&this.tickIndex>=p.expiresAtTick;}
 // Expiry and failed impacts share the atomic placement operation.
 releaseMembers(sources,x,y,angle,{expiry=false}={}){
  const before=sources.map(p=>({...p}));
  const total=before.reduce((n,p)=>n+p.units,0),others=this.items.filter(a=>!sources.includes(a));
  const members=before.flatMap(source=>source.members.map((instance,i)=>({source,instance,first:i===0,target:this.catalog.definition(instance.definitionId).target===true}))).sort((a,b)=>Number(b.target)-Number(a.target));
  const r=this.cfg.radius;
  const placements=[];
  for(const [i,member] of members.entries()){
   const preferred=angle+Math.PI+2*Math.PI*i/total;
   let placed;
   if(member.target){const body={...member.source,...this.bodyForm([member.instance]),members:Object.freeze([member.instance])};if(!this.fits(body,others))return false;placed={...member,body,angle:preferred};}
   for(let ring=0;ring<4&&!placed;ring++)for(let step=0;step<16&&!placed;step++){
    const a=preferred+(step===0?0:Math.ceil(step/2)*(step%2?1:-1)*Math.PI/8);
    const distance=r*(1.15+ring*1.3);
    const candidate={...member.source,...this.bodyForm([member.instance]),members:Object.freeze([member.instance]),x:x+Math.cos(a)*distance,y:y+Math.sin(a)*distance};
    // Scatter remains strictly above the quota entrance.
    if(candidate.y>=this.cfg.height-candidate.r||!this.fits(candidate,others)||placements.some(o=>rockContact(candidate,o.body)))continue;
    placed={...member,body:candidate,angle:a};
   }
   if(!placed)return false;
   placements.push(placed);
  }
  // Redistribute a bounded fraction of the incoming kinetic energy as
  // outward motion. No secondary contact has active merge eligibility.
  const energy=before.reduce((n,a)=>n+.5*this.bodyMass(a)*(a.vx*a.vx+a.vy*a.vy),0);
  const mass=placements.reduce((n,a)=>n+this.bodyMass(a.body),0);
  // Timed breakup has a small authored separation impulse even at rest.
  const speed=Math.min(this.cfg.flingMaxSpeed,Math.max(expiry?this.cfg.expiryScatterSpeed:0,Math.sqrt(2*energy/mass)*this.cfg.scatterRetention));
  const bodies=placements.map(({source,first,body,angle,target})=>{
   const out={...body,id:!expiry&&first?source.id:this.nextId++,vx:target?source.vx:Math.cos(angle)*speed,vy:target?source.vy:Math.sin(angle)*speed,shotActive:false};
   this.clearStability(out);return out;
  });
  this.items=[...others,...bodies];
  this.stats.scattered+=total;
  return true;
 }
 expirePartials(){
  for(const p of [...this.items]){
   if(!this.expiredPartial(p))continue;
   p.shotActive=false;
   // If placement is blocked, retain the intact expired body and retry
   // next tick. Expired bodies can move passively but cannot merge/launch.
   if(this.releaseMembers([p],p.x,p.y,(p.id%8)*Math.PI/4,{expiry:true})){
    this.stats.expired++;this.emit("partialExpired",{id:p.id,x:p.x,y:p.y,units:p.units});
   }
  }
 }
 failedContact(p,q,hit){
  const x=(p.x+q.x)/2,y=(p.y+q.y)/2;
  const scattered=(p.units>1||q.units>1)&&this.scatter(p,q,hit);
  if(!scattered){this.bounce(p,q,hit);p.shotActive=q.shotActive=false;}
  this.stats.failedContacts++;
  this.emit("failedContact",{x,y,scattered,units:p.units+q.units});
 }
 // Detached recipe options for selected bodies; presentation never matches recipes.
 recipeOptions(id){
  const p=this.get(id);if(!p||this.status!=="running"||this.expiredPartial(p))return [];
  const plan=this.catalog.resolveGroups([p]);
  const describe=id=>{const d=this.catalog.definition(id);return {family:d.family,tier:d.tier,shape:d.shape,name:d.name,units:1};};
  return plan.kind==="partial"?plan.options.map(o=>({recipeId:o.recipeId,missing:o.missing.map(describe),outputs:o.outputs.map(describe)})):[];
 }
 // Nonmutating indication of existing fling policy, not a trajectory forecast.
 // Scatter can be blocked by placement at actual contact.
 contactPreview(sourceId,targetId){
  if(this.mode!=="fling"||this.status!=="running"||sourceId===targetId)return null;
  const a=this.get(sourceId),b=this.get(targetId);if(!a||!b||!a.launchable)return null;
  if(b.family==="Rock")return "strike";
  if(this.expiredPartial(a)||this.expiredPartial(b))return "bounce";
  const plan=this.catalog.resolve(a,b);
  if(plan.kind!=="failed")return plan.kind;
  return a.units>1||b.units>1?"scatter":"bounce";
 }
 contacts(){
  const a=this.items;
  for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
   const p=a[i],q=a[j];if(p.gravityPoint!==undefined||q.gravityPoint!==undefined)continue;const hit=rockContact(p,q);if(!hit)continue;
   const closing=(p.vx-q.vx)*hit.nx+(p.vy-q.vy)*hit.ny;
   if(closing>=35)this.emit("impact",{x:(p.x+q.x)/2,y:(p.y+q.y)/2,strength:Math.min(1,closing/260),family:p.family});
   if(p.family==="Rock"||q.family==="Rock"){
    const rock=p.family==="Rock"?p:q,other=rock===p?q:p;
    const strike=other.shotActive&&other.launchable&&closing>=75;
    this.bounce(p,q,hit);
    // A deliberate hit is spent once, even when the rock has not yet opened.
    p.shotActive=q.shotActive=false;
    if(strike){this.strikeRock(rock.id);return;}
    continue;
   }
   if(this.mode==="fling"&&(p.shotActive||q.shotActive)&&!this.expiredPartial(p)&&!this.expiredPartial(q)){
    const plan=this.catalog.resolve(p,q);
    if(plan.kind!=="failed"){
     if(!this.join(p,q,plan)){
      // A compatible but congested contact does not demerge or consume inputs.
      this.bounce(p,q,hit);p.shotActive=q.shotActive=false;
      this.metrics.blockedMerges++;this.emit("mergeBlocked",{x:(p.x+q.x)/2,y:(p.y+q.y)/2});
     }
     return;
    }
    this.failedContact(p,q,hit);return;
   }
   this.bounce(p,q,hit);
  }
 }
 // Points own captured field bodies until an atomic batch release succeeds.
 // Captured bodies are visually converging and excluded from ordinary collision/routing.
 placeGravity(x,y){
  if(this.mode!=="gravity"||this.status!=="running"||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>this.cfg.width||y<0||y>this.cfg.height)return this.result(false,"Unavailable");
  const slot=this.gravityReady.findIndex((ready,i)=>ready<=this.tickIndex&&!this.gravityPoints.some(p=>p.slot===i));
  if(slot<0)return this.result(false,"Gravity points recharging");
  const r=this.cfg.radius;
  const point={id:this.nextGravityId++,slot,x:Math.max(r,Math.min(this.cfg.width-r,x)),y:Math.max(r,Math.min(this.cfg.height-r,y)),start:this.tickIndex,end:this.tickIndex+Math.ceil(this.cfg.gravityDuration/this.cfg.dt),ids:[],blocked:false,retry:0};
  this.gravityPoints.push(point);this.gravityStats.placed++;this.captureGravity(point);
  this.emit("gravityPlaced",{x:point.x,y:point.y});return this.result(true);
 }
 captureGravity(point){
  const available=this.items.filter(p=>p.gravityPoint===undefined&&p.units===1&&p.launchable&&Math.hypot(p.x-point.x,p.y-point.y)<=this.cfg.gravityRadius);
  available.sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y)||a.id-b.id);
  for(const p of available.slice(0,this.cfg.gravityCapacity-point.ids.length)){
   p.gravityPoint=point.id;p.gravityFrom=Object.freeze({x:p.x,y:p.y,tick:this.tickIndex});p.vx=p.vy=0;p.shotActive=false;point.ids.push(p.id);this.gravityStats.captured++;
  }
 }
 advanceGravity(){
  for(const point of [...this.gravityPoints]){
   if(this.tickIndex<point.end)this.captureGravity(point);
   for(const id of point.ids){
    const p=this.get(id);if(!p)throw Error("Missing captured item");
    const from=p.gravityFrom,progress=Math.min(1,(this.tickIndex-from.tick)/Math.max(1,point.end-from.tick));
    // Ease toward the well. Physics is suspended until release.
    const f=progress*progress;
    p.x=from.x+(point.x-from.x)*f;p.y=from.y+(point.y-from.y)*f;
   }
   if(this.tickIndex>=point.end&&this.tickIndex>=point.retry){
    if(this.releaseGravity(point)){
     this.gravityPoints=this.gravityPoints.filter(p=>p!==point);
     this.gravityReady[point.slot]=this.tickIndex+Math.ceil(this.cfg.gravityRecharge/this.cfg.dt);
    }else{
     if(!point.blocked)this.gravityStats.blocked++;
     point.blocked=true;point.retry=this.tickIndex+Math.ceil(.1/this.cfg.dt);
    }
   }
  }
 }
 releaseGravity(point){
  const captured=point.ids.map(id=>this.get(id));
  const plan=this.catalog.resolveBatch(captured.flatMap(p=>p.members));
  const remaining=this.items.filter(p=>p.gravityPoint!==point.id),placements=[];
  // Plan the entire release before allocating product IDs or consuming originals.
  const entries=[...plan.completed.flatMap(recipe=>recipe.outputs.map(definitionId=>({recipe,definitionId}))),...captured.filter(p=>plan.leftovers.includes(p.members[0].id)).map(body=>({body}))];
  for(const [i,entry] of entries.entries()){
   const template=entry.body??this.bodyForm([{definitionId:entry.definitionId}]);
   let place;
   for(const candidate of this.placementCandidates(template,point,i*2.399963)){
    if(this.fits(candidate,[...remaining,...placements.map(p=>p.place)])){place=candidate;break;}
   }
   if(!place)return false;
   placements.push({...entry,place});
  }
  this.items=remaining;
  for(const {body,definitionId,place} of placements){
   const def=definitionId===undefined?null:this.catalog.definition(definitionId);
   const p=body??this.spawn(place.x,place.y,def.family,def.tier);
   p.x=place.x;p.y=place.y;p.shotActive=false;delete p.gravityPoint;delete p.gravityFrom;
   const dx=p.x-point.x,dy=p.y-point.y,len=Math.hypot(dx,dy)||1;
   p.vx=dx/len*28;p.vy=dy/len*28;
   if(body)this.items.push(p);
  }
  for(const recipe of plan.completed){this.stats.merges++;this.metrics.recipeOutputs[recipe.recipeId]=(this.metrics.recipeOutputs[recipe.recipeId]??0)+1;}
  this.gravityStats.batches++;this.gravityStats.recipes+=plan.completed.length;this.gravityStats.bestBatch=Math.max(this.gravityStats.bestBatch,plan.completed.length);
  this.emit("gravityBurst",{x:point.x,y:point.y,count:plan.completed.length,captured:captured.length});return true;
 }
 // Height is a kinematic presentation cue on the authoritative 2D board.
 // Floor contact dissipates planar energy; height never bypasses a collision.
 advanceSurface(p,dt){
  const profile=surfaceProfile(p),speed=Math.hypot(p.vx,p.vy);
  const slow=(amount)=>{
   const v=Math.hypot(p.vx,p.vy),next=Math.max(0,v-amount);
   if(v>0){p.vx*=next/v;p.vy*=next/v;}
   if(next<9){p.vx=0;p.vy=0;p.shotActive=false;}
  };
  if(p.surfaceHopDuration>0){
   const age=Math.min(p.surfaceHopDuration,p.surfaceHopAge+dt),t=age/p.surfaceHopDuration;
   p.surfaceHopAge=age;p.surfaceHeight=p.surfaceHopPeak*4*t*(1-t);
   const air=Math.exp(-.22*dt);p.vx*=air;p.vy*=air;
   if(t>=1){
    const peak=p.surfaceHopPeak;
    clearSurfaceMotion(p);
    p.vx*=profile.retention;p.vy*=profile.retention;
    p.surfaceContact=profile.contact;
    // Small low-energy landings should not spray particles across the field.
    if(peak>=2)this.emit("floorImpact",{x:p.x,y:p.y,family:p.family,strength:Math.min(1,peak/12)});
    if(Math.hypot(p.vx,p.vy)<9){p.vx=0;p.vy=0;p.shotActive=false;}
   }
   return;
  }
  if(speed<9){p.vx=0;p.vy=0;p.shotActive=false;clearSurfaceMotion(p);return;}
  if(p.surfaceContact>0){
   p.surfaceContact=Math.max(0,p.surfaceContact-dt);
   slow(profile.friction*dt);return;
  }
  // Strong shots lift briefly; low-energy objects scrape and settle on the floor.
  const peak=Math.min(13,Math.max(0,(speed-40)*.037*profile.hop));
  if(speed>=65&&peak>=2){
   p.surfaceHopPeak=peak;p.surfaceHopDuration=Math.max(.09,Math.min(.27,Math.sqrt(8*peak/1500)));
   p.surfaceHopAge=0;p.surfaceHeight=0;return;
  }
  slow(profile.friction*dt);
 }
 move(dt){
  const decay=Math.exp(-(this.mode==="fling"?this.cfg.flingDamping:this.cfg.lineDamping)*dt);
  for(const p of [...this.items]){
   if(p.gravityPoint!==undefined)continue;
   p.x+=p.vx*dt;p.y+=(p.vy+this.cfg.drift)*dt;if(this.cfg.surfaceMotion==="rugged")this.advanceSurface(p,dt);else{p.vx*=decay;p.vy*=decay;}
   if(p.shotActive&&Math.hypot(p.vx,p.vy)<this.cfg.shotMinSpeed)p.shotActive=false;
   if(this.cfg.centerDrop&&(this.resolveSide(p)||this.resolveCargo(p)))continue;
   if(p.x<p.r||p.x>this.cfg.width-p.r){p.x=Math.max(p.r,Math.min(this.cfg.width-p.r,p.x));p.vx*=-.5;p.shotActive=false;}
   if(p.y<p.r){p.y=p.r;if(p.vy<0){p.vy=Math.abs(p.vy)*.5;p.shotActive=false;}}
  }
  this.contacts();
  // Contact separation can also push bodies beyond the visible walls.
  for(const p of this.items){p.x=Math.max(p.r,Math.min(this.cfg.width-p.r,p.x));p.y=Math.max(p.r,p.y);}
  this.resolveFloor();
 }
 tick(){if(this.status!=="running")return;const dt=this.cfg.dt;this.tickIndex++;this.time+=dt;this.energy=Math.max(0,this.energy-this.cfg.energyDrain*dt);if(this.time>=this.nextAttack){this.metrics.attacks++;this.breach+=2;this.hull=Math.max(0,this.hull-8);this.nextAttack=this.time+this.attackDelay();this.emit("attack",{breach:this.breach});}this.hull=Math.max(0,this.hull-this.breach*this.cfg.hullDrain*dt);if(this.energy<=0||this.hull<=0){this.end(this.energy<=0?"Reactor depleted":"Hull lost");return;}this.expirePartials();if(this.mode==="gravity")this.advanceGravity();this.advanceIntake();
 for(let sub=0;sub<this.cfg.motionSubsteps&&this.status==="running";sub++){this.metrics.peakBodies=Math.max(this.metrics.peakBodies,this.items.length);this.move(dt/this.cfg.motionSubsteps);this.advanceCargo(dt/this.cfg.motionSubsteps);this.metrics.peakBodies=Math.max(this.metrics.peakBodies,this.items.length);}
 }
}

function createSession(options){return new Session(options);}
export {createSession,LEVELS,rockPieces,rockHit,rockContact};
