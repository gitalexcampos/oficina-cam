// @ts-check
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
import {readRegularFile} from '../../../scripts/security/read-regular-file.mjs';
import {verifyRampResolution} from '../../../src/cam/2d/profile-entry.js';
import {checkAdaptiveHelixGeometry} from '../../../src/cam/adaptive/adaptive-helix-picks.js';
import {rasterInkMask} from '../../../src/images/raster-vector.js';
import {vectorProcessor} from '../../../src/images/vector-job.js';

test('a signed file reader rejects oversize data, directories, missing targets and symbolic links',t=>{
 const dir=mkdtempSync(join(tmpdir(),'ofcam-regular-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path=join(dir,'data');
 assert.throws(()=>readRegularFile(path,3));
 mkdirSync(join(dir,'folder'));
 assert.throws(()=>readRegularFile(join(dir,'folder')));
 writeFileSync(path,'abc');
 assert.equal(readRegularFile(path,3).toString(),'abc');
 assert.throws(()=>readRegularFile(path,2));
 const link=join(dir,'link');
 try{symlinkSync(path,link,'file');}catch(error){
  if(process.platform!=='win32'||error.code!=='EPERM')throw error;
  t.diagnostic('Symbolic links require Windows developer permissions. Run this assertion on Linux.');
  return;
 }
 assert.throws(()=>readRegularFile(link));
});

test('only a dedicated worker channel and recognized task may dispatch a calculation',async()=>{
 const received=[],input={};
 const self={location:{origin:'https://oficina.invalid'},postMessage:msg=>received.push(msg)};
 const src=readFileSync(new URL('../../../src/workers/input-worker.js',import.meta.url),'utf8');
 vm.runInNewContext(src.replace(/^import .*$/gm,''),{self,inspectGeometry:()=>42});
 const data={task:'analyze',input};
 for(const shape of [{origin:'https://other.invalid'},{source:{}},{isTrusted:false},{data:null},{data:[]}])
  await self.onmessage({data,...shape});
 assert.deepEqual(received,[]);
 await self.onmessage({data:{task:'unknown',input}});
 assert.equal(received.pop().code,'INVALID_GEOMETRY');
 await self.onmessage({data,origin:'',isTrusted:true,source:null});
 assert.equal(received.pop().result,42);
});

test('ramp proof rejects collapsed moves and nonfinite helices',()=>{
 const origin={position:[0,0,0]};
 const row=[[0,0,0],[.0001,0,-1]];
 assert.throws(()=>verifyRampResolution(row,origin));
 assert.throws(()=>verifyRampResolution(row,origin,45));
 assert.throws(()=>verifyRampResolution(row,origin,NaN));
 assert.doesNotThrow(()=>verifyRampResolution([[0,0,0],[1,0,-1]],origin,45));
 const adaptive2d={layers:[-1],entryOrbitDiameter:4,entryCenter:[NaN,0]};
 assert.throws(()=>checkAdaptiveHelixGeometry({adaptive2d,paths:[row],p:{},pathRampEnds:[1]},0));
});

test('vector jobs reject inconsistent dimensions and unrecognized preview keys',()=>{
 const options={method:'logo',threshold:128,invert:false,minArea:1};
 const raster={width:4,height:4,tones:new Uint8Array(16),alpha:new Uint8Array(16).fill(255)};
 assert.throws(()=>rasterInkMask({...raster,width:5},4,4,options));
 assert.throws(()=>vectorProcessor()({raster,source:1,width:4,height:4,options,view:'other',output:'edges'}),/perfil/);
});
