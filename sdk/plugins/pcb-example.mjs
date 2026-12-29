// Sign after freezing the host builds. The private key lives only in this process.
import {generateKeyPairSync} from 'node:crypto';
import {copyFileSync,lstatSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pack} from './package.mjs';
import {compileRust} from './compile.mjs';

const editors=[
 ['trace','Trace paths','Traçar trilhas'],
 ['small','Drill smaller holes','Furar menores'],
 ['large','Drill larger holes','Furar maiores'],
 ['outline','2D profile','Contorno 2D'],
 ['pocket','2D pocket','Bolsão 2D']
];
// Fixed example programs. No project or manifest data may be interpolated as code.
const programs=new Map([
 ['trace',"function run(){return {kind:\"message\",text:JSON.stringify({\"operation\":\"trace\",\"version\":1,\"selection\":\"open\"})};}\n"],
 ['small',"function run(){return {kind:\"message\",text:JSON.stringify({\"operation\":\"drill\",\"version\":1,\"selection\":\"smaller\"})};}\n"],
 ['large',"function run(){return {kind:\"message\",text:JSON.stringify({\"operation\":\"drill\",\"version\":1,\"selection\":\"larger\"})};}\n"],
 ['outline',"function run(){return {kind:\"message\",text:JSON.stringify({\"operation\":\"profile2d\",\"version\":1,\"selection\":\"outline\"})};}\n"],
 ['pocket',"function run(){return {kind:\"message\",text:JSON.stringify({\"operation\":\"contours2d\",\"version\":1,\"selection\":\"outline\"})};}\n"]
]);
export async function buildBoard(dir,{helper=false,privateKey=generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey}={}){
 try{mkdirSync(dir);}catch(error){if(error.code!=='EEXIST')throw error;}
 if(!lstatSync(dir).isDirectory()||readdirSync(dir).length)throw Error('Use a new or empty directory');
 const write=(name,value)=>writeFileSync(join(dir,name),value,{flag:'wx'});
 const frame={part:'sample-1',unit:'mm',origin:'lower-left',axes:'+X+Y'};
 write('board.pcbxy',JSON.stringify({...frame,format:'paths/1',thickness:1.6,
  outline:[[0,0],[60,0],[60,40],[0,40],[0,0]],traces:[[[10,12],[25,12],[31,18],[50,18]],[[10,22],[29,22],[35,28],[50,28]]]}));
 write('board.pcbdr',JSON.stringify({...frame,format:'centers/1',holes:[[5,5,1],[55,5,1],[5,35,2],[55,35,2]]}));
 write('pocket.dxf',[0,'SECTION',2,'ENTITIES',0,'LWPOLYLINE',90,4,70,1,
  10,0,20,0,10,40,20,0,10,40,20,30,10,0,20,30,0,'ENDSEC',0,'EOF',''].join('\n'));
 copyFileSync(join(import.meta.dirname,'example','board.js'),join(dir,'board.js'));
 const base={version:1,optional:false,scopes:[],requires:['js']};
 const actions=[{...base,id:'import',name:'Import board',entry:'board.js',input:'files',output:'geometry'}];
 const pt={import:'Importar placa',commands:'Placa'};
 for(const [id,name,label] of editors){
  const entry=id+'.js';
  write(entry,programs.get(id));
  actions.push({...base,id,name,entry,input:'none',output:'operation'});pt[id]=label;
 }
 const modules=[];
 if(helper){
  const grant=name=>[{module:'caliper',function:name,required:true}];
  actions[0].helpers=grant('rectangle');
  actions.push({...base,id:'inspect',name:'Centre distance (dx,dy)',entry:'board-inspect.js',input:'message',
   output:'message',helpers:grant('distances')});
  pt.inspect='Distância entre centros (dx,dy)';
  modules.push({id:'caliper',path:'board.wasm',version:'1.0.0',abi:'helper/1',memoryPages:4,
   functions:['rectangle','distances'].map(id=>({id,input:'measurements',output:'measurements',maxInput:20,maxOutput:12}))});
  for(const name of ['guest.rs','board-inspect.js'])copyFileSync(join(import.meta.dirname,'example',name),join(dir,name));
  compileRust(join(dir,'guest.rs'),join(dir,'board.wasm'),{cfg:['board']});
 }
 write('pt.json',JSON.stringify(pt));
 const ids=actions.map(a=>a.id);
 const data={id:'org.example.pcb',author:'Example',publisher:'org.example',name:'Oficina PCB',version:'1.0.0',
  sdk:{min:1,max:1},editions:['web','desktop'],dependencies:[],actions,
  capabilities:['workbench','ribbon','importer','geometry','native'],translations:{pt:'pt.json'},
  files:['pt.json',...actions.map(a=>a.entry),...modules.map(m=>m.path)],contributions:{
   modules,operations:[],workbenches:[{id:'board',name:'Oficina PCB',actions:ids}],
   ribbon:[{id:'commands',name:'Board',placement:'group',target:'board',priority:10,actions:ids.slice(0,5)}],
   importers:[{id:'pair',name:'XY + drill',action:'import',maxBytes:1536,files:[
    {role:'layout',extensions:['.pcbxy'],maxBytes:1024},{role:'holes',extensions:['.pcbdr'],maxBytes:768}]}]}};
 write('manifest.json',JSON.stringify(data,null,2));
 const {raw,report}=await pack(join(dir,'manifest.json'),privateKey);
 write('pcb.ofplugin',raw);
 return report;
}
if(import.meta.main){
 if(process.argv.length!==3)throw Error('Usage: node sdk/plugins/pcb-example.mjs directory');
 console.log(JSON.stringify(await buildBoard(process.argv[2])));
}
