import {getLanguage,subscribeLanguage,translateText} from '../i18n/i18n.js';
import {tapToolDefaults,tapProfileKeys,copyTapProfile,validateTapGeometry,tapFeed} from './tap-tool.js';
import {threadToolDefaults,threadToolKeys,threadReferenceKeys,threadMillSections,validateThreadMill} from './thread-mill.js';
import {threadToolFields,updateThreadToolFields,syncThreadTPI} from '../ui/thread-tool.js';
import {openFormEditor} from '../ui/form-editor.js';
import {normalizeFormProfile} from './form-profile.js';
import {validateDrillGeometry} from './drill-profile.js';
import {getDesktop,appStorage,saveDownload} from '../desktop/desktop.js';
import {formAttachmentBands} from '../ui/form-assembly.js';
import {isLateralForm,validateTaper,cutterProfile,cutterLabel,isSpecialMill,isMillCompatible,validateSpecialMill,specialMillSections,validateDovetail,dovetailAssemblyProfile,isSlotTool,isUndercutTool,validateSlotTool,slotAssemblyProfile} from './cutter.js';
import {syncCuttingParameters} from './feed-per-tooth.js';
import {convertFusionTools,decodeToolFile} from './fusion-library.js';
import {fusionImportMessage} from './fusion-library-text.js';
import {PRESET_LIBRARY_KEY,syncToolPresets,parsePresetLibrary,serializePresetLibrary} from './preset-library.js';
import {presetReferenceCutter,validatePreset,readPresetLibrary} from './preset-library.js';
export const TOOL_LIBRARY_KEY='oficina-cam.tools.v1';
export const TOOL_DEFAULTS_KEY='oficina-cam.default-tools.v1';
export const TOOL_SHANK_DEFAULTS_KEY='oficina-cam.default-mill-shanks.v1';
export const TOOL_CUTTING_DEFAULTS_KEY='oficina-cam.tool-cutting-defaults.v2';
export const TOOL_DRILL_DEFAULT_KEY='oficina-cam.default-wood-drill.v1';
export const TOOL_DRILL_SET_DEFAULT_KEY='oficina-cam.default-hss-drills.v1';
export const TOOL_VBIT_DEFAULTS_KEY='oficina-cam.default-vbits.v1';
export const TOOL_BARREL_DEFAULTS_KEY='oficina-cam.default-barrel.v1';
export const TOOL_IMPERIAL_DEFAULTS_KEY='oficina-cam.default-inch-end-mills.v1';
export const TOOL_TAP_DEFAULTS_KEY='oficina-cam.default-taps.v1';
export const TOOL_THREAD_DEFAULTS_KEY='oficina-cam.default-thread-mills.v1';
export const TOOL_ROUNDOVER_DEFAULTS_KEY='oficina-cam.default-roundover.v1';
export const TOOL_SPECIAL_MILLS_KEY='oficina-cam.default-special-mills.v1';
export const TOOL_UNDERCUT_DEFAULTS_KEY='oficina-cam.default-wood-undercuts.v1';

// Reference geometry: Genmitsu VE10, 1/8" shank, nominal flat tip 0.1 mm.
// https://www.sainsmart.com/products/genmitsu-v-groove-cnc-router-bits-ve10
// Model a single-lip V cut up to the shank diameter. Flute is the axial
// cone height rounded down to the NC resolution, not measured stickout.
// Rates are the app's engraving examples, not vendor recommendations.
export function defaultVBits(){
 const diameter=3.175,tipDiameter=.1;
 return [60,30,90].map((vAngle,index)=>{
  const flute=Math.floor(1000*(diameter-tipDiameter)/(2*Math.tan(vAngle*Math.PI/360)))/1000;
  return {id:'default-vbit-'+vAngle+'-01-3175',name:'V '+vAngle+'°',toolNumber:8+index,tool:'vbit',
   diameter,shankDiameter:diameter,vAngle,tipDiameter,flute,flutes:1,feed:600,plunge:120,rpm:12000,
   notes:'WC · 1/8″ · Photo V-Carve'};
 });
}
// Nominal woodworking profiles, not a certification of a user's cutter.
// Stickout and feeds are examples. Never grant neck or plunge permissions
// on the strength of a similar-looking catalog profile.
export function defaultUndercutTools(){
 const sample={flutes:2,feed:600,plunge:120,rpm:12000,reach:20,shankDiameter:6.35};
 return [
  // Trend C041A, 104° from horizontal = 14° from the tool axis.
  // https://www.trend-uk.com/c041ax1-4tc-dovetail-cutter-angle-104-degrees-12-7mm-diameter
  {id:'default-wood-dovetail-127-14',name:'Rabo de andorinha 14° · madeira',tool:'dovetail',toolNumber:11,
   ...sample,diameter:12.7,flute:12.7,dovetailAngle:14,neckDiameter:6.35,neckLength:0,notes:'Ø 1/2″ × 1/2″ · 14° · S 1/4″'},
  // Lee Valley 16J6072. Limit the modelled working section to 3/8 inch.
  // https://www.leevalley.com/en-us/shop/tools/power-tool-accessories/router-bits/51233-t-slot-router-bits
  {id:'default-wood-tslot-9-16',name:'Canal T · madeira',tool:'t-slot',toolNumber:12,
   ...sample,diameter:14.2875,flute:3.175,neckDiameter:7.9375,neckLength:6.35,neckCutting:false,notes:'Ø 9/16″ × 1/8″ · Ø 5/16″ · S 1/4″'},
  // Trend C120 hanging recess. Model only the usable neck up to the
  // specified 9 mm working depth, not the entire physical shoulder.
  // https://www.trend-uk.com/c120x1-4tc-keyhole-9-5mm-diameter
  // https://trend-storage.online/instructions/C120X1_4TC
  {id:'default-wood-keyhole-95',name:'Keyhole · madeira',tool:'keyhole',toolNumber:13,
   ...sample,diameter:9.5,flute:4.5,neckDiameter:4.5,neckLength:4.5,neckCutting:false,keyholePlunge:false,
   notes:'Ø 9.5 × 4.5 mm · Ø 4.5 mm · Z < 9 mm · S 1/4″'}
 ];
}
// Nominal examples, never selected as operation defaults. Feed, speed and
// mounting dimensions are simulation inputs, not manufacturer's settings.
export function defaultSpecialMills(){
 return [
  // https://www.helicaltool.com/products/tool-details-59797
  {id:'default-bull-6-r05',name:'Topo com raio R0,5',toolNumber:14,tool:'bull',
   diameter:6,cornerRadius:.5,flute:18,shankDiameter:6,flutes:3,
   feed:1000,plunge:150,rpm:12000,notes:'Ø6 · R0.5 · Z3 · Helical 59797'},
  // https://www.harveytool.com/products/tool-details-990460
  // Catalog decimal inches: .060 tip, .312 flute, .125 shank. Angle per side.
  {id:'default-tapered-flat-1524-3',name:'Cônica de topo reto · 3°',toolNumber:15,tool:'tapered-flat',
   diameter:1.524,taperAngle:3,flute:7.9248,shankDiameter:3.175,flutes:3,
   feed:450,plunge:90,rpm:12000,notes:'Ø0.060″ · 2 × 3° · S 1/8″ · Harvey 990460'},
  // https://www.amanatool.com/pub/media/custom/upload/File-1448905472.pdf
  // https://www.amanatool.com/media/custom/upload/File-1470408200.pdf
  // 2+2 surfacing head envelope. The body, reach and 1 mm working limit
  // are illustrative, not a measured assembly or a full insert profile.
  {id:'default-face-mill-381-22',name:'Faceamento com pastilhas · 2+2',toolNumber:16,tool:'face-mill',
   diameter:38.1,leadAngle:90,flute:1,flutes:4,shankDiameter:12.7,bodyDiameter:38.1,bodyLength:20,reach:30,
   feed:1800,plunge:120,rpm:12000,notes:'Ø1½″ · S ½″ · 2+2 · SIM'}
 ];
}
// Point-cutting CNC roundover with no bearing. 1568 catalog dimensions
// in inches converted to mm. Feed/plunge are editable simulation examples.
// https://www.whitesiderouterbits.com/products/1568
export function defaultRoundoverTools(){
 return [{id:'default-roundover-1568',name:'Arredondamento de bordas R3,175',toolNumber:17,tool:'roundover',
  diameter:6.35,cornerRadius:3.175,flute:6.35,shankDiameter:6.35,flutes:2,
  feed:600,plunge:120,rpm:18000,notes:'Whiteside 1568 · Ø1/4″ · R1/8″ · S 1/4″ · Z2'}];
}
// EMUGE-FRANKEN 3542L.10050A, barrel form ER. Keep setup-dependent
// stickout unset. The simulated rates are editable examples, not a cut chart.
export function defaultBarrelTools(){
 return [{id:'default-barrel-3542l',name:'Barril Ø10 R2/R50',toolNumber:18,tool:'barrel',
  diameter:10,tipDiameter:4,cornerRadius:2,barrelRadius:50,flute:21,shankDiameter:10,flutes:4,
  feed:600,plunge:120,rpm:8000,notes:'EMUGE-FRANKEN 3542L.10050A · Ø10 · R2/R50 · Z4'}];
}
// Metric examples. The single-form neck and head height are modelled.
// Stickout and cutting data are examples to check against the real setup.
export function defaultThreadMills(){
 return [
  {tool:'threadMill',id:'default-thread-single-45-60',name:'Rosca 60° · perfil único · P1–1,25',toolNumber:19,
   diameter:4.5,flute:1.2,neckDiameter:2.9,neckLength:17.8,shankDiameter:6,flutes:4,reach:25,
   threadAngle:60,threadTeeth:1,threadPitchMin:1,threadPitchMax:1.25,
   feed:300,plunge:100,rpm:12000,notes:'Ref. SmiCut NS06045D19_P60_AC · M6 × 1 / M8 × 1,25 · Z4 · Ø4,5 × ≈1,2 · Ø≈2,9 × ≈17,8 · L 76'},
  {tool:'threadMill',id:'default-thread-multi-m8-125',name:'Rosca 60° · perfil múltiplo · M8 × 1,25',toolNumber:20,
   diameter:5.95,flute:3.75,neckDiameter:3.81,neckLength:21.25,shankDiameter:6,flutes:3,reach:30,
   threadAngle:60,threadTeeth:3,threadPitchMin:1.25,threadPitchMax:1.25,
   feed:300,plunge:100,rpm:12000,notes:'Ref. M.A. Ford 3TC-M806D3-1.25X · M8 × 1,25 · Z3 · 3 × P1,25 · L 65'}
 ];
}
// OSG EX-SFT 11583 and HY-PRO NRT 1410103808. Stickout is an example
// for the setup, not a catalog dimension. Speeds require material review.
export function defaultTaps(){
 const metric={tool:'tap',threadHand:'right',diameter:6,threadPitch:1,tapLeadLength:2.5,flute:12,flutes:3,reach:25};
 return [
  {...metric,id:'default-tap-cut-m6',name:'Macho de corte · M6 × 1',toolNumber:21,
   tapKind:'cut',pilotDiameter:5,shankDiameter:6,notes:'Ref. OSG EX-SFT 11583 · OH2 · 2,5P · L 67 mm'},
  {...metric,id:'default-tap-form-m6',name:'Macho de conformação · M6 × 1',toolNumber:22,
   tapKind:'form',pilotDiameter:5.55,shankDiameter:6.48,
   notes:'Ref. OSG HY-PRO NRT 1410103808 · D5 · 2,5P · L 63,5 mm · Ø 5,49–5,59 mm'}
 ];
}
export function defaultDrillingTools(){
 const geometry={tool:'drill',drillAngle:118,flutes:2};
 return [
  {id:'default-wood-drill-5-52',name:'Broca helicoidal HSS Ø5 · madeira',toolNumber:4,diameter:5,flute:52,shankDiameter:5,...geometry},
  ...[[3,33,5],[6,57,6],[8,75,7]].map(([diameter,flute,toolNumber])=>({
   id:'default-hss-drill-'+diameter+'-'+flute,name:'Broca helicoidal HSS Ø'+diameter+' · madeira / metal',
   toolNumber,diameter,flute,shankDiameter:diameter,...geometry
  }))
 ];
}
// Legacy twist drills must keep their original shape in projects and backups.
export function copyDrillProfile(tool){
 const {drillKind='twist',drillAngle,drillTipDiameter,drillPilotLength,drillPilotAngle}=tool;
 if(drillKind==='twist')return {drillAngle};
 if(drillKind==='boring')return {drillKind};
 if(!['center','reamer','countersink'].includes(drillKind))throw Error('Tipo de broca inválido.');
 const profile={drillKind,drillAngle,drillTipDiameter};
 if(drillKind==='center'&&drillTipDiameter>0)Object.assign(profile,{drillPilotLength,drillPilotAngle});
 return profile;
}

