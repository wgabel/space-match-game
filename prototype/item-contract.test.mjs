import assert from 'node:assert/strict';
import {bindCatalog,ItemFixture} from './item-contract.mjs';
import {Item as I,definitions,recipes,createStarterCatalog} from './starter-catalog.mjs';
function checks(assert){
 const catalog=createStarterCatalog(),create=opts=>new ItemFixture(catalog,opts);
 // The same resolver handles three separate line selections and contact groups.
 const lineGroups=[I.iron,I.iron,I.carbon].map((definitionId,i)=>({members:[{id:i+1,definitionId}]}));
 assert.equal(catalog.resolveGroups(lineGroups.slice(0,1)).kind,"partial");
 assert.equal(catalog.resolveGroups(lineGroups.slice(0,2)).kind,"partial");
 const linePlan=catalog.resolveGroups(lineGroups);
 assert.equal(linePlan.recipeId,1004);assert.deepEqual(linePlan.outputs,[I.steel]);
 assert.deepEqual(linePlan,catalog.resolve({members:lineGroups.slice(0,2).flatMap(g=>g.members)},lineGroups[2]));
 assert.throws(()=>catalog.resolveGroups([lineGroups[0],lineGroups[0]]));
 const all=s=>s.snapshot().bodies.flatMap(b=>b.members);
 const body=(s,id)=>s.snapshot().bodies.find(b=>b.id===id);
 const defIds=s=>all(s).map(i=>i.definitionId).sort((a,b)=>a-b);
 const instanceIds=s=>all(s).map(i=>i.id).sort((a,b)=>a-b);
 const pair=(s,a,b)=>{const x=s.spawn(a),y=s.spawn(b);assert.equal(s.contact(x,y).kind,"partial");return s.snapshot().bodies.at(-1).id;};
 // All permutations of every starter triple, with actual original IDs.
 for(const recipe of recipes.filter(r=>r.targetId===undefined)){
  const input=recipe.inputs.flatMap(e=>Array(e.count).fill(e.definitionId));
  for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
   const s=create(),ids=order.map(i=>s.spawn(input[i]));
   const before=instanceIds(s);
   assert.equal(s.contact(ids[0],ids[1],{active:false}).kind,"passive");
   assert.deepEqual(instanceIds(s),before);
   const preview=s.preview(ids[0],ids[1]);assert.equal(preview.kind,"partial");
   assert.deepEqual(s.contact(ids[0],ids[1]),preview);
   const cluster=s.snapshot().bodies.find(b=>b.members.length===2);
   assert.equal(s.route(cluster.id,"cargo"),false);
   assert.equal(s.route(ids[0],"cargo"),false);
   const result=s.contact(cluster.id,ids[2]);assert.equal(result.kind,"complete");
   assert.deepEqual(defIds(s),recipe.outputs.flatMap(e=>Array(e.count).fill(e.definitionId)));
   assert.ok(instanceIds(s).every(id=>!before.includes(id)));
  }
 }
 const branch=create(),bb=pair(branch,I.iron,I.iron),c=branch.spawn(I.carbon);
 assert.deepEqual(branch.preview(bb,c).outputs,[I.steel]);
 const s=create(),a=pair(s,I.iron,I.iron),b=pair(s,I.iron,I.carbon),old=instanceIds(s);
 const peek=s.preview(a,b),before=JSON.stringify(s.snapshot());
 assert.equal(peek.recipeId,1004);assert.deepEqual(peek.outputs,[I.steel]);assert.equal(peek.leftovers.length,1);
 assert.equal(JSON.stringify(s.snapshot()),before);assert.deepEqual(s.contact(a,b),peek);
 assert.deepEqual(defIds(s),[I.iron,I.steel]);assert.ok(old.includes(peek.leftovers[0])&&instanceIds(s).includes(peek.leftovers[0]));
 const samePair=create(),sp1=pair(samePair,I.iron,I.iron),sp2=pair(samePair,I.iron,I.iron);
 samePair.contact(sp1,sp2);assert.deepEqual(defIds(samePair),[I.iron,I.ironIngot]);
 const fuel=create(),fp1=pair(fuel,I.carbon,I.carbon),fp2=pair(fuel,I.carbon,I.copper);
 assert.equal(fuel.contact(fp1,fp2).recipeId,1005);assert.deepEqual(defIds(fuel),[I.carbon,I.fuel]);
 const broken=create(),bp=pair(broken,I.iron,I.carbon),bad=broken.spawn(I.copper),prior=instanceIds(broken);
 assert.equal(broken.contact(bp,bad).kind,"failed");assert.deepEqual(instanceIds(broken),prior);
 assert.ok(broken.snapshot().bodies.every(x=>x.members.length===1));assert.equal(broken.preview(bp,bad).kind,"rejected");
 const both=create(),bp1=pair(both,I.iron,I.iron),bp2=pair(both,I.copper,I.copper),allBefore=instanceIds(both);
 assert.equal(both.contact(bp1,bp2).kind,"failed");assert.deepEqual(instanceIds(both),allBefore);
 const wrong=create(),raw=wrong.spawn(I.iron),ingot=wrong.spawn(I.ironIngot);
 assert.equal(wrong.contact(raw,ingot).kind,"failed");assert.ok(body(wrong,raw)&&body(wrong,ingot));
 // Explicit recipe availability and nonmutating blocked placements.
 const disabled=create({enabledRecipeIds:[1001]});const di=disabled.spawn(I.iron),dc=disabled.spawn(I.carbon);
 assert.equal(disabled.preview(di,dc).kind,"failed");
 let allow=true;const blocked=create({canPlace:()=>allow}),bl=pair(blocked,I.iron,I.iron),br=blocked.spawn(I.carbon);
 allow=false;const blockedBefore=blocked.snapshot();assert.equal(blocked.contact(bl,br).kind,"blocked");assert.deepEqual(blocked.snapshot(),blockedBefore);
 allow=true;assert.equal(blocked.contact(bl,br).kind,"complete");
 // Restoration retains target body identity and existing anchor metadata.
 for(const order of [[I.ironIngot,I.copperIngot],[I.copperIngot,I.ironIngot]]){
  const r=create(),target=r.spawn(I.damagedEngine,{anchorUntil:90}),first=r.spawn(order[0]),second=r.spawn(order[1]);
  assert.equal(r.contact(target,first).kind,"rejected");
  assert.equal(r.contact(first,target).kind,"partial");assert.equal(body(r,target).members.length,2);
  assert.equal(r.contact(second,target).kind,"complete");assert.equal(body(r,target).members[0].definitionId,I.engine);
  assert.equal(body(r,target).anchorUntil,90);assert.equal(r.route(target,"recovery"),true);assert.ok(!body(r,target));
 }
 const restore=create(),rt=restore.spawn(I.damagedEngine,{anchorUntil:90}),ri=restore.spawn(I.ironIngot);
 restore.contact(ri,rt);const rb=restore.spawn(I.carbon),riBefore=instanceIds(restore);
 restore.contact(rb,rt);assert.deepEqual(instanceIds(restore),riBefore);assert.equal(body(restore,rt).members.length,1);assert.equal(body(restore,rt).anchorUntil,90);
 const noPair=create(),aI=noPair.spawn(I.ironIngot),aC=noPair.spawn(I.copperIngot);
 assert.equal(noPair.contact(aI,aC).kind,"failed","ingots without target cannot form an arbitrary pair");
 // Storage and settlement preserve exclusive identity and reject duplicate/stale actions.
 const storage=create(),ore=storage.spawn(I.iron),oreId=body(storage,ore).members[0].id;
 assert.equal(storage.route(ore,"cargo",0),true);assert.equal(storage.route(ore,"reserve",0),false);
 const returned=storage.returnToField("cargo",0);assert.equal(body(storage,returned).members[0].id,oreId);
 assert.equal(storage.route(returned,"cargo",0),true);
 const premium=storage.spawn(I.pristineEngine);assert.equal(storage.route(premium,"recovery",0),true);
 assert.equal(storage.route(premium,"cargo",1),false);
 const settlement=storage.settle();assert.equal(settlement.sale,2);assert.deepEqual(settlement.sold,[oreId]);
 assert.equal(settlement.recovered.length,1);assert.deepEqual(storage.settle(),settlement);assert.equal(storage.returnToField("cargo",0),null);
 // Data-only additions and declared byproducts use the same resolver.
 const custom={id:999,familyId:9,name:"Byproduct",shape:"sample",mass:1,value:1,launchable:true,routes:["cargo"]};
 const extra={id:9001,priority:99,inputs:[{definitionId:I.copper,count:2},{definitionId:I.iron,count:1}],outputs:[{definitionId:999,count:2},{definitionId:I.iron,count:1}]};
 const customCatalog=bindCatalog([...definitions,custom],[...recipes,extra]),customSession=new ItemFixture(customCatalog);
 const cp=pair(customSession,I.copper,I.copper),ci=customSession.spawn(I.iron);
 assert.equal(customSession.contact(cp,ci).recipeId,9001);assert.deepEqual(defIds(customSession),[I.iron,999,999]);
 assert.throws(()=>bindCatalog([...definitions,definitions[0]],recipes));
 assert.throws(()=>bindCatalog(definitions,[...recipes,{...extra,outputs:[{definitionId:123456,count:1}]}]));
 assert.throws(()=>bindCatalog(definitions,[...recipes,{...recipes[0],id:777,outputs:[{definitionId:I.fuel,count:1}]}]));
 assert.throws(()=>bindCatalog(definitions,[{...recipes[0],inputs:[{definitionId:I.iron,count:2}]}]));
 assert.throws(()=>bindCatalog(definitions,[{...recipes[5],targetId:undefined}]));
 const replay=()=>{const r=create(),x=pair(r,I.iron,I.iron),y=pair(r,I.iron,I.carbon);r.contact(x,y);return r.snapshot();};
 assert.deepEqual(replay(),replay());
}
checks(assert);
console.log("A02/A04 item and recipe fixture checks passed");
