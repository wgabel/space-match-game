// Canvas presentation only: no authoritative game mutations or timers.
import {rockPieces} from './core.mjs';
import {conceptSpriteSource} from './concept-sprites.mjs';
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
// Transparent, palette-limited 20–28px sprites cropped from the approved
// pixel concept sheet. Embedded once so the standalone build stays offline.
const pixelSpriteData=Object.freeze({"Fe":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAbCAMAAABY1h8eAAAASFBMVEXh3+yOjKeBfpwXFR3Bv9UgGSsBAQFYVXE4Nky3tc5NS2WYlrGrqMQqKDmKiKVFQ1tqZ4R3dZAvLUFgXntBPldnZn2jobzNzONRyTplAAAAGHRSTlP//////wD///////////////////////9BUS7PAAABWUlEQVR42n3S2XYDIQgAUCYpIiigzvb/f1psJ2l6uvjmuQKKAP6z4NsuzfUHJjiX5ZZ+w5QMoJu19BMT88GwWqxHangW65WZxBqZySumVMq+Mu+Nmd9I9LrWhed5WyUDcykV6E6VH5hOjmJEDmFlqXBnri8I1EjrjDuMO1aWJ0ZQbzhzshUYii1/YaPchaGyRX4dpEiC6cJVyLFb6AmKMgjFL0yYt4xkvXvZcZMtdr1LPGii5aG51k7edEimjLFzosDUFtuUS10yrUphGY/CIh9oN+q1HKVqHtMwkp5LEUmQqFqDWqMzOj7jsHXPR9wFUg1YQ0Edt7B7PgpmGfOd0YFsRACaaUNHLHaUgnHjC3Gljrp+1INiy1JQ8ROHq/SuzVvU6zvEhwjNHkQTkru63DRP29u+q4r44z/nxMnuYyZtJC3i/OWzw5uPeYgC9Tmf8DWxPwcX/pv4dzrLGJP313T6AAAAAElFTkSuQmCC","Fe2":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAWCAMAAADkSAzAAAAASFBMVEXZ2uh9gZ9gYXuUl7M0Mzw+QFsuLEG9wt4fGSsCAgI6O1Z2eZhYWXdERmNlZ4WztdD49/qFh6aWmbamqMXJy+LV1ulBQl6ho70GNMtbAAAAGHRSTlP//////////wD////////////////////tYPiwAAABBElEQVR42m3S25LDIAgGYJK2uwUUUHN4/zfd3yQ9pYs3mXwDMiDdz8GI45O+yL354ScEKaLVK5+QOXUaiuoaxO/IPE+laD8DRc5vuJEOENUaLvLCTrWW2itWCoH11A35OvnFocidApYXeyBHuENLKx6RRFI/O3KJiN/may1TmMiSZMxJcuKObkZBjssIJGnpeQmpwLWZ2UoR1ERGVBxxI4iB3KopuDeCVkxsy9onhKrFTHVWdJJ6L5Ies+XRLyAtk9zQPzpJ6bEW4qab+dT7R8HxuTHg2m1Qqrgviwm/NkH7loY6y02y/PCb7RMSjHVG4v2DjsHjl5N8PZjXys5Z/72hj/gD/VAZJCqvHecAAAAASUVORK5CYII=","Cu":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAbCAMAAABY1h8eAAAASFBMVEVbJRvwlWHcZDGcOBwnFRjQdlWcSzPxsIe3dVz9zZ796tG4inAgGi0EAgJRKCUvFxirZlVoNi+WV0rNVyqGTUKxRiN4QzmSMxosXBzkAAAAGHRSTlP///////////////8A///////////////WCLACAAABT0lEQVR42m2SWXLEMAhEQZvtyQDaff+bBjRxaja+VH4CdbeB+1vR0xneWaTvkIhCQi/hE5LgkQLi6ekD0rbhlgBv/hPSDRGdhzEAdDy9wui22+lBpJSc90kv0LWG/oS+Z6vK9ALdiN5DNRQjP0MiN5wK5akMJxeWC5oC7URPtc6+IVv9QUIclJoblGutWbSPWWhBOtC5U1oL9h4mgVLkToEWbMq83k8zx25NYe7o6AGpNU+7juw9G9sOC8QZpMI0JJq5fSkRjeNAWJ25ThbBiDkmnSjiNY8T/BJkCru6lqgWfhDEj9bgBINqLddYuKhvha4BtDYUms9QilIGe6zwHpuXNk6AFV+oKYtW4QC9S9IuddW7yjS1sygDCWaFQwpl1qoXHnCV8t57tdkpcZDwgNdu2V8Ghjnt/dXwvGDF8l6hv6+JbV+52Je9pav+v/wCcxYjeH1xvXoAAAAASUVORK5CYII=","Cu2":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAWCAMAAADkSAzAAAAASFBMVEW6YEL9zqPnjmD4tofifE1XJR0sEQv+7NKBMB0fGSwEAgKtVDpoKyGIOyl2MySjTDTSdU7HakaXRzL9p3Plh1tkKR7ulWZaKBxe5mNUAAAAGHRSTlP///////////8A///////////////////8QijtAAABCElEQVR42mXS27KDIAwFUPDWmiAkAfX///TscOzUtuiD45qdGDCsX4tOLKL+HL6ISDUo/esHklmzwqUY/BOJmlgxWClaK92QSATv2YNlGPZ0Q8qHMINgUxxTeiPRcWjgHuPmtLmGiw6dVDkwYkdyzC+MR2tNBVEZx+wxXDsRkKb4eAxDw4Cxsqd215wd18GkPsZJWmzz6RU9t22OJAFT2xZjSnvKSICzV10D+QTMVvD9ezIH25HqO0RqXUtFm36j5GvjB+mjc6gzKmKC7bTL1iClB1nrnL1Xer4IqBdWOXvyTd5TGgqHUBP6Lct6M+wQDnYR0ZryfE+9DxvnVdM33Y7sl37+oc/1By3gGtmfUCalAAAAAElFTkSuQmCC","C":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAaCAMAAACTisy7AAAASFBMVEUfGi0BAQJQSWUrJzg4M0hIQlpCPVVZUnBwZ4gxLkFiWnh8c5WEepuRh6Y1MT6Kf6OglrQAAAAAAAAAAAAAAAAAAAAAAAAAAADb3PH/AAAAGHRSTlMA/////////////////////wAAAAAAAACL8UKlAAAA7ElEQVR42o2S23JDIQhFuaMeT9v//9rgLSZT2wkPKrMANyjAp4bN/kLuV2xHSOSe4ERRiYyKHotjCUYX8AGiWKIaB2Yvo/pmWQRCTOSBut/vRUFyS2vUUoIXWRi3eV4uc1+X+0VNKTl2qbtaX6+LopHUfJQIHBETCt3utR8DtUDBCdEsyw/BgtqozlYDit2TaSChWlaimmgZGiS1xDJawVHJOkMOq0SVttwWIL2CRot8f8NqlyflJ9TJRPKCffJiIAO2aVqGDYN5xMu8XucYhmgWWoNFhj1IXM/LSyYivL03PvPw9FEQ//mav+0BhYMEXTyh8HwAAAAASUVORK5CYII=","C2":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAcCAMAAABF0y+mAAAASFBMVEUfGiwBAQI3NEspJzpNSmVZV3QvLUJEQVtoZoRAPVZ3dJOMiKiZlrNgXHhhYH6EgZy6uM+inbesqccfGyUyMT+mor/CwNcAAAACJ0qtAAAAGHRSTlMA/////////////////////////////wDE3qu7AAABIUlEQVR42q2SWXKDMBBEZ9fCYuws9z9qWhLYjkk+UhWqADGt12qkIfqHi1nMJCXmHzSSCCkibi8yPs3W0tEi7ijwXTL3EEBgPaAm1/ehQsrNrakuoTlLWK3cMVSkKTkZ8IyhzVMLQTy5rC45LyKaC6jF6jQSEl9uE+wAVjyKYr3Zm6ZNVJq2D0POiFq0pHnu0iAVgzpfqyOV++UylJ0kNQot+XMzW27fdoW4KAXmBiJuV3oRBb5CGpgxjaoO425LiYREUEljtReSCrWl686NOUdakIGC0OH7sLVeVqXlQWo/lmZ7rFiPMPjHfmQcmmCp7U6H63GaeDVWAavv4lMnMGuPYpSp7cepSYJGWiU69xc6TyjWE3aX+S0R/963zH9o8y/TnQZZ1srDCgAAAABJRU5ErkJggg==","Steel":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAcCAMAAABF0y+mAAAASFBMVEV+j7VPXoXg6fkiJjpGTme3xualtdyBj7UfGSsxOlsCAQJ1hrCVps1rfKU0PWGCk7uKm8RicpolKkinttc3QmVYZ4/J1/FHVHoCGMGcAAAAGHRSTlP//////////wD////////////////////tYPiwAAABQ0lEQVR42m2SWbbEIAhEzfhUQHBK9r/ThybppAe+POdKUUoZ+1Xe+/NkvhEAnPgTemYeIkf/C4ohYiDgJv6EviMAilAp4xucBIlEm4A4Rxde0PtVWhMDGOItOdeEzKGHCIAgrIhyLi7cbhnFIIGQCC85BG2bOvTzjMgi+jqRbRtKSJN1TbZBhm0cMyOu21KKm6wOvKGagFFrc8EVOzn3gNjMaJXQbOiFo3w3pF8h2GFD4YR1UHA8JWf7N1vrrqK474ZPiNlOqfe0Ttr3inq8IKZTLuw17hGxzb7gevh3c63DQA1dW/Eq22GIsQ5R5DTb3c6pwzCrYMS1oTMJfltq0plFHdbKrCi9MuQNbAtkRyU2H86VV74U9u/BUQZYQvPv7/WbI26ajbZhZ/0zUIdbrynIqbwje8ekNg37E9rPpt+Jf9Y/EyIfeJP9g8sAAAAASUVORK5CYII=","Fuel":"iVBORw0KGgoAAAANSUhEUgAAABQAAAAcCAMAAABWBG9SAAAASFBMVEUa2teXk6pUUWoYT2vM1t8oKDWz/PUIqbgdMEcVaIu6tsaBfZZB8+hBPljEvc4fGy0BAQF5dI9uaoUJu8c4Nkox7OMTKDY09Opc9cJIAAAAGHRSTlP///////////////////8A//////////+pXs0sAAAA/UlEQVR42l2SjZLDIAiEwZ+obe9Aosn7v+khxqa9nXHGfK4RV4CGeMm+CIzFKibHb8gsGYayTC+oDbl6g97xc5iBEStTjE0VIztEVuhCCLikczegOIxjYUgiOoNOMDf9R5Xq2oIiGA1WeUMrfEJ1zgso1FKOgyjqyAT7hD2UA/btBUlXw7mgH/A8B9xumA3u4GlB2EpeTtr+b1dnvJ22vZ+wq/M6Hbqd3ntSCP2us1/wALDoKqUPmFjG3X8dtwPSCyAlTxqoBYIa4ZJ7PGd0muczPEwu4s9HniOkKnd0gtRwPGKtWaGVRJYnleKpttkPcHUIpVLoq0NW41xz+gNI7hl/gIEAcQAAAABJRU5ErkJggg==","Engine":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAZCAMAAAAVHr4VAAAASFBMVEWnoaxeV2clICiBe4s6N0dtLCbWOC+gMytCPU7jSDfDvcTQytHFsKntV0N/gJO9tMIDAwMgGixqZXV5dIVJRVWMhpQtKTWblaPjyEOTAAAAGHRSTlP//////////////////////wD///////9yJ4tXAAABZklEQVR42n2R25LcIAxEJcDYY88musL//2kar2dTeUm7KF+OG1oSqZqxLsmj+0V770q4GxaZJJGn2zfs2/qIxabiP8bHqQ9UVuHBluTOLPrzA/09i13kXztpqS4nZU7BqUlFeMqc8g0FWQgCk2s9zIl1m0koxPgIlfOieZ3v9/u6zt8IvmAe4g0n0/QsuW0bc0CMvQBDfAwUU6eQ1y3BjnBBbhJrYrYqjWqoZcuxl324HIiiMiRUX1IFsHKtqntXl1jwrvmlMinh1BWkF/04902+ukqMUqg64Gv0UqUtuO3lq0tVBAycuZwQtm2A2BET4CGI7Psvz6wYjqPFqPO12NPRVvYarY2Iu7sLwnvSrQLzaKExwspydt3RXjPHKitXFBgNDbpHtkuahjRlwGPACBi8oMiGtgHFSvWRtVjbEuWCIYdy3uOa8/mDMJKp7HNm0rTVZVwY+shcU2Eb/JHF56XdU/mP/gALYCW5etD0OwAAAABJRU5ErkJggg==","Engine2":"iVBORw0KGgoAAAANSUhEUgAAABwAAAAYCAMAAADeQm2wAAAASFBMVEVIUm0hJzaOmbNcaY2hrMi6xNzCytxvnE9580YuVS4qMUuGsVpoqjx0gp1w7z0hGy0CAQI4Q2ZZZomLl7V2hahndJgyOFRsfKJGBm6sAAAAGHRSTlP///////////////////8A//////////+pXs0sAAABPUlEQVR42nWSiW7EIAxEzZFjd9vaYBv+/087QJpVVdUSKOHFeDwO8R2y4n5/MK3zPbrEqGaf/qYXVC0/ifIXWhNHXq9ehe8P6K4lVpD+qzKxRKWsiHGWOWTW1nRSEm38JCLZtz3v27ZjjQ0nC/oQ3M22UK5ozfImgEWqQUc086d16707gmuVdya0erOridAXJMDqSRpbf3b+OMPJJxsTIEvDOTJVrRfj4wvoDIBJaLk4ru02rg2P8ODAnQsN+DqEqA21gE6p1pogqJRx7evykLndrYDALcADNZdn0AYLeezTwJnZJOccNXIJqQyOGzGAmcmSHZXcO3Ntg3FzeD2ncohCHDr3HxgqJVqQ0MaAnO6BV6IF1UR9Kq6q+Feu6Q2BKJu1okS0mEaPcLpCnGseMI0JrCCskOYT1ent//ENBwUmr6T7Fq0AAAAASUVORK5CYII="});
const pixelSprites=new Map();
if(typeof Image==='function')for(const [key,data] of Object.entries(pixelSpriteData)){
 const image=new Image();image.src='data:image/png;base64,'+data;pixelSprites.set(key,image);
}
function pixelSpriteKey(part){return ['Fe','Cu','C','Engine'].includes(part.family)&&part.tier>=2?part.family+'2':part.family;}
// Inverse-map destination pixel centers to source texels. No interpolated colors.
function rasterizeSprite(source,m,x,y,w,h){
 const corners=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([u,v])=>[m.a*u+m.c*v+m.e,m.b*u+m.d*v+m.f]);
 const left=Math.floor(Math.min(...corners.map(p=>p[0]))),top=Math.floor(Math.min(...corners.map(p=>p[1])));
 const width=Math.ceil(Math.max(...corners.map(p=>p[0])))-left,height=Math.ceil(Math.max(...corners.map(p=>p[1])))-top;
 const det=m.a*m.d-m.b*m.c;if(!width||!height||Math.abs(det)<1e-8)return null;
 const pixels=new Uint8ClampedArray(width*height*4),src=source.data;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const dx=left+i+.5-m.e,dy=top+j+.5-m.f;
  const u=((m.d*dx-m.c*dy)/det-x)/w,v=((-m.b*dx+m.a*dy)/det-y)/h;
  if(u<0||u>=1||v<0||v>=1)continue;
  const k=(Math.floor(v*source.height)*source.width+Math.floor(u*source.width))*4;
  if(src[k+3]<128)continue;
  const q=(j*width+i)*4;pixels[q]=src[k];pixels[q+1]=src[k+1];pixels[q+2]=src[k+2];pixels[q+3]=255;
 }
 return {left,top,width,height,pixels};
}
// Decode once per source. Reuse a small scratch surface, never read back the field.
const spriteSources=new WeakMap();
let spriteScratch=null;
// Re-palette the existing carbon silhouettes as a warm, energy-bearing
// crystal. This deliberately changes the source palette, not its sampling.
function pyronitePalette(source){
 const data=new Uint8ClampedArray(source.data);
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const light=(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722)/255;
  data[i]=Math.round(22+light*220);
  data[i+1]=Math.round(13+light*107);
  data[i+2]=Math.round(22+light*77);
 }
 return {width:source.width,height:source.height,data};
}
function spriteSource(image){
 if(spriteSources.has(image))return spriteSources.get(image);
 const surface=document.createElement('canvas');
 surface.width=image.naturalWidth;surface.height=image.naturalHeight;
 const c=surface.getContext('2d',{willReadFrequently:true});
 c.imageSmoothingEnabled=false;c.drawImage(image,0,0);
 let source=c.getImageData(0,0,surface.width,surface.height);
 if(image===pixelSprites.get('C')||image===pixelSprites.get('C2'))source=pyronitePalette(source);
 spriteSources.set(image,source);return source;
}
function drawRasterSprite(ctx,image,x,y,w,h){drawRasterSource(ctx,spriteSource(image),x,y,w,h);}
// Stable poses are rasterized relative to their snapped origin once, then
// translated as a rigid bitmap. Bound the cache even when a caller varies size.
const stableRasterFrames=new WeakMap();
function stableRasterFrame(source,m,x,y,w,h){
 const tx=Math.round(m.e),ty=Math.round(m.f);
 // Preserve correctness if a caller accidentally requests a fractional origin.
 if(Math.abs(m.e-tx)>1e-7||Math.abs(m.f-ty)>1e-7)return rasterizeSprite(source,m,x,y,w,h);
 let frames=stableRasterFrames.get(source);
 if(!frames){frames=new Map();stableRasterFrames.set(source,frames);}
 const key=[m.a,m.b,m.c,m.d,x,y,w,h].join(',');
 let frame=frames.get(key);
 if(!frame){
  frame=rasterizeSprite(source,{a:m.a,b:m.b,c:m.c,d:m.d,e:0,f:0},x,y,w,h);
  if(!frame)return null;
  if(frames.size>=128)frames.delete(frames.keys().next().value);
  frames.set(key,frame);
 }
 return {...frame,left:frame.left+tx,top:frame.top+ty};
}
function drawRasterSource(ctx,source,x,y,w,h,stableFrames=false){
 const m=ctx.getTransform();
 const result=stableFrames?stableRasterFrame(source,m,x,y,w,h):rasterizeSprite(source,m,x,y,w,h);
 if(!result)return;
 if(!spriteScratch){const surface=document.createElement('canvas');surface.width=64;surface.height=64;spriteScratch={surface,context:surface.getContext('2d')};}
 const {surface,context}=spriteScratch;
 if(surface.width<result.width)surface.width=result.width;
 if(surface.height<result.height)surface.height=result.height;
 const pixels=context.createImageData(result.width,result.height);pixels.data.set(result.pixels);
 context.putImageData(pixels,0,0);
 // Identity-transform copy preserves binary edges, source colors, clip and opacity.
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(surface,0,0,result.width,result.height,result.left,result.top,result.width,result.height);ctx.restore();
}
function drawPixelPart(ctx,part,poly,r,dx,dy,concept=false,stableFrames=false){
 const extracted=concept?conceptSpriteSource(part):null,image=pixelSprites.get(pixelSpriteKey(part));
 if(!extracted&&(!image?.complete||!image.naturalWidth||!image.naturalHeight))return false;
 const source=extracted??spriteSource(image);
 const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const w=(right-left)*r,h=(bottom-top)*r,scale=Math.min(w/source.width,h/source.height);
 const sw=Math.max(1,Math.round(source.width*scale)),sh=Math.max(1,Math.round(source.height*scale));
 ctx.imageSmoothingEnabled=false;
 // Keep the collider envelope and pivot; the art is independent of physics.
 drawRasterSource(ctx,source,Math.round((left+right)*r/2-sw/2+dx),Math.round((top+bottom)*r/2-sh/2+dy),sw,sh,stableFrames);
 return true;
}
// Hand-authored 16x16 pixel silhouette, faceted stone and material glints.
const roughRockRows=[
 "................",
 ".....22222......",
 "...223333322....",
 "..23344433332...",
 ".2334444333332..",
 ".23444433332221.",
 ".23444333222221.",
 ".233333332222221",
 ".233333322222221",
 ".233332222222221",
 ".22233222222221.",
 ".2222222222211..",
 "..12222222211...",
 "...112221111....",
 ".....1111.......",
 "................"
];
const roughRockSources=new Map();
function roughRockSource(contents,cracked){
 const families=Array.isArray(contents)?contents:[contents],family=families[0];
 const key=families.join("+")+":"+cracked;if(roughRockSources.has(key))return roughRockSources.get(key);
 // The surrounding matrix and two inclusions identify the deposit.
 const palette=family==="Fe"?[[0,0,0],[34,40,47],[71,82,91],[105,120,128],[150,164,170]]:
  family==="Cu"?[[0,0,0],[48,34,32],[102,70,53],[144,105,73],[184,145,100]]:
  [[0,0,0],[40,29,39],[81,53,60],[118,78,79],[158,108,97]];
 const mineralGlint=f=>f==="Fe"?[176,208,225]:f==="Cu"?[242,168,92]:[242,99,82];
 const glint=mineralGlint(family),secondary=mineralGlint(families[1]??family);
 const dark=c=>c.map(v=>Math.round(v*.55));
 const pixels=new Uint8ClampedArray(16*16*4);
 const set=(x,y,c)=>{const i=(y*16+x)*4;pixels.set([...c,255],i);};
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const n=Number(roughRockRows[y][x]);if(n)set(x,y,palette[n]);}
 for(const [x,y] of [[5,5],[6,5],[5,6]])set(x,y,dark(glint));
 for(const [x,y] of [[11,10],[12,10],[11,11]])set(x,y,dark(secondary));
 set(5,5,glint);set(11,10,secondary);
 if(cracked){
  for(const [x,y] of [[8,2],[8,3],[7,4],[7,5],[8,6],[9,7],[9,8],[8,9],[7,10],[7,11],[6,12],[6,13],[10,8],[11,7],[12,7],[13,6],[14,6]])set(x,y,[24,22,25]);
  for(const [x,y] of [[9,3],[8,4],[8,5],[9,6],[10,7],[10,8],[9,9],[8,10],[8,11],[7,12]])set(x,y,glint);
 }
 const source={width:16,height:16,data:pixels};roughRockSources.set(key,source);return source;
}
function drawMineral(ctx,item,x,y,r=14,{selected=false,hint=null,now=0,reducedMotion=false,visualOnly=false,stableFrames=false}={}){
 const pieces=rockPieces(item),partial=item.units===2,parts=item.parts??pieces.map(()=>item);
 ctx.save();ctx.translate(x,y);
 if(item.family==='Rock'){
  const cracked=item.hitsRemaining===1;
  const source=(visualOnly?conceptSpriteSource(item,cracked):null)??roughRockSource(item.contents??['Fe'],cracked);
  const size=Math.max(1,Math.round(r*2)),scale=size/Math.max(source.width,source.height);
  const w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale));
  drawRasterSource(ctx,source,-Math.floor(w/2),-Math.floor(h/2),w,h,stableFrames);
  ctx.restore();return;
 }
 if(partial){
  const envelope=convexEnvelope(pieces);
  if(Number.isFinite(item.stability))drawProgressPerimeter(ctx,envelope,r,item.stability);
  else drawOutline(ctx,envelope,r,'#e6c77e',1.6,2.4);
 }
 let allSprites=true;
 for(const [i,poly] of pieces.entries()){
  const style=mineralStyles[parts[i].shape]??mineralStyles[parts[i].family]??mineralStyles.Fe;
  // Subpixel cosmetic jiggle; the enclosing contour remains stationary.
  const dx=partial&&!reducedMotion?Math.sin(now*.008+item.id+i*Math.PI)*.65:0;
  const dy=partial&&!reducedMotion?Math.cos(now*.009+item.id+i*Math.PI)*.45:0;
  if(!drawPixelPart(ctx,parts[i],poly,r,dx,dy,visualOnly,stableFrames)){
   allSprites=false;tracePolygon(ctx,poly,r,dx,dy);ctx.fillStyle=style.fill;ctx.fill();
   drawMotif(ctx,poly,r,style,dx,dy);
   tracePolygon(ctx,poly,r,dx,dy);ctx.strokeStyle=style.edge;ctx.lineWidth=1.3;ctx.stroke();
  }
  if(!visualOnly&&!allSprites&&partial&&!item.restorationTarget&&parts[0].family!==parts[1].family){const off=i===0?-.32:.32;ctx.font='bold 8px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=style.label;ctx.fillText((parts[i].name??parts[i].family).slice(0,3).toUpperCase(),off*r,off*r);}
 }
 if(selected)drawOutline(ctx,convexEnvelope(pieces),r,'#7bffce',2,partial?5:3);
 const label=item.family==='Engine'?(item.tier===1?'ENG ×':'ENG ✓'):(parts[0].name??item.family).slice(0,3).toUpperCase()+(item.tier>1?' '+item.tier:'');
 ctx.font='bold '+(r<10?'7':'10')+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 if(!visualOnly&&(!allSprites||item.tier>2)&&(!partial||item.restorationTarget||parts[0].family===parts[1].family)){ctx.fillStyle=(mineralStyles[parts[0].shape]??mineralStyles[item.family]??mineralStyles.Fe).label;ctx.fillText(r<10?label.slice(0,3):label,0,partial?-1:0);}
 if(partial){
  if(visualOnly){for(let i=0;i<3;i++){ctx.beginPath();ctx.arc((i-1)*6,r-1,2.4,0,Math.PI*2);ctx.fillStyle=i<2?'#f4d18c':'#192128';ctx.fill();ctx.strokeStyle='#e6c77e';ctx.lineWidth=1;ctx.stroke();}}
  else{ctx.fillStyle='#192128';ctx.fillRect(-10,r-7,20,10);ctx.font='9px system-ui';ctx.fillStyle='#f4d18c';ctx.fillText(item.stability===0?'WAIT':'2/3',0,r-2);}
 }
 if(visualOnly&&item.tier>2){for(let i=0;i<Math.min(4,item.tier);i++){ctx.fillStyle='#e4c782';ctx.fillRect((i-(item.tier-1)/2)*4,r-2,3,3);}}
 if(hint){
  const good=hint==='partial'||hint==='complete'||hint==='strike',hx=r*.88,hy=-r*.88;
  ctx.beginPath();ctx.arc(hx,hy,6,0,Math.PI*2);ctx.fillStyle='#192128';ctx.fill();
  ctx.strokeStyle=good?'#9fe9d4':'#e6ae78';ctx.lineWidth=1.5;ctx.stroke();
  ctx.beginPath();
  if(good){ctx.moveTo(hx-3,hy);ctx.lineTo(hx-1,hy+2);ctx.lineTo(hx+3,hy-3);}
  else{ctx.moveTo(hx-2.5,hy-2.5);ctx.lineTo(hx+2.5,hy+2.5);ctx.moveTo(hx+2.5,hy-2.5);ctx.lineTo(hx-2.5,hy+2.5);}
  ctx.stroke();
 }
 ctx.restore();
}
// Oblique rendering uses ground depth only; drop height is a pure visual
// function of simulation time. No rotation or authoritative Z collisions.
function obliqueDropPose(item,time,reducedMotion=false){
 if(reducedMotion||item.droppedAt===undefined)return {height:0,squash:1};
 let age=Math.max(0,time-item.droppedAt);
 const initial=88+(item.id%5)*7,g=620,fall=Math.sqrt(2*initial/g);
 if(age<fall)return {height:Math.max(0,initial-.5*g*age*age),squash:1};
 age-=fall;
 // Three successively smaller ballistic bounces, with a brief squash at contact.
 for(let v=Math.sqrt(2*g*initial)*.47,b=0;b<3;b++,v*=.44){
  const duration=2*v/g;
  if(age<duration)return {height:Math.max(0,v*age-.5*g*age*age),squash:1-.16*Math.exp(-age*45)*Math.pow(.6,b)};
  age-=duration;
 }
 return {height:0,squash:1};
}
// Cosmetic motion samples the fixed-step simulation. No forces, collision
// geometry, item properties or random state are changed by this adapter.
function createObliqueMotion({reducedMotion=false}={}){
 const states=new Map(),clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const initial=(item,time)=>({vx:item.vx??0,vy:item.vy??0,time,phase:(item.id%17)*.71,impactAt:-Infinity,impact:0,direction:1});
 function kick(item,time,strength=.65){
  if(reducedMotion)return;
  const state=states.get(item.id)??initial(item,time);
  state.impactAt=time;state.impact=clamp(strength,0,1);
  states.set(item.id,state);
 }
 function sample(items,time){
  if(reducedMotion)return;
  const live=new Set();
  for(const item of items){
   live.add(item.id);
   const state=states.get(item.id)??initial(item,time),dt=clamp(time-state.time,0,.1);
   const vx=item.vx??0,vy=item.vy??0,speed=Math.hypot(vx,vy),before=Math.hypot(state.vx,state.vy);
   const change=Math.hypot(vx-state.vx,vy-state.vy);
   // A velocity discontinuity is a cosmetic impulse. Smooth damping and
   // tiny resting-contact corrections do not repeatedly bounce a sprite.
   if(change>38&&Math.max(speed,before)>45&&time-state.impactAt>.11){
    state.impactAt=time;state.impact=clamp(change/220,.2,1);
   }
   if(Math.abs(vx)>12)state.direction=Math.sign(vx);
   state.phase=(state.phase+dt*(2+Math.min(13,speed*.045))*state.direction)%(2*Math.PI);
   state.vx=vx;state.vy=vy;state.time=time;states.set(item.id,state);
  }
  for(const id of states.keys())if(!live.has(id))states.delete(id);
 }
 function pose(item,time){
  const drop=obliqueDropPose(item,time,reducedMotion);
  if(reducedMotion)return {...drop,angle:0,scaleX:1,scaleY:.82};
  const state=states.get(item.id)??initial(item,time);
  const speed=Math.hypot(item.vx??0,item.vy??0);
  const rolling=clamp((speed-6)/150,0,1);
  const age=time-state.impactAt,hopFraction=clamp(age/.34,0,1);
  const impact=age>=0&&age<.34?state.impact*4*hopFraction*(1-hopFraction):0;
  const falling=clamp(drop.height/48,0,1);
  const intensity=Math.max(rolling,falling,impact);
  const phase=falling>rolling&&item.droppedAt!==undefined?(time-item.droppedAt)*10+item.id*.71:state.phase;
  const height=Math.max(drop.height,impact*Math.min(15,item.r*.9));
  // Oscillating tilt and independent foreshortening suggest rolling over
  // facets rather than a flat, continuously spinning billboard.
  return {height,squash:drop.squash,angle:Math.sin(phase)*.36*intensity,
   scaleX:1-.20*intensity*Math.abs(Math.sin(phase+.6)),
   scaleY:.82*drop.squash*(1-.23*intensity*Math.abs(Math.cos(phase)))};
 }
 return {reset(){states.clear();},sample,kick,pose};
}
// Inverse of translate -> rotate -> scale; selection follows the visible
// transformed sprite while the ground fallback stays authoritative.
function obliqueLocalPoint(item,point,centerY,pose){
 const dx=point.x-item.x,dy=point.y-centerY,c=Math.cos(pose.angle),s=Math.sin(pose.angle);
 return {x:item.x+(dx*c+dy*s)/pose.scaleX,y:item.y+(-dx*s+dy*c)/pose.scaleY};
}
function drawGroundShadow(ctx,x,y,r,height,k){
 ctx.save();ctx.globalAlpha=.12+.43*(1-Math.min(1,Math.max(0,height)/120));ctx.fillStyle="#000";
 ctx.beginPath();ctx.ellipse(x,y,r*.92,r*k*.55,0,0,Math.PI*2);ctx.fill();ctx.restore();
}
function createPresentationEffects({reducedMotion=false}={}){
 let effects=[],particles=[];
 const particleStyles={floorImpact:{count:3,duration:150,colors:['#d4c2a2','#f8db94','#929aa2']},impact:{count:7,duration:260,colors:['#c6c2b6','#f5e1bb','#777d87']},joined:{count:9,duration:320,colors:['#9fe9d4','#e9fff0','#74bba8']},merged:{count:15,duration:430,colors:['#9fe9d4','#f8e6a8','#ffffff']},rockCracked:{count:7,duration:290,colors:['#ad947d','#d5b99b','#685b52']},rockBroken:{count:18,duration:480,colors:['#ad947d','#e3c9ac','#78665c']}};
 return {
  reset(){effects=[];particles=[];},
  observe(event,now,top,k=1){
   const key=event.type==='failedContact'?(event.scattered?'scatter':'bounce'):event.type;
   const style=effectStyles[key],point=event.item??event;
   if(style&&Number.isFinite(point.x)&&Number.isFinite(point.y))effects.push({style,x:point.x,y:point.y*k+top,k,at:now});
   const burst=particleStyles[event.type];
   if(!burst||!Number.isFinite(point.x)||!Number.isFinite(point.y))return;
   const count=reducedMotion?3:burst.count;
   for(let i=0;i<count;i++){
    const floor=event.type==='floorImpact',angle=i*2.399963+(point.x+point.y)*.07,speed=floor?18+i*6:36+(i%5)*15;
    particles.push({x:point.x,y:point.y*k+top,at:now,duration:burst.duration,
     vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed*k,lift:floor?3+i*2:14+(i%4)*8,
     size:floor?1:1+i%3,color:burst.colors[i%burst.colors.length]});
   }
   if(particles.length>240)particles.splice(0,particles.length-240);
  },
  draw(ctx,now){
   effects=effects.filter(e=>now-e.at<e.style.duration);
   particles=particles.filter(p=>now-p.at<p.duration);
   ctx.save();for(const p of particles){const age=Math.max(0,now-p.at)/1000,f=age*1000/p.duration;if(f>.8&&Math.floor(f*20)%2===0)continue;const x=reducedMotion?p.x:p.x+p.vx*age,y=reducedMotion?p.y:p.y+p.vy*age-p.lift*4*f*(1-f);ctx.fillStyle=p.color;ctx.fillRect(Math.round(x),Math.round(y),p.size,p.size);}ctx.restore();
   for(const e of effects){
    const f=Math.max(0,(now-e.at)/e.style.duration),distance=reducedMotion?18:12+f*26;
    ctx.save();ctx.globalAlpha=1-f;ctx.strokeStyle=e.style.color;ctx.lineWidth=1.6;
    if(e.style.kind==='ring'||reducedMotion){ctx.beginPath();ctx.ellipse(e.x,e.y,distance,distance*e.k,0,0,Math.PI*2);ctx.stroke();}
    else for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*distance,e.y+Math.sin(a)*distance*e.k);ctx.lineTo(e.x+Math.cos(a)*(distance+5),e.y+Math.sin(a)*(distance+5)*e.k);ctx.stroke();}
    ctx.restore();
   }
  }
 };
}
export {drawMineral,createPresentationEffects,obliqueDropPose,drawGroundShadow,createObliqueMotion,obliqueLocalPoint};
