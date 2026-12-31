// Compare all 27 reference states per renderer. The reference and the entire
// candidate frame are immutable. The second rectangle is the focused field.
'use strict';
const {join,dirname,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const {compare}=require('./add-check.cjs');
const {source}=require('./typed-check.cjs');
const out=resolve(__dirname,'../../artifacts/131/typed-check');
const read=name=>fs.readFileSync(join(out,name));
const hash=data=>createHash('sha256').update(data).digest('hex');
function keep(name,bytes){
 const file=join(out,name);
 if(fs.existsSync(file))assert.ok(bytes.equals(read(name)),name);
 else fs.writeFileSync(file,bytes,{flag:'wx'});
}
const web=JSON.parse(read('report.json'));
assert.equal(web.runs.length,12);
const report={sha:web.sha,web:hash(read('report.json')),dpr:1,frames:[],pairs:{}};
for(const mode of ['classic','landscape','portrait'])for(const kind of ['same','return']){
 const records=source(mode,kind);
 for(const [stage,ref] of Object.entries(records)){
  const [width,height,scale]=ref.viewport;
  assert.equal(scale,1);
  for(const engine of ['windows','auto','absent']){
   let actual;
   if(engine==='windows')actual=read('windows-'+ref.name+'.png');
   else{
    const run=web.runs.find(r=>r.mode===mode&&r.scenario===kind&&r.route===engine);
    assert.ok(run.passed&&run.errors.length===0);
    const s=run.edited.samples.find(r=>r.stage===stage);
    assert.equal(s.reference,ref.png);
    assert.deepEqual(s.state,ref.changes);
    const name=run.pristine[stage]?.file||[engine,mode,kind,stage].join('-')+'.png';
    actual=read(name);
    assert.equal(hash(actual),s.hash);
   }
   const key=ref.focus==='flutes'?'flutes':stage==='tool'?'generate':'save-operation';
   const diff=compare(ref.image,actual,ref.controls[key].box);
   report.frames.push({mode,kind,stage,engine,source:ref.png,actual:hash(actual),key,diff});
   if(stage==='edited'&&kind==='return'&&engine===({classic:'windows',landscape:'auto',portrait:'absent'})[mode]){
    const pair=new PNG({width:width*2,height});
    for(const [i,src] of [ref.image,actual].entries()){
     const p=PNG.sync.read(src);
     assert.deepEqual([p.width,p.height],[width,height]);
     PNG.bitblt(p,pair,0,0,width,height,i*width,0);
    }
    const bytes=PNG.sync.write(pair);
    const name='Oficina-CAM-131-Tab-D4-'+mode+'.png';
    keep(name,bytes);
    report.pairs[name]={engine,width,height,hash:hash(bytes)};
   }
  }
 }
}
assert.equal(report.frames.length,81);
report.different=report.frames.filter(x=>x.diff.changed>0).length;
report.focus=report.frames.filter(x=>x.key==='flutes').length;
report.focusDifferent=report.frames.filter(x=>x.key==='flutes'&&x.diff.buttonChanged>0).length;
keep('visual.json',Buffer.from(JSON.stringify(report,null,2)+'\n'));
const {frames,...summary}=report;
console.log(summary,hash(read('visual.json')));
if(!process.argv.includes('--measure'))assert.equal(report.different,0);
