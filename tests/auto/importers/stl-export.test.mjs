import assert from 'node:assert/strict';
import {exportBinarySTL,stlExportFilename,STL_EXPORT_MAX_TRIANGLES} from '../../../src/importers/stl-export.js';
import {parseSTL,normalize,rotateModel} from '../../../src/cam/engine.js';

const raw=[
 [12.123456789,27.7,45,32.678912345,27.7,45,12.123456789,53.333333333,45],
 [12.123456789,27.7,45,12.123456789,27.7,63.987654321,32.678912345,27.7,45],
 [32.678912345,27.7,45,12.123456789,27.7,63.987654321,12.123456789,53.333333333,45],
 [12.123456789,27.7,45,12.123456789,53.333333333,45,12.123456789,27.7,63.987654321]
],original=normalize(raw),snapshot=structuredClone(original);
for(const triangle of original.triangles)Object.freeze(triangle);Object.freeze(original.triangles);Object.freeze(original);
const buffer=exportBinarySTL(original),view=new DataView(buffer),count=view.getUint32(80,true);
assert.equal(count,original.triangles.length);assert.equal(buffer.byteLength,84+50*count);assert.match(new TextDecoder().decode(buffer.slice(0,80)),/^Oficina CAM.*Binary STL.*mm/);assert.notEqual(new TextDecoder().decode(buffer.slice(0,5)),'solid');
for(let index=0;index<count;index++){
 const offset=84+index*50,vertices=Array.from({length:9},(_,i)=>view.getFloat32(offset+12+i*4,true)),normal=Array.from({length:3},(_,i)=>view.getFloat32(offset+i*4,true));
 assert.deepEqual(vertices,original.triangles[index].map(Math.fround),'vertex ordering and winding must survive binary output');assert.equal(view.getUint16(offset+48,true),0);
 const [a,b,c]=[vertices.slice(0,3),vertices.slice(3,6),vertices.slice(6,9)],u=b.map((value,i)=>value-a[i]),v=c.map((value,i)=>value-a[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...cross);
 assert.ok(Math.abs(Math.hypot(...normal)-1)<1e-6);assert.ok(normal.reduce((sum,value,i)=>sum+value*cross[i]/length,0)>1-1e-6,'normals must agree with the serialized winding');
}
const restored=parseSTL(buffer),tolerance=Math.max(...original.size)*2**-23;
restored.triangles.forEach((triangle,i)=>triangle.forEach((value,j)=>assert.ok(Math.abs(value-original.triangles[i][j])<=tolerance)));restored.size.forEach((value,i)=>assert.ok(Math.abs(value-original.size[i])<=tolerance));assert.deepEqual(original,snapshot);

// The embedded mesh, not setup metadata or a previously exported mesh, drives
// each file. Rotation, margins and G54 remain caller-owned CAM state.
const decorated={...original,orientation:[90,20,45],origin:{position:[200,-100,70]},stock:{marginX:30,marginY:40,top:10}},rotated=rotateModel(original,[90,0,0]);
assert.deepEqual(new Uint8Array(exportBinarySTL(decorated)),new Uint8Array(buffer));assert.notDeepEqual(new Uint8Array(exportBinarySTL(rotated)),new Uint8Array(buffer));
const updated=normalize(raw.map(triangle=>triangle.map((value,i)=>i%3===0?value*1.2:value))),updatedBuffer=exportBinarySTL(updated),updatedRoundtrip=parseSTL(updatedBuffer);assert.notDeepEqual(new Uint8Array(updatedBuffer),new Uint8Array(buffer));assert.ok(Math.abs(updatedRoundtrip.size[0]-original.size[0]*1.2)<tolerance*2);assert.deepEqual(original,snapshot);

// Winding reverses normals; degenerate or Float32-collapsed faces retain their
// three vertices and a finite zero normal instead of becoming NaN or vanishing.
const forward=[0,0,-5,10,0,-5,0,10,-5],backward=[...forward.slice(0,3),...forward.slice(6,9),...forward.slice(3,6)];
const special=exportBinarySTL({triangles:[forward,backward,[1,1,-1,1,1,-1,1,1,-1],[0,0,0,1,1,1,2,2,2],[100000000,0,0,100000001,0,0,100000000,1,0],new Float64Array(forward)]}),specialView=new DataView(special);
assert.equal(specialView.getUint32(80,true),6);assert.equal(specialView.getFloat32(92,true),1);assert.equal(specialView.getFloat32(142,true),-1);
for(const index of [2,3,4])for(let axis=0;axis<3;axis++)assert.equal(specialView.getFloat32(84+index*50+axis*4,true),0);
assert.equal(specialView.getFloat32(84+5*50+8,true),1);
for(const model of [null,{}, {triangles:[]},{triangles:{}},{triangles:[undefined]},{triangles:[new Array(8).fill(0)]},{triangles:[new DataView(new ArrayBuffer(36))]}])assert.throws(()=>exportBinarySTL(model),/malha|Triângulo/);
for(const bad of [NaN,Infinity,-Infinity,1e40,-1e40,'1',undefined]){const triangle=forward.slice();triangle[4]=bad;assert.throws(()=>exportBinarySTL({triangles:[triangle]}),/Coordenada inválida/);}
const oversized=[];oversized.length=STL_EXPORT_MAX_TRIANGLES+1;assert.throws(()=>exportBinarySTL({triangles:oversized}),/250 mil/);

// Downloads keep Unicode basenames, never expose a local directory path, and
// remain valid Windows filenames with one STL extension.
for(const [input,expected] of [[undefined,'modelo.stl'],['','modelo.stl'],['..','modelo.stl'],['C:\\Users\\Alex\\Peças\\Mãozinha Menor.STL','Mãozinha Menor.stl'],['/modelos/cruz.stl.stl','cruz.stl'],['CON.stl','modelo-CON.stl'],['NUL','modelo-NUL.stl'],['perfil<>:?*|.stl','perfil-.stl'],['  Peça nova  ','Peça nova.stl'],['modelo\r\nsecreto.stl','modelo-secreto.stl']])assert.equal(stlExportFilename(input),expected);
assert.equal(stlExportFilename('cruz.STL . '),'cruz.stl');assert.equal(stlExportFilename('.stl'),'modelo.stl');
for(const input of ['a'.repeat(400), '😀'.repeat(200), 'a'+'😀'.repeat(200), '..\\..\\seguro.stl', 'LPT9.stl','um\u202eexe.stl']){const name=stlExportFilename(input);assert.ok(name.length<=184);assert.match(name,/\.stl$/);assert.doesNotMatch(name,/[<>:"\\/|?*\u0000-\u001f\u202a-\u202e\u2066-\u2069]/);assert.doesNotMatch(name,/[\uD800-\uDBFF]\.stl$/);}
console.log('PASS: binary STL export roundtrip, Float32 geometry, recomputed winding normals, degenerate faces, current embedded mesh, immutable inputs, validation and safe filenames.');
