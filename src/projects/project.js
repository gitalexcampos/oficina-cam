import {checkedOriginReference,originReviewMessage,reviewOrigin} from '../geometry/origin-geometry.js';
import {assemblyCamModel} from '../assembly/assembly-cam.js';
import {rotateModel} from '../cam/engine.js';
import {isFinishingLeadOperation,leadErrors,leadGeometryKey,leadPositionRefs,normalizeLeads,validateFinishingLeadOptions,validateSpatialLeadOptions} from '../cam/leads/options.js';
import {reviewSavedChamferProfiles,revokeFinishingClearance,usesFinishingLinkOptimization} from './project-regions.js';
import {chamferCADId} from '../cam/2d/chamfer-geometry.js';
import {validateTapGeometry} from '../tools/tap-tool.js';
import {SCREW_SIZES} from '../cam/2d/screw-standards.js';
import {validateThreadSelection} from '../cam/2d/thread-standards.js';
import {projectUnitSettings} from '../ui/units.js';
import {shareConfigurationModel,configurationCADSources} from './configuration-model.js';
import {compressProjectText,decompressProjectText,projectTextFits,projectTextChecksum,PROJECT_COMPRESSION_CODEC} from './project-compression.js';
import {validateWallFinish} from '../cam/adaptive/adaptive-wall-finish.js';
import {validateAdaptive3DMotion,validatePlanarStrategy} from '../cam/adaptive/adaptive-3d-motion.js';
import {validatePocketGroups} from '../geometry/vector-pockets.js';
import {vcarveRegions} from '../cam/2d/vector-vcarve.js';
import {validatePhoto} from '../images/photo-vcarve.js';
import {photoFinishSettings} from '../images/photo-finish.js';
import {reliefSettings} from '../images/heightmap.js';
import {validateReliefEditor} from '../images/relief-project.js';
import {validateVectorEditor} from '../images/vector-project.js';
import {DRILL_MAX_HOLES,drillKindForCycle,isFlatDrill,needsDrillPilot,validateFlatDrillIntent} from '../cam/2d/drilling.js';
import {isVerticalProfile,validateVerticalProfileIntent} from '../cam/2d/profile-2d.js';
import {dxfStockModel,validateDXFDrawing,dxfPaths,dxfTracePaths} from '../importers/dxf.js';
import {customRevision,getProfile} from '../postprocessors/custom-profiles.js';
import {getPostProcessor} from '../postprocessors/post-processors.js';
import {normalizeFormProfile} from '../tools/form-profile.js';
import {validateLibraryTool} from '../tools/tool-library.js';
import {validateDovetailTrace} from '../cam/2d/dovetail-trace.js';
import {validateFormLateral} from '../cam/2d/form-lateral.js';
import {formSequenceError,isFormFinish,wantsFormRough,validateFormFinish} from '../cam/3d/form-program.js';
import {isLateralForm,isSpecialMill,isMillCompatible,isSlotTool,isUndercutTool,validateTaper,validateToolReachParameters} from '../tools/cutter.js';
import {migrateLegacyMachineHolder} from '../machines/machine-tool.js';
import {validateFixtures} from '../safety/fixtures.js';
import {instanceGeometry,validateAssembly} from '../assembly/assembly.js';
import {isCADFaceAvailable} from '../geometry/selection-geometry.js';
import {MODEL_MIN_DIMENSION_MM,MODEL_MAX_DIMENSION_MM} from '../geometry/model-dimensions.js';

import {MODEL_MAX_TRIANGLES,modelMaxBytes,sourceMaxTriangles} from '../importers/model-limits.js';
import {readOperationDrafts,wrapOperationDrafts,unwrapOperationDrafts} from './operation-drafts.js';
import {externalRow} from './plugin-recipe.js';

export const PROJECT_FORMAT='oficina-cam-project';
export const PROJECT_VERSION=2;
export const PROJECT_MAX_BYTES=64*1024*1024;
// Older readers ignore unknown setup fields. Fixture-bearing documents must
// use an unsupported version so those readers cannot silently drop obstacles.
// Projects without fixtures keep the existing portable v2 format.
const projectFixturesVersion=3, projectSTEPVersion=4, projectClosedProfileVersion=5, projectDXFVersion=6, projectLayeredPocketVersion=7, projectDrillingVersion=8, projectCADPocketVersion=9, projectCADFaceVersion=10, projectZContourVersion=11, projectScallopVersion=12, projectTraceVersion=16, projectImageVersion=17, projectPhotoVersion=13,projectVCarveVersion=14,projectVectorVersion=15;
// Readers that do not know this option would otherwise recalculate a
// conventional contour path. Retain the underlying model format and checks.
const projectEngagementVersion=18,projectTrochoidalVersion=19,projectPlanarStrategyVersion=20;
const projectEditorVersion=21,projectVectorEditorVersion=22,projectPhotoFinishVersion=23;
// A reader that only understands single-model projects must reject this file.
// Layout-only projects have no instance targets. Older readers must never
// strip a per-operation target when they resave a machining project.
const projectAssemblyVersion=24,projectAssemblyMachiningVersion=25;
// Older readers must not drop the index moves and regenerate a 3-axis job.
// Older readers must not silently discard the spindle limits or workholding.
const projectRotaryVersion=26,projectRotaryMachineVersion=27,projectCylinderTraceVersion=28,projectRotaryFinishVersion=29,projectRotaryStockVersion=30;
// A reader without window support would recalculate a full cylinder.
const projectRotaryRegionsVersion=31;
// Older readers ignored operator-defined stock reserves. Fail closed there
// rather than recomputing a wider toolpath on project open.
const projectRotarySidesVersion=32;
// A build that only knows the female slot must never cut that slot in
// place of a tenon. Preserve the inner drawing, model and strategy versions.
const projectJointVersion=33;
// v34–37 are configuration containers. Guard each setup separately so an
// older reader cannot drop a required exit and regenerate a different cut.
// A v38 reader only understands one point per role. It must not silently
// discard the remaining required points and generate an automatic approach.
// v40 also protects the adaptive helix approach and cleared exit. It can
// coexist with v38 single picks and v39 multi-pocket picks in the same job.
// v41 guards 3D roughing leads independently of the strategy (including
// ordinary roughing, which otherwise needs no strategy wrapper).
// v42 also protects the surface-following policy and finishing preferences.
// A v42 reader would ignore the transfer and fragment policies, producing
// a different sequence on recalculation. Only opt-in setups require v43.
// v44 uses the same setup envelope. A v43 offline build would otherwise
// accept a job with optimized links and silently drop its extra Scallop cuts.
// Leave all other setups on their original format.
const projectLeadVersion=38,projectMultiLeadVersion=39,projectAdaptiveLeadVersion=40,projectRoughing3DLeadVersion=41,projectFinishingLeadVersion=42;
const projectFinishingLinksVersion=43,projectScallopRefineVersion=44,projectChamferChainVersion=45;
// A v45 reader cannot retain per-edge sides or a mixed STEP selection.
const projectChamferSidesVersion=46,projectAssemblyChamferVersion=47;
const projectVectorPocketVersion=49;
// Wrap the complete prior format. Older readers must not discard a review
// flag and recalculate a stale geometric datum as ordinary manual XY.
const projectOriginVersion=50;
// Older readers would silently drop the operator's choice of milling direction.
const projectContourVersion=52;
// An older reader must not silently replace a stored choice with a global command.
const projectCoolantVersion=53;
function usesOperationCoolant(data){
 return data.draft?.coolant!==undefined||Array.isArray(data.operations)&&data.operations.some(e=>e?.coolant!==undefined);
}
function projectCoolant(item){
 if(item.coolant===undefined)return {};
 if(!['off','mist','flood','air'].includes(item.coolant))throw Error('OF CAM · coolant');
 return {coolant:item.coolant};
}
const usesContourDirection=doc=>projectInputs(doc.draft)?.profileDirection!==undefined||
 Array.isArray(doc.operations)&&doc.operations.some(item=>projectInputs(item)?.profileDirection!==undefined);
// A reader unaware of the wall reserve would silently rough up to the wall.
const projectWallVersion=51;
const usesWallFinish=doc=>projectInputs(doc.draft)?.adaptive2dFinish===true||
 Array.isArray(doc.operations)&&doc.operations.some(item=>projectInputs(item)?.adaptive2dFinish===true);
