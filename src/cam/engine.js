import {isFinishingLeadOperation} from './leads/options.js';
import {estlcamEquipment} from '../postprocessors/estlcam-options.js';
import {addFinishingLeads} from './leads/finishing-leads.js';
import {optimizeFinishingLinks} from './leads/finishing-links.js';
import {createPocketLeadPlan} from './leads/pocket-leads.js';
import {checkedLeadParameters,planLeadChains,certifyLeadMotion,assertLeadMotion} from './leads/lead-motion.js';
import {assertTapPost,validateTap,generateTapping,tapClearanceEnvelope,tappingBlocks} from './2d/tapping.js';
import {createNcKernel} from '../postprocessors/nc-kernel.js';
import {assemblyHeightParameters,generateAssemblyMachining} from '../assembly/assembly-machining.js';
import {sealWallFinish,assertWallFinish,validateWallFinish} from './adaptive/adaptive-wall-finish.js';
import {assignAdaptiveCenters} from './adaptive/adaptive-helix-picks.js';
import {planPlanarRoughing} from './adaptive/adaptive-2d-roughing.js';
import {adaptive3DMotion,validateAdaptive3DMotion,validatePlanarStrategy} from './adaptive/adaptive-3d-motion.js';
import {optimizeAdaptive2DLinks} from './adaptive/adaptive-2d-links.js';
import {adaptive2DPrecision,planAdaptive2D,tryAdaptive2DOpenPlan,verifyAdaptive2DMoves} from './adaptive/adaptive-2d.js';
import {adaptive2DOpenStock,adaptive2DOpenClearance} from './adaptive/adaptive-2d-open.js';
import {adaptive2DHelixOrbit,fitAdaptive2DHelix} from './adaptive/adaptive-2d-entry.js';
import {adaptive2DPlanarFloor} from './adaptive/adaptive-2d-floor.js';
import {adaptive2DMeshDomains} from './adaptive/adaptive-2d-domains.js';
import {createCavityGeometry,selectedCavities} from './3d/cavity.js';
import {planVectorCarve,vcarveRegions} from './2d/vector-vcarve.js';
import {photoMachiningPaths} from '../images/photo-vcarve.js';
import {dxfTracePaths} from '../importers/dxf.js';
import {customProgramLines} from '../postprocessors/custom-program.js';
import {extraPositioning,positionedNativeLines} from '../postprocessors/safe-retract.js';
import {createProgram,programGcodeLines} from '../postprocessors/program.js';
import {verifiedProfileLines,validateLineSelection,flatLinePasses,roundoverLinePasses} from './2d/profile-lines.js';
import {planFormLateral,assertFormLateral,validateFormLateral} from './2d/form-lateral.js';
import {jointRoughParameters,dovetailChannel,planDovetailTrace,validateDovetailTrace,assertDovetailTrace,assertJointRoughAccess} from './2d/dovetail-trace.js';
import {generateScrewSeat,validateScrewSeat} from './2d/screw-seat.js';
import {generateHoleMilling,validateHoleMilling} from './2d/hole-milling.js';
import {validateThreadSelection} from './2d/thread-standards.js';
import {drillDwellBlock} from '../postprocessors/drill-dwell.js';
import {massoDrillingLines} from '../postprocessors/masso-cycles.js';
import {generateDrilling,isFlatDrill,flatDrillChoiceError,validateDrilling,needsDrillPilot} from './2d/drilling.js';
import {futureDrillCaps} from './2d/future-drill-caps.js';
import {generateContours2D,buildOutsideContourArea,cadPocketParameters,cadPocketTarget,dxfPocketParameters,generateLayeredContours2D} from './2d/contours-2d.js';
import {generateProfile2D,validateProfile2D,isVerticalProfile,verticalProfileChoiceError,verticalProfileError,verticalDepthError,certifyVerticalProfile,assertVerticalProfileMotion} from './2d/profile-2d.js';
import {generateAdaptive3D,validateAdaptive3D} from './adaptive/adaptive-3d.js';
import {createAdaptiveGeometry,validateAdaptiveGeometryOptions} from './adaptive/adaptive-geometry.js';
import {generateToleranceSurface,createSurfaceOracle} from './3d/surface-resolution.js';
import {applyFaceResolution} from '../geometry/face-resolution.js';
import {compactLinearPaths} from './path-compaction.js';
import {applyPathSmoothing,validatePathSmoothing} from './path-smoothing.js';
import {createLinkMotion} from './link-kernel.js';
import {applyLocalLinks} from './local-links.js';
import {optimizeContourTransfers,assertContourTransfers} from './2d/contour-transfer-proof.js';
import {orderParallelPaths} from './3d/parallel-order.js';
import {parallelFrame,parallelScanBounds,parallelScanInterval} from './3d/parallel-frame.js';
import {createParallelGrid,parallelGridReplay} from './3d/parallel-grid.js';
import {validatedParallelLoop} from './3d/parallel-loops.js';
import {stockMargins,stockBottom,boundedResolution} from '../geometry/stock.js';
import {validatedPathArcs,mach3ArcPlane,mach3ArcSamples} from './arc-motion.js';
import {verifyContourSpindle} from './2d/profile-entry.js';
import {helixPostEnabled} from './helix.js';
import {chamferEdges} from './2d/chamfer-geometry.js';
import {generateChamfer,validateChamfer,assertChamferMotion} from './2d/chamfer.js';
import {isFormFinish,wantsFormRough,validateFormFinish,assertFormStage} from './3d/form-program.js';
import {planFormPrerough,formPreroughParameters} from './3d/form-prerough.js';
import {isLateralForm,isSpecialMill,isMillCompatible,isSlotTool,isUndercutTool,cutterProfile,validateTaper,cutterComment,getToolReach,validateToolReachParameters} from '../tools/cutter.js';
import {buildArea,restrictArea} from './2d/area.js';
import {ncTranslator} from '../postprocessors/nc-language.js';
import {ncHeaderMessages} from './nc-header-messages.js';
import {getPostProcessor,postOutputLine,postProcessLines,ncMotionComment,ncHeaderLines,checkPostOptions,resolveOperationCoolant,coolantLines,assertNcUnits,ncOutputFormat} from '../postprocessors/post-processors.js';
import {validateFixtures,analyzeFixtureCollisions,assertFixtureClearance} from '../safety/fixtures.js';
import {createFixtureObstacles} from '../safety/fixture-obstacles.js';
import {applyFixtureAvoidance} from '../safety/fixture-paths.js';
import {simulationMotionSegments,simulationTimingSummary} from '../simulation/simulation.js';
import {defaultMachineProfile,machineHolderKey,validateMachineProfile} from '../machines/machine-profile.js';
import {stoppedLinearMotionDuration,trapezoidalMotion} from '../machines/machine-motion.js';
import {withMachineHolder,machineHolderResultMatches} from '../machines/machine-tool.js';
import {generateScallop,validateScallop} from './3d/scallop.js';
import {generateZContour,validateZContour,Z_CONTOUR_PRECLEAR_MESSAGE} from './3d/z-contour.js';
import {MODEL_MIN_DIMENSION_MM,MODEL_MAX_DIMENSION_MM} from '../geometry/model-dimensions.js';
import {readSTLTriangles} from '../importers/stl-import.js';
export function parseSTL(buffer){return readSTLSource(buffer).asMillimeters();}
export function readSTLSource(buffer){
 return prepareSourceMesh(readSTLTriangles(buffer));
}
export function normalize(ts){return prepareSourceMesh(ts).asMillimeters();}
// STL has no unit metadata. Check physical limits only once a scale is known.
// An extent below 0.001 source units can still be a valid size in inches.
function prepareSourceMesh(ts){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const t of ts)for(let j=0;j<9;j++){
  const a=j%3;lo[a]=Math.min(lo[a],t[j]);hi[a]=Math.max(hi[a],t[j]);
 }
 const extents=hi.map((v,i)=>v-lo[i]);
 return {size:extents.slice(),translation:[-lo[0],-lo[1],-hi[2]],asMillimeters(scale=1){
  const size=extents.map(x=>x*scale);
  if(size.some(x=>!Number.isFinite(x)||x<MODEL_MIN_DIMENSION_MM||x>MODEL_MAX_DIMENSION_MM))throw Error('Dimensões inválidas: use STL em mm, até '+MODEL_MAX_DIMENSION_MM+' mm.');
  return {triangles:ts.map(t=>t.map((v,i)=>(v-(i%3===2?hi[2]:lo[i%3]))*scale)),size};
 }};
}
// Absolute setup orientation from the original imported mesh. Rz * Ry * Rx;
// the machining axes and the stock stay aligned with the machine XYZ axes.
export function rotateModel(original,angles){
 if(original.dxf){if(angles.some(angle=>angle%360!==0))throw Error('O desenho DXF permanece no plano XY.');return original;}
 if(!Array.isArray(angles)||angles.length!==3||angles.some(a=>!Number.isFinite(a)||Math.abs(a)>360000))throw Error('Ângulos X, Y e Z devem ser números entre -360000 e 360000 graus.');
 const orientation=angles.map(a=>{const n=((a%360)+540)%360-180;return Object.is(n,-0)?0:n;});
 // Rotation preserves the original triangle order and therefore face membership.
 const faceMetadata=original.cadFaceRanges?{cadFaceRanges:original.cadFaceRanges,cadTessellationToleranceMM:original.cadTessellationToleranceMM}:{};
 if(orientation.every(a=>a===0))return {size:original.size.slice(),triangles:original.triangles.map(t=>t.slice()),orientation,...faceMetadata};
 const trig=a=>{const clean=v=>Math.abs(v)<1e-14?0:Math.abs(v-1)<1e-14?1:Math.abs(v+1)<1e-14?-1:v;return [clean(Math.cos(a*Math.PI/180)),clean(Math.sin(a*Math.PI/180))];};
 const [[cx,sx],[cy,sy],[cz,sz]]=orientation.map(trig),center=[original.size[0]/2,original.size[1]/2,-original.size[2]/2];
 const triangles=original.triangles.map(t=>{const out=[];for(let i=0;i<9;i+=3){const x=t[i]-center[0],y=t[i+1]-center[1],z=t[i+2]-center[2],y1=cx*y-sx*z,z1=sx*y+cx*z,x2=cy*x+sy*z1,z2=-sy*x+cy*z1;out.push(cz*x2-sz*y1,sz*x2+cz*y1,z2);}return out;});
 return {...normalize(triangles),orientation,...faceMetadata};
}
export function demo(){let ts=[],n=24;const p=(i,j)=>[i*3,j*3,4+13*Math.exp(-((i-12)**2+(j-12)**2)/55)+2*Math.sin(i/3)*Math.sin(j/4)];for(let i=0;i<n;i++)for(let j=0;j<n;j++){let a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);ts.push([...a,...b,...c],[...a,...c,...d]);}return normalize(ts);}
function clip(poly,axis,k,above){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ai=above?a[axis]>=k:a[axis]<=k,bi=above?b[axis]>=k:b[axis]<=k;if(ai)out.push(a);if(ai!==bi){let f=(k-a[axis])/(b[axis]-a[axis]);out.push(a.map((x,j)=>x+f*(b[j]-x)));}}return out;}
export function heightGrid(model,h){
 const [w,d,z]=model.size,nx=Math.ceil(w/h),ny=Math.ceil(d/h);
 if(nx*ny>180000)throw Error('Malha muito grande. Aumente a resolução (mm).');
 const cells=new Float64Array(nx*ny).fill(-z);
 let work=0;
 for(const t of model.triangles){
  const x0=Math.max(0,Math.floor(Math.min(t[0],t[3],t[6])/h));
  const x1=Math.min(nx-1,Math.floor(Math.max(t[0],t[3],t[6])/h));
  const y0=Math.max(0,Math.floor(Math.min(t[1],t[4],t[7])/h));
  const y1=Math.min(ny-1,Math.floor(Math.max(t[1],t[4],t[7])/h));
  if(x1<x0||y1<y0)continue;
  // Keep the original work limit, including skipped bounding boxes.
  work+=(x1-x0+1)*(y1-y0+1);
  if(work>18000000)throw Error('STL muito complexo para esta resolução.');
  // No clipping of a horizontal bottom facet can raise a cell above its
  // initial height. Exact equality only: even a very shallow slope matters.
  if(z>0&&t[2]===-z&&t[5]===-z&&t[8]===-z)continue;
  const p=[t.slice(0,3),t.slice(3,6),t.slice(6,9)];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const q=clip(clip(clip(clip(p,0,x*h,true),0,(x+1)*h,false),1,y*h,true),1,(y+1)*h,false);
   let height=cells[y*nx+x];
   for(const v of q)height=Math.max(height,v[2]);
   cells[y*nx+x]=height;
  }
 }
 return {cells,nx,ny,h,z};
}
function drillingContext(model,p){
 const [mx,my]=stockMargins(p),[width,length]=model.size;
 return {origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p),bounds:[-mx,-my,width+mx,length+my]};
}
function planMilledHoles(model,p){
 const generate=p.operation==='screwSeat'?generateScrewSeat:generateHoleMilling;
 return generate(model,p,drillingContext(model,p));
}
export function validate(p,m){
 if(p.profilePassMode==='vertical'&&(!isVerticalProfile(p)||m?.assemblyParts!==undefined||m?.assemblyIssues!==undefined))
  throw Error(verticalProfileError);
 validateFormFinish(p,m);
 if(m?.assemblyParts)p=assemblyHeightParameters(m,p);
 validateAdaptive3DMotion(p);
 validatePlanarStrategy(p);
 validateWallFinish(p);
 if(isSpecialMill(p)){
  validateTaper(p);
  if(!isMillCompatible(p,p.operation)||p.rotaryAngle!==undefined||p.cylinderTrace||p.rotaryFinish||p.adaptiveEngagement||p.adaptive2dStrategy)
   throw Error('Ferramenta incompatível com esta operação ou montagem.');
  if(p.tool==='face-mill'&&(p.areaMode??'stock')!=='stock')
   throw Error('Use o bloco inteiro para facear com pastilhas. A entrada deve ocorrer fora do material.');
  if(p.tool==='barrel'&&p.parallelMultiLayer)throw Error('Use a fresa barril em uma única camada de acabamento, com a região já desbastada.');
  if(p.tool==='roundover'&&p.operation==='trace'&&!(p.depth>=.001&&p.depth<=p.cornerRadius+1e-9))
   throw Error('A profundidade do traço deve ser maior que zero e não ultrapassar o raio de arredondamento.');
  const base=2*cutterProfile(p).flatRadius;
  const width=['face','rough','contours2d'].includes(p.operation)||p.operation==='profile2d'&&p.profileWidth>0?p.step:0;
  if(p.tool!=='roundover'&&p.tool!=='form'&&width>base+1e-9)throw Error('O passo lateral ou a hélice excede o diâmetro plano da base da fresa.');
 }
 if(p.adaptive2dStrategy){
  if(!Number.isFinite(p.step)||p.step<p.diameter*.011||p.step>p.diameter/2)throw Error('No Desbaste 2D experimental, use carga radial entre 1,1% e 50% do diâmetro da fresa.');
  if(p.adaptive2dHelixDiameter!==undefined&&(!Number.isFinite(p.adaptive2dHelixDiameter)||p.adaptive2dHelixDiameter<=0||p.adaptive2dHelixDiameter>p.diameter*.8))throw Error('Diâmetro da hélice: maior que zero e até 80% do diâmetro da fresa.');
 }
 if(p.operation!=='adaptive3d'&&p.adaptiveEngagement)throw Error('Ativação do Adaptativo 3D inválida.');
 if(p.cadFaces!==undefined&&(!['adaptive3d','parallel','zContour','scallop'].includes(p.operation)||p.areaMode!=='faces'||p.areaFaces?.length||p.cadParallelFaces!==undefined||!Array.isArray(p.cadFaces)))
  throw Error('Seleção de faces CAD inválida.');
 if(p.operation==='adaptive2d'&&(p.tool!=='flat'||p.depth<.001||p.depth>p.flute||p.shankDiameter>p.diameter))throw Error('Adaptativo 2D experimental exige fresa reta sem haste maior e camada dentro do corte útil.');if(p.tool==='drill'&&p.operation!=='drill')throw Error('Brocas só podem ser usadas em operações de furação.');
 if(isUndercutTool(p))validateDovetailTrace(p);
 if(isLateralForm(p))validateFormLateral(p,m);
 if(p.tool==='vbit'&&!['vcarve','photo','trace','chamfer','screwSeat'].includes(p.operation))throw Error('Use a fresa em V na Gravação em Linha.');
 if(p.operation==='vcarve'){
  if(!m.dxf||p.areaMode!=='dxf-profile'||p.tool!=='vbit')throw Error('Selecione uma região fechada e uma fresa em V.');
  vcarveRegions(m.dxf,p.dxfProfileIds);
 }
 if(p.operation==='trace'&&p.areaMode==='model-lines'){
  if(m.dxf||p.assemblyIds||p.rotaryAngle!==undefined||p.cylinderTrace||p.rotaryFinish||p.dxfProfileIds?.length||p.profileOffsetEnabled||p.profileWidth||p.profileTabs||(p.profileLineSide??'center')!=='center')throw Error('Área de usinagem inválida.');
  validateLineSelection(p);
 }else if(p.operation==='trace'&&(!m.dxf||p.areaMode!=='dxf-profile'))throw Error('Importe um desenho DXF e selecione seus traços.');
 if(p.tool==='threadMill'&&p.operation!=='thread')throw Error('Use uma fresa de rosca apenas no rosqueamento.');
 if(p.operation==='chamfer'){
  if(![p.top,...stockMargins(p),p.bottomMargin??0].every(v=>Number.isFinite(v)&&v>=0&&v<=10000))throw Error('Margens e topo do bloco inválidos.');
  if(p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace||p.smoothPath||p.restMachining||p.adaptive2dStrategy||p.profileOffsetEnabled||p.profileTabs||
     !['cad-profile','model-lines','silhouette','faces','cavity','dxf-profile'].includes(p.areaMode)||
     !!m.dxf!==(p.areaMode==='dxf-profile'))throw Error('Selecione arestas válidas para o Chanfro 2D.');
  validateTaper(p);validateToolReachParameters(p);
  validateChamfer(p,{origin:resolveOrigin(m.size,p),limits:resolveMachiningLimits(m.size,p)});
  return;
 }
 if(p.operation==='tap'||p.tool==='tap'){
  validateToolReachParameters(p);
  validateTap(m,p,drillingContext(m,p));
  return;
 }
 if(p.operation==='bore'||p.operation==='thread'||p.operation==='screwSeat'){
  if(p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace||p.areaMode!=='stock'||p.smoothPath||p.adaptive2dStrategy||p.restMachining)
   throw Error('Seleção de furação inválida.');
  if(![p.top,...stockMargins(p),p.bottomMargin??0].every(v=>Number.isFinite(v)&&v>=0&&v<=10000))throw Error('Margens e topo do bloco inválidos.');
  validateToolReachParameters(p);
  if(p.operation==='thread')validateThreadSelection(p);
  if(p.operation==='screwSeat')validateScrewSeat(m,p,drillingContext(m,p));
  else validateHoleMilling(m,p,drillingContext(m,p));
  return;
 }
 if(p.operation==='drill'){
 if(!['simple','peck'].includes(p.drillCycle)&&(p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace))
  throw Error('Este ciclo de furação exige uma montagem de 3 eixos.');
 if(![p.top,...stockMargins(p),p.bottomMargin??0].every(v=>Number.isFinite(v)&&v>=0&&v<=10000))throw Error('Margens e topo do bloco inválidos.');
 validateToolReachParameters(p);
 validateDrilling(m,p,drillingContext(m,p));return;
 }if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)||p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode==='model-lines')))throw Error('Use Contorno 2D, Desbaste 2D ou Adaptativo 2D com um perfil fechado do DXF.');if(p.flutes!==undefined&&(!Number.isInteger(p.flutes)||p.flutes<1||p.flutes>12))throw Error('Número de cortes: inteiro de 1 a 12.');if(!['continuous','exact'].includes(p.pathControl??'continuous'))throw Error('Modo de movimento Mach3 inválido.');if(!['stock','silhouette','faces','cavity',...(p.operation==='trace'?['dxf-profile','model-lines']:p.operation==='vcarve'?['dxf-profile']:p.operation==='profile2d'?['cad-profile','dxf-profile','model-lines']:['contours2d','adaptive2d'].includes(p.operation)?['dxf-profile','cad-pocket']:[])].includes(p.areaMode??'stock'))throw Error('Área de usinagem inválida.');if(p.areaMode==='cavity'){const cavities=selectedCavities(p);if(!cavities.length||cavities.some(data=>!data||!Array.isArray(data.loops)||!data.loops.length))throw Error('Selecione a abertura de uma ou mais cavidades antes de calcular.');}if(['contours2d','profile2d','adaptive2d'].includes(p.operation)&&p.silhouetteSide!==undefined&&!['inside','outside'].includes(p.silhouetteSide))throw Error('Escolha o lado interno ou externo da silhueta.');validateAdaptiveGeometryOptions(p);validateTaper(p);validateToolReachParameters(p);const [mx,my]=stockMargins(p),bottomMargin=p.bottomMargin??0,allowance=p.operation==='face'?0:p.allowance;for(const k of ['diameter',...(['vcarve','photo','trace','adaptive3d','zContour','scallop'].includes(p.operation)||p.operation==='profile2d'&&!(p.profileWidth>0)?[]:['step']),'resolution','feed','plunge','rpm','safe',...(p.operation==='face'||p.operation==='scallop'||p.operation==='profile2d'&&['single','continuous'].includes(p.profilePassMode)?[]:['depth']),'flute'])if(!Number.isFinite(p[k])||p[k]<=0||p[k]>1000000)throw Error('Parâmetros devem ser números positivos até 1000000.');if(!Number.isFinite(allowance)||allowance<0||![mx,my,bottomMargin].every(v=>Number.isFinite(v)&&v>=0)||!Number.isFinite(p.top)||p.top<0||Math.max(allowance,mx,my,bottomMargin,p.top)>10000)throw Error('Margem, topo e sobremetal devem estar entre 0 e 10000 mm.');if(!['vcarve','photo','trace','adaptive3d','zContour','scallop'].includes(p.operation)&&p.step>p.diameter*.8)throw Error('Passo lateral máximo: 80% do diâmetro.');if(p.parallelMultiLayer!==undefined&&typeof p.parallelMultiLayer!=='boolean')throw Error('Ativação de múltiplas camadas inválida.');if(p.parallelMultiLayer&&p.operation!=='parallel')throw Error('Múltiplas camadas estão disponíveis no Paralelo 3D.');if(p.operation==='parallel'&&p.parallelMultiLayer&&p.depth<.001)throw Error('A descida por camada deve ser de pelo menos 0,001 mm.');if((p.operation==='rough'||p.operation==='parallel'&&p.parallelMultiLayer)&&p.depth>p.flute+1e-9)throw Error('A descida máxima por camada não pode superar o Corte útil da fresa.');const limits=resolveMachiningLimits(m.size,p);if(p.operation==='face')resolveFacePasses(m.size,p,limits);if(['contours2d','adaptive2d'].includes(p.operation)){
 if(p.contourOrder!==undefined&&(p.operation!=='contours2d'||!['cavity','layer'].includes(p.contourOrder)))throw Error('Ordem de usinagem inválida.');
 if(p.areaMode==='cad-pocket')cadPocketParameters(m,p);
 if(p.contourMultiLayer!==undefined&&typeof p.contourMultiLayer!=='boolean')throw Error('Ativação de múltiplas passadas inválida.');
 if(p.contourMultiLayer&&(p.depth<.001||p.depth>p.flute+1e-9))throw Error('O passo vertical deve ter pelo menos 0,001 mm e respeitar o Corte útil.');
 if(m.dxf&&p.contourDepthMode==='fixed'&&(!Number.isFinite(p.contourDepth)||p.contourDepth<.001))throw Error('Informe uma profundidade fixa de pelo menos 0,001 mm.');
 }if(p.safe<=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','face','contours2d','adaptive3d','adaptive2d','profile2d','zContour','scallop'].includes(p.operation)||!['ball','flat','tapered-ball','vbit','dovetail','t-slot','keyhole','bull','tapered-flat','face-mill','roundover','barrel','form'].includes(p.tool)||!['x','y'].includes(p.direction))throw Error('Operação inválida.');if(p.operation==='parallel')parallelFrame(p,resolveOrigin(m.size,p));validateAdaptive3D(p);validateProfile2D(p,limits);validateZContour(m,p,limits);validateScallop(p,m);}
export function workAxes(origin){return origin.axes??[[1,0,0],[0,1,0],[0,0,1]];}
export function toWork(point,origin){const delta=point.map((v,i)=>v-origin.position[i]);return workAxes(origin).map(axis=>axis.reduce((s,v,i)=>s+v*delta[i],0));}
export function fromWork(point,origin){const axes=workAxes(origin);return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
export function resolveOrigin(size,p){
 const ref=p.originRef??'model',point=p.originPoint??0,zMode=p.originZ??'model-top';
 if(!['model','stock','custom'].includes(ref)||!Number.isInteger(point)||point<0||point>8||!['model-top','stock-top','bottom','stock-bottom','custom'].includes(zMode))throw Error('Seleção do ponto zero inválida.');
 const [w,d,z]=size,[mx,my]=ref==='stock'?stockMargins(p):[0,0];let x,y;
 if(ref==='custom'){x=p.originX;y=p.originY;}else{x=-mx+(w+2*mx)*(point%3)/2;y=-my+(d+2*my)*Math.floor(point/3)/2;}
 const zz=zMode==='model-top'?0:zMode==='stock-top'?p.top:zMode==='bottom'?-z:zMode==='stock-bottom'?stockBottom(size,p):p.originZValue;
 if([x,y,zz].some(v=>!Number.isFinite(v)||Math.abs(v)>100000))throw Error('Coordenadas do zero devem ser finitas e estar entre -100000 e 100000 mm.');
 const names=['mínimo','centro','máximo'],xyLabel=ref==='custom'?'XY personalizado':`${ref==='stock'?'Bloco':'Modelo'} · X ${names[point%3]} / Y ${names[Math.floor(point/3)]}`,zLabel={'model-top':'Topo do modelo','stock-top':'Topo do bloco',bottom:(p.bottomMargin??0)>0?'Base do modelo STL':'Base do modelo/bloco','stock-bottom':'Base do bloco',custom:'Z personalizado'}[zMode];
 const axisX=p.originAxis??'x+',directions={'x+':[1,0,0],'y+':[0,1,0],'x-':[-1,0,0],'y-':[0,-1,0]};
 if(!Object.hasOwn(directions,axisX))throw Error('Orientação dos eixos do zero inválida.');
 const u=directions[axisX],v=[-u[1]||0,u[0],0],axisLabel='X+ → '+axisX.toUpperCase()+' da peça / Y+ → '+(v[0]?'X':'Y')+(v[0]+v[1]>0?'+':'-')+' da peça / Z+ para cima';
 return {position:[x,y,zz],xyLabel,zLabel,axisX,axes:[u,v,[0,0,1]],axisLabel};
}
export function resolveMachiningLimits(size,p){
 const indexed=p.rotaryAngle!==undefined;
 const enabled=indexed||isFlatDrill(p)||['limitTopRef','limitBottomRef','limitTopOffset','limitBottomOffset'].some(k=>p[k]!==undefined),base=-size[2];
 if(!enabled)return {enabled:false,top:p.operation==='face'?resolveFaceTarget(size,p):p.top,bottom:base,stockTop:p.top,assumesClearedAbove:false};
 const dxf=['dxf-profile','model-lines'].includes(p.areaMode),bottomOfStock=stockBottom(size,p);
 const oz=resolveOrigin(size,p).position[2],refs={'stock-top':p.top,'model-top':0,'model-bottom':base,custom:oz};
 if(dxf)refs['stock-bottom']=bottomOfStock;
 const value=(prefix,fallback)=>{const ref=p[prefix+'Ref']??fallback,offset=p[prefix+'Offset']??0;if(!Object.hasOwn(refs,ref)||!Number.isFinite(offset)||Math.abs(offset)>100000)throw Error('Referências e deslocamentos dos limites de usinagem inválidos.');return refs[ref]+offset;};
 // This is a distance into a separate support, never a signed Z offset.
 // Only a planar profile can opt in. The stock and G54 stay unchanged.
 const spoilboard=p.limitBottomRef==='spoilboard';
 if(spoilboard){
  if(p.operation!=='profile2d'||indexed||p.cylinderTrace||p.rotaryFinish)throw Error('A penetração na placa de sacrifício só está disponível no Contorno 2D em 3 eixos.');
  if(!Number.isFinite(p.limitBottomOffset)||p.limitBottomOffset<.001)throw Error('Informe uma penetração de pelo menos 0,001 mm na placa de sacrifício.');
 }
 const requestedTop=value('limitTop','stock-top'),bottomInput=spoilboard?bottomOfStock-p.limitBottomOffset:value('limitBottom','model-bottom');
 // G54 Z0 is the spindle plane even for an eccentric or asymmetric mesh.
 // A shallower user limit is still binding. Round only after intersection.
 // Saved operations without a depth policy were previously clamped at the spindle.
 const explicit=p.indexedDepth===1&&p.limitBottomRef==='custom'&&p.limitBottomOffset<0;
 const requestedBottom=indexed&&!explicit?Math.max(oz,bottomInput):bottomInput;
 if(isFlatDrill(p)&&requestedBottom<bottomOfStock-1e-9)throw Error('O limite inferior não pode ficar abaixo da base do bloco.');
 if(!Number.isFinite(requestedTop)||!Number.isFinite(requestedBottom)||!spoilboard&&p.operation!=='drill'&&requestedBottom<(dxf||p.operation==='profile2d'?bottomOfStock:base)-1e-9)throw Error(!dxf&&(p.bottomMargin??0)>0?'O limite inferior não pode ficar abaixo da base do modelo STL. A margem inferior do bloco não altera o limite de usinagem.':'O limite inferior não pode ficar abaixo da base do bloco.');
 // Facing always starts at the stock top. Do not reinterpret a lower upper limit
 // as already removed stock, and round the plane upward so NC cannot skim
 // below the nominal block just because G54 has a fractional zero.
 if(p.operation==='face'){
  if(requestedTop<p.top-1e-9)throw Error('Faceamento começa no topo do bloco. O limite superior não pode ficar abaixo desse topo.');
  if(requestedBottom>p.top+1e-9)throw Error('O limite inferior do faceamento não pode ficar acima do topo do bloco.');
  const top=oz+Math.ceil((requestedTop-oz)*1000-1e-8)/1000,bottom=oz+Math.ceil((requestedBottom-oz)*1000-1e-8)/1000;
  if(!Number.isFinite(p.safe)||p.safe<=top)throw Error('Z seguro deve ficar acima do topo do bloco e do limite superior de usinagem.');
  return {enabled:true,top,bottom,stockTop:p.top,assumesClearedAbove:false};
 }
 // Round inward in the coordinate system exported to Mach3. Cutting points
 // on either boundary then remain inside it after three-decimal export.
 if(['drill','bore','thread','screwSeat','tap'].includes(p.operation)&&requestedTop<p.top-1e-9)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele.');
 if(isVerticalProfile(p)&&requestedTop<p.top-1e-9)throw Error(verticalDepthError);
 const top=oz+(['drill','bore','thread','screwSeat','tap'].includes(p.operation)||isVerticalProfile(p)?Math.ceil((requestedTop-oz)*1000-1e-8):Math.floor((requestedTop-oz)*1000+1e-8))/1000,bottom=oz+Math.ceil((requestedBottom-oz)*1000-1e-8)/1000,stockTop=Math.min(p.top,top);
 if(top-bottom<.001-1e-9)throw Error('O limite superior deve ficar acima do inferior, com faixa útil de pelo menos 0,001 mm.');
 if(stockTop-(spoilboard?bottomOfStock:bottom)<.001-1e-9)throw Error('A faixa de usinagem não contém espessura útil do bloco.');
 if(spoilboard&&stockTop-bottom>getToolReach(p)+1e-9)throw Error('A penetração na placa de sacrifício ultrapassa o alcance da ferramenta.');
 if(!Number.isFinite(p.safe)||p.safe<=top)throw Error('Z seguro deve ficar acima do limite superior de usinagem.');
 return {enabled:true,top,bottom,stockTop,assumesClearedAbove:stockTop<p.top-1e-9,...(spoilboard?{spoilboardTop:bottomOfStock}:{})};
}
// Keep only the portions of an existing collision-cleared polyline that lie
// inside the Z band. Never lower an excluded point or join across a gap.
function clipPathToLimits(row,limits){
 if(!limits.enabled)return [row];
 const paths=[];let current=[];const same=(a,b)=>a&&b&&a.every((v,i)=>Math.abs(v-b[i])<1e-10),flush=()=>{if(current.length>1)paths.push(current);current=[];};
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i],dz=b[2]-a[2];let lo=0,hi=1;
  if(Math.abs(dz)<1e-14){if(a[2]<limits.bottom||a[2]>limits.top){flush();continue;}}
  else{const t0=(limits.bottom-a[2])/dz,t1=(limits.top-a[2])/dz;lo=Math.max(0,Math.min(t0,t1));hi=Math.min(1,Math.max(t0,t1));}
  if(hi-lo<=1e-12){flush();continue;}
  const at=t=>a.map((v,k)=>k===2?Math.max(limits.bottom,Math.min(limits.top,v+t*(b[k]-v))):v+t*(b[k]-v)),start=at(lo),end=at(hi);
  if(!same(current.at(-1),start)){flush();current.push(start);}if(!same(current.at(-1),end))current.push(end);if(hi<1-1e-12)flush();
 }
 flush();return paths;
}
export function resolveFaceTarget(size,p){
 const oz=resolveOrigin(size,p).position[2];
 return Math.max(p.top,oz+Math.ceil((p.top-oz)*1000-1e-8)/1000);
}
// Each extra pass removes one quantized step below the nominal stock top.
// Quantize the maximum step DOWN: neither the NC nor simulation may take a
// larger axial bite just because G54 uses a fractional work offset.
export function resolveFacePasses(size,p,limits=resolveMachiningLimits(size,p)){
 const top=resolveFaceTarget(size,p),enabled=p.faceMultiPass===undefined?false:p.faceMultiPass,selected=(p.areaMode??'stock')!=='stock';
 if(typeof enabled!=='boolean')throw Error('A opção de múltiplas passagens do faceamento deve ser marcada ou desmarcada.');
 const marginX=selected?0:p.faceMarginX===undefined?0:p.faceMarginX,marginY=selected?0:p.faceMarginY===undefined?0:p.faceMarginY;
 if(![marginX,marginY].every(v=>Number.isFinite(v)&&v>=0&&v<=10000))throw Error('As margens externas X e Y do faceamento devem ficar entre 0 e 10000 mm.');
 let extraPasses=0,stepdown=0;
 if(enabled){
  extraPasses=p.faceExtraPasses===undefined?1:p.faceExtraPasses;
  if(!Number.isInteger(extraPasses)||extraPasses<1||extraPasses>100000)throw Error('Passagens extras do faceamento: informe um número inteiro de 1 a 100000.');
  if(!Number.isFinite(p.depth)||p.depth<.001||p.depth>1000000)throw Error('A descida máxima por camada do faceamento deve ser pelo menos 0,001 mm.');
  if(p.depth>p.flute+1e-9)throw Error('A descida máxima por camada não pode superar o Corte útil da fresa.');
  stepdown=Math.floor(p.depth*1000+1e-8)/1000;
  if(stepdown<.001)throw Error('A descida máxima por camada do faceamento deve ser pelo menos 0,001 mm.');
 }
 const layers=extraPasses+1,oz=resolveOrigin(size,p).position[2],at=index=>oz+Math.round((top-oz-index*stepdown)*1000)/1000,target=extraPasses?at(extraPasses):top;
 if(target<limits.bottom-1e-9)throw Error('As passagens extras do faceamento ultrapassam o limite inferior. Reduza a quantidade de passagens ou a descida máxima por camada.');
 if(4*layers>350000)throw Error('Faceamento excede 350 mil pontos. Reduza a quantidade de passagens extras.');
 const levels=Array.from({length:layers},(_,index)=>index?at(index):top);
 return {top,target,levels,layers,extraPasses,stepdown,removed:Math.max(0,p.top-target),marginX,marginY,roundingLift:Math.max(0,top-p.top)};
}
export function generateFace(model,p){
 p={...p,faceZRef:'stock-top',faceZ:0,allowance:0};
 validate(p,model);const origin=resolveOrigin(model.size,p),alongX=(p.direction==='x')!==['y+','y-'].includes(origin.axisX),limits=resolveMachiningLimits(model.size,p),[w,d]=model.size,passes=resolveFacePasses(model.size,p,limits),{target,layers,levels}=passes,extension=p.faceExtension,pattern=p.facePattern??'zigzag';
 if(p.tool!=='flat'&&!isSpecialMill(p))throw Error('Faceamento exige fresa de topo reto ou ferramenta de facear com fundo plano.');
 if(!Number.isFinite(extension)||extension<0||extension>10000||!['zigzag','oneway'].includes(pattern))throw Error('Confira a extensão e o padrão do faceamento.');
 if(p.safe<=passes.top)throw Error('Z seguro deve ficar acima do plano do faceamento sobre o bloco.');
 const [stockX,stockY]=stockMargins(p),mx=stockX+passes.marginX,my=stockY+passes.marginY,ma=alongX?mx:my,mc=alongX?my:mx,along=alongX?w:d,across=alongX?d:w,rows=Math.max(1,Math.ceil((across+2*mc)/p.step)),r=isSpecialMill(p)?Math.max(cutterProfile(p).radius,(p.bodyDiameter??0)/2):p.diameter/2,extra=r+extension+.002,lo=-ma-extra,hi=along+ma+extra;
 if(!Number.isFinite(rows)||2*(rows+1)*layers>350000)throw Error('Faceamento excede 350 mil pontos. Aumente o passo lateral ou reduza a região e as passagens extras.');
 const paths=[],coord=(a,b,h)=>alongX?[a,b,h]:[b,a,h];
 for(const h of levels){let pass=[];for(let row=0;row<=rows;row++){const cross=-mc+(across+2*mc)*row/rows,reverse=pattern==='zigzag'&&row%2===1,a=coord(reverse?hi:lo,cross,h),b=coord(reverse?lo:hi,cross,h);if(pattern==='oneway')paths.push([a,b]);else pass.push(a,b);}if(pass.length)paths.push(pass);}
 return {paths,p,modelSize:model.size,origin,limits,face:{...passes,reference:'stock-top',offset:passes.extraPasses?target-p.top:0,lanes:rows+1,cutPasses:(rows+1)*layers,extension}};
}
function generateUnrestricted(model,p,replay){validate(p,model);if(p.operation==='face')return generateFace(model,p);const origin=resolveOrigin(model.size,p),parallelAxes=p.operation==='parallel'?parallelFrame(p,origin):null,alongX=parallelAxes?parallelAxes.along[0]!==0:(p.direction==='x')!==['y+','y-'].includes(origin.axisX),limits=resolveMachiningLimits(model.size,p),profile=cutterProfile(p),
 parallelGrid=parallelAxes||p.operation==='rough'?createParallelGrid(model,p,p.resolution,limits,profile,replay):null,
 g=parallelGrid?.grid??heightGrid(model,p.resolution),r=profile.radius,[w,d,z]=model.size,h=g.h,ds=Math.min(h,p.step),extra=ds;let queries=0;
 const height=parallelGrid?.height??((x,y)=>{let best=-z;for(let j=Math.max(0,Math.floor((y-r-extra)/h));j<=Math.min(g.ny-1,Math.floor((y+r+extra)/h));j++)for(let i=Math.max(0,Math.floor((x-r-extra)/h));i<=Math.min(g.nx-1,Math.floor((x+r+extra)/h));i++){if(++queries>50000000)throw Error('Cálculo muito grande. Aumente resolução/passo ou reduza modelo.');let dx=Math.max(i*h-x,0,x-(i+1)*h),dy=Math.max(j*h-y,0,y-(j+1)*h),dist=Math.max(0,Math.hypot(dx,dy)-extra);if(dist<=r){let offset=profile.offset(dist);best=Math.max(best,g.cells[j*g.nx+i]-offset);}}return best+p.allowance+.002;});
 const [mx,my]=stockMargins(p),ma=alongX?mx:my,mc=alongX?my:mx;let paths=[],along=alongX?w:d,across=alongX?d:w,rows=Math.ceil((across+2*mc)/p.step),cols=Math.ceil((along+2*ma)/ds),levels=p.operation==='rough'?Math.ceil((limits.stockTop-limits.bottom)/p.depth):1;
 const frame=parallelAxes&&parallelAxes.along[0]!==0&&parallelAxes.along[1]!==0?parallelAxes:null,bounds={minX:-mx,maxX:w+mx,minY:-my,maxY:d+my},scan=frame?parallelScanBounds(frame,bounds):null;
 if(scan){rows=Math.ceil((scan.maxV-scan.minV)/p.step);cols=Math.ceil((scan.maxU-scan.minU)/ds);}
 if((rows+1)*(cols+1)*levels>350000)throw Error('Percurso excede 350 mil pontos. Aumente passo ou profundidade.');let surfaces=[];
 for(let row=0;row<=rows;row++){
  const cross=scan?scan.minV+(scan.maxV-scan.minV)*row/Math.max(1,rows):-mc+(across+2*mc)*row/Math.max(1,rows),range=frame?parallelScanInterval(frame,cross,bounds):[-ma,along+ma];
  if(!range||range[1]-range[0]<1e-9)continue;
  const count=Math.max(1,Math.ceil((range[1]-range[0])/ds));
  const pointAt=col=>{const u=range[0]+(range[1]-range[0])*col/count;return frame?frame.fromScan([u,cross]):alongX?[u,cross]:[cross,u];};
  // Scalar queries run in increasing scan order, including on reversed passes.
  const line=parallelGrid?.heightLine?parallelGrid.heightLine(count+1,pointAt):[];
  if(!parallelGrid?.heightLine)for(let col=0;col<=count;col++){const [x,y]=pointAt(col);line.push([x,y,height(x,y)]);}
  if(row%2)line.reverse();surfaces.push(line);
 }
 for(let l=1;l<=levels;l++){let level=Math.max(limits.bottom,limits.stockTop-l*p.depth);for(const row of surfaces)paths.push(...clipPathToLimits(row.map(([x,y,v])=>[x,y,p.operation==='rough'?Math.max(level,v):v]),limits));}
 if(!paths.length)throw Error('Nenhum percurso dentro dos limites de usinagem. Ajuste as alturas, a ferramenta ou o sobremetal.');
 if(paths.reduce((n,row)=>n+row.length,0)>350000)throw Error('Percurso excede 350 mil pontos após limitar alturas. Aumente passo ou profundidade.');
 return {paths,p,modelSize:model.size,origin,limits,stockEnvelope:limits.assumesClearedAbove?g:undefined};
}
// Optional approach certificates come only from the planner. Invalid metadata
// falls back to the original safe-height approach. Continuations must meet at
// exactly the same exported coordinate; they cannot create a shortcut.
export function pathEntryHeight(result,index){
 if(result.pathContinuations?.[index]===true&&!pathContinues(result,index))return result.p.safe;
 const value=result.pathEntryHeights?.[index],first=result.paths[index]?.[0];
 return first&&Number.isFinite(value)&&value>=first[2]&&value<=result.p.safe?value:result.p.safe;
}
export function pathContinues(result,index){
 if(index<1||result.pathContinuations?.[index]!==true)return false;
 const a=result.paths[index-1]?.at(-1),b=result.paths[index]?.[0];if(!a||!b)return false;
 const origin=result.origin??resolveOrigin(result.modelSize,result.p),qa=toWork(a,origin),qb=toWork(b,origin);
 return qa.every((v,i)=>Number(v.toFixed(3))===Number(qb[i].toFixed(3)));
}
// Only planner-certified adjacent raster or constant-Z contour links replace
// an approach. These are cutting-feed moves, not rapids through uncut stock.
// Endpoint snapshots bind the certificate to the actual rounded NC geometry;
// altered or stale paths therefore revert to the normal retract sequence.
export function pathDirectLink(result,index){
 if(index<1||!['parallel','contours2d'].includes(result.p.operation))return false;
 const link=result.pathDirectLinks?.[index],a=result.paths[index-1]?.at(-1),b=result.paths[index]?.[0];
 if(!link||!a||!b||![link.from,link.to].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))return false;
 const origin=result.origin??resolveOrigin(result.modelSize,result.p),round=point=>fromWork(toWork(point,origin).map(v=>Number(v.toFixed(3))),origin),aa=round(a),bb=round(b);
 if(!aa.every((v,i)=>Math.abs(v-link.from[i])<1e-9)||!bb.every((v,i)=>Math.abs(v-link.to[i])<1e-9))return false;
 if(result.p.operation==='contours2d')return link.kind==='planar-contour'&&['flat','bull','tapered-flat'].includes(result.p.tool)&&link.diameter===result.p.diameter&&link.allowance===result.p.allowance&&Math.abs(aa[2]-bb[2])<1e-9&&(!result.limits?.enabled||(aa[2]>=result.limits.bottom-1e-9&&aa[2]<=result.limits.top+1e-9));
 let frame;try{frame=parallelFrame(result.p,origin);}catch{return false;}const delta=[bb[0]-aa[0],bb[1]-aa[1]],across=Math.abs(delta[0]*frame.cross[0]+delta[1]*frame.cross[1]),along=Math.abs(delta[0]*frame.along[0]+delta[1]*frame.along[1]);
 if(!Number.isFinite(result.p.step)||across<.0005||across>result.p.step+.002||along>result.p.step*2+.002||Math.hypot(bb[0]-aa[0],bb[1]-aa[1])>result.p.step*2+.004)return false;
 return !result.limits?.enabled||(Math.min(aa[2],bb[2])>=result.limits.bottom-1e-9&&Math.max(aa[2],bb[2])<=result.limits.top+1e-9);
}
export function pathRetractHeight(result,index){
 const value=result.pathRetractHeights?.[index],a=result.paths[index-1]?.at(-1),b=result.paths[index]?.[0],entry=pathEntryHeight(result,index);
 return index>0&&a&&b&&(result.p.operation!=='drill'||a[0]===b[0]&&a[1]===b[1])&&Number.isFinite(value)&&value>=Math.max(a[2],b[2],entry)&&value<=result.p.safe?value:result.p.safe;
}
// Feed values are per destination vertex, matching G1 and arc endpoint indices.
// Invalid/stale reductions cannot increase the nominal feed. Quantize once so
// the simulation uses exactly the F word emitted by the Mach3 post.
function ncCheckedFeed(feed){if(!Number.isFinite(feed)||feed<=0)throw Error('Avanço inválido: informe um valor positivo em mm/min.');return feed;}
export function motionFeedValue(feed){return Math.max(.001,Number(ncCheckedFeed(feed).toFixed(3)));}
function ncSegmentFeed(result,pathIndex,pointIndex,endIndex){
 const nominal=result.pathFeeds?.[pathIndex]??result.p.feed,feeds=(result.p.operation==='contours2d'&&result.p.leads?.enabled||['adaptive3d','adaptive2d','bore','thread','screwSeat'].includes(result.p.operation))?result.pathSegmentFeeds?.[pathIndex]:null;
 let feed=nominal;
 if(['bore','thread','screwSeat'].includes(result.p.operation)&&Array.isArray(feeds))return ncCheckedFeed(feeds[pointIndex]);
 if(Array.isArray(feeds))for(let i=pointIndex;i<=endIndex;i++){const value=feeds[i];if(Number.isFinite(value)&&value>0&&(result.p.operation==='adaptive2d'||value<=nominal))feed=result.p.operation==='adaptive2d'?value:Math.min(feed,value);}
 return feed;
}
export function pathSegmentFeed(result,pathIndex,pointIndex,endIndex=pointIndex){
 return motionFeedValue(ncSegmentFeed(result,pathIndex,pointIndex,endIndex));
}
// Only the experimental planner may relax its exact-stop default. Validate
// the entire index table before streaming any motion. Missing or malformed
// entries retain the operation's G61 fallback, never an unchecked G64 span.
export function validatedHybridStops(result){
 const {p,paths,pathExactStops:rows}=result;
 const planar=p.operation==='adaptive2d'&&['engagement','trochoidal','auto'].includes(p.adaptive2dStrategy)&&
  (p.adaptive2dMotion??'hybrid')==='hybrid'&&result.adaptive2d?.strategy==='engagement'&&!!result.adaptive2d.hybrid;
 const spatial=p.operation==='adaptive3d'&&p.adaptiveEngagement===true&&adaptive3DMotion(p)==='hybrid'&&result.adaptive3d?.strategy==='engagement';
 if(!Array.isArray(rows)||rows.length!==paths.length||p.pathControl!=='exact'||p.tool!=='flat'||!(planar||spatial))return null;
 let exact=0,interior=0;
 for(let i=0;i<rows.length;i++){
  const indices=rows[i];
  if(!Array.isArray(indices))return null;
  let last=0;
  for(const index of indices){
   if(!Number.isInteger(index)||index<=last||index>=paths[i].length-1)return null;
   last=index;
  }
  if(result.pathRampEnds?.[i]===0){
   exact+=indices.length;
   interior+=Math.max(0,paths[i].length-2);
  }
 }
 // Cross-check the planner's optional summary and the endpoints of each
 // replacement transfer before granting any of the requested blends.
 const report=(planar?result.adaptive2d:result.adaptive3d).hybrid;
 if(report!==undefined&&(report?.exact!==exact||report?.blended!==interior-exact))return null;
 if(result.hybridLinks!==undefined){
  if(!Array.isArray(result.hybridLinks))return null;
  let current=-1,stops;
  for(const link of result.hybridLinks){
   if(!Array.isArray(link)||link.length!==2)return null;
   const [i,to]=link;
   if(!Number.isInteger(i)||i<0||i>=rows.length||!Number.isInteger(to)||to<1||to>=paths[i].length)return null;
   if(current!==i){current=i;stops=new Set(rows[i]);}
   if((to>1&&!stops.has(to-1))||(to<paths[i].length-1&&!stops.has(to)))return null;
  }
 }
 return rows;
}
// G61 protects the arrival at a vertex. The approach (or the previous
// row's final block) always arrives at vertex zero in G61. Keep the whole
// row exact if an arc, lift, ramp or rounded-away move could hide a stop.
export function hybridRowStops(result,rows,index,origin){
 if(!rows)return null;
 const row=result.paths[index];
 if(row.length<3||result.pathRampEnds?.[index]!==0||result.pathArcs?.[index]?.length||
    result.pathMicroLifts?.[index]?.length||result.pathFeeds?.[index]!==result.p.feed)return null;
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i];
  if(a[2]!==b[2])return null;
  if(Math.abs(a[0]-b[0])<=.001&&Math.abs(a[1]-b[1])<=.001){
   const from=toWork(a,origin),to=toWork(b,origin);
   if(from.every((v,k)=>Number(v.toFixed(3))===Number(to[k].toFixed(3))))return null;
  }
 }
 const stops=new Set(rows[index]);
 stops.add(row.length-1);
 return stops;
}
// A micro-lift is not an air-cut inference made by the post. It requires a
// planner certificate from the stock BEFORE the move. Bind it to the rounded
// cutter/endpoints; stale metadata falls back to the ordinary cutting move.
export function validatedPathMicroLifts(result,index,origin=result.origin??resolveOrigin(result.modelSize,result.p)){
 if(result.p.operation!=='adaptive3d'||result.p.tool!=='flat')return [];
 const row=result.paths[index],source=result.pathMicroLifts?.[index];if(!row||!Array.isArray(source))return [];
 const round=point=>fromWork(toWork(point,origin).map(v=>Number(v.toFixed(3))),origin),safe=round([0,0,result.p.safe])[2],accepted=[],seen=new Set();
 for(const link of source){
  if(!link||!Number.isInteger(link.start)||link.start< -1||link.end!==link.start+1||link.end>=row.length||seen.has(link.start)||link.diameter!==result.p.diameter||link.allowance!==result.p.allowance)continue;
  const a=link.start===-1?result.paths[index-1]?.at(-1):row[link.start],b=row[link.end];
  if(!a||!b||![link.from,link.to].every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)))continue;
  const aa=round(a),bb=round(b);
  if(!aa.every((v,k)=>Math.abs(v-link.from[k])<1e-9)||!bb.every((v,k)=>Math.abs(v-link.to[k])<1e-9)||Math.abs(aa[2]-bb[2])>1e-9||Math.hypot(aa[0]-bb[0],aa[1]-bb[1])<.001)continue;
  const rampEnd=result.pathRampEnds?.[index]??0;
  if(!Number.isFinite(link.z)||Math.abs(link.z-aa[2]-.3)>1e-9||link.z>safe+1e-9||link.start===-1&&rampEnd>0||link.end<=rampEnd&&link.start>=0)continue;
  if((result.pathFeeds?.[index]??result.p.feed)!==result.p.feed)continue;
  accepted.push({...link,from:aa,to:bb,z:aa[2]+.3});seen.add(link.start);
 }
 return accepted;
}
// Consecutive certified transfers share one lift and one return. No chord is
// invented: every original XY destination remains a separate rapid movement.
export function pathMicroLiftRuns(result,index,origin=result.origin??resolveOrigin(result.modelSize,result.p)){
 const runs=[];
 for(const link of validatedPathMicroLifts(result,index,origin).sort((a,b)=>a.start-b.start)){
  const previous=runs.at(-1);
  if(previous&&previous.end===link.start&&Math.abs(previous.z-link.z)<1e-9&&previous.to.every((v,k)=>Math.abs(v-link.from[k])<1e-9)){
   previous.end=link.end;previous.to=link.to;previous.points.push(link.to);
  }else runs.push({...link,points:[link.to]});
 }
 return runs;
}
function* gcodeHeader(result,origin,hybridStops,options){
 const {p,adaptive3d:a3,contours,limits,area,face}=result,[ox,oy,oz]=origin.position;
 const format=ncOutputFormat(options),f=format.description,angle=n=>n.toFixed(3),safe=p.safe-oz,{language,indexed}=options;
 const ascii=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 +/.-]/g,'').toUpperCase();
 const translate=ncTranslator(language,ncHeaderMessages);
 const tr=format.inch?(key,...values)=>{
  const text=translate(key,...values);
  return (key==='microLift'?text.replace('0.300 MM',f(.3)+' IN'):text).replace(/\bMM\b/g,'IN');
 }:translate;
 const comment=(key,...args)=>'('+tr(key,...args)+')';
 yield comment('prototype');
 if(p.operation==='bore'||p.operation==='thread'||p.operation==='screwSeat'||needsDrillPilot(p)){
  if(p.pilotDiameter>0)yield comment(p.operation==='thread'&&p.threadSide==='external'?'preparedBoss':'preparedBore',f(p.pilotDiameter));
  if(p.operation==='thread')yield comment('threadGeometry',f(p.threadDiameter),f(p.threadPitch),p.threadStarts,p.threadHand==='right'?'RH':'LH');
 }
 for(const z of new Set(contours?.cadPocketFloorZs??[]))yield comment('cadFloor',f(z-oz));
 if(Number.isFinite(contours?.cadPocketFloorZ))yield comment('cadFloor',f(contours.cadPocketFloorZ-oz));
 if(a3){
  if(a3.trochoidal){
   const auto=p.adaptiveStrategy==='auto';
   const strategy=language?tr(auto?'auto':'trochoidal'):auto?'ADAPTATIVO + TROCOIDAL AUTO':'TROCOIDAL';
   yield comment('cycles',strategy,a3.trochoidal.cycles);
  }
  yield comment('adaptive3d',f(p.adaptiveLoad));
  yield comment('steps',f(p.depth),f(p.adaptiveFineStep));
  yield comment('layers',a3.mainLayers,a3.fineLayers,f(a3.resolution));
  yield comment('residual',a3.residualPercent.toFixed(1));
  yield comment('helix');
  yield a3.strategy==='engagement'?comment('sideLimit',angle(a3.engagementLimitDegrees)):comment('constantZ');
  yield ncMotionComment(hybridStops?'hybrid':p.pathControl==='exact'?'exact':'continuous',options,p);
  yield comment(result.restMachining?.enabled?'rest':'independent');
  if(a3.strategy==='engagement'&&a3.unreachableContours)yield comment('unverified');
  if(a3.mesh?.mode==='adaptive')yield comment('refine',f(p.meshTolerance??.1));
  if(a3.links?.microLifts)yield comment('microLift');
  if(a3.corners?.reducedSegments)yield comment('corners');
 }
 if(p.operation==='adaptive2d'){
  yield comment('adaptive2d');
  if(p.adaptive2dStrategy)yield comment('strategy2d',tr(p.adaptive2dStrategy),f(p.step),tr(p.adaptive2dMotion??'hybrid'));
  if(result.adaptive2d?.remainingBeyondTolerance>0)yield comment('walls');
  if(result.adaptive2d?.entryMode==='stock-edge')yield comment('stockEdge');
 }
 if(p.operation==='vcarve')yield comment('vcarve',f(p.depth));
 if(p.operation==='trace')yield comment('trace',f(p.depth));
 if(p.operation==='parallel'){
  yield comment('parallel',angle(parallelFrame(p,origin).angle));
  if(result.links?.smoothLoops)yield comment('loops');
 }
 if(result.profile2d){
  const profile=result.profile2d;
  yield comment('profile',profile.layers,profile.radialPasses);
  if(profile.vertical)yield comment('verticalProfile');
  else yield comment('ramp',angle(profile.rampAngle));
  yield comment('tabs',profile.tabs,f(p.profileTabWidth??4),f(p.profileTabHeight??1));
 }
 if(result.mesh?.mode==='adaptive'){
  const {method,tolerance}=result.mesh;
  yield comment('resolution',f(tolerance),Object.hasOwn(ncHeaderMessages,method)?tr(method):ascii(method));
 }
 if(contours){
  const {layers,z,passes,resolution,wallClearance}=contours,zs=contours.zs??[z];
  if(layers)yield comment('rough2d',layers.length,f(z-oz));
  else if(zs.length>1)yield comment('planarMulti',zs.map(value=>'Z'+f(value-oz)).join(' / '),passes);
  else yield comment('planarSingle',f(z-oz),passes);
  yield result.mesh?.mode==='adaptive'?comment('support',f(resolution),f(result.mesh.tolerance)):comment('meshMargin',f(resolution),f(contours.approximationMargin));
  yield comment(layers?'roughEntry':'finishEntry');
  if(wallClearance?.adjusted){
   yield comment('wallClearance');
   yield comment('shank',f(wallClearance.shankDiameter),f(wallClearance.resolution));
  }
 }
 if(['profile2d','contours2d'].includes(p.operation)&&p.areaMode==='silhouette'){
  yield comment(p.silhouetteSide??(p.operation==='profile2d'?'outside':'inside'));
 }
 const tool=cutterComment(p,language,format.inch?f:null);
 if(tool)yield format.inch?'(IN / '+tool.slice(1):tool;
 if(!indexed)yield comment('userZero');
 if(result.orientation){
  yield comment('orientation',result.orientation.map(angle).join(' / '));
  yield comment('setupRotation');
 }
 if(limits?.enabled){
  yield comment('limits',f(limits.bottom-oz),f(limits.top-oz));
  yield comment('limitsTip');
  if(limits.assumesClearedAbove){
   yield comment('cleared',f(limits.stockTop-oz));
   if(p.operation!=='face')yield comment('protrusions');
  }
 }
 if(area){
  const kind=area.mode==='cavity'?'cavity':area.mode==='silhouette'?'silhouette':'faces';
  yield comment('area',tr(kind),area.method==='exact-selection-boundary'?tr('geomLimit'):tr('grid',f(area.h)));
  const cavities=area.mode==='cavity'?selectedCavities(p):[];
  if(cavities.length===1)yield comment('opening',f(cavities[0].planeZ-oz));
  else if(cavities.length){
   yield comment('pockets',cavities.length);
   for(const [i,data] of cavities.entries())yield comment('pocketZ',i+1,f(data.planeZ-oz));
  }
  yield comment(a3?'areaHelix':'areaVertical');
 }
 if(p.operation==='face'){
  yield comment('face',f(face.target-oz));
  if(face.extraPasses){
   yield comment('extraPasses',face.extraPasses,f(face.stepdown));
   yield comment('removed',f(face.removed),f(face.marginX),f(face.marginY));
  }else yield comment('stockPass');
 }
 // Indexing keeps a single physical pivot for the whole program. Deciding
 // this here avoids searching localized operator instructions for keywords.
 if(!indexed){
  const point=p.originPoint??0,positionNames=['minimum','center','maximum'];
  const xy=()=>p.originRef==='custom'?tr('customXY'):tr(p.originRef??'model')+' / X '+tr(positionNames[point%3])+' / Y '+tr(positionNames[Math.floor(point/3)]);
  const zKey=p.originZ==='bottom'&&p.bottomMargin>0?'modelBottom':p.originZ??'model-top';
  yield comment('zero',language?xy():ascii(origin.xyLabel),language?tr(zKey):ascii(origin.zLabel));
  yield comment('position',f(ox),f(oy),f(oz));
  if(options.postProcessor!=='estlcam')yield comment('setZero');
 }
 if(options.postProcessor!=='estlcam'&&options.postProcessor!=='masso'&&!options.controllerTools)yield comment('tipZero');
 if(result.fixtureReport)yield comment('fixtures');
 else if(indexed&&(options.indexedFixtureComment===''||/^\([^()\r\n]+\)$/.test(options.indexedFixtureComment))){
  if(options.indexedFixtureComment)yield options.indexedFixtureComment;
 }else yield comment('noFixtures');
 yield format.unit+' G17 G90 G94 G40 G49 G80';
 if(result.pathArcs?.some(list=>list?.length)||result.pathSmoothLinks?.some(link=>link?.arcs?.length)){
  yield 'G91.1';
  const multiPlane=result.pathArcs?.some(list=>list?.some(arc=>arc.plane&&arc.plane!=='G17'));
  const helix=p.operation==='profile2d'&&result.pathArcs?.some(row=>row?.[0]?.kind==='helix');
  yield ncMotionComment(helix?'helicalXY':multiPlane?'arc3':'arc2',options,p);
 }
 if(origin.axisLabel){
  const [,v]=workAxes(origin),axisY=(v[0]?'X':'Y')+(v[0]+v[1]>0?'+':'-');
  yield comment('axes',language?tr('axisDirections',(origin.axisX??'x+').toUpperCase(),axisY):ascii(origin.axisLabel));
  yield comment('align');
 }
 yield p.pathControl==='exact'?'G54 G61':'G54 G64';
 if(p.pathControl!=='exact'||hybridStops)yield ncMotionComment('cv',options,p);
 yield 'G0 Z'+format.z(safe);
 yield 'S'+Math.round(p.rpm)+' M3';
 const mach3ms=getPostProcessor(options.postProcessor).id==='mach3'&&(options.drillDwellUnit==='milliseconds'||p.drillCycle==='dwell'&&p.drillDwellUnit==='milliseconds');
 yield mach3ms?'G4 P3000':'G4 P3';
}

