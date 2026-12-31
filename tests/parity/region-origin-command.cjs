// Observe the application command separately from UI availability. The
// original screen tests the real click. Rust gets the pre-edit values and
// the clicked identity only. No post-edit state enters the command.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=data=>createHash('sha256').update(data).digest('hex');
const dir=path.resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(path.dirname(dir),path.resolve('artifacts/131/region-live'));
assert.match(path.basename(dir),/^run-\d+$/);
const root=path.resolve('artifacts/131/region-origin-apply/reference');
const raw=fs.readFileSync(path.join(root,'report.json'));
assert.equal(hash(raw),'3ead9263c6e9d3429187700611085746a78d869154ff8b810c779335a354d075');
const ref=JSON.parse(raw);
const script=name=>hash(fs.readFileSync(path.join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(ref.sha,sha);
assert.equal(ref.script,script('region-origin-apply'));
assert.equal(ref.producer,script('assembly-reference'));
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
const request=[],expected=[];
for(const r of ref.runs){
 assert.ok(r.passed&&!r.errors.length&&r.op==='parallel');
 assert.deepEqual(r.states.map(s=>s.state),['stop','pick','applied']);
 for(const s of r.states)assert.equal(hash(fs.readFileSync(path.join(root,s.shot.file))),s.shot.hash);
 const [,before,after]=r.states;
 assert.ok(before.picking&&before.open&&before.paused&&before.simPresent&&before.calculation.result);
 assert.ok(!before.setup.geometry&&!before.calculation.worker&&!before.calculation.recalculating);
 assert.equal(before.setup.entries,0);
 assert.equal(before.draft.shelf,0);
 const click=after.events.at(-1);
 assert.ok(click.type==='click'&&click.trusted&&click.handle===r.target.id);
 const [plane,index]=click.handle.split(':');
 const {safe,...p}=before.draft.parameters;
 request.push({size:before.setup.size,p,pick:{plane,point:Number(index),active:before.picking,
  revision:before.setup.revision,dirty:before.setup.dirty,version:before.calculation.version,previousStock:before.heights}});
 assert.equal(after.open,before.open);
 assert.equal(after.draft.parameters.safe,safe);
 assert.equal(after.draft.pending,before.draft.pending);
 assert.equal(after.simPresent,after.calculation.result);
 assert.ok(!after.simPresent&&after.calculation.codeDisabled&&after.calculation.exportDisabled);
 const {safe:unused,...parameters}=after.draft.parameters;
 expected.push({origin:after.origin,parameters,geometry:after.setup.geometry,revision:after.setup.revision,
  dirty:after.setup.dirty,version:after.calculation.version,published:after.calculation.result,
  picking:after.picking,message:after.message.text,status:after.status.panel.text});
}
const bytes=Buffer.from(JSON.stringify(request));
const exe=path.resolve('native/project/target/debug/examples/work_origin.exe');
const {work_origins}=require(path.join(dir,'work_origin_web.cjs'));
const outputs={windows:execFileSync(exe,[],{input:bytes,windowsHide:true}),web:Buffer.from(work_origins(bytes))};
for(const [name,output] of Object.entries(outputs)){
 const actual=JSON.parse(output.toString());
 assert.deepEqual(actual,expected);
 console.log(name,actual.length,'commands exact',actual[0].origin.position,actual[0].published);
}
const report={sha,reference:hash(raw),input:hash(bytes),expected,windows:hash(outputs.windows),web:hash(outputs.web),
 native:hash(fs.readFileSync(exe)),wasm:hash(fs.readFileSync(path.join(dir,'work_origin_web_bg.wasm')))};
if(!process.argv.includes('--probe'))fs.writeFileSync(path.join(dir,'origin-command.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
