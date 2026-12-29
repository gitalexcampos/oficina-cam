// @ts-check
import {validateFixtures} from './fixtures.js';

// Reference is the centre of the underside of the stock in the CAM frame.
function datum(stock){
 const {min:a,max:b}=stock;
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,a[2]];
}
export function deviceBoxes(stock,kind,parameters,name){
 const [x,y,z]=datum(stock);
 const span=stock.max[1]-stock.min[1];
 const {width:w,depth:d,height:h,opening}=parameters;
 if(![w,d,h].every(n=>Number.isFinite(n)&&n>0&&n<=10000))throw Error('invalid');
 const box=(i,cx,cy,bottom,width,depth,height)=>({id:crypto.randomUUID(),name:name.slice(0,70)+' '+i,
  type:'box',width,depth,height,x:cx,y:cy,z:bottom,clearance:2});
 if(kind==='clamp')return [box(1,x,stock.min[1]-d/2,z,w,d,h)];
 if(kind==='parallels'){
  if(d*2>span)throw Error('opening');
  return [-1,1].map((s,i)=>box(i+1,x,y+s*(span-d)/2,z-h,w,d,h));
 }
 if(kind!=='vise'||!Number.isFinite(opening)||opening<span||opening>10000)throw Error('opening');
 const base=box(1,x,y,z-d,w,span+2*d,d);
 return [base,box(2,x,y-(span+d)/2,z,w,d,h),box(3,x,y+(span+d)/2,z,w,d,h)]
  .map(f=>({...f,viseCapacity:opening}));
}

export function fixtureEnvelopes(model,stock){
 const origin=datum(stock);
 // One solid conservative envelope per part. Do not fit into a smaller volume or omit tiny parts.
 return validateFixtures(model.ranges.map(({min,max,name},i)=>{
  const [width,depth,height]=max.map((v,j)=>v-min[j]);
  const [x,y,z]=origin.map((n,j)=>n+min[j]);
  return {id:crypto.randomUUID(),type:'box',name:String(name||'3D').slice(0,68)+' · '+(i+1),
   width,depth,height,x:x+width/2,y:y+depth/2,z,clearance:2};
 }));
}

// A reusable placement is referenced to the stock, never to an arbitrary work offset.
// Reuse cannot move or resize a jaw on the operator's behalf.
function stockSize(stock){
 const size=stock.max.map((n,i)=>n-stock.min[i]);
 if(size.length!==3||!size.every(n=>Number.isFinite(n)&&n>0))throw Error('invalid');
 return size;
}

export function saveDeviceSet(stock,fixtures){
 const items=validateFixtures(fixtures);
 if(!items.length)throw Error('invalid');
 return JSON.stringify({format:'oficina-cam-fixtures',version:1,size:stockSize(stock),origin:datum(stock),items});
}
export function loadDeviceSet(stock,raw){
 const item=JSON.parse(raw);
 if(item?.format!=='oficina-cam-fixtures'||item.version!==1||!Array.isArray(item.origin)||
    item.origin.length!==3||!item.origin.every(Number.isFinite))throw Error('invalid');
 const size=stockSize(stock);
 if(!Array.isArray(item.size)||item.size.length!==3||
    size.some((v,i)=>!Number.isFinite(item.size[i])||Math.abs(v-item.size[i])>.000001))throw Error('fitStock');
 const [x,y,z]=datum(stock).map((n,i)=>n-item.origin[i]);
 const targets=validateFixtures(item.items);
 if(!targets.length||targets.some(f=>f.viseCapacity!==undefined&&f.viseCapacity<size[1]))throw Error('opening');
 return validateFixtures(targets.map(f=>({...f,id:crypto.randomUUID(),x:f.x+x,y:f.y+y,z:f.z+z})));
}

export function shiftTableFixtures(fixtures,previous,next,origin){
 if(!fixtures.some(f=>f.anchor==='table'))return fixtures;
 const delta=['x','y','board'].map(k=>previous[k]-next[k]);
 delta[2]+=(previous.support??0)-(next.support??0);
 const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];
 const [x,y,z]=[0,1,2].map(j=>delta.reduce((s,v,i)=>s+axes[i][j]*v,0));
 if(!x&&!y&&!z)return fixtures;
 return validateFixtures(fixtures.map(f=>f.anchor==='table'?{...f,x:f.x+x,y:f.y+y,z:f.z+z}:f));
}