// Reference writer used when WebAssembly is unavailable. Share path traversal
// and every arc, link, feed and exact-stop certificate with the native writer.
function ncReferenceWriter(origin,safe,format){
 const oz=origin.position[2],f=format.xyz,feed=value=>format.feed(motionFeedValue(value));
 let active='G17',lines=[];
 return {
  rapidZ:z=>lines.push('G0 Z'+format.z(z-oz)),
  rapidXY(point){const [x,y]=toWork(point,origin);lines.push('G0 X'+f(x)+' Y'+f(y));},
  plunge:(z,v)=>lines.push('G1 Z'+format.z(z-oz)+' F'+feed(v)),
  line(point,v,drill){
   const [x,y,z]=toWork(point,origin);
   lines.push((drill?'G1':'G1 X'+f(x)+' Y'+f(y))+' Z'+format.z(z)+' F'+feed(v));
  },
  arc(arc,plane,v,rWord){
   if(active!==plane.code){lines.push(plane.code);active=plane.code;}
   const [x,y,z]=arc.endPoint;
   const offsets=rWord?['R'+rWord]:arc.center.map((value,k)=>plane.offsets[k]+format.offset(value-arc.startPoint[plane.axes[k]]));
   lines.push((arc.clockwise?'G2':'G3')+' X'+f(x)+' Y'+f(y)+' Z'+format.z(z)+' '+offsets.join(' ')+' F'+feed(v));
  },
  exact:value=>lines.push(value?'G61':'G64'),
  finish(){if(active!=='G17')lines.push('G17');lines.push('G0 Z'+format.z(safe-oz),'M5','M30');},
  ready:()=>lines.length>=1000,
  flush(){const batch=lines;lines=[];return batch;}
 };
}

