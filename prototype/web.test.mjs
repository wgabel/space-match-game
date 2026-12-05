import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
const html=await readFile(new URL('../dist/space-match.html',import.meta.url),'utf8');
const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
if(!script)throw Error('Missing inline application');
const harness="const mockCtx=new Proxy({}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,val)=>(target[key]=val,true)});const events={};const elements={'#game':{getContext:()=>mockCtx,addEventListener:(name,fn)=>events[name]=fn,setPointerCapture:()=>{},getBoundingClientRect:()=>({left:0,top:0,width:360,height:620})},'#mode':{value:'fling'},'#level':{value:'1'},'#help':{},'#restart':{}};const document={querySelector:id=>elements[id]};const requestAnimationFrame=()=>{};const performance={now:()=>6000};";
const exercise="start();const a=game.items[0];events.pointerdown({clientX:a.x,clientY:a.y+top,pointerId:1});events.pointermove({clientX:a.x-35,clientY:a.y+top,pointerId:1});draw(6000);const expected=game.shotPreview(a.id,-35,0);events.pointerup({clientX:a.x-35,clientY:a.y+top,pointerId:1});if(game.stats.flings!==1||!a.shotActive||a.vx!==expected.vx||a.vy!==expected.vy)throw Error('gesture did not launch');const before=JSON.stringify(game.snapshot());draw(6100);if(before!==JSON.stringify(game.snapshot()))throw Error('render mutated simulation');for(let i=0;i<320;i++)game.tick();draw(6400);game.items=[];const a1=game.spawn(100,100,'Fe'),a2=game.spawn(120,100,'Fe');game.fling(a1.id,-40,0);game.contacts();draw(6000);const cluster=game.items[0];if(cluster.units!==2)throw Error('partial fixture');game.spawn(120,100,'C');game.fling(cluster.id,-40,0);game.contacts();draw(6000);if(game.stats.scattered!==3)throw Error('scatter fixture');return 'pointer, partial, scatter and read-only rendering passed';";
for(const reduced of [false,true]){
 const result=new Script('(()=>{const matchMedia=()=>({matches:'+reduced+'});'+harness+'\n'+script+'\n'+exercise+'})()').runInNewContext();
 console.log(result, {reduced});
}
