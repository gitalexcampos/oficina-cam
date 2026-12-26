// Small real Wasm binaries assembled in memory so the Node suite never
// needs a Rust toolchain. The SDK example separately compiles a Rust guest.
import {createHash} from 'node:crypto';

const section=(id,bytes)=>[id,bytes.length,...bytes];
const string=s=>[s.length,...Buffer.from(s)];
const code=ops=>[ops.length+2,0,...ops,11];
const i32=n=>[65,n];
export function guest({
 memory=[1,1,2],abi=1,alloc=8,ptr=32,length=12,status=0,grow=true,
 badType=false,start=false,imports=false,nan=false,spin=false,reader=false
}={}){
 const value=Buffer.alloc(8);
 value.writeDoubleLE(nan?NaN:5);
 const names=['helper_abi','alloc','measure','result_ptr','result_len'];
 const fnTypes=[0,1,badType?1:2,0,0];
 const process=spin?[3,64,12,0,11,0]:[
  // Private memory must be fresh: a second growth on the same instance
  // fails, and we use the old size to check this.
  ...(grow?[...i32(1),64,0,...i32(1),71]:i32(0)),
  ...i32(status),114
 ];
 return Uint8Array.from([
  0,97,115,109,1,0,0,0,
  ...section(1,[4,96,0,1,127,96,1,127,1,127,96,2,127,127,1,127,96,0,0]),
  ...(imports?section(2,[1,...string('wasi_snapshot_preview1'),...string('clock_time_get'),0,3]):[]),
  ...section(3,[reader?7:6,...fnTypes,3,...(reader?[2]:[])]),
  ...section(5,[1,...memory]),
  ...section(7,[reader?7:6,...string('memory'),2,0,...names.flatMap((name,i)=>[...string(name),0,i+(imports?1:0)]),
   ...(reader?[...string('read'),0,6]:[])]),
  ...(start?section(8,[5]):[]),
  ...section(10,[reader?7:6,...code(i32(abi)),...code(i32(alloc)),...code(process),...code(i32(ptr)),...code(i32(length)),...code([]),
   ...(reader?code(i32(0)):[])]),
  ...section(11,[1,0,...i32(32),11,12,1,0,0,0,...value])
 ]);
}
export function withHelper(options={},edit=()=>{}){
 return (m,files)=>{
  let bytes=Buffer.from(guest(options));
  const path='board.wasm';
  // A valid 192 KiB custom section with an empty name.
  if(options.padded)bytes=Buffer.concat([bytes,Buffer.from([0,128,128,12]),Buffer.alloc(192*1024)]);
  m.files.push({path,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  files.push({path,data:bytes.toString('base64')});
  const fn={id:'measure',input:'measurements',output:'measurements',maxInput:20,maxOutput:12};
  m.contributions.modules.push({id:'board',path,version:'2.1.3',abi:'helper/1',memoryPages:256,functions:[fn]});
  m.actions[0].helpers=[{module:'board',function:'measure',required:true}];
  edit(m.actions[0],fn,m);
 };
}