const hasLeadVersion=version=>[projectVectorPocketVersion,projectLeadVersion,projectMultiLeadVersion,projectAdaptiveLeadVersion,projectRoughing3DLeadVersion,projectFinishingLeadVersion,projectFinishingLinksVersion,projectScallopRefineVersion,projectChamferChainVersion,projectChamferSidesVersion,projectAssemblyChamferVersion].includes(version);
const projectInputs=item=>item?.parameters??item?.result?.p;
const usesLeads=item=>projectInputs(item)?.leads?.enabled===true;
function usesMultiLeads(item){
 const leads=projectInputs(item)?.leads;
 return !!(leads?.enabled&&(leads.entry?.additional?.length||leads.exit?.additional?.length));
}
// A file can mix old independent profiles and new grouped pockets. Record
// which entries require island validation so a missing group cannot silently
// turn one of them into an independent profile while another stays grouped.
function protectedVectorPicks(items){
 return items.flatMap((item,index)=>{
  const groups=projectInputs(item)?.dxfPocketIslands;
  return Array.isArray(groups)?[[index,...groups.map(group=>group?.id)]]:[];
 });
}
function projectLeadWrapper({draft,operations,assembly}){
 const has=test=>test(draft)||Array.isArray(operations)&&operations.some(test);
 // Older readers would fill protected islands when recalculating an ordinary profile ID.
 if(has(item=>projectInputs(item)?.dxfPocketIslands!==undefined))return projectVectorPocketVersion;
 // Already-scoped CAD profiles without manual sides are still readable by
 // earlier versions. Protect new part-local wire IDs, including empty drafts.
 if(assembly&&has(item=>{
  const p=projectInputs(item);
  return p?.operation==='chamfer'&&p.assemblyIds&&(p.chamferSides?.length||p.areaMode==='model-lines'||p.profileLines?.length);
 }))return projectAssemblyChamferVersion;
 if(has(item=>{
  const p=projectInputs(item);
  return p?.operation==='chamfer'&&(p.chamferSides?.length||p.areaMode==='cad-profile'&&p.profileLines?.length);
 }))return projectChamferSidesVersion;
 // Older readers must never drop automatic sides or cut arc chords as lines.
 if(has(item=>{
  const p=projectInputs(item);
  return p?.operation==='chamfer'&&(p.chamferAutoSide||p.chamferAutoChain||
   Array.isArray(p.profileLines)&&p.profileLines.some(line=>line?.arc));
 }))return projectChamferChainVersion;
 if(has(item=>projectInputs(item)?.scallopRefine===true))return projectScallopRefineVersion;
 if(has(item=>usesFinishingLinkOptimization(projectInputs(item))))return projectFinishingLinksVersion;
 if(has(item=>usesLeads(item)&&isFinishingLeadOperation(projectInputs(item).operation)))return projectFinishingLeadVersion;
 if(has(item=>usesLeads(item)&&projectInputs(item).operation==='adaptive3d'))return projectRoughing3DLeadVersion;
 if(has(item=>usesLeads(item)&&projectInputs(item).operation==='adaptive2d'))return projectAdaptiveLeadVersion;
 if(has(usesMultiLeads))return projectMultiLeadVersion;
 if(has(usesLeads))return projectLeadVersion;
}
function projectStrategyWrapper(items){
 if(items.some(item=>projectInputs(item)?.adaptive2dStrategy))return projectPlanarStrategyVersion;
 if(items.some(item=>projectInputs(item)?.adaptiveEngagement))
  return items.some(item=>projectInputs(item)?.adaptiveStrategy)?projectTrochoidalVersion:projectEngagementVersion;
}
const usesJointVersion=item=>item?.parameters?.jointType==='male'||item?.parameters?.areaMode==='model-lines';
function invalidWrappedTrace(){
 const lang=globalThis.document?.documentElement?.lang;
 throw Error(({
  pt:'Projeto de Trace cilíndrico inválido. Confira o cilindro, o desenho e a compatibilidade do pós com G93.',
  es:'Proyecto de Trace cilíndrico no válido. Revise el cilindro, el dibujo y la compatibilidad con G93.',
  de:'Ungültige Zylindergravur. Zylinder, Zeichnung und G93-Kompatibilität prüfen.',
  it:'Traccia cilindrica non valida. Controllare cilindro, disegno e compatibilità con G93.',
  tr:'Geçersiz silindirik çizgi kazıma projesi. Silindiri, çizimi ve post işlemcinin G93 uyumluluğunu kontrol edin.',pl:'Nieprawidłowy projekt grawerowania po linii na walcu. Sprawdź walec, rysunek i zgodność postprocesora z G93.','zh-TW':'圓柱沿線加工專案無效。請檢查圓柱、圖面，以及後處理器的 G93 相容性。',
  ru:'Неверный проект цилиндрической гравировки. Проверьте цилиндр, чертёж и совместимость с G93.',
  fr:'Tracé cylindrique invalide. Vérifiez le cylindre, le dessin et la compatibilité avec G93.'
 })[lang]??'Invalid cylindrical Trace project. Check the cylinder, drawing and G93 compatibility.');
}
function wrappedTraceParameters(input){
 const c=input.cylinderTrace;
 if(input.operation!=='trace'||input.areaMode!=='dxf-profile'||!c||typeof c.reverse!=='boolean'||
  ![c.diameter,c.length,c.offsetX,c.angle,c.clearance].every(Number.isFinite)||
  c.diameter<=0||c.diameter>10000||c.length<=0||c.length>10000||Math.abs(c.offsetX)>10000||
  Math.abs(c.angle)>360||c.clearance<.1||c.clearance>10000)invalidWrappedTrace();
 const {diameter,length,offsetX,angle,reverse,clearance}=c;
 return {diameter,length,offsetX,angle,reverse,clearance};
}
function invalidRotaryFinish(){
 const lang=globalThis.document?.documentElement?.lang;
 throw Error(({
  pt:'Confira a montagem cilíndrica, a fresa de ponta esférica e os parâmetros do acabamento rotativo.',
  es:'Revise la configuración cilíndrica, la fresa de punta esférica y el acabado rotativo.',
  de:'Zylinderaufspannung, Werkzeug mit Kugelspitze und Einstellungen für Rotationsschlichten prüfen.',
  it:'Controllare montaggio cilindrico, fresa a punta sferica e impostazioni di finitura rotativa.',
  tr:'Silindir kurulumunu, küresel uçlu frezeyi ve döner finiş ayarlarını kontrol edin.',pl:'Sprawdź zamocowanie walca, frez kulowy i parametry obrotowej obróbki wykańczającej.','zh-TW':'請檢查圓柱加工設定、球刀與旋轉精加工參數。',
  ru:'Проверьте установку цилиндра, фрезу со сферическим концом и настройки чистовой обработки с вращением.',
  fr:'Vérifiez le montage cylindrique, la fraise à bout sphérique et les réglages de finition rotative.'
 })[lang]??'Check the cylinder setup, ball-nose tool and rotary finishing parameters.');
}
function invalidRotaryRegions(){
 const lang=globalThis.document?.documentElement?.lang;
 throw Error(({
  pt:'Regiões rotativas inválidas. Confira os limites em X e A e evite sobreposições.',
  es:'Regiones rotativas no válidas. Revise los límites de X y A y evite solapamientos.',
  de:'Ungültige Drehbereiche. Grenzen für X und A prüfen und Überlappungen vermeiden.',
  it:'Regioni rotative non valide. Verificare i limiti X e A ed evitare sovrapposizioni.',
  tr:'Geçersiz döner işleme bölgeleri. X ve A sınırlarını kontrol edin ve bölgelerin çakışmasını önleyin.',pl:'Nieprawidłowe obszary obrotowe. Sprawdź granice w X i A i unikaj nakładania się.','zh-TW':'旋轉加工區域無效。請檢查 X 與 A 的界限，並避免區域重疊。',
  ru:'Некорректные области обработки с вращением. Проверьте границы по X и A и исключите пересечения.',
  fr:'Régions rotatives invalides. Vérifiez les limites de X et A et évitez les chevauchements.'
 })[lang]??'Invalid rotary regions. Check the X and A limits and avoid overlapping regions.');
}
function projectRotaryRegions(items,length){
 if(!Array.isArray(items)||!items.length||items.length>16)invalidRotaryRegions();
 const regions=[],eps=1e-8;
 for(const item of items){
  if(!item||typeof item!=='object'||Array.isArray(item)||![Object.prototype,null].includes(Object.getPrototypeOf(item))||
     Object.keys(item).length!==4||!['x0','x1','a0','span'].every(k=>Object.hasOwn(item,k)&&Number.isFinite(item[k])))invalidRotaryRegions();
  const {x0,x1,a0,span}=item;
  if(x0>=x1||x0< -length/2-eps||x1>length/2+eps||Math.abs(a0)>360||span<=0||span>360)invalidRotaryRegions();
  // Unwrap relative to each preceding start. Only two adjacent copies
  // can intersect a single turn. Touching edges are allowed.
  for(const prev of regions){
   if(Math.min(x1,prev.x1)-Math.max(x0,prev.x0)<=eps)continue;
   const delta=((a0-prev.a0)%360+360)%360;
   if(delta<prev.span-eps||delta+span>360+eps)invalidRotaryRegions();
  }
  regions.push({x0,x1,a0,span});
 }
 return regions;
}
function hasRotaryRegions(doc){
 const has=e=>Object.hasOwn((e?.parameters??e?.result?.p)?.rotaryFinish??{},'regions');
 return has(doc?.draft)||Array.isArray(doc?.drafts)&&doc.drafts.some(has)||Array.isArray(doc?.operations)&&doc.operations.some(has);
}
function rotaryFinishParameters(input){
 const f=input.rotaryFinish;
 const rough=f?.roughing===true,rest=f?.useRest===true;
 const tapered=!rough&&input.tool==='tapered-ball';
 if(tapered){
  if(![input.diameter,input.flute].every(v=>Number.isFinite(v)&&v>0&&v<=2000))invalidRotaryFinish();
  try{validateTaper(input);validateToolReachParameters(input);}catch{invalidRotaryFinish();}
 }
 if(!f||input.operation!=='parallel'||!(input.tool==='ball'||tapered||rough&&input.tool==='flat')||input.areaMode!=='stock'||input.cylinderTrace||
    input.restMachining||input.assemblyIds||input.rotaryAngle!==undefined||input.areaFaces?.length||
    !['model','relief'].includes(f.mode)||!['longitudinal','circular','spiral'].includes(f.strategy)||
    typeof f.reverse!=='boolean'||typeof f.prepared!=='boolean')invalidRotaryFinish();
 const {mode,strategy,diameter,length,offsetX,offsetY,offsetZ,angle,clearance,reverse,step,scallop,tolerance,depth,prepared}=f;
 if(![diameter,length,clearance,step,scallop,tolerance,depth].every(x=>Number.isFinite(x)&&x>=.001&&x<=10000)||
    ![angle,offsetX,offsetY,offsetZ].every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)||Math.abs(angle)>360||
    clearance<.1||mode==='relief'&&(depth>=diameter/2||offsetY!==0||offsetZ!==0))invalidRotaryFinish();
 const valid=v=>Number.isFinite(v)&&v>=.001&&v<=10000;
 if(Object.hasOwn(f,'roughing')&&typeof f.roughing!=='boolean'||Object.hasOwn(f,'useRest')&&typeof f.useRest!=='boolean'||
    (rough||rest)&&prepared||rough&&(mode!=='model'||!valid(f.stepDown)||!Number.isFinite(f.allowance)||f.allowance<0||f.allowance>10000||typeof f.useRest!=='boolean')||
    Object.hasOwn(f,'prepasses')&&(!rest||rough||typeof f.prepasses!=='boolean')||
    rest&&(mode!=='model'||!rough&&!valid(f.restLimit)))invalidRotaryFinish();
 return {mode,strategy,diameter,length,offsetX,offsetY,offsetZ,angle,clearance,reverse,step,scallop,tolerance,depth,prepared,
  ...(Object.hasOwn(f,'regions')?{regions:projectRotaryRegions(f.regions,length)}:{}),
  ...(rough?{roughing:true,useRest:rest,stepDown:f.stepDown,allowance:f.allowance}:rest?{useRest:true,restLimit:f.restLimit,...(f.prepasses?{prepasses:true}:{})}:{})};
}
function hasRotaryStock(doc){
 const has=e=>{const f=e?.parameters?.rotaryFinish;return f?.roughing===true||f?.useRest===true;};
 return has(doc?.draft)||Array.isArray(doc?.drafts)&&doc.drafts.some(has)||Array.isArray(doc?.operations)&&doc.operations.some(has);
}
export function hasRotaryFinish(doc){
 return !!(doc?.draft?.parameters?.rotaryFinish||Array.isArray(doc?.drafts)&&doc.drafts.some(e=>e?.parameters?.rotaryFinish)||
  Array.isArray(doc?.operations)&&doc.operations.some(e=>e?.parameters?.rotaryFinish));
}
export function hasCylinderTrace(doc){
 return !!(doc?.draft?.parameters?.cylinderTrace||Array.isArray(doc?.drafts)&&doc.drafts.some(e=>e?.parameters?.cylinderTrace)||
  Array.isArray(doc?.operations)&&doc.operations.some(e=>e?.parameters?.cylinderTrace));
}
// The workbench and blank may be chosen before the first operation. They
// never turn an ordinary draft into a cut or replace an operation's setup.
function projectWorkbench(input,rotary,assembly,operations){
 const {workbench,rotaryStock}=input;
 if(workbench===undefined&&rotaryStock===undefined)return {};
 const validStock=rotaryStock===undefined||rotaryStock!==null&&typeof rotaryStock==='object'&&
  !Array.isArray(rotaryStock)&&[Object.prototype,null].includes(Object.getPrototypeOf(rotaryStock))&&
  Object.keys(rotaryStock).length===2&&['diameter','length'].every(k=>Object.hasOwn(rotaryStock,k)&&
   Number.isFinite(rotaryStock[k])&&rotaryStock[k]>0&&rotaryStock[k]<=10000);
 if(workbench!=='continuous'||!validStock||rotary||assembly||
    operations.some(({parameters:p})=>!p.rotaryFinish&&!p.cylinderTrace)){
  const lang=globalThis.document?.documentElement?.lang;
  throw Error(({
   pt:'Confira o modo de usinagem, o tarugo e as operações do projeto.',
   es:'Revise el modo de mecanizado, el material en bruto y las operaciones del proyecto.',
   de:'Bearbeitungsmodus, Rohling und Bearbeitungsschritte des Projekts prüfen.',
   it:'Controlla la modalità di lavorazione, il grezzo e le operazioni del progetto.',
   fr:'Vérifiez le mode d’usinage, le brut et les opérations du projet.',
   tr:'Projedeki işleme modunu, kütüğü ve operasyonları kontrol edin.',pl:'Sprawdź tryb obróbki, wałek i operacje projektu.','zh-TW':'請檢查專案的加工模式、素材與作業。',
   ru:'Проверьте режим обработки, заготовку и операции проекта.'
  })[lang]??'Check the machining mode, blank and operations in the project.');
 }
 return {workbench,...(rotaryStock?{rotaryStock:{diameter:rotaryStock.diameter,length:rotaryStock.length}}:{})};
}
const projectMaxTriangles=MODEL_MAX_TRIANGLES,projectMaxOperations=20,projectMaxTools=500;
const projectPocketOperations=new Set(['contours2d','adaptive2d']);
const projectDXFProfileOperations=new Set(['vcarve','trace','chamfer','profile2d',...projectPocketOperations]);
const projectNumericParameters=['seatDiameter','seatDepth','seatAngle','seatPilotDepth','seatTipOffset','chamferWidth','chamferDepth','chamferTipOffset','chamferPasses','boreDiameter','pilotDiameter','finishPasses','axialAllowance','radialCorrection','tapLeadLength','threadPitch','threadDiameter','threadMinorDiameter','threadStarts','threadPasses','threadAngle','threadTeeth','threadPitchMin','threadPitchMax','holeClearance','formRoughStepdown','formRoughAllowance','formFinishNumber','barrelRadius','cornerRadius','leadAngle','bodyDiameter','bodyLength','slotWidth','jointClearance','jointBand','jointStepover','jointStepdown','jointFinishNumber','dovetailAngle','neckDiameter','neckLength','scallopHeight','zSlopeMin','zSlopeMax','vAngle','tipDiameter','drillAngle','drillPeck','drillRetract','drillChipLift','drillDwell','drillTipDiameter','drillPilotAngle','drillPilotLength','drillPilotDepth','contourDepth','profileOffset','smoothingTolerance','parallelAngle','profileWidth','profileRampAngle','profileRampStep','profileRampFeed','profileFinishTurns','profileTabWidth','profileTabHeight','profileTabSpacing','profileTabCount','meshTolerance','adaptiveLoad','adaptiveFineStep','adaptiveHelixDiameter','adaptiveRampAngle','adaptive2dRampAngle','adaptive2dHelixDiameter','taperAngle','diameter','step','resolution','feed','plunge','rpm','safe','depth','flute','reach','shankDiameter','holderDiameter','holderLength','allowance','margin','marginX','marginY','top','bottomMargin','originPoint','originX','originY','originZValue','faceZ','faceExtension','faceMarginX','faceMarginY','faceExtraPasses','limitTopOffset','limitBottomOffset','cavityHeight','faceAngle'];
const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],chamferDimension:['width','depth'],millDirection:['climb','conventional'],boreMode:['helical','circular'],threadStandard:['iso','fine','unc','unf','custom'],tapKind:['cut','form'],threadHand:['right','left'],threadSide:['internal','external'],slotMode:['side','hanger'],jointType:['male','female'],jointRoughing:['full','limited','none'],profileLineSide:['center','left','right'],drillCycle:['simple','peck','chipBreak','dwell','center','ream','countersink'],drillKind:['twist','center','countersink','reamer'],drillDwellUnit:['seconds','milliseconds'],silhouetteSide:['inside','outside'],operation:['chamfer','scallop','zContour','vcarve','photo','trace','parallel','rough','face','contours2d','profile2d','adaptive3d','adaptive2d','drill','bore','thread','screwSeat','tap'],profilePassMode:['single','multiple','continuous','vertical'],profileTabShape:['rectangular','triangular'],profileTabPosition:['distance','count','manual'],pathControl:['continuous','exact'],meshMode:['fixed','adaptive'],contourHeight:['previous','surface','lower'],contourOrder:['cavity','layer'],contourDepthMode:['fixed','model'],originAxis:['x+','x-','y+','y-'],tool:['tap','threadMill','flat','ball','tapered-ball','drill','vbit','dovetail','t-slot','keyhole','bull','tapered-flat','face-mill','roundover','barrel','form'],direction:['x','y'],originRef:['model','stock','custom'],originZ:['model-top','stock-top','bottom','stock-bottom','custom'],faceZRef:['stock-top'],facePattern:['zigzag','oneway'],limitTopRef:['stock-top','model-top','model-bottom','custom'],limitBottomRef:['stock-top','model-top','model-bottom','stock-bottom','custom','spoilboard'],areaMode:['stock','silhouette','faces','cavity','cad-profile','dxf-profile','cad-pocket','model-lines'],cavityHeightMode:['auto','manual'],faceSelectionMode:['planar','curved']};
const projectSetupKeys=['originAxis','margin','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'];

function projectObject(value,label){if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error(label+' inválido.');return value;}
function projectText(value,label,max,empty=false){if(typeof value!=='string'||value.length>max||(!empty&&!value.trim())||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw Error(label+' inválido.');return value;}
function projectNumber(value,label,max=100000000,blank=false){if(blank&&value===null)return null;if(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>max)throw Error(label+' inválido.');return value;}
function projectInteger(value,label,min,max){projectNumber(value,label,max);if(!Number.isInteger(value)||value<min)throw Error(label+' inválido.');return value;}
function projectBool(value,label){if(typeof value!=='boolean')throw Error(label+' inválido.');return value;}
function projectVector(value,length,label,max=100000000,blank=false){if(!Array.isArray(value)||value.length!==length)throw Error(label+' inválido.');return value.map(v=>projectNumber(v,label,max,blank));}
function projectEnum(value,choices,label){if(typeof value!=='string'||!choices.includes(value))throw Error(label+' inválido.');return value;}

// Only the file contract is eager. No rotary planner, geometry or UI is needed
// to safely identify, save or validate a project (including recovery files).
function invalidRotaryProject(){throw Error('Projeto 3+1 inválido ou incompatível.');}
function projectRotary(input,model,source){
 const r=projectObject(input.rotary,'Projeto 3+1');
 if(input.assembly!=null||model.assemblyParts||model.dxf||model.photo||source?.format==='image'||source?.reliefEditor||
    !input.postProcessor||!getPostProcessor(input.postProcessor).indexed||input.fixtures?.length)invalidRotaryProject();
 const {axis,shape,length,width,height,offsetY,offsetZ,clearance,fixtureRadius,degreesPerMinute,reverse}=r;
 const config={axis,shape,length,width,height,offsetY,offsetZ,clearance,fixtureRadius,degreesPerMinute,reverse};
 if(Object.keys(r).some(key=>!Object.hasOwn(config,key))||axis!=='A'||!['box','cylinder'].includes(shape)||
    typeof reverse!=='boolean'||shape==='cylinder'&&width!==height||
    ![length,width,height].every(v=>Number.isFinite(v)&&v>0&&v<=10000)||
    ![offsetY,offsetZ,clearance,fixtureRadius].every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)||
    clearance<.1||fixtureRadius<0||!Number.isFinite(degreesPerMinute)||degreesPerMinute<1||degreesPerMinute>360000)
  invalidRotaryProject();
 return config;
}

function projectModelGeometry(model){
 projectObject(model,'Modelo do projeto');const size=projectVector(model.size,3,'Dimensões do modelo',MODEL_MAX_DIMENSION_MM);
 if(size.some(v=>v<MODEL_MIN_DIMENSION_MM)||!Array.isArray(model.triangles)||!model.triangles.length||model.triangles.length>projectMaxTriangles)throw Error('Modelo do projeto vazio, muito grande ou com dimensões inválidas.');
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(const triangle of model.triangles){if(!Array.isArray(triangle)||triangle.length!==9)throw Error('Triângulo inválido no projeto.');for(let j=0;j<9;j++){const v=projectNumber(triangle[j],'Coordenada do modelo',MODEL_MAX_DIMENSION_MM+.000001),a=j%3;low[a]=Math.min(low[a],v);high[a]=Math.max(high[a],v);}}
 const epsilon=1e-7;
 if(Math.abs(low[0])>epsilon||Math.abs(low[1])>epsilon||Math.abs(high[2])>epsilon||size.some((v,i)=>Math.abs(high[i]-low[i]-v)>epsilon))throw Error('Dimensões ou posição do modelo incorporado não conferem.');
 return size;
}
function projectCADFaceMetadata(model,count){
 const {cadFaceRanges:source,cadTessellationToleranceMM:tolerance}=model;
 if(source===undefined&&tolerance===undefined)return {};
 if(!Array.isArray(source)||!source.length||source.length>count)throw Error('Associação de faces CAD inválida.');
 let previousEnd=-1;
 const cadFaceRanges=source.map(range=>{
  projectObject(range,'Associação da face CAD');
  const first=projectInteger(range.first,'Primeiro triângulo da face CAD',previousEnd+1,count-1);
  const last=projectInteger(range.last,'Último triângulo da face CAD',first,count-1);
  if(typeof range.id!=='string'||!/^occt:[0-9a-f]{16}$/.test(range.id))throw Error('Identificação da face CAD inválida.');
  previousEnd=last;
  return {id:range.id,first,last};
 });
 const cadTessellationToleranceMM=projectNumber(tolerance,'Tolerância da malha de faces CAD',100);
 if(cadTessellationToleranceMM<=0)throw Error('Tolerância da malha de faces CAD inválida.');
 return {cadFaceRanges,cadTessellationToleranceMM};
}
function projectEncodeModel(model){
 const size=projectModelGeometry(model),count=model.triangles.length,buffer=new ArrayBuffer(count*72),view=new DataView(buffer);let offset=0;
 for(const triangle of model.triangles)for(const value of triangle){view.setFloat64(offset,value,true);offset+=8;}
 const bytes=new Uint8Array(buffer),chunks=[];
 // Avoid expanding every byte into JS arguments on each autosave. The
 // standard padded base64 and little-endian file contract stay identical.
 if(typeof bytes.toBase64!=='function')for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
 return {encoding:'triangles-f64le-base64',triangleCount:count,size,data:typeof bytes.toBase64==='function'?bytes.toBase64():btoa(chunks.join('')),...projectCADFaceMetadata(model,count)};
}
function projectDecodeModel(input){
 if(projectMeshReaders.has(input))return projectReadSharedMesh(input);
 projectObject(input,'Modelo incorporado');if(input.encoding!=='triangles-f64le-base64')throw Error('Codificação do modelo não reconhecida.');
 const count=projectInteger(input.triangleCount,'Quantidade de triângulos',1,projectMaxTriangles),expected=count*72,encodedLength=4*Math.ceil(expected/3);
 if(typeof input.data!=='string'||input.data.length!==encodedLength||!/^[A-Za-z0-9+/]*={0,2}$/.test(input.data))throw Error('Dados do modelo incorporado inválidos.');
 let binary;try{binary=atob(input.data);}catch{throw Error('Dados do modelo incorporado inválidos.');}
 if(binary.length!==expected)throw Error('Tamanho do modelo incorporado não confere.');
 const bytes=new Uint8Array(expected);for(let i=0;i<expected;i++)bytes[i]=binary.charCodeAt(i);
 const view=new DataView(bytes.buffer),triangles=[];for(let i=0;i<count;i++){const t=[];for(let j=0;j<9;j++)t.push(view.getFloat64((i*9+j)*8,true));triangles.push(t);}
 const model={triangles,size:input.size};const size=projectModelGeometry(model);return {triangles,size,...projectCADFaceMetadata(input,count)};
}
// STEP positions in a layout are already expressed in the stock frame.
// Allow 1 mm for tessellation at the bounds, retaining legacy limits elsewhere.
function projectCADXY(value,label,scope,legacyMax){
 const point=projectVector(value,2,label,scope?100001:legacyMax);
 if(scope&&point.some((n,axis)=>n< -1||n>scope.size[axis]+1))throw Error('Seleção de peças da montagem inválida.');
 return point;
}
function projectCADZ(value,label,scope,legacyMax){
 const z=projectNumber(value,label,scope?scope.size[2]+1:legacyMax);
 if(scope&&z>1)throw Error('Seleção de peças da montagem inválida.');
 return z;
}
function projectCavity(input,budget,cadScope){
 projectObject(input,'Cavidade');const planeZ=projectCADZ(input.planeZ,'Altura da cavidade',cadScope),seed=projectCADXY(input.seed,'Ponto da cavidade',cadScope);
 if(!Array.isArray(input.loops)||!input.loops.length||input.loops.length>10000)throw Error('Contornos da cavidade inválidos.');
 const loops=input.loops.map(loop=>{if(!Array.isArray(loop)||loop.length<3||loop.length>250000)throw Error('Contorno da cavidade inválido.');budget.points+=loop.length;if(budget.points>1000000)throw Error('Projeto com contornos de cavidade muito grandes.');return loop.map(p=>projectCADXY(p,'Vértice da cavidade',cadScope));});
 let min=[Infinity,Infinity],max=[-Infinity,-Infinity];for(const p of loops[0])for(let a=0;a<2;a++){min[a]=Math.min(min[a],p[a]);max[a]=Math.max(max[a],p[a]);}
 return {planeZ,seed,loops,bounds:{min,max},...(input.clippedToModelBounds===undefined?{}:{clippedToModelBounds:projectBool(input.clippedToModelBounds,'Limite de cavidade aberta')})};
}
function projectToolSnapshot(item){
 const tool=validateLibraryTool(item);
 if(item.id===undefined)return tool;
 const id=projectText(item.id,'Identificador da ferramenta',80);
 if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Identificador da ferramenta inválido.');
 return {id,...tool};
}

