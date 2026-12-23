// Run once per process to isolate peak RSS. Use a saved, single-operation project.
// node benchmarks/cam-kernel-benchmark.mjs --js pocket.ofcam > reference.json
// node benchmarks/cam-kernel-benchmark.mjs --compare reference.json pocket.ofcam
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {parseArgs} from 'node:util';

const {values,positionals}=parseArgs({allowPositionals:true,options:{
 js:{type:'boolean'},'js-geometry':{type:'boolean'},compare:{type:'string'}
}});
assert.equal(positionals.length,1,'Expected one .ofcam project');
const [file]=positionals,read=path=>readFileSync(path,'utf8').replace(/^\ufeff/,'');
const js=values.js||process.env.OFICINA_CAM_CORE_JS==='1'||process.env.OFICINA_ROUGHING_JS==='1';
if(js)process.env.OFICINA_CAM_CORE_JS='1';
const jsGeometry=js||values['js-geometry']||process.env.OFICINA_GEOMETRY_JS==='1';
if(jsGeometry)process.env.OFICINA_GEOMETRY_JS='1';
const {generate,gcode}=await import('../src/cam/engine.js');
const {parseProject}=await import('../src/projects/project.js');
const {originalModel,operations,machine,fixtures}=parseProject(read(file));
assert.equal(operations.length,1,'Use a single-operation project');
const p=operations[0].parameters;
assert.ok(p.adaptive2dStrategy||p.adaptiveEngagement,'Expected adaptive or trochoidal roughing');
const start=performance.now();
const r=generate(originalModel,p,()=>{},{machine,fixtures});
const ms=performance.now()-start,peakKiB=process.resourceUsage().maxRSS;
// Keep the worker's cold-start cost inside the measurement, not the NC export.
const {sweptStock}=await import('../src/cam/adaptive/adaptive-2d.js');
const bounds={min:[0,0],max:[16,9]};
assert.equal(Boolean(sweptStock(2,{stockBounds:bounds},bounds).kernel),!js,'Unexpected stock engine');
if(r.adaptive3d){
 const {createAdaptiveGeometry}=await import('../src/cam/adaptive/adaptive-geometry.js');
 assert.equal(Boolean(createAdaptiveGeometry({triangles:[]},p).level(0).kernel),!jsGeometry,'Unexpected geometry engine');
}
const stats=r.adaptive2d??r.adaptive3d;
assert.ok(stats.cuts>0);
const hash=text=>createHash('sha256').update(text).digest('hex');
const json=value=>hash(JSON.stringify(value));
const signatures={
 paths:json(r.paths),links:json([r.hybridLinks,r.pathExactStops,r.pathContinuations,r.pathRetractHeights,
  r.pathEntryHeights,r.pathMicroLifts,r.pathRampEnds,r.pathArcs,r.pathFeeds,r.pathSegmentFeeds]),
 stats:json(stats),mach3:hash(gcode(r,{postProcessor:'mach3'}))
};
const result={file:basename(file),engine:js?'js':jsGeometry&&r.adaptive3d?'wasm-js-geometry':'wasm',node:process.version,ms,peakKiB,
 points:r.paths.reduce((n,row)=>n+row.length,0),paths:r.paths.length,
 radialLimitMm:p.adaptive2dStrategy?p.step:p.adaptiveLoad,angleLimitDeg:stats.engagementLimitDegrees,
 cuts:stats.cuts,verifiedLinks:stats.verifiedLinks,cycles:stats.trochoidal?.cycles??0,signatures};
if(values.compare)assert.deepEqual(signatures,JSON.parse(read(values.compare)).signatures,file);
console.log(JSON.stringify(result));
