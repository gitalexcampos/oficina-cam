import {roughingKernel} from '../cam/roughing-kernel.js';
import {cutterKernelParameters} from '../simulation/simulation-kernel.js';
import {cutterProfile} from '../tools/cutter.js';

// The motion stream stays in JavaScript. Upload validated fixtures once and
// register one assembly per operation, even for a multi-tool program.
export function createFixtureKernel(fixtures){
 if(!fixtures.length||(typeof process!=='undefined'&&process.env?.OFICINA_FIXTURE_JS==='1'))return null;
 const k=roughingKernel();
 if(!k?.fixture_init||!k.fixture_tool||!k.fixture_segment||!k.fixture_hits||!k.fixture_vertical||!k.fixture_clearance)return null;
 const ptr=k.fixture_init(fixtures.length);
 if(!ptr)return null;
 const table=new Float64Array(k.memory.buffer,ptr,10*fixtures.length);
 fixtures.forEach((f,i)=>table.set([f.x,f.y,f.z,f.height,f.clearance,f.cos,f.sin,
  f.width/2,f.depth/2,f.type==='cylinder'?f.diameter/2:-1],10*i));
 return {
  tool(p,components){
   const [,b,c]=components;
   return k.fixture_tool(...cutterKernelParameters(p,cutterProfile(p)),p.flute,components.length,
    b?.low??0,b?.high??0,b?.radius??0,c?.low??0,c?.high??0,c?.radius??0);
  },
  clearanceAt:(x,y,z,safe,guard)=>k.fixture_clearance(x,y,z,safe,guard),
  vertical:(a,b,safe,guard,extra)=>!!k.fixture_vertical(a[0],a[1],b[0],b[1],Math.min(a[2],b[2]),safe,guard,extra),
  clear:(a,b,padding,extra,kind)=>!k.fixture_segment(0,a[0],a[1],a[2],b[0],b[1],b[2],
   padding,extra,kind==='rapid',false,false),
  report({a,b,kind,arc},tool){
   const count=k.fixture_segment(tool,a[0],a[1],a[2],b[0],b[1],b[2],0,0,kind==='rapid',!!arc,true);
   if(!count)return null;
   // Only first hits are materialized. Do not retain a view across tool
   // changes, as the next assembly can grow this instance's linear memory.
   const rows=new Float64Array(k.memory.buffer,k.fixture_hits(),4*count),hits=[];
   for(let i=0;i<rows.length;i+=4){
    const f=fixtures[rows[i]],t=rows[i+2],clearanceGap=rows[i+3];
    let hit;
    if(t<0){
     const at=(v,j)=>Math.max(Math.min(a[j],b[j]),Math.min(Math.max(a[j],b[j]),v));
     hit={point:[at(f.x,0),at(f.y,1),Math.min(a[2],b[2])],fraction:null,clearanceGap,
      conservative:true,rapidEnvelope:true,arcEnvelope:false};
    }else{
     hit={point:a.map((v,j)=>v+(b[j]-v)*t),fraction:t,clearanceGap,conservative:clearanceGap>1e-8,arcEnvelope:!!arc};
    }
    hits.push({f,index:rows[i+1],hit});
   }
   return hits;
  }
 };
}
