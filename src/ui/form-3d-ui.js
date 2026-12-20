// The operation owns the rougher snapshot, just as it owns its finishing
// profile. Never replace a saved tool by another tool with the same T.
export function initFormFinishUI({getTools,onChange}){
 const $=id=>document.getElementById(id),panel=document.createElement('div');
 panel.hidden=true;panel.id='form-3d-rough';
 panel.innerHTML=`<label class="check"><input type="checkbox" id="form-auto-rough"> Pré-desbaste automático</label>
 <div id="form-rough-fields" hidden>
  <label>Topo reto para pré-desbaste<select id="formRoughTool"></select></label>
  <p id="form-rough-saved" class="hint" hidden>Usando a fresa salva no projeto.</p>
  <div class="field-grid">
   <label>Passo vertical do desbaste · mm<input id="formRoughStepdown" type="number" min="0.001" step="any" value="1"></label>
   <label>Sobremetal adicional · mm<input id="formRoughAllowance" type="number" min="0.001" step="any" value="0.2"></label>
  </div>
  <p class="hint">Use uma fresa reta com corte central. O alívio segue as passadas de acabamento por camadas. Confira a simulação antes de usinar.</p>
  <p class="hint">O alívio não limpa o bolsão inteiro. Confira o material restante e a capacidade de mergulho das duas ferramentas.</p>
  <p class="hint">Troque a fresa reta pela fresa de acabamento e confira o zero Z.</p>
 </div>`;
 $('form-mill-panel').append(panel);
 const enabled=$('form-auto-rough'),list=$('formRoughTool'),step=$('formRoughStepdown'),extra=$('formRoughAllowance');
 let selected=null,options=[],stamp='';
 function refresh(){
  const tools=getTools().filter(t=>t.tool==='flat');
  const key=JSON.stringify([tools,selected]);
  if(key===stamp)return;
  stamp=key;
  const index=selected?tools.findIndex(t=>['id','name','toolNumber','diameter','flute','flutes','shankDiameter','reach','feed','plunge','rpm'].every(k=>t[k]===selected[k])):-1;
  const saved=!!selected&&index<0;
  options=saved?[selected,...tools]:tools;
  list.replaceChildren(new Option('—',''),...options.map((t,i)=>new Option('T'+t.toolNumber+' · '+t.name+' · Ø'+t.diameter+' mm',String(i))));
  list.value=selected?String(saved?0:index):'';
  $('form-rough-saved').hidden=!saved;
 }
 function sync(p){
  panel.hidden=!(p.tool==='form'&&['parallel','zContour'].includes(p.operation));
  $('form-rough-fields').hidden=!enabled.checked;
  if(!panel.hidden&&enabled.checked)refresh();
 }
 function restore(p={}){
  enabled.checked=Object.hasOwn(p,'formRoughTool');
  selected=structuredClone(p.formRoughTool??null);
  step.value=p.formRoughStepdown??1;extra.value=p.formRoughAllowance??.2;
  stamp='';sync(p);
 }
 function read(){
  return enabled.checked?{formRoughTool:structuredClone(selected),formFinishNumber:$('tool-number').valueAsNumber,
   formRoughStepdown:step.valueAsNumber,formRoughAllowance:extra.valueAsNumber,zPrecleared:false}:{};
 }
 list.onchange=()=>{selected=list.value===''?null:structuredClone(options[Number(list.value)]);onChange();};
 enabled.onchange=()=>{$('zPrecleared').checked=false;onChange();};
 step.oninput=extra.oninput=onChange;
 return {sync,restore,read};
}
