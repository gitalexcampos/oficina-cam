import {originHoles,projectedOriginRims} from '../geometry/origin-holes.js';
import {createCameraRedraw,createProgressRedraw} from '../ui/camera-redraw.js';
import {calculationNotice,createCalculationJobs} from '../application/calculation-jobs.js';
import {createProjectDraft} from '../application/project-draft.js';
import {resolveNativeOperation} from '../application/operation-resolution.js';
import {stepDrillCandidate,resolveVectorEditor} from '../application/selection-service.js';
import {initUnitControls} from '../ui/unit-controls.js';
import {MM_PER_INCH} from '../ui/units.js';
import {initSlotToolUI,drawHangerEntries} from '../ui/slot-tool-ui.js';
import {displayLength,setMeasureReadout,reportMillimeters} from '../ui/unit-display.js';
import {initFormFinishUI} from '../ui/form-3d-ui.js';
import {initDovetailJointUI} from '../ui/dovetail-joint-ui.js';
import {flipProfileArrow,hitLineArrow,profileLineSources,selectContourLine,readLineParameters,syncProfileLineUI,drawContourLines} from '../ui/profile-line-ui.js';
import {drawSimulationTool,syncDovetailSection} from '../simulation/simulation-tool-view.js';
import {monitorSimulation} from '../safety/simulation-safety.js';
import {simulationAlertStyle,updateSimulationAlert} from '../safety/simulation-alerts.js';
import {loadRotary} from '../cam/rotary/rotary-loader.js';
import {adaptive2DSTEPFloor,adaptive2DSTEPFootprint} from '../cam/adaptive/adaptive-2d-cad.js';
import {stepParallelFacesForModel,stepParallelFaceAt,stepParallelJob,stepParallelOutline,stepContourFacesForModel,stepContourFaceAt,stepPocketFloorsForModel,stepPocketFloorAt,stepHolesForModel,stepProfilesForModel,sameSTEPGeometry} from '../importers/step-profiles.js';
import {modelFileFormat,importCADInWorker,convertCADMesh,convertOBJTriangles,encodeSTEPSource,restoreSTEPFaceRanges,MODEL_MAX_BYTES} from '../importers/model-import.js';
import {readOBJ} from '../importers/obj-import.js';
import {chooseOBJUnit} from '../importers/obj-import-ui.js';
import {getPostProcessor,postRotaryLines} from '../postprocessors/post-processors.js';
import {customErrorText} from '../postprocessors/custom-editor-i18n.js';
import {bindCustomPosts,refreshCustomPosts} from '../postprocessors/custom-ui.js';
import {localOutputLines,stageLocalOutput} from '../application/local-output.js';
import {PlungeChoices} from '../application/plunge-review.js';
import {showCpsReport,cpsReportNode} from '../postprocessors/cps-editor.js';
import {ncArchive} from '../postprocessors/nc-archive.js';
import {bindToolFilePanel,showToolFilePreview,toolFileError,toolFileText} from '../postprocessors/tool-files.js';
import {renderPostProcessorUI,renderPostLanguageUI,renderMassoMotionUI} from '../postprocessors/post-processor-ui.js';
import {bindRetractPanel} from '../postprocessors/retract-ui.js';
import {getDesktop,appStorage,saveDownload,saveGcodeFiles,connectDesktopProjectLaunches} from '../desktop/desktop.js';
import {initBrandUI} from './brand.js';
import {initWebVersionUI} from './web-version.js';
import {initHelpMenu} from '../ui/help-menu.js';
import {initSpaceMouseAutoConnect} from '../ui/spacemouse-auto.js';
import {initStartupUI} from './startup.js';
import {setupStockSeed} from '../projects/configuration-stock.js';
import {updatedSetupBook,configurationWorkMessage,setupHistory,projectStockStamp,markSetupResult,invalidateStockSessions} from '../projects/configuration-work.js';
import {initConfigurationMachining} from '../ui/configuration-machining.js';
import {initConfigurationTree} from '../ui/configuration-tree.js';
import {externalDependency} from '../projects/plugin-recipe.js';
import {stageExternalOperation,createConfigurationBook,hasNamedConfigurations,configurationDocument,configurationRows,changeConfiguration,configurationSession} from '../projects/project-configurations.js';
import {initProjectTabsUI} from '../projects/project-tabs.js';
import {recoverAppSettingsImport} from './app-settings.js';
import {initAppSettingsUI} from './app-settings-ui.js';
import {refreshLanguagePreferences} from '../i18n/language-ui.js';
import {_3Dconnexion} from '../vendor/3dconnexion.min.js';
import {initSpaceMouse,SPACEMOUSE_ATTRIBUTION} from '../ui/spacemouse.js';
import {createSpaceMouseCamera} from '../ui/spacemouse-camera.js';
import {exportBinarySTL,stlExportFilename} from '../importers/stl-export.js';
import {syncToolPresets,readPresetLibrary,getPresetForTool,presetReferenceCutter,presetProposal} from '../tools/preset-library.js';
import {initPresetLibraryUI} from '../tools/preset-library-ui.js';
import {initMaterialPresets} from '../tools/material-presets-ui.js';
import {selectedCavities} from '../cam/3d/cavity.js';
import {demoAdaptive3D} from '../cam/adaptive/adaptive-3d.js';
import {cadPocketTarget,demoContours2D} from '../cam/2d/contours-2d.js';
import {initScrewSeatUI,fillScrewSeat,readScrewSeat,updateScrewSeatUI,drawScrewSeats} from '../ui/screw-seat-ui.js';
import {createChamferEditor} from '../ui/chamfer-selection.js';
import {pickChamferGeometry,toggleChamferLines} from '../cam/2d/chamfer-picking.js';
import {chamferCADId} from '../cam/2d/chamfer-geometry.js';
import {initChamferUI,readChamfer,fillChamfer,updateChamferUI,setChamferEdgeHeight,drawChamferArrow} from '../ui/chamfer-ui.js';
import {isChamferTool} from '../tools/chamfer-tool.js';
import {initHoleMillingUI,readThreadTool,fillThreadTool,readHoleMilling,fillHoleMilling,updateHoleMilling,matchingHoleCenters} from '../ui/hole-milling-ui.js';
import {threadReferenceKeys} from '../tools/thread-mill.js';
import {fillDrillTool,fillDrillCycle,readDrillTool,readDrillCycle,initDrillCyclesUI,updateDrillCyclesUI} from '../ui/drill-cycles-ui.js';
import {DRILL_MAX_HOLES,validateDrillGeometry,drillKindForCycle,pickDrillingProfile,suggestDrillingHeights} from '../cam/2d/drilling.js';
import {photoBlock,photoDecode} from '../images/photo-vcarve.js';
import {importImageRelief} from '../images/heightmap-ui.js';
import {canEditRelief,reopenRelief} from '../images/relief-project.js';
import {sameVectorSettings} from '../images/vector-project.js';
import {pointOnFixturePlane} from '../safety/fixtures-view.js';
import {readSVG} from '../importers/svg-import.js';
import {confirmSVGImport} from '../images/vector-import-ui.js';
import {vcarvePick,vcarveRegions} from '../cam/2d/vector-vcarve.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths,dxfTracePaths} from '../importers/dxf.js';
import {confirmDXFImport} from '../importers/dxf-ui.js';
import {profileSilhouetteLoops,resolveProfileGeometry,selectedCADProfiles,cadProfileParameters} from '../cam/2d/profile-2d.js';
import {dovetailChannel} from '../cam/2d/dovetail-trace.js';
import {formLateralShift} from '../cam/2d/form-lateral.js';
import {openFormEditor} from '../ui/form-editor.js';
import {isLateralForm,isSpecialMill,isMillCompatible,cutterProfile,cutterLabel,validateTaper,validateDovetail,validateSlotTool,isSlotTool,isUndercutTool} from '../tools/cutter.js';
import {createViewCube,projectViewDirection} from '../ui/view-cube.js';
import {initLeadUI,pocketLeadLoops} from '../ui/lead-ui.js';
import {leadGeometryKey,leadPositionRefs} from '../cam/leads/options.js';
import {initWorkspace,flatFinishIcon} from '../ui/workspace.js';
import {planarWallWarning} from '../cam/2d/planar-wall-warning.js';
import {initContextHelp} from '../ui/help.js';
import {copyDrillProfile,defaultToolForOperation,initToolLibrary,validateLibraryTool,readToolLibrary} from '../tools/tool-library.js';
import {syncCuttingParameters} from '../tools/feed-per-tooth.js';
import {serializeProject,parseProject,loadConfigurationState,PROJECT_MAX_BYTES,checkAssemblyBudget,hasCylinderTrace,hasRotaryFinish} from '../projects/project.js';
import {canPickSTL,showSTLPicker,pickLocalFileInput,readLinkedSTL,rememberSTLHandle,recallSTLHandle} from '../projects/project-files.js';
import {canPickProjectOpen,canPickProjectSave,showProjectOpenPicker,showProjectSavePicker,projectSuggestedFilename,projectWritePermission,writeProjectHandle,saveProjectRecovery,readProjectRecovery,listProjectRecoveries,createProjectAutosave} from '../projects/project-persistence.js';
import {remapConfigurationRegions,updateConfigurationCAD} from '../projects/configuration-cad-update.js';
import {configurationBindings,dropConfigurationSources,propagateConfigurationCAD,shareRecoveredCADFaces} from '../projects/configuration-cad.js';
import {readConfigurationImport} from '../projects/configuration-import.js';
import {Z_CONTOUR_PRECLEAR_MESSAGE,zContourHighlight,zContourHighlightView} from '../cam/3d/z-contour.js';
import {cadFaceIdAt,cadFaceSelection,cadFaceOutline} from '../geometry/selection-geometry.js';
import {updateSetupParameters,rotateOperationRegions} from '../projects/setup-update.js';
import {demoFaces,faceOutline} from '../cam/2d/area.js';
import {curvedFace} from '../geometry/curved-faces.js';
import {generate,parseSTL,readSTLSource,demo,gcodeLines,resolveOrigin,resolveMachiningLimits,resolveFacePasses,adaptive2DProtectionCutoff,validate,rotateModel,toWork,fromWork,workAxes,indexedWorkOrigin} from '../cam/engine.js';
import {Simulation,simulationTimingSummary,simulationMotionSegments} from '../simulation/simulation.js';
import {stoppedLinearMotionDuration} from '../machines/machine-motion.js';
import {stockMaterialId,stockSurfaceSample,stockSurfaceShader,createStockMaps} from '../simulation/stock-materials.js';
import {assemblySimulationRegion,syncAssemblySimulation} from '../assembly/assembly-simulation.js';
import {createFixtureManager} from '../safety/fixture-manager.js';
import {validateFixtures,createFixtureCollisionQuery} from '../safety/fixtures.js';
import {operationTimeEstimate,machiningTimeSummary,formatMachiningHours,renderMachiningEstimate} from '../cam/time-estimate.js';
import {createPathRenderer,paintPathSegments} from '../ui/path-renderer.js';
import {createPathPreparation} from '../ui/path-preparation.js';
import {motionDisplayParts,toolpathDisplay} from '../ui/path-display.js';
import {createStockRenderer,stockMaterialShade,drawUndercutCanvas} from '../simulation/stock-renderer.js';
import {initSimulationTimeline} from '../simulation/simulation-timeline.js';
import {createAssembly,addAssemblyModel,replaceAssemblySource,duplicateInstance,validateAssembly} from '../assembly/assembly.js';
import {createAssemblyLinks,linkedSolidCraftSource} from '../assembly/assembly-solidcraft.js';
import {assemblyHeightParameters} from '../assembly/assembly-machining.js';
import {assemblyCAD} from '../assembly/assembly-cad.js';
import {assemblyChamferBindings} from '../assembly/assembly-chamfer.js';
import {assemblyCamModel,assemblySceneChanged,assemblyTargetView,assemblyOutline,updateAssemblyParameters} from '../assembly/assembly-cam.js';
import {createAssemblyTargets} from '../assembly/assembly-targets.js';
import {createAssemblyUI} from '../assembly/assembly-ui.js';
import {assemblyDisplayName,assemblyText} from '../assembly/assembly-i18n.js';
import {createModelRenderer,reachStatusColor} from '../ui/model-renderer.js';
import {initToolReachUI} from '../safety/tool-reach-ui.js';
import {fillTapping,readTapping,updateTappingUI,initTappingUI} from '../ui/tapping-ui.js';
import {copyTapProfile} from '../tools/tap-tool.js';
import {tappingMachineKey,defaultMachineProfile,defaultProjectMachine,validateMachineProfile,isBuiltInMachineName,machineHolderKey} from '../machines/machine-profile.js';
import {machineHolderResultMatches} from '../machines/machine-tool.js';
import {initMachineLibraryUI} from '../machines/machine-library-ui.js';
import {readMachineLibrary} from '../machines/machine-library.js';
import {createMCPApplication} from '../desktop/mcp-app.js';
import {bindOperationName,initI18n,setDisplayWorkOffset,getLanguage,translateText,subscribeLanguage,setLanguage,selectedOperationsLabel} from '../i18n/i18n.js';
import {createProgram,validateControllerProgram,validateMach4Tools,snapshotOperationResult,operationNames,toolSignature,requiresToolChange,usesMachiningDependencies,machiningPreviewInvalidated,withPreviousPlanarHeight,prepareMachiningContext,invalidateMachiningDependencies} from '../postprocessors/program.js';
// Complete any interrupted library transaction before default migrations run.
try{recoverAppSettingsImport(appStorage());}catch(error){
 if(error.settingsRecoveryPending){
  const notice=document.createElement('div');notice.setAttribute('role','alert');notice.className='settings-recovery-error';
  const text=document.createElement('p');text.textContent=error.message;
  const retry=document.createElement('button');retry.type='button';retry.textContent='Tentar novamente';retry.onclick=()=>location.reload();
  notice.append(text,retry);document.body.prepend(notice);globalThis.oficinaBoot?.dismiss();throw error;
 }
 // Storage may be disabled by the browser. Keep the existing in-memory CAM
 // fallback; only a known incomplete settings transaction must block startup.
 console.warn('Não foi possível verificar o armazenamento das configurações.',error);
}
initBrandUI();
let selectedPostProcessor='mach3',unitUI=null;
let retractPanel=null;
let toolFilesPanel=null;
let fixtureManager=null,fixturePointer=null;
const fixtureResultIds=new WeakMap();let fixtureNextResultId=1;
let selectedMachine=defaultProjectMachine(),machineLibraryUI=null;
let rotaryExample=null,rotaryStock=null;
let plungeChoices=new PlungeChoices(),updatePlungeNotice;
let entries=[],editingId=null,editingDirty=false,nextOperationId=1,selectedOperationId=null;
let simulationPanelOpen=false,simulationViewBefore=null,draftPending=false,simulationTimeline=null;
const progressRedraw=createProgressRedraw();
const calculationJobs=createCalculationJobs({
 progressRedraw,
 batchMode:new URLSearchParams(location.search).get('warmWorkers'),
 geometryState:new URLSearchParams(location.search).get('geometryCache')==='1'?()=>{
  const book=activeProjectTab().configurationBook;
  return {project:book.stockScope,tab:activeProjectTabId,setup:book.activeId,document:projectSessionVersion,
   revision:projectRevision,modelRevision:version,originalModel,source:projectSource,rotation:appliedRotation,units:unitUI.snapshot()};
 }:null
});
const cameraRedraw=createCameraRedraw(()=>draw());
let projectSource=null,linkedSTLHandle=null,projectDirty=false,projectRestoring=false,projectIOBusy=false,projectIOVersion=0,recalculationRun=null;
let projectFileHandle=null,projectAutosaveEnabled=false,projectRevision=0,projectSessionVersion=0,projectAutosave=null,projectWriteTail=Promise.resolve(),projectRecovery=null,projectSaveMessage='Salve o projeto para ativar a proteção automática.';
// Exclude only camera events within the current document generation.
// Autosave, stock invalidation and every other revision consumer stay intact.
let cameraSession=-1,cameraEdits=0;
function candidateContentRevision(){
 return projectRevision-(cameraSession===projectSessionVersion?cameraEdits:0);
}
function markCameraChanged(){
 if(projectRestoring)return;
 if(cameraSession!==projectSessionVersion){cameraSession=projectSessionVersion;cameraEdits=0;}
 cameraEdits++;
 markProjectChanged();
}
let vectorHighlight=null;
let configurationTree=null,configurationMachining=null,projectTabUI=null,projectTabs=[],activeProjectTabId=null,projectTabsBusy=false,projectTabTemplate=null,recoveryListVersion=0;
let draftNeedsAreaReview=false;
let leadUI=null;
let profileTabPoints=[],pickingProfileTabs=false,profileLines=[],profileArrows=[],slotToolUI=null,dovetailJointUI=null,formFinishUI=null;
const profileSilhouetteCache=new WeakMap();
let materialPresetsUI=null,presetLibraryUI=null,toolReachUI=null;
let startupUI=null,spaceMouse=null,spaceMouseCamera=null,cameraFrame=null;
let recalculationProgress=null;
let projectDefaultParameters=null,projectDefaultView=null;
const assemblyMarginFields=['marginX','marginY','top','bottomMargin'];
let assemblyTargets=null,assembly=null,assemblyUI=null,assemblyLinks=null,assemblyPointer=null;
let originalModel=null,appliedRotation=[0,0,0],rotationPending=false;
let solidCraftContextModel=null,solidCraftContextSession=-1,solidCraftContextId=0;
const rotationIds=['rotate-x','rotate-y','rotate-z'];
const setupIds=['originAxis','flip-origin-axes','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'];
let sim=null,simPlaying=false,simTarget=0,simFrame=0,simLast=0,simLastDraw=0,simActive=false,pickingZero=false;
const pathDisplayCache=new WeakMap();
let camWorkspace;
const $=id=>document.getElementById(id),ids=['silhouetteSide','libraryToolId','faceSelectionMode','faceAngle','pathControl','meshMode','meshTolerance','adaptiveLoad','adaptiveFineStep','adaptiveHelixDiameter','adaptiveRampAngle','adaptive2dRampAngle','contourHeight','profilePassMode','profileWidth','profileRampAngle','profileRampStep','profileRampFeed','profileFinishTurns','profileTabShape','profileTabWidth','profileTabHeight','profileTabPosition','profileTabSpacing','profileTabCount','originAxis','vAngle','tipDiameter','barrelRadius','cornerRadius','leadAngle','bodyDiameter','bodyLength','dovetailAngle','neckDiameter','neckLength','taperAngle','diameter','step','resolution','feed','plunge','rpm','safe','depth','flute','flutes','reach','shankDiameter','allowance','marginX','marginY','top','bottomMargin','tool','direction','parallelAngle','smoothingTolerance','originRef','originPoint','originZ','originX','originY','originZValue','faceZ','faceExtension','facePattern','faceMarginX','faceMarginY','faceExtraPasses','limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset','areaMode'];let model=demo(),operation='parallel',result=null,worker=null,yaw=-.65,pitch=.8,roll=0,zoom=1,panX=0,panY=0,drag=null,version=0;
initHoleMillingUI(()=>invalidate());
initScrewSeatUI(()=>invalidate(),selectSeatTool);
initChamferUI(()=>invalidate());
const chamferEditor=createChamferEditor({
 invalidate:()=>invalidate(),redraw:()=>draw(),
 startPicking:kind=>{
  if(operation!=='chamfer')return;
  if(model.dxf)$('trace-segments').checked=kind==='edge';
  setAreaPicking(true,model.dxf?'dxf-profile':'model-lines');
 }
});
function status(s,kind='info',progress=null){
 const footer=$('status'),panel=$('calculation-status'),bar=$('calculation-progress');
 const measuring=!!(bar&&progress);
 if(bar){
  if(measuring){
   const fraction=progress.fraction??(progress.total>0?progress.current/progress.total:undefined);
   // A stage without a count keeps the last known position. A new job
   // starts indeterminate until the planner reports actual work.
   if(Number.isFinite(fraction)&&fraction>0)bar.value=Math.min(1,Math.max(bar.value,fraction));
  }else if(!bar.hidden)bar.removeAttribute('value');
  bar.hidden=!measuring;
 }
 if(measuring&&footer.hidden&&footer.dataset.sourceText===s&&panel.dataset.kind===kind)return;
 footer.hidden=measuring;footer.dataset.sourceText=s;footer.textContent=measuring?'':s;
 panel.textContent=s;panel.dataset.kind=kind;
}
$('cancel-calc').onclick=()=>{invalidate();status('Cálculo cancelado. Ajuste os parâmetros e calcule novamente.');};
function rotationInputs(){return rotationIds.map(id=>$(id).value.trim()===''?NaN:Number($(id).value));}
function modelSourceContext(){
 if(typeof originalModel!=='undefined'&&originalModel?.dxf)return {kind:'file',vector:true,imported:true,desktop:!!getDesktop(),busy:!!(projectIOBusy||worker||cavityWorker||recalculationRun),canImport:false,name:originalModel.dxf.name,format:originalModel.dxf.sourceFormat??'dxf',hasSTEP:false,canEditVectorization:!!projectSource?.vectorEditor,key:originalModel.dxf.name};
 const desktop=!!getDesktop(),name=currentModelName(),busy=!!(projectIOBusy||worker||cavityWorker||recalculationRun);
 // Saving the initial example must not hide the first real STL import. Older
 // projects without source metadata still configure their embedded model.
 const imported=!!projectSource||name!=='Superfície de exemplo'&&originalModel!==rotaryExample;
 return {kind:desktop&&(projectSource?.solidcraft||projectSource?.solidcraftOrigin===true)?'solidcraft':imported?'file':'none',imported:!!(projectSource||assembly||(projectFileHandle||projectAutosaveEnabled)&&(imported||typeof hasNamedConfigurations!=='function'||!hasNamedConfigurations(activeProjectTab()?.configurationBook))),desktop,busy,canImport:!busy&&!entries.length,name,format:projectSource?.format,hasSTEP:!!projectSource?.step,internalRelief:!!projectSource?.reliefEditor,canEditRelief:typeof originalModel!=='undefined'&&typeof canEditRelief==='function'&&canEditRelief(originalModel,projectSource),key:projectSessionVersion+':'+(projectSource?.key??'')+':'+name};
}
function openSolidCraftOptions(){
 const controller=getDesktop()?.getSolidCraftController?.();
 if(!controller?.show){projectMessage('A conexão com o SolidCraft ainda não está disponível. Tente novamente.','error');return false;}
 return controller.show();
}
async function exportEmbeddedModel(){
 if(projectIOBusy||!originalModel)return;
 if(originalModel.dxf){status('Este projeto contém um desenho vetorial.');return;}
 try{
  const bytes=exportBinarySTL(originalModel),name=stlExportFilename(projectSource?.name??currentModelName());
  if(getDesktop()){if(await saveDownload(bytes,name,{kind:'stl'}))status('STL salvo: '+name+'. Malha do projeto, antes da orientação CAM.','success');return;}
  const url=URL.createObjectURL(new Blob([bytes],{type:'model/stl'})),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status('Download do STL solicitado: '+name+'. Malha do projeto, antes da orientação CAM.','success');
 }catch(error){status('Não foi possível exportar o STL: '+error.message,'error');}
}
async function exportOriginalSTEP(){
 if(projectIOBusy||!projectSource?.step)return;
 try{
  const {step,name}=projectSource,binary=atob(step.data);
  const bytes=Uint8Array.from(binary,character=>character.charCodeAt(0));
  if(await saveDownload(bytes,name,{kind:'step',type:'application/octet-stream'}))status('STEP original exportado.','success');
 }catch(error){status('Não foi possível exportar o STEP original: '+error.message,'error');}
}
function initSpaceMouseControls(){
 const anchor=document.querySelector('.document-title');
 if(getDesktop()){const update=document.createElement('button');update.id='desktop-update';update.type='button';update.className='desktop-update';update.textContent='Atualizações';anchor.after(update);}
 else initWebVersionUI(anchor);
 const panel=document.createElement('section');panel.id='spacemouse-panel';panel.className='spacemouse-settings';
 panel.innerHTML='<h3>Mouse espacial</h3><p>Conecte seu SpaceMouse Compact e mantenha o driver 3DxWare em execução. No Windows, use a versão 10.8.12 ou mais recente.</p><label class="spacemouse-auto"><input id="spacemouse-auto" type="checkbox"> Conectar automaticamente</label><p id="spacemouse-status" role="status" aria-live="polite"></p><p id="spacemouse-auto-status" role="status" aria-live="polite"></p><div class="spacemouse-actions"><button type="button" id="spacemouse-connect">Conectar SpaceMouse</button><button type="button" id="spacemouse-disconnect" disabled>Desconectar</button></div><p class="hint">Os seis eixos controlam a câmera, sem alterar a orientação de usinagem. Desconectar desativa a conexão automática até você ligá-la novamente.</p><p class="hint">A conexão usa o serviço local do 3DxWare. Se o navegador pedir acesso à rede local, ele será necessário para falar com o driver deste computador.</p><details><summary>Créditos e licença</summary><p id="spacemouse-attribution"></p><a id="spacemouse-license" href="3dconnexion-LICENSE.txt" target="_blank" rel="noopener">Licença do SDK 3Dconnexion e dependências</a></details>';
 $('settings-backup').before(panel);$('spacemouse-attribution').textContent=SPACEMOUSE_ATTRIBUTION;
 const license=$('spacemouse-sdk-license');if(license)$('spacemouse-license').href=URL.createObjectURL(new Blob([license.textContent],{type:'text/plain;charset=utf-8'}));
 let auto=null;
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Vista 3D da peça: girar com o botão esquerdo, deslocar com o direito ou usar SpaceMouse');
 spaceMouseCamera=createSpaceMouseCamera({getFrame:()=>cameraFrame,getView:()=>({yaw,pitch,roll,zoom,panX,panY}),setView:v=>{({yaw,pitch,roll,zoom,panX,panY}={yaw,pitch,roll,zoom,panX,panY,...v});},getModelExtents:()=>{const [w,d,z]=model.size;return [0,0,-z,w,d,0];},redraw:()=>draw({frameOnly:true}),onChange:()=>{draw();markCameraChanged();}});
 spaceMouse=initSpaceMouse({Driver:_3Dconnexion,viewport:canvas,navigation:spaceMouseCamera,canNavigate:()=>!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')&&!startupUI?.isOpen()&&!projectIOBusy&&!pickingArea&&!pickingProfileTabs&&!pickingZero&&!document.querySelector('dialog[open]'),onStatus:s=>{$('spacemouse-status').textContent=s.message;$('spacemouse-status').dataset.state=s.state;$('spacemouse-connect').disabled=s.connected||s.connecting;$('spacemouse-disconnect').disabled=!s.connected&&!s.connecting;auto?.statusChanged(s);}});
 auto=initSpaceMouseAutoConnect({controller:spaceMouse,storage:appStorage(),desktop:!!getDesktop(),isReady:()=>!!cameraFrame,onPreference:enabled=>{$('spacemouse-auto').checked=enabled;$('spacemouse-auto-status').textContent='';},onManualRequired:()=>{$('spacemouse-auto-status').textContent='Use Conectar para autorizar o serviço local neste navegador.';}});
 $('spacemouse-auto').onchange=e=>auto.setEnabled(e.target.checked);
 $('spacemouse-connect').onclick=()=>auto.connect();$('spacemouse-disconnect').onclick=()=>auto.disconnect();
 document.addEventListener('close',()=>spaceMouse.refreshFocus(),true);
 document.addEventListener('focusin',()=>spaceMouse.refreshFocus());
 window.addEventListener('pagehide',()=>{auto.destroy();spaceMouse.disconnect();});
 // The camera frame is produced by draw(), after the viewport has its size.
 const start=()=>{if(cameraFrame)auto.start();else requestAnimationFrame(start);};requestAnimationFrame(start);

}
function updateRotationUI(){
 const locked=!!(typeof rotary!=='undefined'&&rotary&&!rotaryUI.canOrient())||projectIOBusy||!!model.dxf;
 const rotarySetup=typeof rotaryUI!=='undefined'&&rotaryUI&&camWorkspace.currentWorkbench()!=='xyz';
 if(rotarySetup)$('rotary-orientation-stock').disabled=rotationPending;
 for(const id of [...rotationIds,'apply-rotation','reset-rotation'])$(id).disabled=locked;document.querySelectorAll('[data-rotate-axis]').forEach(b=>b.disabled=locked);
 const mx=Number($('marginX').value)||0,my=Number($('marginY').value)||0,top=Number($('top').value)||0,bottomMargin=Number($('bottomMargin').value)||0,block=[model.size[0]+2*mx,model.size[1]+2*my,model.size[2]+top+bottomMargin];
 const alongY=rotarySetup&&selectedMachine.rotaryA?.orientation==='B'&&!model.dxf&&!projectSource?.reliefEditor&&projectSource?.format!=='image';
 // The symmetric XYZ margins can overstate the blank on an eccentric part.
 const pose=rotarySetup&&typeof rotary!=='undefined'&&rotary&&rotaryUI.envelope(rotary.config,rotary.view.angle);
 const stockSize=pose?[rotary.config.length,2*pose.y,2*pose.z]:block;
 for(const [id,dims] of [['viewport-stl-dimensions',model.size],['viewport-stock-dimensions',stockSize]]){
  const size=alongY?[dims[1],dims[0],dims[2]]:dims,node=$(id);if(node)setMeasureReadout(node,size.map(v=>v.toFixed(2)).join(' × '),size);}
 // XYZ margins are not the dimensions of a rotary blank.
 const angles=appliedRotation.map((v,i)=>'XYZ'[i]+' '+v.toFixed(1)+'°').join(' / ');
 const sizeLabel=block.map(v=>v.toFixed(1)).join(' × ');
 setMeasureReadout($('rotation-summary'),'Aplicado: '+angles+(rotarySetup?'.':'. Bloco: '+sizeLabel+' mm.'),rotarySetup?[]:block);
 const reference=model.dxf?'mm em relação ao plano do desenho.':'mm em relação ao topo do STL.';
 const base=-model.size[2]-bottomMargin;
 setMeasureReadout($('stock-summary'),'Bloco: '+sizeLabel+' mm. Topo: Z'+top.toFixed(3)+' · base: Z'+base.toFixed(3)+' '+reference,[...block,top,base]);
 const stockHint=$('stock-margin-note');
 if(stockHint)stockHint.textContent=model.dxf
  ?'As margens X e Y aumentam o bloco dos dois lados. A espessura do bloco soma a espessura importada e as duas margens Z.'
  :'X e Y acrescentam material dos dois lados de cada eixo. As margens superior e inferior acrescentam material acima e abaixo do STL. A margem inferior mantém material de apoio; a profundidade de usinagem continua definida na aba Alturas.';
 $('rotation-pending').hidden=!rotationPending;$('rotation-locked').hidden=!entries.length;
}
function applyRotation(angles=rotationInputs()){
 if(typeof rotary!=='undefined'&&rotary){
  if(!rotaryUI.canOrient())return;
  try{
   // Validate the complete new mounting before changing the model, G54 or A.
   const rotated=rotateModel(originalModel,angles),next=rotaryUI.reorient(rotated);
   appliedRotation=rotated.orientation;rotationPending=false;
   rotationIds.forEach((id,i)=>$(id).value=String(appliedRotation[i]));
   zoom=1;panX=panY=0;toggleIndexed(next);
  }catch(error){status('Não foi possível girar a peça: '+error.message,'error');}
  return;
 }
 if(typeof assembly!=='undefined'&&assembly)return;
 if(model.dxf){status('O desenho permanece no plano XY.');return;}
 if(projectIOBusy)return;
 try{const rotated=rotateModel(originalModel,angles),draftRegion=rotateOperationRegions(model,rotated,captureProjectParameters());
  const updated=entries.map(e=>{const region=rotateOperationRegions(model,rotated,operationParameters(e));return {...e,parameters:region.parameters,needsAreaReview:!!e.needsAreaReview||region.needsAreaReview};});
  if(typeof chamferEditor!=='undefined'&&operation==='chamfer')chamferEditor.restore(draftRegion.parameters);
  if(draftRegion.parameters.zPrecleared===false)$('zPrecleared').checked=false;
  model=rotated;entries=updated;if(typeof leadUI!=='undefined')leadUI?.restore(draftRegion.parameters.leads);if(typeof parallelCADSelection!=='undefined')parallelCADSelection=draftRegion.parameters.cadParallelFaces??null;cadSelectedIds=draftRegion.parameters.cadFaces?.slice()??[];if(typeof cadFaceLoops!=='undefined')cadFaceLoops=[];appliedRotation=rotated.orientation;rotationPending=false;rotationIds.forEach((id,i)=>$(id).value=String(appliedRotation[i]));selectedFaces=new Set(draftRegion.parameters.areaFaces??[]);cavitySelections=structuredClone(selectedCavities(draftRegion.parameters));profileTabPoints=structuredClone(draftRegion.parameters.profileTabPoints??[]);if(typeof profileLines!=='undefined')profileLines=structuredClone(draftRegion.parameters.profileLines??[]);if(typeof cadPocketSelection!=='undefined')cadPocketSelection=draftRegion.parameters.cadPockets??draftRegion.parameters.cadPocket??null;if($('profileOffsetEnabled'))cadProfileSelections=draftRegion.parameters.areaMode==='cad-profile'?selectedCADProfiles(draftRegion.parameters):[];pickingProfileTabs=false;draftNeedsAreaReview=!!draftNeedsAreaReview||draftRegion.needsAreaReview;
  $('cavity-height-mode').value=draftRegion.parameters.cavityHeightMode??'auto';$('cavity-height').value=String(draftRegion.parameters.cavityHeight??0);pickingArea=false;setZeroPicking(false);simulationOutlines=new WeakMap();setupChanged('Orientação alterada');updateModelLabels(currentModelName());zoom=1;panX=panY=0;draw();
  status('Orientação aplicada. Confira o bloco, G54 e alturas e recalcule as operações.'+(updated.some(e=>e.needsAreaReview)||draftNeedsAreaReview?' Revise as regiões sinalizadas na aba Geometria.':''),'success');}
 catch(error){status('Não foi possível girar a peça: '+error.message,'error');}
}
for(const id of rotationIds)$(id).addEventListener('input',()=>{if(model.dxf){$(id).value='0';return;}rotationPending=true;setupChanged('Orientação pendente');updateRotationUI();status('Ângulos pendentes. Clique em Aplicar orientação para girar a peça.');});
$('apply-rotation').onclick=()=>applyRotation();$('reset-rotation').onclick=()=>applyRotation([0,0,0]);
for(const button of document.querySelectorAll('[data-rotate-axis]'))button.onclick=()=>{const angles=rotationInputs();angles[Number(button.dataset.rotateAxis)]+=Number(button.dataset.rotateStep);applyRotation(angles);};
let roughing2dDraft={};
let roughing3dDraft={};
function readParameters(){const p={operation};if($('tool').value==='form')p.formProfile=structuredClone($('tool').formProfile);for(const id of ids)if((id!=='barrelRadius'||$('tool').value==='barrel')&&(id!=='cornerRadius'||['bull','roundover','barrel'].includes($('tool').value))&&(!['leadAngle','bodyDiameter','bodyLength'].includes(id)||$('tool').value==='face-mill')&&(!['dovetailAngle','neckDiameter','neckLength'].includes(id)||$('tool').value==='dovetail'||id!=='dovetailAngle'&&['keyhole','t-slot'].includes($('tool').value))&&(!['vAngle','tipDiameter'].includes(id)||$('tool').value==='vbit'||id==='tipDiameter'&&$('tool').value==='barrel')&&(id!=='adaptive2dRampAngle'||operation==='adaptive2d')&&(!['parallelAngle','smoothingTolerance'].includes(id)||operation==='parallel')&&(id!=='silhouetteSide'||['contours2d','adaptive2d','profile2d','chamfer'].includes(operation))&&(operation==='profile2d'||!id.startsWith('profile'))&&(!['profileRampStep','profileRampFeed','profileFinishTurns'].includes(id)||$('profilePassMode').value==='continuous')&&(operation==='face'||!['faceMarginX','faceMarginY','faceExtraPasses'].includes(id)))p[id]=['silhouetteSide','libraryToolId','faceSelectionMode','pathControl','meshMode','contourHeight','profilePassMode','profileTabShape','profileTabPosition','originAxis','tool','direction','originRef','originZ','facePattern','limitTopRef','limitBottomRef','areaMode'].includes(id)?$(id).value:$(id).value.trim()===''?NaN:Number($(id).value);if(['contours2d','adaptive2d','profile2d'].includes(operation)&&!['inside','outside'].includes(p.silhouetteSide))p.silhouetteSide=operation==='profile2d'?'outside':'inside';p.pathControl='continuous';p.meshMode='adaptive';p.faceSelectionMode='curved';if(operation==='parallel'){p.smoothPath=$('smoothPath').checked;if($('parallelMultiLayer')?.checked)p.parallelMultiLayer=true;if(p.tool==='barrel'||p.tool==='form')p.zPrecleared=$('zPrecleared').checked;}if(operation==='adaptive3d'){
  p.restMachining=$('restMachining').checked;
  const strategy=$('adaptiveStrategy').value;
  if(['engagement','trochoidal','auto'].includes(strategy)){
   p.adaptiveEngagement=true;
   if(strategy!=='engagement')p.adaptiveStrategy=strategy;
   p.adaptiveMotion=$('adaptiveMotion').value;
  }
 }if(operation==='face'){p.faceMultiPass=$('faceMultiPass').checked;if(!p.faceMultiPass&&(!Number.isInteger(p.faceExtraPasses)||p.faceExtraPasses<1||p.faceExtraPasses>100000))p.faceExtraPasses=1;p.faceZ=0;p.allowance=0;p.faceZRef='stock-top';}for(const key of ['reach','shankDiameter'])if($(key).value.trim()==='')p[key]=null;p.areaFaces=[...selectedFaces];if(typeof cadSelectedIds!=='undefined'&&p.areaMode==='faces'&&['parallel','adaptive3d','zContour','scallop'].includes(operation)&&cadSelectedIds.length)p.cadFaces=cadSelectedIds.slice();if(operation==='parallel'&&p.areaMode==='faces'&&typeof parallelCADSelection!=='undefined'&&parallelCADSelection)p.cadParallelFaces=parallelCADSelection.slice();if(operation==='profile2d'){p.profileTabs=$('profileTabs').checked;p.profileTabPoints=profileTabPoints.map(point=>point.slice());if(p.areaMode==='dxf-profile')p.dxfProfileIds=[...dxfProfileIds];else if(p.areaMode==='stock')p.areaMode='silhouette';if($('profileOffsetEnabled')?.checked)p.profileOffsetEnabled=true;const distance=Number($('profileOffset')?.value);if(p.profileOffsetEnabled||Number.isFinite(distance)&&distance>0&&distance!==2)p.profileOffset=distance;if(p.areaMode==='cad-profile')Object.assign(p,cadProfileParameters(cadProfileSelections));}if(['contours2d','adaptive2d'].includes(operation)){
 if(p.areaMode==='cad-pocket'&&(model.assemblyParts||projectSource?.step)&&typeof cadPocketSelection!=='undefined'&&cadPocketSelection){
  const floors=structuredClone([].concat(cadPocketSelection));
  p.cadPocket=floors[0];
  if(operation==='contours2d'&&floors.length>1)p.cadPockets=floors;
 }
 if(operation==='adaptive2d'){
  const strategy=$('roughing2dStrategy').value;
  if(['engagement','trochoidal','auto'].includes(strategy)&&!roughing2dDraft.legacy){
   p.adaptive2dStrategy=strategy;
   p.adaptive2dMotion=$('adaptive2dMotion').value;
   const helix=$('adaptive2dHelixDiameter').value.trim();
   if(helix!=='')p.adaptive2dHelixDiameter=Number(helix);
  }else{
   if($('optimizeAdaptiveLinks').checked)p.optimizeAdaptiveLinks=true;
   if(typeof roughing2dDraft!=='undefined'&&roughing2dDraft.circular!==undefined)p.adaptive2dCircular=roughing2dDraft.circular;
  }
 }
 if(operation==='contours2d'&&$('contourMultiLayer')?.checked)p.contourMultiLayer=true;
 if($('areaMode').value==='dxf-profile'){p.dxfProfileIds=[...dxfProfileIds];p.contourDepthMode=$('contourDepthMode').value;if(p.contourDepthMode==='fixed')p.contourDepth=Number($('contourDepth').value);}
 }
 if(operation==='trace'&&!model.dxf){
  p.areaMode='model-lines';p.profileLines=structuredClone(profileLines);p.profileLineSide='center';p.areaFaces=[];p.allowance=0;
 }else if(['vcarve','trace'].includes(operation)){p.areaMode='dxf-profile';p.dxfProfileIds=[...dxfProfileIds];p.allowance=0;}
 if(['t-slot','keyhole'].includes(p.tool)&&typeof slotToolUI!=='undefined')Object.assign(p,slotToolUI?.read(p));
 if(operation==='trace'&&['dovetail','t-slot','keyhole'].includes(p.tool)&&p.slotMode!=='hanger'&&typeof dovetailJointUI!=='undefined'){
  Object.assign(p,dovetailJointUI?.read());
  if(p.jointType==='male')p.jointFinishNumber=Number($('tool-number').value);
 }
 if(operation==='profile2d'&&p.profilePassMode==='vertical')delete p.profileRampAngle;
 if(operation==='profile2d'&&p.areaMode==='model-lines')readLineParameters(p,profileLines);
 if(operation==='parallel'&&typeof cylTrace!=='undefined'&&cylTrace?.surface.current()){
  const f=cylTrace.surface.read();
  Object.assign(p,{rotaryFinish:f,areaMode:'stock',areaFaces:[],allowance:0,parallelAngle:0,smoothPath:false,parallelMultiLayer:false,
   step:Math.min(f.step,p.diameter*.5),depth:1,top:0,marginX:0,marginY:0,bottomMargin:0,meshTolerance:f.tolerance});
  for(const k of ['cadFaces','cadParallelFaces','areaCavities','cadPocket','cadPockets'])delete p[k];
 }
 if(operation==='trace'&&model.dxf&&typeof cylTrace!=='undefined'&&cylTrace){const c=cylTrace.read();if(c)p.cylinderTrace=c;}
 if(operation==='chamfer'){
  Object.assign(p,readChamfer());
  // The active picker is not the operation's selection. A STEP loop can
  // share a single operation with independently picked horizontal edges.
  if(['model-lines','cad-profile'].includes(p.areaMode)){
   if(profileLines.length||p.areaMode==='model-lines'&&!cadProfileSelections.length)p.profileLines=structuredClone(profileLines);
   if(cadProfileSelections.length){
    p.areaMode='cad-profile';
    Object.assign(p,cadProfileParameters(cadProfileSelections));
   }else if(profileLines.length)p.areaMode='model-lines';
  }
  if(typeof chamferEditor!=='undefined')chamferEditor.apply(p);
  if(p.areaMode==='dxf-profile')p.dxfProfileIds=[...dxfProfileIds];
  if(p.areaMode!=='faces')p.areaFaces=[];
  if(p.areaMode!=='cavity')delete p.areaCavities;
 }
 if(['bore','thread','screwSeat'].includes(operation))Object.assign(p,readHoleMilling(operation),{drillHoles:structuredClone(drillHoles)});
 if(operation==='screwSeat')Object.assign(p,readScrewSeat());
 if(operation==='tap')Object.assign(p,readTapping(),{areaMode:'stock',allowance:0,drillHoles:structuredClone(drillHoles)});
 if(operation==='drill'){p.areaMode='stock';p.drillHoles=structuredClone(drillHoles);p.drillCycle=$('drillCycle').value;if(!['simple','peck'].includes(p.drillCycle))readDrillCycle(p);for(const key of ['drillAngle','drillPeck','drillRetract'])p[key]=$(key).value.trim()===''?NaN:Number($(key).value);p.safe=$('drill-safe').value.trim()===''?NaN:Number($('drill-safe').value);if(p.tool==='flat')p.drillAngle=180;else p.plunge=p.feed;p.allowance=0;}if(p.areaMode==='cavity'){p.areaCavities=cavitySelections;p.cavityHeightMode=$('cavity-height-mode').value;p.cavityHeight=Number($('cavity-height').value);}if(['zContour','scallop'].includes(operation)){if(operation==='scallop'){
  p.scallopHeight=$('scallopHeight').valueAsNumber;
  if($('scallopRefine').checked)p.scallopRefine=true;
 }p.zSlopeMin=$('zSlopeMin').valueAsNumber;p.zSlopeMax=$('zSlopeMax').valueAsNumber;p.zPrecleared=$('zPrecleared').checked;if(zRegion)p.zRegion=zRegion;if(p.areaMode==='faces'&&cavitySelections.length)p.areaCavities=cavitySelections;}
 if(p.tool==='form'&&['parallel','zContour'].includes(operation)&&typeof formFinishUI!=='undefined')Object.assign(p,formFinishUI?.read());
 if(typeof assembly!=='undefined'&&assembly&&assemblyTargets){
  p.assemblyIds=assemblyTargets.read();
  if(p.areaMode!=='faces')p.areaFaces=[];
  p.marginX=p.marginY=p.top=p.bottomMargin=0;
  if(operation==='face'){p.areaMode='stock';p.areaFaces=[];delete p.areaCavities;}
 }
 if(typeof rotary!=='undefined'&&rotary){p.rotaryAngle=rotary.view.angle;Object.assign(p,rotary.view.setup);if(Number.isFinite(p.safe))p.safe=Math.max(p.safe,rotary.view.minSafe);if(p.contourHeight==='previous')p.contourHeight='surface';}
 if(typeof rotaryUI!=='undefined'&&rotaryUI&&(p.rotaryAngle!==undefined||p.rotaryFinish||p.cylinderTrace)){
  p.rotarySides=rotaryUI.readSides(p);
 }
 if(operation==='contours2d'||operation==='adaptive3d')p.contourOrder=$('contourOrder')?.value||'cavity';
 if(typeof leadUI!=='undefined'&&leadUI){const leads=leadUI.read();if(leads)p.leads=leads;}
 return p;}
function currentLimits(){try{const p=readParameters();return resolveMachiningLimits(model.size,model.assemblyParts?assemblyHeightParameters(model,p):p);}catch{return null;}}
function updateLimitsPreview(){
 if(typeof rotaryUI!=='undefined'&&rotaryUI)rotaryUI.refreshSides();
 const stockBase=$('limit-bottom-stock');
 if(stockBase)stockBase.hidden=stockBase.disabled=!model.dxf||['drill','bore','thread','screwSeat','tap'].includes(operation);
 if((!model.dxf||['drill','bore','thread','screwSeat','tap'].includes(operation))&&$('limitBottomRef').value==='stock-bottom')$('limitBottomRef').value='model-bottom';
 const option=$('limit-bottom-spoilboard'),ref=$('limitBottomRef'),offset=$('limitBottomOffset');
 const planarProfile=operation==='profile2d'&&!['roundover','form'].includes($('tool')?.value)&&!(typeof rotary!=='undefined'&&rotary)&&
  (typeof camWorkspace==='undefined'||!camWorkspace||camWorkspace.currentWorkbench()==='xyz');
 option.disabled=option.hidden=!planarProfile;
 if(!planarProfile&&ref.value==='spoilboard'){
  ref.value=model.dxf&&!['drill','bore','thread','screwSeat','tap'].includes(operation)?'stock-bottom':'model-bottom';
  offset.value='0';
 }
 const penetrating=ref.value==='spoilboard';
 $('spoilboard-note').hidden=!penetrating;
 $('limits-hint').hidden=penetrating;
 offset.min=penetrating?'0.001':'';
 offset.step=penetrating?'0.001':'0.1';
 offset.placeholder=penetrating?'0.2':'';
 const offsetLabel=ref=>ref==='custom'?'Altura Z em G54 · mm':'Deslocamento · mm';
 $('limitTopLabel').textContent=offsetLabel($('limitTopRef').value);
 $('limitBottomLabel').textContent=penetrating?'Penetração · mm':offsetLabel(ref.value);
 const summary=$('limits-summary');$('limits-stock-note').hidden=true;
 try{const p=readParameters(),limits=resolveMachiningLimits(model.size,model.assemblyParts?assemblyHeightParameters(model,p):p),oz=currentOrigin().position[2];summary.classList.remove('invalid');summary.textContent='Superior: G54 Z'+(limits.top-oz).toFixed(3)+' mm\nInferior: G54 Z'+(limits.bottom-oz).toFixed(3)+' mm';if(p.areaMode==='cad-pocket'&&p.cadPocket&&Number.isFinite(p.allowance)){const label=document.createElement('span');label.textContent='Z final do bolsão';summary.append(document.createElement('br'),label,' · G54 Z'+[...new Set((p.cadPockets??[p.cadPocket]).map(f=>(Math.ceil((cadPocketTarget({...p,cadPocket:f},limits)-oz)*1000-1e-8)/1000).toFixed(3)))].join(' / ')+' mm');}if(limits.assumesClearedAbove){$('limits-stock-note').hidden=false;$('limits-stock-note').textContent=operation==='face'?'Pressupõe material acima da linha superior já removido. A simulação começa com um topo plano nessa altura.':'Pressupõe excesso acima da linha superior já removido. A simulação preserva as partes altas do modelo com sobremetal.';}}
 catch(error){summary.classList.add('invalid');summary.textContent=error.message;}
}
$('flip-origin-axes').onclick=()=>{const opposites={'x+':'x-','x-':'x+','y+':'y-','y-':'y+'};$('originAxis').value=opposites[$('originAxis').value];setupChanged();status('Eixos X e Y invertidos no zero. Confira as setas e recalcule o percurso.');};
function currentOrigin(machineXY=false){
 try{
  const origin=resolveOrigin(model.size,readParameters());
  // The editor stores geometry in the part frame. Manual G54 fields and
  // their readouts use the same machine basis as indexed NC output.
  return machineXY&&typeof rotary!=='undefined'&&rotary?indexedWorkOrigin(origin,selectedMachine.rotaryA?.orientation==='B'):origin;
 }catch{return null;}
}
function updateFacePreview(){
 if(operation!=='face')return;
 const multi=$('faceMultiPass').checked,wholeBlock=$('areaMode').value==='stock';
 $('face-extra-passes-field').hidden=!multi;$('depthlabel').style.display=multi?'block':'none';$('depth-caption').textContent='Descida máxima por camada · mm';
 $('faceMarginX').disabled=$('faceMarginY').disabled=!wholeBlock;$('face-margin-note').hidden=wholeBlock;
 try{const p=readParameters(),limits=currentLimits(),origin=currentOrigin();if(!limits||!origin)throw Error('Confira os limites de usinagem.');const face=resolveFacePasses(model.size,p,limits);$('face-summary').textContent=multi?face.layers+' passagens: topo + '+face.extraPasses+' extras. Descida: '+face.stepdown.toFixed(3)+' mm por camada. Remoção total: '+face.removed.toFixed(3)+' mm. Plano final: G54 Z'+(face.target-origin.position[2]).toFixed(3)+' mm.':'Passagem no topo do bloco: G54 Z'+(face.target-origin.position[2]).toFixed(3)+' mm. Sem descida, remoção de espessura ou sobremetal.'+(face.roundingLift>1e-8?' Ajuste para cima menor que 0,001 mm na precisão do G-code.':'');}
 catch(error){$('face-summary').textContent=error.message;}
}
function updateOriginPreview(){const custom=$('originRef').value==='custom';$('origin-custom-xy').hidden=!custom;$('origin-picker').hidden=custom;$('origin-custom-z').hidden=$('originZ').value!=='custom';const zero=currentOrigin();if(!zero){$('origin-summary').textContent='Confira os valores do ponto zero.';$('origin-coordinates').textContent='';$('origin-clearance').textContent='';$('origin-badge').textContent='G54 · inválido';return;}$('origin-axis-summary').textContent=zero.axisLabel;$('origin-summary').textContent=zero.xyLabel+' · '+zero.zLabel;$('origin-coordinates').textContent='Zero no STL reposicionado: '+zero.position.map((v,i)=>'XYZ'[i]+' '+v.toFixed(3)).join(' / ')+' mm';const safe=Number($('safe').value)-zero.position[2];$('origin-clearance').textContent='Z seguro máximo: G0 Z'+safe.toFixed(3)+' (G54)';$('origin-badge').textContent='G54 · '+zero.zLabel;}
for(const button of document.querySelectorAll('[data-origin-point]'))button.onclick=()=>{$('originPoint').value=button.dataset.originPoint;document.querySelectorAll('[data-origin-point]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});setupChanged();};
let calculationTimer=0;
function updateToolUI(changed=null){
 const flatDrill=operation==='drill'&&$('tool').value==='flat';
 $('feedPerTooth').readOnly=flatDrill;
 // Only a direct edit to the drilling rate can replace the explicit plunge.
 if(flatDrill&&changed==='feed')$('plunge').value=$('feed').value;
 if((isUndercutTool($('tool').value)||isSpecialMill($('tool').value))&&['rpm','flutes'].includes(changed)&&!$('feedPerTooth').value)changed=null;
 if(operation!=='tap')syncCuttingParameters({feed:$('feed'),rpm:$('rpm'),flutes:$('flutes'),tooth:$('feedPerTooth'),diameter:$('diameter'),vc:$('cuttingSpeed')},changed);const p=readParameters(),taper=p.tool==='tapered-ball';$('taper-field').hidden=!taper&&p.tool!=='tapered-flat';$('taper-summary').hidden=!taper;$('diameter-label').textContent=taper?'Diâmetro da ponta · mm':'Diâmetro · mm';if($('v-angle-field')){
  const dovetail=p.tool==='dovetail',slot=isSlotTool(p),undercut=slot||dovetail,faceMill=p.tool==='face-mill';
  for(const key of ['cornerRadius','barrelRadius','leadAngle','bodyDiameter','bodyLength']){
   const visible=key==='cornerRadius'?['bull','roundover','barrel'].includes(p.tool):key==='barrelRadius'?p.tool==='barrel':faceMill;
   $(key+'-field').hidden=$(key).disabled=!visible;
   $(key).required=visible;
  }
  const flutesField=$('flutes').closest?.('label');
  if(flutesField)flutesField.hidden=operation==='tap'&&$('tapKind').value==='form';
  $('flutes-label').textContent=faceMill?'Número de pastilhas':'Número de cortes';
  const barrel=p.tool==='barrel',lateral=p.tool==='form'&&isLateralForm(p);
  $('diameter').readOnly=$('flute').readOnly=p.tool==='form';
  $('form-mill-geometry').hidden=p.tool!=='form';
  $('barrel-panel').hidden=!barrel;
  $('barrel-peak').textContent='—';
  $('parallel-multilayer-field').hidden=barrel||p.tool==='form';
  $('smoothPath').parentElement.hidden=p.operation==='parallel'&&p.tool==='form';
  if(typeof formFinishUI!=='undefined')formFinishUI?.sync(p);
  if(isSpecialMill(p)){
   $('cornerRadius-label').textContent=p.tool==='roundover'?'Raio de arredondamento · mm':'Raio de canto · mm';
   if(p.tool==='roundover'||barrel||p.tool==='form')$('diameter-label').textContent='Diâmetro máximo · mm';
   if(faceMill)$('diameter-label').textContent='Diâmetro de corte na base · mm';
   if(p.tool==='tapered-flat')$('diameter-label').textContent='Diâmetro plano da ponta · mm';
   $('taper-summary').hidden=false;
   try{validateTaper(p);if(barrel)$('barrel-peak').textContent=cutterProfile(p).peakHeight.toFixed(3);
    $('taper-summary').textContent=lateral?'Use uma reta aberta com acesso lateral. A fresa só sobe fora do bloco.':barrel?'Acabamento de paredes já desbastadas em 3 eixos. Confira a ponta plana, os raios e a posição do diâmetro máximo no desenho do fabricante.':p.tool==='roundover'?'Use somente fresas de ponta cortante sem rolamento. Informe o diâmetro máximo e o raio do perfil côncavo.':faceMill?'Informe o diâmetro na base de corte e o ângulo da aresta em relação ao plano horizontal. Meça o corpo acima das pastilhas.':'Confira o perfil da fresa e as medidas do fabricante antes de usinar.';}
   catch(error){$('taper-summary').textContent=error.message;}
  }
  for(const key of ['dovetailAngle','neckDiameter','neckLength']){
   const visible=key==='dovetailAngle'?dovetail:undercut||p.tool==='threadMill';
   $(key+'-field').hidden=$(key).disabled=!visible;
   $(key).required=visible;
  }
  for(const key of ['shankDiameter','reach']){
   $(key).required=p.tool==='tap'||p.tool==='threadMill'||undercut||faceMill||lateral||p.tool==='form'&&['parallel','zContour'].includes(operation);
   $(key).placeholder=$(key).required?'':'Não informado';
  }
  $('flute-label').textContent=p.tool==='threadMill'?'Altura da cabeça · mm':faceMill?'Profundidade máxima das pastilhas · mm':slot?'Espessura da cabeça · mm':dovetail?'Altura de corte · mm':'Corte útil · mm';
  $('dovetail-tool-hint').hidden=!dovetail;
  $('dovetail-strategy-hint').hidden=$('dovetail-trace-hint').hidden=!(operation==='trace'&&dovetail);
  slotToolUI?.sync(p);
  if(typeof dovetailJointUI!=='undefined')dovetailJointUI?.sync(p);
  $('tool-length-hint').hidden=$('tool-reach-geometry-hint').hidden=undercut||lateral||p.tool==='threadMill'||p.tool==='tap';
  if(undercut){
   $('diameter-label').textContent='Diâmetro máximo · mm';
   try{if(slot)validateSlotTool(p);else validateDovetail(p);}
   catch(error){$('taper-summary').hidden=false;$('taper-summary').textContent=error.message;}
  }
  const vbit=p.tool==='vbit';$('v-angle-field').hidden=!vbit;$('tip-field').hidden=!vbit&&!barrel;
  $('tip-diameter-label').textContent=barrel?'Diâmetro plano da ponta · mm':'Diâmetro da ponta · mm';
  if(vbit){
   $('diameter-label').textContent='Diâmetro máximo · mm';$('taper-summary').hidden=false;
   try{validateTaper(p);if(operation==='chamfer'||operation==='screwSeat')$('taper-summary').hidden=true;else $('taper-summary').textContent='Largura do sulco: '+(2*cutterProfile(p).radiusAtHeight(p.depth)).toFixed(3)+' mm à profundidade indicada.';}
   catch(error){$('taper-summary').textContent=error.message;}
  }
 }if(taper){try{validateTaper(p);$('taper-summary').textContent='Ponta R'+(p.diameter/2).toFixed(3)+' mm · diâmetro no topo do corte: '+(2*cutterProfile(p).radius).toFixed(3)+' mm. Ângulo por lado: metade do ângulo total. Passo lateral relativo ao diâmetro da ponta; limites XY consideram todo o corpo cortante.';}catch(e){$('taper-summary').textContent=e.message;}}}
function updateMeshUI(){
 const pocket=operation==='contours2d'||operation==='adaptive2d',adaptive2d=operation==='adaptive2d';
 $('roughing2d-strategy-field').hidden=!pocket;
 $('adaptive2d-motion-field').hidden=!adaptive2d;
 if(pocket){
  const mode=$('roughing2dStrategy').value,diameter=Number($('diameter').value);
  $('adaptive2d-legacy').hidden=!adaptive2d||!roughing2dDraft.legacy;
  $('adaptive2d-trochoidal-hint').hidden=mode!=='trochoidal';
  $('adaptive2d-auto-hint').hidden=mode!=='auto';
  $('adaptive2d-continuous-hint').hidden=$('adaptive2dMotion').value!=='continuous';
  $('adaptive2d-hybrid-hint').hidden=$('adaptive2dMotion').value!=='hybrid';
  $('adaptive2dHelixDiameter').max=diameter>0?String(diameter*.8):'';
 }
 const radial=adaptive2d&&!roughing2dDraft.legacy&&Number($('diameter').value)>0;
 $('step').min=radial?String(Number($('diameter').value)*.011):'0.01';
 $('step').max=radial?String(Number($('diameter').value)/2):'';
 const strategy=$('adaptiveStrategy').value;
 const adaptive=operation==='adaptive3d'&&['engagement','trochoidal','auto'].includes(strategy);
 $('adaptiveStrategy').disabled=$('restMachining').checked;
 $('restMachining').disabled=adaptive||!!(typeof rotary!=='undefined'&&rotary);
 $('adaptive-load-caption').textContent=adaptive?'Carga radial · mm':'Passo lateral XY · mm';
 $('adaptive-engagement-hint').hidden=!adaptive;
 $('adaptive-trochoidal-hint').hidden=!adaptive||strategy!=='trochoidal';
 $('adaptive-auto-hint').hidden=!adaptive||strategy!=='auto';
 $('adaptive-motion-field').hidden=!adaptive;
 $('adaptive-continuous-hint').hidden=!adaptive||$('adaptiveMotion').value!=='continuous';
 $('adaptive-hybrid-hint').hidden=!adaptive||$('adaptiveMotion').value!=='hybrid';
 $('adaptive-contour-hints').hidden=adaptive;
 const diameter=Number($('diameter').value),load=$('adaptiveLoad');
 load.max=adaptive&&diameter>0?String(diameter/2):'';
 load.min=adaptive&&diameter>0?String(diameter*.011):'0.01';
 $('pathControl').value='continuous';$('meshMode').value='adaptive';$('mesh-tolerance-field').hidden=operation==='trace';$('resolution-field').hidden=['face','thread','bore','screwSeat','tap'].includes(operation);$('resolution-label').textContent=operation==='trace'?'Resolução da simulação · mm':'Malha de apoio · mm';
}
function invalidate({operationChanged=true,target,refresh=true}={}){
 if(typeof progressRedraw!=='undefined')progressRedraw.cancel();
 if(typeof rotaryUI!=='undefined')rotaryUI?.stopBatch?.();if(typeof cylTrace!=='undefined')cylTrace?.clear();fixtureManager?.invalidate();if(operationChanged&&!projectRestoring&&projectDefaultParameters&&editingId===null)draftPending=true;if(operationChanged&&editingId===null)selectedOperationId=null;cancelProgramRecalculation();if(!projectRestoring)markProjectChanged();cancelCavityDetection();updateMeshUI();updateToolUI(['feed','rpm','flutes','feedPerTooth','diameter','cuttingSpeed'].includes(target?.id)?({feedPerTooth:'tooth',cuttingSpeed:'vc'}[target.id]??target.id):null);if(operationChanged&&editingId!==null)editingDirty=true;clearTimeout(calculationTimer);calculationTimer=0;$('cancel-calc').hidden=true;$('limits-result').hidden=true;if(!pickingZero)$('zero-pick-message').hidden=true;clearSimulation();version++;if(worker){worker.terminate();worker=null;}$('generate').disabled=false;$('generate').textContent='Calcular percurso →';result=null;$('export').disabled=$('code').disabled=true;$('passes').textContent=$('points').textContent='—';status('Parâmetros alterados. Calcule novamente o percurso.');updateOriginPreview();updateLimitsPreview();updateFacePreview();updateAreaUI();if(refresh){renderProgram();draw();}}
function setModel(m,name){
 if(typeof activeConfiguration==='function'&&activeConfiguration()?.externalOperation&&!projectRestoring)throw Error('Plugins · 🔒');
 if(typeof leadUI!=='undefined')leadUI?.restore();
 roughing3dDraft={strategy:$('adaptiveStrategy')?.value??'contour'};
 // A new model (including a built-in example) replaces this setup only.
 if(typeof plungeChoices!=='undefined')plungeChoices=new PlungeChoices();
 if(typeof dropConfigurationSources==='function'&&typeof activeProjectTab==='function'){
  const tab=activeProjectTab(),book=tab?.configurationBook;
  const links=book?.items.find(item=>item.id===book.activeId)?.cadLinks;
  if(links)tab.configurationBook=dropConfigurationSources(book,new Set(links.map(link=>link.key)));
 }
 rotaryStock=null;if(typeof cylTrace!=='undefined')cylTrace?.fill();if(typeof rotary!=='undefined'&&rotary){rotary=null;rotaryUI.bind(null);}if(typeof assembly!=='undefined'&&assembly){assembly=null;assemblyUI?.reset();assemblyLinks?.reset();}zRegion=null;zRegionFirst=null;zRegionPicking=false;if(typeof cadSelectedIds!=='undefined')cadSelectedIds=[];if(typeof parallelCADSelection!=='undefined')parallelCADSelection=null;if(typeof cadFaceLoops!=='undefined')cadFaceLoops=[];fixtureManager?.restore([]);if(typeof drillHoles!=='undefined')drillHoles=[];if(typeof cadPocketSelection!=='undefined')cadPocketSelection=null;draftPending=false;draftNeedsAreaReview=false;projectSource=null;if($('profileOffsetEnabled'))cadProfileSelections=[];linkedSTLHandle=null;for(const id of ['marginX','marginY','top','bottomMargin'])$(id).value='0';entries=[];editingId=null;editingDirty=false;selectedOperationId=null;originalModel=m;appliedRotation=[0,0,0];rotationPending=false;for(const id of rotationIds)$(id).value='0';model=m;selectedFaces.clear();cavitySelections=[];profileTabPoints=[];pickingProfileTabs=false;pickingArea=false;$('areaMode').value='stock';$('faceSelectionMode').value='curved';$('faceAngle').value='20';$('cavity-height-mode').value='auto';$('cavity-height').value='0';setZeroPicking(false);$('zero-pick-message').hidden=true;invalidate({operationChanged:false});setModelNameLabels(name);$('dimensions').textContent=m.size.map(v=>v.toFixed(1)).join(' × ')+' mm';$('triangles').textContent=m.dxf?'Segmentos vetoriais: '+m.dxf.segments.length:m.triangles.length.toLocaleString(globalThis.document?.documentElement?.lang||'en')+' faces';zoom=1;panX=panY=0;updateRotationUI();status('Modelo carregado. Confirme escala, ferramenta e parâmetros antes de calcular.');draw();}
$('demo-contours').onclick=()=>{if(entries.length){status('Limpe o programa antes de carregar outro modelo.','error');return;}setModel(demoContours2D(),'Oval com furo');for(const [id,value] of Object.entries({diameter:4,flute:20,step:.8,resolution:.15,marginX:0,marginY:0,top:0,bottomMargin:0,allowance:0,contourHeight:'previous',areaMode:'silhouette',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0}))$(id).value=String(value);document.querySelector('[data-op="contours2d"]').click();status('Exemplo oval carregado. Calcule os contornos em XY na altura do topo.');};
$('demo-adaptive3d').onclick=()=>{if(entries.length){status('Limpe o programa antes de carregar outro modelo.','error');return;}setModel(demoAdaptive3D(),'Ilha 3D curva');for(const [id,value] of Object.entries({diameter:4,flute:20,depth:2,adaptiveLoad:.8,adaptiveFineStep:.5,adaptiveHelixDiameter:2,adaptiveRampAngle:3,step:1,resolution:.25,marginX:0,marginY:0,top:0,safe:10,allowance:.1,areaMode:'stock',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0}))$(id).value=String(value);document.querySelector('[data-op="adaptive3d"]').click();status('Exemplo 3D carregado. Calcule para conferir as camadas principais e os passes intermediários.');};
$('file').onclick=requestSTLInput;$('file').onchange=async e=>{const f=e.target.files[0];if(f)await loadSTLFile(f,null,false);e.target.value='';};$('demo').onclick=()=>setModel(demo(),'Superfície de exemplo');
function captureSharedSetup(){const p=captureProjectParameters();return Object.fromEntries(setupIds.filter(id=>id!=='flip-origin-axes').map(id=>[id,p[id]]));}
function setupChanged(reason='Montagem alterada'){
 if(typeof reason!=='string')reason='Montagem alterada';
 const setup=captureSharedSetup(),hasEntries=entries.length>0;
 entries=entries.map(e=>({...e,parameters:updateSetupParameters(operationParameters(e),setup),result:null,staleReason:reason}));
 invalidate({operationChanged:false});recalculationProgress=null;
 renderProgram();draw();status(reason+'. '+(hasEntries?'Os percursos estão pendentes. Use Recalcular operações abaixo da árvore.':'Calcule novamente o percurso.'));
}
function fixturesChanged(){
 // A clamp edit changes the machinable region, including material omitted by
 // preceding operations. Every trajectory and dependent stock must be rebuilt.
 entries=entries.map(entry=>({...entry,parameters:operationParameters(entry),result:null,staleReason:'Fixadores alterados. Recalcule o percurso.'}));
 recalculationProgress=null;invalidate({operationChanged:false});
 status('Fixadores alterados. Recalcule as operações para ajustar cortes e ligações.');
}
// Never reinterpret a signed offset or a G54 coordinate as a depth into the
// support. Programmatic restores set both fields without firing input events.
function changeBottomReference(){
 if($('limitBottomRef').value==='spoilboard')$('limitBottomOffset').value='';
 else if(!$('spoilboard-note').hidden)$('limitBottomOffset').value='0';
}
$('limitBottomRef').addEventListener('input',changeBottomReference);
$('limitBottomRef').addEventListener('change',()=>{
 if($('limitBottomRef').value==='spoilboard')$('spoilboard-note').scrollIntoView({block:'nearest'});
});
// A manual type change must not suggest the previous cutter's dimensions
// or feed as a validated setup. Applying a library tool restores its own data.
$('tool').addEventListener('input',()=>{
 $('tool').formProfile=null;
 slotToolUI?.restore();
 formFinishUI?.restore();
 if(operation==='drill'){
  // A manual geometry change has no associated axial rate or library identity.
  for(const key of ['diameter','flute','flutes','reach','shankDiameter','feed','plunge','feedPerTooth','rpm','cuttingSpeed','libraryToolId','operation-library-select'])$(key).value='';
  $('operation-library-use').disabled=true;
  $('drillAngle').value=$('tool').value==='flat'?'180':'';
  fillDrillTool({});
  return;
 }
 if(!isUndercutTool($('tool').value)&&!isSpecialMill($('tool').value))return;
 if($('tool').value==='tapered-flat')$('taperAngle').value='';
 if($('tool').value==='form'&&['parallel','zContour'].includes(operation))prepareFormOperation();
 if($('tool').value==='barrel'){
  $('tipDiameter').value='';$('parallelMultiLayer').checked=false;$('zPrecleared').checked=$('scallopRefine').checked=false;
 }
 if(['roundover','form'].includes($('tool').value)&&operation==='profile2d'){
  $('profileTabs').checked=false;$('profileWidth').value='0';
 }
 for(const key of ['cornerRadius','barrelRadius','leadAngle','bodyDiameter','bodyLength'])$(key).value='';
 for(const key of ['dovetailAngle','neckDiameter','neckLength','diameter','flute','reach','shankDiameter','feed','plunge','rpm','flutes','feedPerTooth','cuttingSpeed','libraryToolId','operation-library-select'])$(key).value='';
 $('operation-library-use').disabled=true;
});
$('profilePassMode').addEventListener('input',()=>{
 // A previous milling preset can estimate plunge from the lateral feed.
 // Entering vertical mode requires an explicit rate or reapplying the tool.
 if($('profilePassMode').value==='vertical')$('plunge').value='';
 if($('profilePassMode').value==='continuous'&&!$('profileRampFeed').value)
  $('profileRampFeed').value=$('plunge').value;
});
for(const id of ids)$(id).addEventListener('input',setupIds.includes(id)?setupChanged:invalidate);
$('feedPerTooth').addEventListener('input',invalidate);
$('cuttingSpeed').addEventListener('input',invalidate);
$('profileTabs').addEventListener('change',invalidate);
$('faceMultiPass').addEventListener('change',invalidate);
$('restMachining').addEventListener('change',invalidate);
function changeRoughing3dStrategy(){
 const mode=$('adaptiveStrategy').value,previous=roughing3dDraft.strategy??'contour';
 if(operation==='adaptive3d'&&mode!==previous&&typeof leadUI!=='undefined'&&leadUI){
  // Read the previous draft even when the newly chosen strategy does not
  // support the previous tool. Only the active, compatible draft is planned.
  roughing3dDraft[previous]=leadUI.read({draft:true});
  roughing3dDraft.strategy=mode;
  leadUI.restore(roughing3dDraft[mode]);
 }
 invalidate();
}
$('adaptiveStrategy').addEventListener('change',changeRoughing3dStrategy);
$('adaptiveMotion').addEventListener('change',invalidate);
// Both 2D editors share geometry and tool fields. Keep independent values for
// stepover and radial load without reapplying any tool or area defaults.
function changeRoughing2dStrategy(){
 if(!['contours2d','adaptive2d'].includes(operation))return;
 const mode=$('roughing2dStrategy').value,next=mode==='contour'?'contours2d':'adaptive2d';
 // Keep a linking draft per strategy, even when the operation ID stays
 // the same. Only the active strategy's settings go into the operation.
 const previousLeads=roughing2dDraft.leadStrategy??(operation==='contours2d'?'contour':'engagement');
 if(previousLeads!==mode&&typeof leadUI!=='undefined'&&leadUI){
  roughing2dDraft[previousLeads+'Leads']=leadUI.read();
  leadUI.restore(roughing2dDraft[mode+'Leads']);
 }
 roughing2dDraft.leadStrategy=mode;
 if(next!==operation){
  roughing2dDraft[operation]=$('step').value;
  const diameter=Number($('diameter').value);
  $('step').value=roughing2dDraft[next]??(next==='adaptive2d'&&diameter>0?String(diameter/4):$('step').value);
  if($('operation-name').value===operationNames[operation])$('operation-name').value=operationNames[next];
  operation=next;
 }
 if(mode==='trochoidal'||mode==='auto')roughing2dDraft.legacy=false;
 const adaptive=operation==='adaptive2d';
 $('adaptive2d-fields').hidden=!adaptive;
 $('contour-fields').hidden=adaptive;
 $('step-caption').textContent=adaptive?'Carga ótima · mm':'Passo lateral · mm';
 $('step').setAttribute('data-cam-help',adaptive?'adaptive2d-load':'step');
 $('depthlabel').style.display=adaptive||$('contourMultiLayer').checked?'block':'none';
 $('depth-caption').textContent=adaptive?'Descida máxima · mm':'Passo vertical · mm';
 $('direction-field').hidden=true;
 invalidate();
}
$('roughing2dStrategy').addEventListener('change',changeRoughing2dStrategy);
$('adaptive2dMotion').addEventListener('change',()=>{roughing2dDraft.legacy=false;invalidate();});
$('adaptive2dHelixDiameter').addEventListener('input',()=>{roughing2dDraft.legacy=false;invalidate();});
$('parallelMultiLayer')?.addEventListener('change',()=>{if(operation==='parallel'){$('depthlabel').style.display=$('parallelMultiLayer').checked?'block':'none';$('depth-caption').textContent='Descida máxima por camada · mm';invalidate();}});
$('smoothPath').addEventListener('change',()=>{$('smoothing-tolerance-field').hidden=operation!=='parallel'||!$('smoothPath').checked;invalidate();});
for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=>{if(editingId!==null)return;if(event?.isTrusted&&operation==='adaptive2d'&&b.dataset.op==='contours2d')return;const strategyChanged=operation!==b.dataset.op;operation=b.dataset.op;if(operation==='contours2d')$('roughing2dStrategy').value='contour';if(strategyChanged)$('silhouetteSide').value=operation==='profile2d'?'outside':'inside';document.querySelectorAll('[data-op]').forEach(x=>x.classList.toggle('selected',operation==='adaptive2d'?x.dataset.op==='contours2d':x===b));$('depthlabel').style.display=(['rough','adaptive3d','adaptive2d','profile2d','zContour'].includes(operation)||operation==='parallel'&&$('parallelMultiLayer')?.checked)?'block':'none';$('depth-caption').textContent=operation==='zContour'?'Passo vertical máximo · mm':operation==='adaptive2d'?'Descida máxima · mm':['adaptive3d','profile2d','parallel'].includes(operation)?'Descida máxima por camada · mm':'Camada máxima · mm';$('face-fields').hidden=operation!=='face';$('contour-fields').hidden=operation!=='contours2d';if($('adaptive2d-fields'))$('adaptive2d-fields').hidden=operation!=='adaptive2d';$('profile-fields').hidden=operation!=='profile2d';$('adaptive3d-fields').hidden=operation!=='adaptive3d';$('step-field').hidden=['adaptive3d','drill','tap','zContour','scallop','chamfer'].includes(operation);const scallopField=$('scallop-height-field');if(scallopField)scallopField.hidden=operation!=='scallop';$('step-caption').textContent=operation==='adaptive2d'?'Carga ótima · mm':'Passo lateral · mm';$('step').setAttribute?.('data-cam-help',operation==='adaptive2d'?'adaptive2d-load':'step');$('direction-field').hidden=['parallel','contours2d','adaptive2d','adaptive3d','profile2d','drill','tap','zContour','scallop','chamfer'].includes(operation);$('parallel-angle-field').hidden=operation!=='parallel';$('parallel-smoothing-fields').hidden=operation!=='parallel';$('smoothing-tolerance-field').hidden=operation!=='parallel'||!$('smoothPath').checked;if(['profile2d','contours2d','chamfer'].includes(operation)&&$('areaMode').value==='stock')$('areaMode').value='silhouette';if(!['profile2d','chamfer'].includes(operation)&&['cad-profile','model-lines'].includes($('areaMode').value)||!['contours2d','adaptive2d'].includes(operation)&&$('areaMode').value==='cad-pocket')$('areaMode').value='silhouette';$('surface-hint').hidden=['face','profile2d','chamfer'].includes(operation);$('allowance-field').hidden=operation==='face';$('resolution-label').textContent=operation==='face'?'Resolução da área e simulação · mm':'Resolução · mm';if(['face','contours2d','adaptive3d','adaptive2d','profile2d'].includes(operation))$('tool').value='flat';if(event?.isTrusted&&strategyChanged)applyNewOperationTool(operation);else invalidate({refresh:!b.loadingStrategy});};
// Only explicit native tool/mode selections start a choice. Applying inputs,
// defaults or presets programmatically must never grant the same permission.
function selectPlungeTool(event){
 plungeChoices.edit();
 if(operation==='drill'||operation==='profile2d')plungeChoices.select(event,readParameters(),Number($('tool-number').value));
}
for(const id of ['tool','profilePassMode'])$(id).addEventListener('input',selectPlungeTool);
for(const id of ['diameter','flute','flutes','shankDiameter','reach','tool-number'])$(id).addEventListener('input',event=>{
 if(operation==='drill'||operation==='profile2d')plungeChoices.change(event,readParameters(),Number($('tool-number').value));
});
$('generate').onclick=()=>{
 if(typeof externalBlocked==='function'&&externalBlocked())return;
 if(typeof leadUI!=='undefined')leadUI?.stop();
 if(cavityWorker){status('Aguarde a seleção da cavidade ou cancele a busca.','busy');return;}
 invalidate();const current=version;let activeWorker=null,attempt=null;
 const finish=()=>{attempt?.stop();clearTimeout(calculationTimer);calculationTimer=0;if(activeWorker)activeWorker.terminate();if(worker===activeWorker)worker=null;$('cancel-calc').hidden=true;$('generate').disabled=false;$('generate').textContent='Calcular percurso →';};
 const fail=message=>{
  if(current!==version)return;
  finish();result=null;clearSimulation();$('export').disabled=$('code').disabled=true;
  $('passes').textContent=$('points').textContent='—';$('limits-result').hidden=true;
  const name=typeof cylTrace!=='undefined'&&cylTrace?.surface.current()?cylTrace.surface.tr(cylTrace.surface.operation()):
   operation==='adaptive2d'&&['trochoidal','auto'].includes($('roughing2dStrategy').value)
    ?adaptiveStrategyName({adaptiveStrategy:$('roughing2dStrategy').value}):operationNames[operation];
  status('Não foi possível calcular: '+name+' · '+message,'error');renderProgram();
  if(typeof rotary!=='undefined'&&rotary)draw();
  $('calculation-status').scrollIntoView({block:'nearest'});
 };
 try{
  if(projectIOBusy)throw Error('Aguarde a leitura do arquivo.');
  const reviewLeads=typeof leadUI!=='undefined'&&leadUI?.reviewMessage?.();
  if(reviewLeads)throw Error(reviewLeads);
  if(draftNeedsAreaReview)throw Error('Revise e confirme a seleção na aba Geometria antes de calcular.');if(rotationPending)throw Error('Aplique ou restaure a orientação da peça antes de calcular.');
  if(typeof rotary!=='undefined'&&rotary){rotaryUI.ensureApplied();rotaryUI.resetCheck();}
  if(typeof cylTrace!=='undefined')cylTrace?.clear();
  let p=withPreviousPlanarHeight(readParameters(),entries,editingId);
  if(p.rotarySides)rotaryUI.validateSides(p);
  if(typeof assembly!=='undefined'&&assembly)checkAssemblyTargets(p);
  if((['zContour','scallop'].includes(p.operation)||p.tool==='barrel'||p.operation==='parallel'&&p.tool==='form')&&!p.zPrecleared&&!Object.hasOwn(p,'formRoughTool')){
   fail(p.tool==='form'?'Confirme o desbaste prévio da região ou ative o pré-desbaste automático.':Z_CONTOUR_PRECLEAR_MESSAGE);
   camWorkspace?.open('operation','area',{force:true});
   $('zPrecleared').focus();
   return;
  }
  if(p.rotaryFinish)cylTrace.surface.validate(p);
  if(p.operation==='face'&&p.rotaryAngle===undefined&&!model.assemblyParts){
   p=resolveNativeOperation('face',1,{channel:'editor',mode:'xyz',model,snapshot:p,
    authorize:()=>!projectIOBusy&&!rotationPending&&!draftNeedsAreaReview});
  }else validate(p,model);
  if(typeof rotary!=='undefined'&&rotary&&rotaryUI.multi()){
   setAreaPicking(false);$('generate').disabled=$('program-recalculate').disabled=true;$('generate').textContent='Calculando…';$('cancel-calc').hidden=false;
   rotaryUI.calculateBatch(p,calculateProjectOperation).then(results=>{
    if(current!==version)return;
    // Validate all transitions before exposing any part of the draft.
    const rows=rotaryUI.batchRows({...indexedEntry(results[0]),id:nextOperationId});
    const sequence=selectedEntries();
    rotaryUI.program(sequence.every(e=>e.result?.paths?.length)?sequence.concat(rows):rows);
    finish();result=results[0];$('showpath').checked=true;
    const locale=document.documentElement.lang;
    $('passes').textContent=results.reduce((n,r)=>n+(r.face?.cutPasses??r.paths.length),0).toLocaleString(locale);
    $('points').textContent=results.reduce((n,r)=>n+r.paths.reduce((m,l)=>m+l.length,0),0).toLocaleString(locale);
    const warnings=results.filter(r=>r.rotaryExclusion).map(r=>rotaryUI.axes().angle+' '+r.p.rotaryAngle+'° · '+rotaryUI.exclusionText(r));
    status([rotaryUI.tr('batchReady').replace('{n}',results.length),...warnings].join(' '),warnings.length?'warning':'success');
    renderProgram();draw();
   }).catch(e=>fail(e.message));
   return;
  }
  const history=typeof currentSetupHistory==='function'?currentSetupHistory():null;
  const context=p.rotaryFinish?surfaceContext(p,editingId):{...(typeof rotary!=='undefined'&&rotary?indexedContext(p,editingId):prepareMachiningContext(p,history?[...history.previous,...entries]:entries,editingId,model)),machine:selectedMachine,...(p.operation==='tap'?{postProcessor:selectedPostProcessor}:{}),...(typeof parallelCADJob==='function'?{parallelCAD:parallelCADJob(p)}:{}),...(typeof adaptiveCADJob==='function'?{adaptiveCAD:adaptiveCADJob(p)}:{}),...(p.areaMode==='model-lines'||p.operation==='chamfer'&&p.profileLines?.length?{profileLineSources:profileLineSources(model,lineSourceOptions(p),p.profileLines)}:{})};
  if(p.areaMode==='faces'&&!(p.cadFaces??p.cadParallelFaces??p.areaFaces).length)throw Error('Nenhuma face selecionada. Clique em Limitar por faces e escolha a região, ou use Silhueta da peça.');if(p.areaMode==='cavity'&&!p.areaCavities.length)throw Error('Nenhuma cavidade selecionada. Clique em Cavidade e depois dentro da abertura.');
  const review=calculationJobs.plungeReview(p);
  if(review){
   plungeChoices.authorize(p,Number($('tool-number').value));
   if(current!==version)return;
   context[review.key]=true;
  }
  setAreaPicking(false);$('generate').disabled=$('program-recalculate').disabled=true;$('generate').textContent='Calculando…';$('cancel-calc').hidden=false;status('Calculando o percurso. Aguarde; você pode cancelar.','busy',{});
  attempt=calculationJobs.beginWorker();
  const preview=typeof asyncPaths!=='undefined'&&asyncPaths&&!p.rotaryFinish&&!p.cylinderTrace&&asyncPaths.calculation();
  activeWorker=p.rotaryFinish?cylTrace.worker():new Worker('./worker.js',{type:'module'});worker=activeWorker;
  const report=({message='Calculando…',fraction,current:count,total})=>{
   attempt.notify(value=>{
    if(current===version&&worker===activeWorker)status(message,'busy',{fraction:value});
   },fraction??(total>0?count/total:undefined));
  };
  calculationTimer=setTimeout(()=>{if(current===version&&worker===activeWorker)report({message:'O cálculo continua em andamento. Modelos detalhados podem levar mais tempo; você pode aguardar ou cancelar.'});},120000);
  activeWorker.onmessage=({data})=>{if(current!==version||!attempt.current()||worker!==activeWorker)return;if(data?.progress){report(data.progress);return;}if(data?.error){fail(typeof assembly!=='undefined'&&assembly?assemblyFailure(data.error):data.error);return;}
   try{if(!data?.result?.paths?.length)throw Error('O cálculo não retornou um percurso válido.');if((typeof rotary!=='undefined'&&rotary||p.cylinderTrace||p.rotaryFinish)&&!checkRotaryCalculation(data,activeWorker,model,p,context))return;finish();result=history||data.result.restStock?markSetupResult(data.result,history,entries,editingId):data.result;
    if(preview)asyncPaths.accept(preview,result,data.preview);
    if(!entries.length)fixtureManager?.acceptResult(result);prepareSimulation();$('passes').textContent=(result.face?.cutPasses??result.paths.length).toLocaleString(globalThis.document?.documentElement?.lang||'en');$('points').textContent=result.paths.reduce((n,l)=>n+l.length,0).toLocaleString(globalThis.document?.documentElement?.lang||'en');$('export').disabled=$('code').disabled=false;
    const adaptive=result.adaptive2d,floorNote=Number.isFinite(adaptive?.floorZ)?'Profundidade limitada pelo fundo plano da cavidade.':'';
    if(result.limits?.enabled){const l=result.limits,oz=result.origin.position[2],bottom=adaptive?.effectiveBottom??l.bottom;$('limits-result').hidden=false;$('limits-result').textContent='Faixa de corte · G54 Z'+(bottom-oz).toFixed(3)+' → Z'+(l.top-oz).toFixed(3)+' mm'+(floorNote?' · '+floorNote:'')+(l.assumesClearedAbove?' · Excesso acima do limite superior considerado já removido.':'');}
    const entryNote=adaptive?.entryMode==='stock-edge'?'Entrada pela borda do bloco em cada camada. ':adaptive?.smallerEntry?'A hélice foi ajustada à largura da cavidade. ':adaptive?.relocatedEntry?'Entrada em hélice reposicionada dentro da cavidade. ':'';
    const toleranceNote=Number.isFinite(adaptive?.planningTolerance)?'Tolerância de cálculo ajustada para preservar a carga ótima · '+Number(adaptive.planningTolerance.toPrecision(6))+' mm. ':'';
    if(result.rotaryExclusion||result.surfaceStats?.trimmedEnds)status([result.rotaryExclusion&&rotaryUI.exclusionText(result),
     result.surfaceStats?.trimmedEnds&&cylTrace.surface.trimNote(result.surfaceStats)].filter(Boolean).join(' '),'warning');
    else status('Percurso calculado: '+$('passes').textContent+' passes e '+$('points').textContent+' pontos. '+toleranceNote+entryNote+'Use Simular para conferir e adicione à sequência.','success');renderProgram();draw();
   }catch(error){fail(error.message);}
  };
  activeWorker.onerror=event=>{event.preventDefault();if(!attempt.current())return;fail(event.message||'Não foi possível iniciar o motor de cálculo. Abra a versão atual do site e tente novamente.');};
  activeWorker.onmessageerror=()=>attempt.current()&&fail('Falha ao receber o percurso. Calcule novamente.');activeWorker.postMessage({model,p,context,fixtures:fixtureManager?.getFixtures()??[],...(preview?{preview}:{})});
 }catch(error){fail(error.message||'Falha ao iniciar o cálculo.');}
};
function selectedEntries(){return entries.filter(entry=>entry.selected!==false);}
function fixtureTargetIdentity(){
 const targets=entries.length?selectedEntries().map(entry=>entry.result):[result];
 return [activeProjectTabId,editingDirty,rotationPending,...targets.map(value=>{if(!value)return 'pending';if(!fixtureResultIds.has(value))fixtureResultIds.set(value,fixtureNextResultId++);return fixtureResultIds.get(value);})].join(':');
}
function exportTarget(){
 if(typeof externalBlocked==='function'&&externalBlocked())throw Error('Plugins · 🔒');
 // During NC staging the shared service assembles XYZ directly from the checked rows.
 const rotaryOnly=arguments[0]?.rotaryOnly===true;
 const indexed=typeof rotary!=='undefined'&&rotary;
 if(indexed)rotaryUI.ensureApplied();
 if(rotationPending)throw Error('Aplique a orientação e recalcule os percursos antes de simular ou exportar.');if(entries.length){if(editingDirty)throw Error('Atualize ou descarte a edição antes de exportar a sequência.');const chosen=selectedEntries();if(!chosen.length)throw Error('Selecione pelo menos uma operação na árvore.');if(!programReady(chosen))throw Error('Recalcule as operações selecionadas antes de simular ou exportar.');if(typeof isWrapped==='function'&&chosen.some(isWrapped))return wrappedTarget(chosen);
  if(!indexed)return rotaryOnly?null:createProgram(chosen);
  // Freeze exactly the selected groups before the asynchronous export checks.
  const rotaryNC=rotaryUI.program(chosen);
  return {rotaryNC,operations:rotaryNC.groups.flatMap(g=>g.program.operations)};
 }
 if(!result)throw Error('Calcule uma operação ou adicione operações à sequência.');if(!machineHolderResultMatches(result,selectedMachine))throw Error('Porta-ferramenta da máquina alterado. Recalcule o percurso.');
 if(result.p?.cylinderTrace||result.p?.rotaryFinish)return wrappedTarget([indexedEntry(result)]);
 if(!indexed)return rotaryOnly?null:result;
 const rows=rotaryUI.batchRows(indexedEntry(result)),rotaryNC=rotaryUI.program(rows);
 return rows.length===1?{...result,rotaryNC}:{rotaryNC,operations:rotaryNC.groups.flatMap(g=>g.program.operations)};
}
function setOperationSelected(id,selected){const entry=entries.find(e=>e.id===id);if(!entry)return;entry.selected=!!selected;markProjectChanged();if(simulationPanelOpen){clearSimulation();try{prepareSimulation(exportTarget());}catch(error){status(error.message,'error');}}else{$('showpath').checked=true;clearSimulation();}renderProgram();draw();}
function setProjectPostProcessor(id,{dirty=true}={}){
 const post=getPostProcessor(id);
 if(typeof cylTrace!=='undefined'&&cylTrace&&!post.inverseTime&&!projectRestoring&&(entries.some(isWrapped)||operation==='trace'&&cylTrace.read()||operation==='parallel'&&cylTrace.surface.current()))throw Error(cylTrace.t('post'));
 if(typeof rotary!=='undefined'&&rotary&&!post.indexed&&!projectRestoring)throw Error(rotaryUI.tr('post'));
 const next=post.id,changed=next!==selectedPostProcessor;selectedPostProcessor=next;renderPostProcessorUI(document,next);if(typeof unitUI!=='undefined')unitUI?.renderOutput();if(changed&&dirty)markProjectChanged();
 if(typeof retractPanel!=='undefined')retractPanel?.update(true);
 if(changed&&dirty&&typeof operation!=='undefined'&&operation==='tap')updateDrillingUI();
 if(changed&&dirty&&typeof sim!=='undefined'&&sim?.result?.motionPost)prepareSimulation(sim.result);
}
$('post-processor').onchange=()=>{try{setProjectPostProcessor($('post-processor').value);renderProgram();}catch(error){renderPostProcessorUI(document,selectedPostProcessor);unitUI?.renderOutput();status(error.message,'error');}};
function assertManualOutput(externalReview=false,setupIds){
 const book=activeProjectTab()?.configurationBook;
 if(!externalReview&&book?.items&&(setupIds??[book.activeId]).some(id=>externalDependency(book.items,id)))
  throw Object.assign(Error('Plugins · NC 🔒'),{code:'NC_ACCESS_DENIED'});
 if(activeProjectTab()?.configurationBook?.assisted)
  throw Object.assign(Error('MCP · P01 · NC 🔒 · prepare_release'),{code:'NC_ACCESS_DENIED'});
}
function exportLines(r,options=postExportOptions()){
 assertManualOutput();
 return localOutputLines(r,{...options,machine:selectedMachine,workOffset:activeWorkOffset(),
  toolNumber:Number($('tool-number')?.value),operationName:$('operation-name')?.value||r.p?.operation});
}
function postExportOptions(){
 return {postProcessor:selectedPostProcessor,...(typeof unitUI!=='undefined'&&unitUI?unitUI.exportOptions():{}),language:$('post-english').checked?'en':getLanguage(),
  separateTools:$('post-separate-tools')?.checked===true,
  ...(typeof retractPanel!=='undefined'&&retractPanel?retractPanel.options():{}),
  ...(selectedPostProcessor==='estlcam'?{estlcamChange:$('post-estlcam-change')?.value??'off',
   estlcamOutput:$('post-estlcam-output')?.value??'off',estlcamRpmPause:$('post-estlcam-rpm')?.checked===true}:{}),
  manualPause:$('post-manual-pause')?.checked===true,controllerTools:$('post-controller-tools')?.checked===true,
  massoCycles:selectedPostProcessor==='masso'&&$('post-masso-cycles')?.checked===true,
  coolant:$('post-coolant')?.value??'off',ddcsArcs:$('post-ddcs-arcs')?.checked===true};
}
function localOutputState(){
 const tab=activeProjectTab(),book=tab?.configurationBook,setup={};
 // Reading the full draft clones potentially large selections and tool profiles.
 for(const id of setupIds)setup[id]=id==='flip-origin-axes'?$(id)?.checked:$(id)?.value;
 return {id:activeProjectTabId,identity:book??tab,assisted:!!book?.assisted,setupId:book?.activeId??activeProjectTabId,
  activeSetupId:book?.activeId??activeProjectTabId,setups:book?.items,book,revision:projectRevision,
  documentGeneration:projectSessionVersion,modelRevision:version,model,originalModel,source:projectSource,
  rotation:appliedRotation,setup,
  entries,result,plungeChoices:typeof plungeChoices!=='undefined'?plungeChoices:null,rotary:rotary?.config,stockHistory:currentSetupHistory,
  appVersion:document.querySelector?.('meta[name="application-version"]')?.content,
  pendingEdits:rotationPending||editingDirty&&entries.length>0,busy:projectRestoring||projectTabsBusy||projectTabNavigationBusy(),
  machine:selectedMachine,fixtures:fixtureManager.getFingerprint?.()==='[]'?[]:fixtureManager.getFixtures(),workOffset:activeWorkOffset(),
  postProcessor:selectedPostProcessor,options:postExportOptions(),uiLanguage:getLanguage(),units:unitUI?.snapshot(),
  toolNumber:Number($('tool-number').value),operationName:$('operation-name').value,
  live:()=>({document:captureProjectState(true),entries})};
}
// Preview and download share the complete staged iterator, including late errors.
async function checkedOutputTarget(preview,setupIds){
 assertManualOutput(false,setupIds);
 unitUI?.check();
 showCpsReport(document,null,getLanguage());
 toolFilesPanel?.message();
 const output=await stageLocalOutput(localOutputState,{rotaryTarget:setupIds?null:exportTarget({rotaryOnly:true}),setupIds,preview,
  // With no fixtures the service already verifies the empty fingerprint.
  assertFixtures:fixtureManager.getFingerprint?.()==='[]'?undefined:r=>fixtureManager.assertExport(r),
  confirmRotary:async plan=>{
   const decision=await rotaryUI.confirmOutput(preview,plan);
   if(decision==='review')camWorkspace.open('setup','machine',{force:true});
   return decision==='proceed';
  }});
 if(!output)return;
 if(output.post.profile?.cps)output.check();
 if(output.notice)output.notice=showCpsReport(document,output.notice,getLanguage());
 if(output.files&&output.post.profile?.cps){
  const host=$('cps-report');
  for(const file of output.files)if(file.notice){
   file.notice=cpsReportNode(document,file.notice,getLanguage());
   const label=document.createElement('strong');label.textContent=file.name;
   host.append(label,file.notice);host.hidden=false;
  }
 }
 return output;
}
$('export').onclick=async()=>{
 if($('export').dataset.busy)return;
 $('export').dataset.busy='true';
 try{
  const output=await checkedOutputTarget(false);
  if(!output)return;
  const {r,post,check}=output;
  if(output.files){
   const {files}=output;
   const desktop=getDesktop(),archive=desktop?null:await ncArchive(files);
   const zipName='oficina-'+post.id+'-NC.zip';
   const destination=desktop?await saveGcodeFiles(files,{check}):await saveDownload(archive,zipName,{check})&&zipName;
   if(destination&&output.isCurrent()){
    const text=toolFileText('saved',getLanguage())+' ('+files.length+') · '+destination;
    toolFilesPanel.message(text,'success');status(text,'success');
   }
   return;
  }
  const name=(r.operations?'oficina-operacoes-selecionadas':'oficina-'+r.p.operation)+'-'+post.id+'.'+post.extension;
  if(await saveDownload(output.blob,name,{kind:'gcode',check})&&output.isCurrent())status('G-code salvo: '+name,'success');
 }catch(e){
  const text=selectedPostProcessor.startsWith('custom-')?customErrorText(e,getLanguage()):e.message;
  if(typeof toolFilesPanel!=='undefined'&&toolFilesPanel)toolFilesPanel.error(e,text);
  else status(text,'error');
 }finally{delete $('export').dataset.busy;}
};
$('code').onclick=async()=>{
 if($('export').dataset.busy)return;
 $('export').dataset.busy='true';
 try{
  const output=await checkedOutputTarget(true);
  if(!output)return;
  output.check();
  const {r}=output;
  if(output.files){
   showToolFilePreview(document,output.files,getPostProcessor(selectedPostProcessor),getLanguage());
   status(toolFileText('files',getLanguage())+' ('+output.files.length+')');
   return;
  }
  $('modalbody').replaceChildren();
  const h=document.createElement('h2');
  h.textContent=(r.operations?selectedOperationsLabel(r.operations.filter(e=>e.result?.jointStage!=='rough'&&e.result?.formStage!=='rough').length):'Operação atual')+' · '+getPostProcessor(selectedPostProcessor).name;
  const pre=document.createElement('pre'),preview=output;
  pre.textContent=preview.text;$('modalbody').append(h);
  if(output.notice)$('modalbody').append(output.notice.cloneNode(true));
  if(preview.limited){const note=document.createElement('p');note.className='hint';note.textContent='Prévia limitada. O arquivo exportado contém todo o código.';$('modalbody').append(note);}
  $('modalbody').append(pre);$('modal').showModal();
  // Replace a previous export error only after a new preview succeeded.
  if($('calculation-status').dataset.kind==='error')status(h.textContent+' · G-code');
 }catch(e){
  const text=selectedPostProcessor.startsWith('custom-')?customErrorText(e,getLanguage()):e.message;
  if(typeof toolFilesPanel!=='undefined'&&toolFilesPanel)toolFilesPanel.error(e,text);
  else status(text,'error');
 }finally{delete $('export').dataset.busy;}
};
$('close').onclick=()=>$('modal').close();
function operationOptimizationText(value){
 if(!value)return '';
 const arcs=(value.pathArcs??[]).flat(),planes=[...new Set(arcs.map(arc=>arc.plane==='G18'?'XZ':arc.plane==='G19'?'YZ':'XY'))].join('/'),parts=[];
 if(value.parallelLayers)parts.push(value.parallelLayers.length+' camadas de desbaste');
 if(value.p?.operation==='parallel'){const angle=Number.isFinite(value.p.parallelAngle)?value.p.parallelAngle:value.p.direction==='y'?90:0;parts.push('Ângulo '+(((angle%360)+360)%360).toLocaleString(globalThis.document?.documentElement?.lang||'en',{maximumFractionDigits:3})+'° em G54');}
 if(arcs.length)parts.push(arcs.length+' arcos '+planes);
 if(value.links?.smoothLoops)parts.push(value.links.smoothLoops+' viradas suaves'+(value.links.loopArcs?' ('+value.links.loopArcs+' em arco XY)':''));
 if(value.links?.directLinks)parts.push(value.links.directLinks+' ligações sem retração');
 if(value.links?.localRetracts)parts.push(value.links.localRetracts+' ligações com retração reduzida');
 if(value.p?.smoothPath&&value.pathSmoothing){const s=value.pathSmoothing;if([s.removedPoints,s.effectiveTolerance,s.maxDeviation].every(Number.isFinite))parts.push('Suavização: '+s.removedPoints+' pontos removidos · tolerância '+reportMillimeters(s.effectiveTolerance)+' mm · desvio máximo '+reportMillimeters(s.maxDeviation)+' mm');}
 if(value.motionOptimization?.linearPointsRemoved)parts.push(value.motionOptimization.linearPointsRemoved+' pontos redundantes removidos');
 return parts.length?' '+parts.join(' · ')+'.':'';
}
function scallopStatusText(s){
 const value=n=>Number.isFinite(n)?n.toFixed(3)+' mm':'—';
 const r=s.refinement;
 const count=n=>n.toLocaleString(typeof getLanguage==='function'?getLanguage():'en');
 const comparison=(before,after)=>count(before)+' → '+count(after)+' / '+count(s.samples);
 return 'Estimativa da crista · P95 '+value(s.p95)+' · Máxima '+value(s.max)+' · Amostras na meta '+(100*s.atTarget/Math.max(1,s.samples)).toFixed(1)+'%.'
  +(r?' Passadas adicionais '+count(r.passes)+' · Amostras cobertas '+comparison(r.beforeCovered,s.covered)+' · Amostras na meta '+comparison(r.beforeAtTarget,s.atTarget)+'.':'')
  +(r?.topLimited>0?' Amostras sem cobertura pelo limite superior de Z · '+count(r.topLimited)+'.':'')
  +(s.above||s.covered<s.samples||s.omitted?' Há regiões sem cobertura confirmada ou acima da crista-alvo.':'')
  +(!s.checkedShank||!s.checkedHolder?' Haste ou porta-ferramenta sem medidas cadastradas.':'');
}
function adaptiveStrategyName(p){
 if(p.adaptiveStrategy==='trochoidal')return 'Trocoidal (experimental)';
 if(p.adaptiveStrategy==='auto')return 'Adaptativo + trocoidal automático (experimental)';
 return 'Adaptativo (experimental)';
}
function adaptive2dWarning(result){
 const area=result?.adaptive2d?.remainingBeyondTolerance;
 if(!(area>0))return '';
 return 'Sobras além da tolerância para preservar a carga · '+(area<.001?'< 0.001':area.toFixed(3))+' mm² por camada. Confira a simulação.';
}
function adaptive2dStatus(result){
 const a=result.adaptive2d,p=result.p;
 const cycles=a.trochoidal?.cycles??0,rotating=['trochoidal','auto'].includes(p.adaptive2dStrategy);
 const post=typeof selectedPostProcessor==='undefined'?{name:'Mach3',supportsToolChanges:true}:getPostProcessor(selectedPostProcessor);
 const motion=post.name+(post.supportsToolChanges?(a.hybrid?' G61/G64':p.adaptive2dMotion==='continuous'?' G64':' G61'):'');
 return adaptiveStrategyName({adaptiveStrategy:p.adaptive2dStrategy})+' · '+motion
  +' · Carga radial · '+p.step.toFixed(3)+' mm.'
  +(rotating?' Ciclos trocoidais · '+cycles+'.'+(cycles===0?(p.adaptive2dStrategy==='auto'&&a.selectedStrategy==='engagement'?' O automático escolheu o adaptativo.':' Somente adaptativo neste percurso.'):''):'')
  +(a.trochoidal?.bounded?' O cálculo das voltas atingiu o limite. O adaptativo continuou o desbaste.':'')
  +(a.hybrid?' Retrações evitadas · '+(a.avoidedRetracts??0)+'.':'')
  +(a.layoutsCompared>1?' Alternativas comparadas · '+a.layoutsCompared+'.':'');
}
function adaptiveEngagementStatus(result){
 const a=result.adaptive3d;
 const post=typeof selectedPostProcessor==='undefined'?{name:'Mach3',supportsToolChanges:true}:getPostProcessor(selectedPostProcessor);
 const continuous=result.p.adaptiveMotion==='continuous'||result.p.pathControl==='continuous';
 const cycles=a.trochoidal?.cycles??0;
 const cycleInfo=['trochoidal','auto'].includes(result.p.adaptiveStrategy)
  ?'Ciclos trocoidais · '+cycles+'. '+(cycles===0?'Somente adaptativo neste percurso. ':''):'';
 const layers=a.mainLayers===1?'1 camada principal':a.mainLayers+' camadas principais';
 const steps=a.fineLayers===1?'1 altura de subida nas paredes':a.fineLayers+' alturas de subida nas paredes';
 return adaptiveStrategyName(result.p)+' · '+cycleInfo+layers+' · '+steps+' · '
  +'Carga radial · '+result.p.adaptiveLoad.toFixed(3)+' mm · Limite de contato lateral · '+a.engagementLimitDegrees.toFixed(1)+'° · '
  +(post.supportsToolChanges?post.name+(a.hybrid?' G61/G64 · '+'Retrações evitadas · '+a.avoidedRetracts+' · Junções em G64 · '+a.hybrid.blended+' · Paradas internas · '+a.hybrid.exact+'. ':continuous?' G64. ':' G61. '):post.name+' · ')
  +'Volume residual estimado (conservador) · '+a.residualPercent.toFixed(1)+'%.'
  +(a.trochoidal?.bounded?' O cálculo das voltas atingiu o limite. O adaptativo continuou o desbaste.':'')
  +(a.unreachableContours>0?' Há regiões com material restante. Confira a simulação.':'');
}
function renderProgram(){
 if(typeof unitUI!=='undefined')unitUI?.renderOutput();
 if(typeof retractPanel!=='undefined')retractPanel?.update();
 if(typeof toolFilesPanel!=='undefined')toolFilesPanel?.update();
 const motionPost=typeof selectedPostProcessor==='undefined'?'mach3':selectedPostProcessor;
 if(motionPost==='masso'&&typeof renderMassoMotionUI==='function'){
  const indexed=typeof rotary!=='undefined'&&!!rotary;
  const wrapped=typeof camWorkspace!=='undefined'&&camWorkspace?.currentWorkbench&&camWorkspace.currentWorkbench()!=='xyz';
  renderMassoMotionUI(document,indexed||!!wrapped);
 }
 if(typeof configurationMachining!=='undefined'&&configurationMachining&&!projectRestoring&&!projectTabsBusy)syncConfigurationTree();
 const materialPresets=$('material-presets');if(materialPresets)materialPresets.hidden=operation==='drill'&&$('tool').value==='flat'||operation==='profile2d'&&$('profilePassMode').value==='vertical'||operation==='scallop'||['dovetail','t-slot','keyhole','bull','tapered-flat','face-mill','roundover','barrel','form'].includes($('tool')?.value);const scallopResult=$('scallop-result');if(scallopResult){scallopResult.hidden=!result?.scallop;if(result?.scallop){const s=result.scallop;scallopResult.textContent=scallopStatusText(s);}}const zResult=$('z-contour-result');zResult.hidden=!result?.zContour;if(result?.zContour){const z=result.zContour;zResult.textContent=z.layers.length+' níveis em Z · '+result.paths.length+' cadeias. '+(z.rejected?'Trechos sem folga foram omitidos. Confira a cobertura na simulação.':'Percurso verificado na região selecionada.')+(z.undercuts?' Paredes reentrantes ficaram fora do percurso.':'')+(!z.checkedShank||!z.checkedHolder?' Haste ou porta-ferramenta sem medidas cadastradas.':'');}
 const rampSummary=$('profile-ramp-summary');
 if(rampSummary){
  const ramps=result?.profile2d?.ramps;
  rampSummary.hidden=!ramps?.length;
  if(ramps?.length){
   const range=(key,format)=>{
    let min=Infinity,max=-Infinity;
    for(const ramp of ramps){min=Math.min(min,ramp[key]);max=Math.max(max,ramp[key]);}
    return format(min)===format(max)?format(min):format(min)+' – '+format(max);
   };
   $('profile-ramp-turns').textContent=range('turns',String);
   $('profile-ramp-pitch').textContent=range('pitch',value=>Number(value.toPrecision(4))+' mm');
   const timing=operationTimeEstimate(result,undefined,selectedMachine,motionPost);
   $('profile-ramp-time').textContent=timing?formatMachiningHours(timing.duration):'—';
  }
 }
 const report=$('vcarve-result');
 if(report){
  const v=result?.vcarve;report.hidden=!v;
  if(v)report.textContent='Profundidade efetiva · '+v.minDepth.toFixed(3)+'–'+v.peakDepth.toFixed(3)+' mm / Largura máxima varrida · '+v.peakWidth.toFixed(3)+' mm / Sobra estimada · '+v.residualArea.toFixed(2)+' mm² / Movimentos recusados na verificação de borda · '+v.rejected+(v.tipLimited?' / A ponta plana não alcança todos os cantos.':'');
 }
 fixtureManager?.refresh();if(typeof materialPresetsUI!=='undefined')materialPresetsUI?.refresh();updateRotationUI();$('mesh-result').hidden=!result?.mesh;if(result?.mesh){const m=result.mesh;$('mesh-result').textContent='Resolução por tolerância · '+reportMillimeters(m.tolerance)+' mm'+(m.exactStraightPaths?' · passadas retas calculadas diretamente.':'.')+(m.selectedBoundaries?' Limites calculados pelo contorno selecionado.':'')+(m.emittedFallbackContours?' '+m.emittedFallbackContours+' contorno(s) mantido(s) na aproximação da malha de apoio.':'')+(!result.contours&&!result.adaptive3d?operationOptimizationText(result):'');if(m.geometry?.cad){const note=document.createElement('span'),cad=m.geometry.cad;note.textContent=cad.planarFacets||cad.curvedSurfaces?'O STEP original conferiu o contato nas superfícies compatíveis. As demais usam a malha.':'O STEP não apresentou superfícies compatíveis com o cálculo analítico. Contato calculado pela malha.';$('mesh-result').append(' ',note);}}$('contour-result').hidden=!result?.contours;if(result?.contours){const c=result.contours;$('contour-result').textContent='Desbaste 2D · área completa · '+c.loops+' trajetórias · '+(c.layers?'Passadas verticais: '+c.layers.length+' · Z final G54 '+(c.z-result.origin.position[2]).toFixed(3):((c.zs?.length??0)>1?'Z por cavidade (G54): '+c.zs.map(z=>(z-result.origin.position[2]).toFixed(3)).join(' / '):'Z fixo G54 '+(c.z-result.origin.position[2]).toFixed(3)))+' mm. '+(result.mesh?.mode==='adaptive'?'Malha de apoio '+c.resolution.toFixed(3)+' mm.':'Malha efetiva '+c.resolution.toFixed(3)+' mm; margem adicional de aproximação '+c.approximationMargin.toFixed(3)+' mm.')+operationOptimizationText(result)+(c.layers&&c.z>c.targetZ+1e-8?' A geometria da peça limitou a profundidade.':'')+(c.heightSource?.mode==='previous'?' Altura da operação anterior: '+(c.heightSource.previousName??'')+'.':c.heightSource?.mode==='surface-fallback'?' Sem operação anterior: usando a superfície selecionada.':'');}
 const wallWarning=$('planar-wall-warning');if(wallWarning){const message=result?.adaptive2d?adaptive2dWarning(result):planarWallWarning(result);wallWarning.hidden=!message;wallWarning.textContent=message;}
 const fixtureWarning=$('fixture-planning-warning');if(fixtureWarning){const message=fixtureManager?.describeAvoidance?.(result)??'';fixtureWarning.hidden=!message;fixtureWarning.textContent=message;}
 if(result?.adaptive2d&&result.p?.adaptive2dStrategy){
  $('contour-result').hidden=false;
  $('contour-result').textContent=adaptive2dStatus(result);
 }
 $('adaptive3d-result').hidden=!result?.adaptive3d;
 if(result?.adaptive3d&&result.p.adaptiveEngagement)$('adaptive3d-result').textContent=adaptiveEngagementStatus(result);
 else if(result?.adaptive3d){const a=result.adaptive3d;$('adaptive3d-result').textContent='Desbaste 3D · '+a.mainLayers+' camadas principais · '+a.fineLayers+' alturas de subida nas paredes · '+(a.mesh?.mode==='adaptive'?'resolução adaptativa, tolerância '+reportMillimeters(a.mesh.tolerance)+' mm · malha de apoio '+a.resolution.toFixed(3):'malha fixa '+a.resolution.toFixed(3))+' mm.'+(result.restMachining?.enabled?' Estoque previsto de '+(result.restMachining.sources?.length??0)+' operações anteriores.':'')+' Volume residual estimado: '+a.residualPercent.toFixed(1)+'%. Passo lateral XY: '+result.p.adaptiveLoad.toFixed(3)+' mm. '+(result.pathArcs??[]).reduce((sum,arcs)=>sum+arcs.length,0)+' arcos XY · '+(a.links?.localRetracts??0)+' ligações com retração reduzida.'+(a.links?.microLifts?' '+a.links.microLifts+' trechos com microelevação de 0,3 mm.':'')+(a.corners?.reducedSegments?' '+a.corners.smoothedCorners+' cantos arredondados · '+a.corners.reducedSegments+' trechos com avanço reduzido (mín. '+Math.round(a.corners.minimumFeedFactor*100)+'%).':'')+(a.mesh?.emittedFallbackContours?' '+a.mesh.emittedFallbackContours+' contorno(s) mantido(s) na aproximação da malha de apoio.':'');}
 const locked=entries.length>0;
 $('file').disabled=locked||projectIOBusy;
 const demosLocked=locked||projectIOBusy||!!projectSource||!!projectFileHandle||projectAutosaveEnabled||!!model.dxf||!!(typeof cylTrace!=='undefined'&&cylTrace&&camWorkspace.currentWorkbench()!=='xyz');
 for(const id of ['demo','demo-faces','demo-contours','demo-adaptive3d'])$(id).disabled=demosLocked;
 for(const id of [...setupIds,'pick-zero','pick-zero-from-panel'])$(id).disabled=projectIOBusy||!!(typeof rotary!=='undefined'&&rotary);
 document.querySelectorAll('[data-origin-point]').forEach(b=>b.disabled=projectIOBusy||!!(typeof rotary!=='undefined'&&rotary));$('setup-locked').hidden=!locked;
 $('save-operation').disabled=!result||!!worker||!!cavityWorker||rotationPending;$('save-operation').textContent=editingId===null?'+ Adicionar operação':'✓ Atualizar operação';$('discard-edit').hidden=editingId===null;
 $('draft-title').textContent=editingId===null?'Operação atual · nova':'Editando operação da sequência';
 document.querySelectorAll('[data-op]').forEach(button=>{button.disabled=editingId!==null||['zContour','scallop'].includes(button.dataset.op)&&!!model.dxf||button.dataset.op==='vcarve'&&!model.dxf||button.dataset.op==='trace'&&!model.dxf&&!!model.assemblyParts;});
 const list=$('program-list');
 // Rows retain their listeners only while their action indices and displayed
 // values match. A changed index or neighbour can alter move/tool-change UI.
 const focused=document.activeElement,focusedRow=focused?.closest?.('.program-row');
 const focusIndex=focusedRow?[...focusedRow.querySelectorAll('input,button')].indexOf(focused):-1;
 const incremental=typeof list.replaceChild==='function';
 if(!incremental)list.replaceChildren();
 const wrapped=typeof cylTrace!=='undefined'&&cylTrace&&(entries.some(isWrapped)||!!result?.p?.cylinderTrace||!!result?.p?.rotaryFinish);
 let coneTime,coneError;
 if(typeof cylTrace!=='undefined'&&cylTrace){
  rotaryUI.outputWarning(!!(wrapped||rotary));
  if(rotary)rotaryUI.stockAccess();
  cylTrace.refresh();
  if(wrapped)try{coneTime=cylTrace.timing(entries.length?selectedEntries():[indexedEntry(result)]);}catch(error){coneError=error.message;}
  cylTrace.summary(coneTime,coneError);
 }
 const chosen=selectedEntries(),indexed=typeof rotary!=='undefined'&&!!rotary;
 let indexedView,indexError;
 if(indexed){
  if(rotaryUI.multi()){
   const n=result?rotaryUI.batchRows(indexedEntry(result)).length:0;
   if(n>1)$('save-operation').textContent=rotaryUI.tr('batchAdd').replace('{n}',n);
  }
  try{indexedView=rotaryUI.render(chosen,programReady(chosen),!locked&&result?indexedEntry(result):null);}
  catch(error){indexError=error.message;}
 }
 const machineTiming=wrapped?coneTime??{}:indexed?indexedView?.timing??{}:machiningTimeSummary(entries,{machine:selectedMachine,motionPost});
 entries.forEach((entry,index)=>{
  const p=operationParameters(entry),ready=!!entry.result?.paths?.length,authoredName=entry.name===operationNames[p.operation];
  const classes='program-row'+(editingId===entry.id?' editing':'')+(selectedOperationId===entry.id?' selected':'');
  const state=entry.needsAreaReview?'review':recalculationRun?.currentId===entry.id?'calculating':ready?'ready':'stale';
  const title=(index+1)+'. '+(p.rotaryFinish||p.cylinderTrace?rotaryUI.axes().pathLabel(!!p.rotaryFinish)+' · ':typeof rotary!=='undefined'&&rotary?rotaryUI.axes().angle+p.rotaryAngle+'° · ':'')+entry.name;
  const detail=(p.rotaryFinish?cylTrace.surface.tr(p.rotaryFinish.strategy):p.adaptive2dStrategy?adaptiveStrategyName({adaptiveStrategy:p.adaptive2dStrategy}):p.adaptiveEngagement?adaptiveStrategyName(p):operationNames[p.operation])+' · T'+entry.toolNumber+' · '+cutterLabel(p)+' Ø'+p.diameter+' · '+(ready?(entry.result.face?.cutPasses??entry.result.paths.length)+' passes':entry.needsAreaReview?'⚠ Revisar região e recalcular':'⚠ Recalcular percurso')+(p.areaMode==='cavity'?' · '+selectedCavities(p).length+' cavidade(s)':p.areaMode==='faces'?' · limite por faces':p.areaMode==='silhouette'?' · peça inteira':'')+(p.operation==='adaptive3d'&&p.restMachining?' · estoque anterior':'')+(index>0&&requiresToolChange(entries[index-1],entry)?' · pausa para troca':'');
  const estimate=ready&&!entry.needsAreaReview?(machineTiming.perOperation?.find(item=>item.id===entry.id)??(wrapped?null:operationTimeEstimate(entry.result,undefined,selectedMachine))):null;
  const timing='Estimativa: '+(estimate?formatMachiningHours(wrapped||indexed?Math.floor(estimate.duration):estimate.duration):'aguardando recálculo');
  const roughTool=p.formRoughTool??(p.jointType==='male'?p.jointRoughTool:null);
  const old=list.children[index],disabled=editingDirty||!!recalculationRun;
  // Rebuild specialized rows to refresh all safety notices, fixture details,
  // assembly labels and rotary translations. Never compare path data.
  const ordinary=!entry.result&&!roughTool&&!indexed&&!wrapped&&!p.assemblyIds?.length;
  const key=ordinary?[entry.id,index,classes,state,title,detail,timing,authoredName,p.operation,document.documentElement?.lang,entry.selected!==false,disabled,editingDirty,index===entries.length-1]:null;
  if(key&&old?.operationView&&key.every((value,i)=>value===old.operationView[i]))return;
  const li=document.createElement('li');li.operationView=key;
  li.className=classes;li.dataset.operationId=String(entry.id);li.dataset.state=state;
  const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.className='operation-select';
  checkbox.checked=entry.selected!==false;checkbox.disabled=!!recalculationRun;checkbox.dataset.camHelp='operation-selection';checkbox.setAttribute('aria-label','Selecionar '+entry.name);
  checkbox.onchange=()=>setOperationSelected(entry.id,checkbox.checked);li.append(checkbox);
  const info=document.createElement('button');info.className='operation-node';info.dataset.camHelp='operation-edit';info.disabled=disabled;
  info.setAttribute('aria-label','Editar '+entry.name);info.setAttribute('aria-pressed',String(selectedOperationId===entry.id));info.onclick=()=>editOperation(entry.id);
  const name=document.createElement('strong'),details=document.createElement('small'),time=document.createElement('small');
  if(authoredName){for(const label of [name,checkbox,info])label.setAttribute('data-i18n-authored','');}
  name.textContent=title;details.textContent=detail;time.className='operation-time';time.textContent=timing;
  if(editingId===entry.id&&editingDirty){const pending=document.createElement('span');pending.setAttribute('data-i18n-authored','');pending.textContent=' · alterações pendentes';name.append(pending);}
  if(p.operation==='contours2d'){name.className='planar-operation-name';const icon=document.createElement('span');icon.innerHTML=flatFinishIcon();name.prepend(icon);}
  info.append(name,details,time);
 if(roughTool){
  const stages=document.createElement('small');stages.textContent='T'+roughTool.toolNumber+' Ø'+roughTool.diameter+' → T'+entry.toolNumber+' Ø'+p.diameter;
  info.insertBefore(stages,time);
 }
 if(typeof assembly!=='undefined'&&assembly&&p.assemblyIds?.length&&p.operation!=='face'){
  const parts=document.createElement('small'),names=assembly.instances.filter(part=>p.assemblyIds.includes(part.id)).map(part=>assemblyDisplayName(assembly,part));
  parts.className='asm-operation-parts';parts.setAttribute('data-i18n-skip','');
  parts.title=names.join(' · ');parts.textContent=names.length<=2?parts.title:assemblyText('targets')+' · '+names.length;
  info.append(parts);
 }
 if(entry.result?.surfaceStats?.trimmedEnds){
  const note=document.createElement('small');note.className='operation-wall-warning rotary-exclusion';
  note.setAttribute('data-i18n-skip','');note.textContent=note.title=cylTrace.surface.trimNote(entry.result.surfaceStats);info.append(note);
 }
 if(entry.result?.rotaryExclusion){
  const note=document.createElement('small');note.className='operation-wall-warning rotary-exclusion';
  note.setAttribute('data-i18n-skip','');note.textContent=note.title=rotaryUI.exclusionText(entry.result);info.append(note);
 }
 if(p.adaptiveEngagement&&entry.result?.adaptive3d?.unreachableContours>0||entry.result?.adaptive2d?.remainingBeyondTolerance>0){
  const warning=document.createElement('small');
  warning.className='operation-wall-warning';
  warning.textContent='⚠ Material restante';
  warning.title=entry.result?.adaptive2d?adaptive2dWarning(entry.result):adaptiveEngagementStatus(entry.result);
  info.append(warning);
 }
 if(entry.result?.contours?.wallClearance?.adjusted){const warning=document.createElement('small');warning.className='operation-wall-warning';warning.textContent='⚠ Afastamento das paredes';warning.title=planarWallWarning(entry.result);info.append(warning);}li.append(info);const actions=document.createElement('div');actions.className='program-actions';
  if(entry.result?.fixtureAvoidance?.version===1){const warning=document.createElement('small');warning.className='operation-wall-warning';warning.textContent='⚠ Afastamento dos fixadores';warning.title=fixtureManager?.describeAvoidance?.(entry.result)??'';info.append(warning);}
  for(const [label,title,action,disabled] of [['↑','Subir '+entry.name,()=>moveOperation(index,-1),index===0],['↓','Descer '+entry.name,()=>moveOperation(index,1),index===entries.length-1],['Editar','Editar '+entry.name,()=>editOperation(entry.id),false],['×','Remover '+entry.name,()=>removeOperation(entry.id),false]]){const b=document.createElement('button');b.textContent=label;b.title=title;if(label==='Editar')b.dataset.camHelp='operation-edit';if(authoredName)b.setAttribute('data-i18n-authored','');b.setAttribute('aria-label',title);b.disabled=disabled||editingDirty||!!recalculationRun;b.onclick=action;actions.append(b);}li.append(actions);
  if(old)list.replaceChild(li,old);else list.append(li);
 });
 while(list.children.length>entries.length)list.lastElementChild.remove();
 if(focusIndex>=0&&!focused.isConnected){
  const row=[...list.children].find(item=>item.dataset.operationId===focusedRow.dataset.operationId);
  const control=row?.querySelectorAll('input,button')[focusIndex];
  if(control&&!control.disabled)control.focus({preventScroll:true});
 }
 $('program-empty').hidden=locked;$('clear-program').disabled=!locked||editingDirty||!!recalculationRun;$('simulate-program').disabled=!programReady()||editingDirty||!!worker||!!recalculationRun;$('export-program').disabled=!programReady()||editingDirty||!!recalculationRun;
 let message='Nenhuma operação adicionada. Calcule e clique em Adicionar operação.';
 if(locked)message=chosen.length?selectedOperationsLabel(chosen.length,entries.length)+' · '+chosen.filter(e=>!e.result?.paths?.length||e.needsAreaReview).length+' percurso(s) pendente(s). Recalcule as selecionadas antes de simular ou exportar.':'Nenhuma operação selecionada. Marque as caixas na árvore para simular ou exportar.';
 if(wrapped){
  if(coneError){message=coneError;$('simulate-program').disabled=$('export-program').disabled=true;}
  else if(coneTime)message=getPostProcessor(selectedPostProcessor).name+' · '+rotaryUI.axes().pathLabel(!!coneTime.setup?.mode)+' · G93 · G54 Z+'+coneTime.safeZ.toFixed(3)+' mm';
 }else if(indexed){
  const seq=indexedView?.seq;
  if(indexError){message=indexError;$('simulate-program').disabled=$('export-program').disabled=true;}
  else if(seq&&locked)message=getPostProcessor(selectedPostProcessor).name+' · '+seq.groups.map(g=>rotaryUI.axes().angle+g.angle+'°').join(' → ')+' · G54 Z+'+seq.safeZ.toFixed(3)+' mm';
 }else if(programReady()){
  try{
   const program=createProgram(chosen),z=(program.p.safe-program.origin.position[2]).toFixed(3);
   message=selectedOperationsLabel(chosen.length,entries.length)+' · ';
   if(!editingDirty&&typeof toolFilesPanel!=='undefined'&&toolFilesPanel?.split()){
    message+=toolFileText('clearance',getLanguage())+' Z'+z+' ('+activeWorkOffset()+')';
   }else{
    message+=program.toolChanges+' troca(s) manual(is) · retração comum Z'+z+' (G54). '+(editingDirty?'Edição pendente: recalcule e atualize, ou descarte a edição.':'Somente as operações marcadas entram no arquivo final, na ordem da árvore.');
   }
  }catch(error){message=error.message;$('simulate-program').disabled=$('export-program').disabled=true;}
 }
 $('program-summary').textContent=message;$('export').textContent=locked?'↓ Exportar selecionadas':'↓ Exportar operação atual';$('code').textContent=locked?'Ver código das selecionadas':'Ver código gerado';$('export').disabled=$('code').disabled=editingDirty||!!recalculationRun||(locked?$('export-program').disabled:!result);updateProjectUI();updateToolNumberWarning();
 if(wrapped){
  const label=$('machining-estimate');label.hidden=!coneTime;label.title=coneTime?.setup?.mode?cylTrace.surface.tr(coneTime.setup.mode):cylTrace.t('title');
  label.textContent=coneTime?rotaryUI.axes().pathLabel(!!coneTime.setup?.mode)+' · '+formatMachiningHours(Math.floor(coneTime.duration)):'';
  if(coneError)$('code').disabled=$('export').disabled=true;
 }else if(indexed){
  const label=$('machining-estimate'),timing=indexedView?.timing;
  label.hidden=!timing;label.title=rotaryUI.tr('duration');
  // Match the playback clock, which displays completed seconds.
  label.textContent=timing?'3+1 · '+formatMachiningHours(Math.floor(timing.duration)):'';
  if(indexError)$('code').disabled=$('export').disabled=true;
 }else renderMachiningEstimate($('machining-estimate'),entries,{draftResult:result,editingId,editingDirty,machine:selectedMachine,motionPost});
}
// Compound actions publish their final selection and list together. Invalidate
// worker generations, fixture checks and simulation immediately even when the
// caller will render the completed action itself.
function resetDraft({refresh=true}={}){
 if(typeof plungeChoices!=='undefined')plungeChoices.edit();
 roughing3dDraft={};
 if(typeof slotToolUI!=='undefined')slotToolUI?.restore();
 if(typeof dovetailJointUI!=='undefined')dovetailJointUI?.restore();
 if(typeof formFinishUI!=='undefined')formFinishUI?.restore();
 if(typeof leadUI!=='undefined')leadUI?.restore();
 if(typeof profileLines!=='undefined'){profileLines=[];$('profileLineSide').value='center';}
 if($('limitBottomRef')?.value==='spoilboard'){
  $('limitBottomRef').value='model-bottom';
  $('limitBottomOffset').value='0';
 }
 if(typeof rotaryUI!=='undefined'){rotaryUI?.resetBatch?.();rotaryUI?.setSides?.();}if(typeof cylTrace!=='undefined')cylTrace?.fill();if(typeof assemblyTargets!=='undefined')assemblyTargets?.reset();roughing2dDraft={};$('roughing2dStrategy').value='contour';$('adaptive2dMotion').value='hybrid';$('adaptive2dHelixDiameter').value='';$('adaptive2dRampAngle').value='4';zRegion=null;zRegionFirst=null;zRegionPicking=false;$('zPrecleared').checked=$('scallopRefine').checked=false;$('zSlopeMin').value='45';$('zSlopeMax').value='90';if(typeof cadSelectedIds!=='undefined')cadSelectedIds=[];if(typeof parallelCADSelection!=='undefined')parallelCADSelection=null;if(typeof cadFaceLoops!=='undefined')cadFaceLoops=[];dxfProfileIds=[];if(typeof drillHoles!=='undefined')drillHoles=[];if(typeof cadPocketSelection!=='undefined')cadPocketSelection=null;if($('contourOrder'))$('contourOrder').value='cavity';if($('contourMultiLayer')){$('contourMultiLayer').checked=false;$('contourDepthMode').value='fixed';$('contourDepth').value='1';}$('optimizeAdaptiveLinks').checked=false;if($('parallelMultiLayer'))$('parallelMultiLayer').checked=false;if($('profileOffsetEnabled')){$('profileOffsetEnabled').checked=false;$('profileOffset').value='2';cadProfileSelections=[];}$('silhouetteSide').value=operation==='profile2d'?'outside':'inside';$('faceMultiPass').checked=false;$('restMachining').checked=false;$('adaptiveStrategy').value='contour';$('adaptiveMotion').value='continuous';$('smoothPath').checked=false;$('smoothing-tolerance-field').hidden=true;for(const [id,value] of Object.entries({parallelAngle:0,smoothingTolerance:.01,contourHeight:typeof rotary!=='undefined'&&rotary?'surface':'previous',faceMarginX:0,faceMarginY:0,faceExtraPasses:1,profilePassMode:'multiple',profileWidth:0,profileRampAngle:2,profileRampStep:.5,profileRampFeed:'',profileFinishTurns:1,profileTabShape:'rectangular',profileTabWidth:4,profileTabHeight:1,profileTabPosition:'distance',profileTabSpacing:32,profileTabCount:4}))$(id).value=String(value);if(typeof materialPresetsUI!=='undefined')materialPresetsUI?.reset();draftPending=true;draftNeedsAreaReview=false;selectedOperationId=null;editingId=null;editingDirty=false;selectedFaces=new Set();cavitySelections=[];profileTabPoints=[];pickingProfileTabs=false;$('profileTabs').checked=false;pickingArea=false;$('areaMode').value='stock';$('faceSelectionMode').value='curved';$('cavity-height-mode').value='auto';$('cavity-height').value='0';$('operation-name').value='';invalidate({refresh});status('Nova operação. Configure, calcule e adicione à sequência.');}
function startNewOperation(op,resume,surface=false){
 if(typeof externalBlocked==='function'&&externalBlocked())return;
 if(typeof rotary!=='undefined'&&rotary&&!rotaryUI.applyStock())return;
 if(op==='vcarve'&&!model.dxf){status('Importe um desenho vetorial para gravar.');return;}
 if(op==='trace'&&!model.dxf&&(model.assemblyParts||typeof rotary!=='undefined'&&rotary)){status('Área de usinagem inválida.','error');return;}
 if(op==='rough')return;
 if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma operação compatível com desenhos vetoriais.');return;}
 if(projectIOBusy||worker||cavityWorker||recalculationRun)return;
 const button=document.querySelector('[data-op="'+op+'"]');if(!button)return;
 if(typeof presetLibraryUI!=='undefined'&&presetLibraryUI?.hasUnsavedChanges()){presetLibraryUI.beforeLeave(()=>startNewOperation(op,resume,surface));return;}
 if(editingId===null&&draftPending&&(op!=='parallel'||surface===(typeof cylTrace!=='undefined'&&cylTrace?.surface.operation()||false))&&(op===operation||op==='contours2d'&&operation==='adaptive2d')){resume();return;}
 const start=()=>{
  resetDraft({refresh:false});
  if(typeof rotary!=='undefined'&&rotary){
   $('limitBottomRef').value='custom';
   $('limitBottomOffset').value='0';
  }
  // These pass fields are shared across strategies. A discarded Z contour
  // must not leave a 0.4 mm depth paired with a 0.5 mm roughing fine step.
  // Keep the live draft, setup, clearance and configured lateral step intact.
  for(const id of ['meshTolerance','depth','resolution','adaptiveLoad','adaptiveFineStep','adaptiveHelixDiameter','adaptiveRampAngle','scallopHeight']){
   const field=$(id);
   if(field?.defaultValue!==undefined)field.value=field.defaultValue;
  }
  if(model.dxf&&!['drill','bore','thread','screwSeat','tap'].includes(op)){
   $('limitBottomRef').value='stock-bottom';
   $('limitBottomOffset').value='0';
  }
  // Keep the normal strategy event and invalidation, but paint only after
  // the factory tool has replaced the transient field values.
  button.disabled=false;button.loadingStrategy=true;
  try{button.click();}finally{delete button.loadingStrategy;}
  applyNewOperationTool(op);resume();
 };
 if(editingDirty||draftPending){confirmOperationLeave(start);return;}start();
}
function applyNewOperationTool(op){
 if(typeof plungeChoices!=='undefined')plungeChoices.edit();
 if(typeof leadUI!=='undefined')leadUI?.restore();
 if(op==='drill')fillDrillCycle();
 const tool=toolLibrary.getDefaultForOperation(op);
 // Complete only factory cutters on a new sample setup. Leave saved jobs,
 // the tool library and every measured or user-created machine untouched.
 if(typeof rotaryUI!=='undefined'&&rotaryUI&&selectedMachine.rotaryA?.exampleHardware&&camWorkspace.currentWorkbench()!=='xyz'){
  rotaryUI.exampleTool(tool);
 }
 toolLibrary.refreshPicker?.();
 if(op==='chamfer'){
  if(typeof chamferEditor!=='undefined')chamferEditor.restore({areaMode:model.dxf?'dxf-profile':'silhouette'});
  fillChamfer({chamferAutoChain:true,chamferAutoSide:!model.dxf});
  $('areaMode').value=model.dxf?'dxf-profile':(model.assemblyParts?hasAssemblySTEP():projectSource?.step)?'cad-profile':'silhouette';
  $('silhouetteSide').value='outside';$('trace-segments').checked=false;
  $('limitTopRef').value='model-top';$('limitTopOffset').value='0';
  $('limitBottomRef').value=model.dxf?'stock-bottom':'model-bottom';$('limitBottomOffset').value='0';
  $('meshTolerance').value='0.01';
  $('tool').formProfile=tool.tool==='form'?structuredClone(tool.formProfile):null;
 }
 if(op==='tap'){
  fillTapping(tool);drillHoles=[];
  $('areaMode').value='stock';$('limitTopRef').value='stock-top';$('limitTopOffset').value='0';
  $('limitBottomRef').value='stock-top';$('limitBottomOffset').value='-6';
 }
 if(op==='bore'||op==='thread'||op==='screwSeat'){
  fillHoleMilling({...tool,operation:op});drillHoles=[];
  if(op==='screwSeat'){
   fillScrewSeat();toolLibrary.refreshPicker?.();
   $('limitBottomRef').value='model-bottom';$('limitBottomOffset').value='0';
  }
  $('areaMode').value='stock';$('depth').value='1';$('step').value=String(tool.diameter/4);
  $('meshTolerance').value='0.01';$('limitTopRef').value='stock-top';$('limitTopOffset').value='0';
 }
 if(op==='drill'){
  $('drillAngle').value=String(tool.drillAngle);$('drillCycle').value='simple';$('drillPeck').value='4';$('drillRetract').value='2';$('drill-safe').value=$('safe').value;
 }
 $('libraryToolId').value=tool.id??'';
 $('operation-library-select').value=tool.id??'';
 $('operation-library-use').disabled=!$('operation-library-select').value;
 if(tool.tool==='vbit')for(const key of ['vAngle','tipDiameter'])$(key).value=String(tool[key]);
 for(const id of ['tool','diameter','taperAngle','flute','flutes','feed','plunge','rpm'])$(id).value=String(tool[id]??(['drill','tap'].includes(op)&&['feed','rpm','plunge'].includes(id)?'':id==='flutes'?2:5));
 $('reach').value=tool.reach==null?'':String(tool.reach);for(const key of ['shankDiameter'])$(key).value=tool[key]==null?'':String(tool[key]);$('tool-number').value=String(tool.toolNumber);
 if(Number($('step').value)>tool.diameter*.8)$('step').value=String(tool.diameter*.8);
 if(op==='adaptive2d'){roughing2dDraft={};$('roughing2dStrategy').value='engagement';$('adaptive2dMotion').value='hybrid';$('adaptive2dHelixDiameter').value='';$('optimizeAdaptiveLinks').checked=false;$('adaptive2dRampAngle').value='4';$('areaMode').value=model.dxf?'dxf-profile':projectSource?.step?'cad-pocket':'cavity';$('step').value=String(tool.diameter/4);$('meshTolerance').value=String(Math.min(.24,tool.diameter/16));}
 if(op==='zContour'){$('areaMode').value='cavity';$('depth').value='0.4';$('meshTolerance').value='0.15';}
 if(op==='scallop'){$('areaMode').value='cavity';$('meshTolerance').value='0.15';$('scallopHeight').value='0.05';$('scallopRefine').checked=false;$('zSlopeMin').value='0';$('zSlopeMax').value='45';}
 if(op==='profile2d'&&model.dxf&&typeof hasClosedProfiles!=='undefined'&&
    !(hasClosedProfiles.get(model.dxf)??dxfPaths(model.dxf).some(path=>path.kind==='closed')))$('areaMode').value='model-lines';
 if(['vcarve','trace'].includes(op)){$('depth').value=op==='vcarve'?'2':'0.5';$('areaMode').value=model.dxf?'dxf-profile':'model-lines';}
 $('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0':'0.4';
 invalidate();
}
function calculateSavedOperations(){
 if(!entries.length){status('Não há operações para serem calculadas. Crie uma operação e adicione-a ao projeto.','info');return;}
 return recalculateProgram();
}
function showProgram(play=false){if(editingDirty)throw Error('Atualize ou descarte a edição antes de simular as selecionadas.');const target=exportTarget();prepareSimulation(target);const program=target;$('passes').textContent=program.operations.reduce((n,e)=>n+(e.result.face?.cutPasses??e.result.paths.length),0).toLocaleString(globalThis.document?.documentElement?.lang||'en');$('points').textContent=(program.rotaryNC?program.operations.reduce((n,e)=>n+e.result.paths.reduce((k,row)=>k+row.length,0),0):program.paths.reduce((n,row)=>n+row.length,0)).toLocaleString(globalThis.document?.documentElement?.lang||'en');$('limits-result').hidden=true;draw();if(play)$('sim-play').click();}
function operationParameters(entry){return {...(entry.parameters??entry.result?.p),pathControl:'continuous',meshMode:'adaptive'};}
function programReady(chosen=selectedEntries()){
 return !rotationPending&&chosen.length>0&&chosen.every((e,i)=>{
  if(!e.result?.paths?.length||e.needsAreaReview||!machineHolderResultMatches(e.result,selectedMachine))return false;
  if(e.result.p?.rotaryFinish?.useRest){
   const ids=e.result.rotarySources;
   if(!i||ids?.length!==i||ids.some((id,j)=>!id||id!==chosen[j].result?.rotaryId))return false;
  }
  return typeof fixtureManager==='undefined'||!fixtureManager?.isResultCurrent||fixtureManager.isResultCurrent(e.result);
 });
}
function checkOperationMetadata(next){
 if(next.length>20)throw Error('Limite de 20 operações por programa.');
 for(const e of next)if(!Number.isInteger(e.toolNumber)||e.toolNumber<1||e.toolNumber>999)throw Error('Número da ferramenta deve ser inteiro de 1 a 999.');
 if(typeof isWrapped==='function'&&next.some(isWrapped)){
  const first=operationParameters(next[0]),stock=first.rotaryFinish??first.cylinderTrace;
  const keys=stock?.mode?['diameter','length','clearance','reverse','mode','offsetX','offsetY','offsetZ','angle','depth']:['diameter','length','clearance','reverse'];
  if(!stock||!next.every(isWrapped)||next.some(e=>{
   const p=operationParameters(e),c=first.rotaryFinish?p.rotaryFinish:p.cylinderTrace;
   return !c||keys.some(k=>stock[k]!==c[k]);
  }))throw Error(first.rotaryFinish?cylTrace.surface.tr('assembly'):cylTrace.t('mixed'));
  if(next.every(e=>e.result?.paths?.length))cylTrace.program(next);
  return;
 }
 if(next.every(e=>e.result?.paths?.length)){if(typeof rotary!=='undefined'&&rotary)rotaryUI.program(next);else createProgram(next);}
}
function saveOperation(options={}){try{
 if(typeof externalBlocked==='function'&&externalBlocked())return false;
 if(worker||cavityWorker||rotationPending||recalculationRun||(!result&&!options.allowPending))return false;
 if(typeof rotary!=='undefined'&&rotary)rotaryUI.ensureApplied();
 if(typeof rotary!=='undefined'&&rotary&&rotaryUI.multi()&&!result)throw Error(rotaryUI.tr('batchFirst'));
 const parameters=result?structuredClone(result.p):captureProjectParameters(),previous=entries.find(e=>e.id===editingId);
 if(previous&&parameters.operation!==operationParameters(previous).operation)throw Error('O tipo da operação salva não pode ser alterado. Crie uma nova operação.');
 if(typeof assembly!=='undefined'&&assembly&&!parameters.assemblyIds?.length)throw Error(assemblyText('pickParts'));
  if(!result&&parameters.rotaryFinish)cylTrace.surface.validate(parameters);
  if(!result)validate(parameters,model);
 // Editing loads a detached metadata copy but shares immutable path rows.
 // A label edit must not make that copy look like a new cutter sweep.
 const unchanged=result&&previous?.result&&result.paths.length===previous.result.paths.length&&
  result.paths.every((path,i)=>path===previous.result.paths[i])&&JSON.stringify(result.p)===JSON.stringify(previous.result.p);
 const entry={id:editingId??nextOperationId,name:$('operation-name').value.trim()||operationNames[parameters.operation],toolNumber:Number($('tool-number').value),selected:previous?.selected!==false,parameters:unchanged?previous.parameters:parameters,needsAreaReview:draftNeedsAreaReview,result:unchanged?previous.result:result?snapshotOperationResult(result):null};
 const added=[entry];
 if(typeof rotary!=='undefined'&&rotary&&editingId===null&&rotaryUI.multi()){
  const batch=rotaryUI.batchRows({...entry,result});
  if(batch.length<2)throw Error(rotaryUI.tr('batchFirst'));
  for(const row of batch.slice(1))added.push({...row,parameters:structuredClone(row.parameters),result:snapshotOperationResult(row.result)});
 }
 const next=editingId===null?entries.concat(added):entries.map(e=>e.id===editingId?entry:e);
 const updated=invalidateMachiningDependencies(next,entries,previous&&!unchanged?[entry.id]:[]);checkOperationMetadata(updated);if(editingId===null)nextOperationId+=added.length;entries=updated;
 if(typeof plungeChoices!=='undefined')plungeChoices.save(entry);
 resetDraft({refresh:false});selectedOperationId=entry.id;draftPending=false;
 $('showpath').checked=true;renderProgram();if(programReady())showProgram();else draw();
 status('Operação salva. '+(entry.result?'Use Simular selecionadas para conferir.':'Use Recalcular operações abaixo da árvore para gerar o percurso.'),'success');return true;
 }catch(e){status(e.message,'error');return false;}}
function confirmOperationLeave(resume){
 const dialog=$('operation-confirm'),editing=editingId!==null;
 $('operation-confirm-title').textContent=editing?'Salvar alterações da operação?':'Adicionar esta operação ao projeto?';
 $('operation-confirm-message').textContent=(result?'O percurso está calculado. ':'Os parâmetros atuais serão salvos com o percurso pendente de cálculo. ')+(editing?'Você pode atualizar a operação salva ou descartar as alterações.':'Adicione para não perder esta programação na árvore de operações.');
 $('operation-confirm-save').textContent=editing?'Atualizar operação':'Adicionar operação';$('operation-confirm-discard').textContent=editing?'Descartar alterações':'Não adicionar';
 $('operation-confirm-save').disabled=!!worker||!!cavityWorker||!!recalculationRun||rotationPending;
 $('operation-confirm-save').onclick=()=>{if(saveOperation({allowPending:true})){dialog.close();resume();}else $('operation-confirm-message').textContent=$('status').textContent;};
 $('operation-confirm-discard').onclick=()=>{resetDraft();draftPending=false;dialog.close();resume();};
 $('operation-confirm-cancel').onclick=()=>dialog.close();
 if(!dialog.open)dialog.showModal();
}
function beforePanelChange(next,{current,resume}){if(projectRestoring)return true;if(current==='library'&&typeof presetLibraryUI!=='undefined'&&presetLibraryUI?.hasUnsavedChanges()){return presetLibraryUI.beforeLeave(()=>{if(beforePanelChange(next,{current,resume}))resume();});}if(next==='reach'||(current==='reach'&&next==='operation'))return true;if((current==='operation'&&next==='library')||(current==='library'&&next==='operation'))return true;if(!['operation','library'].includes(current)||!(editingId!==null?editingDirty:draftPending))return true;confirmOperationLeave(resume);return false;}

function applyParameterInputs(p,{refresh=true}={}){
 if(typeof rotaryUI!=='undefined')rotaryUI?.setSides?.(p.rotarySides);
 if(typeof cylTrace!=='undefined')cylTrace?.fill(p.cylinderTrace,p.rotaryFinish);

 if(typeof cadFaceLoops!=='undefined')cadFaceLoops=[];
 if(p.areaMode==='dxf-profile')dxfProfileIds=(p.dxfProfileIds??[]).slice();
 if(typeof profileLines!=='undefined'){profileLines=structuredClone(p.profileLines??[]);$('profileLineSide').value=p.profileLineSide??'center';}
 if(typeof slotToolUI!=='undefined')slotToolUI?.restore(p);
 if(typeof dovetailJointUI!=='undefined')dovetailJointUI?.restore(p);
 if(typeof formFinishUI!=='undefined')formFinishUI?.restore(p);
 const savedLeads=p.leads;
 if($('contourOrder'))$('contourOrder').value=['contours2d','adaptive3d'].includes(p.operation)?(p.contourOrder??'layer'):'cavity';
 if($('contourMultiLayer')){
  $('contourMultiLayer').checked=p.operation==='contours2d'&&p.contourMultiLayer===true;
  $('contourDepthMode').value=p.contourDepthMode??'fixed';
  $('contourDepth').value=String(p.contourDepth===null?'':p.contourDepth??1);
 }
 // Restoring a vertical operation must never fill its rates from another draft.
 if(p.operation==='profile2d'&&p.profilePassMode==='vertical')
  p={...p,depth:p.depth??null,plunge:p.plunge??null,feed:p.feed??null,profileWidth:p.profileWidth===undefined?0:p.profileWidth};
 // Never recover an axial rate from the milling defaults, a stale editor or
 // a mismatched feed pair in an incomplete draft.
 if(p.operation==='drill'&&p.tool==='flat'){
  const axial=Number.isFinite(p.plunge)&&p.plunge>0&&p.plunge===p.feed?p.plunge:null;
  p={...p,feed:axial,plunge:axial,drillAngle:180};
 }
 // Resolve legacy X/Y before UI defaults can supply zero. Explicit blank drafts
 // stay blank, and an operation snapshot always wins over previous editor data.
 p={...p,parallelAngle:p.parallelAngle===undefined?(p.direction==='y'?90:0):p.parallelAngle,silhouetteSide:p.silhouetteSide??(p.operation==='profile2d'?'outside':'inside'),flutes:p.flutes===undefined?2:p.flutes,libraryToolId:p.libraryToolId??''};
 p={...projectDefaultParameters,profilePassMode:'multiple',profileRampAngle:2,profileRampStep:.5,profileRampFeed:p.profilePassMode==='continuous'?p.plunge:'',profileFinishTurns:1,reach:null,shankDiameter:null,holderDiameter:null,holderLength:null,faceAngle:20,faceMarginX:0,faceMarginY:0,faceExtraPasses:1,faceMultiPass:false,restMachining:false,adaptiveEngagement:false,adaptiveStrategy:null,adaptiveHybrid:false,adaptiveMotion:null,adaptive2dRampAngle:4,adaptive2dStrategy:null,adaptive2dMotion:null,adaptive2dHelixDiameter:null,smoothPath:false,smoothingTolerance:.01,...p,faceSelectionMode:'curved',pathControl:'continuous',meshMode:'adaptive'};
 $('tool').formProfile=p.tool==='form'?structuredClone(p.formProfile):null;
 const toolMessage=$('operation-library-message');if(toolMessage){toolMessage.textContent='';toolMessage.hidden=true;}
 const libraryChoice=$('operation-library-select');
 if(libraryChoice){
  // Restore only the visible library link, never reapply library cutting data
  // over the operation snapshot. A matching T number is not a shared identity.
  libraryChoice.value=Array.from(libraryChoice.options??[]).some(option=>option.value===p.libraryToolId)?p.libraryToolId:'';
  $('operation-library-use').disabled=!libraryChoice.value;
 }
 for(const key of ids)if(p[key]!==undefined)$(key).value=p[key]===null?'':String(p[key]);
 if(p.operation==='chamfer'){
  if(typeof chamferEditor!=='undefined')chamferEditor.restore(p);
  fillChamfer(p);$('trace-segments').checked=!!p.dxfProfileIds?.some(id=>typeof id==='string');
 }
 if(p.operation==='tap'){
  drillHoles=structuredClone(p.drillHoles??[]);fillTapping(p);
 }else if(p.operation==='thread'||p.operation==='bore'||p.operation==='screwSeat'){
  drillHoles=structuredClone(p.drillHoles??[]);fillHoleMilling(p);
  if(p.operation==='screwSeat')fillScrewSeat(p);
 }else if(p.operation==='drill'){
  drillHoles=structuredClone(p.drillHoles??[]);fillDrillCycle(p);
  for(const [id,key,value] of [['drillAngle','drillAngle',118],['drillPeck','drillPeck',4],['drillRetract','drillRetract',2],['drill-safe','safe',10]])$(id).value=p[key]===null?'':String(p[key]??value);
 }else if(typeof drillHoles!=='undefined')drillHoles=[];
 roughing2dDraft={legacy:p.operation==='adaptive2d'&&!p.adaptive2dStrategy,circular:p.adaptive2dCircular};
 $('roughing2dStrategy').value=p.operation==='adaptive2d'?p.adaptive2dStrategy??'engagement':'contour';
 roughing2dDraft.leadStrategy=$('roughing2dStrategy').value;
 $('adaptive2dMotion').value=p.adaptive2dMotion??(roughing2dDraft.legacy?'exact':'hybrid');
 $('adaptive2dHelixDiameter').value=String(p.adaptive2dHelixDiameter??'');
 $('optimizeAdaptiveLinks').checked=p.operation==='adaptive2d'&&p.optimizeAdaptiveLinks===true;
 const adaptive=p.operation==='adaptive3d'&&p.adaptiveEngagement===true;
 $('adaptiveStrategy').value=adaptive?p.adaptiveStrategy??'engagement':'contour';
 roughing3dDraft={strategy:$('adaptiveStrategy').value};
 // Older adaptive projects predate the selector. Their hidden pathControl
 // was always continuous, even when the planner used exact stops.
 $('adaptiveMotion').value=adaptive
  ?p.adaptiveMotion??(p.adaptiveHybrid===true?'hybrid':'exact'):'continuous';
 if($('parallelMultiLayer'))$('parallelMultiLayer').checked=p.operation==='parallel'&&p.parallelMultiLayer===true;
 $('faceMultiPass').checked=!!p.faceMultiPass;$('restMachining').checked=p.operation==='adaptive3d'&&p.restMachining===true;$('smoothPath').checked=p.operation==='parallel'&&p.smoothPath===true;operation=p.operation;const strategyButton=document.querySelector('[data-op="'+operation+'"]');strategyButton.disabled=false;
 strategyButton.loadingStrategy=!refresh;
 try{strategyButton.click();}finally{delete strategyButton.loadingStrategy;}
 if(typeof toolLibrary!=='undefined'&&toolLibrary.refreshPicker){
  toolLibrary.refreshPicker();
  if(libraryChoice){
   libraryChoice.value=Array.from(libraryChoice.options).some(option=>option.value===p.libraryToolId)?p.libraryToolId:'';
   $('operation-library-use').disabled=!libraryChoice.value;
  }
 }
 // Strategy buttons choose convenient defaults; restore the exact saved values afterwards.
 for(const key of ids)if(p[key]!==undefined)$(key).value=p[key]===null?'':String(p[key]);
 if(typeof parallelCADSelection!=='undefined')parallelCADSelection=p.cadParallelFaces?.slice()??null;
 zRegion=['zContour','scallop'].includes(p.operation)?structuredClone(p.zRegion??null):null;zRegionFirst=null;zRegionPicking=false;
 $('zSlopeMin').value=p.zSlopeMin??(p.operation==='scallop'?0:45);$('zSlopeMax').value=p.zSlopeMax??(p.operation==='scallop'?45:90);if($('scallopHeight'))$('scallopHeight').value=p.scallopHeight??.05;
 $('scallopRefine').checked=p.operation==='scallop'&&p.scallopRefine===true;$('zPrecleared').checked=p.zPrecleared===true;
 if(typeof cadSelectedIds!=='undefined')cadSelectedIds=p.cadFaces?.slice()??[];
 if(typeof cadPocketSelection!=='undefined')cadPocketSelection=p.areaMode==='cad-pocket'?structuredClone(p.cadPockets??p.cadPocket??null):null;
 if($('profileOffsetEnabled')){$('profileOffsetEnabled').checked=!!p.profileOffsetEnabled;$('profileOffset').value=p.profileOffset??2;cadProfileSelections=p.areaMode==='cad-profile'?selectedCADProfiles(p):[];}
 if(typeof assemblyTargets!=='undefined'&&assembly)assemblyTargets?.restore(p.assemblyIds);
 selectedFaces=new Set(p.areaFaces??[]);cavitySelections=structuredClone(selectedCavities(p));profileTabPoints=structuredClone(p.profileTabPoints??[]);$('profileTabs').checked=!!p.profileTabs;$('faceMultiPass').checked=!!p.faceMultiPass;$('restMachining').checked=p.operation==='adaptive3d'&&p.restMachining===true;$('smoothPath').checked=p.operation==='parallel'&&p.smoothPath===true;pickingProfileTabs=false;$('cavity-height-mode').value=p.cavityHeightMode??'auto';$('cavity-height').value=String(p.cavityHeight??selectedCavities(p)[0]?.planeZ??0);pickingArea=false;
 // Changing strategies runs a UI refresh with temporary area defaults.
 // Restore XY references only once their original cavities are back.
 if(typeof leadUI!=='undefined')leadUI?.restore(savedLeads);
}
function editOperation(id,force=false){
 if(editingDirty||recalculationRun)return;
 const entry=entries.find(e=>e.id===id);if(!entry)return;
 if(typeof presetLibraryUI!=='undefined'&&presetLibraryUI?.hasUnsavedChanges()){presetLibraryUI.beforeLeave(()=>editOperation(id,force));return;}
 if(!force&&editingId===null&&draftPending){confirmOperationLeave(()=>editOperation(id,true));return;}
 if(operationParameters(entry).operation==='photo')return editPhotoOperation(entry);
 if(typeof materialPresetsUI!=='undefined')materialPresetsUI?.reset();editingId=null;editingDirty=false;if(typeof rotary!=='undefined'&&rotary){
   const p=operationParameters(entry),view=rotary.geometry.pose(p.rotaryAngle);
   indexedFields(view);applyParameterInputs(rotary.geometry.parameters(p,view),{refresh:false});indexedFields(view);
  }else applyParameterInputs(updateSetupParameters(operationParameters(entry),captureSharedSetup()),{refresh:false});
 invalidate({refresh:false});result=entry.result?snapshotOperationResult(entry.result):null;editingId=id;selectedOperationId=id;editingDirty=false;draftPending=false;draftNeedsAreaReview=!!entry.needsAreaReview;$('operation-name').value=entry.name;$('tool-number').value=entry.toolNumber;if(result)prepareSimulation();renderProgram();draw();status(entry.needsAreaReview?(model.dxf?'Vetorização alterada. Selecione novamente os perfis na aba Geometria e confirme a região.':['drill','bore','thread','screwSeat','tap'].includes(operation)?'Modelo atualizado. Revise os furos e as alturas antes de recalcular.':operation==='profile2d'?'Modelo alterado. Revise o contorno e as guias na aba Geometria antes de recalcular.':'STL atualizado. Selecione novamente a região, calcule e atualize esta operação.'):'Operação carregada. Altere, calcule e clique em Atualizar operação.');
 if(typeof plungeChoices!=='undefined')plungeChoices.edit(id);
 // Loading the fields clears the live preview. Restore it only from a valid
 // calculated result, including the stock history for rotary rest machining.
 if((result?.p?.rotaryFinish||result?.p?.cylinderTrace)&&!draftNeedsAreaReview){
  try{cylTrace.verify({...entry,result},true);draw();}
  catch(error){cylTrace.clear();status(error.message,'error');}
 }
 if(typeof camWorkspace!=='undefined')camWorkspace?.open?.('operation',undefined,{force:true});
}
function moveOperation(index,delta){if(editingDirty||recalculationRun||worker||cavityWorker)return;const previousOrder=entries.slice(),hadPaths=result||entries.some(e=>e.result);[entries[index],entries[index+delta]]=[entries[index+delta],entries[index]];entries=invalidateMachiningDependencies(entries,previousOrder);if(machiningPreviewInvalidated(readParameters(),entries,editingId))result=null;markProjectChanged();clearSimulation();renderProgram();if(programReady())showProgram();else if(hadPaths)draw();status('Ordem atualizada. Confira a simulação após calcular todas as operações.');}
function removeOperation(id){if(editingDirty||recalculationRun||worker||cavityWorker)return;entries=invalidateMachiningDependencies(entries.filter(e=>e.id!==id),entries);if(typeof plungeChoices!=='undefined')plungeChoices.retain(entries);if(machiningPreviewInvalidated(readParameters(),entries,editingId))result=null;markProjectChanged();if(selectedOperationId===id){selectedOperationId=null;result=null;}if(editingId===id){resetDraft({refresh:false});draftPending=false;}else clearSimulation();renderProgram();if(programReady())showProgram();else{if(!entries.length&&result)prepareSimulation();draw();}status('Operação removida da sequência.');}
$('export-program').onclick=()=>$('export').click();$('save-operation').onclick=saveOperation;
$('discard-edit').onclick=()=>{resetDraft();draftPending=false;if(programReady())showProgram();status('Edição descartada; a operação salva foi mantida.');};
$('clear-program').onclick=()=>{if(editingDirty)return;entries=[];if(typeof plungeChoices!=='undefined')plungeChoices.retain(entries);selectedOperationId=null;if(editingId!==null){resetDraft();draftPending=false;}else invalidate({operationChanged:false});status('Sequência limpa. Modelo, bloco e zero podem ser alterados.');};
$('simulate-program').onclick=()=>{try{showProgram(true);}catch(e){status(e.message,'error');}};
for(const id of ['operation-name','tool-number'])$(id).addEventListener('input',()=>{const refresh=!!result||editingId!==null&&(!editingDirty||!!sim);if(editingId===null)draftPending=true;else if(refresh){editingDirty=true;clearSimulation();}if(refresh){renderProgram();draw();}else if(id==='tool-number')updateToolNumberWarning();});
let drillHoles=[];
let cadProfileSelections=[],dxfProfileIds=[],profilePreviewCache=null,cadPocketSelection=null;
let cadFaceLoops=[],parallelCADSelection=null,cadSelectedIds=[];
let zRegion=null,zRegionFirst=null,zRegionPicking=false;
let pickingArea=false,selectedFaces=new Set(),cavitySelections=[],cavityWorker=null,faceProjection=null,pointerStart=null;
let outlineKey='',outlineModel=null,draftOutline=null,simulationOutlines=new WeakMap();
function cancelCavityDetection(){
 if(!cavityWorker)return;
 cavityWorker.terminate();cavityWorker=null;$('generate').disabled=false;
 // Switching to zero picking can cancel a search without rendering the program.
 if(typeof updateProjectUI==='function')updateProjectUI();
 status('Busca da cavidade cancelada.');
}
function cavityOutline(selections,displayZ){
 if(!selections.length)return {edges:[],bounds:null};const bounds={min:[Infinity,Infinity],max:[-Infinity,-Infinity]},edges=[];
 for(const selection of selections){const z=displayZ;for(let axis=0;axis<2;axis++){bounds.min[axis]=Math.min(bounds.min[axis],selection.bounds.min[axis]);bounds.max[axis]=Math.max(bounds.max[axis],selection.bounds.max[axis]);}for(const loop of selection.loops)for(let i=0;i<loop.length;i++)edges.push([[...loop[i],z],[...loop[(i+1)%loop.length],z]]);}
 return {edges,bounds};
}
function sameCavitySelection(a,b){return a.planeZ===b.planeZ&&a.loops.length===b.loops.length&&a.loops.every((loop,k)=>loop.length===b.loops[k].length&&loop.every((p,i)=>p[0]===b.loops[k][i][0]&&p[1]===b.loops[k][i][1]));}
function cavityHeightLabel(z){return (Math.abs(z)<.0005?0:z).toFixed(3);}
function updateChamferRegion(){
 if(operation!=='chamfer'||typeof chamferEditor==='undefined')return;
 $('chamferPrepared').checked=false;
 chamferEditor.editRegion(model,readParameters(),currentLimits(),typeof assembly==='undefined'?null:assembly);
}
function removeCavitySelection(index){cavitySelections=cavitySelections.filter((_,i)=>i!==index);updateChamferRegion();if(operation==='profile2d')profileTabPoints=[];invalidate();status('Cavidade retirada. '+cavitySelections.length+' cavidade(s) selecionada(s).','success');}
function draftFaceOutline(){
 if($('areaMode').value==='faces'&&typeof cadSelectedIds!=='undefined'&&cadSelectedIds.length)
  return cadFaceOutline(model,cadSelectedIds,Number($('top').value)||0);
 if(operation==='parallel'&&$('areaMode').value==='faces'&&typeof parallelCADSelection!=='undefined'&&parallelCADSelection)return (model.assemblyParts?assemblyCAD(assembly,model).outline(parallelCADSelection):stepParallelOutline(projectSource,originalModel,model,parallelCADSelection));if($('areaMode').value==='cavity')return cavityOutline(cavitySelections,Number($('top').value)||0);const key=[...selectedFaces].sort((a,b)=>a-b).join(',');if(model!==outlineModel||key!==outlineKey){outlineModel=model;outlineKey=key;draftOutline=faceOutline(model,[...selectedFaces]);}return draftOutline;}
function simulationFaceOutline(p){if(!simulationOutlines.has(p))simulationOutlines.set(p,p.cadFaces?.length?cadFaceOutline(model,p.cadFaces,p.top??0):p.cadParallelFaces?(model.assemblyParts?assemblyCAD(assembly,model).outline(p.cadParallelFaces):stepParallelOutline(projectSource,originalModel,model,p.cadParallelFaces)):p.areaMode==='cavity'?cavityOutline(selectedCavities(p),p.top??0):faceOutline(model,p.areaFaces??[]));return simulationOutlines.get(p);}
function profileGeometryLoops(){
 if($('areaMode').value==='model-lines')return {loops:[]};
 if(model.assemblyParts&&['stock','silhouette'].includes($('areaMode').value)){
  const ids=assemblyTargets?.read()??[];
  if(!ids.length)return {loops:[]};
  const view=assemblyTargetView(model,ids),p=readParameters(),key=JSON.stringify([operation,p.profileOffset,p.profileOffsetEnabled,p.silhouetteSide,p.meshTolerance,p.resolution,p.diameter]);
  if(view.profileKey!==key){
   try{
    if(operation==='adaptive2d'&&hasAssemblySTEP())view.profile={loops:[],boundarySegments:assemblyCAD(assembly,model).boundary(ids)};
    else view.profile=['profile2d','chamfer'].includes(operation)?resolveProfileGeometry(view.target,p):{loops:profileSilhouetteLoops(view.target)};
   }
   catch(error){view.profile={loops:[],error:error.message};}
   view.profileKey=key;
  }
  return view.profile;
 }
 if(operation==='vcarve'){
  if(!model.dxf||!dxfProfileIds.length)return {loops:[]};
  try{
   const regions=vcarveRegions(model.dxf,dxfProfileIds);
   return {regions,loops:regions.flatMap(r=>r.loops)};
  }catch(error){return {loops:[],error:error.message};}
 }
 if(operation==='trace'||operation==='chamfer'&&model.dxf){
  const byId=model.dxf?dxfTracePaths(model.dxf).byId:new Map();
  return {loops:dxfProfileIds.flatMap(id=>byId.get(id)?.chains??[])};
 }
 if(operation==='adaptive2d'&&$('areaMode').value==='silhouette'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)){
  try{return {loops:[],boundarySegments:adaptive2DSTEPFootprint(projectSource,originalModel,model).boundarySegments};}
  catch(error){return {loops:[],error:error.message};}
 }
 if(['profile2d','chamfer'].includes(operation)&&(!['stock','silhouette'].includes($('areaMode').value)||$('profileOffsetEnabled')?.checked)||['contours2d','adaptive2d'].includes(operation)&&model.dxf){
  const p=readParameters(),key=JSON.stringify([p.areaMode,p.areaFaces,p.areaCavities,p.cadProfile,p.cadProfiles,p.dxfProfileIds,p.profileOffset,p.profileOffsetEnabled,p.silhouetteSide,p.meshTolerance,p.resolution,p.diameter]);
  if(profilePreviewCache?.model===model&&profilePreviewCache.key===key)return profilePreviewCache.geometry;
  let geometry;
  try{geometry=resolveProfileGeometry(model,p);}catch(error){let unoffset;try{if(p.profileOffsetEnabled)unoffset=resolveProfileGeometry(model,{...p,profileOffsetEnabled:false});}catch{}geometry={...unoffset,loops:[],error:error.message};}
  profilePreviewCache={model,key,geometry};return geometry;
 }
 let cached=profileSilhouetteCache.get(model);
 if(!cached){try{cached={loops:profileSilhouetteLoops(model)};}catch(error){cached={loops:[],error:error.message};}profileSilhouetteCache.set(model,cached);}
 return cached;
}
function hasAssemblySTEP(){
 const ids=assemblyTargets?.read()??[];
 return model.assemblyParts.some(part=>part.step&&ids.includes(part.id));
}
function facePickerMode(){
 if(!model.dxf&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)){
  if(['profile2d','chamfer'].includes(operation))return 'cad-profile';
  if(['contours2d','adaptive2d'].includes(operation))return 'cad-pocket';
 }
 return 'faces';
}
function selectedLateralForm(){
 return $('tool')?.value==='form'&&isLateralForm({tool:'form',formProfile:$('tool').formProfile});
}
function prepareFormOperation(){
 if(operation==='chamfer')return;
 if(['parallel','zContour'].includes(operation)){
  $('parallelMultiLayer').checked=$('smoothPath').checked=$('zPrecleared').checked=$('scallopRefine').checked=false;
  $('smoothing-tolerance-field').hidden=true;
  if(operation==='parallel')$('depthlabel').style.display='none';
  return;
 }
 $('limitTopRef').value='stock-top';$('limitTopOffset').value='0';
 $('allowance').value='0';
 if(operation==='profile2d'){
  $('profileWidth').value='0';$('profileTabs').checked=false;profileTabPoints=[];
  if(selectedLateralForm()){
   if($('areaMode').value!=='model-lines'){
    profileLines=[];$('profileLineSide').value='center';
    $('profileOffsetEnabled').checked=false;
   }
   $('areaMode').value='model-lines';$('profilePassMode').value='single';
  }
  // Leave Z to Heights. A new profile must not imply a full-depth cut.
  if($('limitBottomRef').value==='spoilboard')$('limitBottomRef').value='stock-bottom';
 }
}
$('form-mill-geometry').onclick=()=>$('edit-form-mill').click();
$('edit-form-mill').onclick=()=>openFormEditor({
 surface:['parallel','zContour'].includes(operation),
 formProfile:$('tool').formProfile,tools:readToolLibrary(appStorage()),trace:operation==='trace'||$('areaMode').value==='model-lines'&&$('profileLineSide').value==='center',
 previewDepth:operation==='trace'?$('depth').valueAsNumber:$('limitBottomRef').value==='stock-top'?-$('limitBottomOffset').valueAsNumber:null,
 shankDiameter:$('shankDiameter').valueAsNumber,
 onApply(profile,geometry){
  if(JSON.stringify(profile)===JSON.stringify($('tool').formProfile))return;
  $('tool').formProfile=profile;
  $('diameter').value=String(2*geometry.radius);
  $('flute').value=String(geometry.height);
  $('libraryToolId').value=$('operation-library-select').value='';
  $('operation-library-use').disabled=true;
  prepareFormOperation();invalidate();
 }
});
function applyRoundoverDepth(){
 const radius=$('cornerRadius').valueAsNumber;
 if($('tool').value!=='roundover'||!(radius>0))return;
 $('limitTopRef').value='stock-top';$('limitTopOffset').value='0';
 $('allowance').value='0';
 if(operation==='profile2d'){
  $('limitBottomRef').value='stock-top';$('limitBottomOffset').value=String(-radius);
  $('profileWidth').value='0';$('profileTabs').checked=false;profileTabPoints=[];
 }else if(operation==='trace'){
  $('depth').value=String(radius);
  $('limitBottomRef').value='stock-bottom';$('limitBottomOffset').value='0';
 }
}
$('roundover-full').onclick=()=>{applyRoundoverDepth();invalidate();};
function updateProfileUI(){
 const vertical=operation==='profile2d'&&$('profilePassMode').value==='vertical';
 const rounding=['trace','profile2d'].includes(operation)&&$('tool')?.value==='roundover';
 const custom=$('tool')?.value==='form'&&['trace','profile2d','parallel','zContour'].includes(operation),lateral=custom&&selectedLateralForm(),surface=custom&&['parallel','zContour'].includes(operation);
 if($('form-mill-panel')){
  $('form-mill-panel').hidden=!custom;
  if(custom){
   $('form-mill-guide').textContent=surface?'Use um perfil convexo sem rolamento. Ative o pré-desbaste ou confirme em Geometria que a região já foi desbastada.':lateral?'Profundidade a partir do ponto mais baixo da montagem, incluindo o rolamento inferior.':operation==='trace'?'A ponta segue o centro do traço. O ponto de compensação só desloca contornos laterais.':'A compensação lateral usa o ponto do perfil. A profundidade é medida na ponta.';
   const info=$('form-mill-reference');
   try{
    const profile=cutterProfile(readParameters());
    info.textContent=surface?'Ø'+(2*profile.radius).toFixed(3)+' × '+profile.height.toFixed(3)+' mm':'R '+profile.referenceRadius.toFixed(3)+' · Z '+(profile.cutLow+profile.referenceHeight).toFixed(3)+' mm';
    if(profile.bearing&&(operation==='trace'||$('profileLineSide').value==='center')){
     const note=document.createElement('p');note.className='hint';
     note.textContent='Na borda, a compensação automática soma 0,002 mm ao raio do rolamento. Confira a folga real da montagem.';info.append(note);
    }
   }catch{info.textContent='Defina a geometria em Editar perfil.';}
  }
 }
 if($('roundover-panel')){
  $('roundover-panel').hidden=!rounding;
  $('depth').step=rounding||custom||vertical?'any':'0.1';
  $('depth').min=vertical?'0.001':'0.1';
  $('plunge').min=vertical?'0.001':'1';
  $('plunge').step=vertical?'any':'1';
  $('limitBottomOffset').step=rounding||custom?'any':'0.1';
  if(rounding){
   const radius=$('cornerRadius').valueAsNumber;
   const thickness=model.size[2]+Number($('top').value)+Number($('bottomMargin').value);
   $('roundover-full').disabled=!(radius>0)||radius>thickness+1e-9;
   $('roundover-radius').textContent=radius>0?'R '+radius+' mm':'';
   $('roundover-guidance').textContent=radius>thickness+1e-9?'O raio da fresa excede a espessura disponível. Use uma profundidade menor ou uma fresa menor.':operation==='trace'?'A ponta segue o centro do traço e cria um sulco com bordas arredondadas. Ajuste a profundidade até o raio da fresa.':'Arredonde a borda superior já preparada. A ponta segue o contorno com compensação pelo raio da ponta. Para um arredondamento parcial, ajuste o limite inferior em Alturas.';
  }
 }
 const chamfer=operation==='chamfer',active=operation==='profile2d',enabled=$('profileTabs').checked,position=$('profileTabPosition').value,inside=$('silhouetteSide').value==='inside';
 const roughing=operation==='contours2d',pocket=roughing||operation==='adaptive2d',vectorPocket=pocket&&!!model.dxf,multiple=roughing&&!!$('contourMultiLayer')?.checked,cadPocket=pocket&&$('areaMode').value==='cad-pocket';
 if($('contour-order-field'))$('contour-order-field').hidden=!roughing&&operation!=='adaptive3d';
 if($('contour-depth-fields')){
  $('contour-depth-fields').hidden=!vectorPocket;
  $('contour-depth-fixed').hidden=!vectorPocket||$('contourDepthMode').value!=='fixed';
  $('contour-height-field').hidden=$('contour-previous-note').hidden=vectorPocket||multiple||cadPocket;
  if(roughing){$('depthlabel').style.display=multiple?'block':'none';$('depth-caption').textContent='Passo vertical · mm';}
 }
 $('silhouette-side-field').hidden=!(active||chamfer&&!$('chamferAutoSide').checked&&$('areaMode').value!=='model-lines'||pocket&&$('areaMode').value==='silhouette');
 const review=$('project-area-confirm');if(review)review.textContent='Confirmar região revisada';
 if(['vcarve','trace'].includes(operation)){
  $('depthlabel').style.display='block';$('depth-caption').textContent=operation==='vcarve'?'Profundidade máxima do entalhe · mm':'Profundidade a partir do topo do bloco · mm';
  $('step-field').hidden=$('direction-field').hidden=$('allowance-field').hidden=$('surface-hint').hidden=true;
 }
 $('profile-fields').hidden=!active;$('profile-geometry').hidden=!active;$('common-area-fields').hidden=['drill','bore','thread','screwSeat','tap'].includes(operation);
 $('area-usage-hint').hidden=['vcarve','trace','chamfer'].includes(operation)||active||cadPocket||operation==='adaptive2d'&&!!model.dxf;
 const vector=!!model.dxf,area=$('areaMode');
 if(operation==='trace'&&!vector)area.value='model-lines';
 if(active&&(lateral||['dovetail','t-slot','keyhole'].includes($('tool')?.value)))area.value='model-lines';
 if(vector&&(chamfer||active&&area.value!=='model-lines'||pocket||['vcarve','trace'].includes(operation)))area.value='dxf-profile';
 const faceModes=['faces','cad-profile','cad-pocket'];
 const faceMode=faceModes.includes(area.value)?area.value:facePickerMode();
 for(const value of faceModes){
  const option=area.querySelector?.('option[value="'+value+'"]');
  if(option)option.hidden=value!==faceMode;
 }
 const vectorOption=area.querySelector?.('option[value="dxf-profile"]');if(vectorOption)vectorOption.hidden=!vector;
 $('pick-dxf-profile').hidden=!vector;
 if($('vcarve-legend'))$('vcarve-legend').hidden=operation!=='vcarve';
 if($('trace-segments-field'))$('trace-segments-field').hidden=!vector||operation!=='trace'&&!chamfer;
 $('pick-dxf-profile').textContent=operation==='vcarve'?(pickingArea?'Concluir seleção':'Selecionar regiões fechadas'):operation==='trace'||chamfer?(pickingArea?'Concluir seleção':'Selecionar traços'):pickingArea?'✓ Concluir perfis':'Selecionar perfis vetoriais';
 $('pick-dxf-profile').setAttribute('aria-pressed',String(vector&&pickingArea));
 const silhouette=$('pick-silhouette');
 silhouette.hidden=vector||['zContour','scallop'].includes(operation);
 silhouette.setAttribute('aria-pressed',String(!vector&&area.value==='silhouette'));
 $('pick-curved-boundary').hidden=vector;
 $('pick-cavity').hidden=vector;
 $('profile-area-mode').hidden=vector;
 const stock=area.querySelector?.('option[value="stock"]');if(stock)stock.hidden=active||chamfer||['zContour','scallop'].includes(operation);
 const silhouetteOption=area.querySelector?.('option[value="silhouette"]');if(silhouetteOption)silhouetteOption.hidden=['zContour','scallop'].includes(operation);
 $('profile-offset-field').hidden=!$('profileOffsetEnabled').checked;
 $('profile-side-label').textContent=chamfer&&vector?'Lado dos perfis fechados':(active||chamfer)&&area.value!=='silhouette'?'Lado do contorno':'Lado da silhueta';
 if(active){
  const mode=$('profilePassMode').value,continuous=mode==='continuous';
  const compatible=area.value!=='model-lines'&&['flat','bull','tapered-flat'].includes($('tool').value);
  $('profile-ramp-option').disabled=!compatible;
  const closed=['silhouette','faces','cavity','cad-profile','dxf-profile'].includes(area.value);
  const xyz=typeof camWorkspace!=='undefined'&&camWorkspace?.currentWorkbench?.()==='xyz'&&!model.assemblyParts&&!(typeof rotary!=='undefined'&&rotary);
  $('profile-vertical-option').disabled=!xyz||!closed||$('tool').value!=='flat'||$('profileWidth').valueAsNumber!==0||!!$('lead-enabled')?.checked;
  $('profile-vertical-note').hidden=!vertical;
  $('profile-vertical-feed-note').hidden=Number($('plunge').value)>0;
  $('profile-angle-field').hidden=vertical;
  $('profileWidth').readOnly=vertical&&$('profileWidth').valueAsNumber===0;
  $('profile-ramp-fields').hidden=!continuous||!compatible;
  $('profile-ramp-incompatible').hidden=compatible||!continuous;
  $('profile-angle-caption').textContent=continuous?'Ângulo máximo da rampa · °':'Ângulo da rampa · °';
  $('depthlabel').style.display=mode==='multiple'||vertical?'block':'none';
  $('step-field').hidden=!(Number($('profileWidth').value)>0);
  $('profile-silhouette-status').textContent='Silhueta inteira selecionada · corte pelo lado '+(inside?'interno.':'externo.');
 }
 $('profile-tab-fields').hidden=rounding||custom||!enabled;$('profile-tab-spacing-field').hidden=position!=='distance';$('profile-tab-count-field').hidden=position!=='count';$('profile-tab-manual').hidden=position!=='manual';
 if(typeof updateDrillingUI==='function')updateDrillingUI();
 if(!active||!enabled||position!=='manual')pickingProfileTabs=false;
 $('profile-pick-tabs').textContent=pickingProfileTabs?'✓ Concluir guias':'Selecionar guias na vista 3D';$('profile-pick-tabs').setAttribute('aria-pressed',String(pickingProfileTabs));$('profile-clear-tabs').disabled=!profileTabPoints.length;
 $('profile-tab-summary').textContent=profileTabPoints.length?profileTabPoints.length+' guia(s) manual(is).':'Selecione os pontos no contorno.';
 const list=$('profile-tab-list');list.replaceChildren();
 if(active&&enabled&&position==='manual')profileTabPoints.forEach((point,index)=>{const row=document.createElement('div'),info=document.createElement('span'),remove=document.createElement('button');row.className='cavity-item';info.textContent='Guia '+(index+1)+' · X '+point[0].toFixed(2)+' · Y '+point[1].toFixed(2);remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remover guia '+(index+1));remove.onclick=()=>{profileTabPoints=profileTabPoints.filter((_,i)=>i!==index);invalidate();};row.append(info,remove);list.append(row);});
}
function setProfileTabPicking(active){
 if(active&&typeof assemblyTargets!=='undefined')assemblyTargets?.stop();
 if(operation!=='profile2d')return;
 if(active){cancelCavityDetection();pickingArea=false;setZeroPicking(false);clearSimulation();$('profileTabs').checked=true;$('profileTabPosition').value='manual';yaw=-workAxisAngle();pitch=Math.PI/2;roll=0;}
 pickingProfileTabs=active;updateAreaUI();draw();
 if(active)status('Clique perto do contorno externo para posicionar as guias. Clique novamente na marca para retirar.');
}
function profileNearestPoint(seed,loops){
 let nearest=null,distance=Infinity;
 for(const loop of loops)for(let i=1;i<loop.length;i++){const a=loop[i-1],b=loop[i],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((seed[0]-a[0])*dx+(seed[1]-a[1])*dy)/length)):0,point=[a[0]+t*dx,a[1]+t*dy],d=Math.hypot(seed[0]-point[0],seed[1]-point[1]);if(d<distance){distance=d;nearest=point;}}
 return {point:nearest,distance};
}
function pickProfileTabAt(x,y){
 if(!faceProjection)return;
 if(Math.abs(Math.cos(pitch))>1e-6){status('Use a vista Topo para selecionar as guias.');return;}
 const z=Number($('top').value)||0,a=faceProjection([0,0,z]),b=faceProjection([1,0,z]),c=faceProjection([0,1,z]),ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
 if(Math.abs(det)<1e-9)return;
 const seed=[((x-a[0])*vy-(y-a[1])*vx)/det,(ux*(y-a[1])-uy*(x-a[0]))/det],loops=profileGeometryLoops(),nearest=profileNearestPoint(seed,loops.loops);
 if(!nearest.point){status(loops.error??'Não foi possível encontrar o contorno externo.','error');return;}
 const screen=faceProjection([...nearest.point,z]);if(Math.hypot(screen[0]-x,screen[1]-y)>24){status('Clique mais perto da linha rosa do contorno externo.');return;}
 const existing=profileTabPoints.findIndex(point=>{const p=faceProjection([...point,z]);return Math.hypot(p[0]-x,p[1]-y)<12;});
 if(existing>=0)profileTabPoints=profileTabPoints.filter((_,index)=>index!==existing);else{if(profileTabPoints.length>=1000){status('Use no máximo 1000 guias manuais.','error');return;}profileTabPoints.push(nearest.point);}
 invalidate();status(existing>=0?'Guia removida.':'Guia adicionada. Continue selecionando ou conclua.','success');
}
function drawProfileGeometry(project,line){
 if(operation==='chamfer'&&typeof chamferEditor!=='undefined'&&chamferEditor.paint(ctx,project,line,model,lineSourceOptions(),pickingArea,cadFaceLoops,!!result?.chamfer&&$('showpath').checked))return;
 if(['profile2d','chamfer','trace'].includes(operation)&&$('areaMode').value==='model-lines'){
  if(operation==='chamfer'&&result?.chamfer&&!pickingArea&&$('showpath').checked)return;
  profileArrows=drawContourLines(ctx,model,lineSourceOptions(),project,line,pickingArea,profileLines,readParameters(),currentLimits()?.bottom);
  return;
 }
 const geometry=profileGeometryLoops(),info=$('profile-silhouette-status'),z=Number($('top').value)||0;
 const pickingCAD=['profile2d','chamfer'].includes(operation)&&pickingArea&&$('areaMode').value==='cad-profile';
 const drawLoop=(loop,height,color,width)=>{for(let i=1;i<loop.length;i++)line([...loop[i-1],height],[...loop[i],height],color,width);};
 if(pickingCAD)for(const profile of cadFaceLoops)drawLoop([...profile.points,profile.points[0]],profile.z,'#79b9e6',2);
 if(model.dxf)for(const path of dxfPaths(model.dxf))for(const chain of path.chains)drawLoop(chain,0,path.kind==='closed'?'#79b9e6':'#e4a552',1);
 if(operation==='vcarve'){
  const polygon=points=>{
   points.forEach(([x,y],i)=>{const q=project([x,y,z]);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.closePath();
  };
  for(const region of geometry.regions??[]){
   ctx.beginPath();for(const loop of region.loops)polygon(loop);
   ctx.fillStyle='rgba(210,85,175,.35)';ctx.fill('evenodd');
  }
  if(result?.vcarve){
   ctx.fillStyle='rgba(255,146,34,.85)';
   for(const map of result.vcarve.maps){
    ctx.beginPath();for(const [x,y,X,Y] of map.spans)polygon([[x,y],[X,y],[X,Y],[x,Y]]);ctx.fill();
   }
   if($('showpath').checked)for(const row of result.paths)for(let i=1;i<row.length;i++){
    const level=Math.min(1,(z-(row[i-1][2]+row[i][2])/2)/result.p.depth);
    line(row[i-1],row[i],'hsl('+(180+85*level)+' 90% 65%)',2);
   }
  }
 }
 if(geometry.profiles&&$('profileOffsetEnabled').checked)for(const profile of geometry.profiles)drawLoop(profile.original,profile.z??z,'#8bcaff',1);
 for(const [a,b] of geometry.boundarySegments??[])line([...a,z],[...b,z],'#ffb6f2',2);
 const drawingZ=operation==='chamfer'?currentLimits()?.top??z:z;
 geometry.loops.forEach((loop,index)=>drawLoop(loop,geometry.profiles?.[index].z??drawingZ,'#ffb6f2',2));
 if(operation==='chamfer'&&model.dxf){
  const paths=dxfTracePaths(model.dxf).byId;
  for(const id of dxfProfileIds){
   const path=paths.get(id);
   if(path?.kind==='open')for(const chain of path.chains)drawChamferArrow(ctx,project,chain,drawingZ);
  }
 }
 if(operation==='trace'&&model.dxf&&$('tool').value==='keyhole'&&$('slotMode').value==='hanger')
  drawHangerEntries(ctx,project,drawLoop,model.dxf,dxfProfileIds,dxfTracePaths(model.dxf).byId,readParameters(),z);
 if(operation==='trace'&&model.dxf&&$('tool').value==='form'&&$('tool').formProfile?.bearing){
  const p=readParameters(),paths=dxfTracePaths(model.dxf).byId;
  for(const id of dxfProfileIds){
   try{
    const chain=dovetailChannel(model.dxf,paths.get(id));
    const [dx,dy]=formLateralShift(chain,model.size,p);
    if(dx||dy)drawLoop(chain.map(([x,y])=>[x+dx,y+dy]),z,'#ffcf60',2);
   }catch{/* Invalid selections are reported by the planner. */}
  }
 }
 if(operation==='vcarve')for(const region of geometry.regions??[]){
  for(const loop of region.loops.slice(1))drawLoop(loop,z,'#78ebb5',2);
  ctx.setLineDash([4,3]);
  for(const island of region.islands)drawLoop(island.points,z,'#78ebb5',2);
  ctx.setLineDash([]);
 }
 if(operation==='profile2d')info.classList.toggle('profile-preview-warning',!!geometry.error&&!pickingCAD);
 if(!geometry.loops.length){if(operation==='profile2d')info.textContent=pickingCAD?cadContourFacePrompt(cadFaceLoops):geometry.error??'Silhueta indisponível.';return;}
 if(operation==='profile2d'&&geometry.original)info.textContent=geometry.circle
  ?'Diâmetro alvo: '+(2*geometry.circle.radius).toFixed(3)+' mm'
  :$('profileOffsetEnabled').checked?'Contorno original em azul · contorno com offset em rosa.':geometry.loops.length>1?'Contornos selecionados: '+geometry.loops.length:'Contorno selecionado em rosa.';
 if(operation!=='profile2d'||!$('profileTabs').checked||$('profileTabPosition').value!=='manual')return;
 ctx.font='bold 11px sans-serif';
 profileTabPoints.forEach((point,index)=>{const p=project([...point,z]);ctx.beginPath();ctx.arc(p[0],p[1],6,0,Math.PI*2);ctx.fillStyle='#ffd678';ctx.fill();ctx.strokeStyle='#243444';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffd678';ctx.fillText(String(index+1),p[0]+8,p[1]-5);});
}
$('pick-silhouette').onclick=()=>{
 if(model.dxf)return;
 if(operation==='chamfer'){
  $('chamferPrepared').checked=false;profileLines=[];chamferEditor.reset();
 }
 cancelCavityDetection();selectedFaces.clear();cavitySelections=[];cadProfileSelections=[];if(typeof cadPocketSelection!=='undefined')cadPocketSelection=null;
 if(typeof parallelCADSelection!=='undefined')parallelCADSelection=null;
 if(typeof cadSelectedIds!=='undefined')cadSelectedIds=[];
 $('areaMode').value='silhouette';pickingArea=false;if(typeof cadFaceLoops!=='undefined')cadFaceLoops=[];pickingProfileTabs=false;invalidate();
 status('Silhueta inteira da peça selecionada.','success');
};
$('profile-pick-tabs').onclick=()=>setProfileTabPicking(!pickingProfileTabs);
$('profile-clear-tabs').onclick=()=>{profileTabPoints=[];invalidate();status('Guias manuais removidas desta operação.','success');};
function updateAreaUI(){
 if(typeof leadUI!=='undefined'&&leadUI){leadUI.sync();camWorkspace?.syncLinkingTab?.();}
 if(typeof assemblyTargets!=='undefined')assemblyTargets?.sync();
 updateProfileUI();
 if(typeof leadUI!=='undefined'&&leadUI?.syncDovetail)
  leadUI.syncDovetail(model,$('tool').value==='dovetail'&&leadUI.available()?readParameters():null);
 const mode=$('areaMode').value,cavity=mode==='cavity',faces=mode==='faces';
 const sharedCAD=faces&&['adaptive3d','parallel','zContour','scallop'].includes(operation)&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)&&model.cadFaceRanges?.length;
 const cadParallel=faces&&operation==='parallel'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step);
 const sharedCount=sharedCAD&&typeof cadSelectedIds!=='undefined'?(cadSelectedIds.length??0):0;
 const legacyCount=cadParallel&&typeof parallelCADSelection!=='undefined'?(parallelCADSelection?.length??0):0;
 const cadCount=sharedCount||legacyCount,selected=cavity?cavitySelections.length>0:selectedFaces.size>0||cadCount>0;
 $('area-clear').hidden=false;$('area-clear').disabled=!cadCount&&!selectedFaces.size&&!cavitySelections.length&&!cavityWorker&&!(model.dxf&&dxfProfileIds.length)&&!(['profile2d','chamfer'].includes(operation)&&mode==='cad-profile'&&cadProfileSelections.length)&&!(mode==='cad-pocket'&&typeof cadPocketSelection!=='undefined'&&cadPocketSelection);
 $('area-clear').textContent='Limpar todas as seleções';
 $('area-clear').disabled&&=!(['zContour','scallop'].includes(operation)&&zRegion);
 const pickingCADCavity=pickingArea&&mode==='cad-pocket'&&$('pick-cavity').dataset.cadPicking==='true';
 const pickingFaces=pickingArea&&!pickingCADCavity&&['faces','cad-profile','cad-pocket'].includes(mode);
 $('pick-curved-boundary').textContent=pickingFaces?'✓ Concluir faces':'◒ Limitar por faces';$('pick-curved-boundary').setAttribute('aria-pressed',String(pickingFaces));$('curved-face-fields').hidden=!faces||!!(sharedCAD||cadParallel);
 $('pick-cavity').textContent=cavityWorker?'✕ Cancelar busca':pickingArea&&(cavity||pickingCADCavity)?'✓ Concluir ('+(pickingCADCavity?[].concat(cadPocketSelection??[]).length:cavitySelections.length)+')':'◎ Limitar por cavidade';$('pick-cavity').setAttribute('aria-pressed',String(pickingArea&&(cavity||pickingCADCavity)));
 $('cavity-fields').hidden=!cavity;$('cavity-height-field').hidden=$('cavity-height-mode').value!=='manual';
 const outline=draftFaceOutline(),bounds=outline?.bounds;
 const activeCAD=['profile2d','chamfer'].includes(operation)&&mode==='cad-profile',summary=$('area-summary');
 summary.hidden=operation==='profile2d'&&faces&&selected&&!!bounds;
 summary.textContent=summary.hidden?'':typeof assembly!=='undefined'&&assembly&&operation!=='face'&&(mode==='stock'||mode==='silhouette'&&$('silhouetteSide').value!=='outside')?assemblyText('stockParts'):mode==='stock'?'Área completa do bloco.':mode==='silhouette'?['contours2d','adaptive2d'].includes(operation)?$('silhouetteSide').value==='outside'?'Fora da silhueta, até os limites do bloco.':'Dentro da silhueta da peça inteira.':'Silhueta da peça inteira. Para regiões internas, use Cavidades por clique.':cavity?selected?cavitySelections.length+' cavidade(s) selecionada(s) · '+cavitySelections.reduce((n,c)=>n+c.loops.length-1,0)+' ilha(s) preservada(s). Todas usam os parâmetros desta operação.':'Clique dentro de cada abertura na vista superior para adicionar cavidades. Clique novamente na mesma cadeia para retirar.':selected&&bounds?'Contorno da seleção: '+(bounds.max[0]-bounds.min[0]).toFixed(2)+' × '+(bounds.max[1]-bounds.min[1]).toFixed(2)+' mm em XY. A fresa fica dentro do contorno rosa.':'Nenhuma face selecionada. Clique nas faces planas ou curvas para acrescentar seus contornos.';
 const list=$('cavity-list');list.hidden=!cavity||!selected;list.replaceChildren();if(cavity)cavitySelections.forEach((selection,index)=>{const row=document.createElement('div'),info=document.createElement('span'),remove=document.createElement('button');row.className='cavity-item';info.textContent='Cavidade '+(index+1)+' · '+(selection.bounds.max[0]-selection.bounds.min[0]).toFixed(2)+' × '+(selection.bounds.max[1]-selection.bounds.min[1]).toFixed(2)+' mm · Z'+cavityHeightLabel(selection.planeZ)+(selection.clippedToModelBounds?' · até a borda da peça':'');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remover cavidade '+(index+1));remove.title='Remover cavidade '+(index+1);remove.onclick=()=>removeCavitySelection(index);row.append(info,remove);list.append(row);});
 $('area-message').hidden=!pickingArea;$('area-message').textContent=cavityWorker?'Buscando a abertura da cavidade… Use Cancelar busca ou Esc para interromper.':cavity?'Vista superior: clique nas aberturas para adicionar ou retirar. '+cavitySelections.length+' cavidade(s) selecionada(s). Concluir ou Esc para terminar.':'Clique nas faces planas ou curvas para adicionar ou retirar. A seleção segue as superfícies conectadas até as quinas. Concluir faces ou Esc para terminar.';
 if(sharedCAD&&!legacyCount){
  if(sharedCount){
   if(!bounds)summary.textContent=outline?.error??'As faces CAD selecionadas não formam uma área no plano XY da montagem.';
   else{
    const label=document.createElement('span');label.textContent='Faces CAD selecionadas';
    const note=document.createElement('span');note.textContent='Limite rosa no topo do bloco · projeção da superfície CAD amostrada.';
    summary.replaceChildren(label,' · '+sharedCount+' · '+(bounds.max[0]-bounds.min[0]).toFixed(2)+' × '+(bounds.max[1]-bounds.min[1]).toFixed(2)+' mm em XY. ',note);
    if(Number.isFinite(model.cadTessellationToleranceMM)){
     const tolerance=document.createElement('span');tolerance.textContent='Tolerância da malha CAD';
     summary.append(' ',tolerance,' · '+reportMillimeters(model.cadTessellationToleranceMM)+' mm.');
    }
    if(outline.zeroAreaIds.length){
     const zero=document.createElement('span');zero.textContent=' Algumas faces selecionadas não têm área em XY.';
     summary.append(zero);
    }
   }
  }else summary.textContent='Clique nas faces CAD para definir o limite XY.';
  $('area-message').textContent='Clique nas faces CAD de qualquer vista para incluir ou remover. Concluir faces ou Esc termina a seleção.';
 }else if(cadParallel){
  if(cadCount){const label=document.createElement('span');label.textContent='Faces CAD selecionadas';summary.replaceChildren(label,' · '+cadCount);}
  else if(!selectedFaces.size)summary.textContent='Clique nas faces CAD para definir o limite XY.';
  $('area-message').textContent=sharedCAD&&legacyCount?'Limpe a seleção CAD anterior para selecionar faces de qualquer vista.':'Clique nas faces CAD para incluir ou remover. Concluir faces ou Esc termina a seleção.';
 }
 if(faces&&operation==='parallel'&&projectSource?.format==='iges')$('area-message').textContent='Este arquivo IGES usa a malha importada para selecionar faces e calcular o contato.';
 if(mode==='dxf-profile'){
  $('area-summary').textContent='Perfis vetoriais selecionados: '+dxfProfileIds.length;
  if(operation==='vcarve'){
   const geo=profileGeometryLoops(),count=(geo.regions??[]).reduce((n,r)=>n+r.holes.length,0);
   summary.textContent=geo.error??('Regiões selecionadas · '+dxfProfileIds.length+' / Furos preservados · '+count+' / Ilhas preservadas · '+(geo.regions??[]).reduce((n,r)=>n+r.islands.length,0));
  }
  $('area-message').textContent=operation==='vcarve'?'Clique dentro da região preenchida. Os furos ficam vazios.':['trace','chamfer'].includes(operation)?'Clique no traço para incluir ou retirar. A seleção fica rosa. Em junções, clique longe do vértice.':'Clique numa linha azul para selecionar o perfil. Linhas laranja indicam caminhos abertos ou ramificados.';
 }
 if(mode==='silhouette'&&operation==='adaptive2d'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)){
  const geometry=profileGeometryLoops();
  if(geometry.error)summary.textContent=geometry.error;
 }
 if(mode==='cad-pocket'){
  const floors=cadPocketSelection?[].concat(cadPocketSelection):[],floor=floors[0],origin=currentOrigin();
  const prompt=operation==='contours2d'?'Clique nos fundos planos para adicionar ou remover bolsões. Conclua a seleção quando terminar.':pickingCADCavity?'Clique no fundo plano do bolsão na vista superior.':'Clique no fundo plano visível do bolsão.';
  summary.textContent=prompt;
  if(operation==='contours2d'&&floor&&origin){
   const title=document.createElement('span');title.textContent='Fundos CAD selecionados';
   summary.replaceChildren(title,' · '+floors.length);
   list.hidden=false;
   floors.forEach((item,index)=>{
    const row=document.createElement('div'),info=document.createElement('span'),remove=document.createElement('button');
    row.className='cavity-item';
    info.textContent=(index+1)+' · '+item.bounds.max.map((v,i)=>(v-item.bounds.min[i]).toFixed(2)).join(' × ')+' mm · Z'+(item.planeZ-origin.position[2]).toFixed(3);
    remove.type='button';remove.textContent='×';remove.title='Remover cavidade '+(index+1);
    remove.setAttribute('aria-label',remove.title);
    remove.onclick=()=>{
     const rest=floors.filter(f=>f!==item);
     cadPocketSelection=rest.length>1?rest:rest[0]??null;
     invalidate();
    };
    row.append(info,remove);list.append(row);
   });
  }else if(floor&&origin){
   const label=document.createElement('span'),islands=document.createElement('span');
   label.textContent='Fundo CAD';islands.textContent='ilha(s)';
   summary.replaceChildren(label,' · G54 Z'+(floor.planeZ-origin.position[2]).toFixed(3)+' mm · '+(floor.loops.length-1)+' ',islands);
  }
  $('area-message').textContent=prompt;
 }
 list.setAttribute('aria-label','Cavidades selecionadas');
 if(activeCAD){
  const prompt=cadContourFacePrompt(cadFaceLoops);
  $('area-summary').textContent=cadProfileSelections.length?'Perfis CAD selecionados: '+cadProfileSelections.length:prompt;
  $('area-message').textContent=prompt;
  if(pickingArea&&cadFaceLoops.length>1){
   list.hidden=false;list.setAttribute('aria-label','Perfis CAD disponíveis');
   const originZ=currentOrigin()?.position[2]??0;
   cadFaceLoops.forEach((profile,index)=>{
    const row=document.createElement('div'),label=document.createElement('span'),button=document.createElement('button');
    const selected=cadProfileSelections.some(item=>sameCADContourProfile(item,profile));
    row.className='cavity-item';button.type='button';button.setAttribute('aria-pressed',String(selected));
    if(profile.circle)label.textContent='Ø'+(2*profile.circle.radius).toFixed(2)+' mm';
    else{
     const x=profile.points.map(point=>point[0]),y=profile.points.map(point=>point[1]);
     label.textContent=(index+1)+' · '+(Math.max(...x)-Math.min(...x)).toFixed(2)+' × '+(Math.max(...y)-Math.min(...y)).toFixed(2)+' mm';
    }
    label.append(' · G54 Z'+(profile.z-originZ).toFixed(3)+' mm');
    label.id='cad-loop-option-'+index;
    button.textContent=selected?'Remover':'Selecionar';button.setAttribute('aria-describedby',label.id);
    button.onclick=()=>{pickCADProfileAt(null,null,profile);list.children[index]?.querySelector('button')?.focus({preventScroll:true});};
    row.append(label,button);list.append(row);
   });
  }
 }
 $('boundary-legend').hidden=!['faces','cavity'].includes(mode)||!selected;
 if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&pickingArea&&typeof drillHoles!=='undefined')$('area-message').textContent='Clique na aresta de um círculo para selecionar o centro.';
 if(typeof syncProfileLineUI==='function'){
  const available=operation==='profile2d'&&$('profilePassMode').value!=='vertical'&&allowsDovetailTool()||(operation==='chamfer'||operation==='trace'&&!model.assemblyParts)&&!model.dxf,required=available&&operation==='profile2d'&&(isUndercutTool($('tool').value)||$('tool').value==='form'&&selectedLateralForm());
  if(available&&model.dxf&&hasClosedProfiles.get(model.dxf)===false)$('pick-dxf-profile').hidden=true;
  syncProfileLineUI(available,mode==='model-lines',required,mode==='model-lines'&&pickingArea,profileLines,operation==='trace'&&!model.dxf,operation==='chamfer'&&$('chamferAutoChain').checked);
  if(operation==='chamfer'){
   $('allowance-field').hidden=false;
   const hasLines=profileLines.length>0,hasCAD=cadProfileSelections.length>0;
   if(mode==='cad-profile'||mode==='model-lines'){
    if(hasLines||hasCAD)$('area-clear').disabled=false;
    if(!$('chamferAutoSide').checked){
     if(hasCAD)$('silhouette-side-field').hidden=false;
     if(hasLines)$('chamfer-line-field').hidden=false;
    }
   }
   if(mode==='model-lines'){
    $('area-message').hidden=!pickingArea;
    $('area-message').textContent='Selecione arestas horizontais na mesma altura. No STEP, também é possível selecionar arcos.';
   }
  }
 }
 if(['zContour','scallop'].includes(operation)){
  $('zSlopeMin').min=operation==='scallop'?'0':'1';$('zSlopeMax').max=operation==='scallop'?'85':'90';
  $('pick-curved-boundary').hidden=operation==='zContour'&&(!(model.assemblyParts?hasAssemblySTEP():projectSource?.step)||!model.cadFaceRanges?.length);
  $('cavity-fields').hidden=true;$('area-usage-hint').hidden=true;
  $('profile-area-mode').hidden=true;
  $('area-summary').hidden=true;
  if(zRegionPicking)$('area-message').hidden=true;
  $('z-pick-region').setAttribute('aria-pressed',String(zRegionPicking));
  const limits=currentLimits(),p=readParameters();
  let count=0;try{if(limits)count=zContourHighlight(model,p,limits).size;}catch{}
  const hint=$('z-contour-selection');
  hint.textContent=zRegionPicking?(zRegionFirst?'Clique no canto oposto.':'Clique no primeiro canto da região na vista superior.'):operation==='scallop'?'Escolha uma cavidade, faces ou uma região XY.':'Escolha uma cavidade, faces STEP ou uma região XY.';
  if(!zRegionPicking&&count){const label=document.createElement('span');label.textContent='Facetas no intervalo de inclinação';hint.replaceChildren(label,' · '+count);}
 }
 if(typeof chamferEditor!=='undefined'){
  if(operation==='chamfer'){
   $('trace-segments-field').hidden=true;
   chamferEditor.sync(model,readParameters(),version,{
    limits:currentLimits(),origin:currentOrigin(),job:{machine:selectedMachine,fixtures:fixtureManager?.getFixtures()??[]}
   },lineSourceOptions());
  }else chamferEditor.reset();
 }
 const zFields=$('z-contour-geometry');if(zFields)zFields.hidden=!['zContour','scallop'].includes(operation);
 const preclear=$('finishing-preclear');
 if(preclear)preclear.hidden=$('tool').value==='form'&&$('form-auto-rough')?.checked||
  !['zContour','scallop'].includes(operation)&&!(operation==='parallel'&&['barrel','form'].includes($('tool').value));
 if(pickingProfileTabs){$('area-message').hidden=false;$('area-message').textContent='Clique perto do contorno rosa para adicionar uma guia. Clique na marca para retirar. Concluir ou Esc para terminar.';}
}
function setAreaPicking(active,mode=$('areaMode').value,{cadCavity=false}={}){
 if(active&&typeof assemblyTargets!=='undefined')assemblyTargets?.stop();
 zRegionPicking=false;zRegionFirst=null;
 cadFaceLoops=[];$('pick-cavity').dataset.cadPicking=String(active&&cadCavity);
 const wasSearching=!!cavityWorker;cancelCavityDetection();const next=['cavity','cad-profile','dxf-profile','cad-pocket','model-lines'].includes(mode)?mode:'faces',changed=active&&$('areaMode').value!==next;
 pickingArea=active;if(active){pickingProfileTabs=false;setZeroPicking(false);clearSimulation();$('areaMode').value=next;if(next==='faces')$('faceSelectionMode').value='curved';else if(cadCavity||next==='cavity'||next==='dxf-profile'||next==='model-lines'&&model.dxf){yaw=-workAxisAngle();pitch=Math.PI/2;roll=0;}}
 if(changed){
  if(operation==='profile2d')profileTabPoints=[];
  if(operation==='chamfer')$('chamferPrepared').checked=false;
  invalidate();
 }else{updateAreaUI();draw();}if(wasSearching){$('generate').disabled=false;renderProgram();status('Busca da cavidade cancelada.');}
}
function cavityHeightChanged(){cancelCavityDetection();invalidate();if($('areaMode').value==='cavity'){setAreaPicking(true,'cavity');status('Altura aplicada à próxima seleção. As cavidades já selecionadas foram mantidas.');}}
for(const id of ['cavity-height-mode','cavity-height'])$(id).addEventListener('input',cavityHeightChanged);
 $('areaMode').addEventListener('change',()=>{pickingArea=false;cadFaceLoops=[];if(operation==='profile2d')profileTabPoints=[];invalidate();const mode=$('areaMode').value;if(['faces','cad-profile','cad-pocket'].includes(mode))setAreaPicking(true,facePickerMode());else if(mode==='cavity'){const cadCavity=operation==='adaptive2d'&&!!(model.assemblyParts?hasAssemblySTEP():projectSource?.step);setAreaPicking(true,cadCavity?'cad-pocket':mode,{cadCavity});}});
 $('pick-curved-boundary').onclick=()=>{const mode=facePickerMode();setAreaPicking(!(pickingArea&&$('areaMode').value===mode&&$('pick-cavity').dataset.cadPicking!=='true'),mode);};
 $('pick-cavity').onclick=()=>{
  const cadCavity=operation==='adaptive2d'&&!!(model.assemblyParts?hasAssemblySTEP():projectSource?.step),mode=cadCavity?'cad-pocket':'cavity';
  const samePicker=pickingArea&&$('areaMode').value===mode&&(!cadCavity||$('pick-cavity').dataset.cadPicking==='true');
  setAreaPicking(!samePicker,mode,{cadCavity});
 };
 $('area-clear').onclick=clearAreaSelection;
 $('pick-model-lines').onclick=()=>setAreaPicking(!(pickingArea&&$('areaMode').value==='model-lines'),'model-lines');
 $('profileLineSide').addEventListener('change',()=>invalidate());
 $('tool-number').addEventListener('input',()=>{if($('tool').value==='form'&&$('form-auto-rough')?.checked)invalidate();else if(operation==='trace'&&isUndercutTool($('tool').value)&&dovetailJointUI?.read().jointType==='male')invalidate();});
 for(const id of ['zSlopeMin','zSlopeMax','zPrecleared','scallopHeight','scallopRefine'])$(id).addEventListener('input',()=>invalidate());
 $('z-pick-region').onclick=()=>{const enable=!zRegionPicking;setAreaPicking(false);if(enable){setZeroPicking(false);yaw=-workAxisAngle();pitch=Math.PI/2;roll=0;pickingArea=true;zRegionPicking=true;}updateAreaUI();draw();};
 for(const id of ['profileOffsetEnabled','profileOffset'])$(id).addEventListener('input',()=>invalidate());
function pickCADPocketAt(x,y){
 const fromCavity=$('pick-cavity').dataset.cadPicking==='true';
 if(!faceProjection)return;
 if(fromCavity&&Math.abs(Math.cos(pitch))>1e-6){status('Use a vista superior para selecionar o fundo CAD.','error');return;}
 try{
  let floors=model.assemblyParts?null:stepPocketFloorsForModel(projectSource,originalModel,model),xy;
  if(!fromCavity){
   const hit=visibleMeshHitAt(x,y);
   if(!hit)throw Error('Clique sobre uma face CAD visível.');
   if(model.assemblyParts)floors=assemblyCAD(assembly,model).pocketFloors(assemblyTargets.read(),hit);
   floors=floors.filter(floor=>hit.vertices.every(vertex=>Math.abs(vertex[2]-floor.planeZ)<1e-5));
   xy=hit.point.slice(0,2);
  }else{
   const a=faceProjection([0,0,0]),b=faceProjection([1,0,0]),c=faceProjection([0,1,0]);
   const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
   if(Math.abs(det)<1e-9)return;
   xy=[((x-a[0])*vy-(y-a[1])*vx)/det,(ux*(y-a[1])-uy*(x-a[0]))/det];
  }
  if(!floors)floors=assemblyCAD(assembly,model).pocketFloors(assemblyTargets.read());
  const floor=stepPocketFloorAt(floors,model,xy);
  if(!floor)throw Error('Nenhum fundo plano CAD de bolsão foi identificado. Selecione novamente no fundo visível, longe das paredes e ilhas.');
  if(operation==='contours2d'){
   const selected=cadPocketSelection?[].concat(cadPocketSelection):[];
   const existing=selected.findIndex(f=>f.matchKey===floor.matchKey);
   if(existing<0)selected.push(floor);else selected.splice(existing,1);
   cadPocketSelection=selected.length>1?selected:selected[0]??null;
   selectedFaces.clear();cavitySelections=[];draftNeedsAreaReview=false;
   invalidate();status('Clique nos fundos planos para adicionar ou remover bolsões. Conclua a seleção quando terminar.','success');return;
  }
  cadPocketSelection=floor;selectedFaces.clear();cavitySelections=[];draftNeedsAreaReview=false;
  pickingArea=false;invalidate();status('Fundo CAD selecionado. Confira a altura e calcule o percurso.','success');
 }catch(error){status(error.message,'error');}
}
function cadContourFacePrompt(loops){
 return loops.length?'Escolha um perfil CAD na lista ou clique na linha azul. Para trocar de face, clique longe dos contornos destacados.':'Clique em uma face visível para mostrar seus contornos CAD fechados.';
}
function sameCADContourProfile(item,profile){
 return item.matchKey===profile.matchKey&&Math.abs(item.z-profile.z)<1e-6&&Math.abs((item.circle?.radius??0)-(profile.circle?.radius??0))<1e-6;
}
function pickCADProfileAt(x,y,choice){
 if(!faceProjection)return;
 const select=profile=>{
  const index=cadProfileSelections.findIndex(item=>sameCADContourProfile(item,profile));
  if(operation==='chamfer'){
   const z=cadProfileSelections[0]?.z??profileLines[0]?.a[2];
   if(index<0&&Number.isFinite(z)&&Math.abs(z-profile.z)>.001001)throw Error('Escolha arestas horizontais válidas no mesmo nível do limite superior.');
   if(index<0&&!Number.isFinite(z))setChamferEdgeHeight(profile.z,model.assemblyParts?0:Number($('top').value));
   if(index>=0){
    const item=cadProfileSelections[index];
    chamferEditor.drop((model.assemblyParts?item.matchKey.split(':')[0]+':':'')+chamferCADId(item));
   }
   $('chamferPrepared').checked=false;
  }
  cadProfileSelections=index<0?[...cadProfileSelections,profile]:cadProfileSelections.filter((_,i)=>i!==index);
  profileTabPoints=[];draftNeedsAreaReview=false;
  invalidate();status(index<0?'Perfil CAD adicionado.':'Perfil CAD retirado.','success');
 };
 try{
  if(choice){
   if(cadFaceLoops.includes(choice)||operation==='chamfer'&&$('areaMode').value==='model-lines')select(choice);
   return;
  }
  const hits=cadFaceLoops.map(profile=>{
   const screen=profile.points.map(point=>faceProjection([...point,profile.z]));screen.push(screen[0]);
   return {profile,distance:profileNearestPoint([x,y],[screen]).distance};
  }).filter(hit=>hit.distance<=10).sort((a,b)=>a.distance-b.distance);
  if(hits.length){
   if(hits[1]&&hits[1].distance<hits[0].distance+.5)throw Error('Há mais de um perfil neste ponto. Gire a vista ou selecione uma aresta exclusiva.');
   select(hits[0].profile);
   return;
  }
  const hit=visibleMeshHitAt(x,y);
  const result=model.assemblyParts?assemblyCAD(assembly,model).contourAt(assemblyTargets.read(),hit):stepContourFaceAt(stepContourFacesForModel(projectSource,originalModel,model),hit);
  cadFaceLoops=result.loops??[];
  if(cadFaceLoops.length===1){
   const [profile]=cadFaceLoops;cadFaceLoops=[];select(profile);
   return;
  }
  updateAreaUI();draw();
  if(!result.loops){
   const reasons={
    miss:'Clique sobre uma face CAD visível.',
    ambiguous:'Mais de uma face CAD corresponde ao ponto. Gire a vista e selecione novamente, longe das arestas.',
    trim:'O limite CAD da face não está claro neste ponto. Selecione novamente no interior de uma face vizinha.',
    unsupported:'A face CAD não pôde ser identificada. Selecione novamente em uma face plana adjacente.',
    'no-loops':'Esta face não tem um contorno CAD fechado paralelo ao plano XY. Selecione outra face.'
   };
   throw Error(reasons[result.reason]);
  }
  status(cadContourFacePrompt(cadFaceLoops));
 }catch(error){status(error.message,'error');}
}

function allowsSpecialMill(tool,op){
 if(!isMillCompatible(tool,op)||(camWorkspace?.currentWorkbench?.()??'xyz')!=='xyz'||document.body.classList.contains('has-cylinder-trace'))return false;
 if(model.assemblyParts&&(tool?.tool??tool)==='form'&&(['parallel','zContour'].includes(op)||isLateralForm(tool)))return false;
 if(op==='adaptive3d'&&['engagement','trochoidal','auto'].includes($('adaptiveStrategy').value))return false;
 return !(model.assemblyParts&&(op==='trace'||op==='profile2d'&&$('areaMode').value==='model-lines'));
}
function allowsDovetailTool(){
 return ['trace','profile2d'].includes(operation)&&!model.assemblyParts&&camWorkspace?.currentWorkbench?.()==='xyz'&&!document.body.classList.contains('has-cylinder-trace');
}
function allowsFlatDrilling(){
 return ['simple','peck'].includes($('drillCycle').value)&&camWorkspace?.currentWorkbench?.()==='xyz'&&!rotary&&!model.assemblyParts;
}
function updateDrillingUI(){
 const drill=operation==='drill',milling=operation==='tap'||operation==='bore'||operation==='thread'||operation==='screwSeat';
 const flatDrill=drill&&$('tool').value==='flat';
 const vertical=operation==='profile2d'&&$('profilePassMode').value==='vertical';
 if(typeof updatePlungeNotice==='function')updatePlungeNotice();
 if($('material-presets'))$('material-presets').hidden=vertical||flatDrill||operation!=='chamfer'&&(['vcarve','trace'].includes(operation)||['dovetail','t-slot','keyhole','bull','tapered-flat','face-mill','roundover','barrel','form'].includes($('tool')?.value));
 document.body.dataset.drilling=String(drill);
 for(const id of ['drill-controls','drill-geometry','drill-heights'])$(id).hidden=!drill;
 $('drill-angle-field').hidden=!drill||flatDrill;
 if(typeof updateHoleMilling==='function')updateHoleMilling(operation,currentLimits);
 if(typeof updateScrewSeatUI==='function')updateScrewSeatUI(operation,readParameters);
 if(typeof updateChamferUI==='function')updateChamferUI(operation,readParameters,currentLimits,!!model.dxf);
 $('drill-geometry').hidden=!drill&&!milling;
 $('drill-peck-field').hidden=!['peck','chipBreak'].includes($('drillCycle').value);
 updateDrillCyclesUI(drill,currentLimits);
 if(typeof updateTappingUI==='function')updateTappingUI(operation==='tap',currentLimits,selectedMachine,selectedPostProcessor);
 for(const option of $('tool').options)option.hidden=option.disabled=vertical?option.value!=='flat':operation==='tap'?option.value!=='tap':option.value==='tap'?true:operation==='chamfer'?!['vbit','tapered-flat','form'].includes(option.value):milling?option.value!==(operation==='thread'?'threadMill':operation==='screwSeat'&&$('seatType').value==='countersink'?'vbit':'flat'):option.value==='threadMill'?true:['bull','tapered-flat','face-mill','roundover','barrel','form'].includes(option.value)?!allowsSpecialMill(option.value,operation):['dovetail','t-slot','keyhole'].includes(option.value)?!allowsDovetailTool():drill?option.value!=='drill'&&!(option.value==='flat'&&allowsFlatDrilling()):option.value==='drill'||(operation==='vcarve'?option.value!=='vbit':option.value==='vbit'&&operation!=='trace');
 $('limit-top-title').textContent=operation==='chamfer'?'Altura da aresta':drill||milling?'Topo do furo':'Linha superior';
 $('limit-bottom-title').textContent=operation==='tap'?'Z de inversão da ponta':operation==='screwSeat'?'Limite de segurança da ponta':drill&&!flatDrill?'Profundidade final da ponta da broca':flatDrill||milling||operation==='chamfer'?'Limite da ponta da fresa':'Linha inferior';
 $('limit-top-reference').textContent=drill?'Referência do topo do furo':'Referência do limite superior';
 $('limit-bottom-reference').textContent=drill&&!flatDrill?'Referência da ponta da broca':'Referência do limite inferior';
 $('feed-label').textContent=operation==='tap'?'Avanço sincronizado · mm/min':drill?'Avanço de furação · mm/min':'Avanço · mm/min';
 if(!drill&&!milling)return;
 const picker=$('pick-drill-holes');
 picker.hidden=!model.dxf&&!(model.assemblyParts?hasAssemblySTEP():projectSource?.step);
 if($('pick-same-holes')){
  $('pick-same-holes').hidden=picker.hidden||!milling;
  $('pick-same-holes').disabled=!drillHoles.at(-1)?.radius;
 }
 picker.textContent=pickingArea?'Concluir seleção de furos':'Selecionar centros de círculos';
 picker.setAttribute('aria-pressed',String(pickingArea));
 if(typeof updateSTEPDrillingUI==='function')updateSTEPDrillingUI();
 const point=$('drill-point-length');
 if(drill)try{
  const length=validateDrillGeometry({...readDrillTool(),diameter:Number($('diameter').value),flute:Number($('flute').value)});
  point.textContent=length.toFixed(3)+' mm';
 }catch(error){point.textContent=error.message;}
 const origin=currentOrigin(true),list=$('drill-hole-list');list.replaceChildren();
 if(!origin)return;
 for(const [index,hole] of drillHoles.entries()){
  const [x,y]=toWork([...hole.xy,0],origin);
  const row=document.createElement('div'),text=document.createElement('span'),remove=document.createElement('button');
  row.className='cavity-item';text.textContent=(index+1)+' · X '+x.toFixed(3)+' · Y '+y.toFixed(3)+((milling||flatDrill)&&hole.radius?' · Ø'+(hole.radius*2).toFixed(3):'');
  remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remover centro XY');remove.onclick=()=>{drillHoles.splice(index,1);$(operation==='tap'?'tapConfirmed':milling?'blankConfirmed':'drillPrepared').checked=false;invalidate();};
  row.append(text,remove);list.append(row);
 }
}
function addDrillHole(hole,{toggle=false}={}){
 const index=drillHoles.findIndex(item=>Math.hypot(item.xy[0]-hole.xy[0],item.xy[1]-hole.xy[1])<.0005);
 if(index>=0){
  if(!toggle){status('Há centros de furação repetidos.','error');return;}
  drillHoles.splice(index,1);
 }else{
  if(drillHoles.length>=DRILL_MAX_HOLES){status('Selecione de 1 a 1000 centros para furar.','error');return;}
  drillHoles.push(hole);
 }
 if(typeof operation!=='undefined'){
  if(operation==='tap')$('tapConfirmed').checked=false;
  if(['bore','thread','screwSeat'].includes(operation))$('blankConfirmed').checked=false;
  if(operation==='drill'&&$('drillPrepared'))$('drillPrepared').checked=false;
 }
 invalidate();
}
function pickDrillAt(x,y){
 if(!faceProjection||Math.abs(Math.cos(pitch))>1e-6){status('Use a vista superior para selecionar círculos.','error');return;}
 try{
  const kind=model.dxf?'dxf':'step',profiles=model.dxf?dxfPaths(model.dxf):model.assemblyParts?assemblyCAD(assembly,model).profiles(assemblyTargets.read()):stepProfilesForModel(projectSource,originalModel,model);
  const hits=profiles.map(profile=>{
   const chains=kind==='dxf'?profile.chains:[[...profile.points,profile.points[0]]];
   const screen=chains.map(chain=>chain.map(point=>faceProjection([...point,profile.z??0])));
   return {kind,profile,distance:profileNearestPoint([x,y],screen).distance};
  });
  addDrillHole(pickDrillingProfile(hits),{toggle:true});
 }catch(error){status(error.message,'error');}
}
function updateSTEPDrillingUI(){
 const details=$('step-drill-detection'),host=$('step-drill-list'),statusLine=$('step-drill-status'),heights=$('step-drill-heights');
 details.hidden=!(model.assemblyParts?hasAssemblySTEP():projectSource?.step)||!!model.dxf;
 heights.hidden=operation==='tap'||operation==='screwSeat'||operation==='drill'&&drillKindForCycle($('drillCycle').value)!=='twist'||details.hidden||!drillHoles.some(hole=>hole.kind==='step');
 if(details.hidden||!details.open)return;
 const origin=currentOrigin(true);host.replaceChildren();statusLine.textContent='';
 if(!origin)return;
 try{
  const profiles=model.assemblyParts?assemblyCAD(assembly,model).profiles(assemblyTargets.read(),true):stepHolesForModel(projectSource,originalModel,model);
  if(!profiles.length){statusLine.textContent='Nenhum furo cilíndrico identificado neste STEP. Você pode selecionar círculos ou inserir centros XY.';return;}
  const limit=DRILL_MAX_HOLES;
  if(profiles.length>limit)statusLine.textContent='A lista mostra apenas os primeiros 1000 furos.';
  for(const profile of profiles.slice(0,limit)){
   const {hole,work:[x,y,z]}=stepDrillCandidate(profile,origin);
   const type=profile.drilling.type;
   const description=document.createElement('span'),kind=document.createElement('strong'),row=document.createElement('div'),button=document.createElement('button');
   row.className='cavity-item';kind.textContent=type==='blind'?'Furo cego':type==='through'?'Furo passante':'Profundidade não identificada';
   const depth=type?' · '+(profile.drilling.entryZ-profile.drilling.bottomZ).toFixed(3)+' mm':'';
   description.append(kind,' · Ø'+(hole.radius*2).toFixed(3)+' mm · X'+x.toFixed(3)+' Y'+y.toFixed(3)+' Z'+z.toFixed(3)+depth);
   const selected=drillHoles.some(item=>Math.hypot(item.xy[0]-hole.xy[0],item.xy[1]-hole.xy[1])<.0005);
   button.type='button';button.textContent=selected?'Remover':'Selecionar';button.setAttribute('aria-pressed',String(selected));
   button.onclick=()=>addDrillHole(hole,{toggle:true});
   row.append(description,button);host.append(row);
  }
 }catch(error){statusLine.textContent=error.message;}
}
function reviewSTEPDrillingHeights(){
 const dialog=$('step-drill-confirm'),input=$('step-drill-tip'),notice=$('step-drill-confirm-error');
 const calculate=()=>{
  if(!['drill','bore','thread','screwSeat','tap'].includes(operation)||!(model.assemblyParts?hasAssemblySTEP():projectSource?.step))throw Error('Selecione somente furos STEP com profundidade identificada para usar a sugestão.');
  const p=readParameters(),origin=resolveOrigin(model.size,p);
  return suggestDrillingHeights(drillHoles,model.assemblyParts?assemblyCAD(assembly,model).profiles(assemblyTargets.read(),true):stepHolesForModel(projectSource,originalModel,model),p.top,origin.position[2]);
 };
 try{
  const suggestion=calculate(),format=z=>z.toFixed(3);
  const reviewModel=model,reviewSource=projectSource,reviewHoles=JSON.stringify(drillHoles);
  const type=document.createElement('strong');type.textContent=suggestion.type==='blind'?'Furo cego':'Furo passante';
  const summary=$('step-drill-confirm-summary');
  const cadLabel=document.createElement('span'),cycleLabel=document.createElement('span');
  cadLabel.textContent='Entrada e fim do furo no CAD';cycleLabel.textContent='Topo do ciclo';
  summary.replaceChildren(type, ' · Ø'+format(suggestion.diameter)+' mm',document.createElement('br'),
   cadLabel,' · G54 Z'+format(suggestion.entryZ)+' → Z'+format(suggestion.bottomZ)+' · '+format(suggestion.depth)+' mm',document.createElement('br'),
   cycleLabel,' · G54 Z'+format(suggestion.travelTop));
  $('step-drill-confirm-note').textContent=operation!=='drill'||$('tool').value==='flat'?'Confira o limite da ponta da fresa e a folga no fundo. A altura do CAD não confirma a preparação do material.':suggestion.type==='through'?'Confirme o Z da ponta e a folga abaixo da peça. A sugestão termina na saída geométrica, sem acrescentar o comprimento da ponta.':'Confirme o Z da ponta. Para fundo plano, atingir o fundo com a ponta deixa o cone acima desse plano.';
  input.value=String(Math.ceil((suggestion.bottomZ-1e-10)*1000)/1000);notice.hidden=true;
  $('step-drill-form').onsubmit=event=>{
   event.preventDefault();
   try{
    if(model!==reviewModel||projectSource!==reviewSource||JSON.stringify(drillHoles)!==reviewHoles)throw Error('O modelo ou a seleção mudou. Revise as alturas novamente.');
    const live=calculate();
    if(JSON.stringify(live)!==JSON.stringify(suggestion))throw Error('O modelo ou a seleção mudou. Revise as alturas novamente.');
    const tip=input.valueAsNumber,p=readParameters();
    const changes={limitTopRef:'stock-top',limitTopOffset:suggestion.topOffset,limitBottomRef:'custom',limitBottomOffset:tip};
    const limits=resolveMachiningLimits(model.size,{...p,...changes});
    if(operation==='drill'&&limits.top-limits.bottom>p.flute+1e-9)throw Error('A profundidade da ponta excede o comprimento útil da broca.');
    if(operation==='tap')$('tapConfirmed').checked=false;
 for(const [key,value] of Object.entries(changes))$(key).value=String(value);
    if(operation!=='drill')$('blankConfirmed').checked=false;
    dialog.close();invalidate();status('Alturas confirmadas. Confira a ferramenta e calcule a furação.','success');
   }catch(error){notice.hidden=false;notice.textContent=error.message;}
  };
  $('step-drill-cancel').onclick=()=>dialog.close();
  dialog.showModal();
 }catch(error){status(error.message,'error');}
}
function initDrillingControls(){
 if($('pick-same-holes'))$('pick-same-holes').onclick=()=>{
  try{
   const profiles=model.dxf?dxfPaths(model.dxf):model.assemblyParts?assemblyCAD(assembly,model).profiles(assemblyTargets.read()):stepProfilesForModel(projectSource,originalModel,model);
   drillHoles=matchingHoleCenters(drillHoles,model.dxf?'dxf':'step',profiles,DRILL_MAX_HOLES);
   $(operation==='tap'?'tapConfirmed':'blankConfirmed').checked=false;invalidate();
  }catch(error){status(error.message,'error');}
 };
 if(typeof updateSTEPDrillingUI==='function')$('step-drill-detection').ontoggle=updateSTEPDrillingUI;
 if(typeof reviewSTEPDrillingHeights==='function')$('step-drill-heights').onclick=reviewSTEPDrillingHeights;
 for(const id of ['drillPeck','drillRetract','drill-safe','drillAngle'])$(id).oninput=()=>invalidate();
 initDrillCyclesUI({isDrilling:()=>operation==='drill',invalidate,refreshPicker:()=>toolLibrary.refreshPicker(),changeTool(kind){
  try{
   const tool=toolLibrary.getDefaultForOperation('drill',kind);
   if(!tool.id)tool.toolNumber=exampleToolNumber();
   toolLibrary.refreshPicker();
   applyLibraryTool(tool);
  }catch(error){
   $('libraryToolId').value='';$('drillAngle').value='';fillDrillTool({});
   invalidate();status(error.message,'error');
  }
 }});
 $('add-drill-point').onclick=()=>{
  const origin=currentOrigin(true),fields=[$('drill-x').value.trim(),$('drill-y').value.trim()];
  if(!origin||fields.some(value=>!value||!Number.isFinite(Number(value)))){status('Informe coordenadas X e Y válidas em G54.','error');return;}
  const xy=fromWork([...fields.map(Number),0],origin).slice(0,2);
  addDrillHole({kind:'manual',xy});
 };
 $('pick-drill-holes').onclick=()=>{
  if(pickingArea){setAreaPicking(false);return;}
  cancelCavityDetection();setZeroPicking(false);clearSimulation();pickingArea=true;
  yaw=-workAxisAngle();pitch=Math.PI/2;roll=0;updateAreaUI();draw();
 };
}
function drawDrillHoles(project,line){
 const top=currentLimits()?.top??(Number($('top').value)||0);
 if(operation==='screwSeat'&&drillHoles.length)drawScrewSeats(readParameters(),Number($('top').value)||0,line);
 if(pickingArea||model.dxf){
  try{
   const profiles=model.dxf?dxfPaths(model.dxf):model.assemblyParts?assemblyCAD(assembly,model).profiles(assemblyTargets.read()):stepProfilesForModel(projectSource,originalModel,model);
   for(const profile of profiles){
    const chains=model.dxf?profile.chains:profile.circle?[[...profile.points,profile.points[0]]]:[];
    for(const chain of chains)for(let i=1;i<chain.length;i++)line([...chain[i-1],profile.z??0],[...chain[i],profile.z??0],profile.circle||profile.drillCircle?'#79b9e6':'#839399',1);
   }
  }catch{/* A malformed source is reported when the picker is used. */}
 }
 ctx.strokeStyle='#ffb6f2';ctx.fillStyle='#ffb6f2';ctx.lineWidth=2;ctx.font='bold 11px sans-serif';
 for(const [index,hole] of drillHoles.entries()){
  const [x,y]=project([...hole.xy,top]);
  ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke();
  ctx.fillText(String(index+1),x+6,y-5);
 }
}

function lineSourceOptions({operation:op=operation,assemblyIds:ids,tool=$('tool').value}={}){
 if(op==='chamfer'&&model.assemblyParts&&assembly)return {layout:assembly,ids:ids??assemblyTargets.read(),includeArcs:true};
 return {source:projectSource,original:originalModel,operation:op,tool,includeArcs:op==='chamfer'};
}
function profileArrowAt(x,y){
 if(operation!=='profile2d'||$('areaMode').value!=='model-lines'||!profileArrows.length||
    leadUI?.picking()||pickingProfileTabs)return null;
 return hitLineArrow(profileArrows,x,y);
}
function invertProfileArrow(id){
 try{
  profileLineSources(model,lineSourceOptions(),profileLines);
  const next=flipProfileArrow(profileLines,id);
  // An arrow flip preserves the same vertices. Rebind only references
  // belonging to this exact selection, never stale or pending-review picks.
  const leads=leadUI?.read();
  if(leads){
   const key=lines=>leadGeometryKey({operation,areaMode:'model-lines',profileLines:lines});
   const previous=key(profileLines),refs=leadPositionRefs(leads).filter(ref=>ref.id===previous);
   if(refs.length){
    const current=key(next);
    for(const ref of refs)ref.id=current;
    leadUI.restore(leads);
   }
  }
  profileLines=next;
  invalidate();
 }catch(error){status(error.message,'error');}
}
function pickLineAt(x,y){
 try{
  if(operation==='chamfer'){
   const picked=pickChamferGeometry(model,lineSourceOptions(),faceProjection,x,y,chamferEditor.kind());
   if(picked.profile){pickCADProfileAt(x,y,picked.profile);return;}
   const z=profileLines[0]?.a[2]??cadProfileSelections[0]?.z;
   const next=toggleChamferLines(profileLines,picked.lines,z);
   if(next.length&&!Number.isFinite(z))setChamferEdgeHeight(next[0].a[2],Number($('top').value));
   if(next.length<profileLines.length)for(const item of picked.lines)chamferEditor.drop(item.id);
   profileLines=next;
   $('chamferPrepared').checked=false;
  }else profileLines=selectContourLine(model,lineSourceOptions(),faceProjection,x,y,profileLines);
  draftNeedsAreaReview=false;invalidate();
 }catch(error){status(error.message,'error');}
}
function pickDXFAt(x,y){
 if(!model.dxf||!faceProjection)return;
 const hits=[];
 const candidates=['trace','chamfer'].includes(operation)&&$('trace-segments').checked?dxfTracePaths(model.dxf).segments:dxfPaths(model.dxf);
 for(const path of candidates){
  const screen=path.chains.map(chain=>chain.map(point=>faceProjection([...point,0])));
  const {distance}=profileNearestPoint([x,y],screen);
  if(distance<=10)hits.push({path,distance});
 }
 hits.sort((a,b)=>a.distance-b.distance);
 if(operation==='vcarve'){
  try{
   let id;
   if(hits[0]?.distance<1){
    if(hits[1]?.distance<1)throw Error('Os contornos se cruzam, se tocam ou são ambíguos.');
    id=hits[0].path.id;vcarveRegions(model.dxf,[id]);
   }else{
    const xy=pointOnFixturePlane(faceProjection,x,y,0);
    if(!xy)throw Error('Selecione uma região fechada do desenho.');
    id=vcarvePick(model.dxf,xy);
   }
   dxfProfileIds=dxfProfileIds.includes(id)?dxfProfileIds.filter(value=>value!==id):[...dxfProfileIds,id];
   invalidate();
  }catch(error){status(error.message,'error');}
  return;
 }
 const hit=hits[0];
 if(!hit){status('Clique em um perfil do desenho.');return;}
 if(hits[1]&&hits[1].distance-hit.distance<.5){status('Há mais de um caminho neste ponto. Clique em um segmento exclusivo.','error');return;}
 const {id,kind}=hit.path;
 if(operation==='chamfer'&&chamferEditor.kind()==='loop'&&kind==='open'){
  status('A cadeia está aberta. Escolha Cadeia para selecionar um trecho aberto.','error');return;
 }
 if(kind!=='closed'&&(kind!=='open'||!['trace','chamfer'].includes(operation))){status(kind==='open'?'O caminho está aberto. Use Trace para gravá-lo.':'O caminho está ramificado.','error');return;}
 try{if(!['trace','chamfer'].includes(operation))resolveProfileGeometry(model,{...readParameters(),dxfProfileIds:[id],profileOffsetEnabled:false});}
 catch(error){status(error.message,'error');return;}
 const previous=dxfProfileIds;
 if(dxfProfileIds.includes(id))dxfProfileIds=dxfProfileIds.filter(value=>value!==id);
 else if(['trace','chamfer'].includes(operation)){
  const {byId}=dxfTracePaths(model.dxf);
  dxfProfileIds=dxfProfileIds.filter(value=>value!==hit.path.parentId&&byId.get(value)?.parentId!==id);
  dxfProfileIds.push(id);
 }else dxfProfileIds.push(id);
 if(operation==='chamfer'){
  const kept=new Set(dxfProfileIds);
  for(const value of previous)if(!kept.has(value))chamferEditor.drop('dxf-'+value);
  $('chamferPrepared').checked=false;
 }
 profileTabPoints=[];invalidate();
}
async function importVectorFile(file){
 if(!projectTabCanLeave()||projectTabsBusy)return;
 const tab=activeProjectTabId,revision=projectRevision,bench=camWorkspace.currentWorkbench();
 const current=()=>activeProjectTabId===tab&&projectRevision===revision;
 try{
  const svg=/\.svg$/i.test(file.name);
  if(file.size>8e6)throw Error('Escolha um desenho vetorial de até 8 MB.');
  const text=await file.text();let parsed=svg?readSVG(text):readDXF(text);
  if(!current())return;
  const settings=svg?await confirmSVGImport(parsed,file.name):await confirmDXFImport(parsed);
  if(!settings||!current()||!projectTabCanLeave())return {ok:false,cancelled:true};
  if(svg&&settings.scale!==1)parsed=readSVG(text,settings.scale);
  const drawing=prepareDXFDrawing(parsed,{...settings,name:file.name});
  dxfPaths(drawing);
  if(!replaceableRotaryExample()&&projectTabHasWork(true)&&!await newProjectTab({isCurrent:current}))return;
  if(bench==='continuous')camWorkspace.setWorkbench(bench);
  commitVectorDrawing(drawing);return {ok:true};
 }catch(error){status(error.message,'error');return {ok:false,message:error.message};}
}
function commitVectorDrawing(drawing,vectorEditor){
  setModel(dxfStockModel(drawing),drawing.name);dxfProfileIds=[];
  if(vectorEditor)projectSource={name:drawing.name,vectorEditor};
  if(typeof hasNamedConfigurations!=='function'||!hasNamedConfigurations(activeProjectTab()?.configurationBook))$('project-name').value=drawing.name.replace(/\.[^.]+$/,'');
  // Keep DXF-compatible defaults so the project can be saved before any operation is added.
  startNewOperation('profile2d',()=>{
   draftPending=false;
   yaw=-workAxisAngle();pitch=Math.PI/2;roll=0;
   camWorkspace.open('setup','stock',{force:true});draw();
   const selected=camWorkspace.getViewState?.();
   if(selected?.pluginWorkbench)camWorkspace.restoreViewState(selected);
   markProjectChanged();status(drawing.sourceFormat?'Vetor importado. Confira as margens do bloco.':'DXF importado. Confira as margens do bloco.','success');
  });
}

function clearAreaSelection(){if(operation==='chamfer'&&typeof chamferEditor!=='undefined')chamferEditor.reset();if(typeof profileLines!=='undefined')profileLines=[];zRegion=null;zRegionFirst=null;zRegionPicking=false;if(typeof cadSelectedIds!=='undefined')cadSelectedIds=[];if(typeof parallelCADSelection!=='undefined')parallelCADSelection=null;if(typeof cadFaceLoops!=='undefined')cadFaceLoops=[];if(typeof cadPocketSelection!=='undefined')cadPocketSelection=null;if(model.dxf)dxfProfileIds=[];selectedFaces.clear();cavitySelections=[];if(['profile2d','chamfer'].includes(operation)){cadProfileSelections=[];profileTabPoints=[];}if(operation==='chamfer')$('chamferPrepared').checked=false;pickingArea=false;invalidate();status('Todas as seleções desta operação foram removidas. Selecione uma nova região ou altere a área antes de calcular.','success');}
function leaveGeometrySelection(){if(typeof leadUI!=='undefined')leadUI?.stop();if(typeof assemblyTargets!=='undefined')assemblyTargets?.stop();if(pickingProfileTabs){pickingProfileTabs=false;updateAreaUI();draw();}if(pickingArea||cavityWorker)setAreaPicking(false);}
 $('demo-faces').onclick=()=>setModel(demoFaces(),'Bloco com faces planas');
function visibleMeshHitAt(x,y,modelMesh=model,faceProjectionFn=faceProjection){
 const triangleList=modelMesh.triangles;
 if(!faceProjectionFn)return null;let best=-Infinity,index=-1,weights;for(let k=0;k<triangleList.length;k++){const t=triangleList[k],a=faceProjectionFn(t.slice(0,3)),b=faceProjectionFn(t.slice(3,6)),c=faceProjectionFn(t.slice(6,9)),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-8)continue;const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;if(u<0||v<0||u+v>1)continue;const depth=u*a[2]+v*b[2]+(1-u-v)*c[2];if(depth>best){best=depth;index=k;weights=[u,v,1-u-v];}}
 if(index<0)return null;
 const t=triangleList[index],vertices=[t.slice(0,3),t.slice(3,6),t.slice(6,9)];
 return {index,vertices,point:vertices[0].map((_,axis)=>vertices.reduce((sum,vertex,i)=>sum+weights[i]*vertex[axis],0))};
}
function pickZRegionAt(x,y){
 const hit=visibleMeshHitAt(x,y);if(!hit){status('Clique dentro da projeção do modelo.','error');return;}
 const point=hit.point.slice(0,2).map((value,i)=>Math.max(0,Math.min(model.size[i],value)));
 if(!zRegionFirst){zRegionFirst=point;updateAreaUI();draw();return;}
 if(point.some((v,i)=>Math.abs(v-zRegionFirst[i])<.001)){status('Selecione dois cantos opostos da região XY.','error');return;}
 zRegion=[zRegionFirst,point];if($('areaMode').value!=='faces'&&$('areaMode').value!=='cavity')$('areaMode').value='stock';
 if(($('areaMode').value==='cavity'&&!cavitySelections.length)||
  ($('areaMode').value==='faces'&&!cadSelectedIds.length&&(operation!=='scallop'||!selectedFaces.size)))$('areaMode').value='stock';
 zRegionFirst=null;zRegionPicking=false;pickingArea=false;draftNeedsAreaReview=false;invalidate();
}
function pickFaceAt(x,y){
 if(!faceProjection)return;
 const hit=visibleMeshHitAt(x,y);
 if(hit&&model.assemblyParts&&!assemblyTargetView(model,assemblyTargets.read()).selected.has(hit.index)){
  status(assemblyText('assembly.wrongArea'),'error');return;
 }
 const part=model.assemblyParts?assemblyCAD(assembly,model).hitPart(hit):null;
 const step=model.assemblyParts?part?.step:projectSource?.step;
 const mapped=model.assemblyParts?part?.mapped:model.cadFaceRanges?.length;
 if(model.assemblyParts&&hit&&(step&&selectedFaces.size||!step&&(cadSelectedIds.length||parallelCADSelection?.length)||
    mapped&&parallelCADSelection?.length||!mapped&&cadSelectedIds.length)){
  status(assemblyText('mixedFaces'),'error');return;
 }
 if(['parallel','adaptive3d','zContour','scallop'].includes(operation)&&step&&mapped&&!parallelCADSelection?.length){
  pickMappedCADFace(hit);return;
 }
 if(operation==='parallel'&&step){pickParallelCADFace(hit);return;}
 if(part?.step&&['adaptive3d','scallop','zContour'].includes(operation)){status(assemblyText('assembly.cadUnavailable'),'error');return;}
 const index=hit?.index??-1;
 if(index<0){status('Clique sobre a superfície da peça.');return;}try{const group=curvedFace(model,index,{angleDegrees:Number($('faceAngle').value)}),remove=group.every(i=>selectedFaces.has(i));if(operation==='chamfer')$('chamferPrepared').checked=false;if(['profile2d','chamfer'].includes(operation)){profileTabPoints=[];draftNeedsAreaReview=false;}for(const i of group)remove?selectedFaces.delete(i):selectedFaces.add(i);if(operation==='chamfer')updateChamferRegion();invalidate();status(remove?'Face retirada do limite.':'Face adicionada ao limite XY. Clique em outras para incluir; confira o destaque, ajuste as alturas e calcule.','success');}catch(error){status(error.message);}}
function pickMappedCADFace(hit){
 const id=hit&&cadFaceIdAt(model,hit.index);
 if(!id){status(hit?'Não foi possível identificar a face CAD selecionada.':'Clique sobre a superfície da peça.','error');return;}
 const remove=cadSelectedIds.includes(id);
 cadSelectedIds=remove?cadSelectedIds.filter(value=>value!==id):[...cadSelectedIds,id];
 parallelCADSelection=null;selectedFaces.clear();draftNeedsAreaReview=false;invalidate();
 if(typeof operation!=='undefined'&&['zContour','scallop'].includes(operation)){status(remove?'Face CAD retirada.':'Face CAD adicionada.','success');return;}
 const selection=cadFaceSelection(model,cadSelectedIds);
 status(remove?'Face CAD retirada.':selection.zeroAreaIds.includes(id)?'Face CAD destacada, sem área no plano XY. Inclua uma face vizinha com área vista de cima.':'Face CAD adicionada. Confira o limite rosa no topo do bloco.','success');
}
function pickParallelCADFace(hit){
 try{
  const face=model.assemblyParts?assemblyCAD(assembly,model).parallelAt(assemblyTargets.read(),hit):stepParallelFaceAt(stepParallelFacesForModel(projectSource,originalModel,model),hit);
  if(!face)throw Error('A face CAD é ambígua, incompatível ou não tem área em XY. Selecione novamente uma face visível.');
  const previous=parallelCADSelection??[],remove=previous.includes(face.id);
  parallelCADSelection=remove?previous.filter(id=>id!==face.id):[...previous,face.id];
  selectedFaces.clear();draftNeedsAreaReview=false;invalidate();
  status(remove?'Face CAD retirada.':'Face CAD adicionada.','success');
 }catch(error){status(error.message,'error');}
}
function parallelCADJob(p,view=model){
 if(p.operation!=='parallel')return undefined;
 if(typeof assembly!=='undefined'&&assembly)return assemblyCAD(assembly,view).parallel(p);
 if(!projectSource?.step&&!p.cadParallelFaces)return undefined;
 return stepParallelJob(projectSource,originalModel,view,p.cadParallelFaces);
}
function adaptiveCADJob(p,view=model){
 if(p.operation!=='adaptive2d'||view.dxf)return undefined;
 if(typeof assembly!=='undefined'&&assembly){
  const limits=resolveMachiningLimits(view.size,assemblyHeightParameters(view,p));
  const cutoff=adaptive2DProtectionCutoff(p,limits,resolveOrigin(view.size,p));
  try{return assemblyCAD(assembly,view).adaptive(p,limits,cutoff);}
  catch(error){throw Error(assemblyFailure(error.message));}
 }
 if(projectSource?.format==='iges')throw Error('O Adaptativo 2D precisa dos contornos CAD originais. Para esta operação, importe o modelo em STEP ou selecione uma região de um modelo em malha.');
 if(!projectSource?.step)return undefined;
 // Mesh cavity loops already use the oriented view's coordinates. The planar
 // planner checks the floor, walls and islands on that same mesh. A CAD pocket
 // still needs the original STEP face and projected obstacles below.
 if(p.adaptive2dStrategy&&p.areaMode==='cavity'){
  const cavities=selectedCavities(p);
  if(cavities.length&&cavities.every(c=>c?.loops?.length))return undefined;
 }
 const limits=resolveMachiningLimits(view.size,p);
 if(p.areaMode==='cad-pocket'){
  const floor=adaptive2DSTEPFloor(projectSource,originalModel,view,p.cadPocket);
  const cutoff=Math.max(floor.planeZ,limits.bottom-p.allowance);
  const obstacleTriangles=adaptive2DSTEPFootprint(projectSource,originalModel,view,cutoff).triangles;
  return {floor,obstacleTriangles};
 }
 if(!['silhouette','stock'].includes(p.areaMode))throw Error('Selecione novamente um fundo de bolsão ou a silhueta pelo STEP original.');
 const {triangles}=adaptive2DSTEPFootprint(projectSource,originalModel,view);
 if(p.areaMode==='silhouette'&&p.silhouetteSide==='outside')return {triangles};
 const cutoff=adaptive2DProtectionCutoff(p,limits,resolveOrigin(view.size,p));
 const obstacleTriangles=adaptive2DSTEPFootprint(projectSource,originalModel,view,cutoff).triangles;
 return {triangles,obstacleTriangles};
}
function pickCavityAt(x,y){
 if(cavityWorker){status('Aguarde a seleção atual antes de clicar em outra cavidade.','busy');return;}
 if(!faceProjection)return;if(Math.abs(Math.cos(pitch))>1e-6){status('Use a vista Topo para clicar dentro da abertura da cavidade.');return;}
 const a=faceProjection([0,0,0]),b=faceProjection([1,0,0]),c=faceProjection([0,1,0]),ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;if(Math.abs(det)<1e-9)return;
 const seed={x:((x-a[0])*vy-(y-a[1])*vx)/det,y:(ux*(y-a[1])-uy*(x-a[0]))/det};
 if($('cavity-height-mode').value==='manual'){seed.z=$('cavity-height').value.trim()===''?NaN:Number($('cavity-height').value);if(!Number.isFinite(seed.z)){status('Informe uma altura válida para a silhueta.','error');return;}}
 invalidate();const current=version,source=model;let activeWorker;try{activeWorker=new Worker('./worker.js',{type:'module'});}catch(error){status('Não foi possível iniciar a seleção: '+error.message,'error');return;}cavityWorker=activeWorker;$('generate').disabled=$('program-recalculate').disabled=true;updateAreaUI();status('Buscando o contorno fechado da cavidade…','busy');
 const finish=()=>{activeWorker.terminate();if(cavityWorker===activeWorker)cavityWorker=null;$('generate').disabled=false;updateAreaUI();renderProgram();};
 const fail=message=>{if(cavityWorker!==activeWorker||current!==version||source!==model)return;finish();
  if(operation==='adaptive3d'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)&&message==='A cavidade não tem um canal delimitado até a borda da peça nessa altura.'){
   status('Para selecionar a área aberta ao redor de uma ilha CAD, use Limitar por faces e clique no piso ao redor da ilha.','error');return;
  }
  status('Não foi possível selecionar a cavidade: '+message,'error');};
 activeWorker.onmessage=({data})=>{if(cavityWorker!==activeWorker||current!==version||source!==model)return;if(data?.progress){status(data.progress.message??'Buscando a cavidade…','busy');return;}if(data?.error){fail(data.error);return;}if(!data?.cavity?.loops?.length){fail('A seleção não retornou um contorno fechado.');return;}finish();
 if(operation==='chamfer'){
  $('chamferPrepared').checked=false;
  if(!cavitySelections.length){
   $('silhouetteSide').value='inside';
   setChamferEdgeHeight(data.cavity.planeZ,model.assemblyParts?0:Number($('top').value));
  }
 }
 if(['profile2d','chamfer'].includes(operation)){profileTabPoints=[];draftNeedsAreaReview=false;}const index=cavitySelections.findIndex(c=>sameCavitySelection(c,data.cavity));cavitySelections=index<0?[...cavitySelections,data.cavity]:cavitySelections.filter((_,i)=>i!==index);if(operation==='chamfer')updateChamferRegion();invalidate();status((index<0?'Cavidade adicionada. ':'Cavidade retirada. ')+cavitySelections.length+' selecionada(s). Continue clicando nas aberturas ou conclua a seleção.','success');};
 activeWorker.onerror=event=>{event.preventDefault();fail(event.message||'Falha ao iniciar a busca.');};activeWorker.onmessageerror=()=>fail('Falha ao receber o contorno.');try{activeWorker.postMessage({task:'select-cavity',model,seed});}catch(error){fail(error.message);}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&typeof leadUI!=='undefined'&&leadUI?.picking()){e.preventDefault();leadUI.stop();}else if(e.key==='Escape'&&pickingProfileTabs){e.preventDefault();setProfileTabPicking(false);}else if(e.key==='Escape'&&pickingArea){e.preventDefault();setAreaPicking(false);}});

const canvas=$('view'),ctx=canvas.getContext('2d'),stockRenderer=createStockRenderer(),modelRenderer=createModelRenderer({onRestore:()=>draw()});let W=0,H=0;
// Experimental only. Keep the default viewport free of additional contexts.
const pathRenderer=new URLSearchParams(location.search).get('webglPaths')==='1'
 ?createPathRenderer({onChange:()=>draw()}):null;
const asyncPaths=new URLSearchParams(location.search).get('asyncPaths')==='1'
 ?createPathPreparation({cache:pathDisplayCache,view:pathPreviewView,redraw:draw,createWorker:()=>new Worker('./worker.js',{type:'module'})}):null;
let editorSuspended=document.hidden,editorClosed=false;
if(editorSuspended)progressRedraw.suspend();
function releaseEditorView(){
 cameraRedraw.cancel();asyncPaths?.clear();
 cancelAnimationFrame(simFrame);simFrame=0;simLast=0;
 pathRenderer?.clear();modelRenderer.clear();stockRenderer.clear();
 if(sim?.indexed)(sim.cylindrical?cylTrace:rotaryUI)?.clearFrame();
 pathDisplayCache.delete(sim?.result);pathDisplayCache.delete(result);
 for(const entry of entries)pathDisplayCache.delete(entry.result);
}
function suspendEditor(){
 if(editorSuspended)return;
 editorSuspended=true;progressRedraw.suspend();releaseEditorView();
 recalculationRun?.batch?.clear();
}
function resumeEditor(){
 if(editorClosed||!editorSuspended||document.hidden)return;
 editorSuspended=false;progressRedraw.resume();
 if(sim&&(simPlaying||Math.abs(simTarget-sim.time)>1e-7))scheduleSimulation();
 draw();
}
function hideEditor(event){
 suspendEditor();
 if(event.persisted||editorClosed)return;
 // A discarded document has no editor to receive the result. Do not call
 // invalidate(), which would dirty the project and rebuild the viewport.
 editorClosed=true;version++;clearTimeout(calculationTimer);
 rotaryUI?.stopBatch();cancelProgramRecalculation();cancelCavityDetection();
 worker?.terminate();worker=null;progressRedraw.cancel();toolReachUI?.cancel?.();
 pathRenderer?.dispose();stockRenderer.dispose();modelRenderer.dispose();
}
window.addEventListener('pagehide',hideEditor);
window.addEventListener('pageshow',resumeEditor);
document.addEventListener('freeze',suspendEditor);
document.addEventListener('resume',resumeEditor);
document.addEventListener('visibilitychange',()=>document.hidden?suspendEditor():resumeEditor());
function pathPreviewView(){
 if(typeof editorSuspended!=='undefined'&&editorSuspended)return null;
 if(!model||!W||document.hidden||pickingZero||simActive||simulationPanelOpen||assembly||rotary||
    projectSource?.format==='image'||projectSource?.reliefEditor||!$('showpath').checked||
    document.body.classList.contains('has-cylinder-trace'))return null;
 const visible=visibleToolpathResults(),target=visible[0];
 if(visible.length>1||target?.p?.rotaryFinish||target?.p?.cylinderTrace)return null;
 const owner=JSON.stringify([activeProjectTabId,activeProjectTab()?.configurationBook?.activeId,projectSessionVersion,
  version,camWorkspace?.getViewState().tab,editingId]);
 const draft=!target&&(selectedOperationId===null||editingDirty&&selectedEntries().some(entry=>entry.id===editingId));
 return {owner,revision:projectRevision,target,draft};
}
const sourceCanvasText=ctx.fillText.bind(ctx);ctx.fillText=(text,...args)=>sourceCanvasText(translateText(String(text)),...args);
const zeroPointNames=['canto X mínimo, Y mínimo','meio da borda Y mínimo','canto X máximo, Y mínimo','meio da borda X mínimo','centro do bloco','meio da borda X máximo','canto X mínimo, Y máximo','meio da borda Y máximo','canto X máximo, Y máximo'];
const zeroHandleButtons=['stock-top','stock-bottom'].flatMap(zRef=>zeroPointNames.map((name,point)=>{const b=document.createElement('button'),plane=zRef==='stock-top'?'Topo do bloco':'Base do bloco';b.type='button';b.className='zero-handle';b.dataset.zeroPlane=zRef;b.dataset.zeroPoint=String(point);b.textContent=point===4?'◎':zRef==='stock-top'?'●':'◆';b.setAttribute('aria-label',plane+': definir zero no '+name);b.title=plane+' · '+name;b.onclick=event=>chooseZeroOnBlock(point,zRef,event);$('zero-handles').append(b);return b;}));
let zeroPick=null;
function zeroPickHint(){
 return zeroPick.holes.length?'Escolha o topo (●) ou a base (◆) do bloco para definir XYZ. Para definir só XY, aponte para a borda destacada de um furo.':'Escolha o zero no topo (●) ou na base (◆) do bloco. XY e Z serão atualizados.';
}
function setZeroPicking(active){
 if(active&&typeof rotary!=='undefined'&&rotary)return;
 if(active){if(typeof leadUI!=='undefined')leadUI?.stop();cancelCavityDetection();pickingArea=false;pickingProfileTabs=false;updateAreaUI();if(Math.abs(Math.cos(pitch))<.12){yaw=-.65-workAxisAngle();pitch=.8;roll=0;}}
 zeroPick=active?{model,holes:simActive||simulationPanelOpen?[]:originHoles(projectSource,originalModel,model,assembly),rims:[],preview:null}:null;
 pickingZero=active;$('zero-handles').hidden=!active;$('pick-zero').setAttribute('aria-pressed',String(active));$('pick-zero').textContent=active?'✕ Cancelar':'⊙ Definir zero';$('view').parentElement.classList.toggle('picking-zero',active);
 if(active){simPlaying=false;if(sim){simTarget=sim.time;updateSimulationUI();}$('zero-pick-message').hidden=false;$('zero-pick-message').textContent=zeroPickHint();}else $('zero-pick-message').hidden=true;
}
function zeroRimDistance(rim,x,y){
 return profileNearestPoint([x,y],[rim.points]).distance;
}
function zeroHoleOrigin(hole){
 const [originX,originY]=hole.center;
 return resolveOrigin(model.size,{...readParameters(),originRef:'custom',originX,originY});
}
function zeroRimHits(x,y){
 return zeroPick.rims.filter(rim=>Math.hypot(x-rim.center[0],y-rim.center[1])<=rim.radius+7&&zeroRimDistance(rim,x,y)<=7);
}
function pointAtZeroHole(x,y,confirm=false){
 if(!zeroPick||zeroPick.model!==model||projectIOBusy||recalculationRun)return;
 const hits=zeroRimHits(x,y);
 const hole=hits.length===1?hits[0].hole:null,message=$('zero-pick-message');
 if(!confirm&&hole===zeroPick.preview&&(!hits.length||hole))return;
 if(hole){
  try{zeroHoleOrigin(hole);}catch(error){message.textContent=error.message;return;}
  if(confirm&&zeroPick.preview===hole){
   $('originRef').value='custom';
   $('originX').value=String(hole.center[0]);$('originY').value=String(hole.center[1]);
   setZeroPicking(false);setupChanged();
   message.hidden=false;message.textContent='Centro do furo definido como zero XY. Referência Z mantida. Recalcule os percursos.';
   $('pick-zero').focus({preventScroll:true});return;
  }
  message.textContent='Confira o centro e os eixos. Clique na borda do furo para confirmar XY e manter a referência Z.';
 }else if(hits.length>1)message.textContent='Seleção imprecisa. Aproxime a vista e aponte para uma única borda circular destacada.';
 else message.textContent=confirm?'Não foi possível confirmar um furo circular no topo. Use Posição personalizada para informar XY.':zeroPickHint();
 if(zeroPick.preview!==hole){zeroPick.preview=hole;draw();}
}
function paintZeroRims(project,scale){
 if(!zeroPick)return;
 if(zeroPick.model!==model){setZeroPicking(false);return;}
 zeroPick.rims=projectedOriginRims(zeroPick.holes,project,scale,pitch);
 if(!zeroPick.rims.length)zeroPick.preview=null;
 for(const {hole,points,center:[x,y]} of zeroPick.rims){
  const highlighted=hole===zeroPick.preview;
  ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
  ctx.strokeStyle=highlighted?'#ffdc75':'#49e8ff';ctx.lineWidth=highlighted?4:2;ctx.stroke();
  if(highlighted){
   ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);
   ctx.lineWidth=2;ctx.stroke();
  }
 }
}
function chooseZeroOnBlock(point,zRef,event){
 if(!pickingZero||projectIOBusy||recalculationRun)return;
 // In a crowded or zoomed view a stock button can still overlap a rim.
 // Never let a pointer click there silently change the Z reference.
 if(event?.detail&&zeroPick.rims.length){
  const r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
  if(zeroRimHits(x,y).length){pointAtZeroHole(x,y,true);return;}
 }
 $('originRef').value='stock';$('originPoint').value=String(point);$('originZ').value=zRef;
 document.querySelectorAll('[data-origin-point]').forEach(b=>{const selected=Number(b.dataset.originPoint)===point;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});
 setZeroPicking(false);setupChanged();const zero=currentOrigin();$('zero-pick-message').hidden=false;$('zero-pick-message').textContent='XY: '+zeroPointNames[point]+'. Z: '+(zero?.zLabel??'confira o painel')+'. Recalcule o percurso.';status('Zero definido na vista 3D: '+(zRef==='stock-top'?'topo':'base')+' do bloco. Calcule novamente o percurso.');$('pick-zero').focus({preventScroll:true});
}
function updateZeroHandles(project,box,top,bottom){
 if(!pickingZero)return;
 const [w,d]=model.size,mx=Number($('marginX').value)||0,my=Number($('marginY').value)||0;
 for(const [z,color] of [[bottom,'#8bc9ff'],[top,'#b9ed83']]){const plane=box.map(p=>project([...p,z]));ctx.beginPath();plane.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=color+'15';ctx.fill();ctx.strokeStyle=color+'bb';ctx.lineWidth=1.5;ctx.stroke();}
 // Give small holes under a stock handle a clickable rim. Keep the leader
 // attached to the original block position and retain both stock heights.
 const occupied=[];
 function obstructed(x,y){
  return zeroPick.rims.some(rim=>{
   const d=Math.hypot(x-rim.center[0],y-rim.center[1]);
   return d<23||d<rim.radius+23&&zeroRimDistance(rim,x,y)<23;
  });
 }
 zeroHandleButtons.forEach(b=>{
  const point=Number(b.dataset.zeroPoint),zRef=b.dataset.zeroPlane,isTop=zRef==='stock-top',x=-mx+(w+2*mx)*(point%3)/2,y=-my+(d+2*my)*Math.floor(point/3)/2,q=project([x,y,isTop?top:bottom]),other=project([x,y,isTop?bottom:top]);
  // Keep both heights clickable when a nearly top-down view projects them
  // onto the same spot. The leader still marks the exact physical origin.
  let sx=q[0],sy=q[1];
  if(Math.hypot(q[0]-other[0],q[1]-other[1])<34)sx+=isTop?-19:19;
  if(obstructed(sx,sy)){
   const shifts=[36,72].flatMap(d=>[[0,-d],[0,d],[-d,0],[d,0]]);
   const free=shifts.map(([dx,dy])=>[sx+dx,sy+dy]).find(([x,y])=>
    x>=16&&x<=W-16&&y>=16&&y<=H-16&&!obstructed(x,y)&&occupied.every(([u,v])=>Math.hypot(x-u,y-v)>=32));
   if(free)[sx,sy]=free;
  }
  occupied.push([sx,sy]);
  if(sx!==q[0]||sy!==q[1]){ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(sx,sy);ctx.strokeStyle=isTop?'#b9ed83':'#8bcfff';ctx.lineWidth=1.5;ctx.stroke();}
  b.style.left=sx+'px';b.style.top=sy+'px';b.hidden=sx<16||sx>W-16||sy<16||sy>H-16;
  const selected=$('originRef').value==='stock'&&Number($('originPoint').value)===point&&$('originZ').value===zRef;b.setAttribute('aria-pressed',String(selected));
 });
}
$('pick-zero').onclick=()=>{setZeroPicking(!pickingZero);draw();};
$('pick-zero-from-panel').onclick=()=>{setZeroPicking(true);$('view').scrollIntoView({behavior:'smooth',block:'center'});draw();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pickingZero){setZeroPicking(false);draw();$('pick-zero').focus({preventScroll:true});}});
function workAxisAngle(){const zero=currentOrigin();return zero?Math.atan2(zero.axes[0][1],zero.axes[0][0]):0;}
let orientationCube=null;
function visibleToolpathResults(){
 if(simActive||simulationPanelOpen)return $('sim-show-paths').checked&&sim?[sim.result]:[];
 if(!$('showpath').checked)return [];
 if(typeof assembly!=='undefined'&&assembly&&camWorkspace?.getViewState().tab==='area')
  return assemblyTargets?.picking()||!result?.paths?.length?[]:[result];
 const visible=selectedEntries().map(entry=>entry.id===editingId&&editingDirty?result:entry.result).filter(value=>value?.paths?.length);
 if(selectedOperationId===null&&result)visible.push(result);
 return typeof rotary!=='undefined'&&rotary?visible.filter(r=>r.p.rotaryAngle===rotary.view.angle):visible;
}
function setSimulationPanelOpen(open){
 if(projectRestoring){simulationPanelOpen=!!open;return;}
 if(open===simulationPanelOpen)return;
 simulationPanelOpen=open;$('sim-timeline').hidden=!open;
 if(open){simulationViewBefore={yaw,pitch,roll,zoom,panX,panY,showLimits:$('showlimits').checked};$('sim-show-paths').checked=false;try{prepareSimulation(exportTarget());}catch(error){clearSimulation();status(error.message,'error');}}
 else{clearSimulation();$('showpath').checked=true;$('sim-show-paths').checked=false;if(simulationViewBefore){({yaw,pitch,roll,zoom,panX,panY}=simulationViewBefore);$('showlimits').checked=simulationViewBefore.showLimits;simulationViewBefore=null;}}
 updateSimulationUI();draw();
}
function draw({frameOnly=false}={}){
 if(typeof editorSuspended!=='undefined'&&editorSuspended)return;
 if(!frameOnly)profileArrows=[];
 if(!frameOnly&&typeof cameraRedraw!=='undefined')cameraRedraw.presented();
 const preparation=typeof asyncPaths!=='undefined'&&asyncPaths;
 if(preparation&&!frameOnly){
  delete canvas.dataset.pathPreparation;
  preparation.sync();
 }
 if(pathRenderer&&!frameOnly){
  delete canvas.dataset.pathRenderer;
  if(!model||!W||simActive||simulationPanelOpen||assembly||rotary||pickingZero)pathRenderer.clear();
 }
 $('scallop-legend').hidden=true;
 if(typeof assembly!=='undefined'&&assembly&&assemblyUI){
  orientationCube?.update(yaw+workAxisAngle(),pitch,roll);
  if(!frameOnly)updateAssemblyView();
  if(arrangingAssembly())return;
 }
 toolReachUI?.sync(false);$('showpath').closest('label').hidden=simActive||simulationPanelOpen;const reachDisplay=toolReachUI?.getDisplayModel({simulation:simActive||simulationPanelOpen}),reachLegend=reachDisplay?toolReachUI?.getMapLegend?.():null;$('reach-map-legend').hidden=!reachDisplay;$('reach-map-legend').closest('.legend').classList.toggle('reach-map-active',!!reachDisplay);$('reach-map-tool').textContent=reachLegend?.toolLabel??'';$('reach-map-coverage').textContent=reachLegend?.coverageLabel??'';orientationCube?.update(yaw+workAxisAngle(),pitch,roll);if(!model||!W)return;if(!frameOnly)ctx.clearRect(0,0,W,H);const [w,d,z]=model.size,blockBottom=-z-Math.max(0,Number($('bottomMargin').value)||0);
let projected=typeof cylTrace!=='undefined'&&!simActive&&!simulationPanelOpen&&cylTrace?.preview();
if((!projected||projected.regional)&&!simActive&&!simulationPanelOpen&&typeof cylTrace!=='undefined'&&cylTrace&&
   document.body.classList.contains('has-cylinder-trace')&&camWorkspace?.getViewState?.().tab==='heights'){
 try{projected=cylTrace.heightPreview(readParameters());}catch{/* Incomplete draft: retain the source view. */}
}
if(simActive&&sim?.indexed||projected){
 pathRenderer?.clear();
 const playback=projected||sim;
 cameraFrame=(playback.cylindrical?cylTrace:rotaryUI).frame(playback,{ctx,W,H,frameOnly,yaw,pitch,roll,panX,panY,zoom,projectViewDirection,
  stock:$('sim-view').value==='stock',showTool:$('sim-show-tool').checked,drawTool,
  limits:$('showlimits').checked?drawLimits:null,visual:{...stockAppearance(),preview:!!projected||simPlaying||Math.abs(simTarget-sim.time)>1e-7},
  paths:(group,project)=>{if($('sim-show-paths').checked)paintPaths(group,project);},
  drawModel:(mesh,project,selectedFaces)=>{
   const areaMode=selectedFaces?'faces':'stock';
   if(!modelRenderer.draw(ctx,mesh,project,W,H,{areaMode,selectedFaces}))paintFallback(mesh,project,areaMode,selectedFaces);
  }
 });
 return;
}
const region=simActive&&sim?.stock?.region;
const blank=typeof cylTrace!=='undefined'&&cylTrace?.surface.blank();
const radial=blank||typeof cylTrace!=='undefined'&&cylTrace&&document.body.classList.contains('has-cylinder-trace');
const cylinder=blank&&!model.dxf&&!projectSource?.reliefEditor&&projectSource?.format!=='image'?blank:null;
const hardware=typeof rotary!=='undefined'&&rotary?rotaryUI.hardware():null;
const machinePoint=hardware&&(([x,y,z])=>{const s=rotary.view.setup;return [x+s.originX,y+s.originY,z+s.originZValue];});
// Keep artwork and the stock solver in part coordinates. Rotate the
// physical view (including picking and guards) about Z as a single unit.
const mountedY=!!(typeof rotaryUI!=='undefined'&&rotaryUI&&(cylinder||typeof rotary!=='undefined'&&rotary)&&selectedMachine.rotaryA?.orientation==='B');
const raw=([x,y,v])=>{
 const point=[x-w/2,y-d/2,v];
 return projectViewDirection(mountedY?rotaryUI.viewPoint(point,selectedMachine):point,yaw,pitch,roll);
};
const assemblyBounds=simActive&&sim&&$('sim-show-tool').checked?sim.safety?.bounds:null;
const overrun=operation==='profile2d'?(Number($('diameter').value)||0)+(Number($('profileWidth').value)||0):operation==='face'?(Number($('diameter').value)||0)/2+(Number($('faceExtension').value)||0)+.01:0;
const extent=Math.max(Number($('marginX').value)||0,Number($('marginY').value)||0)+(simActive&&sim&&!assemblyBounds?0:Math.max(overrun,assemblyBounds?.radius??0));
const heightView=$('showlimits').checked&&!pickingZero&&!radial?limitView():null;
const safeTop=Number.isFinite(heightView?.safeZ)?heightView.safeZ+heightView.origin.position[2]:-Infinity;
const upper=Math.max(assemblyBounds?.top??0,Number($('top').value)||0,safeTop),bounds=[];
if(region){
 for(const x of [region.x0,region.x1])for(const y of [region.y0,region.y1])for(const zz of [blockBottom,upper])bounds.push(raw([x,y,zz]));
}else{
if(cylinder)for(const dx of [-1,1])for(const dy of [-1,1])for(const dz of [-1,1])bounds.push(raw([w/2+dx*cylinder.length/2,d/2+dy*cylinder.diameter/2,(-z+dz*cylinder.diameter)/2]));
const framingLimits=radial?null:heightView?.limits??currentLimits();if(framingLimits)for(const x of [-extent,w+extent])for(const y of [-extent,d+extent])for(const v of [framingLimits.bottom,framingLimits.top])bounds.push(raw([x,y,v]));
const zeroBounds=heightView?.origin??currentOrigin();if(zeroBounds){bounds.push(raw(zeroBounds.position));for(const axis of workAxes(zeroBounds))bounds.push(raw(zeroBounds.position.map((v,i)=>v+axis[i]*Math.max(w,d)*.16)));}
if(typeof leadUI!=='undefined'&&leadUI&&!simActive&&!simulationPanelOpen)for(const q of leadUI.framingPoints(result))bounds.push(raw(q));
for(const point of fixtureManager?.framingPoints()??[])bounds.push(raw(point));
if(hardware)for(const point of hardware.bounds)bounds.push(raw(machinePoint(point)));
for(const x of [-extent,w+extent])for(const y of [-extent,d+extent])for(const zz of [blockBottom,upper])bounds.push(raw([x,y,zz]));
}
const minX=Math.min(...bounds.map(v=>v[0])),maxX=Math.max(...bounds.map(v=>v[0])),minY=Math.min(...bounds.map(v=>v[1])),maxY=Math.max(...bounds.map(v=>v[1])),scale=Math.min((W-80)/(maxX-minX||1),(H-(pickingZero?125:65))/(maxY-minY||1))*zoom;
cameraFrame={width:W,height:H,center:[w/2,d/2,0],midX:(minX+maxX)/2,midY:(minY+maxY)/2,scale};
if(frameOnly)return;
const project=point=>{const [a,b,c]=raw(point);return [W/2+panX+(a-(minX+maxX)/2)*scale,H/2+panY-(pickingZero?10:0)+(b-(minY+maxY)/2)*scale,c];};
faceProjection=project;
const line=(a,b,color,width=1)=>{let p=project(a),q=project(b);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
let span=Math.max(w,d)*1.8;for(let k=-10;k<=10;k++){let t=k*span/20;line([w/2+t,d/2-span/2,-z],[w/2+t,d/2+span/2,-z],'#34454a55');line([w/2-span/2,d/2+t,-z],[w/2+span/2,d/2+t,-z],'#34454a55');}
const displayArea=simActive&&sim?sim.currentParameters:null,displayMode=displayArea?.areaMode??$('areaMode').value,displayCADIds=displayArea?displayArea.cadFaces:cadSelectedIds;
let displayFaces=displayMode==='faces'&&displayCADIds?.length?new Set(cadFaceSelection(model,displayCADIds).indices):displayArea?new Set(displayArea.areaFaces??[]):selectedFaces;
let zPreview=false,zDisplay;
if(!reachDisplay&&!simActive&&['zContour','scallop'].includes(operation)){
 zPreview=true;displayFaces=new Set();
 try{const limits=currentLimits();if(limits){zDisplay=zContourHighlightView(model,readParameters(),limits);displayFaces=zDisplay.indices;}}catch{}
}
const displayModel=reachDisplay??zDisplay?.model??model;
const targetPanel=model.assemblyParts&&!reachDisplay&&!simActive&&!simulationPanelOpen&&operation!=='face'&&camWorkspace?.getViewState();
const targetView=targetPanel?.panel==='operation'&&targetPanel.tab==='area'&&(assemblyTargets?.picking()||!zPreview&&['stock','silhouette'].includes(displayMode))
 ?assemblyTargetView(model,assemblyTargets.read()):null;
if(targetView)displayFaces=targetView.selected;
const paintHardware=hardware&&(front=>hardware.paint(ctx,p=>project(machinePoint(p)),(rotary.config.reverse?-1:1)*rotary.view.angle*Math.PI/180,front));
if(hardware)paintHardware(false);
if(!(simActive&&sim&&$('sim-view').value==='stock')&&!modelRenderer.draw(ctx,displayModel,project,W,H,{areaMode:targetView||zPreview?'faces':displayMode,selectedFaces:displayFaces}))paintFallback(displayModel,project,displayMode,displayFaces,reachDisplay,targetView,zPreview);
if(hardware)paintHardware(true);
function paintFallback(displayModel,project,displayMode,displayFaces,reachDisplay,targetView,zPreview){
 // Full-mesh fallback when WebGL is unavailable: never skip STL triangles.
 const faces=displayModel.triangles.map((t,index)=>{const pts=[project(t.slice(0,3)),project(t.slice(3,6)),project(t.slice(6,9))];return {pts,depth:pts.reduce((s,p)=>s+p[2],0)/3,t,index};});faces.sort((a,b)=>a.depth-b.depth);
 for(const {pts,t,index} of faces){const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz)||1,light=Math.abs((nx*.3+ny*-.5+nz*.8)/len),shade=Math.round(115+light*110);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=reachDisplay?reachStatusColor(reachDisplay.reachStatuses[index]):`rgb(${shade},${shade},${Math.min(255,shade+5)})`;ctx.fill();if(!reachDisplay&&(targetView?displayFaces.has(index):displayMode==='silhouette'||((zPreview||displayMode==='faces')&&displayFaces.has(index)))){ctx.fillStyle='#dc9bdf65';ctx.fill();}}
}
if(targetView?.selected.size)for(const [a,b] of assemblyOutline(targetView))line([a[0],a[1],0],[b[0],b[1],0],'#ff96f1',2);
if(simActive&&sim&&$('sim-view').value==='stock')drawStock(project);fixtureManager?.draw(ctx,project);if(!zPreview&&!['faces','cavity'].includes(displayMode))$('boundary-legend').hidden=true;
const mx=Number($('marginX').value)||0,my=Number($('marginY').value)||0,top=Number($('top').value)||0;ctx.setLineDash([4,5]);let box=region?[[region.x0,region.y0],[region.x1,region.y0],[region.x1,region.y1],[region.x0,region.y1]]:[[-mx,-my],[w+mx,-my],[w+mx,d+my],[-mx,d+my]];if(typeof rotary!=='undefined'&&rotary){if(!simActive)rotaryUI.draw(line);}else if(cylinder)rotaryUI.draw(line,cylinder);else if(!radial)for(let i=0;i<4;i++){let a=box[i],b=box[(i+1)%4];line([...a,top],[...b,top],'#a3b8ac65');line([...a,blockBottom],[...b,blockBottom],'#a3b8ac65');line([...a,blockBottom],[...a,top],'#a3b8ac45');}ctx.setLineDash([]);
const visiblePaths=pickingZero?[]:visibleToolpathResults();
const accelerated=pathRenderer&&visiblePaths.length===1&&!simActive&&!simulationPanelOpen&&!assembly&&!rotary&&!radial
 &&!visiblePaths[0].p?.rotaryFinish&&!visiblePaths[0].p?.cylinderTrace;
if(pathRenderer&&!accelerated)pathRenderer.clear();
for(const visibleResult of visiblePaths)paintPaths(visibleResult,project,accelerated?pathRenderer:null);
function paintPaths(visibleResult,project,renderer){
 if(!simActive&&visibleResult.rotaryExclusion)rotaryUI.highlight(ctx,project,visibleResult);
 if(visibleResult.p?.cylinderTrace||visibleResult.p?.rotaryFinish)return; // The unfolded view shows drawing geometry only.
 if(!simActive&&visibleResult.scallop?.missed?.length){
  ctx.fillStyle='#f5a661';
  for(const point of visibleResult.scallop.missed){const [x,y]=project(point);ctx.fillRect(x-1,y-1,2,2);}
  $('scallop-legend').hidden=false;
 }
 let display=pathDisplayCache.get(visibleResult);
 if(preparation&&document.hidden)return;
 if(!display&&preparation&&preparation.preparing(visibleResult)){
  canvas.dataset.pathPreparation='pending';pathRenderer?.clear();return;
 }
 if(!display){display=toolpathDisplay(visibleResult);pathDisplayCache.set(visibleResult,display);}
 if(preparation)canvas.dataset.pathPreparation=display.source??'fallback';
 const backend=paintPathSegments(ctx,display,project,W,H,renderer,model);
 if(pathRenderer)canvas.dataset.pathRenderer=backend;
 if(display.simplified){ctx.fillStyle='#b4c6c1';ctx.font='11px sans-serif';ctx.fillText('Vista simplificada · simulação e exportação completas',14,H-50);}}
if(reachDisplay)$('boundary-legend').hidden=true;
if(!reachDisplay&&['faces','cavity'].includes(displayMode)&&!pickingZero&&(!zPreview||displayMode==='cavity')){const outline=displayArea?simulationFaceOutline(displayArea):draftFaceOutline();for(const [a,b] of outline?.edges??[])line(a,b,'#ffb6f2',2.5);$('boundary-legend').hidden=!outline?.edges.length;}
if(zPreview&&zRegion&&!pickingZero){
 const [[x0,y0],[x1,y1]]=zRegion,vertices=[[x0,y0,top],[x0,y1,top],[x1,y1,top],[x1,y0,top]];
 for(let i=0;i<4;i++)line(vertices[i],vertices[(i+1)%4],'#ffb6f2',2);
}
if(simActive&&sim&&!pickingZero&&$('sim-show-tool').checked)drawTool(project,line,scale);
if(heightView)drawLimits(project,box,heightView.origin,heightView);
 if((['vcarve','trace','profile2d','chamfer'].includes(operation)||['contours2d','adaptive2d'].includes(operation)&&['silhouette','dxf-profile'].includes($('areaMode').value))&&!simActive&&!simulationPanelOpen&&!pickingZero)drawProfileGeometry(project,line);
 if(['contours2d','adaptive2d'].includes(operation)&&$('areaMode').value==='cad-pocket'&&cadPocketSelection&&!simActive&&!simulationPanelOpen&&!pickingZero){
  for(const {loops,planeZ} of [].concat(cadPocketSelection))for(const loop of loops)for(let i=0;i<loop.length;i++)line([...loop[i],planeZ],[...loop[(i+1)%loop.length],planeZ],'#ffb6f2',2);
 }
 if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&!simActive&&!simulationPanelOpen&&!pickingZero)drawDrillHoles(project,line);
if(typeof vectorHighlight!=='undefined'&&vectorHighlight&&vectorHighlight.drawing===model.dxf&&!simActive&&!simulationPanelOpen&&!pickingZero){
 for(const path of vectorHighlight.paths)for(const chain of path.chains)
  for(let i=1;i<chain.length;i++)line([...chain[i-1],0],[...chain[i],0],'#ffce55',3);
 if(vectorHighlight.measure)line(...vectorHighlight.measure.map(point=>[...point,0]),'#ffce55',2);
}
if(typeof leadUI!=='undefined'&&leadUI&&!simActive&&!simulationPanelOpen&&!pickingZero)leadUI.paint(ctx,project,result,Number($('top').value)||0);
if(pickingZero)paintZeroRims(project,scale);
updateZeroHandles(project,box,top,blockBottom);
let zero=radial?null:currentOrigin(true);
if(zeroPick?.preview&&!radial){
 try{
  zero=zeroHoleOrigin(zeroPick.preview);
  ctx.setLineDash([3,4]);line([...zeroPick.preview.center,zeroPick.preview.z],zero.position,'#ffdc75',1.5);ctx.setLineDash([]);
 }catch{zeroPick.preview=null;}
}
if(zero){const o=zero.position,len=Math.max(w,d)*.12;workAxes(zero).forEach((axis,i)=>{const end=o.map((v,k)=>v+len*axis[k]),a=project(o),b=project(end),color=['#ef6969','#7dd37b','#83b4ff'][i];line(o,end,color,2.5);if(Math.hypot(b[0]-a[0],b[1]-a[1])<5)return;const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-8*Math.cos(angle-.4),b[1]-8*Math.sin(angle-.4));ctx.lineTo(b[0]-8*Math.cos(angle+.4),b[1]-8*Math.sin(angle+.4));ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.font='bold 12px sans-serif';ctx.fillText('XYZ'[i]+'+',b[0]+5,b[1]-5);});const q=project(o);ctx.beginPath();ctx.arc(q[0],q[1],5,0,Math.PI*2);ctx.fillStyle='#101a1c';ctx.fill();ctx.strokeStyle='#f5db89';ctx.lineWidth=2;ctx.stroke();ctx.font='bold 11px sans-serif';ctx.fillStyle='#f5db89';ctx.fillText((typeof activeWorkOffset==='function'?activeWorkOffset():'G54')+' · '+(getLanguage()==='tr'?translateText('ORIGEM'):'ZERO'),q[0]+9,q[1]+14);}
}
// Use the same clearance as the selected program, in G54. During playback
// the posted sequence already carries the common lift and current setup.
function limitView(){
 const playing=simActive&&sim;
 if(playing){
  const r=sim.result.operations?.[sim.operationIndex??0]?.result??sim.result;
  return {origin:r.origin,limits:r.limits,safeZ:r.p.safe-r.origin.position[2]};
 }
 const origin=currentOrigin();
 if(!origin)return;
 const config=typeof rotary!=='undefined'&&rotary?.config;
 const preview=editingId!==null||draftPending||camWorkspace?.getViewState?.().panel==='operation';
 const selected=selectedEntries();
 const active=!preview&&selected.find(e=>e.id===selectedOperationId&&
  (!config||e.result?.p.rotaryAngle===rotary.view.angle))?.result;
 const p=active?.p??readParameters();
 const oz=origin.position[2];
 // The post uses the largest clearance in the sequence. Do not keep an
 // edited operation's old value in the maximum while its draft changes.
 let lift=Number.isFinite(p.safe)?p.safe-(active?.origin?.position[2]??oz):-Infinity;
 for(const e of selected){
  const q=e.result;
  if(e.id!==editingId&&q&&Number.isFinite(q.p.safe))lift=Math.max(lift,q.p.safe-q.origin.position[2]);
 }
 const data={origin,p,config,limits:active?.limits??currentLimits(),safeZ:lift};
 if(config){
  data.safeZ=Math.ceil((Math.max(rotary.view.safeZ,lift)-1e-9)*1000)/1000;
  data.halfHeight=rotary.view.setup.top-oz;
 }
 return data;
}
function drawLimits(project,box,origin,view){
 if(!view||!origin)return;
 const {p,config,limits,safeZ,halfHeight}=view;
 const [ox,,oz]=origin.position,labels=[];
 let assembly;
 if(simActive&&typeof sim!=='undefined'&&sim?.safety?.bounds&&$('sim-show-tool').checked){
  const [x,y,z]=sim.position,{height,radius}=sim.safety.bounds;
  const a=project([x,y,z]),b=project([x,y,z+height]),p=project([x+radius,y,z]),q=project([x,y+radius,z]);
  const dx=Math.hypot(p[0]-a[0],q[0]-a[0])+5,dy=Math.hypot(p[1]-a[1],q[1]-a[1])+5;
  assembly={x0:Math.min(a[0],b[0])-dx,x1:Math.max(a[0],b[0])+dx,y0:Math.min(a[1],b[1])-dy,y1:Math.max(a[1],b[1])+dy};
 }
 // Reserve room for the dimension badge, view commands, legend, cube and
 // playback controls without forcing a browser layout on every frame.
 const clear=(x,y,w)=>{
  if(assembly&&x<assembly.x1&&x+w>assembly.x0&&y<assembly.y1&&y+18>assembly.y0)return false;
  if(y<88&&x<222||y<52&&x+w>W-285)return false;
  if(config&&y<(simActive?92:54)&&x<W/2+68&&x+w>W/2-68)return false;
  if(y>H-210&&(x<190||x+w>W-155))return false;
  if(simActive&&y>H-144&&x<W/2+225&&x+w>W/2-225)return false;
  return !labels.some(l=>x<l.x+l.width+4&&x+w+4>l.x&&Math.abs(y-l.y)<20);
 };
 ctx.save();
 ctx.font='bold 10px sans-serif';
 function plane(vertices,color,label,axis,value,where){
  if(!Number.isFinite(value))return;
  const pts=vertices.map(project);
  ctx.beginPath();
  for(const [i,q] of pts.entries())if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);
  ctx.closePath();ctx.fillStyle=color+'0a';ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=1.65;ctx.setLineDash([7,4]);ctx.stroke();
  const axisX=axis==='X',safe=where==='above';
  const anchor=pts.reduce((best,q)=>(safe?q[1]<best[1]:axisX?q[1]>best[1]:q[0]>best[0])?q:best);
  const name=translateText(label)+' · '+(typeof activeWorkOffset==='function'?activeWorkOffset():'G54')+' '+axis+displayLength(Math.abs(value)<.0005?0:value);
  const width=Math.ceil(ctx.measureText(name).width)+12;
  const x0=Math.max(5,Math.min(W-width-5,anchor[0]+(axisX||safe?-width/2:8)));
  const dir=where==='below'?1:-1,base=Math.max(5,Math.min(H-23,anchor[1]+dir*21-9));
  // A top or end view can collapse several planes to the same coordinate.
  // Search outwards from the projected point for the nearest free slot.
  let x=x0,y=base;
  search:for(let i=0;i<23;i++){
   const v=base+dir*(i%2?1:-1)*Math.ceil(i/2)*21;
   if(v<5||v>H-23)continue;
   for(const u of [x0,x0+width*.5,x0-width*.5,x0+width,x0-width]){
    if(u>=5&&u+width<=W-5&&clear(u,v,width)){x=u;y=v;break search;}
   }
  }
  labels.push({x,y,width,anchor,name,color});
 }
 const horizontal=(z,color,label,where)=>plane(box.map(q=>[...q,z]),color,label,'Z',z-oz,where);
 if(limits){
  horizontal(limits.top,'#7cd7ef','Superior','top');
  horizontal(config?Math.max(oz,limits.bottom):limits.bottom,'#f1b36c','Inferior','below');
 }
 horizontal(oz+safeZ,'#7deac1','Segurança','above');
 const sides=config&&p?.rotarySides;
 if(sides&&Number.isFinite(halfHeight)){
  const y0=box[0][1],y1=box[2][1],z0=oz-halfHeight,z1=oz+halfHeight;
  const alongY=typeof selectedMachine!=='undefined'&&selectedMachine.rotaryA?.orientation==='B';
  for(const [offset,label] of [[sides.left-config.length/2,alongY?'Y−':'Esquerda'],[config.length/2-sides.right,alongY?'Y+':'Direita']]){
   const x=ox+offset;
   plane([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]],'#d9afff',label,alongY?'Y':'X',offset,simActive?'above':'below');
  }
 }
 ctx.setLineDash([]);
 for(const {x,y,width,anchor,color} of labels){
  const vx=Math.max(x,Math.min(x+width,anchor[0])),vy=Math.max(y,Math.min(y+18,anchor[1]));
  ctx.beginPath();ctx.moveTo(anchor[0],anchor[1]);ctx.lineTo(vx,vy);
  ctx.lineWidth=1;ctx.strokeStyle=color+'b0';ctx.stroke();
 }
 for(const {x,y,width,name,color} of labels){
  ctx.fillStyle='#102025ed';ctx.fillRect(x,y,width,18);ctx.fillStyle=color;
  ctx.fillText(name,x+6,y+13);
 }
 ctx.restore();
}
function clearSimulation(){
 if(typeof sim!=='undefined'&&sim?.indexed){
  if(sim.cylindrical){$('rotary-sim').hidden=true;cylTrace.clearFrame();}
  else rotaryUI.clearFrame();
 }
 if(typeof syncAssemblySimulation==='function')syncAssemblySimulation(document,model,null);
 updateSimulationAlert(null,document);
 $('sim-scope').textContent='Operação atual';cancelAnimationFrame(simFrame);simFrame=0;simLastDraw=0;sim=null;stockRenderer.clear?.();simPlaying=false;simActive=false;simTarget=0;
 for(const id of ['sim-play','sim-reset','sim-end','sim-progress','sim-view','sim-inspect'])$(id).disabled=true;
 $('sim-play').textContent='▶ Simular';$('sim-state').textContent='Calcule um percurso para simular.';$('sim-progress').value=0;$('sim-percent').textContent='0%';$('sim-time').textContent='00:00 / 00:00';$('sim-position').textContent='X —   Y —   Z —';$('sim-volume').textContent='Removido ≈ 0 cm³';syncDovetailSection(document,null);
 $('sim-detail').textContent='A qualidade altera apenas a simulação. O percurso e o G-code são preservados.';
}
function updateSimulationDetail(basic=false){
 if(!sim)return;if(sim.indexed)return rotaryUI.detail(sim);const s=sim.stock,h=Math.max(s.dx,s.dy),names={standard:'Rápida',detail:'Detalhada',finish:'Acabamento'};
 $('sim-detail').textContent=names[s.quality??'standard']+' · amostras XY a cada '+h.toFixed(3)+' mm · '+s.nx+' × '+s.ny+'. '+(s.samplingLimited?'Limite de detalhe para este tamanho de bloco. ':'')+'Detalhes próximos desse espaçamento ou menores podem não aparecer.'+(basic?' Visualização simplificada neste navegador.':'');
}
function describeSimulation(){
 if(typeof syncAssemblySimulation==='function')syncAssemblySimulation(document,model,sim);
 if(!sim)return;if(sim.cylindrical){cylTrace.describe(sim);rotaryUI.detail(sim);return;}if(sim.indexed)return rotaryUI.describe(sim);const target=sim.result,s=sim.stock,restStart=target.restStock??target.operations?.[0]?.result?.restStock;
 $('sim-scope').textContent=target.operations?selectedOperationsLabel(target.operations.filter(e=>e.result?.jointStage!=='rough'&&e.result?.formStage!=='rough').length):'Operação atual · prévia isolada';
 $('sim-note').textContent=(restStart?'Estoque previsto das operações anteriores: pressupõe que as predecessoras foram executadas. '+(target.operations?'A prévia acumula as operações selecionadas a partir desse estoque. ':''):target.operations?'Remoção acumulada somente das operações selecionadas, na ordem da árvore, desde o bloco completo. ':'Topo inicial: G54 Z'+(s.top-target.origin.position[2]).toFixed(3)+' mm. '+(target.limits?.assumesClearedAbove?(target.stockEnvelope?'Excesso acima considerado removido; picos protegidos preservados. ':'Material acima do topo inicial considerado removido. '):''))+'Prévia geométrica da ferramenta, sem prever rugosidade real, vibração ou flexão. '+(isBuiltInMachineName(selectedMachine)?'Tempo estimado com os limites e aceleração da máquina padrão.':'Tempo estimado com os limites e aceleração da máquina “'+selectedMachine.name+'”.')+(typeof selectedPostProcessor==='undefined'||selectedPostProcessor==='mach3'?' Inclui pausas do programa e o tempo configurado para trocas manuais. O ajuste de cantos é uma aproximação; não configura nem reproduz exatamente o CV do Mach3.':' A suavização e as pausas dependem do controlador. O tempo de troca manual pode variar.')+' A verificação de fixadores é separada: consulte Configuração → Fixadores e o escopo do relatório.';
 const scallops=target.operations?.map(entry=>entry.result.scallop).filter(Boolean)??(target.scallop?[target.scallop]:[]);
 if(scallops.length)$('sim-note').textContent+=' '+scallops.map(scallopStatusText).join(' ');
 updateSimulationDetail();
}
function applyProjectMachine(value){
 if(typeof cylTrace!=='undefined'&&cylTrace&&(entries.some(isWrapped)||operation==='trace'&&cylTrace.read()||operation==='parallel'&&cylTrace.surface.current())){
  const next=validateMachineProfile(value);
  if(!next.rotaryA&&selectedMachine.rotaryA)throw Error(cylTrace.t('machine'));
  if(worker||recalculationRun)throw Error(cylTrace.t('busy'));
  const offset=$('finish-offsetY'),localOffset=rotaryUI.axes().offset(offset?.valueAsNumber);
  clearSimulation();selectedMachine=next;toolReachUI?.cancel?.();
  if(Number.isFinite(localOffset))offset.value=rotaryUI.axes().offset(localOffset);
  cylTrace.language();rotaryUI.language();updateRotationUI();
  entries=entries.map(e=>({...e,parameters:operationParameters(e),result:null,staleReason:rotaryUI.tr('reviewMachine')}));
  invalidate({operationChanged:false});return;
 }
 if(typeof rotary!=='undefined'&&rotary){
  const next=validateMachineProfile(value);
  const changed=machineHolderKey(next)!==machineHolderKey(selectedMachine)||JSON.stringify(next.rotaryA)!==JSON.stringify(selectedMachine.rotaryA);
  const nextSession=rotaryUI.changeMachine(next);
  clearSimulation();selectedMachine=next;rotary=nextSession;rotaryUI.bind(rotary);rotaryUI.language();cylTrace?.language();
  indexedFields(rotary.view);
  if(changed){
   toolReachUI?.cancel?.();
   // Keep each saved operation in its own pose. A normal setup edit would
   // incorrectly write the active face's XYZ origin into all other faces.
   entries=entries.map(e=>({...e,parameters:operationParameters(e),result:null,staleReason:rotaryUI.tr('reviewMachine')}));
   recalculationProgress=null;invalidate({operationChanged:false});
  }
  markProjectChanged();renderProgram();draw();return;
 }
 const next=validateMachineProfile(value),holderChanged=machineHolderKey(next)!==machineHolderKey(selectedMachine);
 const tapChanged=typeof tappingMachineKey==='function'&&tappingMachineKey(next)!==tappingMachineKey(selectedMachine);
 if(tapChanged){
  if(worker||recalculationRun)throw Error('Aguarde a tarefa atual terminar.');
  if(operation==='tap')$('tapConfirmed').checked=false;
  entries=entries.map(e=>{
   const p=operationParameters(e);
   return p.operation==='tap'?{...e,parameters:{...p,blankConfirmed:false},result:null,staleReason:'A máquina mudou. Recalcule o rosqueamento com macho.'}:e;
  });
  if(result?.tapping)result=null;
  clearSimulation();
 }
 const target=sim?.source??sim?.result,wasActive=simActive,replacement=target&&!holderChanged&&!sim?.indexed?new Simulation(target,{quality:$('sim-quality').value,machine:next}):null;selectedMachine=next;
 if(typeof rotaryUI!=='undefined'&&rotaryUI){rotaryUI.language();cylTrace?.language();updateRotationUI();}
 if(holderChanged){toolReachUI?.cancel?.();setupChanged('Porta-ferramenta da máquina alterado');return;}
 if(operation==='tap')updateDrillingUI();
 if(target){prepareSimulation(target,replacement);simActive=wasActive;}
 markProjectChanged();renderProgram();draw();
}
function watchSimulation(play){
 const machine=(play.indexed||play.cylindrical)&&selectedMachine.rotaryA?.exampleHardware?
  {...selectedMachine,rotaryA:rotaryUI.stockAxis(selectedMachine.rotaryA,play.config)}:selectedMachine;
 monitorSimulation(play,machine,play.indexed?[]:fixtureManager?.getFixtures()??[]);
 return play;
}
function prepareSimulation(target=result,prepared=null){
 if($('tap-sim-note'))$('tap-sim-note').hidden=!(target?.tapping||target?.operations?.some(entry=>entry.result?.tapping));
 clearSimulation();
 // Do not allocate a volume while editing. Starting playback always prepares
 // the full selected program, even if only one position is in the viewport.
 if(typeof rotary!=='undefined'&&rotary&&!simulationPanelOpen)return;
 if((target?.p?.cylinderTrace||target?.p?.rotaryFinish)&&!target.rotaryNC){
  if(!simulationPanelOpen)return;
  target=wrappedTarget(cylTrace.withStock(indexedEntry(target)));
 }
 if(target?.rotaryNC?.cylindrical&&!simulationPanelOpen)return;
 if(target&&!prepared&&!target.rotaryNC&&typeof verifyCurrentStock==='function'){
  const history=verifyCurrentStock(target);
  if(history&&!target.restStock&&!target.operations?.[0]?.result?.restStock){
   try{target={...target,restStock:setupStockSeed(target,history.previous)};}
   catch(error){throw setupFailure(error);}
  }
 }
 if(target?.holeMilling||target?.operations?.some(entry=>entry.result?.holeMilling))target={...target,motionPost:typeof selectedPostProcessor==='undefined'?'mach3':selectedPostProcessor};
 const options={quality:$('sim-quality').value,machine:selectedMachine};
 sim=watchSimulation(prepared??(target?.rotaryNC?.cylindrical?cylTrace.simulate(target,options):target?.rotaryNC?rotaryUI.simulated(target,options):new Simulation(target,options)));simTarget=0;simActive=simulationPanelOpen;
 for(const id of ['sim-play','sim-reset','sim-end','sim-progress','sim-view','sim-inspect'])$(id).disabled=false;
 describeSimulation();updateSimulationUI();
}
function rebuildSimulationQuality(toEnd=false,regionId=sim?.stock?.region?.id??''){
 if(!sim)return;const old=sim,wanted=toEnd?sim.plan.duration:simTarget;
 const regionChanged=regionId!==(old.stock.region?.id??'');
 if(!regionChanged&&(regionId||old.stock.quality===$('sim-quality').value)){simPlaying=false;simActive=true;simTarget=Math.min(wanted,sim.plan.duration);describeSimulation();updateSimulationUI();draw();if(Math.abs(simTarget-sim.time)>1e-7)scheduleSimulation();return;}
 try{
  const region=regionId?assemblySimulationRegion(model,old.result,regionId):null;
  const options={quality:$('sim-quality').value,machine:selectedMachine,region};
  const next=watchSimulation(old.cylindrical?cylTrace.simulate(old.source,options):old.indexed?rotaryUI.simulated(old.source,options):new Simulation(old.result,options));
  if(regionChanged){
   if(region){
    next.wholeView=old.wholeView??{zoom,panX,panY,view:$('sim-view').value};
    zoom=1;panX=panY=0;$('sim-view').value='stock';
   }else if(old.wholeView){
    ({zoom,panX,panY}=old.wholeView);$('sim-view').value=old.wholeView.view;
   }
  }
  cancelAnimationFrame(simFrame);simFrame=0;simPlaying=false;simLast=0;simLastDraw=0;sim=next;simTarget=Math.min(wanted,sim.plan.duration);simActive=true;
  describeSimulation();updateSimulationUI();draw();if(simTarget>0)scheduleSimulation();
 }catch(error){$('sim-quality').value=old.options?.quality??old.stock.quality??'standard';describeSimulation();status('Não foi possível refinar a simulação: '+error.message,'error');}
}
function timeText(t){t=Math.floor(t);return `${Math.floor(t/60).toString().padStart(2,'0')}:${(t%60).toString().padStart(2,'0')}`;}
function simulationOperationLabel(entry){return entry.name===operationNames[entry.result.p.operation]?translateText(entry.name):entry.name;}
function updateSimulationUI(){syncDovetailSection(document,sim);if(!sim){updateSimulationAlert(null,document);return;}$('sim-play').dataset.playing=String(simPlaying);const pct=sim.plan.duration?sim.time/sim.plan.duration:0;$('sim-progress').value=Math.round(pct*1000);$('sim-percent').textContent=(pct*100).toFixed(1)+'%';$('sim-time').textContent=timeText(sim.time)+' / '+timeText(sim.plan.duration);
 const local=toWork(sim.position,sim.result.origin);
 const xyz=sim.machinePoint?sim.machinePoint(local):local;
 setMeasureReadout($('sim-position'),xyz.map((v,i)=>'XYZ'[i]+' '+v.toFixed(2)).join('   '),xyz);
 setMeasureReadout($('sim-volume'),(sim.stock.region?assemblyText('simRegionVolume')+' ≈ ':'Removido ≈ ')+(sim.stock.removed/1000).toFixed(2)+' cm³',[sim.stock.removed]);
 const labels={ready:'Pronta para simular',rapid:'Deslocamento rápido / retração',plunge:'Mergulho em avanço',cut:'Corte em avanço',dwell:'Pausa programada',done:'Simulação concluída'};const pending=Math.abs(simTarget-sim.time)>1e-7;$('sim-state').textContent=(pending?'Atualizando material… · ':simPlaying?'Reproduzindo · ':simActive&&sim.kind!=='done'?'Pausada · ':'')+(['ready','done','dwell'].includes(sim.kind)?labels[sim.kind]:currentDisplayKind()==='entry'?'Entrada em hélice / rampa / mergulho':currentDisplayKind()==='travel'?'Deslocamento / fora do bloco':labels.cut)+(sim.result.operations?' · '+(sim.operationIndex+1)+'/'+sim.result.operations.length+' “'+simulationOperationLabel(sim.result.operations[sim.operationIndex])+'” · T'+sim.result.operations[sim.operationIndex].toolNumber:'');if(sim.indexed)rotaryUI.progress(sim,pending,simPlaying);$('sim-play').textContent=simPlaying?'Ⅱ Pausar':sim.time>=sim.plan.duration?'↻ Reproduzir':'▶ Simular';updateSimulationAlert(sim,document);}
function scheduleSimulation(){
 if(simFrame||editorSuspended)return;
 const owner=sim,id=requestAnimationFrame(now=>{
  if(id===simFrame&&owner===sim&&!editorSuspended)tickSimulation(now);
 });
 simFrame=id;
}
function tickSimulation(now){
 simFrame=0;if(!sim)return;
 const dt=simLast?Math.min(.1,(now-simLast)/1000):0;
 simLast=now;
 if(simPlaying&&Math.abs(simTarget-sim.time)<1e-7){
  const delta=dt*Number($('sim-speed').value);
  simTarget=sim.indexed?sim.playTarget(delta):Math.min(sim.plan.duration,simTarget+delta);
 }
 sim.safety.beginFrame();
 // Leave time in this frame for input, the safety UI and painting. The
 // cursor resumes at the same segment, including during a seek to the end.
 const reached=sim.advance(simTarget,simPlaying?400:10000,simPlaying?6:8);
 if(sim.safety.paused){
  simPlaying=false;simTarget=sim.time;simLast=0;
  $('sim-show-tool').checked=true;
  updateSimulationUI();
  $('sim-safety').scrollIntoView({block:'nearest'});
  draw();simLastDraw=now;return;
 }
 if(sim.time>=sim.plan.duration-1e-7)simPlaying=false;
 if(simPlaying&&sim.safety.recent&&!sim.safety.event)sim.safety.event=sim.safety.recent;
 updateSimulationUI();
 if(reached||now-simLastDraw>=120){draw();simLastDraw=now;}
 if(simPlaying||!reached)scheduleSimulation();
}
$('sim-play').onclick=()=>{if(!sim)return;simActive=true;if(simPlaying){simPlaying=false;simTarget=sim.time;}else{if(sim.time>=sim.plan.duration-1e-7){sim.reset();simTarget=0;}sim.safety?.resume();simPlaying=true;simLast=0;}updateSimulationUI();scheduleSimulation();};
$('sim-reset').onclick=()=>{if(!sim)return;simPlaying=false;simTarget=0;simActive=true;sim.reset();updateSimulationUI();draw();};
$('sim-end').onclick=()=>{if(!sim)return;simPlaying=false;simActive=true;simTarget=sim.plan.duration;scheduleSimulation();};
$('sim-progress').oninput=()=>{if(!sim)return;simPlaying=false;simActive=true;simTarget=Number($('sim-progress').value)/1000*sim.plan.duration;scheduleSimulation();};
$('sim-view').onchange=()=>{if(!sim)return;simActive=true;draw();};

$('sim-quality').onchange=()=>rebuildSimulationQuality();
$('sim-region').onchange=()=>rebuildSimulationQuality(false,$('sim-region').value);
$('sim-inspect').onclick=()=>{if(!sim)return;$('sim-quality').value='finish';$('sim-view').value='stock';$('sim-show-tool').checked=false;$('sim-show-paths').checked=false;$('showlimits').checked=false;$('sim-lighting').value='raking';rebuildSimulationQuality(true);};
$('sim-light-angle').oninput=()=>{$('sim-light-angle-value').textContent=$('sim-light-angle').value+'°';draw();};
$('sim-contrast').oninput=()=>{$('sim-contrast-value').textContent=$('sim-contrast').value+'%';draw();};
$('sim-lighting').onchange=draw;$('sim-show-tool').onchange=()=>{updateSimulationAlert(sim,document);draw();};
$('sim-transparent').onchange=draw;$('sim-show-paths').onchange=draw;
$('sim-material').onchange=()=>{draw();markProjectChanged();};
function stockAppearance(){
 return {material:$('sim-material').value,contrast:Number($('sim-contrast').value)/100,lightAngle:Number($('sim-light-angle').value)*Math.PI/180,lighting:$('sim-lighting').value};
}
function drawStock(project){
 const visual={...stockAppearance(),preview:simPlaying||Math.abs(simTarget-sim.time)>1e-7};
 const s=sim.stock,rendered=stockRenderer.draw(ctx,s,project,W,H,visual);
 updateSimulationDetail(!rendered);if(rendered)return;
 if(s.undercut||s.formVoids?.size){drawUndercutCanvas(ctx,s,project,W,H,visual);return;}
 // Bounded compatibility preview. Sample actual heights; never blur away ridges.
 const {nx,ny,dx,dy,x0,y0,heights,bottom}=s,step=Math.max(1,Math.ceil(Math.max(nx,ny)/120)),polys=[];
 const v=(i,j)=>[x0+i*dx,y0+j*dy,heights[Math.min(ny-1,j)*nx+Math.min(nx-1,i)]];
 const add=(vs,shade)=>{const pts=vs.map(project);polys.push({pts,depth:pts.reduce((n,p)=>n+p[2],0)/pts.length,shade:stockMaterialShade(visual.material,vs,{...visual,stock:s,defaultColor:shade})});};
 for(let j=0;j<ny;j+=step)for(let i=0;i<nx;i+=step){const i1=Math.min(nx,i+step),j1=Math.min(ny,j+step),a=v(i,j),b=v(i1,j),c=v(i1,j1),d=v(i,j1);add([a,b,c],'#9daab5');add([a,c,d],'#a6b3bd');}
 for(let i=0;i<nx;i+=step)for(const j of [0,ny]){const a=v(i,j),b=v(Math.min(nx,i+step),j);add([a,b,[b[0],b[1],bottom],[a[0],a[1],bottom]],'#647583');}
 for(let j=0;j<ny;j+=step)for(const i of [0,nx]){const a=v(i,j),b=v(i,Math.min(ny,j+step));add([a,b,[b[0],b[1],bottom],[a[0],a[1],bottom]],'#738594');}
 polys.sort((a,b)=>a.depth-b.depth);for(const {pts,shade} of polys){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=shade;ctx.fill();}
}
function currentDisplayParts(){const segment=sim?.currentSegment;return segment?motionDisplayParts({...segment,b:sim.position},sim.result):[];}
function currentDisplayKind(){if(sim?.cylindrical)return sim.kind==='cut'?'cut':sim.kind==='plunge'?'entry':'travel';if(sim?.indexed&&!sim.currentSegment)return 'travel';return currentDisplayParts().at(-1)?.kind??(sim?.kind==='rapid'?'travel':sim?.kind==='plunge'?'entry':'cut');}
function drawTool(project,line,scale){
 const pos=sim.position,p=sim.safety.tool(sim.currentParameters).mounted;
 const color=drawSimulationTool(ctx,project,pos,p,{...simulationAlertStyle(sim),transparent:$('sim-transparent').checked});
 const tip=project(pos);
 const label=sim.kind==='index'?rotaryUI.tr('indexing'):translateText(sim.kind==='done'?'Fim':sim.kind==='ready'?'Ponta da fresa':currentDisplayKind()==='entry'?'G1 · entrada':currentDisplayKind()==='travel'?'Deslocamento':'G1 · corte');
 ctx.save();ctx.beginPath();ctx.arc(tip[0],tip[1],3,0,2*Math.PI);
 ctx.strokeStyle='#17232c';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.fill();
 ctx.font='11px sans-serif';ctx.lineJoin='round';ctx.lineWidth=3;
 ctx.strokeText(label,tip[0]+10,tip[1]-8);ctx.fillStyle=color;ctx.fillText(label,tip[0]+10,tip[1]-8);ctx.restore();
}
new ResizeObserver(()=>{let r=canvas.getBoundingClientRect(),dpi=window.devicePixelRatio||1;W=r.width;H=r.height;canvas.width=Math.round(W*dpi);canvas.height=Math.round(H*dpi);ctx.setTransform(dpi,0,0,dpi,0,0);draw();}).observe(canvas);
function endViewDrag(){if(typeof assemblyPointer!=='undefined'&&assemblyPointer){assemblyUI?.pointerUp(0,0,assemblyPointer.id,true);assemblyPointer=null;}if(fixturePointer){fixtureManager?.pointerUp(0,0,fixturePointer.id,{cancel:true});fixturePointer=null;}drag=null;pointerStart=null;canvas.classList.remove('is-panning','is-rotating');}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 cameraRedraw.flush(); // Hit testing uses the last rendered projection.
 if(!recalculationRun&&assembly&&arrangingAssembly()&&e.button===0&&!drag&&!assemblyPointer){
  const r=canvas.getBoundingClientRect();
  if(assemblyUI.pointerDown(e.clientX-r.left,e.clientY-r.top,e.pointerId)){
   e.preventDefault();assemblyPointer={id:e.pointerId};canvas.setPointerCapture(e.pointerId);return;
  }
 }
 if(assemblyPointer)return;
 if(!recalculationRun&&e.button===0&&fixtureManager){const r=canvas.getBoundingClientRect();if(fixtureManager.pointerDown(e.clientX-r.left,e.clientY-r.top,e.pointerId)){e.preventDefault();fixturePointer={id:e.pointerId};canvas.setPointerCapture(e.pointerId);return;}}
 if(drag||![0,2].includes(e.button))return;
 e.preventDefault();canvas.focus({preventScroll:true});pointerStart=[e.clientX,e.clientY];
 drag={id:e.pointerId,mode:e.button===2?'pan':'rotate',x:e.clientX,y:e.clientY,moved:false};
 canvas.classList.add(drag.mode==='pan'?'is-panning':'is-rotating');canvas.setPointerCapture(e.pointerId);
};
canvas.onpointerleave=e=>{
 if(!drag&&zeroPick?.preview&&e.pointerType!=='touch')pointAtZeroHole(-Infinity,-Infinity);
};
canvas.onpointermove=e=>{
 if(!drag&&pickingZero&&e.pointerType!=='touch'){
  const r=canvas.getBoundingClientRect();pointAtZeroHole(e.clientX-r.left,e.clientY-r.top);
 }
 if(!drag&&(operation==='chamfer'||operation==='profile2d'||canvas.dataset.lineArrow)){
  const r=canvas.getBoundingClientRect();
  const x=e.clientX-r.left,y=e.clientY-r.top;
  const hover=!simActive&&!simulationPanelOpen&&!pickingZero&&(operation==='chamfer'?chamferEditor.hit(x,y):profileArrowAt(x,y));
  if(hover){canvas.dataset.lineArrow='1';canvas.style.cursor='pointer';}
  else if(canvas.dataset.lineArrow){delete canvas.dataset.lineArrow;canvas.style.cursor='';}
 }
 if(assemblyPointer?.id===e.pointerId){const r=canvas.getBoundingClientRect();assemblyUI.pointerMove(e.clientX-r.left,e.clientY-r.top,e.pointerId);return;}
 if(fixturePointer?.id===e.pointerId){const r=canvas.getBoundingClientRect();fixtureManager.pointerMove(e.clientX-r.left,e.clientY-r.top,e.pointerId);return;}
 if(!drag||e.pointerId!==drag.id)return;
 if(e.buttons!==(drag.mode==='pan'?2:1)){endViewDrag();return;}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(e.clientX-pointerStart[0],e.clientY-pointerStart[1])>=5)drag.moved=true;
 if(drag.moved&&zeroPick?.preview){zeroPick.preview=null;$('zero-pick-message').textContent=zeroPickHint();}
 if(drag.mode==='pan'){panX+=dx;panY+=dy;}
 else{yaw+=dx*.006;pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,pitch+dy*.006));}
 drag.x=e.clientX;drag.y=e.clientY;cameraRedraw.request();
};
canvas.onpointerup=e=>{
 if(assemblyPointer?.id===e.pointerId){
  const r=canvas.getBoundingClientRect();assemblyPointer=null;
  assemblyUI.pointerUp(e.clientX-r.left,e.clientY-r.top,e.pointerId);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);return;
 }
 if(fixturePointer?.id===e.pointerId){const r=canvas.getBoundingClientRect();fixturePointer=null;fixtureManager.pointerUp(e.clientX-r.left,e.clientY-r.top,e.pointerId);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);return;}
 if(!drag||e.pointerId!==drag.id)return;
 const select=drag.mode==='rotate'&&e.button===0&&!drag.moved&&pointerStart&&Math.hypot(e.clientX-pointerStart[0],e.clientY-pointerStart[1])<5;
 if(select)cameraRedraw.flush();
 endViewDrag();if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 if(recalculationRun)return;
 if(assembly&&arrangingAssembly()){const r=canvas.getBoundingClientRect();assemblyUI.pointerUp(e.clientX-r.left,e.clientY-r.top,e.pointerId,!select);return;}
 if(select&&pickingZero){
  const r=canvas.getBoundingClientRect();pointAtZeroHole(e.clientX-r.left,e.clientY-r.top,true);return;
 }
 if(select&&operation==='profile2d'&&!simActive&&!simulationPanelOpen&&!pickingZero&&!assemblyTargets?.picking()){
  const r=canvas.getBoundingClientRect(),arrow=profileArrowAt(e.clientX-r.left,e.clientY-r.top);
  if(arrow){invertProfileArrow(arrow.id);return;}
 }
 if(select&&operation==='chamfer'&&!simActive&&!simulationPanelOpen&&!pickingZero&&!assemblyTargets?.picking()){
  const r=canvas.getBoundingClientRect();
  if(chamferEditor.click(e.clientX-r.left,e.clientY-r.top))return;
 }
 if(select&&!simActive&&!simulationPanelOpen&&cylTrace?.surface.regions.picking()){
  const r=canvas.getBoundingClientRect();
  cylTrace.surface.regions.pick(e.clientX-r.left,e.clientY-r.top);return;
 }
 if(select&&assembly&&assemblyTargets?.picking()){
  const r=canvas.getBoundingClientRect(),hit=visibleMeshHitAt(e.clientX-r.left,e.clientY-r.top);
  const part=hit&&model.assemblyParts.find(item=>hit.index>=item.start&&hit.index<item.start+item.count);
  if(part)assemblyTargets.pick(part.id);else status(assemblyText('pickPartHint'));return;
 }
 if(select&&typeof leadUI!=='undefined'&&leadUI?.picking()&&!simActive&&!simulationPanelOpen){const r=canvas.getBoundingClientRect();leadUI.pick(e.clientX-r.left,e.clientY-r.top,faceProjection);}
 else if(select&&pickingProfileTabs){const r=canvas.getBoundingClientRect();pickProfileTabAt(e.clientX-r.left,e.clientY-r.top);}
 else if(select&&pickingArea){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(zRegionPicking)pickZRegionAt(x,y);else if(['drill','bore','thread','screwSeat','tap'].includes(operation))pickDrillAt(x,y);else if($('areaMode').value==='cavity')pickCavityAt(x,y);else if($('areaMode').value==='cad-profile')pickCADProfileAt(x,y);else if($('areaMode').value==='cad-pocket')pickCADPocketAt(x,y);else if($('areaMode').value==='model-lines')pickLineAt(x,y);else if(model.dxf)pickDXFAt(x,y);else pickFaceAt(x,y);}
};
canvas.onpointercancel=endViewDrag;canvas.onlostpointercapture=endViewDrag;
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.25,Math.min(20,zoom*Math.exp(-e.deltaY*.001)));cameraRedraw.request();},{passive:false});$('iso').onclick=()=>{yaw=-.65-workAxisAngle();pitch=.8;roll=0;draw();};$('sideview').onclick=()=>{yaw=-workAxisAngle();pitch=0;roll=0;draw();};$('view-limits').onclick=()=>{setZeroPicking(false);$('showlimits').checked=true;yaw=0;pitch=0;roll=0;zoom=1;panX=panY=0;$('view').scrollIntoView({behavior:'smooth',block:'center'});draw();};$('showlimits').onchange=draw;$('topview').onclick=()=>{yaw=-workAxisAngle();pitch=Math.PI/2;roll=0;draw();};$('fit').onclick=()=>{fixtureManager?.fit();zoom=1;panX=panY=0;draw();};$('showpath').onchange=draw;setModel(model,'Superfície de exemplo');

orientationCube=createViewCube(document.querySelector('.axis'),next=>{yaw=next.yaw-workAxisAngle();pitch=next.pitch;roll=0;draw();});orientationCube.update(yaw,pitch);

function updateToolNumberWarning(){
 const number=Number($('tool-number').value),others=entries.filter(e=>e.id!==editingId&&e.toolNumber===number),notice=$('tool-number-warning');
 let message='';
 if(others.length){const p=readParameters(),different=others.some(e=>toolSignature(operationParameters(e))!==toolSignature(p));message='Atenção: T'+number+' também é usada em '+others.map(e=>'“'+e.name+'”').join(', ')+'. Cada operação mantém os seus próprios parâmetros de fresa.'+(different&&typeof selectedPostProcessor!=='undefined'&&(selectedPostProcessor!=='mach3'||$('post-manual-pause')?.checked)?' Use um número de ferramenta diferente para cada geometria de fresa.':different?' Há fresas diferentes com esse número; o G-code usará Tn M6. As macros do Mach3 precisam executar a troca mesmo quando T se repete.':'');}
 if(notice){notice.hidden=!message;notice.textContent=message;notice.dataset.kind='warning';}return message;
}
function selectSeatTool(example){
 if(operation!=='screwSeat')return;
 try{
  const type=$('seatType').value;
  toolLibrary.refreshPicker();
  if(!example&&$('tool').value===(type==='countersink'?'vbit':'flat'))return;
  let tool;
  if(example){
   // A temporary example only. Never replace the cutting length or tool
   // number of a registered engraving bit with a countersink's geometry.
   const toolNumber=exampleToolNumber();
   tool={toolNumber,name:'V 90° · Ø16 mm',tool:'vbit',vAngle:90,diameter:16,tipDiameter:.2,
    flute:7.9,shankDiameter:8,reach:25,flutes:2,rpm:6000,feed:240,plunge:80};
  }else tool=toolLibrary.getDefaultForOperation('screwSeat',type);
  $('step').value=String(tool.diameter/4);
  applyLibraryTool(tool);
 }catch(error){status(error.message,'error');}
}
function exampleToolNumber(){
 const used=new Set([...readToolLibrary(appStorage()),...entries].map(t=>t.toolNumber));
 const toolNumber=Array.from({length:999},(_,i)=>i+1).find(t=>!used.has(t));
 if(!toolNumber)throw Error('Não há número T disponível para a ferramenta padrão.');
 return toolNumber;
}
function applyLibraryTool(tool,event){
 if(operation==='profile2d'&&$('profilePassMode').value==='vertical'&&tool.tool!=='flat')throw Error('Ferramenta incompatível com esta operação ou montagem.');
 tool={...tool,...validateLibraryTool({...tool,name:tool.name??'Ferramenta'})};
 // Match the sample mounting used when opening a new rotary operation.
 // Never fill unknown shank dimensions on a user's measured setup.
 if(tool.tool==='tapered-ball'&&typeof cylTrace!=='undefined'&&cylTrace?.surface.current()&&selectedMachine.rotaryA?.exampleHardware){
  rotaryUI.exampleTool(tool);
 }
 if(isSpecialMill(tool)&&!allowsSpecialMill(tool,operation))throw Error('Ferramenta incompatível com esta operação ou montagem.');
 if(['t-slot','keyhole'].includes(tool.tool)&&!allowsDovetailTool())throw Error('Selecione linhas retas no Contorno 2D ou use a Gravação em Linha.');
 if(tool.tool==='dovetail'&&!allowsDovetailTool())throw Error('Use a fresa rabo de andorinha na Gravação em Linha de 3 eixos ou em linhas retas no Contorno 2D.');
 if(operation==='vcarve'&&tool.tool!=='vbit')throw Error('Selecione uma região fechada e uma fresa em V.');
 if(tool.tool==='vbit'&&!['vcarve','trace','chamfer','screwSeat'].includes(operation))throw Error('Use a fresa em V na Gravação em Linha.');
 const flatDrill=operation==='drill'&&tool.tool==='flat';
 if(flatDrill&&!allowsFlatDrilling())throw Error('Ferramenta incompatível com esta operação ou montagem.');
 if(!flatDrill&&(operation==='drill')!==(tool.tool==='drill'))throw Error(operation==='drill'?'Escolha uma ferramenta compatível com o ciclo de furação.':'Ferramenta incompatível com esta operação ou montagem.');
 if((operation==='thread')!==(tool.tool==='threadMill')||operation==='bore'&&tool.tool!=='flat')throw Error('Ferramenta incompatível com a operação.');
 if(operation==='chamfer'){
  if(!isChamferTool(tool))throw Error('Ferramenta incompatível com esta operação ou montagem.');
  $('chamferPrepared').checked=false;
 }
 if((operation==='tap')!==(tool.tool==='tap'))throw Error('Use um macho em uma montagem de três eixos.');
 if(operation==='tap')fillTapping({...tool,drillRetract:$('tapRetract').valueAsNumber});
 if(operation==='thread')fillThreadTool(tool);
 if(operation==='screwSeat'&&tool.tool!==($('seatType').value==='countersink'?'vbit':'flat'))throw Error('Ferramenta incompatível com a operação.');
 if(['thread','bore','screwSeat'].includes(operation))$('blankConfirmed').checked=false;
 if(operation==='drill'){
  if((tool.drillKind??'twist')!==drillKindForCycle($('drillCycle').value))throw Error('Escolha uma ferramenta compatível com o ciclo de furação.');
  // The visible drilling feed is axial. Leave the stored lateral feed intact.
  if(flatDrill)tool={...tool,feed:tool.plunge,drillAngle:180};
  fillDrillTool(tool);$('drillAngle').value=String(tool.drillAngle);
 }
 if(['face','contours2d','adaptive3d','adaptive2d','profile2d'].includes(operation)&&tool.tool!=='flat'&&!isSpecialMill(tool)&&!(operation==='profile2d'&&['dovetail','t-slot','keyhole'].includes(tool.tool)))throw Error('Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.');
 $('libraryToolId').value=tool.id??'';
 $('operation-library-select').value=tool.id??'';
 $('operation-library-use').disabled=!$('operation-library-select').value;
 const notice=$('operation-library-message');if(notice){notice.textContent='';notice.hidden=true;}
 if(tool.tool==='vbit')for(const key of ['vAngle','tipDiameter'])$(key).value=String(tool[key]);
 if(isSpecialMill(tool))for(const key of ['cornerRadius','barrelRadius','leadAngle','bodyDiameter','bodyLength'])$(key).value=String(tool[key]??'');
 if(tool.tool==='dovetail')$('dovetailAngle').value=String(tool.dovetailAngle);
 if(['dovetail','t-slot','keyhole'].includes(tool.tool))for(const key of ['neckDiameter','neckLength'])$(key).value=String(tool[key]);
 if(typeof slotToolUI!=='undefined'&&['t-slot','keyhole'].includes(tool.tool))slotToolUI?.restore({...slotToolUI.read({operation,tool:tool.tool}),slotPrepared:false,neckCutting:tool.neckCutting,keyholePlunge:tool.keyholePlunge});
 for(const id of ['tool','diameter','taperAngle','flute','flutes','feed','plunge','rpm'])$(id).value=String(tool[id]??(['drill','tap'].includes(operation)&&['feed','rpm','plunge'].includes(id)?'':id==='flutes'?2:5));
 $('reach').value=tool.reach===undefined||tool.reach===null?'':String(tool.reach);for(const key of ['shankDiameter'])$(key).value=tool[key]==null?'':String(tool[key]);
 if(tool.tool==='barrel'){
  $('tipDiameter').value=String(tool.tipDiameter);$('parallelMultiLayer').checked=false;
  $('zPrecleared').checked=false;
  if(operation==='parallel')$('depthlabel').style.display='none';
 }
 $('tool').formProfile=tool.tool==='form'?structuredClone(tool.formProfile):null;
 if(tool.tool==='form')prepareFormOperation();
 if(tool.tool==='roundover')applyRoundoverDepth();
 $('tool-number').value=String(tool.toolNumber);invalidate();
 if(typeof selectPlungeTool==='function')selectPlungeTool(event);
 camWorkspace.open('operation','strategy');
 const warning=updateToolNumberWarning();
 if(operation==='drill'&&!tool.id){
  status('Exemplo sem vínculo com a biblioteca. Confira a ferramenta real, o número T e os avanços.');
  return;
 }
 status('T'+tool.toolNumber+' · “'+tool.name+'” aplicada nesta operação. Confira os parâmetros e recalcule o percurso.'+(warning?' '+warning:''),warning?'warning':'success');
}
const toolLibrary=initToolLibrary({
 getSeatType:()=>$('seatType').value,
 getDrillKind:()=>drillKindForCycle($('drillCycle').value),allowFlatDrilling:allowsFlatDrilling,
 allowDovetail:allowsDovetailTool,allowSpecialMill:allowsSpecialMill,
 getOperation:()=>operation,
 getCurrent:()=>({...($('tool').value==='tap'?copyTapProfile(readTapping()):{}),...($('tool').value==='threadMill'?readThreadTool():{}),...($('tool').value==='form'?{formProfile:structuredClone($('tool').formProfile)}:$('tool').value==='barrel'?{tipDiameter:$('tipDiameter').valueAsNumber,cornerRadius:$('cornerRadius').valueAsNumber,barrelRadius:$('barrelRadius').valueAsNumber}:['bull','roundover'].includes($('tool').value)?{cornerRadius:$('cornerRadius').valueAsNumber}:$('tool').value==='face-mill'?Object.fromEntries(['leadAngle','bodyDiameter','bodyLength'].map(k=>[k,$(k).valueAsNumber])):{}),...(['t-slot','keyhole'].includes($('tool').value)?{neckDiameter:$('neckDiameter').valueAsNumber,neckLength:$('neckLength').valueAsNumber,neckCutting:$('neckCutting').checked,keyholePlunge:$('keyholePlunge').checked}:{}),...($('tool').value==='dovetail'?Object.fromEntries(['dovetailAngle','neckDiameter','neckLength'].map(key=>[key,$(key).valueAsNumber])):{}),...($('tool').value==='vbit'?{vAngle:Number($('vAngle').value),tipDiameter:Number($('tipDiameter').value)}:{}),...($('tool').value==='drill'?readDrillTool():{}),...Object.fromEntries(['shankDiameter'].map(key=>[key,$(key).value.trim()===''?null:Number($(key).value)])),toolNumber:Number($('tool-number').value),reach:$('reach').value.trim()===''?null:Number($('reach').value),...Object.fromEntries(['tool','diameter','taperAngle','flute','flutes','feed','plunge','rpm'].map(id=>[id,id==='tool'?$(id).value:['drill','tap'].includes(operation)&&$(id).value.trim()===''?null:Number($(id).value)]))}),
 openLibrary:()=>camWorkspace.open('library'),
 applyTool:applyLibraryTool,
 onChanged:tools=>{toolReachUI?.refresh();syncToolPresets(appStorage(),tools);presetLibraryUI?.refresh();materialPresetsUI?.refresh();},
 onRefreshed:()=>{toolReachUI?.refresh();presetLibraryUI?.refresh({sync:false});materialPresetsUI?.refresh();}
});
updatePlungeNotice=toolLibrary.updatePlungeNotice;
$('tool-number').value=String(toolLibrary.defaultToolNumber);
function leadContext(){
 const tool=$('tool').value,finishing=['parallel','zContour','scallop'].includes(operation);
 const endpoints=!finishing&&(isUndercutTool(tool)||selectedLateralForm());
 const adaptive=operation==='adaptive2d'&&typeof roughing2dDraft!=='undefined'&&!roughing2dDraft.legacy;
 const spatial=operation==='adaptive3d';
 const roughing3d=spatial&&(tool==='flat'||$('adaptiveStrategy').value==='contour'&&['bull','tapered-flat'].includes(tool));
 const cavityCount=spatial&&$('areaMode').value==='cavity'?cavitySelections.length:0;
 const finishTool=finishing&&(operation==='parallel'?['flat','ball','tapered-ball','bull','tapered-flat','barrel','form'].includes(tool):
  tool==='ball'||operation==='zContour'&&['barrel','form'].includes(tool));
 const available=!(operation==='profile2d'&&$('profilePassMode').value==='vertical')&&(adaptive||roughing3d||finishTool||['trace','profile2d','contours2d'].includes(operation))&&!model.assemblyParts&&
  !(typeof rotary!=='undefined'&&rotary)&&!(typeof cylTrace!=='undefined'&&(cylTrace?.read()||finishing&&cylTrace?.surface?.current()));
 const strategy=adaptive?$('roughing2dStrategy').value:null;
 const allowPreclear=operation==='parallel'&&finishTool&&!['barrel','form'].includes(tool)&&!$('parallelMultiLayer')?.checked;
 const restrictedFinish=finishing&&(operation==='parallel'&&$('parallelMultiLayer')?.checked||tool==='form'&&$('form-auto-rough')?.checked);
 const regionPreclear=finishing&&!allowPreclear&&!restrictedFinish?$('zPrecleared'):null;
 return {available,endpoints,operation,strategy,cavityCount,finishing,allowPreclear,restrictedFinish,regionPreclear,
  refiningScallop:operation==='scallop'&&$('scallopRefine').checked,
  shapes:finishTool||!endpoints&&!['roundover','form'].includes(tool)};
}
function leadPaths(){
 if(leadContext().finishing){
  const mode=$('areaMode').value,z=Number($('top').value)||0;
  // XY preferences need only a projection plane. Do not infer edges or
  // circle centres from a mesh, or generate a toolpath just for picking.
  if(mode==='cavity')return pocketLeadLoops(cavitySelections,[],z);
  if(mode==='faces'&&!selectedFaces.size&&!cadSelectedIds.length&&!parallelCADSelection?.length)return [];
  if(mode==='stock'&&operation!=='parallel'&&!zRegion)return [];
  return [{points:[],z}];
 }
 if(operation==='adaptive3d')return $('areaMode').value==='cavity'?pocketLeadLoops(cavitySelections,[],Number($('top').value)||0):[];
 if(operation==='contours2d'){
  const mode=$('areaMode').value,z=Number($('top').value)||0;
  if(mode==='cad-pocket'){
   if(!cadPocketSelection)return [];
   const profiles=projectSource?.step?stepProfilesForModel(projectSource,originalModel,model):[];
   return pocketLeadLoops([].concat(cadPocketSelection),profiles);
  }
  if(mode==='cavity')return pocketLeadLoops(cavitySelections,[],z);
  if(mode==='faces')return draftFaceOutline().edges.map(([a,b])=>({points:[a,b],z:a[2]??z}));
  if(mode==='stock'){
   const [w,d]=model.size,mx=Number($('marginX').value)||0,my=Number($('marginY').value)||0;
   return [{points:[[-mx,-my],[w+mx,-my],[w+mx,d+my],[-mx,d+my],[-mx,-my]],z}];
  }
 }
 if($('areaMode').value==='model-lines')return profileLines.map(({a,b})=>({points:[a,b],z:a[2]}));
 const geometry=profileGeometryLoops(),byId=model.dxf?dxfTracePaths(model.dxf).byId:null;
 return (geometry.original??geometry.loops).map((points,index)=>{
  const profile=geometry.profiles?.[index],path=byId?.get(dxfProfileIds[index]);
  const circle=path?.circle??($('areaMode').value==='cad-profile'?cadProfileSelections[index]?.circle:profile?.circle);
  const segments=path?(path.segmentIds??[Number(String(path.id).slice(1))]).map(i=>model.dxf.segments[i]).filter(Boolean):[];
  const source=segments.length>0;
  return {points,circle,z:profile?.z??(model.dxf?0:Number($('top').value)||0),
   vertices:source?segments.flatMap(edge=>[edge.a,edge.b]):undefined,
   centers:source&&!circle?segments.filter(edge=>edge.c).map(edge=>edge.c):[]};
 });
}
leadUI=initLeadUI({context:leadContext,origin:()=>currentOrigin(true),toWork,fromWork,paths:leadPaths,formatTime:formatMachiningHours,
 geometryKey:()=>leadGeometryKey(operation==='adaptive3d'?{areaMode:$('areaMode').value,areaCavities:cavitySelections}:readParameters()),
 preclearContext:()=>{
  const p=readParameters();
  return {model,key:JSON.stringify([leadGeometryKey(p),p.libraryToolId,p.tool,p.diameter,p.taperAngle,p.cornerRadius,p.flute,
   p.reach,p.shankDiameter,p.marginX,p.marginY,p.top,p.bottomMargin,p.allowance,p.limitTopRef,p.limitTopOffset,p.limitBottomRef,p.limitBottomOffset])};
 },
 status,change:()=>invalidate(),draw:()=>draw(),
 preparePick:()=>{
  leaveGeometrySelection();setZeroPicking(false);clearSimulation();
  yaw=-workAxisAngle();pitch=Math.PI/2;roll=0;
 }
});
slotToolUI=initSlotToolUI(()=>invalidate());
formFinishUI=initFormFinishUI({getTools:()=>readToolLibrary(appStorage()),onChange:()=>invalidate()});
dovetailJointUI=initDovetailJointUI({getTools:()=>readToolLibrary(appStorage()),onChange:()=>invalidate(),isTrace:()=>operation==='trace'&&allowsDovetailTool()});
presetLibraryUI=initPresetLibraryUI({getCurrent:readParameters,getTools:()=>readToolLibrary(appStorage()).filter(tool=>isChamferTool(tool)||!['vbit','dovetail','t-slot','keyhole','bull','tapered-flat','face-mill','roundover','barrel','form'].includes(tool.tool)),onChanged:()=>materialPresetsUI?.refresh(),onApply:(changes,record)=>{applyMaterialPreset(changes);materialPresetsUI?.choose(record.material);camWorkspace.open('operation','strategy');},isBusy:()=>projectIOBusy||!!worker||!!cavityWorker||!!recalculationRun||rotationPending});
materialPresetsUI=initMaterialPresets({getCurrent:readParameters,getPreset:getOperationPreset,getMaterials:getOperationPresetMaterials,applyPreset:applyMaterialPreset,openLibrary:openPresetLibrary,isBusy:()=>projectIOBusy||!!worker||!!cavityWorker||!!recalculationRun||rotationPending});
function resolvePresetTool(parameters,tools){
 if(parameters.operation==='drill')tools=tools.filter(tool=>(tool.drillKind??'twist')===(parameters.drillKind??'twist'));
 tools=tools.filter(tool=>parameters.operation==='tap'?tool.tool==='tap':tool.tool==='tap'?false:parameters.operation==='screwSeat'?tool.tool===parameters.tool:parameters.operation==='chamfer'?isChamferTool(tool):parameters.operation==='thread'?tool.tool==='threadMill':parameters.operation==='bore'?tool.tool==='flat':!['threadMill','vbit','dovetail','t-slot','keyhole','bull','tapered-flat','face-mill','roundover','barrel','form'].includes(tool.tool)&&(tool.tool==='drill')===(parameters.operation==='drill'));
 if(parameters.libraryToolId)return tools.find(tool=>tool.id===parameters.libraryToolId)??null;
 let current;try{current=presetReferenceCutter(parameters);}catch{return null;}
 const same=tools.filter(tool=>JSON.stringify(presetReferenceCutter(tool))===JSON.stringify(current));
 return same.length===1?same[0]:null;
}
function getOperationPreset(material,parameters){
 const tools=readToolLibrary(appStorage()),tool=resolvePresetTool(parameters,tools);
 if(!tool)return {blocked:'Aplique uma fresa cadastrada à operação para consultar os presets dela. Seus parâmetros atuais serão preservados até aplicar.',changes:{}};
 const record=getPresetForTool(readPresetLibrary(appStorage()),tool.id,material);
 if(!record)return {blocked:'O preset desta fresa não está disponível. Abra a biblioteca de presets.',changes:{}};
 return presetProposal(record,parameters,{tools});
}
function getOperationPresetMaterials(parameters){
 if(['vcarve','trace'].includes(parameters.operation))return [];
 const tools=readToolLibrary(appStorage()),tool=resolvePresetTool(parameters,tools);if(!tool)return [];
 const labels={aluminum:'Alumínio',softwood:'MDF / Pinus / Madeira macia',plywood:'Compensado / Madeira média',hardwood:'Madeira dura · Ipê, Jatobá, Roxinho',graphite:'Grafite',steel:'Aço baixo carbono'};
 return readPresetLibrary(appStorage()).filter(record=>record.toolId===tool.id).map(record=>({id:record.material,label:labels[record.material]??record.name}));
}
function openPresetLibrary(material){
 camWorkspace.open('library','presetlibrary');
 const p=readParameters(),tool=resolvePresetTool(p,readToolLibrary(appStorage()));
 presetLibraryUI.openForCurrent(tool?.id);
 const record=tool&&material?getPresetForTool(readPresetLibrary(appStorage()),tool.id,material):null;
 if(record)presetLibraryUI.edit(record.id);
}
function applyMaterialPreset(changes){
 if(operation==='profile2d'&&$('profilePassMode').value==='vertical')throw Error('O preset não é compatível com a operação atual.');
 if(projectIOBusy||worker||cavityWorker||recalculationRun||rotationPending)throw Error('Aguarde a tarefa atual terminar.');
 const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...(['peck','chipBreak'].includes($('drillCycle').value)?['drillPeck']:[])]:['feed','rpm','plunge',...(operation==='adaptive3d'?['adaptiveLoad','depth','adaptiveFineStep']:['step',...(['rough','profile2d'].includes(operation)||operation==='face'&&$('faceMultiPass').checked?['depth']:[])])];
 if(!changes||!Object.keys(changes).length||Object.entries(changes).some(([key,value])=>!allowed.includes(key)||!Number.isFinite(value)||(key==='adaptiveFineStep'?value<0:value<=0)))throw Error('Parâmetros do preset inválidos para esta operação.');
 const p=readParameters(),depth=changes.depth??p.depth;
 if(operation==='drill'&&(p.tool!=='drill'||changes.rpm<1||changes.drillPeck!==undefined&&(changes.drillPeck<.001||!Number.isFinite(p.flute)||changes.drillPeck>p.flute)))throw Error('O preset excede os limites da máquina ou da ferramenta.');
 if(p.adaptiveEngagement&&(changes.adaptiveLoad>p.diameter/2+1e-9||changes.adaptiveLoad<p.diameter*.011-1e-9))throw Error('No Adaptativo 3D, use carga radial entre 1,1% e 50% do diâmetro da fresa.');
 if(changes.feed>3000||changes.plunge>3000||changes.rpm>24000||changes.step>p.diameter*.8+1e-9||changes.adaptiveLoad>p.diameter*.8+1e-9||changes.depth>Math.min(p.flute,p.reach??p.flute)+1e-9||changes.adaptiveFineStep>depth+1e-9)throw Error('O preset excede os limites da máquina ou da ferramenta.');
 if(operation==='tap')$('tapConfirmed').checked=false;
 for(const [key,value] of Object.entries(changes))$(key).value=String(value);
 invalidate();status('Preset aplicado somente na operação atual. Confira os valores e recalcule o percurso.','success');
}
toolReachUI=initToolReachUI({getMachine:()=>selectedMachine,getModel:()=>model,getTools:()=>readToolLibrary(appStorage()).filter(tool=>!['tap','threadMill','vbit','drill','dovetail','t-slot','keyhole','face-mill','roundover','form'].includes(tool.tool)),getCurrentTool:()=>$('tool').value==='tap'||isUndercutTool($('tool').value)||['face-mill','roundover','form'].includes($('tool').value)?null:({...readParameters(),toolNumber:Number($('tool-number').value)}),onMapChange:()=>draw()});
machineLibraryUI=initMachineLibraryUI({loadRotary,getLanguage:()=>document.documentElement.lang.slice(0,2),getCurrent:()=>selectedMachine,onApply:applyProjectMachine,isBusy:()=>projectIOBusy});
function refreshImportedAppSettings(data){
 if(typeof unitUI!=='undefined')unitUI?.preferences();
 if(data.posts)refreshCustomPosts(document,getPostProcessor(selectedPostProcessor),getLanguage());
 toolLibrary.refresh({reset:true});presetLibraryUI.refresh({sync:false,reset:true});materialPresetsUI.refresh();machineLibraryUI.refresh();toolReachUI.refresh();
 setLanguage(data.preferences.language,{persist:false});refreshLanguagePreferences();
}
const settingsBackupUI=initAppSettingsUI({
 isBusy:()=>projectIOBusy||!!worker||!!cavityWorker||!!recalculationRun||rotationPending,
 canImport:()=>!toolLibrary.hasUnsavedChanges()&&!presetLibraryUI?.hasUnsavedChanges(),
 onImported:refreshImportedAppSettings
});
const hasClosedProfiles=new WeakMap();
function supportsRibbonOperation(op){
 const drawing=model.dxf;
 if(!drawing)return op!=='vcarve'&&(op!=='trace'||!model.assemblyParts);
 if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;
 if(!['vcarve','profile2d','contours2d','adaptive2d'].includes(op))return false;
 if(!hasClosedProfiles.has(drawing))hasClosedProfiles.set(drawing,dxfPaths(drawing).some(path=>path.kind==='closed'));
 return hasClosedProfiles.get(drawing)||op==='profile2d'&&drawing.segments?.some(edge=>!edge.c);
}
const planarPicker=document.querySelector('.operation-picker [data-op="contours2d"] strong');if(planarPicker)planarPicker.innerHTML=flatFinishIcon()+' <span>Desbaste 2D</span>';
fixtureManager=createFixtureManager({getStock:()=>({min:[-(Number($('marginX').value)||0),-(Number($('marginY').value)||0),-model.size[2]-(Number($('bottomMargin').value)||0)],max:[model.size[0]+(Number($('marginX').value)||0),model.size[1]+(Number($('marginY').value)||0),Number($('top').value)||0]}),getOrigin:currentOrigin,getTarget:exportTarget,getTargetIdentity:fixtureTargetIdentity,isBusy:()=>!!(projectIOBusy||worker||cavityWorker||recalculationRun||projectTabsBusy||simPlaying),onChange:fixturesChanged,onDraw:()=>draw(),onStatus:status,onOpen:()=>camWorkspace?.open('setup','fixtures'),onPlace:id=>{if(id){leaveGeometrySelection();setZeroPicking(false);$('topview').click();}}});
document.querySelector('.viewport').append(fixtureManager.badge);
function pluginContext(committing=false){
 const tab=activeProjectTab();
 if(!tab||projectTabsBusy&&!committing||projectIOBusy)return null;
 return {tabId:tab.id,projectId:tab.id,setupId:tab.configurationBook?.activeId??tab.id,
  revision:projectRevision,authorization:'local:'+projectSessionVersion};
}
// Private ports for a single, explicitly approved transfer. The worker
// receives ordinary project data only, with no session, path or save handles.
// These ports are private to the trusted UI. Native drawings and selections
// never enter the sandbox, even when a different document is inspected.
function vectorView(drawing){
 if(!drawing||drawing.segments.length>256)return null;
 const paths=dxfPaths(drawing);
 if(paths.length>64||paths.some(p=>p.kind==='branched')||
    paths.reduce((n,p)=>n+p.chains.reduce((m,c)=>m+c.length,0),0)>4096)return null;
 return {drawing,paths,size:dxfStockModel(drawing).size};
}
function externalBlocked(){
 const book=activeProjectTab()?.configurationBook;
 const blocked=book&&externalDependency(book.items,book.activeId);
 if(blocked)status('🔒 '+blocked.calculation.packageId+' · '+(getLanguage()==='pt'?'Revise a operação na árvore ou use uma configuração independente.':'Review the operation in the tree or use an independent setup.'),'error');
 return !!blocked;
}
const pluginProject={
 // The review never owns a project handle. Validate a complete, detached
 // replacement, then exchange the book synchronously after the last lease
 // and revision checks. Cancel, close, save failure and stale jobs leave it.
 stageRecipe(expected,recipe){
  const tab=activeProjectTab(),book=tab.configurationBook;
  const current={...captureProjectState(true),units:unitUI?.snapshot()};
  const next=stageExternalOperation(book,expected,recipe,current,translateText('Configuração 1'),serializeProject);
  return ()=>{
   if(tab!==activeProjectTab()||book!==tab.configurationBook||activeConfiguration()?.externalOperation!==expected)
    throw Error('stale');
   tab.configurationBook=next;
   try{markProjectChanged();}
   catch(error){tab.configurationBook=book;throw error;}
  };
 },
 rotary:{
  engine:{loadRotary,validateMachineProfile,resolveOrigin,toWork,getPostProcessor,postRotaryLines,
   validateControllerProgram,validateMach4Tools,cutterProfile,createProgram,gcodeLines,requiresToolChange,
   Simulation,simulationTimingSummary,stoppedLinearMotionDuration,simulationMotionSegments,createFixtureCollisionQuery,stageLocalOutput},
  context:()=>pluginProject.cuts.context(),
  read(){
   assertManualOutput(true);
   if(!pluginProject.context()||modelSourceContext().imported||projectSource||rotary||assembly||currentSetupHistory()||
    camWorkspace.currentWorkbench()!=='xyz'||entries.length||result||editingDirty||draftPending||simPlaying||
    editingId!==null||worker||cavityWorker||recalculationRun)throw Error('setup');
   unitUI?.check();
   const {tabId,projectId}=pluginProject.context();
   return {...localOutputState(),tabId,projectId,revision:candidateContentRevision()};
  },
  save(blob,check,authorize){
   assertManualOutput(true);
   return saveDownload(blob,'Rotary.nc',{kind:'gcode',check,authorize});
  },
  editors(){
   assertManualOutput();
   if(!pluginProject.context()||assembly||editingDirty||draftPending||editingId!==null||simPlaying||
    worker||cavityWorker||recalculationRun||!selectedMachine.rotaryA||presetLibraryUI?.hasUnsavedChanges())return [];
   const mode=camWorkspace.currentWorkbench(),post=getPostProcessor(selectedPostProcessor);
   if(fixtureManager.getFixtures().length||rotaryUI?.pendingSetup()||currentSetupHistory())return [];
   if(mode==='indexed'&&rotary&&post.indexed){
    return ['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'].filter(supportsRibbonOperation);
   }
   return mode==='continuous'&&post.inverseTime?['rough','model','relief','trace'].filter(camWorkspace.rotaryActionAllowed):[];
  },
  async ready(){await indexedModule();},
  mount:()=>selectedMachine.rotaryA?.orientation==='B'?'B/Y':'A/X',
  open(id){
   if(!this.editors().includes(id)||!projectTabCanLeave()||!rotaryUI)throw Error('setup');
   if(rotary){
    rotaryUI.ensureApplied();
    startNewOperation(id,()=>camWorkspace.open('operation',undefined,{force:true}));
   }else if(id==='trace')cylTrace.open();
   else cylTrace.surface.open(id);
  }
 },
 // Only the bounded recipe can be saved. The calculated candidate stays
 // outside the native draft, MCP selection and ordinary export target.
 cuts:{
  engine:{resolveOrigin,toWork,fromWork,gcodeLines,Simulation,simulationMotionSegments,validateFixtures,createFixtureCollisionQuery,stageLocalOutput},
  context(){
   const current=pluginProject.context();
   return current&&{...current,revision:candidateContentRevision()};
  },
  read(){
   assertManualOutput(true);
   if(!pluginProject.context()||camWorkspace.currentWorkbench()!=='xyz'||rotary||assembly||currentSetupHistory()||
    entries.length||result||editingDirty||draftPending||simPlaying||!model.dxf)throw Error('setup');
   unitUI?.check();
   const {tabId,projectId}=pluginProject.context();
   return {...localOutputState(),tabId,projectId,revision:candidateContentRevision()};
  },
  save(blob,check,authorize){
   assertManualOutput(true);
   return saveDownload(blob,'XYZ.nc',{kind:'gcode',check,authorize});
  }
 },
 vectors:{
  current:()=>vectorView(model.dxf),
  prepare({unit,segments,thickness}){
   return vectorView(prepareDXFDrawing({unit,segments},{unit,thickness,name:'XY.dxf'}));
  },
  highlight(drawing,ids,measure){
   if(!drawing){
    if(vectorHighlight){vectorHighlight=null;if(!projectRestoring)draw();}
    return;
   }
   if(model.dxf!==drawing||projectTabNavigationBusy()||simPlaying)return;
   const paths=dxfPaths(drawing).filter(p=>ids.includes(p.id));
   if(paths.length!==ids.length)return;
   vectorHighlight={drawing,paths,measure};draw();
  },
  importDrawing(drawing,authorize){
   const pluginWorkbench=camWorkspace.getViewState().pluginWorkbench;
   return newProjectTab({authorize,initialize(){
    camWorkspace.setWorkbench('xyz');
    commitVectorDrawing(drawing);
    camWorkspace.restoreViewState({workbench:'xyz',pluginWorkbench,panel:'setup',tab:'stock'});
   }});
  },
  open(request,drawing,drillNotice){
   const view=vectorView(model.dxf);
   if(!view||drawing!==view.drawing||projectTabsBusy||projectTabNavigationBusy()||projectRestoring||
      !projectTabCanLeave()||rotationPending||editingDirty||draftPending||simPlaying)throw Error('pending');
   const plan=resolveVectorEditor(request,{paths:view.paths,thickness:view.size[2],mode:camWorkspace.currentWorkbench(),channel:'workbench',
    authorize:d=>!rotary&&!assembly&&!currentSetupHistory()&&supportsRibbonOperation(d.id)});
   const op=plan.operation,number=op==='drill'?exampleToolNumber():null;
   // projectTabCanLeave and the pending guard above keep this call on
   // the synchronous path. A confirmation may not retain this selection.
   startNewOperation(op,()=>{
    for(const id of ['areaMode','limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset',
     'depth','contourDepthMode','contourDepth','silhouetteSide'])if(Object.hasOwn(plan,id))$(id).value=String(plan[id]);
    dxfProfileIds=plan.dxfProfileIds??[];
    if(op==='drill'){
     drillHoles=plan.drillHoles;
     // Detached suggestion only. Never associate a changed diameter with
     // the identity or tool number of a real library cutter.
     $('libraryToolId').value=$('operation-library-select').value='';
     $('operation-library-use').disabled=true;
     $('diameter').value=String(plan.diameter);$('tool-number').value=String(number);
     for(const field of ['shankDiameter','reach','flute','rpm','feed','plunge','feedPerTooth','cuttingSpeed'])$(field).value='';
    }
    invalidate();camWorkspace.open('operation',op==='drill'?'tool':'area',{force:true});
    if(op==='drill')status(drillNotice,'warning');
   });
  }
 },
 title:()=>$('project-name').value.trim()||'Projeto CAM',
 context(committing){
  if(projectTabNavigationBusy()||projectRestoring||rotationPending||startupUI?.isOpen())return null;
  return pluginContext(committing);
 },
 capture(){
  const data=captureProjectState();
  function checked(state){
   const doc=loadConfigurationState(state,{externalTransfer:true});
   if(doc.draft?.editingDirty||doc.draft?.pending||doc.draft?.rotationPending)throw Error('pending');
   return doc;
  }
  if(data.configurations)data.configurations=data.configurations.map(row=>({...row,state:checked(row.state)}));
  else checked(data);
  return data;
 },
 async open(data,filename,authorizeOpen){
  if(data.workbench==='continuous'||data.rotary||hasCylinderTrace(data)||hasRotaryFinish(data))await indexedModule();
  if(data.source?.step||data.assembly)await restoreProjectSTEPFaces(data);
  const rotated=data.configurations?configurationWorkingModel(data):rotateModel(data.originalModel,data.rotation);
  if(!projectTabUI||projectIOBusy||projectTabsBusy)throw Error('stale');
  return openProjectInTab(data,rotated,{filename,authorizeOpen});
 }
};
camWorkspace=initWorkspace({leadUI,pluginContext,pluginProject,onCylinderTrace:openTraceCylinder,onRotaryFinish:openRotaryFinish,isAssembly:()=>!!assembly,getModelActions:()=>assemblyUI?.modelActions()??[],fixtures:fixtureManager.ui,settingsBackup:settingsBackupUI,machineLibrary:machineLibraryUI,reachAnalysis:toolReachUI,getEditingOperation:()=>['contours2d','adaptive2d'].includes(operation)?operationNames.contours2d:editingId===null?null:operationNames[operation],library:toolLibrary,presetLibrary:presetLibraryUI,onCalculateProgram:calculateSavedOperations,onNewOperation:startNewOperation,onWorkbenchChange:changeWorkbench,supportsOperation:supportsRibbonOperation,canCreateOperation:()=>!projectIOBusy&&!worker&&!cavityWorker&&!recalculationRun,getModelSource:modelSourceContext,onOpenSolidCraft:openSolidCraftOptions,importModel:requestModelFile,onRefreshModel:()=>requestSTL(true),onEditRelief:editProjectRelief,onEditVectorization:editProjectVectorization,onExportModel:exportEmbeddedModel,onExportSTEP:exportOriginalSTEP,onRecalculateOperation:id=>recalculateProgram(id),canRecalculateOperation:()=>!projectIOBusy&&!worker&&!cavityWorker&&!recalculationRun&&!editingDirty&&!rotationPending,beforePanelChange,onPanelChange:which=>{if(assembly)draw();if(which!=='setup')fixtureManager?.setActive(false);if(which!=='operation'){leaveGeometrySelection();$('chamfer-callout').hidden=true;}setSimulationPanelOpen(which==='simulation');simulationTimeline?.setVisible(which==='simulation');},onTabChange:tab=>{if(tab==='orientation'&&rotary)updateRotationUI();if(tab==='stock'&&rotary)rotaryUI.stockAccess();if(tab==='area'&&cylTrace?.preview()){cylTrace.resume();draw();}fixtureManager?.setActive(tab==='fixtures');if(tab!=='linking')leadUI?.stop();if(tab!=='area'){leaveGeometrySelection();cylTrace?.surface.regions.stop();}if(operation==='chamfer'&&tab==='area')updateAreaUI();if(operation==='chamfer'||assembly||document.body.classList.contains('has-cylinder-trace'))draw();}});
simulationTimeline=initSimulationTimeline({panel:$('sim-timeline'),handle:$('sim-timeline-handle'),container:document.querySelector('.viewport'),resetButton:$('sim-timeline-reset')});
updateRotationUI();
applyNewOperationTool('parallel');
initProjectControls();
initSpaceMouseControls();
initHelpMenu();
bindOperationName($('operation-name'),()=>operation==='profile2d'&&editingId!==null?operationNames.profile2d:null);
initI18n();setModelNameLabels(currentModelName());subscribeLanguage(()=>{
 setModelNameLabels(currentModelName());camWorkspace.sync();
 if(operation==='chamfer')chamferEditor.refresh();
 if(result?.scallop?.refinement)$('scallop-result').textContent=scallopStatusText(result.scallop);
 if(sim?.result?.scallop?.refinement||sim?.result?.operations?.some(e=>e.result?.scallop?.refinement))describeSimulation();
 else if(sim)syncAssemblySimulation(document,model,sim);
 updateSimulationUI();draw();syncProjectTabs();
});
// Three-axis projects do not fetch the indexed components.
var rotary=null,rotaryUI=null,rotaryLoading,cylTrace=null;
function checkRotaryCalculation(data,active,jobModel,p,context,entry=null){
 return rotaryUI.protect(data,r=>{
  if(rotary)rotaryUI.verifyResult(r);
  else cylTrace.verify(entry?{...entry,result:r}:indexedEntry(r),!entry||entry.id===editingId);
 },retry=>{
  status(retry.message,'busy',{fraction:0});
  active.postMessage({model:jobModel,p,context,rotaryRetry:retry});
 });
}
function surfaceContext(p,id){
 const base=cylTrace.context(p,id);
 return {...base,lang:document.documentElement.lang.slice(0,2),machineHolderFingerprint:machineHolderKey(selectedMachine),
  message:cylTrace.surface.tr(p.rotaryFinish.roughing?'rough':p.rotaryFinish.useRest?'useRest':'working')};
}
async function openRotaryFinish(mode){
 const tab=activeProjectTabId,revision=projectRevision;
 try{await indexedModule();if(tab===activeProjectTabId&&revision===projectRevision)cylTrace.surface.open(mode);}
 catch(error){status(error.message,'error');}
}
async function startRotarySurface(mode,file){
 const previousMachine=selectedMachine;
 if(file){
  if(!projectTabCanLeave()||projectIOBusy||projectTabsBusy||worker||recalculationRun)return;
  const previousSource=projectSource;
  const loaded=await loadSTLFile(file,null,false,{cylindrical:mode==='relief'});
  if(loaded?.ok===false||loaded?.cancelled||!projectSource||previousSource===projectSource)return;
  if(previousMachine!==selectedMachine){
   applyProjectMachine(previousMachine);machineLibraryUI.resetToProject();
  }
 }
 cylTrace.surface.check(mode);
 if(file)return cylTrace.surface.reviewStock(mode);
 startNewOperation('parallel',()=>{
  if(!cylTrace.surface.current()){
    if(mode==='rough')applyNewOperationTool('adaptive3d');
    cylTrace.surface.activate(mode);
   }
  camWorkspace.open('operation','strategy',{force:true});
 },mode);
}
async function openTraceCylinder(){
 const tab=activeProjectTabId,revision=projectRevision;
 try{await indexedModule();if(tab===activeProjectTabId&&revision===projectRevision)cylTrace.open();}
 catch(error){status(error.message,'error');}
}
async function acceptCylinderSource({file,drawing}){
 if(projectIOBusy||projectTabsBusy||worker||recalculationRun)throw Error(cylTrace.t('busy'));
 const previousMachine=selectedMachine;
 if(file){
  const loaded=await importVectorFile(file);
  if(!loaded?.ok)return;
 }else if(drawing){
  const tab=activeProjectTabId,rev=projectRevision;
  if(!projectTabCanLeave()||!replaceableRotaryExample()&&projectTabHasWork(true)&&!await newProjectTab({isCurrent:()=>tab===activeProjectTabId&&rev===projectRevision}))return;
  camWorkspace.setWorkbench('continuous');
  commitVectorDrawing(drawing);
 }
 if((drawing||file)&&previousMachine!==selectedMachine){
  applyProjectMachine(previousMachine);machineLibraryUI.resetToProject();
 }
 if(!model.dxf||entries.length&&!cylTrace.has(entries))throw Error(cylTrace.t('mixed'));
 if(file||drawing)return cylTrace.surface.reviewStock('trace');
 startNewOperation('trace',()=>{
  cylTrace.activate();
  camWorkspace.open('operation','strategy',{force:true});
 });
}
function isWrapped(e){return !!(e?.parameters?.cylinderTrace||e?.result?.p?.cylinderTrace||e?.parameters?.rotaryFinish||e?.result?.p?.rotaryFinish);}
function wrappedTarget(chosen){
 if(!cylTrace)throw Error('Trace · '+(selectedMachine.rotaryA?.orientation==='B'?'Y/B':'X/A')+' · Mach3');
 const rotaryNC=cylTrace.program(chosen);
 return {rotaryNC,operations:rotaryNC.operations};
}
function rotaryLabel(values){
 return values[['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(document.documentElement.lang.slice(0,2))]??values[1];
}
const workbenchText={
 locked:["O arquivo já foi importado. Para trocar entre 3 e 4 eixos, abra um novo projeto com +.","A file has been imported. To switch between 3 and 4 axes, start a new project with +.","Archivo importado. Para cambiar entre 3 y 4 ejes, abra un proyecto nuevo con +.","Datei importiert. Für den Wechsel zwischen 3 und 4 Achsen mit + ein neues Projekt öffnen.","File importato. Per passare da 3 a 4 assi o viceversa, apri un nuovo progetto con +.","Fichier importé. Pour passer de 3 à 4 axes ou inversement, ouvrez un nouveau projet avec +.","Файл импортирован. Для перехода между 3 и 4 осями откройте новый проект кнопкой +.","Dosya içe aktarıldı. 3 ve 4 eksen arasında geçiş yapmak için + ile yeni bir proje açın.","Plik został już zaimportowany. Aby przełączyć między 3 a 4 osiami, otwórz nowy projekt przyciskiem +."],
 example:["Cabo torneado · Exemplo.stl","Turned handle · Sample.stl","Mango torneado · Ejemplo.stl","Gedrechselter Griff · Beispiel.stl","Manico tornito · Esempio.stl","Manche tourné · Exemple.stl","Точёная рукоятка · Пример.stl","Tornalanmış sap · Örnek.stl","Toczona rękojeść · Przykład.stl"],
 xyz:["3 eixos","3 axes","3 ejes","3 Achsen","3 assi","3 axes","3 оси","3 eksen","3 osie"],
 xyzHint:["Usine em X, Y e Z, sem eixo rotativo.","Machine in X, Y and Z without a rotary axis.","Mecanice en X, Y y Z sin eje rotativo.","In X, Y und Z ohne Drehachse fräsen.","Lavora in X, Y e Z senza asse rotativo.","Usinez en X, Y et Z sans axe rotatif.","Обработка по X, Y и Z без поворотной оси.","Döner eksen olmadan X, Y ve Z eksenlerinde işleme yapın.","Obrabiaj w X, Y i Z, bez osi obrotowej."],
 newTab:["Este projeto tem operações ou uma configuração incompatível com o modo escolhido. Abrir esse modo em uma nova aba e manter este projeto?","This project has operations or a setup incompatible with this mode. Open it in a new tab and keep this project?","El proyecto tiene operaciones o ajustes incompatibles. ¿Abrir este modo en otra pestaña y conservar el proyecto?","Dieses Projekt hat inkompatible Operationen oder Einstellungen. Modus in neuem Tab öffnen und Projekt behalten?","Il progetto ha lavorazioni o impostazioni incompatibili. Aprire questa modalità in una nuova scheda e mantenere il progetto?","Ce projet contient des opérations ou réglages incompatibles. Ouvrir ce mode dans un nouvel onglet et conserver le projet ?","В проекте есть несовместимые операции или настройки. Открыть режим в новой вкладке, сохранив текущий проект?","Bu projede seçilen modla uyumsuz işlemler veya kurulum var. Geçerli projeyi koruyarak bu mod yeni sekmede açılsın mı?","Ten projekt zawiera operacje lub konfigurację niezgodną z wybranym trybem. Otworzyć ten tryb na nowej karcie i zachować ten projekt?"],
 leave:["Sair do 3+1 e restaurar o bloco e a origem anteriores? O modelo será mantido.","Leave 3+1 and restore the previous stock and origin? The model will be kept.","¿Salir de 3+1 y restaurar el bloque y el origen anteriores? Se conservará el modelo.","3+1 verlassen und vorheriges Rohteil und Nullpunkt wiederherstellen? Das Modell bleibt erhalten.","Uscire da 3+1 e ripristinare grezzo e origine precedenti? Il modello verrà mantenuto.","Quitter le 3+1 et restaurer le brut et l’origine précédents ? Le modèle sera conservé.","Выйти из 3+1 и восстановить предыдущую заготовку и начало координат? Модель сохранится.","3+1 modundan çıkıp önceki kütüğe ve sıfıra dönülsün mü? Model korunur.","Wyjść z 3+1 i przywrócić poprzedni półfabrykat i punkt zerowy? Model zostanie zachowany."],
 traceHint:["Grave linhas DXF, SVG ou texto ao redor da peça.","Engrave DXF or SVG lines or text around the part.","Grabe líneas DXF, SVG o texto alrededor de la pieza.","DXF-, SVG-Linien oder Text rund um das Werkstück gravieren.","Incidi linee DXF, SVG o testo attorno al pezzo.","Gravez des lignes DXF, SVG ou du texte autour de la pièce.","Выгравируйте линии DXF, SVG или текст вокруг детали.","DXF veya SVG çizgilerini ya da metni parçanın çevresine kazıyın.","Graweruj linie DXF, SVG lub tekst wokół części."],
 roughHint:["Comece pelo tarugo bruto e remova material em camadas.","Start from round stock and remove material in layers.","Empiece con el cilindro en bruto y retire material por capas.","Material vom runden Rohteil schichtweise abtragen.","Asporta materiale dal grezzo cilindrico a strati.","Retirez la matière du brut cylindrique par couches.","Снимайте материал с круглой заготовки послойно.","Silindirik kütükten katman katman talaş kaldırın.","Zacznij od surowego wałka i usuwaj materiał warstwami."],
 modelHint:["Finalize o modelo 3D após o desbaste, com fresa esférica.","Finish the roughed 3D model with a ball end mill.","Acabe el modelo 3D desbastado con fresa esférica.","Das vorgeschruppte 3D-Modell mit Kugelfräser schlichten.","Rifinisci il modello 3D sgrossato con una fresa sferica.","Finissez le modèle 3D ébauché avec une fraise boule.","Чистовая обработка 3D-модели сферической фрезой после черновой.","Kaba işlemesi yapılmış 3B modele küresel uçlu frezeyle finiş uygulayın.","Wykończ model 3D po obróbce zgrubnej frezem kulowym."],
 reliefHint:["Aplique um mapa de altura PNG ou JPG ao cilindro.","Wrap a PNG or JPG height map around the cylinder.","Aplique un mapa de altura PNG o JPG al cilindro.","PNG- oder JPG-Höhenkarte um den Zylinder legen.","Avvolgi una mappa di altezza PNG o JPG sul cilindro.","Enroulez une carte de hauteur PNG ou JPG sur le cylindre.","Нанесите карту высот PNG или JPG на цилиндр.","Silindire bir PNG veya JPG yükseklik haritası sarın.","Nałóż mapę wysokości PNG lub JPG na walec."],
 indexed:["4 eixos indexado","4-axis indexed","4 ejes indexados","4 Achsen indexiert","4 assi indicizzati","4 axes indexés","4 оси с индексацией","4 eksen indeksli","4 osie, indeksowana"],
 continuous:["4 eixos rotativo","4-axis rotary","4 ejes rotativos","4 Achsen rotierend","4 assi rotativi","4 axes rotatifs","4 оси с вращением","4 eksen döner","4 osie, obrotowa"],
 indexedHint:["3+1 · Gire até um ângulo e usine com a peça parada. Para faces, rasgos e furos.","3+1 · Turn to an angle and cut with the part stationary. For faces, slots and holes.","3+1 · Gire a un ángulo y mecanice con la pieza fija. Para caras, ranuras y agujeros.","3+1 · Winkel einstellen und bei stehender Drehachse fräsen. Für Flächen, Nuten und Bohrungen.","3+1 · Ruota a un angolo e lavora con il pezzo fermo. Per facce, cave e fori.","3+1 · Orientez la pièce puis usinez à angle fixe. Pour faces, rainures et trous.","3+1 · Поверните деталь на нужный угол и обрабатывайте без вращения. Для граней, пазов и отверстий.","3+1 · Belirli bir açıya döndürün ve parça sabitken işleyin. Yüzey, kanal ve delikler için uygundur.","3+1 · Obróć do zadanego kąta i obrabiaj przy nieruchomej części. Do ścian, rowków i otworów."],
 continuousHint:["A peça gira durante o corte. Para cabos, relevos e gravações em cilindros.","The part rotates during the cut. For handles, reliefs and cylindrical engraving.","La pieza gira durante el corte. Para mangos, relieves y grabados cilíndricos.","Das Werkstück dreht sich beim Fräsen. Für Griffe, Reliefs und Zylindergravuren.","Il pezzo ruota durante il taglio. Per manici, rilievi e incisioni cilindriche.","La pièce tourne pendant la coupe. Pour manches, reliefs et gravures cylindriques.","Деталь вращается во время резания. Для рукояток, рельефов и гравировки на цилиндре.","Parça kesim sırasında döner. Sap, rölyef ve silindirik yüzeylere kazıma için uygundur.","Część obraca się podczas skrawania. Do rękojeści, reliefów i grawerowania na walcach."],
 busy:['Termine o cálculo, a orientação ou a edição antes de continuar.','Finish the calculation, orientation or edit first.',"Finalice el cálculo, la orientación o la edición antes de continuar.", "Schließen Sie zuerst die Berechnung, die Ausrichtung oder die Bearbeitung der Einstellungen ab.", "Terminare il calcolo, l’orientamento o la modifica prima di continuare.", "Terminez le calcul, l’orientation ou la modification avant de continuer.","Сначала завершите расчёт, ориентацию или редактирование.","Önce hesaplama, yönlendirme veya düzenlemeyi tamamlayın.","Zakończ obliczenia, orientację lub edycję, zanim przejdziesz dalej."],
};
async function changeWorkbench(mode){
 const current=camWorkspace.currentWorkbench();
 if(modelSourceContext().imported&&(current==='xyz')!==(mode==='xyz'))return;
 if(projectIOBusy||projectRestoring||worker||cavityWorker||recalculationRun||projectTabsBusy||assemblyUI?.isPacking?.()||rotationPending){
  status(rotaryLabel(workbenchText.busy),'error');return;
 }
 if(presetLibraryUI?.hasUnsavedChanges()){
  presetLibraryUI.beforeLeave(()=>changeWorkbench(mode));return;
 }
 const trigger=$('ribbon-four-axis');
 if(trigger.disabled)return;
 try{
  if(mode===current){camWorkspace.open('setup','stock');return;}
  trigger.disabled=true;
  // Do not reinterpret stored toolpaths in a different coordinate system.
  // A new tab preserves the old model, draft and setup as a unit.
  if(mode!==current&&(entries.length||activeConfiguration()?.externalOperation||mode!=='xyz'&&(activeConfiguration()?.workOffset||activeConfiguration()?.stockFrom||activeProjectTab()?.configurationBook?.items.some(item=>item.stockFrom===activeConfiguration()?.id))||assembly&&mode!=='xyz'||mode==='indexed'&&(model.dxf||projectSource?.reliefEditor||projectSource?.format==='image'||projectSource?.photo))){
   if(!window.confirm(rotaryLabel(workbenchText.newTab))||!await newProjectTab())return;
  }else if(mode!==current&&(editingDirty||draftPending)){
   confirmOperationLeave(()=>changeWorkbench(mode));return;
  }
  const tab=activeProjectTabId,revision=projectRevision;
  const ui=mode==='xyz'?null:await indexedModule();
  if(tab!==activeProjectTabId||revision!==projectRevision)return;
  const placeholder=originalModel===rotaryExample||!projectSource&&!projectFileHandle&&currentModelName()==='Superfície de exemplo'&&!assembly&&!entries.length&&!fixtureManager.getFixtures().length&&!appliedRotation.some(Boolean);
  if(placeholder&&ui)rotaryExample??=ui.demo();
  if(mode==='indexed'){ui.configure(placeholder&&!rotary?rotaryExample:null);return;}
  if(rotary&&!window.confirm(rotaryLabel(workbenchText.leave)))return;
  if(camWorkspace.close()===false)return;
  if(rotary)toggleIndexed(null,mode);
  if(placeholder)showWorkbenchExample(mode);
  camWorkspace.setWorkbench(mode);
  cylTrace?.refresh();draw();
  camWorkspace.open('setup','stock',{force:true});
  if(modelSourceContext().imported)markProjectChanged();
 }catch(e){status(e.message,'error');}finally{trigger.disabled=false;}
}
function initIndexedEntry(){
 const refresh=()=>{
  $('workbench-lock').textContent=rotaryLabel(workbenchText.locked);
  if(originalModel===rotaryExample&&rotaryExample)setModelNameLabels(rotaryLabel(workbenchText.example));
  for(const key of ['xyz','indexed','continuous']){
   const choice=$('workbench-'+key);
   choice.querySelector('strong').textContent=rotaryLabel(workbenchText[key]);
   choice.querySelector('span span').textContent=rotaryLabel(workbenchText[key+'Hint']);
  }
  rotaryUI?.language();machineLibraryUI?.language?.();cylTrace?.language();
  for(const mode of ['rough','relief','model']){
   const button=$('ribbon-active-'+mode);
   if(button)button.querySelector('span').textContent=rotaryLabel(mode==='rough'?
    ['Desbaste rotativo 3D','3D rotary roughing','Desbaste rotativo 3D','3D-Rotationsschruppen','Sgrossatura rotativa 3D','Ébauche rotative 3D',"Ротационная черновая обработка 3D","3B döner kaba işleme","Obrotowa obróbka zgrubna 3D"]:mode==='relief'?
    ['Relevo cilíndrico','Cylindrical relief','Relieve cilíndrico','Zylinderrelief','Rilievo cilindrico','Relief cylindrique',"Цилиндрический рельеф","Silindirik rölyef","Relief na walcu"]:
    ['Acabamento rotativo contínuo','Continuous rotary finishing','Acabado rotativo continuo','Kontinuierliches Rotationsschlichten','Finitura rotativa continua','Finition rotative continue',"Непрерывная ротационная чистовая обработка","Sürekli döner finiş","Ciągła obrotowa obróbka wykańczająca"]);
   button.title=rotaryLabel(workbenchText[mode+'Hint']);
  }
  const wrap=$('ribbon-active-trace');
  if(wrap)wrap.querySelector('span').textContent=rotaryLabel(['Trace cilíndrico','Cylindrical Trace','Trace cilíndrico','Zylindrische Gravur','Traccia cilindrica','Tracé cylindrique',"Гравировка по линии на цилиндре","Silindirik çizgi kazıma","Grawerowanie po linii na walcu"]);
  wrap.title=rotaryLabel(workbenchText.traceHint);
  camWorkspace.sync();
 };
 refresh();subscribeLanguage(refresh);
}
async function indexedModule(){
 if(rotaryUI)return rotaryUI;
 if(!rotaryLoading)rotaryLoading=loadRotary().then(kit=>{
  const host={
   machineAxis:()=>selectedMachine.rotaryA,mountingHint:()=>rotaryUI.tr('mountingB'),operationLabel:simulationOperationLabel,
   visibleMeshHitAt,createModelRenderer,ready:programReady,rotateModel,message:status,draw,invalidate,accept:acceptCylinderSource,startSurface:startRotarySurface,time:formatMachiningHours,
   paths:dxfPaths,tracePaths:dxfTracePaths,selected:()=>dxfProfileIds,select:ids=>{dxfProfileIds=ids;},
   machine:()=>camWorkspace.open('setup','machine',{force:true}),
   resume:()=>camWorkspace.open('operation','strategy',{force:true}),
   engine:{getPostProcessor,postRotaryLines,validateControllerProgram,validateMach4Tools,cutterProfile,createProgram,gcodeLines,requiresToolChange,Simulation,simulationTimingSummary,stoppedLinearMotionDuration,simulationMotionSegments,createFixtureCollisionQuery,
     stockMaterialId,stockSurfaceSample,stockSurfaceShader,createStockMaps},
   state:()=>({assembly,indexed:!!rotary,model,original:originalModel,rotation:appliedRotation,entries,operation,source:projectSource,post:selectedPostProcessor,machine:selectedMachine,
    example:originalModel===rotaryExample,imported:modelSourceContext().imported,rotaryStock,
    sampleMachine:selectedMachine.rotaryA?.exampleHardware===true,
    fixtures:fixtureManager?.getFixtures()??[],busy:projectIOBusy||projectRestoring||worker||recalculationRun||cavityWorker||projectTabsBusy||assemblyUI?.isPacking?.(),
    editingId,editing:editingId!==null,draft:draftPending,pendingRotation:rotationPending,simulating:simulationPanelOpen}),
   toggle:toggleIndexed,position:setIndexedPosition,
   refreshSides:()=>rotaryUI.refreshSides(),workbench:camWorkspace.currentWorkbench,workbenchLabel:key=>rotaryLabel(workbenchText[key]),
   changeStock:value=>{rotaryStock=value;markProjectChanged();},
   alignStock:angles=>{if(!entries.length&&!draftPending&&!rotationPending&&!projectIOBusy)applyRotation(angles);},
   openStock:()=>camWorkspace.open('setup','stock',{force:true}),
   setRotaryMode:camWorkspace.setRotaryMode,rotaryActionAllowed:camWorkspace.rotaryActionAllowed,
   closePlayback:()=>camWorkspace.close(),
    seek:i=>{
     if(!sim?.indexed)return;
     const t=sim.groupTime(i);if(t===undefined)return;
     simPlaying=false;simActive=true;simTarget=t;
     scheduleSimulation();
    },
    playback:()=>sim?.indexed?sim:null,
   repeat:(source,copies)=>{
    const added=copies.map(parameters=>({id:nextOperationId++,toolNumber:source.toolNumber,name:source.name,
     parameters,result:null,selected:true,needsAreaReview:false}));
    const next=entries.concat(added);
    checkOperationMetadata(next);entries=next;
    markProjectChanged();clearSimulation();renderProgram();draw();status(rotaryUI.tr('repeated'),'success');
   }
  };rotaryUI=kit.mountRotary(kit,host);
  cylTrace=kit.mountCylinderTrace(kit,host);
  return rotaryUI;
 }).catch(error=>{
  rotaryLoading=null;console.warn('3+1',error);
  throw Error(rotaryLabel(['Falha ao carregar 3+1. Tente novamente.','Could not load 3+1. Please retry.','No se pudo cargar 3+1. Vuelva a intentarlo.','3+1 konnte nicht geladen werden. Erneut versuchen.','Impossibile caricare 3+1. Riprovare.','Impossible de charger 3+1. Réessayez.',"Не удалось загрузить 3+1. Повторите попытку.","3+1 yüklenemedi. Yeniden deneyin.","Nie udało się wczytać 3+1. Spróbuj ponownie."]));
 });
 return rotaryLoading;
}
function indexedFields(view){
 rotary.view=view;model=view.model;
 for(const [id,value] of Object.entries(view.setup))$(id).value=String(value);
 for(const id of ['safe','drill-safe'])if(Number($(id).value)<view.minSafe)$(id).value=String(view.minSafe);
 if($('contourHeight').value==='previous')$('contourHeight').value='surface';
 simulationOutlines=new WeakMap();faceProjection=null;outlineModel=null;outlineKey='';draftOutline=null;
 rotaryUI.refresh();updateModelLabels(currentModelName());updateRotationUI();
}
function showWorkbenchExample(mode){
 const xyz=mode==='xyz';
 if(xyz?originalModel!==rotaryExample:originalModel===rotaryExample)return;
 const restoring=projectRestoring;
 projectRestoring=true;
 try{setModel(xyz?demo():rotaryExample,xyz?'Superfície de exemplo':rotaryLabel(workbenchText.example));}
 finally{projectRestoring=restoring;}
}
function toggleIndexed(next,target='xyz',example=false){
 if(!next&&target==='xyz'&&modelSourceContext().imported)throw Error(rotaryLabel(workbenchText.locked));
 if(entries.length||assembly||worker||recalculationRun||rotationPending||editingId!==null)throw Error(rotaryUI.tr('busy'));
 if(example)showWorkbenchExample('indexed');
 const prior=rotary?rotary.prior:captureSharedSetup();
 leaveGeometrySelection();setZeroPicking(false);
 rotary=next;rotaryUI.bind(next);
 if(next){
  next.prior=prior;indexedFields(next.view);
 }else{
  if(target==='xyz'&&originalModel===rotaryExample)showWorkbenchExample('xyz');
  model=rotateModel(originalModel,appliedRotation);
  const normal=prior??projectDefaultParameters;
  for(const id of setupIds)if(normal[id]!=null)$(id).value=normal[id];
  updateModelLabels(currentModelName());updateRotationUI();
 }
 assemblyUI.sync();resetDraft();draftPending=false;
 renderProgram();draw();status(next?rotaryUI.tr('next'):'3 XYZ','success');
}
function setIndexedPosition(view,inspect){
 leaveGeometrySelection();setZeroPicking(false);
 const hadSelection=selectedFaces.size||cavitySelections.length||drillHoles.length||cadProfileSelections.length||cadPocketSelection||zRegion||profileTabPoints.length||cadSelectedIds.length;
 selectedFaces.clear();cavitySelections=[];drillHoles=[];cadProfileSelections=[];cadPocketSelection=null;
 zRegion=null;zRegionFirst=null;profileTabPoints=[];cadSelectedIds=[];parallelCADSelection=null;cadFaceLoops=[];
 if(hadSelection){$('areaMode').value='stock';$('profileTabs').checked=false;}
 indexedFields(view);
 if(inspect){clearSimulation();result=null;updateOriginPreview();updateLimitsPreview();updateAreaUI();return;}
 // Positioning the blank alone must not create a pending operation.
  const operationChanged=!!hadSelection||editingId!==null||draftPending;
  draftNeedsAreaReview=!!hadSelection;invalidate({operationChanged});
 if(hadSelection)status(rotaryUI.tr('review'),'error');
}
function indexedEntry(r){
 return {id:0,name:$('operation-name').value||operationNames[r.p.operation],toolNumber:Number($('tool-number').value),result:r,parameters:r.p};
}
function indexedContext(p,entryId){
 if(!rotary)return prepareMachiningContext(p,entries,entryId);
 if(p.restMachining)throw Error(rotaryUI.tr('unsupported'));
 if(assembly||fixtureManager?.getFixtures()?.length||!getPostProcessor(selectedPostProcessor).indexed)throw Error(rotaryUI.tr('post'));
 // Never reuse a height field from another pose. The planar solver keeps
 // full-stock wall protection even on a repeated face.
 return prepareMachiningContext(p,[],null);
}
initAssembly();
initIndexedEntry();
unitUI=initUnitControls({
 context:()=>({post:getPostProcessor(selectedPostProcessor),rotary:!!rotary||camWorkspace.currentWorkbench()!=='xyz',offset:activeWorkOffset()}),
 onChange:()=>{
  // A presentation change never invalidates a CAM result or creates a new
  // tab when the first import follows a unit choice on the demo screen.
  if(projectTabHasWork())markProjectChanged();
  renderProgram();updateSimulationUI();draw();
 },
 onError:message=>status(message,'error')
});
initProjectTabs();
startupUI=initStartupUI({
 onSettingsImported:refreshImportedAppSettings,
 onContinue:()=>{projectAutosaveEnabled=false;projectAutosave?.reset();projectSaveStatus('Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.');},
 onOpen:input=>requestProjectOpen({input}),
 onImportModel:(input,beforeImport)=>requestSTL(false,{input,beforeImport}),
 onCreate:name=>{if(projectIOBusy)return {ok:false,message:'Aguarde a operação de arquivo em andamento.'};$('project-name').value=name;markProjectChanged();return saveProjectFile();},
 onRecover:record=>{projectRecovery=record;return recoverProject();}
});
renderPostProcessorUI(document,selectedPostProcessor);
unitUI.renderOutput();
renderPostLanguageUI(document,getLanguage());
subscribeLanguage(language=>renderPostLanguageUI(document,language));
bindCustomPosts(document,()=>selectedPostProcessor,getLanguage,subscribeLanguage,status);
retractPanel=bindRetractPanel(document,()=>({
 post:getPostProcessor(selectedPostProcessor),machine:selectedMachine,wcs:activeWorkOffset(),language:getLanguage(),
 rotary:!!rotary||!!(camWorkspace?.currentWorkbench&&camWorkspace.currentWorkbench()!=='xyz'),
 entries:entries.length?selectedEntries():result?[{result}]:[],identity:fixtureTargetIdentity(),
 controllerTools:$('post-controller-tools')?.checked,cycles:$('post-masso-cycles')?.checked,
 fixtures:fixtureManager?.getFixtures()??[]
}),subscribeLanguage);
toolFilesPanel=bindToolFilePanel(document,()=>({
 post:getPostProcessor(selectedPostProcessor),language:getLanguage(),desktop:!!getDesktop(),
 xyz:!rotary&&camWorkspace.currentWorkbench()==='xyz',
 operations:entries.length?selectedEntries().flatMap(e=>e.result?.operations??[e]):result?.operations??[],
 options:postExportOptions()
}),subscribeLanguage,renderProgram);
toolFilesPanel.error=(error,message)=>{
 const text=toolFileError(error,getLanguage())||configurationWorkMessage({code:error.code,message},getLanguage(),translateText);
 toolFilesPanel.message(text);status(text,'error');
};
initContextHelp();
if(getDesktop())getDesktop().setMCPHandlers(createMCPApplication(mcpApplicationPorts()));
if(getDesktop()){
 const reportError=error=>{
  const message='Não foi possível abrir o projeto: '+error.message;
  projectMessage(message,'error');startupUI?.showError?.(message);
 };
 void connectDesktopProjectLaunches(getDesktop(),{
  canOpen:()=>!getDesktop().isUpdating()&&!projectIOBusy&&!projectTabsBusy&&!worker&&!cavityWorker&&!recalculationRun&&!toolReachUI?.isBusy?.()
   &&!toolLibrary.hasUnsavedChanges()&&!presetLibraryUI?.hasUnsavedChanges()&&!settingsBackupUI?.hasPendingImport()
   &&!startupUI?.isBusy()&&!document.querySelector('dialog[open]:not(#cam-startup)'),
  open:async(file,handle)=>{
   const opened=await openProjectFile(file,handle);
   if(opened?.ok)startupUI?.destroy();
   else if(opened?.message)startupUI?.showError?.(opened.message);
  },reportError
 }).catch(reportError);
}

globalThis.oficinaBoot?.ready();

// MCP shares the live application transactions. It never evaluates arbitrary
// JavaScript, trusts imported paths, or silently switches the destination tab.
function mcpProjectState(id,requestedSetup){
 const tab=projectTabs.find(item=>item.id===id);if(!tab)return null;
 const book=tab.configurationBook,activeSetupId=book?.activeId??id,setupId=requestedSetup??activeSetupId;
 const row=book?.items.find(item=>item.id===setupId);
 if(book?.items.some(item=>item.externalOperation))
  throw Object.assign(Error('Plugins · MCP 🔒'),{code:'NC_ACCESS_DENIED'});
 if(book?!row:setupId!==id)throw Object.assign(Error('Unknown setup. Refresh the project.'),{code:'SETUP_NOT_FOUND'});
 const pending=draft=>!!(draft?.editingDirty||draft?.pending||draft?.rotationPending);
 const common={id,setupId,activeSetupId,assisted:!!book?.assisted,identity:book??tab,setups:book?.items,workOffset:row?.workOffset??'G54',
  projectPending:book?.items.some(item=>pending(item.state?.draft))};
 if(book){
  const live=id===activeProjectTabId,activeEntries=live?entries:tab.snapshot.entries;
  const activeDocument=live?{originalModel,source:projectSource,rotation:appliedRotation,setup:captureSharedSetup(),
   fixtures:fixtureManager?.getFixtures()??[],machine:selectedMachine}:tab.snapshot.document;
  common.stockStamp=projectStockStamp(book,row,activeEntries,activeDocument);
  if(row.stockFrom)common.stockHistory=()=>setupHistory(book,{
   document:live?captureProjectState(true):tab.snapshot.document,entries:activeEntries
  },row);
 }
 if(setupId!==activeSetupId){
  const live=id===activeProjectTabId,saved=tab.snapshot,doc=loadConfigurationState(row.state,{externalTransfer:true});
  const model=row.session?.model??rotateModel(doc.originalModel,doc.rotation);
  return {...common,active:live,revision:live?projectRevision:saved.projectRevision,
   units:live?unitUI?.snapshot():saved.document.units,name:live?$('project-name').value.trim():saved.document.name,
   modelName:doc.modelName,model,originalModel:doc.originalModel,entries:row.session?.entries??doc.operations,
   setup:doc.setup,rotation:doc.rotation,machine:doc.machine,postProcessor:doc.postProcessor,fixtures:doc.fixtures,
   source:doc.source,pendingEdits:pending(doc.draft),simulation:null};
 }
 if(id===activeProjectTabId)return {...common,hasWork:typeof projectTabHasWork==='function'&&projectTabHasWork(),workbench:camWorkspace?.currentWorkbench?.(),documentGeneration:projectSessionVersion,modelRevision:version,units:typeof unitUI!=='undefined'?unitUI?.snapshot():undefined,active:true,revision:projectRevision,name:$('project-name').value.trim()||'Projeto CAM',modelName:currentModelName(),model,originalModel,entries,setup:captureSharedSetup(),rotation:appliedRotation.slice(),machine:selectedMachine,postProcessor:selectedPostProcessor,fixtures:fixtureManager?.getFixtures()??[],source:projectSource,defaults:projectDefaultParameters,nextOperationId,pendingEdits:editingDirty||draftPending||rotationPending,simulation:{open:simulationPanelOpen,playing:simPlaying,time:sim?.time??0}};
 const saved=tab.snapshot,doc=saved.document;
 return {...common,units:doc.units,active:false,revision:saved.projectRevision,name:doc.name,modelName:doc.modelName,model:saved.model,originalModel:doc.originalModel,entries:saved.entries,setup:doc.setup,rotation:doc.rotation,machine:doc.machine,postProcessor:doc.postProcessor??'mach3',fixtures:doc.fixtures??[],source:doc.source,defaults:projectDefaultParameters,nextOperationId:saved.nextOperationId,pendingEdits:doc.draft.editingDirty||doc.draft.pending||doc.draft.rotationPending,simulation:{open:saved.simulationPanelOpen,playing:false,time:saved.sim?.time??0}};
}
function mcpBusy({simulation=false,owned=null}={}){
 if(typeof rotary!=='undefined'&&rotary)return rotaryUI.tr('restricted');
 if(typeof assembly!=='undefined'&&assembly)return assemblyText('stage');
 if(projectTabsBusy||projectRestoring||projectIOBusy||worker||cavityWorker||recalculationRun&&recalculationRun!==owned||toolReachUI?.isBusy?.())return 'Finish or cancel the current calculation, file operation or tab change.';
 if(startupUI?.isOpen())return 'Choose a project in the startup dialog first.';
 if(editingDirty||draftPending||rotationPending||pickingArea||pickingZero||pickingProfileTabs||typeof leadUI!=='undefined'&&leadUI?.picking())return 'Save or discard pending operation edits, orientation or geometry selection in the interface.';
 if(toolLibrary.hasUnsavedChanges()||presetLibraryUI?.hasUnsavedChanges()||settingsBackupUI?.hasPendingImport())return 'Save or discard pending library/settings edits first.';
 if(getDesktop()?.getSolidCraftController?.()?.isBusy?.())return 'Wait for the SolidCraft transfer.';
 if(!simulation&&(simulationPanelOpen||simActive||simPlaying))return 'Close the simulation before changing the project.';
 return null;
}
function mcpSyncEditor(){
 if(typeof plungeChoices!=='undefined'){plungeChoices.retain(entries);plungeChoices.edit();}
 const editing=entries.find(entry=>entry.id===editingId);
 if(editing){editingId=null;applyParameterInputs(operationParameters(editing));editingId=editing.id;result=editing.result;$('operation-name').value=editing.name;$('tool-number').value=editing.toolNumber;draftNeedsAreaReview=!!editing.needsAreaReview;}
 else {editingId=null;result=null;selectedFaces.clear();cavitySelections=[];profileTabPoints=[];if($('profileOffsetEnabled'))cadProfileSelections=[];draftNeedsAreaReview=false;}
 if(!entries.some(entry=>entry.id===selectedOperationId))selectedOperationId=null;
 editingDirty=false;draftPending=false;
}
function mcpCommitOperations(next,isCurrent=()=>true){
 checkOperationMetadata(next);if(!isCurrent())throw Error('MCP request expired before applying the operation.');leaveGeometrySelection();projectRestoring=true;
 try{entries=next;nextOperationId=Math.max(nextOperationId,...entries.map(entry=>entry.id+1));mcpSyncEditor();clearSimulation();version++;recalculationProgress=null;}
 finally{projectRestoring=false;}
 markProjectChanged();renderProgram();draw();status('Operações atualizadas via MCP. Confira os parâmetros e recalcule os percursos pendentes.');
}
function mcpCommitSetup(change){
 projectRestoring=true;
 try{
  model=change.model;appliedRotation=(model.orientation??change.rotation).slice();rotationPending=false;entries=change.entries;selectedMachine=change.machine;$('project-name').value=change.name;
  for(const [id,value]of Object.entries(change.setup))if($(id))$(id).value=value===null?'':String(value);
  rotationIds.forEach((id,index)=>$(id).value=String(appliedRotation[index]));
  if(change.geometryChanged){mcpSyncEditor();invalidate({operationChanged:false});recalculationProgress=null;toolReachUI?.cancel?.();}
  else clearSimulation();
  machineLibraryUI?.resetToProject();updateModelLabels(currentModelName());updateOriginPreview();updateLimitsPreview();
 }finally{projectRestoring=false;}
 markProjectChanged();renderProgram();draw();
}
function mcpImportModel(next,name,size,replacing,isCurrent=()=>true){
 const source={key:crypto.randomUUID(),name,lastModified:0,size};
 if(replacing&&!projectSource?.step&&sameSTLGeometry(originalModel,next)){
  if(typeof shareModelRevision==='function')shareModelRevision(originalModel,source,null);
  projectSource=source;linkedSTLHandle=null;updateModelLabels(name);markProjectChanged();}
 else if(replacing)replaceProjectModel(next,name,source,null,{isCurrent});
 else {setModel(next,name);projectSource=source;markProjectChanged();}
 getDesktop()?.getSolidCraftController?.()?.restoreBinding?.(null);updateProjectUI();renderProgram();draw();
}
function mcpCalculate(operationId,control){
 const projectId=activeProjectTabId,s=mcpProjectState(projectId);
 const run={control,cancelled:false,reject:null,currentId:null};
 const total=operationId==null?s.entries.length:1;
 const history=currentSetupHistory();
 function state(id,setupId){
  const current=mcpProjectState(id,setupId);
  if(!current?.active||recalculationRun!==run||run.cancelled||mcpBusy({owned:run}))throw Object.assign(Error('Project changed.'),{code:'REVISION_CONFLICT'});
  return current;
 }
 function publish(next,impact){
  const editing=next.find(e=>e.id===editingId);
  const preview=editing?editing.result:usesMachiningDependencies(readParameters())?null:result;
  // The editor and recovery see exactly one revision. Preserve independent
  // previews and editor inputs. No UI reset, mesh swap or manual invalidation.
  control.publish(impact,()=>{
   const current=state(projectId,s.setupId);
   if(current.identity!==s.identity||current.documentGeneration!==s.documentGeneration||current.revision!==s.revision||
      current.stockStamp!==s.stockStamp||current.entries!==s.entries)throw Object.assign(Error('Project changed.'),{code:'REVISION_CONFLICT'});
   if(current.setups)invalidateStockSessions(current.identity,next);
   entries=next;result=preview;version++;projectDirty=true;
   return ++projectRevision;
  });
 }
 function finish(state,message){
  if(recalculationRun!==run)return;
  recalculationRun=null;
  recalculationProgress={...recalculationProgress,state,message};
  // Publication has already settled. Try each observer independently so a
  // failed autosave or display update cannot turn success into a rollback.
  let warning=false;
  function notify(action){try{action();}catch{warning=true;}}
  if(state==='done'){
   recalculationProgress.completed=total;
   if(projectAutosaveEnabled)notify(()=>projectAutosave?.markDirty());
   notify(()=>clearSimulation());
   notify(()=>syncProjectTabs());
  }
  notify(()=>{$('generate').disabled=false;$('cancel-calc').hidden=true;});
  notify(()=>renderProgram());notify(()=>draw());
  if(warning&&state==='done'){
   control.warn();
   message=calculationNotice('REFRESH_OR_AUTOSAVE_FAILED',getLanguage());
   recalculationProgress.message=message;
  }
  notify(()=>projectMessage(message,state==='error'?'error':warning?'warning':state==='done'?'success':'info'));
 }
 function cancel(){
  if(recalculationRun!==run)return;
  run.cancelled=true;run.reject?.(Error('Cancelled'));
  finish('cancelled',calculationNotice('cancelled',getLanguage()));
 }
 run.cancel=control.cancel;
 recalculationRun=run;
 recalculationProgress={state:'running',completed:0,total,label:'Preparando',message:''};
 async function calculate(){
  let draft,key;
  try{
   $('generate').disabled=true;renderProgram();
   draft=createProjectDraft({state,publish},{projectId,setupId:s.setupId,expectedRevision:s.revision},control);
   key=draft.ticket;control.bind(key);
   key=await draft.calculate(key,operationId,async({id,p,entries:working,index})=>{
    run.currentId=id;run.entries=working;
    run.label='Recalculando '+(index+1)+'/'+total;
    control.report(id,0);
    recalculationProgress={state:'running',completed:index,total,label:run.label,message:''};
    updateRecalculationProgress();projectMessage(run.label,'busy',{fraction:index/total});
    return calculateProjectOperation(p,run);
   });
   if(currentSetupHistory()?.stamp!==history?.stamp)throw Object.assign(Error('Stock changed.'),{code:'REVISION_CONFLICT'});
   draft.apply(key);
  }catch(error){
   if(draft)try{draft.discard(key);}catch{/* Already consumed. */}
   finish('error',calculationNotice('failed',getLanguage()));
   throw error;
  }finally{run.entries=null;}
  finish('done','Percursos atualizados. Confira a simulação antes de exportar.');
 }
 return {completion:calculate(),cancel};
}
// The async consent and previous tab flush have both completed. No await is
// permitted between the final guard and the single native tab transaction.
function mcpPublishDraft({document:data,model:oriented,entries:calculated,newProject,baseRevision,guard}){
 checkOperationMetadata(calculated);
 if(!projectTabCanLeave()||projectTabsBusy||!newProject&&projectTabHasWork())throw Object.assign(Error(),{code:'APP_BUSY'});
 const target=newProject?createProjectTabRecord():activeProjectTab();
 const previous=storeActiveProjectTab();
 const {snapshot:rollback,configurationBook}=previous;
 guard();
 projectTabsBusy=true;
 try{
  if(newProject){projectTabs.push(target);activeProjectTabId=target.id;}
  // Keep the setup book identity of a successful in-place incorporation.
  // Until serialization succeeds the old book remains available for rollback.
  target.configurationBook={...target.configurationBook,assisted:true};
  resetProjectPersistence();
  projectIOVersion++;projectRecovery=null;
  applyProjectState(data,oriented);
  entries=calculated;result=entries[0].result;
  projectRevision=newProject?1:baseRevision+1;
  projectDirty=true;projectAutosaveEnabled=true;
  getDesktop()?.getSolidCraftController?.()?.restoreBinding?.(null);
  toolReachUI?.restoreSession?.(null);
  camWorkspace?.close({force:true});
  renderProgram();draw();
  const snapshot=captureProjectTabState();
  serializeProject(snapshot.document);
  if(!newProject&&configurationBook){
   configurationBook.assisted=true;
   target.configurationBook=configurationBook;
  }
  target.snapshot=snapshot;
 }catch(error){
  if(newProject)projectTabs=projectTabs.filter(tab=>tab!==target);
  activeProjectTabId=previous.id;
  previous.configurationBook=configurationBook;
  restoreProjectTabState(rollback);
  throw Object.assign(Error(),{code:'COMMIT_FAILED'});
 }finally{projectTabsBusy=false;}
 // Observer failures must never turn a published revision into a failed
 // transaction or cause a client retry to insert another project.
 const receipt={projectId:target.id,setupId:target.configurationBook?.activeId??target.id,revision:projectRevision};
 const notify=action=>{try{action();}catch{receipt.warning='REFRESH_OR_AUTOSAVE_FAILED';}};
 notify(syncProjectTabs);
 notify(()=>projectAutosave?.markDirty());
 notify(()=>void refreshProjectRecoveries());
 if(receipt.warning)notify(()=>projectMessage(calculationNotice(receipt.warning,getLanguage()),'warning'));
 return receipt;
}
function mcpApplicationPorts(){
 return {
  xyzCandidate:{
   read:()=>pluginProject.cuts.read(),context:()=>pluginProject.cuts.context(),
   get engine(){return {resolveOrigin,simulationMotionSegments,validateFixtures,createFixtureCollisionQuery};}
  },
  flushDraft:()=>flushProjectTab(),publishDraft:value=>mcpPublishDraft(value),
  releaseState:()=>localOutputState(),
  jobs:calculationJobs,activeProjectId:()=>activeProjectTabId,state:mcpProjectState,busy:mcpBusy,getLanguage,
  projects:()=>projectTabs.filter(tab=>!tab.configurationBook?.items.some(item=>item.externalOperation)).map(tab=>{const s=mcpProjectState(tab.id);return {projectId:s.id,revision:s.revision,name:s.name,active:s.active,operations:s.entries.length,pendingEdits:s.pendingEdits};}),
  libraries:()=>({tools:readToolLibrary(appStorage()),presets:readPresetLibrary(appStorage()),machines:readMachineLibrary(appStorage())}),
  newProject:async(name,isCurrent)=>{const id=activeProjectTabId,revision=projectRevision,guard=()=>isCurrent()&&activeProjectTabId===id&&projectRevision===revision;const ok=await newProjectTab({isCurrent:guard});if(ok&&isCurrent()){$('project-name').value=name;markProjectChanged();}return ok;},
  activate:(id,isCurrent)=>{const from=activeProjectTabId,revision=projectRevision,targetRevision=mcpProjectState(id)?.revision;return activateProjectTab(id,{isCurrent:()=>isCurrent()&&activeProjectTabId===from&&projectRevision===revision&&mcpProjectState(id)?.revision===targetRevision});},
  commitOperations:mcpCommitOperations,commitSetup:mcpCommitSetup,importModel:mcpImportModel,calculate:mcpCalculate,
  commitSelection:ids=>{entries=entries.map(entry=>({...entry,selected:ids.includes(entry.id)}));clearSimulation();markProjectChanged();renderProgram();draw();},
  projectDocument:id=>id===activeProjectTabId?captureProjectState():projectTabs.find(tab=>tab.id===id).snapshot.document,
  captureView:()=>{draw();return canvas.toDataURL('image/png');},
  setView:view=>{({isometric:$('iso'),top:$('topview'),side:$('sideview'),fit:$('fit')})[view].click();},
  simulation:(show,play=false)=>{if(show){if(camWorkspace.open('simulation')===false)throw Error('Could not open simulation.');if(!sim)throw Error('Simulation could not be prepared.');if(play&&!simPlaying)$('sim-play').click();}else if(simulationPanelOpen)camWorkspace.close({force:true});}
 };
}

// Tabs retain live, trusted in-memory results. Portable project loading still
// discards imported paths; switching tabs never serializes or reparses a project.
function activeProjectTab(){return projectTabs.find(tab=>tab.id===activeProjectTabId)??null;}
function projectTabHasWork(forImport=false){
 const book=activeProjectTab()?.configurationBook;
 const configured=typeof hasNamedConfigurations==='function'&&hasNamedConfigurations(book);
 if(configured&&(!forImport||book.items.some(item=>item.id===book.activeId&&item.externalOperation)))return true;
 if(configured&&forImport&&!assembly&&!projectSource&&!originalModel.dxf&&!entries.length&&!editingDirty&&!draftPending&&!rotationPending&&
    (currentModelName()==='Superfície de exemplo'||originalModel===rotaryExample))return false;
 return !!(typeof assembly!=='undefined'&&assembly||originalModel.dxf||projectSource||projectFileHandle||projectAutosaveEnabled||entries.length||projectDirty||editingDirty||draftPending||rotationPending);}
function projectTabUnsaved(){
 return !!(projectDirty||editingDirty||draftPending||rotationPending||activeProjectTab()?.configurationBook?.items.some(({state})=>
  state?.draft.editingDirty||state?.draft.pending||state?.draft.rotationPending));
}
function projectTabNavigationBusy(){return !!(typeof assemblyUI!=='undefined'&&assemblyUI?.isBusy()||projectIOBusy||worker||cavityWorker||recalculationRun||toolReachUI?.isBusy?.());}
function syncProjectTabs(){
 if(!projectTabUI)return;
 if(typeof configurationTree!=='undefined'&&configurationTree)syncConfigurationTree();
 const current=activeProjectTab();if(current){current.name=$('project-name').value.trim();current.dirty=projectTabUnsaved();current.inProgress=projectTabHasWork();current.handle=projectFileHandle;}
 projectTabUI.render({tabs:projectTabs.map(tab=>({id:tab.id,name:tab.name||translateText('Projeto CAM'),dirty:tab.dirty,busy:projectTabsBusy||tab.id===activeProjectTabId&&projectTabNavigationBusy()})),activeId:activeProjectTabId});
}
function activeConfiguration(){
 const book=activeProjectTab()?.configurationBook;
 return book?.items.find(item=>item.id===book.activeId);
}
function activeWorkOffset(){
 return typeof activeProjectTab==='function'?activeConfiguration()?.workOffset??'G54':'G54';
}
function setupFailure(error){
 return Error(configurationWorkMessage(error,getLanguage(),translateText));
}
function currentSetupHistory(){
 const book=activeProjectTab()?.configurationBook;
 if(!book||!activeConfiguration()?.stockFrom)return null;
 try{return setupHistory(book,{document:captureProjectState(true),entries});}
 catch(error){throw setupFailure(error);}
}
function verifyCurrentStock(target){
 const history=currentSetupHistory();
 if(!history)return null;
 const results=target.operations?.map(e=>e.result)??[target];
 if(results.some(value=>value.setupStockStamp!==history.stamp))throw setupFailure({code:'stockRecalculate'});
 return history;
}
function editSetupMachining(settings){
 const tab=activeProjectTab(),book=tab?.configurationBook;
 if(!book||projectRestoring||projectTabsBusy||projectTabNavigationBusy()||rotary||camWorkspace.currentWorkbench()!=='xyz')return false;
 const changed=(activeConfiguration().stockFrom??null)!==settings.stockFrom;
 try{
  const next=updatedSetupBook(book,settings,translateText('Configuração 1'),selectedPostProcessor);
  if(changed&&settings.stockFrom)setupHistory(next,{document:captureProjectState(true),entries});
  tab.configurationBook=next;
 }catch(error){throw setupFailure(error);}
 // The offset number selects a controller register, not a new model frame.
 // Changing stock, on the other hand, invalidates even a paused simulation.
 if(changed)setupChanged();
 markProjectChanged();
 updateOriginPreview();updateLimitsPreview();renderProgram();draw();
 return true;
}
async function outputSetups(ids,preview){
 const book=activeProjectTab()?.configurationBook;
 if(!book||projectRestoring||projectTabsBusy||projectTabNavigationBusy())throw Error(translateText('O projeto mudou durante a troca de configuração. Tente novamente.'));
 try{
  invalidateStockSessions(book,entries);
  const output=await checkedOutputTarget(preview,ids);
  if(!output)return;
  const {check,jobs,post,notice}=output;
  if(preview){
   check();
   const title=document.createElement('h2'),pre=document.createElement('pre');
   title.dataset.i18nSkip='';title.textContent=post.name+' · '+jobs.map(job=>job.workOffset+' '+job.name).join(' → ');
   const body=$('modalbody');body.replaceChildren(title);
   if(notice)body.append(notice.cloneNode(true));
   const code=output.text;
   if(output.limited){
    const note=document.createElement('p');note.className='hint';note.textContent='Prévia limitada. O arquivo exportado contém todo o código.';body.append(note);
   }
   pre.textContent=code;body.append(pre);$('modal').showModal();
  }else{
   const name='oficina-'+jobs.map(job=>job.workOffset).join('-')+'-'+post.id+'.'+post.extension;
   if(await saveDownload(output.blob,name,{kind:'gcode',check})&&output.isCurrent())status('G-code salvo: '+name,'success');
  }
 }catch(error){throw setupFailure(error);}
}
function syncConfigurationTree(){
 const book=activeProjectTab()?.configurationBook;
 if(!book)return;
 const items=configurationRows(book,entries,translateText('Configuração 1'),{
  source:projectSource,assembly,rotary,workbench:camWorkspace?.currentWorkbench?.(),draft:{editingDirty,rotationPending}
 });
 const state={items,activeId:book.activeId,projectId:activeProjectTabId,busy:projectTabsBusy||projectTabNavigationBusy()};
 configurationTree.render({...state,busy:projectTabsBusy});
 configurationMachining?.render({...state,postProcessor:selectedPostProcessor,singleSetup:getPostProcessor(selectedPostProcessor).singleSetup===true});
 const active=items.find(item=>item.id===book.activeId),code=active.rotary?'G54':active.workOffset;
 setDisplayWorkOffset(code);
 const modes=$('post-processor-modes');
 if(modes){
  const label=modes.textContent.replace(/\bG5(?:[4-8]|9(?:\.[123])?)\b(?!\.\d)/g,code);
  if(modes.textContent!==label)modes.textContent=label;
 }
}

async function readSetupFile(file){
 const tab=activeProjectTab(),book=tab?.configurationBook;
 if(file.size>PROJECT_MAX_BYTES)throw Error('Projeto maior que 64 MB.');
 const raw=await file.text();
 if(!book||tab!==activeProjectTab()||book!==tab.configurationBook)throw Error('O projeto mudou durante a troca de configuração. Tente novamente.');
 return readConfigurationImport(raw,translateText('Configuração 1'));
}

// Rebuild only siblings of the changed CAD source. Validate the whole
// package before the live model changes, including aggregate size limits.
// A failed replacement must not leave any peers on a different revision.
function stageConfigurationSources(changes,nextAssembly=null){
 const tab=activeProjectTab(),book=tab?.configurationBook;
 const links=book?.items.find(item=>item.id===book.activeId)?.cadLinks;
 if(!links)return;
 let next=book,proposed;
 try{
  for(const {before,after,handle} of changes){
   const key=before.source?.key;
   if(!links.some(link=>link.key===key))continue;
   if(!after||before.source.solidcraft&&!after.source?.solidcraft&&before.model===after.model){
    next=dropConfigurationSources(next,new Set([key]));
    continue;
   }
   if(after.source===before.source&&before.model===after.model)continue;
   const geometry=before.model!==after.model;
   next=propagateConfigurationCAD(next,before.source,after.model,after.source,{geometry,handle});
   proposed??=captureProjectState(true);
   if(geometry)proposed=updateConfigurationCAD(proposed,before.id,after.model,after.source);
   else if(!nextAssembly)proposed={...proposed,source:after.source,modelName:after.source.name};
  }
  if(proposed){
   if(nextAssembly){
    const root=nextAssembly.sources[0];
    proposed={...proposed,assembly:nextAssembly,originalModel:root.model,source:root.source,modelName:root.name};
   }
   serializeProject(configurationDocument(next,proposed));
  }
 }catch(error){
  if(error.code?.startsWith('assembly.'))throw Error(assemblyText(error.code));
  throw Error(translateText(error.message));
 }
 tab.configurationBook=next;
}

function shareModelRevision(model,source,handle){
 stageConfigurationSources([{before:{id:null,source:projectSource,model:originalModel},after:{model,source},handle}]);
}

async function runConfigurationAction(action,id,name,selection){
 const tab=activeProjectTab(),book=tab?.configurationBook;
 if(!book||projectTabsBusy||!projectTabCanLeave())return false;
 if(assemblyLinks?.isBusy()||getDesktop()?.getSolidCraftController?.()?.isBusy?.())throw Error(assemblyText('wait'));
 if(action==='activate'&&book.activeId===id)return true;
 invalidateStockSessions(book,entries);
 projectTabsBusy=true;syncProjectTabs();
 let previous,swapping=false;
 try{
  const revision=projectRevision,sessionId=projectSessionVersion;
  const adding=['new','duplicate','emptyCopy','duplicateLinked','import'].includes(action);
  if(adding||action==='activate'||['delete','unlink'].includes(action)&&id===book.activeId)previous=captureProjectTabState(true);
  const {next,state:inputs,session}=changeConfiguration(book,{action,id,name,selection},previous,projectTabTemplate,translateText('Configuração 1'));
  // CAD face metadata may be loaded asynchronously. Stage updated model
  // references without mutating the inactive setup if navigation is cancelled.
  const state=inputs&&!session?{...inputs,...(inputs.assembly?{assembly:{...inputs.assembly,sources:inputs.assembly.sources.map(s=>({...s}))}}:{})}:inputs;
  if(adding){
   // Reject an oversized copy before replacing the live setup or its recovery.
   serializeProject(configurationDocument(next,{...state,name:previous.document.name}));
  }
  if(state&&!session){
   if(state.workbench==='continuous'||state.rotary||hasCylinderTrace(state)||hasRotaryFinish(state))await indexedModule();
   if(state.source?.step||state.assembly)await restoreProjectSTEPFaces(state,next);
  }
  if(tab!==activeProjectTab()||revision!==projectRevision||sessionId!==projectSessionVersion||!projectTabCanLeave()||assemblyLinks?.isBusy()||getDesktop()?.getSolidCraftController?.()?.isBusy?.())
   throw Error('O projeto mudou durante a troca de configuração. Tente novamente.');
  tab.configurationBook=next;
  if(state){
   swapping=true;
   simPlaying=false;cancelAnimationFrame(simFrame);simFrame=0;simLast=0;
   if(session)restoreProjectTabState(configurationSession(session,previous));
   else{
    projectSessionVersion++;projectIOVersion++;projectAutosave?.reset();
    toolReachUI?.cancel?.();leaveGeometrySelection();drag=null;pointerStart=null;faceProjection=null;outlineModel=null;outlineKey='';draftOutline=null;
    camWorkspace.close({force:true});
    roughing2dDraft={...projectTabTemplate.roughing2dDraft};
    roughing3dDraft={...projectTabTemplate.roughing3dDraft};
    applyProjectState({...state,name:previous.fields['project-name'].value});
    toolReachUI?.restoreSession?.(null);
    const bindings=next.items.find(item=>item.id===next.activeId)?.cadLinks?configurationBindings(next,state):null;
    linkedSTLHandle=bindings?.linkedSTLHandle??null;
    getDesktop()?.getSolidCraftController?.()?.restoreBinding?.(bindings?.solidCraftBinding??null);
    if(bindings?.assemblyBindings.length)assemblyLinks.restore(bindings.assemblyBindings);
    $('passes').textContent=$('points').textContent='—';
    projectSaveStatus(previous.projectSaveMessage);
    updateProjectUI();camWorkspace.sync();draw();
    status(next.items.find(item=>item.id===next.activeId).name);
   }
  }
  tab.snapshot=null;
  markProjectChanged();
  return true;
 }catch(error){
  tab.configurationBook=book;
  if(swapping)restoreProjectTabState(previous);
  throw setupFailure(error);
 }finally{
  projectTabsBusy=false;syncProjectTabs();
 }
}

function projectTabFields(){return [...new Set([...ids,...setupIds,...rotationIds,'project-name','operation-name','tool-number','feedPerTooth','cuttingSpeed','profileTabs','faceMultiPass','restMachining','adaptiveStrategy','adaptiveMotion','roughing2dStrategy','adaptive2dMotion','adaptive2dHelixDiameter','smoothPath','optimizeAdaptiveLinks','parallelMultiLayer','contourMultiLayer','contourOrder','contourDepthMode','contourDepth','cavity-height-mode','cavity-height','operation-library-select','material-preset-select','showpath','showlimits','sim-show-paths','sim-show-tool','sim-transparent','sim-quality','sim-material','sim-view','sim-speed','sim-lighting','sim-light-angle','sim-contrast'])].filter(id=>$(id));}
function captureProjectTabState(singleConfiguration=false){
 const fields=Object.fromEntries(projectTabFields().map(id=>{const node=$(id);return [id,{value:node.value,checked:node.checked}];}));
 const labels=Object.fromEntries(['status','calculation-status','project-summary','passes','points','sim-scope'].filter(id=>$(id)).map(id=>{const node=$(id);return [id,{text:node.textContent,kind:node.dataset.kind,sourceText:node.dataset.sourceText}];}));
 return {document:captureProjectState(singleConfiguration),plungeChoices:typeof plungeChoices!=='undefined'?plungeChoices:null,formProfile:structuredClone($('tool').formProfile),assemblyBindings:typeof assemblyLinks!=='undefined'?assemblyLinks?.capture():null,model,entries,result,selectedOperationId,nextOperationId,fields,labels,roughing2dDraft:{...roughing2dDraft},projectSource,linkedSTLHandle,projectFileHandle,projectDirty,projectAutosaveEnabled,projectRevision,projectRecovery,projectSaveMessage,filename:$('project-name').dataset.fileName,
  roughing3dDraft:{...roughing3dDraft},sim,simTarget:sim?.time??simTarget,simActive,simulationPanelOpen,simulationViewBefore:simulationViewBefore?{...simulationViewBefore}:null,recalculationProgress,
  priorSetup:typeof rotary!=='undefined'&&rotary?.prior,workspace:camWorkspace?.getViewState?.()??null,reachAnalysis:toolReachUI?.captureSession?.()??null,solidCraftBinding:getDesktop()?.getSolidCraftController?.()?.captureBinding?.()??null};
}
function storeActiveProjectTab(){
 const tab=activeProjectTab();if(!tab)return null;
 simPlaying=false;cancelAnimationFrame(simFrame);simFrame=0;simLast=0;simTarget=sim?.time??simTarget;
 tab.snapshot=captureProjectTabState();tab.name=tab.snapshot.fields['project-name'].value.trim();tab.dirty=projectTabUnsaved();tab.inProgress=projectTabHasWork();tab.handle=projectFileHandle;return tab;
}
function restoreProjectTabState(saved){
 projectSessionVersion++;projectIOVersion++;projectAutosave?.reset();
 toolReachUI?.cancel?.();leaveGeometrySelection();drag=null;pointerStart=null;faceProjection=null;outlineModel=null;outlineKey='';draftOutline=null;
 if(typeof unitUI!=='undefined'&&unitUI){
  if(saved===projectTabTemplate)unitUI.restore(unitUI.newSettings());
  else if(saved.document.units)unitUI.restore(saved.document.units);
 }
 applyProjectState(saved.document,saved.model);
 if(saved.plungeChoices&&saved!==projectTabTemplate&&saved.plungeChoices instanceof PlungeChoices)plungeChoices=saved.plungeChoices;
 $('tool').formProfile=structuredClone(saved.formProfile);
 if(typeof rotary!=='undefined'&&rotary)rotary.prior=saved.priorSetup;
 roughing2dDraft={...(saved.roughing2dDraft??roughing2dDraft)};
 roughing3dDraft={...(saved.roughing3dDraft??roughing3dDraft)};
 projectRestoring=true;
 try{
  const fixtureCurrent=value=>!value||machineHolderResultMatches(value,selectedMachine)&&(typeof fixtureManager==='undefined'||!fixtureManager?.isResultCurrent||fixtureManager.isResultCurrent(value)),fixturePathsStale=!fixtureCurrent(saved.result)||saved.entries.some(entry=>!fixtureCurrent(entry.result));
  entries=saved.entries.map(entry=>fixtureCurrent(entry.result)?entry:{...entry,parameters:operationParameters(entry),result:null,staleReason:'Fixadores alterados. Recalcule o percurso.'});result=fixtureCurrent(saved.result)?saved.result:null;model=saved.model;selectedOperationId=saved.selectedOperationId;nextOperationId=saved.nextOperationId;
  projectSource=saved.projectSource;linkedSTLHandle=saved.linkedSTLHandle;projectFileHandle=saved.projectFileHandle;projectAutosaveEnabled=saved.projectAutosaveEnabled;projectRevision=saved.projectRevision;projectRecovery=saved.projectRecovery;projectSaveMessage=saved.projectSaveMessage;
  if(saved.filename===undefined)delete $('project-name').dataset.fileName;else $('project-name').dataset.fileName=saved.filename;
  simulationPanelOpen=false;simulationViewBefore=saved.simulationViewBefore?{...saved.simulationViewBefore}:null;
  camWorkspace?.restoreViewState?.(saved.workspace);
  for(const [id,field] of Object.entries(saved.fields)){const node=$(id);if(node){node.value=field.value;if(field.checked!==undefined)node.checked=field.checked;}}
  sim=saved.sim;simPlaying=false;simFrame=0;simLast=0;simLastDraw=0;simTarget=saved.simTarget;simActive=saved.simActive;simulationPanelOpen=saved.simulationPanelOpen;recalculationProgress=saved.recalculationProgress;
  if(fixturePathsStale)clearSimulation();
  updateMeshUI();updateToolUI();updateOriginPreview();updateLimitsPreview();updateFacePreview();updateAreaUI();
  // UI helpers derive tool fields. Restore raw draft text last, including a
  // temporarily blank/invalid number the user has not finished entering.
  for(const [id,field] of Object.entries(saved.fields)){const node=$(id);if(node){node.value=field.value;if(field.checked!==undefined)node.checked=field.checked;}}
  if(sim){for(const id of ['sim-play','sim-reset','sim-end','sim-progress','sim-view','sim-inspect'])$(id).disabled=false;describeSimulation();updateSimulationUI();}
  simulationTimeline?.setVisible?.(simulationPanelOpen);renderProgram();camWorkspace?.sync();projectSaveStatus(projectSaveMessage);
  for(const [id,label] of Object.entries(saved.labels)){const node=$(id);if(node){node.textContent=label.text;if(label.kind===undefined)delete node.dataset.kind;else node.dataset.kind=label.kind;if(label.sourceText===undefined)delete node.dataset.sourceText;else node.dataset.sourceText=label.sourceText;}}
  if(fixturePathsStale){$('passes').textContent=$('points').textContent='—';status('Fixadores alterados. Recalcule os percursos antes de simular ou exportar.');}
  getDesktop()?.getSolidCraftController?.()?.restoreBinding?.(saved.solidCraftBinding);
  if(typeof assemblyLinks!=='undefined'&&saved.document.assembly)assemblyLinks?.restore(saved.assemblyBindings);
  toolReachUI?.restoreSession?.(saved.reachAnalysis);
 }finally{projectRestoring=false;projectDirty=saved.projectDirty;}
 if(projectAutosaveEnabled&&projectDirty)projectAutosave?.markDirty();draw();syncProjectTabs();void refreshProjectRecoveries();
}
function projectTabCanLeave({allowIO=false}={}){
 if(typeof assemblyUI!=='undefined'&&assemblyUI?.isBusy()){status(assemblyText('wait'));return false;}
 if((!allowIO&&projectIOBusy)||worker||cavityWorker||recalculationRun||toolReachUI?.isBusy?.()){projectMessage('Conclua ou cancele o cálculo ou a operação de arquivo antes de trocar de projeto.','error');return false;}
 if(toolLibrary.hasUnsavedChanges()||presetLibraryUI?.hasUnsavedChanges()||settingsBackupUI?.hasPendingImport()){projectMessage('Salve ou descarte as alterações da biblioteca antes de trocar de projeto.','error');return false;}
 return true;
}
async function flushProjectTab(){
 if(projectAutosaveEnabled)try{await projectAutosave.flush();}catch(error){projectMessage('Não foi possível proteger o projeto atual: '+error.message,'error');return false;}
 return true;
}
function createProjectTabRecord(){const id=crypto.randomUUID();return {id,recoverySlot:id,name:'',dirty:false,inProgress:false,handle:null,snapshot:null,configurationBook:typeof createConfigurationBook==='function'?createConfigurationBook():null};}
async function activateProjectTab(id,{isCurrent=()=>true}={}){
 if(id===activeProjectTabId)return true;const target=projectTabs.find(tab=>tab.id===id);if(!target||projectTabsBusy)return false;
 if(!projectTabCanLeave())return false;projectTabsBusy=true;syncProjectTabs();let previous=null;
 try{if(!await flushProjectTab()||!isCurrent())return false;previous=storeActiveProjectTab();activeProjectTabId=id;restoreProjectTabState(target.snapshot);return true;}
 catch(error){if(previous?.snapshot){activeProjectTabId=previous.id;restoreProjectTabState(previous.snapshot);}projectMessage('Não foi possível trocar de projeto: '+error.message,'error');return false;}
 finally{projectTabsBusy=false;syncProjectTabs();}
}
async function newProjectTab({isCurrent=()=>true,authorize,initialize}={}){
 if(projectTabsBusy||!projectTabCanLeave())return false;projectTabsBusy=true;syncProjectTabs();
 let previous=null,target=null;
 try{
  if(!await flushProjectTab()||!isCurrent())return false;
  if(authorize){await authorize();if(!projectTabCanLeave())return false;}
  if(!isCurrent())return false;
  previous=storeActiveProjectTab();
  target=!initialize&&previous&&!previous.inProgress?previous:createProjectTabRecord();if(target!==previous)projectTabs.push(target);activeProjectTabId=target.id;
  restoreProjectTabState(projectTabTemplate);initialize?.();target.snapshot=captureProjectTabState();syncProjectTabs();return true;
 }catch(error){if(target&&target!==previous)projectTabs=projectTabs.filter(tab=>tab!==target);if(previous?.snapshot){activeProjectTabId=previous.id;restoreProjectTabState(previous.snapshot);}projectMessage('Não foi possível criar o projeto: '+error.message,'error');return false;}
 finally{projectTabsBusy=false;syncProjectTabs();}
}
async function findProjectTabForHandle(handle,exceptId=null){
 if(!handle)return null;
 for(const tab of projectTabs){if(tab.id===exceptId)continue;const candidate=tab.id===activeProjectTabId?projectFileHandle:tab.handle;if(!candidate)continue;if(candidate===handle)return tab;
  const pathKey=path=>{const normalized=path.replace(/\\/g,'/');return /^(?:[a-z]:\/|\/\/)/i.test(normalized)?normalized.toLowerCase():normalized;};
  if(candidate.nativePath&&handle.nativePath&&pathKey(candidate.nativePath)===pathKey(handle.nativePath))return tab;
  if(typeof handle.isSameEntry==='function')try{if(await handle.isSameEntry(candidate))return tab;}catch{}
 }
 return null;
}
async function openProjectInTab(data,rotated,{handle=null,filename,recovery=null,writable=false,authorizeOpen}={}){
 if(projectTabsBusy||!projectTabCanLeave({allowIO:true}))return {ok:false};projectTabsBusy=true;syncProjectTabs();
 let previous=null,target=null,created=false,previousBook;
 try{
  const duplicate=await findProjectTabForHandle(handle)??(recovery?.slotId?projectTabs.find(tab=>tab.recoverySlot===recovery.slotId):null);
  if(duplicate){if(duplicate.id!==activeProjectTabId){if(!await flushProjectTab())return {ok:false};previous=storeActiveProjectTab();activeProjectTabId=duplicate.id;restoreProjectTabState(duplicate.snapshot);}return {ok:true,existing:true};}
  if(!await flushProjectTab())return {ok:false};
  if(authorizeOpen){
   const checkCurrent=await authorizeOpen();
   checkCurrent();
   if(!projectTabCanLeave())return {ok:false};
  }
  previous=storeActiveProjectTab();target=!authorizeOpen&&previous&&!previous.inProgress?previous:createProjectTabRecord();
  if(target!==previous){projectTabs.push(target);created=true;}activeProjectTabId=target.id;if(recovery?.slotId)target.recoverySlot=recovery.slotId;
  previousBook=target.configurationBook;
  if(typeof createConfigurationBook==='function')target.configurationBook=createConfigurationBook(data);
  if(typeof unitUI!=='undefined')unitUI?.restore(data.units);
  resetProjectPersistence(handle);applyProjectState(data,rotated);$('project-name').dataset.fileName=filename;linkedSTLHandle=recovery?.sourceHandle??null;projectAutosaveEnabled=true;
  camWorkspace?.close({force:true});getDesktop()?.getSolidCraftController?.()?.restoreBinding?.(null);
  projectSaveStatus(recovery?'Projeto recuperado. Proteção automática ativa.':writable?'Projeto aberto. Salvamento automático no arquivo ativo.':handle?'Projeto aberto. Recuperação local automática ativa; sem permissão para atualizar o arquivo. Use Salvar projeto para autorizar.':'Projeto aberto. Recuperação local automática ativa; este navegador atualiza o arquivo somente ao usar Salvar projeto.',writable?'success':'warning');
  projectDirty=false;target.snapshot=captureProjectTabState();syncProjectTabs();void refreshProjectRecoveries();return {ok:true};
 }catch(error){if(previousBook&&!created)target.configurationBook=previousBook;if(created)projectTabs=projectTabs.filter(tab=>tab!==target);if(previous?.snapshot){activeProjectTabId=previous.id;restoreProjectTabState(previous.snapshot);}throw error;}
 finally{projectTabsBusy=false;syncProjectTabs();}
}
async function closeProjectTab(id){
 if(projectTabsBusy||!projectTabCanLeave())return false;let target=projectTabs.find(tab=>tab.id===id);if(!target)return false;const previousId=activeProjectTabId;
 syncProjectTabs();
 if(target.dirty){
  let choice;projectTabsBusy=true;syncProjectTabs();try{choice=await projectTabUI.askClose({name:target.name});}finally{projectTabsBusy=false;syncProjectTabs();}if(choice==='cancel')return false;
  if(choice==='save'){
   if(id!==activeProjectTabId&&!await activateProjectTab(id))return false;
   const revision=projectRevision,saved=await saveProjectFile();if(!saved?.ok){syncProjectTabs();return false;}
   if(revision!==projectRevision){projectMessage('O projeto foi alterado durante o salvamento. Confira as alterações antes de fechar a aba.','error');return false;}
  }
 }
 if(projectTabsBusy||!projectTabCanLeave())return false;projectTabsBusy=true;
 try{
  const index=projectTabs.findIndex(tab=>tab.id===id);if(index<0)return false;
  if(id===activeProjectTabId){projectAutosave?.reset();projectSessionVersion++;projectIOVersion++;}
  projectTabs.splice(index,1);
  if(id===activeProjectTabId){
   let next=projectTabs.find(tab=>tab.id===previousId)??projectTabs[Math.min(index,projectTabs.length-1)];
   if(!next){next=createProjectTabRecord();next.snapshot=projectTabTemplate;projectTabs.push(next);}
   activeProjectTabId=next.id;restoreProjectTabState(next.snapshot);
  }
  syncProjectTabs();return true;
 }finally{projectTabsBusy=false;syncProjectTabs();}
}
function anyProjectTabUnsaved(){return projectTabUnsaved()||projectTabs.some(tab=>tab.id!==activeProjectTabId&&tab.dirty);}
async function refreshProjectRecoveries(){
 const select=$('project-recovery-select');if(!select)return;const ticket=++recoveryListVersion;
 try{const records=await listProjectRecoveries();if(ticket!==recoveryListVersion)return;const selected=projectRecovery?(projectRecovery.slotId??'legacy'):'';select.replaceChildren();
  const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Cópia de recuperação';placeholder.disabled=true;select.append(placeholder);
  for(const record of records){const option=document.createElement('option');option.value=record.slotId??'legacy';option.textContent=record.name+' · '+new Date(record.savedAt).toLocaleString(globalThis.document?.documentElement?.lang||'en');select.append(option);}
  select.value=Array.from(select.options).some(option=>option.value===selected)?selected:'';select.disabled=!records.length;
 }catch{select.disabled=true;}
}
function initProjectTabs(){
 const initial=createProjectTabRecord();projectTabs=[initial];activeProjectTabId=initial.id;
 if(!projectTabHasWork())$('project-name').value='';
 projectTabTemplate=captureProjectTabState();
 // A new tab always starts on Mach3, even after restoring another controller.
 projectTabTemplate.document.postProcessor='mach3';
 delete projectTabTemplate.document.postProfile;
 if(projectTabTemplate.fields['post-processor'])projectTabTemplate.fields['post-processor'].value='mach3';
 projectTabTemplate.document.name=translateText('Projeto CAM');projectTabTemplate.fields['project-name'].value='';
 projectTabTemplate.projectRecovery=null;projectTabTemplate.workspace=null;projectTabTemplate.labels={};projectTabTemplate.projectDirty=false;projectTabTemplate.projectAutosaveEnabled=false;
 if(typeof initConfigurationMachining==='function')configurationMachining=initConfigurationMachining({getLanguage,onChange:editSetupMachining,onOutput:outputSetups});
 if(typeof initConfigurationTree==='function')configurationTree=initConfigurationTree({getLanguage,onAction:runConfigurationAction,onReadImport:readSetupFile,onExternalReview:op=>camWorkspace.reviewExternal(op)});
 projectTabUI=initProjectTabsUI({onNew:newProjectTab,onActivate:activateProjectTab,onClose:closeProjectTab});
 const newButton=$('project-new');if(newButton)newButton.onclick=()=>newProjectTab();
 const recoverySelect=$('project-recovery-select');if(recoverySelect)recoverySelect.onchange=async()=>{const value=recoverySelect.value,tabId=activeProjectTabId;try{const record=await readProjectRecovery(globalThis,value||null);if(tabId===activeProjectTabId)showProjectRecovery(record);}catch(error){projectMessage(error.message,'error');}};
 initial.snapshot=captureProjectTabState();camWorkspace?.sync();syncProjectTabs();void refreshProjectRecoveries();
}

// Project documents contain editable inputs and the original mesh. Calculated
// paths are deliberately rebuilt, never trusted or loaded from a document.
function captureProjectParameters(){
 const p=structuredClone(readParameters());
 for(const key of Object.keys(p))if(typeof p[key]==='number'&&!Number.isFinite(p[key]))p[key]=null;
 return p;
}
function captureProjectDraft(){return {parameters:captureProjectParameters(),name:$('operation-name').value,toolNumber:$('tool-number').value.trim()===''?null:Number($('tool-number').value),editingId,editingDirty,pending:draftPending,rotationInputs:rotationInputs().map(v=>Number.isFinite(v)?v:null),rotationPending,needsAreaReview:draftNeedsAreaReview};}
function projectToolKey(tool){return JSON.stringify([tool.toolNumber,tool.tool,tool.diameter,tool.flute,tool.flutes===undefined?2:tool.flutes,tool.reach??null,tool.shankDiameter??null,tool.taperAngle??null,...(tool.tool==='drill'?[copyDrillProfile(tool)]:[]),...(tool.tool==='tap'?[copyTapProfile(tool)]:[]),...(tool.tool==='threadMill'?threadReferenceKeys.map(key=>tool[key]):[]),...(tool.tool==='form'?[tool.formProfile]:tool.tool==='barrel'?[tool.tipDiameter,tool.cornerRadius,tool.barrelRadius]:['bull','roundover'].includes(tool.tool)?[tool.cornerRadius]:tool.tool==='face-mill'?[tool.leadAngle,tool.bodyDiameter,tool.bodyLength]:[]),...(['keyhole','t-slot'].includes(tool.tool)?[tool.neckDiameter,tool.neckLength,!!tool.neckCutting,!!tool.keyholePlunge]:[]),...(tool.tool==='dovetail'?[tool.dovetailAngle,tool.neckDiameter,tool.neckLength]:[]),...(tool.tool==='vbit'?[tool.tipDiameter,tool.vAngle]:[]),tool.feed,tool.plunge,tool.rpm]);}
function collectProjectTools(){
 // Legacy project documents contain a tools list. Keep writing that compatible
 // field from operation snapshots only; it is never a second tool library.
 const tools=[],seen=new Set();
 const drafts=[...entries.map(e=>({parameters:operationParameters(e),toolNumber:e.toolNumber})),captureProjectDraft()];
 for(const draft of drafts){try{const p=draft.parameters,candidate={...(p.tool==='tap'?copyTapProfile(p):{}),...(p.tool==='threadMill'?Object.fromEntries(threadReferenceKeys.map(key=>[key,p[key]])):{}),...(p.tool==='form'?{formProfile:p.formProfile}:p.tool==='barrel'?{tipDiameter:p.tipDiameter,cornerRadius:p.cornerRadius,barrelRadius:p.barrelRadius}:['bull','roundover'].includes(p.tool)?{cornerRadius:p.cornerRadius}:p.tool==='face-mill'?{leadAngle:p.leadAngle,bodyDiameter:p.bodyDiameter,bodyLength:p.bodyLength}:{}),...(['keyhole','t-slot'].includes(p.tool)?{neckDiameter:p.neckDiameter,neckLength:p.neckLength,neckCutting:!!p.neckCutting,keyholePlunge:!!p.keyholePlunge}:{}),...(p.tool==='dovetail'?{dovetailAngle:p.dovetailAngle,neckDiameter:p.neckDiameter,neckLength:p.neckLength}:{}),...(p.tool==='vbit'?{tipDiameter:p.tipDiameter,vAngle:p.vAngle}:{}),toolNumber:draft.toolNumber,tool:p.tool,diameter:p.diameter,flute:p.flute,flutes:p.flutes===undefined?2:p.flutes,reach:p.reach,shankDiameter:p.shankDiameter,taperAngle:p.taperAngle,...(p.tool==='drill'?copyDrillProfile(p):{}),feed:p.feed,plunge:p.plunge,rpm:p.rpm},key=projectToolKey(candidate);if(seen.has(key))continue;const tool=validateLibraryTool({...candidate,name:cutterLabel(p)+' Ø'+p.diameter,notes:''});tools.push({id:'project-tool-'+tools.length,...tool});seen.add(key);}catch{/* An unfinished tool remains editable in the draft. */}}
 return tools;
}
function captureProjectState(singleConfiguration=false){
 const draft=captureProjectDraft(),p=draft.parameters;
 const continuous=typeof camWorkspace!=='undefined'&&camWorkspace?.currentWorkbench?.()==='continuous';
 const state={...(continuous?{workbench:'continuous',...(rotaryStock?{rotaryStock:{...rotaryStock}}:{})}:{}),...(typeof rotary!=='undefined'&&rotary?{rotary:rotary.config}:{}),...(typeof assembly!=='undefined'&&assembly?{assembly}:{}),fixtures:fixtureManager?.getFixtures()??[],postProcessor:selectedPostProcessor,machine:{...structuredClone(selectedMachine),holderDiameter:selectedMachine.holderDiameter??null,holderLength:selectedMachine.holderLength??null},name:$('project-name').value.trim()||'Projeto CAM',modelName:currentModelName(),originalModel,rotation:appliedRotation.slice(),setup:Object.fromEntries(setupIds.filter(id=>id!=='flip-origin-axes').map(id=>[id,p[id]])),draft,operations:entries.map(e=>({id:e.id,name:e.name,toolNumber:e.toolNumber,selected:e.selected!==false,parameters:structuredClone(operationParameters(e)),needsAreaReview:!!e.needsAreaReview})),tools:collectProjectTools(),source:projectSource,view:{yaw,pitch,roll,zoom,panX,panY,showPath:$('showpath').checked,showLimits:$('showlimits').checked,simulationQuality:$('sim-quality').value,simulationMaterial:$('sim-material').value||'default',simulationView:$('sim-view').value,simulationSpeed:Number($('sim-speed').value),lighting:$('sim-lighting').value,lightAngle:Number($('sim-light-angle').value),contrast:Number($('sim-contrast').value),showTool:$('sim-show-tool').checked}};
 if(typeof activeProjectTab==='function'&&activeProjectTab()?.configurationBook?.assisted)state.assisted=true;
 if(!singleConfiguration&&typeof unitUI!=='undefined'&&unitUI)state.units=unitUI.snapshot();
 return singleConfiguration||typeof configurationDocument!=='function'?state:configurationDocument(activeProjectTab()?.configurationBook,state);
}
function projectMessage(message,kind='info',progress=null){if($('project-summary')){$('project-summary').textContent=message;$('project-summary').dataset.kind=kind;}status(message,kind,progress);}
function updateProjectUI(){
 if(!$('project-summary'))return;
 const needsRecalculation=entries.some(entry=>!entry.result?.paths?.length||entry.needsAreaReview);
 $('program-recalculate').hidden=!needsRecalculation;
 $('program-recalculate').disabled=!needsRecalculation||!!recalculationRun||projectIOBusy||!!worker||!!cavityWorker||editingDirty||rotationPending;
 if($('project-cancel'))$('project-cancel').hidden=!recalculationRun;
 for(const id of ['project-save','project-open','project-save-as','project-recover'])if($(id))$(id).disabled=projectIOBusy||(id==='project-recover'&&!projectRecovery);for(const id of ['stl-refresh','model-refresh','model-edit-relief','model-edit-vectorization','model-export-stl','model-export-step'])if($(id))$(id).disabled=projectIOBusy||!!worker||!!cavityWorker||!!recalculationRun;updateRecalculationProgress();
 $('project-source-label').textContent=(projectSource?'STL: “'+projectSource.name+'”. ':'')+'O projeto incorpora a malha completa. Abra-o em outro computador sem procurar o STL original.'+(linkedSTLHandle?' O original está vinculado neste navegador apenas para Atualizar STL.':' Atualizar STL é opcional e pode pedir o arquivo original.');
 if(typeof originalModel!=='undefined'&&originalModel?.dxf){$('stl-refresh').hidden=true;$('project-source-label').textContent='O projeto incorpora o desenho com sua escala e seus perfis.';}else if($('stl-refresh'))$('stl-refresh').hidden=false;
 if(projectSource?.format){
  const source=projectSource, prefix=source.format.toUpperCase()+': “'+source.name+'”. ';
  $('project-source-label').textContent=prefix+(source.step?'O projeto mantém a malha e o STEP original.':'O projeto mantém a malha em milímetros.');
 }
 if(projectSource?.vectorEditor)$('project-source-label').textContent='O projeto inclui a imagem original e os ajustes da vetorização. Clique no modelo para editar.';
 if(projectSource?.reliefEditor){
  $('stl-refresh').hidden=true;
  $('project-source-label').textContent='O projeto inclui a imagem de referência e o relevo editável. Clique no modelo para retocar a superfície.';
 }
 if(projectSource?.solidcraft){const cad=projectSource.solidcraft;$('project-source-label').textContent='SolidCraft: '+cad.documentName+' · '+cad.bodyName+'. '+(getDesktop()?'O projeto mantém a malha incorporada. Use Configurar modelo ou clique no modelo da árvore para acessar o vínculo.':'A malha está incorporada. A conexão com o SolidCraft está disponível somente na versão desktop.');}
 else if(projectSource?.solidcraftOrigin===true)$('project-source-label').textContent='SolidCraft: '+projectSource.name+'. '+(getDesktop()?'Use Configurar modelo ou clique no modelo da árvore para reconectar o corpo no SolidCraft.':'A malha está incorporada. A conexão com o SolidCraft está disponível somente na versão desktop.');
 const review=$('project-area-confirm');if(review){review.hidden=!draftNeedsAreaReview;review.disabled=!!worker||projectIOBusy;}
 if($('project-new'))$('project-new').disabled=projectIOBusy;
 if(typeof camWorkspace!=='undefined')camWorkspace?.sync();
 if(typeof assemblyUI!=='undefined')assemblyUI?.sync();
 if(typeof syncProjectTabs==='function')syncProjectTabs();
}
function cancelProgramRecalculation(){
 const run=recalculationRun;if(!run)return;if(run.cancel)return run.cancel();run.cancelled=true;recalculationRun=null;run.batch?.clear();run.reject?.(Error('Recálculo cancelado. As operações pendentes continuam sem percurso.'));
 if(recalculationProgress){
  recalculationProgress={...recalculationProgress,state:'cancelled',message:'Cancelado. Os percursos concluídos foram mantidos.'};
  status(recalculationProgress.message);
 }
 updateRecalculationProgress();
}
function updateRecalculationProgress(){
 const box=$('recalc-progress');if(!box)return;box.hidden=!recalculationProgress;
 if(typeof camWorkspace!=='undefined')camWorkspace?.syncRecalculationProgress?.(recalculationProgress,{navigate:!!recalculationRun&&!recalculationRun.control});
 if(!recalculationProgress)return;
 const p=recalculationProgress,bar=$('recalc-progress-bar'),label=$('recalc-progress-label');box.dataset.state=p.state;
 bar.max=100;bar.value=p.total?100*p.completed/p.total:0;bar.setAttribute('aria-label','Operações processadas');
 label.textContent=p.completed+'/'+p.total+(p.total===1?' operação processada':' operações processadas')+(p.state==='running'?' · '+p.label:'')+(p.message?' · '+p.message:'');
}
function calculateProjectOperation(p,run){
 if(typeof externalBlocked==='function'&&externalBlocked())return Promise.reject(Error('Plugins · 🔒'));
 return new Promise((resolve,reject)=>{
  const generation=version;let active=null,timer=0,finished=false,attempt=null,lease=null;
  const finish=(error,value,timing)=>{
   if(finished)return;
   finished=true;attempt?.stop();clearTimeout(timer);
   if(lease)lease.finish(error?null:timing);else active?.terminate();
   if(worker===active)worker=null;run.reject=null;error?reject(error):resolve(value);
  };
  run.reject=error=>finish(error);
  try{
   let jobModel=model;
   const sequence=run.entries??entries;
   if(typeof rotary!=='undefined'&&rotary){
    const v=rotary.geometry.pose(p.rotaryAngle);p=rotary.geometry.parameters(p,v);jobModel=v.model;
   }
   if(p.rotaryFinish)cylTrace.surface.validate(p);
   const history=typeof currentSetupHistory==='function'?currentSetupHistory():null;
   const context=p.rotaryFinish?surfaceContext(p,run.currentId):{...(typeof rotary!=='undefined'&&rotary?indexedContext(p,run.currentId):prepareMachiningContext(p,history?[...history.previous,...sequence]:sequence,run.currentId??null,jobModel)),machine:selectedMachine,...(p.operation==='tap'?{postProcessor:selectedPostProcessor}:{}),...(typeof parallelCADJob==='function'?{parallelCAD:parallelCADJob(p,jobModel)}:{}),...(typeof adaptiveCADJob==='function'?{adaptiveCAD:adaptiveCADJob(p,jobModel)}:{}),...(p.areaMode==='model-lines'||p.operation==='chamfer'&&p.profileLines?.length?{profileLineSources:profileLineSources(jobModel,lineSourceOptions(p),p.profileLines)}:{})};validate(p,jobModel);if(p.areaMode==='faces'&&!(p.cadFaces??p.cadParallelFaces??p.areaFaces)?.length)throw Error('Selecione a região por faces novamente.');
   const review=calculationJobs.plungeReview(p);
   if(review){
    const entry=sequence.find(e=>e.id===run.currentId);
    if(run.control||run!==recalculationRun||!entry||run.plunges?.get(entry.id)!==JSON.stringify([entry.toolNumber,p]))
     throw Error(review.error);
    plungeChoices.authorize(p,entry.toolNumber,entry.id);
    run.plunges.delete(entry.id);
    context[review.key]=true;
   }
   run.control?.checkInput(jobModel,context);
   attempt=calculationJobs.beginWorker(run.control);
   const create=()=>new Worker('./worker.js',{type:'module'});
   if(run.batch&&!run.control&&!p.rotaryFinish&&!p.cylinderTrace&&p.rotaryAngle===undefined&&
    !jobModel.assemblyParts&&!p.assemblyIds&&['face','parallel','contours2d','drill'].includes(p.operation)){
    lease=run.batch.acquire(create,attempt.generation);
   }else run.batch?.clear();
   active=lease?.worker??(p.rotaryFinish?cylTrace.worker():create());worker=active;
   const report=(message,progress={})=>{
    if(run.report)return attempt.notify(fraction=>{
     if(!finished&&!run.cancelled&&generation===version&&worker===active)run.report(message,{...progress,fraction});
    },progress.fraction);
    run.control?.report(run.currentId,progress.fraction);
    const batch=recalculationProgress;
    if(batch)batch.message=message;
    const fraction=batch?.total?(batch.completed+(progress.fraction??0))/batch.total:progress.fraction;
    attempt.notify(value=>{
     if(finished||run.cancelled||generation!==version||worker!==active||batch!==recalculationProgress)return;
     if(batch)updateRecalculationProgress();
     projectMessage(run.label+' · '+message,'busy',{fraction:value});
    },fraction);
   };
   timer=setTimeout(()=>{if(!finished&&!run.cancelled&&generation===version)report('O cálculo continua em andamento. Você pode aguardar ou cancelar o recálculo.');},120000);
   active.onmessage=({data})=>{if(finished||run.cancelled)return;
    if(generation!==version||!attempt.current()||lease&&data?.workerGeneration!==attempt.generation)return finish(Object.assign(Error('Project changed.'),{code:'REVISION_CONFLICT'}));
    if(data?.progress){report(data.progress.message??'Calculando…',data.progress);return;}if(data?.error)return finish(Error(typeof assembly!=='undefined'&&assembly?assemblyFailure(data.error):data.error));if(!data?.result?.paths?.length)return finish(Error('O cálculo não retornou um percurso válido.'));try{
    const rotaryJob=typeof rotary!=='undefined'&&rotary||p.cylinderTrace||p.rotaryFinish;
    if(!rotaryJob||checkRotaryCalculation(data,active,jobModel,p,context,sequence.find(e=>e.id===run.currentId))){
     attempt.result(run.currentId,data.result,data.kernel);
     finish(null,history||data.result.restStock?markSetupResult(data.result,history,sequence,run.currentId):data.result,data.timing);
    }
   }catch(e){finish(e);}
   };
   active.onerror=event=>{event.preventDefault();finish(Error(event.message||'Falha no motor de cálculo.'));};active.onmessageerror=()=>finish(Error('Falha ao receber o percurso.'));
   const request={model:jobModel,p,context,...(run.control?{measureKernel:true}:{}),fixtures:fixtureManager?.getFixtures()??[]};
   if(lease)lease.send(request);else active.postMessage(request);
  }catch(error){finish(error);}
 });
}
async function recalculateProgram(operationId=null){
 if(typeof externalBlocked==='function'&&externalBlocked())return;
 if(projectIOBusy||recalculationRun||worker||cavityWorker)return;
 if(editingDirty){projectMessage('Atualize ou descarte a edição pendente antes de recalcular as operações.','error');return;}
 if(rotationPending){projectMessage('Aplique a orientação da peça antes de recalcular.','error');return;}
 const targets=entries.filter(e=>operationId===null||e.id===operationId).map(e=>e.id);if(!targets.length)return;
 // Saved-operation recalculation must not discard an independent draft or paths
 // belonging to other entries. Shared setup changes use setupChanged instead.
 const setup=captureSharedSetup(),targetSet=new Set(targets);
 const pending=invalidateMachiningDependencies(entries.map(e=>targetSet.has(e.id)?{...e,parameters:typeof rotary!=='undefined'&&rotary?operationParameters(e):updateSetupParameters(operationParameters(e),setup),result:null,staleReason:'Recálculo pendente'}:e),entries,targets);
 // Reject unreviewed operations before invalidating any saved paths. Bind
 // every worker dispatch to its exact inputs, including the current rates.
 const plunges=new Map();
 try{
  for(const {id,parameters:p,toolNumber,needsAreaReview} of pending){
   if(!targetSet.has(id)||needsAreaReview||!calculationJobs.plungeReview(p))continue;
   plungeChoices.authorize(p,toolNumber,id);
   plunges.set(id,JSON.stringify([toolNumber,p]));
  }
 }catch(error){return projectMessage(error.message,'error');}
 if(typeof endViewDrag==='function')endViewDrag();
 leaveGeometrySelection();setZeroPicking(false);clearSimulation();version++;
 entries=pending;
 markProjectChanged();
 if(targetSet.has(editingId)||machiningPreviewInvalidated(readParameters(),entries,editingId))result=null;
 if(typeof rotary!=='undefined'&&rotary)rotaryUI.resetCheck();
  if(typeof cylTrace!=='undefined')cylTrace?.clear();
  const run={cancelled:false,reject:null,label:'',currentId:null,plunges};
  if(targets.length>1&&!(typeof rotary!=='undefined'&&rotary)&&!(typeof assembly!=='undefined'&&assembly))run.batch=calculationJobs.manualBatch();
  recalculationRun=run;const failures=[];
 recalculationProgress={state:'running',completed:0,total:targets.length,label:'Preparando',message:''};
 // The first row renders the running state before starting its worker.
 $('generate').disabled=true;$('cancel-calc').hidden=true;
 try{
  for(let i=0;i<targets.length;i++){
   if(run.cancelled||recalculationRun!==run)break;
   const entry=entries.find(e=>e.id===targets[i]);if(!entry)continue;
   run.currentId=entry.id;run.label='Recalculando '+(i+1)+'/'+targets.length+' · '+entry.name;
   recalculationProgress.label=entry.name;recalculationProgress.message='Preparando cálculo…';renderProgram();projectMessage(run.label,'busy',{fraction:i/targets.length});
   try{
    if(entry.needsAreaReview)throw Error('Revise e confirme a região na aba Geometria.');
    if(typeof assembly!=='undefined'&&assembly)checkAssemblyTargets(operationParameters(entry));
    const computed=await calculateProjectOperation(withPreviousPlanarHeight(structuredClone(operationParameters(entry)),entries,entry.id),run);
    if(run.cancelled||recalculationRun!==run)break;
    entries=entries.map(e=>e.id===entry.id?{...e,result:computed,needsAreaReview:false,staleReason:null}:e);
    if(editingId===entry.id)result=computed;
   }catch(error){run.batch?.clear();if(run.cancelled||recalculationRun!==run)break;failures.push(entry.name+': '+error.message);entries=entries.map(e=>e.id===entry.id?{...e,staleReason:error.message}:e);}
   // No yield occurs before the next running row or the final render.
   recalculationProgress.completed=i+1;run.currentId=null;
  }
 }finally{
  run.batch?.clear();
  if(recalculationRun===run){
   recalculationRun=null;$('generate').disabled=false;$('cancel-calc').hidden=true;
   recalculationProgress={...recalculationProgress,state:failures.length?'error':'done',message:failures.length?failures.join(' | '):'Percursos atualizados.'};
   renderProgram();draw();projectMessage(failures.length?'Recálculo incompleto. '+failures.join(' | '):targets.length+' operação(ões) recalculada(s). Confira a simulação antes de exportar.',failures.length?'error':'success');
  }
 }
}

function replaceProjectModel(m,name,source,handle,{isCurrent=()=>true}={}){
 if(typeof activeConfiguration==='function'&&activeConfiguration()?.externalOperation)throw Error('Plugins · 🔒');
 if(typeof rotary!=='undefined'&&rotary)throw Error(rotaryUI.tr('restricted'));
 // Compute replacements before mutating state. Face IDs and cavity chains are
 // retained only when their geometry can be confirmed on the replacement mesh.
 const rotated=rotateModel(m,appliedRotation),draft=captureProjectDraft();
 const remap=remapConfigurationRegions(model,originalModel,projectSource,rotated,m,source);
 const draftRegion=remap(draft.parameters);
 const updated=entries.map(e=>{const region=remap(operationParameters(e));return {...e,parameters:region.parameters,result:null,staleReason:'Modelo atualizado',needsAreaReview:!!e.needsAreaReview||region.needsAreaReview};});
 if(!isCurrent())throw Error('A solicitação expirou antes da atualização do modelo.');
 if(typeof shareModelRevision==='function')shareModelRevision(m,source,handle);
 invalidate();projectRestoring=true;
 try{entries=[];editingId=null;originalModel=m;model=rotated;projectSource=source;linkedSTLHandle=handle;selectedFaces.clear();cavitySelections=[];simulationOutlines=new WeakMap();setZeroPicking(false);applyParameterInputs(draftRegion.parameters);entries=updated;editingId=draft.editingId;editingDirty=draft.editingDirty;draftPending=!!draft.pending;recalculationProgress=null;draftNeedsAreaReview=draft.needsAreaReview||draftRegion.needsAreaReview;result=null;clearSimulation();$('operation-name').value=draft.name;$('tool-number').value=draft.toolNumber??'';updateModelLabels(name);updateMeshUI();updateToolUI();updateOriginPreview();updateLimitsPreview();updateFacePreview();updateAreaUI();renderProgram();draw();}
 finally{projectRestoring=false;markProjectChanged();}
 return updated.filter(e=>e.needsAreaReview).length+(draftNeedsAreaReview?1:0);
}
function currentModelName(){const label=$('filename');return label.dataset.sourceName??label.textContent;}
function setModelNameLabels(name){
 const label=$('filename');label.dataset.sourceName=name;
 const display=!projectSource&&['Superfície de exemplo','Bloco com faces planas','Oval com furo','Ilha 3D curva'].includes(name)?translateText(name):name;
 label.textContent=$('viewtitle').textContent=display;
}
function updateModelLabels(name){setModelNameLabels(name);$('dimensions').textContent=model.size.map(v=>v.toFixed(1)).join(' × ')+' mm';$('triangles').textContent=model.dxf?'Segmentos vetoriais: '+model.dxf.segments.length:model.triangles.length.toLocaleString(globalThis.document?.documentElement?.lang||'en')+' faces';updateRotationUI();camWorkspace?.sync();}
// A zero-angle view of a shared, immutable mesh can keep the source
// coordinates. A rotated view still gets its own normalized working mesh.
function configurationWorkingModel(data){
 const {originalModel:m,rotation}=data;
 if(!m.dxf&&Array.isArray(m.triangles)&&Object.isFrozen(m.triangles)&&Array.isArray(rotation)&&
    rotation.length===3&&rotation.every(a=>Number.isFinite(a)&&Math.abs(a)<=360000&&a%360===0)){
  return {triangles:m.triangles,size:m.size.slice(),orientation:[0,0,0],
   ...(m.cadFaceRanges?{cadFaceRanges:m.cadFaceRanges,cadTessellationToleranceMM:m.cadTessellationToleranceMM}:{})};
 }
 return rotateModel(m,rotation);
}
function applyProjectState(data,rotated=typeof configurationWorkingModel==='function'?configurationWorkingModel(data):rotateModel(data.originalModel,data.rotation)){
 if(typeof plungeChoices!=='undefined')plungeChoices=new PlungeChoices();
 const restoredFixtures=validateFixtures(data.fixtures??[]),machine=validateMachineProfile(data.machine??defaultMachineProfile()),post=getPostProcessor(data.postProcessor===undefined?'mach3':data.postProcessor);
 if(typeof releaseEditorView==='function')releaseEditorView();
 projectRestoring=true;
 try{
  selectedMachine=machine;
  rotaryStock=data.rotaryStock?{...data.rotaryStock}:null;
  if(typeof rotaryUI!=='undefined'&&rotaryUI){rotary=data.rotary?rotaryUI.create(data.rotary,data.originalModel,data.rotation,data.draft.parameters.rotaryAngle,machine):null;rotaryUI.bind(rotary);rotaryUI.language();}
  if(typeof assemblyUI!=='undefined'&&assemblyUI){
   assemblyLinks.reset();assemblyUI.reset();
   assembly=data.assembly?{...data.assembly,sources:data.assembly.sources.map((s,i)=>i?s:{...s,model:data.originalModel,source:data.source??null})}:null;
  }
  fixtureManager?.restore(restoredFixtures);setProjectPostProcessor(post.id,{dirty:false});machineLibraryUI?.resetToProject();invalidate({refresh:false});entries=[];editingId=null;editingDirty=false;originalModel=data.originalModel;model=typeof assembly!=='undefined'&&assembly?assemblyCamModel(assembly):rotated;appliedRotation=data.rotation.slice();rotationPending=false;projectSource=data.source??null;linkedSTLHandle=null;simulationOutlines=new WeakMap();selectedFaces.clear();cavitySelections=[];setZeroPicking(false);
  applyParameterInputs(data.draft.parameters);for(const [id,value] of Object.entries(data.setup))if($(id))$(id).value=value===null?'':String(value);
  if(typeof rotary!=='undefined'&&rotary)indexedFields(rotary.view);
  recalculationProgress=null;entries=data.operations.map(e=>({...structuredClone(e),parameters:typeof rotary!=='undefined'&&rotary?e.parameters:updateSetupParameters({...e.parameters,pathControl:'continuous',meshMode:'adaptive'},data.setup),result:null}));nextOperationId=Math.max(0,...entries.map(e=>e.id))+1;draftPending=!!data.draft.pending;editingId=data.draft.editingId;selectedOperationId=editingId;editingDirty=data.draft.editingDirty;draftNeedsAreaReview=!!data.draft.needsAreaReview;
  if(typeof assembly!=='undefined'&&assembly){
   if(!Array.isArray(data.draft.parameters.assemblyIds)){
    const old=assemblyMarginFields.map(k=>Number($(k).value)||0);
    assembly.margins=old;assemblySetupShift(old,1);revalidateAssemblyEntries(true);
   }else{
    assemblyMarginFields.forEach(k=>$(k).value='0');
    assemblyTargets.restore(data.draft.parameters.assemblyIds);
    if(typeof reviewAssemblyChamfer==='function'){
     for(const entry of entries)if(reviewAssemblyChamfer(entry.parameters))entry.needsAreaReview=true;
     if(reviewAssemblyChamfer(data.draft.parameters)){
      draftNeedsAreaReview=true;$('chamferPrepared').checked=false;
     }
    }
   }
  }
  rotationPending=!!data.draft.rotationPending;rotationIds.forEach((id,i)=>$(id).value=(data.draft.rotationInputs??data.rotation)[i]??'');$('operation-name').value=data.draft.name;$('tool-number').value=data.draft.toolNumber??'';$('project-name').value=data.name;
  const v={simulationMaterial:'default',...projectDefaultView,...data.view};
  if(v.simulationMaterial==='wood')v.simulationMaterial='walnut'; // Generic wood in earlier projects.
  yaw=v.yaw??-.65;pitch=v.pitch??.8;roll=v.roll??0;zoom=v.zoom??1;panX=v.panX??0;panY=v.panY??0;for(const [key,id] of Object.entries({simulationQuality:'sim-quality',simulationMaterial:'sim-material',simulationView:'sim-view',simulationSpeed:'sim-speed',lighting:'sim-lighting',lightAngle:'sim-light-angle',contrast:'sim-contrast'}))if(v[key]!==undefined)$(id).value=String(v[key]);$('showpath').checked=v.showPath??true;$('showlimits').checked=v.showLimits??true;$('sim-show-tool').checked=v.showTool??true;
  if(typeof camWorkspace!=='undefined')camWorkspace?.setWorkbench?.(data.workbench??'xyz');
  if(typeof cylTrace!=='undefined')cylTrace?.language();
  result=null;clearSimulation();updateModelLabels(data.modelName);updateMeshUI();updateToolUI();updateOriginPreview();updateLimitsPreview();updateFacePreview();updateAreaUI();
  document.querySelectorAll('[data-origin-point]').forEach(b=>{const selected=Number(b.dataset.originPoint)===Number($('originPoint').value);b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});
  $('sim-light-angle-value').textContent=$('sim-light-angle').value+'°';$('sim-contrast-value').textContent=$('sim-contrast').value+'%';renderProgram();draw();
 }finally{projectRestoring=false;projectDirty=false;}
 if(typeof assemblyUI!=='undefined'&&assemblyUI){assemblyUI.sync();assemblyLinks.sync();}
}
async function stlFingerprint(buffer){
 if(!globalThis.crypto?.subtle)return null;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');
}
function sameSTLGeometry(a,b){
 return !!a&&!!b&&a.size.every((v,i)=>v===b.size[i])&&a.triangles.length===b.triangles.length&&a.triangles.every((t,i)=>t.every((v,j)=>v===b.triangles[i][j]));
}
// Keep model in stock coordinates throughout machining. Only the placement
// panel uses the instanced renderer. Both views share the same transformations.
function arrangingAssembly(){
 if(!assembly)return false;
 const view=camWorkspace?.getViewState?.();
 return !!model.assemblyLimited||view?.panel==='setup'&&view.tab==='stock'&&!pickingZero;
}
function assemblyFailure(error){
 if(error==='Seleção de peças da montagem inválida.')return assemblyText('assembly.targets');
 if(error==='Montagem do projeto inválida.')return assemblyText('invalid');
 return typeof error==='string'&&error.startsWith('assembly.')?assemblyText(error):error;
}
function checkAssemblyTargets(p){
 if(model.assemblyLimited)throw Error(assemblyText('assembly.capacity'));
 const issues=model.assemblyIssues;
 if(!issues||issues.outside.length||issues.overlaps.length)throw Error(assemblyText('assembly.invalidLayout'));
 if(p.operation!=='face'&&(!p.assemblyIds?.length||p.assemblyIds.some(id=>!model.assemblyParts.some(part=>part.id===id))))throw Error(assemblyText('pickParts'));
 try{assemblyCAD(assembly,model).validate(p);}
 catch(error){throw Error(assemblyFailure(error.message));}
}

function assemblySetupShift(margins,sign){
 const [x,y,top]=margins,move=[x*sign,y*sign,-top*sign];
 // Existing clamps and a custom zero are coordinates, not margins.
 const fixtures=fixtureManager?.getFixtures()??[];
 if(fixtures.length)fixtureManager.restore(validateFixtures(fixtures.map(f=>({...f,x:f.x+move[0],y:f.y+move[1],z:f.z+move[2]}))));
 for(const [i,key] of ['originX','originY','originZValue'].entries()){
  const input=$(key);
  if(input.value!=='')input.value=String(Number(input.value)+move[i]);
 }
 assemblyMarginFields.forEach((k,i)=>$(k).value=String(sign===1?0:margins[i]));
}
// Validate persisted instance references once the oriented mesh is present.
// Never remap a stale edge to a nearby copy or to the currently active part.
function reviewAssemblyChamfer(p){
 if(p.operation!=='chamfer'||!p.profileLines?.length&&!p.chamferSides?.length)return false;
 try{
  const limits=resolveMachiningLimits(model.size,assemblyHeightParameters(model,p));
  const keys=assemblyChamferBindings(assembly,model,p,limits);
  return (p.chamferSides??[]).some(side=>!keys.has(side.id));
 }catch{return true;}
}
function revalidateAssemblyEntries(legacy=false,previous,previousModel,draft){
 const recover=p=>updateAssemblyParameters(p,assembly,{legacy,previous,previousModel,model});
 entries=entries.map(entry=>{
  const {param,review}=recover(operationParameters(entry));
  return {...entry,parameters:param,needsAreaReview:!!entry.needsAreaReview||review,result:null};
 });
 const {param,review}=recover(draft??readParameters());
 if(legacy&&operation!=='face')param.assemblyIds=[assembly.instances[0].id];
 const clear=review||legacy;
 if(clear){
  selectedFaces.clear();cavitySelections=[];cadSelectedIds=[];cadFaceLoops=[];cadPocketSelection=null;
  parallelCADSelection=null;cadProfileSelections=[];profileTabPoints=[];drillHoles=[];
  zRegion=null;zRegionFirst=null;zRegionPicking=false;
  $('areaMode').value=param.areaMode??'stock';
  if(review&&(draftPending||editingId!==null))draftNeedsAreaReview=true;
 }
 if(operation==='chamfer'){
  profileLines=structuredClone(param.profileLines??[]);
  cadProfileSelections=param.areaMode==='cad-profile'?selectedCADProfiles(param):[];
  selectedFaces=new Set(param.areaFaces??[]);
  cavitySelections=param.areaMode==='cavity'?selectedCavities(param):[];
  cadFaceLoops=[];
  $('areaMode').value=param.areaMode;
  chamferEditor.restore(param);
  $('chamferPrepared').checked=!review&&param.blankConfirmed===true;
 }
 assemblyTargets.restore(param.assemblyIds);
}
function updateAssemblyView(){
 if(!assembly)return;
 const stage=arrangingAssembly();
 document.body.classList.toggle('asm-arranging',stage);
 if(stage)assemblyUI.draw({yaw,pitch,roll,zoom,panX,panY});
}
function assemblyAvailable(){
 return !(typeof rotary!=='undefined'&&rotary)&&!!originalModel&&!originalModel.dxf&&operation!=='photo'&&!entries.some(e=>operationParameters(e).operation==='photo');
}
function assemblyPlaceholder(){
 return assembly?.instances.length===1&&!entries.length&&!assembly.sources[0].source&&assembly.sources[0].name==='Superfície de exemplo';
}
function assemblyBusy(){
 return assemblyUI?.isPacking?.()||projectRestoring||projectTabsBusy||projectIOBusy||!!worker||!!cavityWorker||!!recalculationRun||rotationPending||!!toolReachUI?.isBusy?.()||!!assemblyPointer||simActive||simulationPanelOpen;
}
function assemblyCanRemove(part){
 return !entries.length||part.sourceId!==assembly.sources[0].id||assembly.instances.some(i=>i!==part&&i.sourceId===part.sourceId);
}
function changeStockMode(fixed){
 if(typeof rotary!=='undefined'&&rotary)throw Error(rotaryUI.tr('single'));
 if(fixed===!!assembly)return;
 if(assemblyBusy()||assemblyLinks?.isBusy()||getDesktop()?.getSolidCraftController?.()?.isBusy?.())throw Error(assemblyText('wait'));
 const controller=getDesktop()?.getSolidCraftController?.();
 if(fixed){
  if(!assemblyAvailable())throw Error(assemblyText('assembly.unsupported'));
  const margin=['marginX','marginY','bottomMargin'].map(k=>Number($(k).value)),top=Number($('top').value);
  const size=model.size.map((n,i)=>n+(i===2?margin[i]+top:2*margin[i]));
  const binding=controller?.captureBinding?.();
  const next=createAssembly({model:originalModel,name:currentModelName(),source:projectSource,rotation:appliedRotation,size,position:margin});
  checkAssemblyBudget(next);
  setZeroPicking(false);leaveGeometrySelection();toolReachUI?.cancel?.();fixtureManager?.setActive(false);
  next.margins=[margin[0],margin[1],top,margin[2]];
  const composite=assemblyCamModel(next);
  assemblySetupShift(next.margins,1);
  assembly=next;model=composite;assemblyTargets.reset();revalidateAssemblyEntries(true);
  controller?.restoreBinding?.(null);
  assemblyLinks.restore(binding?[{sourceId:next.sources[0].id,binding}]:[]);
 }else{
  if(assembly.instances.length!==1)throw Error(assemblyText('oneOnly'));
  const angles=assembly.instances[0].rotation,bindings=assemblyLinks.capture();
  if(entries.length)throw Error(assemblyText('returnParts'));
  const single=rotateModel(originalModel,angles);
  leaveGeometrySelection();assemblySetupShift(assembly.margins??[0,0,0,0],-1);
  assemblyLinks.reset();assemblyUI.reset();assembly=null;
  model=single;appliedRotation=angles.slice();rotationIds.forEach((k,i)=>$(k).value=angles[i]);
  assemblyTargets.sync();controller?.restoreBinding?.(bindings[0]?.binding??null);
  selectedFaces.clear();cavitySelections=[];cadSelectedIds=[];cadFaceLoops=[];cadPocketSelection=null;
  parallelCADSelection=null;cadProfileSelections=[];zRegion=null;drillHoles=[];profileTabPoints=[];
  if(operation==='chamfer'){
   profileLines=[];chamferEditor.reset();$('chamferPrepared').checked=false;
   if(draftPending||editingId!==null)draftNeedsAreaReview=true;
  }
  $('areaMode').value=['profile2d','chamfer'].includes(operation)?'silhouette':'stock';
  updateModelLabels(currentModelName());
 }
 zoom=1;panX=panY=0;
 setupChanged();assemblyUI.sync();draw();
 if(fixed)status(assemblyText('stage'));
}
function commitAssembly(next,{selection=false}={}){
 if(typeof rotary!=='undefined'&&rotary)throw Error(rotaryUI.tr('single'));
 validateAssembly(next);
 if(next.sources!==assembly.sources)checkAssemblyBudget(next);
 const previous=assembly,previousModel=model;
 const root=next.sources[0],old=assembly.sources[0];
 if(root.id!==old.id&&entries.length)throw Error(assemblyText('cannotDelete'));
 const changed=assemblySceneChanged(assembly,next),composite=changed?assemblyCamModel(next):model;
 if(next.sources!==assembly.sources&&typeof stageConfigurationSources==='function')
  stageConfigurationSources(assembly.sources.map(before=>({before,after:next.sources.find(s=>s.id===before.id)})),next);
 if(root.model!==originalModel||root.source!==projectSource||root.id!==old.id){
  originalModel=root.model;projectSource=root.source;linkedSTLHandle=null;setModelNameLabels(root.name);
  if(root.id!==old.id||root.model!==old.model){
   appliedRotation=next.instances.find(item=>item.sourceId===root.id).rotation.slice();
   rotationIds.forEach((key,i)=>$(key).value=appliedRotation[i]);
  }
 }
 const before=changed&&operation==='chamfer'?readParameters():undefined;
 assembly=next;model=composite;
 if(changed){
  toolReachUI?.cancel?.();simulationOutlines=new WeakMap();
  revalidateAssemblyEntries(false,previous,previousModel,before);setupChanged();
 }
 if(!selection){assemblyLinks.sync();markProjectChanged();}
 assemblyUI.sync();assemblyTargets.sync();draw();
}
function addLayoutSource(item){
 const next=assemblyPlaceholder()
  ?{...createAssembly({...item,size:assembly.size}),margins:assembly.margins}
  :addAssemblyModel(assembly,item);
 commitAssembly(next);
 return next.instances.find(i=>i.id===next.selectedId).sourceId;
}
async function importLayoutFiles(files){
 const errors=[],session=projectSessionVersion;
 for(const file of files){
  if(!assembly||projectSessionVersion!==session)break;
  const result=await loadSTLFile(file,null,false,{append:true});
  if(result?.ok===false&&!result.cancelled)errors.push(file.name+' · '+translateText(result.message||assemblyText('failed')));
 }
 if(!errors.length&&assembly)status(assemblyText('stage'));
 return errors;
}
function setAssemblyLink(id,link){
 const item=assembly?.sources.find(s=>s.id===id);
 if(!item)return;
 const source={...item.source,solidcraftOrigin:true};
 if(link)source.solidcraft=structuredClone(link);else delete source.solidcraft;
 commitAssembly(replaceAssemblySource(assembly,id,{...item,source}));
}
function initAssembly(){
 assemblyLinks=createAssemblyLinks({
  getController:()=>getDesktop()?.getSolidCraftController?.(),getAssembly:()=>assembly,
  busy:()=>assemblyBusy()||!!startupUI?.isOpen(),
  applyModel:(assemblyTarget,output,options)=>applySolidCraftModel(output,{...options,assemblyTarget}),
  setLink:setAssemblyLink,onChange:()=>assemblyUI?.syncLinks()
 });
 assemblyUI=createAssemblyUI({
  get:()=>assembly,getFixtures:()=>fixtureManager?.getFixtures()??[],enabled:assemblyAvailable,canRemove:assemblyCanRemove,placeholder:assemblyPlaceholder,
  desktop:!!getDesktop(),transition:changeStockMode,commit:commitAssembly,files:importLayoutFiles,links:assemblyLinks,
  open:()=>camWorkspace.open('setup','stock'),busy:assemblyBusy,notify:msg=>status(msg,'error')
 });
 assemblyTargets=createAssemblyTargets({
  getAssembly:()=>assembly,getOperation:()=>operation,
  onChange:ids=>{
   const mode=$('areaMode').value;
   if(operation==='chamfer'){
    const selected=new Set(ids);
    $('chamferPrepared').checked=false;
    chamferEditor.keepParts(ids);
    profileLines=profileLines.filter(line=>selected.has(line.id.split(':')[0]));
    cadProfileSelections=cadProfileSelections.filter(profile=>selected.has(profile.matchKey.split(':')[0]));
    cadFaceLoops=[];
    if(mode==='faces'){
     const ranges=model.assemblyParts.filter(part=>selected.has(part.id));
     selectedFaces=new Set([...selectedFaces].filter(i=>ranges.some(part=>part.start<=i&&i<part.start+part.count)));
    }
    if(mode==='cavity'){
     // A cavity has no stored owner. Keep only unambiguous remaining targets.
     const parts=model.assemblyParts;
     cavitySelections=cavitySelections.filter(c=>{
      const owners=parts.filter(part=>c.loops.every(loop=>loop.every(q=>
       [0,1].every(k=>q[k]>=part.min[k]-.002&&q[k]<=part.max[k]+.002))));
      return owners.length===1&&selected.has(owners[0].id);
     });
    }
    if(mode==='faces'||mode==='cavity')updateChamferRegion();
    if(!ids.length)draftNeedsAreaReview=true;
    else if(!profileLines.length&&!cadProfileSelections.length&&['stock','silhouette'].includes(mode))
     draftNeedsAreaReview=false;
    invalidate();return;
   }
   selectedFaces.clear();cavitySelections=[];cadSelectedIds=[];cadFaceLoops=[];cadPocketSelection=null;
   parallelCADSelection=null;cadProfileSelections=[];profileTabPoints=[];drillHoles=[];
   zRegion=null;zRegionFirst=null;zRegionPicking=false;
   if(!['stock','silhouette'].includes(mode))$('areaMode').value=operation==='profile2d'?'silhouette':'stock';
   draftNeedsAreaReview=!ids.length;
   invalidate();
  },
  onPicking:active=>{
   if(active){setAreaPicking(false);pickingProfileTabs=false;setZeroPicking(false);clearSimulation();}
   draw();
  }
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&assemblyTargets.picking()){e.preventDefault();assemblyTargets.stop();}},true);
}

function replaceableRotaryExample(){
 return !!rotaryExample&&originalModel===rotaryExample&&(!projectFileHandle&&!projectAutosaveEnabled||typeof hasNamedConfigurations==='function'&&hasNamedConfigurations(activeProjectTab()?.configurationBook))&&!entries.length&&!draftPending&&!editingDirty&&!rotationPending;
}
function requestModelFile(){
 if(typeof rotary!=='undefined'&&rotary&&!replaceableRotaryExample())return status(rotaryUI.tr('restricted'),'error');
 if(typeof assembly!=='undefined'&&assembly)return assemblyUI.begin('add');
 if(!projectTabCanLeave()||projectTabsBusy)return;
 const input=document.createElement('input');input.type='file';input.accept=rotary?'.stl,.step,.stp,.obj,.iges,.igs':$('file').accept;
 return requestSTL(false,{input});
}
function imageToolChoices(saved=null){
 let tools=[];
 try{
  const records=readToolLibrary(appStorage());
  tools=records.filter(t=>t.tool==='vbit');
  if(!tools.length&&!saved)tools.push({...defaultToolForOperation(records,'trace'),name:'V de referência do Trace',authoredName:true});
 }catch{/* Relief and saved tool snapshots can still be opened. */}
 if(saved){
  const p=operationParameters(saved),tool={toolNumber:saved.toolNumber,name:'Ferramenta da operação',authoredName:true};
  for(const key of ['tool','diameter','vAngle','tipDiameter','flute','feed','plunge','rpm','flutes','reach','shankDiameter','libraryToolId'])tool[key]=p[key];
  tools.unshift(tool);
 }
 return tools;
}
function photoJob(choice,entry){
 const {tool,photo,depth}=choice,h=photo.widthMM*photo.crop.h/photo.crop.w;
 const stock=entry?model:photoBlock(photo.widthMM,h,choice.thickness??Math.max(3,Math.ceil(depth+1)));
 const p={...(entry?operationParameters(entry):projectDefaultParameters),...(entry?captureSharedSetup():{}),reach:null,shankDiameter:null,...tool,libraryToolId:tool.id??tool.libraryToolId??'',operation:'photo',photo,depth,areaMode:'stock',allowance:0,parallelMultiLayer:false,restMachining:false,smoothPath:false};
 delete p.id;delete p.toolNumber;delete p.name;
 return {model:stock,p,context:{machine:selectedMachine},fixtures:entry?fixtureManager.getFixtures():[]};
}
function imageMaterialContext(){
 return {appearance:stockAppearance(),woods:$('sim-material').querySelectorAll('option[data-wood]')};
}
function photoPreviewContext(entry){
 return {...imageMaterialContext(),
  photoJob:choice=>photoJob(choice,entry),createPhotoWorker:()=>new Worker('./worker.js',{type:'module'})};
}
function commitPhotoOperation(choice,entry=null){
 const {tool}=choice,{model:stock,p,context,fixtures}=photoJob(choice,entry);
 const computed=generate(stock,p,null,{...context,fixtures});
 const updated={id:entry?.id??nextOperationId,name:entry?.name??'Photo V-Carve',selected:entry?.selected!==false,toolNumber:tool.toolNumber,parameters:p,result:computed};
 const next=entry?entries.map(e=>e.id===entry.id?updated:e):[updated];
 checkOperationMetadata(next);
 if(!entry){setModel(stock,'Bloco Photo V-Carve');nextOperationId++;}
 if(choice.material)$('sim-material').value=choice.material;
 clearSimulation();entries=invalidateMachiningDependencies(next,entries,entry?[entry.id]:[]);editingId=null;editingDirty=false;result=null;
 selectedOperationId=updated.id;draftPending=false;markProjectChanged();$('showpath').checked=true;renderProgram();if(programReady())showProgram();draw();
 status('Photo V-Carve calculado. Confira os sulcos em Simular selecionadas.','success');
}
async function editPhotoOperation(entry){
 if(projectIOBusy||worker||cavityWorker||recalculationRun)return;
 projectIOBusy=true;const revision=projectRevision,tab=activeProjectTabId;
 try{
  const p=operationParameters(entry),choice=await importImageRelief(photoDecode(p.photo.original).buffer,null,document,{name:p.photo.name,edit:p,tools:imageToolChoices(entry),bounds:model.size,...photoPreviewContext(entry)});
  if(choice&&tab===activeProjectTabId&&revision===projectRevision)commitPhotoOperation(choice,entry);
 }catch(error){projectMessage(error.message,'error');}finally{projectIOBusy=false;renderProgram();}
}
async function editProjectVectorization(){
 if(!projectTabCanLeave()||projectTabsBusy||!originalModel.dxf||!projectSource?.vectorEditor)return;
 const before=projectSource,original=originalModel,generation=version,ticket=++projectIOVersion;
 const isCurrent=()=>ticket===projectIOVersion&&generation===version&&projectSource===before&&originalModel===original;
 projectIOBusy=true;updateProjectUI();
 try{
  const saved=before.vectorEditor,name=original.dxf.name;
  const edit=await importImageRelief(photoDecode(saved.original).buffer,saved,document,{name,vectorEdit:true,tools:imageToolChoices()});
  if(!edit)return;
  if(!isCurrent())throw Error('O projeto mudou durante a importação.');
  if(sameVectorSettings(saved,edit.vectorEditor)){
   projectMessage('Vetorização sem alterações. Os percursos foram mantidos.','success');
   return;
  }
  const source={name,vectorEditor:edit.vectorEditor};
  const review=replaceProjectModel(dxfStockModel(edit.drawing),name,source,null,{isCurrent});
  projectMessage(review?'Vetorização atualizada. Selecione novamente os perfis em Geometria e recalcule os percursos.':
   entries.length?'Vetorização atualizada. Recalcule as operações antes de simular ou exportar.':'Vetorização atualizada.','success');
 }catch(error){projectMessage('Não foi possível editar a vetorização. '+error.message,'error');}
 finally{projectIOBusy=false;renderProgram();updateProjectUI();}
}
async function editProjectRelief(){
 if(!projectTabCanLeave()||projectTabsBusy||!canEditRelief(originalModel,projectSource))return;
 const before=projectSource,original=originalModel,generation=version,ticket=++projectIOVersion;
 const isCurrent=()=>ticket===projectIOVersion&&generation===version&&projectSource===before&&originalModel===original;
 projectIOBusy=true;updateProjectUI();
 try{
  const resume=reopenRelief(original,before);
  const edit=await importImageRelief(resume.buffer,resume.record,document,{name:resume.record.name,resume,...imageMaterialContext()});
  if(!edit)return;
  if(!isCurrent())throw Error('O projeto mudou durante a importação.');
  if(edit.unchanged){
   // A material edit belongs to the view. Keep the mesh, paths and simulation.
   if(edit.material&&edit.material!==$('sim-material').value){
    $('sim-material').value=edit.material;
    $('sim-material').onchange();
   }
   projectMessage('Relevo sem alterações. Os percursos foram mantidos.','success');
   return;
  }
  const fingerprint=await stlFingerprint(edit.buffer);
  const source={key:crypto.randomUUID(),name:edit.name,size:edit.buffer.byteLength,lastModified:Date.now(),
   ...(fingerprint?{fingerprint}:{}),reliefEditor:edit.reliefEditor};
  if(!isCurrent())throw Error('O projeto mudou durante a importação.');
  const review=replaceProjectModel(edit.model,edit.name,source,null,{isCurrent});
  if(edit.material)$('sim-material').value=edit.material;
  projectMessage(review?'Relevo atualizado. Revise as seleções em Geometria e recalcule os percursos.':
   entries.length?'Relevo atualizado. Recalcule as operações antes de simular ou exportar.':'Relevo atualizado.','success');
 }catch(error){projectMessage('Não foi possível editar o relevo. '+error.message,'error');}
 finally{projectIOBusy=false;renderProgram();updateProjectUI();}
}
async function loadSTLFile(file,handle,updating,{append=false,cylindrical=false}={}){
 const bench=typeof camWorkspace!=='undefined'?camWorkspace?.currentWorkbench?.()??'xyz':'xyz';
 const sample=bench!=='xyz'&&replaceableRotaryExample();
 const indexed=typeof rotary!=='undefined'&&rotary;
 if(indexed&&(!sample||append||updating||!(/\.(stl|step|stp|obj|iges|igs)$/i.test(file.name)))){const message=rotaryUI.tr('restricted');status(message,'error');return {ok:false,message};}
 if(append&&(!assembly||updating))return {ok:false,message:assemblyText('invalid')};
 if(projectIOBusy)return;
 if(!append&&!updating&&/\.(dxf|svg)$/i.test(file.name))return importVectorFile(file);
 projectIOBusy=true;let ticket=++projectIOVersion,generation=version;updateProjectUI();
 let format;
 try{
  format=modelFileFormat(file.name);
  if(updating&&projectSource&&format!==(projectSource.format??'stl'))throw Error('Escolha um arquivo do mesmo formato do modelo vinculado.');
  if(file.size>MODEL_MAX_BYTES)throw Error('Arquivo maior que 25 MB.');
  const buffer=await file.arrayBuffer();
  let fingerprint=await stlFingerprint(buffer);
  const identical=updating&&fingerprint&&fingerprint===projectSource?.fingerprint;
  let m=originalModel,sourceFormat={},reliefMaterial;
  if(format==='stl'){
   let sourceUnit=updating?projectSource?.stlUnit??'mm':'mm';
   if(!identical){
    if(!updating&&typeof unitUI!=='undefined'&&unitUI){
     const raw=readSTLSource(buffer);
     sourceUnit=await unitUI.chooseSTL(raw.size,!sample&&!append&&projectTabHasWork(true));
     if(!sourceUnit)return {ok:false,cancelled:true};
     m=raw.asMillimeters(sourceUnit==='in'?MM_PER_INCH:1);
    }else m=sourceUnit==='in'?readSTLSource(buffer).asMillimeters(MM_PER_INCH):parseSTL(buffer);
   }
   if(sourceUnit==='in')sourceFormat={stlUnit:'in'};
  }else if(format==='image'){
   const allowPhoto=!cylindrical&&!append&&camWorkspace.currentWorkbench()==='xyz',allowVector=!cylindrical&&!append;
   const relief=await importImageRelief(buffer,updating?projectSource?.relief:null,document,{name:file.name,tools:imageToolChoices(),...photoPreviewContext(null),cylindrical,allowPhoto,allowVector,updating,newTab:!sample&&!append&&!updating&&projectTabHasWork(true)});
   if(!relief)return {ok:false,cancelled:true};
   // A sculpted surface has its own identity. Finish validating it before opening a project tab.
   if(relief.mode==='editor'){
    reliefMaterial=relief.material;
    file=new File([relief.buffer],relief.name,{type:'model/stl'});
    fingerprint=await stlFingerprint(relief.buffer);
    handle=null;
   }
   if(ticket!==projectIOVersion||generation!==version)throw Error('O projeto mudou durante a importação.');
   if(relief.mode==='vector'&&!allowVector||relief.mode==='photo'&&!allowPhoto)throw Error(assemblyText('assembly.unsupported'));
   if(!sample&&!append&&!updating&&projectTabHasWork(true)){
    projectIOBusy=false;
    if(!await newProjectTab({isCurrent:()=>ticket===projectIOVersion&&generation===version}))return {ok:false,cancelled:true};
    projectIOBusy=true;ticket=++projectIOVersion;generation=version;
   }
   if(bench==='continuous')camWorkspace.setWorkbench(bench);
   if(relief.mode==='vector'){projectIOBusy=false;commitVectorDrawing(relief.drawing,relief.vectorEditor);return {ok:true};}
   if(relief.mode==='photo'){commitPhotoOperation(relief);return {ok:true};}
   m=relief.model;
   sourceFormat=relief.mode==='editor'?{reliefEditor:relief.reliefEditor}:{format,relief:relief.settings};
  }else if(identical){
   sourceFormat={format,...(projectSource.step?{step:projectSource.step}:{}),...(projectSource.objUnit?{objUnit:projectSource.objUnit}:{})};
  }else if(format==='obj'){
   const triangles=readOBJ(new TextDecoder().decode(buffer));
   const unit=await chooseOBJUnit(triangles,{initial:updating?projectSource?.objUnit:''});
   if(!unit)return;
   m=convertOBJTriangles(triangles,unit).model;
   sourceFormat={format,objUnit:unit};
  }else{
   status('Convertendo CAD em malha local…');
   const converted=convertCADMesh(await importCADInWorker(buffer,format));
   m=converted.model;
   sourceFormat=format==='step'?{format,step:encodeSTEPSource(buffer,converted.translationMM)}:{format};
  }
  if(ticket!==projectIOVersion||generation!==version)throw Error('O projeto mudou durante a leitura. Selecione o arquivo novamente.');
  if(!sample&&!append&&!updating&&format!=='image'&&typeof projectTabHasWork==='function'&&projectTabHasWork(true)){
   projectIOBusy=false;
   if(!await newProjectTab({isCurrent:()=>ticket===projectIOVersion&&generation===version}))return {ok:false,cancelled:true};
   projectIOBusy=true;
  }
  // Replacing a link must not retarget older projects that share its source key.
  const sameLink=updating&&projectSource?.name===file.name&&handle===linkedSTLHandle;
  const source={key:sameLink&&projectSource?.key||crypto.randomUUID(),name:file.name,lastModified:file.lastModified,size:file.size,...(fingerprint?{fingerprint}:{}),...sourceFormat};
  if(append){addLayoutSource({model:m,name:file.name,source});return {ok:true};}
  if(updating&&(identical&&format!=='image'||!projectSource?.step&&!source.step&&sameSTLGeometry(originalModel,m)||
     projectSource?.step&&source.step&&sameSTEPGeometry(projectSource.step,source.step)&&originalModel.size.every((v,i)=>Math.abs(v-m.size[i])<1e-7))){
   if(typeof shareModelRevision==='function')shareModelRevision(originalModel,source,handle);
   const metadataChanged=!identical||format==='image'&&JSON.stringify(projectSource?.relief)!==JSON.stringify(source.relief)||projectSource?.name!==source.name||projectSource?.lastModified!==source.lastModified||projectSource?.key!==source.key||handle!==linkedSTLHandle;projectSource=source;linkedSTLHandle=handle;
   if(metadataChanged)markProjectChanged();if(handle)void rememberSTLHandle(source.key,handle);updateModelLabels(file.name);
   projectMessage(format==='stl'?'STL sem alterações na geometria. Os percursos e as seleções foram mantidos.':'Modelo sem alterações na geometria. Os percursos e as seleções foram mantidos.','success');return;
  }
  // Fit against the imported mesh before removing the sample. A failed
  // validation or a cancelled picker must leave the existing setup intact.
  const prepared=indexed?rotaryUI.create(rotaryUI.fit(m,indexed.config.shape),m,[0,0,0],0):null;
  if(bench==='continuous')camWorkspace.setWorkbench(bench);
  let review=0;if(updating)review=replaceProjectModel(m,file.name,source,handle);else{setModel(m,file.name);projectSource=source;linkedSTLHandle=handle;}
  if(reliefMaterial)$('sim-material').value=reliefMaterial;
  if(handle)void rememberSTLHandle(source.key,handle);
  if(format!=='stl')markProjectChanged();
  if(!updating&&bench!=='xyz'){
   if(prepared){prepared.fitOnOrientation=true;toggleIndexed(prepared);}
   else cylTrace.refresh();
   // A height map wraps directly around the cylinder. Only a solid can
   // be pre-aligned with the A axis before the stock is reviewed.
   camWorkspace.open('setup',format==='image'?'stock':'orientation',{force:true});
   return {ok:true};
  }
  camWorkspace.open(updating?'model':'setup',updating?undefined:'orientation');
  if(format!=='stl'){projectMessage(updating?'Modelo atualizado. Confira as seleções e recalcule os percursos.':'Modelo importado. Confira as dimensões e ajuste a orientação.','success');return;}
  projectMessage(updating?'STL atualizado. Todos os percursos precisam ser recalculados. '+(review?review+' seleção(ões) precisam de revisão na aba Geometria.':'As regiões reconhecidas foram mantidas. Confira o bloco e as alturas.'):'STL importado. Ajuste a orientação e salve o projeto para continuar depois.','success');
 }catch(error){projectMessage('Não foi possível '+(updating?'atualizar':'importar')+(format==='stl'?' o STL: ':' o modelo: ')+error.message,'error');return {ok:false,message:error.message};}
 finally{projectIOBusy=false;renderProgram();}
}
function requestSTLInput(event){
 // A direct click in the model panel must retain the same source handle as the
 // ribbon picker. Programmatic clicks are the ordinary-input fallback below.
 if(!event?.isTrusted||!canPickSTL())return;
 event.preventDefault();return requestSTL(false);
}
async function requestSTL(updating,{input=null,beforeImport}={}){
 if(typeof rotary!=='undefined'&&rotary&&(updating||!replaceableRotaryExample())){const message=rotaryUI.tr('restricted');status(message,'error');return {ok:false,message};}
 if(typeof assembly!=='undefined'&&assembly)return assemblyUI.begin('add');
 if(updating&&typeof originalModel!=='undefined'&&originalModel?.dxf){status('Este projeto contém um desenho vetorial.');return;}
 if(projectIOBusy||worker||cavityWorker||recalculationRun)return;
 if(updating&&projectSource?.reliefEditor)return editProjectRelief();
 if(updating&&(projectSource?.solidcraft||projectSource?.solidcraftOrigin===true)&&getDesktop()){
  const controller=getDesktop().getSolidCraftController();
  controller?.refreshContext?.();
  if(controller){if((!projectSource?.solidcraft||!controller.getState?.().link)&&controller.show)await controller.show();else await controller.updateNow();return;}
  projectMessage('Use Configurar modelo ou clique no modelo da árvore para reconectar o corpo no SolidCraft.');return;
 }
 const requestedVersion=version,requestedIO=projectIOVersion;
 const accept=async(file,handle)=>{
  if(!file)return {ok:false,cancelled:true};
  if(version!==requestedVersion||projectIOVersion!==requestedIO){
   const message='O projeto mudou enquanto o seletor estava aberto. Selecione o modelo novamente.';
   projectMessage(message,'error');return {ok:false,message};
  }
  beforeImport?.();return await loadSTLFile(file,handle,updating)??{ok:true};
 };
 const fallback=async()=>{
  if(!input){$(updating?'stl-update-file':'file').click();return;}
  const chosen=await pickLocalFileInput(input);return accept(chosen.file,chosen.handle);
 };
 try{
  if(updating){
   if(!linkedSTLHandle&&projectSource?.key){const remembered=await recallSTLHandle(projectSource.key);if(version!==requestedVersion||projectIOVersion!==requestedIO)return;linkedSTLHandle=remembered;}
   if(linkedSTLHandle){const handle=linkedSTLHandle;let file;try{file=await readLinkedSTL(handle);}catch(error){if(error.name==='AbortError')return;if(['NotAllowedError','SecurityError'].includes(error.name)){projectMessage('O STL continua vinculado, mas o navegador não autorizou a leitura. Permita o acesso ao arquivo e tente Atualizar modelo novamente.','error');return;}if(!['NotFoundError','NotSupportedError'].includes(error.name))throw error;projectMessage('O STL vinculado não foi encontrado ou não pode ser reaberto neste navegador. Localize esse arquivo para refazer o vínculo.');}if(file){await accept(file,handle);return;}}
  }
  if(canPickSTL()){try{const chosen=await showSTLPicker(globalThis,{allFormats:!updating||!!projectSource?.format});return await accept(chosen.file,chosen.handle);}catch(error){if(error.name==='AbortError')return {ok:false,cancelled:true};if(!['NotSupportedError','SecurityError','NotAllowedError'].includes(error.name))throw error;}}
  return await fallback();
 }catch(error){const message='Não foi possível ler o modelo: '+error.message;projectMessage(message,'error');return {ok:false,message};}
}
function markProjectChanged(){
 if(projectRestoring)return;projectDirty=true;projectRevision++;
 const book=typeof activeProjectTab==='function'&&activeProjectTab()?.configurationBook;
 if(book)invalidateStockSessions(book,entries);
 if(projectAutosaveEnabled)projectAutosave?.markDirty();
 if(typeof syncProjectTabs==='function')syncProjectTabs();
}
// These hooks are consumed only by the desktop bootstrap. A project carries the
// last mesh and a descriptive CAD identity, never local authentication or paths.
function solidCraftContext(){
 if(typeof assembly!=='undefined'&&assembly)return {key:'layout-'+projectSessionVersion,link:null,format:null,busy:true};
 if(solidCraftContextModel!==originalModel||solidCraftContextSession!==projectSessionVersion){solidCraftContextModel=originalModel;solidCraftContextSession=projectSessionVersion;solidCraftContextId++;}
 return {key:solidCraftContextId+':'+projectIOVersion+':'+(projectSource?.key??''),link:projectSource?.solidcraft??null,format:projectSource?.solidcraftOrigin?(projectSource.step?'step':'stl'):null,
  busy:projectIOBusy||projectRestoring||typeof projectTabsBusy!=='undefined'&&projectTabsBusy||!!worker||!!cavityWorker||!!recalculationRun||editingDirty||rotationPending||simActive||simulationPanelOpen||pickingArea||pickingZero||pickingProfileTabs||!!startupUI?.isOpen()};
}
function setSolidCraftLink(link){
 if(typeof assembly!=='undefined'&&assembly)return;
 if(!projectSource)return;
 const source={...projectSource};if(link||source.solidcraft)source.solidcraftOrigin=true;if(link)source.solidcraft=structuredClone(link);else delete source.solidcraft;
 if(JSON.stringify(source)!==JSON.stringify(projectSource)){
  if(typeof shareModelRevision==='function')shareModelRevision(originalModel,source,linkedSTLHandle);
  projectSource=source;markProjectChanged();updateProjectUI();
 }
}
async function applySolidCraftModel(exported,{isCurrent,link,exportMesh,assemblyTarget}){
 if(typeof rotary!=='undefined'&&rotary)throw Error(rotaryUI.tr('restricted'));
 const layout=assemblyTarget!==undefined;
 if(!isCurrent()||(layout?!assembly||assemblyBusy():solidCraftContext().busy))throw Error('Conclua a edição ou simulação antes de atualizar o modelo.');
 const generation=version,session=projectSessionVersion,ticket=projectIOVersion;
 const current=()=>isCurrent()&&generation===version&&session===projectSessionVersion&&ticket===projectIOVersion;
 projectIOBusy=true;updateProjectUI();
 try{
  const decode=output=>{
   if(typeof output.bytesBase64!=='string'||output.bytesBase64.length>Math.ceil(MODEL_MAX_BYTES/3)*4)throw Error('Modelo maior que 25 MB.');
   return Uint8Array.from(atob(output.bytesBase64),c=>c.charCodeAt(0)).buffer;
  };
  let buffer=decode(exported),fingerprint=await stlFingerprint(buffer),step, m;
  const target=layout?(assemblyTarget===null?linkedSolidCraftSource(assembly,link):assembly.sources.find(s=>s.id===assemblyTarget)):null;
  if(layout&&assemblyTarget!==null&&!target)throw Error(assemblyText('missing'));
  const previous=layout?target?.source:projectSource,previousModel=layout?target?.model:originalModel;
  const old=previous?.solidcraft,sameDocument=old?.documentKey&&link.documentKey?old.documentKey===link.documentKey:old?.documentId===link.documentId;
  const sameLink=sameDocument&&old?.bodyId===link.bodyId;
  if(target&&!sameLink)throw Error(assemblyText('missing'));
  if(exported.format==='step'){
   try{
    if(sameLink&&previous?.step&&fingerprint&&fingerprint===previous.fingerprint){m=previousModel;step=previous.step;}
    else{const mesh=convertCADMesh(await importCADInWorker(buffer,'step'));m=mesh.model;step=encodeSTEPSource(buffer,mesh.translationMM);}
   }catch(error){
    if(!exportMesh||!current())throw error;
    exported=await exportMesh();buffer=decode(exported);fingerprint=await stlFingerprint(buffer);
   }
  }
  if(!step)m=parseSTL(buffer);
  if(!current())throw Error('O projeto mudou durante a leitura do SolidCraft. Tente novamente.');
  const name=step?exported.name:stlExportFilename(exported.name||link.bodyName),source={key:sameLink?previous.key:crypto.randomUUID(),name,lastModified:0,size:buffer.byteLength,...(fingerprint?{fingerprint}:{}),solidcraftOrigin:true,solidcraft:structuredClone(link),...(step?{format:'step',step}:{})};
  // Preserve existing mesh indices and setups when the same CAD solid was
  // exported with a different header, labels or entity numbering.
  const unchanged=sameLink&&(step?sameSTEPGeometry(previous?.step,step)&&previousModel.size.every((value,i)=>Math.abs(value-m.size[i])<1e-7):!previous?.step&&sameSTLGeometry(previousModel,m));
  if(layout){
   const item={name,model:unchanged?previousModel:m,source};
   let sourceId=target?.id;
   if(target){
    let next=replaceAssemblySource(assembly,sourceId,item);
    if(assemblyTarget===null){
     const base=next.instances.find(i=>i.sourceId===sourceId);
     next=duplicateInstance(next,base.id);
    }
    commitAssembly(next);
   }else sourceId=addLayoutSource(item);
   return {sourceId,unchanged:!!unchanged,reviewCount:0,format:step?'step':'stl'};
  }
  let reviewCount=0;
  if(unchanged){
   if(typeof shareModelRevision==='function')shareModelRevision(originalModel,source,null);
   projectSource=source;linkedSTLHandle=null;markProjectChanged();updateModelLabels(name);
  }
  else if(previous||entries.length)reviewCount=replaceProjectModel(m,name,source,null,{isCurrent:current});
  else{setModel(m,name);projectSource=source;linkedSTLHandle=null;camWorkspace.open('setup','orientation');}
  const message=unchanged?'SolidCraft: geometria sem alterações. Percursos mantidos.':'SolidCraft: modelo atualizado. Recalcule os percursos.';
  projectMessage(message+(step?'':' Somente malha STL disponível.')+(reviewCount?' Revise as regiões sinalizadas na aba Geometria.':''),'success');
  return {unchanged,reviewCount,format:step?'step':'stl'};
 }finally{projectIOBusy=false;renderProgram();}
}
function projectSaveStatus(message,kind='info'){
 projectSaveMessage=message;const node=$('project-autosave-status');if(node){node.textContent=message;node.dataset.kind=kind;}
 if(typeof syncProjectTabs==='function')syncProjectTabs();
}
function projectDocumentName(){return projectFileHandle?.name||$('project-name').dataset.fileName||projectSuggestedFilename($('project-name').value.trim()||translateText('Projeto CAM'));}
function queueProjectWrite(task){const pending=projectWriteTail.catch(()=>{}).then(task);projectWriteTail=pending.catch(()=>{});return pending;}
function showProjectRecovery(record){
 projectRecovery=record;const button=$('project-recover'),label=$('project-recovery-status');if(button){button.hidden=false;button.disabled=projectIOBusy||!record;}
 if(label)label.textContent=record?'Recuperação disponível: “'+record.name+'” · '+new Date(record.savedAt).toLocaleString(globalThis.document?.documentElement?.lang||'en')+'.':getDesktop()?'Nenhuma recuperação neste computador.':'Nenhuma recuperação neste navegador.';
 if(typeof refreshProjectRecoveries==='function')void refreshProjectRecoveries();
}
async function persistProjectSnapshot(snapshot,{interactive=false,isCurrent=()=>true}={}){
 return queueProjectWrite(async()=>{
  if(!isCurrent())return null;
  let fileSaved=false,recoverySaved=false,fileError=null,recoveryError=null;
  if(snapshot.projectHandle)try{await writeProjectHandle(snapshot.projectHandle,snapshot.raw,{interactive});fileSaved=true;}catch(error){fileError=error;}
  // Writes from different sessions share this lane, so an old transaction can
  // never finish after (and overwrite) a newer recovery snapshot.
  const recovery={...snapshot,...(!fileSaved&&snapshot.projectHandle?snapshot.fallbackDocument:null),projectHandle:fileSaved?snapshot.projectHandle:(snapshot.fallbackProjectHandle??null)};
  // A failed Save As can carry the previous file only for this write.
  // Do not keep an extra project-sized JSON string in the recovery UI.
  delete recovery.fallbackDocument;
  if(isCurrent())try{await saveProjectRecovery(recovery);recoverySaved=true;}catch(error){recoveryError=error;}
  if(!fileSaved&&!recoverySaved)throw fileError||recoveryError||Error('O projeto mudou durante o salvamento.');
  if(isCurrent()&&recoverySaved)showProjectRecovery(recovery);
  return {fileSaved,recoverySaved,fileError,recoveryError};
 });
}
function projectSnapshot(handle=projectFileHandle,filename=handle?.name||projectDocumentName(),name){
 const state=captureProjectState(),previousName=projectDocumentName(),previousTitle=$('project-name').value.trim()||translateText('Projeto CAM');state.name=name??previousTitle;
 const raw=serializeProject(state);
 return {raw,name:filename,savedAt:Date.now(),...(typeof activeProjectTab==='function'&&activeProjectTab()?{slotId:activeProjectTab().recoverySlot}:{}),projectHandle:handle,fallbackProjectHandle:projectFileHandle,sourceHandle:linkedSTLHandle,
  fallbackDocument:filename!==previousName||name!==undefined?{raw:name===undefined?raw:serializeProject({...state,name:previousTitle}),name:previousName}:null};
}
function savedProjectMessage(outcome,automatic){
 const time=new Date().toLocaleTimeString(globalThis.document?.documentElement?.lang||'en');
 if(outcome.fileSaved)return (automatic?'Salvo automaticamente':'Projeto salvo')+' no arquivo · '+time+(outcome.recoveryError?' · cópia no navegador indisponível.':'');
 return 'Recuperação salva neste navegador · '+time+'. '+(outcome.fileError?'O arquivo não foi atualizado. Clique em Salvar projeto para tentar novamente.':'O arquivo baixado só é atualizado ao clicar em Salvar projeto.');
}
async function autosaveProject(token){
 if(!projectAutosaveEnabled||!token.isCurrent())return;
 const session=projectSessionVersion,revision=projectRevision,snapshot=projectSnapshot(),current=()=>token.isCurrent()&&session===projectSessionVersion;
 const outcome=await persistProjectSnapshot(snapshot,{isCurrent:current});if(!current()||!outcome)return;
 if(revision===projectRevision)projectDirty=false;
 projectSaveStatus(savedProjectMessage(outcome,true),outcome.fileError?'warning':'success');
}
function downloadProject(raw,name){const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function saveProjectFile({saveAs=false}={}){
 if(projectIOBusy)return {ok:false,message:'Aguarde a operação de arquivo em andamento.'};const session=projectSessionVersion;projectIOBusy=true;updateProjectUI();
 let suspended=false;
 try{
  // Invoke the picker directly from the click; no asynchronous work precedes it.
  let handle=projectFileHandle,filename=projectDocumentName(),name;const previousTitle=$('project-name').value;
  if((saveAs||!handle)&&canPickProjectSave())try{handle=await showProjectSavePicker(projectSuggestedFilename($('project-name').value.trim()||translateText('Projeto CAM')));}catch(error){if(!['NotSupportedError','SecurityError'].includes(error.name))throw error;handle=null;}
  else if(saveAs)handle=null;
  if(handle)filename=handle.name||filename;
  else if((saveAs||!$('project-name').dataset.fileName)&&typeof window.prompt==='function'){
   const entered=window.prompt('Nome do projeto',previousTitle.trim()||'Projeto CAM');if(entered===null)return {ok:false,cancelled:true};
   name=entered.trim()||previousTitle.trim()||translateText('Projeto CAM');filename=projectSuggestedFilename(name);
  }
  if(session!==projectSessionVersion)return {ok:false,message:'O projeto mudou durante o salvamento.'};
  if(handle&&typeof projectTabUI!=='undefined'&&projectTabUI){const other=await findProjectTabForHandle(handle,activeProjectTabId);if(other){projectMessage('Este arquivo já está aberto em outra aba. Salve com outro nome para manter os projetos independentes.','error');return {ok:false,message:'Arquivo aberto em outra aba.'};}if(session!==projectSessionVersion)return {ok:false,message:'O projeto mudou durante o salvamento.'};}
  projectAutosave?.reset();suspended=projectAutosaveEnabled;projectAutosaveEnabled=false;
  const revision=projectRevision,snapshot=projectSnapshot(handle,filename,name),current=()=>session===projectSessionVersion;
  projectSaveStatus('Salvando projeto…');
  if(!handle)downloadProject(snapshot.raw,snapshot.name);
  const outcome=await persistProjectSnapshot(snapshot,{interactive:true,isCurrent:current});if(!current()||!outcome)return {ok:false,message:'O projeto mudou durante o salvamento.'};
  // A failed Save As never replaces the previous file destination.
  if(outcome.fileSaved||!handle){projectFileHandle=handle;$('project-name').dataset.fileName=snapshot.name;if(name!==undefined&&$('project-name').value===previousTitle)$('project-name').value=name;camWorkspace.sync();}
  projectAutosaveEnabled=true;if(revision===projectRevision)projectDirty=false;else projectAutosave?.markDirty();
  projectSaveStatus(savedProjectMessage(outcome,false),outcome.fileError?'warning':'success');
  if(typeof assembly!=='undefined'&&assembly&&!outcome.fileError)projectMessage(assemblyText(outcome.fileSaved?'savedModels':'downloadedModels'),'success');
  else projectMessage(outcome.fileSaved?'Projeto salvo com o STL incorporado. O salvamento automático está ativo.':'A recuperação automática está ativa neste navegador. '+(outcome.fileError?outcome.fileError.message:'O download .ofcam com o STL incorporado foi solicitado; leve somente esse arquivo para outro PC.'),outcome.fileError?'error':'success');
  return {ok:!outcome.fileError,fileSaved:outcome.fileSaved,downloaded:!handle,message:outcome.fileError?.message};
 }catch(error){if(error.name!=='AbortError'){projectSaveStatus('Não salvo: '+error.message,'error');projectMessage('Não foi possível salvar o projeto: '+error.message,'error');}return {ok:false,cancelled:error.name==='AbortError',message:error.message};}
 finally{if(session===projectSessionVersion&&suspended&&!projectAutosaveEnabled){projectAutosaveEnabled=true;if(projectDirty)projectAutosave?.markDirty();}projectIOBusy=false;updateProjectUI();}
}
function resetProjectPersistence(handle=null){
 if(typeof camWorkspace!=='undefined')camWorkspace?.resetPluginView?.();
 projectSessionVersion++;projectRevision=0;projectFileHandle=handle;projectAutosaveEnabled=false;projectAutosave?.reset();
 delete $('project-name').dataset.fileName;
}
async function restoreProjectSTEPFaces(data,book){
 // Recover missing OCCT metadata once per source, including older layouts
 // whose first part is an STL. The importer compares every placed vertex.
 async function restore(model,source){
  const next=await restoreSTEPFaceRanges(model,source.step);
  if(next!==model){
   if(book)book.items=shareRecoveredCADFaces(book.items,book.activeId,source.key,next);
   else if(data.configurations)data.configurations=shareRecoveredCADFaces(data.configurations,data.activeConfigurationId,source.key,next);
  }
  return next;
 }
 if(data.source?.step&&!data.originalModel.cadFaceRanges){
  data.originalModel=await restore(data.originalModel,data.source);
  if(data.assembly)data.assembly.sources[0].model=data.originalModel;
 }
 for(const part of data.assembly?.sources.slice(1)??[]){
  if(part.source?.step&&!part.model.cadFaceRanges)part.model=await restore(part.model,part.source);
 }
}
async function openProjectFile(file,handle=null){
 if(!file)return {ok:false,cancelled:true};if(projectIOBusy)return {ok:false,message:'Aguarde a operação de arquivo em andamento.'};projectIOBusy=true;const ticket=++projectIOVersion,generation=version,revision=projectRevision;updateProjectUI();
 try{
  if(file.size>PROJECT_MAX_BYTES)throw Error('Projeto maior que 64 MB.');const data=parseProject(await file.text(),{lazyConfigurations:true});
  if(data.workbench==='continuous'||data.rotary||typeof hasCylinderTrace==='function'&&hasCylinderTrace(data)||typeof hasRotaryFinish==='function'&&hasRotaryFinish(data))await indexedModule();
  if(typeof restoreSTEPFaceRanges==='function'&&(data.source?.step||data.assembly))await restoreProjectSTEPFaces(data);
  const rotated=data.configurations?configurationWorkingModel(data):rotateModel(data.originalModel,data.rotation),writable=await projectWritePermission(handle),filename=file.name||handle?.name||data.name+'.ofcam';
  if(ticket!==projectIOVersion||generation!==version||revision!==projectRevision)throw Error('O projeto mudou durante a leitura. Abra o arquivo novamente.');
  if(typeof projectTabUI!=='undefined'&&projectTabUI){const opened=await openProjectInTab(data,rotated,{handle,filename,writable});if(opened.ok&&!opened.existing)projectMessage(data.assembly?assemblyText('stage'):'Projeto aberto em uma aba independente. Recalcule as operações para simular ou exportar.','success');return opened;}
  if(projectDirty&&!window.confirm('Abrir este projeto substituirá o trabalho atual. As alterações ainda não salvas serão perdidas. Continuar?'))return {ok:false,cancelled:true};
  if(typeof unitUI!=='undefined')unitUI?.restore(data.units);
  resetProjectPersistence(handle);applyProjectState(data,rotated);$('project-name').dataset.fileName=filename;projectAutosaveEnabled=true;camWorkspace.sync();
  projectSaveStatus(writable?'Projeto aberto. Salvamento automático no arquivo ativo.':handle?'Projeto aberto. Recuperação local automática ativa; sem permissão para atualizar o arquivo. Use Salvar projeto para autorizar.':'Projeto aberto. Recuperação local automática ativa; este navegador atualiza o arquivo somente ao usar Salvar projeto.',writable?'success':'warning');
  projectMessage(data.assembly?assemblyText('stage'):'Projeto aberto com o STL incorporado. Parâmetros e fresas restaurados, sem precisar do arquivo STL original. '+(data.faceTopMigration?'Os faceamentos antigos foram ajustados para passar somente no topo do bloco. ':'')+'Recalcule as operações para simular ou exportar. '+projectSaveMessage,'success');
  // Opening a project is entirely self-contained. Resolve the optional original
  // STL handle only on an explicit Atualizar STL request, never while opening.
  return {ok:true};
 }catch(error){projectMessage('Não foi possível abrir o projeto: '+error.message,'error');return {ok:false,message:'Não foi possível abrir o projeto: '+error.message};}
 finally{projectIOBusy=false;renderProgram();}
}
async function requestProjectOpen({input=null}={}){
 if(projectIOBusy)return {ok:false,message:'Aguarde a operação de arquivo em andamento.'};const session=projectSessionVersion,revision=projectRevision;
 const fallback=()=>{
  if(input)return pickLocalFileInput(input);
  $('project-file').click();return {pending:true};
 };
 try{
  let chosen;
  try{chosen=canPickProjectOpen()?await showProjectOpenPicker():await fallback();}
  catch(error){if(['NotSupportedError','SecurityError','NotAllowedError'].includes(error.name))chosen=await fallback();else throw error;}
  if(chosen?.pending)return {ok:false,pending:true};if(!chosen?.file)return {ok:false,cancelled:true};
  if(session!==projectSessionVersion||revision!==projectRevision){const message='O projeto mudou enquanto o seletor estava aberto. Abra o projeto novamente.';projectMessage(message,'error');return {ok:false,message};}
  return await openProjectFile(chosen.file,chosen.handle);
 }catch(error){if(error.name==='AbortError')return {ok:false,cancelled:true};const message='Não foi possível abrir o projeto: '+error.message;projectMessage(message,'error');return {ok:false,message};}
}
async function recoverProject(){
 if(projectIOBusy||!projectRecovery)return {ok:false,message:'Não há uma cópia local disponível para recuperar.'};const record=projectRecovery;
 try{
  const data=parseProject(record.raw,{lazyConfigurations:true});
  if(data.workbench==='continuous'||data.rotary||typeof hasCylinderTrace==='function'&&hasCylinderTrace(data)||typeof hasRotaryFinish==='function'&&hasRotaryFinish(data)){const rev=projectRevision,id=activeProjectTabId;await indexedModule();if(rev!==projectRevision||id!==activeProjectTabId)return {ok:false};}
  if(typeof restoreSTEPFaceRanges==='function'&&(data.source?.step||data.assembly)){
   const session=projectSessionVersion,revision=projectRevision,generation=version;
   await restoreProjectSTEPFaces(data);
   if(session!==projectSessionVersion||revision!==projectRevision||generation!==version||projectIOBusy)
    throw Error('O projeto mudou durante a leitura. Abra o arquivo novamente.');
  }
  const rotated=data.configurations?configurationWorkingModel(data):rotateModel(data.originalModel,data.rotation);
  if(typeof projectTabUI!=='undefined'&&projectTabUI){const recovered=await openProjectInTab(data,rotated,{handle:record.projectHandle,filename:record.projectHandle?.name||record.name||projectSuggestedFilename(data.name),recovery:record});if(recovered.ok&&!recovered.existing)projectMessage(data.assembly?assemblyText('stage'):'Backup recuperado em uma aba independente. Recalcule os percursos.','success');return recovered;}
  if(projectDirty&&!window.confirm('Recuperar o backup substituirá o trabalho atual. Continuar?'))return {ok:false,cancelled:true};
  const filename=record.projectHandle?.name||record.name||projectSuggestedFilename(data.name);
  if(typeof unitUI!=='undefined')unitUI?.restore(data.units);
  projectIOVersion++;resetProjectPersistence(record.projectHandle);applyProjectState(data,rotated);$('project-name').dataset.fileName=filename;linkedSTLHandle=record.sourceHandle;
  projectAutosaveEnabled=true;camWorkspace.open('project');projectSaveStatus('Projeto recuperado. Proteção automática ativa.');
  projectMessage(data.assembly?assemblyText('stage'):'Backup recuperado com modelo, operações e rascunho. Recalcule os percursos.','success');
  return {ok:true};
 }catch(error){projectMessage('Não foi possível recuperar o projeto: '+error.message,'error');return {ok:false,message:error.message};}
}
function initProjectControls(){
 for(const id of ['optimizeAdaptiveLinks','contourMultiLayer','contourOrder','contourDepthMode','contourDepth'])$(id)?.addEventListener('input',()=>invalidate());
 if(typeof initDrillingControls==='function')initDrillingControls();
 if(typeof initTappingUI==='function')initTappingUI({active:()=>operation==='tap',invalidate,useLinuxCNC:()=>{
  setProjectPostProcessor('linuxcnc');renderProgram();
 }});
 const dxfPicker=$('pick-dxf-profile');
 if(dxfPicker)dxfPicker.onclick=()=>setAreaPicking(!pickingArea,'dxf-profile');
 projectDefaultParameters=captureProjectParameters();projectDefaultView=captureProjectState().view;
 const cancel=document.createElement('button');cancel.id='project-cancel';cancel.type='button';cancel.textContent='Cancelar recálculo';cancel.hidden=true;$('program-recalculate').after(cancel);cancel.onclick=()=>{if(recalculationRun?.cancel)return cancelProgramRecalculation();cancelProgramRecalculation();$('generate').disabled=false;$('cancel-calc').hidden=true;renderProgram();draw();projectMessage('Recálculo cancelado. Os percursos concluídos foram mantidos; os demais continuam pendentes.');};
 const review=document.createElement('button');review.id='project-area-confirm';review.type='button';review.textContent='Confirmar região revisada';review.hidden=true;$('area-fields').append(review);
 review.onclick=()=>{const reviewLeads=typeof leadUI!=='undefined'&&leadUI?.reviewMessage?.();if(reviewLeads){status(reviewLeads,'error');return;}const p=readParameters();if((['drill','thread','bore','screwSeat','tap'].includes(p.operation)&&!p.drillHoles.length)||(p.operation==='profile2d'&&p.profileTabs&&p.profileTabPosition==='manual'&&!p.profileTabPoints.length)||(p.areaMode==='faces'&&!(p.cadFaces??p.cadParallelFaces??p.areaFaces).length)||(p.areaMode==='cavity'&&!selectedCavities(p).length)||(p.areaMode==='cad-pocket'&&!p.cadPocket)||(p.areaMode==='dxf-profile'&&!p.dxfProfileIds?.length)||(p.areaMode==='cad-profile'&&!selectedCADProfiles(p).length)){status(p.operation==='profile2d'&&p.profileTabs&&p.profileTabPosition==='manual'&&!p.profileTabPoints.length?'Selecione as guias manuais antes de confirmar.':'Selecione a região desejada antes de confirmar.','error');return;}draftNeedsAreaReview=false;invalidate();status('Região confirmada. Calcule e atualize a operação.','success');};
 $('project-save').onclick=()=>saveProjectFile();$('project-save-as').onclick=()=>saveProjectFile({saveAs:true});
 $('project-open').onclick=()=>requestProjectOpen();$('project-recover').onclick=()=>recoverProject();
 $('project-file').onchange=async event=>{const file=event.target.files[0];event.target.value='';if(file)await openProjectFile(file);};
 $('stl-refresh').onclick=()=>requestSTL(true);$('stl-update-file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(file)await loadSTLFile(file,null,true);};$('program-recalculate').onclick=()=>recalculateProgram();
 $('project-name').addEventListener('input',()=>markProjectChanged());
 document.addEventListener('input',e=>{if(['operation-name','tool-number','showpath','showlimits'].includes(e.target.id)||e.target.id.startsWith('sim-'))markProjectChanged();});
 document.addEventListener('click',e=>{if(['iso','topview','sideview','fit','sim-inspect'].includes(e.target.closest('button')?.id))markCameraChanged();});
 canvas.addEventListener('wheel',markCameraChanged,{passive:true});canvas.addEventListener('pointermove',()=>{if(drag?.moved)markCameraChanged();});
 if(!getDesktop())window.addEventListener('beforeunload',event=>{if(typeof anyProjectTabUnsaved==='function'?anyProjectTabUnsaved():projectDirty){event.preventDefault();event.returnValue='';}});
 getDesktop()?.setCloseHandler(async()=>{if(projectIOBusy||typeof projectTabsBusy!=='undefined'&&projectTabsBusy)return false;if(projectAutosaveEnabled)await projectAutosave.flush();return !(typeof anyProjectTabUnsaved==='function'?anyProjectTabUnsaved():projectDirty||editingDirty)&&!presetLibraryUI?.hasUnsavedChanges()&&!toolLibrary.hasUnsavedChanges();});
 getDesktop()?.setSolidCraftHandlers({onInstalled:()=>assemblyLinks?.sync(),getContext:solidCraftContext,applyModel:applySolidCraftModel,setLink:setSolidCraftLink,openModelOptions:()=>camWorkspace.showSolidCraftOptions()});
 getDesktop()?.setUpdateHandler(async()=>{
  if(typeof projectTabs!=='undefined'&&projectTabs.some(tab=>tab.id!==activeProjectTabId&&tab.dirty))return {ok:false,message:'Salve ou feche as alterações das outras abas antes de atualizar o aplicativo.'};
  if(projectIOBusy||worker||cavityWorker||recalculationRun||rotationPending||startupUI?.isBusy())return {ok:false,message:'Conclua a tarefa atual antes de atualizar o aplicativo.'};
  if(editingDirty||draftPending||presetLibraryUI?.hasUnsavedChanges()||toolLibrary.hasUnsavedChanges()||settingsBackupUI.hasPendingImport())return {ok:false,message:'Salve ou descarte as edições pendentes antes de atualizar o aplicativo.'};
  if(projectAutosaveEnabled)await projectAutosave.flush();
  if(projectDirty){const saved=await saveProjectFile();if(!saved.ok)return {ok:false,message:'Salve o projeto antes de atualizar o aplicativo.'};}
  return {ok:!projectDirty};
 });
 window.addEventListener('desktop-storage-error',event=>{status('Não foi possível salvar os dados do aplicativo: '+event.detail.message,'error');});
 projectAutosave=createProjectAutosave({save:autosaveProject,onState:state=>{
  if(!projectAutosaveEnabled)return;
  if(state.state==='pending')projectSaveStatus('Alterações pendentes · salvamento automático em instantes.');
  else if(state.state==='saving')projectSaveStatus('Salvando automaticamente…');
  else if(state.state==='error')projectSaveStatus('Não salvo automaticamente: '+state.error.message,'error');
 }});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&projectAutosaveEnabled)void projectAutosave.flush().catch(()=>{});});
 const recoverySession=projectSessionVersion;void readProjectRecovery().then(record=>{if(projectSessionVersion===recoverySession&&!projectAutosaveEnabled){showProjectRecovery(record);if(typeof startupUI!=='undefined')startupUI?.setRecovery(record);if(record)projectSaveStatus('Há um backup disponível em Configurações → Recuperar cópia local.');}}).catch(error=>{if(typeof startupUI!=='undefined')startupUI?.setRecovery(null,{error});});
 projectDirty=false;projectRevision=0;projectSaveStatus(projectSaveMessage);updateProjectUI();
}
