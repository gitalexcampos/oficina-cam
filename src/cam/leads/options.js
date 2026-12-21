// References use model XY, never the current work offset or screen coordinates.
export const leadErrors=Object.freeze({
 invalid:'Confira as posições e as medidas de entrada e saída.',
 required:'Não foi possível respeitar a posição obrigatória de entrada ou saída. Selecione novamente.',
 unsafe:'Sem folga comprovada para a entrada ou saída. Revise o lado, as medidas e os obstáculos.',
 unsupported:'Esta combinação de ferramenta e percurso não permite as entradas e saídas escolhidas.',
 stale:'A referência de entrada ou saída mudou. Selecione novamente na geometria atual.',
 changed:'O percurso de entrada ou saída mudou. Recalcule a operação antes de exportar.'
});
// Rebind only to the same source selection. A change of work zero is not
// a geometry change. Project readers may rebuild bounds and reorder keys.
export function isFinishingLeadOperation(operation){
 return ['parallel','zContour','scallop'].includes(operation);
}
export function leadGeometryKey(p){
 const finishing=isFinishingLeadOperation(p.operation);
 const pocket=p.operation==='contours2d',mode=p.areaMode??(finishing||pocket||p.operation==='adaptive3d'?'stock':'silhouette');
 if(finishing){
  const region=p.zRegion,faces=mode==='faces'?(p.cadFaces?.length?p.cadFaces:p.cadParallelFaces?.length?p.cadParallelFaces:p.areaFaces):null;
  const cavities=mode==='cavity'||mode==='faces'?(p.areaCavities??(p.areaCavity?[p.areaCavity]:[])).map(c=>[c.planeZ,c.loops]):[];
  return leadFingerprint([p.operation,mode,faces,cavities,region&&Object.keys(region).sort().map(k=>[k,region[k]])]);
 }
 const refs=mode==='dxf-profile'?p.dxfProfileIds:
  mode==='model-lines'?p.profileLines?.map(l=>[l.id,l.a,l.b]):
  mode==='cad-profile'?(p.cadProfiles??[p.cadProfile]).map(c=>[c?.matchKey,c?.z,c?.points,c?.circle?.center,c?.circle?.radius]):
  mode==='cad-pocket'?(p.cadPockets??[p.cadPocket]).map(c=>[c?.matchKey,c?.planeZ,c?.loops]):
  pocket&&mode==='silhouette'?(p.silhouetteSide??'inside'):
  mode==='cavity'?(p.areaCavities??[p.areaCavity]).map(c=>[c?.planeZ,c?.loops]):
  mode==='faces'?(p.operation==='adaptive3d'&&p.cadFaces?.length?p.cadFaces:p.areaFaces):null;
 return leadFingerprint([mode,refs]);
}

// Non-security fingerprint for stale references and in-memory motion edits.
// It is not a substitute for proving the actual geometry during planning.
export function leadFingerprint(value){
 const text=JSON.stringify(value);
 let a=2166136261,b=5381;
 for(let i=0;i<text.length;i++){
  const c=text.charCodeAt(i);
  a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c;
 }
 return [text.length,a>>>0,b>>>0].join('-');
}
function check(ok){if(!ok)throw Error(leadErrors.invalid);}
function number(v,min,max){
 check(Number.isFinite(v)&&v>=min&&v<=max);
 return v;
}
function record(value){check(value&&typeof value==='object'&&!Array.isArray(value));}
export const leadPositionLimit=256;

// One mode per role. The first reference stays in the original slot so
// single-point operations retain their exact project shape and motion proof.
export function leadPositions(ref){
 if(!ref||ref.mode==='auto')return [];
 const {additional=[],...first}=ref;
 return [first,...additional.map(point=>({...point,mode:first.mode}))];
}

// Model updates have to move or invalidate the stored references themselves,
// including those after the first pick. Never mutate the detached planner view.
export function leadPositionRefs(leads){
 return [leads.entry,leads.exit].flatMap(ref=>!ref||ref.mode==='auto'?[]:[ref,...(ref.additional??[])]);
}

