import test from 'node:test';
import assert from 'node:assert/strict';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {isDeferredConfiguration,loadConfigurationState,parseProject,serializeProject,setupWorkOffsets} from '../../../src/projects/project.js';
import {readConfigurationImport,importConfigurationItems} from '../../../src/projects/configuration-import.js';
import {changeConfiguration,configurationDocument,configurationRows,createConfigurationBook} from '../../../src/projects/project-configurations.js';
import {updatedSetupBook} from '../../../src/projects/configuration-work.js';

const uid=i=>'bc07ab82-d8bf-4a7e-b3a7-'+String(i).padStart(12,'0');
const lazy=raw=>parseProject(raw,{lazyConfigurations:true});
const save=(rows,active=0)=>serializeProject({name:'Fixture',activeConfigurationId:rows[active].id,configurations:rows});
const metadata=rows=>rows.map(({id,workOffset,stockFrom})=>[id,workOffset??'G54',stockFrom??null]);
function row(i,{packed=false,linked=false}={}){
 const originalModel=photoBlock(60,35,8);
 if(packed)originalModel.triangles=Array.from({length:520},(_,j)=>originalModel.triangles[j%12].slice());
 const state={name:'Fixture',modelName:'Block.stl',originalModel,rotation:[0,0,0],setup:{originRef:'stock',originPoint:i,marginX:2},
  draft:{parameters:{operation:'parallel'},toolNumber:2},
  operations:[{id:1,name:'Finish',toolNumber:2,parameters:{operation:'parallel',tool:'ball',diameter:4,feed:900}}],tools:[]};
 const item={id:uid(i),name:'Setup '+i,state};
 if(linked){
  state.modelName='Block.step';
  state.source={key:'shared',name:state.modelName,size:4,lastModified:3,format:'step',
   step:{encoding:'base64',data:btoa('STEP'),translationMM:[1,2,-10],toleranceMM:.01}};
  item.cadLinks=[{key:'shared',group:uid(8)}];
 }
 return item;
}
const sequence=options=>[row(1,options),{...row(2,options),workOffset:'G56',stockFrom:uid(1)},
 {...row(3,options),workOffset:'G59',stockFrom:uid(2)}];

test('Setup offsets · default files keep their legacy format and do not opt in to stock reuse',()=>{
 const plain=serializeProject(row(1).state);
 assert.equal(JSON.parse(plain).version,2);
 assert.equal(serializeProject(parseProject(plain)),plain);
 for(const [version,options] of [[34,{}],[35,{packed:true}],[36,{linked:true}]]){
  const rows=[row(1,options),row(2,options)],raw=save(rows);
  assert.equal(JSON.parse(raw).version,version);
  assert.equal(save(rows.map(item=>({...item,workOffset:'G54'}))),raw);
  const reopened=lazy(raw);
  assert.equal(serializeProject(reopened),raw);
  const book=createConfigurationBook(reopened),summary=configurationRows(book,[],'Setup 1',reopened);
  assert.deepEqual(metadata(summary),[[uid(1),'G54',null],[uid(2),'G54',null]]);
  assert.equal(serializeProject(configurationDocument(book,reopened.configurations[0].state)),raw);
 }
});

test('Setup offsets · G55–G59 on a single setup or a stock dependency alone require v37',()=>{
 for(const workOffset of ['G55','G56','G57','G58','G59']){
  const raw=save([{...row(1),workOffset}]),opened=lazy(raw);
  assert.equal(JSON.parse(raw).version,37);assert.equal(opened.configurations[0].workOffset,workOffset);
  assert.equal(serializeProject(configurationDocument(createConfigurationBook(opened),opened.configurations[0].state)),raw);
 }
 const stockOnly=save([row(1),{...row(2),stockFrom:uid(1)}]);
 assert.equal(JSON.parse(stockOnly).version,37);
 assert.deepEqual(metadata(parseProject(stockOnly).configurations),[[uid(1),'G54',null],[uid(2),'G54',uid(1)]]);
});

test('Setup offsets · the first WCS choice on an unnamed job survives autosave and switching back to G54',()=>{
 const current=row(1).state,book=createConfigurationBook();
 const changed=updatedSetupBook(book,{workOffset:'G56',stockFrom:null},'Setup 1');
 assert.equal(book.items[0].name,null);
 assert.equal(changed.items[0].name,'Setup 1');
 assert.equal(changed.items[0].id,book.activeId);
 const raw=serializeProject(configurationDocument(changed,current));
 const reopened=lazy(raw);
 assert.equal(JSON.parse(raw).version,37);assert.equal(reopened.configurations[0].workOffset,'G56');
 const reset=updatedSetupBook(createConfigurationBook(reopened),{workOffset:'G54',stockFrom:null},'Setup 1');
 const saved=JSON.parse(serializeProject(configurationDocument(reset,reopened.configurations[0].state)));
 assert.equal(saved.version,34);assert.equal(saved.configurations[0].workOffset,undefined);
 assert.throws(()=>updatedSetupBook(book,{workOffset:'G60'},'Setup 1'));
 assert.throws(()=>updatedSetupBook(book,{workOffset:'G54',stockFrom:uid(8)},'Setup 1'),{code:'stockOrder'});
});

