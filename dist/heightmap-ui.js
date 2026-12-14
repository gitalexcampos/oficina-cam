import {vectorizeRaster} from './raster-vector.js';
import {prepareDXFDrawing} from './dxf.js';
import {drawVectorPreview} from './vector-import-ui.js';
import {decodeRasterImage,sampleRasterImage} from './raster-image.js';
import {reliefSettings,reliefFraction,reliefHeightMM,reliefMesh} from './heightmap.js';
import {photoEncode,photoMachiningPaths,validateImageCrop,PHOTO_GRID_LIMIT} from './photo-vcarve.js';
import {drawPhotoWood,drawReliefSurface} from './image-preview.js';

export async function importImageRelief(buffer,previous,doc=document,context={}){
 const bitmap=await decodeRasterImage(buffer),dialog=doc.createElement('dialog');
 try{
  dialog.className='obj-import-dialog relief-import';
  dialog.setAttribute('aria-labelledby','relief-title');
  dialog.innerHTML=`<form method="dialog"><h2 id="relief-title">Importar imagem</h2>
   <div class="image-mode-tabs" role="tablist" aria-label="Modo da imagem"><button id="relief-tab" type="button" role="tab" aria-controls="relief-panel">Relevo 3D</button><button id="photo-tab" type="button" role="tab" aria-controls="photo-panel">Photo V-Carve</button><button id="vector-tab" type="button" role="tab" aria-controls="vector-panel">Vetorizar desenho</button></div>
   <div class="field-grid"><label>Largura da peça · mm<input id="relief-width" type="number" step="any" required></label>
   <label>Altura da imagem · mm<input id="image-height" type="number" step="any" required></label></div>
   <details><summary>Recorte da imagem · pixels</summary><div class="field-grid">
   <label>X inicial<input id="crop-x" type="number" min="0" step="1"></label><label>Y inicial · a partir do topo<input id="crop-y" type="number" min="0" step="1"></label>
   <label>Largura<input id="crop-w" type="number" min="1" step="1"></label><label>Altura<input id="crop-h" type="number" min="1" step="1"></label></div></details>
   <fieldset id="relief-panel" role="tabpanel" aria-labelledby="relief-tab"><div class="image-previews"><canvas id="relief-preview" aria-label="Mapa de altura"></canvas><canvas id="relief-surface" aria-label="Prévia volumétrica"></canvas></div>
   <p class="hint" id="relief-meaning"></p><div class="field-grid">
   <label>Altura do relevo · mm<input id="relief-range" type="number" min="0.001" max="2000" step="any" required></label>
   <label>Espessura da base · mm<input id="relief-base" type="number" min="0.001" max="2000" step="any" required></label>
   <label>Amostras no lado maior<select id="relief-samples"><option>65</option><option>129</option><option>257</option></select></label></div>
   <label><input id="relief-invert" type="checkbox"> Inverter claro e escuro</label></fieldset>
   <fieldset id="photo-panel" role="tabpanel" aria-labelledby="photo-tab"><canvas id="photo-preview" aria-label="Prévia dos sulcos na madeira"></canvas>
   <label>Fresa em V<select id="photo-tool"></select></label><div class="field-grid">
   <label>Ângulo das linhas · °<input id="photo-angle" type="number" min="-360" max="360" step="any"></label>
   <label>Espaçamento · mm<input id="photo-spacing" type="number" min=".01" step="any"></label>
   <label>Profundidade máxima · mm<input id="photo-depth" type="number" min=".001" step="any"></label>
   <label>Contraste<input id="photo-contrast" type="number" min=".1" max="4" step="any"></label></div>
   <label><input id="photo-invert" type="checkbox"> Inverter tons da foto</label><p class="hint" id="photo-meaning"></p></fieldset>
   <fieldset id="vector-panel" role="tabpanel" aria-labelledby="vector-tab"><div class="vector-previews">
   <figure><figcaption>Imagem original</figcaption><canvas id="vector-original" width="320" height="180"></canvas></figure>
   <figure><figcaption>Contornos vetoriais</figcaption><canvas id="vector-preview" width="320" height="180"></canvas></figure></div>
   <div class="field-grid"><label>Limiar de tinta · 1–254<input id="vector-threshold" type="number" min="1" max="254" step="1" value="128"></label>
   <label>Área mínima da mancha · mm²<input id="vector-min-area" type="number" min="0" step="any" value="0"></label>
   <label>Espessura do bloco · mm<input id="vector-stock" type="number" min=".001" max="2000" step="any" value="3"></label></div>
   <label><input id="vector-invert" type="checkbox"> Vetorizar tons claros</label>
   <p class="hint">O limiar seleciona a intensidade mínima de tinta. Pixels transparentes ficam no fundo.</p></fieldset>
   <p id="relief-size" role="status"></p><div class="library-actions"><button type="button" id="relief-cancel">Cancelar</button><button value="import" id="relief-accept">Criar relevo</button></div></form>`;
  const el=id=>dialog.querySelector('#'+id),num=id=>el(id).valueAsNumber;
  const sourceWidth=bitmap.width,sourceHeight=bitmap.height,saved=context.edit?.photo;
  const initialCrop=saved?.crop??previous?.crop??{x:0,y:0,w:sourceWidth,h:sourceHeight};
  for(const key of ['x','y','w','h'])el('crop-'+key).value=initialCrop[key];
  const cropValue=()=>validateImageCrop(Object.fromEntries(['x','y','w','h'].map(k=>[k,num('crop-'+k)])),sourceWidth,sourceHeight);
  const set=(id,value)=>{el(id).value=String(value);};
  set('relief-width',saved?.widthMM??previous?.widthMM??Number((80/Math.max(1,initialCrop.h/initialCrop.w)).toFixed(3)));
  set('relief-range',previous?.reliefMM??3);set('relief-base',previous?.baseMM??2);
  set('relief-samples',previous?.samples??129);el('relief-invert').checked=previous?.invert??false;
  set('photo-angle',saved?.angle??0);set('photo-spacing',saved?.spacing??.9);set('photo-depth',context.edit?.depth??.6);
  set('photo-contrast',saved?.contrast??1);el('photo-invert').checked=saved?.invert??false;
  const tools=context.tools??[];
  for(const [i,t] of tools.entries()){
   const o=doc.createElement('option');o.value=i;o.textContent='T'+t.toolNumber+' · '+(t.name??'V padrão')+' · '+t.vAngle+'° · ponta Ø'+t.tipDiameter+' · Ø máx. '+t.diameter+' mm';el('photo-tool').append(o);
  }
  let mode=context.edit?'photo':'relief',cacheKey='',raster,encodedPixels,pending;
  function update(event){
   const isPhoto=mode==='photo',isVector=mode==='vector',accept=el('relief-accept'),message=el('relief-size');
   accept.disabled=true;pending=null;
   for(const name of ['relief','photo','vector']){
    const panel=el(name+'-panel'),tab=el(name+'-tab');
    panel.hidden=panel.disabled=name!==mode;tab.setAttribute('aria-selected',String(name===mode));
   }
   accept.textContent=isVector?'Criar contornos':isPhoto?'Criar operação':'Criar relevo';
   if(isPhoto&&context.edit)accept.textContent='Atualizar operação';
   try{
    const crop=cropValue(),aspect=crop.h/crop.w;
    if(event?.target===el('image-height'))set('relief-width',num('image-height')/aspect);
    const widthMM=num('relief-width'),height=reliefHeightMM({widthMM},aspect);
    if(event?.target!==el('image-height'))set('image-height',Number(height.toFixed(6)));
    const samples=isVector?1024:isPhoto?PHOTO_GRID_LIMIT:Number(el('relief-samples').value);
    const key=JSON.stringify([crop,samples]);
    if(key!==cacheKey){raster=sampleRasterImage(bitmap,samples,doc,crop);cacheKey=key;encodedPixels=null;}
    let info=sourceWidth+' × '+sourceHeight+' px → '+Number(widthMM.toFixed(3))+' × '+Number(height.toFixed(3))+' mm · '+raster.width+' × '+raster.height+' amostras';
    if(isVector){
     const original=el('vector-original'),ctx=original.getContext('2d'),s=Math.min((original.width-12)/widthMM,(original.height-12)/height);
     ctx.fillStyle='#eee';ctx.fillRect(0,0,original.width,original.height);
     ctx.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,(original.width-widthMM*s)/2,(original.height-height*s)/2,widthMM*s,height*s);
     const parsed=vectorizeRaster(raster,widthMM,height,{threshold:num('vector-threshold'),minArea:num('vector-min-area'),invert:el('vector-invert').checked});
     if(!el('vector-stock').checkValidity()||!Number.isFinite(num('vector-stock')))throw Error('Confira a espessura do bloco.');
     const drawing=prepareDXFDrawing(parsed,{unit:'mm',thickness:num('vector-stock'),name:context.name});
     drawVectorPreview(el('vector-preview'),drawing,[widthMM,height]);
     info+=' · '+parsed.vectorPaths.length+' contornos · '+parsed.removed+' manchas removidas';
     if(Math.max(crop.w,crop.h)>samples)info+=' · resolução reduzida para a grade indicada';
     pending={mode,drawing};
    }else if(isPhoto){
     const tool=tools[Number(el('photo-tool').value)];if(!tool)throw Error('Cadastre uma fresa em V na Biblioteca.');
     if(context.bounds&&(widthMM>context.bounds[0]+1e-8||height>context.bounds[1]+1e-8))throw Error('A área da foto deve caber no bloco atual.');
     if(!encodedPixels){
      const pixels=new Uint8Array(raster.tones.length*2);
      for(let i=0;i<raster.tones.length;i++){pixels[2*i]=raster.tones[i];pixels[2*i+1]=raster.alpha[i];}
      encodedPixels=photoEncode(pixels);
     }
     const photo={sourceWidth,sourceHeight,crop,widthMM,cols:raster.width,rows:raster.height,pixels:encodedPixels,angle:num('photo-angle'),spacing:num('photo-spacing'),contrast:num('photo-contrast'),invert:el('photo-invert').checked};
     const depth=num('photo-depth'),plan=photoMachiningPaths({...tool,depth,photo});
     drawPhotoWood(el('photo-preview'),plan,{...tool,depth});
     el('photo-meaning').textContent=(photo.invert?'Branco grava mais fundo.':'Preto grava mais fundo.')+' Pixels sem gravação interrompem a linha. A transparência parcial reduz a profundidade.';
     if(crop.w>samples||crop.h>samples)info+=' · resolução reduzida para a grade indicada';
     info+=' · '+plan.points+' pontos · tolerância Z 0,005 mm + arredondamento NC de 0,001 mm';
     if(!context.edit)info+=' · bloco plano de '+Math.max(3,Math.ceil(depth+1))+' mm';
     if(context.newTab)info+=' · abre em um novo projeto';
     if(plan.maxWidth>photo.spacing)info+=' · sulcos podem se sobrepor (largura máx. '+plan.maxWidth.toFixed(3)+' mm)';
     if(!plan.paths.length)throw Error('Nenhum sulco com estes tons e ajustes.');
     pending={mode,photo,tool,depth};
    }else{
     const settings=reliefSettings({widthMM,reliefMM:num('relief-range'),baseMM:num('relief-base'),samples,invert:el('relief-invert').checked,...(crop.x||crop.y||crop.w!==sourceWidth||crop.h!==sourceHeight?{crop}:{})});
     const preview=el('relief-preview');preview.width=raster.width;preview.height=raster.height;
     const ctx=preview.getContext('2d'),pixels=ctx.createImageData(raster.width,raster.height);
     for(let i=0;i<raster.tones.length;i++){const gray=Math.round(255*reliefFraction(raster,i,settings.invert));pixels.data.set([gray,gray,gray,255],4*i);}
     ctx.putImageData(pixels,0,0);drawReliefSurface(el('relief-surface'),raster,settings,height);
     el('relief-meaning').textContent=settings.invert?'Preto gera o ponto mais alto. Branco e transparência total ficam na base.':'Branco gera o ponto mais alto. Preto e transparência total ficam na base.';
     pending={mode,settings};
    }
    message.textContent=info;accept.disabled=false;
   }catch(error){
    const canvas=el(isVector?'vector-preview':isPhoto?'photo-preview':'relief-preview');canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    message.textContent=error.message;
   }
  }
  for(const name of ['relief','photo','vector']){
   el(name+'-tab').disabled=!!context.edit&&name!=='photo'||context.updating&&name!=='relief';
   el(name+'-tab').onclick=()=>{mode=name;update();};
  }
  dialog.addEventListener('input',update);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  el('relief-cancel').onclick=()=>dialog.close();update();doc.body.append(dialog);dialog.showModal();
  await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
  if(dialog.returnValue!=='import'||!pending)return null;
  if(mode==='vector')return pending;
  if(mode==='photo')return {...pending,photo:{...pending.photo,name:context.name,original:saved?.original??photoEncode(new Uint8Array(buffer))}};
  return {...pending,model:reliefMesh(raster,cropValue().h/cropValue().w,pending.settings)};
 }finally{bitmap.close();dialog.remove();}
}
