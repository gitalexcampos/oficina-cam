import {VCARVE_EDGE_LIMIT} from './vector-vcarve.js';
import {prepareDXFDrawing,dxfPaths} from './dxf.js';
import {drawVectorPreview} from './vector-import-ui.js';
import {rasterInkMask,outlineInkMask} from './raster-vector.js';
import {photoContrastSession,localInkRaster} from './photo-local-contrast.js';
import {skeletonizeInk} from './raster-centerline.js';
import {simplifyPhotoTones,narrowInkPixels} from './raster-simplify.js';

export const rasterVectorFields=`<div class="image-controls">
<label>Preparação do desenho<select id="vector-mode"><option value="logo">Logo ou desenho</option><option value="photo">Foto: simplificar antes</option></select></label>
<div class="field-grid" id="vector-logo-controls">
 <label>Enviar ao projeto<select id="vector-output"><option value="edges">Bordas (Entalhe em V)</option><option value="center">Linha central (Trace)</option></select></label>
 <label>Mostrar na prévia<select id="vector-view"><option value="edges">Só bordas</option><option value="center">Só linha central</option><option value="both">Ambas sobrepostas</option></select></label>
 <label id="vector-spur-field">Remover ramificações até · mm<input id="vector-spur" type="number" min="0" max="20" step="any" value="0.2"></label>
</div>
<div class="field-grid" id="vector-photo-controls" hidden>
 <label>Preparar a foto por<select id="vector-method"><option value="local">Contraste local (OpenCV)</option><option value="tones">Redução de tons</option></select></label>
 <label>Suavização<select id="vector-smooth"><option value="0">0</option><option value="2">2</option><option selected value="4">4</option><option value="8">8</option></select></label>
 <label>Contraste<input id="vector-contrast" type="number" min=".25" max="4" step="any" value="1"></label>
 <label id="vector-window-field">Vizinhança · mm<input id="vector-window" type="number" min="0.01" step="any" value="7.5"></label>
 <label id="vector-offset-field">Diferença mínima · 0–64<input id="vector-offset" type="number" min="0" max="64" step="any" value="7"></label>
 <label id="vector-pivot-field">Separação claro/escuro<input id="vector-pivot" type="number" min="1" max="254" value="128"></label>
 <label id="vector-levels-field">Número de tons<select id="vector-levels"><option>2</option><option>3</option><option>4</option></select></label>
 <label id="vector-band-field">Tom a entalhar<select id="vector-band"></select></label>
</div>
<div class="field-grid">
 <label id="vector-threshold-field">Limiar de tinta · 1–254<input id="vector-threshold" type="number" min="1" max="254" step="1" value="128"></label>
 <label>Área mínima da mancha · mm²<input id="vector-min-area" type="number" min="0" step="any" value="0"></label>
 <label>Grade máxima · pixels<select id="vector-grid"><option>48</option><option>64</option><option>128</option><option>256</option><option>512</option><option selected>1024</option></select></label>
 <label>Espessura do bloco · mm<input id="vector-stock" type="number" min=".001" max="2000" step="any" value="3"></label>
</div>
<label id="vector-invert-field"><input id="vector-invert" type="checkbox"> Vetorizar tons claros</label>
<details><summary>Inspecionar detalhes na escala final</summary>
 <div class="inspection-fields"><label>Fresa em V para comparação<select id="vector-inspect-tool"></select></label>
 <label><input id="vector-overlay" type="checkbox" checked> Mostrar detalhes estreitos e removidos</label></div>
</details></div>`;

export const rasterVectorPreviews=`<div class="vector-previews" id="vector-frames">
 <figure><figcaption>Imagem original</figcaption><canvas id="vector-original" width="340" height="220"></canvas></figure>
 <figure id="vector-prepared-frame" hidden><figcaption id="vector-prepared-caption">Simplificada · tom escolhido em azul</figcaption><canvas id="vector-prepared" width="340" height="220"></canvas></figure>
 <figure><figcaption id="vector-caption">Contornos vetoriais</figcaption><canvas id="vector-preview" width="340" height="220"></canvas></figure>
</div>
<p class="hint" id="vector-legend">Verde: bordas · Azul: linha central · Vermelho: removido · Amarelo: estreito</p>

<p class="hint inspection-help">Vermelho indica manchas ou ramos removidos. Amarelo indica detalhes estreitos para a grade ou a ponta plana. A estimativa usa a largura da ponta na superfície.</p>
<p class="hint" id="vector-hint"></p>`;

