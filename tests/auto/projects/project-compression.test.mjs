import test from 'node:test';
import assert from 'node:assert/strict';
import {crc32} from 'node:zlib';
import {compressProjectText,decompressProjectText,PROJECT_COMPRESSION_CODEC,projectTextFits,projectTextChecksum} from '../../../src/projects/project-compression.js';

test('Project size limits count UTF-8 bytes across the fast bound and exact checks',()=>{
 for(const text of ['','a','ç','€','⚙️','𐍈','aç€𐍈','\ud800','\udfff']){
  for(let limit=0;limit<=3*text.length+1;limit++)assert.equal(projectTextFits(text,limit),Buffer.byteLength(text)<=limit);
 }
});

const invalid=/Dados compactados do projeto inválidos/;
const base64=data=>Buffer.from(data).toString('base64');
function roundtrip(text){
 const input=Buffer.from(text),record=compressProjectText(text);
 assert.equal(record.codec,PROJECT_COMPRESSION_CODEC);
 assert.equal(record.bytes,input.length);
 assert.equal(record.crc32,crc32(input));
 assert.equal(projectTextChecksum(text),record.crc32);
 assert.equal(decompressProjectText(record,input.length),text);
 assert.deepEqual(compressProjectText(text),record);
 if(record.bytes)assert.throws(()=>decompressProjectText(record,record.bytes-1),invalid);
 return record;
}

test('Setup compression preserves UTF-8, zero bytes, BOM, whitespace and empty strings exactly',()=>{
 assert.equal(projectTextChecksum('123456789'),0xcbf43926);
 for(const text of ['','\u0000',' ab\t\r\n','\uFEFFcafé','Ação, 日本語, 😺','𝄞','e\u0301','{"peça":"🔧"}'.repeat(8192)])roundtrip(text);
 for(const invalidText of [null,17,{},'\ud800','\udc00','a\ud800xy']){
  assert.throws(()=>compressProjectText(invalidText),invalid);
  assert.throws(()=>projectTextChecksum(invalidText),invalid);
 }
});

test('Setup compression handles literal/match length boundaries, overlapping runs, noisy data and long histories',()=>{
 let seed=317;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24;};
 const data=base64(Uint8Array.from({length:180000},random));
 for(const length of [1,4,11,12,13,14,15,16,18,19,20,24,25,26,269,270,271,524,525,526,12288,16384,65535,65536,65537,200000]){
  roundtrip(data.slice(0,length));
  roundtrip('x'.repeat(length));
 }
 const grid=JSON.stringify(Array.from({length:10000},(_,i)=>[i%42,0,9,12,13.5,14.75]));
 assert.ok(roundtrip(grid).data.length<grid.length/8);
 // Hand-assembled LZ4 block: four literals, eight bytes from distance 4,
 // then the last five literals. The match overlaps itself.
 const known={codec:PROJECT_COMPRESSION_CODEC,bytes:17,crc32:crc32('abcdabcdabcdend!!'),
  data:base64([0x44,97,98,99,100,4,0,0x50,101,110,100,33,33])};
 assert.equal(decompressProjectText(known,17),'abcdabcdabcdend!!');
});

test('Setup compression refuses invalid limits, wrong sizes and damaged or non-canonical data',()=>{
 const payload=compressProjectText('A'.repeat(800));
 for(const limit of [undefined,null,'900',799,-1,801.3,Infinity,NaN])assert.throws(()=>decompressProjectText(payload,limit),invalid);
 for(const patch of [
  {codec:'other'},{bytes:-1},{bytes:NaN},{bytes:801},{bytes:799},{bytes:'800'},
  {bytes:128*1024*1024+1},{crc32:payload.crc32^1},{crc32:payload.crc32+2**32},{crc32:'42'},
  {data:null},{data:''},{data:'AAAA!=='},{data:payload.data+'    '},{data:payload.data.slice(4)}
 ])assert.throws(()=>decompressProjectText({...payload,...patch},Number.MAX_SAFE_INTEGER),invalid);
 for(const data of ['AB==','====','A=AA','AA=','AA==\n','AA==AAAA'])
  assert.throws(()=>decompressProjectText({...compressProjectText(''),data},1),invalid);
 const changed=Buffer.from(payload.data,'base64');changed[1]=66;
 assert.throws(()=>decompressProjectText({...payload,data:base64(changed)},800),invalid);
});

test('Setup decompression checks back-references, output length, terminator and UTF-8 before returning a result',()=>{
 const valid=compressProjectText('x'.repeat(20));
 for(const bytes of [
  [0xf0,255], // truncated literal count
  [0x40,120,120], // truncated literals
  [0x10,120,1], // truncated offset
  [0x1a,120,0,0,0x50,120,120,120,120,120], // zero offset
  [0x1a,120,2,0,0x50,120,120,120,120,120], // reads before output
  [0x1f,120,1,0,255], // missing extension
  [0x1b,120,1,0,0x40,120,120,120,120], // less than five trailing literals
  [0x1a,120,1,0,0x51,120,120,120,120,120], // non-zero terminal match
  [0x1a,120,1,0,0x50,120,120,120,120,120,0,0] // excess data
 ])assert.throws(()=>decompressProjectText({...valid,data:base64(bytes)},20),invalid);
 const malformed=Buffer.from([0xc0,0xaf]); // overlong encoding of "/"
 assert.throws(()=>decompressProjectText({codec:PROJECT_COMPRESSION_CODEC,bytes:2,crc32:crc32(malformed),data:base64([0x20,...malformed])},2),invalid);
});
