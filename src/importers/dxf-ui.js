import {dxfDimensions} from './dxf.js';

export function confirmDXFImport(parsed,doc=document){
 const dialog=doc.createElement('dialog');
 dialog.className='obj-import-dialog';
 dialog.setAttribute('aria-labelledby','dxf-import-title');
 dialog.innerHTML='<form method="dialog"><h2 id="dxf-import-title">Importar desenho DXF</h2><label>Unidade do desenho<select required id="dxf-unit"></select></label><p id="dxf-size" role="status"></p><label>Espessura do bloco · mm<input id="dxf-thickness" type="number" min="0.001" max="2000" step="any" value="3" required></label><p id="dxf-skipped"></p><p class="hint">Extremos a até 0,0000001 mm são unidos. Aberturas maiores são preservadas.</p><div class="library-actions"><button type="button" id="dxf-cancel">Cancelar</button><button id="dxf-accept" value="import">Importar desenho</button></div></form>';
 const select=dialog.querySelector('#dxf-unit'),size=dialog.querySelector('#dxf-size'),thickness=dialog.querySelector('#dxf-thickness'),accept=dialog.querySelector('#dxf-accept');
 const choices=parsed.unit?[parsed.unit]:['','mm','cm','m','in','ft','yd','um','mil'];
 for(const unit of choices){
  const option=doc.createElement('option');option.value=unit;option.textContent=unit||'Escolha uma unidade';select.append(option);
 }
 select.value=parsed.unit;select.disabled=!!parsed.unit;
 const skipped=Object.entries(parsed.skipped);
 if(skipped.length)dialog.querySelector('#dxf-skipped').textContent='Entidades ignoradas: '+skipped.map(([type,count])=>type+' ('+count+')').join(', ');
 function update(){
  const dimensions=dxfDimensions(parsed,select.value);
  const valid=dimensions&&dimensions.every(v=>v>=0&&v<=2000.000001)&&dimensions.some(v=>v>=.001);
  accept.disabled=!valid||!thickness.checkValidity();
  size.textContent=dimensions?'Dimensões do desenho: '+dimensions.map(v=>Number(v.toFixed(6))).join(' × ')+' mm'+(valid?'':' · Dimensões DXF fora dos limites do CAM.'):'Escolha a unidade para conferir as dimensões.';
 }
 select.onchange=thickness.oninput=update;
 dialog.querySelector('#dxf-cancel').onclick=()=>dialog.close();
 dialog.addEventListener('keydown',event=>event.stopPropagation());
 update();
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>{
   const result=dialog.returnValue==='import'&&!accept.disabled?{unit:select.value,thickness:Number(thickness.value)}:null;
   dialog.remove();resolve(result);
  },{once:true});
  doc.body.append(dialog);dialog.showModal();
 });
}
