import {VCARVE_EDGE_LIMIT} from '../cam/2d/vector-vcarve.js';
import {captionMetric} from '../ui/unit-display.js';
import {validateDXFDrawing} from '../importers/dxf.js';
import {photoContrastSession,localInkRaster} from './photo-local-contrast.js';
import {sampleRasterImage} from './raster-image.js';
import {suggestContour} from './vector-preparation.js';
import {vectorViewport} from './vector-canvas.js';
import {vectorSession} from './vector-session.js';
import {vectorSettings} from './vector-project.js';

// Sample the original pixels before the browser introduces gray edges.
function suggestedQuality(bitmap,crop,raster,doc){
 if(raster.width===crop.w&&raster.height===crop.h)return suggestContour(raster);
 if(crop.w*crop.h<=1600000)return suggestContour(sampleRasterImage(bitmap,Math.max(crop.w,crop.h),doc,crop));
 const side=Math.min(384,crop.w,crop.h);
 if(side>=2)for(const fraction of [.5,.25,.75,0,1]){
  const tile={x:crop.x+Math.round((crop.w-side)*fraction),y:crop.y+Math.round((crop.h-side)*fraction),w:side,h:side};
  if(suggestContour(sampleRasterImage(bitmap,side,doc,tile))==='faithful')return 'faithful';
 }
 return 'original';
}

const photoLines=new Set(['light','balanced','detail','hatch']);
function initialProfile(method){
 const classic=method==='tones'||method==='local',logo=method==='logo';
 return {grid:logo?1024:method==='local'?256:method==='tones'?128:photoLines.has(method)?768:384,
  'min-area':method==='local'?.5:0,cut:method==='fine'?6:6.5,cleanup:10,invert:method==='mixed',
  quality:logo||classic?'original':'compact',tolerance:classic||logo?.035:.105,smooth:4,contrast:1};
}
function outlineInfo(item){
 if(!item?.drawing)return item?.error??'';
 const {topology:t,paths,edges,drawing}=item;
 const info=[paths+(t?' contornos':item.length!=null?' traços':' caminhos centrais'),drawing.segments.length+' segmentos',edges+' arestas'];
 if(t?.verified)info.push(t.components+' regiões preenchidas',t.holes+' vazios',t.islands+' ilhas');
 if(item.junctions!=null)info.push(item.junctions+' junções',item.pruned.length+' ramos removidos',item.isolated.length+' pontos isolados sem caminho');
 if(item.length!=null)info.push(item.length.toFixed(1)+' mm',item.discarded+' trechos descartados');
 return info.join(' · ');
}
function limitWarning(item){
 return item?.edges>VCARVE_EDGE_LIMIT&&item.topology?'Detalhes demais para o Entalhe em V. Aumente a área mínima da mancha ou reduza a grade.':'';
}
function warningList(result){
 if(!result)return [];
 const {target,original,visible={},lowContrast}=result;
 return [...new Set([target?.error,...Object.values(visible).map(v=>v.error),original?.error,limitWarning(target),target?.warning,
  lowContrast&&'Pouco contraste no papel. A preparação original foi mantida.',
  target?.reverted&&'Alguns trechos mantiveram a linha central original.'].filter(Boolean))];
}

