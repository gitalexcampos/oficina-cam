import {getProfile} from './custom-profiles.js';
import {requirePlannedRetract} from './safe-retract.js';
import {checkEstlcamOptions} from './estlcam-options.js';
import {isLateralForm,isUndercutTool} from '../tools/cutter.js';
import {helixPostEnabled} from '../cam/helix.js';
import {ncTranslator,ncOperationName,ncToolName} from './nc-language.js';
import {ncControllerMessages} from './nc-controller-messages.js';
import {ncProgramMessages} from './nc-program-messages.js';

// Controller dialect only: never fit, simplify or change the planned motion.
// GRBL 1.1: github.com/gnea/grbl/blob/master/grbl/gcode.c
// LinuxCNC: linuxcnc.org/docs/html/gcode/g-code.html and m-code.html
export const postProcessors=Object.freeze([
 Object.freeze({id:'mach3',name:'Mach3',manualPause:true,extension:'tap',supportsToolChanges:true,indexed:true,inverseTime:true}),
 Object.freeze({id:'grbl',name:'GRBL 1.1',extension:'nc',supportsToolChanges:false}),
 Object.freeze({id:'linuxcnc',name:'LinuxCNC',extension:'ngc',supportsToolChanges:false,manualPause:true,controllerTools:true,coolant:true,extendedOffsets:true,indexed:true,inverseTime:true}),
 Object.freeze({id:'mach4',adaptMotion:true,name:'Mach4',extension:'tap',supportsToolChanges:true,indexed:true,inverseTime:true}),
 Object.freeze({id:'fluidnc',adaptMotion:true,name:'FluidNC',extension:'nc',supportsToolChanges:false,manualPause:true,controllerTools:true,rotaryTools:true,coolant:true,extendedOffsets:true,indexed:true,inverseTime:true}),
 Object.freeze({id:'ddcs31',adaptMotion:true,name:'DDCS 3.1',extension:'nc',supportsToolChanges:false,manualPause:true,indexed:true,inverseTime:true,ddcs:true}),
 Object.freeze({id:'ddcs41',adaptMotion:true,name:'DDCS 4.1',extension:'nc',supportsToolChanges:false,manualPause:true,indexed:true,ddcs:true,ddcsIndexed:true}),
 Object.freeze({id:'ddcsexpert',adaptMotion:true,name:'DDCS Expert',extension:'nc',supportsToolChanges:false,manualPause:true,indexed:true,ddcs:true,ddcsIndexed:true}),
 Object.freeze({id:'estlcam',adaptMotion:true,name:'Estlcam',extension:'nc',supportsToolChanges:false,singleSetup:true}),
 Object.freeze({id:'masso',adaptMotion:true,name:'MASSO G3',extension:'nc',supportsToolChanges:false,controllerTools:true,coolant:true,indexed:true,inverseTime:true}),
]);
export function getPostProcessor(id='mach3'){
 if(typeof id==='string'&&id.startsWith('custom-')){
  const profile=getProfile(id);
  return Object.freeze({id,profile,custom:true,name:profile.name,extension:profile.extension,coolant:!!profile.cps?.dialect,
   supportsToolChanges:profile.toolMode!=='single',indexed:profile.indexed,inverseTime:profile.simultaneous&&profile.inverseTime,
   extendedOffsets:profile.offsets.includes('G59.'),singleSetup:!profile.templates.setupChange});
 }
 const post=postProcessors.find(item=>item.id===id);
 if(!post)throw Error('Pós-processador inválido. Selecione um perfil da lista.');
 return post;
}
// DDCS v4.1 (#001) and Expert list G20 for coordinates, but their manuals
// do not establish that G20 alone changes the feed unit on every machine.
// Estlcam requires matching length AND feed settings on the controller.
const inchPosts=new Set(['mach3','mach4','linuxcnc','grbl','fluidnc','masso','ddcs31','estlcam']);
export function supportsInchOutput(postOrId,{rotary=false}={}){
 const post=typeof postOrId==='string'?(postOrId.startsWith('custom-')?getPostProcessor(postOrId):postProcessors.find(p=>p.id===postOrId)):postOrId;
 if(post?.profile?.cps)return !rotary&&post.profile.cps.inch===true;
 if(post?.profile)return post.profile.units?.inch===true&&(!rotary||post.profile.indexed===true||post.profile.simultaneous===true);
 return inchPosts.has(post?.id)&&(!rotary||post.indexed===true);
}
export function assertNcUnits(post,options={},rotary=false){
 const language=options.uiLanguage??options.language;
 const localized=messages=>messages[['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(language)]??messages[1];
 if(options.outputUnit===undefined||options.outputUnit==='mm'){
  if(post?.profile?.units?.metric===false)throw Error(localized([
   'Selecione polegadas para exportar com este pós-processador.','Select inches to export with this post.',
   'Seleccione pulgadas para exportar con este posprocesador.','Wählen Sie für diesen Postprozessor Zoll aus.',
   'Seleziona i pollici per esportare con questo post-processore.','Sélectionnez les pouces pour exporter avec ce post-processeur.',
   'Для этого постпроцессора выберите дюймы.','Bu post işlemciyle dışa aktarmak için inç seçin.','Wybierz cale, aby eksportować tym postprocesorem.','請選擇英吋，才能以此後處理器匯出。']));
  return;
 }
 if(options.outputUnit==='in'&&supportsInchOutput(post,{rotary})){
  if(post.id==='estlcam'&&options.estlcamInchConfirmed!==true)throw Error(localized([
   'Confirme que o Estlcam está configurado para in e in/min.','Confirm Estlcam is set to in and in/min.',
   'Confirme que Estlcam esté configurado en in e in/min.','Bestätigen Sie, dass Estlcam auf in und in/min eingestellt ist.',
   'Conferma le unità in e in/min in Estlcam.','Confirmez les unités in et in/min dans Estlcam.',
   'Подтвердите единицы in и in/min в Estlcam.','Estlcam birimlerinin in ve in/min olduğunu doğrulayın.','Potwierdź, że Estlcam jest ustawiony na in i in/min.','請確認 Estlcam 已設定為 in 與 in/min。']));
  return;
 }
 const message=['Selecione milímetros para exportar com este pós-processador e tipo de usinagem.',
  'Select millimeters to export with this post and machining mode.',
  'Seleccione milímetros para exportar con este posprocesador y tipo de mecanizado.',
  'Wählen Sie für diesen Postprozessor und diese Bearbeitungsart Millimeter aus.',
  'Seleziona i millimetri per esportare con questo post-processore e tipo di lavorazione.',
  'Sélectionnez les millimètres pour ce post-processeur et ce type d’usinage.',
  'Для этого постпроцессора и режима обработки выберите миллиметры.',
  'Bu post işlemci ve işleme türü için milimetre seçin.','Wybierz milimetry, aby eksportować tym postprocesorem i przy tym typie obróbki.','請選擇公釐，才能以此後處理器與加工模式匯出。'];
 throw Error(localized(message));
}
// The collision, lead and arc proofs are made on a 0.001 mm grid, with
// 0.000001 mm arc offsets. Encode those same certified numbers, never a
// second rounding of unquantized CAM points or rewrites of rendered NC.
// One grid step is 1/25400 inch. Quantize Z toward clearance and linear
// feed toward zero. 8 fractional digits keep the added error <0.000000254 mm.
const ncMetricNumber=v=>v.toFixed(3);
function inchGrid(v,round){
 const um=Math.round(Number(v.toFixed(3))*1000);
 if(!Number.isSafeInteger(um*1e6))throw Error('G20 · XYZ/F');
 return (round(um*1e6/254)/1e8).toFixed(8);
}
const ncMetricFormat=Object.freeze({inch:false,unit:'G21',xyz:ncMetricNumber,z:ncMetricNumber,feed:ncMetricNumber,
 offset:v=>v.toFixed(6),description:ncMetricNumber,feedDigits:3});
const ncInchFormat=Object.freeze({inch:true,unit:'G20',xyz:v=>inchGrid(v,Math.round),z:v=>inchGrid(v,Math.ceil),
 feed:v=>inchGrid(v,Math.floor),offset:v=>(Number(v.toFixed(6))/25.4).toFixed(9),
 description:v=>(v/25.4).toFixed(6),feedDigits:8});
// Digital Dream DDCS V3.1 user manual V3 pp. 73, 76, parameter #115:
// G20 changes coordinates, while linear F stays in mm/min. Do not apply
// this exception to a pure angular index or to an inverse time block.
const ncDdcsInchFormat=Object.freeze({...ncInchFormat,feed:ncMetricNumber,feedDigits:3});
export function ncOutputFormat(options={}){
 if(options.outputUnit!=='in')return ncMetricFormat;
 const ddcs31=options.postProcessor==='ddcs31'||(options.indexed===true&&options.postProcessor==='mach3'&&options.indexedPost==='ddcs31');
 return ddcs31?ncDdcsInchFormat:ncInchFormat;
}
// In the Autodesk XYZ profiles (44253), only Mach3Mill and UCCNC map
// COOLANT_MIST to an actual command. A generic CPS has no such contract.
export function cpsSupportsCoolant(profile,mode){
 const dialect=profile.cps?.dialect;
 if(mode==='off')return true;
 if(mode==='flood')return ['estlcam','grbl','mach3mill','uccnc'].includes(dialect);
 return mode==='mist'&&(dialect==='mach3mill'||dialect==='uccnc');
}
// The output dialog supplies a legacy default. An operation can explicitly
// turn it off. Declarative posts own their commands; CPS owns its output.
function declaredCoolant(templates,mode){
 const start=templates[mode]?.trim(),stop=templates.coolantOff?.trim();
 if(!start||!stop||start.toUpperCase()===stop.toUpperCase())return false;
 // Keep older general-purpose templates readable. Only offer per-operation
 // switching if neither channel contains a recognizable conflicting command.
 const words=s=>[...s.matchAll(/M\s*=?\s*\+?(\d+(?:\.\d+)?)/gi)].map(m=>Number(m[1]));
 const on=words(start),off=words(stop);
 const forbidden=new Set([0,1,2,3,4,5,6,17,19,29,30,48,49,60,98,99]);
 return !on.some(m=>forbidden.has(m)||m===9||off.includes(m))&&!off.some(m=>forbidden.has(m)||m===7||m===8);
}
export function operationCoolantModes(post){
 const profile=post.profile;
 const modes=['off'];
 for(const mode of ['flood','mist','air']){
  const supported=profile?.cps?cpsSupportsCoolant(profile,mode):
   profile?declaredCoolant(profile.templates,mode):post.coolant&&mode!=='air';
  if(supported)modes.push(mode);
 }
 return modes;
}
export function resolveOperationCoolant(post,entry,options={}){
 const profile=post.profile;
 const fallback=profile&&!profile.cps?profile.coolantMode:options.coolant;
 const mode=entry.coolant===undefined?fallback??'off':entry.coolant;
 if(profile&&!profile.cps&&entry.coolant===undefined)return profile.coolantMode;
 if(operationCoolantModes(post).includes(mode))return mode;
 const i=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(options.uiLanguage??options.language);
 const label=['Refrigeração incompatível','Unsupported coolant','Refrigeración incompatible','Kühlung nicht unterstützt',
  'Refrigerante non supportato','Arrosage non pris en charge','Неподдерживаемая СОЖ','Soğutma desteklenmiyor',
  'Nieobsługiwane chłodzenie','不支援此冷卻方式'][i<0?1:i];
 throw Error([label,post.name??profile?.name,entry.name].filter(Boolean).join(' · '));
}
export function checkCpsCoolant(profile,mode){
 const coolant=mode??'off';
 if(!cpsSupportsCoolant(profile,coolant))throw Error('Refrigeração inválida para este pós-processador.');
 return coolant;
}
// An ATC is an explicit property of this export, never inferred from a
// tool number, a project file or the presence of more than one cutter.
export function checkPostOptions(post,options,xyzProgram=false,toolCheckOnly=false){
 if(!toolCheckOnly)assertNcUnits(post,options);
 checkEstlcamOptions(post,options,xyzProgram);
 if(post.id==='masso'&&(options.manualPause===true||options.controllerTools===true&&!xyzProgram))
  throw Error('MASSO G3: use Tn M6 apenas em operações XYZ adicionadas à sequência, sem pausa manual M0.');
 if(options.controllerTools===true&&(!xyzProgram||!post.controllerTools||options.manualPause===true))
  throw Error('M6 exige operações adicionadas à sequência em uma única configuração XYZ e não pode ser combinado com a troca manual M0.');
 if(post.profile?.cps)checkCpsCoolant(post.profile,options.coolant);
 else if(options.coolant!=null&&options.coolant!=='off'&&(!post.coolant||!['mist','flood'].includes(options.coolant)))
  throw Error('Refrigeração inválida para este pós-processador.');
}
// Wrap the final stream, including native motion, so no coolant is left
// running at tool changes, setup pauses or a stopped rotary index.
export function* coolantLines(lines,mode){
 const modes=Array.isArray(mode)?mode:null;
 if(!mode||mode==='off'||modes?.every(item=>item==='off')){yield* lines;return;}
 let on=false,index=0;
 for(const line of lines){
  if(on&&line==='M5'){yield 'M9';on=false;}
  yield line;
  if(/^S\d+ M[34]$/.test(line)){
   const requested=modes?modes[index++]:mode;
   if(requested==='off')continue;
   if(!['mist','flood'].includes(requested))throw Error('Coolant · M3/M4');
   yield requested==='mist'?'M7':'M8';
   on=true;
  }
 }
 if(on||modes&&index!==modes.length)throw Error('Coolant · M5');
}
export function linuxCncBlendTolerance(p){
 const tolerance=typeof p.meshTolerance==='number'&&Number.isFinite(p.meshTolerance)&&p.meshTolerance>0?Math.min(.01,p.meshTolerance):.01;
 // Never round P upward beyond the allowed bound, or output P0 (unbounded).
 return Math.floor(tolerance*1e6+1e-10)/1e6;
}
// Resolve the controller's mode before translating its description. At an
// index, most profiles use the Mach3 writer. LinuxCNC also needs the
// operation's blend tolerance, so it uses its own XYZ writer.
export function ncMotionComment(key,options,p){
 const post=getPostProcessor(options.indexedPost??options.postProcessor);
 if(key==='helicalXY'){
  if(!helixPostEnabled(post.id)||options.linearArcs)key='linearXYZ';
 }else if(key==='arc2'||key==='arc3'){
  if(p.operation==='bore'||p.operation==='thread'||p.operation==='screwSeat')key=helixPostEnabled(post.id)&&!options.linearArcs?'helicalXY':'linearXYZ';
  else if(post.ddcs)return '';
  else if(post.id==='estlcam')key='arc2';
 }else if(post.id==='grbl')key='grbl';
 else if(post.id==='linuxcnc')key=p.pathControl==='exact'||linuxCncBlendTolerance(p)===0?'linuxExact':'linuxBlend';
 else if(post.id!=='mach3'&&post.id!=='mach4')return '';
 const tr=ncTranslator(options.language,ncControllerMessages);
 return '('+tr(key).replace(/\bMACH3\b/g,post.name.toUpperCase())+')';
}
function cleanNCComment(text){
 return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 ._\/+-]/g,' ').replace(/\s+/g,' ').trim();
}
function commentLimit(post){
 // GRBL's default 80-byte line buffer includes its terminating NUL. Keep
 // comments <=79 raw ASCII bytes, even though firmware discards comments.
 return post.id==='grbl'?77:post.ddcs||post.id==='fluidnc'?110:230;
}
export function postComment(text,post){
 return '('+cleanNCComment(text).slice(0,commentLimit(post))+')';
}
// Wrap only complete comments, never executable blocks. Keep the tail of a
// safety warning even when the translated text exceeds a controller's buffer.
export function* ncCommentLines(text,post,language){
 if(!language){yield postComment(text,post);return;}
 const limit=commentLimit(post);
 let rest=cleanNCComment(text);
 while(rest.length>limit){
  const space=rest.lastIndexOf(' ',limit),end=space>0?space:limit;
  yield '('+rest.slice(0,end)+')';
  rest=rest.slice(end).trimStart();
 }
 if(rest)yield '('+rest+')';
}
export function* ncHeaderLines(lines,post,language){
 for(const line of lines){
  if(!line)continue;
  if(language&&post.id==='mach3'&&line.startsWith('('))yield* ncCommentLines(line.slice(1,-1),post,language);
  else yield line;
 }
}
function radiusBlock(line){
 const words=/^G[23] X-?\d+\.\d{3} Y-?\d+\.\d{3} Z-?\d+\.\d{3} R(\d+\.\d{6})(?: F(\d+\.\d{3}))?$/.exec(line);
 return !!words&&Number(words[1])>0&&(words[2]===undefined||Number(words[2])>0);
}
export function postOutputLine(line,post,rotary=false,ddcsArcs=false){
 if(line.startsWith('('))return postComment(line.slice(1,-1),post);
 const axis=rotary==='B'?'B':'A';
 if((/[AB]/.test(line)&&(!rotary||!post.indexed||line.includes(axis==='A'?'B':'A')))||(line.includes('R')&&!(ddcsArcs&&post.ddcsIndexed&&radiusBlock(line)))||
    !/^(?:[GMTFSXYZABIJKPQR][-+]?\d+(?:\.\d+)?\s*)+$/.test(line)||[...line.matchAll(/[A-Z]([-+]?\d+(?:\.\d+)?)/g)].some(match=>!Number.isFinite(Number(match[1]))))throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');
 if(post.id==='grbl'&&line.length>79){
  // Whitespace is not significant in RS274. Preserve all numeric digits and
  // keep the whole motion on one block; never split axes or truncate a word.
  const compact=line.replace(/\s/g,'');
  if(compact.length>79)throw Error('GRBL: um movimento excede o limite de 79 caracteres. Revise as coordenadas e os avanços da operação.');
  return compact;
 }
 return line;
}
// Reuse the already-certified XYZ/IJK emission. Extended profiles can also
// add synchronization blocks around protected arrivals.
export function* postProcessLines(lines,post,p,language,ddcsArcs=false,lateralProof=null,format=ncMetricFormat){
 if(post.id==='masso'){yield* massoBlocks(lines,post,p,language,format);return;}
 if(post.id==='estlcam'){yield* estlcamBlocks(lines,post,p,language,lateralProof,format);return;}
 if(post.adaptMotion){yield* controllerBlocks(lines,post,false,language,undefined,post.ddcsIndexed&&ddcsArcs===true,format);return;}
 const flushAfterMotion=post.id==='grbl'&&(['dovetail','t-slot','keyhole'].includes(p.tool)||isLateralForm(p));
 for(let line of lines){
  if(line===format.unit+' G17 G90 G94 G40 G49 G80'){
   yield line;yield 'G91.1';if(post.id==='linuxcnc')yield 'G97';continue;
  }
  if(line==='G91.1')continue;
  if(line==='G54 G64'||line==='G54 G61'){
   if(post.id==='grbl')line='G54';
   else{
    const tolerance=linuxCncBlendTolerance(p);
    const value=format.inch?(Math.floor(tolerance/25.4*1e8)/1e8).toFixed(8):tolerance.toFixed(6);
    line=p.pathControl==='exact'||Number(value)===0?'G54 G61':'G54 G64 P'+value+' Q0';
   }
  }else if(line.startsWith('(')){
   yield* ncCommentLines(line.slice(1,-1),post,language);continue;
  }else if(line==='M30'&&post.id==='linuxcnc')line='M2';
  yield postOutputLine(line,post);
  // GRBL has no G61. Drain its planner before the next axis change so Z
  // cannot begin to retract while the dovetail head is leaving a slot.
  if(flushAfterMotion&&/^(?:G[01]\s*)?[XYZ]/.test(line))yield 'G4 P0.01';
 }
}