// Unregistered starting geometry only. Never guess cutting data for these tools.
function drillExample(kind){
 switch(kind){
  case 'twist': return {diameter:4,drillAngle:118,flute:15,flutes:2};
  case 'center': return {drillKind:kind,diameter:6,drillAngle:60,drillTipDiameter:2,drillPilotLength:2.5,drillPilotAngle:118,flute:10,flutes:2,shankDiameter:6};
  case 'countersink': return {drillKind:kind,diameter:12,drillAngle:90,drillTipDiameter:1,flute:6,flutes:3,shankDiameter:8};
  case 'reamer': return {drillKind:kind,diameter:6,drillAngle:90,drillTipDiameter:5.6,flute:20,flutes:6,shankDiameter:6};
  default: throw Error('Tipo de broca inválido.');
 }
}
const libraryFormat='oficina-cam-tool-library',libraryLimit=500;
const libraryLabels={diameter:'Diâmetro',flute:'Corte útil',feed:'Avanço',plunge:'Mergulho',rpm:'Rotação'};
export function validateLibraryTool(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Cadastro de ferramenta inválido.');
 if(typeof input.name!=='string'||!input.name.trim()||input.name.trim().length>80)throw Error('Informe um nome de até 80 caracteres.');
 if(!Number.isInteger(input.toolNumber)||input.toolNumber<1||input.toolNumber>999)throw Error('Número da ferramenta: inteiro de 1 a 999.');
 if(!isSpecialMill(input)&&!['flat','ball','tapered-ball','drill','vbit','dovetail','t-slot','keyhole','threadMill','tap'].includes(input.tool))throw Error('Ferramenta incompatível com esta operação ou montagem.');
 if(isSlotTool(input))validateSlotTool(input);
 const flutes=input.flutes===undefined&&input.tool!=='face-mill'?2:input.flutes;
 if(!Number.isInteger(flutes)||flutes<1||flutes>12)throw Error('Número de cortes: informe um inteiro de 1 a 12.');
 const tool={name:input.name.trim(),toolNumber:input.toolNumber,tool:input.tool,flutes};
 for(const [key,label] of Object.entries(libraryLabels)){
  const max=['diameter','flute'].includes(key)?2000:1000000;
  const empty=input[key]==null||input[key]==='';
  if(input.tool==='tap'&&(['feed','plunge'].includes(key)||key==='rpm'&&empty))continue;
  if(input.tool==='drill'&&(key==='plunge'||['feed','rpm'].includes(key)&&empty))continue;
  if(typeof input[key]!=='number'||!Number.isFinite(input[key])||input[key]<=0||input[key]>max)
   throw Error(label+': informe um número maior que zero e até '+max+'.');
  tool[key]=input[key];
 }
 if(input.reach!==undefined&&input.reach!==null&&input.reach!==''){
  if(typeof input.reach!=='number'||!Number.isFinite(input.reach)||input.reach<=0||input.reach>2000)throw Error('Comprimento livre: informe um número maior que zero e até 2000 mm, ou deixe em branco.');
  if(input.reach<tool.flute)throw Error('O comprimento livre abaixo da pinça não pode ser menor que o corte útil.');tool.reach=input.reach;
 }
 for(const [key,label] of Object.entries({shankDiameter:'Diâmetro da haste',holderDiameter:'Diâmetro do porta-ferramenta',holderLength:'Comprimento do porta-ferramenta'})){if(input[key]===undefined||input[key]===null||input[key]==='')continue;if(typeof input[key]!=='number'||!Number.isFinite(input[key])||input[key]<=0||input[key]>2000)throw Error(label+': informe um número maior que zero e até 2000 mm, ou deixe em branco.');tool[key]=input[key];}
 if(isSpecialMill(input)){
  if(input.tool==='form')tool.formProfile=normalizeFormProfile(input.formProfile);
  else if(input.tool==='barrel')for(const key of ['cornerRadius','barrelRadius','tipDiameter'])tool[key]=input[key];
  else if(input.tool==='bull'||input.tool==='roundover')tool.cornerRadius=input.cornerRadius;
  else if(input.tool==='tapered-flat')tool.taperAngle=input.taperAngle;
  else for(const key of ['leadAngle','bodyDiameter','bodyLength'])tool[key]=input[key];
  validateSpecialMill(tool);
 }
 if(input.tool==='tap'){
  Object.assign(tool,copyTapProfile(input));
  validateTapGeometry(tool);
  if(tool.rpm!=null)tool.feed=tool.plunge=tapFeed(tool);
 }
 if(input.tool==='threadMill'){
  for(const key of threadReferenceKeys)tool[key]=input[key];
  validateThreadMill(tool);
 }
 if(input.tool==='dovetail'){
  for(const key of ['dovetailAngle','neckDiameter','neckLength'])tool[key]=input[key];
  validateDovetail(tool);
 }
 if(isSlotTool(input)){
  tool.neckDiameter=input.neckDiameter;tool.neckLength=input.neckLength;
  tool.neckCutting=input.neckCutting===true;
  if(input.tool==='keyhole')tool.keyholePlunge=input.keyholePlunge===true;
 }
 if(input.tool==='vbit'){
  tool.vAngle=input.vAngle;tool.tipDiameter=input.tipDiameter;validateTaper(tool);
 }
 if(input.tool==='drill'){Object.assign(tool,copyDrillProfile(input));validateDrillGeometry(tool);}
 if(input.tool==='tapered-ball'){tool.taperAngle=input.taperAngle;validateTaper(tool);}
 if(input.notes!==undefined&&typeof input.notes!=='string')throw Error('Observações inválidas.');
 tool.notes=(input.notes??'').trim();if(tool.notes.length>500)throw Error('Observações: limite de 500 caracteres.');
 return tool;
}
export function parseToolLibrary(raw){
 let data;try{data=JSON.parse(raw);}catch{throw Error('Arquivo da biblioteca não é um JSON válido.');}
 if(data?.format!==libraryFormat||data.version!==1||!Array.isArray(data.tools))throw Error('Formato ou versão de biblioteca não reconhecido.');
 if(data.tools.length>libraryLimit)throw Error('Limite de 500 ferramentas por biblioteca.');
 const numbers=new Set(),ids=new Set();return data.tools.map(item=>{const tool=validateLibraryTool(item);if(typeof item.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(item.id))throw Error('Identificador de ferramenta inválido.');if(numbers.has(tool.toolNumber)||ids.has(item.id))throw Error('A biblioteca contém números ou identificadores repetidos.');numbers.add(tool.toolNumber);ids.add(item.id);return {id:item.id,...tool};});
}
export function serializeToolLibrary(tools){return JSON.stringify({format:libraryFormat,version:1,tools},null,2);}
export function readToolLibrary(storage){const raw=storage.getItem(TOOL_LIBRARY_KEY);return raw===null?[]:parseToolLibrary(raw);}
function writeToolLibrary(storage,tools){const raw=serializeToolLibrary(tools);parseToolLibrary(raw);storage.setItem(TOOL_LIBRARY_KEY,raw);return tools;}
// Nominal two-flute examples. No assumed stickout. Labels use fractions,
// dimensions and sample cutting rates stay in the same metric storage as all tools.
export function defaultImperialTools(){
 const sizes=[
  ['flat','1/16',1.5875,6.35,3.175,381,76.2],['flat','1/8',3.175,12.7,3.175,762,152.4],
  ['flat','1/4',6.35,19.05,6.35,1270,254],['flat','3/8',9.525,25.4,9.525,1524,304.8],
  ['flat','1/2',12.7,31.75,12.7,1778,355.6],
  ['ball','1/8',3.175,12.7,3.175,635,127],['ball','1/4',6.35,19.05,6.35,1016,203.2]
 ];
 return sizes.map(([tool,fraction,diameter,flute,shankDiameter,feed,plunge],i)=>({
  id:'default-inch-'+tool+'-'+fraction.replace('/','-'),name:(tool==='flat'?'Topo reto':'Esférica')+' · '+fraction+'″',
  toolNumber:23+i,tool,diameter,flute,flutes:2,shankDiameter,feed,plunge,rpm:12000,notes:''
 }));
}
const imperialToolIds=new Set(defaultImperialTools().map(tool=>tool.id));
export function defaultLibraryTools(){
 // Metric reference cutters, including the R0.5 × 4.18° taper. The tip is not the shank.
 const shared={flutes:2,feed:1800,plunge:300,rpm:15000,reach:40,shankDiameter:4,notes:''};
 return [
  {id:'default-flat-4-15',name:'Topo reto Ø4 · corte 15 mm',toolNumber:1,tool:'flat',diameter:4,flute:15,...shared},
  {id:'default-ball-4-12',name:'Esférica Ø4 · corte 12 mm',toolNumber:2,tool:'ball',diameter:4,flute:12,...shared},
  {id:'default-tapered-ball-1-20',name:'Cônica esférica · ponta R0,5 · corte 20 mm',toolNumber:3,tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18,...shared,rpm:18000,notes:'Ponta R0,5 mm (diâmetro 1 mm). Ângulo de 4,18° por lado, equivalente a 8,36° total.'}
 ];
}
const libraryFactoryTools=new Map([...defaultLibraryTools(),...defaultDrillingTools(),...defaultVBits(),...defaultUndercutTools(),...defaultSpecialMills(),...defaultRoundoverTools(),...defaultBarrelTools(),...defaultThreadMills(),...defaultTaps(),...defaultImperialTools()].map(tool=>[tool.id,tool]));
export function isBuiltInToolName(tool){return libraryFactoryTools.get(tool.id)?.name===tool.name;}

