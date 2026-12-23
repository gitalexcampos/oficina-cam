import {rasterVectorFields,rasterVectorPreviews} from './vector-controls.js';
import {captionMetric} from '../ui/unit-display.js';
import {getProjectUnit,formatMeasure} from '../ui/units.js';
import {rasterVectorPanel} from './raster-vector-ui.js';
import {validateVectorEditor} from './vector-project.js';
import {decodeRasterImage,sampleRasterImage} from './raster-image.js';
import {reliefSettings,reliefFraction,reliefHeightMM,reliefMesh} from './heightmap.js';
import {photoEncode,validateImageCrop,PHOTO_GRID_LIMIT} from './photo-vcarve.js';
import {drawReliefSurface} from './image-preview.js';
import {photoStudio,photoStudioFields,photoStudioPreviews} from './photo-studio.js';
import {translateText,subscribeLanguage} from '../i18n/i18n.js';
import {mountReliefEditor,reliefEditorPanel} from './relief-editor.js';

export async function importImageRelief(buffer,previous,doc=document,context={}){
 const bitmap=await decodeRasterImage(buffer),dialog=doc.createElement('dialog');
 let vector,photo,unsubscribeToolLabels,editor;
 const newRelief=!context.edit&&!context.updating&&!context.vectorEdit;
 const {allowPhoto=true,allowVector=true}=context;
 // A dedicated cylindrical relief import must never return a planar operation
 // or a drawing. General image import can still offer vectors for wrapped Trace.
 const blocked=name=>name==='photo'?context.cylindrical||!allowPhoto:name==='vector'?context.cylindrical||!allowVector:false;
 try{
  dialog.className='obj-import-dialog relief-import';
  dialog.setAttribute('aria-labelledby','relief-title');
  dialog.innerHTML=`<form method="dialog"><header class="image-import-header"><h2 id="relief-title">Importar imagem</h2>
   <div class="image-mode-tabs" role="tablist" aria-label="Modo da imagem"><button id="relief-tab" type="button" role="tab" aria-controls="relief-panel">Relevo 3D</button><button id="photo-tab" type="button" role="tab" aria-controls="photo-panel">Photo V-Carve</button><button id="vector-tab" type="button" role="tab" aria-controls="vector-panel">Vetorizar desenho</button></div></header>
   <div class="image-import-body"><div class="image-settings"><div class="image-dimensions"><div class="field-grid"><label>Largura da peça · mm<input id="relief-width" type="number" step="any" required></label>
   <label>Altura da imagem · mm<input id="image-height" type="number" step="any" required></label></div>
   <details><summary>Recorte da imagem · pixels</summary><div class="field-grid">
   <label>X inicial<input id="crop-x" type="number" min="0" step="1"></label><label>Y inicial · a partir do topo<input id="crop-y" type="number" min="0" step="1"></label>
   <label>Largura<input id="crop-w" type="number" min="1" step="1"></label><label>Altura<input id="crop-h" type="number" min="1" step="1"></label></div></details></div>
   <fieldset id="relief-panel" role="tabpanel" aria-labelledby="relief-tab"><div class="image-controls"><div class="field-grid">
   <label>Altura do relevo · mm<input id="relief-range" type="number" min="0.001" max="2000" step="any" required></label>
   <label>Espessura da base · mm<input id="relief-base" type="number" min="0.001" max="2000" step="any" required></label>
   <label>Amostras no lado maior<select id="relief-samples"><option>65</option><option>129</option><option>257</option></select></label></div>
   <label><input id="relief-invert" type="checkbox"> Inverter claro e escuro</label></div>
   </fieldset>
   <fieldset id="photo-panel" role="tabpanel" aria-labelledby="photo-tab">${photoStudioFields}</fieldset>
   <fieldset id="vector-panel" role="tabpanel" aria-labelledby="vector-tab">${rasterVectorFields}</fieldset>
   </div><div class="image-preview-column"><div id="relief-visual"><div class="image-previews"><figure><figcaption>Mapa de altura</figcaption><canvas id="relief-preview" aria-label="Mapa de altura"></canvas></figure><figure><figcaption>Prévia volumétrica</figcaption><canvas id="relief-surface" aria-label="Prévia volumétrica"></canvas></figure></div><p class="hint" id="relief-meaning"></p></div><div id="photo-visual">${photoStudioPreviews}</div><div id="vector-visual">${rasterVectorPreviews}</div></div></div>
   ${newRelief?reliefEditorPanel:''}
   <footer class="image-import-footer"><p id="relief-size" role="status"></p><div class="library-actions"><button type="button" id="relief-cancel">Cancelar</button><button value="import" id="relief-accept">Criar relevo</button></div></footer></form>`;
  const el=id=>dialog.querySelector('#'+id),num=id=>el(id).valueAsNumber;
  const sourceWidth=bitmap.width,sourceHeight=bitmap.height,saved=context.edit?.photo;
  const initialCrop=saved?.crop??previous?.crop??{x:0,y:0,w:sourceWidth,h:sourceHeight};
  for(const key of ['x','y','w','h'])el('crop-'+key).value=initialCrop[key];
  const cropValue=()=>validateImageCrop(Object.fromEntries(['x','y','w','h'].map(k=>[k,num('crop-'+k)])),sourceWidth,sourceHeight);
  const set=(id,value)=>{el(id).value=String(value);};
  set('relief-width',saved?.widthMM??previous?.widthMM??Number((80/Math.max(1,initialCrop.h/initialCrop.w)).toFixed(3)));
  set('relief-range',previous?.reliefMM??3);set('relief-base',previous?.baseMM??2);
  set('relief-samples',previous?.samples??129);el('relief-invert').checked=previous?.invert??false;
  const tools=context.tools??[];
  const toolOptions=tools.map((tool,i)=>{
   const option=doc.createElement('option');option.value=i;option.setAttribute('data-i18n-skip','');el('photo-tool').append(option);
   return {option,tool};
  });
  const updateToolLabels=()=>{
   const unit=getProjectUnit(),size=n=>unit==='in'?formatMeasure(n):n;
   for(const {option,tool} of toolOptions){
    const name=tool.authoredName||!tool.name?translateText(tool.name??'V padrão'):tool.name;
    const label=name==='V '+tool.vAngle+'°'?name:name+' · '+tool.vAngle+'°';
    option.textContent='T'+tool.toolNumber+' · '+label+' · '+translateText('ponta Ø')+size(tool.tipDiameter)+' · '+translateText('Ø máx.')+' '+size(tool.diameter)+' '+unit;
    option.title=option.textContent;
   }
  };
  updateToolLabels();unsubscribeToolLabels=subscribeLanguage(updateToolLabels);
  let mode=context.edit?'photo':context.vectorEdit?'vector':'relief',cacheKey='',raster,pending;
  if(blocked(mode))return null;
  if(context.edit){
   el('relief-title').textContent='Editar Photo V-Carve';
   el('relief-tab').hidden=el('vector-tab').hidden=true;
  }
  if(context.vectorEdit){
   if(previous.sourceWidth!==sourceWidth||previous.sourceHeight!==sourceHeight)throw Error('Dados de edição da vetorização inválidos.');
   el('relief-title').textContent='Editar vetorização';
   el('relief-tab').hidden=el('photo-tab').hidden=true;
  }
  // Both editors use the simulator's localized list and keep their own draft.
  for(const option of context.woods??[]){
   el('photo-material').append(option.cloneNode(true));
   if(newRelief)el('editor-material').append(option.cloneNode(true));
  }
  if(!blocked('photo'))photo=photoStudio(el,doc,context,()=>{if(dialog.open&&mode==='photo')update();});
  if(!blocked('vector'))vector=rasterVectorPanel(el,doc,tools,context.name,()=>{if(dialog.open&&mode==='vector')update();},context.vectorEdit?previous.settings:null);
  if(newRelief){
   el('relief-tab').textContent='Relevo 3D · Editor';
   if(context.resume){
    el('relief-title').textContent='Editar relevo';
    el('photo-tab').hidden=el('vector-tab').hidden=true;
   }
   editor=mountReliefEditor({dialog,doc,el,bitmap,buffer,context,cropValue,commit:result=>{pending=result;}});
  }
  function update(event){
   const isPhoto=mode==='photo',isVector=mode==='vector',accept=el('relief-accept'),message=el('relief-size');
   accept.disabled=true;pending=null;
   dialog.classList.toggle('editing-vectors',isVector);
   dialog.classList.toggle('editing-photo',isPhoto);
   dialog.classList.toggle('image-studio',isVector||isPhoto);
   for(const name of ['relief','photo','vector']){
    const panel=el(name+'-panel'),tab=el(name+'-tab');
    el(name+'-visual').hidden=panel.hidden=panel.disabled=name!==mode;tab.setAttribute('aria-selected',String(name===mode));
   }
   if(editor){
    editor.activate(mode==='relief',event);
    if(mode==='relief')return;
   }
   accept.textContent=isVector?'Criar contornos':isPhoto?'Criar operação':'Criar relevo';
   if(isPhoto&&context.edit)accept.textContent='Atualizar operação';
   try{
    const crop=cropValue(),aspect=crop.h/crop.w;
    if(event?.target===el('image-height'))set('relief-width',num('image-height')/aspect);
    const widthMM=num('relief-width'),height=reliefHeightMM({widthMM},aspect);
    if(event?.target!==el('image-height'))set('image-height',Number(height.toFixed(6)));
    const samples=isVector?vector.samples():isPhoto?PHOTO_GRID_LIMIT:Number(el('relief-samples').value);
    const key=JSON.stringify([crop,samples]);
    if(key!==cacheKey){raster=sampleRasterImage(bitmap,samples,doc,crop);cacheKey=key;}
    let info=sourceWidth+' × '+sourceHeight+' px → '+captionMetric(widthMM)+' × '+captionMetric(height)+' mm · '+raster.width+' × '+raster.height+' amostras';
    if(isVector){
     const result=vector.preview(raster,widthMM,height,bitmap,crop,event);
     info+=' · '+result.info;
     if(Math.max(crop.w,crop.h)>samples)info+=' · resolução reduzida para a grade indicada';
     if(!result.drawing){message.textContent=info;return;}
     pending={mode,drawing:result.drawing,vectorEditor:{version:1,sourceWidth,sourceHeight,crop,widthMM,settings:result.settings}};
    }else if(isPhoto){
     const tool=tools[el('photo-tool').selectedIndex];
     const result=photo.preview({bitmap,crop,raster,widthMM,height,tool});
     info+=' · '+result.info;
     if(Math.max(crop.w,crop.h)>samples)info+=' · resolução reduzida para a grade indicada';
     if(context.newTab)info+=' · abre em um novo projeto';
     if(!result.choice){message.textContent=info;return;}
     pending=result.choice;
    }else{
     const settings=reliefSettings({widthMM,reliefMM:num('relief-range'),baseMM:num('relief-base'),samples,invert:el('relief-invert').checked,...(crop.x||crop.y||crop.w!==sourceWidth||crop.h!==sourceHeight?{crop}:{})});
     const preview=el('relief-preview');preview.width=raster.width;preview.height=raster.height;
     const ctx=preview.getContext('2d'),pixels=ctx.createImageData(raster.width,raster.height);
     for(let i=0;i<raster.tones.length;i++){const gray=Math.round(255*reliefFraction(raster,i,settings.invert));pixels.data.set([gray,gray,gray,255],4*i);}
     ctx.putImageData(pixels,0,0);drawReliefSurface(el('relief-surface'),raster,settings,height);
     el('relief-meaning').textContent=settings.invert?'Preto gera o ponto mais alto. Branco e transparência total ficam na base.':'Branco gera o ponto mais alto. Preto e transparência total ficam na base.';
     pending={mode,settings};
    }
    if(mode==='relief'&&previous?.method==='depth-v2-small'&&context.updating)info+=' · Atualizar esta imagem substitui o relevo salvo pelo mapa de altura.';
    message.textContent=info;accept.disabled=false;
   }catch(error){
    if(isPhoto){photo.suspend();message.textContent=error.message;return;}
    const canvas=el(isVector?'vector-preview':'relief-preview');canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    if(isVector){
     const prepared=el('vector-prepared');prepared.getContext('2d').clearRect(0,0,prepared.width,prepared.height);
    }
    message.textContent=error.message;
   }
  }
  for(const name of ['relief','photo','vector']){
   const tab=el(name+'-tab');
   if(blocked(name))tab.hidden=tab.disabled=true;
   else tab.disabled=!!context.vectorEdit&&name!=='vector'||!!context.resume&&name!=='relief'||!!context.edit&&name!=='photo'||context.updating&&name!=='relief';
   tab.onclick=()=>{if(tab.disabled||blocked(name))return;if(mode==='vector'&&name!==mode)vector.suspend();if(mode==='photo'&&name!==mode)photo.suspend();mode=name;update();};
  }
  dialog.addEventListener('input',update);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  el('relief-cancel').onclick=()=>dialog.close();
  doc.body.append(dialog);update();dialog.showModal();
  await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
  if(dialog.returnValue!=='import'||!pending||blocked(mode)||blocked(pending.mode))return null;
  if(mode==='vector'){
   const original=context.vectorEdit?previous.original:photoEncode(new Uint8Array(buffer));
   return {...pending,vectorEditor:validateVectorEditor({...pending.vectorEditor,original},pending.drawing)};
  }
  if(pending.mode==='editor')return {...pending,material:editor.material};
  if(mode==='photo')return {...pending,material:photo.material,photo:{...pending.photo,name:context.name,original:saved?.original??photoEncode(new Uint8Array(buffer))}};
  return {...pending,model:reliefMesh(raster,cropValue().h/cropValue().w,pending.settings)};
 }finally{editor?.close();unsubscribeToolLabels?.();photo?.close();vector?.close();bitmap.close();dialog.remove();}
}
