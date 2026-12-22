import assert from 'node:assert/strict';
import {initMachineLibraryUI} from '../../../src/machines/machine-library-ui.js';
import {defaultMachineProfile,defaultProjectMachine} from '../../../src/machines/machine-profile.js';
import {readMachineLibrary,saveLibraryMachine,serializeMachineLibrary} from '../../../src/machines/machine-library.js';

function harness(getLanguage){
 const nodes=new Map(),data=new Map(),listeners=new Map(),applied=[];let current=defaultProjectMachine(),busy=false;
 const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 function element(tag='div'){return {tagName:tag.toUpperCase(),children:[],attributes:{},dataset:{},textContent:'',hidden:false,disabled:false,get value(){return this._value??'';},set value(v){this._value=String(v);},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},setAttribute(k,v){this.attributes[k]=v;},querySelector:s=>nodes.get(s.replace(/^#/,'')),get innerHTML(){return this.html??'';},set innerHTML(html){this.html=html;for(const m of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const el=element(m[1]);el.id=m[3];el.hidden=/\bhidden(?:\s|$)/.test(m[2]);nodes.set(el.id,el);}},click(){if(!this.disabled)return this.onclick?.();}};}
 globalThis.document={createElement:element};globalThis.window={addEventListener:(key,fn)=>listeners.set(key,fn)};
 // The hidden A-axis hardware form stays lazy. Reading XYZ edits must keep
 // the validated A snapshot without loading the optional renderer.
 globalThis.IntersectionObserver=class{observe(){} disconnect(){}};
 const ui=initMachineLibraryUI({getLanguage,storage,getCurrent:()=>current,onApply:value=>{current=structuredClone(value);applied.push(value);},isBusy:()=>busy});
 return {ui,nodes,data,storage,listeners,applied,get current(){return current;},set current(v){current=v;},set busy(v){busy=v;},field:key=>nodes.get('machine-'+key),apply:()=>nodes.get('machine-form').onsubmit({preventDefault(){}})};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
{
 const h=harness();assert.equal(h.field('list').value,'default-machine-xyza');assert.equal(h.field('name').value,'CNC XYZ + A');assert.equal(h.field('maxFeed').value,'3000');assert.equal(h.field('acceleration').value,'150');assert.equal(h.field('x-maxFeed').value,'');
 assert.equal(h.field('rotary').checked,true);
 h.field('maxFeed').value='1800';h.field('acceleration').value='80';h.field('z-acceleration').value='35';h.field('junctionDeviation').value='0';h.field('toolChangeSeconds').value='20';h.apply();await tick();
 assert.equal(h.current.maxFeed,1800);assert.deepEqual(h.current.axes,{z:{acceleration:35}});assert.equal(h.current.junctionDeviation,0);assert.equal(h.current.toolChangeSeconds,20);assert.equal(readMachineLibrary(h.storage)[0].maxFeed,3000,'project changes are independent of the library');
 assert.deepEqual(h.current.rotaryA,defaultProjectMachine().rotaryA);
 const saved=structuredClone(h.current);h.field('maxFeed').value='';h.apply();await tick();assert.deepEqual(h.current,saved);assert.match(h.field('message').textContent,/Avanço máximo/);
 h.field('maxFeed').value='1800';await h.field('save').click();assert.equal(readMachineLibrary(h.storage)[0].maxFeed,1800);assert.equal(h.applied.length,1,'library save does not reapply or change project timing');
 h.field('z-acceleration').value='';h.apply();await tick();assert.equal(h.current.axes,undefined,'blank per-axis input inherits global values');
 h.busy=true;h.field('acceleration').value='20';h.apply();await tick();assert.equal(h.current.acceleration,80);assert.match(h.field('message').textContent,/Aguarde/);
}
{
 const h=harness();await h.field('new').click();assert.equal(h.field('name').value,'');h.field('name').value='Router oficina';h.field('maxFeed').value='2500';await h.field('save').click();const record=readMachineLibrary(h.storage).find(v=>v.name==='Router oficina');assert.ok(record?.id);assert.equal(h.current.name,'CNC XYZ + A');h.apply();await tick();assert.equal(h.current.name,'Router oficina');
 h.field('delete').click();assert.equal(h.field('delete-confirm').hidden,false);h.field('delete-no').click();assert.equal(h.field('delete-confirm').hidden,true);assert.equal(readMachineLibrary(h.storage).length,2);
 h.field('delete').click();await h.field('delete-yes').click();assert.equal(readMachineLibrary(h.storage).length,1);assert.equal(h.current.name,'Router oficina');h.ui.resetToProject();assert.equal(h.field('list').value,'');assert.equal(h.field('maxFeed').value,'2500','project snapshot survives a missing library registration');
 h.current={...defaultMachineProfile(),name:'Máquina de outro PC',axes:{x:{maxFeed:900}}};h.ui.resetToProject();assert.equal(h.field('x-maxFeed').value,'900');assert.equal(h.field('z-maxFeed').value,'');assert.equal(readMachineLibrary(h.storage).length,1,'opening a project does not import its snapshot into the library');
 assert.equal(h.field('rotary').checked,false,'a legacy XYZ project does not inherit the factory A configuration');
}
{
 const h=harness(),original=readMachineLibrary(h.storage)[0];h.field('acceleration').value='90';saveLibraryMachine(h.storage,{...original,acceleration:120},original);h.listeners.get('storage')({key:null});await tick();assert.equal(h.field('acceleration').value,'90','another tab does not overwrite the editor');await h.field('save').click();assert.match(h.field('message').textContent,/outra aba/);assert.equal(readMachineLibrary(h.storage)[0].acceleration,120);assert.equal(h.current.acceleration,150);
 h.field('list').value=original.id;h.field('list').onchange();assert.equal(h.field('acceleration').value,'120');assert.equal(h.current.acceleration,150,'selecting a library record is a preview until Apply');
}
{
 const h=harness(),snapshot=structuredClone(h.current),raw=serializeMachineLibrary([{...defaultMachineProfile(),id:'imported',name:'Máquina importada',rapidFeed:2200}]);
 await h.field('import').onchange({target:{files:[{size:raw.length,text:async()=>raw}],value:'backup.json'}});assert.equal(readMachineLibrary(h.storage).length,2);assert.deepEqual(h.current,snapshot,'import never replaces the selected project machine');
 const before=readMachineLibrary(h.storage);await h.field('import').onchange({target:{files:[{size:3,text:async()=>'{xx'}],value:'broken.json'}});assert.deepEqual(readMachineLibrary(h.storage),before);assert.equal(h.field('message').dataset.kind,'error');
}
{
 const h=harness();assert.equal(h.field('holderDiameter').value,'28');assert.equal(h.field('holderLength').value,'35');
 assert.match(h.ui.element.innerHTML,/<h3>Porta-ferramenta<\/h3>/);
 for(const key of ['holderDiameter','holderLength'])assert.doesNotMatch(h.ui.element.innerHTML.match(new RegExp('<input id="machine-'+key+'"[^>]*>'))[0],/required/,'unmeasured holder fields stay optional');
 h.field('holderDiameter').value='52';h.field('holderLength').value='68';h.apply();await tick();
 assert.equal(h.current.holderDiameter,52);assert.equal(h.current.holderLength,68);assert.match(h.field('message').textContent,/recalcule os percursos/);
 assert.equal(readMachineLibrary(h.storage)[0].holderDiameter,28,'Apply does not silently edit the library');
 await h.field('save').click();assert.equal(readMachineLibrary(h.storage)[0].holderLength,68);
 h.field('holderDiameter').value='0';h.apply();await tick();assert.equal(h.current.holderDiameter,52);assert.match(h.field('message').textContent,/Diâmetro do porta-ferramenta/);
 h.field('holderDiameter').value='';h.field('holderLength').value='';h.apply();await tick();
 assert.equal(h.current.holderDiameter,null);assert.equal(h.current.holderLength,null,'clear is intentional unknown, not an inherited tool value');
 h.ui.resetToProject();assert.equal(h.field('holderDiameter').value,'');assert.equal(h.field('holderLength').value,'');
 h.field('maxFeed').value='2400';h.apply();await tick();assert.match(h.field('message').textContent,/percursos e G-code preservados/,'motion-only apply still reports preserved geometry');
}
{
 const h=harness(),panel=h.field('tapping-fields'),enabled=h.field('tapping');
 assert.equal(enabled.checked,false);assert.ok(panel.hidden&&panel.disabled);
 enabled.checked=true;enabled.onchange();assert.ok(!panel.hidden&&!panel.disabled);
 for(const key of ['minRPM','maxRPM','overrun'])assert.equal(h.field('tapping-'+key).value,'');
 const tapping={controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:500,overrun:.8};
 for(const key of ['minRPM','maxRPM','overrun'])h.field('tapping-'+key).value=tapping[key];
 for(const key of ['synchronized','positionFeedback','reversible']){
  h.apply();await tick();assert.equal(h.current.tapping,undefined);assert.match(h.field('message').textContent,/G33\.1/);
  h.field('tapping-'+key).checked=true;
 }
 h.apply();await tick();assert.deepEqual(h.current.tapping,tapping);assert.match(h.field('message').textContent,/macho/);
 assert.equal(readMachineLibrary(h.storage)[0].tapping,undefined);
 await h.field('save').click();assert.deepEqual(readMachineLibrary(h.storage)[0].tapping,tapping);
 enabled.checked=false;enabled.onchange();assert.ok(panel.hidden&&panel.disabled);
 h.apply();await tick();assert.equal(h.current.tapping,undefined);assert.equal(h.field('tapping-synchronized').checked,false);
 h.field('list').value='default-machine-xyza';h.field('list').onchange();
 assert.equal(enabled.checked,true);assert.equal(h.field('tapping-overrun').value,'0.8');assert.equal(h.field('tapping-reversible').checked,true);
 await h.field('new').click();assert.equal(enabled.checked,false);assert.equal(h.field('tapping-overrun').value,'');
}
{
 let language='en';
 const h=harness(()=>language),enabled=h.field('retract'),panel=h.field('retract-fields'),xy=h.field('retract-xy');
 assert.equal(enabled.checked,false);assert.ok(panel.hidden&&panel.disabled);
 const labels=new Set();
 for(language of ['pt','en','de','it','fr','ru','es','tr']){
  h.ui.language();labels.add(h.field('retract-label').textContent);
  assert.match(h.field('retract-stored').textContent,/G28/);
 }
 assert.equal(labels.size,8);
 enabled.checked=true;enabled.onchange();
 assert.ok(!panel.hidden&&!panel.disabled);
 for(const key of ['minZ','maxZ','parkZ','storedZ','x','y'])assert.equal(h.field('retract-'+key).value,'');
 h.apply();await tick();assert.equal(h.applied.length,0,'blank limits are not zero');
 h.field('retract-minZ').value=-90;h.field('retract-maxZ').value=0;h.field('retract-storedZ').value=0;
 h.apply();await tick();assert.deepEqual(h.current.retractReference,{minZ:-90,maxZ:0,storedZ:0});
 xy.checked=true;xy.onchange();
 const parkXY={minX:-255,minY:-75,maxX:0,maxY:25,x:-1,y:5};
 for(const [key,value] of Object.entries(parkXY))h.field('retract-'+key).value=value;
 h.apply();await tick();assert.equal(h.applied.length,1,'XY requires G53 Z');
 h.field('retract-parkZ').value=-4;h.apply();await tick();
 assert.deepEqual(h.current.retractReference,{minZ:-90,maxZ:0,parkZ:-4,storedZ:0,parkXY});
 await h.field('save').click();assert.deepEqual(readMachineLibrary(h.storage)[0].retractReference,h.current.retractReference);
 await h.field('new').click();assert.equal(enabled.checked,false);assert.equal(h.field('retract-x').value,'');
 h.ui.resetToProject();assert.equal(xy.checked,true);assert.equal(h.field('retract-storedZ').value,'0');
 enabled.checked=false;enabled.onchange();h.apply();await tick();
 assert.equal(h.current.retractReference,undefined);
 assert.ok(h.field('retract-xy-fields').disabled);
}
{
 let language='tr';const h=harness(()=>language);h.current=defaultMachineProfile();h.ui.resetToProject();
 assert.equal(h.field('name').value,'3 eksenli CNC');
 h.field('maxFeed').value='1500';h.apply();await tick();
 assert.equal(h.current.name,'CNC 3 eixos');assert.equal(h.current.maxFeed,1500);
 language='pt';h.ui.language();assert.equal(h.field('name').value,'CNC 3 eixos');
 h.field('name').value='İzmir 3 eksenli';h.field('form').oninput({target:h.field('name')});
 language='tr';h.ui.language();h.apply();await tick();assert.equal(h.current.name,'İzmir 3 eksenli');
}
console.log('PASS: machine library CRUD, holder measurements, independent project snapshots, defaults, inherited axis limits, retract references, inline errors and concurrent edits.');
