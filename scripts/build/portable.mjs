import {runtimeSource,runtimeBytes} from './sources.mjs';
import {MODEL_MAX_TRIANGLES} from '../../src/importers/model-limits.js';
import {createPortableCADPayload} from './build-cad.mjs';
import {ROTARY_ASSETS} from '../../src/cam/rotary/rotary-loader.js';
import {minify} from './minify.mjs';
import {separateLanguages} from './languages.mjs';
import {createHash} from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';
const appVersion=JSON.parse(fs.readFileSync('package.json','utf8')).version;
if(!/^\d+\.\d+\.\d+$/.test(appVersion))throw Error('Versão inválida.');
const out=process.argv[2];if(!out)throw Error('Passe o diretório de saída');fs.mkdirSync(out,{recursive:true});
// The web page is downloaded on every release. The other editions stay readable.
const compact=process.argv.includes('--minify')?minify:source=>source;
// The MCP settings panel is loaded by desktop-bootstrap only.
const desktopOnly=new Set([
 'ai-chat-menu.js','ai-agents.js','ai-labels.js','ai-settings.js','ai-settings.css','mcp-geometry.js',
 'agent-chat.js',
 'agent-chat-undo.js',
 'agent-chat-command.js',
 'agent-chat-models.js',
 'agent-chat-values.js',
 'agent-chat-session.js',
 'agent-chat-messages.js',
 'agent-chat.css',
 'mcp-desktop.js',
 'mcp-workholding.js',
 'mcp-clients.js',
]);
// New feature modules retain their private scope in the standalone bundle.
// Keeping helpers such as `words`, `text` and `epsilon` inside an IIFE avoids
// changing runtime semantics when their imports are flattened below.
function scopedModule(name,replacements=[]){
 if(desktopOnly.has(name))throw Error('Módulo exclusivo do desktop: '+name);
 const source=runtimeSource(name),names=[...source.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|class)\s+([A-Za-z_$][\w$]*)/gm)].map(match=>match[1]);
 if(!names.length)throw Error('Módulo portátil sem exports: '+name);
 let body=source.replace(/^import[^\n]*\n/gm,'').replace(/^export\s+/gm,'');
 for(const [from,to] of replacements)body=body.replaceAll(from,to);
 return 'const {'+names.join(',')+'}=(()=>{\n'+body+'\nreturn {'+names.join(',')+'};\n})();';
}
const machineToolModule=scopedModule('machine-tool.js');
const fixturesModule=scopedModule('collision-inspection.js')+'\n'+scopedModule('fixtures.js');
const fixtureObstaclesModule=scopedModule('fixture-obstacles.js');
const fixturePathsModule=scopedModule('fixture-paths.js');
const fixturesViewModule=scopedModule('fixtures-view.js');
const fixturesUIModule=scopedModule('device-geometry.js')+'\n'+scopedModule('device-ui.js')+'\n'+scopedModule('fixtures-ui.js');
const fixtureManagerModule=scopedModule('fixture-manager.js',[["new Worker('./fixtures-worker.js',{type:'module'})",'new Worker(fixturesWorkerURL)']]);
const desktop=scopedModule('browser-language.js')+'\n'+scopedModule('storage-persistence.js')+'\n'+scopedModule('recovery-index.js')+'\n'+runtimeSource('desktop.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export async function','async function').replaceAll('export function','function');
const machineProfile=runtimeSource('machine-profile.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const machineMotion=runtimeSource('machine-motion.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function*','function*').replaceAll('export function','function').replaceAll('export const','const');
const machineLibrary=['machine-library.js','machine-library-ui.js'].map(name=>runtimeSource(name).replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const stock=runtimeSource('stock.js').replaceAll('export function','function');
const cutter=scopedModule('tap-tool.js')+'\n'+scopedModule('chamfer-tool.js')+'\n'+scopedModule('thread-mill.js')+'\n'+scopedModule('form-profile.js')+'\n'+runtimeSource('cutter.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const curvedFaces=runtimeSource('curved-faces.js').replaceAll('export function','function');
const area=runtimeSource('area.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const pocketWallModule=scopedModule('pocket-walls.js');
const contours=scopedModule('vector-pockets.js')+'\n'+scopedModule('boundary-distance.js')+'\n'+scopedModule('face-side-entry.js')+'\n'+scopedModule('future-drill-caps.js')+'\n'+scopedModule('open-ends.js')+'\n'+pocketWallModule+'\n'+runtimeSource('contours-2d.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const planarWallModule=runtimeSource('planar-wall-clearance.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const profile2d=scopedModule('profile-entry.js')+'\n'+runtimeSource('profile-2d.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const adaptiveLinks=runtimeSource('adaptive-links.js').replaceAll('export function','function');
const adaptiveCorners=runtimeSource('adaptive-corners.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const adaptiveOrder=runtimeSource('adaptive-order.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const arcMotion=scopedModule('helix.js')+'\n'+scopedModule('arc-motion.js');
const adaptiveFronts=runtimeSource('adaptive-fronts.js').replaceAll('export function','function');
const adaptiveGeometry=scopedModule('adaptive-geometry.js');
const adaptiveRefinement=runtimeSource('adaptive-contour-refinement.js').replaceAll('export function','function');
const cavity=runtimeSource('cavity.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const selectionGeometry=runtimeSource('selection-geometry.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const surfaceResolution=runtimeSource('surface-resolution.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const surfaceArcs=runtimeSource('surface-arcs.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const pathCompaction=runtimeSource('path-compaction.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const pathSmoothing=runtimeSource('path-smoothing.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const parallelOrder=runtimeSource('parallel-order.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const parallelFrameModule=runtimeSource('parallel-frame.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const parallelLoops=runtimeSource('parallel-loops.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const localLinks=scopedModule('contour-transfer-proof.js')+'\n'+runtimeSource('local-links.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const faceResolution=runtimeSource('face-resolution.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const adaptive3d=['adaptive-pocket-order.js','adaptive-3d-motion.js','adaptive-trochoidal.js','adaptive-slot-turns.js','adaptive-open-slot.js','adaptive-open-coverage.js','adaptive-3d-spiral.js','adaptive-hybrid-links.js','adaptive-3d-load.js','adaptive-hybrid.js','adaptive-leads.js','spatial-leads.js','adaptive-helix-picks.js','adaptive-wall-finish.js','adaptive-2d-roughing.js'].map(name=>scopedModule(name)).join('\n')+'\n'+runtimeSource('adaptive-3d.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const simulation=runtimeSource('simulation.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export class','class');
const program=runtimeSource('program.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const restStockModule=runtimeSource('rest-stock.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const toolReachAnalysis=runtimeSource('tool-reach-analysis.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const toolReachUI=runtimeSource('tool-reach-ui.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const').replaceAll("new Worker('./worker.js',{type:'module'})",'new Worker(workerURL)');
const ncModules=['nc-language.js','nc-program-messages.js','nc-controller-messages.js','nc-header-messages.js','estlcam-options.js'].map(name=>scopedModule(name)).join('\n');
const customCore=['retract-text.js','safe-retract.js','cps-profile.js','cps-positioning.js','cps-geometry.js','cps-verify.js','custom-profiles.js','custom-motion.js','custom-program.js'].map(name=>scopedModule(name)).join('\n');
const postProcessorsModule=customCore+'\n'+ncModules+'\n'+runtimeSource('post-processors.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const postProcessorUI=['custom-editor-i18n.js','cps-editor.js','custom-editor.js','custom-ui.js','retract-ui.js','nc-archive.js','tool-files.js'].map(name=>scopedModule(name)).join('\n')+'\n'+runtimeSource('post-processor-ui.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const modelDimensions=scopedModule('model-dimensions.js')+'\n'+scopedModule('model-limits.js');
const dxfModule=scopedModule('dxf-curves.js')+'\n'+scopedModule('dxf.js');
const drillingModule=['drill-profile.js','drill-dwell.js','masso-cycles.js','drilling.js','tapping.js','thread-standards.js','hole-milling.js','screw-standards.js','screw-seat.js','edge-chains.js','chamfer-geometry.js','chamfer.js'].map(name=>scopedModule(name,[['{drillPointLength,validateDrillGeometry};','']])).join('\n');
const camCoreModules=scopedModule('cam-bytes.js')+'\n'+scopedModule('cam-kernel.js')+'\n'+scopedModule('assembly-kernel.js')+'\n'+scopedModule('nc-kernel.js')+'\n'+scopedModule('timing-kernel.js')+'\n'+scopedModule('vcarve-kernel.js')+'\n'+scopedModule('image-kernel.js')+'\n'+scopedModule('simulation-kernel.js')+'\n'+scopedModule('fixture-kernel.js')+'\n'+scopedModule('link-kernel.js')+'\n'+scopedModule('rest-kernel.js')+'\n'+scopedModule('conventional-kernel.js')+'\n'+scopedModule('pocket-kernel.js')+'\n'+scopedModule('z-contour-kernel.js')+'\n'+scopedModule('parallel-kernel.js')+'\n'+scopedModule('reach-kernel.js')+'\n'+scopedModule('planar-kernel.js')+'\n'+scopedModule('parallel-grid.js');
const engine=scopedModule('stl-import.js')+'\n'+camCoreModules+'\n'+scopedModule('scallop-refinement.js')+'\n'+scopedModule('scallop.js')+'\n'+scopedModule('z-contour.js')+'\n'+scopedModule('vector-vcarve.js')+'\n'+scopedModule('photo-mask.js')+'\n'+scopedModule('photo-finish.js')+'\n'+scopedModule('photo-vcarve.js')+'\n'+scopedModule('adaptive-2d-domains.js')+'\n'+scopedModule('adaptive-2d-entry.js')+'\n'+scopedModule('adaptive-2d-floor.js')+'\n'+scopedModule('adaptive-2d-corner-repair.js')+'\n'+scopedModule('adaptive-2d-wave.js')+'\n'+scopedModule('adaptive-2d-front.js')+'\n'+scopedModule('adaptive-2d-open.js')+'\n'+scopedModule('adaptive-2d.js')+'\n'+scopedModule('adaptive-2d-links.js')+'\n'+scopedModule('cad-surface-contact.js')+'\n'+drillingModule+'\n'+scopedModule('options.js')+'\n'+scopedModule('selection.js')+'\n'+scopedModule('lateral.js')+'\n'+scopedModule('lead-motion.js')+'\n'+scopedModule('finishing-leads.js')+'\n'+scopedModule('finishing-links.js')+'\n'+scopedModule('pocket-leads.js')+'\n'+scopedModule('slot-tools.js')+'\n'+scopedModule('dovetail-male.js')+'\n'+scopedModule('profile-lines.js')+'\n'+scopedModule('dovetail-trace.js')+'\n'+scopedModule('form-lateral.js')+'\n'+scopedModule('form-prerough.js')+'\n'+scopedModule('form-program.js')+'\n'+modelDimensions+'\n'+dxfModule+'\n'+machineToolModule+'\n'+fixturesModule+'\n'+fixtureObstaclesModule+'\n'+fixturePathsModule+'\n'+toolReachAnalysis+'\n'+restStockModule+'\n'+planarWallModule+'\n'+parallelFrameModule+'\n'+parallelLoops+'\n'+arcMotion+'\n'+cavity+'\n'+surfaceArcs+'\n'+parallelOrder+'\n'+surfaceResolution+'\n'+selectionGeometry+'\n'+faceResolution+'\n'+adaptiveGeometry+'\n'+adaptiveRefinement+'\n'+adaptiveFronts+'\n'+adaptiveLinks+'\n'+adaptiveOrder+'\n'+contours+'\n'+profile2d+'\n'+stock+'\n'+adaptive3d+'\n'+cutter+'\n'+pathCompaction+'\n'+pathSmoothing+'\n'+localLinks+'\n'+area+'\n'+scopedModule('assembly-clearance.js')+'\n'+scopedModule('assembly-machining.js')+'\n'+runtimeSource('engine.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const workerCore=postProcessorsModule+'\n'+machineProfile+'\n'+machineMotion+'\n'+program+'\n'+simulation+'\n'+adaptiveCorners+'\n'+engine;
const previewModules=scopedModule('path-display.js')+'\n'+scopedModule('path-preview.js');
const monitorModules=['simulation-stock-clearance.js','simulation-safety.js','stock-frames.js']
 .map(name=>scopedModule(name)).join('\n');
const workerSuffix=previewModules+'\n'+monitorModules+'\n'+runtimeSource('worker.js').replace(/^import[^\n]*\n/gm,'');
const fixturesSuffix=runtimeSource('fixtures-worker.js').replace(/^import[^\n]*\n/gm,'');
// The page and its workers run the same core. Keep one copy in its own script
// and let the workers read it. Each URL still starts a separate worker with
// its own message handler, Wasm memory and cancellation lifecycle.
const workerURLs=`const workerCore=new Blob([document.getElementById("cam-core").textContent]);
const workerURL=URL.createObjectURL(new Blob([workerCore,${JSON.stringify('\n'+compact(workerSuffix))}],{type:"text/javascript"}));
const fixturesWorkerURL=URL.createObjectURL(new Blob([workerCore,${JSON.stringify('\n'+compact(fixturesSuffix))}],{type:"text/javascript"}));`;
let app=runtimeSource('app.js').replace(/^import[^\n]*\n/gm,'').replaceAll("new Worker('./worker.js',{type:'module'})",'new Worker(workerURL)');
// Keep the optional implementation out of both the web entry and workerCore.
// For file://, inert JSON can be decoded into local module URLs on demand.
const rotaryFiles=Object.fromEntries(ROTARY_ASSETS.map(name=>[name,runtimeSource(name)]));
// Rotary files run as independent blob modules in the portable HTML. A
// relative import cannot resolve against a blob URL. Bundle the drill
// profile in this lazy module for both portable and split Pages builds.
rotaryFiles['rotary-collisions.js']=rotaryFiles['rotary-collisions.js'].replace(
 /^import \{drillCuttingProfile\} from ['"]\.\/drill-profile\.js['"];?/m,()=>scopedModule('drill-profile.js'));
const rotaryJSON=JSON.stringify(rotaryFiles).replaceAll('<','\\u003c');
const rotaryRevision=createHash('sha256').update(rotaryJSON).digest('hex').slice(0,16);
const splitRotary=process.argv.includes('--separate-rotary');
if(splitRotary)for(const [name,source] of Object.entries(rotaryFiles))fs.writeFileSync(path.join(out,name),source);
const rotaryPayload=splitRotary?'':'<script type="application/json" id="portable-rotary">'+rotaryJSON+'</script>';
// Keep the portable operation schema self-contained when loaded independently of the CAM core.
const operationRegistry=scopedModule('operation-registry.js',[['MODEL_MAX_TRIANGLES',String(MODEL_MAX_TRIANGLES)]]);
app=scopedModule('plunge-review.js')+'\n'+scopedModule('profile-ramp-feed.js')+'\n'+scopedModule('calculation-jobs.js')+'\n'+operationRegistry+'\n'+scopedModule('operation-resolution.js')+'\n'+scopedModule('selection-service.js')+'\n'+scopedModule('local-output.js')+'\n'+app;
app=scopedModule('rotary-loader.js',[['__ROTARY_REVISION__',rotaryRevision]])+'\n'+app;
const timeEstimate=runtimeSource('time-estimate.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const pathDisplay=previewModules+'\n'+scopedModule('path-preparation.js')+'\n'+scopedModule('path-renderer.js');
const workspace=scopedModule('tablet-offline.js')+'\n'+scopedModule('tablet-shortcuts.js')+'\n'+scopedModule('tablet.js')+'\n'+scopedModule('viewport-layers.js')+'\n'+scopedModule('camera-redraw.js')+'\n'+scopedModule('recalculation-navigation.js')+'\n'+runtimeSource('workspace.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const feedPerToothModule=runtimeSource('feed-per-tooth.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const library=['drill-cycles-ui.js','tapping-ui.js','thread-tool.js','hole-milling-ui.js','screw-seat-ui.js','chamfer-ui.js','chamfer-picking.js','chamfer-selection.js','form-dxf.js','form-assembly.js','form-preview.js','adaptive-finish-ui.js','form-3d-ui.js','form-editor.js',
 'fusion-library.js','fusion-library-text.js'].map(name=>scopedModule(name)).join('\n')+'\n'+runtimeSource('tool-library.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')
 .replaceAll('export async function','async function')+'\n'+scopedModule('operation-presets.js')+'\n'+scopedModule('operation-report.js');
const appSettingsModules=['app-settings.js','app-settings-ui.js'].map(name=>runtimeSource(name).replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
// Construct the optional machine meshes and shaders only after the operator requests them.
const machineModules=['machine-chain.js','machine-motion-view.js','machine-mount.js','machine-exchange.js','machine-interference.js','machine-shapes.js','machine-scene.js','machine-canvas.js','machine-editor.js']
 .map(name=>scopedModule(name)).join('\n');
const machineView=['machine-view-labels.js','machine-model-labels.js','machine-model-store.js','machine-glb.js','table-placement.js','table-labels.js'].map(name=>scopedModule(name)).join('\n')+
 '\nlet machineKit;\nfunction loadMachineKit(){return Promise.resolve(machineKit??=(()=>{\n'+machineModules+'\nreturn {inspectMachine,createRouterScene,editMachineModel,mountingSurface,machineFiles,packMachine,unpackMachine,solidAssembly,machineFileLimit};\n})());}\n'+
 scopedModule('machine-model-ui.js',[["await import('./machine-exchange.js')",'await loadMachineKit()'],["await import('./machine-editor.js')",'await loadMachineKit()']])+'\n'+
 scopedModule('table-ui.js',[["await import('./machine-mount.js')",'await loadMachineKit()']])+'\n'+
 scopedModule('machine-inspection-ui.js',[["await import('./machine-interference.js')",'await loadMachineKit()']])+'\n'+
 scopedModule('machine-view.js',[["await import('./machine-scene.js')",'await loadMachineKit()']]);
const stockRenderer=[scopedModule('stock-materials.js'),...['stock-renderer.js','model-renderer.js'].map(name=>runtimeSource(name).replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function'))].join('\n');
const viewCube=runtimeSource('view-cube.js').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const projectModules=scopedModule('operation-drafts.js')+'\n'+scopedModule('plugin-recipe.js')+'\n'+scopedModule('project-writer.js')+'\n'+scopedModule('model-identity.js')+'\n'+['project.js','project-files.js','project-persistence.js','project-regions.js','setup-update.js'].map(name=>runtimeSource(name).replace(/^import[^\n]*\n/gm,'').replaceAll('export async function','async function').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const flatten=name=>runtimeSource(name).replace(/^(?:import|export \{)[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export async function','async function').replaceAll('export const','const');
// The web page keeps three languages and downloads the others when needed.
const languages=process.argv.includes('--separate-languages')?separateLanguages():null;
if(languages)for(const [name,source] of Object.entries(languages.scripts))fs.writeFileSync(path.join(out,name),source);
const languageCatalog=languages?'const I18N_CATALOG='+JSON.stringify(languages.catalog)+';'
 :['i18n-ui.js','i18n-extra.js','i18n-help.js','i18n-gaps.js','i18n-europe.js','i18n-ru.js','i18n-tr.js','i18n-pl.js','i18n-zh-tw.js','dovetail.js','holes-ui.js','holes-errors.js','chamfer-i18n.js','screw-seat-i18n.js',
  'drilling-cycles-i18n.js','tapping-i18n.js','pocket-order.js','leads-i18n.js','masso.js','estlcam-i18n.js','i18n-catalog.js'].map(flatten).join('\n');
const languageLoader=languages?'<script id="language-loader">'+languages.loader.replaceAll('</script','<\\/script')+'</script>':'';
const i18nModules=languageCatalog+'\n'+scopedModule('language-files.js')+'\n'+['i18n.js','ui-preferences.js','language-ui.js'].map(flatten).join('\n');
const contextualHelp=['help-content.js','help.js'].map(name=>runtimeSource(name).replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const materialPresets=['material-presets.js','preset-library.js','material-presets-ui.js','preset-library-ui.js'].map(name=>runtimeSource(name).replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const brand=runtimeSource('brand.js').replaceAll('export function','function').replaceAll('export const','const');
const extras=['help-menu.js','spacemouse-auto.js','web-version.js','project-tabs.js','planar-wall-warning.js','simulation-timeline.js','stl-export.js','startup.js','spacemouse-camera.js','spacemouse.js'].map(name=>runtimeSource(name).replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const vendor=runtimeSource('3dconnexion.min.js');
if(!vendor.includes('export default n;')||!vendor.match(/export\{n as _3Dconnexion\};\s*$/))throw Error('SDK 3Dconnexion inesperado.');
const driver='const _3Dconnexion=(()=>{'+vendor.replace('export default n;','').replace(/export\{n as _3Dconnexion\};\s*$/,'return n;')+'})();';
const vectorCore=['raster-vector.js','raster-simplify.js','raster-centerline.js','vector-preparation.js'].map(file=>scopedModule(file)).join('\n');
// The vector worker needs the same embedded kernel as the calculation worker.
// Pass the bytes from the page when constructing the Blob, without another
// copy of the payload in the portable HTML.
const vectorSessionModule=scopedModule('vector-session.js',[['new Blob([embedded.textContent]', 'new Blob(["const camBase64="+JSON.stringify(camBase64)+";\\n",embedded.textContent]']]);
const vectorWorker=[dxfModule,scopedModule('drill-profile.js'),scopedModule('thread-mill.js'),scopedModule('form-profile.js'),scopedModule('tap-tool.js'),scopedModule('cutter.js'),scopedModule('cam-kernel.js'),scopedModule('vcarve-kernel.js'),scopedModule('vector-vcarve.js'),vectorCore,scopedModule('vector-fit.js'),scopedModule('vector-photo-trace.js'),scopedModule('vector-job.js'),runtimeSource('vector-worker.js').replace(/^import[^\n]*\n/gm,'')].join('\n');
const vectorAsset='<script type="text/plain" id="vector-worker-source">'+compact(vectorWorker).replace(/<\/script/gi,'<\\/script')+'</script>';
const modelImportModules=vectorCore+'\n'+vectorSessionModule+'\n'+scopedModule('vector-project.js')+'\n'+scopedModule('vector-controls.js')+'\n'+scopedModule('vector-canvas.js')+'\n'+scopedModule('photo-local-contrast.js')+'\n'+scopedModule('raster-vector-ui.js')+'\n'+scopedModule('raster-image.js')+'\n'+scopedModule('heightmap.js')+'\n'+scopedModule('image-preview.js')+'\n'+scopedModule('relief-core.js')+'\n'+scopedModule('relief-recovery.js')+'\n'+scopedModule('relief-project.js')+'\n'+scopedModule('relief-png.js')+'\n'+scopedModule('relief-preview.js')+'\n'+scopedModule('relief-session.js')+'\n'+scopedModule('relief-editor.js')+'\n'+scopedModule('photo-wood.js')+'\n'+scopedModule('photo-view.js')+'\n'+scopedModule('photo-studio.js')+'\n'+scopedModule('heightmap-ui.js')+'\n'+scopedModule('obj-import.js')+'\n'+scopedModule('model-import.js')+'\n'+scopedModule('obj-import-ui.js');
const stepProfileModule=scopedModule('step-profiles.js')+'\n'+scopedModule('origin-holes.js')+'\n'+
 scopedModule('origin-geometry.js')+'\n'+scopedModule('origin-picker.js');
const packingWorker=[scopedModule('cam-kernel.js'),scopedModule('assembly-kernel.js'),modelDimensions,scopedModule('assembly-clearance.js'),scopedModule('assembly.js'),scopedModule('assembly-packing.js'),runtimeSource('assembly-pack-worker.js').replace(/^import[^\n]*\n/gm,'')].join('\n');
const packingUI=scopedModule('assembly-pack-ui.js',[["new Worker('./assembly-pack-worker.js',{type:'module'})","new Worker(packingWorkerURL)"]]);
const assemblyModules=['assembly.js','assembly-view.js','assembly-i18n.js','assembly-simulation.js','assembly-packing.js','assembly-links.js','assembly-solidcraft.js','assembly-cam.js','assembly-cad.js','assembly-chamfer.js','assembly-targets.js','assembly-ui.js'].map(file=>scopedModule(file)).join('\n');
const unitModules=['units.js','unit-fields.js','unit-display.js','unit-controls.js'].map(name=>scopedModule(name)).join('\n');
const script=scopedModule('touch-gestures.js')+'\n'+scopedModule('pocket-selection.js')+'\n'+['configuration-work.js','configuration-stock.js','configuration-machining.js','setup-program.js'].map(name=>scopedModule(name)).join('\n')+'\n'+scopedModule('project-compression.js')+'\n'+scopedModule('configuration-model.js')+'\n'+scopedModule('configuration-cad-update.js')+'\n'+scopedModule('configuration-cad.js')+'\n'+scopedModule('configuration-import.js')+'\n'+scopedModule('project-configurations.js')+'\n'+scopedModule('configuration-tree.js')+'\n'+scopedModule('slot-tool-ui.js')+'\n'+scopedModule('dovetail-joint-ui.js')+'\n'+scopedModule('model-lines.js')+'\n'+scopedModule('profile-line-ui.js')+'\n'+scopedModule('dovetail-access.js')+'\n'+scopedModule('preclear-region.js')+'\n'+scopedModule('draft-tree.js')+'\n'+scopedModule('operation-draft-state.js')+'\n'+scopedModule('operation-needs.js')+'\n'+scopedModule('wall-preview.js')+'\n'+scopedModule('geometry-feedback.js')+'\n'+scopedModule('operation-state.js')+'\n'+scopedModule('region-picker.js')+'\n'+scopedModule('lead-ui.js')+'\n'+scopedModule('svg-curves.js')+'\n'+scopedModule('svg-xml.js')+'\n'+scopedModule('svg-import.js')+'\n'+scopedModule('vector-import-ui.js')+'\n'+scopedModule('dxf-ui.js')+'\n'+stepProfileModule+'\n'+modelImportModules+'\n'+desktop+'\n'+postProcessorUI+'\n'+contextualHelp+'\n'+i18nModules+'\n'+unitModules+'\n'+machineLibrary+'\n'+toolReachUI+'\n'+extras+'\n'+brand+'\n'+materialPresets+'\n'+curvedFaces+'\n'+projectModules+'\n'+stockRenderer+'\n'+viewCube+'\n'+feedPerToothModule+'\n'+library+'\n'+appSettingsModules+'\n'+workspace+'\n'+scopedModule('adaptive-2d-cad.js')+'\n'+timeEstimate+'\n'+pathDisplay+'\n'+fixturesViewModule+'\n'+fixturesUIModule+'\n'+fixtureManagerModule+'\n'+['simulation-stock-clearance.js','simulation-tool-view.js','simulation-safety.js','simulation-alerts.js','stock-playback.js'].map(name=>scopedModule(name)).join('\n')+'\n'+workerURLs+'\n'+driver+'\n'+assemblyModules+'\nconst packingWorkerURL=URL.createObjectURL(new Blob([\'const camBase64=\'+JSON.stringify(camBase64)+\';\\n\','+JSON.stringify(compact(packingWorker))+'],{type:\'text/javascript\'}));\n'+packingUI+'\n'+machineView+'\n'+app;
const css=runtimeSource('style.css').replace(/^@import[^\n]*\n/,'');
function embeddedPhotoAssets(){
 const vendor='vendor/opencv-4.10.0/';
 const worker=runtimeSource(vendor+'opencv.js')+'\n'+runtimeSource('photo-contrast-worker.js');
 return '<script type="text/plain" id="opencv-license">'+runtimeSource(vendor+'LICENSE.txt')+'</script><script type="text/plain" id="opencv-worker-source">'+worker.replace(/<\/script/gi,'<\\/script')+'</script>';
}
// Pages serves large libraries as local worker dependencies on first use.
// Single-file exports keep the same payloads and notices for offline use.
const photoAssets=process.argv.includes('--separate-opencv')?'':embeddedPhotoAssets();
const cadPayload=process.argv.includes('--separate-cad')?'':createPortableCADPayload();
const bootTag='<script src="boot.js"></script>',appTag='<script type="module" src="app.js"></script>';
let html=runtimeSource('index.html');
if(html.split(bootTag).length!==2||html.split(appTag).length!==2)throw Error('Ponto de entrada HTML inesperado.');
if(!html.includes('<meta name="application-version" content="'))throw Error('Metadado da versão ausente.');
const boot=runtimeSource('boot.js');
html=html.replace(bootTag,()=>'<script data-oficina-boot>'+boot.replace(/<\/script/gi,'<\\/script')+'</script>');
for(const name of ['style.css','workspace.css','tablet.css','assembly.css','relief-editor.css','vector-studio.css','photo-studio.css','form-editor.css','fixtures.css','project-tabs.css','help.css','startup.css','desktop-updater.css','custom-editor.css']){
 const sheet=name==='style.css'?css:runtimeSource(name);
 html=html.replace('<link rel="stylesheet" href="'+name+'">',()=>'<style>'+compact(sheet,'css')+'</style>');
}
const separateCps=process.argv.includes('--separate-cps'),cpsBytes=runtimeBytes('cps-worker.js');
if(separateCps)fs.writeFileSync(path.join(out,'cps-worker.js'),cpsBytes);
const cpsPayload=separateCps?'':'<script type="text/plain" id="oficina-cps-worker">'+cpsBytes.toString('utf8').replace(/<\/script/gi,'<\\/script')+'</script>';
const inline=source=>compact(source).replaceAll('</script','<\\/script');
const notices='<script type="text/plain" id="oficina-cam-license">'+fs.readFileSync('LICENSE','utf8').replaceAll('</script','<\\/script')+'</script><script type="text/plain" id="spacemouse-sdk-license">'+runtimeSource('3dconnexion-LICENSE.txt').replaceAll('</script','<\\/script')+'</script>';
html=html.replace(/<meta name="application-version" content="[^"]*">/,'<meta name="application-version" content="'+appVersion+'">')
 .replace(appTag,()=>photoAssets+vectorAsset+cpsPayload+notices+cadPayload+rotaryPayload
  +languageLoader+'<script id="cam-core">'+inline(workerCore)+'</script><script>'+inline(script)+'</script>');
fs.writeFileSync(path.join(out,'Oficina-CAM.html'),html);console.log('HTML portátil criado.');
