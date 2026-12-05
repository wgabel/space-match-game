// Provisional A03/A04 catalog for the headless fixture only. IDs are explicit.
import {bindCatalog} from './item-contract.mjs';
const Item=Object.freeze({iron:101,copper:102,carbon:103,ironIngot:111,copperIngot:112,compressedCarbon:113,steel:201,fuel:202,damagedEngine:301,engine:302,pristineEngine:303});
const material=(id,familyId,name,shape,mass,value,extra=[])=>({id,familyId,name,shape,mass,value,launchable:true,routes:["cargo","reserve",...extra]});
const equipment=(id,name,value,target=false)=>({id,familyId:7,name,shape:"engine",mass:12,value,launchable:false,target,routes:["cargo","recovery"]});
const definitions=[
 material(Item.iron,1,"Iron ore","iron-rock",1.3,2,["repair","quota"]),
 material(Item.copper,2,"Copper ore","copper-rock",1,2),
 material(Item.carbon,3,"Carbon","carbon-shard",.7,2,["reactor"]),
 material(Item.ironIngot,1,"Iron ingot","iron-bar",1.5,6),
 material(Item.copperIngot,2,"Copper ingot","copper-bar",1.2,9),
 material(Item.compressedCarbon,3,"Compressed carbon","carbon-pellet",1,5,["reactor"]),
 material(Item.steel,4,"Steel","steel-bar",1.6,7),
 material(Item.fuel,5,"Fuel cell","fuel-cell",1,6,["reactor"]),
 equipment(Item.damagedEngine,"Damaged engine",4,true),
 equipment(Item.engine,"Functional engine",18),
 equipment(Item.pristineEngine,"Pristine advanced engine",40)
];
const entry=(definitionId,count=1)=>({definitionId,count});
const recipes=[
 {id:1001,priority:10,inputs:[entry(Item.iron,3)],outputs:[entry(Item.ironIngot)]},
 {id:1002,priority:10,inputs:[entry(Item.copper,3)],outputs:[entry(Item.copperIngot)]},
 {id:1003,priority:10,inputs:[entry(Item.carbon,3)],outputs:[entry(Item.compressedCarbon)]},
 {id:1004,priority:20,inputs:[entry(Item.iron,2),entry(Item.carbon)],outputs:[entry(Item.steel)]},
 {id:1005,priority:30,inputs:[entry(Item.carbon,2),entry(Item.copper)],outputs:[entry(Item.fuel)]},
 {id:1006,priority:10,targetId:Item.damagedEngine,inputs:[entry(Item.damagedEngine),entry(Item.ironIngot),entry(Item.copperIngot)],outputs:[entry(Item.engine)]}
];
const createStarterCatalog=()=>bindCatalog(definitions,recipes);
export {Item,definitions,recipes,createStarterCatalog};
