// @ts-check
// Independent observations from the reference reader, writer and setup commands.
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {changeConfiguration,configurationDocument,createConfigurationBook} from '../../../src/projects/project-configurations.js';
import {configurationWorkMessage,updatedSetupBook} from '../../../src/projects/configuration-work.js';
import {projectTextChecksum} from '../../../src/projects/project-compression.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';

execFileSync('git',['diff','--exit-code','fe9df17','--','src/projects','src/images/photo-vcarve.js']);
const id=n=>'bc07ab82-d8bf-4a7e-b3a7-'+String(n).padStart(12,'0');
function row(n,{packed=false,linked=false,size=60,count=1}={}){
 const originalModel=photoBlock(size,35,8);
 if(packed)originalModel.triangles=Array.from({length:520},(_,j)=>originalModel.triangles[j%12].slice());
 const parameters={operation:'parallel',tool:'ball',diameter:4,feed:900,areaMode:'faces',areaFaces:[1,2]};
 const state={name:'Fixture',modelName:'Block.stl',originalModel,rotation:[0,0,0],
  setup:{originRef:'stock',originPoint:n,marginX:2,top:0},
  draft:{parameters,toolNumber:2,name:'Live',pending:false},
  operations:Array.from({length:count},(_,i)=>({id:i+1,name:'Pass '+i,toolNumber:2,parameters})),tools:[]};
 const item={id:id(n),name:'Setup '+n,state};
 if(linked){
  state.modelName='Block.step';
  state.source={key:'shared',name:state.modelName,size:4,lastModified:3,format:'step',
   step:{encoding:'base64',data:btoa('STEP'),translationMM:[1,2,-10],toleranceMM:.01}};
  item.cadLinks=[{key:'shared',group:id(8)}];
 }
 return item;
}
function save(rows,active=0,assisted=false){
 const raw=serializeProject({name:'Fixture',configurations:rows,activeConfigurationId:rows[active].id,assisted});
 assert.equal(serializeProject(parseProject(raw)),raw);
 return raw;
}
const simple=save([row(1),row(2)]);
const packed=save([row(1,{packed:true}),row(2,{packed:true,size:65}),row(3,{packed:true})]);
const linked=save([row(1,{linked:true}),row(2,{linked:true})]);
const chain=[row(1),{...row(2),stockFrom:id(1),workOffset:'G56'},{...row(3),stockFrom:id(2)},row(4)];
const stock=save(chain,3);
const parked=row(2,{packed:true,count:20});
parked.state.drafts=[{...parked.state.draft,name:'A',editingId:1,editingDirty:true,toolNumber:7}];
const drafts=save([row(1),{...parked,stockFrom:id(1),workOffset:'G56'}],0,true);
const external=row(1,{count:0});
external.externalOperation={
 schema:1,position:0,dependencies:[],opaque:[0,255,33,112,0],
 calculation:{
  packageId:'example.oficina.demo',fingerprint:'a'.repeat(64),identity:'b'.repeat(64),
  version:'1.0.0',action:'raster',operation:'raster',family:'xyz',strategy:'orthogonal-raster/1',
  unit:'mm',schema:1,algorithm:'1.0.0',sdk:1,abi:'planner/1',entryHash:'c'.repeat(64),
  planner:{id:'demo',version:'1.0.0'},helpers:[]
 },
 values:{diameter:4,shankDiameter:4,flute:8,reach:20,safe:6,feed:420,plunge:100,rpm:10000,depth:.8,pitch:2.8,outer:0,island:4},
 reference:{thickness:5,edges:Array.from({length:8},(_,i)=>[i,0,i+1,0])}
};
const recipe=save([external,{...row(2),stockFrom:id(1)}],1);
const protectedRecipe=save([external,{...parked,stockFrom:id(1)}],1,true);
const corrupt=JSON.parse(packed);
const asset=corrupt.configurationAssets[1];
const p=asset.packed;
p.crc32=(p.crc32+1)>>>0;
asset.checksum=projectTextChecksum([p.codec,p.bytes,p.crc32,p.data].join('|'));
const invalid=JSON.stringify(corrupt);
assert.throws(()=>parseProject(invalid),/compactados/);
const lazy=parseProject(invalid,{lazyConfigurations:true});
assert.equal(serializeProject(lazy),invalid);
assert.throws(()=>changeConfiguration(createConfigurationBook(lazy),{action:'activate',id:id(2)},{document:lazy}),/compactados/);

const doc=parseProject(stock);
const book=createConfigurationBook(doc);
const current={document:doc.configurations[3].state};
const change=(action,i,name='Copy')=>changeConfiguration(book,{action,id:id(i),name},current);
const saveNext=out=>serializeProject(configurationDocument(out.next,out.state??current.document));
for(const [action,i] of [['delete',1],['delete',2],['up',2],['up',3],['down',1],['down',2]]){
 assert.throws(()=>change(action,i),{code:'stockOrder'});
}
const moved=saveNext(change('up',4));
const deleted=saveNext(change('delete',3));
const renamed=saveNext(change('rename',3,'  Nova peça  '));
const copy=change('duplicate',2);
const duplicated=saveNext(copy).replaceAll(copy.next.activeId,id(5));
const empty=change('emptyCopy',2);
const emptyCopy=saveNext(empty).replaceAll(empty.next.activeId,id(5));
const setup=saveNext({next:updatedSetupBook(book,{workOffset:'G59.2',stockFrom:id(1)},'A','linuxcnc')});
const messages={};
for(const code of ['stockOrder','stockUnsupported','stockIncompatible','stockRecalculate','stockMissing','incompatibleOffset']){
 const langs=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
 messages[code]=langs.map(lang=>configurationWorkMessage({code,setupName:'B',operationName:'R2'},lang));
 assert(messages[code].every(s=>s.startsWith('B · R2 · ')));
}
process.stdout.write(JSON.stringify({
 simple,packed,linked,stock,drafts,recipe,protectedRecipe,invalid,moved,deleted,renamed,duplicated,emptyCopy,setup,messages
}));