function fit(canvas,w,h){
 const scale=Math.min((canvas.width-12)/w,(canvas.height-12)/h);
 return [(canvas.width-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale];
}
function paintSamples(doc,canvas,w,h,mask,pixel){
 const tile=doc.createElement('canvas');tile.width=mask.w;tile.height=mask.h;
 const ctx=tile.getContext('2d'),pixels=ctx.createImageData(mask.w,mask.h);
 for(let i=0;i<mask.w*mask.h;i++)pixel(pixels.data,4*i,i);
 ctx.putImageData(pixels,0,0);
 const target=canvas.getContext('2d');target.imageSmoothingEnabled=false;
 target.drawImage(tile,...fit(canvas,w,h));
}

export function rasterVectorPanel(el,doc,tools,name,refresh){
 const localSession=photoContrastSession(doc,refresh);
 const val=id=>el('vector-'+id).value,num=id=>Number(val(id));
 const show=(id,on)=>{
  const box=el('vector-'+id);box.hidden=!on;
  for(const field of box.querySelectorAll('input,select'))field.disabled=!on;
 };
 const picker=el('vector-inspect-tool');
 for(const tool of tools){
  const o=doc.createElement('option');o.value=tool.tipDiameter;if(!tool.authoredName)o.setAttribute('data-i18n-skip','');o.textContent=tool.name+' · Ø '+tool.tipDiameter+' mm';picker.append(o);
 }
 let oldRaster,oldKey,mask,prepared,narrow,geometry,previousMode='logo';
 const settingsByMode={logo:['1024','0'],tones:['128','0'],local:['256','0.5']};
 function samples(){
  const mode=val('mode')==='logo'?'logo':val('method');
  if(mode!==previousMode){
   settingsByMode[previousMode]=[val('grid'),val('min-area')];
   [el('vector-grid').value,el('vector-min-area').value]=settingsByMode[mode];
   previousMode=mode;
  }
  return num('grid');
 }
 function preview(raster,width,height,bitmap,crop,event){
  const photo=val('mode')==='photo',local=photo&&val('method')==='local',levels=num('levels');
  const bands=el('vector-band');
  if(bands.options.length!==levels){
   const selected=bands.selectedIndex,wasLightest=selected>=0&&selected===bands.options.length-1;bands.replaceChildren();
   for(let i=0;i<levels;i++){
    const o=doc.createElement('option');o.value=i;o.textContent=i===0?'Mais escuro':i===levels-1?'Mais claro':'Tom intermediário '+i;bands.append(o);
   }
   bands.selectedIndex=wasLightest?levels-1:Math.max(0,Math.min(levels-1,selected));
  }
  if(event?.target===el('vector-output'))el('vector-view').value=val('output');
  const output=photo?'edges':val('output'),view=photo?'edges':val('view');
  show('photo-controls',photo);show('prepared-frame',photo);show('logo-controls',!photo);
  for(const id of ['window-field','offset-field'])show(id,local);
  for(const id of ['pivot-field','levels-field','band-field'])show(id,photo&&!local);
  show('threshold-field',!photo);show('invert-field',!photo);show('spur-field',!photo&&(view!=='edges'||output==='center'));
  el('vector-frames').classList.toggle('three',photo);
  el('vector-prepared-caption').textContent=local?'Contraste local · marcas em azul':'Simplificada · tom escolhido em azul';
  el('vector-caption').textContent=view==='edges'?'Contornos vetoriais':view==='center'?'Linha central':'Bordas e linha central';
  el('vector-hint').textContent=local?'Azul indica as marcas mais escuras que a vizinhança. Aumente a diferença mínima para reduzir marcas fracas.':photo?'Apenas o tom escolhido gera contornos. Pixels transparentes ficam no fundo.':'O limiar seleciona a intensidade mínima de tinta. Pixels transparentes ficam no fundo.';
  el('relief-accept').textContent=output==='center'?'Criar linha central':'Criar contornos';
  const original=el('vector-original'),src=original.getContext('2d');
  src.fillStyle='#eee';src.fillRect(0,0,original.width,original.height);
  src.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,...fit(original,width,height));

  const key=JSON.stringify([width,height,photo,val('min-area'),...(photo?[val('method'),val('window'),val('offset'),val('smooth'),val('contrast'),val('pivot'),levels,val('band')]:[val('threshold'),el('vector-invert').checked])]);
  if(raster!==oldRaster||key!==oldKey){
   if(local){
    const response=localSession.get(raster,num('smooth'),el('vector-window').valueAsNumber,width);
    if(!response){
     for(const id of ['vector-preview','vector-prepared']){
      const c=el(id);c.getContext('2d').clearRect(0,0,c.width,c.height);
     }
     return {info:'Preparando contraste local…'};
    }
    prepared=localInkRaster(raster,response,el('vector-offset').valueAsNumber,el('vector-contrast').valueAsNumber);
   }else prepared=photo?simplifyPhotoTones(raster,{smoothing:num('smooth'),contrast:num('contrast'),pivot:num('pivot'),levels,band:num('band')}):null;
   mask=rasterInkMask(prepared??raster,width,height,{threshold:photo?127:el('vector-threshold').valueAsNumber,invert:!photo&&el('vector-invert').checked,minArea:el('vector-min-area').valueAsNumber});
   geometry=new Map();narrow=null;oldRaster=raster;oldKey=key;
  }
  if(photo){
   const c=el('vector-prepared'),ctx=c.getContext('2d');ctx.fillStyle='#eee';ctx.fillRect(0,0,c.width,c.height);
   paintSamples(doc,c,width,height,mask,(d,j,i)=>{
    const selected=(255-prepared.tones[i])*prepared.alpha[i]/255>=127.25,gray=prepared.shades[i];
    d[j]=selected?20:gray;d[j+1]=selected?119:gray;d[j+2]=selected?174:gray;d[j+3]=prepared.alpha[i];
   });
  }
  const settings={unit:'mm',thickness:el('vector-stock').valueAsNumber,name};
  if(!el('vector-stock').checkValidity())throw Error('Confira a espessura do bloco.');
  function read(kind){
   const k=kind+'|'+settings.thickness+(kind==='center'?'|'+val('spur'):'');
   if(geometry.get(kind)?.key!==k){
    try{
     const parsed=kind==='edges'?outlineInkMask(mask):skeletonizeInk(mask,el('vector-spur').valueAsNumber);
     geometry.set(kind,{key:k,parsed,drawing:prepareDXFDrawing(parsed,settings)});
    }catch(e){geometry.set(kind,{key:k,error:e.message});}
   }
   return geometry.get(kind);
  }
  const target=read(output),info=[],canvas=el('vector-preview'),ctx=canvas.getContext('2d');
  ctx.fillStyle='#17252d';ctx.fillRect(0,0,canvas.width,canvas.height);
  const overlay=el('vector-overlay').checked;
  show('legend',overlay||view==='both');
  if(overlay){
   const tip=Number(picker.value)||0;
   if(!narrow||narrow.tip!==tip)narrow={tip,pixels:narrowInkPixels(mask,tip)};
   paintSamples(doc,canvas,width,height,mask,(d,j,i)=>{
    if(mask.removedPixels[i]){d[j]=255;d[j+1]=65;d[j+2]=70;d[j+3]=240;}
    else if(narrow.pixels[i]){d[j]=255;d[j+1]=196;d[j+2]=40;d[j+3]=205;}
   });
  }
  for(const kind of view==='both'?['edges','center']:[view]){
   const item=read(kind);
   if(item.error){info.push(item.error);continue;}
   drawVectorPreview(canvas,item.drawing,[width,height],{clear:false,color:kind==='edges'?'#76e3ae':'#89caff'});
   if(overlay&&kind==='center'){
    const [left,top,w,h]=fit(canvas,width,height);
    ctx.fillStyle=ctx.strokeStyle='#ff4146';
    for(const [x,y] of item.parsed.isolated){
     ctx.beginPath();ctx.arc(left+x*w/width,top+h-y*h/height,2,0,2*Math.PI);ctx.fill();
    }
    for(const path of item.parsed.pruned){
     ctx.beginPath();path.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](left+x*w/width,top+h-y*h/height));ctx.stroke();
    }
   }
  }
  if(target.error)info.push(mask.removed+' manchas removidas',target.error);
  else{
   const g=target.parsed;
   info.unshift(g.vectorPaths.length+(output==='center'?' caminhos centrais':' contornos'),mask.removed+' manchas removidas');
   if(local&&dxfPaths(target.drawing).reduce((n,p)=>n+p.chains[0].length-1,0)>VCARVE_EDGE_LIMIT)
    info.push('Detalhes demais para o Entalhe em V. Aumente a área mínima da mancha ou reduza a grade.');
   if(output==='center')info.push(g.pruned.length+' ramos removidos',g.dots+' pontos isolados sem caminho');
  }
  return {drawing:target.drawing,info:[...new Set(info)].join(' · ')};
 }
 return {samples,preview,close:localSession.close};
}
