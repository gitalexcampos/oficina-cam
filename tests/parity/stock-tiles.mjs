// @ts-check
// Compare indexed stock geometry, not pixels. Both probes consume the same
// f64 input on the local machine. Only the comparator sees reference meshes.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {endianness} from 'node:os';
import {stockRendererChunks} from '../../src/simulation/stock-renderer.js';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(endianness(),'LE');
execFileSync('git',['diff','--exit-code',sha,'--','src','tests/auto/simulation/stock-renderer.test.mjs'],{windowsHide:true});
const root='native/target/';
const exe=root+'debug/examples/stock_tiles.exe';
const wasm=readFileSync(root+'wasm32-unknown-unknown/debug/examples/stock_tiles_web.wasm');
const module=await WebAssembly.compile(wasm);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const api=/** @type {any} */ ((await WebAssembly.instantiate(module)).exports);
const records=[];

function pausedStock(){
  // The original paused app ran the Canvas fallback. Its heights are an
  // input oracle only. Generate the GPU mesh from the frozen JS code below.
  const folder='artifacts/131/detail-scene/';
  const bytes=readFileSync(folder+'reference/report.json');
  assert.equal(hash(bytes),'a4674268a54d91f64965bbe1722f9ce146055157623a424af566084605337e7f');
  const report=JSON.parse(bytes.toString('utf8'));
  assert.equal(report.sha,sha);
  const runs=report.runs.filter(r=>r.mode==='classic'&&r.route==='parallel');
  assert.equal(runs.length,1);
  const {data,passed,errors}=runs[0];
  assert.equal(passed,true);
  assert.deepEqual(errors,[]);
  assert.deepEqual([data.paused,data.kind,data.webgl],[true,'cut',false]);
  const {grid}=data;
  assert.deepEqual([grid.nx,grid.ny,grid.region.id,grid.quality],[576,576,'i1','finish']);
  assert.equal(data.heightCount,grid.nx*grid.ny);
  const raw=readFileSync(folder+'run-3/windows-classic-parallel.heights');
  assert.equal(raw.length,8*data.heightCount);
  assert.equal(hash(raw),data.heights);
  const heights=Float64Array.from({length:data.heightCount},(_,k)=>raw.readDoubleLE(8*k));
  assert.equal(hash(heights),data.heights);
  console.log('paused input',data.heights,'time',data.time);
  return {...grid,heights};
}

function stock(nx,ny,fn,dx=1,dy=1){
  return {nx,ny,dx,dy,x0:-2,y0:3,bottom:-20,
    heights:Float64Array.from({length:nx*ny},(_,k)=>fn(k%nx,Math.floor(k/nx)))};
}

function web(input){
  const ptr=api.reserve(input.length/8);
  new Uint8Array(api.memory.buffer,ptr,input.length).set(input);
  const length=api.start();
  // start may grow memory. Copy the current view before the next reserve.
  const address=api.bytes();
  return Buffer.from(new Uint8Array(api.memory.buffer,address,length));
}

function compare(label,actual,parts){
  let offset=0;
  for(const {tile,kind,bytes} of parts){
    const block=actual.subarray(offset,offset+bytes.length);
    if(!block.equals(bytes)){
      const k=bytes.findIndex((b,i)=>block[i]!==b);
      const begin=Math.floor(k/4)*4;
      const view=buf=>buf.subarray(begin,begin+4).toString('hex');
      assert.fail(label+' tile '+tile+' '+kind+' byte '+k+' stream '+(offset+k)+
        ' expected LE '+view(bytes)+' actual '+view(block));
    }
    offset+=bytes.length;
  }
  assert.equal(actual.length,offset,label+' trailing bytes');
}

