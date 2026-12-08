import {getPostProcessor} from './post-processors.js';

export const postProcessorNotes=Object.freeze({
 mach3:'G64 · velocidade contínua. Avanços em mm/min. Coordenadas da ponta, sem compensação G43.',
 grbl:'GRBL 1.1 · avanços em mm/min, centros de arco incrementais. Sem M6 e sem G64. Monte a fresa e zere a ponta no G54 antes de iniciar.',
 linuxcnc:'LinuxCNC · G64 P até 0,01 mm e Q0. Avanços em mm/min, centros de arco incrementais e G49. Monte a fresa e zere a ponta no G54 antes de iniciar. A simulação não reproduz a suavização do controlador.'
});

export function renderPostProcessorUI(document,id){
 const post=getPostProcessor(id),set=(key,text)=>{const node=document.getElementById(key);if(node)node.textContent=text;};
 const selector=document.getElementById('post-processor');if(selector)selector.value=post.id;
 set('post-processor-title',post.name+' · .'+post.extension);
 set('post-processor-note',postProcessorNotes[post.id]);
 set('view-post-processor',post.name);set('tree-post-processor',post.name);
 const manual=document.getElementById('mach3-tool-change-note');if(manual)manual.hidden=post.id!=='mach3';
 const single=document.getElementById('post-tool-change-note');if(single)single.hidden=post.supportsToolChanges;
}
