import assert from 'node:assert/strict';
import {createStock,removeSweep} from '../../../src/simulation/simulation.js';

const base={operation:'parallel',tool:'flat',diameter:3,flute:8,step:.6,depth:1.1,resolution:.5,
 top:.5,marginX:.5,marginY:1,bottomMargin:.25,allowance:.12};
const tools=[
 {},{tool:'ball'},{tool:'tapered-ball',diameter:1,taperAngle:4.18},
 {tool:'drill',drillAngle:118},{tool:'drill',drillAngle:180},
 {tool:'vbit',diameter:6,vAngle:60,tipDiameter:0},
 {tool:'vbit',diameter:8,vAngle:36,tipDiameter:.7,flute:4}
].map(tool=>({...base,...tool}));
const segments=[
 [[-3,-4,2],[14,11,1]],                 // above the stock
 [[-8,-4,-2],[-6,-5,-2]],              // entirely outside
 [[-2,1.75+1e-9,-3],[14,1.75+1e-9,-3]],
 [[-2,1.75,-3],[14,1.75,-3]],          // tangent to the y=.25 row for R=1.5
 [[-2,1.75,-3],[14,1.75,-3]],          // repeating a cut must not increment revision
 [[4.25,5.25,2],[4.25,5.25,-2]],       // vertical plunge
 [[7,7,-3],[7+1e-10,7,-4]],            // degenerate XY sweep
 [[-2,3,.2],[13,10,-4.77]],            // oblique ramp through stock boundaries
 [[11.001,4.012,-4.1],[.137,8.17,.12]],
 [[9.19,3.21,-.09],[9.191,3.208,-5]],  // short, steep segment
 [[.25,8.75,-20],[.25,8.75,-20]]       // stationary, below the bottom
];

function run(rust){
 const checkpoints=[];
 function start(result,quality){
  const stock=createStock(result,{quality});
  const {heights,initialHeights,...metadata}=stock;
  assert.ok(heights instanceof Float64Array);
  // A Wasm view occupies only part of its instance's linear memory. Do not
  // silently compare the fallback to itself if the embedded module is stale.
  if(rust)assert.ok(heights.buffer.byteLength>heights.byteLength,'expected a live Wasm stock');
  else assert.equal(heights.buffer.byteLength,heights.byteLength,'expected the JS reference');
  assert.notEqual(heights,initialHeights);
  assert.deepEqual(heights,initialHeights);
  const initial=initialHeights.slice();
  checkpoints.push({...metadata,initial});
  return {stock,cut([a,b],p=result.p){
   removeSweep(stock,a,b,p);
   assert.equal(stock.heights,heights,'the renderer must retain a live view after every sweep');
   assert.deepEqual(stock.initialHeights,initial,'reset must keep the original stock');
   checkpoints.push({heights:heights.slice(),removed:stock.removed,revision:stock.revision});
  }};
 }
 for(const p of tools){
  const {stock,cut}=start({modelSize:[12,9,5],p});
  for(const [i,segment] of segments.entries()){
   const before=stock.revision;
   cut(segment);
   if(i<2||i===4)assert.equal(stock.revision,before);
   if(p.tool==='flat'&&(i===2||i===3))assert.equal(stock.heights[2*stock.nx+5],i===2?stock.top:-3);
  }
  assert.ok(stock.removed>0);
  assert.equal(Math.min(...stock.heights),stock.bottom);
 }

 // A flat plunge to negative zero must leave the same bits as JS.
 const zero=start({modelSize:[3,3,2],p:{...base,diameter:2,resolution:1,marginX:0,marginY:0}});
 zero.cut([[1.5,1.5,2],[1.5,1.5,-0]]);
 assert.ok(Object.is(zero.stock.heights[4],0));

 const plane=start({modelSize:[1,1,0],p:{...base,diameter:2,resolution:1,marginX:0,marginY:0,bottomMargin:0}});
 plane.cut([[.5,.5,2],[.5,.5,0]]);
 assert.ok(Object.is(plane.stock.heights[0],0));
 plane.cut([[.5,.5,0],[.5,.5,-2]]);
 assert.ok(Object.is(plane.stock.heights[0],-0));

 // Non-aligned sampling, source cells smaller than display cells, partially
 // uncovered margins, protected peaks and an invalid height in the rest seed.
 const modelSize=[12,9,5],p={...base,resolution:.47},limits={stockTop:-2.25};
 const stockEnvelope={h:.3,nx:40,ny:30,cells:Float64Array.from({length:1200},(_,i)=>i%13===0?0:-4.7)};
 const restStock={h:.25,nx:50,ny:40,x0:-.25,y0:-.5,
  heights:Float64Array.from({length:2000},(_,i)=>i===537?NaN:i%50===10?.35:i%7-6)};
 const plain={modelSize,p,limits},rest={...plain,restStock};
 for(const result of [{...plain,stockEnvelope},rest,
  {...plain,operations:[{result:rest},{result:plain}]},
  {...plain,operations:[{result:plain},{result:rest}]}]){
  const {cut}=start(result,'standard');
  cut(segments[7]);
  cut(segments[8],tools[2]);
 }
 assert.throws(()=>createStock({...rest,restStock:{...restStock,nx:51}}),/Estoque restante inválido/);
 assert.throws(()=>createStock(plain,{quality:'invalid'}),/Qualidade de simulação inválida/);

 // Keep both views alive while creating and cutting a larger stock. Include
 // the quality cap, switching profiles on one stock and resetting in place.
 const narrow={modelSize:[40,2,5],p:{...base,step:.01}};
 const first=start(narrow,'detail');
 first.cut([[1,1,0],[19,1,-2]]);
 const other=start(narrow,'finish');
 assert.deepEqual([other.stock.nx,other.stock.ny],[2881,281]);
 assert.deepEqual([first.stock.nx,first.stock.ny],[1280,125]);
 assert.ok(other.stock.sampleCount<=900**2&&first.stock.sampleCount<=400**2);
 assert.notEqual(first.stock.heights.buffer,other.stock.heights.buffer);
 other.cut([[0,1,-1],[39,1,-1]],tools[1]);
 first.cut([[10,1,-3],[36,1,-3]],tools[5]);
 other.stock.heights.set(other.stock.initialHeights);
 other.stock.removed=0;
 other.stock.revision++;
 other.cut([[37,1,-2],[39,1,-2]],tools[6]);
 first.cut([[32,1,-1],[32,1,-4]],tools[3]);
 return checkpoints;
}

const flags=['OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS','OFICINA_SIMULATION_JS'];
const saved=flags.map(key=>[key,process.env[key]]);
try{
 for(const key of flags)delete process.env[key];
 process.env.OFICINA_SIMULATION_JS='1';
 const reference=run(false);
 delete process.env.OFICINA_SIMULATION_JS;
 const actual=run(true);
 assert.equal(actual.length,reference.length);
 for(const [i,state] of actual.entries())assert.deepEqual(state,reference[i],'stock parity at checkpoint '+i);
 console.log('PASS: '+actual.length+' simulation checkpoints, all cutter profiles, envelope, rest, quality and independent stocks.');
}finally{
 for(const [key,value] of saved){
  if(value===undefined)delete process.env[key];
  else process.env[key]=value;
 }
}
