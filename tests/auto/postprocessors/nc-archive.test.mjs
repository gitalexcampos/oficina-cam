import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc32} from 'node:zlib';
import {ncArchive} from '../../../src/postprocessors/nc-archive.js';

async function readStored(zip){
 assert.equal(zip.type,'application/zip');
 const bytes=Buffer.from(await zip.arrayBuffer()),end=bytes.length-22;
 assert.equal(bytes.readUInt32LE(end),0x06054b50);
 const count=bytes.readUInt16LE(end+10);
 assert.equal(bytes.readUInt16LE(end+8),count);
 let cursor=bytes.readUInt32LE(end+16),nextOffset=0;
 const files=[];
 assert.equal(cursor+bytes.readUInt32LE(end+12),end);
 for(let i=0;i<count;i++){
  assert.equal(bytes.readUInt32LE(cursor),0x02014b50);
  const pos=bytes.readUInt32LE(cursor+42);
  assert.equal(pos,nextOffset);
  assert.equal(bytes.readUInt32LE(pos),0x04034b50);
  assert.equal(bytes.readUInt16LE(pos+6),0x0800);
  assert.equal(bytes.readUInt16LE(pos+8),0);
  assert.deepEqual(bytes.subarray(cursor+6,cursor+32),bytes.subarray(pos+4,pos+30));
  const n=bytes.readUInt16LE(cursor+28),name=bytes.toString('utf8',cursor+46,cursor+46+n);
  assert.equal(bytes.toString('utf8',pos+30,pos+30+n),name);
  const size=bytes.readUInt32LE(cursor+24),start=pos+30+n;
  assert.equal(bytes.readUInt32LE(cursor+20),size);
  const data=bytes.subarray(start,start+size);
  assert.equal(crc32(data),bytes.readUInt32LE(cursor+16));
  files.push({name,data});
  nextOffset=start+size;
  cursor+=46+n;
 }
 assert.equal(cursor,end);
 assert.equal(nextOffset,bytes.readUInt32LE(end+16));
 return files;
}

test('ZIP keeps contiguous program order, Unicode names and exact NC bytes across CRC chunks',async()=>{
 const expected=[
  {name:'01-T1-Desbaste.nc',data:Buffer.from('\ufeffG21\r\nG90\r\nM30\r\n')},
  {name:'02-T2-Фреза Ø4.nc',data:Buffer.from('G1 X5 F200\n'.repeat(100000)+'M30')},
  {name:'03-T1-Contorno.nc',data:Buffer.from([40,0xe7,41,10,77,51,48])}
 ];
 const files=expected.map(({name,data})=>({name,blob:new Blob([data])}));
 const zip=await ncArchive(files);
 assert.deepEqual(await readStored(zip),expected);
 assert.deepEqual(await zip.arrayBuffer(),await (await ncArchive(files)).arrayBuffer());
});

test('ZIP rejects unsafe, unextractable and colliding names instead of changing program names',async()=>{
 const file=name=>({name,blob:new Blob(['M30'])});
 for(const name of ['',null,'a/b.nc','..\\test.nc','..','C:slot.nc','a\0.nc','n.nc.','CON.nc','x?.nc','🛠'.repeat(64)]){
  await assert.rejects(ncArchive([file('01.nc'),file(name)]),{code:'NC_ARCHIVE_NAME'});
 }
 await assert.rejects(ncArchive([file('01-é.nc'),file('01-E\u0301.NC')]),{code:'NC_ARCHIVE_NAME'});
});

test('ZIP rejects empty NC programs and ZIP64 limits before CRC processing',async()=>{
 for(const blob of [new Blob(),undefined,'G21'])await assert.rejects(ncArchive([{name:'01.nc',blob}]),{code:'NC_ARCHIVE_DATA'});
 await assert.rejects(ncArchive([]),{code:'NC_ARCHIVE_LIMIT'});
 await assert.rejects(ncArchive(new Array(65535)),{code:'NC_ARCHIVE_LIMIT'});
 class LargeBlob extends Blob {
  get size(){return 0x7fffffff;}
  slice(){assert.fail('oversized batch should not be read');}
 }
 await assert.rejects(ncArchive(['a.nc','b.nc'].map(name=>({name,blob:new LargeBlob()}))),{code:'NC_ARCHIVE_LIMIT'});
});
