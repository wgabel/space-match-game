import {createSession} from './core.mjs';
import assert from 'node:assert/strict';
function checks(createSession,assert){
 const a=createSession({seed:7}),b=createSession({seed:7});for(let i=0;i<600;i++){a.tick();b.tick();}assert(JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),"determinism");
 const s=createSession();s.items=[];const p=[s.spawn(40,100,"Fe"),s.spawn(140,100,"Fe"),s.spawn(240,100,"Fe")],block=s.spawn(90,100,"Cu");assert(!s.merge(p.map(x=>x.id)).ok,"blocker");block.y=160;assert(s.merge(p.map(x=>x.id)).ok,"merge");const out=s.items.find(x=>x.tier===2);assert(s.route(out.id,"cargo",0).ok,"cargo");s.end("test");assert(s.payout===9&&s.cargo.every(x=>!x),"automatic sale");s.end("again");assert(s.payout===9,"idempotence");
 const f=createSession({mode:"fling",config:{spawnEvery:1000,attackMin:1000,attackMax:1000}});f.items=[];f.nextSpawn=1000;
 const x=f.spawn(40,100,"Fe"),y=f.spawn(105,100,"Fe"),z=f.spawn(190,100,"Fe");
 assert(f.fling(x.id,100,0).ok&&x.vx===520,"stronger fling");
 for(let i=0;i<60&&f.items.length===3;i++)f.tick();
 const pair=f.items.find(p=>p.units===2);assert(pair&&f.items.length===2&&pair.vx>400,"compact pair preserves launch velocity");
 assert(!f.route(pair.id,"cargo",0).ok,"partial pair cannot be sold");
 for(let i=0;i<60&&f.items.length>1;i++)f.tick();
 assert(f.items.length===1&&f.items[0].tier===2&&f.items[0].units===1&&f.items[0].vx>0,"one fling hits third and refines while moving");
 const g=createSession({mode:"fling"});g.items=[];const a1=g.spawn(80,100,"Cu"),a2=g.spawn(100,100,"Cu"),b1=g.spawn(180,100,"Cu"),b2=g.spawn(200,100,"Cu");g.contacts();g.contacts();
 assert(g.items.length===2&&g.items.every(p=>p.units===2),"two compact pairs");
 g.items[0].x=140;g.items[1].x=160;g.contacts();
 assert(g.items.length===2&&g.items.reduce((n,p)=>n+p.units*3**(p.tier-1),0)===4,"pair collision conserves all four units");
 for(const mode of ["line","fling"]){const d=createSession({mode,config:{attackMin:1000,attackMax:1000,energyDrain:0}});assert(d.items.length===9,"lower initial density");for(let i=0;i<7200;i++){d.tick();assert(d.items.length<=d.cfg.maxFieldItems,"bounded mining density");}}
 const m=createSession();m.items=[];const c=m.spawn(40,40,"C"),cu=m.spawn(70,40,"Cu");assert(m.route(c.id,"processor").ok&&m.route(cu.id,"processor").ok,"craft");const fuel=m.items.find(x=>x.family==="Fuel");m.energy=10;assert(m.route(fuel.id,"reactor").ok&&m.energy===55,"fuel");m.breach=2;const iron=m.spawn(40,40,"Fe");assert(m.route(iron.id,"repair").ok&&m.breach===1,"repair");
}
checks(createSession,(v,msg)=>assert.ok(v,msg));
console.log('Core checks passed');
