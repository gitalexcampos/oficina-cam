// Local integration check. Use the four untouched CPS files and a directory
// containing post.exe results for Autodesk's milling/2D/face.cnc sample.
// node tests/external/cps-fusion-face.mjs <originals> <comparison directory>
// Inputs: properties.json, face-dump.txt, autodesk-<dialect>.txt and the two
// full-precision callback traces (90° for UCCNC and 180° for the other posts).
// No network or machine connection. All generated programs are text samples.
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {generate,ncTextChunks} from '../../src/cam/engine.js';
import {importCpsProfile,runCpsSandbox} from '../../src/postprocessors/cps-profile.js';
import {cpsTargetLines} from '../../src/postprocessors/custom-program.js';
import {verifyCpsOutput} from '../../src/postprocessors/cps-verify.js';
import {cpsPositioning} from '../../src/postprocessors/cps-positioning.js';
const dir=process.argv[2],out=path.resolve(process.argv[3])+path.sep;
const profiles={},names=['estlcam','uccnc','mach3mill','grbl'];
for(const n of names)profiles[n]=await importCpsProfile(fs.readFileSync(path.join(dir,n+'.cps'),'utf8'),n+'.cps');
const rect=(x,y,z)=>[[0,0,z,x,0,z,x,y,z],[0,0,z,x,y,z,0,y,z]],base=[[0,0],[100,0],[100,50],[0,50]];
const model={size:[100,50,50],triangles:[...rect(100,50,0),...rect(100,50,-50).map(t=>[...t.slice(6),...t.slice(3,6),...t.slice(0,3)]),...base.flatMap((a,i)=>{const b=base[(i+1)%4];return [[...a,-50,...b,-50,...b,0],[...a,-50,...b,0,...a,0]];})]};
const params={operation:'face',diameter:50,leadAngle:90,flute:5,flutes:3,shankDiameter:40,bodyDiameter:50,bodyLength:20,reach:50,step:30,resolution:1,feed:1000,plunge:500,rpm:5000,safe:16,depth:1,allowance:0,tool:'face-mill',direction:'x',faceExtension:30,facePattern:'zigzag',faceMultiPass:true,faceExtraPasses:1,top:1,marginX:0,marginY:0,originRef:'stock',originPoint:4,originZ:'stock-top',areaMode:'stock',meshMode:'adaptive',meshTolerance:.01,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const result=generate(model,params);
const options={toolNumber:1,operationName:'2D-Face',workOffset:'G54',coolant:'flood'};
const save=(key,txt)=>fs.writeFileSync(out+key,txt);

function read(name){return fs.readFileSync(out+name,'utf8');}
const strip=nc=>nc.split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('(')&&!l.startsWith('!DEBUG:'));
const motionWords=nc=>strip(nc).filter(l=>/\b[XYZIJ][-+.\d]/.test(l));
const props=JSON.parse(read('properties.json')),dump=read('face-dump.txt');
for(const [name,expected] of Object.entries({tool_diameter:50,tool_spindleSpeed:5000,tool_feedCutting:1000,
 tool_feedPlunge:500,passExtension:30,stepover:30,topHeight_value:0,bottomHeight_value:-1,clearanceHeight_value:15,
 tool_comment:"'myToolComment'",tool_description:"'myToolDescription'",tool_coolant:"'flood'",tolerance:.01})){
 assert.ok(dump.includes("onParameter('operation:"+name+"', "+expected+")"),name);
}
for(const [n,p] of Object.entries(profiles)){
 assert.deepEqual(p.cps.values,props[n]);
 assert.match(p.cps.source,/\$Revision:\s+44253\b/);
 const original=read('autodesk-'+n+'.txt');p.arcs=true;
 const evt=[...read(n==='uccnc'?'events-90.txt':'events-180.txt').matchAll(/^(Rapid|Linear|Circular) (.*)\r?$/gm)];
 const events=[];let last={};
 for(const [,kind,data] of evt){
  const w=data.split(',').map(Number),circle=kind==='Circular';
  const [x,y,z,feed]=w.slice(circle?4:0);
  if(!events.length){
   events.push({type:'retract',z},{type:'rapid',x,y});
  }else if(kind==='Rapid'){
   if(x!==last.x||y!==last.y)throw Error('rapid');
   events.push({type:z>last.z?'retract':'rapid',z});
  }else if(kind==='Linear'){
   events.push({type:'linear',x,y,z,feed});
  }else{
   events.push({cpsArcTolerance:.002,type:w[0]?'cw':'ccw',x,y,z,i:w[1]-last.x,j:w[2]-last.y,plane:'xy',feed});
  }
  last={x,y,z};
 }
 const values={programNumber:1001,programName:'OFICINA',operationName:'2D-Face',tool:1,diameter:50,rpm:5000,lengthOffset:1,cuttingEdge:1,safeZ:15,workOffset:'G54'};
 const s={coolant:'flood',toolComment:'myToolComment',toolDescription:'myToolDescription',shankDiameter:40,bodyLength:20,reach:50,values,events,setupChange:false,exact:false,rotary:false,operation:'face',toolType:'face-mill',flute:5,flutes:3,feed:1000,plunge:500};
 const task={source:p.cps.source,config:{sections:[s],values:p.cps.values,programName:'OFICINA',programNumber:1001}};
 // The replay has no fitting step. Use the script's 0.002 mm spatial
 // tolerance, stricter than the reference operation's 0.01 mm tolerance.
 const raw=await runCpsSandbox(task);
 const check=text=>verifyCpsOutput(text.replace(/\r?\n$/,'').split(/\r?\n/),[s],p,
  cpsPositioning([{result,values}],[s],p,options));
 check(raw);
 check(original);
 assert.equal(raw.replaceAll('\r\n','\n'),original.replaceAll('\r\n','\n'),n);
 assert.throws(()=>check(raw.replace(/^M0?8\r?$/m,'')),/coolant/);
 assert.throws(()=>check(raw.replace(/^M0?9\r?$/m,'')),/coolant/);
 assert.throws(()=>check(raw.replace('J12.663','J12.662')),/arc centre/);
 // onRapid(X,Y,Z) becomes a separate XY approach and clearance block.
 assert.equal(motionWords(raw).length,n==='uccnc'?9:8);
 save('full-'+n+'.txt',raw);

 // Separately, let Oficina generate its own trajectory for the same stock.
 // This comparison must not substitute the incoming Fusion events.
 const native=[...ncTextChunks(await cpsTargetLines(result,p,options))].join('');
 assert.match(native,/^M0?8$/m);assert.match(native,/^M0?9$/m);
 assert.match(native,/face mill/i);
 assert.notDeepEqual(motionWords(native),motionWords(raw));
 save('oficina-'+n+'.txt',native);
 console.log(n,'same input:',strip(raw).length,'identical blocks,',motionWords(raw).length,
  'motion blocks. Independently planned:',strip(native).length,'blocks,',motionWords(native).length,'motion blocks.');
}
