import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {generate,demo,gcodeLines} from '../../../src/cam/engine.js';
import {threadToolDefaults} from '../../../src/tools/thread-mill.js';
import {threadStandards} from '../../../src/cam/2d/thread-standards.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {configureProfileUnits,parseProfile} from '../../../src/postprocessors/custom-profiles.js';
import {customProgramLines} from '../../../src/postprocessors/custom-program.js';

const posts=['mach3','grbl','mach4','masso','linuxcnc','fluidnc','estlcam'];
const twoPi=2*Math.PI;
const xy=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b+' (limit '+tol+')');
const setup={originRef:'custom',originX:1.334,originY:3.666,originAxis:'y-',safe:6.35,top:0,
 tool:'flat',diameter:6.35,flute:16,reach:16,feed:1016,plunge:330,rpm:10000,resolution:.5};
const work=([x,y,z])=>[setup.originY-y,x-setup.originX,z];

// Read the file sent to the controller, including modal feed, compact GRBL
// blocks, Estlcam external units and positive Siemens minor-radius words.
// No dependency on the CAM transforms, post formatting or arc parser.
function replay(result,post,unit){
 const custom=post.includes('-'),options={postProcessor:post,outputUnit:unit,estlcamInchConfirmed:true};
 const profile=custom&&parseProfile(readFileSync(new URL('../../../examples/postprocessors/'+post+'.ofpost',import.meta.url),'utf8'));
 const lines=custom?customProgramLines([{program:{operations:[{result,name:'Cut',toolNumber:1}]}}],
  configureProfileUnits(profile,{inch:true}),options):gcodeLines(result,options);
 const scale=unit==='in'?25.4:1,arcs=[],cuts=[];
 let mode,position=[NaN,NaN,NaN],feed,seenUnits=post==='estlcam',seconds=0;
 for(const raw of lines){
  const line=raw.replace(/\([^)]*\)|;.*/g,'');
  const next=position.slice(),ij=[0,0];
  let motion=false,cr,dwell=false;
  for(const [,k,s] of line.matchAll(/(CR=|[A-Z])([-+]?\d+(?:\.\d*)?)/g)){
   const n=Number(s);
   if(k==='G'){
    assert.ok(![18,19,41,42,91,90.1,93,95].includes(n),line);
    if([20,21,700,710].includes(n)){
     assert.equal(n,custom&&post==='sinumerik-828d'?(scale===1?710:700):(scale===1?21:20));
     seenUnits=true;
    }
    if(n===4)dwell=true;
    if([0,1,2,3].includes(n))mode=n;
   }else if(k==='F'&&!dwell)feed=n*(post==='ddcs31'?1:scale);
   else if('XYZ'.includes(k)){next['XYZ'.indexOf(k)]=n*scale;motion=true;}
   else if('IJ'.includes(k))ij['IJ'.indexOf(k)]=n*scale;
   else if(k==='CR=')cr=n*scale;
  }
  if(!motion)continue;
  assert.ok(seenUnits&&mode!==undefined,line);
  const start=position;position=next;
  if(mode===0)continue;
  assert.ok(start.every(Number.isFinite)&&feed>0,line);
  let distance=xy(start,next);
  if(mode>1){
   const sign=mode===2?-1:1;
   let center=[start[0]+ij[0],start[1]+ij[1]];
   if(cr!==undefined){
    assert.ok(cr>0&&distance>0&&cr>=distance/2);
    const h=sign*Math.sqrt(cr**2-distance**2/4)/distance;
    center=[(start[0]+next[0])/2-h*(next[1]-start[1]),(start[1]+next[1])/2+h*(next[0]-start[0])];
   }
   const radius=xy(start,center),endRadius=xy(next,center);
   close(endRadius,radius,.000002);
   const angle=p=>Math.atan2(p[1]-center[1],p[0]-center[0]);
   const turn=sign*(angle(next)-angle(start)),sweep=turn>0?turn:turn+twoPi;
   arcs.push({center,radius,start,end:next,sweep,ccw:sign===1,feed});
   distance=radius*sweep;
  }
  cuts.push(next);
  seconds+=60*Math.hypot(distance,next[2]-start[2])/feed;
 }
 assert.ok(seenUnits&&seconds>0);
 return {arcs,cuts,seconds};
}

// Over the entire interpolation the angle and Z are affine. The sum of
// centre drift, initial ray drift and radius times sweep error bounds XY
// deviation even when a reversed direction would end at the same point.
function spanError(a,b){
 assert.equal(a.ccw,b.ccw);
 const horizontal=xy(a.center,b.center)*2+xy(a.start,b.start)+b.radius*Math.abs(a.sweep-b.sweep);
 const axial=Math.max(Math.abs(a.start[2]-b.start[2]),Math.abs(a.end[2]-b.end[2]));
 return Math.max(Math.hypot(horizontal,axial),Math.hypot(xy(a.end,b.end),axial));
}
function checkPair(result,post,nominal,stats){
 const mm=replay(result,post,'mm'),inch=replay(result,post,'in');
 close(mm.seconds,inch.seconds,.0001);
 assert.equal(mm.arcs.length,nominal.length,post);
 assert.equal(inch.arcs.length,nominal.length,post);
 for(const [i,arc] of inch.arcs.entries()){
  const ref=nominal[i],delta=spanError(arc,mm.arcs[i]);
  close(arc.feed,mm.arcs[i].feed,.00000026);
  assert.ok(delta<.000002,post+' #'+i+' drift '+delta);
  for(const candidate of [arc,mm.arcs[i]]){
   const error=spanError(candidate,ref);
   assert.ok(error+ref.spent<=ref.limit,post+' #'+i+' error '+error+' budget '+(ref.limit-ref.spent));
   stats.error=Math.max(stats.error,error);
  }
  stats.drift=Math.max(stats.drift,delta);
  stats.pairs++;
 }
 return inch.arcs;
}

