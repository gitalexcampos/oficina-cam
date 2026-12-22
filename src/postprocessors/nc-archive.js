// Plain ZIP32 (STORE) for one offline download. Keep the original blobs as
// parts so imported posts retain their encoding, line endings and final byte.
async function ncArchiveCRC(blob,table){
 let crc=0xffffffff;
 const step=1024*1024;
 for(let start=0;start<blob.size;start+=step){
  const bytes=new Uint8Array(await blob.slice(start,start+step).arrayBuffer());
  for(let i=0;i<bytes.length;i++)crc=(crc>>>8)^table[(crc^bytes[i])&255];
 }
 return (~crc)>>>0;
}

export async function ncArchive(files){
 const fail=code=>{throw Object.assign(Error(code),{code});};
 // The all-ones values are reserved for ZIP64. Check the complete layout
 // before reading the first tool program or returning a partial download.
 if(!Array.isArray(files)||!files.length||files.length>=0xffff)fail('NC_ARCHIVE_LIMIT');
 const encoder=new TextEncoder(),seen=new Set(),entries=[];
 let size=22;
 for(const file of files){
  const {name,blob}=file??{};
  if(typeof name!=='string'||!name.length||name.length>255||name!==name.trim()||
     /[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069\ud800-\udfff]|\.$/u.test(name)||
     /^(?:con|prn|aux|nul|(?:com|lpt)[1-9]) *(?:\.|$)/i.test(name))fail('NC_ARCHIVE_NAME');
  const key=name.normalize('NFC').toLowerCase(),label=encoder.encode(name);
  if(seen.has(key)||label.length>255)fail('NC_ARCHIVE_NAME');
  seen.add(key);
  if(!(blob instanceof Blob)||!blob.size)fail('NC_ARCHIVE_DATA');
  size+=30+46+2*label.length+blob.size;
  if(size>=0xffffffff)fail('NC_ARCHIVE_LIMIT');
  entries.push({label,blob});
 }
 const table=Uint32Array.from({length:256},(_,n)=>{
  for(let bit=0;bit<8;bit++)n=n&1?(n>>>1)^0xedb88320:n>>>1;
  return n;
 });
 const parts=[],directory=[];
 let offset=0;
 for(const {label,blob} of entries){
  const local=new DataView(new ArrayBuffer(30));
  local.setUint32(0,0x04034b50,true);
  local.setUint16(4,20,true);
  local.setUint16(6,0x0800,true); // UTF-8 file name
  local.setUint16(12,33,true); // deterministic DOS date, 1980-01-01
  local.setUint32(14,await ncArchiveCRC(blob,table),true);
  local.setUint32(18,blob.size,true);
  local.setUint32(22,blob.size,true);
  local.setUint16(26,label.length,true);
  parts.push(local,label,blob);
  const central=new DataView(new ArrayBuffer(46));
  central.setUint32(0,0x02014b50,true);
  central.setUint16(4,20,true);
  new Uint8Array(central.buffer,6,26).set(new Uint8Array(local.buffer,4));
  central.setUint32(42,offset,true);
  directory.push(central,label);
  offset+=local.byteLength+label.length+blob.size;
 }
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);
 end.setUint16(8,entries.length,true);
 end.setUint16(10,entries.length,true);
 end.setUint32(12,size-offset-end.byteLength,true);
 end.setUint32(16,offset,true);
 return new Blob([...parts,...directory,end],{type:'application/zip'});
}
