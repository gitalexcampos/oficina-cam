// Build a trusted local test request independently of the serialized expected
// Worker output. No JS geometry or reference segment data enters the renderer.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const root='artifacts/131/face-command/reference/';
const read=name=>JSON.parse(fs.readFileSync(root+name+'.json','utf8'));
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function scalar(n){
 const b=Buffer.alloc(8);
 b.writeDoubleBE(n);
 return b.toString('hex');
}
function encode(v){
 if(typeof v==='string'){
  assert.doesNotMatch(v,/\s/);
  return ':'+v;
 }
 if(typeof v==='boolean')return String(v);
 if(Array.isArray(v)){assert.deepEqual(v,[]);return '[]';}
 assert.ok(Number.isFinite(v));
 return scalar(v);
}

function expected(preview){
 const {count,motionCount,simplified,coordinates,categories,motions}=preview;
 assert.equal(simplified,false);
 const kinds=categories.values;
 assert.equal(kinds.length,count);
 assert.equal(motions.values.length,count);
 assert.equal(coordinates.values.length,6*count);
 const bytes=Buffer.alloc(12+53*count);
 bytes.writeUInt32LE(count,0);
 bytes.writeUInt32LE(motionCount,4);
 bytes.writeUInt32LE(count,8);
 const grouped=[[0,-1,0,1,1,-1,1,1],[],[]];
 for(let i=0;i<count;i++){
  const offset=12+53*i;
  bytes.writeUInt32LE(motions.values[i],offset);
  bytes[offset+4]=kinds[i];
  const points=coordinates.values.slice(6*i,6*i+6);
  points.forEach((v,j)=>bytes.writeDoubleLE(v,offset+5+j*8));
  grouped[kinds[i]].push(...points);
 }
 return Buffer.concat([bytes,Buffer.from(Float32Array.from(grouped.flat()).buffer)]);
}

function command(mode,stage,sha){
 const rec=read(mode+'-'+stage);
 const report=read('report');
 const ref=report.runs.find(r=>r.variant===mode).stages.find(s=>s.stage===stage);
 const {request,reply}=rec.worker;
 const {p,model}=request;
 assert.equal(rec.sha,sha);
 assert.equal(report.sha,sha);
 assert.equal(rec.click.trusted,true);
 assert.equal(digest(p),ref.resolved);
 assert.equal(digest(reply.result),ref.result);
 assert.deepEqual(reply.result,rec.appResult);
 assert.deepEqual(request.fixtures,[]);
 assert.equal(model.triangles.length,1152);
 const r=reply.result;
 assert.deepEqual(r.origin.position,[0,0,0]);
 assert.deepEqual(r.origin.axes,[[1,0,0],[0,1,0],[0,0,1]]);
 assert.equal(r.paths.length,1);
 assert.deepEqual(r.pathEntryHeights,[p.safe]);
 assert.deepEqual(r.pathRetractHeights,[p.safe]);
 for(const k of ['directLinks','localEntries','localRetracts','loopArcs','loopSegments'])assert.equal(r.links[k],0);
 assert.equal(r.motionOptimization.linearPointsRemoved,0);
 for(const key of ['pathArcs','pathRampEnds','pathDirectLinks','pathContinuations','pathMicroLifts'])assert.ok(!(key in r));
 const line=Buffer.from(['sweep','xyz','mesh',0,...model.size.map(scalar),
  ...Object.entries(p).map(([k,v])=>k+'='+encode(v))].join(' '));
 return {line,oracle:expected(reply.preview)};
}
module.exports={command,expected};
