// @ts-check
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const dir=mkdtempSync('artifacts/131/f2-safety-');
console.log(dir);
const files=[
 'core/calculation-workers','core/surface-performance','ui/path-display','ui/path-preparation','ui/path-renderer',
 'ui/spacemouse','ui/spacemouse-auto','ui/spacemouse-camera','rotary/rotary-renderer','rotary/rotary-indexed-limits',
 'rotary/rotary-simulation','mcp/mcp-app','kernel/cam-comparison','kernel/roughing-measurement','kernel/cam-core-abi',
 'adaptive/adaptive-2d-integration','adaptive/automatic-leads','adaptive/adaptive-3d-load-ui','adaptive/adaptive-3d-load',
 'adaptive/adaptive-3d','adaptive/adaptive-calculation-parity'
].map(id=>'tests/auto/'+id+'.test.mjs');
files.push('tests/benchmarks/roughing-defects.test.mjs');
function run(name,...args){
 const text=execFileSync(process.execPath,args,{encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});
 writeFileSync(join(dir,name+'.txt'),text,{flag:'wx'});
 console.log(name,text.slice(-230));
 return text;
}
const battery=run('direct','--test','--test-concurrency=2','--test-reporter=spec',...files);
const safety=run('safety','tests/parity/f1-safety.mjs');
for(const log of [battery,safety]){
 assert.match(log,/pass [1-9][0-9]*/);
 for(const key of ['fail','cancelled','skipped','todo'])assert.ok(log.includes(key+' 0'));
}
run('navigation','tests/browser/recalculation-navigation.cjs');
run('renderer','tests/auto/rotary/rotary-renderer.test.mjs','--edge');
const load=run('square','benchmarks/adaptive-3d-load-benchmark.mjs','--compare','--case=square','--json');
const [square]=JSON.parse(load);
assert.equal(square.name,'square');
assert.equal(square.adaptive.strategy,'engagement');
for(const row of [square.contour,square.adaptive])assert.equal(row.rapidRemovedMm3,0);
const viewport=run('viewport','benchmarks/viewport-scenarios.mjs','24','?motionDetail=0');
const views=viewport.trim().split(/\r?\n/).map(line=>JSON.parse(line));
assert.deepEqual(views.map(v=>v.id),['face','3d']);
assert.equal(views[1].segments,40000);
assert.ok(views.every(v=>v.removed>0&&v.query==='?motionDetail=0'&&v.backend==='webgl'));
console.log('F2 OK');