// https://www.estlcam.de/steuerung_cnc_programme_en.php
// Estlcam silently ignores unknown words and needs an explicit G on every
// motion. Both XYZ writers omit *only* repeated G1 commands. Admit just the
// known framing and vocabulary of those writers, never arbitrary NC input.
// Estlcam ignores G61 and G4. An unconditional program pause at the
// proven exit keeps the following rapid Z in a separate operator action.
// Do not infer clearance from a nominal diameter or just the last XY.
function estlcamLateralGuard(proof,invalid){
 let row=0,index=0,positioned=false,atSafeZ=false;
 return {
  motion(line){
   const path=proof.paths[row],words=Object.fromEntries([...line.matchAll(/([XYZ])(-?[\d.]+)/g)].map(m=>[m[1],Number(m[2])]));
   const {X,Y,Z}=words;
   if(line.startsWith('G0 Z')){
    if(Z!==proof.safeZ||positioned)invalid();
    atSafeZ=true;
    if(!index)return false;
    if(!path||index!==path.length||index<2||Z<=proof.work(path.at(-1))[2])invalid();
    row++;index=0;return true;
   }
   if(!path||index>=path.length)invalid();
   const [x,y,z]=proof.work(path[index]);
   if(line.startsWith('G0 X')){
    if(!atSafeZ||positioned||index||X!==x||Y!==y||Z!==undefined)invalid();
    positioned=true;return false;
   }
   if(!line.startsWith('G1 ')||Z!==z)invalid();
   if(!index){
    if(!positioned||X!==undefined||Y!==undefined||z>=proof.safeZ)invalid();
    positioned=false;atSafeZ=false;
   }else if(X!==x||Y!==y||z!==proof.work(path[0])[2])invalid();
   index++;return false;
  },
  finish(){if(positioned||index||!row||row!==proof.paths.length)invalid();}
 };
}
function* estlcamBlocks(lines,post,p,language,lateralProof,format){
 const invalid=()=>{throw Error('Estlcam: percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');};
 const exact=()=>{throw Error('Estlcam: este percurso exige parada exata. Escolha um pós-processador compatível.');};
 // The hanger's opening has no extra radial clearance. An M00 with the
 // cutter still buried cannot establish a safe spindle restart or replace
 // a guaranteed exact stop. Only accept a fully external approach and exit.
 if(p.tool==='keyhole'&&p.slotMode==='hanger')
  throw Error('Estlcam: a Keyhole para pendurar exige parada exata dentro do material. Somente o acesso lateral pela borda é compatível.');
 const lateral=isUndercutTool(p)||isLateralForm(p);
 const rough=lateralProof?.rough&&p.tool==='flat'&&p.operation==='trace';
 const guard=(lateral||rough)&&['trace','profile2d'].includes(p.operation)&&p.pathControl==='exact'&&lateralProof
  ?estlcamLateralGuard(lateralProof,invalid):null;
 if(!guard&&(p.pathControl==='exact'||lateral))exact();
 const tr=ncTranslator(language,ncControllerMessages);
 const note=tr('estlcam');
 if(format.inch)yield* ncCommentLines(tr('estlInch'),post,language);
 yield* ncCommentLines(format.inch?note.replace('MM / MM/MIN','IN / IN/MIN'):note,post,language);
 let linear=false,hasFeed=false;
 for(let line of lines){
  if(line.startsWith('(')){yield* ncCommentLines(line.slice(1,-1),post,language);continue;}
  // Absolute XYZ, incremental IJ, current work zero. Spindle start delay
  // must be configured in Estlcam. M5 and EOF terminate a standalone file.
  if(line===format.unit+' G17 G90 G94 G40 G49 G80'||line==='G91.1'||line==='G54 G64'||line==='G4 P3'||line==='M30')continue;
  if(guard&&line==='G54 G61')continue;
  if(line==='G54 G61'||line==='G61')exact();
  if(/^S[1-9]\d* M3$/.test(line)||line==='M5'){yield line;linear=false;hasFeed=false;continue;}
  if(line.startsWith('X')||line.startsWith('Z')){
   if(!linear)invalid();
   line='G1 '+line;
  }
  if(!/^G[01] (?:Z-?\d+\.\d+|X-?\d+\.\d+ Y-?\d+\.\d+(?: Z-?\d+\.\d+)?)(?: F\d+\.\d+)?$/.test(line)&&
     !/^G[23] X-?\d+\.\d+ Y-?\d+\.\d+ Z-?\d+\.\d+ I-?\d+\.\d+ J-?\d+\.\d+(?: F\d+\.\d+)?$/.test(line))invalid();
  linear=line.startsWith('G1 ');
  const feed=line.indexOf(' F');
  if(feed!==-1){
   if(line.startsWith('G0 ')||!(Number(line.slice(feed+2))>0))invalid();
   hasFeed=true;
  }
  if(!hasFeed&&!line.startsWith('G0 '))invalid();
  // Replay the flat preparatory passes as well. Only the undercut head
  // needs an operator barrier after arriving outside the material.
  if(guard?.motion(line)&&!rough){
   yield* ncCommentLines(tr('estlExit'),post,language);
   yield 'M00';
  }
  yield line;
 }
 guard?.finish();
}