test('Setup offsets · v37 keeps CAD peers, packed geometry, origins and stock links on lazy reopen and activation',()=>{
 const rows=sequence({linked:true,packed:true}),raw=save(rows,1),opened=lazy(raw),book=createConfigurationBook(opened);
 const file=JSON.parse(raw);
 assert.equal(file.version,37);assert.ok(file.configurationAssets.some(asset=>asset.packed));
 assert.deepEqual(metadata(book.items),metadata(rows));
 assert.deepEqual(opened.configurations.map(r=>r.cadLinks),rows.map(r=>r.cadLinks));
 assert.deepEqual(opened.configurations.map(r=>isDeferredConfiguration(r.state)),[true,false,true]);
 assert.equal(serializeProject(opened),raw);
 const current=opened.configurations[1].state;
 assert.equal(serializeProject(configurationDocument(book,current)),raw);
 assert.ok(isDeferredConfiguration(book.items[2].state));
 const {next,state}=changeConfiguration(book,{action:'activate',id:uid(3)},{document:current});
 assert.equal(state.setup.originPoint,3);assert.equal(state.source.step.data,btoa('STEP'));
 assert.equal(state.originalModel.triangles,current.originalModel.triangles);
 assert.equal(loadConfigurationState(next.items[0].state).setup.originPoint,1);
 const switched=parseProject(serializeProject(configurationDocument(next,state)));
 assert.equal(switched.activeConfigurationId,uid(3));
 assert.deepEqual(metadata(switched.configurations),metadata(rows));
 assert.deepEqual(switched.configurations.map(r=>r.state.setup.originPoint),[1,2,3]);
});

test('Extended XYZ origins survive switching posts, import and lazy reopen without changing the zero',()=>{
 const basic=['G54','G55','G56','G57','G58','G59'],extended=['G59.1','G59.2','G59.3'];
 for(const post of ['mach3','mach4','estlcam','grbl','ddcs31','ddcs41','ddcsexpert','masso'])assert.deepEqual(setupWorkOffsets(post),basic);
 for(const post of ['linuxcnc','fluidnc']){
  assert.deepEqual(setupWorkOffsets(post),[...basic,...extended]);
  const rows=extended.map((workOffset,i)=>{
   const data=row(i+1);data.state.postProcessor=post;
   return {...data,workOffset};
  });
  const raw=save(rows),opened=lazy(raw),book=createConfigurationBook(opened);
  assert.equal(JSON.parse(raw).version,37);
  assert.deepEqual(book.items.map(item=>item.workOffset),extended);
  assert.deepEqual(readConfigurationImport(raw,'Setup 1').items.map(item=>item.workOffset),extended);
  assert.equal(serializeProject(opened),raw);
  const settings={workOffset:'G59.3',stockFrom:null};
  assert.equal(updatedSetupBook(book,settings,'Setup 1',post).items[0].workOffset,'G59.3');
  assert.throws(()=>updatedSetupBook(book,settings,'Setup 1','grbl'),{code:'incompatibleOffset'});
  const kept=updatedSetupBook(book,{...settings,workOffset:'G59.1'},'Setup 1','grbl');
  const swapped=configurationDocument(kept,{...opened.configurations[0].state,postProcessor:'grbl'});
  const reopened=parseProject(serializeProject(swapped));
  assert.equal(reopened.postProcessor,'grbl');
  assert.deepEqual(reopened.configurations.map(item=>item.workOffset),extended);
  assert.equal(updatedSetupBook(kept,{...settings,workOffset:'G59'},'Setup 1','grbl').items[0].workOffset,'G59');
 }
});

