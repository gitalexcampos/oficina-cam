import {OBJ_UNITS} from './obj-import.js';

export function chooseOBJUnit(triangles,{initial='',doc=document}={}) {
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(const t of triangles)for(let i=0;i<9;i++){
  const axis=i%3;
  low[axis]=Math.min(low[axis],t[i]);high[axis]=Math.max(high[axis],t[i]);
 }
 const extents=high.map((value,i)=>value-low[i]);
 const dialog=doc.createElement('dialog');
 dialog.className='obj-import-dialog';
 dialog.setAttribute('aria-labelledby','obj-unit-title');
 dialog.innerHTML='<form method="dialog"><h2 id="obj-unit-title">Unidades do OBJ</h2><label>Unidade de origem<select required id="obj-source-unit"><option value="">Escolha uma unidade</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option><option value="in">in</option><option value="ft">ft</option></select></label><p id="obj-size-preview" role="status"></p><div class="library-actions"><button type="button" id="obj-unit-cancel">Cancelar</button><button value="import" id="obj-unit-confirm" disabled>Importar modelo</button></div></form>';
 const select=dialog.querySelector('select'),preview=dialog.querySelector('#obj-size-preview'),accept=dialog.querySelector('#obj-unit-confirm');
 select.value=initial;
 function update(){
  const factor=OBJ_UNITS[select.value];
  const dims=extents.map(value=>value*factor);
  const valid=!!factor&&dims.every(value=>value>=.001&&value<=2000);
  accept.disabled=!valid;
  preview.textContent=factor?(dims.map(value=>Number(value.toFixed(6))).join(' × ')+' mm'+(valid?'':' · Dimensões fora dos limites do CAM.')):'Escolha a unidade para conferir as dimensões.';
 }
 select.onchange=update;
 dialog.querySelector('#obj-unit-cancel').onclick=()=>dialog.close();
 dialog.addEventListener('keydown',event=>event.stopPropagation());
 update();
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>{const unit=dialog.returnValue==='import'?select.value:null;dialog.remove();resolve(unit);},{once:true});
  doc.body.append(dialog);
  try{dialog.showModal();select.focus();}catch(error){dialog.remove();throw error;}
 });
}
