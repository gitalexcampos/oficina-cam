// The project reader (including portable HTML) knows data only. Never import
// the catalog, SDK, guest, rotary planner or an executable from this module.
function requireData(ok){
 if(!ok)throw Error('Oficina CAM · Invalid external operation / Operação externa inválida.');
}
function shape(record,keys){
 requireData(record&&typeof record==='object'&&Object.getPrototypeOf(record)===Object.prototype&&
  Object.keys(record).length===keys.length&&keys.every(k=>Object.hasOwn(record,k)));
}
const matches=(v,re)=>typeof v==='string'&&re.test(v);
const name=v=>matches(v,/^[a-z][a-z0-9-]{0,39}$/);
const hash=v=>matches(v,/^[a-f0-9]{64}$/);
const version=v=>matches(v,/^(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/);
const finite=n=>Number.isFinite(n)&&Math.abs(n)<=100000;
const strategies={xyz:'orthogonal-raster/1','rotary.indexed':'indexed-flutes/1','rotary.cylinder':'cylinder-band/1'};

export function validatedExternalOperation(record){
 shape(record,['schema','position','calculation','values','reference','dependencies','opaque']);
 const {schema,position,calculation:c,values,reference,dependencies,opaque}=record;
 requireData(schema===1&&position===0&&Array.isArray(dependencies)&&dependencies.length<=1&&
  dependencies.every(id=>matches(id,/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i)));
 // A reserved, uninterpreted octet vector. The current strategies produce
 // none. Never deserialize, evaluate or give these bytes to a worker.
 requireData(Array.isArray(opaque)&&opaque.length<=4096&&opaque.every(n=>Number.isInteger(n)&&n>=0&&n<256));
 shape(c,['packageId','fingerprint','identity','version','action','operation','family','strategy','unit',
  'schema','algorithm','sdk','abi','entryHash','planner','helpers']);
 requireData(matches(c.packageId,/^[a-z][a-z0-9-]{0,39}(?:\.[a-z][a-z0-9-]{0,39}){2,5}$/)&&
  hash(c.fingerprint)&&hash(c.identity)&&version(c.version)&&name(c.action)&&name(c.operation)&&
  typeof c.family==='string'&&Object.hasOwn(strategies,c.family)&&strategies[c.family]===c.strategy&&
  hash(c.entryHash)&&c.unit==='mm'&&c.sdk===1&&c.schema===1&&version(c.algorithm)&&['js/1','planner/1'].includes(c.abi));
 if(c.abi==='planner/1'){
  shape(c.planner,['id','version']);
  requireData(name(c.planner.id)&&version(c.planner.version));
 }else requireData(c.planner===null);
 requireData(Array.isArray(c.helpers)&&c.helpers.length<=(c.planner?0:24));
 const seen=new Set();
 for(const h of c.helpers){
  shape(h,['id','version','abi','function','required','hash']);
  requireData(hash(h.hash)&&name(h.id)&&version(h.version)&&h.abi==='helper/1'&&name(h.function)&&typeof h.required==='boolean');
  const pair=h.id+'.'+h.function;
  requireData(!seen.has(pair));seen.add(pair);
 }
 const xyz=c.family==='xyz',band=c.family==='rotary.cylinder';
 const keys=['diameter','shankDiameter','flute','reach','safe','feed','plunge','rpm','depth',
  ...xyz?['pitch','outer','island']:['length','stockDiameter','span','reverse'],...band?['quarters']:[]];
 shape(values,keys);
 for(const k of keys)requireData(k==='reverse'?typeof values[k]==='boolean':
  finite(values[k])&&(k==='outer'||k==='island'?Number.isInteger(values[k])&&values[k]>=0&&values[k]<8:values[k]>0));
 if(band)requireData(Number.isInteger(values.quarters)&&values.quarters<=4);
 if(xyz){
  shape(reference,['thickness','edges']);
  requireData(values.outer!==values.island&&finite(reference.thickness)&&reference.thickness>0&&
   Array.isArray(reference.edges)&&reference.edges.length===8&&
   reference.edges.every(edge=>Array.isArray(edge)&&edge.length===4&&edge.every(finite)));
 }else{
  shape(reference,['mount','letter']);
  requireData(['A/X','B/Y'].includes(reference.mount)&&['A','B'].includes(reference.letter));
 }
 return structuredClone(record);
}

// The setup UUID plus position is the operation key. Only complete copies
// and setup imports inherit a recipe. Rebind setup references on import.
export function externalRow(row,state,stockFrom=row.stockFrom){
 if(!Object.hasOwn(row,'externalOperation'))return {};
 const externalOperation=validatedExternalOperation(row.externalOperation);
 requireData(!state.operations?.length&&!state.rotary&&!state.workbench&&!state.assembly&&
  JSON.stringify(externalOperation.dependencies)===JSON.stringify(row.stockFrom?[row.stockFrom]:[]));
 if(row.stockFrom)externalOperation.dependencies=[stockFrom];
 return {externalOperation};
}

// A missing calculation cannot act as a stock source, including transitively.
export function externalDependency(rows,id){
 if(!rows)return;
 let row=rows.find(r=>r.id===id);
 for(let i=0;row&&i<rows.length;i++){
  if(row.externalOperation)return row.externalOperation;
  if(!row.stockFrom)return;
  row=rows.find(r=>r.id===row.stockFrom);
 }
}