test('Setup offsets · malformed WCS, stale or forward stock references and version downgrades fail closed',()=>{
 const rows=sequence(),file=JSON.parse(save(rows));
 for(const [index,field,value] of [
  ...['G53','G60','g54','G54.1','G59.0','G59.4','G59.01','G59.1.2','G59.1\n','G55\nG0 X2',55,null,{},['G55']].map(value=>[1,'workOffset',value]),
  [0,'stockFrom',uid(1)],[1,'stockFrom',uid(2)],[1,'stockFrom',uid(3)],[2,'stockFrom',uid(9)],
  [1,'stockFrom',null],[1,'stockFrom',1],[1,'stockFrom','']
 ]){
  const bad=structuredClone(file),input=structuredClone(rows);
  bad.configurations[index][field]=value;input[index][field]=value;
  assert.throws(()=>save(input));
  for(const decode of [parseProject,lazy])assert.throws(()=>decode(JSON.stringify(bad)));
 }
 for(const version of [34,35,36])assert.throws(()=>lazy(JSON.stringify({...file,version})));
 const old=JSON.parse(save([row(1)]));old.version=37;
 assert.throws(()=>lazy(JSON.stringify(old)));
});

test('Setup offsets · a rotary setup may coexist but cannot supply stock, inherit stock or opt into XYZ offsets',()=>{
 const rotary=row(2);
 Object.assign(rotary.state,{workbench:'continuous',operations:[]});
 const rows=[{...row(1),workOffset:'G57'},rotary,{...row(3),stockFrom:uid(1)}];
 const raw=save(rows),opened=lazy(raw),book=createConfigurationBook(opened);
 assert.deepEqual(configurationRows(book,[],'Setup 1',opened).map(r=>r.rotary),[false,true,false]);
 assert.equal(serializeProject(opened),raw);
 for(const [index,fields] of [[1,{workOffset:'G56'}],[1,{workOffset:'G59.2'}],[1,{stockFrom:uid(1)}],[2,{stockFrom:uid(2)}]]){
  const input=structuredClone(rows),file=JSON.parse(raw);
  Object.assign(input[index],fields);Object.assign(file.configurations[index],fields);
  assert.throws(()=>save(input));assert.throws(()=>lazy(JSON.stringify(file)));
 }
});

test('Setup offsets · imports remap the complete stock chain without linking to matching destination IDs',()=>{
 const source=readConfigurationImport(save(sequence({linked:true})),'Setup 1');
 const destination={activeId:uid(1),items:[{id:uid(1),name:'Setup 1'}]};
 const before=structuredClone({destination,source});
 const transfer=ids=>importConfigurationItems(destination,source,ids,'Setup 1');
 for(const ids of [[uid(2)],[uid(3)],[uid(2),uid(3)],[uid(3),uid(1)]])assert.throws(()=>transfer(ids),{code:'stockOrder'});
 const ids=[uid(3),uid(1),uid(2)],rows=transfer(ids),again=transfer(ids);
 const [a,b,c]=rows;
 assert.deepEqual(metadata(rows),[[a.id,'G54',null],[b.id,'G56',a.id],[c.id,'G59',b.id]]);
 assert.ok(rows.every(r=>!ids.includes(r.id)&&!again.some(other=>other.id===r.id)));
 assert.equal(again[1].stockFrom,again[0].id);assert.equal(again[2].stockFrom,again[1].id);
 assert.equal(a.cadLinks[0].group,c.cadLinks[0].group);
 assert.notEqual(a.cadLinks[0].group,again[0].cadLinks[0].group);
 assert.deepEqual(metadata(lazy(save(rows)).configurations),metadata(rows));
 assert.deepEqual({destination,source},before);
});

test('Setup offsets · dependency order survives reorder, copy and valid deletes, rejecting orphaned setups atomically',()=>{
 const rows=[...sequence(),row(4)],source=lazy(save(rows,3)),book=createConfigurationBook(source);
 const current={document:source.configurations[3].state};
 const change=(action,i)=>changeConfiguration(book,{action,id:uid(i),name:'Copied setup'},current);
 for(const [action,i] of [['delete',1],['delete',2],['up',2],['up',3],['down',1],['down',2]]){
  assert.throws(()=>change(action,i),{code:'stockOrder'});
  assert.deepEqual(metadata(book.items),metadata(rows));assert.equal(book.activeId,uid(4));
 }
 const moved=change('up',4).next;
 assert.deepEqual(metadata(moved.items),metadata([rows[0],rows[1],rows[3],rows[2]]));
 const {next,state}=change('duplicate',2);
 assert.equal(next.items[2].stockFrom,uid(1));assert.equal(next.items[2].workOffset,'G56');
 assert.deepEqual(metadata(parseProject(serializeProject(configurationDocument(next,state))).configurations),metadata(next.items));
 const remaining=change('delete',3).next;
 assert.deepEqual(metadata(remaining.items),metadata([rows[0],rows[1],rows[3]]));
 assert.doesNotThrow(()=>serializeProject(configurationDocument(remaining,current.document)));
});
