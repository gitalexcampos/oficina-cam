import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from '../../../src/ui/help-content.js';
import {translateText} from '../../../src/i18n/i18n.js';

// Exercise the real event handlers with a deterministic clock. The small DOM
// double only supplies browser primitives; help resolution and timing are real.
function harness(){
 let now=0,nextTimer=0;
 const timers=new Map(),listeners=new Map();
 class Element {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parentElement=null;this.dataset={};this.attributes=new Map();this.style={};this.hidden=false;this.textContent='';this.id='';this.rect={left:850,right:950,top:200,bottom:230,width:100,height:30};}
  append(...children){for(const child of children){child.parentElement=this;this.children.push(child);}}
  replaceChildren(...children){for(const child of this.children)child.parentElement=null;this.children=[];this.append(...children);}
  setAttribute(name,value){value=String(value);this.attributes.set(name,value);if(name==='id')this.id=value;if(name.startsWith('data-'))this.dataset[name.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;}
  getAttribute(name){return name==='id'?this.id||null:this.attributes.get(name)??null;}
  hasAttribute(name){return name==='hidden'?this.hidden:this.attributes.has(name);}
  removeAttribute(name){this.attributes.delete(name);}
  contains(other){for(let node=other;node;node=node.parentElement)if(node===this)return true;return false;}
  matches(selector){return selector.split(',').some(part=>{part=part.trim();return part==='[hidden]'?this.hidden:part.startsWith('[')?this.hasAttribute(part.slice(1,-1)):this.tagName===part.toUpperCase();});}
  closest(selector){for(let node=this;node;node=node.parentElement)if(node.matches(selector))return node;return null;}
  querySelector(selector){for(const child of this.children){if(child.matches(selector))return child;const match=child.querySelector(selector);if(match)return match;}return null;}
  get isConnected(){return document.body.contains(this);}
  getClientRects(){return this.isConnected&&!this.closest('[hidden]')?[this.rect]:[];}
  getBoundingClientRect(){return this.id==='cam-context-help'?{left:0,right:310,top:0,bottom:260,width:310,height:260}:this.rect;}
 }
 const register=(owner,type,fn,options)=>{const key=owner+':'+type;if(!listeners.has(key))listeners.set(key,[]);listeners.get(key).push({fn,capture:options===true||options?.capture===true});};
 const document={body:new Element('body'),hidden:false,createElement:tag=>new Element(tag),addEventListener:(type,fn,options)=>register('document',type,fn,options),querySelector:selector=>document.body.querySelector(selector)};
 const main=new Element('main');document.body.append(main);
 const window={innerWidth:1280,innerHeight:720,addEventListener:(type,fn,options)=>register('window',type,fn,options),setTimeout(fn,delay){const id=++nextTimer;timers.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>timers.delete(id)};
 let applicationEscapes=0;
 document.addEventListener('keydown',event=>{if(event.key==='Escape')applicationEscapes++;});
 const context={document,window,Element,CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP,MutationObserver:class{observe(){}}};
 vm.createContext(context);
 const source=fs.readFileSync('src/ui/help.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
 vm.runInContext(source+'\ninitContextHelp();',context);
 const popup=document.body.children.find(node=>node.id==='cam-context-help');
 function control(id,tag='input'){const node=new Element(tag);node.id=id;main.append(node);return node;}
 function emit(type,target,extra={},owner='document'){
  const event={target,relatedTarget:null,pointerType:'mouse',buttons:0,clientX:900,clientY:215,defaultPrevented:false,stopped:false,preventDefault(){this.defaultPrevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra};
  for(const capture of [true,false])for(const item of listeners.get(owner+':'+type)??[]){if(event.stopped)break;if(item.capture===capture)item.fn(event);}
  return event;
 }
 function tick(ms){const until=now+ms;for(;;){const due=[...timers].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;const [id,timer]=due;timers.delete(id);now=timer.at;timer.fn();}now=until;}
 return {document,main,control,emit,tick,popup,Element,escapes:()=>applicationEscapes};
}

{
 const h=harness(),field=h.control('diameter');
 h.document.body.classList={contains:name=>name==='tablet'};
 const finger={pointerId:1,pointerType:'touch',isPrimary:true};
 h.emit('pointerdown',field,finger);
 h.tick(650);
 assert.equal(h.popup.hidden,false,'a stationary finger opens the existing tooltip');
 h.emit('pointerup',field,finger);
 assert.equal(h.emit('click',field,finger).defaultPrevented,true,'a hold cannot also trigger the control');
 h.emit('pointerdown',field,finger);
 h.emit('pointermove',field,{...finger,clientX:925});
 h.tick(800);
 assert.equal(h.popup.hidden,true,'scrolling cancels help');
 h.emit('pointerup',field,finger);
 assert.equal(h.emit('click',field,finger).defaultPrevented,false);
}

for(const [id,pattern] of [['roughing2dStrategy',/Desbaste comum.*Adaptativo.*Trocoidal.*automático/s],['adaptive2dMotion',/G64.*G61/s],['adaptive2dHelixDiameter',/centro.*80%/],['adaptive2dRampAngle',/10°/]]){
 const h=harness(),field=h.control(id,id==='roughing2dStrategy'||id==='adaptive2dMotion'?'select':'input');
 h.emit('pointerover',field);h.tick(1500);
 assert.equal(h.popup.hidden,false,id);
 const text=h.popup.children[1].textContent;
 assert.match(text,pattern);
 for(const lang of ['en','es'])assert.notEqual(translateText(text,lang),text,id+' '+lang);
 h.emit('keydown',field,{key:'Escape'});h.emit('keydown',field,{key:'Tab'});h.emit('focusin',field);h.tick(1500);
 assert.equal(field.getAttribute('aria-describedby'),'cam-context-help');
}
{
 const h=harness(),field=h.control('adaptiveStrategy','select'),label=h.control('strategy-label','label');
 label.append(field);
 h.emit('pointerover',field);h.tick(1500);
 assert.equal(h.popup.hidden,false);
 assert.equal(h.popup.children[0].textContent,'Estratégia de desbaste');
 const text=h.popup.children[1].textContent;
 assert.match(text,/Desbaste comum.*contornos.*Adaptativo ajusta.*Trocoidal prioriza arcos.*automático prioriza ciclos em canais/s);
 assert.match(translateText(text,'en'),/Standard roughing.*Adaptive adjusts.*Trochoidal favors arcs.*cycles in slots.*open areas/s);
 assert.match(translateText(text,'es'),/desbaste convencional.*adaptativo ajusta.*trocoidal prioriza arcos.*ciclos en canales.*zonas abiertas/s);
 assert.equal(field.getAttribute('aria-describedby'),'cam-context-help');
}
{
 const h=harness(),field=h.control('adaptiveMotion','select'),label=h.control('motion-label','label');
 label.append(field);
 h.emit('pointerover',label);h.tick(1500);
 assert.equal(h.popup.hidden,false);
 assert.match(h.popup.children[0].textContent,/experimental/);
 const text=h.popup.children[1].textContent;
 assert.match(text,/G64 prioriza a velocidade.*carga.*precisão.*CV/);
 assert.match(text,/híbrido usa G64.*G61.*retrações/);
 assert.match(text,/G61 faz uma parada exata.*mais lento/);
 assert.match(translateText(text,'en'),/G64 prioritizes speed.*CV.*Hybrid uses G64.*G61 stops exactly/s);
 assert.match(translateText(text,'es'),/G64 prioriza la velocidad.*CV.*modo híbrido usa G64.*G61 realiza una parada exacta/s);
 h.emit('keydown',field,{key:'Escape'});assert.equal(h.popup.hidden,true);
 h.emit('keydown',field,{key:'Tab'});h.emit('focusin',field);h.tick(1500);
 assert.equal(field.getAttribute('aria-describedby'),'cam-context-help');
 assert.equal(h.popup.hidden,false);
}
{
 const h=harness(),field=h.control('marginX');
 h.emit('pointerover',field);h.tick(1499);assert.equal(h.popup.hidden,true,'no immediate popup');
 h.tick(1);assert.equal(h.popup.hidden,false,'stationary pointer opens at 1500 ms');
 assert.equal(h.popup.children[0].textContent,CAM_HELP.marginX.title);
 assert.equal(h.popup.getAttribute('role'),'tooltip');
 assert.equal(field.getAttribute('aria-describedby'),'cam-context-help');
 assert.ok(h.popup.children.some(node=>node.className==='cam-help-diagram'),'illustration accompanies relevant field');
}
{
 const h=harness(),field=h.control('step');
 h.emit('pointerover',field);h.tick(1000);h.emit('pointermove',field,{clientX:930});h.tick(1499);assert.equal(h.popup.hidden,true,'movement postpones popup');
 h.tick(1);assert.equal(h.popup.hidden,false);
}
{
 const h=harness(),field=h.control('depth');
 h.emit('pointerover',field);h.tick(1200);h.emit('pointerout',field,{relatedTarget:h.main});h.tick(2000);
 assert.equal(h.popup.hidden,true,'leaving before delay cancels popup');
}
{
 const h=harness(),field=h.control('diameter'),label=h.control('','label');field.disabled=true;label.control=field;
 h.emit('pointerover',label);h.tick(1500);assert.equal(h.popup.hidden,false,'label can describe disabled field');
 assert.equal(h.popup.children[0].textContent,CAM_HELP.diameter.title);
}
{
 const h=harness(),field=h.control('top');
 h.emit('pointerover',field);h.tick(1500);
 h.emit('pointerout',field,{relatedTarget:h.main});h.tick(100);h.emit('pointerover',h.popup);h.tick(500);
 assert.equal(h.popup.hidden,false,'pointer may cross gap into popup without losing it');
 h.emit('pointerout',h.popup,{relatedTarget:h.main});h.tick(221);assert.equal(h.popup.hidden,true,'leaving popup dismisses after grace period');
}
{
 const h=harness(),field=h.control('originRef','select');field.setAttribute('aria-describedby','existing-note');
 h.emit('pointerover',field);h.tick(1500);assert.equal(field.getAttribute('aria-describedby'),'existing-note cam-context-help');
 const event=h.emit('keydown',field,{key:'Escape'});assert.equal(h.popup.hidden,true);assert.equal(h.escapes(),0,'Escape dismisses tooltip before application panel');assert.equal(event.defaultPrevented,true);
 assert.equal(field.getAttribute('aria-describedby'),'existing-note','existing accessible description survives dismissal');
 h.tick(2000);assert.equal(h.popup.hidden,true,'dismissed help does not immediately reappear');
 h.emit('keydown',field,{key:'Escape'});assert.equal(h.escapes(),1,'next Escape remains available to application');
}
{
 const h=harness();h.emit('keydown',h.main,{key:'Tab'});
 const tab=h.control('tab-stock','button');tab.dataset.page='stock';
 h.emit('focusin',tab);h.tick(1500);assert.equal(h.popup.children[0].textContent,CAM_TAB_HELP.stock.title,'keyboard focus supports dynamically inserted tabs');assert.equal(h.popup.hidden,false);
 h.emit('focusout',tab,{relatedTarget:h.main});assert.equal(h.popup.hidden,true);
}
{
 const h=harness(),field=h.control('feed');
 h.emit('pointerover',field);h.tick(1500);h.emit('input',field);assert.equal(h.popup.hidden,true,'typing dismisses help');
 h.emit('pointerout',field,{relatedTarget:h.main});h.emit('pointerover',field);h.tick(1500);h.emit('scroll',h.main);assert.equal(h.popup.hidden,true,'scrolling clears stale position');
}
{
 const h=harness(),field=h.control('rpm');
 h.emit('pointerover',field,{pointerType:'touch'});h.emit('pointermove',field,{pointerType:'touch'});h.tick(3000);assert.equal(h.popup.hidden,true,'touch does not open hover popup');
}
{
 const h=harness(),field=h.control('','input');field.dataset.camHelp='operation-selection';
 h.emit('pointerover',field);h.tick(1500);assert.equal(h.popup.hidden,false,'dynamic tree checkboxes have contextual help');
 assert.equal(h.popup.children[0].textContent,'Selecionar operação');assert.match(h.popup.children[1].textContent,/simulação e na exportação/);
 assert.match(h.popup.children[1].textContent,/\.ofcam/);
}
{
 const h=harness(),field=h.control('sim-show-paths');
 h.emit('pointerover',field);h.tick(1500);assert.equal(h.popup.hidden,false);
 assert.match(h.popup.children[1].textContent,/Começa desmarcado/);assert.match(h.popup.children[1].textContent,/Não altera as operações selecionadas/);
}
{
 const h=harness(),field=h.control('','button');field.dataset.camHelp='parallel';field.disabled=true;
 h.emit('pointerover',field);h.tick(1500);assert.equal(h.popup.hidden,false);
 assert.match(h.popup.children[1].textContent,/não pode ser alterado/);assert.match(h.popup.children[1].textContent,/Nova operação/);
}
{
 const h=harness(),field=h.control('silhouetteSide','select');
 h.emit('pointerover',field);h.tick(1500);
 assert.equal(h.popup.children[0].textContent,'Lado da silhueta');
 assert.match(h.popup.children[1].textContent,/Interna trabalha dentro do contorno inteiro/);
 assert.match(h.popup.children[1].textContent,/Externa trabalha por fora/);
 assert.ok(h.popup.children.some(node=>node.dataset.diagram==='contour-side'),'Side selector shows the inside/outside illustration');
}
{
 const h=harness(),field=h.control('pick-silhouette','button');h.emit('pointerover',field);h.tick(1500);
 assert.equal(h.popup.children[0].textContent,'Silhueta inteira da peça');
 assert.ok(h.popup.children.some(node=>node.dataset.diagram==='contour-side'),'Shared silhouette button shows its geometry help');
}
assert.equal(CAM_COMMAND_HELP.contours2d.title,'Desbaste 2D');
assert.equal(CAM_COMMAND_HELP.profile2d.title,'Contorno 2D');
assert.match(CAM_COMMAND_HELP.profile2d.text,/borda superior.*sem guias nem largura extra/);
assert.match(CAM_COMMAND_HELP.trace.text,/vetorial.*sem rolamento.*rampa.*sulco.*raio/);
assert.match(CAM_HELP.tool.text,/Arredondar bordas.*ponta cortante sem rolamento/i);
for(const item of [CAM_COMMAND_HELP.profile2d,CAM_COMMAND_HELP.trace,CAM_HELP.tool]){
 for(const lang of ['en','es','de','it','fr','ru']){
  assert.notEqual(translateText(item.text,lang),item.text);
  assert.doesNotMatch(translateText(item.text,lang),/arredondar|arredondamento|sem rolamento/i);
 }
}
for(const [id,diagram,scope] of [
 ['face','face',/Múltiplas passagens.*pastilhas.*bloco inteiro.*por fora/],
 ['profile2d','profile',/perfil fechado.*rampa.*profundidades.*guias/],
 ['contours2d','flat-finish',/três estratégias experimentais.*topo reto sem raio/]
]){
 const h=harness(),button=h.control('','button');button.dataset.camHelp=id;
 h.emit('pointerover',button);h.tick(1500);
 const text=h.popup.children[1].textContent;
 assert.match(text,/XYZ.*raio de canto.*cônica de topo reto/);
 assert.match(text,scope);
 assert.ok(h.popup.children.some(node=>node.dataset.diagram===diagram));
 for(const lang of ['en','es','de','it','fr','ru']){
  assert.match(translateText(text,lang),/XYZ/);
  assert.doesNotMatch(translateText(text,lang),/topo reto|de canto/);
 }
}
assert.match(CAM_HELP.tool.text,/XYZ.*raio de canto.*cônica de topo reto.*pastilhas.*bloco inteiro/);
assert.match(CAM_HELP.diameter.text,/diâmetro externo.*ponta plana ou esférica.*pastilhas.*base.*Vc/);
{
 const h=harness(),field=h.control('','button');field.dataset.camHelp='adaptive3d';
 h.emit('pointerover',field);h.tick(1500);
 assert.equal(h.popup.hidden,false);assert.equal(h.popup.children[0].textContent,'Desbaste 3D');
 for(const term of ['0,3 mm','nesta operação','Mergulho','60%','não controla engajamento constante'])assert.ok(h.popup.children[1].textContent.includes(term),'Adaptive help explains '+term);
 assert.ok(h.popup.children.some(node=>node.dataset.diagram==='adaptive3d'),'Adaptive operation retains its own layers/helix illustration');
 assert.match(CAM_HELP.plunge.text,/retorno à altura de corte/);assert.match(CAM_HELP.feed.text,/sem alterar o campo/);
}
{
 const h=harness(),field=h.control('contourHeight','select');
 h.emit('pointerover',field);h.tick(1500);
 assert.equal(h.popup.hidden,false);
 assert.match(h.popup.children[1].textContent,/antecessora imediata na árvore, mesmo desmarcada/);
 assert.match(h.popup.children[1].textContent,/Soma o sobremetal e enquadra na faixa atual/);
 assert.match(h.popup.children[1].textContent,/pendente, recalcule-a; sem antecessora/);
 assert.ok(h.popup.children.some(node=>node.dataset.diagram==='flat-finish'),'Previous-height control illustrates coverage and height');
 assert.equal(CAM_HELP.contourPasses,undefined,'Removed pass count must not remain in contextual help or generated field reference');
 const app=fs.readFileSync('src/index.html','utf8');
 assert.ok(!/id="contourPasses"/.test(app),'Automatic coverage has no count input');
 const options=app.match(/<select id="contourHeight">([\s\S]*?)<\/select>/)?.[1];
 assert.ok(options);
 assert.match(options,/<option value="previous" selected>Operação anterior<\/option>/);
 assert.match(options,/<option value="surface">/);
 assert.match(options,/<option value="lower">/);
}
console.log('PASS: contextual help delay, stationary pointer, cancellation, disabled labels, popup hover, Escape isolation, ARIA preservation, dynamic keyboard tabs, input/scroll dismissal and touch behavior.');