function check(name,s,tileSize,expectWide=false){
  const {nx,ny,dx,dy,x0,y0,bottom,heights}=s;
  const input=Buffer.concat([Buffer.from(new Float64Array([nx,ny,dx,dy,x0,y0,bottom,tileSize]).buffer),
    Buffer.from(heights.buffer,heights.byteOffset,heights.byteLength)]);
  const before=hash(heights);
  const parts=[];
  let centers=0,tiles=0,vertices=0,indices=0,wide=0,walls=0,length=0;
  const digest=createHash('sha256');
  for(const t of stockRendererChunks(s,tileSize)){
    const width=t.indices.BYTES_PER_ELEMENT;
    assert.ok(width===2||width===4);
    assert.equal(width,t.vertices.length/6<=65535?2:4);
    const header=new Uint32Array([t.tx,t.ty,t.tw,t.th,t.centerCount,t.wallTriangles,t.vertices.length,t.indices.length,width]);
    for(const [kind,array] of Object.entries({header,vertices:t.vertices,indices:t.indices})){
      const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
      parts.push({tile:t.tx+','+t.ty,kind,bytes});
      length+=bytes.length;
      digest.update(bytes);
    }
    centers+=t.centerCount;
    tiles++;
    vertices+=t.vertices.length/6;
    indices+=t.indices.length;
    walls+=t.wallTriangles;
    if(width===4)wide++;
  }
  assert.equal(hash(heights),before);
  assert.equal(centers,nx*ny);
  const step=Math.max(1,Math.min(tileSize,128));
  assert.equal(tiles,Math.ceil(nx/step)*Math.ceil(ny/step));
  assert.equal(wide>0,expectWide,name+' index width');
  const label=name+'/'+tileSize;
  const native=execFileSync(exe,[],{input,maxBuffer:length+65536,windowsHide:true});
  compare('Windows '+label,native,parts);
  const local=web(input);
  compare('Wasm '+label,local,parts);
  const geometry=digest.digest('hex');
  assert.equal(hash(native),geometry);
  assert.equal(hash(local),geometry);
  const record={label,input:hash(input),tiles,centers,vertices,indices,walls,wide,length,geometry};
  records.push(record);
  console.log('PASS Windows + local Wasm',JSON.stringify(record));
}

// tests/auto/simulation/stock-renderer.test.mjs:6-32 plus exact seams,
// a one-cell cube, partial last rows/columns and both index formats.
check('cube',stock(1,1,()=>-19),128);
check('at-bottom',stock(1,1,()=>-20),1);
check('flat',stock(3,2,()=>4),128);
check('ramp',stock(8,7,(i,j)=>.4*(i+.5)*.2-.2*(j+.5)*.7,.2,.7),3);
check('ledge',stock(6,5,i=>i<3?8:0),3);
check('peak',stock(5,5,(i,j)=>i===2&&j===2?10:0),2);
check('pit',stock(5,5,(i,j)=>i===2&&j===2?-10:0),2);
check('saddle',stock(2,2,(i,j)=>[[0,4],[4,8]][j][i]),1);
check('junction',stock(6,4,(i,j)=>j<2?0:i<3?8:4),2);
check('narrow',stock(1,131,(_,j)=>j/10),48);
check('threshold',stock(6,1,i=>[0,2,2,4.000001,4.000001,0][i]),0);
const seam=stock(260,40,(i,j)=>.01*Math.sin(i/3)+.01*Math.cos(j/4));
seam.heights[20*seam.nx+100]-=.001;
seam.heights[20*seam.nx+127]-=3;
const board=stock(128,128,(i,j)=>(i+j)%2?8:0);
const paused=pausedStock();
for(const size of [48,128]){
  check('local-cut',seam,size);
  check('edge-127-128',stock(131,130,(i,j)=>i<128?(j<128?8:0):(j<128?0:8)),size);
  check('checkerboard',board,size,size===128);
  check('paused-parallel',paused,size);
}
console.log('PASS',JSON.stringify({sha,windows:hash(readFileSync(exe)),wasm:hash(wasm),
  cases:records.length,tiles:records.reduce((n,r)=>n+r.tiles,0),bytesPerTarget:records.reduce((n,r)=>n+r.length,0),
  reference:hash(JSON.stringify(records))}));
