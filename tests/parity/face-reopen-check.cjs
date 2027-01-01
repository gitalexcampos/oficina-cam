// F0/F3: sole source of UI actions is the offline main trace, including real scroll offsets.
// OFICINA_REOPEN_RUN=N node tests/parity/face-reopen-check.cjs --prepare [--dry-run] | --web | --measure
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const {resolve,join,dirname} = require('node:path');
const pair = require('./viewport-pair.cjs');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const reference = '988de4032fbc54babbff4a4b68ec4eee085859b38b03df4c627d29e6d9d7616a';
const saved = '09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee';
const viewHashes = {
 classic:'32bcf9202a470c73228bad275c26f3bc154f2e5b9fd39f075fa32f008863d79a',
 landscape:'e29256925da1e88adf05504e56994e456f3c9f4fa95654a324528c190a2709c0',
 portrait:'ea2e24d0addd067ca26c52484e67101534f964bf7c5033c8d951784aaf678e13'
};
const labels = ['status','treeName','detail','badge','timing','recalc','heading','current','label','close','estimate','auto'];
const boxes = ['project','open','tree','scroll','model','row','recalc','dialog','close','canvas','footer','progress'];
const root = resolve('artifacts/131'), number = process.env.OFICINA_REOPEN_RUN;
assert.match(number ?? '',/^[1-9]\d*$/);
const dir = join(root,'face-reopen','run-'+number);
const get = name=>fs.readFileSync(join(dir,name));
const put = (name,content)=>fs.writeFileSync(join(dir,name),content,{flag:'wx'});
const hash = data=>createHash('sha256').update(data).digest('hex');
const ref = name=>fs.readFileSync(join(root,'face-reopen/reference',name));
function sealed(name,expected) {
 const data = fs.readFileSync(join(root,name));
 assert.equal(hash(data),expected,name);
 return data;
}
const trace = JSON.parse(sealed('face-reopen/reference/report.json',reference));
assert.equal(trace.sha,sha);
assert.equal(trace.script,hash(fs.readFileSync(join(__dirname,'face-reopen-reference.cjs'),'utf8').replaceAll('\r\n','\n')));
const dockHash = 'a013457f514f3623944280dc37af294b8c2776fd2a99d202d5040d11c50f749c';
const dock = JSON.parse(sealed('save-dock/report.json',dockHash));
assert.equal(dock.sha,sha);
assert.equal(dock.browser,trace.browser);
assert.deepEqual(trace.runs.map(run=>run.mode),Object.keys(viewHashes));

function prepare(run) {
 const {mode,width,height,touch,tape,states} = run;
 assert.ok(run.passed && !run.errors.length);
 assert.deepEqual([width,height],dock.fixtures[mode].size);
 assert.equal(touch,mode!=='classic');
 const {request,draft} = dock.fixtures[mode];
 const route = mode==='portrait'?'absent':'auto';
 const previous = dock.runs.find(r=>r.mode===mode && r.route===route);
 assert.ok(previous?.passed && !previous.errors.length && previous.traces[0].output===draft);
 const files = {
  request:sealed('save-dock/'+mode+'.request',request),
  view:sealed('save-dock/'+mode+'.view',viewHashes[mode]),
  project:sealed('project-oracle/sample/'+mode+'-before.ofcam','8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08'),
  copy:sealed('ref-'+mode+'/demo.ofcam',saved)
 };
 // The oracle stays in Node. Only the original input and UI-accepted file reach the candidate.
 const oracle = sealed('save-dock/'+mode+'-draft.oracle',draft);
 const original = JSON.parse(sealed('ref-'+mode+'/report.json',trace.references['ref-'+mode]));
 assert.deepEqual([original.app,original.browser,original.project],[trace.bundle,trace.browser,saved]);
 assert.deepEqual(original.before,original.after);
 const document = JSON.parse(files.copy);
 assert.deepEqual([document.format,document.version,document.operations.length],['oficina-cam-project',2,1]);
 assert.equal(document.operations[0].result,undefined);
 assert.equal(run.file.hash,saved);
 const order = ['clean',...(touch?['project']:[]),'cancelled','chooser','opened','scrolled','done','returned'];
 assert.deepEqual(states.map(s=>s.state),order);
 assert.deepEqual(tape.map(e=>e.state),order.slice(1));
 const lines = ['clean'];
 for (const [i,e] of tape.entries()) {
  const before=states[i], after=states[i+1];
  if (e.type==='file') {
   assert.deepEqual([e.state,e.control,e.name,e.hash],['opened','file','Controle131.ofcam',saved]);
   assert.ok(after.events.some(v=>v.type==='change' && v.control==='file' && v.files===1));
   lines.push('opened file');
   continue;
  }
  const target=before.nodes[e.control];
  assert.deepEqual(target.center,e.center,e.state);
  const [x,y]=e.center;
  assert.ok(target.visible && x>=0 && x<width && y>=0 && y<height,e.state);
  if (e.type==='wheel') {
   assert.ok(after.events.some(v=>v.type==='wheel' && v.trusted && v.dy===e.dy));
   assert.ok(!before.nodes.recalc.hit && after.nodes.recalc.hit);
   lines.push([e.state,e.type,x,y,e.dy].join(' '));
   continue;
  }
  assert.ok(target.hit && !target.disabled && e.type===(touch?'tap':'click'),e.state);
  assert.ok(after.events.some(v=>v.trusted && v.control===e.control && v.type==='click' &&
   v.point.every((n,j)=>Math.abs(n-e.center[j])<1)),e.state);
  if (e.control==='open') assert.ok(after.events.some(v=>v.control==='file' && v.type==='click' && v.activation));
  lines.push([e.state,e.type,x,y].join(' '));
 }
 for (const s of states) {
  assert.deepEqual(s.screen,[width,height,1]);
  assert.equal(hash(ref(s.shot.file)),s.shot.hash);
  assert.ok(s.offline && !s.flags.running && !s.flags.active && !s.flags.worker && !s.flags.io);
  if (!s.operation) continue;
  assert.equal(s.project.hash,saved);
  assert.deepEqual(s.operation.parameters,document.operations[0].parameters);
  assert.equal(s.operation.params,original.before.params);
  if (s.operation.count) {
   assert.equal(s.operation.paths,original.before.paths);
   assert.deepEqual([s.operation.count,s.operation.points],[1,146]);
  } else assert.equal(s.operation.paths,null);
 }
 return {run,files,oracle,actions:lines.join('\n')+'\n',backend:previous.backend,route};
}

