import {getToolReach,validateForm3D,validateToolReachParameters} from '../../tools/cutter.js';

const invalid=()=>Error('Não foi possível validar o pré-desbaste. Recalcule o acabamento com trajetórias lineares e confira o Z seguro.');
const oversized=()=>Error('O pré-desbaste excede o limite de passadas ou pontos. Reduza a área ou aumente o passo vertical.');
const empty=()=>Error('Não há material para o pré-desbaste com esta fresa e esta margem adicional.');
const positive=(n,max=2000)=>Number.isFinite(n)&&n>0&&n<=max;
const toolNumber=n=>Number.isInteger(n)&&n>=1&&n<=999;
const vector=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const maxPaths=50000,maxPoints=350000,maxLayers=2000;

// Tiny XY deltas can disappear at export. Split such a span rather than
// commanding a vertical cut at the lateral feed. G54 may rotate the axes.
function sameExportXY(a,b,origin){
 if(Math.abs(a[0]-b[0])>.002||Math.abs(a[1]-b[1])>.002)return false;
 const [x,y]=origin.position,[u,v]=origin.axes??[[1,0],[0,1]];
 const coordinate=(pt,d)=>Number(((pt[0]-x)*d[0]+(pt[1]-y)*d[1]).toFixed(3));
 return coordinate(a,u)===coordinate(b,u)&&coordinate(a,v)===coordinate(b,v);
}

export function validateFormPrerough(p){
 if(!['parallel','zContour'].includes(p?.operation))throw invalid();
 const profile=validateForm3D(p),tool=p.formRoughTool;
 if(tool?.tool!=='flat'||!toolNumber(p.formFinishNumber)||!toolNumber(tool.toolNumber)||
    tool.toolNumber===p.formFinishNumber||!positive(tool.diameter)||!positive(tool.flute)||
    tool.shankDiameter!=null&&!positive(tool.shankDiameter)||
    tool.flutes!=null&&(!Number.isInteger(tool.flutes)||tool.flutes<1||tool.flutes>12)||
    ![tool.feed,tool.plunge,tool.rpm].every(v=>positive(v,1e6)))
  throw Error('No pré-desbaste, escolha uma fresa de topo reto com número T diferente e confira os dados de corte.');
 validateToolReachParameters(tool);
 if(!positive(p.formRoughAllowance)||!positive(p.formRoughStepdown,tool.flute)||p.formRoughStepdown<.001)
  throw Error('Confira a margem adicional e o passo vertical do pré-desbaste. O passo não deve superar o corte útil.');
 if(tool.diameter/2+p.formRoughAllowance>profile.radius)
  throw Error('A fresa reta e a margem adicional devem caber no diâmetro do perfil.');
 return profile;
}

// A tool library snapshot must never override the setup, work offset, holder,
// fixtures, machine or safe travel height of the parent operation.
export function formPreroughParameters(p){
 const tool=p.formRoughTool,rough={...p,operation:'rough',tool:'flat',depth:p.formRoughStepdown,
  step:Math.min(p.step||tool.diameter/2,tool.diameter*.8),allowance:p.allowance+p.formRoughAllowance};
 // The finish stage owns the CAD selection. The internal rough operation
 // follows its validated spans directly and cannot resolve CAD faces itself.
 for(const key of Object.keys(rough))if(key.startsWith('form')||key.startsWith('parallel')||
  ['leads','zRegion','zPrecleared','zSlopeMin','zSlopeMax','cadFaces','cadParallelFaces'].includes(key))delete rough[key];
 for(const key of ['diameter','flute','flutes','shankDiameter','reach','rpm','feed','plunge','toolNumber','name','id']){
  if(tool[key]!=null)rough[key]=tool[key];else delete rough[key];
 }
 rough.flutes??=2;
 rough.libraryToolId=tool.id;
 return rough;
}

