// Engine-independent A02/A04 feasibility fixture. No browser, physics, or effect engine.
// Stable numeric definition/recipe IDs are data identities, not labels or array indexes.
const validId=id=>Number.isSafeInteger(id)&&id>0;
const fail=message=>{throw new Error(message);};
const counts=ids=>{const out=new Map();for(const id of ids)out.set(id,(out.get(id)||0)+1);return out;};
const subset=(a,b)=>[...a].every(([id,n])=>(b.get(id)||0)>=n);
const same=(a,b)=>subset(a,b)&&subset(b,a);
const clone=value=>JSON.parse(JSON.stringify(value));
const compareItems=(a,b)=>a.id-b.id;
const routes=new Set(["cargo","reserve","recovery","reactor","repair","quota","processor"]);
function bindCatalog(definitions,recipes){
 const defs=new Map(),bound=[];
 for(const raw of definitions){
  const d=clone(raw);
  if(!validId(d.id)||defs.has(d.id)||!validId(d.familyId)||typeof d.name!=="string"||!d.name||typeof d.shape!=="string"||!d.shape||
    !Number.isFinite(d.mass)||d.mass<=0||!Number.isFinite(d.value)||d.value<0||typeof d.launchable!=="boolean"||
    !Array.isArray(d.routes)||d.routes.some(r=>!routes.has(r))||new Set(d.routes).size!==d.routes.length||
    (d.target===true&&d.launchable))fail("Invalid item definition: "+d.id);
  Object.freeze(d.routes);defs.set(d.id,Object.freeze(d));
 }
 const ids=new Set();
 const readEntries=(entries,label)=>{
  if(!Array.isArray(entries)||!entries.length)fail("Empty "+label);
  const out=new Map();
  for(const entry of entries){
   if(!defs.has(entry.definitionId)||!validId(entry.count)||out.has(entry.definitionId))fail("Invalid "+label+" reference/count");
   out.set(entry.definitionId,entry.count);
  }
  return out;
 };
 for(const r of recipes){
  if(!validId(r.id)||ids.has(r.id)||!Number.isSafeInteger(r.priority))fail("Invalid recipe identity/priority");
  ids.add(r.id);
  const input=readEntries(r.inputs,"input"),output=readEntries(r.outputs,"output");
  // The initial slice only supports 3-input recipes and at most one designated target.
  if([...input.values()].reduce((a,b)=>a+b,0)!==3)fail("Starter recipes require three inputs");
  const targets=[...input.keys()].filter(id=>defs.get(id).target===true);
  if(r.targetId!==undefined){
   if(targets.length!==1||targets[0]!==r.targetId||input.get(r.targetId)!==1||[...output.values()].reduce((a,b)=>a+b,0)!==1)fail("Invalid restoration target/output");
  }else if(targets.length)fail("Target recipe must designate its target");
  if([...output.keys()].some(id=>defs.get(id).target===true))fail("Output cannot be a damaged target in starter fixture");
  bound.push({id:r.id,priority:r.priority,targetId:r.targetId,input,output});
 }
 for(let i=0;i<bound.length;i++)for(let j=i+1;j<bound.length;j++){
  const a=bound[i],b=bound[j];if(a.targetId!==b.targetId)continue;
  const union=new Map(a.input);for(const [id,n] of b.input)union.set(id,Math.max(n,union.get(id)||0));
  const competing=[...union.values()].reduce((n,x)=>n+x,0)<=4;
  if(competing&&a.priority===b.priority&&(!same(a.input,b.input)||!same(a.output,b.output)))fail("Competing recipes need distinct priority");
 }
 bound.sort((a,b)=>b.priority-a.priority||a.id-b.id);
 const definition=id=>defs.get(id)||fail("Unknown definition: "+id);
 // Recipe maps stay private inside the binder; expose only detached results.
 // One prefix, two contact participants, or three line-selected bodies.
 // Every completed match must use at least one original instance from each group.
 function resolveGroups(groups,{enabledRecipeIds=null}={}){
  if(!Array.isArray(groups)||groups.length<1||groups.length>3||groups.some(g=>!g.members.length||g.members.length>2))fail("Invalid recipe groups");
  const all=groups.flatMap(g=>g.members).sort(compareItems);
  if(all.length>4||new Set(all.map(i=>i.id)).size!==all.length)fail("Invalid contact members");
  for(const i of all)definition(i.definitionId);
  const targetMembers=all.filter(i=>definition(i.definitionId).target===true);
  if(targetMembers.length>1)return {kind:"failed",members:all.map(i=>i.id)};
  const target=targetMembers[0],groupIds=groups.map(g=>new Set(g.members.map(i=>i.id)));
  const available=bound.filter(r=>(enabledRecipeIds===null||enabledRecipeIds.includes(r.id))&&r.targetId===target?.definitionId);
  const present=counts(all.map(i=>i.definitionId));
  for(const r of available){
   if(!subset(r.input,present))continue;
   // At most four members: enumerate legal triples, require every group,
   // choose lexicographically lowest instance IDs for interchangeable inputs.
   let selected=null;
   for(let i=0;i<all.length&&!selected;i++)for(let j=i+1;j<all.length&&!selected;j++)for(let k=j+1;k<all.length&&!selected;k++){
    const items=[all[i],all[j],all[k]];
    if(!groupIds.every(ids=>items.some(x=>ids.has(x.id))))continue;
    if(same(counts(items.map(x=>x.definitionId)),r.input))selected=items;
   }
   if(!selected)continue;
   const consumed=selected.map(x=>x.id);
   return {kind:"complete",recipeId:r.id,consumed,outputs:[...r.output].sort((a,b)=>a[0]-b[0]).flatMap(([id,n])=>Array(n).fill(id)),leftovers:all.filter(x=>!consumed.includes(x.id)).map(x=>x.id)};
  }
  // One-member prefixes support line preview; two-member partials support contact and line.
  const options=all.length<3?available.filter(r=>subset(present,r.input)).map(r=>({recipeId:r.id,
   missing:[...r.input].flatMap(([id,n])=>Array(n-(present.get(id)||0)).fill(id)),
   outputs:[...r.output].flatMap(([id,n])=>Array(n).fill(id))})): [];
  return options.length?{kind:"partial",options}:{kind:"failed",members:all.map(i=>i.id)};
 }
 // Batch attraction uses the same ranked definitions, but may consume several
 // disjoint triples. Outputs never re-enter this original-input pool.
 function resolveBatch(members){
  if(!Array.isArray(members)||new Set(members.map(m=>m.id)).size!==members.length)fail("Invalid batch members");
  let remaining=members.slice().sort(compareItems);
  for(const m of remaining)definition(m.definitionId);
  const completed=[];
  for(const r of bound.filter(r=>r.targetId===undefined)){
   while(subset(r.input,counts(remaining.map(m=>m.definitionId)))){
    const consumed=[...r.input].flatMap(([id,n])=>remaining.filter(m=>m.definitionId===id).slice(0,n).map(m=>m.id)).sort((a,b)=>a-b);
    const used=new Set(consumed);
    completed.push({recipeId:r.id,consumed,outputs:[...r.output].sort((a,b)=>a[0]-b[0]).flatMap(([id,n])=>Array(n).fill(id))});
    remaining=remaining.filter(m=>!used.has(m.id));
   }
  }
  return {completed,leftovers:remaining.map(m=>m.id)};
 }
 const resolve=(left,right,options)=>resolveGroups([left,right],options);
 return Object.freeze({definition,resolve,resolveGroups,resolveBatch});
}
class ItemFixture {
 #catalog;#bodies=new Map();#stored=new Map();#nextItem=1;#nextBody=1;#settled=null;#canPlace;#enabled;
 constructor(catalog,{canPlace=()=>true,enabledRecipeIds=null,capacity=8}={}){
  this.#catalog=catalog;this.#canPlace=canPlace;this.#enabled=enabledRecipeIds===null?null:[...enabledRecipeIds];
  if(!validId(capacity))fail("Invalid capacity");
  this.capacity=capacity;
 }
 #item(definitionId){this.#catalog.definition(definitionId);return Object.freeze({id:this.#nextItem++,definitionId});}
 #body(members,anchorUntil=null){const body={id:"body:"+this.#nextBody++,members,anchorUntil};this.#bodies.set(body.id,body);return body;}
 #target(body){return body.members.find(i=>this.#catalog.definition(i.definitionId).target===true);}
 #launchable(body){return body.members.every(i=>this.#catalog.definition(i.definitionId).launchable);}
 spawn(definitionId,{anchorUntil=null}={}){
  if(this.#settled)fail("Run ended");
  return this.#body([this.#item(definitionId)],anchorUntil).id;
 }
 snapshot(){return clone({bodies:[...this.#bodies.values()],stored:[...this.#stored].map(([slot,item])=>({slot,item})),settlement:this.#settled,nextItem:this.#nextItem,nextBody:this.#nextBody});}
 preview(sourceId,targetId){
  if(this.#settled||sourceId===targetId)return {kind:"rejected"};
  const a=this.#bodies.get(sourceId),b=this.#bodies.get(targetId);
  if(!a||!b||!this.#launchable(a))return {kind:"rejected"};
  return this.#catalog.resolve(a,b,{enabledRecipeIds:this.#enabled});
 }
 contact(sourceId,targetId,{active=true}={}){
  if(this.#settled)return {kind:"rejected"};
  const a=this.#bodies.get(sourceId),b=this.#bodies.get(targetId);
  if(!a||!b||a===b)return {kind:"rejected"};
  if(!active)return {kind:"passive"};
  const plan=this.preview(sourceId,targetId);if(plan.kind==="rejected")return plan;
  // This is a headless placement seam, not a physical solver. No IDs are
  // allocated and nothing is retired until the proposed placement is accepted.
  if(!this.#canPlace(clone(plan)))return {kind:"blocked"};
  const members=[...a.members,...b.members].sort(compareItems);
  const targetBody=this.#target(b)?b:this.#target(a)?a:null;
  const targetItem=targetBody&&this.#target(targetBody);
  if(plan.kind==="partial"){
   if(targetBody){this.#bodies.delete(targetBody===a?b.id:a.id);targetBody.members=members;}
   else{this.#bodies.delete(a.id);this.#bodies.delete(b.id);this.#body(members);}
  }else if(plan.kind==="complete"){
   const leftovers=members.filter(i=>plan.leftovers.includes(i.id));
   const outputs=plan.outputs.map(id=>this.#item(id));
   this.#bodies.delete(a.id);this.#bodies.delete(b.id);
   if(targetBody){targetBody.members=[outputs.shift()];this.#bodies.set(targetBody.id,targetBody);}
   for(const i of [...outputs,...leftovers])this.#body([i]);
  }else{
   // Incompatible singles are unchanged. Only compounds are released.
   for(const body of [a,b]){
    if(body.members.length===1)continue;
    this.#bodies.delete(body.id);
    for(const i of body.members){
     if(targetBody===body&&i===targetItem){body.members=[i];this.#bodies.set(body.id,body);}
     else this.#body([i]);
    }
   }
  }
  return clone(plan);
 }
 route(bodyId,destination,index=0){
  if(this.#settled||!Number.isInteger(index)||index<0||index>=this.capacity)return false;
  const body=this.#bodies.get(bodyId);if(!body||body.members.length!==1)return false;
  const item=body.members[0];if(!this.#catalog.definition(item.definitionId).routes.includes(destination))return false;
  // Routing fixture exercises exclusive ownership, not actual fuel/repair/quota predicates.
  if(!["cargo","reserve","recovery"].includes(destination))return false;
  const slot=destination+":"+index;if(this.#stored.has(slot))return false;
  this.#bodies.delete(bodyId);this.#stored.set(slot,item);return true;
 }
 returnToField(destination,index=0){
  if(this.#settled)return null;
  const slot=destination+":"+index,item=this.#stored.get(slot);if(!item)return null;
  if(!this.#canPlace({kind:"return",item:{...item}}))return null;
  this.#stored.delete(slot);return this.#body([item]).id;
 }
 settle(){
  if(this.#settled)return clone(this.#settled);
  const result={sale:0,sold:[],recovered:[]};
  for(const [slot,item] of this.#stored){
   if(slot.startsWith("cargo:")){result.sale+=this.#catalog.definition(item.definitionId).value;result.sold.push(item.id);this.#stored.delete(slot);}
   else if(slot.startsWith("recovery:")){result.recovered.push(item.id);this.#stored.delete(slot);}
  }
  this.#settled=result;return clone(result);
 }
}
export {bindCatalog,ItemFixture};