// A positive R encodes only the minor arc. Recover its centre from the
// actual NC words and reject ill-conditioned or geometrically different
// results. Never fit new arcs to unverified portions of the toolpath.
function ddcsArcRadius(arc){
 const [x,y,z]=arc.startPoint,[u,v,w]=arc.endPoint;
 if(z!==w||!(arc.sweep>0&&arc.sweep<Math.PI-1e-6))return null;
 const dx=u-x,dy=v-y,chord=Math.hypot(dx,dy),word=arc.radius.toFixed(6),r=Number(word);
 if(!(chord>=.002&&r>chord/2))return null;
 const h=(arc.clockwise?-1:1)*Math.sqrt((r-chord/2)*(r+chord/2))/chord;
 const cx=(x+u)/2-dy*h,cy=(y+v)/2+dx*h;
 const error=Math.hypot(cx-arc.center[0],cy-arc.center[1])+Math.abs(r-arc.radius);
 return error<=.000002&&arc.maxDeviation+error<=arc.tolerance?word:null;
}
function* ncMotionLines(result,origin,hybridStops,writer,arcMode,dwellBlock=null){
 // DDCS revisions do not share an unambiguous IJK mode. Estlcam accepts
 // only partial XY arcs, including helical Z. Sample unsupported planes before modal compaction,
 // using the same sweep and endpoint as fixture validation.
 function nativeArc(arc){
  return arcMode==='all'||arcMode==='xy'&&mach3ArcPlane(arc).code==='G17'&&
   (arc.startPoint[0]!==arc.endPoint[0]||arc.startPoint[1]!==arc.endPoint[1]);
 }
 function* writeArc(arc,feed){
  const plane=mach3ArcPlane(arc);
  if(writer.arcEvents){yield* writer.flush();yield* writer.arcEvents(arc,plane,feed);return;}
  if(nativeArc(arc)){
   writer.arc(arc,plane,feed);return;
  }
  if(arcMode==='radius'&&plane.code==='G17'){
   const word=ddcsArcRadius(arc);
   if(word){writer.arc(arc,plane,feed,word);return;}
  }
  let start=true;
  for(const point of mach3ArcSamples(arc,origin,.001)){
   if(start){start=false;continue;}
   writer.line(point,feed,false);
   if(writer.ready())yield* writer.flush();
  }
 }
 const {paths,p}=result,drill=p.operation==='drill';
 function* smoothLoopLines(loop){
  const arcs=new Map(loop.arcs.map(arc=>[arc.start,arc])),feed=ncCheckedFeed(p.feed);
  for(let i=1;i<loop.points.length;i++){
   const arc=arcs.get(i-1);
   if(arc){yield* writeArc(arc,feed);i=arc.end;}
   else writer.line(loop.points[i],feed,false);
   if(writer.ready())yield* writer.flush();
  }
 }
 function* microLiftLines(link){
  writer.rapidZ(link.z);
  for(const point of link.points){
   writer.rapidXY(point);
   if(writer.ready())yield* writer.flush();
  }
  writer.plunge(link.to[2],ncCheckedFeed(p.plunge));
 }
 for(const [pathIndex,row] of paths.entries()){
  if(writer.ready())yield* writer.flush();
  const microLifts=new Map(pathMicroLiftRuns(result,pathIndex,origin).map(link=>[link.start,link]));
  let firstPoint=1;
  if(microLifts.has(-1)){const lift=microLifts.get(-1);yield* microLiftLines(lift);firstPoint=lift.end+1;}
  else if(pathDirectLink(result,pathIndex)){
   const loop=validatedParallelLoop(result,pathIndex,origin);
   if(loop)yield* smoothLoopLines(loop);
   else writer.line(row[0],ncCheckedFeed(p.feed),false);
  }else if(!pathContinues(result,pathIndex)){
   const retract=pathRetractHeight(result,pathIndex);
   writer.rapidZ(retract);
   const prior=paths[pathIndex-1]?.at(-1);
   if(!drill||!prior||prior[0]!==row[0][0]||prior[1]!==row[0][1])writer.rapidXY(row[0]);
   const entry=pathEntryHeight(result,pathIndex);
   if(entry<p.safe&&(entry!==retract||!drill&&p.operation!=='scallop'))writer.rapidZ(entry,true);
   if(!drill)writer.plunge(row[0][2],ncCheckedFeed(p.plunge));
  }
  const stops=hybridRowStops(result,hybridStops,pathIndex,origin);
  let exact=true;
  // The authored G1 samples include NC rounding in their tolerance proof.
  // Reuse them verbatim when this post does not support XYZ interpolation.
  const checkedArcs=validatedPathArcs(result,pathIndex,origin);
  const arcs=new Map((writer.planArcs?writer.planArcs(checkedArcs):checkedArcs)
   .filter(arc=>arc.kind!=='helix'||nativeArc(arc)&&(!writer.keepHelix||writer.keepHelix(arc))).map(arc=>[arc.start,arc]));
  for(let i=firstPoint;i<row.length;i++){
   const lift=microLifts.get(i-1);
   if(lift){yield* microLiftLines(lift);i=lift.end;continue;}
   if(stops&&stops.has(i)!==exact){exact=stops.has(i);writer.exact(exact);}
   const arc=arcs.get(i-1),feed=ncCheckedFeed(ncSegmentFeed(result,pathIndex,i,arc?.end??i));
   if(arc){yield* writeArc(arc,feed);i=arc.end;}
   else writer.line(row[i],feed,drill,i<=result.pathRampEnds?.[pathIndex]);
   if(writer.ready())yield* writer.flush();
  }
  if(dwellBlock){yield* writer.flush();yield dwellBlock;}
 }
 writer.finish();
 yield* writer.flush();
}
// G1 and F are modal in Mach3. Arcs always state G2/G3 and I/J explicitly;
// returning to a line restores G1, including when its feed did not change.
function* compactMach3Motion(lines,feedDigits){
 let motion=null,feed=null,position=[null,null,null];
 for(const line of lines){
  const command=line.match(/^(G0|G1|G2|G3)\s/);
  if(!command){if(line==='G61'||line==='G64')motion=null;yield line;continue;}
  const mode=command[1],next=position.slice(),words=[];let nextFeed=feed,hasAxis=false;
  for(const match of line.matchAll(/([XYZFIJKR])(-?\d+(?:\.\d+)?)/g)){
   const letter=match[1],value=Number(match[2]);
   if(letter==='F')nextFeed=value;else{if('XYZ'.includes(letter)){next['XYZ'.indexOf(letter)]=value;hasAxis=true;}words.push(letter+match[2]);}
  }
  if(mode==='G0'){motion=mode;position=next;yield line;continue;}
  // A dropped empty cut must not consume its F: the next actual cut still
  // needs that feed if it differs from the controller's current modal value.
  if(hasAxis&&next.every((value,i)=>value===position[i]))continue;
  const output=[];if(motion!==mode||mode==='G2'||mode==='G3')output.push(mode);output.push(...words);
  if(nextFeed!==feed&&nextFeed!==null)output.push('F'+nextFeed.toFixed(feedDigits));
  if(output.length)yield output.join(' ');
  motion=mode;feed=nextFeed;position=next;
 }
}
// A standalone XYZ file would silently lose the index, even for an A0 cut.
// Check all operations before a multi-operation export streams its header.
export function assertThreeAxisExport(result){
 if(result?.p?.rotaryFinish||result?.operations?.some(e=>e.result?.p?.rotaryFinish||e.parameters?.rotaryFinish))throw Error('X/Z/A · Mach3 · G93');
 if(result?.p?.cylinderTrace||result?.operations?.some(e=>e.result?.p?.cylinderTrace||e.parameters?.cylinderTrace))throw Error('Trace · X/A · Mach3');
 if(result?.p?.rotaryAngle!==undefined||result?.operations?.some(e=>e.result?.p?.rotaryAngle!==undefined||e.parameters?.rotaryAngle!==undefined))
  throw Error('Use a exportação indexada 3+1 para operações com eixo A.');
}
export function assertDovetailMotion(result){
 assertWallFinish(result);
 assertLeadMotion(result);
 if(result.links?.transferProof)assertContourTransfers(result);
 const form=isLateralForm(result.p)||!!result.formLateral;
 if(!form&&!isUndercutTool(result.p)&&!result.dovetailTrace)return;
 const {modelSize,p,origin}=result;
 validate(p,{size:modelSize,dxf:p.operation==='trace'&&p.areaMode==='dxf-profile'});
 const expected=resolveOrigin(modelSize,p);
 if(!origin||JSON.stringify([origin.position,origin.axes])!==JSON.stringify([expected.position,expected.axes]))
  throw Error('Saída lateral da fresa não comprovada. Recalcule o percurso antes de exportar.');
 const limits=resolveMachiningLimits(modelSize,p);
 const prove=form?assertFormLateral:assertDovetailTrace;
 prove(result,p.operation==='trace'?traceCutHeight(p,origin):limits.bottom,limits,point=>fromWork(toWork(point,origin).map(v=>Number(v.toFixed(3))),origin));
}