function coordinates(ref){
 record(ref);
 const {kind='point',id}=ref;
 check(['point','vertex','edge','center','arc-center'].includes(kind));
 if(id!==undefined)check(typeof id==='string'&&id.length>0&&id.length<=256);
 return {kind,x:number(ref.x,-1e6,1e6),y:number(ref.y,-1e6,1e6),...(id===undefined?{}:{id})};
}
function position(ref={},operation){
 record(ref);
 const {mode='auto',additional=[]}=ref;
 check(Array.isArray(additional)&&additional.length<leadPositionLimit);
 if(mode==='auto'){check(!additional.length);return {mode};}
 check(['preferred','required'].includes(mode));
 const first={mode,...coordinates(ref)};
 if(!additional.length)return first;
 if(operation!==undefined&&!isFinishingLeadOperation(operation)&&!['contours2d','adaptive3d'].includes(operation))throw Error(leadErrors.unsupported);
 const points=[first];
 for(const raw of additional){
  const point=coordinates(raw);
  check(raw.additional===undefined&&(raw.mode===undefined||raw.mode===mode));
  check(!points.some(q=>Math.hypot(q.x-point.x,q.y-point.y)<1e-6));
  points.push(point);
 }
 return {...first,additional:points.slice(1)};
}
function shape(value={}){
 record(value);
 const {length=0,radius=0,angle=90,vertical=0,side='auto'}=value;
 check(['auto','left','right'].includes(side));
 for(const distance of [length,radius,vertical])check(distance===0||distance>=.001);
 return {length:number(length,0,10000),radius:number(radius,0,10000),angle:number(angle,0,180),vertical:number(vertical,0,10000),side};
}
export function normalizeLeads(value,operation){
 if(value===undefined)return undefined;
 record(value);
 if(value.enabled===false)return undefined;
 const {enabled,reverse=false,match=true}=value;
 check(enabled===true&&typeof reverse==='boolean'&&typeof match==='boolean');
 const incoming=shape(value.in),outgoing=shape(value.out);
 if(incoming.radius&&incoming.angle===0||!match&&outgoing.radius&&outgoing.angle===0)throw Error(leadErrors.invalid);
 // Adaptive cutting order and the helix location belong to the stock planner.
 if(operation==='adaptive2d'&&(reverse||[value.entry,value.exit].some(ref=>ref?.mode&&ref.mode!=='auto')))
  throw Error(leadErrors.unsupported);
 const leads={enabled,entry:position(value.entry,operation),exit:position(value.exit,operation),reverse,match,in:incoming,out:outgoing};
 for(const key of ['optimizeTransfers','reduceFragments']){
  if(value[key]===undefined)continue;
  check(typeof value[key]==='boolean');
  if(!value[key])continue;
  if(!isFinishingLeadOperation(operation))throw Error(leadErrors.unsupported);
  leads[key]=true;
 }
 if(isFinishingLeadOperation(operation)){
  const followSurface=value.followSurface??operation!=='zContour';
  check(typeof followSurface==='boolean');
  if(reverse||leads.entry.mode==='required'||leads.exit.mode==='required'||operation==='zContour'&&followSurface)
   throw Error(leadErrors.unsupported);
  leads.followSurface=followSurface;
  if(value.precleared!==undefined){
   check(typeof value.precleared==='boolean');
   if(value.precleared)leads.precleared=true;
  }
 }
 if(operation==='adaptive3d'&&(reverse||[leads.entry,leads.exit].some(r=>r.mode==='required')||
    leadPositionRefs(leads).some(r=>!['point','center'].includes(r.kind))))throw Error(leadErrors.unsupported);
 return leads;
}

export function validateFinishingLeadOptions(p){
 const tools={parallel:['flat','ball','tapered-ball','bull','tapered-flat','barrel','form'],
  zContour:['ball','barrel','form'],scallop:['ball']};
 if(!isFinishingLeadOperation(p.operation)||!tools[p.operation].includes(p.tool)||p.cylinderTrace||
    p.rotaryFinish||p.rotaryAngle!==undefined||p.assemblyIds||
    p.leads?.precleared&&(p.operation!=='parallel'||p.parallelMultiLayer||['form','barrel'].includes(p.tool)))
  throw Error(leadErrors.unsupported);
}

export function validateSpatialLeadOptions(p){
 if(p.tool!=='flat'&&(p.adaptiveEngagement||!['bull','tapered-flat'].includes(p.tool))||
    p.cylinderTrace||p.rotaryFinish||p.rotaryAngle!==undefined||p.assemblyIds||
    (p.areaMode!=='cavity'&&leadPositionRefs(p.leads).length))throw Error(leadErrors.unsupported);
}
