import {createSession,CFG,rockPieces,rockHit} from './core.mjs';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d'),mode=document.querySelector('#mode'),level=document.querySelector('#level'),help=document.querySelector('#help'),stability=document.querySelector('#stability'),recipeMode=document.querySelector('#recipes');
const W=360,H=620,top=65;
const compactHeight=438,compactGroundTop=110;
const compact=()=>!!game?.cfg.centerDrop;
const viewHeight=()=>compact()?compactHeight:H;
const fieldTop=()=>compact()?compactGroundTop:top;
const fieldFloor=()=>compact()?compactGroundTop+CFG.height*.65:top+CFG.height;
const fieldClipTop=()=>compact()?26:top;
const binRect=()=>({x:60,y:29,w:240,h:76});
const zones=[{target:'reactor',x:5,y:462,w:112,h:47},{target:'processor',x:124,y:462,w:112,h:47},{target:'repair',x:243,y:462,w:112,h:47},...Array.from({length:8},(_,index)=>({target:'cargo',index,x:6+(index%8)*44,y:535,w:40,h:35})),...Array.from({length:3},(_,index)=>({target:'reserve',index,x:123+index*44,y:579,w:40,h:34}))];
import {drawMineral,createPresentationEffects,obliqueDropPose,drawGroundShadow} from './presentation.mjs';
const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const presentation=createPresentationEffects({reducedMotion});
let game=null,frame=0,last=0,acc=0,feedback='',feedbackUntil=0,transfers=[];
// Keep the quota floor and machinery HUD at their original screen positions.
const depth=()=>game?.cfg.centerDrop ? .65 : 1;
const groundTop=()=>compact()?compactGroundTop:top+CFG.height*(1-depth());
const groundY=y=>groundTop()+y*depth();
const dropPose=(a,s)=>game.cfg.centerDrop?obliqueDropPose(a,s.time,reducedMotion):{height:0,squash:1};
const spriteY=(a,s)=>groundY(a.y)-dropPose(a,s).height;
const fieldOrder=s=>game.cfg.centerDrop?[...s.items].sort((a,b)=>a.y-b.y||a.id-b.id):s.items;
const inside=(p,z)=>p.x>=z.x&&p.x<=z.x+z.w&&p.y>=z.y&&p.y<=z.y+z.h;
function activeZones(){
 return zones.filter(z=>!(compact()&&['reactor','repair','cargo'].includes(z.target))&&!(z.target==='processor'&&(game?.mode==='gravity'||['direct','salvage'].includes(game?.cfg.recipeMode))))
 .map(z=>!compact()?z:z.target==='processor'?{...z,x:6,y:fieldFloor()+12,w:110,h:47}:z.target==='reserve'?{...z,x:123+z.index*44,y:fieldFloor()+31}:z);
}
const zoneAt=p=>activeZones().find(z=>inside(p,z));
function pos(e){const r=canvas.getBoundingClientRect();const scale=Math.min(r.width/W,r.height/viewHeight());return {x:(e.clientX-r.left-(r.width-W*scale)/2)/scale,y:(e.clientY-r.top-(r.height-viewHeight()*scale)/2)/scale};}
function cargoItemAt(p,s){if(!s.cargoBin)return null;const b=binRect();if(!inside(p,b))return null;return s.cargo.filter(a=>a?.cargoPose).slice().reverse().find(a=>{const c=a.cargoPose;return rockHit({...a,...c},p.x-b.x,p.y-b.y,3);})??null;}
function itemAt(p,s){const z=zoneAt(p);if(z?.target==='cargo'||z?.target==='reserve')return s[z.target][z.index];if(compact()&&inside(p,binRect()))return cargoItemAt(p,s);if(p.y<fieldClipTop()||p.y>fieldFloor())return null;const items=[...fieldOrder(s)].reverse();if(game.cfg.centerDrop){return items.find(a=>rockHit(a,p.x,a.y+(p.y-spriteY(a,s))/(.82*dropPose(a,s).squash)))??items.find(a=>rockHit(a,p.x,(p.y-groundTop())/depth(),4));}return items.find(a=>rockHit(a,p.x,p.y-top))??items.find(a=>rockHit(a,p.x,p.y-top,5));}
function itemPos(id,s){const a=s.items.find(a=>a.id===id);if(a)return {x:a.x,y:spriteY(a,s)};for(const target of ['cargo','reserve']){const i=s[target].findIndex(a=>a?.id===id);if(i>=0){if(compact()&&target==='cargo'){const c=s.cargo[i].cargoPose,b=binRect();return c?{x:b.x+c.x,y:b.y+c.y}:null;}const z=activeZones().find(z=>z.target===target&&z.index===i);return z?{x:z.x+z.w/2,y:z.y+z.h/2}:null;}}return null;}
class GestureController{
 constructor(){this.reset();this.selected=null;}
 reset(){this.g=null;}
 down(p,id,s){
  if(this.g||!game||s.status!=='running')return;
  const a=itemAt(p,s),z=zoneAt(p);
  // A tap can route a selected mineral; a drag onto a destination also routes.
  if(game.mode==='fling'&&z&&this.selected!==null&&this.selected!==a?.id){
   this.g={pointer:id,ids:[this.selected],start:p,point:p,moved:false,tapTarget:z};return;
  }
  if(a)this.g={pointer:id,ids:[a.id],start:p,point:p,moved:false,field:s.items.some(x=>x.id===a.id)};
  else if(game.mode==='gravity'&&p.y>=top&&p.y<=top+CFG.height)this.g={pointer:id,ids:[],start:p,point:p,moved:false,field:true};
 }
 move(p,id,s){
  const g=this.g;if(!g||g.pointer!==id)return;g.point=p;
  if(Math.hypot(p.x-g.start.x,p.y-g.start.y)>7)g.moved=true;
  if(game.mode!=='line'||!g.moved)return;
  const a=itemAt(p,s);if(!a||!s.items.some(x=>x.id===a.id))return;
  const i=g.ids.indexOf(a.id);
  if(i===g.ids.length-2&&i>=0)g.ids.pop();
  else if(i<0&&g.ids.length<3&&game.preview([...g.ids,a.id]))g.ids.push(a.id);
 }
 deliver(item,z,s){
  const source=itemPos(item,s),result=game.route(item,z.target,z.index);
  if(result.ok&&source)transfers.push({from:source,to:{x:z.x+z.w/2,y:z.y+z.h/2},at:performance.now()});
  this.selected=null;
 }
 up(p,id,s){
  const g=this.g;if(!g||g.pointer!==id)return;this.move(p,id,s);
  const item=g.ids[0],z=zoneAt(p);
  if(g.tapTarget){if(!g.moved&&z===g.tapTarget)this.deliver(item,z,s);}
  else if(!g.moved){if(game.mode==='gravity'&&g.field)game.placeGravity(p.x,p.y-top);else if(game.mode==='line')game.nudge(item);else this.selected=this.selected===item?null:item;}
  else if(z&&g.ids.length===1)this.deliver(item,z,s);
  else if(game.mode==='fling'&&g.field){
   game.fling(item,p.x-g.start.x,(p.y-g.start.y)/depth());this.selected=null;
  }
  else if(g.ids.length===1&&!s.items.some(a=>a.id===item)&&p.y>=groundTop()&&p.y<=fieldFloor()){game.route(item,'field');this.selected=null;}
  else if(game.mode==='line'&&g.ids.length===3)game.merge(g.ids);
  this.reset();
 }
}
const gestures=new GestureController();
canvas.addEventListener('pointerdown',e=>{if(!game)return;canvas.setPointerCapture(e.pointerId);gestures.down(pos(e),e.pointerId,game.snapshot());});
canvas.addEventListener('pointermove',e=>{if(game)gestures.move(pos(e),e.pointerId,game.snapshot());});
canvas.addEventListener('pointerup',e=>{if(game)gestures.up(pos(e),e.pointerId,game.snapshot());});
canvas.addEventListener('pointercancel',()=>gestures.reset());
canvas.addEventListener('lostpointercapture',()=>gestures.reset());
function start(){if(mode.value==='gravity')recipeMode.value='direct';else if(mode.value==='oblique'&&recipeMode.value==='salvage')recipeMode.value='direct';else if(recipeMode.value==='salvage')mode.value='fling';game=createSession({mode:mode.value==='oblique'?'fling':mode.value,level:Number(level.value),seed:42,config:{partialLifetime:Number(stability.value),recipeMode:recipeMode.value,centerDrop:mode.value==='oblique'}});canvas.height=viewHeight();gestures.reset();gestures.selected=null;transfers=[];presentation.reset();feedback='';acc=0;game.subscribe(e=>{presentation.observe(e,performance.now(),groundTop(),depth());if(e.type==='routed'&&game.cfg.centerDrop&&['reactor','repair','cargo'].includes(e.target))feedback=e.target==='reactor'?'REACTOR REFUELED':e.target==='repair'?'HULL REPAIRED':'CARGO STORED';else if(e.type==='chuteRejected')feedback='CHUTE REJECTED — ITEM RETAINED';else if(e.type==='attack')feedback='PIRATE ATTACK — repair hull';else if(e.type==='rejected')feedback=e.reason;else if(e.type==='gravityBurst')feedback=e.count?e.count+' MERGE'+(e.count===1?'':'S')+'!  ·  '+e.captured+' GATHERED':'NO RECIPE — ITEMS RELEASED';else if(e.type==='merged')feedback='MADE '+(e.item.family==='Engine'?'RESTORED ENGINE':e.item.family==='Steel'?'STEEL':e.item.family==='Fuel'?'FUEL CELL':e.item.family+' '+e.item.tier);else if(e.type==='mergeBlocked')feedback='NO SPACE — ITEMS RETAINED';else if(e.type==='joined')feedback='2/3 — KEEP GOING';else if(e.type==='partialExpired')feedback='MERGE EXPIRED — ITEMS RELEASED';else if(e.type==='quotaDelivered')feedback=e.delivered===e.required?'QUOTA COMPLETE — CHUTE CLOSED':'QUOTA DELIVERY ACCEPTED';else if(e.type==='quotaRejected'){feedback='QUOTA REJECTED — ITEM RETAINED';}else if(e.type==='quotaWrong')feedback='WRONG SHOT — ITEM RETAINED · FINE';else if(e.type==='failedContact'){feedback=e.scattered?'MERGE BROKEN — ITEMS SCATTERED':'INCOMPATIBLE — BOUNCE';}else return;feedbackUntil=performance.now()+1500;});help.textContent=mode.value==='oblique'?'Ore drops into the center and bounces. Fling carbon or fuel left into the reactor; fling iron right into the repair chute when damaged. Fling complete items up into cargo; drag stored items back to the field. Reserve and optional processor remain below.':mode.value==='gravity'?'Tap the field to place gravity points. Drag individual items to cargo, reactor or repair. Two points recharge independently; gather several recipes per burst.':mode.value==='line'?'Draw through 3 compatible ores. Tap to nudge. Drag to machines or cargo.':'Pull back within the field to shoot. Heavier items need a longer pull. Drag to a machine or cargo slot to transfer. Wrong impacts bounce or scatter partial merges.';if(game.mode!=='gravity'&&game.cfg.recipeMode!=='legacy')help.textContent+=' Fe+Fe+C makes steel. C+C+Cu makes fuel. Select a partial for recipe hints.';if(game.cfg.recipeMode==='salvage')help.textContent+=' Hit the damaged engine with an iron ingot and a copper ingot. Sell the restored engine in cargo. The engine cannot be flung.';if(game.mode==='fling'&&game.cfg.partialLifetime>0)help.textContent+=' Partial merges expire after 20s.';help.textContent+=' Only required items pass the quota chute; three wrong active shots into it end the run.';}
const reportBox=document.querySelector('#report');
 document.querySelector('#report-button').onclick=()=>{
  reportBox.value=game?JSON.stringify(game.playtestReport(),null,2):'Start a run first.';
  reportBox.hidden=false;reportBox.select();
 };
 document.querySelector('#restart').onclick=()=>{reportBox.hidden=true;reportBox.value='';const menu=document.querySelector('details');if(menu)menu.open=false;start();};