// Render factory text in editable fields without persisting the translation.
// A user edit detaches the field from the factory text, even on language change.
export function libraryDisplayField(input){
 let source='',shown='',translate=null;
 function display(){shown=translate?translate(source):source;input.value=shown;}
 subscribeLanguage(()=>{if(translate&&input.value===shown)display();else translate=null;});
 return {
  fill(value,formatter=null){source=value;translate=formatter;display();},
  read(){return translate&&input.value===shown?source:input.value;},
  edit(){translate=null;}
 };
}
function libraryNotesText(notes){
 if(getLanguage()==='tr'&&notes==='WC · 1/8″ · Photo V-Carve')return 'WC · 1/8″ · Fotoğraf V Oyma';
 if(getLanguage()==='pl'&&notes==='WC · 1/8″ · Photo V-Carve')return 'WC · 1/8″ · Fotograwerowanie V';
 return translateText(notes);
}
export function seedDefaultTools(storage){
 const tools=readToolLibrary(storage),seedMilling=storage.getItem(TOOL_DEFAULTS_KEY)!=='1',seedDrill=storage.getItem(TOOL_DRILL_DEFAULT_KEY)!=='1';
 const seedShanks=storage.getItem(TOOL_SHANK_DEFAULTS_KEY)!=='1';
 const seedDrillSet=storage.getItem(TOOL_DRILL_SET_DEFAULT_KEY)!=='1';
 const seedVBits=storage.getItem(TOOL_VBIT_DEFAULTS_KEY)!=='1';
 const seedUndercuts=storage.getItem(TOOL_UNDERCUT_DEFAULTS_KEY)!=='1';
 const seedSpecial=storage.getItem(TOOL_SPECIAL_MILLS_KEY)!=='1';
 const seedBarrel=storage.getItem(TOOL_BARREL_DEFAULTS_KEY)!=='1';
 const seedImperial=storage.getItem(TOOL_IMPERIAL_DEFAULTS_KEY)!=='1';
 const seedTaps=storage.getItem(TOOL_TAP_DEFAULTS_KEY)!=='1';
 const seedThread=storage.getItem(TOOL_THREAD_DEFAULTS_KEY)!=='1';
 const seedRoundover=storage.getItem(TOOL_ROUNDOVER_DEFAULTS_KEY)!=='1';
 if(!seedMilling&&!seedDrill&&!seedDrillSet&&!seedVBits&&!seedUndercuts&&!seedSpecial&&!seedRoundover&&
    !seedBarrel&&!seedThread&&!seedTaps&&!seedImperial&&!seedShanks)return tools;
 function matches(tool,preset){
  if(tool.tool!==preset.tool||tool.diameter!==preset.diameter||tool.flute!==preset.flute)return false;
  if(imperialToolIds.has(preset.id))return (tool.shankDiameter??tool.diameter)===preset.shankDiameter&&tool.flutes===preset.flutes;
  if(tool.tool==='vbit')return tool.vAngle===preset.vAngle&&tool.tipDiameter===preset.tipDiameter&&
   (tool.shankDiameter??tool.diameter)===preset.shankDiameter&&tool.flutes===preset.flutes;
  if(isUndercutTool(tool))return ['flutes','shankDiameter','neckDiameter','neckLength','dovetailAngle','neckCutting','keyholePlunge']
   .every(key=>tool[key]===preset[key]);
  if(isSpecialMill(tool))return ['flutes','shankDiameter','cornerRadius','barrelRadius','tipDiameter','taperAngle','leadAngle','bodyDiameter','bodyLength']
   .every(key=>tool[key]===preset[key]);
  if(tool.tool==='tap')return ['shankDiameter',...tapProfileKeys].every(key=>tool[key]===preset[key]);
  if(tool.tool==='threadMill')return ['flutes',...threadReferenceKeys].every(key=>tool[key]===preset[key]);
  if(tool.tool==='drill')return (tool.drillKind??'twist')===(preset.drillKind??'twist')&&tool.drillAngle===preset.drillAngle;
  return tool.tool!=='tapered-ball'||tool.taperAngle===preset.taperAngle;
 }
 let changed=false;
 // Upgrade untouched factory records only, once. T numbers can differ after initial allocation.
 // A project owns its tool snapshots independently of this library.
 if(seedShanks&&!seedMilling){
  for(const preset of defaultLibraryTools()){
   const current=tools.find(tool=>tool.id===preset.id);
   if(!current||current.shankDiameter!=null)continue;
   const legacy={...preset,toolNumber:current.toolNumber,shankDiameter:undefined};
   if(!sameLibraryTool(current,legacy))continue;
   current.shankDiameter=preset.shankDiameter;
   changed=true;
  }
 }
 const defaults=seedMilling?defaultLibraryTools():[];
 const [woodDrill,...drillSet]=defaultDrillingTools();
 if(seedDrill)defaults.push(woodDrill);
 if(seedDrillSet)defaults.push(...drillSet);
 if(seedVBits)defaults.push(...defaultVBits());
 if(seedUndercuts)defaults.push(...defaultUndercutTools());
 if(seedSpecial)defaults.push(...defaultSpecialMills());
 if(seedRoundover)defaults.push(...defaultRoundoverTools());
 if(seedBarrel)defaults.push(...defaultBarrelTools());
 if(seedThread)defaults.push(...defaultThreadMills());
 if(seedTaps)defaults.push(...defaultTaps());
 if(seedImperial)defaults.push(...defaultImperialTools());
 for(const preset of defaults){
  if(tools.length>=libraryLimit)break;
  if(tools.some(tool=>tool.id===preset.id||matches(tool,preset)))continue;
  const available=number=>!tools.some(tool=>tool.toolNumber===number);
  // Keep upcoming reference numbers free. Never renumber existing tools.
  const lateGroup=isUndercutTool(preset)||preset.tool==='vbit';
  const first=seedImperial&&(imperialToolIds.has(preset.id)||lateGroup||isSpecialMill(preset)||preset.tool==='threadMill'||preset.tool==='tap')?30:
   seedTaps&&(lateGroup||isSpecialMill(preset)||preset.tool==='threadMill'||preset.tool==='tap')?23:
   seedThread&&(lateGroup||isSpecialMill(preset)||preset.tool==='threadMill')?21:
   seedBarrel&&(lateGroup||isSpecialMill(preset))?19:
   seedRoundover&&(lateGroup||isSpecialMill(preset))?18:
   isSpecialMill(preset)||lateGroup&&seedSpecial?17:
   isUndercutTool(preset)||preset.tool==='vbit'&&seedUndercuts?14:preset.tool==='vbit'?11:1;
  const toolNumber=available(preset.toolNumber)?preset.toolNumber:Array.from({length:1000-first},(_,i)=>i+first).find(available);
  if(toolNumber===undefined)throw Error('Não há número T disponível para cadastrar as ferramentas padrão.');
  tools.push({id:preset.id,...validateLibraryTool({...preset,toolNumber})});changed=true;
 }
 // The data is validated and saved first. Stable IDs make retrying a failed
 // marker write harmless; the marker keeps later edits/deletions intact.
 if(changed)writeToolLibrary(storage,tools);
 if(seedMilling)storage.setItem(TOOL_DEFAULTS_KEY,'1');
 if(seedShanks)storage.setItem(TOOL_SHANK_DEFAULTS_KEY,'1');
 if(seedDrill)storage.setItem(TOOL_DRILL_DEFAULT_KEY,'1');
 if(seedDrillSet)storage.setItem(TOOL_DRILL_SET_DEFAULT_KEY,'1');
 if(seedVBits)storage.setItem(TOOL_VBIT_DEFAULTS_KEY,'1');
 if(seedUndercuts)storage.setItem(TOOL_UNDERCUT_DEFAULTS_KEY,'1');
 if(seedSpecial)storage.setItem(TOOL_SPECIAL_MILLS_KEY,'1');
 if(seedRoundover)storage.setItem(TOOL_ROUNDOVER_DEFAULTS_KEY,'1');
 if(seedBarrel)storage.setItem(TOOL_BARREL_DEFAULTS_KEY,'1');
 if(seedThread)storage.setItem(TOOL_THREAD_DEFAULTS_KEY,'1');
 if(seedTaps)storage.setItem(TOOL_TAP_DEFAULTS_KEY,'1');
 if(seedImperial)storage.setItem(TOOL_IMPERIAL_DEFAULTS_KEY,'1');
 return tools;
}
export function migrateToolCuttingDefaults(storage){
 const tools=readToolLibrary(storage);if(storage.getItem(TOOL_CUTTING_DEFAULTS_KEY)==='1')return tools;
 // This requested update applies once to library records only. Saved operations
 // retain their own tool snapshots, and later edits/deletions stay untouched.
 const updated=tools.map(tool=>{
  if(imperialToolIds.has(tool.id)||tool.tool==='tap'||tool.tool==='threadMill'||tool.tool==='drill'||tool.tool==='vbit'||isUndercutTool(tool)||isSpecialMill(tool))return tool;
  if(tool.flute>40)throw Error('T'+tool.toolNumber+': corte útil maior que 40 mm. O comprimento livre de 40 mm seria inválido; revise esse cadastro antes de atualizar os padrões.');
  return {id:tool.id,...validateLibraryTool({...tool,feed:1800,plunge:300,reach:40,rpm:tool.tool==='tapered-ball'?18000:15000})};
 });
 if(JSON.stringify(updated)!==JSON.stringify(tools))writeToolLibrary(storage,updated);
 storage.setItem(TOOL_CUTTING_DEFAULTS_KEY,'1');return updated;
}
export function defaultToolForOperation(tools,operation,subtype){
 if(operation==='screwSeat'&&subtype==='countersink'){
  const bits=tools.filter(t=>t.tool==='vbit'&&t.vAngle===90).sort((a,b)=>b.flute-a.flute);
  if(bits.length)return structuredClone(bits[0]);
  const toolNumber=Array.from({length:999},(_,i)=>i+1).find(n=>!tools.some(tool=>tool.toolNumber===n));
  if(!toolNumber)throw Error('Não há número T disponível para a ferramenta padrão.');
  return {...defaultVBits().find(t=>t.vAngle===90),id:undefined,toolNumber};
 }
 if(operation==='thread'||operation==='tap'){
  const example=operation==='tap'?tapToolDefaults:threadToolDefaults;
  // Adding the two examples must not replace a user's own default tap.
  const preferred=operation==='tap'&&tools.find(tool=>tool.tool==='tap'&&!isBuiltInToolName(tool));
  const saved=preferred||tools.find(tool=>tool.tool===example.tool);
  if(saved)return structuredClone(saved);
  const toolNumber=Array.from({length:999},(_,i)=>i+1).find(n=>!tools.some(tool=>tool.toolNumber===n));
  if(!toolNumber)throw Error('Não há número T disponível para a ferramenta padrão.');
  return {...example,toolNumber};
 }
 if(operation==='chamfer'){
  // A 90° countersink or V-bit produces a 45° chamfer on a square edge.
  const compatible=tools.filter(t=>isMillCompatible(t,'chamfer'));
  const saved=compatible.find(t=>t.tool==='vbit'&&t.vAngle===90)??compatible.find(t=>t.tool==='vbit')??compatible[0];
  if(saved)return structuredClone(saved);
  const toolNumber=Array.from({length:999},(_,i)=>i+1).find(n=>!tools.some(tool=>tool.toolNumber===n));
  if(!toolNumber)throw Error('Não há número T disponível para a ferramenta padrão.');
  return {...defaultVBits().find(t=>t.vAngle===90),id:undefined,toolNumber};
 }
 if(['vcarve','trace','photo'].includes(operation)){
  const saved=tools.find(tool=>tool.tool==='vbit');
  if(saved)return structuredClone(saved);
  const toolNumber=Array.from({length:999},(_,i)=>i+1).find(n=>!tools.some(tool=>tool.toolNumber===n));
  if(!toolNumber)throw Error('Não há número T disponível para a ferramenta padrão.');
  return {tool:'vbit',toolNumber,diameter:6,vAngle:60,tipDiameter:0,flute:6,flutes:2,feed:600,plunge:120,rpm:12000};
 }
 if(operation==='drill'){
  const kind=subtype??'twist';
  if(kind==='boring')throw Error('Mandrilamento ainda indisponível. Ferramenta somente para cadastro.');
  const drill=tools.find(tool=>tool.tool==='drill'&&(tool.drillKind??'twist')===kind);
  if(drill)return structuredClone(drill);
  const toolNumber=Array.from({length:999},(_,i)=>i+1).find(number=>!tools.some(tool=>tool.toolNumber===number));
  if(toolNumber===undefined)throw Error('Não há número T disponível para a ferramenta padrão.');
  return {tool:'drill',toolNumber,...drillExample(kind)};
 }
 const occupied=tools;tools=tools.filter(tool=>operation==='bore'||operation==='screwSeat'?tool.tool==='flat':['zContour','scallop'].includes(operation)?tool.tool==='ball':tool.tool!=='tap'&&tool.tool!=='threadMill'&&tool.tool!=='drill'&&tool.tool!=='vbit'&&!isUndercutTool(tool)&&!isSpecialMill(tool));
 const parallel=['parallel','zContour','scallop'].includes(operation),preset=defaultLibraryTools()[parallel?1:0];
 // New operations use the user's numbered library registration, including its
 // edited geometry and cutting data. Saved operations never call this lookup.
 const numbered=tools.find(tool=>tool.toolNumber===(parallel?2:1));
 if(numbered)return {...structuredClone(numbered),flutes:numbered.flutes===undefined?2:numbered.flutes};
 const sameShape=tool=>tool.tool===preset.tool&&tool.diameter===preset.diameter&&tool.flute===preset.flute&&(tool.tool!=='tapered-ball'||tool.taperAngle===preset.taperAngle);
 // Parallel starts with a registered Ø4 ball cutter, retaining its measured
 // geometry and edited feeds. An edited preset ID cannot override the diameter.
 const suitable=tool=>tool.tool===preset.tool&&(!parallel||tool.diameter===4)&&!imperialToolIds.has(tool.id);
 const selected=tools.find(tool=>tool.id===preset.id&&suitable(tool))??tools.find(sameShape)??tools.find(suitable);
 if(selected)return {...structuredClone(selected),flutes:selected.flutes===undefined?2:selected.flutes};
 const available=number=>!occupied.some(tool=>tool.toolNumber===number);
 const toolNumber=available(preset.toolNumber)?preset.toolNumber:Array.from({length:999},(_,i)=>i+1).find(available);
 if(toolNumber===undefined)throw Error('Não há número T disponível para a ferramenta padrão.');
 const fallback={...preset,toolNumber};
 // A temporary fallback is not a library record. Avoid linking its Ø4 geometry
 // to a deleted or edited registration with the old preset ID.
 delete fallback.id;
 return fallback;
}
function sameLibraryTool(a,b){return JSON.stringify(validateLibraryTool(a))===JSON.stringify(validateLibraryTool(b));}
export function saveLibraryTool(storage,input,original=null){
 const tool=validateLibraryTool(input),tools=readToolLibrary(storage);let index=-1;
 if(original){index=tools.findIndex(t=>t.id===original.id);if(index<0||!sameLibraryTool(tools[index],original))throw Error('Este cadastro mudou em outra aba. Selecione a ferramenta novamente antes de salvar.');}
 if(tools.some((t,i)=>i!==index&&t.toolNumber===tool.toolNumber))throw Error('T'+tool.toolNumber+' já está cadastrada. Edite esse cadastro ou use outro número.');
 const saved={id:original?.id??crypto.randomUUID(),...tool};if(index<0)tools.push(saved);else tools[index]=saved;
 writeToolLibrary(storage,tools);return saved;
}
export function deleteLibraryTool(storage,original){
 const tools=readToolLibrary(storage),current=tools.find(t=>t.id===original.id);if(!current||!sameLibraryTool(current,original))throw Error('Este cadastro mudou em outra aba. Selecione a ferramenta novamente antes de excluir.');
 return writeToolLibrary(storage,tools.filter(t=>t.id!==original.id));
}
export function importToolLibrary(storage,raw){
 const incoming=parseToolLibrary(raw),tools=readToolLibrary(storage);let added=0,skipped=0;
 for(const tool of incoming){const existing=tools.find(t=>t.toolNumber===tool.toolNumber);if(existing){if(sameLibraryTool(existing,tool)){skipped++;continue;}throw Error('Importação cancelada: T'+tool.toolNumber+' já existe com outros dados. Nenhuma ferramenta foi alterada.');}tools.push({...tool,id:tools.some(t=>t.id===tool.id)?crypto.randomUUID():tool.id});added++;}
 writeToolLibrary(storage,tools);return {added,skipped};
}

