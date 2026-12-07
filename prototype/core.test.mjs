import {createSession,rockPieces,rockHit,rockContact} from './core.mjs';
import assert from 'node:assert/strict';
function checks(createSession,assert){
 // P25: compare the same initial conditions with no unrelated intake or walls.
 {
 const make=(surfaceMotion="rugged")=>createSession({mode:"fling",level:1,seed:42,config:{width:1600,height:800,centerDrop:true,initialCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000,surfaceMotion}});
 const exercise=(kind,family="Fe",tier=1)=>{
  const s=make(kind),p=s.spawn(200,350,family,tier),landings=[],trace=[];
  s.subscribe(e=>{if(e.type==="floorImpact")landings.push({x:e.x,strength:e.strength,speed:Math.hypot(p.vx,p.vy)});});
  assert(s.fling(p.id,-65,0).ok,"rugged launch");
  const launch=Math.hypot(p.vx,p.vy);
  for(let i=0;i<240;i++){s.tick();trace.push([p.x,p.y,p.vx,p.vy,p.surfaceHeight??0]);}
  return {s,p,landings,trace,launch};
 };
 const a=exercise("rugged"),b=exercise("rugged"),old=exercise("sliding");
 assert(JSON.stringify(a.trace)===JSON.stringify(b.trace)&&JSON.stringify(a.landings)===JSON.stringify(b.landings),"deterministic hop replay");
 assert(a.landings.length>=2&&a.landings.every((e,i)=>i===0||e.strength<=a.landings[i-1].strength+1e-8),"progressively smaller landing impacts");
 assert(a.trace.some(p=>p[4]>2)&&a.trace.every(p=>p[4]>=0&&p[1]===350),"nonnegative cosmetic lift, original aim line");
 assert(a.p.vx===0&&a.p.vy===0&&!a.p.shotActive&&!a.p.surfaceHeight,"settles completely");
 assert(a.trace.slice(-15).every(p=>p[0]===a.p.x),"rest is stable");
 assert(old.landings.length===0&&old.trace.every(p=>p[4]===0)&&old.launch===a.launch,"legacy launch and motion preserved");
 const plate=exercise("rugged","Fe",2);
 assert(Math.max(...plate.trace.map(p=>p[4]))<Math.max(...a.trace.map(p=>p[4])),"refined plate hops less than ore");
 const c=make(),p=c.spawn(200,350,"Fe"),q=c.spawn(245,350,"Fe");
 c.fling(p.id,-90,0);
 for(let i=0;i<45;i++)c.tick();
 assert(c.items.length===1&&c.items[0].units===2,"hop height does not bypass merge contacts");
 const d=make(),v=d.spawn(200,350,"Fe");d.fling(v.id,-60,0);
 for(let i=0;i<8;i++)d.tick();
 assert(v.surfaceHeight>0,"moving hop before routing");
 assert(d.route(v.id,"reserve",0).ok&&d.route(v.id,"field").ok&&!v.surfaceHeight&&!v.surfaceHopDuration,"routing resets transient hop state");
 }

 // Physical capacity in the visible center only; no count limit or edge fallback.
 {
 const make=(config={})=>createSession({mode:"fling",level:1,seed:42,config:{width:560,centerDrop:true,roughIntake:true,physicalCapacity:true,finiteIntake:true,initialCount:0,recipeMode:"direct",...config}});
 const s=make(),cx=s.cfg.width/2,cy=s.cfg.height/2;
 // Fill more than the old Training count away from the intake.
 for(let i=0;i<12;i++)s.spawn(25+(i%6)*45,30+Math.floor(i/6)*45,"Fe");
 assert(s.items.length>8&&s.dropOre("Cu"),"count limit removed");
 const arriving=s.items.at(-1);assert(Math.hypot(arriving.x-cx,arriving.y-cy)<=42+1e-8,"central landing only");
 assert(s.snapshot().intake.capacity===null,"no count cap");
 // Block just the marked region while leaving most of the field empty.
 const jam=make({dropBudget:2,spawnEvery:1});
 for(let y=cy-42;y<=cy+42;y+=28)for(let x=cx-42;x<=cx+42;x+=28)jam.spawn(x,y,"Rock");
 const count=jam.items.length,events=[];jam.subscribe(e=>events.push(e.type));
 jam.time=jam.nextSpawn;jam.advanceIntake();
 assert(jam.items.length===count&&jam.snapshot().intake.state==="blocked"&&jam.snapshot().intake.dropsLeft===2&&events.includes("intakeBlocked"),"central jam despite empty edges, supply preserved");
 jam.items=[];jam.time=jam.nextSpawn;jam.advanceIntake();assert(jam.items.length===1&&jam.snapshot().intake.state==="ready"&&jam.snapshot().intake.dropsLeft===1,"resume when center cleared");
 const dense=make();let drops=0;while(drops<50&&dense.dropOre("Fe"))drops++;
 assert(drops>0&&drops<50&&dense.items.every(p=>Math.hypot(p.x-cx,p.y-cy)<=42+1e-8),"no distant fallback");
 for(let i=0;i<dense.items.length;i++)for(let j=i+1;j<dense.items.length;j++)assert(!rockContact(dense.items[i],dense.items[j]),"central arrivals no overlap");
 }
 // Finite supply counts successful scheduled arrivals only; setup and
 // failed placement attempts never spend the budget.
 {
 const make=(budget=2)=>createSession({mode:"fling",seed:42,config:{centerDrop:true,roughIntake:true,recipeMode:"direct",initialCount:1,maxFieldItems:1,dropBudget:budget,spawnEvery:1,energyDrain:0,attackMin:1000,attackMax:1000}});
 const s=make(),advance=()=>{s.time=s.nextSpawn;s.advanceIntake();};
 assert(s.items.length===1&&s.snapshot().intake.dropsLeft===2&&s.snapshot().intake.state==="full","initial rocks outside budget and full state");
 advance();assert(s.metrics.blockedDrops===1&&s.snapshot().intake.dropsLeft===2,"full intake does not spend supply");
 s.items=[];assert(s.snapshot().intake.state==="ready","free space resumes waiting");
 const drop=s.dropOre.bind(s);s.dropOre=()=>false;advance();
 assert(s.snapshot().intake.state==="blocked"&&s.snapshot().intake.dropsLeft===2,"geometry blocked, count unchanged");
 s.dropOre=drop;advance();assert(s.metrics.drops===1&&s.snapshot().intake.dropsLeft===1,"successful drop spends one");
 const rock=s.items[0];s.strikeRock(rock.id);s.strikeRock(rock.id);assert(s.snapshot().intake.dropsLeft===1,"extraction not an intake drop");
 s.items=[];advance();assert(s.metrics.drops===2&&s.snapshot().intake.dropsLeft===0&&s.snapshot().intake.state==="exhausted"&&s.snapshot().intake.remaining===0,"last drop exhausts supply");
 s.items=[];const rng=s.rng.state,blocked=s.metrics.blockedDrops;for(let i=0;i<5;i++){s.time+=1;s.advanceIntake();}
 assert(s.items.length===0&&s.metrics.drops===2&&s.metrics.blockedDrops===blocked&&s.rng.state===rng&&s.status==="running","exhaustion no retry or automatic settlement");
 assert(s.playtestReport().intake.dropsLeft===0&&s.playtestReport().intake.state==="exhausted","report supply");
 const zero=make(0);assert(zero.snapshot().intake.state==="exhausted","zero budget");
 const ended=make();ended.end("test");assert(ended.snapshot().intake.state==="stopped"&&ended.snapshot().intake.dropsLeft===2,"ended state retains unspent budget");
 const unlimited=createSession({mode:"fling"});assert(unlimited.snapshot().intake.budget===null&&unlimited.snapshot().intake.dropsLeft===null,"comparison remains unlimited");
 for(const [level,budget] of [[1,24],[2,40],[3,80]]){const p=createSession({mode:"fling",level,config:{finiteIntake:true,centerDrop:true,roughIntake:true,recipeMode:"direct"}});assert(p.snapshot().intake.dropsLeft===budget,"difficulty budget");}
 let invalid=false;try{make(-1);}catch{invalid=true;}assert(invalid,"validate budget");
 const a=make(),b=make();for(const game of [a,b]){game.items=[];for(let i=0;i<3;i++){for(let k=0;k<65;k++)game.tick();game.items=[];}}assert(JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),"finite intake deterministic");
 }

 // Fictional display names and named ore definitions preserve bound IDs,
 // original resource outputs, recipes, and all operational properties.
 {
 const s=createSession({mode:"fling",config:{centerDrop:true,roughIntake:true,recipeMode:"direct",initialCount:0}});
 const expected=[[101,"Ferron"],[102,"Voltrium"],[103,"Pyronite"],[111,"Ferron plate"],[112,"Conductor"],[113,"Pyronite core"],[201,"Duranox alloy"],[202,"Flux cell"]];
 for(const [id,name] of expected)assert(s.catalog.definition(id).name===name,"fictional name on stable definition "+id);
 assert(s.catalog.deposits.length===5&&Object.isFrozen(s.catalog.deposits),"five immutable deposits");
 assert(s.catalog.recipeGuide.find(r=>r.id===1004).outputs[0].name==='Duranox alloy'&&s.catalog.recipeGuide.find(r=>r.id===1004).inputs[0].count===2,'catalog guide matches actual recipe');
 for(const [id,name,primary,bonus] of [[401,"Gravelspar","Fe",false],[402,"Voltraspar","Cu",false],[403,"Cindervex","C",false],[404,"Ferravex","Fe",true],[405,"Keldros","Cu",true]]){
  const d=s.catalog.oreFor(primary,bonus);
  assert(d.id===id&&d.name===name&&d.tier===1&&!d.launchable&&!d.routes.length&&d.mass===3,"named deposit "+name);
  assert(s.catalog.oreContents(id).join(",")===(bonus?primary+",C":primary)&&Object.isFrozen(s.catalog.oreContents(id)),"fixed output composition");
 }
 const p=s.spawn(100,100,"Fe");assert(p.name==="Ferron"&&p.parts[0].name==="Ferron"&&p.members[0].definitionId===101,"snapshot material identity");
 assert(s.snapshot().quota.name==="Ferron","named quota");
 assert(s.recipeOptions(p.id).every(o=>o.missing.every(x=>x.name)&&o.outputs.every(x=>x.name)),"named recipe hints");
 for(let i=0;i<60;i++){s.items=[];assert(s.dropOre(["Fe","Cu","C"][i%3]),"deposit drop");const rock=s.items[0],d=s.catalog.definition(rock.members[0].definitionId);assert(d.name===rock.name&&rock.contents===s.catalog.oreContents(d.id),"deposit identity and immutable contents");const before=rock.contents.join(",");s.strikeRock(rock.id);assert(s.strikeRock(rock.id).ok&&s.items.map(p=>p.family).join(",")===before,"named deposit extraction");}
 }

 // Extraction is a separate opt-in center-intake policy.
 {
 const make=()=>createSession({mode:"fling",level:3,seed:42,config:{centerDrop:true,roughIntake:true,recipeMode:"direct",initialCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000}});
 const s=make(),events=[];s.subscribe(e=>events.push(e.type));
 assert(s.dropOre("Fe"),"rock intake");const rock=s.items[0],contents=[...rock.contents],rng=s.rng.state;
 assert(rock.family==="Rock"&&rock.r>s.cfg.radius&&rock.hitsRemaining===2&&!rock.launchable,"rough rock shape and durability");
 assert(!s.route(rock.id,"reserve",0).ok&&!s.fling(rock.id,-80,0).ok&&s.recipeOptions(rock.id).length===0,"not usable raw material");
 assert(s.strikeRock(rock.id).ok&&rock.hitsRemaining===1&&s.items.length===1,"first tap cracks");
 const fits=s.fits.bind(s),ids=[s.nextId,s.nextMemberId];s.fits=()=>false;
 assert(!s.strikeRock(rock.id).ok&&s.get(rock.id)===rock&&rock.hitsRemaining===1&&s.nextId===ids[0]&&s.nextMemberId===ids[1],"blocked extraction atomic");
 s.fits=fits;assert(s.strikeRock(rock.id).ok&&!s.get(rock.id),"second tap releases");
 assert(s.items.map(p=>p.family).join(",")===contents.join(",")&&s.items.every(p=>p.tier===1&&!p.shotActive)&&s.rng.state===rng,"exact raw contents, no reroll or active shots");
 assert(!s.strikeRock(rock.id).ok&&events.includes("rockCracked")&&events.includes("rockBroken"),"stale rock rejected");
 for(let i=0;i<s.items.length;i++)for(let j=i+1;j<s.items.length;j++)assert(!rockContact(s.items[i],s.items[j]),"outputs separate");
 const pair=make();assert(pair.dropOre("Cu"),"mixed deposit fixture");const lump=pair.items[0];assert(lump.name==="Keldros"&&lump.contents.join(",")==="Cu,C","named mixed deposit");pair.strikeRock(lump.id);
 const placement=pair.openPlacement.bind(pair),pairIds=[pair.nextId,pair.nextMemberId];let tries=0;
 pair.openPlacement=(...args)=>++tries===2?null:placement(...args);
 assert(!pair.strikeRock(lump.id).ok&&pair.items.length===1&&pair.get(lump.id)===lump&&pair.nextId===pairIds[0]&&pair.nextMemberId===pairIds[1],"second output blocked leaves both contents intact");
 pair.openPlacement=placement;
 assert(pair.strikeRock(lump.id).ok&&pair.items.length===2&&pair.items[0].family==="Cu"&&pair.items[1].family==="C"&&!rockContact(pair.items[0],pair.items[1]),"two output extraction");
 const h=make(),target=h.spawn(180,160,"Rock"),shot=h.spawn(150,160,"Cu");shot.vx=20;h.contacts();assert(target.hitsRemaining===2,"passive weak contact harmless");
 shot.x=150;shot.y=160;target.x=180;target.y=160;h.fling(shot.id,-80,0);const impacts=[];h.subscribe(e=>impacts.push(e.type));h.contacts();assert(target.hitsRemaining===1&&!shot.shotActive&&impacts.includes("impact"),"strong hit cracks once");
 shot.x=150;shot.y=160;target.x=180;target.y=160;h.fling(shot.id,-80,0);h.contacts();assert(!h.get(target.id)&&h.get(shot.id)&&h.items.some(p=>p.family==="Fe"),"strong hit opens without consuming striker");
 const a=make(),b=make();for(const game of [a,b])for(const family of ["Fe","Cu","C","Fe"]){assert(game.dropOre(family),"deterministic rock drop");const p=game.items.at(-1);game.strikeRock(p.id);game.strikeRock(p.id);}
 assert(JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),"deterministic extraction");
 const old=createSession({mode:"fling",config:{centerDrop:true,initialCount:1}});assert(old.items[0].family==="Fe","legacy center intake unchanged");
 }

 // Landscape profile widens the logical plane; side and cargo holes follow config.
 {
 const s=createSession({mode:'fling',config:{width:560,centerDrop:true,recipeMode:'direct',initialCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000}});
 assert(s.cargoBin().left===224&&s.cargoBin().right===336,'wide cargo aperture follows center');
 const p=s.spawn(280,35,'Fe');s.fling(p.id,0,80);for(let i=0;i<100;i++)s.tick();assert(s.cargo.includes(p),'wide cargo delivery');
 const c=s.spawn(525,196,'Fe');s.breach=2;s.hull=60;s.fling(c.id,-60,0);for(let i=0;i<30;i++)s.tick();assert(!s.get(c.id)&&s.stats.repairs===1,'wide repair wall');
 }

 // Top aperture and deterministic free cargo pile (no merging in storage).
 {
 const make=()=>createSession({mode:"fling",config:{centerDrop:true,recipeMode:"direct",initialCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000,quotaCount:0}});
 const s=make(),b=s.cargoBin();
 assert(b.open&&b.left===124&&b.right===236,"cargo opening geometry");
 assert(!s.route(s.spawn(180,35,"Fe").id,"cargo").ok,"cargo cannot be dragged directly");
 const first=s.items[0];s.fling(first.id,0,80);for(let i=0;i<100;i++)s.tick();
 assert(!s.get(first.id)&&s.cargo.includes(first)&&first.cargoPose.y>first.cargoPose.r,"cargo physically enters and falls");
 const original=first.members[0].id;
 for(let i=0;i<7;i++){const p=s.spawn(180+(i%3-1)*25,35,["Fe","Cu","C"][i%3]);s.fling(p.id,0,80);for(let n=0;n<100;n++)s.tick();assert(s.cargo.includes(p),"cargo delivery "+i);}
 assert(!s.cargoBin().open&&s.cargo.filter(Boolean).length===8&&s.stats.merges===0,"capacity preserved, no cargo crafting");
 assert(s.cargo.every(p=>p.cargoPose.x>=p.cargoPose.r&&p.cargoPose.x<=b.width-p.cargoPose.r&&p.cargoPose.y>=p.cargoPose.r&&p.cargoPose.y<=b.height-p.cargoPose.r),"cargo bounded");
 const rejected=s.spawn(180,35,"Cu");s.fling(rejected.id,0,80);for(let i=0;i<20;i++)s.tick();assert(s.get(rejected.id),"full cargo rebounds");
 const snap=s.snapshot();snap.cargo[0].cargoPose.x=-999;assert(first.cargoPose.x>=0,"detached cargo pose");
 assert(s.route(first.id,"field").ok&&s.get(first.id)===first&&first.members[0].id===original&&!first.cargoPose,"retrieval preserves identity");
 const q=make(),partial=q.spawn(180,35,"Fe",1,2),miss=q.spawn(60,35,"Fe");q.fling(partial.id,0,80);q.fling(miss.id,0,80);for(let i=0;i<30;i++)q.tick();
 assert(q.get(partial.id)&&q.get(miss.id)&&q.cargo.every(p=>!p),"partial and wall miss retained");
 const a=make(),c=make();for(const game of [a,c]){for(let i=0;i<4;i++){const p=game.spawn(180,30,"Fe");game.fling(p.id,0,60);for(let k=0;k<100;k++)game.tick();}}assert(JSON.stringify(a.snapshot())===JSON.stringify(c.snapshot()),"cargo deterministic");
 }

 // Side chutes in the oblique experiment use physical admission, not drag routing.
 {
 const make=()=>createSession({mode:"fling",config:{centerDrop:true,recipeMode:"direct",initialCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000,quotaCount:0}});
 const s=make(),mid=s.cfg.height/2;s.energy=20;s.breach=2;s.hull=60;
 const carbon=s.spawn(35,mid,"C"),iron=s.spawn(s.cfg.width-35,mid,"Fe");
 assert(!s.route(carbon.id,"reactor").ok&&!s.route(iron.id,"repair").ok,"no direct routing into physical chutes");
 s.fling(carbon.id,60,0);s.fling(iron.id,-60,0);
 for(let i=0;i<30;i++)s.tick();
 assert(!s.get(carbon.id)&&!s.get(iron.id)&&s.energy>20&&s.breach===1&&s.stats.repairs===1,"fling into both side chutes");
 const bad=make(),c=bad.spawn(35,mid,"Cu"),closed=bad.spawn(bad.cfg.width-35,mid,"Fe"),outside=bad.spawn(35,30,"C");
 bad.fling(c.id,60,0);bad.fling(closed.id,-60,0);bad.fling(outside.id,60,0);
 for(let i=0;i<20;i++)bad.tick();
 assert(bad.get(c.id)&&bad.get(closed.id)&&bad.get(outside.id)&&bad.stats.repairs===0,"wrong item, closed repair, solid wall retain items");
 assert(c.vx>0&&closed.vx<0,"incorrect materials rebound");
 const partial=make(),p=partial.spawn(35,mid,"C",1,2);partial.fling(p.id,60,0);for(let i=0;i<30;i++)partial.tick();
 assert(partial.get(p.id)&&p.units===2,"partial rejected intact");
 const multi=make();multi.energy=10;const a=multi.spawn(15,mid-20,"C"),b=multi.spawn(15,mid+20,"C");a.vx=b.vx=-300;multi.move(.01);assert(multi.items.length===0,"simultaneous admissions do not skip bodies");
 }

 // Center-drop candidate circles can miss corners of irregular ore. Verify
 // real polygon contact under crowded deterministic seeded placements.
 for(let seed=1;seed<=30;seed++){
  const s=createSession({seed,mode:"fling",level:3,config:{centerDrop:true,initialCount:0}});
  for(let i=0;i<22;i++)assert(s.dropOre(),"central intake capacity");
  assert(s.items.every((p,i)=>s.items.slice(i+1).every(q=>!rockContact(p,q))),"central drop polygon clearance seed "+seed);
 }

 // Center intake: deterministic legal landing positions, static ground, existing fling.
 {
 const make=()=>createSession({mode:"fling",seed:42,config:{centerDrop:true,initialCount:3,spawnEvery:1000,quotaCount:0,attackMin:1000,attackMax:1000}});
 const s=make(),b=make();
 assert(s.cfg.drift===0&&s.snapshot().centerDrop&&s.items.length===3,"center intake enabled");
 assert(s.items[0].x===180&&s.items[0].y===196,"first drop exactly centered");
 assert(s.items.every((p,i)=>s.items.every((q,j)=>i===j||!rockContact(p,q))),"initial drops do not overlap");
 const before=s.items.map(p=>[p.x,p.y]);
 for(let i=0;i<120;i++){s.tick();b.tick();}
 assert(JSON.stringify(before)===JSON.stringify(s.items.map(p=>[p.x,p.y])),"no idle ground movement");
 assert(s.dropOre()&&b.dropOre()&&s.items.at(-1).droppedAt===s.time,"scheduled drop uses central intake");
 assert(JSON.stringify(s.snapshot())===JSON.stringify(b.snapshot()),"center drop deterministic");
 assert(s.fling(s.items[0].id,-40,0).ok,"fling remains available");
 }

 // Gravity batches: independent slots, stable original identities, ranked recipes.
 {
 const make=()=>createSession({mode:"gravity",seed:8,config:{initialCount:0,quotaCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000,drift:0}});
 const s=make(),input=["Fe","Fe","C","C","C","Cu","Fe"];
 const bodies=input.map((f,i)=>s.spawn(160+18*Math.cos(i),190+18*Math.sin(i),f));
 const old=bodies.map(p=>p.members[0].id);
 assert(s.placeGravity(160,190).ok&&s.gravityPoints[0].ids.length===7,"tap captures nearby originals");
 assert(!s.route(bodies[0].id,"cargo").ok,"captured item cannot route");
 assert(s.placeGravity(160,190).ok&&s.gravityPoints[1].ids.length===0&&!s.placeGravity(300,300).ok,"overlap exclusive and two slots");
 for(let i=0;i<48;i++)s.tick();
 assert(s.gravityPoints.length===0&&s.items.length===3&&s.items.some(p=>p.family==="Steel")&&s.items.some(p=>p.family==="Fuel"),"two recipes in one batch");
 assert(s.items.filter(p=>old.includes(p.members[0].id)).length===1,"exactly one original leftover");
 assert(s.playtestReport().gravity.bestBatch===2&&!s.placeGravity(100,100).ok,"batch metric and recharge");
 for(let i=0;i<90;i++)s.tick();
 assert(s.placeGravity(100,100).ok,"slot recharges");
 const cap=make();for(let i=0;i<12;i++)cap.spawn(180+Math.cos(i)*20,200+Math.sin(i)*20,"Fe");
 cap.placeGravity(180,200);assert(cap.gravityPoints[0].ids.length===9,"capacity enforced");
 for(let i=0;i<48;i++)cap.tick();
 assert(cap.items.length===6&&cap.playtestReport().gravity.bestBatch===3,"three merges without recursive refinement");
 const empty=make(),left=empty.spawn(120,120,"Cu");empty.placeGravity(120,120);for(let i=0;i<48;i++)empty.tick();
 assert(empty.get(left.id)===left&&left.gravityPoint===undefined,"unmatched body released intact");
 const jam=createSession({mode:"gravity",config:{initialCount:0,quotaCount:0,width:15,height:15,drift:0,spawnEvery:1000,attackMin:1000,attackMax:1000}});
 const ja=jam.spawn(7.5,7.5,"Fe"),jb=jam.spawn(7.5,7.5,"Cu"),next=jam.nextMemberId;
 jam.placeGravity(7.5,7.5);for(let i=0;i<48;i++)jam.tick();
 assert(jam.gravityPoints[0]?.blocked&&jam.items.length===2&&jam.nextMemberId===next&&jam.get(ja.id)===ja&&jam.get(jb.id)===jb,"blocked batch retains every original and allocates no identity");
 jam.cfg.width=360;jam.cfg.height=392;for(let i=0;i<12;i++)jam.tick();
 assert(jam.gravityPoints.length===0&&jam.items.length===2&&jam.items.every(p=>p.gravityPoint===undefined),"blocked release retries without losses");
 const a=createSession({mode:"gravity",seed:42}),b=createSession({mode:"gravity",seed:42});
 assert(a.items.length===54&&a.cfg.radius===7&&a.cfg.maxFieldItems===60&&a.cfg.recipeMode==="direct","dense experimental field uses direct starter catalog");
 for(const game of [a,b]){game.placeGravity(120,150);game.placeGravity(250,220);for(let i=0;i<150;i++)game.tick();}
 assert(JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),"gravity replay deterministic");
 }
 // First salvage experiment: guaranteed target, stable identity, no projectile momentum.
 {
 const make=()=>createSession({mode:"fling",config:{recipeMode:"salvage",initialCount:0,partialLifetime:20,quotaCount:0}});
 for(const order of [["Fe","Cu"],["Cu","Fe"]]){
  const s=make(),engine=s.spawn(180,200,"Engine"),id=engine.id,old=engine.members[0].id;
  assert(!s.shotPreview(id,-80,0)&&!s.fling(id,-80,0).ok&&s.recipeOptions(id)[0].missing.length===2,"target cannot launch and shows both ingredients");
  for(const family of order){
   const ingot=s.spawn(200,200,family,2);engine.vx=2;engine.vy=3;
   assert(s.contactPreview(ingot.id,id)===(engine.units===1?"partial":"complete"),"target contact preview");
   s.fling(ingot.id,-80,0);s.contacts();
   assert(s.items.length===1&&s.get(id)===engine&&engine.x===180&&engine.y===200&&engine.vx===2&&engine.vy===3,"target identity position and motion retained");
   if(engine.units===2)assert(engine.members[0].id===old&&engine.expiresAtTick===undefined&&!engine.launchable&&!s.route(id,"cargo").ok,"attachment preserves original engine without timer or routing");
  }
  assert(engine.tier===2&&!engine.restorationTarget&&engine.members[0].id!==old&&!engine.launchable,"completed engine uses new instance");
  assert(s.route(id,"cargo",0).ok&&s.snapshot().value===18,"restored engine sold through cargo");
 }
 const s=make(),engine=s.spawn(180,200,"Engine"),ingot=s.spawn(200,200,"Fe",2),original=[engine.members[0].id,ingot.members[0].id];
 s.fling(ingot.id,-80,0);s.contacts();const wrong=s.spawn(200,200,"C");s.fling(wrong.id,-80,0);s.contacts();
 assert(s.items.length===3&&s.get(engine.id).members[0].id===original[0]&&s.get(engine.id).x===180&&s.items.some(p=>p.members[0].id===original[1]),"wrong contact releases attachment while retaining target");
 const natural=createSession({mode:"fling",config:{recipeMode:"salvage"}});assert(natural.items.some(p=>p.restorationTarget)&&natural.items.some(p=>p.family==="Fe"&&p.tier===2),"guaranteed scenario");
 }
 // Playtest metrics count successful actions only and never mutate the run.
 {
 const s=createSession({mode:"line",seed:81,config:{recipeMode:"direct",initialCount:0,quotaCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000}});
 const a=s.spawn(40,100,"C"),b=s.spawn(100,100,"C"),c=s.spawn(160,100,"Cu");
 assert(s.merge([a.id,b.id,c.id]).ok,"report fixture fuel recipe");
 const fuel=s.items[0];s.energy=80;assert(s.route(fuel.id,"reactor").ok,"report fixture fuel delivery");
 assert(!s.route(fuel.id,"reactor").ok,"stale fuel action rejected");
 const steel=s.spawn(100,100,"Steel");assert(s.route(steel.id,"cargo",0).ok,"report fixture cargo");
 const before=JSON.stringify(s.snapshot()),r=s.playtestReport();
 assert(r.seed===81&&r.recipeMode==="direct"&&r.crafting.recipes[0].recipeId===1005&&r.crafting.recipes[0].count===1,"report identifies run and recipe");
 assert(r.fuel.restored===20&&r.fuel.wasted===25&&r.fuel.inputs[0].count===1,"report distinguishes actual restored and wasted fuel");
 assert(r.cargo.peak===1&&r.settlement===null,"running report is not settlement");
 r.actions.merges=99;assert(JSON.stringify(s.snapshot())===before&&s.playtestReport().actions.merges===1,"report detached and read-only");
 s.end("fixture");const ended=s.playtestReport();assert(ended.settlement.net===7&&ended.cargo.peak===1,"report preserves settlement and peak");
 const j=createSession({config:{initialCount:0,maxFieldItems:0,spawnEvery:1/60,attackMin:1000,attackMax:1000}});
 j.tick();assert(j.playtestReport().intake.blockedDrops===1&&j.playtestReport().intake.drops===0,"blocked intake counted once");
 }
 // P5c experimental catalog: same intake, direct three-input recipes, two forms.
 {
 const make=(mode="fling",recipeMode="direct")=>createSession({mode,config:{recipeMode,initialCount:0,quotaCount:0,partialLifetime:20}});
 const combinations=[{in:["Fe","Fe","Fe"],out:"Fe",tier:2},{in:["Cu","Cu","Cu"],out:"Cu",tier:2},{in:["C","C","C"],out:"C",tier:2},{in:["Fe","Fe","C"],out:"Steel",tier:1},{in:["C","C","Cu"],out:"Fuel",tier:1}];
 for(const recipe of combinations)for(const mode of ["line","fling"])for(const order of [[0,1,2],[0,2,1],[2,0,1]]){
  const s=make(mode),families=order.map(i=>recipe.in[i]);
  if(mode==="line"){
   const bodies=families.map((f,i)=>s.spawn(40+i*65,100,f));assert(s.merge(bodies.map(b=>b.id)).ok,"line mixed recipe");
  }else{
   const a=s.spawn(100,100,families[0]),b=s.spawn(120,100,families[1]);s.fling(a.id,-40,0);s.contacts();
   const pair=s.items[0];assert(pair.units===2&&pair.parts.length===2&&s.recipeOptions(pair.id).length>0,"mixed pair and hints");
   pair.x=100;pair.y=100;s.spawn(120,100,families[2]);s.fling(pair.id,-40,0);s.contacts();
  }
  assert(s.items.length===1&&s.items[0].family===recipe.out&&s.items[0].tier===recipe.tier,"correct recipe output in both modes");
 }
 const s=make(),a=s.spawn(100,100,"Fe"),b=s.spawn(120,100,"C"),original=[a.members[0].id,b.members[0].id];s.fling(a.id,-40,0);s.contacts();
 const pair=s.items[0];assert(pair.parts[0].family!==pair.parts[1].family&&rockPieces(pair)[0].length!==rockPieces(pair)[1].length,"each constituent retains distinct collider");
 assert(s.recipeOptions(pair.id)[0].missing[0].family==="Fe","context hint uses recipe resolver");
 pair.x=100;pair.y=100;const bad=s.spawn(120,100,"Cu");s.fling(pair.id,-40,0);s.contacts();
 assert(s.items.length===3&&s.items.every(p=>p.family===p.parts[0].family&&p.units===1)&&s.items.filter(p=>original.includes(p.members[0].id)).some(p=>p.family==="C"),"mixed scatter restores original shapes and identities");
 const expire=make(),ec=expire.spawn(100,100,"C");expire.spawn(120,100,"Cu");expire.fling(ec.id,-40,0);expire.contacts();expire.tickIndex=expire.items[0].expiresAtTick;expire.expirePartials();
 assert(expire.items.length===2&&expire.items.some(p=>p.family==="Cu")&&expire.items.some(p=>p.family==="C"),"mixed expiry restores original families");
 const rank=make();const r1=rank.spawn(80,100,"Fe"),r2=rank.spawn(100,100,"Fe"),r3=rank.spawn(180,100,"Fe"),r4=rank.spawn(200,100,"C");rank.fling(r1.id,-40,0);rank.contacts();rank.fling(r3.id,-40,0);rank.contacts();
 rank.items[0].x=140;rank.items[1].x=160;rank.fling(rank.items[0].id,-40,0);rank.contacts();
 assert(rank.items.length===2&&rank.items.some(p=>p.family==="Steel")&&rank.items.some(p=>p.family==="Fe"&&p.members[0].id===r3.members[0].id),"priority selects steel and retains surplus iron");
 const economy=make("line");const carbon=economy.spawn(40,100,"C"),copper=economy.spawn(100,100,"Cu"),carbon2=economy.spawn(160,100,"C");
 assert(!economy.route(carbon.id,"processor").ok&&economy.merge([carbon.id,copper.id,carbon2.id]).ok,"direct mode does not accept processor inputs");
 const fuel=economy.items[0];economy.energy=10;assert(economy.route(fuel.id,"reactor").ok&&economy.energy===55,"direct fuel energy preserved");
 const iron=economy.spawn(80,100,"Fe",2);economy.breach=2;economy.hull=70;assert(economy.route(iron.id,"repair").ok&&economy.hull===90&&economy.breach===0,"refined repair preserved");
 const steel=economy.spawn(100,100,"Steel");assert(economy.route(steel.id,"cargo",0).ok&&economy.snapshot().value===7,"steel cargo value");
 const old=make("line","mixed"),oc=old.spawn(40,100,"C"),ou=old.spawn(100,100,"Cu");assert(old.route(oc.id,"processor").ok&&old.route(ou.id,"processor").ok&&old.items[0].family==="Fuel","comparison keeps legacy processor");
 }
 // Catalog migration parity: legacy forms, route rewards, mass and sale values.
 {
 const session=createSession({mode:"fling",config:{initialCount:0,quotaCount:0}});
 for(const family of ["Fe","Cu","C","Fuel"])for(let tier=1;tier<=(family==="Fuel"?1:4);tier++){
  const item=session.spawn(80,100,family,tier);
  const def=session.definitionFor(item);
  assert(def.value===session.cfg.prices[tier-1]&&session.bodyMass(item)===(session.cfg.materialMass[family]??1)*session.cfg.tierMassScale[tier-1],"legacy catalog value/mass parity");
  assert(def.fuelEnergy===(family==="Fuel"?45:family==="C"?session.cfg.fuel[tier-1]:0),"legacy fuel parity");
  assert(def.repairBreach===(family==="Fe"?tier:0)&&def.repairHull===def.repairBreach*10,"legacy repair parity");
  assert(def.routes.includes("processor")===(tier===1&&(family==="C"||family==="Cu")),"legacy processor capability");
  session.energy=0;session.breach=10;session.hull=0;
  if(def.routes.includes("reactor")){assert(session.route(item.id,"reactor").ok&&session.energy===Math.min(100,def.fuelEnergy),"route uses bound fuel reward");}
  else if(def.routes.includes("repair")){assert(session.route(item.id,"repair").ok&&session.breach===10-def.repairBreach&&session.hull===def.repairHull,"route uses bound repair reward");}
  else{assert(!session.route(item.id,"reactor").ok&&!session.route(item.id,"repair").ok,"incompatible destinations retained");assert(session.route(item.id,"cargo",0).ok&&session.snapshot().value===def.value,"sale uses bound definition value");session.cargo[0]=null;}
 }
 const bound=session.catalog;
 for(const family of ["Fe","Cu","C"])for(let tier=1;tier<=4;tier++){
  const def=bound.form(family,tier),left={members:[{id:1,definitionId:def.id},{id:2,definitionId:def.id}]},right={members:[{id:3,definitionId:def.id}]};
  const plan=bound.resolve(left,right);
  assert(tier===4?plan.kind==="failed":plan.kind==="complete"&&plan.outputs[0]===bound.form(family,tier+1).id,"legacy recipe binding parity");
 }
 }
 const a=createSession({seed:7}),b=createSession({seed:7});for(let i=0;i<600;i++){a.tick();b.tick();}assert(JSON.stringify(a.snapshot())===JSON.stringify(b.snapshot()),"determinism");
 const s=createSession({config:{quotaCount:0}});s.items=[];const p=[s.spawn(40,100,"Fe"),s.spawn(140,100,"Fe"),s.spawn(240,100,"Fe")],block=s.spawn(90,100,"Cu");assert(!s.merge(p.map(x=>x.id)).ok,"blocker");block.y=160;assert(s.merge(p.map(x=>x.id)).ok,"merge");const out=s.items.find(x=>x.tier===2);assert(s.route(out.id,"cargo",0).ok,"cargo");s.end("test");assert(s.payout===9&&s.cargo.every(x=>!x),"automatic sale");s.end("again");assert(s.payout===9,"idempotence");
 const f=createSession({mode:"fling",config:{spawnEvery:1000,attackMin:1000,attackMax:1000}});f.items=[];f.nextSpawn=1000;
 const x=f.spawn(40,100,"Fe"),y=f.spawn(105,100,"Fe"),z=f.spawn(145,100,"Fe");
 assert(f.shotPreview(x.id,-120,0).vx===520&&f.shotPreview(x.id,120,0).vx===-520,"pull direction reverses launch");
 assert(f.shotPreview(x.id,0,0)===null&&f.shotPreview(x.id,-20,0).power<f.shotPreview(x.id,-120,0).power,"preview shares launch power and threshold");
 assert(f.fling(x.id,-120,0).ok&&x.vx===520&&x.shotActive,"strong reversed fling");
 for(let i=0;i<60&&f.items.length===3;i++)f.tick();
 const pair=f.items.find(p=>p.units===2);assert(pair&&f.items.length===2&&pair.vx>0&&pair.vx<135,"compact pair loses movement energy");
 assert(!f.route(pair.id,"cargo",0).ok,"partial pair cannot be sold");
 for(let i=0;i<60&&f.items.length>1;i++)f.tick();
 assert(f.items.length===1&&f.items[0].tier===2&&f.items[0].units===1&&f.items[0].vx>0&&f.items[0].vx<=45&&!f.items[0].shotActive,"one close triple refines with low passive momentum");
 // P3 uses the same mass for launch and impact, including compound bodies.
 {
 const weights=createSession({mode:"fling",config:{initialCount:0}});
 const iron=weights.spawn(80,100,"Fe"),copperLight=weights.spawn(140,100,"Cu"),carbon=weights.spawn(200,100,"C");
 const pull=-40,ip=weights.shotPreview(iron.id,pull,0),cp=weights.shotPreview(copperLight.id,pull,0),lp=weights.shotPreview(carbon.id,pull,0);
 assert(ip.vx<cp.vx&&cp.vx<lp.vx&&cp.vx===240,"same pull launches light carbon faster than iron");
 assert(Math.abs(ip.vx*weights.bodyMass(iron)-240)<1e-8&&Math.abs(lp.vx*weights.bodyMass(carbon)-240)<1e-8,"shared impulse before speed cap");
 const unchanged=JSON.stringify(weights.snapshot());
 assert(weights.shotPreview(-1,pull,0)===null&&weights.shotPreview(iron.id,Infinity,0)===null&&JSON.stringify(weights.snapshot())===unchanged,"invalid previews do not mutate");
 assert(weights.fling(iron.id,pull,0).ok&&iron.vx===ip.vx&&iron.vy===ip.vy,"preview equals committed velocity");
 const compound=weights.spawn(80,150,"Fe",1,2);
 assert(Math.abs(weights.shotPreview(compound.id,pull,0).vx-ip.vx/2)<1e-8,"compound mass slows launch");
 const refined=weights.spawn(80,200,"Fe",2);
 assert(weights.shotPreview(refined.id,pull,0).vx<ip.vx,"refined form uses tier mass");
 assert(weights.shotPreview(carbon.id,-10000,0).vx===weights.cfg.flingMaxSpeed,"light item speed cap");
 const control=createSession({mode:"fling",config:{initialCount:0,massDependentLaunch:false}});
 const controlIron=control.spawn(80,100,"Fe"),controlCarbon=control.spawn(140,100,"C");
 assert(control.shotPreview(controlIron.id,pull,0).vx===control.shotPreview(controlCarbon.id,pull,0).vx,"equal-launch comparison baseline");
 }
 const g=createSession({mode:"fling"});g.items=[];const a1=g.spawn(80,100,"Cu"),a2=g.spawn(100,100,"Cu"),b1=g.spawn(180,100,"Cu"),b2=g.spawn(200,100,"Cu");g.fling(a1.id,-40,0);g.contacts();g.fling(b1.id,-40,0);g.contacts();
 assert(g.items.length===2&&g.items.every(p=>p.units===2),"two compact pairs");
 const fourIds=g.items.flatMap(p=>p.members.map(m=>m.id)).sort((a,b)=>a-b);g.items[0].x=140;g.items[1].x=160;g.fling(g.items[0].id,-40,0);g.contacts();
 assert(g.items.length===2&&g.items.reduce((n,p)=>n+p.units*3**(p.tier-1),0)===4,"pair collision conserves all four units");
 assert(g.items.find(p=>p.tier===1).members[0].id===fourIds[3]&&!fourIds.includes(g.items.find(p=>p.tier===2).members[0].id),"pair plus pair retains original remainder and creates new product");
 // Recipe output and leftover placement must be atomic, even in a tiny field.
 assert(g.items.every((p,i)=>g.items.slice(i+1).every(q=>!rockContact(p,q))),"product and leftover do not overlap");
 for(const units of [1,2]){
  const jammed=createSession({mode:"fling",config:{initialCount:0,partialLifetime:20,width:30,height:30}});
  const a=jammed.spawn(15,15,"Fe",1,units),b=jammed.spawn(15,15,"Fe",1,units);
  const original=JSON.stringify(jammed.items.map(p=>p.members)),ids=[jammed.nextId,jammed.nextMemberId];
  const events=[];jammed.subscribe(e=>events.push(e.type));
  jammed.fling(a.id,-40,0);jammed.contacts();
  assert(jammed.items.length===2&&JSON.stringify(jammed.items.map(p=>p.members))===original,"blocked contact preserves original members");
  assert(jammed.nextId===ids[0]&&jammed.nextMemberId===ids[1]&&jammed.stats.merges===0&&events.includes("mergeBlocked"),"blocked contact allocates no identity or product");
  assert(!a.shotActive&&!b.shotActive,"blocked contact ends active shot");
 }
 const line=createSession({mode:"line",config:{initialCount:0,quotaCount:0}});
 const la=line.spawn(40,100,"Fe"),lb=line.spawn(100,100,"Fe"),lc=line.spawn(160,100,"Fe"),lf=line.spawn(240,100,"Fuel");
 assert(line.preview([la.id])&&line.preview([la.id,lb.id])&&line.preview([la.id,lb.id,lc.id]),"line prefix and completion are recipe-backed");
 assert(!line.preview([lf.id])&&!line.preview([la.id,lf.id])&&!line.preview([la.id,la.id]),"invalid line prefixes are rejected");
 const plan=line.linePlan([la.id,lb.id,lc.id]);assert(plan.kind==="complete"&&plan.recipeId===1001,"line selects catalog recipe");
 const le=[];line.subscribe(e=>le.push(e));assert(line.merge([la.id,lb.id,lc.id]).ok&&le.some(e=>e.recipeId===plan.recipeId&&e.item.members[0].definitionId===plan.outputs[0]),"line commits selected recipe output");
 const h=createSession({mode:"fling"});h.items=[];
 const shotIron=h.spawn(100,100,"Fe"),copper=h.spawn(120,100,"Cu");h.contacts();assert(h.items.length===2,"passive incompatible contacts are safe");
 shotIron.x=100;copper.x=120;assert(h.fling(shotIron.id,-50,0).ok,"launch");h.contacts();assert(h.items.length===2&&h.stats.destroyed===0&&h.stats.failedContacts===1&&h.items.every(p=>!p.shotActive),"wrong singles bounce intact");
 const passive=createSession({mode:"fling"});passive.items=[];passive.spawn(100,100,"Fe");passive.spawn(120,100,"Fe");passive.contacts();assert(passive.items.length===2,"passive matching contacts do not merge");
 const wrongTier=createSession({mode:"fling"});wrongTier.items=[];const first=wrongTier.spawn(100,100,"Fe"),second=wrongTier.spawn(120,100,"Fe",2);wrongTier.fling(first.id,-50,0);wrongTier.contacts();assert(wrongTier.items.length===2&&wrongTier.stats.failedContacts===1&&wrongTier.items.every(p=>!p.shotActive),"different tier bounces intact");
 // Heavy target fixture: copper has an artificial engine-like mass for this test only.
 const heavy=createSession({mode:"fling",config:{initialCount:0,materialMass:{Fe:1,Cu:12,C:1,Fuel:1}}});
 const light=heavy.spawn(100,100,"Fe"),target=heavy.spawn(120,100,"Cu");
 heavy.fling(light.id,-50,0);heavy.contacts();
 assert(light.vx<0&&target.vx>0&&target.vx<50,"light ore rebounds while heavy target barely moves");
 const scatter=createSession({mode:"fling",config:{initialCount:0,maxFieldItems:2}});
 const one=scatter.spawn(100,100,"Fe"),two=scatter.spawn(120,100,"Fe");
 scatter.fling(one.id,-50,0);scatter.contacts();
 const cluster=scatter.items.find(p=>p.units===2);assert(cluster.members.length===2&&cluster.members.some(m=>m.id===two.members[0].id),"partial retains second original instance");cluster.x=100;cluster.y=100;
 const wrong=scatter.spawn(120,100,"Cu");const originalIds=[...cluster.members,...wrong.members].map(m=>m.id).sort((a,b)=>a-b);scatter.fling(cluster.id,-50,0);
 scatter.contacts();
 assert(scatter.items.length===3&&scatter.items.filter(p=>p.family==="Fe").length===2&&scatter.items.every(p=>p.units===1&&!p.shotActive),"failed pair releases all three as passive singles");
 assert(JSON.stringify(scatter.items.flatMap(p=>p.members.map(m=>m.id)).sort((a,b)=>a-b))===JSON.stringify(originalIds),"scatter preserves all original identities");
 assert(scatter.stats.scattered===3&&scatter.stats.destroyed===0&&!scatter.dropOre(),"scatter may exceed intake cap without deletion");
 assert(new Set(scatter.items.map(p=>p.id)).size===3&&scatter.items.every(p=>p.x>=p.r&&p.x<=scatter.cfg.width-p.r&&p.y>=p.r&&p.y<scatter.cfg.height-p.r),"scatter unique and in bounds");
 assert(scatter.items.every((p,i)=>scatter.items.slice(i+1).every(q=>!rockContact(p,q))),"scatter starts with no overlaps");
 const count=scatter.items.length;scatter.contacts();assert(scatter.items.length===count,"secondary passive contact cannot chain");
 const pairs=createSession({mode:"fling",config:{initialCount:0}});
 const left=pairs.spawn(100,100,"Fe",1,2),right=pairs.spawn(120,100,"Cu",1,2);
 pairs.fling(left.id,-50,0);pairs.contacts();
 assert(pairs.items.length===4&&pairs.items.every(p=>p.units===1&&!p.shotActive)&&pairs.stats.scattered===4,"two wrong pairs scatter all four");
 const wall=createSession({mode:"fling"});wall.items=[];const nearWall=wall.spawn(15,100,"Fe");wall.fling(nearWall.id,100,0);wall.move(.02);assert(!nearWall.shotActive,"wall bounce ends shot eligibility");
 for(const mode of ["line","fling"]){const d=createSession({mode,config:{attackMin:1000,attackMax:1000,energyDrain:0}});assert(d.items.length===3,"gentle initial density");for(let i=0;i<7200;i++){d.tick();assert(d.items.length<=d.cfg.maxFieldItems,"bounded mining density");}}
 // Physics and drawing share the exact normalized convex outlines.
 const geometry=createSession({mode:"fling",config:{initialCount:0}});
 const rock=geometry.spawn(100,100,"Fe");
 assert(rockPieces(rock)[0].length===8&&rockHit(rock,100,100),"irregular rock shape");
 assert(!rockHit(rock,113,113),"empty clipped corner is not a hit");
 for(const family of ["Fe","Cu","C","Fuel"]){
  const poly=rockPieces({family,units:1})[0];
  const signs=poly.map((a,i)=>{const b=poly[(i+1)%poly.length],c=poly[(i+2)%poly.length];return Math.sign((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]));}).filter(Boolean);
  assert(signs.length>=3&&signs.every(x=>x===signs[0]),"each silhouette is convex");
  for(const axis of [0,1])assert(Math.min(...poly.map(v=>v[axis]))===-1&&Math.max(...poly.map(v=>v[axis]))===1,"shape retains wall/chute extents");
 }
 assert(rockPieces({family:"C",units:1})[0].length===5,"carbon has distinct angular shard silhouette");
 const hints=createSession({mode:"fling",config:{initialCount:0}});
 const hp=hints.spawn(80,100,"Fe"),hq=hints.spawn(120,100,"Fe"),hr=hints.spawn(160,100,"C");
 const original=JSON.stringify(hints.snapshot());
 assert(hints.contactPreview(hp.id,hq.id)==="partial"&&hints.contactPreview(hp.id,hr.id)==="bounce"&&hints.contactPreview(hp.id,hp.id)===null,"preview mirrors policy");
 assert(JSON.stringify(hints.snapshot())===original,"preview is read-only");
 const hintPair=hints.spawn(80,160,"Fe",1,2);
 assert(hints.contactPreview(hintPair.id,hq.id)==="complete"&&hints.contactPreview(hintPair.id,hr.id)==="scatter","partial outcome hints");
 const otherRock=geometry.spawn(140,100,"Cu");
 assert(!rockContact(rock,otherRock),"separated polygons do not collide");
 otherRock.x=120;assert(rockContact(rock,otherRock),"overlapping polygons collide");
 // Angular shards have a smaller silhouette than a full radius circle.
 const shardA=geometry.spawn(100,100,"C"),shardB=geometry.spawn(140,100,"C");
 let foundEmptyCircle=false;
 for(let dx=0;dx<=28;dx++)for(let dy=-28;dy<=28;dy++){
  if(Math.hypot(dx,dy)>28)continue;
  shardB.x=shardA.x+dx;shardB.y=shardA.y+dy;
  if(!rockContact(shardA,shardB))foundEmptyCircle=true;
 }
 assert(foundEmptyCircle,"circle approximation would report a false collision");
 const geometryPair=geometry.spawn(100,100,"Fe",1,2);
 assert(rockPieces(geometryPair).length===2&&rockHit(geometryPair,100,100),"semi merge has compound outline");
 // All profiles share the simulation but have distinct pacing.
 for(const mode of ["line","fling"]){
  const levels=[1,2,3].map(level=>createSession({mode,level}));
  assert(levels.map(s=>s.items.length).join(",")==="3,6,9","level starting counts");
  assert(levels.map(s=>s.cfg.spawnEvery).join(",")==="5,3,1.5","level intake intervals");
  assert(levels.map(s=>s.cfg.maxFieldItems).join(",")==="8,14,22","level density caps");
  const training=levels[0];
  for(let i=0;i<240;i++)training.tick();
  assert(training.items.length===3,"no immediate intake in training");
  for(let i=0;i<70;i++)training.tick();
  const dropped=training.items.find(p=>p.droppedAt!==undefined);
  assert(dropped&&dropped.y>=dropped.r&&dropped.y<=training.cfg.intakeHeight,"intake lands fully inside visible area");
 }
 const ceiling=createSession({mode:"fling",config:{initialCount:0}});
 const upward=ceiling.spawn(180,15,"Fe");ceiling.fling(upward.id,0,100);ceiling.move(.02);
 assert(upward.y>=upward.r&&upward.vy>0&&!upward.shotActive,"upward shot rebounds at visible ceiling");
 const jam=createSession({config:{initialCount:0,maxFieldItems:30}});
 const lanes=Math.floor(jam.cfg.width/(2*jam.cfg.radius+8));
 for(let i=0;i<lanes;i++)jam.spawn((i+.5)*jam.cfg.width/lanes,jam.cfg.intakeHeight/2,"Fe");
 assert(!jam.dropOre()&&jam.items.length===lanes,"blocked intake waits without overlap");
 const full=createSession();while(full.items.length<full.cfg.maxFieldItems)full.spawn(40,100,"Fe");
 assert(!full.dropOre(),"intake honors level capacity");
 // Physical deliveries are independent of gesture mode and commercial cargo.
 for(const mode of ["line","fling"]){
  const quotaRun=createSession({mode,config:{quotaCount:1,initialCount:0}});
  const floorY=quotaRun.cfg.height-quotaRun.cfg.radius;
  const blocked=quotaRun.spawn(60,floorY+8,"Fe");
  const delivered=quotaRun.spawn(180,floorY,"Fe");
  quotaRun.resolveFloor();
  assert(quotaRun.get(blocked.id)&&blocked.y===floorY,"solid floor retains items");
  assert(!quotaRun.get(delivered.id)&&quotaRun.quota.delivered===1&&!quotaRun.snapshot().quota.open,"correct delivery consumes item and closes chute");
  const extra=quotaRun.spawn(180,floorY+8,"Cu");quotaRun.resolveFloor();
  assert(quotaRun.get(extra.id)&&quotaRun.quota.wrong===0,"closed chute protects other items");
  quotaRun.end("test");assert(quotaRun.penalty===0&&quotaRun.payout===0,"completed quota no fine");
 }
 // A wrong quota body is retained regardless of form and motion.
 for(const mode of ["line","fling"]){
  const reject=createSession({mode,config:{initialCount:0,spawnEvery:1000,attackMin:1000,attackMax:1000,energyDrain:0}});
  const bad=reject.spawn(180,reject.cfg.height-14,"Cu");
  for(let i=0;i<120;i++)reject.tick();
  assert(reject.get(bad.id)===bad&&reject.quota.wrong===0&&reject.items.length===1,"passive wrong ore rests at gate without deletion or repeated fines");
  const pair=reject.spawn(180,reject.cfg.height-17,"C",1,2);pair.r=17;
  reject.resolveFloor();
  assert(reject.get(pair.id)===pair&&pair.units===2&&reject.quota.delivered===0,"wrong partial retained");
 }
 const violation=createSession({mode:"fling",config:{initialCount:0}});
 const valuable=violation.spawn(40,100,"Fe",2);violation.route(valuable.id,"cargo",0);
 const wrongTierItem=violation.spawn(180,violation.cfg.height-14,"Fe",2);
 violation.fling(wrongTierItem.id,0,-50);violation.resolveFloor();
 assert(violation.get(wrongTierItem.id)===wrongTierItem&&violation.quota.wrong===1&&wrongTierItem.vy<0&&!wrongTierItem.shotActive,"wrong active shot rebounds and counts once");
 violation.resolveFloor();assert(violation.quota.wrong===1,"repeat floor check cannot charge the same shot twice");
 const partial=violation.spawn(180,violation.cfg.height-17,"Fe",1,2);partial.r=17;
 violation.fling(partial.id,0,-50);violation.resolveFloor();
 assert(violation.get(partial.id)===partial&&violation.quota.wrong===2&&violation.status==="running","active wrong partial retained with strike");
 const lastWrong=violation.spawn(180,violation.cfg.height-14,"Cu");violation.fling(lastWrong.id,0,-50);violation.resolveFloor();
 assert(violation.get(lastWrong.id)===lastWrong&&violation.status==="ended"&&violation.reason==="Company quota violations","third wrong active shot ends expedition without deletion");
 assert(violation.grossSale===9&&violation.penalty===24&&violation.payout===-15,"gross cargo sale minus wrong and missing fines");
 violation.end("again");assert(violation.payout===-15,"quota settlement exactly once");
 // Successful completion cannot break nearby incompatible partials.
 const calm=createSession({mode:"fling",config:{initialCount:0}});
 const c1=calm.spawn(100,100,"Fe",1,2);c1.r=17;
 const c2=calm.spawn(120,100,"Fe");
 calm.fling(c1.id,-100,0);calm.contacts();
 const completed=calm.items[0];assert(completed.tier===2&&!completed.shotActive&&Math.hypot(completed.vx,completed.vy)<=45.000001,"completed merge loses shot eligibility and is speed capped");
 const nearby=calm.spawn(completed.x+20,completed.y,"Cu",1,2);nearby.r=17;
 calm.contacts();assert(calm.items.length===2&&nearby.units===2&&calm.stats.failedContacts===0,"completed product cannot trigger a new breakup");
 // Timed partials use fixed ticks, not UI time; expiry precedes new contacts.
 {
 const config={initialCount:0,partialLifetime:20,spawnEvery:1000,attackMin:1000,attackMax:1000,drift:0,energyDrain:0,quotaCount:0};
 const make=()=>{const s=createSession({mode:"fling",config});const a=s.spawn(100,100,"Fe");s.spawn(120,100,"Fe");s.fling(a.id,-40,0);s.contacts();s.items[0].vx=s.items[0].vy=0;s.items[0].shotActive=false;return s;};
 const timer=make(),initial=timer.items[0],id=initial.id,events=[],originalMembers=initial.members.map(m=>m.id);
 timer.subscribe(e=>events.push(e.type));
 assert(initial.expiresAtTick===1200&&timer.snapshot().items[0].stability===1,"20-second fixed tick lifetime");
 for(let i=0;i<1199;i++)timer.tick();
 assert(timer.get(id)===initial&&timer.snapshot().items[0].stability>0,"not expired one tick early");
 assert(timer.fling(id,-40,0).ok&&initial.expiresAtTick===1200,"fling does not renew stability");
 timer.tick();
 assert(!timer.get(id)&&timer.items.length===2&&timer.items.every(p=>p.units===1&&!p.shotActive&&p.expiresAtTick===undefined),"expiry releases both units, retires old body, clears timers");
 assert(JSON.stringify(timer.items.flatMap(p=>p.members.map(m=>m.id)))===JSON.stringify(originalMembers),"expiry preserves original instances");
 assert(timer.stats.expired===1&&events.filter(x=>x==="partialExpired").length===1,"expiry exactly once");
 timer.tick();assert(timer.stats.expired===1&&!timer.fling(id,-40,0).ok,"stale launch cannot target released body");
 const complete=make();complete.spawn(120,100,"Fe");complete.fling(complete.items[0].id,-40,0);complete.contacts();
 assert(complete.items.length===1&&complete.items[0].tier===2&&complete.items[0].expiresAtTick===undefined,"completion retires expiry");
 const wrong=make();wrong.spawn(120,100,"Cu");wrong.fling(wrong.items[0].id,-40,0);wrong.contacts();
 assert(wrong.items.length===3&&wrong.items.every(p=>p.expiresAtTick===undefined),"failed contact clears stability of all fragments");
 const blocked=make(),body=blocked.items[0];blocked.cfg.width=30;blocked.cfg.height=30;body.x=body.y=15;blocked.tickIndex=1200;
 blocked.expirePartials();assert(blocked.items.length===1&&blocked.stats.expired===0&&!blocked.fling(body.id,-40,0).ok,"blocked expiry retains a nonlaunchable compound");
 blocked.cfg.width=360;blocked.cfg.height=392;body.x=body.y=100;
 const incoming=blocked.spawn(120,100,"Fe");blocked.fling(incoming.id,-40,0);blocked.contacts();
 assert(blocked.items.length===2&&body.units===2&&blocked.contactPreview(incoming.id,body.id)==="bounce","expired pending body cannot merge");
 blocked.expirePartials();assert(blocked.items.length===3&&blocked.stats.expired===1,"blocked expiry retries when placement opens");
 const untimed=createSession({mode:"fling",config:{...config,partialLifetime:0}});
 const u=untimed.spawn(100,100,"Fe");untimed.spawn(120,100,"Fe");untimed.fling(u.id,-40,0);untimed.contacts();
 assert(untimed.snapshot().items[0].stability===null,"untimed default comparison");
 const first=make(),second=make();for(let i=0;i<1201;i++){first.tick();second.tick();}
 assert(JSON.stringify(first.snapshot())===JSON.stringify(second.snapshot()),"timed replay deterministic");
 }
 const edge=createSession({config:{initialCount:0}});
 const tooFar=edge.spawn(150,edge.cfg.height-14,"Fe");edge.resolveFloor();
 assert(edge.get(tooFar.id)&&edge.quota.delivered===0,"item must fit inside narrow opening");
 const physical=edge.spawn(180,edge.cfg.height-15,"Fe");for(let i=0;i<20;i++)edge.tick();
 assert(!edge.get(physical.id)&&edge.quota.delivered===1,"drifting into chute triggers physical delivery");
 const ownership=createSession({config:{initialCount:0,quotaCount:0}});const stored=ownership.spawn(80,80,"Cu");const storedId=stored.members[0].id;
 assert(ownership.route(stored.id,"cargo",0).ok&&ownership.cargo[0].members[0].id===storedId,"cargo retains instance");
 assert(ownership.route(stored.id,"reserve",0).ok&&ownership.reserve[0].members[0].id===storedId&&!ownership.cargo[0],"reserve exclusive ownership");
 assert(ownership.route(stored.id,"field").ok&&ownership.get(stored.id).members[0].id===storedId&&!ownership.reserve[0],"retrieval retains instance");
 const m=createSession();m.items=[];const c=m.spawn(40,40,"C"),cu=m.spawn(70,40,"Cu");assert(m.route(c.id,"processor").ok&&m.processor.members[0].id===c.members[0].id&&!m.get(c.id),"processor retains first ingredient");assert(m.route(cu.id,"processor").ok&&!m.processor,"craft consumes ingredients");const fuel=m.items.find(x=>x.family==="Fuel");m.energy=10;assert(m.route(fuel.id,"reactor").ok&&m.energy===55,"fuel");m.breach=2;const iron=m.spawn(40,40,"Fe");assert(m.route(iron.id,"repair").ok&&m.breach===1,"repair");
}
checks(createSession,(v,msg)=>assert.ok(v,msg));
console.log('Core checks passed');
