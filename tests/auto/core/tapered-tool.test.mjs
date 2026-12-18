import assert from 'node:assert/strict';
import {cutterProfile,validateTaper} from '../../../src/tools/cutter.js';
import {generate,gcode,normalize} from '../../../src/cam/engine.js';
import {sweptTaperHeight,removeSweep,createStock,Simulation} from '../../../src/simulation/simulation.js';
import {saveLibraryTool,readToolLibrary,serializeToolLibrary,importToolLibrary} from '../../../src/tools/tool-library.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
const p={tool:'tapered-ball',diameter:2,taperAngle:12,flute:12,operation:'parallel',step:.7,resolution:.3,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.1,margin:0,top:1,direction:'x'};
const profile=cutterProfile(p),near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
near(profile.offset(0),0);near(profile.offset(profile.tangentRadius),profile.tangentZ);near(profile.offset(profile.radius),p.flute);
near(profile.radiusAtHeight(profile.tangentZ),profile.tangentRadius);
const dt=1e-6;near((profile.offset(profile.tangentRadius+dt)-profile.offset(profile.tangentRadius-dt))/(2*dt),1/Math.tan(p.taperAngle*Math.PI/180),.0001);
for(const taperAngle of [undefined,NaN,0,-2,46,Infinity])assert.throws(()=>validateTaper({...p,taperAngle}));
assert.throws(()=>validateTaper({...p,flute:.1}));
// Independent sweep oracle: dense tool placements across rising/falling XYZ segments.
for(const [a,b] of [[[0,0,-7],[8,3,-1]],[[8,3,-1],[0,0,-7]],[[0,0,-5],[0,0,-2]],[[0,0,-4],[9,0,-4]]])for(const [x,y] of [[0,0],[3,1],[5,2],[4,4],[20,20]]){
 let expected=Infinity;for(let i=0;i<=15000;i++){const t=i/15000,d=Math.hypot(x-a[0]-(b[0]-a[0])*t,y-a[1]-(b[1]-a[1])*t);if(d<=profile.radius)expected=Math.min(expected,a[2]+(b[2]-a[2])*t+profile.offset(d));}
 const actual=sweptTaperHeight(x,y,a,b,profile);if(expected===Infinity)assert.equal(actual,Infinity);else {assert.ok(actual<=expected+1e-7);near(actual,expected,.005);}
 const mid=a.map((v,i)=>(v+b[i])/2);const split=Math.min(sweptTaperHeight(x,y,a,mid,profile),sweptTaperHeight(x,y,mid,b,profile));if(Number.isFinite(actual))near(actual,split,1e-7);
}
// A steep ramp requires the cone to lift the tip more than a cylindrical ball cutter.
const ramp=normalize([[0,0,0,12,0,8,12,12,8],[0,0,0,12,12,8,0,12,0]]);
const result=generate(ramp,p),ball=generate(ramp,{...p,tool:'ball'});
const wall=normalize([[0,0,0,6,0,0,6,12,0],[0,0,0,6,12,0,0,12,0],[6,0,8,12,0,8,12,12,8],[6,0,8,12,12,8,6,12,8]]),wallCone=generate(wall,p),wallBall=generate(wall,{...p,tool:'ball'});
// Collinear compaction leaves different vertex counts for the two profiles.
// Compare the actual interpolated tip height at the same physical XY instead
// of assuming that vertex i names the same location in both programs.
function wallTipAt(result,x,y){let z=Infinity;for(const row of result.paths)for(let i=1;i<row.length;i++){const a=row[i-1],b=row[i];if(Math.abs(a[1]-y)>1e-8||Math.abs(b[1]-y)>1e-8||x<Math.min(a[0],b[0])-1e-8||x>Math.max(a[0],b[0])+1e-8)continue;const t=b[0]===a[0]?0:(x-a[0])/(b[0]-a[0]);z=Math.min(z,a[2]+t*(b[2]-a[2]));}return z;}
const wallY=wallCone.paths[Math.floor(wallCone.paths.length/2)][0][1];let wallLift=0;
for(let i=1;i<120;i++){const x=i/10,coneZ=wallTipAt(wallCone,x,wallY),ballZ=wallTipAt(wallBall,x,wallY);assert.ok(Number.isFinite(coneZ)&&Number.isFinite(ballZ),'both profiles cover every sampled position');assert.ok(coneZ>=ballZ-1e-8,'wider conical body cannot lower the tip through the wall');wallLift=Math.max(wallLift,coneZ-ballZ);}
assert.ok(wallLift>.1,'conical body raises the tip beside the steep wall');
for(const row of result.paths)for(let i=1;i<row.length;i++)for(const t of [0,.5,1]){
 const tip=row[i-1].map((v,k)=>v+(row[i][k]-v)*t);
 for(let d=0;d<=profile.radius;d+=.2)for(const angle of [0,Math.PI/4,Math.PI/2,Math.PI]){const x=tip[0]+d*Math.cos(angle),y=tip[1]+d*Math.sin(angle);if(x>=0&&x<=12&&y>=0&&y<=12)assert.ok(tip[2]+profile.offset(d)>=(2*x/3-8)+p.allowance-1e-7);}
}
const restricted=generate(ramp,{...p,areaMode:'silhouette'});
for(const row of restricted.paths)for(const [x,y] of row)assert.ok(Math.min(x,y,12-x,12-y)>=profile.radius);
const sim=new Simulation(result);while(!sim.advance(sim.plan.duration,100000,1000)){}assert.ok(sim.stock.removed>0);assert.ok([...sim.stock.heights].every(Number.isFinite));
const stock=createStock(result);removeSweep(stock,[6,6,-5],[6,6,-5],p);for(let j=0;j<stock.ny;j++)for(let i=0;i<stock.nx;i++){const d=Math.hypot(stock.x0+(i+.5)*stock.dx-6,stock.y0+(j+.5)*stock.dy-6),expected=d>profile.radius?stock.top:Math.max(stock.bottom,Math.min(stock.top,-5+profile.offset(d)));near(stock.heights[j*stock.nx+i],expected);}
assert.ok(gcode(result).includes('CONICA ESFERICA / PONTA D2.000 / ANGULO POR LADO 12.000'));
const entry={result,toolNumber:1,name:'Cônica'},other={result:{...result,p:{...p,taperAngle:8}},toolNumber:1};
const sameNumber=createProgram([entry,other]);assert.equal(sameNumber.toolChanges,1);assert.ok(programGcode(sameNumber).includes('(MESMO NUMERO T1 - FRESA DIFERENTE - TROCA OBRIGATORIA)'));
const program=createProgram([entry,{...other,toolNumber:2}]);assert.deepEqual(programGcode(program).split('\n').filter(line=>/^T\d+ M6$/.test(line)),['T2 M6']);
const mem=()=>{let raw=null;return {getItem:()=>raw,setItem:(k,v)=>{raw=v}};},store=mem(),dest=mem();
const saved=saveLibraryTool(store,{...p,name:'Cônica teste',toolNumber:31,notes:''});assert.equal(saved.taperAngle,12);importToolLibrary(dest,serializeToolLibrary(readToolLibrary(store)));assert.deepEqual(readToolLibrary(dest),readToolLibrary(store));
assert.throws(()=>generate(ramp,{...p,operation:'face'}),/Faceamento/);
console.log('PASS: tapered-ball tangency, validation, XYZ sweep oracle/splitting, cone/ramp clearance, full-body boundary, stock simulation, NC metadata, same-number tool changes and library backup.');
