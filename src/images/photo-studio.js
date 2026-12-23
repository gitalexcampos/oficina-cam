import {photoViewport} from './photo-view.js';
import {captionMetric} from '../ui/unit-display.js';
import {photoEncode,photoDecode} from './photo-vcarve.js';
import {translateText} from '../i18n/i18n.js';
import {formatMachiningHours} from '../cam/time-estimate.js';

export const photoStudioFields=`<div class="photo-fields">
 <label>Perfil da foto<select id="photo-profile"><option value="p1">P1 · Equilibrado</option><option value="p2">P2 · Detalhes</option><option value="classic">Clássico</option></select></label>
 <label>Fresa em V<select id="photo-tool" aria-describedby="photo-guide"></select></label>
 <span id="photo-guide" class="hint" hidden></span>
 <div class="field-grid">
  <label>Espaçamento · mm<input id="photo-spacing" type="number" min=".01" max="2000" step="any" required></label>
  <label>Profundidade máxima · mm<input id="photo-depth" type="number" min=".001" max="2000" step="any" required></label>
  <label>Ângulo das linhas · °<input id="photo-angle" type="number" min="-360" max="360" step="any" required></label>
  <label>Contraste<input id="photo-contrast" type="number" min=".1" max="4" step="any" required></label>
 </div>
 <label class="photo-tick"><input id="photo-invert" type="checkbox"> Inverter tons da foto</label>
 <fieldset id="photo-tuning" class="photo-fields">
  <div class="field-grid">
   <label>Manter fixo<select id="photo-lock"><option value="spacing">Passo</option><option value="depth">Profundidade</option></select></label>
   <label>Reserva entre sulcos · mm<input id="photo-reserve" type="number" min="0" max="2000" step="any" required></label>
   <label>Corte mínimo · mm<input id="photo-min-depth" type="number" min=".001" max="2000" step="any" required></label>
   <label>Espessura do bloco · mm<input id="photo-stock" type="number" min=".001" max="2000" step="any" required></label>
  </div>
  <label><input id="photo-filter" type="checkbox"> Filtro suave na escala do passo</label>
  <label><input id="photo-protect" type="checkbox"> Proteger áreas transparentes</label>
  <details><summary>Margens de erro estimadas</summary>
   <div class="field-grid">
    <label>Erro em Z · mm<input id="photo-z-error" type="number" min="0" max="2000" step="any" required></label>
    <label>Acréscimo na ponta · mm<input id="photo-tip-error" type="number" min="0" max="2000" step="any" required></label>
   </div>
   <p>Valores de exemplo. Meça a ponta e teste em um retalho. O cálculo desconta mais 0,002 mm para arredondamento.</p>
  </details>
 </fieldset>
 <div class="photo-section"><strong>Seção dos sulcos</strong>
  <svg viewBox="0 0 264 55" aria-hidden="true"><path id="photo-section" fill="#c79966" stroke="#f3cb93" stroke-width="1.3"/></svg>
  <span id="photo-tip"></span>
 </div>
</div>`;

