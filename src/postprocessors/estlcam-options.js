import {ncTranslator} from './nc-language.js';

// Estlcam motion is already validated by the XYZ writer and the lateral
// guard. These export-only options may add machine states, never rewrite XYZ.
// https://www.estlcam.de/steuerung_cnc_programme_en.php
const messages={
 tools:['ESTLCAM M6 - VERIFICAR TROCA E ZERO DA PONTA','ESTLCAM M6 - CHECK TOOL CHANGE AND TIP ZERO','ESTLCAM M6 - COMPROBAR CAMBIO Y CERO DE LA PUNTA','ESTLCAM M6 - WECHSEL UND WERKZEUGNULLPUNKT PRUEFEN','ESTLCAM M6 - VERIFICARE CAMBIO E ZERO PUNTA','ESTLCAM M6 - VERIFIER LE CHANGEMENT ET LE ZERO DE POINTE'],
 confirm:['CONFIRME T{0}, ZERO DA PONTA E RETORNO LIVRE ANTES DE RETOMAR','VERIFY T{0}, TIP ZERO AND CLEAR RETURN BEFORE RESUMING','CONFIRME T{0}, CERO DE PUNTA Y RETORNO LIBRE ANTES DE CONTINUAR','T{0}, WERKZEUGNULLPUNKT UND FREIEN RUECKWEG VOR FORTSETZUNG PRUEFEN','VERIFICARE T{0}, ZERO PUNTA E RITORNO LIBERO PRIMA DI RIPRENDERE','VERIFIER T{0}, LE ZERO DE POINTE ET LE RETOUR LIBRE AVANT DE REPRENDRE'],
 rpm:['AJUSTE A ROTACAO PARA {0} RPM ANTES DE RETOMAR','SET {0} RPM BEFORE RESUMING','AJUSTE A {0} RPM ANTES DE CONTINUAR','VOR FORTSETZUNG {0} RPM EINSTELLEN','IMPOSTARE {0} RPM PRIMA DI RIPRENDERE','REGLER A {0} RPM AVANT DE REPRENDRE']
};
export function estlcamToolNote(language){return ncTranslator(language,messages)('tools');}
export function estlcamM6(options){return options.estlcamChange==='legacy'||options.estlcamChange==='v12';}
export function checkEstlcamOptions(post,options,xyzProgram){
 const {estlcamChange:change='off',estlcamOutput:output='off',estlcamRpmPause:rpm=false}=options;
 if(change==='off'&&output==='off'&&rpm===false)return;
 if(post.id!=='estlcam'||!['off','legacy','v12'].includes(change)||!['off','1','2','both'].includes(output)||
    typeof rpm!=='boolean'||options.controllerTools||options.manualPause||options.indexed)
  throw Error('Opções de exportação do Estlcam incompatíveis.');
 if(change!=='off'&&!xyzProgram)throw Error('Estlcam M6 exige uma sequência XYZ com números de ferramenta.');
}

// Run during preflight AND streaming. An M6 can reposition the machine and
// measure the tool. Never command Z using the length of an unknown tool.
// Each previous operation must have finished at its verified retract and M5.
export function* estlcamEquipment(lines,options,safeZ,changeTool=null,previousRpm=null){
 const {estlcamOutput:output='off',estlcamRpmPause:notify=false}=options;
 if(!estlcamM6(options)&&output==='off'&&!notify){yield* lines;return;}
 const tr=ncTranslator(options.language,messages);
 const invalid=()=>{throw Error('Estlcam: percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');};
 const on=[],off=[];
 if(output==='1'||output==='both'){on.push('M8');off.push('M9');}
 if(output==='2'||output==='both'){on.push('M10');off.push('M11');}
 let initialized=false,running=false,retracted=false,stopped=false;
 const safe=line=>/^G0 Z-?\d+\.\d+$/.test(line)&&Number(line.slice(4))===safeZ;
 for(const line of lines){
  if(line.startsWith('(')){yield line;continue;}
  if(stopped)invalid();
  if(!initialized){
   if(!safe(line))invalid();
   if(changeTool!==null){
    if(!estlcamM6(options)||!Number.isInteger(changeTool)||changeTool<1||changeTool>999)invalid();
    yield* off;
    yield 'M5';
    yield options.estlcamChange==='v12'?'M6 T'+changeTool:'M6 (T'+changeTool+')';
    yield 'M5';
    yield '('+tr('confirm',changeTool)+')';
    yield 'M00';
   }
   initialized=true;
  }
  if(/^S\d+ M3$/.test(line)){
   if(!retracted||running)invalid();
   const rpm=Number(line.slice(1,-3));
   if(notify&&rpm!==previousRpm){
    // No previous operation or M6 has stopped a possibly running spindle.
    if(previousRpm===null&&changeTool===null)yield 'M5';
    yield '('+tr('rpm',rpm)+')';
    yield 'M00';
   }
   yield line;
   yield* on;
   running=true;
   continue;
  }
  if(line==='M5'){
   if(!running||!retracted)invalid();
   yield* off;
   stopped=true;
  }else if(line.startsWith('G')){
   retracted=safe(line);
   if(!running&&!retracted)invalid();
  }
  // In particular, preserve every M00 certified by the undercut guard.
  yield line;
 }
 if(!stopped)invalid();
}
