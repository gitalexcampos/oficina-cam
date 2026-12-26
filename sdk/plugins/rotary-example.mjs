import {execFileSync} from 'node:child_process';
import {generateKeyPairSync} from 'node:crypto';
import {copyFileSync,lstatSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pack} from './package.mjs';

export function rotaryManifest(kind,variant){
 const indexed=kind==='indexed',standalone=variant==='wasm',hybrid=variant==='hybrid';
 const version={js:'1.0.0',wasm:'1.1.0',hybrid:'1.2.0'}[variant];
 const name=indexed?'Six grooves':'Cylinder band',input=indexed?'faces':'cylinder',family='rotary.'+kind;
 const action={id:'plan',version:1,name,entry:standalone?'pattern.wasm':'pattern.js',
  input,output:'cuts',scopes:[],optional:false,requires:[standalone?'wasm':'js']};
 const actions=[action],files=[],modules=[],capabilities=[family,'ribbon'];
 const ribbon=[{id:'review',name,target:'operations',placement:'button',priority:10,actions:['plan']}];
 const base={schema:1,algorithm:version,mode:'rotary',mounts:['A/X','B/Y'],unit:'mm'};
 const parameters={span:{unit:'mm',min:16,max:50,initial:40},depth:{unit:'mm',min:.1,max:3,initial:1}};
 const operations=[{...base,id:kind,name,action:'plan',family,maxPoints:12,
  strategy:{kind:indexed?'indexed-flutes/1':'cylinder-band/1',compensation:'tool-center/1',parameters}}];
 if(!standalone)files.push('pattern.js');
 if(hybrid)action.helpers=[{module:'pattern',function:'inset',required:true}];
 if(standalone||hybrid){
  files.push('pattern.wasm');
  modules.push({id:'pattern',path:'pattern.wasm',version,memoryPages:4,abi:standalone?'planner/1':'helper/1',
   functions:[{id:standalone?'plan':'inset',input,output:'cuts',maxInput:256,maxOutput:320}]});
 }
 if(indexed){
  const name='Rotary editors';
  capabilities.push('rotary.native');files.push('editors.js');
  actions.push({id:'native',name,version:1,entry:'editors.js',input:'none',output:'message',scopes:[],requires:['js'],optional:false});
  operations.push({...base,id:'editors',name,action:'native',family:'rotary.native',maxPoints:1,strategy:{kind:'native-editor/1'}});
  ribbon.push({id:'open-editors',name,target:'operations',placement:'button',priority:11,actions:['native']});
 }
 return {id:'org.example.'+kind,publisher:'org.example',author:'Example',name,version,
  sdk:{min:1,max:1},editions:['web','desktop'],dependencies:[],capabilities,files,actions,
  contributions:{workbenches:[],ribbon,importers:[],operations,modules}};
}
export async function buildRotary(dir){
 try{mkdirSync(dir);}catch(error){if(error.code!=='EEXIST')throw error;}
 if(!lstatSync(dir).isDirectory()||readdirSync(dir).length)throw Error('Use a new or empty directory');
 const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'}),releases=[];
 for(const kind of ['indexed','cylinder'])for(const variant of ['js','wasm','hybrid']){
  const name=kind+'-'+variant,folder=join(dir,name),path=join(folder,'manifest.json');
  const manifest=rotaryManifest(kind,variant);
  mkdirSync(folder);
  if(kind==='indexed')copyFileSync(join(import.meta.dirname,'example','editors.js'),join(folder,'editors.js'));
  if(variant!=='wasm')copyFileSync(join(import.meta.dirname,'example',variant+'-rotary.js'),join(folder,'pattern.js'));
  if(variant!=='js'){
   const rust=join(folder,'pattern.rs');
   copyFileSync(join(import.meta.dirname,'example','rotary.rs'),rust);
   execFileSync('rustc',['--target','wasm32-unknown-unknown','--crate-type','cdylib','-C','opt-level=s',
    '-C','panic=abort','-C','strip=symbols','-C','link-arg=-zstack-size=65536','-C','link-arg=--max-memory=262144',
    ...(variant==='wasm'?['--cfg','planner']:[]),rust,'-o',join(folder,'pattern.wasm')]);
  }
  writeFileSync(path,JSON.stringify(manifest,null,2));
  const release=await pack(path,privateKey);
  writeFileSync(join(dir,name+'.ofplugin'),release.raw);
  releases.push(release);
 }
 writeFileSync(join(dir,'fingerprint.txt'),releases[0].report.fingerprint);
 return releases;
}
if(import.meta.main){
 if(process.argv.length!==3)throw Error('Usage: node sdk/plugins/rotary-example.mjs directory');
 for(const {report} of await buildRotary(process.argv[2]))console.log(JSON.stringify(report));
}
