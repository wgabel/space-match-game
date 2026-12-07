import {createSession,CFG,rockPieces,rockHit} from './core.mjs';
import {conceptUiReady,drawConceptUi,tileConceptRail,drawConceptPanel,styleConceptControl} from './concept-ui.mjs';
// Draw at the game's fixed logical resolution, then explicitly upscale to
// physical display pixels. The simulation never depends on screen density.
const screenCanvas=document.querySelector('#game'),screenCtx=screenCanvas.getContext('2d'),viewportElement=screenCanvas.parentElement;
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
canvas.width=360;canvas.height=620;
const mode=document.querySelector('#mode'),level=document.querySelector('#level'),help=document.querySelector('#help'),stability=document.querySelector('#stability'),recipeMode=document.querySelector('#recipes');
let W=360;const H=620,top=65;
const compactHeight=306,compactGroundTop=32,rail=48;
const compact=()=>!!game?.cfg.centerDrop;
const viewHeight=()=>compact()?compactHeight:H;
const offsetX=()=>compact()?rail:0;
const viewWidth=()=>W+2*offsetX();
const fieldHeight=()=>game?.cfg.height??CFG.height;
const fieldTop=()=>compact()?compactGroundTop:top;
const fieldFloor=()=>compact()?compactGroundTop+fieldHeight()*.65:top+CFG.height;
const fieldClipTop=()=>compact()?0:top;
// 160 × 22.8 = 20% of the former 240 × 76 exposed area. The physical bin is unchanged.
const binRect=()=>({x:W/2-80,y:3,w:160,h:22.8});
function cargoCap(a,s){const b=binRect(),p=a.cargoPose;if(!p)return null;const r=p.r*.66;return {x:b.x+p.x/s.cargoBin.width*b.w,y:b.y+4+(p.y/s.cargoBin.height)*(b.h-8),r};}
const zones=[{target:'reactor',x:5,y:462,w:112,h:47},{target:'processor',x:124,y:462,w:112,h:47},{target:'repair',x:243,y:462,w:112,h:47},...Array.from({length:8},(_,index)=>({target:'cargo',index,x:6+(index%8)*44,y:535,w:40,h:35})),...Array.from({length:3},(_,index)=>({target:'reserve',index,x:123+index*44,y:579,w:40,h:34}))];
import {drawMineral,createPresentationEffects,obliqueDropPose,drawGroundShadow,createObliqueMotion,obliqueLocalPoint} from './presentation.mjs';
const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const presentation=createPresentationEffects({reducedMotion});
const obliqueMotion=createObliqueMotion({reducedMotion});
let game=null,frame=0,last=0,acc=0,feedback='',feedbackUntil=0,transfers=[],chuteFlash={};
// Keep the quota floor and machinery HUD at their original screen positions.
const depth=()=>game?.cfg.centerDrop ? .65 : 1;
const groundTop=()=>compact()?compactGroundTop:top+CFG.height*(1-depth());
const groundY=y=>groundTop()+y*depth();
// The comparison modes are presentation-only. Never quantize domain positions.
const pixelMotionSelect=document.querySelector('#pixel-motion');
const surfaceMotionSelect=document.querySelector('#surface-motion');
const viewportScaleSelect=document.querySelector('#viewport-scale');
const viewportScaleMode=()=>viewportScaleSelect?.value??'fit';
const ruggedSurface=()=>compact()&&game.cfg.surfaceMotion==='rugged';
const pixelMotionMode=()=>pixelMotionSelect?.value??'continuous';
const stableMotion=()=>ruggedSurface()||compact()&&['rigid','stepped'].includes(pixelMotionMode());
const sceneRasterScale=()=>compact()&&pixelMotionMode()==='dense'?2:1;
function comparisonPose(pose,kind){
 if(kind==='rigid')return {...pose,angle:0,scaleX:1,scaleY:.82,squash:1};
 if(kind==='stepped'){
  const step=Math.PI/36; // 5-degree discrete tumbling frames
  return {...pose,angle:Math.round(pose.angle/step)*step,scaleX:1,scaleY:.82,squash:1};
 }
 return pose;
}
function dropPose(a,s){
 if(ruggedSurface()){
  const drop=obliqueDropPose(a,s.time,reducedMotion);
  return {height:reducedMotion?0:Math.max(drop.height,a.surfaceHeight??0),angle:0,scaleX:1,scaleY:.82,squash:1};
 }
 return game.cfg.centerDrop?comparisonPose(obliqueMotion.pose(a,s.time),pixelMotionMode()):{height:0,squash:1,angle:0,scaleX:1,scaleY:1};
}
function spriteCenter(a,s,pose=dropPose(a,s)){
 const x=a.x,y=groundY(a.y)-pose.height;
 return stableMotion()?{x:Math.round(x),y:Math.round(y)}:{x,y};
}
const spriteY=(a,s)=>spriteCenter(a,s).y;
const fieldOrder=s=>game.cfg.centerDrop?[...s.items].sort((a,b)=>a.y-b.y||a.id-b.id):s.items;
const inside=(p,z)=>p.x>=z.x&&p.x<=z.x+z.w&&p.y>=z.y&&p.y<=z.y+z.h;
function activeZones(){
 return zones.filter(z=>!(compact()&&['reactor','repair','cargo','processor'].includes(z.target))&&!(z.target==='processor'&&(game?.mode==='gravity'||['direct','salvage'].includes(game?.cfg.recipeMode))))
  // Reserve slots live in the header, away from the physical repair aperture.
  .map(z=>!compact()?z:z.target==='reserve'?{...z,x:W-112+z.index*34,y:5,w:30,h:23}:z);
}
const zoneAt=p=>activeZones().find(z=>inside(p,z));
// Fit uses the largest aspect-preserving rectangle. Integer mode preserves
// the previous strict pixel policy; fill explicitly permits aspect distortion.
// All three modes use an integer physical-pixel destination and the same input map.
function pixelViewport(r,dpr,w,h,mode='fit'){
 const pixelWidth=Math.max(1,Math.round(r.width*dpr)),pixelHeight=Math.max(1,Math.round(r.height*dpr));
 const fit=Math.min(pixelWidth/w,pixelHeight/h);
 const scale=mode==='integer'&&fit>=1?Math.floor(fit):fit;
 const width=mode==='fill'?pixelWidth:Math.min(pixelWidth,Math.max(1,Math.round(w*scale)));
 const height=mode==='fill'?pixelHeight:Math.min(pixelHeight,Math.max(1,Math.round(h*scale)));
 return {pixelWidth,pixelHeight,width,height,x:Math.floor((pixelWidth-width)/2),y:Math.floor((pixelHeight-height)/2),scale,scaleX:width/w,scaleY:height/h,mode};
}
// Match both size and origin of the final canvas to device pixels.
function pixelCanvasBounds(stage,dpr){
 const left=Math.ceil(stage.left*dpr-1e-7),top=Math.ceil(stage.top*dpr-1e-7);
 const right=Math.floor((stage.left+stage.width)*dpr+1e-7),bottom=Math.floor((stage.top+stage.height)*dpr+1e-7);
 return {left:left/dpr,top:top/dpr,width:Math.max(1,right-left)/dpr,height:Math.max(1,bottom-top)/dpr};
}
function currentViewport(){
 const stage=viewportElement.getBoundingClientRect(),dpr=typeof devicePixelRatio==='number'&&devicePixelRatio>0?devicePixelRatio:1;
 const r=pixelCanvasBounds(stage,dpr);
 return {r,stage,dpr,...pixelViewport(r,dpr,viewWidth(),viewHeight(),viewportScaleMode())};
}
function pos(e){
 const v=currentViewport(),r=v.r;
 return {x:((e.clientX-r.left)*v.pixelWidth/Math.max(r.width,1)-v.x)*viewWidth()/v.width-offsetX(),y:((e.clientY-r.top)*v.pixelHeight/Math.max(r.height,1)-v.y)*viewHeight()/v.height};
}
function presentFrame(){
 const v=currentViewport();
 const css={left:v.r.left-v.stage.left,top:v.r.top-v.stage.top,width:v.r.width,height:v.r.height};
 for(const [key,value] of Object.entries(css)){const px=value+'px';if(screenCanvas.style[key]!==px)screenCanvas.style[key]=px;}
 if(screenCanvas.width!==v.pixelWidth)screenCanvas.width=v.pixelWidth;
 if(screenCanvas.height!==v.pixelHeight)screenCanvas.height=v.pixelHeight;
 screenCtx.imageSmoothingEnabled=false;
 screenCtx.fillStyle='#111820';screenCtx.fillRect(0,0,v.pixelWidth,v.pixelHeight);
 screenCtx.drawImage(canvas,v.x,v.y,v.width,v.height);
}
function cargoItemAt(p,s){if(!s.cargoBin)return null;const b=binRect();if(!inside(p,b))return null;return s.cargo.filter(a=>a?.cargoPose).sort((a,b)=>a.cargoPose.y-b.cargoPose.y||a.id-b.id).reverse().find(a=>{const c=cargoCap(a,s);return Math.abs(p.x-c.x)<=c.r+3&&p.y>=Math.max(b.y+1,c.y-c.r)-3&&p.y<=Math.min(b.y+b.h-3,c.y-c.r*.22)+3&&c.y-c.r*.22>=b.y+1&&c.y-c.r<=b.y+b.h-3;})??null;}
function itemAt(p,s){const z=zoneAt(p);if(z?.target==='cargo'||z?.target==='reserve')return s[z.target][z.index];if(compact()&&inside(p,binRect()))return cargoItemAt(p,s);if(p.y<fieldClipTop()||p.y>fieldFloor())return null;const items=[...fieldOrder(s)].reverse();if(game.cfg.centerDrop){return items.find(a=>{const pose=dropPose(a,s),center=spriteCenter(a,s,pose),local=obliqueLocalPoint(a,{x:p.x+a.x-center.x,y:p.y},center.y,pose);return rockHit(a,local.x,local.y);})??items.find(a=>rockHit(a,p.x,(p.y-groundTop())/depth(),4));}return items.find(a=>rockHit(a,p.x,p.y-top))??items.find(a=>rockHit(a,p.x,p.y-top,5));}
function itemPos(id,s){const a=s.items.find(a=>a.id===id);if(a)return spriteCenter(a,s);for(const target of ['cargo','reserve']){const i=s[target].findIndex(a=>a?.id===id);if(i>=0){if(compact()&&target==='cargo'){const c=cargoCap(s.cargo[i],s);return c?{x:c.x,y:Math.max(binRect().y+1,c.y-c.r*.55)}:null;}const z=activeZones().find(z=>z.target===target&&z.index===i);return z?{x:z.x+z.w/2,y:z.y+z.h/2}:null;}}return null;}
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
  else if(!g.moved){if(game.mode==='gravity'&&g.field)game.placeGravity(p.x,p.y-top);else if(game.get(item)?.family==='Rock'){game.strikeRock(item);this.selected=null;}else if(game.mode==='line')game.nudge(item);else this.selected=this.selected===item?null:item;}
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
screenCanvas.addEventListener('pointerdown',e=>{if(!game)return;screenCanvas.setPointerCapture(e.pointerId);gestures.down(pos(e),e.pointerId,game.snapshot());});
screenCanvas.addEventListener('pointermove',e=>{if(game)gestures.move(pos(e),e.pointerId,game.snapshot());});
screenCanvas.addEventListener('pointerup',e=>{if(game)gestures.up(pos(e),e.pointerId,game.snapshot());});
screenCanvas.addEventListener('pointercancel',()=>gestures.reset());
screenCanvas.addEventListener('lostpointercapture',()=>gestures.reset());
function catalogGuide(catalog){
 const describe=entries=>entries.map(e=>(e.count>1?e.count+' × ':'')+e.name).join(' + ');
 const lines=['','MINERAL GUIDE','Ferron — blue-grey, structural repairs.','Voltrium — orange, conductive mineral.','Pyronite — dark red, reactor energy.'];
 if(catalog.deposits.length)lines.push('','ORE DEPOSITS',...catalog.deposits.map(d=>d.name+' → '+d.contents.map(f=>catalog.form(f,1).name).join(' + ')));
 lines.push('','MANUFACTURING',...catalog.recipeGuide.map(r=>describe(r.inputs)+' → '+describe(r.outputs)));
 return lines.join('\n');
}
function start(){if(mode.value==='gravity')recipeMode.value='direct';else if(mode.value==='oblique'&&['salvage','mixed'].includes(recipeMode.value))recipeMode.value='direct';else if(recipeMode.value==='salvage')mode.value='fling';game=createSession({mode:mode.value==='oblique'?'fling':mode.value,level:Number(level.value),seed:42,config:{partialLifetime:Number(stability.value),recipeMode:recipeMode.value,centerDrop:mode.value==='oblique',...(mode.value==='oblique'?{width:560,roughIntake:true,finiteIntake:true,physicalCapacity:true,surfaceMotion:surfaceMotionSelect?.value??'sliding'}: {})}});W=game.cfg.width;canvas.width=viewWidth();canvas.height=viewHeight();gestures.reset();gestures.selected=null;transfers=[];presentation.reset();obliqueMotion.reset();if(compact())obliqueMotion.sample(game.items,game.time);feedback='';chuteFlash={};acc=0;game.subscribe(e=>{presentation.observe(e,performance.now(),groundTop(),depth());if(compact()){if(e.item&&(e.type==='merged'||e.type==='joined'))obliqueMotion.kick(e.item,game.time,e.type==='merged'?.85:.55);const target=e.type==='quotaDelivered'||e.type==='quotaRejected'||e.type==='quotaWrong'?'quota':e.target;if(target&&['reactor','repair','cargo','quota'].includes(target))chuteFlash[target]={at:performance.now(),bad:e.type==='chuteRejected'||e.type==='quotaRejected'||e.type==='quotaWrong'};}if(e.type==='routed'&&game.cfg.centerDrop&&['reactor','repair','cargo'].includes(e.target))feedback=e.target==='reactor'?'REACTOR REFUELED':e.target==='repair'?'HULL REPAIRED':'CARGO STORED';else if(e.type==='chuteRejected')feedback='CHUTE REJECTED — ITEM RETAINED';else if(e.type==='attack')feedback='PIRATE ATTACK — repair hull';else if(e.type==='rejected')feedback=e.reason;else if(e.type==='gravityBurst')feedback=e.count?e.count+' MERGE'+(e.count===1?'':'S')+'!  ·  '+e.captured+' GATHERED':'NO RECIPE — ITEMS RELEASED';else if(e.type==='merged')feedback='MADE '+e.item.name.toUpperCase();else if(e.type==='mergeBlocked')feedback='NO SPACE — ITEMS RETAINED';else if(e.type==='joined')feedback='2/3 — KEEP GOING';else if(e.type==='partialExpired')feedback='MERGE EXPIRED — ITEMS RELEASED';else if(e.type==='quotaDelivered')feedback=e.delivered===e.required?'QUOTA COMPLETE — CHUTE CLOSED':'QUOTA DELIVERY ACCEPTED';else if(e.type==='quotaRejected'){feedback='QUOTA REJECTED — ITEM RETAINED';}else if(e.type==='quotaWrong')feedback='WRONG SHOT — ITEM RETAINED · FINE';else if(e.type==='failedContact'){feedback=e.scattered?'MERGE BROKEN — ITEMS SCATTERED':'INCOMPATIBLE — BOUNCE';}else return;feedbackUntil=performance.now()+1500;});help.textContent=mode.value==='oblique'?'Break incoming ore deposits with two taps or strong deliberate impacts to extract minerals. Fling Pyronite or Flux cells left into the reactor; fling Ferron right into the repair chute when damaged. Fling complete items up into cargo; drag stored items back to the field. Reserve remains at the side. The processor is removed from this mode.':mode.value==='gravity'?'Tap the field to place gravity points. Drag individual items to cargo, reactor or repair. Two points recharge independently; gather several recipes per burst.':mode.value==='line'?'Draw through 3 compatible ores. Tap to nudge. Drag to machines or cargo.':'Pull back within the field to shoot. Heavier items need a longer pull. Drag to a machine or cargo slot to transfer. Wrong impacts bounce or scatter partial merges.';if(game.mode!=='gravity'&&game.cfg.recipeMode!=='legacy')help.textContent+=' Select a partial for recipe hints.';if(game.cfg.recipeMode==='salvage')help.textContent+=' Hit the damaged engine with a Ferron plate and a Conductor. Sell the restored engine in cargo. The engine cannot be flung.';if(game.mode==='fling'&&game.cfg.partialLifetime>0)help.textContent+=' Partial merges expire after 20s.';help.textContent+=' Only required items pass the quota chute; three wrong active shots into it end the run. P26: viewport Fit maximizes the game without distortion; Integer preserves strict pixel scaling; Fill stretches to the entire play area. P25: surface motion selects rugged metal-floor hops or the original sliding profile at restart. Rugged uses rigid sprites; A–D transform comparison is available in sliding mode (C retains 2× raster). Intake: P20.'+(game.cfg.finiteIntake?' The top ore icon and pixel counter show remaining scheduled deposits; the bar shows the remaining supply. Red center ring and amber pause mean the central intake is blocked, not depleted. Clear the center; there is no fixed field item limit. Empty grey counter means no more ore; you can still process the field.':'')+'\n'+catalogGuide(game.catalog);}
styleConceptControl(document.querySelector('#restart'),'restart');
styleConceptControl(document.querySelector('summary'),'settings');
const fullscreenButton=document.querySelector('#fullscreen');
if(fullscreenButton)fullscreenButton.onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();return;}await document.documentElement.requestFullscreen();if(typeof screen!=='undefined'&&screen.orientation?.lock)await screen.orientation.lock('landscape');}catch{/* Browser may refuse fullscreen/orientation; manual rotation still works. */}};
if(pixelMotionSelect)pixelMotionSelect.onchange=()=>{gestures.reset();};
if(viewportScaleSelect)viewportScaleSelect.onchange=()=>{gestures.reset();};
const reportBox=document.querySelector('#report');
 document.querySelector('#report-button').onclick=()=>{
  reportBox.value=game?JSON.stringify({...game.playtestReport(),rendering:{surfaceMotion:game.cfg.surfaceMotion,motion:pixelMotionMode(),sceneScale:sceneRasterScale(),devicePixelRatio:currentViewport().dpr,displayScale:currentViewport().scale,viewportMode:viewportScaleMode(),displayScaleX:currentViewport().scaleX,displayScaleY:currentViewport().scaleY}},null,2):'Start a run first.';
  reportBox.hidden=false;reportBox.select();
 };
 document.querySelector('#restart').onclick=()=>{reportBox.hidden=true;reportBox.value='';const menu=document.querySelector('details');if(menu)menu.open=false;start();};