// A flat plunge may serve as a subsequent operation's pilot. Verify it
// before accepting the sequence or streaming even the program header.
export function assertFlatDrillMotion(result){
 if(isFlatDrill(result.p)||result.drilling?.axialFeed!==undefined)checkedCutMotion(result,null,true);
}
// Motion validation is common to the native and declarative writers. The
// latter also reconstructs simple drilling rows and receives a typed dwell.
function checkedCutMotion(result,post,nativeDrill){
 assertVerticalProfileMotion(result);
 if(result.p.operation==='chamfer'||result.chamfer){
  const model={size:result.modelSize,assemblyParts:result.chamferParts,dxf:result.p.areaMode==='dxf-profile'};
  const p=assemblyHeightParameters(model,result.p);
  validate(p,model);
  assertChamferMotion({...result,p},{origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p)});
 }
 if(result.p.operation==='bore'||result.p.operation==='thread'||result.p.operation==='screwSeat'||result.p.tool==='threadMill'||result.holeMilling){
  const model={size:result.modelSize,assemblyParts:result.assemblyDrillParts,dxf:result.p.drillHoles?.some(h=>h.kind==='dxf')};
  const p=model.assemblyParts?assemblyHeightParameters(model,result.p):result.p;
  if(!['bore','thread','screwSeat'].includes(p.operation))throw Error('Percurso helicoidal alterado. Recalcule a operação.');
  validate(p,{size:model.size,dxf:model.dxf});
  // Rebuild from saved parameters before export. Never trust a stale helical
  // row, a replaced pilot approach or an inserted rapid between passes.
  const checked=planMilledHoles(model,p);
  if(p.operation==='screwSeat'&&JSON.stringify(result.screwSeat)!==JSON.stringify(checked.screwSeat))throw Error('Percurso helicoidal alterado. Recalcule a operação.');
  for(const key of ['origin','paths','pathArcs','pathEntryHeights','pathRetractHeights','pathSegmentFeeds','pathFeeds','pathMicroLifts','pathContinuations','pathSmoothLinks'])
   if(JSON.stringify(checked[key])!==JSON.stringify(result[key]))throw Error('Percurso helicoidal alterado. Recalcule a operação.');
 }
 let dwellBlock=null;
 if(result.p.tool==='drill'||result.p.operation==='drill'||result.drilling){
  const flat=isFlatDrill(result.p);
  if(flat!==(result.drilling?.axialFeed!==undefined)||flat&&result.assemblyDrillParts!==undefined)
   throw Error('Percurso de furação alterado. Recalcule a operação.');
  const model={size:result.modelSize,assemblyParts:result.assemblyDrillParts,dxf:result.p.drillHoles?.some(h=>h.kind==='dxf')};
  const p=model.assemblyParts?assemblyHeightParameters(model,result.p):result.p;
  validate(p,model);
  if(p.operation!=='drill')throw Error('Percurso de furação alterado. Recalcule a operação.');
  if(flat||nativeDrill||result.drilling?.cycle||!['simple','peck'].includes(p.drillCycle)){
   const checked=generateDrilling(model,p,drillingContext(model,p));
   if(flat&&(JSON.stringify(checked.limits)!==JSON.stringify(result.limits)||p.safe<(result.fixtureAvoidance?.safeZ??0)))
    throw Error('Percurso de furação alterado. Recalcule a operação.');
   for(const key of ['drilling','origin','paths','pathArcs','pathEntryHeights','pathRetractHeights','pathSegmentFeeds','pathFeeds','pathMicroLifts','pathContinuations','pathSmoothLinks'])
    if(JSON.stringify(checked[key])!==JSON.stringify(result[key]))throw Error('Percurso de furação alterado. Recalcule a operação.');
   if(p.drillCycle==='dwell')dwellBlock=post?drillDwellBlock(post.id,p.drillDwell,p.drillDwellUnit):{type:'dwell',dwell:p.drillDwell};
  }
 }
 if(!['continuous','exact'].includes(result.p.pathControl??'continuous'))throw Error('Modo de movimento Mach3 inválido.');
 // Validate before packing coordinates into a fixed-width Wasm frame. A
 // missing component or a fourth axis must never be silently coerced away.
 const origin=result.origin??resolveOrigin(result.modelSize,result.p);
 const vector=v=>Array.isArray(v)&&v.length===3&&Number.isFinite(v[0])&&Number.isFinite(v[1])&&Number.isFinite(v[2]);
 const axes=workAxes(origin),invalid=()=>{throw Error((post?.name??'CAM')+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');};
 if(!vector(origin.position)||!Array.isArray(axes)||axes.length!==3||!vector(axes[0])||!vector(axes[1])||!vector(axes[2])||
    !Number.isFinite(result.p.safe)||Math.abs(result.p.safe-origin.position[2])>=1e21)invalid();
 const [u,v,w]=axes;
 if(u[2]!==0||v[2]!==0||w[0]!==0||w[1]!==0||w[2]!==1||u[0]!==v[1]||u[1]!==-v[0]||
    Math.abs(u[0]*u[0]+u[1]*u[1]-1)>1e-12)invalid();
 if(!Array.isArray(result.paths)||(!result.paths.length&&post?.id!=='mach3'))invalid();
 for(const row of result.paths){
  if(!Array.isArray(row)||!row.length)invalid();
  for(const point of row)if(!vector(point))invalid();
 }
 assertDovetailMotion(result);
 return {origin,dwellBlock};
}
// No controller syntax is emitted here. All links, feed changes and stops
// are dispatched by the very same traversal used by the native writers.
// Only change the writer's work frame. All path, fixture, drill and link
// certificates still belong to the canonical stock frame. Unlike raw points,
// accepted arc centres and endpoints are already in work coordinates.
export function indexedWorkOrigin(origin,alongY){
 return alongY?{...origin,axisX:'y-',axes:[[0,-1,0],[1,0,0],[0,0,1]]}:origin;
}
function indexedNcWriter(makeWriter,origin,alongY){
 if(!alongY)return makeWriter(origin);
 const writer=makeWriter(indexedWorkOrigin(origin,true));
 if(!writer)return null;
 const point=([x,y,z])=>[-y,x,z];
 const mounted=arc=>{
  const [a,b]=arc.center,plane=arc.plane??'G17';
  // G17 XY -> XY, G18 ZX -> YZ (normal +Y becomes -X),
  // G19 YZ -> ZX. Only the second mapping reverses handedness in-plane.
  return {...arc,startPoint:point(arc.startPoint),endPoint:point(arc.endPoint),
   plane:plane==='G17'?'G17':plane==='G18'?'G19':'G18',
   center:plane==='G17'?[-b,a]:plane==='G18'?[b,a]:[b,-a],
   clockwise:plane==='G18'?!arc.clockwise:arc.clockwise};
 };
 const framed={...writer};
 for(const key of ['arc','arcEvents'])if(writer[key])framed[key]=(arc,plane,...rest)=>{
  const q=mounted(arc);
  return writer[key](q,mach3ArcPlane(q),...rest);
 };
 if(writer.keepHelix)framed.keepHelix=arc=>writer.keepHelix(mounted(arc));
 return framed;
}
export function* plannedMotionEvents(result,makeWriter,inProgram=false,alongY=false){
 assertFormStage(result,inProgram);
 assertThreeAxisExport(result);
 if(result.jointProgram||!inProgram&&(result.jointStage||result.p.jointType==='male'&&result.p.jointRoughing!=='none'))
  throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');
 if(result.p.operation==='tap'||result.p.tool==='tap'||result.tapping)
  throw Error('Rosqueamento rígido exige um pós com sincronização do spindle validada.');
 const {origin,dwellBlock}=checkedCutMotion(result,null,true);
 const writer=indexedNcWriter(makeWriter,origin,alongY);
 yield* ncMotionLines(result,origin,validatedHybridStops(result),writer,'all',dwellBlock);
}

// Shared low-level iterator for program preflight/streaming. Public exports
// preflight every operation before yielding any part of a new-controller file.
export function* postOperationLines(result,options={},inProgram=false,ncBatch){
 assertFormStage(result,inProgram);
 if(result.jointProgram)throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');
 assertThreeAxisExport(result);
 const post=getPostProcessor(options.postProcessor);
 assertNcUnits(post,options,options.indexed===true);
 const format=ncOutputFormat(options);
 if(post.custom)throw Error('OFPOST · use gcodeLines / programGcodeLines');
 verifyContourSpindle(result);
 if(result.p.operation==='tap'||result.p.tool==='tap'||result.tapping){
  assertTapPost(post.id);
  if(options.machine!==undefined&&!machineHolderResultMatches(result,options.machine))throw Error('A máquina mudou. Recalcule o rosqueamento com macho.');
  const model={size:result.modelSize,assemblyParts:result.assemblyDrillParts,dxf:result.p.drillHoles?.some(h=>h.kind==='dxf')};
  const p=model.assemblyParts?assemblyHeightParameters(model,result.p):result.p;
  validate(p,{size:model.size,dxf:model.dxf});
  const checked=generateTapping(model,p,drillingContext(model,p),result.tapping?.machine,post.id);
  if(!machineHolderResultMatches(result,result.tapping.machine)||p.safe<(result.fixtureAvoidance?.safeZ??0)||result.drilling||result.holeMilling)
   throw Error('Percurso de rosqueamento com macho alterado. Recalcule a operação.');
  for(const key of ['origin','limits','paths','tapping','pathDirectLinks','pathArcs','pathEntryHeights','pathRetractHeights','pathSegmentFeeds','pathFeeds','pathMicroLifts','pathContinuations','pathSmoothLinks'])
   if(JSON.stringify(checked[key])!==JSON.stringify(result[key]))throw Error('Percurso de rosqueamento com macho alterado. Recalcule a operação.');
  const tr=ncTranslator(options.language,ncHeaderMessages);
  function* rigid(){
   yield '('+tr('prototype')+')';
   yield '('+tr('preparedBore',format.description(p.pilotDiameter))+')';
   const thread=tr('threadGeometry',format.description(p.diameter),format.offset(p.threadPitch),1,p.threadHand==='right'?'RH':'LH');
   yield '('+(format.inch?thread.replace(/\bMM\b/g,'IN'):thread)+')';
   yield* tappingBlocks(checked,toWork,format);
  }
  yield* postProcessLines(rigid(),post,p,options.language,false,null,format);
  return;
 }
 if(isVerticalProfile(result.p)&&options.indexed)throw Error(verticalProfileError);
 if(isFlatDrill(result.p)&&options.indexed)throw Error('Este ciclo de furação exige uma montagem de 3 eixos.');
 const nativeDrill=post.id==='masso'&&options.massoCycles===true&&result.p.operation==='drill'&&result.p.tool==='drill'&&!options.indexed;
 const {origin,dwellBlock}=checkedCutMotion(result,post,nativeDrill);
 // checkedCutMotion replays the complete lateral proof, including the
 // assembled form profile, before either writer can emit a protected row.
 // A hanging keyhole returns into stock, not into free space at a real edge.
 let lateralProof=null;
 if(post.id==='estlcam'){
  const rough=inProgram&&result.jointStage==='rough';
  const work=point=>toWork(point,origin).map(v=>Number(v.toFixed(3)));
  if(rough)assertJointRoughAccess(result,point=>fromWork(work(point),origin));
  if(rough||isUndercutTool(result.p)&&result.dovetailTrace&&result.p.slotMode!=='hanger'||isLateralForm(result.p)&&result.formLateral)
   lateralProof={paths:result.paths,rough,safeZ:Number(format.z(result.p.safe-origin.position[2])),
    // Compare the actual NC words against the certified path, in its output
    // unit. The engagement and exit geometry above remains strictly metric.
    work:point=>work(point).map((value,i)=>Number((i===2?format.z:format.xyz)(value)))};
 }
 const stops=(post.id==='mach3'||post.adaptMotion)?validatedHybridStops(result):null;
 const radius=options.ddcsArcs===true&&options.linearArcs!==true&&
  (post.ddcsIndexed||post.id==='mach3'&&options.indexed===true&&getPostProcessor(options.indexedPost).ddcsIndexed);
 const linearHelix=(result.p.operation==='bore'||result.p.operation==='thread'||result.p.operation==='screwSeat')&&!helixPostEnabled(post.id);
 const arcMode=radius?'radius':post.ddcs||linearHelix||options.linearArcs===true?'none':post.id==='estlcam'?'xy':'all';
 // The native writer has no positive-radius dialect.
 const alongY=options.indexed===true&&options.rotaryOrientation==='B';
 const native=radius||dwellBlock||format.inch?null:indexedNcWriter(frame=>createNcKernel(post,frame,result.p.safe,ncBatch),origin,alongY);
 function* source(){
  yield* ncHeaderLines(gcodeHeader(result,origin,stops,inProgram?options:{...options,drillDwellUnit:undefined}),post,options.language);
  if(!native)yield* ncMotionLines(result,origin,stops,indexedNcWriter(frame=>ncReferenceWriter(frame,result.p.safe,format),origin,alongY),arcMode,dwellBlock);
 }
 function* checkedSource(){
  for(const line of source()){if(!line.startsWith('('))postOutputLine(line,post,false,radius);yield line;}
 }
 // The three original native dialects already include motion and
 // termination. New controllers also adapt the native motion stream.
 // Compress only the already checked, controller-specific XYZ stream.
 function adapt(stream,arcs){
  const blocks=postProcessLines(stream,post,result.p,options.language,arcs,lateralProof,format);
  return nativeDrill?massoDrillingLines(blocks,result,format):blocks;
 }
 let lines=post.id==='mach3'?source():checkedSource();
 if(!native)lines=compactMach3Motion(lines,format.feedDigits);
 if(native&&(post.adaptMotion||post.id==='grbl'&&(isUndercutTool(result.p)||isLateralForm(result.p)))){
  function* combined(){yield* lines;yield* ncMotionLines(result,origin,stops,native,arcMode);}
  yield* adapt(combined(),false);return;
 }
 if(post.id==='mach3')yield* lines;else yield* adapt(lines,radius);
 if(native){
  yield* ncMotionLines(result,origin,stops,native,arcMode);
  if(ncBatch)native.recycle();
 }
}
export function* gcodeLines(result,options={}){
 if(result.jointProgram||result.formProgram){yield* programGcodeLines(result,options);return;}
 if(result.jointStage||result.p.jointType==='male'&&result.p.jointRoughing!=='none')
  throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');
 const post=getPostProcessor(options.postProcessor);
 checkPostOptions(post,options);
 if(post.custom){
  const entry={result,coolant:options.operationCoolant,toolNumber:options.toolNumber??result.p.toolNumber,name:options.operationName??result.p.operation};
  yield* customProgramLines([{program:{operations:[entry]},workOffset:options.workOffset??'G54'}],post.profile,{...options,single:true});
  return;
 }
 if(extraPositioning(options)){
  yield* positionedNativeLines(inner=>gcodeLines(result,inner),result,post,options,result.origin??resolveOrigin(result.modelSize,result.p));
  return;
 }
 const coolant=resolveOperationCoolant(post,{coolant:options.operationCoolant},options);
 const emit=()=>{
  const lines=postOperationLines(result,options);
  if(post.id!=='estlcam')return coolantLines(lines,coolant);
  const origin=result.origin??resolveOrigin(result.modelSize,result.p);
  return estlcamEquipment(lines,options,Number(ncOutputFormat(options).z(result.p.safe-origin.position[2])));
 };
 if(post.id!=='mach3'||options.outputUnit==='in')for(const line of emit()){/* Validate before streaming. */}
 yield* emit();
}
// Bounded chunks avoid retaining an object/string per NC command during export.
export function* ncTextChunks(lines,chunkSize=65536){
 let buffer=[],size=0,first=true;
 for(const line of lines){const text=(first?'':'\n')+line;first=false;buffer.push(text);size+=text.length;
  if(size>=chunkSize){yield buffer.join('');buffer=[];size=0;}
 }
 if(buffer.length)yield buffer.join('');
}
export function gcode(result,options={}){return Array.from(ncTextChunks(gcodeLines(result,options))).join('');}

function assertToolReach(p,required){
 const reach=getToolReach(p);
 if(reach+1e-9>=required)return;
 const measured=p.reach!==undefined&&p.reach!==null&&p.reach!=='';
 throw Error(measured
  ?'Comprimento livre insuficiente. Alcance disponível de '+reach.toFixed(3)+' mm. Alcance necessário de '+required.toFixed(3)+' mm. Reduza a profundidade ou confira a medida real da ponta até a fixação.'
  :'Comprimento livre não informado. A operação requer '+required.toFixed(3)+' mm de alcance. O corte útil de '+p.flute.toFixed(3)+' mm foi usado como limite conservador. Informe o Comprimento livre real, da ponta até a fixação.');
}

function projectedModelAbove(model,z){
 const triangles=[];
 for(const t of model.triangles){
  if(Math.max(t[2],t[5],t[8])<=z+1e-9)continue;
  const outline=clip([t.slice(0,3),t.slice(3,6),t.slice(6,9)],2,z,true);
  for(let i=1;i<outline.length-1;i++){
   const [a,b,c]=[outline[0],outline[i],outline[i+1]];
   if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>1e-12)triangles.push([...a,...b,...c]);
  }
 }
 return triangles;
}

