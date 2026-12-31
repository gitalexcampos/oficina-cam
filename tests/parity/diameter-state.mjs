// F1 Faceamento, #diameter. Replay only measured input, focus and blur states.
// "click" is a final field observation. This does not replay the CAM command.
// The JSON does not contain painted glyphs. Presentation has separate Rust checks.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const bundle='39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49';
const root=path.resolve(import.meta.dirname,'../..');
const measured=path.join(root,'artifacts/131/validity/measured');
const dir=path.join(root,'artifacts/131/diameter-state');
const opts={cwd:root,windowsHide:true,encoding:'utf8'};
const hash=data=>createHash('sha256').update(data).digest('hex');
const report=JSON.parse(fs.readFileSync(path.join(measured,'report.json'),'utf8'));
assert.equal(report.sha,sha);
assert.equal(report.bundle,bundle);
execFileSync('git',['diff','--quiet',sha,'--','src/ui/unit-fields.js','src/ui/units.js','src/index.html'],opts);
fs.mkdirSync(dir,{recursive:true});
const exe=name=>path.join(dir,name+(process.platform==='win32'?'.exe':''));
const adapter='native/examples/diameter_state.rs';
const flags=['--edition=2021','-Dwarnings',adapter];
execFileSync('rustc',[...flags,'--test','-o',exe('unit')],opts);
console.log(execFileSync(exe('unit'),[],opts).trim());
execFileSync('rustc',[...flags,'-o',exe('replay')],opts);

const modes=['classic','landscape','portrait'];
const names=['fraction','division','empty','zero','arrows','spinner','paste'];
assert.deepEqual(report.runs.map(r=>r.id).sort(),modes.flatMap(mode=>names.map(name=>mode+'-'+name)).sort());
const flagsKey=['valid','badInput','rangeUnderflow','rangeOverflow','stepMismatch','valueMissing','customError'];
const observations=[];
let stageCount=0, inputCount=0;
for(const run of report.runs){
 assert.equal(run.failure,null);
 const bytes=fs.readFileSync(path.join(measured,run.id+'.json'));
 assert.equal(hash(bytes),run.record,run.id);
 const d=JSON.parse(bytes);
 assert.equal(d.id,run.id);
 assert.equal(d.sha,sha);
 assert.equal(d.bundle,bundle);
 assert.equal(d.mode+'-'+d.name,run.id);
 assert.equal(d.simulatedPaste,d.name==='paste');
 const commands=['focus'];
 const stages={focus:0};
 if(d.simulatedPaste)commands.push('paste\t'+d.text);
 else if(!d.text)commands.push('input\t');
 else for(let n=1;n<=d.text.length;n++)commands.push('input\t'+d.text.slice(0,n));
 if(['arrows','spinner'].includes(d.name)){
  stages.typed=commands.length-1;
  stages.up=commands.push('up')-1;
  commands.push('down');
 }
 stages.entry=commands.length-1;
 stages.tab=commands.push('tab')-1;
 stages.click=commands.push('read')-1;
 assert.deepEqual(Object.keys(stages),run.stages);
 assert.deepEqual(run.stages,Object.keys(d.steps));
 const stdout=execFileSync(exe('replay'),[],{...opts,input:commands.join('\n')+'\n'});
 const lines=stdout.split(/\r?\n/);
 assert.equal(lines.pop(),'');
 assert.equal(lines.length,commands.length);
 const rows=lines.map(line=>{
  const cols=line.split('\t');
  assert.equal(cols.length,14);
  const [focused,type,raw,canonical,number]=cols;
  const validity=Object.fromEntries(flagsKey.map((key,i)=>[key,cols[5+i]==='true']));
  return {focused:focused==='true',type,raw,canonical,number,validity,message:cols[12],presentation:cols[13]};
 });
 const rawEvents=d.events.filter(e=>e.id==='diameter'&&e.type==='input').map(e=>e.raw);
 assert.deepEqual(rows.slice(1,stages.tab).map(r=>r.raw),rawEvents,run.id+' raw input events');
 inputCount+=rawEvents.length;
 for(const [key,index] of Object.entries(stages)){
  const {focus,field}=d.steps[key];
  const {type,raw,canonical,number,validity,message}=field;
  assert.deepEqual([field.initial,field.min,field.max,field.step,field.required,field.readOnly,field.disabled],
   ['4','0.1','','0.1',false,false,false]);
  const {presentation,...actual}=rows[index];
  assert.deepEqual(actual,{focused:focus.id==='diameter',type,raw,canonical,number,validity,message},run.id+' '+key);
  observations.push({id:run.id,record:run.record,stage:key,...actual,rustPresentation: presentation});
  stageCount++;
 }
}
const summary={sha,bundle,browser:report.browser,runs:report.runs.length,stageCount,inputCount,
 sourceHashes:Object.fromEntries(['native/src/length.rs','native/src/editor/diameter.rs',adapter,'tests/parity/diameter-state.mjs']
  .map(file=>[file,hash(fs.readFileSync(path.join(root,file)))]))};
fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({...summary,observations},null,2)+'\n');
console.log(JSON.stringify(summary));