function projectLineSelection(input,budget){
 const stale='A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.';
 if(!['profile2d','chamfer','trace'].includes(input.operation)||budget.rotary||budget.scope&&input.operation!=='chamfer'||input.operation==='trace'&&budget.lineSource==='dxf')throw Error(stale);
 const lines=input.profileLines===undefined?[]:input.profileLines;
 if(!Array.isArray(lines)||lines.length>2000)throw Error(stale);
 budget.points+=lines.length*2;
 if(budget.points>1000000)throw Error('Projeto com seleções muito grandes.');
 const seen=new Set(),selected=budget.scope&&new Set(input.assemblyIds);
 return lines.map(line=>{
  if(typeof line?.id!=='string'||seen.has(line.id))throw Error(stale);
  let local=line.id,source=budget.lineSource,part;
  if(budget.scope){
   const separator=local.indexOf(':');
   part=local.slice(0,separator);
   if(separator<1||!selected.has(part))throw Error('Seleção de peças da montagem inválida.');
   local=local.slice(separator+1);
   source=budget.scope.parts.get(part).source?.step?'step':'mesh';
  }
  if(!/^(dxf|step|mesh)-(0|[1-9]\d{0,19})$/.test(local)||source&&!local.startsWith(source+'-'))throw Error(stale);
  seen.add(line.id);
  const a=projectVector(line.a,3,'Ponto CAD'),b=projectVector(line.b,3,'Ponto CAD');
  if(Math.abs(a[2]-b[2])>1e-7||Math.hypot(a[0]-b[0],a[1]-b[1])<.001)throw Error(stale);
  if(part)budget.scope.checkPoints(part,[a,b]);
  if(line.arc!==undefined||line.points!==undefined){
   if(input.operation!=='chamfer'||!local.startsWith('step-')||!line.arc||!Array.isArray(line.points)||
      line.points.length<3||line.points.length>160000||(budget.points+=line.points.length)>1000000)throw Error(stale);
   const {radius,sweep}=line.arc,center=projectVector(line.arc.center,2,'Ponto CAD');
   if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(sweep)||!sweep||Math.abs(sweep)>=2*Math.PI)throw Error(stale);
   const points=line.points.map(q=>projectVector(q,3,'Ponto CAD'));
   if(part)budget.scope.checkPoints(part,points);
   if(points.some(q=>Math.abs(q[2]-a[2])>1e-7||Math.abs(Math.hypot(q[0]-center[0],q[1]-center[1])-radius)>.0001)||
      [a,b].some((q,i)=>q.some((v,j)=>Math.abs(v-points.at(-i)[j])>1e-7)))throw Error(stale);
   return {id:line.id,a,b,arc:{center,radius,sweep},points};
  }
  return {id:line.id,a,b};
 });
}

// Sides attach to the original selection, before automatic chaining or
// reversing the milling direction. A DXF segment and its parent are distinct.
function projectChamferSides(p,sides,budget){
 const invalid='Confira o lado de corte de cada aresta selecionada.';
 if(p.operation!=='chamfer'||!Array.isArray(sides)||sides.length>40000)throw Error(invalid);
 const kinds=new Map(),seen=new Set(),selected=budget.scope&&new Set(p.assemblyIds);
 for(const line of p.profileLines??[])kinds.set(line.id,'open');
 for(const profile of p.cadProfiles??(p.cadProfile?[p.cadProfile]:[])){
  const owner=selected?profile.matchKey.slice(0,profile.matchKey.indexOf(':')+1):'';
  kinds.set(owner+chamferCADId(profile),'closed');
 }
 if(p.areaMode==='dxf-profile'){
  const byId=budget.drawing&&dxfTracePaths(budget.drawing).byId;
  // Standalone operation validation has no model. Segment IDs still carry
  // their direction, while numeric path IDs need the drawing to prove closure.
  for(const id of p.dxfProfileIds??[])kinds.set('dxf-'+id,byId?byId.get(id)?.kind:
   budget.lineSource?undefined:typeof id==='string'?'open':'path');
 }
 const rim=p.areaMode==='silhouette'||p.areaMode==='faces'&&p.areaFaces?.length||p.areaMode==='cavity'&&p.areaCavities?.length;
 const faceOwners=selected&&p.areaMode==='faces'?new Set((p.areaFaces??[]).map(budget.scope.partAt)):null;
 return Array.from(sides,entry=>{
  const {id,side}=entry??{};
  if(typeof id!=='string'||id.length>49000||seen.has(id)||Object.keys(entry).some(key=>key!=='id'&&key!=='side'))throw Error(invalid);
  seen.add(id);
  let local=id;
  if(selected){
   const separator=id.indexOf(':'),owner=id.slice(0,separator);
   if(separator<1||!selected.has(owner)||faceOwners&&!faceOwners.has(owner))throw Error('Seleção de peças da montagem inválida.');
   local=id.slice(separator+1);
  }
  const kind=rim&&/^rim-\d{1,10}-\d{1,10}-\d{1,10}$/.test(local)?'closed':kinds.get(id);
  if(!((kind==='open'||kind==='path')&&['left','right'].includes(side)||
       (kind==='closed'||kind==='path')&&['inside','outside'].includes(side)))throw Error(invalid);
  return {id,side};
 });
}

