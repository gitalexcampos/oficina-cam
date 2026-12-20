// The drawing is local to the cutting edge. Machine Z, reach and cut depth
// are measured from the bottom of the assembled tool, including a lower pilot.
export function formAssemblyExample(kind){
 if(kind==='groove')return {
  reference:'tip',allowUndercut:true,
  points:[{r:4,z:0},{r:4,z:2},{r:2,z:2},{r:2,z:6}],neck:{diameter:4,height:3}
 };
 const position=kind==='lower'?'lower':'upper';
 return {reference:'bearing',points:[{r:3,z:0,bulge:1-Math.SQRT2},{r:6,z:3},{r:6,z:5}],
  bearing:{position,diameter:6,height:2},neck:{diameter:5,height:2}};
}

export function formAssemblyControls(){
 return `<div class="fm-tabbar">
  <button data-f="edge-tab" aria-pressed="true">Perfil de corte</button>
  <button data-f="mount-tab" aria-pressed="false">Montagem</button>
 </div>
 <div data-f="mount" class="fm-stack" hidden>
  <h3>Rolamento</h3>
  <select data-f="bearing" aria-label="Rolamento"><option value="">Sem rolamento</option><option value="upper">Superior</option><option value="lower">Inferior</option></select>
  <div data-f="bearing-fields" class="fm-pair">
   <label>Ø rolamento · mm<input type="number" data-f="bearing-diameter" min="0.001" max="2000" step="any"></label>
   <label>Altura · mm<input type="number" data-f="bearing-height" min="0.001" max="2000" step="any"></label>
  </div>
  <label class="fm-inline"><input type="checkbox" data-f="neck">Pescoço sem corte</label>
  <div data-f="neck-fields" class="fm-pair">
   <label>Ø pescoço · mm<input type="number" data-f="neck-diameter" min="0.001" max="2000" step="any"></label>
   <label>Altura · mm<input type="number" data-f="neck-height" min="0.001" max="2000" step="any"></label>
  </div>
  <div class="fm-datum">
   <span>Início do corte acima da ponta</span><output data-f="base"></output>
   <span>Altura até a haste</span><output data-f="height"></output>
  </div>
  <p>A profundidade e o comprimento livre partem do ponto mais baixo da montagem. O Z do desenho começa na aresta de corte.</p>
  <p>Confira o diâmetro da haste e o comprimento livre no cadastro da ferramenta.</p>
 </div>`;
}

export function wireFormAssembly($,getState,change){
 function tab(mount){
  $('edge-tab').setAttribute('aria-pressed',String(!mount));
  $('mount-tab').setAttribute('aria-pressed',String(mount));
  $('mount').hidden=!mount;$('edge-fields').hidden=mount;
 }
 $('edge-tab').onclick=()=>tab(false);
 $('mount-tab').onclick=()=>tab(true);
 $('undercut').onchange=()=>change(()=>{
  const state=getState();
  if($('undercut').checked)state.allowUndercut=true;
  else delete state.allowUndercut;
 });
 $('bearing').onchange=()=>change(()=>{
  const state=getState(),position=$('bearing').value;
  if(position){
   state.bearing={...state.bearing,position};
   state.reference='bearing';delete state.point;
   $('mode').value='edge';
  }else{
   delete state.bearing;
   if(state.reference==='bearing')state.reference='tip';
  }
 });
 $('neck').onchange=()=>change(()=>{
  const state=getState();
  if($('neck').checked)state.neck={};else delete state.neck;
 });
 for(const key of ['bearing','neck'])for(const field of ['diameter','height']){
  const input=$(key+'-'+field);
  input.onchange=()=>change(()=>{getState()[key][field]=input.value===''?null:input.valueAsNumber;});
 }
 function sync(){
  const state=getState();
  $('undercut').checked=!!state.allowUndercut;
  $('bearing').value=state.bearing?.position||'';
  $('neck').checked=!!state.neck;
  $('bearing-ref').hidden=$('bearing-ref').disabled=!state.bearing;
  for(const key of ['bearing','neck']){
   $(key+'-fields').hidden=!state[key];
   for(const field of ['diameter','height'])$(key+'-'+field).value=state[key]?.[field]??'';
  }
 }
 return {sync,tab};
}

// Non-cutting rings in the editor's local cutting coordinate system.
export function formAttachmentBands(model){
 if(!model)return [];
 const bands=[],{bearing,neck,height}=model;
 const add=(z,part,kind,color)=>bands.push({z,r:part.diameter/2,h:part.height,kind,color});
 if(bearing)add(bearing.position==='lower'?-bearing.height:height,bearing,'bearing','#f8c572');
 if(neck)add(height+(bearing?.position==='upper'?bearing.height:0),neck,'neck','#abbcce');
 return bands;
}