function expected(s) {
 const {project:p,operation:op,nodes:n,flags,focus,state} = s;
 const phase = ({project:'clean',cancelled:'clean',scrolled:'opened'})[state] ?? state;
 const focused = ['','ribbon-project-open','recalc-dialog-close','tree-model'].indexOf(focus.id);
 assert.ok(focused>=0);
 const passes = op?.count ? Number(n.detail.text.match(/(\d+) passes$/u)[1]) : 0;
 const values = [p.revision,p.version,p.session,p.edits,+p.dirty,+(p.count>0 && !op.count),+p.handle,p.tabs.length,
  p.count,op?.id??0,op?.diameter??0,+(op?.selected??false),op?.count??0,op?.points??0,passes,+(p.session===1),
  +(flags.dock==='tree'),focused,+(focused!==0 && focus.ring),+n.dialog.open,+n.recalc.hit,
  n.scroll.scroll[1],n.scroll.scroll[3],n.scroll.scroll[5],
  ...boxes.flatMap(k=>n[k]?.visible?n[k].box:[-1,-1,-1,-1])];
 assert.ok(values.length===72 && values.every(Number.isFinite),state);
 const text = labels.map(k=>n[k]?.visible?n[k].text:'');
 assert.ok(text.every(v=>typeof v==='string' && !/[\t\n\r|]/.test(v)),state);
 return {phase,values,text};
}

function measure(test,route,PNG) {
 const {run,files,oracle}=test, {mode,states}=run;
 const lines = get(mode+'.'+route+'.txt').toString().replace(/\r?\n$/,'').split(/\r?\n/);
 assert.equal(lines.length,states.length);
 return states.map((s,i)=>{
  const {state}=s, stem=mode+'-'+state+'.'+route;
  const parts=lines[i].split('|');
  assert.equal(parts.length,4,stem);
  const [id,phase,raw,words]=parts;
  assert.equal(id,state);
  const nums=raw.split(' '), values=nums.map(Number), text=words.split('\t');
  const target=expected(s);
  assert.ok(nums.every(Boolean) && values.length===target.values.length && values.every(Number.isFinite),stem);
  assert.equal(text.length,labels.length,stem);
  const differences=[];
  if (phase!==target.phase) differences.push(['phase',target.phase,phase]);
  target.values.forEach((v,j)=>{if (v!==values[j]) differences.push([j,v,values[j]]);});
  target.text.forEach((v,j)=>{if (v!==text[j]) differences.push([labels[j],v,text[j]]);});
  const bytes={};
  function check(kind,source) {
   const data=get(stem+'.'+kind);
   bytes[kind]={length:data.length,hash:hash(data)};
   if (!source.equals(data)) differences.push([kind,hash(source),bytes[kind].hash]);
  }
  if (s.operation) check('ofcam',files.copy);
  if (s.operation?.count) check('preview',oracle);
  const shot=pair({ref,get,put,hash,PNG},'FaceReopen',stem,s.shot);
  assert.deepEqual([shot.width,shot.height],[run.width,run.height]);
  if (differences.length) console.log('DRIFT',stem,differences.length,differences.slice(0,12));
  return {state,phase,values,text,differences,bytes,shot};
 });
}

