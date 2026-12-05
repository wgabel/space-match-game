import {createSession} from './core.mjs';
import assert from 'node:assert/strict';
function checks(createSession,assert){
 const a=createSession({seed:7}),b=createSession({seed:7});for(let i=0;i<600;i++){a.tick();b.tick();}assert(JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),"determinism");
 const s=createSession();s.items=[];const p=[s.spawn(40,100,"Fe"),s.spawn(140,100,"Fe"),s.spawn(240,100,"Fe")],block=s.spawn(90,100,"Cu");assert(!s.merge(p.map(x=>x.id)).ok,"blocker");block.y=160;assert(s.merge(p.map(x=>x.id)).ok,"merge");const out=s.items.find(x=>x.tier===2);assert(s.route(out.id,"cargo",0).ok,"cargo");s.end("test");assert(s.payout===9&&s.cargo.every(x=>!x),"automatic sale");s.end("again");assert(s.payout===9,"idempotence");
 const f=createSession({mode:"fling"});f.items=[];const x=f.spawn(100,100,"Fe"),y=f.spawn(127,100,"Fe"),z=f.spawn(154,100,"Fe");f.contacts();assert(f.items.length===1&&f.items[0].tier===2,"collision cluster merge");
 const m=createSession();m.items=[];const c=m.spawn(40,40,"C"),cu=m.spawn(70,40,"Cu");assert(m.route(c.id,"processor").ok&&m.route(cu.id,"processor").ok,"craft");const fuel=m.items.find(x=>x.family==="Fuel");m.energy=10;assert(m.route(fuel.id,"reactor").ok&&m.energy===55,"fuel");m.breach=2;const iron=m.spawn(40,40,"Fe");assert(m.route(iron.id,"repair").ok&&m.breach===1,"repair");
}
checks(createSession,(v,msg)=>assert.ok(v,msg));
console.log('Core checks passed');
