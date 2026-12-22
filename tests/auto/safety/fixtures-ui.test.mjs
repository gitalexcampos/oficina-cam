import assert from 'node:assert/strict';
import {initFixtureUI} from '../../../src/safety/fixtures-ui.js';
import {setLanguage} from '../../../src/i18n/i18n.js';

setLanguage('pt',{persist:false});
function harness(){
 const nodes=new Map(),events=[];let fixtures=[],busy=false,reject=false,checks=0,origin=[10,20,30];
 function element(tag='div'){
  return {tagName:tag.toUpperCase(),children:[],dataset:{},attributes:{},hidden:false,disabled:false,textContent:'',
   get value(){return this._value??'';},set value(value){this._value=String(value);},
   append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
   setAttribute(key,value){this.attributes[key]=value;},querySelector:selector=>nodes.get(selector.replace(/^#/,'')),
   get innerHTML(){return this.html??'';},set innerHTML(html){this.html=html;for(const match of html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const node=element(match[1]);node.id=match[3];node.hidden=/\bhidden(?:\s|$)/.test(match[2]);nodes.set(node.id,node);}},
   click(){if(!this.disabled)return this.onclick?.();}
  };
 }
 const doc={createElement:element,activeElement:null};
 const ui=initFixtureUI({doc,getFixtures:()=>fixtures,onChange:(next,details)=>{if(reject)throw Error('Falha simulada');fixtures=structuredClone(next);events.push({type:'change',details});},getStock:()=>({min:[-2,-3,-12],max:[80,50,2]}),isBusy:()=>busy,onSelect:id=>events.push({type:'select',id}),onPlace:id=>events.push({type:'place',id}),onCheck:()=>{checks++;},getDisplayPosition:f=>[f.x-origin[0],f.y-origin[1],f.z-origin[2]],fromDisplayPosition:(_f,p)=>p.map((v,i)=>v+origin[i])});
 return {ui,nodes,doc,events,get fixtures(){return fixtures;},set fixtures(value){fixtures=value;},set origin(value){origin=value;},set busy(value){busy=value;},set reject(value){reject=value;},get checks(){return checks;},field:key=>nodes.get('fixture-'+key)};
}

{
 const h=harness();assert.equal(h.field('empty').hidden,false);assert.equal(h.field('form').hidden,true);assert.equal(h.field('check').disabled,true);
 await h.field('add-box').click();assert.equal(h.fixtures.length,1);const box=h.fixtures[0];assert.equal(box.type,'box');assert.equal(box.x,97);assert.equal(box.y,23.5);assert.equal(box.z,-12);assert.equal(box.clearance,2);assert.equal(h.ui.getSelected(),box.id);
 assert.equal(h.field('x').value,'87');assert.equal(h.field('z').value,'-42');assert.equal(h.field('wrap-diameter').hidden,true);assert.equal(h.field('wrap-width').hidden,false);
 h.field('x').value='42';h.field('z').value='-25';await h.field('x').onchange();assert.equal(h.fixtures[0].x,52);assert.equal(h.fixtures[0].z,5,'display positions are converted back into the model frame');
 h.field('name').value='<img src=x onerror=alert(1)>';await h.field('name').onchange();assert.equal(h.field('list').children[0].textContent,'<img src=x onerror=alert(1)>');assert.equal(h.field('list').children[0].innerHTML,'','fixture names never become markup');
 await h.field('add-cylinder').click();assert.equal(h.fixtures.length,2);assert.equal(h.fixtures[1].type,'cylinder');assert.equal(h.field('wrap-diameter').hidden,false);assert.equal(h.field('wrap-width').hidden,true);assert.equal(h.field('wrap-rotation').hidden,true);
 h.field('place').click();assert.equal(h.field('place').attributes['aria-pressed'],'true');assert.equal(h.events.at(-1).id,h.fixtures[1].id);assert.equal(h.field('placement-hint').hidden,false);
 h.ui.setSelected(box.id);assert.equal(h.field('place').attributes['aria-pressed'],'false');assert.ok(h.events.some(e=>e.type==='place'&&e.id===null));
 const before=structuredClone(h.fixtures[0]);await h.field('duplicate').click();assert.equal(h.fixtures.length,3);assert.notEqual(h.fixtures[2].id,before.id);assert.equal(h.fixtures[2].width,before.width);assert.ok(h.fixtures[2].x>before.x);
 await h.field('remove').click();assert.equal(h.fixtures.length,2);assert.equal(h.ui.getSelected(),box.id);h.ui.destroy();
}

{
 const h=harness();await h.field('add-box').click();const before=structuredClone(h.fixtures);
 h.field('width').value='';await h.field('width').onchange();assert.deepEqual(h.fixtures,before);assert.equal(h.field('message').dataset.kind,'error');assert.match(h.field('message').textContent,/dimensões/i);
 h.field('width').value='20';h.field('clearance').value='-1';await h.field('clearance').onchange();assert.deepEqual(h.fixtures,before,'invalid clearance cannot be silently repaired');
 h.ui.refresh({force:true});h.busy=true;h.ui.refresh();assert.equal(h.field('add-cylinder').disabled,true);assert.equal(h.field('place').disabled,true);assert.equal(h.field('name').disabled,true);
 await h.field('width').onchange();assert.deepEqual(h.fixtures,before);assert.match(h.field('message').textContent,/Aguarde/);
 h.busy=false;h.ui.refresh({force:true});h.reject=true;h.field('height').value='30';await h.field('height').onchange();assert.deepEqual(h.fixtures,before);assert.match(h.field('message').textContent,/Falha simulada/);h.ui.destroy();
}

{
 const h=harness();await h.field('add-cylinder').click();const changes=h.events.filter(e=>e.type==='change').length;
 await h.field('check').click();assert.equal(h.checks,1);assert.equal(h.events.filter(e=>e.type==='change').length,changes,'checking is not a geometry edit');
 h.ui.setReport({status:'clear',checkedSegments:120,missingComponents:['holder']});assert.equal(h.field('report').dataset.kind,'warning');assert.match(h.field('report').textContent,/incompleta/);assert.ok(h.field('report-details').children.some(li=>li.textContent.includes('Porta-ferramenta')));
 h.ui.setReport({status:'clear',checkedSegments:120,missingComponents:[]});assert.equal(h.field('report').dataset.kind,'checked');assert.match(h.field('report').textContent,/componentes verificados/);
 h.ui.setReport({status:'collision',collisions:[{fixtureName:'Grampo A',component:'shank',operationName:'Contorno'}]});assert.equal(h.field('report').dataset.kind,'error');assert.equal(h.field('report-details').children[0].textContent,'Contorno · Grampo A · Haste');
 h.ui.setReport({status:'collision',collisions:[{fixtureName:'Grampo A',component:'shank',rapidEnvelope:true}],limitations:['A aproximação da posição real da máquina ao primeiro ponto não está incluída.','Mesa, spindle e movimentos manuais de troca de ferramenta não estão incluídos.','A folga considera o percurso programado; ajustes de G64 do controlador não são simulados.']});assert.equal(h.field('scope').hidden,false);assert.equal(h.field('scope-details').children.length,4);setLanguage('en',{persist:false});assert.match(h.field('scope-details').children[0].textContent,/actual position/);assert.match(h.field('scope-details').children[3].textContent,/beyond the drawn line/);setLanguage('pt',{persist:false});
 h.ui.setReport(null);assert.match(h.field('report').textContent,/ainda não verificados/);
 setLanguage('en',{persist:false});assert.equal(h.field('title').textContent,'Fixtures');assert.match(h.field('notice').textContent,/Recalculate after changing fixtures/);assert.match(h.field('notice').textContent,/leaves material in blocked regions/);assert.equal(h.fixtures[0].name,'Cilindro 1','user data is not translated');
 for(const [lang,title] of Object.entries({es:'Fijaciones',de:'Spannmittel',it:'Staffaggi',fr:'Bridages',ru:'Крепления',tr:'Bağlama elemanları'})){
  setLanguage(lang,{persist:false});assert.equal(h.field('title').textContent,title);
 }
 setLanguage('pt',{persist:false});h.ui.destroy();
}

{
 const h=harness();await h.field('add-box').click();const original=structuredClone(h.fixtures[0]);
 h.origin=[20,30,40];h.ui.refresh();assert.equal(h.field('x').value,String(original.x-20));assert.equal(h.field('z').value,String(original.z-40));
 h.field('height').value='23';await h.field('height').onchange();assert.equal(h.fixtures[0].height,23);assert.deepEqual(['x','y','z'].map(key=>h.fixtures[0][key]),['x','y','z'].map(key=>original[key]),'editing dimensions after an origin change cannot move the fixture');
 // Even without an explicit refresh, a non-position edit preserves model XYZ.
 h.origin=[35,-7,9];h.field('width').value='25';await h.field('width').onchange();assert.equal(h.fixtures[0].width,25);assert.deepEqual(['x','y','z'].map(key=>h.fixtures[0][key]),['x','y','z'].map(key=>original[key]));h.ui.destroy();
}

{
 const h=harness();await h.field('add-box').click();const saved=structuredClone(h.fixtures),changeCount=h.events.filter(e=>e.type==='change').length;
 h.fixtures=[];h.ui.refresh({force:true});assert.equal(h.ui.getSelected(),null);assert.equal(h.field('form').hidden,true);assert.equal(h.field('empty').hidden,false);
 h.fixtures=saved;h.ui.refresh({force:true});assert.equal(h.ui.getSelected(),saved[0].id);assert.equal(h.events.filter(e=>e.type==='change').length,changeCount,'switching project snapshots never writes to either project');
 h.fixtures=Array.from({length:64},(_,i)=>({...saved[0],id:'fixture-'+i}));h.ui.refresh({force:true});await h.field('add-cylinder').click();assert.equal(h.fixtures.length,64);assert.match(h.field('message').textContent,/64/);h.ui.destroy();
}
console.log('PASS: fixture panel add/edit/duplicate/delete, frame conversion, invalid inputs, busy state, project independence, placement, collision status and EN/PT/ES/DE/IT/FR/RU/TR labels.');