export function adaptive2DProtectionCutoff(p,limits,origin){
 const z=limits.bottom+p.allowance,oz=origin.position[2];
 return oz+Math.ceil((z-oz)*1000-1e-8)/1000-p.allowance;
}

function adaptive2DRegions(model,p,limits,origin,cad){
 const mode=p.areaMode??'stock';
 if(mode==='cavity'||mode==='cad-pocket'||mode==='dxf-profile'){
  const source=mode==='cad-pocket'?'step':mode==='dxf-profile'?'dxf':'mesh-cavity';
  if(source==='step'&&(!cad?.floor||cad.floor.matchKey!==p.cadPocket?.matchKey||!Array.isArray(cad.obstacleTriangles)))
   throw Error('Não foi possível verificar as paredes e ilhas no STEP original. Selecione novamente o fundo CAD.');
  const selection=source==='step'?cadPocketParameters(model,{...p,cadPocket:cad.floor}):model.dxf?dxfPocketParameters(model,p):p;
  const cavities=selectedCavities(selection);
  const dxfBottom=model.dxf&&p.contourDepthMode==='fixed'?limits.stockTop-p.contourDepth:limits.bottom;
  if(dxfBottom<limits.bottom-1e-8)throw Error('A profundidade fixa excede o limite inferior de usinagem.');
  return cavities.map(cavity=>{
   const [outer,...islands]=cavity.loops;
   // A planar floor coincident with the requested limit is still a valid
   // reference for a wall pass. This probe never lowers the cutting limit.
   const probeBottom=p.adaptive2dFinish?-Infinity:limits.bottom;
   const floorZ=source==='step'?cavity.planeZ:source==='mesh-cavity'?adaptive2DPlanarFloor(model,cavity,probeBottom):null;
   const limitBottom=floorZ===null?dxfBottom:Math.max(limits.bottom,floorZ);
   const finalZ=source==='step'?cadPocketTarget({...p,cadPocket:cavity},limits)
    :limitBottom+(model.dxf?0:p.allowance);
   return {...cavity,outer,islands,floorZ,limitBottom,finalZ,source,protectedCAD:source==='step'?cad.obstacleTriangles:undefined,
    boundary:createCavityGeometry(model,{areaCavities:[cavity]})};
  });
 }
 if(model.cadFaceRanges&&!cad?.triangles)throw Error('Não foi possível obter a silhueta original do STEP. Selecione um fundo plano CAD ou mude as alturas.');
 let floorZ=null;
 if(mode==='faces'&&!cad?.triangles&&p.areaFaces?.length){
  const plane=model.triangles[p.areaFaces[0]]?.[2];
  if(Number.isFinite(plane)&&plane>limits.bottom&&p.areaFaces.every(index=>{
   const triangle=model.triangles[index];
   return triangle&&[2,5,8].every(axis=>Math.abs(triangle[axis]-plane)<=1e-7);
  }))floorZ=plane;
 }
 const limitBottom=floorZ??limits.bottom,z=limitBottom+p.allowance;
 const cutoff=adaptive2DProtectionCutoff(p,{...limits,bottom:limitBottom},origin);
 const outside=mode==='silhouette'&&p.silhouetteSide==='outside';
 if(cad?.triangles&&!outside&&!Array.isArray(cad.obstacleTriangles))
  throw Error('Não foi possível confirmar a projeção do STEP original nesta altura. Selecione um fundo de bolsão ou altere a faixa de alturas.');
 const obstacleTriangles=outside?undefined:cad?.triangles
  ?cad.obstacleTriangles
  :projectedModelAbove(model,cutoff);
 return adaptive2DMeshDomains(model,{...p,areaMode:mode},{projectedTriangles:cad?.triangles,obstacleTriangles}).map(domain=>({...domain,
  source:cad?.triangles?'step':domain.source,protectedCAD:cad?.triangles?(outside?cad.triangles:cad.obstacleTriangles):undefined,
  floorZ,limitBottom,finalZ:z}));
}

