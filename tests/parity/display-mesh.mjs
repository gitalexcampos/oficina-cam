// Differential oracle for the display mesh, never the machining mesh.
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {modelRendererMesh,modelReachFlags} from "../../src/ui/model-renderer.js";

const sha="fe9df17bdc9875d3366f924650b79fb10d4da0c5";
const exec=(exe,args,o={})=>execFileSync(exe,args,{windowsHide:true,maxBuffer:16*1024*1024,...o});
exec("git",["diff","--exit-code",sha,"--","src/ui/model-renderer.js"]);
const folder=path.resolve("artifacts/131/display-mesh");
fs.mkdirSync(folder,{recursive:true});
const bin=path.join(folder,process.platform==="win32"?"mesh.exe":"mesh");
const wasm=path.join(folder,"mesh.wasm");
const args=["--edition=2021","-Dwarnings","native/examples/display_mesh.rs"];
exec("rustc",[...args,"-o",bin]);
exec("rustc",[...args,"--crate-type=cdylib","--target=wasm32-unknown-unknown","-o",wasm]);
const web=(await WebAssembly.instantiate(fs.readFileSync(wasm))).instance.exports;
const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength);
const digest=v=>createHash("sha256").update(v).digest("hex");
const cases=[];
function verify(name,triangles,crease=45){
 let reference;
 const original=bytes(Float64Array.from(triangles.flat()));
 const model={triangles};
 try {
  const {vertices,bounds,vertexCount}=modelRendererMesh(model,crease);
  const flags=m=>modelReachFlags(m,vertexCount,new Set([0,2,triangles.length]),new Set([0,1]));
  reference=Buffer.concat([
   bytes(Float64Array.from([...bounds.min,...bounds.max])),bytes(vertices),bytes(flags(model)),
   bytes(flags({...model,reachStatuses:["reachable","unreachable","other"]})),
  ]);
 }catch(e){
  assert.ok(["Modelo STL vazio.","Geometria STL inválida."].includes(e.message));
  reference=Buffer.from(e.message);
 }
 const input=Buffer.concat([bytes(Float64Array.from([crease,triangles.length])),original]);
 const native=exec(bin,[],{input});
 const index=web.reserve(input.length/8);
 new Uint8Array(web.memory.buffer,index,input.length).set(input);
 const length=web.run();
 const webResult=Buffer.from(web.memory.buffer,web.data(),length);
 for(const [host,output] of [["native",native],["wasm",webResult]]){
  if(!output.equals(reference)){
   const mismatch=reference.findIndex((v,i)=>v!==output[i]);
   throw Error(name+" "+host+" first byte "+mismatch+" lengths "+reference.length+" "+output.length);
  }
 }
 assert.ok(original.equals(bytes(Float64Array.from(triangles.flat()))));
 cases.push({name,triangles:triangles.length,crease,input:digest(original),output:digest(reference),size:reference.length});
}
for(const mode of ["classic","landscape","portrait"]){
 const doc=JSON.parse(fs.readFileSync("artifacts/131/ref-"+mode+"/demo.ofcam","utf8"));
 assert.equal(doc.model.encoding,"triangles-f64le-base64");
 const raw=Buffer.from(doc.model.data,"base64");
 assert.equal(raw.length,doc.model.triangleCount*9*8);
 const mesh=Array.from({length:doc.model.triangleCount},(_,i)=>Array.from({length:9},(_,j)=>raw.readDoubleLE(8*(i*9+j))));
 verify(mode,mesh);
 assert.equal(cases.at(-1).input,digest(raw));
}
assert.equal(new Set(cases.map(r=>r.input)).size,1);
const a=[0,0,0, 1,0,0, 0,1,0];
const b=[-0,0,0, 0,1,0, 1,0,1];
verify("empty",[]);
verify("bad",[[NaN,...a.slice(1)]]);
verify("infinity",[[Infinity,...a.slice(1)]]);
verify("degenerate",[a,Array(9).fill(0)]);
verify("crease",[a,b]);
verify("nearly",[a,[Number.EPSILON,...b.slice(1)]]);
verify("sharp",[a,b],30);
verify("opposite",[a,[-0,0,0,0,1,0,1,0,0]]);
verify("sixty-four",[b,...Array(63).fill(a)]);
verify("sixty-five",[b,...Array(64).fill(a)]);
for(let angle=0;angle<=180;angle+=10){
 const r=angle*Math.PI/180;
 verify("angle-"+angle,[a,[-0,0,0,0,1,0,Math.cos(r),0,Math.sin(r)]]);
}
fs.writeFileSync(path.join(folder,"report.json"),JSON.stringify({sha,cases},null,2)+"\n");
console.log(cases.length, "cases per target, mesh",cases[0],"byte-exact bounds, lighting and flags");
