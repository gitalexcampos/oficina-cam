import {getPostProcessor,postProcessors} from './post-processors.js';

const mach3PauseNote='Desmarcada, a troca usa Tn M6. Marcada, o programa retrai, desliga o spindle e pausa em M0, sem chamar a macro M6. Use pontas pré-ajustadas à mesma altura. Confira a parada do spindle e preserve XYZ/A e G54 até retomar.';
const indexedDdcsNote='3 eixos e 3+1 indexado. Sem G93 simultâneo. A suavização depende do firmware. Zere a ponta no G54 sem compensação ativa.';
export const postProcessorNotes=Object.freeze({
 mach3:'G64 · velocidade contínua. Avanços em mm/min. Coordenadas da ponta, sem compensação G43.',
 mach4:'G97 · rotação em rpm. Configure e teste a macro M6 para as trocas. Zere a ponta no G54 antes de iniciar e após cada troca.',
 fluidnc:'A suavização depende do firmware. Para G93 simultâneo, configure A em graus sem retorno automático a 0° após cada volta. Zere a ponta no G54.',
 ddcs31:'G93 simultâneo exige firmware 2019-05-27-111 ou mais recente. A suavização depende do firmware. Zere a ponta no G54 sem compensação ativa.',
 ddcs41:indexedDdcsNote,
 ddcsexpert:indexedDdcsNote,
 estlcam:'XYZ absoluto. Exporte uma configuração e uma ferramenta por arquivo. No Estlcam, confira mm e mm/min, ajuste o zero manualmente e configure a espera para o spindle atingir a rotação de corte.',
 grbl:'GRBL 1.1 · avanços em mm/min, centros de arco incrementais. Sem M6 e sem G64. Monte a fresa e zere a ponta no G54 antes de iniciar.',
 linuxcnc:'LinuxCNC · G64 P até 0,01 mm e Q0. Avanços em mm/min, centros de arco incrementais e G49. Monte a fresa e zere a ponta no G54 antes de iniciar. A simulação não reproduz a suavização do controlador.'
});

// This is a temporary choice for preview/download, independent of the
// project's post, saved UI language and manual tool-change settings.
export function renderPostLanguageUI(document,language){
 const toggle=document.getElementById('post-english');
 const fallback=language==='ru';
 document.getElementById('post-english-field').hidden=language==='en';
 toggle.checked=fallback;
 toggle.disabled=fallback;
 document.getElementById('post-english-note').hidden=!fallback;
}

export function renderPostProcessorUI(document,id){
 const post=getPostProcessor(id),set=(key,text)=>{const node=document.getElementById(key);if(node)node.textContent=text;};
 const selector=document.getElementById('post-processor');
 if(selector){
  if(selector.options?.length===0)for(const profile of postProcessors){
   const option=document.createElement('option');option.value=profile.id;option.textContent=profile.name;selector.append(option);
  }
  selector.value=post.id;
 }
 set('post-processor-title',post.name+' · .'+post.extension);
 set('post-processor-modes',post.id==='estlcam'?'XYZ · G0 · G1 · G2 · G3':post.ddcs&&!post.inverseTime?'G21 · G90 · G54':'G21 · G90 · G94 · G54');
 set('post-processor-note',postProcessorNotes[post.id]);
 set('view-post-processor',post.name);set('tree-post-processor',post.name);
 const manual=document.getElementById('mach3-tool-change-note');if(manual)manual.hidden=post.id!=='mach3';
 const canPause=post.manualPause===true;
 set('post-manual-pause-note',post.id==='mach3'?mach3PauseNote:'O padrão é uma fresa por arquivo. Esta opção desliga o spindle e pausa em M0 para a troca, sem M6 ou ATC. Use apenas pontas pré-ajustadas à mesma altura. Teste antes no controlador se a pausa e a retomada mantêm XYZ/A e G54 sem religar o spindle antes de M3.');
 const single=document.getElementById('post-tool-change-note');if(single)single.hidden=post.supportsToolChanges||canPause;
 const pauseGroup=document.getElementById('post-manual-pause-field');if(pauseGroup)pauseGroup.hidden=!canPause;
 // Do not carry the opt-in across controller changes or project restores.
 const arcs=document.getElementById('post-ddcs-arcs'),arcsGroup=document.getElementById('post-ddcs-arcs-field');
 if(arcsGroup)arcsGroup.hidden=!post.ddcsIndexed;
 if(arcs){arcs.checked=false;arcs.disabled=!post.ddcsIndexed;}
 const pause=document.getElementById('post-manual-pause');
 if(pause){
  pause.checked=false;pause.disabled=!canPause;
  pause.onchange=()=>{if(manual)manual.hidden=post.id!=='mach3'||pause.checked;};
 }
}
