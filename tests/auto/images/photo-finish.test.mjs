import assert from 'node:assert/strict';
import {photoBlock,photoEncode,photoPaths,photoDecode} from '../../../src/images/photo-vcarve.js';
import {photoDepthGrid,photoGrooveGeometry,photoFinishSettings} from '../../../src/images/photo-finish.js';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const finish={version:1,mode:'p1',lock:'spacing',reserve:.1,zError:.04,tipError:.02,minDepth:.06,filter:true,protect:true};
const cols=64,rows=32,stock=photoBlock(32,16,3);
function raster(fn){
 const data=new Uint8Array(cols*rows*2);
 for(let i=0;i<cols*rows;i++)data.set(fn(i%cols,Math.floor(i/cols)),i*2);
 return photoEncode(data);
}
const photo={name:'sample.png',original:'YQ==',sourceWidth:cols,sourceHeight:rows,crop:{x:0,y:0,w:cols,h:rows},widthMM:32,cols,rows,
 pixels:raster(()=>[0,255]),angle:0,spacing:.9,contrast:1,invert:false,finish};
const p={tool:'vbit',diameter:6,vAngle:60,tipDiameter:.1,flute:4,flutes:2,operation:'photo',areaMode:'stock',
 direction:'x',safe:5,depth:.545,feed:500,plunge:100,rpm:12000,resolution:.2,allowance:0,marginX:0,marginY:0,top:0,step:1,limitTopRef:'stock-top',limitBottomRef:'model-bottom',photo};
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const withFinish=(changes,params={})=>({...p,...params,photo:{...photo,finish:{...finish,...changes}}});
const base=photoGrooveGeometry(p);
near(base.width,.729312,.000001);near(base.gap,.170688,.000001);near(base.worstGap,.1025,.000001);
const detail={...p,depth:.455,photo:{...photo,spacing:.8,finish:{...finish,mode:'p2'}}};
near(photoGrooveGeometry(detail).worstGap,.10642,.00001);
const short=photoGrooveGeometry({...p,tipDiameter:.3});
assert.ok(short.depth<.545&&short.worstGap>=.1);
const wide=photoGrooveGeometry(withFinish({lock:'depth'},{tipDiameter:.3}));
assert.ok(wide.spacing>.9&&wide.worstGap>=.1);near(wide.depth,.545);
near(photoGrooveGeometry(p,.32).depth,.28);
assert.throws(()=>photoGrooveGeometry(withFinish({lock:'depth'}),.32));
assert.throws(()=>photoGrooveGeometry(withFinish({reserve:.85})));
for(const bad of [{minDepth:0},{version:2},{zError:NaN},{tipError:-1},{filter:0},{protect:null},{lock:'bad'},{mode:'p3'}])
 assert.throws(()=>photoFinishSettings({...finish,...bad}));
for(const a of [p,detail]){
 const tone=(v,alpha=255)=>photoDepthGrid(a,photoDecode(raster(()=>[v,alpha])),16,photoGrooveGeometry(a)).values[0];
 near(tone(0),a.depth);near(tone(255),0);near(tone(0,128),a.depth*128/255);
 assert.equal(tone(242)===0,a===detail);
 const params={...a,photo:{...a.photo,angle:33,pixels:raster((x,y)=>[x*3+y,255])}};
 const r=generate(stock,params),motion=motionPlan(r),nc=ncMotionRecords(gcode(r).split('\n')).moves;
 assert.equal(nc.length,motion.segments.length);
 for(const [i,s] of motion.segments.entries()){
  assert.equal(nc[i][0]==='G0',s.kind==='rapid');
  fromWork(nc[i].slice(1,4),r.origin).forEach((v,k)=>near(v,s.b[k],.00051));
 }
}
for(const depth of [.1,.5]){
 const params={...p,depth,photo:{...photo,finish:{...finish,filter:false}}};
 const bytes=Uint8Array.from({length:2*cols*rows},(_,i)=>i%2?255:255-(i/2)%256);
 const {values}=photoDepthGrid(params,bytes,16,photoGrooveGeometry(params));
 for(let i=1;i<256;i++)assert.ok(values[i]>=values[i-1]-1e-10,'monotonic darkness');
}
// Exact white must remain a break even when the smoothing kernel spans black neighbours.
const white=raster(x=>[x===24?255:0,255]);
const grid=photoDepthGrid(p,photoDecode(white),16,base);
assert.equal(grid.values[24],0);assert.ok(grid.values[23]>0);
const edge=(base.width+finish.tipError+base.slope*finish.zError)/2;
for(const row of photoPaths(p).paths)for(const [x,y] of row)assert.ok(Math.min(x,y,32-x,16-y)>=edge);
assert.throws(()=>photoGrooveGeometry({...p,photo:{...photo,spacing:.05}}),/Passo mínimo necessário/);
const {finish:unused,...legacy}=photo;
const classic={...p,photo:legacy};
for(const parameters of [classic,p,detail]){
 const item={name:'photo',parameters,toolNumber:8};
 const snapshot=serializeProject({name:'sample',modelName:'sample',originalModel:stock,rotation:[0,0,0],setup:{},draft:item,operations:[{id:1,...item}],tools:[]});
 const data=JSON.parse(snapshot);
 assert.equal(data.version,parameters===classic?13:23);
 const parsed=parseProject(snapshot),reopened=parsed.operations[0].parameters;
 const previewPhoto=JSON.stringify({...data,version:20});
 if(parameters===classic)assert.throws(()=>parseProject(previewPhoto));
 else assert.deepEqual(parseProject(previewPhoto),parsed);
 assert.deepEqual(reopened.photo,parameters.photo);
 assert.deepEqual(photoPaths(parameters).paths,photoPaths(reopened).paths);
 data.version=parameters===classic?23:13;
 assert.throws(()=>parseProject(JSON.stringify(data)));
}
console.log('PASS Photo finish: land, pitch/depth lock, stock limit, tone profiles, alpha, invalid settings, versions 13/20/23, simulation vs Mach3.');
