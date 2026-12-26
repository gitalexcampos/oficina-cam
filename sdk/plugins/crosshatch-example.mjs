import {execFileSync} from 'node:child_process';
import {generateKeyPairSync} from 'node:crypto';
import {copyFileSync,lstatSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pack} from './package.mjs';

export function crosshatchManifest(variant){
 const standalone=variant==='wasm',hybrid=variant==='hybrid';
 const version={js:'1.0.0',wasm:'1.1.0',hybrid:'1.2.0'}[variant];
 const modules=[],files=[],name='Crosshatch';
 const action={id:'plan',name,version:1,entry:standalone?'raster.wasm':'raster.js',
  input:'region',output:'cuts',scopes:[],optional:false,requires:[standalone?'wasm':'js']};
 if(!standalone)files.push('raster.js');
 if(hybrid)action.helpers=[{module:'raster',function:'clip',required:true}];
 if(hybrid||standalone){
  files.push('raster.wasm');
  modules.push({id:'raster',version,path:'raster.wasm',abi:standalone?'planner/1':'helper/1',memoryPages:4,
   functions:[{id:standalone?'plan':'clip',input:'region',output:'cuts',maxInput:2048,maxOutput:2500}]});
 }
 const parameters={pitch:{unit:'mm',min:.1,max:10,initial:3},depth:{unit:'mm',min:.01,max:5,initial:1}};
 const operation={id:'crosshatch',name,action:'plan',schema:1,algorithm:version,mode:'xyz',family:'xyz',
  mounts:[],unit:'mm',maxPoints:96,strategy:{kind:'orthogonal-raster/1',compensation:'tool-center/1',parameters}};
 return {id:'org.example.crosshatch',publisher:'org.example',author:'Example',name,version,
  sdk:{min:1,max:1},editions:['web','desktop'],dependencies:[],capabilities:['xyz','ribbon'],files,actions:[action],
  contributions:{workbenches:[],ribbon:[{id:'review',name,target:'operations',placement:'button',priority:10,actions:['plan']}],
   importers:[],operations:[operation],modules}};
}
export function regionDXF(){
 const data=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES'];
 for(const [x,y,u,v] of [[0,0,32,24],[12,8,20,16]]){
  data.push('0','LWPOLYLINE','8','0','90','4','70','1');
  for(const [a,b] of [[x,y],[u,y],[u,v],[x,v]])data.push('10',a,'20',b);
 }
 return [...data,'0','ENDSEC','0','EOF',''].join('\n');
}
export async function buildCrosshatch(dir){
 try{mkdirSync(dir);}catch(error){if(error.code!=='EEXIST')throw error;}
 if(!lstatSync(dir).isDirectory()||readdirSync(dir).length)throw Error('Use a new or empty directory');
 const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'}),releases=[];
 writeFileSync(join(dir,'region.dxf'),regionDXF());
 for(const variant of ['js','wasm','hybrid']){
  const folder=join(dir,variant),manifest=crosshatchManifest(variant),path=join(folder,'manifest.json');
  mkdirSync(folder);
  if(variant!=='wasm')copyFileSync(join(import.meta.dirname,'example',variant+'-raster.js'),join(folder,'raster.js'));
  if(variant!=='js'){
   const rust=join(folder,'raster.rs');
   copyFileSync(join(import.meta.dirname,'example','raster.rs'),rust);
   execFileSync('rustc',['--target','wasm32-unknown-unknown','--crate-type','cdylib','-C','opt-level=s',
    '-C','panic=abort','-C','strip=symbols','-C','link-arg=-zstack-size=65536','-C','link-arg=--max-memory=262144',
    ...(variant==='wasm'?['--cfg','planner']:[]),rust,'-o',join(folder,'raster.wasm')]);
  }
  writeFileSync(path,JSON.stringify(manifest,null,2));
  const release=await pack(path,privateKey);
  writeFileSync(join(dir,variant+'.ofplugin'),release.raw);
  releases.push(release);
 }
 writeFileSync(join(dir,'fingerprint.txt'),releases[0].report.fingerprint);
 return releases;
}
if(import.meta.main){
 if(process.argv.length!==3)throw Error('Usage: node sdk/plugins/crosshatch-example.mjs directory');
 for(const {report} of await buildCrosshatch(process.argv[2]))console.log(JSON.stringify(report));
}