// Local relief only. A flat tool cannot pre-clear the whole finishing volume
// at the tip of a rounded profile. Keep its entire footprint (plus a radial
// margin) within the proven convex cutter envelope, with extra axial stock.
// Work in G54 microns. Rounding Z up protects both the continuous path and
// its rounded NC coordinates; keeping XY verbatim gives identical NC XY.
export function planFormPrerough(model,finish,progress=()=>{}){
 const {p,paths:source,origin,limits,modelSize}=finish,profile=validateFormPrerough(p);
 if(!vector(modelSize)||!vector(model?.size)||modelSize.some((v,i)=>v!==model.size[i])||
    !vector(origin?.position)||!Number.isFinite(p.top)||!Number.isFinite(p.safe)||
    limits?.stockTop!==p.top||!Number.isFinite(limits.bottom)||!Array.isArray(source)||
    finish.pathArcs?.some(row=>row?.length))throw invalid();
 if(source.length>maxPaths)throw oversized();
 const rough=formPreroughParameters(p),extra=p.formRoughAllowance,zero=origin.position[2];
 const ceil=z=>Math.ceil((z-zero)*1000-1e-8),top=ceil(p.top),safe=Math.round(Number((p.safe-zero).toFixed(3))*1000);
 const lift=Math.ceil((profile.offset(rough.diameter/2+extra)+extra)*1000);
 const step=Math.floor(rough.depth*1000+1e-9);
 if(![top,safe,lift,step].every(Number.isSafeInteger)||safe<=top||lift<1||step<1)throw invalid();
 let bottom=top,points=0;
 const rows=[];
 const approaches=new Set(finish.finishingLeads?.rows);
 for(const [index,row] of source.entries()){
  if(approaches.has(index))continue;
  if(!Array.isArray(row)||row.length<2)throw invalid();
  if((points+=row.length)>maxPoints)throw oversized();
  let low=top;
  const targets=row.map(pt=>{
   if(!vector(pt)||pt[2]<limits.bottom-.001||pt[2]>p.safe)throw invalid();
   const z=ceil(pt[2])+lift;
   if(!Number.isSafeInteger(z))throw invalid();
   low=Math.min(low,z);
   return z;
  });
  if(low<top){rows.push({row,targets,low});bottom=Math.min(bottom,low);}
 }
 const layers=Math.ceil((top-bottom)/step);
 if(!layers)throw empty();
 if(layers>maxLayers||layers*points>2e7)throw oversized();
 // Even with repeated layers keep shank and holder completely above stock.
 if(top-bottom>=Math.min(rough.flute,getToolReach(rough))*1000)
  throw Error('O alívio ultrapassa o corte útil ou o comprimento livre da fresa reta.');

 const paths=[];
 let output=0;
 for(let level=0;level<layers;level++){
  const previous=top-level*step,floor=previous-step,seen=new Set();
  progress({message:'Calculando o pré-desbaste do perfil por camadas…',current:level+1,total:layers});
  for(const {row,targets,low} of rows){
   if(low>=previous)continue;
   let active=[];
   function flush(){
    if(active.length<2)return;
    const key=JSON.stringify(active);
    if(!seen.has(key)){
     if(paths.length>=maxPaths||(output+=active.length)>maxPoints)throw oversized();
     paths.push(active);seen.add(key);
    }
    active=[];
   }
   function point(i){
    const z=Math.max(floor,targets[i]);
    if(z>=safe)throw invalid();
    return [row[i][0],row[i][1],zero+z/1000];
   }
   // The chord of the two endpoint maxima lies above the maximum of
   // the two lines. This bounds every point on the segment, including a
   // crossing of the layer plane, and limits each removal to one step.
   // A skipped span always ends the row. Every new row retracts to safe Z
   // before any XY transfer and enters vertically at the plunge feed.
   for(let i=1;i<row.length;i++){
    if(Math.min(targets[i-1],targets[i])>=previous||sameExportXY(row[i-1],row[i],origin)){flush();continue;}
    if(!active.length)active.push(point(i-1));
    active.push(point(i));
   }
   flush();
  }
 }
 if(!paths.length)throw empty();
 return {p:rough,paths,origin,limits,modelSize,formPrerough:{layers,lift:lift/1000,additionalAllowance:extra}};
}
