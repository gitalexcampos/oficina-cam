import assert from 'node:assert/strict';
import test from 'node:test';
import {fromWork,generate,gcode} from '../../../src/cam/engine.js';
import {validateProfile2D} from '../../../src/cam/2d/profile-2d.js';
import {motionPlan,sweptHeight} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const block={size:[40,30,5],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0],
 [0,0,-5,40,0,-5,40,30,-5],[0,0,-5,40,30,-5,0,30,-5]]};
const params={operation:'profile2d',areaMode:'silhouette',silhouetteSide:'outside',tool:'flat',diameter:4,flute:15,reach:40,
 step:1,resolution:.5,meshMode:'adaptive',meshTolerance:.05,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,
 allowance:0,marginX:10,marginY:10,top:0,bottomMargin:0,direction:'x',profileWidth:0,profileTabs:false,
 originRef:'custom',originX:1.1234,originY:-2.3567,originAxis:'y+',originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'model-bottom',
 profilePassMode:'continuous',profileRampStep:.5,profileRampAngle:2,profileRampFeed:720,profileFinishTurns:1};
const contour=changes=>generate(block,{...params,...changes});
const near=(a,b,eps=.00051)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);
const xy=({a,b})=>Math.hypot(b[0]-a[0],b[1]-a[1]);

// Count actual turns around the part. A turn can cross row boundaries and a
// single row can contain many turns, so neither row counts nor metadata suffice.
function revolutions(moves,cx=20,cy=15){
 let radians=0;
 for(const {a:[ax,ay],b:[bx,by]} of moves){
  const x=ax-cx,y=ay-cy,u=bx-cx,v=by-cy;
  radians+=Math.atan2(x*v-y*u,x*u+y*v);
 }
 return Math.abs(radians)/(2*Math.PI);
}
function replay(result,posts=['mach3']){
 const {segments}=motionPlan(result);
 for(const postProcessor of posts){
  const {moves}=ncMotionRecords(gcode(result,{postProcessor}).split('\n'));
  assert.equal(moves.length,segments.length,postProcessor);
  for(const [i,[mode,x,y,z,feed]] of moves.entries()){
   const s=segments[i];
   assert.equal(mode==='G0',s.kind==='rapid');
   assert.equal(feed,s.feed);
   fromWork([x,y,z],result.origin).forEach((v,k)=>near(v,s.b[k]));
  }
 }
 const first=segments.findIndex(s=>s.kind==='cut'),last=segments.findLastIndex(s=>s.kind==='cut');
 assert.ok(first>=0);
 assert.ok(segments.slice(0,first).every(s=>s.b[2]>=0),'no plunge into uncut stock');
 assert.ok(segments.every(s=>s.b[2]>=0||s.b[2]>=s.a[2]||xy(s)>1e-8),'every descent below stock top also moves in XY');
 assert.ok(segments.slice(last+1).some(s=>s.kind==='rapid'&&s.b[2]>=params.safe-.001),'safe final retract');
 const cutting=segments.slice(first,last+1);
 assert.ok(cutting.every(s=>s.kind==='cut'),'no rapid or re-entry between turns');
 return cutting;
}
for(const silhouetteSide of ['inside','outside']){
 test('Continuous 2D Contour · '+silhouetteSide+' · ten descending turns followed by two flat turns',()=>{
  const moves=replay(contour({silhouetteSide,profileFinishTurns:2}),['mach3','estlcam','grbl','linuxcnc']);
  const finishAt=moves.findIndex(s=>s.feed===params.feed);
  assert.ok(finishAt>0);
  const ramp=moves.slice(0,finishAt),finish=moves.slice(finishAt);
  near(revolutions(ramp),10);
  near(revolutions(finish),2);
  assert.ok(finish.every(s=>s.feed===params.feed&&s.a[2]===-5&&s.b[2]===-5));
  assert.ok(ramp.every(s=>s.feed===720&&s.a[2]>=s.b[2]&&xy(s)>0));
  // Check the drop throughout the path, allowing the small approach in air.
  const length=ramp.reduce((sum,s)=>sum+xy(s),0);
  let travel=0;
  for(const s of ramp){
   travel+=xy(s);
   near(s.b[2],-5*travel/length,.004);
  }
  const minX=Math.min(...moves.map(s=>s.b[0]));
  near(minX,silhouetteSide==='inside'?2:-2,.15);
 });
}

test('Continuous 2D Contour · maximum angle constrains the actual compensated perimeter',()=>{
 for(const silhouetteSide of ['outside','inside']){
  const moves=replay(contour({silhouetteSide,profileRampStep:2,profileRampAngle:.2,profileRampFeed:undefined}));
  const ramp=moves.filter(s=>s.feed===params.plunge),finish=moves.filter(s=>s.feed===params.feed);
  near(revolutions(finish),1);
  const slope=Math.tan(.2*Math.PI/180),perimeter=finish.reduce((n,s)=>n+xy(s),0);
  near(revolutions(ramp),Math.ceil(5/(slope*perimeter)));
  for(const s of ramp)assert.ok(s.a[2]-s.b[2]<=xy(s)*slope+.0011,'ramp angle within NC rounding precision');
 }
});