// MASSO skips a whole line on unsupported words. Admit only the generated
// XYZ vocabulary. IJK is always incremental and G04 uses milliseconds.
// docs.masso.com.au/supported-g-codes (G02, G03, G04, Invalid Gcode).
function* massoBlocks(lines,post,p,language,format){
 const invalid=()=>{throw Error('MASSO G3: comando ou valor inválido. Recalcule a operação antes de exportar.');};
 const exact=()=>{throw Error('MASSO G3: este percurso exige parada exata. Escolha um pós-processador compatível.');};
 if(p.pathControl==='exact'||isLateralForm(p)||['dovetail','t-slot','keyhole'].includes(p.tool))exact();
 yield* ncCommentLines(ncTranslator(language,ncControllerMessages)('masso'),post,language);
 let plane='G17',linear=false,hasFeed=false;
 for(let line of lines){
  if(line.startsWith('(')){yield* ncCommentLines(line.slice(1,-1),post,language);continue;}
  if(line===format.unit+' G17 G90 G94 G40 G49 G80'){
   yield* [format.unit,'G17','G90','G94','G40','G80'];continue;
  }
  if(line==='G91.1')continue;
  if(line==='G54 G64'){yield 'G54';continue;}
  if(line==='G54 G61'||line==='G61')exact();
  if(line==='G4 P3'){yield 'G4 P3000';continue;}
  if(/^G04 P[1-9]\d{0,4}$/.test(line)&&Number(line.slice(5))<=60000){yield line;continue;}
  if(/^G1[789]$/.test(line)){plane=line;linear=false;yield line;continue;}
  if(/^S[1-9]\d* M3$/.test(line)||line==='M5'||line==='M30'){
   linear=hasFeed=false;yield line;continue;
  }
  if(line.startsWith('X')||line.startsWith('Z')){
   if(!linear)invalid();
   line='G1 '+line;
  }
  if(/^G[23] /.test(line)){
   const arc=/^G[23] X-?\d+\.\d+ Y-?\d+\.\d+ Z-?\d+\.\d+ ([IJK])(-?\d+\.\d+) ([IJK])(-?\d+\.\d+)(?: F\d+\.\d+)?$/.exec(line);
   if(!arc||arc[1]+arc[3]!==({G17:'IJ',G18:'KI',G19:'JK'})[plane]||!(Math.hypot(+arc[2],+arc[4])>0))invalid();
  }else if(!/^G[01] (?:Z-?\d+\.\d+|X-?\d+\.\d+ Y-?\d+\.\d+(?: Z-?\d+\.\d+)?)(?: F\d+\.\d+)?$/.test(line))invalid();
  const rapid=line.startsWith('G0 '),f=line.indexOf(' F');
  linear=line.startsWith('G1 ');
  if(f!==-1){
   if(rapid||!(Number(line.slice(f+2))>0))invalid();
   hasFeed=true;
  }
  if(!rapid&&!hasFeed)invalid();
  yield postOutputLine(line,post);
 }
}