async function main() {
 const [action,option,...rest]=process.argv.slice(2);
 assert.ok(!rest.length && ['--prepare','--web','--measure'].includes(action));
 assert.ok(!option || (option==='--dry-run' && action==='--prepare'));
 const tests=trace.runs.map(prepare);
 const dry=option==='--dry-run';
 if (action==='--prepare' && !dry) fs.mkdirSync(dir,{recursive:true});
 if (!dry) assert.ok(fs.lstatSync(dir).isDirectory());
 for (const test of tests) {
  const {mode,states}=test.run;
  states.forEach(expected);
  const file=mode+'.actions';
  if (action==='--prepare') {
   if (!dry) put(file,test.actions);
   console.log(mode,states.length,'states, 72 fields, 12 labels',hash(test.actions),dry?'dry-run':'prepared');
  } else assert.equal(get(file).toString(),test.actions);
 }
 if (action==='--prepare') return;
 if (action==='--web') return require('./face-reopen-web.cjs')({tests,reference,sha,get,put,hash,dir});
 const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
 const web=JSON.parse(get('web.json'));
 assert.deepEqual([web.sha,web.reference,web.browser],[sha,reference,trace.browser]);
 assert.deepEqual(web.runs.map(r=>r.mode),tests.map(t=>t.run.mode));
 assert.equal(web.assets['/command_web_bg.wasm'],hash(get('command_web_bg.wasm')));
 assert.equal(web.assets['/command_web.js'],hash(get('command_web.js')));
 const result={sha,reference,dockHash,labels,boxes,web:hash(get('web.json')),runs:[],divergent:0};
 for (const [i,test] of tests.entries()) {
  const browser=web.runs[i];
  assert.ok(browser.passed && !browser.errors.length && browser.backend===test.backend);
  assert.equal(browser.log,hash(get(test.run.mode+'.web.txt')));
  assert.deepEqual(browser.states.map(row=>row.state),test.run.states.map(s=>s.state));
  for (const row of browser.states) {
   const stem=test.run.mode+'-'+row.state+'.web';
   assert.equal(row.image,hash(get(stem+'.png')),stem);
   if (['opened','scrolled','done','returned'].includes(row.state)) {
    assert.equal(row.document,hash(get(stem+'.ofcam')),stem);
   }
   if (row.state==='done' || row.state==='returned') assert.equal(row.preview,hash(get(stem+'.preview')),stem);
  }
  for (const route of ['native','web']) {
   const fresh=get(test.run.mode+'-saved.'+route+'.ofcam');
   assert.ok(fresh.equals(test.files.copy),test.run.mode+' '+route+': wrong named copy');
   const source={length:fresh.length,hash:hash(fresh)};
   if (route==='web') {
    assert.equal(browser.save.hash,source.hash);
    assert.equal(browser.save.recovery,source.hash);
    assert.deepEqual(browser.save.build,{wasm:web.assets['/command_web_bg.wasm'],js:web.assets['/command_web.js']});
    assert.equal(browser.save.report,hash(get('save-web/'+test.run.mode+'/report.json')));
    assert.equal(browser.save.preview,hash(test.oracle));
    assert.equal(browser.save.backend,browser.backend);
    assert.equal(browser.save.bytes,fresh.length);
    assert.equal(browser.save.filename,test.run.file.suggested);
   }
   const states=measure(test,route,PNG);
   for (const s of states) {
    if (s.bytes.ofcam) assert.deepEqual(s.bytes.ofcam,source,test.run.mode+' '+route+' '+s.state);
   }
   const divergent=states.filter(s=>s.differences.length).length;
   result.divergent+=divergent;
   result.runs.push({mode:test.run.mode,route,source,states,divergent});
   console.log(test.run.mode,route,states.length,'states',divergent,'divergent');
  }
 }
 put('measure.json',JSON.stringify(result,null,2)+'\n');
 assert.equal(result.divergent,0,'face reopening discrepancies');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
