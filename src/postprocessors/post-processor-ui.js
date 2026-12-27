import {refreshCustomPosts} from './custom-ui.js';
import {getPostProcessor,postProcessors,cpsSupportsCoolant} from './post-processors.js';

const mach3PauseNote='Desmarcada, a troca usa Tn M6. Marcada, o programa retrai, desliga o spindle e pausa em M0, sem chamar a macro M6. Use pontas pré-ajustadas à mesma altura. Confira a parada do spindle e preserve XYZ/A e G54 até retomar.';
const indexedDdcsNote='3 eixos e 3+1 indexado. Sem G93 simultâneo. A suavização depende do firmware. Zere a ponta no G54 sem compensação ativa.';
export const postProcessorNotes=Object.freeze({
 mach3:'G64 · velocidade contínua. Avanços em mm/min. Coordenadas da ponta, sem compensação G43.',
 mach4:'G97 · rotação em rpm. Configure e teste a macro M6 para as trocas. Zere a ponta no G54 antes de iniciar e após cada troca.',
 fluidnc:'A suavização depende do firmware. Para G93 simultâneo, configure A em graus sem retorno automático a 0° após cada volta. Zere a ponta no G54.',
 ddcs31:'G93 simultâneo exige firmware 2019-05-27-111 ou mais recente. A suavização depende do firmware. Zere a ponta no G54 sem compensação ativa.',
 ddcs41:indexedDdcsNote,
 ddcsexpert:indexedDdcsNote,
 estlcam:'Estlcam XYZ · Uma configuração por arquivo. Confira mm, mm/min, zero da ponta e atraso de partida do spindle no controlador.',
 masso:'MASSO G3 · XYZ e eixo A em graus. Uma ferramenta por arquivo por padrão. Confira a origem e a ferramenta ativa. Sem parada exata.',
 grbl:'GRBL 1.1 · avanços em mm/min, centros de arco incrementais. Sem M6 e sem G64. Monte a fresa e zere a ponta no G54 antes de iniciar.',
 linuxcnc:'LinuxCNC · G64 P até 0,01 mm e Q0 em XYZ contínuo. A simulação não reproduz a suavização. Sem M6, zere a ponta com G49. Para 3+1 ou G93 simultâneo, use A em graus, WRAPPED_ROTARY=0 e eixo sem trava de indexação.'
});

// This is a temporary choice for preview/download, independent of the
// project's post, saved UI language and manual tool-change settings.
export function renderPostLanguageUI(document,language){
 const toggle=document.getElementById('post-english');
 const fallback=language==='ru'||language==='tr'||language==='pl';
 document.getElementById('post-english-field').hidden=language==='en';
 toggle.checked=fallback;
 toggle.disabled=fallback;
 document.getElementById('post-english-note').hidden=!fallback;
}