test('STEP circle: actual G2/G3 cutter envelope, both offsets and CR= vs IJ',async t=>{
 const bytes=readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url)),occt=await initializeOCCT();
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const step=encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM);
 const source={key:'test',name:'hole.step',format:'step',lastModified:0,size:bytes.byteLength,step};
 const circle=stepProfilesForModel(source,model,model).find(p=>p.z===0&&p.circle);
 const stats={pairs:0,error:0,drift:0};
 for(const [side,sign] of [['inside',-1],['outside',1]]){
  const p={...setup,operation:'profile2d',step:1,meshMode:'adaptive',meshTolerance:.04,depth:4,allowance:0,
   marginX:10,marginY:10,bottomMargin:0,direction:'x',profilePassMode:'multiple',profileRampAngle:5,
   profileWidth:0,profileTabs:false,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,
   areaMode:'cad-profile',cadProfile:circle,profileOffsetEnabled:true,profileOffset:2,silhouetteSide:side};
  const result=generate(model,p),nominal=result.pathArcs.flat().map(a=>({
   start:a.startPoint,end:a.endPoint,center:a.center,radius:a.radius,sweep:a.sweep,ccw:!a.clockwise,limit:a.tolerance,spent:a.maxDeviation
  }));
  assert.equal(nominal.length,8);
  const center=work([27,17,0]),target=10+sign*2;
  for(const post of [...posts,'fanuc-0i-mf-plus','sinumerik-828d']){
   const arcs=checkPair(result,post,nominal,stats);
   for(const a of arcs){
    close(xy(a.center,center),0,.000001);
    close(a.sweep,Math.PI/2,.000001);
    // The CAD planner reserves 4 microns on the selected side of the wall.
    close(a.radius-sign*p.diameter/2,target+sign*.004,.000001);
   }
  }
 }
 t.diagnostic(JSON.stringify(stats));
});

const bore={...setup,operation:'bore',drillHoles:[{kind:'manual',xy:[21.394,20.856]}],areaMode:'stock',
 boreMode:'helical',boreDiameter:19.05,pilotDiameter:0,depth:1.905,step:1.33,allowance:.1778,axialAllowance:.127,
 meshTolerance:.004,millDirection:'climb',radialCorrection:.0508,finishPasses:1,limitBottomRef:'custom',limitBottomOffset:-8.89};
const size=threadStandards.unc.find(x=>x.key==='1/4-20');
const thread={...bore,...threadToolDefaults,operation:'thread',threadPitchMax:1.27,allowance:0,axialAllowance:0,radialCorrection:0,
 threadSide:'internal',threadHand:'right',threadStarts:1,threadPasses:1,threadDiameter:size.diameter,threadPitch:size.pitch,
 pilotDiameter:size.pilot,blankConfirmed:true,holeClearance:.5,threadStandard:'unc',threadSize:size.key,
 millDirection:'conventional',limitBottomOffset:-7.62};

for(const p of [bore,thread])test(p.operation+': full turns, pitch, tool compensation and G1 fallback',t=>{
 const result=generate(demo(),p),stats={pairs:0,error:0,drift:0};
 const nominal=result.pathArcs.flatMap((row,i)=>row.map(a=>({
  start:work(result.paths[i][a.start]),end:work(result.paths[i][a.end]),center:work(a.center),
  radius:a.radius,sweep:a.sweep,ccw:!a.clockwise,limit:a.tolerance,spent:0
 })));
 assert.ok(nominal.length>10);
 const boreCenter=work(p.drillHoles[0].xy);
 for(const post of posts){
  const arcs=checkPair(result,post,nominal,stats);
  const rim=Math.max(...arcs.map(a=>xy(a.center,boreCenter)+a.radius))+p.diameter/2;
  if(p===bore){
   close(rim,p.boreDiameter/2-p.allowance+p.radialCorrection,.000002);
   close(Math.min(...arcs.map(a=>a.end[2])),p.limitBottomOffset+p.axialAllowance,.000001);
  }else{
   close(rim,6.35/2,.002);
   // Each pair of half-turns advances exactly one 20-TPI pitch.
   for(let i=0;i<8;i+=2){
    close(xy(arcs[i].start,arcs[i+1].end),0,.000001);
    close(arcs[i].start[2]-arcs[i+1].end[2],25.4/20,.000001);
   }
  }
 }
 // DDCS 3.1 receives the linearized helix. The chord error is bounded
 // separately, in addition to the measured displacement at the endpoints.
 const mm=replay(result,'ddcs31','mm'),inch=replay(result,'ddcs31','in');
 close(mm.seconds,inch.seconds,.0001);
 for(const replayed of [mm,inch]){
  assert.equal(replayed.arcs.length,0);
  let index=0;
  for(const [i,row] of result.paths.entries()){
   const error=row.map(point=>{
    const actual=replayed.cuts[index++],ideal=work(point);
    return Math.hypot(xy(actual,ideal),actual[2]-ideal[2]);
   });
   for(const a of result.pathArcs[i]){
    const chord=a.radius*(a.sweep/(a.end-a.start))**2/8;
    assert.ok(chord+Math.max(...error.slice(a.start,a.end+1))<=a.tolerance);
   }
  }
  assert.equal(index,replayed.cuts.length);
 }
 t.diagnostic(JSON.stringify(stats));
});