export const photoStudioPreviews=`<div class="photo-bar">
 <div class="photo-buttons" id="photo-layout"><button type="button" data-layout="both">Lado a lado</button><button type="button" data-layout="left">Referência</button><button type="button" data-layout="right">Resultado</button></div>
 <label class="photo-material">Material do bloco<select id="photo-material"></select></label>
 <div class="photo-buttons"><button type="button" id="photo-minus" aria-label="Afastar">−</button><button type="button" id="photo-fit">Enquadrar</button><button type="button" id="photo-plus" aria-label="Aproximar">+</button><output id="photo-zoom">100%</output></div>
</div>
<div id="photo-frames" data-layout="both">
 <figure id="photo-reference"><figcaption><strong>Referência</strong><div class="photo-buttons" id="photo-source"><button type="button" data-source="image">Imagem original</button><button type="button" data-source="grid">Grade de tons</button></div></figcaption>
  <div class="photo-plane"><canvas tabindex="0" id="photo-original" aria-label="Imagem original"></canvas></div>
  <div class="photo-caption" id="photo-dimensions"></div>
 </figure>
 <figure id="photo-result"><figcaption><strong>Prévia dos sulcos</strong><div class="photo-buttons" id="photo-render"><button type="button" data-render="wood">Madeira</button><button type="button" data-render="coverage">Cobertura</button></div></figcaption>
  <div class="photo-plane"><canvas tabindex="0" id="photo-preview" aria-label="Prévia dos sulcos na madeira"></canvas><span id="photo-progress" role="status">Calculando sulcos…</span></div>
  <div class="photo-caption" id="photo-density"></div>
 </figure>
</div>
<div id="photo-measures">
 <div><span>Passo efetivo</span><strong id="photo-pitch"></strong></div>
 <div><span>Limite Z efetivo</span><strong id="photo-limit"></strong></div>
 <div><span>Largura no preto</span><strong id="photo-width"></strong></div>
 <div><span>Reserva nominal</span><strong id="photo-gap"></strong></div>
 <div><span>Reserva com erros</span><strong id="photo-worst"></strong></div>
 <div><span>Tempo estimado</span><strong id="photo-duration"></strong></div>
</div>
<p id="photo-meaning" class="hint"></p><div id="photo-warning" role="status" hidden></div>`;

const profiles={classic:[.9,.6],p1:[.9,.545],p2:[.8,.455]};
const mm=n=>captionMetric(n)+' mm';