function projectParameters(input,triangleCount,budget,{setup=false,draft=false}={}){
 projectObject(input,setup?'Configuração':'Parâmetros');const out=setup?{}:{pathControl:'continuous',meshMode:'adaptive'};
 if(Object.hasOwn(input,'rotaryFinish')){
  if(setup||budget.rotary||budget.scope)invalidRotaryFinish();
  out.rotaryFinish=rotaryFinishParameters(input);
 }
 if(Object.hasOwn(input,'cylinderTrace')){
  if(setup||budget.rotary||budget.scope)invalidWrappedTrace();
  out.cylinderTrace=wrappedTraceParameters(input);
 }
 if(Object.hasOwn(input,'rotarySides')){
  const sides=input.rotarySides,c=budget.rotary??out.rotaryFinish??out.cylinderTrace;
  if(setup||!c||!sides||typeof sides!=='object'||Array.isArray(sides)||
     Object.keys(sides).some(k=>k!=='left'&&k!=='right')||
     ![sides.left,sides.right].every(v=>Number.isFinite(v)&&v>=0)||sides.left+sides.right>=c.length)invalidRotaryProject();
  if(budget.rotary||sides.left||sides.right)out.rotarySides={left:sides.left,right:sides.right};
 }
 if(budget.rotary&&!setup){
  const a=input.rotaryAngle;
  if(!Number.isFinite(a)||Math.abs(a)>360||Math.round(a*1000)/1000!==a)invalidRotaryProject();
  out.rotaryAngle=a;
  if(Object.hasOwn(input,'indexedDepth')){
   if(input.indexedDepth!==1)invalidRotaryProject();
   out.indexedDepth=1;
  }
 }else if(Object.hasOwn(input,'rotaryAngle')||Object.hasOwn(input,'indexedDepth'))invalidRotaryProject();
 for(const key of projectNumericParameters)if(Object.hasOwn(input,key)&&(!setup||projectSetupKeys.includes(key)))out[key]=projectNumber(input[key],'Parâmetro '+key,100000000,true);
 for(const [key,choices] of Object.entries(projectParameterEnums))if(Object.hasOwn(input,key)&&(!setup||projectSetupKeys.includes(key)))out[key]=projectEnum(input[key],choices,'Parâmetro '+key);
 if(setup){
  if(Object.hasOwn(input,'originGeometry')){
   if(budget.rotary)throw Error(originReviewMessage);
   out.originGeometry=checkedOriginReference({...out,originGeometry:input.originGeometry});
  }
  if(Object.hasOwn(input,'assemblyIds'))throw Error('Seleção de peças da montagem inválida.');
  return out;
 }
 if(Object.hasOwn(input,'assemblyIds')){
  const ids=input.assemblyIds,scope=budget.scope;
  if(!scope||!Array.isArray(ids)||ids.length>scope.parts.size||new Set(ids).size!==ids.length||
     !Array.from(ids).every(id=>scope.parts.has(id))||out.operation==='face'&&ids.length!==scope.parts.size)
   throw Error('Seleção de peças da montagem inválida.');
  out.assemblyIds=ids.slice();
 }else if(budget.scope&&out.operation!=='face')throw Error('Seleção de peças da montagem inválida.');
 const {scope}=budget,selected=scope&&new Set(out.assemblyIds);
 // Only the first colon separates the instance ID. The original STEP key
 // is opaque and may itself contain several colons.
 function cadReference(key){
  const separator=typeof key==='string'?key.indexOf(':'):-1,id=separator>0?key.slice(0,separator):null;
  const source=scope.parts.get(id);
  if(!selected.has(id)||!source?.source?.step)throw Error('Seleção de peças da montagem inválida.');
  return {model:source.model,local:key.slice(separator+1)};
 }
 function matchKey(value,label='Identificação do perfil CAD'){
  if(!scope)return projectText(value,label,48000);
  const {local}=cadReference(value);
  projectText(local,label,48000);
  return value;
 }
 function validFace(id,parallel){
  if(typeof id!=='string')return false;
  const {model,local}=scope?cadReference(id):{local:id};
  if(parallel)return /^step-face-[a-f\d]{32}$/.test(local);
  return /^occt:[a-f\d]{16}$/.test(local)&&(!scope||isCADFaceAvailable(model,local));
 }
 if(out.operation==='photo'){
  validatePhoto({...out,photo:input.photo});const f=input.photo;
  out.photo={name:f.name,original:f.original,sourceWidth:f.sourceWidth,sourceHeight:f.sourceHeight,crop:{x:f.crop.x,y:f.crop.y,w:f.crop.w,h:f.crop.h},widthMM:f.widthMM,cols:f.cols,rows:f.rows,pixels:f.pixels,angle:f.angle,spacing:f.spacing,contrast:f.contrast,invert:f.invert};
  if(f.finish!==undefined)out.photo.finish=photoFinishSettings(f.finish);
 }
 // Only absence migrates to two edges. Preserve an explicitly blank draft so
 // autosave can retain unfinished editing; saved operations still need a count.
 const flutes=Object.hasOwn(input,'flutes')?input.flutes:2;
 out.flutes=draft&&flutes===null?null:projectInteger(flutes,'Número de cortes da ferramenta',1,12);
 // The local library link locates optional presets only. The operation's own
 // physical tool and cutting parameters remain authoritative on every machine.
 if(Object.hasOwn(input,'libraryToolId')){
  const id=input.libraryToolId;
  if(id!==null&&(typeof id!=='string'||id.length>80||id!==''&&!/^[a-zA-Z0-9_-]+$/.test(id)))throw Error('Vínculo da ferramenta na biblioteca inválido.');
  out.libraryToolId=id;
 }
 // Keep validating known legacy enum values before migrating. The application
 // stores adaptive motion separately from this generic legacy field. Importing
 // an old exact/fixed choice must not restore an option hidden from its editor.
 out.pathControl='continuous';out.meshMode='adaptive';
 projectEnum(out.operation,projectParameterEnums.operation,'Operação');
 if(input.leads!==undefined){
  const leads=normalizeLeads(input.leads,out.operation);
  if(leads){
   const supported=isFinishingLeadOperation(out.operation)?!budget.rotary&&!budget.scope&&!input.rotaryFinish&&budget.lineSource!=='dxf':
    out.operation==='adaptive2d'?input.adaptive2dStrategy!==undefined&&!input.rotaryFinish:
    ['profile2d','trace','contours2d','adaptive3d'].includes(out.operation);
   if(!supported||input.cylinderTrace||input.rotaryAngle!==undefined||input.assemblyIds)throw Error(leadErrors.unsupported);
   out.leads=leads;
  }
 }
 if(out.limitBottomRef==='spoilboard'&&(out.operation!=='profile2d'||budget.rotary))throw Error('A penetração na placa de sacrifício só está disponível no Contorno 2D em 3 eixos.');
 if(isSlotTool(out)){
  for(const k of ['neckCutting','keyholePlunge','slotPrepared','slotReverse'])
   if(Object.hasOwn(input,k))out[k]=projectBool(input[k],k);
 }
 if(out.tool==='form'&&(!draft||input.formProfile!=null))out.formProfile=normalizeFormProfile(input.formProfile);
 if(!draft&&isSpecialMill(out)){
  validateTaper(out);
  if(out.tool==='form'&&isLateralForm(out))validateFormLateral(out);
  if(!isMillCompatible(out,out.operation))throw Error('Ferramenta incompatível com esta operação ou montagem.');
 }
 if(isUndercutTool(out)){
  validateDovetailTrace(out);
  if(!draft)validateTaper(out);
 }
 if(out.jointType!==undefined&&!isUndercutTool(out))throw Error('Escolha Macho ou Fêmea para a fresa rabo de andorinha.');
 if(out.jointType==='male'&&!out.jointRoughing&&!draft)throw Error('Escolha desbaste completo, limitado ou nenhum para o macho.');
 const roughJoint=out.jointType==='male'&&['full','limited'].includes(out.jointRoughing);
 if(!draft&&(roughJoint||out.jointFinishNumber!==undefined))projectInteger(out.jointFinishNumber,'Número da ferramenta',1,999);
 if(input.jointRoughTool!=null||roughJoint&&!draft){
  if(!roughJoint||input.jointRoughTool?.tool!=='flat')throw Error('Escolha uma fresa de topo reto com alcance suficiente e número T diferente para o desbaste do macho.');
  out.jointRoughTool=projectToolSnapshot(input.jointRoughTool);
  if(!draft&&out.jointRoughTool.toolNumber===out.jointFinishNumber)throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');
 }else if(roughJoint&&input.jointRoughTool===null)out.jointRoughTool=null;
 const mixed=out.operation==='chamfer'&&out.areaMode==='cad-profile'&&input.profileLines!==undefined;
 if(mixed&&(!scope&&budget.lineSource&&budget.lineSource!=='step'||!input.profileLines?.length||!input.cadProfile&&!input.cadProfiles))throw Error('Selecione arestas válidas para o Chanfro 2D.');
 if(out.areaMode==='model-lines'||mixed)out.profileLines=projectLineSelection(input,budget);
 else if(input.profileLines!==undefined)throw Error('A linha selecionada mudou ou não está disponível. Selecione novamente no modelo.');
 if(mixed&&!scope&&out.profileLines.some(line=>!line.id.startsWith('step-')))throw Error('Selecione arestas válidas para o Chanfro 2D.');
 if(!isFlatDrill(out)&&(out.operation==='drill')!==(out.tool==='drill'))throw Error('Escolha uma ferramenta compatível com o ciclo de furação.');
 if((out.operation==='thread')!==(out.tool==='threadMill')||out.operation==='bore'&&out.tool!=='flat')throw Error('Ferramenta incompatível com a operação.');
 if((out.operation==='tap')!==(out.tool==='tap')||out.operation==='tap'&&budget.rotary)throw Error('Use um macho em uma montagem de três eixos.');
 if(out.operation==='tap'&&!draft)validateTapGeometry(out);
 if(out.operation==='screwSeat'){
  out.seatSize=projectEnum(input.seatSize,['custom',...SCREW_SIZES],'Parafuso');
  if(budget.rotary||!draft&&(!out.seatType||!isMillCompatible(out,out.operation)))throw Error('Ferramenta incompatível com esta operação ou montagem.');
 }
 if(out.operation==='chamfer'){
  for(const key of ['chamferAutoChain','chamferAutoSide'])if(input[key]!==undefined)out[key]=projectBool(input[key],'Chanfro 2D');
  out.blankConfirmed=projectBool(input.blankConfirmed??false,'Preparação');
  if(budget.rotary||!draft&&!isMillCompatible(out,out.operation))throw Error('Ferramenta incompatível com esta operação ou montagem.');
 }
 if(out.operation==='thread'){
  if(input.threadSize!==undefined)out.threadSize=projectText(input.threadSize,'Rosca',48,true);
  if(!draft)validateThreadSelection(out);
 }
 if(['drill','bore','thread','screwSeat','tap'].includes(out.operation)){
  if(out.operation==='drill'&&!draft){
   if((out.drillKind??'twist')!==drillKindForCycle(out.drillCycle))throw Error('Escolha uma ferramenta compatível com o ciclo de furação.');
   if(budget.rotary&&!['simple','peck'].includes(out.drillCycle))throw Error('Este ciclo de furação exige uma montagem de 3 eixos.');
  }
  if(out.operation!=='drill'||needsDrillPilot(out))out.blankConfirmed=projectBool(input.blankConfirmed??false,'Preparação');
  if(out.areaMode!=='stock'||out.operation==='drill'&&!projectParameterEnums.drillCycle.includes(out.drillCycle)||!Array.isArray(input.drillHoles)||input.drillHoles.length>DRILL_MAX_HOLES)throw Error('Seleção de furação inválida.');
  out.drillHoles=input.drillHoles.map(hole=>{
   projectObject(hole,'Centro de furação');
   const kind=projectEnum(hole.kind,['manual','step','dxf'],'Origem do centro'),xy=projectCADXY(hole.xy,'Centro de furação',kind==='step'?scope:null);
   if(kind==='manual'&&(!isFlatDrill(out)||hole.radius===undefined))return {kind,xy};
   const radius=projectNumber(hole.radius,'Raio do furo',10000);
   if(radius<=0)throw Error('Seleção de furação inválida.');
   if(kind==='manual')return {kind,xy,radius};
   return kind==='step'?{kind,xy,radius,matchKey:matchKey(hole.matchKey),z:projectCADZ(hole.z,'Plano do perfil CAD',scope,3001)}
    :{kind,xy,radius,profileId:projectInteger(hole.profileId,'Perfil DXF',0,39999)};
  });
  if(isFlatDrill(out)){
   // Whitelist the saved intent only. Reopening a file never grants a plunge.
   validateFlatDrillIntent(out,draft);
   if(!draft)validateToolReachParameters(out);
  }
 }

 for(const key of ['shankDiameter','holderDiameter','holderLength'])if(out[key]!==undefined&&out[key]!==null&&(!(out[key]>0)||out[key]>2000))throw Error('Geometria da montagem: '+key+' deve ser maior que zero e até 2000 mm, ou ficar em branco.');
 if(Object.hasOwn(input,'optimizeAdaptiveLinks')&&out.operation==='adaptive2d')out.optimizeAdaptiveLinks=projectBool(input.optimizeAdaptiveLinks,'Otimizar ligações');
 // Omitted order retains the historical layer-by-layer traversal. Only
 // new operations receive the editor's default, never a restored project.
 if(out.contourOrder!==undefined&&!['contours2d','adaptive3d'].includes(out.operation))throw Error('Ordem de usinagem inválida.');
 if(Object.hasOwn(input,'contourMultiLayer')){out.contourMultiLayer=projectBool(input.contourMultiLayer,'Múltiplas passadas');if(out.contourMultiLayer&&out.operation!=='contours2d')throw Error('Múltiplas passadas estão disponíveis no Desbaste 2D.');}
 if(Object.hasOwn(input,'adaptive2dCircular')){
  out.adaptive2dCircular=projectBool(input.adaptive2dCircular,'Modo de passadas circulares');
  if(out.adaptive2dCircular&&out.operation!=='adaptive2d')throw Error('Passadas circulares estão disponíveis no Adaptativo 2D.');
 }
 if(Object.hasOwn(input,'parallelMultiLayer')){out.parallelMultiLayer=projectBool(input.parallelMultiLayer,'Múltiplas camadas');if(out.parallelMultiLayer&&out.operation!=='parallel')throw Error('Múltiplas camadas estão disponíveis no Paralelo 3D.');}
 if(Object.hasOwn(input,'smoothPath')){out.smoothPath=projectBool(input.smoothPath,'Suavizar percurso');if(out.smoothPath&&out.operation!=='parallel')throw Error('Suavização do percurso disponível somente no Paralelo 3D.');}
 if(Object.hasOwn(input,'smoothingTolerance')){if(draft&&input.smoothingTolerance===null)out.smoothingTolerance=null;else if(!(out.smoothingTolerance>0))throw Error('Tolerância da suavização deve ser positiva.');}
 if(Object.hasOwn(input,'restMachining')){out.restMachining=projectBool(input.restMachining,'Usar estoque das operações anteriores');if(out.restMachining&&out.operation!=='adaptive3d')throw Error('Estoque das operações anteriores disponível somente no Desbaste 3D.');}
 if(Object.hasOwn(input,'adaptiveEngagement')){
  if(typeof input.adaptiveEngagement!=='boolean'||input.adaptiveEngagement&&out.operation!=='adaptive3d')throw Error('Ativação do Adaptativo 3D inválida.');
  if(input.adaptiveEngagement&&out.restMachining)throw Error('O Adaptativo 3D experimental não aceita usinagem de resíduos.');
  if(input.adaptiveEngagement)out.adaptiveEngagement=true;
 }
 validatePlanarStrategy(input);
 validateWallFinish(input,draft);
 if(input.adaptive2dFinish){
  out.adaptive2dFinish=true;
  if(input.adaptive2dReserve!==undefined)out.adaptive2dReserve=input.adaptive2dReserve;
 }
 if(input.adaptive2dStrategy!==undefined){
  out.adaptive2dStrategy=input.adaptive2dStrategy;
  out.adaptive2dMotion=input.adaptive2dMotion??'hybrid';
 }
 validateAdaptive3DMotion(input);
 if(input.adaptiveStrategy!==undefined)out.adaptiveStrategy=input.adaptiveStrategy;
 if(input.adaptiveMotion!==undefined)out.adaptiveMotion=input.adaptiveMotion;
 else if(input.adaptiveHybrid)out.adaptiveHybrid=true;
 // Facing margins and extra layers belong to this operation, not to the setup.
 // Missing fields retain the legacy top-only behavior; a blank draft remains
 // editable without silently enabling or repairing an incomplete cut.
 if(out.operation==='face'||Object.hasOwn(input,'faceMultiPass'))out.faceMultiPass=Object.hasOwn(input,'faceMultiPass')?projectBool(input.faceMultiPass,'Múltiplas passagens do faceamento'):false;
 for(const [key,fallback] of Object.entries({faceMarginX:0,faceMarginY:0,faceExtraPasses:1})){
  if(out.operation!=='face'&&!Object.hasOwn(input,key))continue;
  const value=Object.hasOwn(input,key)?input[key]:fallback;
  if(draft&&value===null){out[key]=null;continue;}
  out[key]=key==='faceExtraPasses'?projectInteger(value,'Passagens extras do faceamento',1,100000):projectNumber(value,'Parâmetro '+key,10000);
  if(out[key]<0)throw Error('Parâmetro '+key+' inválido.');
 }
 if(Object.hasOwn(input,'profileOffsetEnabled')){
  out.profileOffsetEnabled=projectBool(input.profileOffsetEnabled,'Ativar offset');
  if(out.profileOffsetEnabled&&out.operation!=='profile2d')throw Error('O offset de perfil é exclusivo do Contorno 2D.');
 }
 if(input.cadPockets!==undefined&&(out.areaMode!=='cad-pocket'||out.operation!=='contours2d'||
    !Array.isArray(input.cadPockets)||!input.cadPockets.length||input.cadPockets.length>1000))
  throw Error('Seleção de fundos CAD inválida. Selecione os bolsões novamente.');
 if(out.areaMode==='cad-pocket'){
  if(!projectPocketOperations.has(out.operation))throw Error('Fundo CAD disponível somente no Desbaste 2D e no Adaptativo 2D.');
  const readFloor=value=>{
   const floor=projectObject(value,'Fundo CAD'),geometry=projectCavity(floor,budget,scope);
   if(geometry.planeZ>=0)throw Error('Altura inválida do fundo CAD.');
   return {...geometry,matchKey:matchKey(floor.matchKey,'Identificação do fundo CAD')};
  };
  if(input.cadPockets){
   const floors=input.cadPockets.map(readFloor);
   if(new Set(floors.map(f=>f.matchKey)).size!==floors.length||
      input.cadPocket!=null&&input.cadPocket.matchKey!==floors[0].matchKey)
    throw Error('Seleção de fundos CAD inválida. Selecione os bolsões novamente.');
   out.cadPocket=floors[0];
   if(floors.length>1)out.cadPockets=floors;
  }else if(input.cadPocket!=null)out.cadPocket=readFloor(input.cadPocket);
 }
 if(out.areaMode==='cad-profile'&&!['profile2d','chamfer'].includes(out.operation))throw Error('O perfil CAD é exclusivo do Contorno 2D.');
 const readCADProfile=value=>{
  if(out.areaMode!=='cad-profile')throw Error('Perfil CAD sem modo de seleção correspondente.');
  const profile=projectObject(value,'Perfil CAD');
  if(!Array.isArray(profile.points)||profile.points.length<3||profile.points.length>12000)throw Error('Pontos do perfil CAD inválidos.');
  budget.points+=profile.points.length;
  if(budget.points>1000000)throw Error('Projeto com seleções muito grandes.');
  const result={matchKey:matchKey(profile.matchKey),z:projectCADZ(profile.z,'Plano do perfil CAD',scope,2001),points:profile.points.map(point=>projectCADXY(point,'Ponto CAD',scope,2001))};
  if(profile.circle!==undefined){
   const circle=projectObject(profile.circle,'Círculo CAD'),radius=projectNumber(circle.radius,'Raio CAD',10000);
   if(radius<=0)throw Error('Raio CAD inválido.');
   result.circle={center:projectCADXY(circle.center,'Centro CAD',scope,2001),radius};
  }
  if(scope&&out.operation==='chamfer'){
   const owner=result.matchKey.slice(0,result.matchKey.indexOf(':'));
   scope.checkPoints(owner,result.points.map(([x,y])=>[x,y,result.z]));
  }
  return result;
 };
 if(input.cadProfiles!==undefined){
  if(input.cadProfile!==undefined||!Array.isArray(input.cadProfiles)||input.cadProfiles.length<2||input.cadProfiles.length>2000)throw Error('Seleção de perfis CAD inválida.');
  out.cadProfiles=input.cadProfiles.map(readCADProfile);
  const identities=out.cadProfiles.map(profile=>JSON.stringify([profile.matchKey,profile.z,profile.circle?.radius]));
  if(new Set(identities).size!==identities.length)throw Error('Seleção de perfis CAD repetida.');
 }else if(input.cadProfile!==undefined)out.cadProfile=readCADProfile(input.cadProfile);
 if(input.dxfProfileIds!==undefined){
  if(!projectDXFProfileOperations.has(out.operation)||out.areaMode!=='dxf-profile'||!Array.isArray(input.dxfProfileIds)||input.dxfProfileIds.length>40000)throw Error('Seleção DXF inválida.');
  out.dxfProfileIds=input.dxfProfileIds.map(id=>['trace','chamfer'].includes(out.operation)&&typeof id==='string'&&/^s(?:0|[1-9]\d{0,4})$/.test(id)&&Number(id.slice(1))<40000?id:projectInteger(id,'Perfil DXF',0,39999));
  if(new Set(out.dxfProfileIds).size!==out.dxfProfileIds.length)throw Error('Seleção DXF repetida.');
 }
 if(input.dxfPocketIslands!==undefined)out.dxfPocketIslands=validatePocketGroups({...out,dxfPocketIslands:input.dxfPocketIslands});
 if(Object.hasOwn(input,'profileTabs'))out.profileTabs=projectBool(input.profileTabs,'Guias do contorno externo');
 if(Object.hasOwn(input,'profileTabPoints')){
  if(!Array.isArray(input.profileTabPoints)||input.profileTabPoints.length>2000)throw Error('Posições das guias inválidas.');
  budget.points+=input.profileTabPoints.length;if(budget.points>1000000)throw Error('Projeto com seleções muito grandes.');
  out.profileTabPoints=input.profileTabPoints.map(point=>projectVector(point,2,'Posição da guia'));
 }
 if(out.faceAngle!==undefined&&out.faceAngle!==null&&(out.faceAngle<1||out.faceAngle>60))throw Error('Parâmetro faceAngle fora da faixa de 1 a 60 graus.');
 if(Object.hasOwn(input,'areaFaces')){if(!Array.isArray(input.areaFaces)||input.areaFaces.length>triangleCount)throw Error('Seleção de faces inválida.');const faces=input.areaFaces.map(v=>projectInteger(v,'Índice de face',0,triangleCount-1));if(new Set(faces).size!==faces.length)throw Error('Seleção de faces repetida.');out.areaFaces=faces;}
 if(input.cadFaces!==undefined){
  const ids=input.cadFaces;
  if(!['adaptive3d','parallel','zContour','scallop'].includes(out.operation)||out.areaMode!=='faces'||out.areaFaces?.length||input.cadParallelFaces!==undefined||!Array.isArray(ids)||ids.length>2000||new Set(ids).size!==ids.length||ids.some(id=>!validFace(id,false)))throw Error('Seleção de faces CAD inválida.');
  out.cadFaces=ids.slice();
 }
 if(Object.hasOwn(input,'scallopRefine')){
  if(out.operation!=='scallop'||typeof input.scallopRefine!=='boolean')
   throw Error('Reforço de cobertura inválido para esta operação.');
  if(input.scallopRefine)out.scallopRefine=true;
 }
 if(['zContour','scallop'].includes(out.operation)){
  if(input.zRegion!==undefined){
   if(!Array.isArray(input.zRegion)||input.zRegion.length!==2)throw Error('Região XY inválida.');
   out.zRegion=input.zRegion.map(point=>projectVector(point,2,'Canto da região XY'));
  }
  if(input.zPrecleared!==undefined)out.zPrecleared=projectBool(input.zPrecleared,'Desbaste prévio');
 }
 if(out.operation==='parallel'&&['barrel','form'].includes(out.tool)&&input.zPrecleared!==undefined)out.zPrecleared=projectBool(input.zPrecleared,'Desbaste prévio');
 if(wantsFormRough(input)){
  if(!isFormFinish(out))throw formSequenceError();
  out.formRoughTool=input.formRoughTool==null?null:projectToolSnapshot(input.formRoughTool);
  out.zPrecleared=false;
 }
 if(!draft&&isFormFinish(out))validateFormFinish(out);
 if(input.cadParallelFaces!==undefined){
  const ids=input.cadParallelFaces;
  if(out.operation!=='parallel'||out.areaMode!=='faces'||out.areaFaces?.length||!Array.isArray(ids)||ids.length>2000||new Set(ids).size!==ids.length||ids.some(id=>!validFace(id,true)))throw Error('Seleção de faces CAD inválida.');
  out.cadParallelFaces=ids.slice();
 }
 if(Object.hasOwn(input,'areaCavities')){if(!Array.isArray(input.areaCavities)||input.areaCavities.length>1000)throw Error('Seleção de cavidades inválida.');out.areaCavities=input.areaCavities.map(data=>projectCavity(data,budget));}
 // Accept the older single-cavity shape when saving an existing in-memory operation.
 if(!out.areaCavities&&input.areaCavity!==undefined)out.areaCavities=[projectCavity(input.areaCavity,budget)];
 if(mixed&&out.profileLines.length+(out.cadProfiles?.length??1)>2000)throw Error('Selecione arestas válidas para o Chanfro 2D.');
 if(input.chamferSides!==undefined)out.chamferSides=projectChamferSides(out,input.chamferSides,budget);
 if(out.operation==='adaptive3d'&&out.leads)validateSpatialLeadOptions(out);
 if(isFinishingLeadOperation(out.operation)&&out.leads)validateFinishingLeadOptions(out);
 if(out.profileDirection!==undefined&&out.operation!=='profile2d')throw Error('Confira a direção de corte do Contorno 2D.');
 if(out.profilePassMode==='vertical'){
  validateVerticalProfileIntent(out,draft);
  if(!draft)validateToolReachParameters(out);
 }

 return out;
}
// Reuse the portable operation validator without re-encoding the complete mesh.
export function validateOperationParameters(input,triangleCount){
 projectInteger(triangleCount,'Quantidade de triângulos',1,projectMaxTriangles);
 return projectParameters(input,triangleCount,{points:0});
}
// Optional display state only. A missing or incompatible drawing cannot change machining parameters.
function savedTablePlacement(value){
 if(!value||typeof value!=='object')return;
 const {machineId,revision,x,y,board,support=0}=value;
 const validId=id=>typeof id==='string'&&/^[\w-]{1,80}$/.test(id);
 if(!validId(machineId)||!validId(revision))return;
 if(![x,y,board,support].every(n=>Number.isFinite(n)&&Math.abs(n)<=1000000)||board<0||support<0)return;
 return {machineId,revision,x,y,board,...(support?{support}:{})};
}
function projectView(input){
 if(input===undefined)return undefined;projectObject(input,'Visualização');const out={};
 for(const key of ['yaw','pitch','roll','zoom','panX','panY','simulationSpeed','lightAngle','contrast'])if(Object.hasOwn(input,key))out[key]=projectNumber(input[key],'Visualização '+key);
 const placement=savedTablePlacement(input.tablePlacement);
 if(placement)out.tablePlacement=placement;
 const ranges={pitch:[-Math.PI/2,Math.PI/2],roll:[-Math.PI,Math.PI],zoom:[.25,20],lightAngle:[0,360],contrast:[0,100]};
 for(const [key,[min,max]] of Object.entries(ranges))if(Object.hasOwn(out,key)&&(out[key]<min||out[key]>max))throw Error('Visualização '+key+' fora da faixa permitida.');
 if(Object.hasOwn(out,'simulationSpeed')&&![1,10,50,200].includes(out.simulationSpeed))throw Error('Velocidade da simulação inválida.');
 for(const key of ['showPath','showLimits','showTool'])if(Object.hasOwn(input,key))out[key]=projectBool(input[key],'Visualização '+key);
 const enums={simulationQuality:['standard','detail','finish'],simulationView:['stock','model'],simulationMaterial:['default','wood','walnut','oak','pine','ipe','peroba','mdf','plywood','aluminum','graphite','steel'],lighting:['studio','raking']};
 for(const [key,values] of Object.entries(enums))if(Object.hasOwn(input,key))out[key]=projectEnum(input[key],values,'Visualização '+key);
 return out;
}
function projectSolidCraftSource(input){
 // This is portable provenance, never a native credential. A saved-file digest
 // can locate the same document after its session ID changes; the connector
 // still verifies body identity before replacing the embedded geometry.
 // Tokens, local paths and endpoints must never leave the native adapter.
 projectObject(input,'Vínculo do SolidCraft');const out={};
 for(const key of ['documentId','bodyId','documentName','bodyName']){
  const value=projectText(input[key],'SolidCraft: '+key,key==='bodyId'?600:key==='documentId'?256:255);
  if(/[\u0000-\u001f\u007f]/.test(value))throw Error('SolidCraft: '+key+' inválido.');
  out[key]=value;
 }
 out.revision=projectInteger(input.revision,'Revisão do SolidCraft',0,Number.MAX_SAFE_INTEGER);
 if(Object.hasOwn(input,'documentKey')){
  if(typeof input.documentKey!=='string'||!/^file-sha256:[a-f0-9]{64}$/.test(input.documentKey))throw Error('Identificador persistente do SolidCraft inválido.');
  out.documentKey=input.documentKey;
 }
 if(Object.hasOwn(input,'automatic'))out.automatic=projectBool(input.automatic,'Atualização automática do SolidCraft');
 return out;
}
function projectSourceMetadata(input){
 if(input===undefined||input===null)return null;projectObject(input,'Referência do STL');const key=projectText(input.key,'Identificador do STL',80);
 if(!/^[a-zA-Z0-9_-]+$/.test(key))throw Error('Identificador do STL inválido.');
 const name=projectText(input.name,'Nome do STL',255);if(/[\\/]/.test(name))throw Error('A referência do STL deve guardar somente o nome do arquivo.');
 const fingerprint=input.fingerprint;if(fingerprint!==undefined&&(typeof fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(fingerprint)))throw Error('Assinatura do STL inválida.');
 const format=input.format===undefined?undefined:projectEnum(input.format,['step','iges','obj','image'],'Formato do modelo');
 const sourceKind=format??(input.reliefEditor!==undefined?'image':'stl');
 const size=projectInteger(input.size,'Tamanho do modelo',0,modelMaxBytes(sourceKind));
 const stlUnit=!format&&input.stlUnit!==undefined?projectEnum(input.stlUnit,['mm','in'],'STL'):undefined;
 const objUnit=format==='obj'?projectEnum(input.objUnit,['mm','cm','m','in','ft'],'Unidade do OBJ'):undefined;
 let step;
 if(format==='step'){
  const embedded=projectObject(input.step,'STEP original');
  const {encoding,data}=embedded;
  const padding=(3-size%3)%3;
  if(!size||encoding!=='base64'||typeof data!=='string'||data.length!==4*Math.ceil(size/3)||
   /[^a-zA-Z0-9+/]/.test(data.slice(0,data.length-padding))||data.slice(data.length-padding)!=='='.repeat(padding))throw Error('Dados do STEP original inválidos.');
  const toleranceMM=projectNumber(embedded.toleranceMM,'Tolerância da malha STEP',100);
  if(toleranceMM<=0)throw Error('Tolerância da malha STEP inválida.');
  step={encoding,data,translationMM:projectVector(embedded.translationMM,3,'Posição do STEP em milímetros'),toleranceMM};
 }else if(input.step!==undefined)throw Error('STEP original sem vínculo com a malha do projeto.');
 if(input.reliefEditor!==undefined&&(format||input.solidcraft||input.solidcraftOrigin))throw Error('Dados de edição do relevo inválidos.');
 return {key,name,lastModified:projectInteger(input.lastModified,'Data do STL',0,Number.MAX_SAFE_INTEGER),size,
  ...(fingerprint===undefined?{}:{fingerprint}),...(input.solidcraftOrigin===undefined?{}:{solidcraftOrigin:projectBool(input.solidcraftOrigin,'Origem SolidCraft')}),...(input.solidcraft===undefined?{}:{solidcraft:projectSolidCraftSource(input.solidcraft)}),
  ...(input.reliefEditor!==undefined?{reliefEditor:validateReliefEditor(input.reliefEditor)}:{}),
  ...(format?{format}:{}),...(format==='image'?{relief:reliefSettings(input.relief)}:{}),...(objUnit?{objUnit}:{}),...(stlUnit?{stlUnit}:{}),...(step?{step}:{})};
}
function projectCheckModelSource(model,source){
 if((model.triangles?.length??model.triangleCount)>sourceMaxTriangles(source))
  throw Error('Modelo do projeto vazio, muito grande ou com dimensões inválidas.');
 if(model.cadFaceRanges&&(!source?.step||source.step.toleranceMM!==model.cadTessellationToleranceMM))throw Error('A associação de faces CAD exige a malha vinculada ao STEP original.');
}
// The working mesh concatenates instances in placement order. One shared
// source may occupy several disjoint ranges. Check ownership without ever
// materializing the combined mesh just to save or reopen the project.
function projectAssemblyScope(assembly){
 const sources=new Map(assembly.sources.map(s=>[s.id,s]));
 const parts=new Map(assembly.instances.map(part=>[part.id,sources.get(part.sourceId)]));
 let triangleCount=0;
 const ends=assembly.instances.map(part=>triangleCount+=parts.get(part.id).model.triangles.length);
 function partAt(index){
  let lo=0,hi=ends.length-1;
  while(lo<hi){
   const mid=(lo+hi)>>>1;
   if(index<ends[mid])hi=mid;else lo=mid+1;
  }
  return assembly.instances[lo].id;
 }
 // Do not rebuild a million-triangle scene on autosave. A local edge ID
 // can occur on many copies, so also check its points against the owning
 // placement. The editor and CAM verify the exact edge on the placed model.
 const bounds=new Map();
 function checkPoints(id,points){
  if(!bounds.has(id)){
   const part=assembly.instances.find(q=>q.id===id),{size}=instanceGeometry(assembly,part);
   const min=[...part.position],source=parts.get(id);
   min[2]-=assembly.size[2];
   const padding=(source.source?.step?.toleranceMM??0)+.002;
   bounds.set(id,{min,size,padding});
  }
  const {min,size,padding}=bounds.get(id);
  if(points.some(q=>q.some((v,i)=>v<min[i]-padding||v>min[i]+size[i]+padding)))
   throw Error('Seleção de peças da montagem inválida.');
 }
 return {parts,size:assembly.size,triangleCount,partAt,checkPoints};
}
function projectState(input,originalModel,layoutVersion=0,writing=false,encodeMesh=projectEncodeModel){
 const id=input?.postProcessor,custom=typeof id==='string'&&id.startsWith('custom-');
 if(custom)customRevision(input.postProfile??(writing?getProfile(id):null),id);
 else if(input?.postProfile!==undefined)throw Error('OFPOST · project revision');
 projectObject(input,'Projeto');
 // Keep the photo separate from the drawing sent to the CAM workers.
 let source;
 if(input.source?.vectorEditor!==undefined){
  if(Object.keys(input.source).some(key=>!['name','vectorEditor'].includes(key)))throw Error('Dados de edição da vetorização inválidos.');
  const vectorEditor=validateVectorEditor(input.source.vectorEditor,originalModel.dxf);
  source={name:originalModel.dxf.name,vectorEditor};
 }else source=projectSourceMetadata(input.source);
 projectCheckModelSource(originalModel,source);
 const rotary=input.rotary==null?null:projectRotary(input,originalModel,source);
 const assembly=layoutVersion?projectAssembly(input.assembly,{originalModel,source:writing?input.source:source},writing,encodeMesh):null;
 const scope=layoutVersion===projectAssemblyMachiningVersion?projectAssemblyScope(writing?input.assembly:assembly):null;
 const triangleCount=scope?.triangleCount??originalModel.triangles.length,budget={points:0,scope,rotary,drawing:originalModel.dxf,lineSource:originalModel.dxf?'dxf':source?.step?'step':'mesh'};
 const rotation=projectVector(input.rotation??[0,0,0],3,'Orientação',360000),setup=projectParameters(input.setup??{},triangleCount,budget,{setup:true});
 if(setup.originGeometry){
  if(input.workbench==='continuous')throw Error(originReviewMessage);
  if(!writing&&!setup.originGeometry.stale){
   const model=assembly?assemblyCamModel(assembly):originalModel.dxf?originalModel:rotateModel(originalModel,rotation);
   setup.originGeometry=reviewOrigin(setup,source,originalModel,model,assembly).originGeometry;
  }
 }
 function readEditor(raw){
 const draftInput=projectObject(raw,'Operação atual'),draft={...projectCoolant(draftInput),parameters:projectParameters(draftInput.parameters,triangleCount,budget,{draft:true}),name:projectText(draftInput.name??'','Nome da operação atual',80,true),toolNumber:projectNumber(draftInput.toolNumber,'Número da ferramenta atual',100000000,true),editingId:draftInput.editingId===null||draftInput.editingId===undefined?null:projectInteger(draftInput.editingId,'Identificador da edição',1,Number.MAX_SAFE_INTEGER),editingDirty:projectBool(draftInput.editingDirty??false,'Estado da edição'),pending:draftInput.pending===undefined?false:projectBool(draftInput.pending,'Operação atual pendente'),needsAreaReview:projectBool(draftInput.needsAreaReview??false,'Revisão da área atual')};
 if(draftInput.collisionBlocked===true)draft.collisionBlocked=true;
 if(draftInput.rotationInputs!==undefined)draft.rotationInputs=projectVector(draftInput.rotationInputs,3,'Ângulos pendentes',360000,true);
 if(draftInput.rotationPending!==undefined)draft.rotationPending=projectBool(draftInput.rotationPending,'Orientação pendente');
 return draft;
 }
 const draft=readEditor(input.draft);
 if(!Array.isArray(input.operations)||input.operations.length>projectMaxOperations)throw Error('O projeto deve conter até 20 operações.');
 // Older projects processed every operation. Preserve that default only when
 // selection is absent; malformed explicit values must not enable machining.
 const ids=new Set(),operations=input.operations.map(item=>{projectObject(item,'Operação cadastrada');const id=projectInteger(item.id,'Identificador de operação',1,Number.MAX_SAFE_INTEGER);if(ids.has(id))throw Error('Identificador de operação repetido.');ids.add(id);return {id,...(item.collisionBlocked===true?{collisionBlocked:true}:{}),...projectCoolant(item),name:projectText(item.name,'Nome da operação',80),toolNumber:projectInteger(item.toolNumber,'Número da ferramenta',1,999),parameters:projectParameters(item.parameters??item.result?.p,triangleCount,budget),needsAreaReview:projectBool(item.needsAreaReview??false,'Revisão da área'),selected:item.selected===undefined?true:projectBool(item.selected,'Seleção da operação')};});
 if(draft.editingId!==null&&!ids.has(draft.editingId))throw Error('A operação em edição não existe no projeto.');
 for(const {parameters:p,toolNumber} of operations){
  if(wantsFormRough(p)&&p.formFinishNumber!==toolNumber)throw formSequenceError();
  if(p.jointType==='male'&&p.jointFinishNumber!==undefined&&p.jointFinishNumber!==toolNumber)
   throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');
 }
 if(!Array.isArray(input.tools)||input.tools.length>projectMaxTools)throw Error('Ferramentas do projeto inválidas.');
 const tools=input.tools.map(projectToolSnapshot);
 // Drafts may be mid-selection. Preserve those and operations awaiting
 // review, but never let a ready operation refer to a different part.
 if(scope)for(const {parameters:p,needsAreaReview} of operations){
  if(needsAreaReview||p.operation==='face')continue;
  const selected=new Set(p.assemblyIds);
  if(!selected.size||p.areaFaces?.some(index=>!selected.has(scope.partAt(index))))
   throw Error('Seleção de peças da montagem inválida.');
 }
 const drafts=readOperationDrafts(input.drafts,draft,operations,readEditor,projectMaxOperations);
 const selectedCAD=[draft,...drafts,...operations].map(item=>{
  const p=item.parameters;
  if(p.leads&&isFinishingLeadOperation(p.operation)){
   // Keep incomplete drafts editable but never rebind a stale point to
   // another surface just because it has the same model coordinates.
   const refs=leadPositionRefs(p.leads);
   if(refs.length){
    const key=leadGeometryKey(p);
    for(const ref of refs)if(ref.id!==key){
     ref.id='review';
     item.needsAreaReview=true;
    }
   }
  }
  if(item.needsAreaReview&&isFinishingLeadOperation(p.operation))revokeFinishingClearance(p);
  return p;
 });
 // Layout-only assemblies do not carry the assemblyIds of a machining job.
 if(assembly&&selectedCAD.some(p=>p.leads&&(p.operation==='adaptive3d'||isFinishingLeadOperation(p.operation))))throw Error(leadErrors.unsupported);
 if(selectedCAD.some(p=>p.rotaryFinish)){
  if(originalModel.dxf||rotary||assembly||input.fixtures?.length||!input.postProcessor||!getPostProcessor(input.postProcessor).inverseTime||selectedCAD.some(p=>p.cylinderTrace))invalidRotaryFinish();
  const image=!!(source?.format==='image'||source?.reliefEditor);
  if(selectedCAD.some(p=>p.rotaryFinish&&(p.rotaryFinish.mode==='relief')!==image)||image&&rotation.some(x=>x!==0))invalidRotaryFinish();
  if(selectedCAD.some(p=>p.rotaryFinish?.regions)){
   // Reuse cached bounds of the actual oriented vertices. Pending angles
   // in the draft have not changed the machining frame yet.
   const width=rotation.every(a=>a%360===0)?originalModel.size[0]:
    instanceGeometry({sources:[{id:'part',model:originalModel}]},{sourceId:'part',rotation,position:[0,0,0]}).size[0];
   for(const {rotaryFinish:f} of selectedCAD)if(f?.regions?.some(r=>r.x0<f.offsetX-width/2-1e-8||r.x1>f.offsetX+width/2+1e-8))invalidRotaryRegions();
  }
  const first=operations[0]?.parameters.rotaryFinish;
  if(operations.some(e=>!first||!e.parameters.rotaryFinish||['diameter','length','reverse','clearance','mode','offsetX','offsetY','offsetZ','angle','depth'].some(k=>first[k]!==e.parameters.rotaryFinish[k])))invalidRotaryFinish();
 }
 if(selectedCAD.some(p=>p.cylinderTrace)){
  if(!originalModel.dxf||rotary||assembly||input.fixtures?.length||!input.postProcessor||!getPostProcessor(input.postProcessor).inverseTime)invalidWrappedTrace();
  if(operations.some(e=>e.parameters.cylinderTrace)){
   const ref=operations[0].parameters.cylinderTrace;
   if(!ref||operations.some(e=>!e.parameters.cylinderTrace||['diameter','length','reverse','clearance'].some(k=>e.parameters.cylinderTrace[k]!==ref[k])))invalidWrappedTrace();
  }
 }
 const axis=rotary&&input.machine?.rotaryA;
 if(axis&&selectedCAD.some(p=>p.rotaryAngle<axis.minAngle||p.rotaryAngle>axis.maxAngle))invalidRotaryProject();
 if(rotary&&selectedCAD.some(p=>p.restMachining||['trace','vcarve','photo','chamfer'].includes(p.operation)||
  p.areaMode==='dxf-profile'||p.drillHoles?.some(h=>h.kind==='dxf')||
  p.operation==='contours2d'&&!p.contourMultiLayer&&p.areaMode!=='cad-pocket'&&(p.contourHeight??'previous')==='previous'))
  invalidRotaryProject();
 // A standalone pick has no instance identity, including in a legacy
 // layout that has not yet been assigned assemblyIds.
 if(assembly&&selectedCAD.some(p=>isFlatDrill(p)||isVerticalProfile(p)||['photo','vcarve','trace'].includes(p.operation)||p.areaMode==='dxf-profile'||p.drillHoles?.some(h=>h.kind==='dxf')||
    p.operation==='chamfer'&&!scope&&(p.chamferSides?.length||p.profileLines?.length)))
  throw Error('Montagem do projeto inválida.');
 if(!scope){
  if(selectedCAD.some(p=>p.cadParallelFaces?.length||p.cadFaces?.length)&&!source?.step)throw Error('A seleção de faces exige o STEP original. Selecione novamente.');
  if(selectedCAD.some(p=>p.cadFaces?.some(id=>!isCADFaceAvailable(originalModel,id))))throw Error('A seleção de faces CAD não corresponde ao modelo incorporado.');
  if(selectedCAD.some(p=>p.cadPocket)&&!source?.step)throw Error('O fundo CAD exige o STEP original incorporado ao projeto.');
 }
 return {...projectWorkbench(input,rotary,assembly,operations),...(custom?{postProfile:getProfile(id)}:{}),...(rotary?{rotary}:{}),...(assembly?{assembly}:{}),postProcessor:getPostProcessor(input.postProcessor===undefined?'mach3':input.postProcessor).id,name:projectText(input.name??'Projeto CAM','Nome do projeto',120),modelName:projectText(input.modelName??'Modelo incorporado','Nome do modelo',255),originalModel,rotation,setup,draft,...(drafts.length?{drafts}:{}),operations,tools,fixtures:validateFixtures(input.fixtures),machine:migrateLegacyMachineHolder(input.machine,[...operations.map(entry=>entry.parameters),draft.parameters]),source,...(input.view===undefined?{}:{view:projectView(input.view)})};
}