function rect(x,y,w,h,fill,stroke){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);}}
function text(t,x,y,size=11,color='#dce6ee',align='left'){ctx.font=size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y);}
function line(points,color,dash=[]){if(points.length<2)return;ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);}
// The same logical apertures determine admission and projected drawing.
function drawSideChutes(s){
 for(const c of s.sideChutes){
  const left=c.side==='left',x=left?0:W-5,y=groundY(c.start),end=groundY(c.end),color=c.target==='reactor'?'#65dcd4':c.open?'#ffbf72':'#667581';
  rect(x,groundTop(),5,y-groundTop(),'#71818e');
  rect(x,end,5,fieldFloor()-end,'#71818e');
  rect(left?0:W-13,y,13,end-y,c.open?'#0c121a':'#303a43');
  rect(left?0:W-13,y,13,3,color);rect(left?0:W-13,end-3,13,3,color);
  if(!c.open)for(let k=y+7;k<end-3;k+=8)rect(x,k,5,3,color);
  const mid=(y+end)/2,tx=left?19:W-19,align=left?'left':'right';
  text(c.target==='reactor'?'◀ REACTOR':'REPAIR ▶',tx,mid-16,9,color,align);
  text(c.target==='reactor'?'C / FUEL':c.open?'Fe · '+s.breach:'CLOSED',tx,mid-5,9,color,align);
 }
}
function drawCargoBin(s){
 const b=binRect(),c=s.cargoBin,edge='#71818e',color=c.open?'#a1dfba':'#d39b76';
 // Visible cross-section: no slot dividers. Items share one container.
 rect(b.x,b.y,b.w,b.h,'#101820',edge);
 ctx.save();ctx.beginPath();ctx.rect(b.x+2,b.y+2,b.w-4,b.h-4);ctx.clip();
 for(const a of s.cargo.filter(p=>p?.cargoPose)){const p=a.cargoPose;drawGroundShadow(ctx,b.x+p.x,b.y+p.y+p.r*.45,p.r,0,.65);drawMineral(ctx,a,b.x+p.x,b.y+p.y,p.r,{selected:gestures.selected===a.id||gestures.g?.ids.includes(a.id),reducedMotion:true});}
 ctx.restore();
 rect(b.x,b.y+b.h-3,b.w,3,edge);
 const y=groundTop();rect(0,y,c.left,4,edge);rect(c.right,y,W-c.right,4,edge);
 rect(c.left,y-4,c.right-c.left,8,c.open?'#0c121a':'#303a43');
 rect(c.left,y-4,3,8,color);rect(c.right-3,y-4,3,8,color);
 text(c.open?'▲ CARGO':'CARGO FULL',180,y+13,9,color,'center');
}
function draw(now){rect(0,0,W,viewHeight(),'#192128');if(!game){text('Choose a mode and press Start',180,280,16,'#dce6ee','center');return;}const s=game.snapshot(),q=s.quota,floor=fieldFloor();
 if(compact()){
  text('ENERGY '+Math.ceil(s.energy)+'%',5,10,9);text('HULL '+Math.ceil(s.hull)+'%',188,10,9);
  rect(5,14,167,5,'#374653');rect(5,14,167*s.energy/100,5,'#77c6a5');rect(188,14,167,5,'#374653');rect(188,14,167*s.hull/100,5,s.breach?'#e27164':'#77c6a5');
  text('CARGO '+s.cargo.filter(Boolean).length+'/'+s.cargo.length+' · '+s.value+' cr',180,26,9,'#dce6ee','center');
 }else{
  text('ENERGY '+Math.ceil(s.energy)+'%',7,14);text('HULL '+Math.ceil(s.hull)+'%',188,14);rect(7,20,165,8,'#374653');rect(7,20,165*s.energy/100,8,'#77c6a5');rect(188,20,165,8,'#374653');rect(188,20,165*s.hull/100,8,s.breach?'#e27164':'#77c6a5');text(s.breach?'PIRATES — repair demand: '+s.breach+' iron units':'LEVEL '+s.level+' · '+s.levelName.toUpperCase()+'  •  '+Math.floor(s.time)+'s',7,45,11,s.breach?'#ff9383':'#aab9c5');
  text('QUOTA '+q.family+' '+q.tier+'  '+q.delivered+'/'+q.required+'    ERRORS '+q.wrong+'/'+q.wrongLimit,7,58,11,q.open?'#e4c782':'#75e4b7');
 }
 rect(0,groundTop(),W,CFG.height*depth(),'#202c35','#566a7a');
 ctx.save();ctx.beginPath();ctx.rect(0,fieldClipTop(),W,fieldFloor()-fieldClipTop());ctx.clip();
 // The intake is part of the same playfield; dropping from above is a visual effect, not another wall.
 if(s.centerDrop){
  ctx.beginPath();ctx.ellipse(W/2,groundY(CFG.height/2),42,42*depth(),0,0,Math.PI*2);ctx.fillStyle='#293943';ctx.fill();ctx.strokeStyle='#526c7c';ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
  text(s.items.length>=s.intake.capacity?'FULL':'NEXT '+Math.ceil(s.intake.remaining)+'s',W-8,groundTop()+12,9,'#a6bbc9','right');
 }else{
 rect(0,top,W,s.intake.height,'#293943');
 ctx.strokeStyle='#526c7c';ctx.lineWidth=1;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(0,top+s.intake.height);ctx.lineTo(W,top+s.intake.height);ctx.stroke();ctx.setLineDash([]);
 text('DROP AREA',8,top+12,9,'#a6bbc9');
 text(s.items.length>=s.intake.capacity?'INTAKE FULL':'NEXT '+Math.ceil(s.intake.remaining)+'s',W-8,top+12,9,'#a6bbc9','right');
 }
 const aim=gestures.g;
 if(s.gravity)for(const p of s.gravity.points){const y=p.y+top;ctx.beginPath();ctx.arc(p.x,y,s.gravity.radius,0,Math.PI*2);ctx.fillStyle='rgba(117,223,183,.12)';ctx.fill();ctx.strokeStyle='#75dfb7';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(p.x,y,s.gravity.radius,-Math.PI/2,-Math.PI/2+2*Math.PI*p.progress);ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(p.x,y,4,0,Math.PI*2);ctx.fillStyle='#b8ffe5';ctx.fill();text(p.blocked?'WAIT':p.count+'/'+s.gravity.capacity,p.x,y-12,10,'#b8ffe5','center');}
 const aimSource=game.mode==='fling'&&aim?.moved&&aim.field&&!zoneAt(aim.point)&&game.shotPreview(aim.ids[0],aim.point.x-aim.start.x,(aim.point.y-aim.start.y)/depth())?aim.ids[0]:null;
 if(s.centerDrop)for(const a of s.items)drawGroundShadow(ctx,a.x,groundY(a.y),a.r,dropPose(a,s).height,depth());
 for(const a of fieldOrder(s)){
  if(s.centerDrop){
   const pose=dropPose(a,s),selected=gestures.g?.ids.includes(a.id)||gestures.selected===a.id;
   if(selected){ctx.beginPath();ctx.ellipse(a.x,groundY(a.y),a.r+3,(a.r+3)*depth(),0,0,Math.PI*2);ctx.strokeStyle='#7bffce';ctx.lineWidth=1.5;ctx.stroke();}
   ctx.save();ctx.translate(a.x,spriteY(a,s));ctx.scale(1,.82*pose.squash);drawMineral(ctx,a,0,0,a.r,{selected,hint:aimSource===null?null:game.contactPreview(aimSource,a.id),now,reducedMotion:true});ctx.restore();continue;
  }
  const age=a.droppedAt===undefined?s.intake.animation:Math.max(0,s.time-a.droppedAt);
  const f=Math.min(1,age/s.intake.animation);
  if(f<1){ctx.save();ctx.globalAlpha=(1-f)*.45;ctx.fillStyle='#101820';ctx.beginPath();ctx.ellipse(a.x,a.y+top+4,a.r*.9,a.r*.5,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  ctx.save();ctx.translate(a.x,a.y+top);
  if(f<1)ctx.globalAlpha=.5+.5*f;
  drawMineral(ctx,a,0,0,a.r,{selected:gestures.g?.ids.includes(a.id)||gestures.selected===a.id,hint:aimSource===null?null:game.contactPreview(aimSource,a.id),now,reducedMotion});ctx.restore();
 }
 ctx.restore();
 if(s.gravity){rect(122,462,116,47,'#273946','#647788');text('GRAVITY POINTS',180,477,10,'#b8ffe5','center');s.gravity.slots.forEach((v,i)=>{const x=128+i*104/s.gravity.slots.length,w=100/s.gravity.slots.length;rect(x,482,w,18,v==='active'?'#557e73':v===0?'#377e61':'#46515b');text(v==='active'?'ACTIVE':v===0?'READY':v.toFixed(1)+'s',x+w/2,495,9,'#fff','center');});}
 if(s.cargoBin){drawCargoBin(s);drawSideChutes(s);}else rect(0,groundTop(),W,3,'#71818e');
 if(q.open){rect(0,floor-3,q.left,6,'#71818e');rect(q.right,floor-3,W-q.right,6,'#71818e');rect(q.left,floor-8,q.right-q.left,11,'#101820');rect(q.left,floor-8,3,11,'#e4c782');rect(q.right-3,floor-8,3,11,'#e4c782');text('▼ '+q.family+' '+q.tier+(compact()?' '+q.delivered+'/'+q.required+' · !'+q.wrong+'/'+q.wrongLimit:''),(q.left+q.right)/2,floor-12,10,'#e4c782','center');}else{rect(0,floor-3,W,6,'#71818e');text('QUOTA COMPLETE',180,floor-12,10,'#75e4b7','center');}
 for(const z of activeZones()){const a=z.target==='cargo'||z.target==='reserve'?s[z.target][z.index]:null;rect(z.x,z.y,z.w,z.h,z.target==='repair'&&s.breach?'#603b38':'#30404c','#647788');if(a)drawMineral(ctx,a,z.x+z.w/2,z.y+z.h/2,13,{now,reducedMotion});else if(z.target==='reactor') {text('REACTOR',z.x+z.w/2,z.y+17,11,'#e1e9ed','center');text('C / Fuel',z.x+z.w/2,z.y+33,10,'#9cc9bb','center');}else if(z.target==='processor'){text('PROCESSOR',z.x+z.w/2,z.y+17,11,'#e1e9ed','center');text(s.processor?'Needs '+(s.processor.family==='C'?'Cu':'C'):'C + Cu → Fuel',z.x+z.w/2,z.y+33,10,'#9cc9bb','center');}else if(z.target==='repair'){text('REPAIR',z.x+z.w/2,z.y+17,11,'#e1e9ed','center');text(s.breach?'Fe · '+s.breach:'No damage',z.x+z.w/2,z.y+33,10,'#ecc6bd','center');}}
 if(compact()){text('RESERVE',123,fieldFloor()+25,9);text('Fines '+q.pendingFine+' cr',350,fieldFloor()+25,9,'#b9c9d6','right');}else{text('CARGO '+s.cargo.filter(Boolean).length+'/'+s.cargo.length+'  ·  '+s.value+' credits  ·  Fines '+q.pendingFine,7,529);text('RESERVE',7,598);}
 // Show contextual missing ingredients and result icons in unused processor area
 // in direct mode, or on a compact strip above the field's bottom boundary.
 const chosen=gestures.g?.ids[0]??gestures.selected;
 const chosenBody=s.items.find(a=>a.id===chosen);
 if((chosenBody?.units===2||chosenBody?.restorationTarget)&&s.recipeMode!=='legacy'){
  const options=game.recipeOptions(chosen).slice(0,2);
  if(options.length){
   const x=options.length===1?138:96,y=fieldFloor()-39;
   rect(x-9,y-12,options.length*85+8,26,'#192128','#71818e');
   options.forEach((option,i)=>{
    const ox=x+i*85;
    if(option.missing[0])drawMineral(ctx,option.missing[0],ox+8,y,9,{reducedMotion:true});
    if(option.missing[1])drawMineral(ctx,option.missing[1],ox+26,y,8,{reducedMotion:true});
    text('→',ox+(option.missing[1]?41:26),y+4,11,'#e6c77e','center');
    if(option.outputs[0])drawMineral(ctx,option.outputs[0],ox+(option.missing[1]?61:45),y,9,{reducedMotion:true});
   });
  }
 }
 const g=gestures.g;
 if(g?.moved&&!g.tapTarget){
  const points=g.ids.map(id=>itemPos(id,s)).filter(Boolean);
  if(points.length){
   const destination=g.ids.length===1?zoneAt(g.point):null;
   if(destination){
    const center={x:destination.x+destination.w/2,y:destination.y+destination.h/2};
    line([points[0],center],'#7bc6ff',[6,4]);
    ctx.strokeStyle='#7bc6ff';ctx.lineWidth=2;ctx.strokeRect(destination.x+1,destination.y+1,destination.w-2,destination.h-2);
   }else if(game.mode==='fling'&&g.field){
    const shot=game.shotPreview(g.ids[0],g.point.x-g.start.x,(g.point.y-g.start.y)/depth());
    if(shot){
     const origin=points[0],speed=Math.hypot(shot.vx,shot.vy),length=35+shot.power*135;
     const end={x:origin.x+shot.vx/speed*length,y:origin.y+shot.vy/speed*length*depth()};
     const color=shot.power>.8?'#efb16b':'#75e4b7';
     ctx.save();ctx.beginPath();ctx.rect(0,fieldClipTop(),W,fieldFloor()-fieldClipTop());ctx.clip();
     line([origin,end],color,[6,4]);const angle=Math.atan2(shot.vy*depth(),shot.vx);
     line([{x:end.x-12*Math.cos(angle-.45),y:end.y-12*Math.sin(angle-.45)},end,{x:end.x-12*Math.cos(angle+.45),y:end.y-12*Math.sin(angle+.45)}],color);
     rect(origin.x-22,origin.y+22,44,5,'#121b23');rect(origin.x-22,origin.y+22,44*shot.power,5,color);
     ctx.restore();
    }
   }else{
    const target=zoneAt(g.point),a=itemAt(g.point,s);
    const invalid=game.mode==='line'&&!target&&a&&!g.ids.includes(a.id)&&!game.preview([...g.ids,a.id]);
    line([...points,g.point],target?'#7bc6ff':invalid?'#ef796b':'#75e4b7',target?[6,4]:[]);
   }
  }
 }
 if(gestures.selected!==null&&!itemPos(gestures.selected,s))gestures.selected=null;
 presentation.draw(ctx,now);
 transfers=transfers.filter(t=>now-t.at<200);for(const t of transfers){const f=Math.max(0,Math.min(1,(now-t.at)/200));ctx.fillStyle='#8fd7ff';ctx.beginPath();ctx.arc(t.from.x+(t.to.x-t.from.x)*f,t.from.y+(t.to.y-t.from.y)*f,6,0,Math.PI*2);ctx.fill();}
 if(now<feedbackUntil&&feedback){rect(40,fieldTop()+8,280,23,'#18212c');text(feedback,180,fieldTop()+24,11,'#ffcaaa','center');}
 if(s.status==='ended'){rect(18,204,324,174,'#101820','#8d9fab');text('RUN ENDED',180,230,19,'#fff','center');text(s.reason,180,252,13,'#ffcaaa','center');text('Company quota: '+q.delivered+'/'+q.required,180,274,12,'#e4c782','center');text('Cargo sold: '+s.grossSale+'  |  Fines: '+s.penalty,180,297,13,'#dce6ee','center');text('Net earnings: '+s.payout+' credits',180,323,16,s.payout<0?'#ffcaaa':'#8fe0bc','center');text('Press Start / restart to try again',180,350,11,'#bdc9d1','center');}}
function loop(now){acc+=Math.min(.1,(now-(last||now))/1000);last=now;while(acc>=CFG.dt){if(game)game.tick();acc-=CFG.dt;}draw(now);requestAnimationFrame(loop);}requestAnimationFrame(loop);