export function photoStudio(el,doc,context,refresh){
 const node=id=>el('photo-'+id),read=id=>node(id).valueAsNumber;
 const saved=context.edit?.photo,prior=saved?.finish;
 const material=node('material');
 const initial=context.appearance?.material;
 material.value=initial;
 const inherited=!!material.value;
 if(!inherited)material.value='pine';
 let picked=false;
 const viewport=photoViewport(el,doc,context.appearance);
 // Appearance is a view preference. Do not start a worker or reset the
 // engraving when changing wood. Commit the preference only on acceptance.
 material.oninput=event=>{event.stopPropagation();picked=true;viewport.paint();};
 const mode=saved?prior?.mode??'classic':'p1';
 node('profile').value=mode;
 node('spacing').value=saved?.spacing??profiles[mode][0];
 node('depth').value=context.edit?.depth??profiles[mode][1];
 node('angle').value=saved?.angle??0;node('contrast').value=saved?.contrast??1;
 node('invert').checked=saved?.invert??false;node('stock').value=context.bounds?.[2]??3;
 node('stock').readOnly=!!context.edit;
 node('lock').value=prior?.lock??'spacing';node('reserve').value=prior?.reserve??.1;
 node('min-depth').value=prior?.minDepth??.06;node('filter').checked=prior?.filter??true;
 node('protect').checked=prior?.protect??true;node('z-error').value=prior?.zError??.04;
 node('tip-error').value=prior?.tipError??.02;
 const presets=new Map();
 let current=mode,timer,worker,lastRaster,pixels,grid,signature,reply;
 function abort(){
  clearTimeout(timer);worker?.terminate();worker=undefined;signature=reply=null;
 }
 function reset(busy=false){
  node('visual').setAttribute('aria-busy',String(busy));node('progress').hidden=!busy;
  node('warning').hidden=true;node('density').textContent='';node('meaning').textContent='';
  node('dimensions').textContent='';
  node('section').removeAttribute('d');node('tip').textContent='';
  for(const value of node('measures').querySelectorAll('strong'))value.textContent='—';
  viewport.clear();
 }
 function suspend(){abort();reset();}
 function request(parameters){
  abort();reset(true);signature=parameters.key;
  viewport.update(parameters.reference);
  timer=setTimeout(()=>{
   try{
    const active=context.createPhotoWorker();worker=active;
    const done=data=>{
     if(worker!==active)return;
     active.terminate();worker=undefined;reply=data;refresh();
    };
    active.onmessage=event=>{if(!event.data.progress)done(event.data);};
    active.onerror=e=>{e.preventDefault();done({error:'Falha ao calcular a prévia da foto.'});};
    active.onmessageerror=()=>done({error:'Falha ao calcular a prévia da foto.'});
    active.postMessage({task:'photo-preview',...context.photoJob(parameters.choice)});
   }catch(error){worker?.terminate();worker=undefined;reply={error:error.message};refresh();}
  },90);
 }
 function section(g,tool){
  const scale=Math.min(106/Math.max(g.spacing,g.width),36/g.depth);
  const half=g.width*scale/2,tip=tool.tipDiameter*scale/2,z=g.depth*scale+7;
  const a=132-g.spacing*scale/2,b=264-a;
  const inGap=g.gap>=0?'L'+(a+half)+' 7 H'+(b-half):'L132 '+Math.min(z,7-g.gap*scale/(2*g.slope));
  node('section').setAttribute('d','M2 52 V7 H'+(a-half)+' L'+(a-tip)+' '+z+' H'+(a+tip)+' '+inGap+' L'+(b-tip)+' '+z+' H'+(b+tip)+' L'+(b+half)+' 7 H262 V52 Z');
  node('tip').textContent=tool.vAngle+'° · '+translateText('ponta Ø')+' '+mm(tool.tipDiameter);
 }
 function preview({bitmap,crop,raster,widthMM,height,tool}){
  if(!tool)throw Error('Cadastre uma fresa em V na Biblioteca.');
  const guide=tool.vAngle===60&&tool.tipDiameter===.1?'Referência dos perfis P1 e P2 para fotos.':
   tool.vAngle===30?'Sulcos finos. Confira o contraste nas sombras.':
   tool.vAngle===90?'Sulcos largos. Confira a reserva e o limite de profundidade.':'';
  node('guide').hidden=!guide;node('guide').textContent=guide;
  const profile=node('profile').value,classic=profile==='classic';
  if(profile!==current){
   presets.set(current,[node('spacing').value,node('depth').value]);current=profile;
   [node('spacing').value,node('depth').value]=presets.get(profile)??profiles[profile];
  }
  node('tuning').hidden=node('tuning').disabled=classic;
  if(context.bounds&&(widthMM>context.bounds[0]+1e-8||height>context.bounds[1]+1e-8))throw Error('A área da foto deve caber no bloco atual.');
  if(![...node('panel').querySelectorAll('input')].every(input=>input.checkValidity()))throw Error('Revise os valores da foto antes de calcular.');
  if(lastRaster!==raster){
   abort();lastRaster=raster;grid=raster;
   const reuse=saved&&['x','y','w','h'].every(k=>saved.crop[k]===crop[k]);
   if(reuse){
    pixels=saved.pixels;
    const data=photoDecode(pixels);
    grid={...raster,tones:new Uint8Array(raster.tones.length),alpha:new Uint8Array(raster.alpha.length)};
    for(let i=0;i<grid.tones.length;i++){grid.tones[i]=data[2*i];grid.alpha[i]=data[2*i+1];}
   }else{
    const data=new Uint8Array(raster.tones.length*2);
    for(let i=0;i<raster.tones.length;i++){data[2*i]=raster.tones[i];data[2*i+1]=raster.alpha[i];}
    pixels=photoEncode(data);
   }
  }
  const photo={sourceWidth:bitmap.width,sourceHeight:bitmap.height,crop,widthMM,cols:raster.width,rows:raster.height,
   angle:read('angle'),spacing:read('spacing'),contrast:read('contrast'),invert:node('invert').checked};
  if(!classic)photo.finish={version:1,mode:profile,lock:node('lock').value,reserve:read('reserve'),zError:read('z-error'),
   tipError:read('tip-error'),minDepth:read('min-depth'),filter:node('filter').checked,protect:node('protect').checked};
  const depth=read('depth'),thickness=classic?context.bounds?.[2]??Math.max(3,Math.ceil(depth+1)):read('stock');
  const key=JSON.stringify([node('tool').value,photo,depth,thickness]);
  photo.pixels=pixels;
  const choice={mode:'photo',photo,tool,depth,thickness};
  if(key!==signature)request({key,choice,reference:{bitmap,crop,raster:grid,plan:{width:widthMM,height,paths:[]}}});
  node('dimensions').textContent=crop.w+' × '+crop.h+' px · '+captionMetric(widthMM)+' × '+mm(height)+' · '+raster.width+' × '+raster.height;
  if(!reply)return {info:'Calculando sulcos…'};
  if(reply.error)throw Error(reply.error);
  const {plan,duration,short,shallow}=reply,g=plan.geometry;
  node('visual').setAttribute('aria-busy','false');node('progress').hidden=true;
  viewport.update({bitmap,crop,raster:grid,plan,tool,spacing:g.spacing,thickness});
  section(g,tool);
  const warnings=[];
  if(g.spacing>photo.spacing+1e-8)warnings.push('Passo ampliado para preservar a reserva.');
  if(g.depth<depth-.00001)warnings.push('Profundidade limitada pela reserva, pela ferramenta ou pelo bloco.');
  if(g.gap<0)warnings.push('Os sulcos podem se sobrepor.');
  else if(g.gap<.1)warnings.push('Filetes estreitos. Confira o resultado em um retalho.');
  else if(!classic&&g.worstGap<.1)warnings.push('A reserva com erros fica abaixo de 0,1 mm. Confira os filetes em um retalho.');
  if(plan.protectedSamples)warnings.push('Corte limitado junto à transparência da grade.');
  if(short)warnings.push(translateText('Segmentos abaixo de 0,1 mm')+' · '+short);
  if(shallow)warnings.push(translateText('Segmentos dentro do erro em Z')+' · '+shallow);
  if(!classic&&g.coverage<.66)warnings.push('Cobertura baixa. Confira o contraste dos tons escuros.');
  node('warning').hidden=!warnings.length;
  node('warning').textContent=warnings.map(s=>translateText(s)).join(' ');
  for(const [id,n] of Object.entries({pitch:g.spacing,limit:g.depth,width:g.width,gap:g.gap}))node(id).textContent=mm(n);
  node('worst').textContent=classic?'—':mm(g.worstGap);
  node('gap').classList.toggle('photo-risk',g.gap<.1);
  node('worst').classList.toggle('photo-risk',!classic&&g.worstGap<.1);
  node('duration').textContent=formatMachiningHours(duration);
  node('density').textContent=(100*g.coverage).toFixed(1)+'% · '+translateText('cobertura máxima')+' · '+captionMetric(1/g.spacing,2,true)+' '+translateText('sulcos/mm')+' · '+captionMetric(raster.width/widthMM,2,true)+' px/mm';
  node('meaning').textContent=classic?'A transparência interrompe o eixo da linha. Confira a largura da ponta.':
   profile==='p2'?'P2 reduz marcas nos tons claros e pode aumentar as entradas. Confira a prévia em um retalho.':
   'P1 equilibra detalhes e reserva entre sulcos. A madeira é ilustrativa. Teste em um retalho.';
  return {choice,info:plan.points+' '+translateText('pontos')+' · '+plan.paths.length+' '+translateText('trechos')+' · '+translateText('bloco plano de')+' '+mm(thickness)};
 }
 return {
  preview,suspend,
  // An older project may have an explicitly selected non-wood material.
  get material(){return picked||inherited||!saved||initial==='default'?material.value:null;},
  close(){abort();viewport.close();}
 };
}