function adaptive2DLinkTiming(origin,machine,feed,safe){
 const speed=Math.min(machine.maxFeed,feed)/60;
 const motion=createLinkMotion(origin,machine);
 const stopped=(a,b,kind)=>motion?motion(a,b,kind,feed):stoppedLinearMotionDuration(toWork(a,origin),toWork(b,origin),kind,feed,machine);
 return {
  machine,motion,
  cut:(a,b)=>motion?motion(a,b,'cut',feed):stopped([...a,0],[...b,0],'cut'),
  lowerBound:distance=>trapezoidalMotion(distance,0,0,speed,machine.acceleration).duration,
  retract:(a,b,z)=>stopped([...a,z],[...a,safe],'rapid')+
   stopped([...a,safe],[...b,safe],'rapid')+stopped([...b,safe],[...b,z],'rapid')
 };
}

function generateAdaptive2DRegion(model,p,region,planning,progress){
 const {requestedLimits,origin,strategy,tolerance,hasFixtures,machine,layout,repair,checkFixtures,compareLinks}=planning;
 const {outer,islands,boundary,floorZ,limitBottom}=region;
 const lattice=origin.position,oz=lattice[2],ceilZ=z=>oz+Math.ceil((z-oz)*1000-1e-8)/1000;
 const limits=limitBottom===requestedLimits.bottom&&floorZ===null?requestedLimits:{...requestedLimits,enabled:true,bottom:limitBottom};
 if(limits.top<limits.stockTop-1e-9)throw Error('A entrada helicoidal experimental exige o topo do bloco como limite superior.');
 const bottom=ceilZ(region.finalZ),top=ceilZ(limits.stockTop),safe=ceilZ(p.safe),radius=p.diameter/2;
 if(bottom>=top-.001+1e-9)throw Error('O sobremetal e os limites Z não deixam profundidade útil na cavidade.');
 assertToolReach(p,top-bottom);
 const protectedModel=region.protectedCAD?{...model,triangles:region.protectedCAD}:model;
 const protect=createAdaptiveGeometry(protectedModel,{...p,allowance:0}).level(region.protectedCAD?0:bottom-p.allowance+.002);
 const pocket={outer,islands},preferred={mode:'helix',center:region.seed,radius:radius*1.95,rampAngle:p.adaptive2dRampAngle??4};
 if(!(preferred.rampAngle>0&&preferred.rampAngle<=10))throw Error('Ângulo da hélice do Adaptativo 2D deve ser maior que zero e até 10°.');
 const stepdown=Math.floor(p.depth*1000+1e-8)/1000;
 const [mx,my]=stockMargins(p),clearance=radius+p.allowance+.002;
 if(p.adaptive2dStrategy){
  const bounds={min:[-mx,-my],max:[model.size[0]+mx,model.size[1]+my]};
  return planPlanarRoughing({model,p,origin,limits,region,protect,bounds,top,bottom,safe,stepdown,tolerance,hasFixtures,checkFixtures,compareLinks,
   linkTiming:adaptive2DLinkTiming(origin,machine,motionFeedValue(p.feed),safe),progress});
 }
 const stockBounds=p.areaMode==='cad-pocket'&&region.source==='step'&&!hasFixtures&&!strategy&&!layout
  ?adaptive2DOpenStock(pocket,{min:[-mx,-my],max:[model.size[0]+mx,model.size[1]+my]}):null;
 const clearsModel=(a,b)=>protect.segmentClearance(a,b)>=clearance-1e-9;
 const edgeSweep=(a,b)=>adaptive2DOpenClearance(stockBounds,a,b,radius,clearance)&&clearsModel(a,b);
 const planOptions={tool:p.tool,diameter:p.diameter,stockToLeave:p.allowance,stepdown,radialEngagement:p.step,topZ:top,bottomZ:bottom,safeZ:safe,tolerance,lattice};
 const open=stockBounds&&tryAdaptive2DOpenPlan(pocket,stockBounds,{...planOptions,certifyStraight:edgeSweep});
 const entryOptions={tolerance,layerDepth:Math.min(stepdown,top-bottom)},openingClearance=([x,y])=>boundary.query(x,y).distance;
 const entry=open?.entry??fitAdaptive2DHelix(preferred,radius,p.allowance,lattice,region.bounds,point=>Math.min(openingClearance(point),protect.query(...point).distance),entryOptions);
 if(!entry){
  if(fitAdaptive2DHelix(preferred,radius,p.allowance,lattice,region.bounds,openingClearance,entryOptions))throw Error(region.source==='mesh-cavity'?'O STL bloqueia a entrada em hélice na profundidade pedida. Confira o limite inferior da cavidade.':'O modelo bloqueia a entrada em hélice na profundidade pedida. Confira o limite inferior da região.');
  throw Error('Não foi encontrado espaço para uma entrada em hélice na cavidade selecionada com esta fresa e este sobremetal. Confira a faixa de alturas ou use uma fresa menor.');
 }
 const relocatedEntry=!open&&entry.center!==(region.originalSeed??region.seed),smallerEntry=!open&&entry.radius<preferred.radius;
 if(floorZ!==null)progress?.({message:'Profundidade limitada pelo fundo plano da cavidade.'});
 if(relocatedEntry)progress?.({message:'Entrada em hélice reposicionada dentro da cavidade.'});
 if(smallerEntry)progress?.({message:'A hélice foi ajustada à largura da cavidade.'});
 if(open)progress?.({message:'Entrada pela borda do bloco em cada camada.'});
 const mode=strategy??'flow';
 const linkTiming=machine&&!open?adaptive2DLinkTiming(origin,machine,motionFeedValue(p.feed),safe):undefined;
 const repairGuard=repair?clearsModel:null;
 const plan=open?.plan??planAdaptive2D(pocket,{...planOptions,entry,strategy:mode,linkTiming,waveLayout:layout,repairGuard},progress);
 if(!plan.complete)throw Error('O Adaptativo 2D não limpou a cavidade dentro da tolerância. O percurso incompleto foi bloqueado.');
 const total=key=>plan.layers.reduce((sum,layer)=>sum+(layer[key]??0),0);
 const circularCuts=total('circularCuts');
 if(mode==='circular'&&!circularCuts)throw Error('Não foi possível verificar passadas circulares dentro da carga radial. Escolha outro centro de entrada.');
 const snap=point=>fromWork(toWork(point,origin).map(v=>Number(v.toFixed(3))),origin);
 plan.start=snap(plan.start);for(const move of plan.moves)move.to=snap(move.to);
 for(const layer of plan.layers)layer.z=snap([0,0,layer.z])[2];
 const clearsSegment=open?edgeSweep:(a,b)=>boundary.segmentClearance(a,b)>=clearance-1e-9&&clearsModel(a,b);
 // Both the boundary and the conservative projection down to the bottom
 // limit are fixed in XY. Only reuse a clearance for the same rounded chord.
 const provenXY=plan.layers.length>1?new Set():null;
 const certifyStraight=provenXY?(a,b)=>{
  const key=a[0]+','+a[1]+','+b[0]+','+b[1];
  if(provenXY.has(key))return true;
  if(!clearsSegment(a,b))return false;
  if(provenXY.size<100000)provenXY.add(key);
  return true;
 }:clearsSegment;
 const paths=[],pathEntryHeights=[],pathSegmentFeeds=[],pathRampEnds=[],clearedLinks=[];let row,from=plan.start;
 for(const {kind,to} of verifyAdaptive2DMoves(plan,pocket,entry,radius,{certifyStraight,compactCertifiedCuts:mode==='flow',reusePlanarLayers:true})){
  if(kind!=='rapid'&&kind!=='retract'){
   const startsPath=['entry','entry-approach','open-entry'].includes(kind),a=startsPath?to:from;
   if(!certifyStraight(a,to))
    throw Error('Entrada, corte ou ligação do Adaptativo 2D intercepta uma parede, ilha ou detalhe do modelo.');
   if(startsPath){
    row=[to];paths.push(row);pathEntryHeights.push(to[2]);pathSegmentFeeds.push([]);pathRampEnds.push(0);
   }else if(to.some((v,i)=>v!==from[i])){
    if(kind==='helix'||kind==='helix-floor'){
     if(from[2]-to[2]>Math.hypot(to[0]-from[0],to[1]-from[1])*Math.tan(entry.rampAngle*Math.PI/180)+1e-9)
      throw Error('A hélice arredondada excede o ângulo de entrada.');
     pathSegmentFeeds.at(-1)[row.length]=p.plunge;pathRampEnds[pathRampEnds.length-1]=row.length;
    }
    if(kind==='link')clearedLinks.push({path:paths.length-1,point:row.length});
    row.push(to);
   }
  }
  from=to;
 }
 return {paths,pathEntryHeights,pathSegmentFeeds,pathRampEnds,p:{...p,safe,pathControl:'exact'},origin,limits,modelSize:model.size,adaptive2d:{experimental:true,layers:plan.layers.map(layer=>layer.z),clearedLinks,cuttingTransfers:total('cuttingTransfers'),
  circularCuts,circularLength:total('circularLength'),frontCuts:total('frontCuts'),frontLength:total('frontLength'),
  ...(mode==='flow'?{flowCuts:total('frontCuts'),flowLength:total('frontLength')} : {}),
  engagementTargetDegrees:plan.engagementTargetDegrees,entryCenter:entry.center.slice(),relocatedEntry,smallerEntry,
  entryOrbitDiameter:open?0:2*adaptive2DHelixOrbit(entry,radius,lattice),...(open?{entryMode:'stock-edge'}:{}),floorZ,effectiveBottom:bottom,
  ...(region.source==='mesh-cavity'?{}:{geometrySource:region.source})}};
}

