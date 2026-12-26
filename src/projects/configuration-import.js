import {parseProject,loadConfigurationState,PROJECT_MAX_CONFIGURATIONS} from './project.js';
import {externalRow} from './plugin-recipe.js';
import {copyConfigurationDocument} from './configuration-model.js';

// Use the file reader's shared model tables, but hydrate every setup here.
// A broken inactive job must not be hidden by the import chooser.
export function readConfigurationImport(raw,defaultName){
 const project=parseProject(raw,{lazyConfigurations:true});
 const rows=project.configurations??[{id:crypto.randomUUID(),name:project.name,state:project}];
 const items=rows.map(row=>{
  let {id,name,state,cadLinks,workOffset,stockFrom}=row;
  name=name.replace(/[\u0000-\u001f\u007f]/g,' ').trim()||defaultName;
  state=project.configurations?loadConfigurationState(state):copyConfigurationDocument(state);
  if(project.assisted)state={...state,assisted:true};
  return {id,name,state,...(workOffset?{workOffset}:{}),...(stockFrom?{stockFrom}:{}),...externalRow(row,state),count:state.operations.length+(row.externalOperation?1:0),...(cadLinks?{cadLinks}:{})};
 });
 return {items};
}

const nameKey=name=>name.normalize('NFC').toLowerCase();
function importName(name,names){
 let label=name;
 for(let n=2;names.has(nameKey(label));n++){
  const suffix=' ('+n+')';
  // Keep the file's UTF-16 length limit without cutting a surrogate pair.
  label=name.slice(0,120-suffix.length).replace(/[\ud800-\udbff]$/,'').trimEnd()+suffix;
 }
 names.add(nameKey(label));
 return label;
}

export function importConfigurationItems(book,source,ids,defaultName){
 const invalid=()=>Error('Configurações do projeto inválidas. Confira os nomes, os identificadores e a configuração ativa.');
 if(!Array.isArray(ids)||!ids.length||!Array.isArray(source?.items))throw invalid();
 const selected=new Set(ids),rows=source.items.filter(row=>selected.has(row.id));
 if(selected.size!==ids.length||rows.length!==ids.length)throw invalid();
 if(book.items.length+rows.length>PROJECT_MAX_CONFIGURATIONS)throw Error('O projeto aceita até 32 configurações.');
 const names=new Set(book.items.map(item=>nameKey(item.name??defaultName)));
 // Share an imported CAD revision only with its other selected peers. A
 // second import of the same file must form a separate family of links.
 const groups=new Map(),remap=new Map(rows.map(row=>[row.id,crypto.randomUUID()]));
 if(rows.some(r=>r.stockFrom&&!remap.has(r.stockFrom)))throw Object.assign(invalid(),{code:'stockOrder'});
 for(const row of rows)for(const {group} of row.cadLinks??[]){
  if(!groups.has(group))groups.set(group,{key:crypto.randomUUID(),group:crypto.randomUUID(),count:0});
  groups.get(group).count++;
 }
 return rows.map(row=>{
  const state=copyConfigurationDocument(row.state);
  const parts=state.assembly?.sources??[state],links=new Map(),cadLinks=[];
  for(const {key,group} of row.cadLinks??[]){
   const shared=groups.get(group);
   if(shared.count>1)links.set(key,shared);
  }
  for(const {source} of parts){
   if(!source?.key)continue;
   // A key can resolve to a local handle in IndexedDB. Never let the
   // imported setup inherit the source project's file permissions.
   const shared=links.get(source.key);
   if(shared){
    links.delete(source.key);
    cadLinks.push({key:shared.key,group:shared.group});
   }
   source.key=shared?.key??crypto.randomUUID();
   if(source.solidcraft)source.solidcraft.automatic=false;
  }
  if(links.size)throw invalid();
  return {id:remap.get(row.id),...externalRow(row,state,remap.get(row.stockFrom)),name:importName(row.name,names),state,...(row.workOffset?{workOffset:row.workOffset}:{}),...(row.stockFrom?{stockFrom:remap.get(row.stockFrom)}:{}),...(cadLinks.length?{cadLinks}:{})};
 });
}