function projectFaceReferences(state){
 // Facing starts at the stock top. Old depth/allowance fields cannot restore
 // a lower plane; only the explicit new multiple-pass option enables removal.
 for(const item of [state.draft,...(state.drafts??[]),...state.operations]){
  const p=item.parameters;if(p.operation!=='face')continue;
  if(!Object.hasOwn(p,'top')&&Object.hasOwn(state.setup,'top'))p.top=state.setup.top;
  // Restoring a draft applies the shared setup after its editable fields.
  // Retain explicit unfinished blanks rather than inventing a valid stock.
  if((item===state.draft||state.drafts?.includes(item))&&Number.isFinite(p.top)&&Number.isFinite(state.setup.top))p.top=state.setup.top;
  const normalized={...p,faceZ:0,allowance:0,faceZRef:'stock-top'};
  item.parameters=Object.fromEntries(Object.keys(normalized).sort().map(key=>[key,normalized[key]]));
 }
 return state;
}

// Each 9-double triangle occupies 72 bytes, exactly 96 ASCII base64 bytes.
// STEP and relief payloads are already encoded. Copies carry only a transform.
function projectSourcePayloadBytes({model,source}){
 return model.triangles.length*96+(source?.step?.data?.length??0)+
  (source?.reliefEditor?.original?.length??0)+(source?.reliefEditor?.field?.length??0);
}
// Preflight only when adding/replacing a source. Reserve 256 KiB for the
// project envelope, tool snapshots and ordinary operation parameters. Large
// selections are still subject to the exact UTF-8 check in serializeProject.
export function checkAssemblyBudget(a){
 const encoder=new TextEncoder(),length=value=>encoder.encode(JSON.stringify(value)).byteLength;
 const instances=a.instances.map(({id,sourceId,name,position,rotation})=>({id,sourceId,name,position,rotation}));
 let bytes=256*1024+length({size:a.size,selectedId:a.selectedId,instances});
 // Worst-case validated face ID and indices, including a separator. Avoid
 // building a multi-megabyte JSON copy of the triangle-to-face index.
 const rangeBytes=length({id:'occt:0000000000000000',first:projectMaxTriangles-1,last:projectMaxTriangles-1})+1;
 for(const item of a.sources){
  const {id,name,model,source}=item;
  const {key,name:fileName,lastModified,size,fingerprint,format,objUnit,step,relief,reliefEditor,solidcraft,solidcraftOrigin}=source??{};
  const metadata=source?{key,name:fileName,lastModified,size,fingerprint,format,objUnit,relief,solidcraft,solidcraftOrigin,
   step:step&&{...step,data:''},reliefEditor:reliefEditor&&{...reliefEditor,original:'',field:''}}:null;
  bytes+=projectSourcePayloadBytes(item)+rangeBytes*(model.cadFaceRanges?.length??0);
  bytes+=length({id,name,source:metadata,model:{encoding:'triangles-f64le-base64',triangleCount:model.triangles.length,
   size:model.size,data:'',cadFaceRanges:[],cadTessellationToleranceMM:model.cadTessellationToleranceMM}})+1;
  if(bytes>PROJECT_MAX_BYTES)throw Error('Projeto maior que 64 MB.');
 }
 return a;
}

