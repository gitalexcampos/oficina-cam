// Two local, scope-free message connectors. One disposable publisher per run.
import {generateKeyPairSync} from 'node:crypto';
import {lstatSync,mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pack} from './package.mjs';

export async function examples(directory){
 try{mkdirSync(directory);}catch(error){if(error.code!=='EEXIST')throw error;}
 if(!lstatSync(directory).isDirectory()||readdirSync(directory).length)throw Error('Use an empty directory');
 const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
 const reports=[];
 for(const key of ['alpha','beta']){
  const dir=join(directory,key),name=key==='alpha'?'Alpha':'Beta';
  mkdirSync(dir);
  function write(file,data){writeFileSync(join(dir,file),data,{flag:'wx'});}
  const files=['pt.json'],actions=[],ribbon=[],workbenches=[];
  function command(id,label,source,input='none'){
   const entry=id+'.js';
   files.push(entry);write(entry,'function run({input,state,reply}){'+source+'}\n');
   actions.push({id,name:label,version:1,entry,input,output:'message',scopes:[],requires:['js'],optional:false});
  }
  const labels={};
  for(const id of ['open','save']){
   const label=(id==='open'?'Open':'Save')+' · '+name;
   command(id,label,'return {kind:"message",text:"'+label+' (mock)"}');
   ribbon.push({id:id+'-menu',name:label,placement:'menu',target:'project.'+id,priority:key==='alpha'?20:10,actions:[id]});
   labels[id+'-menu']=(id==='open'?'Abrir':'Salvar')+' · '+name;
  }
  if(key==='alpha'){
   command('inspect','Inspect','return {kind:"message",text:"<b>Alpha</b>"}');
   command('echo','Echo','return {kind:"message",text:input.text}','message');
   command('review','Review','return state===null?{kind:"pause",state:"review"}:{kind:"message",text:"Confirmed "+reply.text}');
   ribbon.push(
    {id:'inspect-button',name:'Inspect',placement:'button',target:'inspect',priority:10,actions:['inspect']},
    {id:'extra',name:'Alpha',placement:'group',target:'inspect',priority:20,actions:['echo','review']},
    {id:'methods',name:'Methods',placement:'split',target:'tools',priority:10,actions:['inspect','echo','review']}
   );
   workbenches.push({id:'bench',name:'Alpha inspection',actions:['inspect','echo','review'],sections:[
    {type:'list',name:'Checks',items:['Outline','Dimensions']},
    {type:'table',name:'Samples',columns:['ID','mm'],rows:[['A','10'],['B','12']]},
    {type:'tree',name:'Parts',items:[{name:'Assembly',children:[{name:'Plate'}]}]}
   ]});
   Object.assign(labels,{inspect:'Inspecionar',echo:'Eco',review:'Revisar',methods:'Métodos',bench:'Inspeção Alpha','inspect-button':'Inspecionar'});
  }
  write('pt.json',JSON.stringify(labels));
  write('manifest.json',JSON.stringify({
   id:'org.example.'+key,publisher:'org.example',author:'Example',name,version:'1.0.0',sdk:{min:1,max:1},
   editions:['desktop','web'],dependencies:[],capabilities:['ribbon',...(workbenches.length?['workbench']:[])],
   files,translations:{pt:'pt.json'},actions,contributions:{workbenches,ribbon,importers:[],operations:[],modules:[]}
  },null,2));
  const {raw,report}=await pack(join(dir,'manifest.json'),privateKey);
  writeFileSync(join(directory,key+'.ofplugin'),raw,{flag:'wx'});reports.push(report);
 }
 return reports;
}
if(import.meta.main){
 if(process.argv.length!==3)throw Error('Usage: node sdk/plugins/ui-example.mjs directory');
 console.log(JSON.stringify(await examples(process.argv[2])));
}
