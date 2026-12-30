import {normalizeFormProfile} from './form-profile.js';
import {chamferTool,isChamferTool} from './chamfer-tool.js';
import {tapProfileKeys,copyTapProfile,tapFeed} from './tap-tool.js';
import {threadReferenceKeys} from './thread-mill.js';
import {validateTaper,validateToolReachParameters,isUndercutTool,isSpecialMill} from './cutter.js';
import {validateDrillGeometry} from './drill-profile.js';
import {copyDrillProfile,defaultDrillingTools} from './tool-library.js';
import {getToolMaterialDefaults,materialPresetChanges} from './material-presets.js';
const drillProfileKeys=['drillKind','drillTipDiameter','drillPilotLength','drillPilotAngle'];

export const PRESET_LIBRARY_KEY='oficina-cam.tool-material-presets.v1';
export const PRESET_T3_DEFAULTS_KEY='oficina-cam.t3-preset-rates.v1';
const presetLibraryFormat='oficina-cam-tool-material-presets',presetLibraryLimit=2500,presetLibraryMaxBytes=20*1024*1024;
const presetLibraryMaterials={softwood:'MDF / Pinus / Madeira macia',plywood:'Compensado / Madeira média',hardwood:'Madeira dura',aluminum:'Alumínio · referência 6061',graphite:'Grafite'};
const drillingPresetMaterials={...presetLibraryMaterials,steel:'Aço baixo carbono'};
export const PRESET_OPERATION_NAMES=Object.freeze({face:'Faceamento',rough:'Desbaste em camadas',adaptive3d:'Desbaste 3D',contours2d:'Desbaste 2D',profile2d:'Contorno 2D',parallel:'Paralelo 3D',drill:'Furação',thread:'Rosqueamento com fresa',tap:'Rosqueamento com macho',chamfer:'Chanfro 2D'});
function chamferPresetKind(tool){return tool==='vbit'||tool==='tapered-flat'||tool==='form';}
export function rateOnlyPresetTool(tool){return tool==='tap'||tool==='threadMill'||chamferPresetKind(tool);}
export function presetOperationsForTool(tool){
 if(tool==='tap')return ['tap'];
 if(tool==='drill')return ['drill'];
 if(tool==='threadMill')return ['thread'];
 if(chamferPresetKind(tool))return ['chamfer'];
 return Object.keys(PRESET_OPERATION_NAMES).filter(operation=>!['drill','thread','tap','chamfer'].includes(operation));
}
const presetLibrarySettingKeys=['stepPercent','depthPercent','feed','plunge','rpm'];
const presetLibraryT3Rates=Object.freeze({feed:1800,plunge:333,rpm:18000});
const presetLibraryTools={flat:'Topo reto',ball:'Esférica','tapered-ball':'Cônica esférica',drill:'Broca',tap:'Macho de roscar',threadMill:'Fresa de rosca',vbit:'Fresa em V','tapered-flat':'Cônica de topo reto',form:'Perfil personalizado'};
// Version 0.62 marked complete graphite references as requiring a save. Remove
// only that initial marker, never a review caused by changed cutter geometry.
const presetLibraryGraphite062Reason='Grafite: revise e salve este preset antes de aplicar. A indicação 55 HRC não identifica o revestimento nem valida os passos de 150%/25% para este material.';
function presetLibraryObject(value,label){if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error(label+' inválido.');return value;}
function presetLibraryKeys(value,allowed,label){for(const key of Object.keys(value))if(!allowed.includes(key))throw Error(label+': campo não permitido '+key+'.');}
function presetLibraryText(value,label,max,empty=false){if(typeof value!=='string'||value.trim().length>max||(!empty&&!value.trim())||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw Error(label+' inválido.');return value.trim();}
function presetLibraryPositive(value,label,max){if(typeof value!=='number'||!Number.isFinite(value)||value<=0||value>max)throw Error(label+': informe um número maior que zero e até '+max+'.');return value;}
function presetLibraryId(value,label='Identificador do preset',max=120){if(typeof value!=='string'||value.length>max||!/^[a-zA-Z0-9_-]+$/.test(value))throw Error(label+' inválido.');return value;}
export function presetReferenceCutter(tool){
 presetLibraryObject(tool,'Ferramenta');if(!Object.hasOwn(presetLibraryTools,tool.tool))throw Error('Geometria da ferramenta inválida.');
 const flutes=tool.flutes===undefined?2:tool.flutes;
 if(!Number.isInteger(flutes)||flutes<1||flutes>12)throw Error('Número de cortes: informe um inteiro de 1 a 12.');
 const cutter={tool:tool.tool,diameter:presetLibraryPositive(tool.diameter,'Diâmetro',2000),flutes,flute:presetLibraryPositive(tool.flute,'Corte útil',2000)};
 if(tool.reach!==undefined&&tool.reach!==null&&tool.reach!=='')cutter.reach=presetLibraryPositive(tool.reach,'Comprimento livre',2000);
 if(chamferPresetKind(tool.tool)){
  if(tool.shankDiameter!=null&&tool.shankDiameter!=='')cutter.shankDiameter=presetLibraryPositive(tool.shankDiameter,'Diâmetro da haste',2000);
  if(tool.tool==='vbit'){cutter.vAngle=tool.vAngle;cutter.tipDiameter=tool.tipDiameter;}
  if(tool.tool==='tapered-flat')cutter.taperAngle=tool.taperAngle;
  if(tool.tool==='form')cutter.formProfile=normalizeFormProfile(tool.formProfile);
  chamferTool(cutter);
 }
 if(tool.tool==='tapered-ball')cutter.taperAngle=presetLibraryPositive(tool.taperAngle,'Ângulo por lado',45);
 if(tool.tool==='tap')Object.assign(cutter,copyTapProfile(tool),{shankDiameter:tool.shankDiameter});
 if(tool.tool==='threadMill')for(const key of threadReferenceKeys)cutter[key]=tool[key];
 if(tool.tool==='drill'){
  Object.assign(cutter,copyDrillProfile(tool));validateDrillGeometry(cutter);
 }
 validateToolReachParameters(cutter);validateTaper(cutter);return cutter;
}
function presetLibrarySameCutter(a,b){
 return ['tool','diameter','flutes','flute','reach','taperAngle','drillAngle',...drillProfileKeys,'vAngle','tipDiameter',...tapProfileKeys,...threadReferenceKeys].every(key=>a[key]===b[key])&&
  (a.tool!=='form'||JSON.stringify(a.formProfile)===JSON.stringify(b.formProfile));
}
function presetLibrarySettings(input,needsReview,label){
 presetLibraryObject(input,label);const settings={};
 for(const [key,max] of [['stepPercent',80],['depthPercent',1000],['feed',3000],['plunge',3000],['rpm',24000]])settings[key]=needsReview&&['feed','plunge','rpm'].includes(key)&&input[key]===null?null:presetLibraryPositive(input[key],label+' · '+key,max);
 return settings;
}
function rateOnlyPresetSettings(input,needsReview,label){
 presetLibraryObject(input,label);
 const settings={};
 for(const [key,max] of [['feed',3000],['plunge',3000],['rpm',24000]]){
  settings[key]=needsReview&&input[key]===null?null:presetLibraryPositive(input[key],label+' · '+key,max);
 }
 if(settings.rpm!==null&&settings.rpm<1)throw Error('Informe uma rotação de pelo menos 1 RPM.');
 return settings;
}
function tapPresetSettings(input,needsReview,label){
 presetLibraryObject(input,label);
 if(['feed','plunge','stepPercent','depthPercent','drillPeck'].some(key=>Object.hasOwn(input,key)))
  throw Error('Para machos, o preset aceita somente a rotação.');
 return {rpm:needsReview&&input.rpm===null?null:presetLibraryPositive(input.rpm,label+' · rpm',24000)};
}
function drillPresetSettings(input,needsReview,label){
 presetLibraryObject(input,label);
 const settings={};
 for(const [key,max] of [['feed',3000],['rpm',24000]]){
  settings[key]=needsReview&&input[key]===null?null:presetLibraryPositive(input[key],label+' · '+key,max);
  if(key==='rpm'&&settings[key]!==null&&settings[key]<1)throw Error('Informe uma rotação de pelo menos 1 RPM.');
 }
 const peck=input.drillPeck??null;
 settings.drillPeck=peck===null?null:presetLibraryPositive(peck,label+' · drillPeck',2000);
 if(peck!==null&&peck<.001)throw Error('Informe um passo de furação positivo de pelo menos 0,001 mm.');
 return settings;
}
function presetLibraryComplete(record){return [record,...Object.values(record.operations)].every(settings=>(record.referenceCutter.tool==='tap'?['rpm']:record.referenceCutter.tool==='drill'?['feed','rpm']:['feed','rpm','plunge']).every(key=>Number.isFinite(settings[key])&&settings[key]>0));}
export function validatePreset(input){
 presetLibraryObject(input,'Preset');presetLibraryKeys(input,['id','toolId','name','material','depthPercent','stepPercent','feed','rpm','plunge','drillPeck','operations','referenceCutter','notes','needsReview','reviewReason'],'Preset');
 const record={...(input.id===undefined?{}:{id:presetLibraryId(input.id)}),toolId:presetLibraryId(input.toolId,'Identificador da ferramenta',80),name:presetLibraryText(input.name,'Nome do preset',120)};
 if(!Object.hasOwn(['tap','drill'].includes(input.referenceCutter?.tool)?drillingPresetMaterials:presetLibraryMaterials,input.material)&&!(typeof input.material==='string'&&input.material.length<=80&&/^custom-[a-zA-Z0-9_-]+$/.test(input.material)))throw Error('Escolha um material válido para o preset.');record.material=input.material;
 if(input.needsReview!==undefined&&typeof input.needsReview!=='boolean')throw Error('Estado de revisão do preset inválido.');record.needsReview=input.needsReview??false;
 const drill=input.referenceCutter?.tool==='drill',thread=input.referenceCutter?.tool==='threadMill',operations=presetOperationsForTool(input.referenceCutter?.tool);
 const kind=input.referenceCutter?.tool,ratesOnly=rateOnlyPresetTool(kind);
 const settingKeys=kind==='tap'?['rpm']:ratesOnly?['feed','plunge','rpm']:drill?['feed','rpm','drillPeck']:presetLibrarySettingKeys;
 const readSettings=kind==='tap'?tapPresetSettings:ratesOnly?rateOnlyPresetSettings:drill?drillPresetSettings:presetLibrarySettings;
 if(ratesOnly&&['stepPercent','depthPercent'].some(key=>Object.hasOwn(input,key))||drill&&['stepPercent','depthPercent','plunge'].some(key=>Object.hasOwn(input,key))||!drill&&Object.hasOwn(input,'drillPeck'))throw Error('Parâmetros do preset inválidos para esta operação.');
 Object.assign(record,readSettings(input,record.needsReview,'Parâmetro do preset'));
 // Legacy records and new materials begin with independent copies of the
 // baseline. An existing operation map must be complete; never refill a
 // missing edited profile silently from a possibly unrelated baseline.
 if(input.operations!==undefined){presetLibraryObject(input.operations,'Operações do preset');presetLibraryKeys(input.operations,operations,'Operações do preset');}
 record.operations={};
 for(const operation of operations){
  const label=PRESET_OPERATION_NAMES[operation];
  const settings=input.operations===undefined?record:input.operations[operation];
  if(input.operations!==undefined){presetLibraryObject(settings,'Preset de '+label);presetLibraryKeys(settings,settingKeys,'Preset de '+label);}
  record.operations[operation]=readSettings(settings,record.needsReview,label);
 }
 const extraKeys=kind==='tap'?[...tapProfileKeys,'shankDiameter']:thread?threadReferenceKeys:drill?drillProfileKeys:kind==='vbit'?['shankDiameter','vAngle','tipDiameter']:
  kind==='form'?['shankDiameter','formProfile']:kind==='tapered-flat'?['shankDiameter']:[];
 presetLibraryObject(input.referenceCutter,'Ferramenta de referência');
 presetLibraryKeys(input.referenceCutter,['tool','diameter','flutes','flute','reach','taperAngle','drillAngle',...extraKeys],'Ferramenta de referência');
 record.referenceCutter=presetReferenceCutter(input.referenceCutter);
 if(kind==='tap')for(const {rpm} of [record,record.operations.tap])if(rpm!=null)tapFeed({...record.referenceCutter,rpm});
 if(drill&&record.referenceCutter.drillKind==='boring')throw Error('Mandrilamento ainda indisponível. Ferramenta somente para cadastro.');
 if(drill&&record.referenceCutter.drillKind&&[record,record.operations.drill].some(settings=>settings.drillPeck!==null))throw Error('Parâmetros do preset inválidos para esta operação.');
 if(drill&&[record,record.operations.drill].some(settings=>settings.drillPeck>record.referenceCutter.flute))throw Error('O passo de furação do preset excede o comprimento útil da broca.');
 record.notes=presetLibraryText(input.notes===undefined?'':input.notes,'Observações do preset',5000,true);
 record.reviewReason=presetLibraryText(input.reviewReason===undefined?'':input.reviewReason,'Motivo da revisão',1000,true);
 if(!record.needsReview)record.reviewReason='';return record;
}
export function presetOperationSettings(input,operation){
 if(!Object.hasOwn(PRESET_OPERATION_NAMES,operation))throw Error('Selecione uma operação válida.');
 const settings=validatePreset(input).operations[operation];
 if(!settings)throw Error('O preset não é compatível com a operação atual.');
 return {...settings};
}
function presetLibraryRecords(records){
 if(!Array.isArray(records)||records.length>presetLibraryLimit)throw Error('A biblioteca deve conter até '+presetLibraryLimit+' presets.');
 const ids=new Set(),pairs=new Set();return records.map(input=>{const record=validatePreset(input),pair=record.toolId+':'+record.material;presetLibraryId(record.id);if(ids.has(record.id))throw Error('A biblioteca contém identificadores de presets repetidos.');if(pairs.has(pair))throw Error('Cada ferramenta pode ter apenas um preset por material.');ids.add(record.id);pairs.add(pair);return record;});
}
export function serializePresetLibrary(records){const presets=presetLibraryRecords(records);return JSON.stringify({format:presetLibraryFormat,version:presets.some(record=>['tap','drill'].includes(record.referenceCutter.tool))?4:3,presets},null,2);}
export function parsePresetLibrary(raw){
 if(typeof raw!=='string'||raw.length>presetLibraryMaxBytes)throw Error('A biblioteca de presets deve ter até 20 MB.');
 let data;try{data=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw Error('Arquivo de presets não é um JSON válido.');}
 if(data?.format!==presetLibraryFormat||![1,2,3,4].includes(data.version)||!Array.isArray(data.presets))throw Error('Formato ou versão da biblioteca de presets não reconhecido.');
 if(data.version>=2&&data.presets.some(record=>!record||record.operations===undefined))throw Error('O backup deve conter os parâmetros de todas as operações.');
 // Version 2 predates external profiles. Copy the existing contour recipe
 // only for that new strategy; missing or malformed older strategies still fail.
 const records=data.version===2?data.presets.map(record=>{
  if(!record||!record.operations||typeof record.operations!=='object'||Array.isArray(record.operations)||Object.hasOwn(record.operations,'profile2d'))return record;
  return {...record,operations:{...record.operations,profile2d:{...record.operations.contours2d}}};
 }):data.presets;
 return presetLibraryRecords(records);
}
export function readPresetLibrary(storage){const raw=storage.getItem(PRESET_LIBRARY_KEY);return raw===null?[]:parsePresetLibrary(raw);}
function writePresetLibrary(storage,records){const raw=serializePresetLibrary(records);parsePresetLibrary(raw);storage.setItem(PRESET_LIBRARY_KEY,raw);return records;}
export function getPresetForTool(records,toolId,material){return records.find(record=>record.toolId===toolId&&record.material===material)??null;}
export function savePreset(storage,input,existingId){
 const record=validatePreset(input),records=readPresetLibrary(storage);let index=-1;
 if(existingId!==undefined){presetLibraryId(existingId);index=records.findIndex(item=>item.id===existingId);if(index<0)throw Error('O preset não existe mais. Selecione novamente antes de salvar.');if(record.id!==undefined&&record.id!==existingId)throw Error('Não é possível alterar o identificador de um preset existente.');if(record.toolId!==records[index].toolId||record.material!==records[index].material)throw Error('Não é possível mudar a ferramenta ou o material de um preset existente.');}
 const id=existingId??record.id??crypto.randomUUID();
 if(records.some((item,i)=>i!==index&&(item.id===id||item.toolId===record.toolId&&item.material===record.material)))throw Error('Já existe um preset desta ferramenta para este material.');
 // Saving valid rates acknowledges manual values or an actual cutter change.
 const complete=presetLibraryComplete(record),saved=validatePreset({...record,id,...(complete?{needsReview:false,reviewReason:''}:{})});
 if(index<0)records.push(saved);else records[index]=saved;writePresetLibrary(storage,records);return saved;
}
export function importPresetLibrary(storage,raw,{replaceExisting=false}={}){
 if(typeof replaceExisting!=='boolean')throw Error('Opção de substituição de presets inválida.');
 const incoming=parsePresetLibrary(raw),records=readPresetLibrary(storage);let added=0,updated=0,skipped=0;
 for(const record of incoming){
  const sameId=records.find(item=>item.id===record.id);
  if(sameId&&(sameId.toolId!==record.toolId||sameId.material!==record.material))throw Error('Importação cancelada: um identificador pertence a outra ferramenta ou material. Nenhum preset foi alterado.');
  const index=records.findIndex(item=>item.toolId===record.toolId&&item.material===record.material);
  if(index>=0){
   const replacement={...record,id:records[index].id};
   if(JSON.stringify(records[index])===JSON.stringify(replacement)){skipped++;continue;}
   if(!replaceExisting)throw Error('Importação cancelada: o preset "'+record.name+'" já existe com outros dados. Nenhum preset foi alterado.');
   records[index]=replacement;updated++;
  }else{records.push(record);added++;}
 }
 writePresetLibrary(storage,records);return {added,updated,skipped};
}
const drillPresetEmptyReason='Preencha o avanço e o RPM para esta broca e material, depois salve o preset.';
const drillWoodSource='Laguna DP20, tabela de RPM: https://lagunatools.com/wp-content/uploads/2024/09/dp20-manual-082924-1.pdf#page=34';
const drillMetalSource='Milwaukee, guia de furação HSS: https://static.milwaukeetool.eu/NetC.MilwaukeeTools/media/MediaLibrary/Milw_Acc_HT_Catalogue_2024_UK_WEB-%281%29.pdf#page=24';
const drillGraphiteSource='Dados experimentais HSS: https://pmc.ncbi.nlm.nih.gov/articles/PMC13150586/ e avanço/evacuação: https://tri-gemini.com/protips/#Drilling';
function drillMaterialDefaults(tool,material){
 if((tool.drillKind??'twist')!=='twist')return null;
 const standard=defaultDrillingTools().find(item=>item.id===tool.id);
 if(!standard||!['diameter','drillAngle','flute','flutes','shankDiameter'].every(key=>standard[key]===(key==='flutes'?tool[key]??2:tool[key])))return null;
 const d=tool.diameter,small=d<=5;
 // Wood feeds and peck depths are application estimates, separate from the cited RPM guidance.
 let rpm,feedPerRev,peckFactor,notes;
 if(material==='softwood'||material==='plywood'||material==='hardwood'){
  const wood={softwood:[3000,3000,.016,1],plywood:[2600,2200,.012,.75],hardwood:[2500,1500,.010,.5]}[material];
  rpm=wood[small?0:1];feedPerRev=d*wood[2];peckFactor=wood[3];
  notes='Referência HSS para madeira seca. RPM adaptado da tabela de broca helicoidal. Avanço por volta e passo são valores iniciais estimados pelo Oficina CAM. '+drillWoodSource;
 }else if(material==='aluminum'||material==='steel'){
  const metal=material==='aluminum'?[3500,1700,.08,.13,.75]:[1750,850,.09,.15,.5];
  rpm=metal[small?0:1];feedPerRev=metal[small?2:3];peckFactor=metal[4];
  notes='Referência HSS para '+(material==='aluminum'?'alumínio 6061':'aço baixo carbono')+' com lubrificação de corte. Confirme que o spindle consegue manter esta rotação sob carga. Passo inicial estimado pelo Oficina CAM. '+drillMetalSource;
 }else{
  // Use a lower HSS surface speed than the study and scale the feed with diameter.
  rpm=Math.floor(35000/(Math.PI*d)/100)*100;feedPerRev=.010*d;peckFactor=.5;
  notes='Ponto de partida extrapolado para poucos furos em grafite usinável, a seco, com extração de pó e retração completa. Para produção repetitiva, prefira uma broca de metal duro apropriada. '+drillGraphiteSource;
 }
 return {rpm,feed:Math.round(rpm*feedPerRev),drillPeck:Math.round(d*peckFactor*1000)/1000,notes};
}
export function isFactoryPresetName(record,tool){
 if(!record||!tool||record.id!=='reference-'+tool.id+'-'+record.material)return false;
 const materials=['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials;
 return Object.hasOwn(materials,record.material)&&record.name===materials[record.material]+' · '+tool.name.slice(0,70);
}
export function defaultPresetForTool(tool,material){
 const toolId=presetLibraryId(tool?.id,'Identificador da ferramenta',80),referenceCutter=presetReferenceCutter(tool);
 const materials=['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials;
 if(!Object.hasOwn(materials,material))throw Error('Material do preset inválido.');
 if(tool.tool==='drill'){
  const defaults=drillMaterialDefaults(tool,material);
  return validatePreset({id:'reference-'+toolId+'-'+material,toolId,name:materials[material]+' · '+(tool.name??'Broca').slice(0,70),material,feed:null,rpm:null,drillPeck:null,...defaults,referenceCutter,needsReview:!defaults,reviewReason:defaults?'':drillPresetEmptyReason});
 }
 if(tool.tool==='tap'){
  return validatePreset({id:'reference-'+toolId+'-'+material,toolId,name:materials[material]+' · '+(tool.name??presetLibraryTools.tap).slice(0,70),
   material,rpm:null,referenceCutter,needsReview:true,reviewReason:'Informe a rotação do macho para este material.'});
 }
 if(rateOnlyPresetTool(tool.tool)){
  // Material-dependent values must be confirmed for this exact cutter.
  const rates={};
  for(const [key,max] of [['feed',3000],['plunge',3000],['rpm',24000]])rates[key]=tool[key]>=1&&tool[key]<=max?tool[key]:null;
  return validatePreset({id:'reference-'+toolId+'-'+material,toolId,name:materials[material]+' · '+(tool.name??presetLibraryTools[tool.tool]).slice(0,70),material,...rates,referenceCutter,needsReview:true,reviewReason:tool.tool==='threadMill'?'Confira os avanços da fresa de rosca para este material.':'Confira os avanços da fresa de chanfrar para este material.'});
 }
 const defaults=getToolMaterialDefaults(material,tool);
 // These are the user's explicit T3 rates, shared by its initial materials.
 // Keep geometric/tool compatibility checks separate from rate generation.
 if(tool.toolNumber===3&&!toolId.startsWith('fusion-'))Object.assign(defaults,presetLibraryT3Rates,{blocked:undefined,needsReview:false,reviewReason:''});
 const needsReview=!!defaults.blocked||!!defaults.needsReview||['feed','rpm','plunge'].some(key=>defaults[key]===null);
 return validatePreset({id:'reference-'+toolId+'-'+material,toolId,name:presetLibraryMaterials[material]+' · '+(tool.name??presetLibraryTools[tool.tool]).slice(0,70),material,depthPercent:defaults.depthPercent,stepPercent:defaults.stepPercent,feed:defaults.feed,rpm:defaults.rpm,plunge:defaults.plunge,referenceCutter,notes:(Array.isArray(defaults.notes)?defaults.notes:[defaults.notes??'']).filter(Boolean).join('\n'),needsReview,reviewReason:defaults.blocked??defaults.reviewReason??''});
}
export function syncToolPresets(storage,tools){
 if(!Array.isArray(tools)||tools.length>500)throw Error('Lista de ferramentas inválida.');
 const raw=storage.getItem(PRESET_LIBRARY_KEY),records=raw===null?[]:parsePresetLibrary(raw),ids=new Set();let changed=raw!==null&&JSON.parse(raw.replace(/^\uFEFF/,'')).version<3;
 const migrationRaw=storage.getItem(PRESET_T3_DEFAULTS_KEY),migrated=migrationRaw===null?[]:JSON.parse(migrationRaw);
 if(!Array.isArray(migrated)||migrated.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)))throw Error('Controle de atualização dos presets T3 inválido.');
 const migratedIds=new Set(migrated);let migrationChanged=false;
 for(const tool of tools){
  if((tool.tool==='drill'&&tool.drillKind==='boring')||isUndercutTool(tool)||((tool.tool==='vbit'||isSpecialMill(tool))&&!isChamferTool(tool)))continue;
  // Reassigned T numbers do not identify the historical T3 cutter.
  const migrateT3=!rateOnlyPresetTool(tool.tool)&&tool.tool!=='drill'&&tool.toolNumber===3&&!tool.id?.startsWith('fusion-');
  const toolId=presetLibraryId(tool?.id,'Identificador da ferramenta',80),reference=presetReferenceCutter(tool);if(ids.has(toolId))throw Error('Identificador de ferramenta repetido.');ids.add(toolId);
  for(const material of Object.keys(['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials)){
   const existing=getPresetForTool(records,toolId,material);
   if(!existing){records.push(defaultPresetForTool(tool,material));changed=true;}
   else if(tool.tool==='drill'&&existing.id==='reference-'+toolId+'-'+material&&existing.referenceCutter.tool==='drill'&&existing.needsReview&&existing.reviewReason===drillPresetEmptyReason&&!existing.notes&&[existing,existing.operations.drill].every(profile=>profile.feed===null&&profile.rpm===null&&profile.drillPeck===null)&&presetLibrarySameCutter(existing.referenceCutter,reference)){
    const defaults=defaultPresetForTool(tool,material);
    if(!defaults.needsReview){Object.assign(existing,defaults,{name:existing.name});changed=true;}
   }
  }
  // Custom materials retain the same cutter linkage and review behavior as
  // built-in recipes, including after restoring a backup on another computer.
  for(const existing of records.filter(record=>record.toolId===toolId)){
   // Update every existing material/profile once, including custom materials.
   // A later save or import remains authoritative; sync must not reset edits.
   if(migrateT3&&!rateOnlyPresetTool(existing.referenceCutter.tool)&&existing.referenceCutter.tool!=='drill'&&!migratedIds.has(toolId)){
    Object.assign(existing,presetLibraryT3Rates);
    for(const settings of Object.values(existing.operations))Object.assign(settings,presetLibraryT3Rates);
    if(presetLibrarySameCutter(existing.referenceCutter,reference)){existing.needsReview=false;existing.reviewReason='';}
    changed=true;
   }
   if(!presetLibrarySameCutter(existing.referenceCutter,reference)){
    const reason='A geometria ou a montagem da ferramenta cadastrada mudou. Confira os valores e salve o preset para esta ferramenta.';
    if(!existing.needsReview||existing.reviewReason!==reason){existing.needsReview=true;existing.reviewReason=reason;changed=true;}
   }
   else if(!rateOnlyPresetTool(tool.tool)&&tool.tool!=='drill'&&existing.material==='graphite'&&existing.id==='reference-'+toolId+'-graphite'&&existing.needsReview&&existing.reviewReason===presetLibraryGraphite062Reason&&presetLibraryComplete(existing)){
    const defaults=getToolMaterialDefaults('graphite',tool);
    if(!defaults.blocked&&!defaults.needsReview){existing.needsReview=false;existing.reviewReason='';changed=true;}
   }
  }
  if(migrateT3&&!migratedIds.has(toolId)){migratedIds.add(toolId);migrationChanged=true;}
 }
 // Keep unmatched records for a backup restored on another computer. They do
 // not apply until an actual matching local tool is available.
 if(changed)writePresetLibrary(storage,records);
 // Commit the validated library before marking this tool migrated. A failed
 // library write leaves its marker untouched and can be retried safely.
 if(migrationChanged)storage.setItem(PRESET_T3_DEFAULTS_KEY,JSON.stringify([...migratedIds]));return records;
}
function operationPresetKey(p){
 if(p.operation==='screwSeat')return p.tool==='vbit'?'chamfer':'contours2d';
 return p.operation==='bore'?'contours2d':p.operation;
}
export function presetCompatible(input,p,{tools}={}){
 try{
  const record=validatePreset(input);presetLibraryObject(p,'Operação atual');
  const profile=operationPresetKey(p);
  if(!Object.hasOwn(PRESET_OPERATION_NAMES,profile))return {compatible:false,reason:'Selecione uma operação válida.'};
  if(!record.operations[profile])return {compatible:false,reason:'O preset não é compatível com a operação atual.'};
  if(record.needsReview)return {compatible:false,reason:record.reviewReason||'Revise os avanços e a ferramenta deste preset na biblioteca antes de aplicar.'};
  if(p.libraryToolId!==undefined&&p.libraryToolId!==null&&p.libraryToolId!==''&&p.libraryToolId!==record.toolId)return {compatible:false,reason:'O preset pertence a outra ferramenta cadastrada.'};
  if(tools!==undefined){if(!Array.isArray(tools))throw Error('Lista de ferramentas inválida.');const linked=tools.find(tool=>tool.id===record.toolId);if(!linked)return {compatible:false,reason:'A ferramenta vinculada não foi encontrada nesta biblioteca. Importe ou cadastre a ferramenta correspondente antes de usar este preset.'};if(!presetLibrarySameCutter(presetReferenceCutter(linked),record.referenceCutter))return {compatible:false,reason:'A ferramenta cadastrada mudou. Revise e salve o preset com a referência atual.'};}
  const current=presetReferenceCutter(p);
  if(!presetLibrarySameCutter(current,record.referenceCutter))return {compatible:false,reason:'A geometria, o número de cortes ou o comprimento livre da operação não corresponde à ferramenta de referência do preset. Aplique a ferramenta cadastrada ou revise o preset.'};
  if(['face','contours2d','profile2d','adaptive3d'].includes(profile)&&current.tool!=='flat')return {compatible:false,reason:'Esta operação exige fresa de topo reto.'};
  return {compatible:true,reason:''};
 }catch(error){return {compatible:false,reason:error.message};}
}
export function presetProposal(input,p,options={}){
 const compatibility=presetCompatible(input,p,options);if(!compatibility.compatible)return {blocked:compatibility.reason,changes:{}};
 // A bore borrows the flat mill's 2D roughing rates. Neither operation
 // should silently replace pitch, depth per revolution or radial passes.
 const record=validatePreset(input),settings=record.operations[operationPresetKey(p)];
 if(p.operation==='tap')return {label:record.name,changes:{rpm:settings.rpm}};
 if(p.operation==='thread'||p.operation==='bore'||p.operation==='chamfer'||p.operation==='screwSeat')return {label:record.name,changes:{feed:settings.feed,plunge:settings.plunge,rpm:settings.rpm}};
 if(p.operation==='drill'){
  const changes={feed:settings.feed,rpm:settings.rpm};
  if(['peck','chipBreak'].includes(p.drillCycle)&&settings.drillPeck!==null){
   if(settings.drillPeck>p.flute) return {blocked:'O preset excede os limites da máquina ou da ferramenta.',changes:{}};
   changes.drillPeck=settings.drillPeck;
  }
  return {label:record.name,changes};
 }
 const mapped=materialPresetChanges(settings,p);if(mapped.blocked)return mapped;
 return {...mapped,label:record.name,notes:['Preset da ferramenta cadastrada. Os percentuais usam o diâmetro da ferramenta atual.',...(record.notes?[record.notes]:[]),...mapped.notes],sources:[],metrics:{flutes:record.referenceCutter.flutes,chipLoad:settings.feed/(settings.rpm*record.referenceCutter.flutes),radialPercent:settings.stepPercent,axialPercent:mapped.changes.depth===undefined?null:mapped.changes.depth/p.diameter*100}};
}
