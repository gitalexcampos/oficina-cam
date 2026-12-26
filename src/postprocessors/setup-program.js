import {customProgramLines,cpsJobLines} from './custom-program.js';
import {extraPositioning} from './safe-retract.js';
import {programDwellUnit,programGcodeLines,requiresToolChange,validateControllerProgram,massoToolChange} from './program.js';
import {getPostProcessor,ncCommentLines,checkPostOptions,ncOutputFormat} from './post-processors.js';
import {ncTranslator} from './nc-language.js';
import {ncProgramMessages} from './nc-program-messages.js';

// Match the other ASCII NC catalogs (English NC comments for Russian and Turkish UIs).
const setupNcMessages={
 massoChange:['T{0} M6 - CONFERIR FOLGA DA TROCA E DA MEDICAO ANTES DE RETOMAR','T{0} M6 - CHECK TOOL CHANGER AND SETTER CLEARANCE BEFORE RESUMING','T{0} M6 - COMPROBAR ESPACIO PARA CAMBIO Y MEDICION ANTES DE REANUDAR','T{0} M6 - FREIRAUM FUER WECHSLER UND MESSTASTER VOR FORTSETZUNG PRUEFEN','T{0} M6 - VERIFICARE SPAZIO PER CAMBIO E MISURA PRIMA DI RIPRENDERE','T{0} M6 - VERIFIER LE DEGAGEMENT POUR LE CHANGEMENT ET LA MESURE AVANT REPRISE'],
 massoCheck:['CONFERIR T{0} E COMPENSACAO DE COMPRIMENTO EM {1} ANTES DE RETOMAR','VERIFY T{0} AND TOOL LENGTH IN {1} BEFORE RESUMING','COMPROBAR T{0} Y COMPENSACION DE LONGITUD EN {1} ANTES DE REANUDAR','T{0} UND LAENGENKORREKTUR IN {1} VOR FORTSETZUNG PRUEFEN','VERIFICARE T{0} E OFFSET LUNGHEZZA IN {1} PRIMA DI RIPRENDERE','VERIFIER T{0} ET CORRECTION DE LONGUEUR EN {1} AVANT REPRISE'],
 setup:['CONFIGURACAO','SETUP','CONFIGURACION','AUFSPANNUNG','PIAZZAMENTO','MONTAGE'],
 stop:['M5 / M0 ENTRE CONFIGURACOES - CONFERIR OS ZEROS NA MAQUINA','M5 / M0 BETWEEN SETUPS - CHECK WORK OFFSETS ON THE MACHINE','M5 / M0 ENTRE CONFIGURACIONES - VERIFICAR LOS CEROS EN LA MAQUINA','M5 / M0 ZWISCHEN AUFSPANNUNGEN - NULLPUNKTE AN DER MASCHINE PRUEFEN','M5 / M0 TRA PIAZZAMENTI - VERIFICARE GLI ZERI IN MACCHINA','M5 / M0 ENTRE MONTAGES - VERIFIER LES ORIGINES SUR LA MACHINE'],
 position:['CONFERIR CAMINHO XY LIVRE - REPOSICIONAR APENAS SE SEGURO E PERMITIDO','CHECK THE XY ROUTE IS CLEAR - REPOSITION ONLY IF SAFE AND PERMITTED','COMPROBAR EL PASO LIBRE EN XY - REPOSICIONAR SOLO SI ES SEGURO Y SE PERMITE','FREIEN XY-FAHRWEG PRUEFEN - NUR WENN SICHER UND ERLAUBT POSITIONIEREN','VERIFICARE LA VIA XY LIBERA - RIPOSIZIONARE SOLO SE SICURO E CONSENTITO','VERIFIER LE TRAJET XY LIBRE - REPOSITIONNER SEULEMENT SI SUR ET AUTORISE'],
 macro:['CONFERIR A FOLGA DE TODO O MOVIMENTO DA MACRO M6 ANTES DE RETOMAR','CHECK CLEARANCE FOR THE ENTIRE M6 MACRO BEFORE RESUMING','COMPROBAR TODO EL RECORRIDO DE LA MACRO M6 ANTES DE REANUDAR','VOR FORTSETZUNG DEN GESAMTEN FAHRWEG DES M6-MAKROS PRUEFEN','VERIFICARE TUTTO IL PERCORSO DELLA MACRO M6 PRIMA DI RIPRENDERE','VERIFIER TOUT LE TRAJET DE LA MACRO M6 AVANT DE REPRENDRE'],
 safe:['NAO RETOMAR SEM CONFIRMAR Z SEGURO EM {0} / Z{1} MM','DO NOT RESUME WITHOUT CHECKING SAFE Z IN {0} / Z{1} MM','NO REANUDAR SIN CONFIRMAR Z SEGURA EN {0} / Z{1} MM','NUR NACH PRUEFUNG DER SICHEREN Z-HOEHE IN {0} FORTSETZEN / Z{1} MM','NON RIPRENDERE SENZA VERIFICARE Z SICURA IN {0} / Z{1} MM','NE PAS REPRENDRE SANS VERIFIER LA HAUTEUR Z SURE EN {0} / Z{1} MM'],
 separate:['SE NAO FOR SEGURO REPOSICIONAR EM M0 USAR ARQUIVOS SEPARADOS','IF SAFE REPOSITIONING AT M0 IS NOT POSSIBLE USE SEPARATE FILES','SI NO SE PUEDE REPOSICIONAR CON SEGURIDAD EN M0 USAR ARCHIVOS SEPARADOS','WENN POSITIONIEREN BEI M0 UNSICHER IST GETRENNTE DATEIEN VERWENDEN','SE IL RIPOSIZIONAMENTO IN M0 NON E SICURO USARE FILE SEPARATI','SI LE REPOSITIONNEMENT EN M0 EST DANGEREUX UTILISER DES FICHIERS SEPARES']
};
const setupErrors={
 offset:['Use uma origem de G54 a G59.','Choose a work offset from G54 to G59.','Use un origen de G54 a G59.','Werkstücknullpunkt G54 bis G59 wählen.','Scegliere un’origine da G54 a G59.','Choisissez une origine de G54 à G59.','Выберите рабочую систему координат от G54 до G59.','G54 ile G59 arasında bir iş parçası sıfırı seçin.','Użyj bazy od G54 do G59.'],
 program:['Calcule as operações de todas as configurações antes de exportar.','Calculate the operations in every setup before exporting.','Calcule las operaciones de todas las configuraciones antes de exportar.','Vor dem Export alle Bearbeitungen in allen Aufspannungen berechnen.','Calcolare le operazioni di tutti i piazzamenti prima di esportare.','Calculez les opérations de tous les montages avant l’exportation.','Перед экспортом рассчитайте операции во всех установах.','Dışa aktarmadan önce tüm kurulumlardaki operasyonları hesaplayın.','Przed eksportem oblicz operacje wszystkich konfiguracji.'],
 post:['Use o mesmo pós-processador em todas as configurações.','Use one post-processor for all setups.','Use el mismo posprocesador en todas las configuraciones.','Für alle Aufspannungen denselben Postprozessor verwenden.','Usare lo stesso post-processor per tutti i piazzamenti.','Utilisez le même post-processeur pour tous les montages.','Для всех установов нужен один постпроцессор.','Tüm kurulumlar için aynı post işlemciyi kullanın.','Użyj tego samego postprocesora we wszystkich konfiguracjach.'],
 limit:['O programa conjunto excede 20 operações ou 2 milhões de pontos sujeitos ao limite.','The combined program exceeds 20 operations or 2 million counted points.','El programa conjunto supera 20 operaciones o 2 millones de puntos computables.','Das gemeinsame Programm überschreitet 20 Bearbeitungen oder 2 Millionen gezählte Punkte.','Il programma combinato supera 20 operazioni o 2 milioni di punti conteggiati.','Le programme commun dépasse 20 opérations ou 2 millions de points comptabilisés.','Общая программа превышает 20 операций или 2 миллиона учитываемых точек.','Birleşik program 20 operasyon veya hesaba katılan 2 milyon nokta sınırını aşıyor.','Wspólny program przekracza 20 operacji lub 2 miliony punktów objętych limitem.'],
 safe:['Não foi possível confirmar a retração segura. Exporte arquivos separados.','Safe retraction could not be verified. Export separate files.','No se pudo comprobar la retirada segura. Exporte archivos separados.','Sicherer Rückzug nicht bestätigt. Getrennte Dateien exportieren.','Retrazione sicura non verificata. Esportare file separati.','Retrait sûr non confirmé. Exportez des fichiers séparés.','Безопасный отвод не подтверждён. Экспортируйте отдельные файлы.','Güvenli geri çekilme doğrulanamadı. Dosyaları ayrı ayrı dışa aktarın.','Nie udało się potwierdzić bezpiecznego wycofania. Wyeksportuj osobne pliki.']
};
function setupError(key,language='pt'){
 return Error(setupErrors[key][['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(language)]??setupErrors[key][1]);
}
function checkOffset(offset,language,postProcessor){
 if(typeof offset==='string'&&/^G59\.[123]$/.test(offset)){
  if(!getPostProcessor(postProcessor).extendedOffsets)throw Error('Esta origem exige LinuxCNC ou FluidNC compatível. Escolha uma origem de G54 a G59 para os demais pós-processadores.');
  return offset;
 }
 if(typeof offset!=='string'||!/^G5[4-9]$/.test(offset))throw setupError('offset',language);
 return offset;
}
// Apply the WCS after dialect conversion, which recognizes literal G54 blocks.
// Operation names may wrap onto further comment lines on short-buffer posts.
export function* setupOffsetLines(lines,workOffset='G54',language,postProcessor){
 if(typeof postProcessor==='string'&&postProcessor.startsWith('custom-'))throw Error('OFPOST · set workOffset before rendering');
 checkOffset(workOffset,language,postProcessor);
 if(workOffset==='G54'){yield* lines;return;}
 const operationLabel=new RegExp('^\\((?:'+ncProgramMessages.operation.join('|')+') \\d+[: )]');
 const toolLabel=new RegExp('^\\((?:'+ncProgramMessages.tool.join('|')+') T\\d+\\b');
 let name=false;
 for(const line of lines){
  if(line.startsWith('(')){
   if(operationLabel.test(line)||line.startsWith('(OP '))name=true;
   else if(toolLabel.test(line))name=false;
   if(name){yield line;continue;}
  }else name=false;
  yield line.includes('G54')?line.replace(/\bG54\b/g,workOffset):line;
 }
}

function setupCheck(jobs,post,manual,language,managed,estlcamChange){
 if(!Array.isArray(jobs)||!jobs.length)throw setupError('program',language);
 if(post.singleSetup&&jobs.length>1)throw Error('Estlcam: exporte uma configuração por arquivo e ajuste o zero manualmente no controlador.');
 const operations=[];
 let points=0;
 for(const job of jobs){
  const entries=job?.program?.operations;
  if(!Array.isArray(entries)||!entries.length)throw setupError('program',language);
  checkOffset(job.workOffset,language,post.id);
  if(job.postProcessor!=null&&job.postProcessor!==post.id)throw setupError('post',language);
  // Apply createProgram's expanded operation and point budgets to one file.
  if(operations.length+entries.length>20)throw setupError('limit',language);
  for(const entry of entries){
   const r=entry?.result;
   if(!r?.paths?.length||!r.p||entry.needsAreaReview)throw setupError('program',language);
   if(!(r.p.safe>r.p.top)||!Number.isFinite(r.p.safe))throw setupError('safe',language);
   if(!['adaptive3d','parallel'].includes(r.p.operation))for(const row of r.paths){
    points+=row.length;
    if(points>2000000)throw setupError('limit',language);
   }
   operations.push(entry);
  }
 }
 // A boundary does not override the controller's tool-change restrictions.
 if(!post.custom&&(post.id!=='mach3'||manual))validateControllerProgram({operations},post,manual,managed,estlcamChange);
}

function* setupChange(previous,first,wcs,safe,post,manual,language,format){
 const text=ncTranslator(language,setupNcMessages),tr=ncTranslator(language,ncProgramMessages);
 const note=message=>ncCommentLines(message,post,language||'pt');
 const n=first.toolNumber,select='G90 '+wcs+(post.id==='ddcs31'||post.id==='masso'?'':' G49');
 // The old setup has already retracted and emitted M5. Do not add a G53
 // move, an XY transfer or a Z move based on the other fixture's clearance.
 yield select;
 if(requiresToolChange(previous,first)){
  if(post.id==='masso'){
   // Preflight has authorized M6 across this boundary. Verify the changer
   // route before starting it and the new length before any axis command.
   yield* note(text('massoChange',n));
   yield* note(text('separate'));
   yield 'M0';
   yield* massoToolChange(n,wcs,format);
   yield select;
  }else if(manual)yield* note(tr('manual')+' / T'+n);
  else{
   if(n===previous.toolNumber)yield* note(tr('same',n));
   yield* note(tr('change',n).replace(/\bG54\b/g,wcs));
   // No user-configurable tool change until the operator has confirmed
   // clearance. A second stop after M6 is needed to verify the new tip.
   yield* note(text('macro'));
   yield* note(text('separate'));
   yield 'M0';
   yield 'T'+n+' M6';
   // The tool-change macro can modify modal state or restart the spindle.
   yield 'M5';
   yield select;
  }
 }
 yield* note(post.id==='masso'?text('massoCheck',n,wcs):tr('confirm',n).replace(/\bG54\b/g,wcs));
 yield* note(text('position'));
 const clearance=text('safe',wcs,safe);
 yield* note(format.inch?clearance.replace(/\bMM\b/g,'IN'):clearance);
 yield* note(text('separate'));
 yield 'M0';
}

// Keep each post's complete motion stream and internal tool changes. Strip
// only its standalone program framing and the initial T on resumed sections.
function* setupSections(jobs,options,post,manual){
 const format=ncOutputFormat(options);
 const {language}=options,text=ncTranslator(language,setupNcMessages),tr=ncTranslator(language,ncProgramMessages);
 const note=message=>ncCommentLines(message,post,language||'pt');
 const end=post.id==='linuxcnc'?'M2':'M30';
 yield* note('OFICINA CAM - '+post.name+' - '+tr('full'));
 yield* note(text('stop'));
 yield* note(text('separate'));
 let previous=null;
 for(const [index,{program,workOffset:wcs,name}] of jobs.entries()){
  const first=program.operations[0],n=first.toolNumber;
  const z=program.p.safe-program.origin.position[2],safe=format.z(z);
  yield* note(text('setup')+' '+(index+1)+' / '+wcs+' / '+String(name??'').slice(0,80));
  if(!(Number(z.toFixed(3))+program.origin.position[2]>program.p.top))throw setupError('safe',options.uiLanguage??language);
  const omit=new Set(['('+tr('stock')+')']);
  if(previous&&post.supportsToolChanges&&!manual){
   omit.add('('+tr('first',n)+')');
   omit.add('('+tr('select',n,post.name.toUpperCase())+')');
   omit.add('T'+n);
  }
  // For a managed MASSO file the boundary handles the incoming tool
  // exactly once (or keeps the same tool). Consume only its verified
  // standalone preamble, never an internal change or a motion.
  const initial=previous&&post.id==='masso'&&options.controllerTools===true?massoToolChange(n,'G54',format):[];
  function* section(){
   let prefix=0;
   let header=true,ended=false,stopped=false,lastMotion='',started=false;
   for(const line of programGcodeLines(program,options)){
    if(header&&line.startsWith('(OFICINA CAM - ')){header=false;continue;}
    if(omit.has(line))continue;
    if(ended)throw setupError('safe',options.uiLanguage??language);
    if(line===end){ended=true;continue;}
    if(!line.startsWith('(')){
     if(prefix<initial.length){
      if(line!==initial[prefix++])throw setupError('safe',options.uiLanguage??language);
      continue;
     }
     stopped=line==='M5';
     if(/^(?:G[0123] |[XYZ])/.test(line)){
      if(!started&&line!=='G0 Z'+safe)throw setupError('safe',options.uiLanguage??language);
      lastMotion=line;started=true;
     }
    }
    yield line;
   }
   if(prefix!==initial.length||!ended||!stopped||lastMotion!=='G0 Z'+safe)throw setupError('safe',options.uiLanguage??language);
  }
  // Put the incoming cutter's dimensions before any required operator action.
  let pending=!!previous;
  for(const line of setupOffsetLines(section(),wcs,language,post.id)){
   if(pending&&!line.startsWith('(')){
    yield* setupChange(previous,first,wcs,safe,post,manual,language,format);
    pending=false;
   }
   yield line;
  }
  previous=program.operations.at(-1);
 }
 yield end;
}

export async function cpsSetupLines(jobs,options={}){
 const post=getPostProcessor(options.postProcessor);
 if(!post.profile?.cps)throw Error('CPS · profile');
 checkPostOptions(post,options,jobs?.length===1);
 setupCheck(jobs,post,false,options.uiLanguage??options.language,options.controllerTools===true,options.estlcamChange);
 return cpsJobLines(jobs,post.profile,options);
}
export function* setupProgramLines(jobs,options={}){
 const post=getPostProcessor(options.postProcessor),manual=!!post.manualPause&&options.manualPause===true;
 checkPostOptions(post,options,post.id==='masso'||jobs?.length===1);
 setupCheck(jobs,post,manual,options.uiLanguage??options.language,options.controllerTools===true,options.estlcamChange);
 if(post.custom){yield* customProgramLines(jobs,post.profile,{...options,single:false});return;}
 if(extraPositioning(options)){
  if(jobs.length!==1||jobs[0].workOffset!=='G54')throw setupError('safe',options.uiLanguage??options.language);
  // A single setup can keep its own file envelope. A combined file must
  // never reuse one tool or origin's machine reference for another.
  yield* programGcodeLines(jobs[0].program,{...options,workOffset:jobs[0].workOffset});
  return;
 }
 if(post.id==='mach3')options={...options,setupDrillDwellUnit:programDwellUnit(jobs.flatMap(j=>j.program.operations))};
 // Estlcam uses the operator's current zero. Keep the setup's WCS label
 // in comments, without adding a frame change, a setup pause or M30.
 if(post.singleSetup){
  yield* setupOffsetLines(programGcodeLines(jobs[0].program,options),jobs[0].workOffset,options.language);
  return;
 }
 // Preflight to the last retract even for a truncated preview, without
 // buffering millions of points or emitting a partially validated file.
 for(const line of setupSections(jobs,options,post,manual)){/* Preflight. */}
 yield* setupSections(jobs,options,post,manual);
}