test('Continuous 2D Contour · defaults, small pitch and a non-divisible depth',()=>{
 for(const [step,count] of [[undefined,10],[.2,25],[.7,8]]){
  const moves=replay(contour({profileRampStep:step,profileRampFeed:undefined,profileFinishTurns:undefined}));
  const ramp=moves.filter(s=>s.feed===params.plunge),finish=moves.filter(s=>s.feed===params.feed);
  near(revolutions(ramp),count);
  near(revolutions(finish),1);
  near(ramp.at(-1).b[2],-5);
  assert.ok(moves.every(s=>s.b[2]>=-5),'last turn never overshoots the bottom');
 }
});

test('Continuous 2D Contour · each selected CAD circle gets its own pitch and safe transfer',()=>{
 const circle=(x,radius)=>({circle:{center:[x,15],radius},z:0,
  points:[[x+radius,15],[x,15+radius],[x-radius,15],[x,15-radius]]});
 const r=contour({areaMode:'cad-profile',cadProfiles:[circle(10,6),circle(30,9)],silhouetteSide:'inside',profileRampAngle:1});
 const code=gcode(r);
 assert.match(code,/^G[23] /m,'keep exact CAD arcs on the finishing turns');
 const {start,moves}=ncMotionRecords(code.split('\n')),groups=[];
 let a=fromWork(start,r.origin),cutting=false;
 for(const [mode,x,y,z,feed] of moves){
  const b=fromWork([x,y,z],r.origin);
  if(mode==='G0'){
   if(xy({a,b})>0)assert.ok(Math.min(a[2],b[2])>=params.safe);
   cutting=false;
  }else{
   if(!cutting)groups.push([]);
   groups.at(-1).push({a,b,feed});
   cutting=true;
  }
  a=b;
 }
 assert.equal(groups.length,2);
 for(const group of groups){
  const cx=group[0].a[0]<20?10:30;
  // Ø12 limits the drop to ~0.438 mm at 1°. Ø18 is capped at 0.5 mm.
  near(revolutions(group.filter(s=>s.feed===720),cx),cx===10?12:10);
  const finish=group.filter(s=>s.feed===1800);
  near(revolutions(finish,cx),1);
  assert.ok(finish.every(s=>s.a[2]===-5&&s.b[2]===-5));
 }
});

test('Continuous 2D Contour · tab envelope also protects the finishing revolutions',()=>{
 for(const profileTabShape of ['rectangular','triangular']){
  const moves=replay(contour({profileTabs:true,profileTabPosition:'manual',profileTabPoints:[[20,0]],profileTabWidth:4,
   profileTabHeight:1,profileTabShape,profileFinishTurns:2}));
  for(let x=18;x<=22;x+=.25){
   let remaining=0;
   for(const s of moves)remaining=Math.min(remaining,sweptHeight(x,-2,s.a,s.b,2,false));
   const height=profileTabShape==='rectangular'?1:1-Math.abs(x-20)/2;
   assert.ok(remaining>=-5+height-1e-8,'holding tab survives the full cutter sweep');
  }
  assert.ok(moves.some(s=>sweptHeight(10,-2,s.a,s.b,2,false)<=-4.999),'reaches depth beside the tab');
 }
});

test('Continuous 2D Contour · start and exit respect distinct lead selections',()=>{
 const ref=(x,y)=>({x,y,mode:'required',kind:'edge'});
 const r=contour({leads:{enabled:true,entry:ref(18,0),exit:ref(40,15),in:{radius:1,angle:90,length:.5,vertical:.2,side:'auto'}}});
 const [start,end]=r.leadMarkers;
 near(start.actual[0],18);near(end.actual[1],15);
 assert.ok(start.actual[1]<-2&&end.actual[0]>42);
 const motion=replay(r);
 assert.ok(motion[0].a[2]>=0);
 near(end.actual[2],-5);
 near(motion.at(-1).b[2],-4.8); // Matched exit arc lifts 0.2 mm after the flat lap.
});

test('Continuous 2D Contour · invalid settings, inadequate flute length and open selections are rejected',()=>{
 for(const [key,values] of Object.entries({
  profileRampStep:[0,-1,.0009,10001,NaN,Infinity],profileRampFeed:[0,-1,1000001,NaN,Infinity],
  profileRampAngle:[0,45.1],profileFinishTurns:[0,-1,1.5,11,NaN,Infinity]
 }))for(const value of values)assert.throws(()=>contour({[key]:value}),Error,key+' = '+value);
 assert.throws(()=>contour({flute:3}));
 assert.throws(()=>contour({profileRampStep:.001}),/limite de cálculo/i);
 const line={...params,areaMode:'model-lines',profileLines:[{id:'edge',a:[0,0,0],b:[40,0,0]}]};
 assert.doesNotThrow(()=>validateProfile2D({...line,profilePassMode:'multiple'}));
 assert.throws(()=>validateProfile2D(line));
 const fixture={id:'c',name:'Clamp',type:'box',width:4,depth:4,height:10,x:18,y:-4,z:-1,clearance:0};
 assert.throws(()=>generate(block,params,undefined,{fixtures:[fixture]}),/fixador/i);
});

