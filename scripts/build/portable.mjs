import {createPortableCADPayload} from './build-cad.mjs';
import {ROTARY_ASSETS} from '../../dist/rotary-loader.js';
import {createHash} from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';
const appVersion=JSON.parse(fs.readFileSync('package.json','utf8')).version;
if(!/^\d+\.\d+\.\d+$/.test(appVersion))throw Error('Versão inválida.');
const out=process.argv[2];if(!out)throw Error('Passe o diretório de saída');fs.mkdirSync(out,{recursive:true});
// New feature modules retain their private scope in the standalone bundle.
// Keeping helpers such as `words`, `text` and `epsilon` inside an IIFE avoids
// changing runtime semantics when their imports are flattened below.
function scopedModule(name,replacements=[]){
 const source=fs.readFileSync('dist/'+name,'utf8'),names=[...source.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|class)\s+([A-Za-z_$][\w$]*)/gm)].map(match=>match[1]);
 if(!names.length)throw Error('Módulo portátil sem exports: '+name);
 let body=source.replace(/^import[^\n]*\n/gm,'').replace(/^export\s+/gm,'');
 for(const [from,to] of replacements)body=body.replaceAll(from,to);
 return 'const {'+names.join(',')+'}=(()=>{\n'+body+'\nreturn {'+names.join(',')+'};\n})();';
}
const machineToolModule=scopedModule('machine-tool.js');
const fixturesModule=scopedModule('fixtures.js');
const fixtureObstaclesModule=scopedModule('fixture-obstacles.js');
const fixturePathsModule=scopedModule('fixture-paths.js');
const fixturesViewModule=scopedModule('fixtures-view.js');
const fixturesUIModule=scopedModule('fixtures-ui.js');
const fixtureManagerModule=scopedModule('fixture-manager.js',[["new Worker('./fixtures-worker.js',{type:'module'})",'new Worker(fixturesWorkerURL)']]);
const desktop=fs.readFileSync('dist/desktop.js','utf8').replaceAll('export async function','async function').replaceAll('export function','function');
const machineProfile=fs.readFileSync('dist/machine-profile.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const machineMotion=fs.readFileSync('dist/machine-motion.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function*','function*').replaceAll('export function','function').replaceAll('export const','const');
const machineLibrary=['machine-library.js','machine-library-ui.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const stock=fs.readFileSync('dist/stock.js','utf8').replaceAll('export function','function');
const cutter=fs.readFileSync('dist/cutter.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const curvedFaces=fs.readFileSync('dist/curved-faces.js','utf8').replaceAll('export function','function');
const area=fs.readFileSync('dist/area.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const contours=fs.readFileSync('dist/contours-2d.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const planarWallModule=fs.readFileSync('dist/planar-wall-clearance.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const profile2d=fs.readFileSync('dist/profile-2d.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const adaptiveLinks=fs.readFileSync('dist/adaptive-links.js','utf8').replaceAll('export function','function');
const adaptiveCorners=fs.readFileSync('dist/adaptive-corners.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const adaptiveOrder=fs.readFileSync('dist/adaptive-order.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const arcMotion=fs.readFileSync('dist/arc-motion.js','utf8').replaceAll('export function','function');
const adaptiveFronts=fs.readFileSync('dist/adaptive-fronts.js','utf8').replaceAll('export function','function');
const adaptiveGeometry=scopedModule('adaptive-geometry.js');
const adaptiveRefinement=fs.readFileSync('dist/adaptive-contour-refinement.js','utf8').replaceAll('export function','function');
const cavity=fs.readFileSync('dist/cavity.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const selectionGeometry=fs.readFileSync('dist/selection-geometry.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const surfaceResolution=fs.readFileSync('dist/surface-resolution.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const surfaceArcs=fs.readFileSync('dist/surface-arcs.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const pathCompaction=fs.readFileSync('dist/path-compaction.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const pathSmoothing=fs.readFileSync('dist/path-smoothing.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const parallelOrder=fs.readFileSync('dist/parallel-order.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const parallelFrameModule=fs.readFileSync('dist/parallel-frame.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const parallelLoops=fs.readFileSync('dist/parallel-loops.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const localLinks=fs.readFileSync('dist/local-links.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const faceResolution=fs.readFileSync('dist/face-resolution.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const adaptive3d=['adaptive-3d-motion.js','adaptive-trochoidal.js','adaptive-3d-spiral.js','adaptive-hybrid-links.js','adaptive-3d-load.js','adaptive-hybrid.js','adaptive-2d-roughing.js'].map(name=>scopedModule(name)).join('\n')+'\n'+fs.readFileSync('dist/adaptive-3d.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const simulation=fs.readFileSync('dist/simulation.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export class','class');
const program=fs.readFileSync('dist/program.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const restStockModule=fs.readFileSync('dist/rest-stock.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const toolReachAnalysis=fs.readFileSync('dist/tool-reach-analysis.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const toolReachUI=fs.readFileSync('dist/tool-reach-ui.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const').replaceAll("new Worker('./worker.js',{type:'module'})",'new Worker(workerURL)');
const postProcessorsModule=fs.readFileSync('dist/post-processors.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const postProcessorUI=fs.readFileSync('dist/post-processor-ui.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const modelDimensions=scopedModule('model-dimensions.js');
const dxfModule=scopedModule('dxf.js');
const drillingModule=scopedModule('drilling.js');
const roughingModules=scopedModule('roughing-bytes.js')+'\n'+scopedModule('roughing-kernel.js')+'\n'+scopedModule('assembly-kernel.js')+'\n'+scopedModule('nc-kernel.js')+'\n'+scopedModule('timing-kernel.js')+'\n'+scopedModule('vcarve-kernel.js')+'\n'+scopedModule('image-kernel.js')+'\n'+scopedModule('simulation-kernel.js')+'\n'+scopedModule('fixture-kernel.js')+'\n'+scopedModule('link-kernel.js')+'\n'+scopedModule('rest-kernel.js')+'\n'+scopedModule('conventional-kernel.js')+'\n'+scopedModule('pocket-kernel.js')+'\n'+scopedModule('z-contour-kernel.js')+'\n'+scopedModule('parallel-kernel.js')+'\n'+scopedModule('reach-kernel.js')+'\n'+scopedModule('planar-kernel.js')+'\n'+scopedModule('parallel-grid.js');
const engine=roughingModules+'\n'+scopedModule('scallop.js')+'\n'+scopedModule('z-contour.js')+'\n'+scopedModule('vector-vcarve.js')+'\n'+scopedModule('photo-mask.js')+'\n'+scopedModule('photo-finish.js')+'\n'+scopedModule('photo-vcarve.js')+'\n'+scopedModule('adaptive-2d-domains.js')+'\n'+scopedModule('adaptive-2d-entry.js')+'\n'+scopedModule('adaptive-2d-floor.js')+'\n'+scopedModule('adaptive-2d-wave.js')+'\n'+scopedModule('adaptive-2d-front.js')+'\n'+scopedModule('adaptive-2d-open.js')+'\n'+scopedModule('adaptive-2d.js')+'\n'+scopedModule('adaptive-2d-links.js')+'\n'+scopedModule('cad-surface-contact.js')+'\n'+drillingModule+'\n'+modelDimensions+'\n'+dxfModule+'\n'+machineToolModule+'\n'+fixturesModule+'\n'+fixtureObstaclesModule+'\n'+fixturePathsModule+'\n'+toolReachAnalysis+'\n'+restStockModule+'\n'+planarWallModule+'\n'+parallelFrameModule+'\n'+parallelLoops+'\n'+arcMotion+'\n'+cavity+'\n'+surfaceArcs+'\n'+parallelOrder+'\n'+surfaceResolution+'\n'+selectionGeometry+'\n'+faceResolution+'\n'+adaptiveGeometry+'\n'+adaptiveRefinement+'\n'+adaptiveFronts+'\n'+adaptiveLinks+'\n'+adaptiveOrder+'\n'+contours+'\n'+profile2d+'\n'+stock+'\n'+adaptive3d+'\n'+cutter+'\n'+pathCompaction+'\n'+pathSmoothing+'\n'+localLinks+'\n'+area+'\n'+scopedModule('assembly-clearance.js')+'\n'+scopedModule('assembly-machining.js')+'\n'+fs.readFileSync('dist/engine.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const workerCore=postProcessorsModule+'\n'+machineProfile+'\n'+machineMotion+'\n'+program+'\n'+simulation+'\n'+adaptiveCorners+'\n'+engine;
const worker=workerCore+'\n'+fs.readFileSync('dist/worker.js','utf8').replace(/^import[^\n]*\n/gm,'');
const fixturesWorker=workerCore+'\n'+fs.readFileSync('dist/fixtures-worker.js','utf8').replace(/^import[^\n]*\n/gm,'');
let app=fs.readFileSync('dist/app.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll("new Worker('./worker.js',{type:'module'})",'new Worker(workerURL)');
// Keep the optional implementation out of both the web entry and workerCore.
// For file://, inert JSON can be decoded into local module URLs on demand.
const rotaryFiles=Object.fromEntries(ROTARY_ASSETS.map(name=>[name,fs.readFileSync(path.join('dist',name),'utf8')]));
const rotaryJSON=JSON.stringify(rotaryFiles).replaceAll('<','\\u003c');
const rotaryRevision=createHash('sha256').update(rotaryJSON).digest('hex').slice(0,16);
const splitRotary=process.argv.includes('--separate-rotary');
if(splitRotary)for(const [name,source] of Object.entries(rotaryFiles))fs.writeFileSync(path.join(out,name),source);
const rotaryPayload=splitRotary?'':'<script type="application/json" id="portable-rotary">'+rotaryJSON+'</script>';
app=scopedModule('rotary-loader.js',[['__ROTARY_REVISION__',rotaryRevision]])+'\n'+app;
const timeEstimate=fs.readFileSync('dist/time-estimate.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const pathDisplay=fs.readFileSync('dist/path-display.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const workspace=fs.readFileSync('dist/workspace.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const feedPerToothModule=fs.readFileSync('dist/feed-per-tooth.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const library=fs.readFileSync('dist/tool-library.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const');
const appSettingsModules=['app-settings.js','app-settings-ui.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const stockRenderer=[scopedModule('stock-materials.js'),...['stock-renderer.js','model-renderer.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function'))].join('\n');
const viewCube=fs.readFileSync('dist/view-cube.js','utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function');
const projectModules=['project.js','project-files.js','project-persistence.js','project-regions.js','setup-update.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export async function','async function').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const i18nModules=['i18n-ui.js','i18n-extra.js','i18n-help.js','i18n-gaps.js','i18n-europe.js','i18n-ru.js','i18n.js','ui-preferences.js','language-ui.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const contextualHelp=['help-content.js','help.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const materialPresets=['material-presets.js','preset-library.js','material-presets-ui.js','preset-library-ui.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const brand=fs.readFileSync('dist/brand.js','utf8').replaceAll('export function','function').replaceAll('export const','const');
const extras=['help-menu.js','spacemouse-auto.js','web-version.js','project-tabs.js','planar-wall-warning.js','simulation-timeline.js','stl-export.js','startup.js','spacemouse-camera.js','spacemouse.js'].map(name=>fs.readFileSync('dist/'+name,'utf8').replace(/^import[^\n]*\n/gm,'').replaceAll('export function','function').replaceAll('export const','const')).join('\n');
const vendor=fs.readFileSync('dist/3dconnexion.min.js','utf8');
if(!vendor.includes('export default n;')||!vendor.match(/export\{n as _3Dconnexion\};\s*$/))throw Error('SDK 3Dconnexion inesperado.');
const driver='const _3Dconnexion=(()=>{'+vendor.replace('export default n;','').replace(/export\{n as _3Dconnexion\};\s*$/,'return n;')+'})();';
const vectorCore=['raster-vector.js','raster-simplify.js','raster-centerline.js','vector-preparation.js'].map(file=>scopedModule(file)).join('\n');
// The vector worker needs the same embedded kernel as the calculation worker.
// Pass the bytes from the page when constructing the Blob, without another
// copy of the payload in the portable HTML.
const vectorSessionModule=scopedModule('vector-session.js',[['new Blob([embedded.textContent]', 'new Blob(["const roughingBase64="+JSON.stringify(roughingBase64)+";\\n",embedded.textContent]']]);
const vectorWorker=[dxfModule,scopedModule('cutter.js'),scopedModule('roughing-kernel.js'),scopedModule('vcarve-kernel.js'),scopedModule('vector-vcarve.js'),vectorCore,scopedModule('vector-fit.js'),scopedModule('vector-photo-trace.js'),scopedModule('vector-job.js'),fs.readFileSync('dist/vector-worker.js','utf8').replace(/^import[^\n]*\n/gm,'')].join('\n');
const vectorAsset='<script type="text/plain" id="vector-worker-source">'+vectorWorker.replace(/<\/script/gi,'<\\/script')+'</script>';
const modelImportModules=vectorCore+'\n'+vectorSessionModule+'\n'+scopedModule('vector-project.js')+'\n'+scopedModule('vector-controls.js')+'\n'+scopedModule('vector-canvas.js')+'\n'+scopedModule('photo-local-contrast.js')+'\n'+scopedModule('raster-vector-ui.js')+'\n'+scopedModule('raster-image.js')+'\n'+scopedModule('heightmap.js')+'\n'+scopedModule('image-preview.js')+'\n'+scopedModule('relief-core.js')+'\n'+scopedModule('relief-recovery.js')+'\n'+scopedModule('relief-project.js')+'\n'+scopedModule('relief-png.js')+'\n'+scopedModule('relief-preview.js')+'\n'+scopedModule('relief-session.js')+'\n'+scopedModule('relief-editor.js')+'\n'+scopedModule('photo-wood.js')+'\n'+scopedModule('photo-view.js')+'\n'+scopedModule('photo-studio.js')+'\n'+scopedModule('heightmap-ui.js')+'\n'+scopedModule('obj-import.js')+'\n'+scopedModule('model-import.js')+'\n'+scopedModule('obj-import-ui.js');
const stepProfileModule=scopedModule('step-profiles.js');
const packingWorker=[scopedModule('roughing-kernel.js'),scopedModule('assembly-kernel.js'),modelDimensions,scopedModule('assembly-clearance.js'),scopedModule('assembly.js'),scopedModule('assembly-packing.js'),fs.readFileSync('dist/assembly-pack-worker.js','utf8').replace(/^import[^\n]*\n/gm,'')].join('\n');
const packingUI=scopedModule('assembly-pack-ui.js',[["new Worker('./assembly-pack-worker.js',{type:'module'})","new Worker(packingWorkerURL)"]]);
const assemblyModules=['assembly.js','assembly-view.js','assembly-i18n.js','assembly-simulation.js','assembly-packing.js','assembly-links.js','assembly-solidcraft.js','assembly-cam.js','assembly-cad.js','assembly-targets.js','assembly-ui.js'].map(file=>scopedModule(file)).join('\n');
const script=scopedModule('svg-curves.js')+'\n'+scopedModule('svg-import.js')+'\n'+scopedModule('vector-import-ui.js')+'\n'+scopedModule('dxf-ui.js')+'\n'+stepProfileModule+'\n'+modelImportModules+'\n'+desktop+'\n'+postProcessorsModule+'\n'+postProcessorUI+'\n'+contextualHelp+'\n'+i18nModules+'\n'+machineProfile+'\n'+machineMotion+'\n'+machineLibrary+'\n'+toolReachUI+'\n'+extras+'\n'+brand+'\n'+materialPresets+'\n'+curvedFaces+'\n'+projectModules+'\n'+stockRenderer+'\n'+viewCube+'\n'+feedPerToothModule+'\n'+library+'\n'+appSettingsModules+'\n'+workspace+'\n'+program+'\n'+adaptiveCorners+'\n'+engine+'\n'+scopedModule('adaptive-2d-cad.js')+'\n'+simulation+'\n'+timeEstimate+'\n'+pathDisplay+'\n'+fixturesViewModule+'\n'+fixturesUIModule+'\n'+fixtureManagerModule+'\n'+['simulation-stock-clearance.js','simulation-tool-view.js','simulation-safety.js','simulation-alerts.js'].map(name=>scopedModule(name)).join('\n')+'\nconst workerURL=URL.createObjectURL(new Blob(['+JSON.stringify(worker)+'],{type:"text/javascript"}));\nconst fixturesWorkerURL=URL.createObjectURL(new Blob(['+JSON.stringify(fixturesWorker)+'],{type:"text/javascript"}));\n'+driver+'\n'+assemblyModules+'\nconst packingWorkerURL=URL.createObjectURL(new Blob([\'const roughingBase64=\'+JSON.stringify(roughingBase64)+\';\\n\','+JSON.stringify(packingWorker)+'],{type:\'text/javascript\'}));\n'+packingUI+'\n'+app;
const css=fs.readFileSync('dist/style.css','utf8').replace(/^@import[^\n]*\n/,'');
function embeddedPhotoAssets(){
 const vendor='dist/vendor/opencv-4.10.0/';
 const worker=fs.readFileSync(vendor+'opencv.js','utf8')+'\n'+fs.readFileSync('dist/photo-contrast-worker.js','utf8');
 return '<script type="text/plain" id="opencv-license">'+fs.readFileSync(vendor+'LICENSE.txt','utf8')+'</script><script type="text/plain" id="opencv-worker-source">'+worker.replace(/<\/script/gi,'<\\/script')+'</script>';
}
// Pages serves large libraries as local worker dependencies on first use.
// Single-file exports keep the same payloads and notices for offline use.
const photoAssets=process.argv.includes('--separate-opencv')?'':embeddedPhotoAssets();
const cadPayload=process.argv.includes('--separate-cad')?'':createPortableCADPayload();
const bootTag='<script src="boot.js"></script>',appTag='<script type="module" src="app.js"></script>';
let html=fs.readFileSync('dist/index.html','utf8');
if(html.split(bootTag).length!==2||html.split(appTag).length!==2)throw Error('Ponto de entrada HTML inesperado.');
if(!html.includes('<meta name="application-version" content="'))throw Error('Metadado da versão ausente.');
const boot=fs.readFileSync('dist/boot.js','utf8');
html=html.replace(bootTag,()=>'<script data-oficina-boot>'+boot.replace(/<\/script/gi,'<\\/script')+'</script>');
for(const name of ['style.css','workspace.css','assembly.css','relief-editor.css','vector-studio.css','photo-studio.css','fixtures.css','project-tabs.css','help.css','startup.css','desktop-updater.css']){
 const sheet=name==='style.css'?css:fs.readFileSync('dist/'+name,'utf8');
 html=html.replace('<link rel="stylesheet" href="'+name+'">',()=>'<style>'+sheet+'</style>');
}
const notices='<script type="text/plain" id="oficina-cam-license">'+fs.readFileSync('LICENSE','utf8').replaceAll('</script','<\\/script')+'</script><script type="text/plain" id="spacemouse-sdk-license">'+fs.readFileSync('dist/3dconnexion-LICENSE.txt','utf8').replaceAll('</script','<\\/script')+'</script>';
html=html.replace(/<meta name="application-version" content="[^"]*">/,'<meta name="application-version" content="'+appVersion+'">')
 .replace(appTag,()=>photoAssets+vectorAsset+notices+cadPayload+rotaryPayload+'<script>'+script.replaceAll('</script','<\\/script')+'</script>');
fs.writeFileSync(path.join(out,'Oficina-CAM.html'),html);console.log('HTML portátil criado.');
