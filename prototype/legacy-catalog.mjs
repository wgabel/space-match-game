// Transitional catalog: keep the exact P4 material properties and rules.
// Shared raw/refined IDs match the future starter catalog; legacy higher tiers
// have explicitly reserved IDs and will be removed only when P5c is enabled.
import {bindCatalog} from './item-contract.mjs';
const legacyForms=Object.freeze({
 Fe:Object.freeze([101,111,121,131]),
 Cu:Object.freeze([102,112,122,132]),
 C:Object.freeze([103,113,123,133]),
 Fuel:Object.freeze([202])
});
const legacyRefinements=Object.freeze({
 Fe:Object.freeze([1001,1101,1201]),
 Cu:Object.freeze([1002,1102,1202]),
 C:Object.freeze([1003,1103,1203])
});
function createLegacyCatalog(cfg){
 if(!Array.isArray(cfg.prices)||cfg.prices.length<1||cfg.prices.length>4)throw Error("Invalid legacy tier count");
 const definitions=[],recipes=[];
 const familyIds={Fe:1,Cu:2,C:3,Fuel:5};
 for(const [family,forms] of Object.entries(legacyForms)){
  const limit=family==="Fuel"?1:cfg.prices.length;
  for(let i=0;i<limit;i++){
   const tier=i+1,routes=["cargo","reserve","quota"];
   const fuelEnergy=family==="Fuel"?45:family==="C"?cfg.fuel[i]:0;
   const repairBreach=family==="Fe"?tier:0,repairHull=repairBreach*10;
   if(fuelEnergy>0)routes.push("reactor");
   if(repairBreach)routes.push("repair");
   if(tier===1&&(family==="C"||family==="Cu"))routes.push("processor");
   definitions.push({id:forms[i],familyId:familyIds[family],family,tier,name:family+" "+tier,shape:family,
    mass:(cfg.materialMass[family]??1)*(cfg.tierMassScale[i]??1),value:cfg.prices[i],
    fuelEnergy,repairBreach,repairHull,launchable:true,routes});
   if(i+1<limit)recipes.push({id:legacyRefinements[family][i],priority:10,
    inputs:[{definitionId:forms[i],count:3}],outputs:[{definitionId:forms[i+1],count:1}]});
  }
 }
 const bound=bindCatalog(definitions,recipes);
 const definitionId=(family,tier)=>{
  const id=legacyForms[family]?.[tier-1];
  if(id===undefined)throw Error("Unknown legacy material form: "+family+" "+tier);
  bound.definition(id);return id;
 };
 return Object.freeze({...bound,definitionId,form:(family,tier)=>bound.definition(definitionId(family,tier))});
}
export {createLegacyCatalog};
