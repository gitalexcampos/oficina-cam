// Presentation only. Commands carry a public identity and schema, never
// executable bytes, scopes, project references or authority to apply a result.
const order=(a,b)=>a<b?-1:a>b?1:0;
const byKey=(a,b)=>order(a.key,b.key);
const byPlacement=(a,b)=>order(a.target,b.target)||a.priority-b.priority||byKey(a,b);

export function pluginRegistry(view,language,accepts=messageCommand){
 const commands=new Map(),workbenches=[],ribbon=[];
 for(const {manifest:m,identity,unavailable,hidden,translations,icons} of view.records){
  const key=id=>m.id+':'+id;
  function describe(item){
   const labels=translations?.[language];
   return {key:key(item.id),id:m.id,name:labels&&Object.hasOwn(labels,item.id)?labels[item.id]:item.name,
    icon:icons?.[item.icon??m.icon]};
  }
  for(const a of m.actions){
   const operation=m.contributions.operations?.find(op=>op.action===a.id&&op.strategy);
   if(hidden.includes(a.id)||unavailable.includes(a.id)||!accepts(a,operation))continue;
   const command={...describe(a),action:a.id,input:a.input,token:view.token,fields:a.fields,connector:!!a.connector,vector:vectorCommand(a)?a.output:undefined};
   if(operation)Object.assign(command,{operation,identity,generation:view.generation,version:m.version});
   commands.set(command.key,command);
  }
  const resolve=ids=>ids.map(id=>commands.get(key(id))).filter(Boolean);
  for(const w of m.contributions.workbenches){
   const actions=resolve(w.actions);
   if(actions.length)workbenches.push({...describe(w),identity,actions,sections:w.sections??[]});
  }
  for(const r of m.contributions.ribbon){
   const actions=resolve(r.actions);
   if(!actions.length)continue;
   const local=m.contributions.workbenches.some(w=>w.id===r.target);
   const target=local?key(r.target):r.target;
   // A hidden primary must never silently acquire a different meaning.
   const primary=actions[0].action===r.actions[0];
   ribbon.push({...describe(r),placement:r.placement,priority:r.priority,target,actions,primary});
  }
 }
 return {commands,workbenches:workbenches.sort(byKey),ribbon:ribbon.sort(byPlacement)};
}

function vectorCommand(a){
 return a.input==='files'&&a.output==='geometry'||a.input==='none'&&a.output==='operation';
}
export function messageCommand(a,operation){
 if(operation)return operation.strategy.kind===({xyz:'orthogonal-raster/1','rotary.indexed':'indexed-flutes/1',
  'rotary.cylinder':'cylinder-band/1','rotary.native':'native-editor/1'})[operation.family];
 if(a.input==='setup-summary')return a.output==='setup-report'&&a.scopes.length===1&&a.scopes[0]==='setup.summary.read';
 if(vectorCommand(a))return true;
 if(a.connector)return true;
 return !a.scopes.length&&a.requires.every(item=>item==='js'||item==='wasm')&&
  a.output==='message'&&(a.input==='none'||a.input==='message');
}
export function selectedWorkbench(registry,selection){
 return registry.workbenches.find(w=>w.key===selection?.key&&w.identity===selection.identity);
}
