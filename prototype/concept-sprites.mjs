// P21: cropped from the supplied 1536x864 concept; palette-limited offline atlas.
// Rectangles are x,y,width,height. IDs are presentation keys, never game rules.
const conceptSpriteRects=Object.freeze({"101":[0,0,23,24],"102":[24,0,24,23],"103":[48,0,21,24],"111":[72,0,24,16],"112":[96,0,24,20],"113":[120,0,22,24],"201":[144,0,24,24],"202":[0,24,17,24],"401":[24,24,24,21],"402":[48,24,24,22],"403":[72,24,24,22],"404":[96,24,24,22],"405":[120,24,24,22]});
const conceptSpritePng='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';
const conceptSpriteImage=typeof Image==='function'?new Image():null;
if(conceptSpriteImage)conceptSpriteImage.src='data:image/png;base64,'+conceptSpritePng;
const conceptSpriteCache=new Map();
function conceptItemId(item){
 const family=item.family;
 if(family==='Rock'){
  const key=[...(item.contents??[])].sort().join('+');
  return {'Fe':401,'Cu':402,'C':403,'C+Fe':404,'C+Cu':405}[key];
 }
 return {'Fe:1':101,'Fe:2':111,'Cu:1':102,'Cu:2':112,'C:1':103,'C:2':113,'Steel:1':201,'Fuel:1':202}[family+':'+item.tier];
}
function conceptSpriteSource(item,cracked=false){
 const id=conceptItemId(item),rect=conceptSpriteRects[id];
 if(!rect||!conceptSpriteImage?.complete||conceptSpriteImage.naturalWidth!==168||conceptSpriteImage.naturalHeight!==48)return null;
 const key=id+':'+cracked;
 if(conceptSpriteCache.has(key))return conceptSpriteCache.get(key);
 const [x,y,w,h]=rect,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
 ctx.drawImage(conceptSpriteImage,x,y,w,h,0,0,w,h);
 const source=ctx.getImageData(0,0,w,h);
 if(cracked){
  // Cosmetic fracture on the original ore, clipped to opaque texels.
  const path=[[.52,.08],[.43,.30],[.57,.48],[.44,.68],[.54,.92]];
  for(let j=0;j<h;j++){const v=j/(h-1);let k=0;while(k<path.length-2&&v>path[k+1][1])k++;
   const a=path[k],b=path[k+1];if(v<a[1]||v>b[1])continue;
   const i=Math.round((a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]))*(w-1));
   for(const [offset,color] of [[0,[24,26,32]], [1,[156,207,211]]]){const p=(j*w+i+offset)*4;if(i+offset<w&&source.data[p+3]>=128)source.data.set(color,p);}
  }
 }
 conceptSpriteCache.set(key,source);return source;
}
export {conceptItemId,conceptSpriteSource,conceptSpriteRects};
