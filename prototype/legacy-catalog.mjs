// Transitional catalog: keep the exact P4 material properties and rules.
// Shared raw/refined IDs match the future starter catalog; legacy higher tiers
// have explicitly reserved IDs and will be removed only when P5c is enabled.
import {bindCatalog} from './item-contract.mjs';
const legacyForms=Object.freeze({
 Fe:Object.freeze([101,111,121,131]),
 Cu:Object.freeze([102,112,122,132]),
 C:Object.freeze([103,113,123,133]),
 Fuel:Object.freeze([202]),
 Steel:Object.freeze([201]),
 Engine:Object.freeze([301,302]),
 Rock:Object.freeze([401])
});
const legacyRefinements=Object.freeze({
 Fe:Object.freeze([1001,1101,1201]),
 Cu:Object.freeze([1002,1102,1202]),
 C:Object.freeze([1003,1103,1203])
});
// Display names belong to definitions, not the stable family/recipe keys.
const materialNames=Object.freeze({
 Fe:Object.freeze(["Ferron","Ferron plate","Ferron laminate","Ferron structural block"]),
 Cu:Object.freeze(["Voltrium","Conductor","Voltrium circuit","Voltrium array"]),
 C:Object.freeze(["Pyronite","Pyronite core","Pyronite cluster","Pyronite matrix"]),
 Steel:Object.freeze(["Duranox alloy"]),
 Fuel:Object.freeze(["Flux cell"])
});
// Deposits are different definitions, not different refinement tiers.
// Preserve P17's primary family distribution and optional Pyronite yield.
const depositTypes=Object.freeze([
 {id:401,name:"Gravelspar",contents:["Fe"]},
 {id:402,name:"Voltraspar",contents:["Cu"]},
 {id:403,name:"Cindervex",contents:["C"]},
 {id:404,name:"Ferravex",contents:["Fe","C"]},
 {id:405,name:"Keldros",contents:["Cu","C"]}
].map(d=>Object.freeze({...d,contents:Object.freeze(d.contents)})));
function createLegacyCatalog(cfg){
 if(!Array.isArray(cfg.prices)||cfg.prices.length<1||cfg.prices.length>4)throw Error("Invalid legacy tier count");
 const definitions=[],recipes=[];
 const familyIds={Fe:1,Cu:2,C:3,Fuel:5,Steel:4};
 const mixed=cfg.recipeMode!=="legacy",processor=cfg.recipeMode!=="direct"&&cfg.recipeMode!=="salvage";
 const single=f=>f==="Fuel"||f==="Steel";
 const experimentalValues={Fe:[2,6],Cu:[2,9],C:[2,5],Fuel:[6],Steel:[7]};
 const experimentalMass={Fe:[1.3,1.5],Cu:[1,1.2],C:[.7,1],Fuel:[1],Steel:[1.6]};
 for(const [family,forms] of Object.entries(legacyForms)){
  if(family==="Engine"||family==="Rock")continue;
  if(family==="Steel"&&!mixed)continue;
  const limit=single(family)?1:mixed?2:cfg.prices.length;
  for(let i=0;i<limit;i++){
   const tier=i+1,routes=["cargo","reserve","quota"];
   const fuelEnergy=family==="Fuel"?45:family==="C"?cfg.fuel[i]:0;
   const repairBreach=family==="Fe"?tier:0,repairHull=repairBreach*10;
   if(fuelEnergy>0)routes.push("reactor");
   if(repairBreach)routes.push("repair");
   if(processor&&tier===1&&(family==="C"||family==="Cu"))routes.push("processor");
   definitions.push({id:forms[i],familyId:familyIds[family],family,tier,name:materialNames[family][i],shape:mixed&&tier===2?family+"2":family,
    mass:mixed?experimentalMass[family][i]:(cfg.materialMass[family]??1)*(cfg.tierMassScale[i]??1),value:mixed?experimentalValues[family][i]:cfg.prices[i],
    fuelEnergy,repairBreach,repairHull,launchable:true,routes});
   if(i+1<limit)recipes.push({id:legacyRefinements[family][i],priority:10,
    inputs:[{definitionId:forms[i],count:3}],outputs:[{definitionId:forms[i+1],count:1}]});
  }
 }
 if(mixed){
  recipes.push({id:1004,priority:20,inputs:[{definitionId:101,count:2},{definitionId:103,count:1}],outputs:[{definitionId:201,count:1}]},
   {id:1005,priority:30,inputs:[{definitionId:103,count:2},{definitionId:102,count:1}],outputs:[{definitionId:202,count:1}]});
 }
 if(cfg.recipeMode==="salvage"){
  for(const [i,id] of legacyForms.Engine.entries())definitions.push({id,familyId:7,family:"Engine",tier:i+1,name:i?"Functional engine":"Damaged engine",shape:i?"Engine2":"Engine",mass:12,value:i?18:4,launchable:false,target:i===0,routes:["cargo"]});
  recipes.push({id:1006,priority:10,targetId:301,inputs:[{definitionId:301,count:1},{definitionId:111,count:1},{definitionId:112,count:1}],outputs:[{definitionId:302,count:1}]});
 }
 if(cfg.roughIntake)for(const d of depositTypes)definitions.push({id:d.id,familyId:8,family:"Rock",tier:1,name:d.name,shape:"Rock",mass:3,value:0,launchable:false,routes:[]});
 const bound=bindCatalog(definitions,recipes);
 const definitionId=(family,tier)=>{
  const id=legacyForms[family]?.[tier-1];
  if(id===undefined)throw Error("Unknown legacy material form: "+family+" "+tier);
  bound.definition(id);return id;
 };
 // A read-only descriptive projection of the validated recipe catalog.
 const describe=entries=>Object.freeze(entries.map(e=>Object.freeze({name:bound.definition(e.definitionId).name,count:e.count})));
 const recipeGuide=Object.freeze(recipes.map(r=>Object.freeze({id:r.id,inputs:describe(r.inputs),outputs:describe(r.outputs)})));
 const deposits=cfg.roughIntake?depositTypes:Object.freeze([]);
 const oreFor=(primary,bonus=false)=>{
  const d=deposits.find(o=>o.contents[0]===primary&&o.contents.length===(bonus?2:1));
  if(!d)throw Error("Unknown deposit combination");
  return bound.definition(d.id);
 };
 const oreContents=id=>{
  const d=deposits.find(o=>o.id===id);
  if(!d)throw Error("Unknown deposit definition: "+id);
  return d.contents;
 };
 return Object.freeze({...bound,definitionId,form:(family,tier)=>bound.definition(definitionId(family,tier)),deposits,oreFor,oreContents,recipeGuide});
}
export {createLegacyCatalog};
