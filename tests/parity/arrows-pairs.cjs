// Unscaled, unmasked RGBA pairs for the Tab state after a click or tap.
'use strict';
const {join,dirname,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const root=resolve('artifacts/131'),out=join(root,'arrow-touch');
const results=JSON.parse(fs.readFileSync(join(out,'arrow-visual.json')));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const [mode,engine] of Object.entries({classic:'windows',landscape:'auto',portrait:'absent'})){
 const name=[engine,mode,'tab'].join('-')+'.png';
 const row=results.frames.find(f=>f.name===name);
 const a=fs.readFileSync(join(root,'numeric-arrows/reference',mode+'-tab.png')),b=fs.readFileSync(join(out,name));
 assert.equal(digest(a),row.source);assert.equal(digest(b),row.hash);
 const lhs=PNG.sync.read(a),rhs=PNG.sync.read(b);
 const {width,height}=lhs;
 assert.deepEqual([rhs.width,rhs.height],[width,height]);
 const image=new PNG({width:2*width,height});
 PNG.bitblt(lhs,image,0,0,width,height,0,0);
 PNG.bitblt(rhs,image,0,0,width,height,width,0);
 const pair=PNG.sync.write(image);
 const file=join(out,'Oficina-CAM-131-Setas-'+mode+'.png');
 if(fs.existsSync(file))assert.ok(fs.readFileSync(file).equals(pair));
 else fs.writeFileSync(file,pair,{flag:'wx'});
 console.log(mode,digest(pair));
}