// Compare viable layouts from fresh stock. A smaller footprint uses the
// local flow without extra searches. A wide pocket gets a longer straight-pass
// candidate; if the initial entry fails, it can also try from a short side.
function bestAdaptive2DRegion(model,p,region,planning,progress){
 const {bounds,seed}=region;
 const span=bounds?.min.map((min,i)=>bounds.max[i]-min);
 if(p.adaptive2dStrategy||!planning.machine||!span||Math.min(...span)<p.diameter*6)
  return generateAdaptive2DRegion(model,p,region,{...planning,repair:true},progress);
 const layoutOptions=[{candidate:region},{candidate:region,layout:'clockwise'}];
 if(Math.min(...span)>=p.diameter*12)layoutOptions.push({candidate:region,layout:'long-straight'});
 const middle=bounds.min.map((min,i)=>min+span[i]/2),axis=span[0]>span[1]?0:1;
 const alternative=middle.slice(),inset=span[axis]/8;
 alternative[axis]=seed[axis]<middle[axis]?bounds.min[axis]+inset:bounds.max[axis]-inset;
 if(Math.min(...span)>=p.diameter*12&&Math.hypot(...alternative.map((v,i)=>v-seed[i]))>=p.diameter*2)
  layoutOptions.push({candidate:{...region,seed:alternative,originalSeed:seed},layout:'side-entry',recovery:true});

 let best,seconds=Infinity,failure,compared=0;
 for(const {candidate,layout,recovery} of layoutOptions){
  if(recovery&&best)break;
  if(layout)progress?.({message:'Comparando percursos do Adaptativo 2D…'});
  try{
   const repair=!best&&layout===layoutOptions.at(-1).layout;
   const path=generateAdaptive2DRegion(model,p,candidate,{...planning,layout,repair},progress);
   const duration=simulationTimingSummary(path,planning.machine).duration;
   compared++;
   if(duration<seconds){best=path;seconds=duration;}
  }catch(error){failure??=error;}
 }
 if(!best)throw failure??Error('O Adaptativo 2D não encontrou um percurso verificável.');
 if(compared>1)best.adaptive2d.layoutsCompared=compared;
 return best;
}

function generateExperimentalAdaptive2D(model,p,jobContext,progress){
 const origin=resolveOrigin(model.size,p),limits=resolveMachiningLimits(model.size,p);
 const requestedTolerance=p.meshTolerance??.24,{tolerance}=adaptive2DPrecision(p.diameter,p.step,requestedTolerance);
 const strategy=jobContext.adaptive2dStrategy,hasFixtures=!!jobContext.fixtures?.length;
 // Never trade a known clearance move for a timed link on a guessed machine.
 if(jobContext.adaptiveAssembly&&p.adaptive2dFinish)validateWallFinish(p,false,true);
 const compareLinks=!!jobContext.machine&&!jobContext.adaptiveAssembly;
 const planning={requestedLimits:limits,origin,tolerance,strategy,hasFixtures,compareLinks,
  machine:!p.adaptive2dStrategy&&(strategy||hasFixtures)?null:validateMachineProfile(jobContext.machine)};
 if(hasFixtures&&p.leads&&p.leads.entry.mode!=='auto')planning.checkFixtures=candidate=>{
  certifyLeadMotion(candidate);
  const report=analyzeFixtureCollisions(candidate,jobContext.fixtures,{segments:simulationMotionSegments(candidate)});
  assertFixtureClearance(report);
  return report.complete;
 };
 const refined=tolerance<requestedTolerance;
 if(refined)progress?.({message:'Tolerância de cálculo ajustada para preservar a carga ótima · '+Number(tolerance.toPrecision(6))+' mm.'});
 const regions=assignAdaptiveCenters(adaptive2DRegions(model,p,limits,origin,jobContext.adaptiveCAD),p);
 const results=regions.map((region,index)=>{
  const multiple=regions.length>1;
  if(multiple)progress?.({message:'Adaptativo 2D: região '+(index+1)+'/'+regions.length+'…'});
  const report=p.adaptive2dStrategy?event=>progress?.({...event,fraction:(index+event.fraction)/regions.length}):progress;
  try{return bestAdaptive2DRegion(model,p,region,planning,report);}
  catch(error){if(!multiple)throw error;throw Error('Região '+(index+1)+'/'+regions.length+' · '+error.message);}
 });
 const [result]=results;
 // The stock envelope is only needed by the winning result's simulation,
 // after the cutting layouts have been compared by motion time.
 result.stockEnvelope=limits.assumesClearedAbove?heightGrid(model,boundedResolution(model.size,p,p.resolution,155000)):undefined;
 if(refined)result.adaptive2d.planningTolerance=tolerance;
 if(results.length===1)return result;
 const stats=results.map(item=>item.adaptive2d),summary=result.adaptive2d;
 summary.regionCount=results.length;
 if(p.adaptive2dFinish){
  let offset=0;
  summary.finish={regions:results.map(item=>{
   const part=item.adaptive2d.finish;
   const start=offset+part.start;
   offset+=item.paths.length;
   return {...part,start};
  })};
 }
 summary.layers=[...new Set(stats.flatMap(item=>item.layers))].sort((a,b)=>b-a);
 summary.floorZ=null;
 summary.effectiveBottom=Math.min(...stats.map(item=>item.effectiveBottom));
 summary.relocatedEntry=stats.some(item=>item.relocatedEntry);
 summary.smallerEntry=stats.some(item=>item.smallerEntry);
 if(stats.some(item=>item.entryMode==='stock-edge'))summary.entryMode='stock-edge';
 result.limits={...result.limits,bottom:Math.min(...results.map(item=>item.limits.bottom))};
 for(const key of ['cuttingTransfers','circularCuts','circularLength','frontCuts','frontLength','flowCuts','flowLength']){
  if(summary[key]!==undefined)summary[key]=stats.reduce((sum,item)=>sum+item[key],0);
 }
 if(p.adaptive2dStrategy){
  for(const key of ['cuts','verifiedLinks','verifiedLength','avoidedRetracts','linkSecondsSaved','reachableArea','remainingArea','remainingBeyondTolerance','layoutsCompared'])
   summary[key]=stats.reduce((sum,item)=>sum+(item[key]??0),0);
  if(p.adaptive2dStrategy==='auto'&&stats.some(item=>item.selectedStrategy==='auto'))summary.selectedStrategy='auto';
  for(const key of ['trochoidal','hybrid']){
   const parts=stats.map(item=>item[key]).filter(Boolean);
   if(!parts.length)continue;
   const combined=summary[key]={...parts[0]};
   for(const field of Object.keys(combined)){
    if(field==='deviation')continue;
    combined[field]=typeof combined[field]==='boolean'?parts.some(part=>part[field]):parts.reduce((sum,part)=>sum+part[field],0);
   }
  }
 }
 for(const next of results.slice(1)){
  const offset=result.paths.length;
  if(next.leadMarkers)result.leadMarkers.push(...next.leadMarkers);
  for(const link of next.adaptive2d.clearedLinks)summary.clearedLinks.push({...link,path:link.path+offset});
  for(const [path,point] of next.hybridLinks??[])result.hybridLinks.push([path+offset,point]);
  for(const key of ['paths','pathEntryHeights','pathSegmentFeeds','pathRampEnds','pathFeeds','pathContinuations','pathExactStops']){
   if(!next[key])continue;
   for(const item of next[key])result[key].push(item);
  }
 }
 return result;
}

function generatePhoto(model,p){
 const limits=resolveMachiningLimits(model.size,p),origin=resolveOrigin(model.size,p),plan=photoMachiningPaths(p,p.top,origin.position[2],p.top-limits.bottom);
 if(model.orientation?.some(v=>v%360)||plan.width>model.size[0]+1e-8||plan.height>model.size[1]+1e-8)throw Error('A área da foto deve caber no bloco plano, sem rotação do modelo.');
 if(!plan.paths.length)throw Error('A foto não contém sulcos nestes ajustes.');
 const oz=origin.position[2],safe=oz+Number((p.safe-oz).toFixed(3));
 if(safe<=p.top||p.top-plan.geometry.depth<limits.bottom-1e-9||p.top>limits.top+.001)throw Error('Confira a profundidade, os limites e o Z seguro do bloco.');
 limits.stockTop=p.top;limits.assumesClearedAbove=false;
 const {paths,...photoInfo}=plan;
 return {paths,p,modelSize:model.size,origin,limits,photoInfo};
}
function generateVectorCarve(model,p){
 const origin=resolveOrigin(model.size,p),limits=resolveMachiningLimits(model.size,p),oz=origin.position[2];
 const maxDepth=Math.min(p.depth,p.flute,cutterProfile(p).coneHeight,p.top-limits.bottom);
 if(maxDepth<.001||limits.top<p.top-1e-9||oz+Number((p.safe-oz).toFixed(3))<=p.top)throw Error('Confira a profundidade, os limites e o Z seguro do bloco.');
 const round=q=>fromWork(toWork(q,origin).map((v,i)=>i===2?Math.ceil(v*1000-1e-8)/1000:Number(v.toFixed(3))),origin);
 const result=planVectorCarve(model.dxf,p,maxDepth,round);
 return {...result,p,modelSize:model.size,origin,limits:{...limits,stockTop:p.top,assumesClearedAbove:false}};
}
function traceCutHeight(p,origin){
 const zero=origin.position[2];
 return zero+Math.ceil((p.top-p.depth-zero)*1000-1e-8)/1000;
}
function generateLineContour(model,p,job){
 const origin=resolveOrigin(model.size,p),limits=resolveMachiningLimits(model.size,p);
 const lines=verifiedProfileLines(model,p,job,limits.bottom),base={origin,limits,modelSize:model.size};
 if((p.tool==='roundover'||p.tool==='form')&&!model.dxf&&p.profileLines.some(line=>Math.abs(line.a[2]-p.top)>.001))
  throw Error(p.tool==='form'?'Selecione arestas horizontais no topo do bloco para usar o perfil personalizado.':'Para arredondar, selecione arestas horizontais no topo do bloco.');
 limits.stockTop=p.top;limits.assumesClearedAbove=false;
 if(isLateralForm(p))return {...base,...planFormLateral(lines,model.size,p,limits.bottom)};
 if(isUndercutTool(p))return {...base,...planDovetailTrace(lines,model.size,p,limits.bottom)};
 const {levels,...moves}=p.leads?planLeadChains(lines,p,origin,limits,rows=>flatLinePasses(rows,p,origin,limits)):flatLinePasses(lines,p,origin,limits);
 return {...base,...moves,p,profileLines:{count:lines.length,levels}};
}

function generateJoint(model,p,channels,z,origin,limits){
 const {roughPaths,...plan}=planDovetailTrace(channels,model.size,p,z);
 const base={origin,limits,modelSize:model.size},finish={...base,...plan};
 if(!roughPaths?.length)return finish;
 const roughP=jointRoughParameters(plan.p);
 validate(roughP,model);
 const rough={...base,paths:roughPaths,p:roughP,jointStage:'rough'};
 finish.jointStage='finish';
 const program=createProgram([{toolNumber:p.jointRoughTool.toolNumber,result:rough},{toolNumber:p.jointFinishNumber,result:finish}]);
 return {...program,jointProgram:true,p:plan.p,limits,...(plan.leadMarkers?{leadMarkers:plan.leadMarkers}:{})};
}