// The first source is the project's existing model, including its CAD/relief
// metadata. Instances refer to sources by ID and never carry their own mesh.
function projectAssembly(input,state,writing,encodeMesh){
 const invalid=()=>{throw Error('Montagem do projeto inválida.');};
 if(!input||!Array.isArray(input.sources)||!input.sources.length||input.sources.length>256||
    !Array.isArray(input.instances)||!input.instances.length||input.instances.length>256||
    state.originalModel.dxf)invalid();
 if(writing){
  validateAssembly(input);
  // Reject oversized batches before allocating a base64 copy of every mesh.
  let bytes=0;
  for(const item of input.sources){
   bytes+=projectSourcePayloadBytes(item);
   if(bytes>PROJECT_MAX_BYTES)throw Error('Projeto maior que 64 MB.');
  }
 }
 const instances=input.instances.map(item=>{
  const {id,sourceId,name,position,rotation}=projectObject(item,'Montagem do projeto');
  return {id,sourceId,name,position,rotation};
 });
 const sources=input.sources.map((item,index)=>{
  const {id,name,model,source}=projectObject(item,'Montagem do projeto');
  if(!index){
   if(writing){
    if(model!==state.originalModel||(source??null)!==(state.source??null))invalid();
    return {id,name};
   }
   if(Object.hasOwn(item,'model')||Object.hasOwn(item,'source'))invalid();
   return {id,name,model:state.originalModel,source:state.source};
  }
  if(model?.dxf||source?.vectorEditor!==undefined)invalid();
  const geometry=writing?encodeMesh(model):projectDecodeModel(model);
  const metadata=projectSourceMetadata(source);
  projectCheckModelSource(geometry,metadata);
  return {id,name,model:geometry,source:metadata};
 });
 const assembly={size:input.size,sources,instances,selectedId:input.selectedId};
 // Preserve the last single-part settings without applying those margins
 // to a fixed stock or silently adding them to its dimensions on reopen.
 if(input.margins!==undefined){
  const m=input.margins;
  if(!Array.isArray(m)||m.length!==4||Array.from(m).some(v=>!Number.isFinite(v)||v<0||v>10000))invalid();
  assembly.margins=m.slice();
 }
 return writing?assembly:validateAssembly(assembly);
}

// A multiple-configuration file wraps complete, independently versioned jobs.
// Older readers must refuse it instead of saving just the active configuration.
const projectConfigurationsVersion=34,projectPackedVersion=35,projectLinkedVersion=36,projectMachiningVersion=37;
// v48 wraps the existing container. Old readers must fail before they can
// drop an operation, even when the active setup is entirely native.
const projectExternalVersion=48;
const projectDeferredStates=new WeakMap();
export function loadConfigurationState(state,{externalTransfer=false}={}){
 const deferred=projectDeferredStates.get(state);
 if(externalTransfer)checkTransferredPost(deferred?.data??state);
 return deferred?deferred.load():state;
}
export function isDeferredConfiguration(state){return projectDeferredStates.has(state);}
export const PROJECT_MAX_CONFIGURATIONS=32;

// Storage accepts the full set even after the user switches posts. Selecting a
// new offset and writing NC must separately respect the active controller.
const projectBaseOffsets=Object.freeze(['G54','G55','G56','G57','G58','G59']);
const projectAllOffsets=Object.freeze([...projectBaseOffsets,'G59.1','G59.2','G59.3']);
export function isProjectWorkOffset(value){return projectAllOffsets.includes(value);}
export function setupWorkOffsets(postProcessor){
 const post=getPostProcessor(postProcessor);
 if(post.custom)return post.profile.offsets.split(/\s+/);
 return post.extendedOffsets===true?projectAllOffsets:projectBaseOffsets;
}
// Old readers must never interpret a G55…G59.3 job as G54 or lose stock history.
function projectMachiningFields({workOffset,stockFrom}){
 return {...(workOffset&&workOffset!=='G54'?{workOffset}:{}),...(stockFrom?{stockFrom}:{})};
}
function projectCheckMachining(entries){
 const previous=new Set();
 let used=false;
 for(const row of entries){
  const {workOffset,stockFrom}=row;
  if(workOffset!==undefined&&!isProjectWorkOffset(workOffset)||
     stockFrom!==undefined&&!previous.has(stockFrom))throw invalidConfigurationAsset();
  const state=projectDeferredStates.get(row.state)?.data??row.state;
  if(!state.rotary&&state.workbench!=='continuous'&&!hasRotaryFinish(state)&&!hasCylinderTrace(state))previous.add(row.id);
  if(workOffset!==undefined&&workOffset!=='G54'||stockFrom!==undefined){
   if(!previous.has(row.id))throw invalidConfigurationAsset();
   used=true;
  }
 }
 return used;
}
function projectConfigurationVersionValid(state){
 if(state.version===projectCoolantVersion){
  const base=state.coolantBaseVersion;
  if(!Number.isInteger(base)||base<PROJECT_VERSION||base>=projectCoolantVersion)return false;
  state={...state,version:base};
 }
 if(state.version===projectContourVersion){
  const base=state.contourBaseVersion;
  if(!Number.isInteger(base)||base<PROJECT_VERSION||base>=projectContourVersion)return false;
  state={...state,version:base};
 }
 if(state.version===projectWallVersion){
  const base=state.wallBaseVersion;
  if(!Number.isInteger(base)||base<PROJECT_VERSION||base>=projectWallVersion)return false;
  state={...state,version:base};
 }
 if(state.version!==projectOriginVersion)return state.version<projectConfigurationsVersion||hasLeadVersion(state.version);
 const base=state.originBaseVersion;
 if(!Number.isInteger(base)||base<PROJECT_VERSION||base>=projectConfigurationsVersion&&!hasLeadVersion(base))return false;
 checkedOriginReference(state.setup??{});
 return true;
}
function projectConfigurationList(input){
 const {activeConfigurationId,configurations}=input;
 const invalid=()=>Error('Configurações do projeto inválidas. Confira os nomes, os identificadores e a configuração ativa.');
 if(!Array.isArray(configurations)||!configurations.length)throw invalid();
 if(configurations.length>PROJECT_MAX_CONFIGURATIONS)throw Error('O projeto aceita até 32 configurações.');
 const ids=new Set();
 for(const entry of configurations){
  const {id,name,state}=entry??{};
  if(typeof id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)||ids.has(id.toLowerCase())||
     typeof name!=='string'||!name.trim()||name.length>120||/[\u0000-\u001f\u007f]/.test(name)||
     !state||typeof state!=='object'||Array.isArray(state)||state.configurations!==undefined||state.activeConfigurationId!==undefined||
     state.configurationAssets!==undefined||Object.hasOwn(state,'externalOperation')||
     state.version!==undefined&&!projectConfigurationVersionValid(state))throw invalid();
  ids.add(id.toLowerCase());
 }
 if(!configurations.some(entry=>entry.id===activeConfigurationId))throw invalid();
 return configurations;
}

function invalidConfigurationAsset(){
 return Error('Geometria compartilhada inválida no projeto.');
}

// Share only immutable file payloads. Transforms, CAD links, placement,
// fixture data, operation IDs and edit state remain local to each setup.
function projectConfigurationAssets(state,visit){
 function geometry(part){
  if(!part||typeof part!=='object')throw invalidConfigurationAsset();
  if(part.model!==null)part.model=visit('model',part.model);
  if(part.source)for(const key of ['step','reliefEditor','vectorEditor']){
   if(Object.hasOwn(part.source,key))part.source[key]=visit(key,part.source[key]);
  }
 }
 if((state.model===null)!==Object.hasOwn(state,'drawing'))throw invalidConfigurationAsset();
 if(state.model===null)state.drawing=visit('drawing',state.drawing);
 geometry(state);
 if(state.assembly){
  const {sources}=state.assembly;
  if(!Array.isArray(sources)||sources.length>256)throw invalidConfigurationAsset();
  // The assembly's first source already points at the main geometry.
  for(let i=1;i<sources.length;i++)geometry(sources[i]);
 }
}

// Independent blocks let autosave reuse an unopened model without inflating
// it. Small or incompressible payloads retain the v34 representation.
const projectPackThreshold=4096;
const projectAssetInfo=new WeakMap(),projectMeshFiles=new WeakMap(),projectMeshReaders=new WeakMap();
const projectSharedDrawings=new WeakMap(),projectSharedSteps=new WeakMap();
const projectByteLength=text=>new TextEncoder().encode(text).byteLength;
const projectMemoryError=()=>Error('As configurações excedem o limite de memória do projeto. Divida o trabalho em arquivos menores.');
const projectPackedError=()=>Error('Dados compactados do projeto inválidos.');
function projectCompressedBlock(text){
 if(text.length<projectPackThreshold)return null;
 const packed=compressProjectText(text);
 return packed.data.length+160<packed.bytes?packed:null;
}
function projectPackedChecksum({codec,bytes,crc32,data}){
 return projectTextChecksum(codec+'|'+bytes+'|'+crc32+'|'+data);
}
function projectPackAsset(kind,value){
 const text=JSON.stringify(value);
 if(text.length>PROJECT_MAX_BYTES)throw Error('Projeto maior que 64 MB.');
 const packed=projectCompressedBlock(text);
 const asset=packed?{kind,packed,checksum:projectPackedChecksum(packed)}:{kind,value};
 projectAssetInfo.set(asset,{bytes:packed?.bytes??projectByteLength(text)});
 return asset;
}
function projectInspectAsset(asset,allowPacked){
 if(!asset||typeof asset!=='object'||Array.isArray(asset))throw invalidConfigurationAsset();
 let bytes;
 if(Object.hasOwn(asset,'packed')){
  const p=asset.packed;
  if(!allowPacked||Object.keys(asset).length!==3||Object.hasOwn(asset,'value')||!p||Object.keys(p).length!==4||p.codec!==PROJECT_COMPRESSION_CODEC||
    !Number.isSafeInteger(p.bytes)||p.bytes<1||p.bytes>PROJECT_MAX_BYTES||
    !Number.isInteger(p.crc32)||p.crc32<0||p.crc32>0xffffffff||typeof p.data!=='string'||!p.data.length||
    p.data.length>=p.bytes||projectPackedChecksum(p)!==asset.checksum)throw projectPackedError();
  bytes=p.bytes;
 }else{
  if(Object.keys(asset).length!==2||!asset.value||Array.isArray(asset.value)||typeof asset.value!=='object')throw invalidConfigurationAsset();
  bytes=projectByteLength(JSON.stringify(asset.value));
 }
 projectAssetInfo.set(asset,{bytes,legacy:!allowPacked});
}
function projectUpgradeAsset(asset){
 const info=projectAssetInfo.get(asset);
 if(!info.legacy||info.bytes<projectPackThreshold)return asset;
 // A previously saved v34 job can migrate even if it has never been
 // activated. Convert its encoded payload, not the full live CAM model.
 return info.upgrade??=projectPackAsset(asset.kind,asset.value);
}
function projectAssetValue(asset){
 if(!asset.packed)return asset.value;
 try{return JSON.parse(decompressProjectText(asset.packed,PROJECT_MAX_BYTES));}
 catch{throw projectPackedError();}
}

// Cache by immutable coordinate table, never by filename, dimensions, a
// checksum alone or the mutable object which also holds the placement.
function projectRememberMesh(model,asset){
 const {triangles,size,cadFaceRanges:faces,cadTessellationToleranceMM:tolerance}=model;
 if(!Object.isFrozen(triangles)||faces&&!Object.isFrozen(faces))return;
 if(!triangles.every(t=>Object.isFrozen(t))||faces&&!faces.every(f=>Object.isFrozen(f)))return;
 projectMeshFiles.set(triangles,{size:size.slice(),faces,tolerance,asset});
}
function projectMeshAsset(model){
 if(!model)throw invalidConfigurationAsset();
 const cached=projectMeshFiles.get(model.triangles);
 if(cached&&cached.faces===model.cadFaceRanges&&cached.tolerance===model.cadTessellationToleranceMM&&
    Array.isArray(model.size)&&model.size.length===3&&cached.size.every((n,i)=>n===model.size[i]))return cached.asset;
 const asset=projectPackAsset('model',projectEncodeModel(model));
 projectRememberMesh(model,asset);
 return asset;
}
function projectReadSharedMesh(asset){
 let shared=projectMeshReaders.get(asset);
 if(!shared){
  shared=shareConfigurationModel(projectDecodeModel(projectAssetValue(asset)));
  projectRememberMesh(shared,asset);
  projectMeshReaders.set(asset,shared);
 }
 return shareConfigurationModel(shared);
}

