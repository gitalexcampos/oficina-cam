// One independent, raw LZ4 block per payload. No global dictionary, streams,
// external dependencies or platform-specific compression APIs are required.
export const PROJECT_COMPRESSION_CODEC='lz4-crc32-v1';
const maxExpanded=128*1024*1024;
const invalid=()=>Error('Dados compactados do projeto inválidos.');
const blockBound=size=>size+Math.floor(size/255)+16;
const crcTable=Uint32Array.from({length:256},(_,byte)=>{
 let value=byte;
 for(let bit=0;bit<8;bit++)value=value&1?(value>>>1)^0xedb88320:value>>>1;
 return value;
});
function checksum(bytes){
 let crc=0xffffffff;
 for(let i=0;i<bytes.length;i++)crc=(crc>>>8)^crcTable[(crc^bytes[i])&255];
 return (~crc)>>>0;
}
// Each UTF-16 code unit needs at most three UTF-8 bytes (four per pair).
// Allocate the encoded copy only when that bound cannot decide the limit.
export function projectTextFits(text,limit){
 return text.length<=limit&&(3*text.length<=limit||new TextEncoder().encode(text).byteLength<=limit);
}
function utf8(text){
 if(typeof text!=='string'||text.length>maxExpanded||/[\uD800-\uDFFF]/u.test(text))throw invalid();
 const bytes=new TextEncoder().encode(text);
 if(bytes.length>maxExpanded)throw invalid();
 return bytes;
}
export function projectTextChecksum(text){
 // Most outer integrity checks are over ASCII envelopes. Avoid a second
 // full-size allocation just to check the compressed data before opening it.
 if(typeof text!=='string')throw invalid();
 let crc=0xffffffff;
 for(let i=0;i<text.length;i++){
  const byte=text.charCodeAt(i);
  if(byte>127)return checksum(utf8(text));
  crc=(crc>>>8)^crcTable[(crc^byte)&255];
 }
 return (~crc)>>>0;
}

function encodeBlock(input){
 const n=input.length,out=new Uint8Array(blockBound(n)),view=new DataView(input.buffer,input.byteOffset,n);
 const last=new Uint32Array(n<4096?4096:65536),shift=n<4096?20:16;
 const bucket=word=>Math.imul(word,0x9e3779b1)>>>shift;
 let cursor=0,anchor=0,written=0;
 function extra(length){
  for(;length>=255;length-=255)out[written++]=255;
  out[written++]=length;
 }
 function literals(match){
  const length=cursor-anchor;
  out[written++]=(Math.min(15,length)<<4)|Math.min(15,match);
  if(length>=15)extra(length-15);
  if(length>=32){
   out.set(input.subarray(anchor,cursor),written);written+=length;
  }else for(let i=anchor;i<cursor;i++)out[written++]=input[i];
 }
 // LZ4 ends with a literal run. Its last match must start at least 12
 // bytes from the end and leave at least five literals untouched.
 while(cursor<=n-12){
  const word=view.getUint32(cursor,true),hash=bucket(word);
  const at=last[hash]-1,distance=cursor-at;
  last[hash]=cursor+1;
  if(at<0||distance>65535||view.getUint32(at,true)!==word){cursor++;continue;}
  let end=cursor+4;
  while(end<n-5&&input[end]===input[end-distance])end++;
  const match=end-cursor-4;
  literals(match);
  out[written++]=distance&255;out[written++]=distance>>>8;
  if(match>=15)extra(match-15);
  // Index the tail of the run without reinserting every byte of long fills.
  last[bucket(view.getUint32(end-2,true))]=end-1;
  cursor=anchor=end;
 }
 cursor=n;literals(0);
 return out.subarray(0,written);
}

function base64(bytes){
 if(typeof bytes.toBase64==='function')return bytes.toBase64();
 const chunks=[];
 // Multiple of three: padding is only added to the final chunk.
 for(let i=0;i<bytes.length;i+=12288)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+12288))));
 return chunks.join('');
}
function binary(text,expected){
 if(typeof text!=='string'||text.length<4||text.length%4!==0)throw invalid();
 const padding=text.endsWith('==')?2:text.endsWith('=')?1:0;
 const count=text.length/4*3-padding;
 if(count>blockBound(expected)||expected>count*255)throw invalid();
 if(/[^A-Za-z0-9+/=]/.test(text)||text.indexOf('=')!==(padding?text.length-padding:-1))throw invalid();
 // Some atob implementations ignore non-zero bits after the final byte.
 if(padding&&btoa(atob(text.slice(-4)))!==text.slice(-4))throw invalid();
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(text);
 const bytes=new Uint8Array(count);
 for(let i=0,p=0;i<text.length;i+=16384){
  const chunk=atob(text.slice(i,i+16384));
  for(let j=0;j<chunk.length;j++)bytes[p++]=chunk.charCodeAt(j);
 }
 return bytes;
}

function readBlock(block,expected,output){
 let cursor=0,written=0;
 function length(value){
  if(value===15){
   let extra;
   do{
    if(cursor>=block.length)throw invalid();
    extra=block[cursor++];value+=extra;
    if(value>expected-written)throw invalid();
   }while(extra===255);
  }
  return value;
 }
 while(cursor<block.length){
  const token=block[cursor++],literal=length(token>>>4);
  if(literal>block.length-cursor||literal>expected-written)throw invalid();
  if(output){
   if(literal>=32)output.set(block.subarray(cursor,cursor+literal),written);
   else for(let i=0;i<literal;i++)output[written+i]=block[cursor+i];
  }
  cursor+=literal;written+=literal;
  if(cursor===block.length){
   if(written!==expected||(token&15)||(written!==literal&&literal<5))throw invalid();
   return;
  }
  if(cursor+2>block.length||expected-written<12)throw invalid();
  const distance=block[cursor++]|(block[cursor++]<<8);
  if(!distance||distance>written)throw invalid();
  const match=length(token&15)+4;
  if(match>expected-written-5)throw invalid();
  // Back-references may overlap the destination, e.g. one repeated byte.
  if(output)for(let i=written;i<written+match;i++)output[i]=output[i-distance];
  written+=match;
 }
 throw invalid();
}

export function compressProjectText(text){
 const input=utf8(text);
 return {codec:PROJECT_COMPRESSION_CODEC,bytes:input.length,crc32:checksum(input),data:base64(encodeBlock(input))};
}
export function decompressProjectText(payload,maxBytes){
 if(!payload||typeof payload!=='object'||Array.isArray(payload)||payload.codec!==PROJECT_COMPRESSION_CODEC||
    !Number.isSafeInteger(maxBytes)||maxBytes<0||!Number.isSafeInteger(payload.bytes)||payload.bytes<0||
    payload.bytes>Math.min(maxBytes,maxExpanded)||!Number.isInteger(payload.crc32)||payload.crc32<0||payload.crc32>0xffffffff)throw invalid();
 const {bytes,crc32,data}=payload;
 try{
  const block=binary(data,bytes);
  // Account for every byte before allocating the declared uncompressed size.
  readBlock(block,bytes,null);
  const output=new Uint8Array(bytes);
  readBlock(block,bytes,output);
  if(checksum(output)!==crc32)throw invalid();
  return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(output);
 }catch{throw invalid();}
}