// Keep the program frame, XYZ/A moves and tool feeds separate from the
// controller's modal setup. DDCS uses milliseconds, Mach4 and FluidNC seconds.
// DDCS V3.1 manual V3 pp. 75-79, V4.1 V1 pp. 87-89, Expert V1 pp. 133-136.
// Mach4 Mill manual pp. 25-32. FluidNC v4.1.1 GCode.cpp and mc_dwell().
function* controllerBlocks(lines,post,rotary,language,ddcsIndex,ddcsArcs=false,format=ncMetricFormat,frame,managed=false){
 const tr=ncTranslator(language,ncControllerMessages),message=key=>'('+tr(key)+')';
 const noOffset=ncTranslator(language,ncProgramMessages)('noOffset');
 const mach4=post.id==='mach4',linux=post.id==='linuxcnc',label=post.name.toUpperCase();
 const sync=post.ddcs?'G4 P1':'G4 P0';
 let inverse=false,exact=false,seenHeader=false,needFeed=false;
 const invalid=()=>{throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');};
 const indexed=rotary&&post.ddcsIndexed;
 const letter=frame?.letter??'A';
 let position=0,indexState='idle';
 if(indexed&&(!ddcsIndex||ddcsIndex.postProcessor!==post.id||!['A','B'].includes(ddcsIndex.letter)||
    !Array.isArray(ddcsIndex.angles)||!ddcsIndex.angles.length||!(ddcsIndex.safeZ>0)||!Number.isFinite(ddcsIndex.safeZ)||
    !Number.isFinite(ddcsIndex.rate)||ddcsIndex.rate<1||ddcsIndex.rate>360000||
    !Number.isInteger(ddcsIndex.stopMs)||ddcsIndex.stopMs<0||ddcsIndex.stopMs>60000||
    !Number.isInteger(ddcsIndex.settleMs)||ddcsIndex.settleMs<1||ddcsIndex.settleMs>60000))invalid();
 for(let line of lines){
  if(line.startsWith('(')){
   if(!post.supportsToolChanges&&line.startsWith('(M6 -'))continue;
   if(/^\(OFICINA CAM - /.test(line)&&!seenHeader){
    seenHeader=true;
    yield postComment('OFICINA CAM - '+label,post);
    if(rotary){
     if(indexed){
      const setup=tr('ddcsIndex',ddcsIndex.letter,ddcsIndex.rate,ddcsIndex.stopMs,ddcsIndex.settleMs);
      yield* ncCommentLines(frame?.orientation==='B'?setup.replace(/\bA\b/,'B'):setup,post,language);
      yield* ncCommentLines(tr(post.id==='ddcs41'?'ddcs41Index':'expertIndex'),post,language);
     }else yield message('absolute').replace(/\bA\b/,letter);
     if(post.id==='ddcs31')yield message('firmware');
     if(mach4)yield message('check');
    }
    if(post.ddcs)yield message(ddcsArcs?'ddcsRadius':'ddcs');
    if(!mach4&&!linux)yield message('blend');
   }
   // OP contains an operator-supplied name, never controller instructions.
   if(!line.startsWith('(OP ')){
    if(post.id==='ddcs31')line=line.replace(/\bG49\b/g,noOffset);
    line=line.replace(/\bMACH3\b/g,label);
   }
   yield* ncCommentLines(line.slice(1,-1),post,language);
   continue;
  }
  // Recognize the complete stopped index sequence, never substitute A in
  // arbitrary geometry, comments or a coordinated move. The generated
  // source always contains a plain G1 A... F...; emit the wire name here.
  if(indexed){
   if(indexState==='lift'){
    if(line!=='G0 Z'+ddcsIndex.safeZ.toFixed(3))invalid();
    yield line;yield sync;indexState='turn';continue;
   }
   if(indexState==='turn'){
    const angle=ddcsIndex.angles[position++];
    if(!Number.isFinite(angle)||Math.abs(angle)>360||
       line!=='G1 A'+angle.toFixed(3)+' F'+ddcsIndex.rate.toFixed(3))invalid();
    yield 'G1 '+ddcsIndex.letter+line.slice(4);
    yield 'G4 P'+ddcsIndex.settleMs;
    indexState='idle';continue;
   }
   if(/[AB]/.test(line))invalid();
   if(indexState==='armed'&&line==='M5'){
    yield 'M5';
    if(ddcsIndex.stopMs)yield 'G4 P'+ddcsIndex.stopMs;
    indexState='lift';continue;
   }
   indexState=line==='G54 G61'?'armed':'idle';
  }
  if(line===format.unit+' G17 G90 G94 G40 G49 G80'){
   if(inverse)invalid();
   if(post.ddcs){
    // Do not assume the extended modal set of another firmware revision.
    yield format.unit+' G17 G90';
    if(format.inch)yield message('ddcsInch');
    if(post.id==='ddcs31')yield 'G94';
    if(post.id==='ddcsexpert')yield 'G40';
    if(post.id!=='ddcs31')yield 'G49';
   }else{
    // G49 would cancel the length offset set by the controller's M6.
    yield managed?line.replace(' G49',''):line;yield 'G91.1';
    if(mach4||linux)yield 'G97';
   }
   continue;
  }
  if(line==='G91.1'||linux&&line==='G97')continue;
  // The indexed XYZ stream already contains a bounded per-operation P.
  // Indexing and coordinated G93 moves start and stop at the planned points.
  if(linux&&line.startsWith('G54 G64 ')){
   const match=(format.inch?/^G54 G64 P(0\.\d{8}) Q0$/:/^G54 G64 P(0\.\d{6}) Q0$/).exec(line);
   if(!match||!(+match[1]>0&&+match[1]*(format.inch?25.4:1)<=.01))invalid();
   yield line;continue;
  }
  if(line==='G54 G61'||line==='G54 G64'||line==='G61'||line==='G64'){
   exact=line.endsWith('G61');
   if(mach4)yield line;
   else if(linux){
    if(!exact)invalid();
    yield line.startsWith('G54 ')?'G54 G61.1':'G61.1';
   }else if(line.startsWith('G54 '))yield 'G54';
   continue;
  }
  if(line==='G93'||line==='G94'){
   if(!rotary||!post.inverseTime)invalid();
   if(inverse&&line==='G94')needFeed=true;
   inverse=line==='G93';yield line;
   continue;
  }
  if(inverse&&(!/^G1 /.test(line)||!/\bF\d+(?:\.\d+)?$/.test(line)||!(Number(line.split(' F').at(-1))>0)))invalid();
  if(!inverse&&needFeed&&/^(?:G[123] |[XYZAB])/.test(line)){
   if(!/ F\d+(?:\.\d+)?$/.test(line)||!(Number(line.split(' F').at(-1))>0))invalid();
   needFeed=false;
  }
  if(/^T/.test(line)){
   if(!rotary||!/^T\d+( M6)?$/.test(line))invalid();
   if(managed&&line.endsWith(' M6')){
    if(inverse)invalid();
    yield line;continue;
   }
   if(!post.supportsToolChanges){
    if(line.endsWith(' M6'))invalid();
    continue;
   }
   yield line;
   if(line.endsWith(' M6'))yield* ['G90 G54 G49','M0'];
   continue;
  }
  if(post.ddcs){
   if(/^G1[89]\b/.test(line)||/^G[23] /.test(line)&&!(ddcsArcs&&radiusBlock(line)))invalid();
   if(line==='G4 P3')line='G4 P3000';
   // Explicit drill dwells are already in milliseconds, even G04 P3.
   else if(/^G0?4(?!\d)/.test(line)){
    if(!/^G04 P[1-9]\d{0,4}$/.test(line)||Number(line.slice(5))>60000)invalid();
   }
  }
  if(linux&&line==='M30')line='M2';
  yield postOutputLine(line,post,rotary&&letter,ddcsArcs);
  // Neither DDCS nor FluidNC guarantees Mach-style G61. Drain the planner
  // at protected arrivals, including rotary segments timed from rest.
  // Dwell is non-interpolated. Every G93 move still carries its own F.
  if(!mach4&&!linux&&(exact||/^G0 /.test(line))&&/^(?:G[0123] |[XYZAB])/.test(line))yield sync;
 }
 if(inverse||indexed&&(indexState!=='idle'||position!==ddcsIndex.angles.length))invalid();
}

// Only for preset cutters of identical gauge length. A bare M0 avoids
// triggering T.nc, an ATC or an offset table. M5 and clearance precede it.
export function* manualPauseLines(number,language){
 yield '('+ncTranslator(language,ncProgramMessages)('pause',number)+')';
 yield 'M0';
}

function* manualRotaryBlocks(lines,language){
 const tr=ncTranslator(language,ncControllerMessages);
 for(const line of lines){
  if(line.startsWith('(M6 -'))yield '('+tr('m0')+')';
  else if(/^T\d+ M6$/.test(line))yield* manualPauseLines(line.slice(1,-3),language);
  else if(!/^T\d+$/.test(line))yield line;
 }
}

// The controller or sender owns the change, as in XYZ (toolTableLines): the
// first M6 precedes any motion, because the mounted tool is still unknown.
// The planner assumes that X/Y survive a change, so restate them at safe Z
// for coordinated programs. Indexed operations already open with their own XY.
function* managedRotaryBlocks(lines,operations,language,format){
 const tr=ncTranslator(language,ncProgramMessages);
 const header=format.unit+' G17 G90 G94 G40 G49 G80';
 const change=number=>['M5',header,'G54 G61','T'+number+' M6','M5'];
 const continuous=operations.every(({result:{p}})=>p.cylinderTrace||p.rotaryFinish);
 const at={};
 let started=false,restore=false;
 for(const line of lines){
  if(line.startsWith('(M6 -')){
   yield '('+tr('macroTools')+')';yield '('+tr('changeClear')+')';
   continue;
  }
  if(line===header&&!started){started=true;yield* change(operations[0].toolNumber);}
  if(/^T\d+ M6$/.test(line)){
   yield* change(Number(line.slice(1,-3)));
   restore=continuous;continue;
  }
  if(/^T\d+$/.test(line))continue;
  yield line;
  if(!continuous||line.startsWith('('))continue;
  if(restore&&line.startsWith('G0 Z')){
   yield 'G0 X'+at.X+' Y'+at.Y;restore=false;
  }
  for(const [,axis,value] of line.matchAll(/([XY])(-?\d+\.\d+)/g))at[axis]=value;
 }
}

// MASSO rotary axes use absolute degrees. In G93, every interpolated
// block must carry its own inverse minutes (docs.masso.com.au/supported-
// g-codes/g93-inverse-time-mode). G04 is in milliseconds. Separate index,
// approach and withdrawal events, never insert pauses along a G93 pass.
// This is not a general substitute for G61 on undercut/exact-stop paths.
function* massoRotaryBlocks(lines,post,language,proof,operations,format,frame){
 const invalid=()=>{throw Error('MASSO G3: comando ou valor inválido. Recalcule a operação antes de exportar.');};
 if(!proof||!Number.isFinite(proof.safeZ)||proof.safeZ<=0||!operations?.length)invalid();
 const {angles,rate,safeZ}=proof,indexed=!!angles;
 const cuttingZ=z=>z<Number(format.z(safeZ))&&(Number.isFinite(proof.bandMinimum)&&!indexed?
  z>=Number(format.z(proof.bandMinimum)):z>0);
 const letter=frame?.letter??'A',axial=frame?.orientation==='B'?'Y':'X';
 const tr=ncTranslator(language,ncControllerMessages),lift='G0 Z'+format.z(safeZ);
 const barrier='G4 P1';
 let inverse=false,started=false,stopped=false,atClearance=false,ended=false;
 let section=0,index=0,segments=0,armed=false,setup=false;
 yield* ncCommentLines(tr('absolute').replace(/\bA\b/,letter),post,language);
 yield* ncCommentLines(tr('blend'),post,language);
 for(const line of lines){
  if(ended)invalid();
  // Indexed cutting uses the full MASSO XYZ post, including arc, helix,
  // drill and exact-stop validation. The emitter separates it from A moves.
  if(typeof line!=='string'){
   if(!indexed||!line?.cut||!index||!atClearance||!stopped||armed||setup||
      operations[section++]?.result?.p?.rotaryAngle!==angles[index-1])invalid();
   let last='',beforeStop='';
   for(const block of line.cut){
    if(!block.startsWith('(')){
     if(/[AB]/.test(block)||/^T|^M0?6$|^G93$|^M30$/.test(block))invalid();
     beforeStop=last;last=block;
    }
    yield block;
   }
   if(last!=='M5'||beforeStop!==lift)invalid();
   continue;
  }
  if(line.startsWith('(')){
   if(line.startsWith('(M6 -'))continue;
   const text=line.startsWith('(OP ')?line:line.replace(/\bMACH3\b/g,'MASSO G3').replace(/\bG49\b/g,'');
   yield* ncCommentLines(text.slice(1,-1),post,language);
   continue;
  }
  if(/^T\d+$/.test(line)){
   if(line!=='T'+operations[0].toolNumber||started)invalid();
   started=true;continue; // active tool, no M6 in rotary mode
  }
  if(line===format.unit+' G17 G90 G94 G40 G49 G80'){
   if(inverse||setup||armed||index&&!stopped)invalid();
   setup=true;yield* [format.unit,'G17','G90','G94','G40','G80'];continue;
  }
  if(line==='G54 G61'){
   if(!setup)invalid();
   setup=false;armed=true;yield 'G54';continue;
  }
  if(setup)invalid();
  if(line==='M5'){
   if(inverse||!armed&&!atClearance)invalid();
   stopped=true;yield line;continue;
  }
  if(line==='M30'){
   if(!started||inverse||armed||!stopped||!atClearance||!index||
     (indexed?index!==angles.length||section!==operations.length:!segments))invalid();
   ended=true;yield line;continue;
  }
  if(line===lift){
   if(inverse||armed&&!stopped||indexed&&!armed)invalid();
   atClearance=true;yield line;yield barrier;continue;
  }
  if(/^G1 [AB]-?\d+\.\d+ F\d+\.\d+$/.test(line)&&line[3]===letter){
   if(inverse||!atClearance||armed&&!stopped||!armed&&indexed||!(Number(line.split(' F')[1])>0))invalid();
   if(indexed&&(index>=angles.length||line!=='G1 '+letter+angles[index].toFixed(3)+' F'+rate.toFixed(3)))invalid();
   if(!indexed&&!index&&!line.startsWith('G1 '+letter+'0.00000 '))invalid();
   index++;armed=false;yield postOutputLine(line,post,letter);yield barrier;continue;
  }
  if(indexed)invalid();
  if(line==='G0 X'+format.xyz(0)+' Y'+format.xyz(0)||
     line[3]===axial&&(format.inch?/^G0 [XY]-?\d+\.\d{8}$/:/^G0 [XY]-?\d+\.\d{3}$/).test(line)){
   if(inverse||!atClearance)invalid();
   yield postOutputLine(line,post,true);yield barrier;continue;
  }
  if(armed)invalid();
  if(line==='G93'){
   if(inverse||atClearance||stopped)invalid();
   inverse=true;yield line;continue;
  }
  if(line==='G94'){
   yield line;if(inverse)yield barrier;
   inverse=false;continue;
  }
  if(inverse){
   const motion=format.inch?/^G1 [XY]-?\d+\.\d{8}(?: Z-?\d+\.\d{8})? [AB]-?\d+\.\d{5} F\d+\.\d{6}$/:/^G1 [XY]-?\d+\.\d{3}(?: Z-?\d+\.\d{3})? [AB]-?\d+\.\d{5} F\d+\.\d{6}$/;
   const word=line.match(/ Z(-?[\d.]+)/);
   if(!motion.test(line)||word&&!cuttingZ(Number(word[1]))||line[3]!==axial||!line.includes(' '+letter)||
      !(Number(line.split(' F')[1])>0))invalid();
   segments++;yield postOutputLine(line,post,letter);continue;
  }
  if(/^S[1-9]\d* M3$/.test(line)&&atClearance){stopped=false;yield line;continue;}
  if(line==='G4 P3'&&!stopped){yield 'G4 P3000';continue;}
  if((format.inch?/^G1 Z-?\d+\.\d{8} F\d+\.\d{8}$/:/^G1 Z-?\d+\.\d{3} F\d+\.\d{3}$/).test(line)&&atClearance&&!stopped){
   const [z,f]=line.slice(4).split(' F').map(Number);
   if(!(cuttingZ(z)&&f>0))invalid();
   atClearance=false;yield postOutputLine(line,post,true);yield barrier;continue;
  }
  invalid();
 }
 if(!ended)invalid();
}

// The lazy rotary planners own motion, clearance and collision checks.
// Multi-tool simulation remains available even for a single-tool post.
// Validate every selected operation and every block before emitting a byte.
export function* postRotaryLines(emit,post,operations,engine,options={}){
 assertNcUnits(post,options,true);
 requirePlannedRetract(options);
 const frame=options.rotaryFrame;
 if(frame&&(!['A','B'].includes(frame.letter)||!['A','B'].includes(frame.orientation)||
    post.ddcsIndexed&&frame.letter!==options.ddcsIndex?.letter))throw Error('Invalid rotary frame');
 // DDCS 3.1's verified dialect only addresses the fourth channel as A.
 // Never silently redirect a B command even when Y travel is available.
 if(post.id==='ddcs31'&&frame?.letter==='B'){
  const index=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(options.uiLanguage??frame.language??options.language);
  throw Error('DDCS 3.1 · '+[
   'Saída B não verificada. Se a máquina usa A, selecione A como letra de saída.',
   'B output is unverified. If the machine uses A, select A as the output letter.',
   'Salida B sin verificar. Si la máquina usa A, seleccione A como letra de salida.',
   'Ausgabe B ungeprüft. Falls die Maschine A verwendet, wählen Sie A als Ausgabebuchstaben.',
   'Uscita B non verificata. Se la macchina usa A, seleziona A come lettera di uscita.',
   'Sortie B non vérifiée. Si la machine utilise A, choisissez A comme lettre de sortie.',
   'Вывод B не проверен. Если станок использует A, выберите букву A для вывода.',
   'B çıkışı doğrulanmadı. Makine A kullanıyorsa çıkış harfi olarak A seçin.','Wyjście B niezweryfikowane. Jeśli maszyna używa A, wybierz A jako literę wyjściową.','B 軸輸出未經驗證。若機台使用 A 軸，請選擇 A 作為輸出軸代號。'
  ][index<0?1:index]);
 }
 if(!post.indexed)throw Error('Use a exportação indexada 3+1 para operações com eixo A.');
 checkPostOptions(post,options,post.rotaryTools===true);
 const modes=operations.map(entry=>resolveOperationCoolant(post,entry,options));
 const manual=post.manualPause&&options.manualPause===true,managed=options.controllerTools===true;
 if(post.id==='mach4')engine.validateMach4Tools(operations);
 else if(post.id!=='mach3'||manual)engine.validateControllerProgram({operations},post,manual,managed);
 const format=ncOutputFormat({...options,postProcessor:post.id});
 const {language,outputUnit}=options,context={language,outputUnit,format,ncTranslator,ncOperationName,ncToolName,ddcsArcs:post.ddcsIndexed&&options.ddcsArcs===true};
 function blocks(){
  const source=manual?manualRotaryBlocks(emit(context),language):managed?managedRotaryBlocks(emit(context),operations,language,format):emit(context);
  if(post.id==='masso')return coolantLines(massoRotaryBlocks(source,post,language,options.massoMotion,operations,format,frame),modes);
  return post.id==='mach3'?source:coolantLines(controllerBlocks(source,post,true,language,options.ddcsIndex,context.ddcsArcs,format,frame,managed),modes);
 }
 for(const line of blocks()){/* preflight */}
 yield* blocks();
}