// Copy only the containers holding references. Reading a job unwraps version
// tags and replaces indices; the lazy original must survive a cancelled load.
function projectRefCopy(state,name){
 const part=row=>({...row,...(row.source?{source:{...row.source}}:{})});
 const data={...part(state),name};
 if(data.assembly)data.assembly={...data.assembly,sources:data.assembly.sources.map(part)};
 return data;
}
function projectAssetBudget(limit=2*PROJECT_MAX_BYTES){
 let expanded=0;
 const counted=new Set();
 return (metadata,refs)=>{
  let job=metadata;
  expanded+=metadata;
  for(const asset of refs){
   const bytes=projectAssetInfo.get(asset).bytes;
   job+=bytes;
   // Each compressed mesh is decoded only once, including eager reads.
   // Other assets can be expanded per use, so charge each reference.
   if(asset.kind==='model'&&asset.packed){
    if(counted.has(asset))continue;
    counted.add(asset);
   }
   expanded+=bytes;
  }
  if(job>PROJECT_MAX_BYTES)throw Error('Projeto maior que 64 MB.');
  if(expanded>limit)throw projectMemoryError();
 };
}
// Compare the deduplicated asset indices, not file names or triangle counts.
// Reject split revisions even for inactive jobs, without unpacking large CAD
// bodies. An explicit group is the only authority to fan out an update.
function projectCADGroups(){
 const groups=new Map();
 function read(links,data){
  if(links===undefined)return {};
  if(!Array.isArray(links)||!links.length||links.length>256)throw invalidConfigurationAsset();
  const parts=new Map(configurationCADSources(data).map(p=>[p.source.key,p]));
  const used=new Set();
  const cadLinks=links.map(row=>{
   const {key,group}=row??{},part=parts.get(key);
   if(!part||typeof key!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(key)||typeof group!=='string'||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(group)||used.has(group))throw invalidConfigurationAsset();
   parts.delete(key);used.add(group);
   const {source,model}=part;
   const identity=JSON.stringify([model,key,source.format,source.step,source.fingerprint,source.solidcraft,source.name,source.size]);
   const prior=groups.get(group);
   if(prior&&prior.identity!==identity)throw invalidConfigurationAsset();
   groups.set(group,{identity,count:(prior?.count??0)+1});
   return {key,group};
  });
  return {cadLinks};
 }
 function check(){
  for(const entry of groups.values())if(entry.count<2)throw invalidConfigurationAsset();
  return groups.size>0;
 }
 return {read,check};
}
function projectWriteConfigurations(input){
 const entries=projectConfigurationList(input),name=projectText(input.name??'Projeto CAM','Nome do projeto',120);
 const assets=[],index=new Map(),seen=new Map(),charge=projectAssetBudget();
 const groups=projectCADGroups();
 let compact=false,stored=0;
 const configurations=entries.map(({id,name:label,state,cadLinks,...fields})=>{
  const pending=projectDeferredStates.get(state);
  if(!pending&&!state.originalModel)throw invalidConfigurationAsset();
  const data=pending?projectRefCopy(pending.data,name):projectFileData({...state,name},projectMeshAsset);
  const refs=[];
  projectConfigurationAssets(data,(kind,value)=>{
   const asset=pending||kind==='model'?projectUpgradeAsset(value):projectPackAsset(kind,value);
   let ref=seen.get(asset);
   if(ref===undefined){
    // Compare exact payloads; distinct geometries with a CRC collision
    // must never be combined. Reindex after removals and reordering.
    const key=asset.packed?kind+'|'+asset.packed.bytes+'|'+asset.packed.data:JSON.stringify(asset);
    ref=index.get(key);
    if(ref===undefined){
     ref=assets.length;index.set(key,ref);assets.push(asset);
     compact||=!!asset.packed;
     stored+=asset.packed?.data.length??projectAssetInfo.get(asset).bytes;
    }
    seen.set(asset,ref);
   }
   refs.push(assets[ref]);
   return ref;
  });
  const text=JSON.stringify(data),packedState=projectCompressedBlock(text);
  const bytes=packedState?.bytes??projectByteLength(text);
  charge(bytes,refs);
  stored+=packedState?.data.length??bytes;
  if(stored>PROJECT_MAX_BYTES)throw Error('Projeto maior que 64 MB.');
  compact||=!!packedState;
  return {id,name:label.trim(),...projectMachiningFields(fields),...externalRow(fields,data),...groups.read(cadLinks,data),state:packedState?{packedState}:data};
 });
 const linked=groups.check();
 projectCheckMachining(entries);
 const version=configurations.some(c=>c.workOffset||c.stockFrom)?projectMachiningVersion:linked?projectLinkedVersion:compact?projectPackedVersion:projectConfigurationsVersion;
 const envelope=configurations.some(row=>row.externalOperation)?{version:projectExternalVersion,configurationVersion:version}:{version};
 return {format:PROJECT_FORMAT,...envelope,name,
  activeConfigurationId:input.activeConfigurationId,configurations,configurationAssets:assets};
}
function projectHydrateConfiguration(data,shared){
 const job=projectRefCopy(data,data.name);
 let drawingModel;
 projectConfigurationAssets(job,(kind,asset)=>{
  if(shared&&kind==='drawing'){
   let original=projectSharedDrawings.get(asset);
   if(!original){
    original=shareConfigurationModel(dxfStockModel(validateDXFDrawing(projectAssetValue(asset))));
    projectSharedDrawings.set(asset,original);
   }
   drawingModel=shareConfigurationModel(original);
   return drawingModel.dxf;
  }
  if(shared&&kind==='step'){
   // The source string is immutable. projectSourceMetadata validates it
   // against each part and allocates an independent placement vector.
   if(!projectSharedSteps.has(asset))projectSharedSteps.set(asset,projectAssetValue(asset));
   return projectSharedSteps.get(asset);
  }
  if(kind==='model'&&(shared||asset.packed)){
   // projectDecodeModel accepts only internal references marked by this
   // reader. A JSON object alone cannot bypass its geometry checks.
   projectMeshReaders.set(asset,projectMeshReaders.get(asset)??null);
   return asset;
  }
  return projectAssetValue(asset);
 });
 return projectReadData(job,drawingModel);
}
function projectDeferredConfiguration(data){
 if(!Array.isArray(data.operations)||data.operations.length>projectMaxOperations||!data.draft)throw invalidConfigurationAsset();
 // Only this summary is needed by the tree and unsaved-work guard. The raw
 // job is private and may be consumed only by the normal validated reader.
 const {pending,editingDirty,rotationPending}=data.draft;
 const state={...(data.rotary?{rotary:true}:{}),...(data.workbench?{workbench:data.workbench}:{}),canLinkCAD:configurationCADSources(data).length>0,draft:{pending,editingDirty,rotationPending},operations:data.operations.map(()=>({}))};
 if(data.drafts!==undefined){
  if(!Array.isArray(data.drafts)||data.drafts.length>projectMaxOperations)throw invalidConfigurationAsset();
  state.drafts=data.drafts.map(({editingId})=>({editingId,editingDirty:editingId!=null}));
 }
 projectDeferredStates.set(state,{data,load:()=>projectHydrateConfiguration(data,true)});
 return state;
}
// The manual reader registers custom post revisions. Untrusted validation
// must never populate that registry, including via a compressed setup.
function checkTransferredPost(data){
 if(data?.postProfile!==undefined||data?.postProcessor?.startsWith('custom-'))
  throw Object.assign(Error('Export custom posts locally.'),{code:'NC_ACCESS_DENIED'});
}
function projectReadConfigurations(input,lazy,transferBytes,external=false,withDrafts=false){
 const {activeConfigurationId,configurationAssets:assets}=input;
 const machining=input.version===projectMachiningVersion,linked=input.version===projectLinkedVersion,packed=machining||linked||input.version===projectPackedVersion,groups=projectCADGroups();
 const entries=projectConfigurationList(input),name=projectText(input.name??'Projeto CAM','Nome do projeto',120);
 if(external!==entries.some(row=>Object.hasOwn(row,'externalOperation')))throw invalidConfigurationAsset();
 if(external){
  // An unknown extension to the container may carry additional obligations.
  // Never rewrite it as an understood set of dependencies.
  const allowed=['format','version','configurationVersion','name','units','activeConfigurationId','configurations','configurationAssets'];
  const fields=['id','name','state','workOffset','stockFrom','cadLinks','externalOperation'];
  if(Object.keys(input).some(k=>!allowed.includes(k))||entries.some(row=>Object.keys(row).some(k=>!fields.includes(k))))
   throw invalidConfigurationAsset();
 }
 if(!Array.isArray(assets)||!assets.length||assets.length>entries.length*512)throw invalidConfigurationAsset();
 for(const asset of assets)projectInspectAsset(asset,packed);
 // External documents have a single 64 MiB budget, including the envelope.
 // Reserve every restored block before decoding even the first inactive setup.
 // Count shared assets once on disk and charge repeated expansion separately.
 const transfer=transferBytes!==undefined;
 if(transfer){
  let restored=transferBytes;
  for(const asset of assets)if(asset.packed)
   restored+=asset.packed.bytes+JSON.stringify({kind:asset.kind,value:null}).length-4-JSON.stringify(asset).length;
  for(const {state} of entries)if(Object.hasOwn(state,'packedState')){
   const block=state.packedState;
   if(!Number.isSafeInteger(block?.bytes)||block.bytes<1||Object.keys(block).length!==4)throw projectPackedError();
   restored+=block.bytes-JSON.stringify(state).length;
  }
  if(restored>PROJECT_MAX_BYTES)throw projectMemoryError();
 }
 let metadataRemaining=transfer?PROJECT_MAX_BYTES:2*PROJECT_MAX_BYTES;
 const used=new Set(),charge=projectAssetBudget(metadataRemaining);
 const jobs=entries.map(({id,name:label,state,cadLinks,...fields})=>{
  let bytes;
  if(Object.hasOwn(state,'packedState')){
   if(!packed||Object.keys(state).length!==1)throw projectPackedError();
   const block=state.packedState;
   try{state=JSON.parse(decompressProjectText(block,Math.min(metadataRemaining,PROJECT_MAX_BYTES)));}catch{throw projectPackedError();}
   bytes=block.bytes;
  }else bytes=projectByteLength(JSON.stringify(state));
  metadataRemaining-=bytes;
  if(transfer)checkTransferredPost(state);
  if(!state||Object.hasOwn(state,'externalOperation')||state.format!==PROJECT_FORMAT||projectHasConfigurations(state)||!Number.isInteger(state.version)||
     state.version<1||state.version!==undefined&&!projectConfigurationVersionValid(state))throw invalidConfigurationAsset();
  const refs=[],links=groups.read(cadLinks,state);
  projectConfigurationAssets(state,(kind,ref)=>{
   if(!Number.isInteger(ref)||ref<0||ref>=assets.length||assets[ref].kind!==kind)throw invalidConfigurationAsset();
   used.add(ref);refs.push(assets[ref]);
   return assets[ref];
  });
  charge(bytes,refs);
  return {id,name:label.trim(),workOffset:fields.workOffset,stockFrom:fields.stockFrom,...externalRow(fields,state),...links,data:{...state,name}};
 });
 if(withDrafts!==jobs.some(job=>!!job.data.drafts?.length))throw invalidConfigurationAsset();
 const hasLinks=groups.check();
 if(used.size!==assets.length||!machining&&hasLinks!==linked||
    projectCheckMachining(jobs.map(({data,...row})=>({...row,state:data})))!==machining)throw invalidConfigurationAsset();
 const configurations=jobs.map(({data,workOffset,stockFrom,...entry})=>({...entry,...projectMachiningFields({workOffset,stockFrom}),state:lazy&&entry.id!==activeConfigurationId?
  projectDeferredConfiguration(data):projectHydrateConfiguration(data,lazy)}));
 const active=configurations.find(entry=>entry.id===activeConfigurationId);
 return {...active.state,name,activeConfigurationId,configurations};
}

function projectHasConfigurations(input){
 return input.configurations!==undefined||input.activeConfigurationId!==undefined||input.configurationAssets!==undefined;
}

// Projects deliberately contain editable parameters, not cached toolpaths. Every
// operation must be recalculated after opening, using the embedded geometry.
function projectFileData(input,encodeMesh=projectEncodeModel){
 const drawing=input.originalModel.dxf&&validateDXFDrawing(input.originalModel.dxf);
 const targeted=input.assembly&&[input.draft,...(input.drafts??[]),...(Array.isArray(input.operations)?input.operations:[])].some(
  item=>Object.hasOwn(item?.parameters??item?.result?.p??{},'assemblyIds'));
 const layoutVersion=input.assembly==null?0:targeted?projectAssemblyMachiningVersion:projectAssemblyVersion;
 const state=projectFaceReferences(projectState(input,input.originalModel,layoutVersion,true,encodeMesh));
 const encoded=drawing?null:encodeMesh(input.originalModel);
 const {originalModel,assembly,...metadata}=state;
 const operations=[state.draft,...state.operations];
 const layered=operations.some(({parameters})=>parameters.contourMultiLayer||projectPocketOperations.has(parameters.operation)&&parameters.areaMode==='dxf-profile');
 const hasTrace=operations.some(item=>item.parameters.operation==='trace')||state.tools.some(tool=>tool.tool==='vbit'||isUndercutTool(tool));
 const hasPhoto=operations.some(item=>item.parameters.operation==='photo');
 const hasVCarve=operations.some(item=>item.parameters.operation==='vcarve');
 const version=operations.some(item=>item.parameters.photo?.finish)?projectPhotoFinishVersion:state.source?.vectorEditor?projectVectorEditorVersion:state.source?.reliefEditor?projectEditorVersion:drawing?.vectorPaths?projectVectorVersion:hasVCarve?projectVCarveVersion:hasPhoto?projectPhotoVersion:state.source?.format==='image'?projectImageVersion:operations.some(item=>item.parameters.operation==='scallop')?projectScallopVersion:operations.some(item=>item.parameters.operation==='zContour')?projectZContourVersion:hasTrace?projectTraceVersion:operations.some(item=>item.parameters.cadFaces?.length)?projectCADFaceVersion:operations.some(item=>item.parameters.areaMode==='cad-pocket')?projectCADPocketVersion:operations.some(item=>['drill','bore','thread','screwSeat','tap'].includes(item.parameters.operation))||state.tools.some(tool=>['drill','threadMill','tap'].includes(tool.tool))?projectDrillingVersion:layered?projectLayeredPocketVersion:drawing?projectDXFVersion:operations.some(item=>item.parameters.operation==='profile2d'&&(item.parameters.profileOffsetEnabled||item.parameters.profileOffset!==undefined||['faces','cavity','cad-profile'].includes(item.parameters.areaMode)))?projectClosedProfileVersion:state.source?.step?projectSTEPVersion:state.fixtures.length?projectFixturesVersion:PROJECT_VERSION;
 // An older reader must never silently regenerate a different cutting strategy.
 const controlledVersion=projectStrategyWrapper(operations);
 const fileVersion=controlledVersion?{version:controlledVersion,baseVersion:version}:{version};
 const protection=hasRotaryFinish(state)?{version:hasRotaryRegions(state)?projectRotaryRegionsVersion:hasRotaryStock(state)?projectRotaryStockVersion:projectRotaryFinishVersion,modelVersion:fileVersion.version}:hasCylinderTrace(state)?{version:projectCylinderTraceVersion,modelVersion:fileVersion.version}:assembly?{version:layoutVersion,modelVersion:fileVersion.version,assembly}
  :state.rotary?{version:state.machine.rotaryA?projectRotaryMachineVersion:projectRotaryVersion,modelVersion:fileVersion.version}:{};
 if(operations.some(e=>e.parameters.rotarySides)){
  protection.rotaryVersion=protection.version;
  protection.version=projectRotarySidesVersion;
 }
 if(operations.some(usesJointVersion)){
  protection.operationVersion=protection.version??fileVersion.version;
  protection.version=projectJointVersion;
 }
 const leadVersion=projectLeadWrapper(state);
 if(leadVersion===projectVectorPocketVersion){
  if(!drawing)throw Error('Seleção DXF inválida.');
  const model=dxfStockModel(drawing);
  for(const {parameters} of operations)if(parameters.dxfPocketIslands)validatePocketGroups(parameters,model);
  protection.protectedVectorPicks=protectedVectorPicks(operations);
 }
 if(leadVersion){
  protection.leadBaseVersion=protection.version??fileVersion.version;
  protection.version=leadVersion;
 }
 if(state.setup.originGeometry){
  protection.originBaseVersion=protection.version??fileVersion.version;
  protection.version=projectOriginVersion;
 }
 if(usesWallFinish(state)){
  protection.wallBaseVersion=protection.version??fileVersion.version;
  protection.version=projectWallVersion;
 }
 if(usesContourDirection(state)){
  protection.contourBaseVersion=protection.version??fileVersion.version;
  protection.version=projectContourVersion;
 }
 if(usesOperationCoolant(state)){
  protection.coolantBaseVersion=protection.version??fileVersion.version;
  protection.version=projectCoolantVersion;
 }
 return {format:PROJECT_FORMAT,...fileVersion,...protection,...metadata,model:encoded,...(drawing?{drawing}:{})};
}
// Legacy readers must reject assisted files instead of silently opening
// them for unrestricted manual output. Never serialize a review or a grant.
const assistedFormat='oficina-cam-assisted-v2';
function projectEnvelope(input,encodeMesh=projectEncodeModel){
 if(Object.hasOwn(input,'externalOperation')||Object.hasOwn(input,'configurationVersion'))throw invalidConfigurationAsset();
 const envelope=projectHasConfigurations(input)?projectWriteConfigurations(input):projectFileData(input,encodeMesh);
 // Only the document owns the units. Embedded setups always contain metric
 // values and cannot override the destination when imported separately.
 if(input.assisted||input.configurations?.some(row=>row.state.assisted))envelope.format=assistedFormat;
 if(input.units!==undefined)envelope.units=projectUnitSettings(input.units);
 return wrapOperationDrafts(envelope,input);
}

