import {generateKeyPairSync} from 'node:crypto';
import {copyFileSync,lstatSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {pack} from './package.mjs';

const source=join(import.meta.dirname,'example');
export function compile(dir,name,...cfg){
 execFileSync('rustc',['--target','wasm32-unknown-unknown','--crate-type','cdylib',
  '-C','opt-level=s','-C','panic=abort','-C','strip=symbols',
  '-C','link-arg=-zstack-size=65536','-C','link-arg=--max-memory=262144',
  ...cfg.flatMap(v=>['--cfg',v]),join(source,'guest.rs'),'-o',join(dir,name+'.wasm')]);
}
export function example(probes=false){
 const files=['js.js','inspect.js','hybrid.js','board.wasm','planner.wasm'];
 const fn=(id,input='region',output='cuts')=>({id,input,output,maxInput:4096,maxOutput:4100});
 const mod=(id,abi,functions)=>({id,path:id+'.wasm',version:'1.0.0',abi,memoryPages:4,functions});
 const modules=[mod('board','helper/1',[fn('distances','measurements','measurements'),fn('trace')]),
  mod('planner-code','planner/1',[fn('plan')])];
 modules[1].path='planner.wasm';
 const actions=[],operations=[];
 function add(id,helper,inspect=false){
  const wasm=id==='planner'||id==='loop';
  const action={id,name:id,version:1,entry:id+(wasm?'.wasm':'.js'),input:inspect?'none':'region',
   output:inspect?'message':'cuts',scopes:[],optional:false,requires:[wasm?'wasm':'js']};
  if(helper)action.helpers=[{module:'board',function:helper,required:true}];
  actions.push(action);
  if(!inspect)operations.push({id:id+'-operation',name:id,action:id,schema:1,algorithm:'1.0.0',
   mode:'xyz',family:'xyz',mounts:[],unit:'mm',maxPoints:128});
 }
 add('js');add('planner');add('hybrid','trace');add('inspect','distances',true);
 if(probes){
  files.push('denied.js','loop.wasm');
  modules.push({...mod('loop-code','planner/1',[fn('plan')]),path:'loop.wasm'});
  add('denied','distances',true);add('loop');
 }
 return {id:'org.example.candidate',publisher:'org.example',author:'Example',name:'SDK candidate',
  version:'1.0.0',sdk:{min:1,max:1},editions:['web','desktop'],dependencies:[],capabilities:[],
  files,actions,contributions:{workbenches:[],ribbon:[],importers:[],operations,modules}};
}
export async function buildExample(dir,probes=false){
 try{mkdirSync(dir);}catch(error){if(error.code!=='EEXIST')throw error;}
 if(!lstatSync(dir).isDirectory()||readdirSync(dir).length)throw Error('Use a new or empty directory');
 const manifest=example(probes);
 for(const file of ['js.js','inspect.js','hybrid.js'])copyFileSync(join(source,file),join(dir,file));
 compile(dir,'planner','planner');
 compile(dir,'board');
 if(probes){
  compile(dir,'loop','planner','probe');
  writeFileSync(join(dir,'denied.js'),`function run(){
   try{wasm.call('board.trace',{unit:'mm',points:[[0,0,0],[1,1,1]]})}catch{}
   return {kind:'message',text:'must fail'};
  }`);
 }
 const path=join(dir,'manifest.json');
 writeFileSync(path,JSON.stringify(manifest,null,2));
 const {raw,report}=await pack(path,generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey);
 writeFileSync(join(dir,'demo.ofplugin'),raw,{flag:'wx'});
 writeFileSync(join(dir,'fingerprint.txt'),report.fingerprint,{flag:'wx'});
 return {raw,report};
}
if(import.meta.main){
 const [, ,dir,option]=process.argv;
 if(!dir||option&&option!=='--probes')throw Error('Usage: node sdk/plugins/example.mjs directory [--probes]');
 console.log(JSON.stringify((await buildExample(dir,option==='--probes')).report));
}