function fusionPreset(tool,values){
 return validatePreset({...values,referenceCutter:presetReferenceCutter(tool)});
}

// Generate the normal factory presets and their migration markers on a private copy first.
async function saveFusionLibrary(storage,tools,additional,flush){
 const staged=new Map();
 const draft={
  getItem:key=>staged.has(key)?staged.get(key):storage.getItem(key),
  setItem:(key,value)=>staged.set(key,value)
 };
 writeToolLibrary(draft,tools);
 const records=syncToolPresets(draft,tools);
 if(records.length+additional.length>2500)throw Error('presetLimit');
 if(additional.length){
  const raw=serializePresetLibrary([...records,...additional]);
  parsePresetLibrary(raw);
  draft.setItem(PRESET_LIBRARY_KEY,raw);
 }
 const before=new Map();
 try{
  for(const [key,value] of staged){
   const original=storage.getItem(key);
   storage.setItem(key,value);
   before.set(key,original);
  }
  if(flush)await flush();
 }catch{
  let restored=true;
  for(const [key,value] of [...before].reverse()){
   try{
    if(value===null)storage.removeItem(key);
    else storage.setItem(key,value);
   }catch{
    restored=false;
   }
  }
  if(flush){
   try{await flush();}catch{restored=false;}
  }
  throw Error(restored?'storage':'restore');
 }
}

export async function importToolFile(storage,file,flush){
 const mb=1024*1024;
 if(file.size>10*mb)throw Error('size');
 const raw=(await file.text()).replace(/^\uFEFF/,'');
 const rows=decodeToolFile(raw);
 if(!rows){
  if(file.size>mb)throw Error('size');
  return importToolLibrary(storage,raw);
 }
 const existing=readToolLibrary(storage);
 const report=convertFusionTools(rows,existing,validateLibraryTool,fusionPreset,readPresetLibrary(storage));
 if(report.tools.length){
  try{
   await saveFusionLibrary(storage,[...existing,...report.tools],report.presets,flush);
  }catch(error){
   if(error.message==='A biblioteca deve conter até 2500 presets.')throw Error('presetLimit');
   if(['presetLimit','restore'].includes(error.message))throw error;
   throw Error('storage');
  }
 }
 return report;
}

const libraryTapFields=`<label id="library-tapKind-field" hidden>Tipo de macho<select id="library-tapKind"><option value="cut">Macho de corte</option><option value="form">Macho de conformação</option></select></label>
<label id="library-threadHand-field" hidden>Sentido da rosca<select id="library-threadHand"><option value="right">Direita</option><option value="left">Esquerda</option></select></label>
<label id="library-threadPitch-field" hidden>Passo · mm/volta<input id="library-threadPitch" type="number" min="0.001" step="any"></label>
<label id="library-pilotDiameter-field" hidden>Ø pré-furo · mm<input id="library-pilotDiameter" type="number" min="0.001" step="any"></label>
<label id="library-tapLeadLength-field" hidden>Entrada do macho · mm<input id="library-tapLeadLength" type="number" min="0.001" step="any"></label>
<p id="library-tap-hint" class="hint" hidden>Confira o pré-furo e a entrada com o fabricante. O avanço é igual à rotação × passo.</p>`;
const drillTypeField=`<label id="library-drill-kind-field" hidden>Tipo de broca<select id="library-drillKind">
 <option value="twist">Broca helicoidal</option><option value="center">Broca de centro</option>
 <option value="countersink">Escareador</option><option value="reamer">Alargador</option>
 <option value="boring">Ferramenta de mandrilar</option></select></label>
 <p class="hint" id="library-boring-hint" hidden>Mandrilamento ainda indisponível. Ferramenta somente para cadastro.</p>`;
