import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {examples} from '../../../sdk/plugins/ui-example.mjs';
import {pluginCatalog} from '../../../src/plugins/plugin-catalog.js';
import {verifyPackage} from '../../../src/plugins/plugin-package.js';
import {pluginRegistry,selectedWorkbench} from '../../../src/plugins/plugin-registry.js';
import {installedPlugins,pluginSupervisor} from '../../../src/plugins/plugin-runtime.js';
import {fixture} from '../../helpers/plugin-fixture.mjs';
import {workers,live} from '../../helpers/plugin-harness.mjs';

function store(edition){
 let saved;
 return {
  edition,read:()=>structuredClone(saved),
  commit(expected,next){assert.equal(expected,saved?.token??'');saved=structuredClone(next);},
  corrupt(){saved.records[0].current.raw=saved.records[0].current.raw.replace('Alpha','Spoof');}
 };
}
async function packages(t){
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-ui-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const [alpha,beta]=await examples(dir);
 assert.equal(alpha.fingerprint,beta.fingerprint);
 await assert.rejects(examples(dir),/empty/);
 const read=name=>readFileSync(join(dir,name+'.ofplugin'),'utf8');
 return {pin:alpha.fingerprint,alpha:read('alpha'),beta:read('beta')};
}
const a='org.example.alpha',b='org.example.beta';
for(const edition of ['web','desktop'])test(edition+' · two signed connectors, visibility and localized stable IDs with no executor',async t=>{
 const storage=store(edition),api=pluginCatalog(storage);
 const {pin,alpha,beta}=await packages(t);
 const get=async(lang='en')=>pluginRegistry(await api.presentation(),lang);
 const menu=async target=>(await get()).ribbon.filter(r=>r.target===target).map(r=>r.actions[0].key);
 let notifications=0;api.watch(()=>notifications++);
 assert.deepEqual(await menu('project.open'),[]);
 let view=await api.install(alpha,'',pin);
 assert.deepEqual(await menu('project.open'),[a+':open']);
 assert.deepEqual(await menu('project.save'),[a+':save']);
 view=await api.install(beta,view.token);
 assert.deepEqual(await menu('project.save'),[b+':save',a+':save']);
 const ui=await get(),pt=await get('pt');
 assert.deepEqual(ui.ribbon.map(r=>r.key),pt.ribbon.map(r=>r.key));
 assert.equal(pt.workbenches[0].name,'Inspeção Alpha');
 assert.equal(ui.workbenches[0].name,'Alpha inspection');
 assert.equal(ui.workbenches[0].sections.length,3);
 assert.equal(new Set(ui.ribbon.map(r=>r.placement)).size,4);
 const selected={key:a+':bench',identity:ui.workbenches[0].identity};
 assert.equal(selectedWorkbench(pt,selected).key,selected.key);
 assert.equal(selectedWorkbench(pt,{...selected,identity:'old'}),undefined);
 assert.equal(selectedWorkbench(ui,null),undefined);
 const copy=await api.presentation();
 copy.records[0].manifest.actions[0].name='Injected';
 assert.notEqual((await get()).commands.get(a+':open').name,'Injected');
 assert.ok(!JSON.stringify(copy).includes('"raw"'));
 // A fresh host verifies only the active presentation slot without staging.
 const restored=pluginCatalog(storage,()=>assert.fail('staging during listing'),verifyPackage);
 assert.deepEqual(pluginRegistry(await restored.presentation(),'en'),ui);
 view=await api.change(view.token,'configure',a,['open','inspect']);
 assert.deepEqual(await menu('project.open'),[b+':open']);
 assert.equal((await get()).ribbon.find(r=>r.placement==='split').primary,false);
 view=await api.change(view.token,'disable',b);
 assert.deepEqual(await menu('project.open'),[]);
 assert.deepEqual(await menu('project.save'),[a+':save']);
 view=await api.change(view.token,'safe',null,true);
 assert.equal((await get()).commands.size,0);
 view=await api.change(view.token,'safe',null,false);
 view=await api.change(view.token,'remove',b);
 assert.equal(notifications,7);
 storage.corrupt();
 assert.equal((await get()).commands.size,0);
 assert.equal(workers,0);
});

test('signed closed UI grammar rejects remote, ambiguous and oversized controls',async()=>{
 const {pack}=fixture();
 const tree={type:'tree',name:'Tree',items:[{name:'Leaf'}]};
 const bad=[
  {...tree,src:'https://example.org'},
  {...tree,items:[{name:'<img>'}]},
  {...tree,items:[{name:'A',children:[{name:'B',children:[{name:'C',children:[{name:'D',children:[{name:'E'}]}]}]}]}]},
  {type:'list',name:'List',items:Array(33).fill('item')},
  {type:'table',name:'Table',columns:['A','B'],rows:[['A']]},
  {type:'html',name:'Custom',items:['a']}
 ];
 for(const section of bad){
  const raw=pack('1.0.0',m=>m.contributions.workbenches.push({id:'bench',name:'UI',actions:['inspect'],sections:[section]}));
  await assert.rejects(verifyPackage(raw,'web'));
 }
 const fields=[{id:'length',type:'number',name:'Length (mm)'},{id:'visible',name:'Show',type:'checkbox'},
  {id:'plane',name:'Plane',type:'select',options:['XY','YZ']}];
 const raw=fields=>pack('1.0.0',m=>Object.assign(m.actions[0],{input:'message',fields}));
 await verifyPackage(raw(fields),'web');
 for(const change of [[...fields,fields[0]],[{...fields[0],type:'file'}],[{...fields[2],options:[]}],[{...fields[0],onclick:'run'}]]){
  await assert.rejects(verifyPackage(raw(change),'web'));
 }
});

test('ribbon resolution rechecks generation, publisher and executable action in the real supervisor',async t=>{
 const api=installedPlugins(),{pin,alpha,beta}=await packages(t);
 const context={tabId:'A',projectId:'A',setupId:'S',revision:1,authorization:'local'};
 const host=pluginSupervisor(()=>context);
 let view=await api.install(alpha,'',pin);
 view=await api.install(beta,view.token);
 const ui=pluginRegistry(await api.presentation(),'en');
 function run(key,input=null){
  const {token,id,action}=ui.commands.get(key);
  return host.run({token,id,action,input});
 }
 assert.equal(workers,0);
 for(const [id,key,name] of [[a,'open','Alpha'],[b,'save','Beta']]){
  const result=await run(id+':'+key);
  assert.equal(result.kind,'message');assert.ok(result.text.includes(name+' (mock)'));
 }
 assert.equal((await run(a+':inspect')).text,'<b>Alpha</b>');
 assert.equal((await run(a+':echo',{text:'<img>'})).text,'<img>');
 const pause=await run(a+':review');
 assert.equal(pause.kind,'pause');assert.equal(live,0);
 view=await api.change(view.token,'revoke','org.example');
 await assert.rejects(host.resume(pause.token,{text:'ok'}));
 assert.equal((await api.presentation()).records.length,0);
 await assert.rejects(run(a+':inspect'));
 assert.equal(live,0);
});
