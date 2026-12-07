import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {Script} from 'node:vm';
const dir=new URL('./',import.meta.url);
const read=name=>readFile(new URL(name,dir),'utf8');
const itemContract=(await read('item-contract.mjs')).replace('export {bindCatalog,ItemFixture};','');
const legacyCatalog=(await read('legacy-catalog.mjs')).replace("import {bindCatalog} from './item-contract.mjs';",'').replace('export {createLegacyCatalog};','');
const core=(await read('core.mjs')).replace("import {createLegacyCatalog} from './legacy-catalog.mjs';",'').replace('export const CFG','const CFG').replace('export {createSession,LEVELS,rockPieces,rockHit,rockContact};','');
const conceptSprites=(await read('concept-sprites.mjs')).replace('export {conceptItemId,conceptSpriteSource,conceptSpriteRects};','');
const conceptUi=(await read('concept-ui.mjs')).replace('export {conceptUiReady,drawConceptUi,tileConceptRail,drawConceptPanel,styleConceptControl,conceptUiRects,conceptUiPng};','');
const presentation=(await read('presentation.mjs')).replace("import {rockPieces} from './core.mjs';",'').replace("import {conceptSpriteSource} from './concept-sprites.mjs';",'').replace('export {drawMineral,createPresentationEffects,obliqueDropPose,drawGroundShadow,createObliqueMotion,obliqueLocalPoint};','');
const adapter=(await read('web.mjs')).replace("import {createSession,CFG,rockPieces,rockHit} from './core.mjs';",'').replace("import {conceptUiReady,drawConceptUi,tileConceptRail,drawConceptPanel,styleConceptControl} from './concept-ui.mjs';",'').replace("import {drawMineral,createPresentationEffects,obliqueDropPose,drawGroundShadow,createObliqueMotion,obliqueLocalPoint} from './presentation.mjs';",'');
// Validate the actual inline JavaScript, not only its source modules.
new Script(itemContract+'\n'+legacyCatalog+'\n'+core+'\n'+conceptSprites+'\n'+conceptUi+'\n'+presentation+'\n'+adapter,{filename:'space-match-inline.js'});
const html=(await read('index.html')).replace('<script type="module" src="./web.mjs"></script>',()=>'<script type="module">\n'+itemContract+'\n'+legacyCatalog+'\n'+core+'\n'+conceptSprites+'\n'+conceptUi+'\n'+presentation+'\n'+adapter+'\n</script>');
const target=new URL('../dist/',dir);
await mkdir(target,{recursive:true});
await writeFile(new URL('space-match.html',target),html);
console.log('Created dist/space-match.html');
