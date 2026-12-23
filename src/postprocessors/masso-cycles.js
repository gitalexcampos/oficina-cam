import {drillPauseMilliseconds} from '../cam/2d/drilling.js';
import {motionFeedValue,toWork} from '../cam/engine.js';
import {ncOutputFormat} from './post-processors.js';

// MASSO mill, G81/G82, G98, G80: G98 returns to the initial Z, not R.
// https://docs.masso.com.au/supported-g-codes/g82-drilling-canned-cycle-with-dwell
// https://docs.masso.com.au/supported-g-codes/g98-canned-cycle-retract-back-to-the-initial-z
// The incoming XYZ stream has already passed the MASSO dialect check.
// Match the actual (rounded) moves, not only the selected drilling cycle.
// G83 is deliberately left expanded: Oficina measures each peck from the
// opening, and feeds in again from R. Q alone doesn't guarantee both.
export function* massoDrillingLines(lines,result,format=ncOutputFormat()){
 const {p,paths,origin,drilling}=result;
 if(p.operation!=='drill'||!['simple','dwell'].includes(p.drillCycle)){yield* lines;return;}
 const invalid=()=>{throw Error('Percurso de furação alterado. Recalcule a operação.');};
 if(p.tool!=='drill'||!paths.length||paths.length!==drilling?.holes||paths.length!==p.drillHoles.length)invalid();
 const ms=p.drillCycle==='dwell'?drillPauseMilliseconds(p.drillDwell):0;
 const rounded=(n,axis)=>Number(axis===2?format.z(n):format.xyz(n));
 const safe=rounded(p.safe-origin.position[2],2),feed=format.feed(motionFeedValue(p.feed));
 const blocks=lines[Symbol.iterator](),take=()=>blocks.next().value;
 const safeMove=line=>/^G0 Z-?\d+\.\d+$/.test(line)&&Number(line.slice(4))===safe;
 const modes=new Set([format.unit,'G17','G90','G94','G80','G54']);
 let ready=false,index=0,currentFeed=0,initialZ=false;
 for(const line of blocks){
  if(!ready){
   // The validated operation header includes units, G17 G90 G94 G80 and
   // spindle startup. Only consume the following motion stream.
   if(line==='G4 P3000'){
    if(modes.size)invalid();
    ready=true;
   }else if(!line.startsWith('(')&&!modes.delete(line)&&line!=='G40'&&!safeMove(line)&&!/^S\d+ M3$/.test(line))invalid();
   yield line;continue;
  }
  if(!index&&!initialZ&&safeMove(line)){initialZ=true;yield line;continue;}
  if(index===paths.length){
   if(line!=='M5'||take()!=='M30'||!blocks.next().done)invalid();
   yield* ['M5','M30'];return;
  }
  const xy=/^G0 X(-?\d+\.\d+) Y(-?\d+\.\d+)$/.exec(line);
  const row=paths[index++];
  if(!initialZ||!xy||row.length!==2)invalid();
  const [x,y,r]=toWork(row[0],origin).map(rounded),[endX,endY,z]=toWork(row[1],origin).map(rounded);
  if(Number(xy[1])!==x||Number(xy[2])!==y||x!==endX||y!==endY||!(safe>=r&&r>z))invalid();
  let cut=take();
  if(/^G0 Z-?\d+\.\d+$/.test(cut)){
   if(Number(cut.slice(4))!==r)invalid();
   cut=take();
  }else if(r!==safe)invalid();
  const drill=/^G1 Z(-?\d+\.\d+)(?: F(\d+\.\d+))?$/.exec(cut);
  if(!drill||Number(drill[1])!==z)invalid();
  if(drill[2]!==undefined)currentFeed=Number(drill[2]);
  if(currentFeed!==Number(feed)||ms&&take()!=='G04 P'+ms)invalid();
  const retract=take();
  if(!safeMove(retract))invalid();
  // Retain the explicit XY rapid *before* activating the canned cycle.
  // Cancel each hole immediately so that transfers, setup and tool changes
  // can never repeat the cycle. Keep the explicit final Z for file preflight.
  yield line;
  yield 'G98 '+(ms?'G82':'G81')+' '+line.slice(3)+' Z'+drill[1]+' R'+r.toFixed(format.inch?8:3)+(ms?' P'+ms:'')+' F'+feed;
  yield 'G80';
  yield retract;
 }
 invalid();
}