// A single setup has an uncompressed mesh per source. Count its exact ASCII
// payload separately, without allocating Base64 copies just to check a change.
export function checkModelProjectSize(input){
 let bytes=0;
 const envelope=projectEnvelope(input,model=>{
  const triangleCount=model.triangles.length;
  bytes+=96*triangleCount;
  return {encoding:'triangles-f64le-base64',triangleCount,size:model.size,data:'',...projectCADFaceMetadata(model,triangleCount)};
 });
 if(!projectTextFits(JSON.stringify(envelope),PROJECT_MAX_BYTES-bytes))throw Error('Projeto maior que 64 MB.');
}

export function serializeProject(input){
 const raw=JSON.stringify(projectEnvelope(input));
 if(!projectTextFits(raw,PROJECT_MAX_BYTES))throw Error('Projeto maior que 64 MB.');return raw;
}
export function parseProject(raw,{lazyConfigurations=false,externalTransfer=false}={}){
 const bytes=typeof raw==='string'&&raw.length<=PROJECT_MAX_BYTES?projectByteLength(raw):Infinity;
 if(bytes>PROJECT_MAX_BYTES)throw Error('Projeto inválido ou maior que 64 MB.');
 let data;try{data=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw Error('Arquivo de projeto não é um JSON válido.');}
 projectObject(data,'Arquivo de projeto');
 if(externalTransfer)checkTransferredPost(data);
 const withDrafts=unwrapOperationDrafts(data,externalTransfer);
 if(data.drafts!==undefined&&(!Array.isArray(data.drafts)||projectHasConfigurations(data)))throw invalidConfigurationAsset();
 const units=data.units===undefined?{}:{units:projectUnitSettings(data.units)};
 if(data.format===assistedFormat){data.format=PROJECT_FORMAT;units.assisted=true;}
 const external=data.version===projectExternalVersion;
 if(Object.hasOwn(data,'externalOperation')||external!==Object.hasOwn(data,'configurationVersion'))throw invalidConfigurationAsset();
 if(external)data.version=data.configurationVersion;
 if(data.format===PROJECT_FORMAT&&[projectConfigurationsVersion,projectPackedVersion,projectLinkedVersion,projectMachiningVersion].includes(data.version))return {...projectReadConfigurations(data,lazyConfigurations,externalTransfer?bytes:undefined,external,withDrafts),...units};
 if(external)throw invalidConfigurationAsset();
 if(withDrafts!==!!data.drafts?.length)throw invalidConfigurationAsset();
 if(projectHasConfigurations(data))throw Error('Formato ou versão de projeto não reconhecido.');
 return {...projectReadData(data),...units};
}
function projectReadData(data,drawingModel){
 const coolant=data.version===projectCoolantVersion;
 if(coolant!==usesOperationCoolant(data)||coolant!==Object.hasOwn(data,'coolantBaseVersion')||
    coolant&&(!Number.isInteger(data.coolantBaseVersion)||data.coolantBaseVersion<PROJECT_VERSION||data.coolantBaseVersion>=projectCoolantVersion))
  throw Error('Formato ou versão de projeto não reconhecido.');
 if(coolant){
  data.version=data.coolantBaseVersion;
  delete data.coolantBaseVersion;
 }
 const contour=data.version===projectContourVersion;
 if(contour!==usesContourDirection(data)||contour!==Object.hasOwn(data,'contourBaseVersion')||
    contour&&(!Number.isInteger(data.contourBaseVersion)||data.contourBaseVersion<PROJECT_VERSION||data.contourBaseVersion>=projectContourVersion))
  throw Error('Formato ou versão de projeto não reconhecido.');
 if(contour){
  data.version=data.contourBaseVersion;
  delete data.contourBaseVersion;
 }
 const walls=data.version===projectWallVersion;
 if(walls!==usesWallFinish(data)||walls!==Object.hasOwn(data,'wallBaseVersion')||
    walls&&(!Number.isInteger(data.wallBaseVersion)||data.wallBaseVersion<PROJECT_VERSION||data.wallBaseVersion>=projectWallVersion))
  throw Error('Formato ou versão de projeto não reconhecido.');
 if(walls){
  data.version=data.wallBaseVersion;
  delete data.wallBaseVersion;
 }
 const hasOrigin=data.version===projectOriginVersion;
 if(hasOrigin!==Object.hasOwn(data.setup??{},'originGeometry')||hasOrigin!==Object.hasOwn(data,'originBaseVersion'))
  throw Error(originReviewMessage);
 if(hasOrigin){
  if(!Number.isInteger(data.originBaseVersion)||data.originBaseVersion<PROJECT_VERSION||data.originBaseVersion>=projectOriginVersion)
   throw Error(originReviewMessage);
  data.version=data.originBaseVersion;
  delete data.originBaseVersion;
 }
 const wrappedLeads=hasLeadVersion(data.version),leadVersion=projectLeadWrapper(data);
 if(leadVersion===projectAssemblyChamferVersion&&data.version!==leadVersion)throw Error('Montagem do projeto inválida.');
 if((wrappedLeads?data.version:undefined)!==leadVersion||
    wrappedLeads&&(!Number.isInteger(data.leadBaseVersion)||data.leadBaseVersion<PROJECT_VERSION||data.leadBaseVersion>projectJointVersion)||
    !wrappedLeads&&Object.hasOwn(data,'leadBaseVersion'))throw Error('Formato ou versão de projeto não reconhecido.');
 if(wrappedLeads){data.version=data.leadBaseVersion;delete data.leadBaseVersion;}
 const wrappedJoint=data.version===projectJointVersion;
 if(wrappedJoint!==!!(usesJointVersion(data.draft)||Array.isArray(data.operations)&&data.operations.some(usesJointVersion))||
    wrappedJoint&&(!Number.isInteger(data.operationVersion)||data.operationVersion<PROJECT_VERSION||data.operationVersion>=projectJointVersion)||
    !wrappedJoint&&Object.hasOwn(data,'operationVersion'))throw Error('Formato ou versão de projeto não reconhecido.');
 if(wrappedJoint){data.version=data.operationVersion;delete data.operationVersion;}
 const protectedEnds=data.version===projectRotarySidesVersion;
 const declaresSides=e=>Object.hasOwn(e?.parameters??{},'rotarySides');
 if(protectedEnds!==!!(declaresSides(data.draft)||Array.isArray(data.operations)&&data.operations.some(declaresSides)))invalidRotaryProject();
 if(protectedEnds){
  if(!Number.isInteger(data.rotaryVersion)||data.rotaryVersion<projectRotaryVersion||data.rotaryVersion>projectRotaryRegionsVersion)invalidRotaryProject();
  data.version=data.rotaryVersion;delete data.rotaryVersion;
 }else if(Object.hasOwn(data,'rotaryVersion'))invalidRotaryProject();
 // A prior release must never open an X/A cut as an ordinary XY trace.
 const regional=data.version===projectRotaryRegionsVersion;
 if(regional!==hasRotaryRegions(data))invalidRotaryRegions();
 const stockVersion=data.version===projectRotaryStockVersion;
 if(!regional&&stockVersion!==hasRotaryStock(data))invalidRotaryFinish();
 const finish=regional||stockVersion||data.version===projectRotaryFinishVersion;
 if(finish!==hasRotaryFinish(data))invalidRotaryFinish();
 if(finish){
  if(data.rotary||data.assembly||data.drawing||!Number.isInteger(data.modelVersion)||data.modelVersion<PROJECT_VERSION||data.modelVersion>=projectAssemblyVersion)invalidRotaryFinish();
  data.version=data.modelVersion;delete data.modelVersion;
 }
 const cylinder=data.version===projectCylinderTraceVersion;
 if(cylinder!==hasCylinderTrace(data))invalidWrappedTrace();
 if(cylinder){
  if(data.rotary||data.assembly||!data.drawing||![projectTraceVersion,projectVectorVersion,projectVectorEditorVersion].includes(data.modelVersion))invalidWrappedTrace();
  data.version=data.modelVersion;delete data.modelVersion;
 }
 if(data.version===projectRotaryVersion||data.version===projectRotaryMachineVersion){
  if((data.version===projectRotaryMachineVersion)!==!!data.machine?.rotaryA)invalidRotaryProject();
  if(!data.rotary||Object.hasOwn(data,'assembly')||Object.hasOwn(data,'drawing')||
     !Number.isInteger(data.modelVersion)||data.modelVersion<PROJECT_VERSION||data.modelVersion>=projectAssemblyVersion)
   invalidRotaryProject();
  data.version=data.modelVersion;
  delete data.modelVersion;
 }else if(Object.hasOwn(data,'rotary'))invalidRotaryProject();
 const layoutVersion=[projectAssemblyVersion,projectAssemblyMachiningVersion].includes(data.version)?data.version:0;
 if(layoutVersion){
  if(!data.assembly||data.drawing!==undefined||!Number.isInteger(data.modelVersion)||data.modelVersion<PROJECT_VERSION||data.modelVersion>=projectAssemblyVersion)throw Error('Montagem do projeto inválida.');
  data.version=data.modelVersion;
 }else if(Object.hasOwn(data,'assembly')||Object.hasOwn(data,'modelVersion'))throw Error('Montagem do projeto inválida.');
 // Check after unwrapping any other operations and setup containers.
 if(leadVersion===projectAdaptiveLeadVersion&&(data.version!==projectPlanarStrategyVersion||!Object.hasOwn(data,'baseVersion')))
  throw Error('Formato ou versão de projeto não reconhecido.');
 const items=[data.draft,...(Array.isArray(data.operations)?data.operations:[])];
 if([projectVectorPocketVersion,projectRoughing3DLeadVersion,projectFinishingLeadVersion,projectFinishingLinksVersion,projectScallopRefineVersion,projectChamferChainVersion,projectChamferSidesVersion,projectAssemblyChamferVersion].includes(leadVersion)){
  const strategy=projectStrategyWrapper(items);
  if(strategy?data.version!==strategy||!Object.hasOwn(data,'baseVersion'):Object.hasOwn(data,'baseVersion'))
   throw Error('Formato ou versão de projeto não reconhecido.');
 }
 if(leadVersion===projectVectorPocketVersion?
    JSON.stringify(data.protectedVectorPicks)!==JSON.stringify(protectedVectorPicks(items)):Object.hasOwn(data,'protectedVectorPicks'))
  throw Error('Seleção DXF inválida.');
 const hasFinish=items.some(e=>e?.parameters?.operation==='photo'&&e.parameters.photo?.finish!==undefined);
 // Local editor previews used 18–20 before those IDs were assigned to
 // roughing strategies. Only strategy wrappers carry a baseVersion.
 if([projectEngagementVersion,projectTrochoidalVersion,projectPlanarStrategyVersion].includes(data.version)){
  if(Object.hasOwn(data,'baseVersion'))data.version=data.baseVersion;
  else if(data.version===18&&data.source?.reliefEditor)data.version=projectEditorVersion;
  else if(data.version===19&&data.source?.vectorEditor)data.version=projectVectorEditorVersion;
  else if(data.version===20&&hasFinish)data.version=projectPhotoFinishVersion;
 }
 if(data.format!==PROJECT_FORMAT||![1,PROJECT_VERSION,projectPhotoFinishVersion,projectVectorEditorVersion,projectEditorVersion,projectFixturesVersion,projectSTEPVersion,projectClosedProfileVersion,projectDXFVersion,projectLayeredPocketVersion,projectDrillingVersion,projectCADPocketVersion,projectCADFaceVersion,projectZContourVersion,projectScallopVersion,projectTraceVersion,projectImageVersion,projectPhotoVersion,projectVCarveVersion,projectVectorVersion].includes(data.version))throw Error('Formato ou versão de projeto não reconhecido.');
 const photoFinish=data.version===projectPhotoFinishVersion;
 if(photoFinish!==hasFinish||photoFinish&&data.drawing)throw Error('Perfil de gravação da foto inválido.');
 const editableVector=data.version===projectVectorEditorVersion;
 if(editableVector!==(data.source?.vectorEditor!==undefined)||editableVector&&!data.drawing)throw Error('Dados de edição da vetorização inválidos.');
 if((data.version===projectEditorVersion)!==(data.source?.reliefEditor!==undefined)||data.version===projectEditorVersion&&data.drawing)throw Error('Dados de edição do relevo inválidos.');
 // Pre-merge builds used 11 for Trace and 12 for image relief. DXF stock
 // and image source metadata distinguish these files from 3D finishing projects.
 if(data.version===projectZContourVersion&&data.drawing)data.version=projectTraceVersion;
 if(data.version===projectScallopVersion&&data.source?.format==='image')data.version=projectImageVersion;
 if(!photoFinish&&data.version!==projectPhotoVersion&&(data.version===projectImageVersion)!==(data.source?.format==='image')||data.version===projectImageVersion&&data.drawing)throw Error('Projeto de relevo inválido.');
 if([projectVCarveVersion,projectVectorVersion].includes(data.version)&&!data.drawing)throw Error('Selecione uma região fechada do desenho.');
 if(data.version===projectFixturesVersion&&(!Array.isArray(data.fixtures)||!data.fixtures.length))throw Error('Projeto com fixadores inválido: os volumes de fixação são obrigatórios nesta versão.');
 if(editableVector||data.version===projectDXFVersion||[projectLayeredPocketVersion,projectDrillingVersion,projectTraceVersion,projectVCarveVersion,projectVectorVersion].includes(data.version)&&data.drawing){
  if(data.model!==null||data.source&&!editableVector||data.rotation?.some(value=>value!==0))throw Error('Projeto DXF inválido.');
  const model=drawingModel??dxfStockModel(validateDXFDrawing(data.drawing)),state=projectState(data,model);
  if((editableVector||data.version===projectVectorVersion)!==!!model.dxf.vectorPaths)throw Error('Formato vetorial do projeto inválido.');
  const drawingPaths=dxfPaths(model.dxf),traceIds=[state.draft,...(state.drafts??[]),...state.operations].some(item=>['trace','chamfer'].includes(item.parameters.operation))?dxfTracePaths(model.dxf).byId:null;
  const closed=new Map(drawingPaths.filter(path=>path.kind==='closed').map(path=>[path.id,path]));
  for(const {parameters} of [state.draft,...(state.drafts??[]),...state.operations]){
   if(parameters.dxfPocketIslands)validatePocketGroups(parameters,model);
   if(parameters.operation==='vcarve'){
    if(![projectVCarveVersion,projectVectorVersion,projectVectorEditorVersion].includes(data.version)||parameters.tool!=='vbit')throw Error('Selecione uma região fechada e uma fresa em V.');
    if(parameters.dxfProfileIds?.length)vcarveRegions(model.dxf,parameters.dxfProfileIds);
   }
   if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){
    for(const hole of parameters.drillHoles){
     if(hole.kind==='manual')continue;
     const profile=closed.get(hole.profileId),circle=profile?.circle??profile?.drillCircle;
     if(hole.kind!=='dxf'||!circle||circle.radius!==hole.radius||circle.center.some((v,i)=>v!==hole.xy[i]))throw Error('Seleção de furação inválida.');
    }
    continue;
   }
   if(parameters.operation==='profile2d'&&parameters.areaMode==='model-lines')continue;
   if(!projectDXFProfileOperations.has(parameters.operation)||parameters.areaMode!=='dxf-profile'||(parameters.dxfProfileIds??[]).some(id=>!(['trace','chamfer'].includes(parameters.operation)?traceIds:closed).has(id)))throw Error('Seleção DXF inválida.');
  }
  return state;
 }
 if(![projectPhotoFinishVersion,projectClosedProfileVersion,projectLayeredPocketVersion,projectDrillingVersion,projectCADPocketVersion,projectCADFaceVersion,projectZContourVersion,projectScallopVersion,projectTraceVersion,projectImageVersion,projectPhotoVersion,projectVCarveVersion,projectVectorVersion].includes(data.version)&&(data.version===projectSTEPVersion)!==(data.source?.format==='step'))throw Error('Versão do projeto incompatível com o STEP incorporado.');
 const state=projectFaceReferences(projectState(data,projectDecodeModel(data.model),layoutVersion));
 reviewSavedChamferProfiles(state);
 if(data.version===1&&[state.draft,...(state.drafts??[]),...state.operations].some(item=>item.parameters.operation==='face'))state.faceTopMigration=true;
 return state;
}
