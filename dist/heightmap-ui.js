import {decodeRasterImage,sampleRasterImage} from './raster-image.js';
import {reliefSettings,reliefFraction,reliefHeightMM,reliefMesh} from './heightmap.js';

export async function importImageRelief(buffer,previous,doc=document){
 const bitmap=await decodeRasterImage(buffer);
 const dialog=doc.createElement('dialog');
 try{
  dialog.className='obj-import-dialog relief-import';
  dialog.setAttribute('aria-labelledby','relief-title');
  dialog.innerHTML=`<form method="dialog"><h2 id="relief-title">Relevo por mapa de altura</h2>
   <canvas id="relief-preview" aria-label="Prévia do mapa de altura"></canvas>
   <p class="hint" id="relief-meaning"></p>
   <div class="field-grid"><label>Largura da peça · mm<input id="relief-width" type="number" min="0.001" max="2000" step="any" required></label>
   <label>Altura do relevo · mm<input id="relief-range" type="number" min="0.001" max="2000" step="any" required></label>
   <label>Espessura da base · mm<input id="relief-base" type="number" min="0.001" max="2000" step="any" required></label>
   <label>Amostras no lado maior<select id="relief-samples"><option>65</option><option>129</option><option>257</option></select></label></div>
   <label><input id="relief-invert" type="checkbox"> Inverter claro e escuro</label>
   <p id="relief-size" role="status"></p>
   <div class="library-actions"><button type="button" id="relief-cancel">Cancelar</button><button value="import" id="relief-accept">Criar relevo</button></div></form>`;
  const field=id=>dialog.querySelector('#relief-'+id),preview=field('preview'),aspect=bitmap.height/bitmap.width;
  field('width').value=previous?.widthMM??Number((80/Math.max(1,aspect)).toFixed(3));
  field('range').value=previous?.reliefMM??3;field('base').value=previous?.baseMM??2;
  field('samples').value=previous?.samples??129;field('invert').checked=previous?.invert??false;
  const options=()=>reliefSettings({widthMM:field('width').valueAsNumber,reliefMM:field('range').valueAsNumber,
   baseMM:field('base').valueAsNumber,samples:Number(field('samples').value),invert:field('invert').checked});
  let raster,lastSamples,lastInvert;
  function update(){
   try{
    const settings=options(),height=reliefHeightMM(settings,aspect);
    if(settings.samples!==lastSamples||settings.invert!==lastInvert){
     if(settings.samples!==lastSamples)raster=sampleRasterImage(bitmap,settings.samples,doc);
     preview.width=raster.width;preview.height=raster.height;
     preview.style.width=Math.min(260,144/aspect)+'px';
     preview.style.height=Math.min(144,260*aspect)+'px';
     field('meaning').textContent=settings.invert?'Preto gera o ponto mais alto. Branco e transparência total ficam na base.':'Branco gera o ponto mais alto. Preto e transparência total ficam na base.';
     const ctx=preview.getContext('2d'),pixels=ctx.createImageData(raster.width,raster.height);
     for(let i=0;i<raster.tones.length;i++){
      const gray=Math.round(255*reliefFraction(raster,i,settings.invert));
      pixels.data.set([gray,gray,gray,255],4*i);
     }
     ctx.putImageData(pixels,0,0);lastSamples=settings.samples;lastInvert=settings.invert;
    }
    field('size').textContent=bitmap.width+' × '+bitmap.height+' px → '+settings.widthMM+' × '+Number(height.toFixed(3))+' mm · '+raster.width+' × '+raster.height+' amostras';
    field('accept').disabled=false;
   }catch(error){field('size').textContent=error.message;field('accept').disabled=true;}
  }
  dialog.addEventListener('input',update);
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  field('cancel').onclick=()=>dialog.close();
  update();doc.body.append(dialog);dialog.showModal();
  await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
  if(dialog.returnValue!=='import'||field('accept').disabled)return null;
  const settings=options();
  return {settings,model:reliefMesh(raster,aspect,settings)};
 }finally{bitmap.close();dialog.remove();}
}
