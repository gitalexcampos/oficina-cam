// Offline authorship only. Both packages share one disposable publisher.
import {generateKeyPairSync} from 'node:crypto';
import {copyFileSync,lstatSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {pack} from './package.mjs';

export function connectorManifest(key,client){
 const blocks=key==='blocks',name=blocks?'Blocks':'Plain';
 const files=['policy.js','pt.json'],modules=[];
 if(blocks){
  files.push('blocks.wasm');
  modules.push({id:'codec',path:'blocks.wasm',version:'1.0.0',abi:'helper/1',memoryPages:6,
   functions:['pack','unpack'].map(id=>({id,input:'bytes',output:'bytes',maxInput:65537,maxOutput:65537}))});
 }
 const policy={id:'plan',name:'Object policy',version:1,entry:'policy.js',input:'message',output:'message',
  scopes:[],optional:false,requires:['js']};
 const actions=[policy],ribbon=[];
 for(const purpose of ['save','open']){
  const save=purpose==='save',label=(save?'Save a copy':'Open in new tab')+' · '+name;
  actions.push({...policy,id:purpose,name:label,connector:{purpose,policy:'plan',...(client?{client}:{})},
   optional:true,origins:['https://'+key+'.test'],
   scopes:[save?'project.read':'project.open','network.https','storage.private',...(client?['browser.external','credentials.secure']:[])],
   ...(blocks?{helpers:[{module:'codec',function:save?'pack':'unpack',required:true}]}:{})});
  ribbon.push({id:purpose+'-menu',name:label,placement:'menu',target:'project.'+purpose,priority:blocks?20:10,actions:[purpose]});
 }
 return {id:'org.example.'+key,publisher:'org.example',author:'Example',name,version:'1.0.0',sdk:{min:1,max:1},
  editions:['desktop','web'],dependencies:[],capabilities:['ribbon'],files,translations:{pt:'pt.json'},actions,
  contributions:{ribbon,modules,operations:[],importers:[],workbenches:[]}};
}

export async function connectors(dir,client){
 try{mkdirSync(dir);}catch(error){if(error.code!=='EEXIST')throw error;}
 if(!lstatSync(dir).isDirectory()||readdirSync(dir).length)throw Error('Use a new or empty directory');
 const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'}),reports=[];
 for(const key of ['plain','blocks']){
  const data=connectorManifest(key,client),root=join(dir,key);
  mkdirSync(root);
  copyFileSync(join(import.meta.dirname,'example','policy.js'),join(root,'policy.js'));
  writeFileSync(join(root,'pt.json'),JSON.stringify({'open-menu':'Abrir em nova aba · '+data.name,'save-menu':'Salvar cópia · '+data.name}));
  if(key==='blocks'){
   const file=join(root,'blocks.rs');
   copyFileSync(join(import.meta.dirname,'example','blocks.rs'),file);
   execFileSync('rustc',['--target','wasm32-unknown-unknown','--crate-type','cdylib',
    '-C','opt-level=s','-C','panic=abort','-C','strip=symbols',
    '-C','link-arg=-zstack-size=65536','-C','link-arg=--max-memory=393216',file,'-o',join(root,'blocks.wasm')]);
  }
  const path=join(root,'manifest.json');
  writeFileSync(path,JSON.stringify(data,null,2));
  const {raw,report}=await pack(path,privateKey);
  writeFileSync(join(dir,key+'.ofplugin'),raw,{flag:'wx'});reports.push(report);
 }
 return reports;
}
if(import.meta.main){
 const [dir,client,...extra]=process.argv.slice(2);
 if(!dir||extra.length)throw Error('Usage: node sdk/plugins/connector-example.mjs directory [public-client-id]');
 console.log(JSON.stringify(await connectors(dir,client)));
}