const drillGeometryFields=`<label id="library-drill-angle-field" hidden>Ângulo total da ponta · °<input id="library-drillAngle" type="number" min="0.1" max="180" step="any" value="118"></label>
 <label id="library-drill-tip-field" hidden><span id="library-drill-tip-label">Diâmetro da ponta · mm</span><input id="library-drillTipDiameter" type="number" min="0" step="any"></label>
 <label id="library-drill-pilot-length-field" hidden>Comprimento do piloto · mm<input id="library-drillPilotLength" type="number" min="0.001" step="any"></label>
 <label id="library-drill-pilot-angle-field" hidden>Ângulo do piloto · °<input id="library-drillPilotAngle" type="number" min="0.1" max="180" step="any"></label>`;
export function initToolLibrary({getCurrent,getOperation=()=>null,getSeatType=()=>null,getDrillKind=()=> 'twist',allowFlatDrilling=()=>false,allowDovetail=()=>true,allowSpecialMill=()=>true,applyTool,openLibrary,onChanged,onEdited=()=>{},onRefreshed=()=>{}}){
 const $=id=>document.getElementById(id),root=document.createElement('section');root.className='tool-library';
 root.innerHTML=`<h2>Biblioteca de ferramentas</h2><p class="hint">Salva neste navegador, neste endereço. Exporte um backup para levar a outro computador ou recuperar após limpar os dados do navegador.</p><div class="library-actions"><button id="library-new">+ Nova ferramenta</button><button id="library-from-operation">Copiar da operação</button></div><label>Buscar ferramenta<input id="library-search" type="search" placeholder="Nome ou número T"></label><label>Ferramentas cadastradas<select id="library-list" size="4"></select></label><p id="library-count" class="hint"></p><form id="library-form"><div class="library-form-title" id="library-form-title">Nova ferramenta</div><label>Nome da ferramenta<input id="library-name" maxlength="80" required placeholder="Ex.: Topo reto Ø4 · alumínio"></label><div class="field-grid"><label>Número T<input id="library-toolNumber" type="number" min="1" max="999" step="1" required></label><label>Tipo<select id="library-tool"><option value="flat">Topo reto</option><option value="bull">Topo com raio de canto</option><option value="form">Perfil personalizado</option><option value="barrel">Fresa barril</option><option value="roundover">Arredondamento de bordas</option><option value="tapered-flat">Cônica de topo reto</option><option value="face-mill">Faceamento com pastilhas</option><option value="ball">Esférica</option><option value="vbit">Fresa em V</option><option value="dovetail">Rabo de andorinha</option><option value="t-slot">Canal T</option><option value="keyhole">Keyhole</option><option value="tapered-ball">Cônica com ponta esférica</option><option value="drill">Broca</option><option value="threadMill">Fresa de rosca</option><option value="tap">Macho de roscar</option></select></label>${libraryTapFields}${drillTypeField}<div id="library-form-tools" hidden><button type="button" id="library-edit-profile">Editar perfil</button></div><label><span id="library-diameter-label">Diâmetro · mm</span><input id="library-diameter" type="number" min="0.001" max="2000" step="any" required></label><label id="library-cornerRadius-field" hidden><span id="library-cornerRadius-label">Raio de canto · mm</span><input id="library-cornerRadius" type="number" min="0.001" max="1000" step="any" disabled></label><label id="library-barrelRadius-field" hidden>Raio lateral do barril · mm<input id="library-barrelRadius" type="number" min="0.001" max="2000" step="any" disabled></label><label id="library-leadAngle-field" hidden>Ângulo de posição · °<input id="library-leadAngle" type="number" min="45" max="90" step="any" disabled></label><label id="library-bodyDiameter-field" hidden>Diâmetro do corpo · mm<input id="library-bodyDiameter" type="number" min="0.001" max="2000" step="any" disabled></label><label id="library-bodyLength-field" hidden>Comprimento do corpo · mm<input id="library-bodyLength" type="number" min="0.001" max="2000" step="any" disabled></label><label id="library-dovetailAngle-field" hidden>Ângulo por lado a partir da vertical · °<input id="library-dovetailAngle" type="number" min="0" max="90" step="any" disabled></label><label id="library-neckDiameter-field" hidden>Ø pescoço · mm<input id="library-neckDiameter" type="number" min="0.001" max="2000" step="any" disabled></label><label id="library-neckLength-field" hidden>Comprimento do pescoço · mm<input id="library-neckLength" type="number" min="0" max="2000" step="any" disabled></label>${threadToolFields('library-')}<label id="library-neckCutting-field" class="face-pass-toggle" hidden><input id="library-neckCutting" type="checkbox" autocomplete="off" disabled><span>Pescoço com corte lateral</span></label><label id="library-keyholePlunge-field" class="face-pass-toggle" hidden><input id="library-keyholePlunge" type="checkbox" autocomplete="off" disabled><span>Permite mergulho axial</span></label><label id="library-v-angle-field" hidden>Ângulo total do V · °<input id="library-vAngle" type="number" min="0" max="180" step="any" value="60"></label><label id="library-tip-field" hidden><span id="library-tip-label">Diâmetro da ponta · mm</span><input id="library-tipDiameter" type="number" min="0" step="any" value="0"></label><label id="library-taper-field" hidden>Ângulo por lado · °<input id="library-taperAngle" type="number" min="0.001" max="45" step="any" value="5"></label>${drillGeometryFields}<label><span id="library-flute-label">Corte útil · mm</span><input id="library-flute" type="number" min="0.001" max="2000" step="any" required></label><label><span id="library-flutes-label">Número de cortes</span><input id="library-flutes" type="number" min="1" max="12" step="1" value="2" required aria-describedby="library-flutes-hint"></label><label>Comprimento livre abaixo da pinça · mm<input id="library-reach" type="number" min="0.001" max="2000" step="any" placeholder="Não informado"></label><label>Ø haste · mm<input id="library-shankDiameter" type="number" min="0.001" max="2000" step="any" placeholder="Não informado"></label><label>Avanço · mm/min<input id="library-feed" type="number" min="0.001" max="1000000" step="any" required></label><label>Avanço por dente · mm/dente<input id="library-feedPerTooth" type="number" min="0" step="any" required></label><label>Mergulho · mm/min<input id="library-plunge" type="number" min="0.001" max="1000000" step="any" required></label><label>Rotação · rpm<input id="library-rpm" type="number" min="0.001" max="1000000" step="any" required></label><label>Velocidade de corte Vc · m/min<input id="library-cuttingSpeed" type="number" min="0" step="any"></label></div><canvas id="library-v-profile" width="160" height="100" style="width:160px;height:100px" aria-label="Perfil de corte da fresa em V" hidden></canvas><p id="library-taper-summary" class="hint" hidden></p><p id="library-special-readout" class="hint" hidden><span id="library-special-diameter-label"></span> <b id="library-special-value"></b></p><p id="library-barrel-hint" class="hint" hidden>Acabamento de paredes já desbastadas em 3 eixos. Confira a ponta plana, os raios e a posição do diâmetro máximo no desenho do fabricante.</p><p id="library-roundover-hint" class="hint" hidden>Use somente fresas de ponta cortante sem rolamento. Informe o diâmetro máximo e o raio do perfil côncavo.</p><p id="library-inserts-hint" class="hint" hidden>Informe o diâmetro na base de corte e o ângulo da aresta em relação ao plano horizontal. Meça o corpo acima das pastilhas.</p><p id="library-flutes-hint" class="hint">Número de arestas cortantes da fresa. Os presets usam esse número para calcular o avanço; confira na ferramenta ou na ficha do fabricante.</p><label>Material / observações<textarea id="library-notes" maxlength="500" rows="2" placeholder="Material, fabricante, referência…"></textarea></label><p id="library-slot-hint" class="hint" hidden>Marque as capacidades de corte apenas se o fabricante confirmar. Informe a espessura da cabeça e o comprimento do pescoço separadamente.</p><p id="library-thread-hint" class="hint" hidden>Um dente axial para perfil único. Para perfil múltiplo, informe passos iguais. Confira as medidas e os avanços reais.</p><p id="library-dovetail-hint" class="hint" hidden>Informe as medidas reais da fresa, incluindo haste e comprimento livre. Meça o ângulo por lado em relação à vertical.</p><p id="library-length-hint" class="hint">Corte útil é o comprimento das arestas. Comprimento livre vai da ponta à face inferior da pinça ou porta-ferramenta. Cadastre o porta-ferramenta em Configuração → Máquina; deixe medidas não conhecidas em branco.</p><p class="hint">Avanços e rotação são valores iniciais. Confira conforme o material e a operação. Passo lateral, camada e Z seguro continuam definidos na operação.</p><p id="library-plunge-note" class="hint plunge-notice" hidden></p><div class="library-actions"><button id="library-save" type="submit">Salvar ferramenta</button><button id="library-use" type="button" aria-describedby="library-plunge-note" disabled>Usar na operação</button><button id="library-delete" type="button" disabled>Excluir</button></div></form><div id="library-delete-confirm" hidden><p id="library-delete-text"></p><button id="library-delete-yes">Confirmar exclusão</button><button id="library-delete-no">Cancelar</button></div><p id="library-message" role="status" aria-live="polite"></p><div class="library-backup"><h3>Backup e transferência</h3><button id="library-export">Exportar biblioteca .json</button><label class="library-import">Importar biblioteca .json<input id="library-import" type="file" accept=".json,application/json"></label><p class="hint">Oficina CAM aceita backups JSON e cancela se o mesmo T tiver dados diferentes. No Fusion, exporte em JSON, não .tools. Números T ocupados serão reatribuídos. Confira os suportes e as hastes segmentadas à parte.</p></div>`;
 const find=id=>root.querySelector('#'+id),fields=['name','toolNumber','tool','diameter','cornerRadius','barrelRadius','leadAngle','bodyDiameter','bodyLength','taperAngle','drillKind','drillAngle','drillTipDiameter','drillPilotLength','drillPilotAngle','vAngle','tipDiameter','dovetailAngle','neckDiameter','neckLength',...threadToolKeys,...tapProfileKeys,'flute','flutes','reach','shankDiameter','feed','plunge','rpm','notes'];
 let original=null,records=[],dirty=false,formProfile=null;
 const message=(text,error=false)=>{find('library-message').textContent=text;find('library-message').dataset.kind=error?'error':'success';};
 if(getDesktop())root.querySelector('.hint').textContent='Salva neste computador. Exporte um backup para levar a outro computador.';
 const storage=()=>appStorage();
 const libraryText={name:libraryDisplayField(find('library-name')),notes:libraryDisplayField(find('library-notes'))};
 const cuttingFields=()=>({feed:find('library-feed'),rpm:find('library-rpm'),flutes:find('library-flutes'),tooth:find('library-feedPerTooth'),diameter:find('library-diameter'),vc:find('library-cuttingSpeed')});
 // Preset synchronization observes committed data only. A downstream failure
 // must not report that an already saved tool was rolled back or left unchanged.
 function notifyChanged(edited=true){if(edited)onEdited();if(typeof onChanged!=='function')return;try{onChanged(structuredClone(records));}catch(error){message('Biblioteca atualizada, mas não foi possível atualizar os presets: '+error.message,true);}}
 const tryAction=fn=>{const failed=error=>{if(error.name!=='AbortError')message('Não foi possível concluir: '+error.message+' Os cadastros existentes foram preservados.',true);return null;};try{const value=fn();return value?.catch?value.catch(failed):value;}catch(error){return failed(error);}};
 const picker=document.createElement('div');picker.className='operation-library operation-library-compact';picker.innerHTML='<label>Escolher da biblioteca<select id="operation-library-select" aria-describedby="operation-library-message"><option value="">Selecione uma ferramenta</option></select></label><p id="operation-plunge-note" class="hint plunge-notice" hidden></p><div class="library-actions"><button id="operation-library-use" type="button" aria-describedby="operation-library-message" disabled>Aplicar ferramenta</button><button id="operation-library-open" type="button">Gerenciar biblioteca</button></div><p id="operation-library-message" role="status" aria-live="polite" aria-atomic="true" hidden></p>';
 $('tool').closest('section').prepend(picker);
 const operationMessage=text=>{const notice=$('operation-library-message');notice.textContent=text;notice.dataset.kind=text?'error':'';notice.hidden=!text;};
 // The compact picker moves to Passadas. Keep the same guidance by the
 // manual geometry control and the library's separate application button.
 function updatePlungeNotice(){
  const operation=getOperation(),vertical=operation==='profile2d'&&$('profilePassMode')?.value==='vertical';
  const drill=operation==='drill'&&allowFlatDrilling(),active=$('tool').value==='flat';
  const pending=drill&&records.some(t=>t.id===$('operation-library-select').value&&t.tool==='flat');
  const mode=vertical?'vertical':drill?'drill':'';
  function show(note,visible){
   if(!note)return;
   const value=visible?mode:'';
   if(note.dataset.plungeMode===value)return;
   note.dataset.plungeMode=value;
   note.hidden=!value;
   note.textContent=!value?'':vertical?
    'Cabe ao operador usar uma fresa de topo reto com corte ao centro, compatível com o mergulho axial, fixar a peça e o miolo e conferir o avanço de mergulho.':
    'Cabe ao operador usar uma fresa de topo reto com corte ao centro, compatível com o mergulho axial, fixar a peça e conferir o avanço de furação.';
  }
  show($('tool-plunge-note'),active);
  show(find('library-plunge-note'),original?.tool==='flat'&&!dirty);
  show($('operation-plunge-note'),vertical||active||pending);
  $('operation-library-use').setAttribute('aria-describedby',$('operation-plunge-note').hidden?'operation-library-message':'operation-library-message operation-plunge-note');
 }
 function updateTaper(){const kind=find('library-tool').value,taper=kind==='tapered-ball'||kind==='tapered-flat';find('library-taper-field').hidden=find('library-taper-summary').hidden=!taper;find('library-taperAngle').disabled=!taper;find('library-taperAngle').required=taper;find('library-diameter-label').textContent=kind==='tapered-flat'?'Diâmetro plano da ponta · mm':taper?'Diâmetro da ponta · mm':'Diâmetro · mm';if(kind==='tapered-ball'){const p={tool:'tapered-ball',diameter:Number(find('library-diameter').value),flute:Number(find('library-flute').value),taperAngle:Number(find('library-taperAngle').value)};try{validateTaper(p);find('library-taper-summary').textContent='Ponta R'+(p.diameter/2).toFixed(3)+' mm · diâmetro no topo do corte '+(2*cutterProfile(p).radius).toFixed(3)+' mm. Informe metade do ângulo total do fabricante.';}catch(e){find('library-taper-summary').textContent=e.message;}}}
 function readFormGeometry(){
  const p={tool:'vbit'};
  for(const key of ['diameter','flute','vAngle','tipDiameter'])p[key]=find('library-'+key).valueAsNumber;
  return p;
 }
 function fillCapabilities(tool){
  formProfile=tool?.tool==='form'?structuredClone(tool.formProfile):null;
  find('library-neckCutting').checked=isSlotTool(tool)&&tool.neckCutting===true;
  find('library-keyholePlunge').checked=tool?.tool==='keyhole'&&tool.keyholePlunge===true;
 }
 function previewMill(canvas,kind){
  const summary=find('library-taper-summary'),ctx=canvas.getContext('2d'),p={tool:kind};
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(const key of ['diameter','flute','cornerRadius','barrelRadius','tipDiameter','leadAngle','bodyDiameter','bodyLength','taperAngle','shankDiameter','reach']){
   const input=find('library-'+key);
   if(!input.disabled&&input.value!=='')p[key]=Number(input.value);
  }
  try{
   if(kind==='form'){
    if(!formProfile)throw Error('Defina a geometria em Editar perfil.');
    p.formProfile=formProfile;
   }
   validateSpecialMill(p);
   const profile=cutterProfile(p),sections=specialMillSections(p);
   const scale=Math.min(144/(2*Math.max(...sections.map(([,r])=>r))),84/sections.at(-1)[0]);
   ctx.beginPath();
   for(const side of [-1,1]){
    for(const [z,r] of side<0?sections:[...sections].reverse())ctx.lineTo(80+side*r*scale,92-z*scale);
   }
   ctx.closePath();ctx.fillStyle='#6798b6';ctx.fill();ctx.strokeStyle='#a4d7ee';ctx.stroke();
   if(profile.lateral)for(const {r,z,h,color} of formAttachmentBands(profile)){
    ctx.fillStyle=color;ctx.fillRect(80-r*scale,92-(z+profile.cutLow+h)*scale,2*r*scale,h*scale);
   }
   find('library-special-diameter-label').textContent=kind==='barrel'?'Altura do diâmetro máximo · mm':kind==='roundover'?'Diâmetro da ponta · mm':kind==='bull'?'Diâmetro de corte na base · mm':'Diâmetro máximo · mm';
   find('library-special-value').textContent=kind==='barrel'?profile.peakHeight.toFixed(3):(2*(kind==='bull'||kind==='roundover'?profile.flatRadius:profile.radius)).toFixed(3);
   find('library-special-readout').hidden=false;
   summary.hidden=!original||!(kind==='barrel'?defaultBarrelTools():kind==='roundover'?defaultRoundoverTools():defaultSpecialMills()).some(t=>t.id===original.id&&t.tool===kind);
   if(!summary.hidden)summary.textContent='Exemplo para simulação. Confira medidas, montagem, avanços e rotação antes de usinar.';
   if(profile.lateral){summary.hidden=false;summary.textContent='Use uma reta aberta com acesso lateral. A fresa só sobe fora do bloco.';}
  }catch(error){summary.hidden=false;summary.textContent=error.message;}
 }
 function updateButtons(){updateTaper();
 const kind=find('library-tool').value,vbit=kind==='vbit',dovetail=kind==='dovetail',slot=isSlotTool(kind),undercut=isUndercutTool(kind);
 const thread=kind==='threadMill',tap=kind==='tap';
 find('library-tap-hint').hidden=!tap;
 for(const key of tapProfileKeys){
  const input=find('library-'+key);
  find('library-'+key+'-field').hidden=input.disabled=!tap;
  input.required=tap;
 }
 syncThreadTPI(find('library-threadPitch'));
 updateThreadToolFields(thread,'library-',find);
 find('library-thread-hint').hidden=!thread;
 const face=kind==='face-mill',roundover=kind==='roundover',barrel=kind==='barrel',special=isSpecialMill(kind);
 find('library-form-tools').hidden=kind!=='form';
 find('library-diameter').readOnly=find('library-flute').readOnly=kind==='form';
 find('library-barrel-hint').hidden=!barrel;
 find('library-tip-label').textContent=barrel?'Diâmetro plano da ponta · mm':'Diâmetro da ponta · mm';
 find('library-roundover-hint').hidden=!roundover;
 find('library-cornerRadius-label').textContent=roundover?'Raio de arredondamento · mm':'Raio de canto · mm';
 if(roundover||barrel||kind==='form')find('library-diameter-label').textContent='Diâmetro máximo · mm';
 for(const key of ['cornerRadius','barrelRadius','leadAngle','bodyDiameter','bodyLength']){
  const input=find('library-'+key),show=key==='cornerRadius'?kind==='bull'||roundover||barrel:key==='barrelRadius'?barrel:face;
  find('library-'+key+'-field').hidden=input.disabled=!show;
  input.required=show;
 }
 find('library-special-readout').hidden=true;
 find('library-inserts-hint').hidden=!face;
 // The library retains a flute count for compatibility. Form taps have no cutting edges.
 const edgesLabel=find('library-flutes').closest?.('label');
 if(edgesLabel)edgesLabel.hidden=tap&&find('library-tapKind').value==='form';
 find('library-flutes-label').textContent=face?'Número de pastilhas':'Número de cortes';
 if(face)find('library-diameter-label').textContent='Diâmetro de corte na base · mm';
 const neck=find('library-neckCutting'),axial=find('library-keyholePlunge');
 find('library-neckCutting-field').hidden=neck.disabled=!slot;
 find('library-keyholePlunge-field').hidden=kind!=='keyhole';
 axial.disabled=kind!=='keyhole'||!neck.checked;
 if(axial.disabled)axial.checked=false;
 find('library-slot-hint').hidden=!slot;
 find('library-neckLength').min=slot||thread?'0.001':'0';
 for(const key of ['dovetailAngle','neckDiameter','neckLength']){
  const input=find('library-'+key);
  const show=key==='dovetailAngle'?dovetail:undercut||thread;
  find('library-'+key+'-field').hidden=input.disabled=!show;
  input.required=show;
 }
 const lateral=kind==='form'&&isLateralForm({tool:kind,formProfile});
 for(const key of ['reach','shankDiameter']){
  const input=find('library-'+key);
  input.required=undercut||face||lateral||thread||tap;
  input.placeholder=input.required?'':'Não informado';
 }
 find('library-dovetail-hint').hidden=!dovetail;
 find('library-length-hint').hidden=undercut||face||lateral||thread||tap;
 find('library-flute-label').textContent=thread?'Altura da cabeça · mm':face?'Profundidade máxima das pastilhas · mm':slot?'Espessura da cabeça · mm':dovetail?'Altura de corte · mm':'Corte útil · mm';
 for(const [field,key] of [['v-angle-field','vAngle'],['tip-field','tipDiameter']]){
  const visible=vbit||barrel&&key==='tipDiameter';
  find('library-'+field).hidden=!visible;find('library-'+key).disabled=!visible;find('library-'+key).required=visible;
 }
 const canvas=find('library-v-profile');canvas.hidden=!vbit&&!undercut&&!special&&!thread;
 if(special)previewMill(canvas,kind);
 canvas.setAttribute('aria-label',special||thread?cutterLabel({tool:kind}):kind==='keyhole'?'Perfil da fresa Keyhole':kind==='t-slot'?'Perfil da fresa Canal T':dovetail?'Perfil da fresa rabo de andorinha':'Perfil de corte da fresa em V');
 if(undercut||thread){
  find('library-diameter-label').textContent='Diâmetro máximo · mm';
  const summary=find('library-taper-summary'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  const p={tool:kind};
  for(const key of ['diameter','flute','dovetailAngle','neckDiameter','neckLength','shankDiameter','reach',...threadToolKeys])p[key]=find('library-'+key).valueAsNumber;
  try{
   const profile=thread?{sections:threadMillSections(p,true),radius:Math.max(p.diameter,p.shankDiameter)/2}:slot?slotAssemblyProfile(p):dovetailAssemblyProfile(p),scale=Math.min(144/(2*profile.radius),84/p.reach);
   ctx.beginPath();
   for(const side of [-1,1]){
    const sections=side<0?profile.sections:[...profile.sections].reverse();
    for(const [z,r] of sections)ctx.lineTo(80+side*r*scale,92-z*scale);
   }
   ctx.closePath();ctx.fillStyle='#6798b6';ctx.fill();ctx.strokeStyle='#a4d7ee';ctx.stroke();
   const reference=original&&defaultUndercutTools().some(t=>t.id===original.id&&t.tool===kind);
   summary.hidden=!reference;
   if(reference)summary.textContent=kind==='keyhole'?
    'Referência para pendurar. Confira medidas, montagem e avanços. Só habilite corte no pescoço e mergulho se o fabricante permitir.':
    'Referência para madeira. Confira as medidas, o comprimento livre, os avanços e a rotação da sua fresa.';
  }catch(error){summary.hidden=false;summary.textContent=error.message;}
 }
 if(vbit){
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  find('library-diameter-label').textContent='Diâmetro máximo · mm';
  const summary=find('library-taper-summary');summary.hidden=false;
  try{
   const p=readFormGeometry();validateTaper(p);
   const profile=cutterProfile(p),scale=Math.min(144/(2*profile.radius),84/p.flute);
   ctx.beginPath();
   for(const side of [-1,1]){
    const heights=side<0?profile.sectionHeights:[...profile.sectionHeights].reverse();
    for(const z of heights)ctx.lineTo(80+side*profile.radiusAtHeight(z)*scale,92-z*scale);
   }
   ctx.closePath();ctx.fillStyle='#6798b6';ctx.fill();ctx.strokeStyle='#a4d7ee';ctx.stroke();
   summary.textContent='Profundidade útil do V: '+Math.min(p.flute,cutterProfile(p).coneHeight).toFixed(3)+' mm.';
   const reference=original&&defaultVBits().find(bit=>bit.id===original.id);
   if(reference&&['diameter','flute','tipDiameter','vAngle'].every(key=>reference[key]===p[key]))
    summary.textContent+=' Corte útil estimado pela altura do cone. Confira a geometria e os avanços da fresa real.';
  }catch(error){summary.textContent=error.message;}
 }
 const drill=find('library-tool').value==='drill',drillType=find('library-drillKind').value;
 const boring=drill&&drillType==='boring',pilot=drill&&drillType==='center'&&Number(find('library-drillTipDiameter').value)>0;
 for(const [id,field,enabled] of [
  ['kind','drillKind',drill],['angle','drillAngle',drill&&!boring],
  ['tip','drillTipDiameter',drill&&['center','countersink','reamer'].includes(drillType)],
  ['pilot-length','drillPilotLength',pilot],['pilot-angle','drillPilotAngle',pilot]
 ]){
  const input=find('library-'+field);
  find('library-drill-'+id+'-field').hidden=!enabled;input.required=enabled;input.disabled=!enabled;
 }
 find('library-drill-tip-label').textContent=drillType==='center'?'Ø piloto · mm':'Diâmetro da ponta · mm';
 find('library-boring-hint').hidden=!boring;
 for(const key of ['feed','rpm','plunge','feedPerTooth']){
  const input=find('library-'+key);
  input.required=!drill&&!tap;
  if(key==='plunge'||key==='feedPerTooth'){
   input.disabled=tap||key==='plunge'&&drill;
   const label=input.closest?.('label');if(label)label.hidden=input.disabled;
  }
 }
 const rates=cuttingFields();
 rates.feed.readOnly=rates.vc.readOnly=tap;
 rates.rpm.min=tap?'1':'0.001';rates.rpm.step=tap?'1':'any';
 if(tap){
  const threadPitch=Number(find('library-threadPitch').value);
  try{rates.feed.value=String(tapFeed({rpm:Number(rates.rpm.value),threadPitch}));}
  catch{rates.feed.value='';}
  syncCuttingParameters(rates);
 }
updatePlungeNotice();find('library-use').disabled=!original||dirty||boring;find('library-delete').disabled=!original||dirty;find('library-save').textContent=original?'Salvar alterações':'Salvar ferramenta';}
 function fill(tool=null){original=tool?structuredClone(tool):null;const values=tool??{name:'',toolNumber:Math.min(999,Array.from({length:999},(_,i)=>i+1).find(n=>!records.some(t=>t.toolNumber===n))??999),tool:'flat',diameter:4,taperAngle:4.18,flute:15,flutes:2,reach:40,feed:1800,plunge:300,rpm:15000,notes:''};for(const key of fields)find('library-'+key).value=String(values[key]??(key==='vAngle'?60:key==='tipDiameter'?0:key==='taperAngle'?4.18:key==='drillKind'?'twist':key==='drillAngle'?118:key==='flutes'?2:''));
  const factory=libraryFactoryTools.get(tool?.id);
  libraryText.name.fill(values.name,factory?.name===values.name?translateText:null);
  libraryText.notes.fill(values.notes??'',factory?.notes===values.notes?libraryNotesText:null);
  fillCapabilities(tool);syncCuttingParameters(cuttingFields());dirty=false;find('library-form-title').textContent=tool?'Editar T'+tool.toolNumber:'Nova ferramenta';find('library-delete-confirm').hidden=true;updateButtons();}
 // Preserve old backup metadata for migration without offering holder fields
 // on cutters. Runtime assembly geometry comes from the project machine.
 function readForm(){const values={},drill=find('library-tool').value==='drill';for(const key of ['holderDiameter','holderLength'])if(original?.[key]!==undefined)values[key]=original[key];for(const key of fields){const s=libraryText[key]?.read()??find('library-'+key).value;values[key]=['name','tool','notes','drillKind','tapKind','threadHand'].includes(key)?s:s.trim()===''?(['reach','shankDiameter'].includes(key)||drill&&['feed','rpm'].includes(key)||values.tool==='tap'&&key==='rpm'?null:NaN):Number(s);}
  if(values.tool==='form')values.formProfile=formProfile;
  if(isSlotTool(values))values.neckCutting=find('library-neckCutting').checked;
  if(values.tool==='keyhole')values.keyholePlunge=find('library-keyholePlunge').checked;
  return validateLibraryTool(values);
 }
 function option(tool){const e=document.createElement('option');e.value=tool.id;e.textContent='T'+tool.toolNumber+' · '+tool.name+' · Ø'+tool.diameter;e.title=e.textContent;if(isBuiltInToolName(tool))e.setAttribute('data-i18n-authored','');return e;}
 function selectable(tool){
  const operation=getOperation();
  if(operation==='tap'||tool.tool==='tap')return isMillCompatible(tool,operation);
  if(operation==='drill')return tool.tool==='flat'?allowFlatDrilling():tool.tool==='drill'&&tool.drillKind!=='boring'&&(tool.drillKind??'twist')===(getDrillKind()??'twist');
  if(operation==='screwSeat')return isMillCompatible({...tool,seatType:getSeatType()},operation);
  if(operation==='chamfer')return isMillCompatible(tool,operation)&&(!isSpecialMill(tool)||allowSpecialMill(tool,operation));
  if(operation==='bore'||operation==='thread'||tool.tool==='threadMill')return isMillCompatible(tool,operation);
  if(isSpecialMill(tool))return isMillCompatible(tool,operation)&&allowSpecialMill(tool,operation);
  if(isUndercutTool(tool))return ['trace','profile2d'].includes(operation)&&allowDovetail();
  if(['zContour','scallop'].includes(operation))return tool.tool==='ball';
  return (tool.tool==='drill')===(operation==='drill')&&(operation==='vcarve'?tool.tool==='vbit':tool.tool!=='vbit'||operation==='trace');
 }
 function checkedApply(tool,event){
  if((isSpecialMill(tool)||tool.tool==='tap'||tool.tool==='threadMill'||tool.tool==='drill'||['tap','drill','bore','thread','chamfer','screwSeat'].includes(getOperation()))&&!selectable(tool))throw Error('Ferramenta incompatível com esta operação ou montagem.');
  // Preserve the actual click so the host can distinguish a deliberate
  // choice from a synthetic click, a restored value or a default tool.
  applyTool(structuredClone(tool),event);
 }
 function renderToolList(){
  const language=getLanguage(),search=find('library-search').value.trim().toLocaleLowerCase(language);
  const list=find('library-list');list.replaceChildren();
  for(const tool of records){
   const label='T'+tool.toolNumber+' '+tool.name;
   if(!search||label.toLocaleLowerCase(language).includes(search)||
    isBuiltInToolName(tool)&&translateText(tool.name).toLocaleLowerCase(language).includes(search))list.append(option(tool));
  }
  list.value=original?.id??'';
 }
 function render(){renderToolList();const choice=$('operation-library-select'),selected=choice.value;choice.replaceChildren(new Option('Selecione uma ferramenta',''));const visible=records.filter(selectable);for(const t of visible)choice.append(option(t));choice.value=visible.some(t=>t.id===selected)?selected:'';$('operation-library-use').disabled=!choice.value;updatePlungeNotice();find('library-count').textContent=records.length+' ferramenta(s) cadastrada(s).'+(!records.length?' Clique em Nova ferramenta ou Copiar da operação.':'');}
 function refresh({reset=false}={}){records=readToolLibrary(storage()).sort((a,b)=>a.toolNumber-b.toolNumber);if(reset&&!dirty)fill(records.find(tool=>tool.id===original?.id)??null);render();}
 find('library-search').oninput=renderToolList;
 subscribeLanguage(()=>{if(find('library-search').value.trim())renderToolList();});
 find('library-list').onchange=()=>{const tool=records.find(t=>t.id===find('library-list').value);if(tool){fill(tool);message('Cadastro selecionado. Use na operação ou edite e salve.');}};
 find('library-new').onclick=()=>{fill();find('library-list').value='';message('Preencha os dados e clique em Salvar ferramenta.');};
 find('library-from-operation').onclick=()=>{
  fill();
  const tool=getCurrent();
  if(tool.tool==='tap')useTapExample();
  if(tool.tool==='drill')useDrillExample(tool.drillKind??'twist');
  fillCapabilities(tool);
  for(const key of fields)if(tool[key]!==undefined)find('library-'+key).value=String(tool[key]??'');
  // A drilling snapshot has an axial rate only. A new milling record still needs a lateral feed.
  if(tool.tool==='flat'){
   if(getOperation()==='drill')find('library-feed').value='';
   // A missing axial rate must not inherit the sample value from fill().
   if(!Number.isFinite(tool.plunge)||tool.plunge<=0)find('library-plunge').value='';
  }
  find('library-name').value='';syncCuttingParameters(cuttingFields());updateButtons();
  message('Dados copiados da operação. Informe o nome; use outro número se já existir.');
 };
 find('library-form').oninput=event=>{const field=event?.target?.id?.replace(/^library-/,'');
  libraryText[field]?.edit();
  if(find('library-tool').value==='tap'&&['diameter','threadPitch'].includes(field)){
   find('library-pilotDiameter').value='';find('library-tapLeadLength').value='';
  }
  if(find('library-tool').value!=='tap'&&['feed','rpm','flutes','feedPerTooth','diameter','cuttingSpeed'].includes(field)){
  const fields=cuttingFields();
  // Tools without example speeds start blank. Preserve an entered feed while
  // the user supplies the remaining values needed to derive chip load.
  const firstSpeed=(isUndercutTool(find('library-tool').value)||isSpecialMill(find('library-tool').value)||find('library-tool').value==='drill')&&['rpm','flutes'].includes(field)&&!fields.tooth.value;
  syncCuttingParameters(fields,firstSpeed?null:field==='feedPerTooth'?'tooth':field==='cuttingSpeed'?'vc':field);
 }dirty=true;find('library-delete-confirm').hidden=true;updateButtons();};
 find('library-edit-profile').onclick=()=>openFormEditor({
  formProfile,tools:records,shankDiameter:find('library-shankDiameter').valueAsNumber,
  onApply(profile,geometry){
   formProfile=profile;
   find('library-diameter').value=String(2*geometry.radius);
   find('library-flute').value=String(geometry.height);
   syncCuttingParameters(cuttingFields());
   dirty=true;
   updateButtons();
  }
 });
 function useTapExample(){
  for(const [key,value] of Object.entries(tapToolDefaults))find('library-'+key).value=String(value);
  for(const key of ['feed','rpm','plunge','feedPerTooth','cuttingSpeed'])find('library-'+key).value='';
  dirty=true;updateButtons();
 }
 find('library-tapKind').onchange=()=>{
  // Cutting and forming taps have different pilot diameters and lead lengths.
  for(const key of ['pilotDiameter','tapLeadLength','rpm'])find('library-'+key).value='';
  dirty=true;updateButtons();
 };
 function useDrillExample(kind){
  const example=kind==='boring'?{}:drillExample(kind);
  // Don't carry the speeds or the point geometry of the previous cutter over.
  for(const key of ['diameter','drillAngle','drillTipDiameter','drillPilotLength','drillPilotAngle','flute','flutes','reach','shankDiameter','feed','rpm','feedPerTooth','cuttingSpeed']){
   find('library-'+key).value=String(example[key]??'');
  }
  dirty=true;updateButtons();
 }
 find('library-drillKind').onchange=()=>useDrillExample(find('library-drillKind').value);
 find('library-tool').onchange=()=>{
  fillCapabilities();
  if(find('library-tool').value==='tap'){useTapExample();return;}
  if(find('library-tool').value==='drill'){
   find('library-drillKind').value='twist';useDrillExample('twist');return;
  }
  if(find('library-tool').value==='threadMill'){
   for(const [key,value] of Object.entries(threadToolDefaults))find('library-'+key).value=String(value);
  }else if(isUndercutTool(find('library-tool').value)||isSpecialMill(find('library-tool').value)){
   // Do not inherit a square end mill's example dimensions or cutting data.
   for(const key of ['diameter','flute','cornerRadius','barrelRadius','leadAngle','bodyDiameter','bodyLength','dovetailAngle','neckDiameter','neckLength','reach','shankDiameter','feed','rpm','plunge','flutes','feedPerTooth','cuttingSpeed'])find('library-'+key).value='';
   if(find('library-tool').value==='barrel')find('library-tipDiameter').value='';
   if(find('library-tool').value==='tapered-flat')find('library-taperAngle').value='';
  }else if(!original&&[15000,18000].includes(Number(find('library-rpm').value)))find('library-rpm').value=String(find('library-tool').value==='tapered-ball'?18000:15000);syncCuttingParameters(cuttingFields());updateButtons();};
 find('library-form').onsubmit=e=>{e.preventDefault();tryAction(()=>{const saved=saveLibraryTool(storage(),readForm(),original);fill(saved);refresh();message('T'+saved.toolNumber+(getDesktop()?' salva neste computador. Ficará disponível nos próximos trabalhos.':' salva neste navegador. Ficará disponível nos próximos trabalhos neste endereço.'));notifyChanged();});};
 find('library-use').onclick=event=>tryAction(()=>{const current=readToolLibrary(storage()).find(t=>t.id===original?.id);if(!current||!sameLibraryTool(current,original))throw Error('O cadastro mudou. Selecione a ferramenta novamente.');checkedApply(current,event);operationMessage('');message('Ferramenta copiada para a operação.');});
 find('library-delete').onclick=()=>{find('library-delete-text').textContent='Excluir T'+original.toolNumber+' — “'+original.name+'” da biblioteca? As operações salvas permanecem iguais.';find('library-delete-confirm').hidden=false;};
 find('library-delete-no').onclick=()=>find('library-delete-confirm').hidden=true;
 find('library-delete-yes').onclick=()=>tryAction(()=>{deleteLibraryTool(storage(),original);fill();refresh();message('Ferramenta excluída da biblioteca. Operações salvas não foram alteradas.');notifyChanged();});
 find('library-export').onclick=()=>tryAction(async()=>{const data=serializeToolLibrary(readToolLibrary(storage()));if(getDesktop()){if(await saveDownload(data,'oficina-cam-ferramentas.json',{kind:'tools'}))message('Backup de ferramentas salvo.');return;}const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='oficina-cam-ferramentas.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Backup exportado. Guarde esse arquivo para restaurar ou transferir a biblioteca.');});
 async function importLibraryFile(file){
  if(!file)return;
  try{
   const report=await importToolFile(storage(),file,getDesktop()?.flush);
   refresh();
   if(report.tools)message(fusionImportMessage(getLanguage(),report),!report.tools.length&&report.skipped.length>0);
   else message(report.added+' ferramenta(s) importada(s); '+report.skipped+' idêntica(s) ignorada(s).');
   if(!report.tools||report.tools.length)notifyChanged();
  }catch(error){
   const code=error.message;
   if(['json','format','size','storage','restore','toolLimit','presetLimit'].includes(code)){
    message(fusionImportMessage(getLanguage(),code),true);
   }else message(code+' Os cadastros existentes foram preservados.',true);
  }
 }
 find('library-import').onchange=async e=>{await importLibraryFile(e.target.files[0]);e.target.value='';};
 if(getDesktop())find('library-import').onclick=e=>{e.preventDefault();void tryAction(async()=>{const handle=await getDesktop().pick('tools');await importLibraryFile(await handle.getFile());});};
 $('operation-library-open').onclick=openLibrary;
 $('operation-library-select').onchange=()=>{operationMessage('');$('operation-library-use').disabled=!$('operation-library-select').value;updatePlungeNotice();};
 $('operation-library-use').onclick=event=>{
  operationMessage('');
  try{
   const id=$('operation-library-select').value,shown=records.find(t=>t.id===id);
   const tool=readToolLibrary(storage()).find(t=>t.id===id);
   if(!tool)throw Error('A ferramenta não está mais na biblioteca.');
   if(!shown||!sameLibraryTool(tool,shown)){
    refresh();
    throw Error('O cadastro mudou. Selecione a ferramenta novamente.');
   }
   checkedApply(tool,event);
  }catch(error){operationMessage('Não foi possível aplicar: '+error.message);}
 };
 window.addEventListener('storage',e=>{if(e.key===TOOL_LIBRARY_KEY||e.key===null)tryAction(()=>{refresh();message('Biblioteca alterada em outra aba. O formulário atual foi mantido; selecione novamente um cadastro para carregar a versão atual.');onRefreshed();});});
 tryAction(()=>seedDefaultTools(storage()));tryAction(()=>migrateToolCuttingDefaults(storage()));tryAction(()=>{refresh();notifyChanged(false);});fill();
 const defaultToolNumber=records.find(tool=>tool.tool==='flat'&&tool.diameter===4&&tool.flute===15)?.toolNumber??Array.from({length:999},(_,i)=>i+1).find(number=>!records.some(tool=>tool.toolNumber===number))??1;
 function getDefaultForOperation(operation,subtype){let current;try{current=readToolLibrary(storage());}catch{current=records;}return defaultToolForOperation(current,operation,subtype);}
 return {element:root,refresh,refreshPicker:render,updatePlungeNotice,defaultToolNumber,getDefaultForOperation,hasUnsavedChanges:()=>dirty,clearOperationMessage:()=>operationMessage('')};
}