export function rasterVectorPanel(el,doc,tools,name,refresh,saved){
 const node=id=>el('vector-'+id),val=id=>node(id).value,num=id=>node(id).valueAsNumber;
 const session=vectorSession(doc),trial=vectorSession(doc),local=photoContrastSession(doc,refresh);
 const settings=new Map();
 let method='logo',focus,started=false,source=0,lastRaster,previousSignature,changed;
 let key,reply,search=0,alternative,comparing=false;
 const viewport=vectorViewport(el,doc,area=>{focus=area;refresh();},refresh);
 const picker=node('inspect-tool');
 for(const [index,tool] of tools.entries()){
  const o=doc.createElement('option');o.value=index;
  if(!tool.authoredName)o.setAttribute('data-i18n-skip','');
  o.textContent=tool.name+' · Ø '+tool.tipDiameter+' mm';picker.append(o);
 }
 const tool=()=>tools[picker.selectedIndex];
 function apply(profile){
  for(const [id,value] of Object.entries(profile)){
   if(id==='invert')node(id).checked=value;
   else node(id).value=value;
  }
 }
 let savedBand;
 if(saved){
  const {method:active,focus:area,band,...values}=saved;
  method=active;started=true;focus=area;savedBand=band;
  node('mode').value=method==='logo'?'logo':'photo';
  if(method!=='logo')node('method').value=method;
  apply({...initialProfile(method),...values});
  if(values.output)node('view').value=values.output;
 }
 function snapshot(){
  const raw={method,focus,invert:node('invert').checked};
  for(const id of ['grid','smooth','band','levels'])raw[id]=Number(val(id));
  for(const id of ['stock','cut','cleanup','min-area','tolerance','contrast','window','offset','pivot','angle','spacing','threshold','spur'])raw[id]=num(id);
  for(const id of ['preparation','output','center','quality'])raw[id]=val(id);
  return vectorSettings(raw);
 }
 function samples(){
  const next=val('mode')==='logo'?'logo':val('method');
  if(next!==method){
   const previous=initialProfile(method);
   for(const id in previous)previous[id]=id==='invert'?node(id).checked:val(id);
   settings.set(method,previous);
   method=next;apply(settings.get(method)??initialProfile(method));
  }
  const trace=photoLines.has(method);
  for(const option of node('grid').options)option.disabled=trace&&Number(option.value)>768;
  return Number(val('grid'));
 }
 function controls(event){
  const logo=method==='logo',trace=photoLines.has(method),layers=method==='layers',mixed=method==='mixed';
  const classic=['tones','local'].includes(method);
  if(event?.target===node('output'))node('view').value=val('output');
  const output=logo?val('output'):trace?'trace':'edges',view=logo?val('view'):output;
  const states={
   'logo-controls':logo,'photo-controls':!logo,'mixed-tools':mixed,unfocus:!!focus,
   'center-fields':logo&&(view!=='edges'||output==='center'),
   'threshold-field':val('preparation')!=='auto','auto-level':val('preparation')==='auto',
   'classic-fields':classic,response:mixed||method==='fine'||layers,'cut-field':!layers,'hatch-fields':method==='hatch',
   'window-field':method==='local','offset-field':method==='local','pivot-field':method==='tones',
   'levels-field':method==='tones','band-field':method==='tones',
   'area-field':!trace&&!layers,'invert-field':!classic&&!layers,
   'contour-fields':!trace&&!layers&&(output==='edges'||view!=='center'),
   'tolerance-field':val('quality')!=='original',inspection:!trace&&!layers,
   check:output==='edges'&&!layers,compare:!layers&&!trace,superpose:!layers
  };
  for(const [id,visible] of Object.entries(states))node(id).hidden=!visible;
  for(const field of node('panel').querySelectorAll('input,select'))field.disabled=!!field.closest('[hidden]');
  if(method==='tones'){
   const bands=node('band'),levels=Number(val('levels'));
   if(bands.options.length!==levels){
    const selected=bands.selectedIndex,light=selected>=0&&selected===bands.options.length-1;bands.replaceChildren();
    for(let i=0;i<levels;i++){
     const o=doc.createElement('option');o.value=i;o.textContent=i===0?'Mais escuro':i===levels-1?'Mais claro':'Tom intermediário '+i;bands.append(o);
    }
    bands.selectedIndex=light?levels-1:Math.max(0,Math.min(levels-1,selected));
   }
   if(savedBand!==undefined){bands.value=savedBand;savedBand=undefined;}
  }
  el('relief-accept').textContent=layers?'Somente prévia':saved?'Aplicar alterações':trace?'Criar traços':output==='center'?'Criar linha central':'Criar contornos';
  node('caption').textContent=layers?'Quatro tons em camadas':trace?'Gravação em Linha':view==='edges'?'Contornos vetoriais':view==='center'?'Linha central':'Bordas e linha central';
  node('legend').hidden=!((states.inspection&&node('overlay').checked)||view==='both');
  return {output,view,trace,layers,canCompare:states.compare,noMask:trace||layers};
 }
 function stopTrial(){
  ++search;cancelLocal?.();trial.close();alternative=null;comparing=false;node('budget').textContent='';node('choice').hidden=true;
 }
 function close(){
  key=reply=null;session.close();local.close();stopTrial();
 }
 function render(frame,result){
  const {raster,output,view,width,height,crop}=frame;
  const target=result?.target;
  const currentLabel=raster.width+' × '+raster.height+' px · '+outlineInfo(target);
  const originalLabel=outlineInfo(result?.original);
  const imageLabel=crop.w+' × '+crop.h+' px · '+captionMetric(width)+' × '+captionMetric(height)+' mm';
  viewport.update({...frame,method,result,alternative:alternative?.result,originalLabel,currentLabel,imageLabel,
   inspect:node('overlay').checked&&!frame.noMask,tip:tool()?.tipDiameter??0,focus:method==='mixed'?focus:null});
  node('auto-level').textContent=result?.threshold?'Limiar calculado · '+result.threshold:'';
  node('counts').textContent=alternative?outlineInfo(alternative.result.target):frame.layers?'Somente prévia':outlineInfo(target);
  const hint=frame.layers?'Camadas sobrepostas apenas para comparação. Escolha um perfil de bordas para importar.':
   method==='mixed'?'Para destacar uma região, clique em Definir foco e arraste na imagem.':
   method==='local'?'Azul indica as marcas mais escuras que a vizinhança. Aumente a diferença mínima para reduzir marcas fracas.':
   method==='tones'?'Apenas o tom escolhido gera contornos. Pixels transparentes ficam no fundo.':
   frame.trace?'As linhas são vetores para gravação com profundidade definida na operação.':
   'Use a roda para ampliar e arraste para mover as duas vistas.';
  node('hint').textContent=hint;
  const warnings=warningList(alternative?.result??result);
  if((alternative&&alternative.result.target.paths!==target.paths)||changed&&target?.topology)warnings.push('A quantidade ou a posição relativa dos contornos mudou. Confira os vazios e as ilhas.');
  if(!warnings.length&&result?.target&&Math.max(crop.w,crop.h)>Math.max(raster.width,raster.height))warnings.push('A grade reduzida pode omitir detalhes pequenos.');
  node('warning').hidden=!warnings.length;node('warning').textContent=warnings.join(' ');
  node('visual').setAttribute('aria-busy',String(!reply||comparing));
  node('feasible').disabled=!reply||comparing||!tool()||!!alternative||!node('stock').checkValidity();
  node('compare').disabled=!!alternative;
  node('caption').classList.toggle('vector-trial',!!alternative);
  node('reference-title').textContent=alternative?'Versão atual':'Referência';
  node('inspect-actions').hidden=!!alternative;
  if(alternative)node('caption').textContent='Alternativa · '+alternative.grid+' px';
 }
 function preview(raster,width,height,bitmap,crop,event){
  if(!started){
   started=true;
   node('quality').value=suggestedQuality(bitmap,crop,raster,doc);
  }
  const frame={...controls(event),raster,width,height,bitmap,crop};
  const {trace,output,view,canCompare}=frame;
  if(lastRaster!==raster){source++;lastRaster=raster;}
  const options={method,minArea:num('min-area'),invert:node('invert').checked};
  if(method==='logo')Object.assign(options,{threshold:num('threshold'),preparation:val('preparation')});
  else if(method==='tones')Object.assign(options,{smoothing:Number(val('smooth')),contrast:num('contrast'),levels:Number(val('levels')),band:Number(val('band')),pivot:num('pivot')});
  else if(method==='local')Object.assign(options,{smooth:Number(val('smooth')),window:num('window'),offset:num('offset'),gain:num('contrast')});
  else if(method==='hatch')Object.assign(options,{angle:num('angle'),spacing:num('spacing')});
  else if(!trace)Object.assign(options,{cut:num('cut'),cleanup:num('cleanup'),focus:method==='mixed'?focus:null});
  const parameters={source,width,height,options,output,view,quality:val('quality'),tolerance:num('tolerance'),
   spur:num('spur'),adjusted:val('center')==='adjusted',compare:canCompare&&viewport.compare};
  const next=JSON.stringify(parameters);
  if(next!==key||event?.target===picker||event?.target===node('stock'))stopTrial();
  if(next!==key){
   key=null;reply=null;render(frame,null);
   if(method==='local'){
    const diff=local.get(raster,options.smooth,options.window,width);
    if(!diff)return {info:'Preparando contraste local…'};
    raster=localInkRaster(raster,diff,options.offset,options.gain);
   }
   key=next;
   session.run({...parameters,raster}).then(response=>{
    if(!response||key!==next)return;
    reply=response;
    const signature=response.result?.target?.topology?.signature;
    changed=signature!=null&&previousSignature!=null&&signature!==previousSignature;
    if(signature!=null)previousSignature=signature;
    refresh();
   });
  }
  const {result,ms,error}=reply??{};
  render(frame,result);
  node('feasible').onclick=async()=>{
   stopTrial();
   const revision=search,inspection={tool:tool(),depth:Math.min(4,num('stock')),tolerance:.1};
   const start=samples(),sizes=[start,...[768,512,384,320,288,256,224,192,160,144,128,112,96,80,64].filter(n=>n<start)];
   const budget=node('budget');
   comparing=true;refresh();
   let reason='',lastSize='';
   try{
    for(const grid of sizes){
     const sampled=grid===start?raster:sampleRasterImage(bitmap,grid,doc,crop);
     const size=sampled.width+' × '+sampled.height+' px';
     if(size===lastSize)continue;
     lastSize=size;
     budget.textContent='Estimando o custo do Entalhe em V… '+size;
     // OpenCV preparation is itself asynchronous. A grid change must run
     // through its own local contrast pass instead of resizing the mask.
     let input=sampled;
     if(method==='local'&&grid!==start){
      const diff=await localTrial(sampled,options,width,revision);
      if(!diff||revision!==search)return;
      input=localInkRaster(sampled,diff,options.offset,options.gain);
     }
     const response=await trial.run({...parameters,compare:false,source:grid,raster:input,output:'edges',view:'edges',inspection});
     if(!response||revision!==search)return;
     const r=response.result;
     if(!r?.cost?.fits){
      if(grid===start)reason=response.error||r?.target?.error||limitWarning(r?.target)||(r?.target?.topology?.verified?'Custo estimado acima do limite.':'Não foi possível verificar a topologia dos contornos.');
      continue;
     }
     const summary=[reason,grid===start?'A grade atual cabe na estimativa.':'Alternativa com menos detalhes. Confira os vazios antes de aplicar.',
      size,r.cost.largest+' arestas na maior região',Math.round(response.ms)+' ms',
      'Estimativa para todas as regiões preenchidas. Confirme o percurso na operação.',
      'T'+inspection.tool.toolNumber+' · '+inspection.tool.vAngle+'° · Z '+inspection.depth+' mm · '+inspection.tolerance+' mm'].filter(Boolean);
     budget.textContent=summary.join(' · ');
     if(grid!==start){alternative={grid,result:r};node('choice').hidden=false;}
     return;
    }
    budget.textContent=reason+' Nenhuma alternativa confirmada. Experimente um recorte ou traços fotográficos.';
   }catch(e){if(revision===search)budget.textContent=e.message;}
   finally{if(revision===search){comparing=false;trial.close();refresh();}}
  };
  if(!reply||comparing)return {info:comparing?'Estimando o custo do Entalhe em V…':'Preparando vetores…'};
  if(error)return {info:error};
  if(frame.layers)return {info:'Somente prévia'};
  if(alternative)return {info:'Escolha entre a versão atual e a alternativa.'};
  const {target,mask,spots,holes}=result;
  if(target.error)return {info:target.error};
  if(!node('stock').checkValidity())return {info:'Confira a espessura do bloco.'};
  const info=[target.paths+(output==='edges'?' contornos':trace?' traços':' caminhos centrais')];
  if(mask)info.push((mask.removed+(spots??0))+' manchas removidas');
  if(holes!=null)info.push(holes+' vazios preenchidos');
  if(output==='center')info.push(target.pruned.length+' ramos removidos',target.isolated.length+' pontos isolados sem caminho');
  info.push(Math.max(1,Math.round(ms))+' ms');
  if(!reply.drawing||reply.drawing.thickness!==num('stock'))reply.drawing=validateDXFDrawing({...target.drawing,name,thickness:num('stock')});
  return {drawing:reply.drawing,settings:snapshot(),info:info.filter(Boolean).join(' · ')};
 }
 let cancelLocal;
 function localTrial(raster,options,width,revision){
  return new Promise((resolve,reject)=>{
   const cv=photoContrastSession(doc,read);
   function done(value,error){
    cv.close();cancelLocal=null;
    if(error)reject(error);else resolve(value);
   }
   function read(){
    try{
     if(search!==revision)return done(null);
     const diff=cv.get(raster,options.smooth,options.window,width);
     if(diff)done(diff);
    }catch(e){done(null,e);}
   }
   cancelLocal=()=>done(null);read();
  });
 }
 node('keep').onclick=()=>{stopTrial();refresh();};
 node('adopt').onclick=()=>{if(alternative){node('grid').value=alternative.grid;stopTrial();refresh();}};
 node('reset').onclick=()=>{apply(initialProfile('mixed'));focus=null;viewport.reset();refresh();};
 node('unfocus').onclick=()=>{focus=null;viewport.reset();refresh();};
 return {samples,preview,suspend:close,close(){close();viewport.close();}};
}