test('Inactive continuous settings do not affect legacy single and multiple contours',()=>{
 for(const profilePassMode of ['multiple','single']){
  const p={...params,profilePassMode};
  delete p.profileRampStep;delete p.profileRampFeed;delete p.profileFinishTurns;
  const old=generate(block,p);
  assert.equal(gcode(contour({profilePassMode,profileFinishTurns:3})),gcode(old));
  if(profilePassMode==='multiple')assert.equal(gcode(generate(block,{...p,profilePassMode:undefined})),gcode(old));
 }
});

test('Steep multi-pass entries follow only the necessary part of the compensated loop',()=>{
 for(const profileRampAngle of [10.1,15,30,45,60,89.9]){
  const r=contour({profilePassMode:'multiple',profileRampAngle});
  assert.equal(r.paths.length,6);
  for(let i=0;i<6;i+=2){
   const ramp=r.paths[i],cut=r.paths[i+1];
   const run=ramp.slice(1).reduce((s,q,j)=>s+xy({a:ramp[j],b:q}),0);
   const drop=ramp[0][2]-ramp.at(-1)[2];
   near(run,drop/Math.tan(profileRampAngle*Math.PI/180),.002);
   assert.deepEqual(ramp.at(-1),cut[0]);
   assert.deepEqual(cut[0],cut.at(-1));
   if(i)assert.deepEqual(r.paths[i-1].at(-1),ramp[0]);
   assert.equal(r.pathFeeds[i],params.plunge);
   assert.equal(r.pathFeeds[i+1],params.feed);
   assert.ok(cut.every(q=>q[2]===cut[0][2]));
  }
  replay(r,['mach3','estlcam','grbl','linuxcnc']);
  const s=motionPlan(r).segments;
  assert.equal(s.filter(m=>m.kind==='plunge').length,1);
  assert.ok(s.every(m=>m.b[2]>=-5&&!(m.a[2]<=0&&m.b[2]<m.a[2]&&xy(m)===0)));
  assert.ok(!/NaN|Infinity/.test(gcode(r)));
 }
});
test('Angle limits do not authorize vertical motion or change single passes',()=>{
 for(const angle of [11,30,45]){
  const r=contour({profileRampAngle:angle,profileRampStep:1});
  assert.equal(r.profile2d.ramps[0].turns,5);
 }
 for(const [profilePassMode,profileRampAngle] of [['single',10.1],['multiple',90],['multiple',91],['continuous',45.1]]){
  assert.throws(()=>contour({profilePassMode,profileRampAngle}),/rampa/i);
 }
 assert.throws(()=>contour({profilePassMode:'multiple',profileRampAngle:89.9,depth:.1}),/rampa/i);
});
test('A holding tab cannot turn the end of a partial ramp into a steeper dive',()=>{
 const settings={profilePassMode:'multiple',profileRampAngle:15,depth:5,profileTabs:true,
  profileTabPosition:'manual',profileTabWidth:4,profileTabHeight:2,profileTabShape:'rectangular'};
 const trial=contour({...settings,profileTabs:false});
 const row=trial.paths[0],point=row.at(-1);
 const tab=[Math.max(0,Math.min(40,point[0])),Math.max(0,Math.min(30,point[1]))];
 const r=contour({...settings,profileTabPoints:[tab]});
 const ramp=replay(r).filter(s=>s.feed===params.plunge);
 assert.ok(ramp.some(s=>s.b[2]>s.a[2]),'cross the bridge while ramping');
 for(const s of ramp)assert.ok(s.a[2]-s.b[2]<=Math.tan(Math.PI/12)*xy(s)+.0015);
 near(ramp.at(-1).b[2],-5);
});

test('Partial entries preserve STEP quadrants, cut direction and selected lead positions',()=>{
 const common={profilePassMode:'multiple',profileRampAngle:30};
 for(const profileDirection of ['climb','conventional']){
  const circle={circle:{center:[20,15],radius:9},z:0,points:[[29,15],[20,24],[11,15],[20,6]]};
  const r=contour({...common,profileDirection,areaMode:'cad-profile',cadProfiles:[circle],silhouetteSide:'inside'});
  for(const i of [1,3,5]){
   assert.equal(r.pathArcs[i].length,4);
   assert.deepEqual(r.paths[i-1].at(-1),r.paths[i][0]);
   assert.deepEqual(r.paths[i].at(-1),r.paths[i][0]);
   if(i>1)assert.deepEqual(r.paths[i-2].at(-1),r.paths[i-1][0]);
  }
  assert.match(gcode(r),/^G[23] /m);
 }
 const ref=(x,y)=>({x,y,mode:'required',kind:'edge'});
 const r=contour({...common,leads:{enabled:true,entry:ref(18,0),exit:ref(40,15),
  in:{radius:1,angle:90,length:.5,vertical:.2,side:'auto'}}});
 near(r.leadMarkers[0].actual[0],18);
 near(r.leadMarkers[1].actual[1],15);
 replay(r);
});