// A program that rotates A may never inherit T/M6 or canned drilling
// from the last XYZ job. Changing back requires another explicit opt-in.
export function renderMassoMotionUI(document,rotary){
 const info=document.getElementById('post-masso-rotary-note');
 if(info)info.hidden=!rotary;
 for(const id of ['post-masso-cycles','post-controller-tools']){
  const input=document.getElementById(id),group=document.getElementById(id+'-field');
  if(group)group.hidden=rotary;
  if(input){
   input.disabled=rotary;
   if(rotary)input.checked=false;
  }
 }
 const note=document.getElementById('post-controller-tools-note');
 if(rotary&&note)note.hidden=true;
}
export function renderPostProcessorUI(document,id){
 const post=getPostProcessor(id),set=(key,text)=>{const node=document.getElementById(key);if(node)node.textContent=text;};
 const selector=document.getElementById('post-processor');
 if(selector){
  if(selector.options?.length===0)for(const profile of postProcessors){
   const option=document.createElement('option');option.value=profile.id;option.textContent=profile.name;selector.append(option);
  }
  refreshCustomPosts(document,post);
  selector.value=post.id;
 }
 set('post-processor-title',post.name+' · .'+post.extension);
 set('post-processor-modes',post.custom?['v'+post.profile.version,post.profile.xyz?'XYZ':'',post.indexed?'3+1':'',post.inverseTime?'G93':'','mm'].filter(Boolean).join(' · '):post.id==='masso'?'G21 · G90 · G54 · G94 / G93':post.id==='estlcam'?'XYZ · G0 · G1 · G2 · G3':post.ddcs&&!post.inverseTime?'G21 · G90 · G54':'G21 · G90 · G94 · G54');
 set('post-processor-note',post.custom?'':postProcessorNotes[post.id]);
 const rotaryNote=document.getElementById('post-masso-rotary-note');
 if(rotaryNote)rotaryNote.hidden=true;
 const exitNote=document.getElementById('estlcam-exit-note');
 const estlcam=post.id==='estlcam';
 if(exitNote)exitNote.hidden=!estlcam;
 const estlGroup=document.getElementById('post-estlcam-field');
 if(estlGroup)estlGroup.hidden=!estlcam;
 for(const id of ['post-estlcam-change','post-estlcam-output']){
  const input=document.getElementById(id),note=document.getElementById(id+'-note');
  if(note)note.hidden=true;
  if(input){
   input.disabled=!estlcam;
   input.value='off';
   input.onchange=()=>{if(note)note.hidden=input.value==='off';};
  }
 }
 const inchConfirm=document.getElementById('estlcam-inch-confirm');
 if(inchConfirm)inchConfirm.checked=false;
 const rpm=document.getElementById('post-estlcam-rpm');
 if(rpm){rpm.checked=false;rpm.disabled=!estlcam;}
 set('view-post-processor',post.name);set('tree-post-processor',post.name);
 const manual=document.getElementById('mach3-tool-change-note');if(manual)manual.hidden=post.id!=='mach3';
 const canPause=post.manualPause===true;
 const separate=document.getElementById('post-separate-tools');
 if(separate)separate.checked=false;
 set('post-manual-pause-note',post.id==='mach3'?mach3PauseNote:'O padrão é uma fresa por arquivo. Esta opção desliga o spindle e pausa em M0 para a troca, sem M6 ou ATC. Use apenas pontas pré-ajustadas à mesma altura. Teste antes no controlador se a pausa e a retomada mantêm XYZ/A e G54 sem religar o spindle antes de M3.');
 const single=document.getElementById('post-tool-change-note');if(single)single.hidden=post.supportsToolChanges||canPause||estlcam;
 const pauseGroup=document.getElementById('post-manual-pause-field');if(pauseGroup)pauseGroup.hidden=!canPause;
 // Do not carry the opt-in across controller changes or project restores.
 const cycles=document.getElementById('post-masso-cycles'),cyclesGroup=document.getElementById('post-masso-cycles-field');
 if(cyclesGroup)cyclesGroup.hidden=post.id!=='masso';
 if(cycles){cycles.checked=false;cycles.disabled=post.id!=='masso';}
 const arcs=document.getElementById('post-ddcs-arcs'),arcsGroup=document.getElementById('post-ddcs-arcs-field');
 if(arcsGroup)arcsGroup.hidden=!post.ddcsIndexed;
 if(arcs){arcs.checked=false;arcs.disabled=!post.ddcsIndexed;}
 const coolant=document.getElementById('post-coolant'),coolantGroup=document.getElementById('post-coolant-field');
 if(coolantGroup)coolantGroup.hidden=!post.coolant;
 if(coolant){
  coolant.value='off';coolant.disabled=!post.coolant;
  for(const option of coolant.options??[]){
   option.disabled=!!post.profile?.cps&&!cpsSupportsCoolant(post.profile,option.value);
  }
 }
 const pause=document.getElementById('post-manual-pause'),managed=document.getElementById('post-controller-tools');
 const managedGroup=document.getElementById('post-controller-tools-field'),managedNote=document.getElementById('post-controller-tools-note');
 if(managedGroup)managedGroup.hidden=!post.controllerTools;
 if(managedNote){
  managedNote.hidden=true;
  managedNote.textContent=post.id==='masso'
   ?'Somente operações XYZ adicionadas, T1 a T100. Em F1 → Tool Changer, configure a troca manual ou automática. Confira a altura segura, o Auto Tool Zero ou os comprimentos em F4 antes de usar M6.'
   :post.id==='linuxcnc'
   ?'Somente operações adicionadas com T válido em uma configuração XYZ. Confira os comprimentos na tabela G43 Hn e o retorno seguro após M6.'
   :'Somente operações adicionadas com T válido, em uma configuração XYZ ou em um programa rotativo. Sem macro ou ATC configurado, M6 pode continuar sem pausa. Confira o comprimento, as compensações mantidas pelo controlador e o retorno seguro.';
 }
 if(managed){
  managed.checked=false;managed.disabled=!post.controllerTools;
  managed.onchange=()=>{
   if(managed.checked&&pause)pause.checked=false;
   if(managedNote)managedNote.hidden=!managed.checked;
  };
 }
 if(pause){
  pause.checked=false;pause.disabled=!canPause;
  pause.onchange=()=>{
   if(pause.checked&&separate)separate.checked=false;
   if(manual)manual.hidden=post.id!=='mach3'||pause.checked;
   if(pause.checked&&managed){managed.checked=false;if(managedNote)managedNote.hidden=true;}
  };
 }
}