function rect(x,y,w,h,fill,stroke){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);}}
function text(t,x,y,size=11,color='#dce6ee',align='left'){ctx.font=size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y);}
function line(points,color,dash=[]){if(points.length<2)return;ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);}
// The same logical apertures determine admission and projected drawing.
function flashColor(target,base,now){const f=chuteFlash[target];return f&&now-f.at<450?(f.bad?'#f47d73':'#d6ffbb'):base;}
// Paint only decorative pixels outside or on the existing wall strips.
function conceptVerticalRail(x,y,w,h){
 if(h<=0)return;ctx.save();ctx.translate(x+w,y);ctx.rotate(Math.PI/2);tileConceptRail(ctx,0,0,h,w);ctx.restore();
}
function drawConceptFloor(x,y,w,h){
 if(!conceptUiReady())return;
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.globalAlpha=.45;
 for(let row=y;row<y+h;row+=54)for(let col=x;col<x+w;col+=120)drawConceptUi(ctx,'floor',col,row,120,54);
 ctx.restore();
}
// The art and dynamic overlays use the same projected chute geometry.
function machineHudRects(c){
 const mid=(groundY(c.start)+groundY(c.end))/2,left=c.side==='left';
 return {chamber:{x:left?-28:W,y:Math.round(mid-43),w:28,h:86},
  gauge:{x:left?-48:W+28,y:Math.round(mid-36),w:20,h:72},mid,iconX:left?-14:W+14};
}
function drawIndustrialSurround(){
 // Outer wall art stays outside the physical board and never clips a shot.
 const floor=fieldFloor();
 for(const x of [-rail,W])rect(x,0,rail,compactHeight,'#19232c');
 tileConceptRail(ctx,-rail,0,W+rail*2,5);
 tileConceptRail(ctx,-rail,compactHeight-5,W+rail*2,5);
 for(const x of [-rail,W+rail-6])conceptVerticalRail(x,5,6,compactHeight-10);
 for(const right of [false,true])for(const bottom of [false,true]){
  ctx.save();ctx.translate(right?W+rail:-rail,bottom?compactHeight:0);
  ctx.scale(right?-1:1,bottom?-1:1);
  drawConceptUi(ctx,'corner',0,0,18,24);ctx.restore();
 }
 // Short wall caps connect the physical boundaries to the outer shell.
 for(const x of [-rail,W]){tileConceptRail(ctx,x,groundTop()-3,rail,7);tileConceptRail(ctx,x,floor-3,rail,7);}
}
function drawReserveDock(){
 drawConceptPanel(ctx,'supply',W-118,1,118,29,9);
}
function drawSideChutes(s,now){
 for(const c of s.sideChutes){
  const left=c.side==='left',x=left?0:W-5,y=groundY(c.start),end=groundY(c.end),color=flashColor(c.target,c.target==='reactor'?'#65dcd4':c.open?'#ffbf72':'#667581',now);
  rect(x,groundTop(),5,y-groundTop(),'#71818e');
  rect(x,end,5,fieldFloor()-end,'#71818e');
  if(compact()){conceptVerticalRail(left?-5:W-5,groundTop(),10,y-groundTop());conceptVerticalRail(left?-5:W-5,end,10,fieldFloor()-end);}
  rect(left?0:W-13,y,13,end-y,c.open?'#0c121a':'#303a43');
  rect(left?0:W-13,y,13,3,color);rect(left?0:W-13,end-3,13,3,color);
  if(!c.open)for(let k=y+7;k<end-3;k+=8)rect(x,k,5,3,color);
  const {mid,iconX:ix,chamber}=machineHudRects(c);
  if(compact())drawConceptUi(ctx,left?'reactor':'repair',chamber.x,chamber.y,chamber.w,chamber.h);
  drawMineral(ctx,{family:left?'Fuel':'Fe',tier:1,units:1},ix,mid-8,10,{visualOnly:true,reducedMotion:true});
  if(left)drawMineral(ctx,{family:'C',tier:1,units:1},ix,mid+14,9,{visualOnly:true,reducedMotion:true});
  else for(let i=0;i<Math.min(5,s.breach);i++)rect(ix-10+i*4,mid+10,3,7,color);
  if(!c.open){line([{x:ix-9,y:mid-16},{x:ix+9,y:mid+1}],color);line([{x:ix+9,y:mid-16},{x:ix-9,y:mid+1}],color);}
 }
}
function drawCargoBin(s,now){
 const b=binRect(),c=s.cargoBin,edge='#71818e',color=flashColor('cargo',c.open?'#a1dfba':'#d39b76',now);
 if(compact())drawConceptPanel(ctx,'cargo',b.x-14,0,b.w+28,31,18);
 rect(b.x,b.y,b.w,b.h,'#0b1118',edge);
 ctx.save();ctx.beginPath();ctx.rect(b.x+1,b.y+1,b.w-2,b.h-2);ctx.clip();
 for(const a of s.cargo.filter(p=>p?.cargoPose).sort((a,b)=>a.cargoPose.y-b.cargoPose.y||a.id-b.id)){
  const p=cargoCap(a,s);ctx.save();ctx.beginPath();
  // Only a narrow upper cap is exposed above the dark recessed rim.
  ctx.rect(p.x-p.r-1,p.y-p.r,p.r*2+2,p.r*.78);ctx.clip();
  drawMineral(ctx,a,p.x,p.y,p.r,{visualOnly:true,reducedMotion:true});ctx.restore();
 }
 ctx.restore();rect(b.x,b.y+b.h-3,b.w,3,edge);
 const y=groundTop();rect(0,y,c.left,4,edge);rect(c.right,y,W-c.right,4,edge);
 if(compact()){tileConceptRail(ctx,0,y-3,c.left,7);tileConceptRail(ctx,c.right,y-3,W-c.right,7);}
 rect(c.left,y-4,c.right-c.left,8,c.open?'#0c121a':'#303a43');
 rect(c.left,y-4,3,8,color);rect(c.right-3,y-4,3,8,color);
 for(let i=0;i<s.cargo.length;i++)rect(W/2-20+i*5,y-12,4,3,s.cargo[i]?color:'#374653');
}
function coinTally(value,x,y,color){
 // One large square = ten credits, one small square = one credit. No numeric labels.
 const n=Math.max(0,Math.floor(value));
 for(let i=0;i<Math.min(15,Math.floor(n/10));i++)rect(x+(i%5)*6,y+Math.floor(i/5)*6,5,5,color);
 const row=Math.ceil(Math.min(15,Math.floor(n/10))/5)*6;if(n>=160)rect(x+30,y,3,5,color);
 for(let i=0;i<n%10;i++)rect(x+(i%5)*6,y+row+Math.floor(i/5)*4,3,3,color);
}
// Pixel numerals, not canvas text. The counter is exact even when the
// bar is only a proportional overview. Leave the cargo hatch unobstructed.
const supplyDigits=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];
function supplyNumber(value,x,y,color,scale=2){
 for(const [i,d] of String(value).split('').entries())for(const [j,p] of supplyDigits[Number(d)].split('').entries())if(p==='1')rect(x+i*4*scale+j%3*scale,y+Math.floor(j/3)*scale,scale,scale,color);
}
function supplyStyle(state){
 if(state==='full'||state==='blocked')return {color:'#e4b37b',mark:'pause'};
 if(state==='exhausted'||state==='stopped')return {color:'#71818e',mark:'stop'};
 return {color:'#9fe9d4',mark:'arrow'};
}
function drawIntakeSupply(intake){
 if(intake.budget===null)return;
 const {color,mark}=supplyStyle(intake.state),x=8,y=8;
 drawConceptPanel(ctx,'supply',0,1,174,29,9);
 // Neutral ore symbol: it denotes any deposit rather than a specific mineral.
 rect(x+3,y+1,9,3,'#9b8c81');rect(x+1,y+4,13,7,'#766a60');rect(x+4,y+11,8,2,'#514b49');rect(x+4,y+4,4,3,'#c7b8a7');
 if(mark==='pause'){rect(x+17,y+3,3,9,color);rect(x+23,y+3,3,9,color);}
 else if(mark==='stop'){rect(x+17,y+5,9,5,color);}
 else{rect(x+20,y+1,3,7,color);rect(x+17,y+7,9,2,color);rect(x+19,y+9,5,2,color);rect(x+20,y+11,3,2,color);}
 supplyNumber(intake.dropsLeft,x+32,y,mark==='arrow'?'#f4eee3':color,3);
 const ratio=intake.budget?Math.max(0,Math.min(1,intake.dropsLeft/intake.budget)):0;
 // Exact numeral, proportional segmented fill. No baked sample number.
 for(let i=0;i<12;i++){const bx=x+72+i*7;rect(bx,y+3,6,10,'#314450');const fraction=Math.max(0,Math.min(1,ratio*12-i));if(fraction>0)rect(bx,y+3,Math.max(1,Math.round(6*fraction)),10,color);}
}
function drawVisualHud(s){
 for(const c of s.sideChutes){
  const {gauge:g}=machineHudRects(c),isEnergy=c.target==='reactor',key=isEnergy?'energy':'shield';
  const n=Math.max(0,Math.min(1,(isEnergy?s.energy:s.hull)/100)),color=isEnergy?'#ffd078':s.breach?'#e27164':'#72eadf';
  if(!drawConceptUi(ctx,key,g.x,g.y,g.w,g.h)){
   rect(g.x,g.y,g.w,g.h,'#19232c','#71818e');
   // The fallback retains a distinct energy bolt/shield and dynamic segments.
   ctx.fillStyle=color;ctx.beginPath();
   const x=g.x+g.w/2,y=g.y+5;
   if(isEnergy){ctx.moveTo(x+2,y);ctx.lineTo(x-5,y+10);ctx.lineTo(x,y+10);ctx.lineTo(x-2,y+17);ctx.lineTo(x+6,y+6);ctx.lineTo(x+1,y+6);}
   else{ctx.moveTo(x-6,y+2);ctx.lineTo(x+6,y+2);ctx.lineTo(x+5,y+11);ctx.lineTo(x,y+16);ctx.lineTo(x-5,y+11);}
   ctx.closePath();ctx.fill();
  }
  const top=Math.round((isEnergy?19:17)*g.h/54),bottom=Math.round(45*g.h/54),bx=g.x+6,bw=g.w-12;
  for(let i=0;i<6;i++){
   const low=Math.round(g.y+bottom-i*(bottom-top)/6),high=Math.round(g.y+bottom-(i+1)*(bottom-top)/6);
   const sh=Math.max(1,low-high-1),f=Math.max(0,Math.min(1,n*6-i));
   rect(bx,high,bw,sh,'#34414a');
   if(f>0){const filled=Math.max(1,Math.round(sh*f));rect(bx,high+sh-filled,bw,filled,color);}
  }
 }
 // Keep cargo value and fines separate, outside the chamber and recipe dock.
 const gross=s.status==='ended'?s.grossSale:s.value, fines=s.status==='ended'?s.penalty:s.quota.pendingFine;
 coinTally(gross,-40,72,'#e4c782');coinTally(fines,W+9,239,'#e27164');
 if(s.status==='ended'){const c=s.payout<0?'#e27164':'#75e4b7';coinTally(Math.abs(s.payout),W+9,270,c);}
}
function drawQuotaIcons(s,now){
 const q=s.quota,x=W/2,y=Math.ceil(fieldFloor())+1,color=flashColor('quota',q.open?'#e4c782':'#75e4b7',now);
 const height=compactHeight-y;
 if(height<1)return;
 drawConceptPanel(ctx,'quota',x-62,y,124,height,12);
 const cy=y+Math.floor(height/2);
 drawMineral(ctx,{family:q.family,tier:q.tier,units:1},x-44,cy,Math.min(7,Math.floor(height/2)-1),{visualOnly:true,reducedMotion:true});
 // Reserve independent space for delivery and error indicators.
 const count=Math.min(q.required,12),step=Math.min(6,Math.floor(58/Math.max(1,count)));
 for(let i=0;i<count;i++)rect(x-30+i*step,cy-3,step-1,6,i<q.delivered?color:'#374653');
 for(let i=0;i<Math.min(q.wrongLimit,4);i++)rect(x+32+i*5,cy-3,4,6,i<q.wrong?'#e27164':'#374653');
}
function drawRecipeDock(options){
 // Persistent side rail, not a popup over the field.
 options.forEach((option,i)=>{
  const y=205+i*43,x=-24;
  if(option.missing[0])drawMineral(ctx,option.missing[0],x-9,y,8,{visualOnly:true,reducedMotion:true});
  if(option.missing[1])drawMineral(ctx,option.missing[1],x+9,y,8,{visualOnly:true,reducedMotion:true});
  line([{x,y:y+8},{x,y:y+14}], '#e6c77e');
  if(option.outputs[0])drawMineral(ctx,option.outputs[0],x,y+24,9,{visualOnly:true,reducedMotion:true});
 });
}
function drawScene(now){ctx.imageSmoothingEnabled=false;rect(0,0,viewWidth(),viewHeight(),'#192128');if(!game){return;}ctx.save();ctx.translate(offsetX(),0);const s=game.snapshot(),q=s.quota,floor=fieldFloor();
 if(compact()){
  drawIndustrialSurround();
  drawVisualHud(s);drawReserveDock();
 }else{
  text('ENERGY '+Math.ceil(s.energy)+'%',7,14);text('HULL '+Math.ceil(s.hull)+'%',188,14);rect(7,20,165,8,'#374653');rect(7,20,165*s.energy/100,8,'#77c6a5');rect(188,20,165,8,'#374653');rect(188,20,165*s.hull/100,8,s.breach?'#e27164':'#77c6a5');text(s.breach?'PIRATES — repair demand: '+s.breach+' Ferron units':'LEVEL '+s.level+' · '+s.levelName.toUpperCase()+'  •  '+Math.floor(s.time)+'s',7,45,11,s.breach?'#ff9383':'#aab9c5');
  text('QUOTA '+q.name+'  '+q.delivered+'/'+q.required+'    ERRORS '+q.wrong+'/'+q.wrongLimit,7,58,11,q.open?'#e4c782':'#75e4b7');
 }
 rect(0,groundTop(),W,CFG.height*depth(),'#263641','#566a7a');
 if(compact())drawConceptFloor(0,groundTop()+1,W,fieldFloor()-groundTop()-2);
 ctx.save();ctx.beginPath();ctx.rect(0,fieldClipTop(),W,fieldFloor()-fieldClipTop());ctx.clip();
 // The intake is part of the same playfield; dropping from above is a visual effect, not another wall.
 if(s.centerDrop){
  ctx.beginPath();ctx.ellipse(W/2,groundY(fieldHeight()/2),s.intake.radius,s.intake.radius*depth(),0,0,Math.PI*2);ctx.fillStyle='#293943';ctx.fill();ctx.strokeStyle='#526c7c';ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
  const blocked=s.intake.state==='full'||s.intake.state==='blocked',inactive=s.intake.state==='exhausted'||s.intake.state==='stopped';
  const fill=inactive||blocked?1:Math.max(0,Math.min(1,1-s.intake.remaining/s.intake.interval));ctx.beginPath();ctx.ellipse(W/2,groundY(fieldHeight()/2),s.intake.radius,s.intake.radius*depth(),0,-Math.PI/2,-Math.PI/2+fill*2*Math.PI);ctx.strokeStyle=blocked?'#f05f59':inactive?supplyStyle(s.intake.state).color:'#65dcd4';ctx.lineWidth=blocked?(reducedMotion?2:2+Math.floor(now/220)%2*2):1;ctx.stroke();ctx.lineWidth=1;
 }else{
 rect(0,top,W,s.intake.height,'#293943');
 ctx.strokeStyle='#526c7c';ctx.lineWidth=1;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(0,top+s.intake.height);ctx.lineTo(W,top+s.intake.height);ctx.stroke();ctx.setLineDash([]);
 text('DROP AREA',8,top+12,9,'#a6bbc9');
 text(s.intake.state==='full'||s.intake.state==='blocked'?'INTAKE FULL':'NEXT '+Math.ceil(s.intake.remaining)+'s',W-8,top+12,9,'#a6bbc9','right');
 }
 const aim=gestures.g;
 if(s.gravity)for(const p of s.gravity.points){const y=p.y+top;ctx.beginPath();ctx.arc(p.x,y,s.gravity.radius,0,Math.PI*2);ctx.fillStyle='rgba(117,223,183,.12)';ctx.fill();ctx.strokeStyle='#75dfb7';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(p.x,y,s.gravity.radius,-Math.PI/2,-Math.PI/2+2*Math.PI*p.progress);ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(p.x,y,4,0,Math.PI*2);ctx.fillStyle='#b8ffe5';ctx.fill();text(p.blocked?'WAIT':p.count+'/'+s.gravity.capacity,p.x,y-12,10,'#b8ffe5','center');}
 const aimSource=game.mode==='fling'&&aim?.moved&&aim.field&&!zoneAt(aim.point)&&game.shotPreview(aim.ids[0],aim.point.x-aim.start.x,(aim.point.y-aim.start.y)/depth())?aim.ids[0]:null;
 if(s.centerDrop)for(const a of s.items)drawGroundShadow(ctx,a.x,groundY(a.y),a.r,dropPose(a,s).height,depth());
 for(const a of fieldOrder(s)){
  if(s.centerDrop){
   const pose=dropPose(a,s),selected=gestures.g?.ids.includes(a.id)||gestures.selected===a.id;
   if(selected){ctx.beginPath();ctx.ellipse(a.x,groundY(a.y),a.r+3,(a.r+3)*depth(),0,0,Math.PI*2);ctx.strokeStyle='#7bffce';ctx.lineWidth=1.5;ctx.stroke();}
   const center=spriteCenter(a,s,pose);ctx.save();ctx.translate(center.x,center.y);ctx.rotate(pose.angle);ctx.scale(pose.scaleX,pose.scaleY);drawMineral(ctx,a,0,0,a.r,{selected,hint:aimSource===null?null:game.contactPreview(aimSource,a.id),now,reducedMotion:true,visualOnly:true,stableFrames:stableMotion()});ctx.restore();continue;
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
 if(s.cargoBin){drawCargoBin(s,now);drawSideChutes(s,now);drawIntakeSupply(s.intake);}else rect(0,groundTop(),W,3,'#71818e');
 if(q.open){rect(0,floor-3,q.left,6,'#71818e');rect(q.right,floor-3,W-q.right,6,'#71818e');rect(q.left,floor-8,q.right-q.left,11,'#101820');rect(q.left,floor-8,3,11,'#e4c782');rect(q.right-3,floor-8,3,11,'#e4c782');if(!compact())text('▼ '+q.name,(q.left+q.right)/2,floor-12,10,'#e4c782','center');}else{rect(0,floor-3,W,6,'#71818e');if(!compact())text('QUOTA COMPLETE',180,floor-12,10,'#75e4b7','center');}if(compact()){
  if(q.open){tileConceptRail(ctx,0,floor-3,q.left,8);tileConceptRail(ctx,q.right,floor-3,W-q.right,8);}
  else tileConceptRail(ctx,0,floor-3,W,8);
  drawConceptUi(ctx,'hazard',W/2-99,floor+5,35,12);drawConceptUi(ctx,'hazard',W/2+64,floor+5,35,12);
  drawQuotaIcons(s,now);
 }
 for(const z of activeZones()){const a=z.target==='cargo'||z.target==='reserve'?s[z.target][z.index]:null;rect(z.x,z.y,z.w,z.h,compact()?'#111b24':z.target==='repair'&&s.breach?'#603b38':'#30404c',compact()?'#899aa6':'#647788');if(compact()&&!a){rect(z.x+2,z.y+2,z.w-4,2,'#536675');rect(z.x+2,z.y+z.h-4,z.w-4,2,'#1c2a35');}if(a)drawMineral(ctx,a,z.x+z.w/2,z.y+z.h/2,compact()?10:13,{now,reducedMotion,visualOnly:compact()});else if(z.target==='reactor') {text('REACTOR',z.x+z.w/2,z.y+17,11,'#e1e9ed','center');text('Pyronite / Flux',z.x+z.w/2,z.y+33,10,'#9cc9bb','center');}else if(z.target==='processor'){text('PROCESSOR',z.x+z.w/2,z.y+17,11,'#e1e9ed','center');text(s.processor?'Needs '+(s.processor.family==='C'?'Voltrium':'Pyronite'):'Pyronite + Voltrium',z.x+z.w/2,z.y+33,10,'#9cc9bb','center');}else if(z.target==='repair'){text('REPAIR',z.x+z.w/2,z.y+17,11,'#e1e9ed','center');text(s.breach?'Ferron · '+s.breach:'No damage',z.x+z.w/2,z.y+33,10,'#ecc6bd','center');}}
 if(!compact()){text('CARGO '+s.cargo.filter(Boolean).length+'/'+s.cargo.length+'  ·  '+s.value+' credits  ·  Fines '+q.pendingFine,7,529);text('RESERVE',7,598);}
 // Show contextual missing ingredients and result icons in unused processor area
 // in direct mode, or on a compact strip above the field's bottom boundary.
 const chosen=gestures.g?.ids[0]??gestures.selected;
 const chosenBody=s.items.find(a=>a.id===chosen);
 if((chosenBody?.units===2||chosenBody?.restorationTarget)&&s.recipeMode!=='legacy'){
  const options=game.recipeOptions(chosen).slice(0,2);
  if(compact())drawRecipeDock(options);else if(options.length){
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
 if(!compact()&&now<feedbackUntil&&feedback){rect(40,fieldTop()+8,280,23,'#18212c');text(feedback,180,fieldTop()+24,11,'#ffcaaa','center');}
 if(compact()&&s.status==='ended'){ctx.strokeStyle='#e27164';ctx.lineWidth=3;ctx.strokeRect(1,groundTop()+1,W-2,fieldFloor()-groundTop()-2);}else if(s.status==='ended'){rect(18,204,324,174,'#101820','#8d9fab');text('RUN ENDED',180,230,19,'#fff','center');text(s.reason,180,252,13,'#ffcaaa','center');text('Company quota: '+q.delivered+'/'+q.required,180,274,12,'#e4c782','center');text('Cargo sold: '+s.grossSale+'  |  Fines: '+s.penalty,180,297,13,'#dce6ee','center');text('Net earnings: '+s.payout+' credits',180,323,16,s.payout<0?'#ffcaaa':'#8fe0bc','center');text('Press Start / restart to try again',180,350,11,'#bdc9d1','center');}ctx.restore();}
function draw(now){
 const scale=sceneRasterScale(),width=viewWidth()*scale,height=viewHeight()*scale;
 if(canvas.width!==width)canvas.width=width;
 if(canvas.height!==height)canvas.height=height;
 // All scene coordinates and pointer mapping remain in logical units.
 ctx.setTransform(scale,0,0,scale,0,0);
 drawScene(now);presentFrame();
}
function loop(now){acc+=Math.min(.1,(now-(last||now))/1000);last=now;while(acc>=CFG.dt){if(game){game.tick();if(compact())obliqueMotion.sample(game.items,game.time);}acc-=CFG.dt;}draw(now);requestAnimationFrame(loop);}requestAnimationFrame(loop);
