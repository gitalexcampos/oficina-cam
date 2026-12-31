// Screen-by-screen strict comparison. The tool cannot change the reference.
// Paired images are full RGBA copies of the two inputs without resampling.
'use strict';
const {join, dirname, resolve} = require('node:path');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const {compare} = require('./add-check.cjs');
const root = resolve(__dirname,'../../artifacts/131');
const original = join(root,'default-face/reference');
const output = join(root,process.argv.includes('--ribbon')?'default-ribbon':process.argv.includes('--frame')?'default-frame':'default-check');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = (path,digest) => {
  const bytes = fs.readFileSync(path);
  if(digest)assert.equal(hash(bytes),digest);
  return bytes;
};
const keep = (name,bytes) => {
  const path=join(output,name);
  if(fs.existsSync(path))assert.ok(read(path).equals(bytes),'preserve the earlier result in '+name);
  else fs.writeFileSync(path,bytes,{flag:'wx'});
};
const src = JSON.parse(read(join(original,'report.json'),'9ce2afb77b64a6a6b2aab7ad08d2686b43f2dd8497267f58271745e6a08153ca'));
const web = JSON.parse(read(join(output,'report.json')));
assert.equal(web.sha,src.sha);
assert.equal(web.runs.length,6);
const report = {sha:src.sha,web:hash(read(join(output,'report.json'))),scale:1,frames:[],pairs:{}};
for(const {variant:mode,stages,width,height} of src.runs){
  for(const step of ['tool','draft','saved']){
    const meta=stages.find(s=>s.stage===step);
    const picture=read(join(original,mode+'-'+step+'.png'),meta.png);
    const data=JSON.parse(read(join(original,mode+'-'+step+'.json'),meta.json));
    const {controls}=data;
    const target=controls[step==='tool'?'generate':'save-operation'].box;
    for(const engine of ['windows','auto','absent']){
      let right;
      if(engine==='windows')right=read(join(output,['windows',mode,step].join('-')+'.png'));
      else {
        const run=web.runs.find(r=>r.mode===mode&&r.route===engine);
        assert.ok(run.passed);
        const captured=run.pristine[step];
        assert.equal(captured.referenceHash,meta.png);
        right=read(join(output,captured.file),captured.hash);
      }
      const diff=compare(picture,right,target);
      report.frames.push({mode,step,engine,source:meta.png,actual:hash(right),diff});
      if(step==='draft' && engine===({classic:'windows',portrait:'absent',landscape:'auto'})[mode]){
        const pair=new PNG({width:width*2,height});
        for(const [index,source] of [picture,right].entries()){
          const input=PNG.sync.read(source);
          assert.deepEqual([input.width,input.height],[width,height]);
          PNG.bitblt(input,pair,0,0,width,height,index*width,0);
        }
        const suffix=process.argv.includes('--ribbon')?'Faixa':process.argv.includes('--frame')?'Estrutura':'Inicial';
        const name='Oficina-CAM-131-'+suffix+'-D4-'+mode+'.png';
        const bytes=PNG.sync.write(pair);
        keep(name,bytes);
        report.pairs[name]={engine,hash:hash(bytes)};
      }
    }
  }
}
assert.equal(report.frames.length,27);
report.mismatches=report.frames.filter(s=>s.diff.changed>0).length;
keep('visual.json',Buffer.from(JSON.stringify(report,null,2)+'\n'));
console.log(report.mismatches,'divergent frames',report.pairs);
if(!process.argv.includes('--measure'))assert.equal(report.mismatches,0);
