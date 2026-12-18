import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initMaterialPresets} from '../../../src/tools/material-presets-ui.js';

// The real UI handlers receive only current-operation access. Saved operations
// and library data are deliberately separate to detect accidental mutation.
function harness({getMaterials}={}){
 const nodes=new Map(),applications=[],requests=[],libraryVisits=[];
 let busy=false,failure=null,blocked=null,invalid=false;
 const current={operation:'parallel',tool:'tapered-ball',diameter:1,flute:20,flutes:2,reach:40,taperAngle:4.18,feed:1800,plunge:300,rpm:18000,step:.1,depth:2,safe:10,allowance:.2,toolNumber:3};
 const saved=[structuredClone(current)],library=structuredClone(current);
 function element(tag='div'){
  return {tagName:tag.toUpperCase(),children:[],attributes:{},dataset:{},value:'',textContent:'',hidden:false,disabled:false,
   setAttribute(name,value){this.attributes[name]=String(value);},getAttribute(name){return this.attributes[name]??null;},
   append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
   querySelector(selector){return nodes.get(selector.replace(/^#/,''))??null;},
   click(){if(!this.disabled)this.onclick?.();},
   set innerHTML(html){for(const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const node=element(match[1]);node.id=match[3];for(const attr of match[2].matchAll(/([\w-]+)="([^"]*)"/g))node.setAttribute(attr[1],attr[2]);node.hidden=/\bhidden(?:\s|$)/.test(match[2]);node.disabled=/\bdisabled(?:\s|$)/.test(match[2]);node.value=node.getAttribute('value')??'';nodes.set(node.id,node);}}
  };
 }
 const root=element();root.id='material-presets';nodes.set(root.id,root);
 globalThis.document={createElement:element,getElementById:id=>nodes.get(id)??null};
 const ui=initMaterialPresets({getCurrent:()=>current,isBusy:()=>busy,getMaterials,
  getPreset(material,p,options){requests.push({material,p:structuredClone(p),options:{...options}});if(blocked)return {blocked};if(!Number.isInteger(options.flutes)||options.flutes<1||options.flutes>8)throw Error('Informe as arestas reais da ferramenta.');return {changes:invalid?{diameter:2}:{feed:Math.round(300*p.diameter*options.flutes),rpm:16000,plunge:150,step:p.diameter*.08},notes:['Ponto de partida para acabamento já desbastado.'],sources:[{title:'Fabricante',url:'https://example.com/tool-data'},{title:'Não deve virar link',url:'javascript:alert(1)'}]};},
  applyPreset(changes){if(failure)throw Error(failure);applications.push(changes);Object.assign(current,changes);},openLibrary:material=>libraryVisits.push(material)
 });
 return {nodes,ui,current,saved,library,requests,applications,libraryVisits,set busy(value){busy=value;},set failure(value){failure=value;},set blocked(value){blocked=value;},set invalid(value){invalid=value;},
  choose(value){nodes.get('material-preset-select').value=value;nodes.get('material-preset-select').onchange();},
  flutes(value){current.flutes=value;ui.refresh();}
 };
}

{
 const h=harness(),n=h.nodes,before=structuredClone(h.current);
 assert.equal(h.requests.length,0,'startup must not pick a material');assert.equal(h.applications.length,0);assert.equal(n.get('material-preset-apply').disabled,true);
 assert.equal(n.get('material-preset-select').value,'');assert.equal(n.get('material-preset-select').children.length,6);
 assert.equal(n.has('material-preset-flutes'),false,'the preset has no separate temporary tooth-count input');assert.equal(n.get('material-preset-message').getAttribute('role'),'status');assert.equal(n.get('material-preset-message').hidden,true);
 for(const id of ['material-preset-context','material-preset-flutes-hint','material-preset-preview','material-preset-values','material-preset-notes','material-preset-sources'])assert.equal(n.has(id),false,'compact controls omit explanatory text, preview tables and reference sections');
 h.choose('hardwood');assert.equal(h.requests.at(-1).material,'hardwood');assert.equal(h.requests.at(-1).options.flutes,2);
 assert.equal(h.applications.length,0);assert.deepEqual(h.current,before,'selecting a material is preview-only');assert.equal(n.get('material-preset-apply').disabled,false);
 assert.equal(n.get('material-preset-message').hidden,true,'valid selection needs no extra text');n.get('material-preset-library').click();assert.deepEqual(h.libraryVisits,['hardwood']);assert.equal(h.applications.length,0,'opening the full preset editor does not apply');
 h.flutes(3);assert.equal(h.requests.at(-1).options.flutes,3);assert.equal(h.applications.length,0);
 n.get('material-preset-apply').click();assert.equal(h.applications.length,1);assert.equal(h.current.feed,900);assert.equal(h.current.step,.08);
 assert.deepEqual(h.saved,[before]);assert.deepEqual(h.library,before);assert.equal(h.current.diameter,before.diameter);assert.equal(h.current.safe,before.safe);assert.equal(h.current.allowance,before.allowance);assert.equal(h.current.toolNumber,before.toolNumber);
 assert.equal(n.get('material-preset-message').hidden,true,'successful apply keeps the compact form free of explanatory text');
 h.ui.refresh();assert.equal(h.applications.length,1,'UI refresh never reapplies a preset');
 h.ui.reset();assert.equal(n.get('material-preset-select').value,'');assert.equal(n.get('material-preset-apply').disabled,true);assert.equal(h.current.feed,900);
}

// A changed cutter/operation invalidates the evaluated selection. Apply requires
// a second explicit click after telling the user to review the changed preset.
{
 const h=harness(),n=h.nodes;h.choose('softwood');h.current.diameter=4;
 n.get('material-preset-apply').click();assert.equal(h.applications.length,0);assert.match(n.get('material-preset-message').textContent,/mudou/);assert.equal(h.requests.at(-1).p.diameter,4);
 n.get('material-preset-apply').click();assert.equal(h.applications.length,1);assert.equal(h.current.feed,2400);
 h.current.operation='rough';h.ui.refresh();assert.equal(h.requests.at(-1).p.operation,'rough');assert.equal(h.applications.length,1);
}

// Legacy snapshots infer the established two-edge default without adding or
// rewriting a field. Changing the registered count is a fresh tool context.
{
 const h=harness(),n=h.nodes;delete h.current.flutes;h.choose('plywood');
 assert.equal(h.requests.at(-1).options.flutes,2);assert.equal(Object.hasOwn(h.current,'flutes'),false);
 h.current.flutes=1;n.get('material-preset-apply').click();assert.equal(h.applications.length,0);assert.equal(h.requests.at(-1).options.flutes,1);
 n.get('material-preset-apply').click();assert.equal(h.applications.length,1);assert.equal(h.current.feed,300);assert.equal(h.current.flutes,1);assert.equal(Object.hasOwn(h.applications[0],'flutes'),false);
}

{
 const h=harness(),n=h.nodes;h.choose('aluminum');h.busy=true;h.ui.refresh();assert.equal(n.get('material-preset-apply').disabled,true);
 n.get('material-preset-apply').onclick();assert.equal(h.applications.length,0);assert.match(n.get('material-preset-message').textContent,/Aguarde/);
 h.busy=false;h.ui.refresh();h.failure='Operação indisponível durante a leitura do arquivo.';n.get('material-preset-apply').click();assert.equal(h.applications.length,0);assert.equal(n.get('material-preset-message').dataset.kind,'error');assert.match(n.get('material-preset-message').textContent,/leitura do arquivo/);
 h.failure=null;h.blocked='Esta fresa não possui dados para alumínio.';h.ui.refresh();assert.equal(n.get('material-preset-apply').disabled,true);assert.match(n.get('material-preset-message').textContent,/dados para alumínio/);
 h.blocked=null;h.invalid=true;h.ui.refresh();assert.equal(n.get('material-preset-apply').disabled,true);assert.match(n.get('material-preset-message').textContent,/parâmetro inválido/);
 h.invalid=false;h.flutes(NaN);assert.equal(n.get('material-preset-apply').disabled,true);assert.match(n.get('material-preset-message').textContent,/arestas reais/);
 h.choose('');assert.equal(n.get('material-preset-message').hidden,true);assert.equal(n.get('material-preset-apply').disabled,true);assert.equal(h.applications.length,0);
}

// Custom material options track the current cutter, without applying anything
// when saved presets are added, renamed, or disappear from that cutter.
{
 let materials=[{id:'softwood',label:'Madeira'},{id:'custom-bronze',label:'Bronze de teste'}];
 const h=harness({getMaterials:()=>materials}),n=h.nodes,select=n.get('material-preset-select');
 assert.equal(select.children.length,3);h.choose('custom-bronze');assert.equal(h.requests.at(-1).material,'custom-bronze');
 materials=[...materials,{id:'custom-resin',label:'Resina'}];h.ui.refresh();assert.equal(select.value,'custom-bronze');assert.equal(select.children.length,4);assert.equal(h.applications.length,0);
 materials=materials.map(item=>item.id==='custom-bronze'?{...item,label:'Bronze revisado'}:item);h.ui.refresh();assert.equal(select.value,'custom-bronze');assert.equal(select.children[2].textContent,'Bronze revisado');
 n.get('material-preset-apply').click();assert.equal(h.applications.length,1);
 materials=[{id:'softwood',label:'Madeira da outra fresa'}];h.current.libraryToolId='different-tool';h.ui.refresh();assert.equal(select.value,'');assert.equal(n.get('material-preset-apply').disabled,true);assert.equal(h.applications.length,1);
 materials.push({id:'custom-new',label:'Novo material'});h.ui.choose('custom-new');assert.equal(select.value,'custom-new');assert.equal(n.get('material-preset-apply').disabled,false);
}
const html=fs.readFileSync('src/index.html','utf8');assert.match(html,/<section><h2><b>05<\/b> Ferramenta e corte<\/h2><div id="material-presets"><\/div>/);
const uiSource=fs.readFileSync('src/tools/material-presets-ui.js','utf8');assert.match(uiSource,/<h3>Presets para esta operação<\/h3>/);assert.doesNotMatch(uiSource,/Presets desta fresa|material-preset-preview|material-preset-context|material-preset-notes/);
console.log('PASS: material preset stored flute count with legacy fallback, preview-only selection, explicit operation-only apply, fresh-context confirmation, blocked/invalid/busy states, inline failures, compact operation controls and reset.');
