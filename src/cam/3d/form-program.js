import {validateForm3D} from '../../tools/cutter.js';
import {planFormPrerough,validateFormPrerough} from './form-prerough.js';
import {assertLeadMotion} from '../leads/lead-motion.js';

export function isFormFinish(p){
 return p?.tool==='form'&&(p.operation==='parallel'||p.operation==='zContour');
}
export function wantsFormRough(p){
 return p!=null&&['formRoughTool','formFinishNumber','formRoughAllowance','formRoughStepdown'].some(k=>p[k]!==undefined);
}
export function formSequenceError(){
 return Error('Recalcule o pré-desbaste e o acabamento juntos. Confira as ferramentas, a sequência e as alturas.');
}
export function validateFormFinish(p,model){
 if(!isFormFinish(p)){
  if(wantsFormRough(p))throw formSequenceError();
  return;
 }
 validateForm3D(p);
 if(model?.assemblyParts||model?.assemblyIssues||model?.dxf||p.assemblyIds!==undefined||p.rotaryAngle!==undefined||
    p.rotaryFinish||p.cylinderTrace||p.parallelMultiLayer||p.smoothPath)
  throw Error('O acabamento 3D com perfil exige um modelo único, três eixos e uma só camada, sem suavização.');
 if(wantsFormRough(p))validateFormPrerough(p);
}
function unexpectedMotion(result){
 const certified=result.finishingLeads&&isFormFinish(result.p)&&result.p.leads?.enabled&&result.leadSignature;
 if(certified)assertLeadMotion(result);
 const allowed=certified?['pathFeeds','pathRampEnds','pathContinuations','pathEntryHeights','pathRetractHeights']:[];
 return Object.keys(result).some(k=>k.startsWith('path')&&k!=='paths'&&!allowed.includes(k)&&result[k]!=null);
}
export function assertFormStage(result,inProgram=false){
 const {p}=result;
 if(result.formProgram||!inProgram&&(result.formStage||wantsFormRough(p)))throw formSequenceError();
 if(isFormFinish(p)){
  if(unexpectedMotion(result))throw formSequenceError();
  validateFormFinish(p);
  if(!wantsFormRough(p)&&p.zPrecleared!==true)
   throw Error('Confirme o desbaste prévio da região ou ative o pré-desbaste automático.');
 }
}
function samePoints(paths,expected){
 return Array.isArray(paths)&&paths.length===expected.length&&expected.every((row,i)=>
  row.length===paths[i]?.length&&row.every((pt,j)=>paths[i][j]?.length===3&&pt.every((v,k)=>v===paths[i][j][k])));
}
// A local relief pass cannot be detached from its finishing operation or
// replayed against another cutter. Rebuild from the actual finishing paths
// after flattening the operation tree and normalizing the shared safe height.
export function assertFormSequence(entries){
 for(let i=0;i<entries.length;i++){
  const {result:stage,toolNumber}=entries[i],p=stage?.p;
  if(!stage)continue;
  if(stage.formStage==='rough'){
   if(entries[i+1]?.result?.formStage!=='finish'||p.tool!=='flat'||wantsFormRough(p))throw formSequenceError();
   continue;
  }
  if(!stage.formStage&&!wantsFormRough(p)){
   if(isFormFinish(p))assertFormStage(stage,true);
   continue;
  }
  const prev=entries[i-1],rough=prev?.result;
  if(!isFormFinish(p)||stage.formStage!=='finish'||rough?.formStage!=='rough'||
     toolNumber!==p.formFinishNumber||prev.toolNumber!==p.formRoughTool?.toolNumber||
     [rough,stage].some(r=>r.operations||r.jointStage||unexpectedMotion(r)))
   throw formSequenceError();
  validateFormFinish(p);
  const expected=planFormPrerough({size:stage.modelSize},stage);
  const differs=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
  if(['origin','orientation','modelSize','limits'].some(k=>differs(rough[k],stage[k]))||
     [...new Set([...Object.keys(expected.p),...Object.keys(rough.p)])].some(k=>differs(expected.p[k],rough.p[k]))||
     !samePoints(rough.paths,expected.paths))throw formSequenceError();
 }
}
