// @ts-check
import {closeSync,constants,fstatSync,lstatSync,openSync,readSync} from 'node:fs';

// Validate and consume a single handle. Windows lacks O_NOFOLLOW, so also
// bind the opened handle to the directory entry before reading any bytes.
export function readRegularFile(file,limit=Number.MAX_SAFE_INTEGER){
 const flags=constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0);
 const fd=openSync(file,flags);
 try{
  const opened=fstatSync(fd,{bigint:true});
  const entry=lstatSync(file,{bigint:true});
  if(!opened.isFile()||!entry.isFile()||entry.dev!==opened.dev||entry.ino!==opened.ino||
   !Number.isSafeInteger(limit)||limit<0||opened.size>BigInt(limit))throw Error('Invalid file or size');
  const buffer=Buffer.alloc(Number(opened.size));
  let pos=0;
  while(pos<buffer.length){
   const length=readSync(fd,buffer,pos,buffer.length-pos,pos);
   if(!length)throw Error('Incomplete file');
   pos+=length;
  }
  const end=fstatSync(fd,{bigint:true});
  if(end.size!==opened.size||end.mtimeNs!==opened.mtimeNs||end.ctimeNs!==opened.ctimeNs)throw Error('File changed during read');
  return buffer;
 }finally{
  closeSync(fd);
 }
}