function generateTrace(model,p,job){
 const origin=resolveOrigin(model.size,p),limits=resolveMachiningLimits(model.size,p);
 // A Trace always starts with the physical stock. The height band constrains
 // the tip without pre-removing stock above its upper limit in simulation.
 limits.stockTop=p.top;limits.assumesClearedAbove=false;
 const workZero=origin.position[2],z=traceCutHeight(p,origin);
 if(workZero+Number((p.safe-workZero).toFixed(3))<=p.top)throw Error('O Z seguro arredondado deve ficar acima do bloco.');
 if(p.depth<.001||z<limits.bottom-1e-9||z>limits.top+1e-9||z>=p.top)throw Error('A profundidade do traço deve caber nos limites da peça e da usinagem.');
 if(!isSlotTool(p)&&!isLateralForm(p)&&p.depth>p.flute+1e-9)throw Error('A profundidade do traço excede o corte útil.');
 if(p.tool==='vbit'&&p.depth>cutterProfile(p).coneHeight+1e-9)throw Error('A profundidade excede o diâmetro máximo da parte em V.');
 const paths=[],channels=[];
 if(p.areaMode==='model-lines'){
  const lines=verifiedProfileLines(model,p,job,z);
  if((p.tool==='roundover'||p.tool==='form')&&p.profileLines.some(line=>Math.abs(line.a[2]-p.top)>.001))
   throw Error(p.tool==='form'?'Selecione arestas horizontais no topo do bloco para usar o perfil personalizado.':'Para arredondar, selecione arestas horizontais no topo do bloco.');
  for(const chain of lines){
   if(isUndercutTool(p)||isLateralForm(p))channels.push(chain);
   else paths.push(chain.map(([x,y])=>[x,y,z]));
  }
 }else{
  const ids=p.dxfProfileIds;
  if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Selecione um ou mais traços DXF distintos.');
  const {byId}=dxfTracePaths(model.dxf),selected=new Set(ids);
  for(const id of ids){
   const path=byId.get(id);
   if(!path||selected.has(path.parentId)||path.kind==='branched')throw Error('Selecione traços abertos ou fechados sem ramificações.');
   if(isUndercutTool(p)||isLateralForm(p))channels.push(dovetailChannel(model.dxf,path));
   else for(const chain of path.chains)paths.push(chain.map(([x,y])=>[x,y,z]));
  }
 }
 if(isLateralForm(p))return {origin,limits,modelSize:model.size,...planFormLateral(channels,model.size,p,z)};
 if(channels.length)return generateJoint(model,p,channels,z,origin,limits);
 if(p.leads){
  const planner=p.tool==='roundover'||p.tool==='form'?rows=>roundoverLinePasses(rows,p,origin,[z]):null;
  return {...planLeadChains(paths,p,origin,limits,planner),p,origin,limits,modelSize:model.size};
 }
 if(p.tool==='roundover'||p.tool==='form')return {...roundoverLinePasses(paths,p,origin,[z]),p,origin,limits,modelSize:model.size};
 return {paths,p,origin,limits,modelSize:model.size};
}
// Workholding at the ends of an indexed part is stock, even if no jaw
// intersects the cutter. Constrain centres in model coordinates before
// planning entries. Keep the same two physical planes at every A position.
function indexedEndObstacles(model,p,obstacles,range){
 const {left,right}=p.rotarySides,m=p.marginX,w=model.size[0];
 const radius=cutterProfile(p).radius;
 const offset=w/2,guard=.006;
 if(![m,left,right,radius].every(Number.isFinite)||left<m-1e-7||right<m-1e-7||m<0)
  throw Error('Confira os limites laterais do eixo A. Preserve as duas extremidades do bloco.');
 // Even on an upper pass, preserve the full cutting profile. A later pass
 // may approach the same end at a different angle. Retry limits already
 // include the component radii and the fixture clearance.
 const lo=Math.max(left-m+radius+guard,offset+(range?.lo??-Infinity));
 const hi=Math.min(w+m-right-radius-guard,offset+(range?.hi??Infinity));
 if(hi-lo<.001)throw Error('A fresa não cabe entre os limites laterais do eixo A.');
 const requiredSafeZ=obstacles?.requiredSafeZ??p.safe;
 return {requiredSafeZ,
  clearanceAt(x,y,z){return Math.min(x-lo,hi-x,obstacles?.clearanceAt(x,y,z)??Infinity);},
  segmentClear(a,b,extra=0,options){
   return Math.min(a[0],b[0])>=lo+extra&&Math.max(a[0],b[0])<=hi-extra&&
    (!obstacles||obstacles.segmentClear(a,b,extra,options));
  }
 };
}
function automaticFormProgram(model,result,progress){
 const finish={...result,p:{...result.p,zPrecleared:false},formStage:'finish'};
 if(finish.p.leads)certifyLeadMotion(finish);
 const rough={...planFormPrerough(model,finish,progress??undefined),formStage:'rough',orientation:finish.orientation};
 validate(rough.p,model);
 const program=createProgram([{toolNumber:finish.p.formRoughTool.toolNumber,name:'Pré-desbaste com perfil personalizado',result:rough},
  {toolNumber:finish.p.formFinishNumber,result:finish}]);
 return {...result,...program,p:finish.p,limits:finish.limits,formProgram:true,formPrerough:rough.formPrerough};
}
export function generate(model,p,progress,jobContext={},surfaceSort){
 // A project, draft or tool snapshot cannot grant permission to plunge.
 if(Object.hasOwn(p,'flatDrillAuthorized')||Object.hasOwn(p,'verticalProfileAuthorized')){
  p={...p};
  delete p.flatDrillAuthorized;
  delete p.verticalProfileAuthorized;
 }
 if(isVerticalProfile(p)){
  if(jobContext?.verticalProfileAuthorized!==true||!Object.hasOwn(jobContext,'verticalProfileAuthorized'))
   throw Error(verticalProfileChoiceError);
  if(model?.assemblyParts!==undefined||model?.assemblyIssues!==undefined||p.assemblyIds!==undefined)throw Error(verticalProfileError);
 }
 if(isFlatDrill(p)){
  if(jobContext?.flatDrillAuthorized!==true||!Object.hasOwn(jobContext,'flatDrillAuthorized'))
   throw Error(flatDrillChoiceError);
  if(model?.assemblyParts!==undefined||model?.assemblyIssues!==undefined||p.assemblyIds!==undefined)
   throw Error('Use uma fresa reta de ponta plana em furação simples ou por etapas, em uma única peça XYZ.');
 }
 p=checkedLeadParameters(p,model);
 // Plan and time the unmodified cuts first. Only the final certified
 // approach/exit result carries the enabled options to CAM consumers.
 const finishingOptions=isFinishingLeadOperation(p.operation)?p.leads:null;
 const leadProof=finishingOptions?{fragments:!!finishingOptions.reduceFragments}:null;
 if(finishingOptions){p={...p};delete p.leads;}
 if(isFormFinish(p)||wantsFormRough(p))validateFormFinish(p,model);
 if(p?.rotaryFinish)throw Error('X/Z/A · Mach3 · G93');
 if(model?.assemblyParts!==undefined||model?.assemblyIssues!==undefined||p?.assemblyIds!==undefined){
  // The assembly adapter strips instance IDs before planning the selected stock.
  if(p?.operation==='adaptive2d')jobContext={...jobContext,adaptiveAssembly:true};
  return generateAssemblyMachining(model,p,progress,jobContext?.futureDrills?{...jobContext,futureDrills:undefined}:jobContext,generate);
 }
 const machine=jobContext?.machine;
 if(machine!==undefined)p=withMachineHolder(p,machine);
 validatePathSmoothing(p);
 if(p.restMachining&&p.operation!=='adaptive3d')throw Error('Usinagem de resíduos está disponível no Desbaste 3D.');
 if(p.operation==='face')p={...p,faceZRef:'stock-top',faceZ:0,allowance:0};
 validate(p,model);
 const autoForm=isFormFinish(p)&&wantsFormRough(p);
 if(autoForm)p={...p,zPrecleared:true};
 else if(isFormFinish(p))assertFormStage({p});
 if(p.tool==='barrel'&&p.zPrecleared!==true)throw Error(Z_CONTOUR_PRECLEAR_MESSAGE);
 if(machine!==undefined&&(p.restMachining||p.operation==='contours2d'))for(const entry of jobContext?.previousOperations??[])if(!machineHolderResultMatches(entry.result,machine))throw Error('Porta-ferramenta da máquina alterado: recalcule primeiro a operação “'+(entry.name??entry.id??'anterior')+'”.');
 const fixtures=validateFixtures(jobContext?.fixtures??[]),physical=fixtures.length?createFixtureObstacles(fixtures,p):null,originalSafeZ=p.safe;
 const indexed=p.rotaryAngle!==undefined;
 if(indexed&&!p.rotarySides){
  const hold=Math.ceil(p.marginX*1000-1e-8)/1000;
  p={...p,rotarySides:{left:hold,right:hold}};
 }
 const fixtureObstacles=indexed?indexedEndObstacles(model,p,physical,jobContext.rotaryRange):physical;
 if(physical){
  p={...p,safe:autoForm?Math.max(fixtureObstacles.requiredSafeZ,createFixtureObstacles(fixtures,formPreroughParameters(p)).requiredSafeZ):fixtureObstacles.requiredSafeZ};
  const fingerprint=JSON.stringify(fixtures);
  if(p.restMachining||p.operation==='contours2d')for(const entry of jobContext?.previousOperations??[])if(entry.result?.fixtureFingerprint!==fingerprint||entry.result?.fixtureAvoidance?.version!==1)throw Error('Fixadores alterados: recalcule primeiro a operação “'+(entry.name??entry.id??'anterior')+'” para atualizar o estoque.');
  progress?.({message:'Preparando áreas proibidas e altura de passagem dos fixadores…'});
 }
 progress?.({message:p.operation==='scallop'?'Preparando a região e procurando o contato da fresa esférica…':model.dxf?'Preparando os perfis vetoriais do DXF…':p.areaMode==='faces'?'Projetando a silhueta XY das faces selecionadas…':'Preparando a área e a malha de apoio do STL…'});
 const zContour=p.operation==='zContour',scallop=p.operation==='scallop',chamfer=p.operation==='chamfer';
 const millingHoles=p.operation==='bore'||p.operation==='thread'||p.operation==='screwSeat',drilling=p.operation==='drill'||p.operation==='tap'||millingHoles,profile=p.operation==='profile2d',contours=p.operation==='contours2d',adaptive=p.operation==='adaptive3d',surfaceTolerance=p.operation==='parallel'&&(p.tool==='form'||p.tool==='barrel'||p.parallelMultiLayer===true||!!jobContext?.parallelCAD)||p.meshMode==='adaptive'&&['parallel','rough'].includes(p.operation),faceTolerance=(p.meshMode==='adaptive'||isSpecialMill(p))&&p.operation==='face',planned=contours||adaptive||surfaceTolerance;
 const h=planned?boundedResolution(model.size,p,adaptive?Math.min(p.resolution,p.adaptiveLoad/3,p.diameter/16):p.resolution,adaptive||surfaceTolerance?65000:155000):p.resolution;
 if(adaptive&&p.restMachining&&h>Math.min(p.resolution,p.adaptiveLoad/3,p.diameter/16)+1e-9)throw Error('O modelo excede a grade detalhada necessária para os resíduos desta fresa. Use um STL de uma região menor ou uma ferramenta maior; a resolução do estoque não será engrossada automaticamente.');
 const parallelCAD=p.operation==='parallel'?jobContext?.parallelCAD:undefined;
 if(parallelCAD){
  let cadTop=-Infinity;
  for(const surface of parallelCAD.contacts)cadTop=Math.max(cadTop,surface.kind==='cylinder'?surface.top:surface.center[2]+surface.radius);
  for(const triangle of parallelCAD.planarFacets)cadTop=Math.max(cadTop,triangle[2],triangle[5],triangle[8]);
  if(p.safe<=cadTop+.004)throw Error('O Z seguro deve ficar acima da superfície original do STEP.');
 }
 const outsideSelection=contours&&p.areaMode==='silhouette'&&p.silhouetteSide==='outside'?buildOutsideContourArea(model,{...p,resolution:h}):null;
 const cadPocket=contours&&p.areaMode==='cad-pocket';
 const planningParameters=cadPocket?cadPocketParameters(model,p):contours&&model.dxf?dxfPocketParameters(model,p):p;
 const planningOrigin=planned?resolveOrigin(model.size,p):null;
 const planningLimits=planned?resolveMachiningLimits(model.size,p):null;
 const caps=futureDrillCaps(model,p,planningLimits,jobContext?.futureDrills,drill=>{
  validate(drill,model);
  return resolveMachiningLimits(model.size,drill);
 });
 let selection=outsideSelection?.selection;
 const keepBoundary=caps||adaptive&&p.areaMode==='faces'?geometry=>{selection=geometry;}:p.operation==='parallel'&&leadProof?.fragments&&finishingOptions.precleared?
  (geometry,radius)=>{leadProof.boundary={geometry,radius};}:undefined;
 const area=outsideSelection?.area??(zContour||scallop||chamfer||drilling||['vcarve','photo','trace'].includes(p.operation)||faceTolerance||profile||p.operation==='adaptive2d'?null:buildArea(model,{...planningParameters,resolution:h},contours||adaptive,parallelCAD?.regions,keepBoundary,caps?.triangles));
 if(caps){
  // Layer targets add the axial allowance and round upwards in G54.
  // A single pass at the previous height instead clamps the final tip Z.
  const previous=contours&&!p.contourMultiLayer&&(p.contourHeight??'previous')==='previous'&&Number.isFinite(p.contourPreviousZ);
  planningLimits.bottom=Math.max(planningLimits.bottom,caps.plane+(previous?p.allowance:0));
 }
 const surfaceGrid=planned?createParallelGrid(model,p,h,planningLimits):null;
 const context=planned?{area,selection,origin:planningOrigin,limits:planningLimits,grid:surfaceGrid?.grid??heightGrid(model,h),geometry:adaptive&&p.meshMode==='adaptive'?createAdaptiveGeometry(model,p):undefined,clipLimits:clipPathToLimits,progress,...(fixtureObstacles?{fixtureObstacles}:{}),...(contours||adaptive&&p.restMachining?{previousOperations:jobContext?.previousOperations}:{})}:null;
 if(surfaceTolerance&&p.operation==='parallel')context.oracle=createSurfaceOracle(model,p,progress,parallelCAD,0,surfaceSort);
 if(adaptive)context.machine=machine;
 if(adaptive&&p.adaptiveEngagement)context.linkTiming=adaptive2DLinkTiming(context.origin,machine??defaultMachineProfile(),motionFeedValue(p.feed),p.safe);
 const chamferContext=chamfer?{origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p),job:jobContext}:null;
 if(contours&&p.leads)context.pocketLeads=createPocketLeadPlan(p,model,planningParameters);
 let result=chamfer?generateChamfer(model,p,chamferContext,chamferEdges(model,p,chamferContext)):scallop?generateScallop(model,p,{origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p),leadProof,fixtureObstacles},progress):zContour?generateZContour(model,p,{origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p),leadProof},progress):p.operation==='vcarve'?generateVectorCarve(model,p):p.operation==='photo'?generatePhoto(model,p):p.operation==='trace'?generateTrace(model,p,jobContext):p.operation==='adaptive2d'?generateExperimentalAdaptive2D(model,p,jobContext,progress):millingHoles?planMilledHoles(model,p):p.operation==='tap'?generateTapping(model,p,drillingContext(model,p),machine,jobContext?.postProcessor):drilling?generateDrilling(model,p,drillingContext(model,p)):profile&&p.areaMode==='model-lines'?generateLineContour(model,p,jobContext):profile?generateProfile2D(model,p,{profileSpindle:jobContext?.profileSpindle,assemblyProfile:jobContext?.assemblyProfile,origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p)},progress):adaptive?generateAdaptive3D(model,p,context,progress):contours?(p.contourMultiLayer||model.dxf||cadPocket&&planningParameters.areaCavities.length>1?generateLayeredContours2D(model,p,context,planningParameters):generateContours2D(model,planningParameters,cadPocket?{...context,cutZ:cadPocketTarget(p,context.limits)}:context)):surfaceTolerance?generateToleranceSurface(model,p,context,progress):faceTolerance?applyFaceResolution(model,p,generateFace(model,p)):generateUnrestricted(model,p,jobContext?.[parallelGridReplay]);
 if(cadPocket){
  result.p=p;
  if(planningParameters.areaCavities.length>1)result.contours.cadPocketFloorZs=planningParameters.areaCavities.map(floor=>floor.planeZ);
  else result.contours.cadPocketFloorZ=p.cadPocket.planeZ;
 }
 if(context?.pocketLeads)context.pocketLeads.finish(result);
 if(area&&!planned){result.paths=restrictArea(result.paths,area);result.area=area;if(result.face)result.face.cutPasses=result.paths.length;}
 if(p.operation==='parallel'&&!surfaceTolerance){const ordered=orderParallelPaths(result.paths);result.paths=ordered.paths;result.parallelOptimization=ordered.stats;}
 if(!zContour&&!scallop&&!chamfer&&!drilling&&!adaptive&&!profile&&!['vcarve','photo','trace','adaptive2d'].includes(p.operation)){compactLinearPaths(result);if(p.smoothPath)applyPathSmoothing(model,result,progress,context?.oracle);if(!isSpecialMill(p)&&!result.contours?.wallClearance?.active&&!result.parallelLayers)applyLocalLinks(model,result,progress,context?.oracle);}
 if(scallop&&jobContext?.scallopLocalLinks!==false&&result.paths.length>1){
  const linked=applyLocalLinks(model,{...result},progress,null,fixtureObstacles);
  const profile=machine??defaultMachineProfile();
  if((linked.links?.localEntries||linked.links?.localRetracts)&&simulationTimingSummary(linked,profile).duration<simulationTimingSummary({...result},profile).duration)
   Object.assign(result,{pathEntryHeights:linked.pathEntryHeights,pathRetractHeights:linked.pathRetractHeights,links:linked.links});
 }
 // A vertical contour must stay complete. Reject an obstruction in the
 // final collision check instead of silently removing one or more windows.
 if(fixtureObstacles&&!isVerticalProfile(p)&&!p.leads&&!chamfer&&p.tool!=='barrel'&&p.tool!=='roundover'&&p.tool!=='form'&&p.tool!=='face-mill'&&p.areaMode!=='model-lines'&&(indexed||jobContext.rotaryRetry||!zContour&&!scallop)&&!adaptive&&!drilling&&!['vcarve','photo','trace','adaptive2d'].includes(p.operation))applyFixtureAvoidance(model,result,fixtureObstacles,progress,finishingOptions?{oracle:context?.oracle}:null);
 if(contours&&p.tool==='flat'&&!indexed){
  const profile=machine??defaultMachineProfile();
  result=optimizeContourTransfers(model,result,fixtureObstacles,trial=>{
   if(trial.p.leads)certifyLeadMotion(trial);
   return simulationTimingSummary(trial,profile).duration;
  });
 }
 if(finishingOptions){
  result.p={...result.p,leads:finishingOptions};
  addFinishingLeads(model,result,leadProof,context?.oracle,fixtureObstacles,progress);
 }
 result.orientation=model.orientation?.slice()??[0,0,0];
 if(finishingOptions?.optimizeTransfers||finishingOptions?.reduceFragments){
  const profile=machine??defaultMachineProfile();
  const duration=trial=>{
   certifyLeadMotion(trial);
   return simulationTimingSummary(autoForm?automaticFormProgram(model,trial):trial,profile).duration;
  };
  result=optimizeFinishingLinks(model,result,leadProof,fixtureObstacles,progress,duration);
 }
 const oz=result.origin.position[2],roundedZ=v=>Number((v-oz).toFixed(3))+oz;let lowest=Infinity;for(const row of result.paths)for(const point of row)lowest=Math.min(lowest,roundedZ(point[2]));
 // A lower machining top assumes cleared stock, but preserves taller model
 // islands. This global vertical bound is conservative; it does not certify
 // collisions against the shaft, holder or machine fixture geometry.
 const ceiling=result.limits.assumesClearedAbove?Math.max(result.limits.stockTop,p.allowance??0):result.limits.stockTop;
 assertToolReach(p,Math.max(0,ceiling-lowest));
 if(result.p.adaptive2dFinish)sealWallFinish(result);
 if(result.p.leads)certifyLeadMotion(result);
 if(result.formLateral)assertDovetailMotion(result);
 if(isFormFinish(p)&&Math.max(ceiling,p.top)-lowest>=p.flute-1e-8)
  throw Error('A profundidade exige mais comprimento de corte para este perfil de fresa.');
 if(isSpecialMill(p)&&!isLateralForm(p)&&p.operation!=='face'&&Math.max(ceiling,p.top)-lowest>p.flute+.0005
    &&(p.tool==='barrel'||p.tool==='form'||p.tool==='tapered-flat'||!(p.shankDiameter>0&&p.shankDiameter<=p.diameter)))
  throw Error('A profundidade exige mais comprimento de corte para este perfil de fresa.');
 if(indexed){
  // Never split a peck, adaptive entry or ramp at the end planes. Other
  // operations have already rebuilt their links against the restricted area.
  const floor=resolveMachiningLimits(model.size,result.p).bottom;
  for(const move of simulationMotionSegments(result)){
   if(move.kind==='dwell')continue;
   if(Math.min(move.a[2],move.b[2])<floor-1e-7)throw Error('O corte ultrapassa o centro do eixo A (G54 Z0).');
   if(move.kind!=='rapid'&&!fixtureObstacles.segmentClear(move.a,move.b,move.arc?.0011:0))
    throw Error('O percurso ultrapassa um limite lateral do eixo A. Confira a região e a fresa.');
  }
 }
 if(autoForm)result=automaticFormProgram(model,result,progress);
 if(physical){
  result.fixtureAvoidance={...result.fixtureAvoidance,enabled:true,version:1,fixtureCount:fixtures.length,originalSafeZ,safeZ:result.p.safe,raisedSafeZ:result.p.safe>originalSafeZ+.0001};
  result.fixtureFingerprint=JSON.stringify(fixtures);
  progress?.({message:'Conferindo cortes, entradas, arcos e ligações finais contra os fixadores…'});
  const envelope=tapClearanceEnvelope(result);
  result.fixtureReport=analyzeFixtureCollisions(envelope,fixtures,{segments:simulationMotionSegments(envelope)});
  assertFixtureClearance(result.fixtureReport,()=>simulationMotionSegments(envelope));
  if(result.p.adaptive2dFinish&&!result.fixtureReport.complete)throw Error('Informe o alcance, a haste e o porta-ferramenta para verificar o acabamento junto aos fixadores.');
  const contourHelix=profile&&result.pathArcs?.some(row=>row?.[0]?.kind==='helix');
  if(millingHoles||contourHelix||isVerticalProfile(p)&&result.pathArcs.some(arcs=>arcs.length)){
   // Controller selection does not invalidate a calculated toolpath. Check
   // both executable forms now: an inward chord can approach a mandrel
   // more closely than the native arc, even within machining tolerance.
   const linear=millingHoles||contourHelix?{...result,motionPost:'linear'}:{...result,pathArcs:undefined};
   const report=analyzeFixtureCollisions(linear,fixtures,{segments:simulationMotionSegments(linear)});
   assertFixtureClearance(report,()=>simulationMotionSegments(linear));
   result.fixtureReport.linearCheckedSegments=report.checkedSegments;
  }
 }
 if(machine!==undefined)result.machineHolderFingerprint=machineHolderKey(machine);
 if(isVerticalProfile(p))certifyVerticalProfile(result);
 if(result.jointProgram||result.formProgram)for(const stage of result.operations){
  for(const key of ['orientation','fixtureFingerprint','fixtureReport','fixtureAvoidance','machineHolderFingerprint'])
   if(result[key]!==undefined)stage.result[key]=result[key];
 }
 if(p.operation==='adaptive2d'&&!p.adaptive2dStrategy&&p.optimizeAdaptiveLinks===true&&machine!==undefined){
  return optimizeAdaptive2DLinks(result,model,validateMachineProfile(machine),fixtures).result;
 }
 return result;}
