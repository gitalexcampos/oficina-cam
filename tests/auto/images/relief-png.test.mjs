import assert from 'node:assert/strict';
import {crc32,deflateSync} from 'node:zlib';
import {decodeReliefPNG16,sampleReliefPNG16} from '../../../src/images/relief-png.js';
import {grayPNG16} from '../../../src/images/relief-core.js';

function chunk(tag,content){
 const data=Buffer.concat([Buffer.from(tag),content]);
 const bytes=Buffer.alloc(data.length+8);
 bytes.writeUInt32BE(content.length);
 data.copy(bytes,4);
 bytes.writeUInt32BE(crc32(data),bytes.length-4);
 return bytes;
}

function png(scan,{width=2,height=1,depth=16,color=0,interlace=0,extra=[]}={}){
 const header=Buffer.alloc(13);
 header.writeUInt32BE(width);
 header.writeUInt32BE(height,4);
 header.set([depth,color,0,0,interlace],8);
 const data=deflateSync(Buffer.from(scan));
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),...extra,
  chunk('IDAT',data.subarray(0,2)),chunk('IDAT',data.subarray(2)),chunk('IEND',Buffer.alloc(0))]);
}
const values=map=>Array.from(map,z=>Math.round(65535*z));
const raw=Uint16Array.of(0,1,2,255,256,257,32767,32768,32769,65533,65534,65535);
const heights=Float32Array.from(raw,n=>n/65535);
const encoded=grayPNG16(heights,4,3);
const decoded=await decodeReliefPNG16(encoded);
assert.deepEqual(decoded,{width:4,height:3,heights});
const full=sampleReliefPNG16(decoded,null,4,3);
assert.deepEqual(grayPNG16(full,4,3),encoded);
assert.notEqual(full,decoded.heights);
assert.deepEqual(values(sampleReliefPNG16(decoded,{x:1,y:1,w:2,h:2},2,2)),[257,32767,65533,65534]);
assert.deepEqual(values(sampleReliefPNG16(decoded,{x:2,y:0,w:1,h:1},2,2,true)),[65533,65533,65533,65533]);
const tiny=await decodeReliefPNG16(png([0,0,0,255,255]));
const middle=sampleReliefPNG16(tiny,null,3,2);
assert.deepEqual([...middle],[0,.5,1,0,.5,1]);

// Independent encoded predictors, spanning high and low bytes of two samples.
// All five output rows equal 0x1130, 0x2331.
const scan=[0,17,48,35,49, 1,17,48,18,1, 2,0,0,0,0, 3,9,24,9,1, 4,0,0,0,0];
const filtered=await decodeReliefPNG16(png(scan,{height:5}));
assert.deepEqual(values(filtered.heights),Array(5).fill([0x1130,0x2331]).flat());

// Top-left origin, rotated clockwise to match createImageBitmap's EXIF orientation.
const exif=chunk('eXIf',Buffer.from('49492a0008000000010012010300010000000600000000000000','hex'));
const rotated=await decodeReliefPNG16(png([0,0,1,0,2,0,3,0,0,4,0,5,0,6],{width:3,height:2,extra:[exif]}));
assert.deepEqual([rotated.width,rotated.height],[2,3]);
assert.deepEqual(values(rotated.heights),[4,1,5,2,6,3]);
assert.deepEqual(values(sampleReliefPNG16(rotated,{x:0,y:1,w:2,h:2},2,2)),[5,2,6,3]);

assert.equal(await decodeReliefPNG16(png([0,0,255],{depth:8})),null);
assert.equal(await decodeReliefPNG16(Uint8Array.of(255,216,255,217)),null);
await assert.rejects(decodeReliefPNG16(new ArrayBuffer(25*1024*1024+1)),/25 MB/);
await assert.rejects(decodeReliefPNG16(png([],{width:4_001,height:4_000})),/16 megapixels/);
for(const params of [{color:2},{interlace:1},{extra:[chunk('tRNS',Buffer.alloc(2))]}]){
 await assert.rejects(decodeReliefPNG16(png([],params)),/tons de cinza/);
}
const corrupt=png([0,0,1,0,2]);
corrupt[41]^=1;
for(const bad of [corrupt,png([5,0,1,0,2]),png([0,0]),png([0,0,1,0,2,0]),png([],{width:0}),png([]).subarray(0,-12)]){
 await assert.rejects(decodeReliefPNG16(bad),/inválido/);
}
for(const crop of [{x:-1,y:0,w:4,h:3},{x:2,y:2,w:3,h:2},{x:0,y:0,w:1.2,h:2}]){
 assert.throws(()=>sampleReliefPNG16(decoded,crop,2,2),/recorte/);
}
for(const size of [0,1,1.5,1026,NaN]){
 assert.throws(()=>sampleReliefPNG16(decoded,null,size,2),/grade/);
}
const nativeInflate=globalThis.DecompressionStream;
try{
 globalThis.DecompressionStream=undefined;
 await assert.rejects(decodeReliefPNG16(encoded.buffer),/descompressão/);
 assert.equal(await decodeReliefPNG16(png([0,1,2],{depth:8})),null);
}finally{globalThis.DecompressionStream=nativeInflate;}
console.log('PASS: 16-bit PNG round trip, filters, EXIF, crops, inversion, bounds, CRC and invalid input.');
