// Canvas presentation only: no authoritative game mutations or timers.
import {rockPieces} from './core.mjs';
const mineralStyles=Object.freeze({
 Fe:{fill:'#b7c8d6',edge:'#536f85',label:'#14222e',motif:'plates'},
 Cu:{fill:'#c98450',edge:'#f0b37c',label:'#28170e',motif:'veins'},
 C:{fill:'#252a32',edge:'#b1bac5',label:'#f5f7fa',motif:'cracks'},
 Fuel:{fill:'#82dabb',edge:'#337c6e',label:'#102e28',motif:'facets'},
 Steel:{fill:'#8faabd',edge:'#dceaf3',label:'#14222e',motif:'plates'},
 Engine:{fill:'#67515a',edge:'#e69b86',label:'#fff4e8',motif:'cracks'},
 Engine2:{fill:'#517d76',edge:'#9fe9d4',label:'#e8fff3',motif:'facets'}
});
const effectStyles=Object.freeze({
 joined:{color:'#9fe9d4',duration:260,kind:'ring'},
 merged:{color:'#9fe9d4',duration:360,kind:'ring'},
 bounce:{color:'#dbb17d',duration:220,kind:'burst'},
 scatter:{color:'#f0a36f',duration:350,kind:'burst'},
 partialExpired:{color:'#e6c77e',duration:350,kind:'burst'},
 gravityBurst:{color:'#9fe9d4',duration:550,kind:'burst'},
 quotaRejected:{color:'#e4c782',duration:260,kind:'burst'},
 mergeBlocked:{color:'#e6ae78',duration:260,kind:'ring'}
});
function tracePolygon(ctx,poly,r,ox=0,oy=0){
 ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x*r+ox,y*r+oy):ctx.moveTo(x*r+ox,y*r+oy));ctx.closePath();
}
function convexEnvelope(pieces){
 const pts=pieces.flat().slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const half=points=>{const out=[];for(const p of points){while(out.length>=2&&cross(out[out.length-2],out[out.length-1],p)<=0)out.pop();out.push(p);}return out.slice(0,-1);};
 return [...half(pts),...half(pts.slice().reverse())];
}
function drawOutline(ctx,points,r,color,width=1.5,padding=2){
 tracePolygon(ctx,points,r+padding);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke();
}
// Reusable perimeter progress: distance along the polygon, not vertex count.
function drawProgressPerimeter(ctx,points,r,fraction){
 const f=Math.max(0,Math.min(1,fraction));
 drawOutline(ctx,points,r,'#6a5a45',1.3,2.4);
 if(f===0)return;
 const scale=r+2.4,edges=points.map((a,i)=>Math.hypot(points[(i+1)%points.length][0]-a[0],points[(i+1)%points.length][1]-a[1]));
 let remaining=edges.reduce((n,e)=>n+e,0)*f;
 ctx.beginPath();ctx.moveTo(points[0][0]*scale,points[0][1]*scale);
 for(let i=0;i<points.length&&remaining>0;i++){
  const a=points[i],b=points[(i+1)%points.length],len=edges[i];if(!len)continue;
  const t=Math.min(1,remaining/len);ctx.lineTo((a[0]+(b[0]-a[0])*t)*scale,(a[1]+(b[1]-a[1])*t)*scale);remaining-=len;
 }
 ctx.strokeStyle=f<=.2?'#ff9b72':'#e6c77e';ctx.lineWidth=2;ctx.stroke();
}
function drawMotif(ctx,poly,r,style,ox,oy){
 ctx.save();tracePolygon(ctx,poly,r,ox,oy);ctx.clip();ctx.translate(ox,oy);
 const path=(coords,color,width)=>{ctx.beginPath();coords.forEach(([x,y],i)=>i?ctx.lineTo(x*r,y*r):ctx.moveTo(x*r,y*r));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
 if(style.motif==='plates'){
  ctx.fillStyle='rgba(255,255,255,.36)';ctx.fillRect(-r,-r,2*r,r*.37);
  path([[-1,-.32],[.55,-.32],[1,-.55]],'#8199ab',1.1);
  path([[-.85,.65],[.55,.65],[.92,.36]],'#8096a6',1.2);
 }else if(style.motif==='veins'){
  ctx.strokeStyle='#edb47e';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-r*.8,-r*.25);ctx.quadraticCurveTo(0,-r*.85,r*.85,-r*.28);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-r*.75,r*.5);ctx.quadraticCurveTo(0,r*.05,r*.8,r*.45);ctx.stroke();
 }else if(style.motif==='cracks'){
  path([[.55,-1],[.12,-.2],[-.5,.1],[0,1]],'#78818b',1.4);
  path([[.12,-.2],[1,-.25]],'#505c68',1);
 }else{
  path([[-.7,-.5],[.65,-.5]],'rgba(255,255,255,.5)',2);
 }
 ctx.restore();
}
function drawMineral(ctx,item,x,y,r=14,{selected=false,hint=null,now=0,reducedMotion=false}={}){
 const pieces=rockPieces(item),partial=item.units===2,parts=item.parts??pieces.map(()=>item);
 ctx.save();ctx.translate(x,y);
 if(partial){
  const envelope=convexEnvelope(pieces);
  if(Number.isFinite(item.stability))drawProgressPerimeter(ctx,envelope,r,item.stability);
  else drawOutline(ctx,envelope,r,'#e6c77e',1.6,2.4);
 }
 for(const [i,poly] of pieces.entries()){
  const style=mineralStyles[parts[i].shape]??mineralStyles[parts[i].family]??mineralStyles.Fe;
  // Subpixel cosmetic jiggle; the enclosing contour remains stationary.
  const dx=partial&&!reducedMotion?Math.sin(now*.008+item.id+i*Math.PI)*.65:0;
  const dy=partial&&!reducedMotion?Math.cos(now*.009+item.id+i*Math.PI)*.45:0;
  tracePolygon(ctx,poly,r,dx,dy);ctx.fillStyle=style.fill;ctx.fill();
  drawMotif(ctx,poly,r,style,dx,dy);
  tracePolygon(ctx,poly,r,dx,dy);ctx.strokeStyle=style.edge;ctx.lineWidth=1.3;ctx.stroke();
  if(partial&&!item.restorationTarget&&parts[0].family!==parts[1].family){const off=i===0?-.32:.32;ctx.font='bold 8px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=style.label;ctx.fillText(parts[i].family,off*r,off*r);}
 }
 if(selected)drawOutline(ctx,convexEnvelope(pieces),r,'#7bffce',2,partial?5:3);
 const label=item.family==='Engine'?(item.tier===1?'ENG ×':'ENG ✓'):item.family==='Fuel'?'FUEL':item.family==='Steel'?'STL':item.family+' '+item.tier;
 ctx.font='bold '+(r<10?'7':'10')+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 if(!partial||item.restorationTarget||parts[0].family===parts[1].family){ctx.fillStyle=(mineralStyles[parts[0].shape]??mineralStyles[item.family]??mineralStyles.Fe).label;ctx.fillText(r<10&&item.tier===1&&!['Fuel','Steel','Engine'].includes(item.family)?item.family:r<10&&item.family==='Fuel'?'F':label,0,partial?-1:0);}
 if(partial){
  ctx.fillStyle='#192128';ctx.fillRect(-10,r-7,20,10);ctx.font='9px system-ui';ctx.fillStyle='#f4d18c';ctx.fillText(item.stability===0?'WAIT':'2/3',0,r-2);
 }
 if(hint){
  const good=hint==='partial'||hint==='complete',hx=r*.88,hy=-r*.88;
  ctx.beginPath();ctx.arc(hx,hy,6,0,Math.PI*2);ctx.fillStyle='#192128';ctx.fill();
  ctx.strokeStyle=good?'#9fe9d4':'#e6ae78';ctx.lineWidth=1.5;ctx.stroke();
  ctx.beginPath();
  if(good){ctx.moveTo(hx-3,hy);ctx.lineTo(hx-1,hy+2);ctx.lineTo(hx+3,hy-3);}
  else{ctx.moveTo(hx-2.5,hy-2.5);ctx.lineTo(hx+2.5,hy+2.5);ctx.moveTo(hx+2.5,hy-2.5);ctx.lineTo(hx-2.5,hy+2.5);}
  ctx.stroke();
 }
 ctx.restore();
}
// Oblique view compresses only ground depth. Height is a pure visual
// query using simulation age; no extra mutable physics state.
const obliqueProjection=Object.freeze({
 factor:.72,
 ground(x,y,top,height){return {x,y:top+height*(1-this.factor)+y*this.factor};},
 inverse(x,y,top,height){return {x,y:(y-top-height*(1-this.factor))/this.factor};}
});
function dropHeight(item,time,reducedMotion=false){
 if(reducedMotion||item.droppedAt===undefined||item.gravityPoint!==undefined)return 0;
 let t=Math.max(0,time-item.droppedAt);
 const height=66+(item.id%5)*5,g=500,fall=Math.sqrt(2*height/g);
 if(t<fall)return Math.max(0,height-.5*g*t*t);
 t-=fall;let speed=g*fall*.44;
 for(let i=0;i<3;i++){
  const duration=2*speed/g;
  if(t<duration)return Math.max(0,speed*t-.5*g*t*t);
  t-=duration;speed*=.44;
 }
 return 0;
}
function shadowOpacity(height){return .13+.42*(1-Math.min(1,Math.max(0,height)/86));}
function drawGroundShadow(ctx,item,x,y,height){
 ctx.save();ctx.globalAlpha=shadowOpacity(height);ctx.fillStyle='#070b0e';
 ctx.beginPath();ctx.ellipse(x,y,item.r*.88,item.r*.36,0,0,Math.PI*2);ctx.fill();ctx.restore();
}
function createPresentationEffects({reducedMotion=false}={}){
 let effects=[];
 return {
  reset(){effects=[];},
  observe(event,now,top,project=null){
   const key=event.type==='failedContact'?(event.scattered?'scatter':'bounce'):event.type;
   const style=effectStyles[key],point=event.item??event;
   if(style&&Number.isFinite(point.x)&&Number.isFinite(point.y)){const p=project?project(point.x,point.y):{x:point.x,y:point.y+top};effects.push({style,x:p.x,y:p.y,at:now,depth:project?obliqueProjection.factor:1});}
  },
  draw(ctx,now){
   effects=effects.filter(e=>now-e.at<e.style.duration);
   for(const e of effects){
    const f=Math.max(0,(now-e.at)/e.style.duration),distance=reducedMotion?18:12+f*26;
    ctx.save();ctx.globalAlpha=1-f;ctx.strokeStyle=e.style.color;ctx.lineWidth=1.6;
    if(e.style.kind==='ring'||reducedMotion){ctx.beginPath();ctx.ellipse(e.x,e.y,distance,distance*e.depth,0,0,Math.PI*2);ctx.stroke();}
    else for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*distance,e.y+Math.sin(a)*distance*e.depth);ctx.lineTo(e.x+Math.cos(a)*(distance+5),e.y+Math.sin(a)*(distance+5)*e.depth);ctx.stroke();}
    ctx.restore();
   }
  }
 };
}
export {drawMineral,createPresentationEffects,obliqueProjection,dropHeight,shadowOpacity,drawGroundShadow};
