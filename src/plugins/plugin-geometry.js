import {exact,requirePlugin,plainText} from './plugin-protocol.js';

// Check the complete set before starting any file read. Handles, local names
// and paths stay on the host. Plain text uses the existing QuickJS envelope.
export async function readPluginFiles(rule,picks){
 const files=rule.files.map(({role})=>picks.get(role));
 const names=new Set(),contents=new Set();
 requirePlugin(picks.size===rule.files.length&&new Set(files).size===files.length);
 let total=0;
 for(const [i,file] of files.entries()){
  const {extensions,maxBytes}=rule.files[i];
  requirePlugin(file&&typeof file.name==='string'&&file.name.length<=255&&
   !/[\\/:\p{Cc}\p{Cf}]/u.test(file.name)&&Number.isSafeInteger(file.size)&&file.size>0&&file.size<=maxBytes);
  const name=file.name.toLowerCase();
  requirePlugin(!names.has(name)&&extensions.some(ext=>name.endsWith(ext)&&name.length>ext.length));
  names.add(name);total+=file.size;
 }
 requirePlugin(total<=rule.maxBytes,'limit');
 const result=Object.create(null);
 for(const [i,file] of files.entries()){
  const bytes=await file.arrayBuffer();
  requirePlugin(bytes.byteLength===file.size);
  const text=plainText(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes));
  requirePlugin(!contents.has(text));contents.add(text);
  result[rule.files[i].role]=text;
 }
 return {text:plainText(JSON.stringify(result))};
}

const eps=.001;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function separation(p,{a,b}){
 const x=b[0]-a[0],y=b[1]-a[1];
 const t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));
 return distance(p,[a[0]+t*x,a[1]+t*y]);
}
function checkPair(edge,other,adjacent){
 const {a,b}=edge,{a:c,b:d}=other;
 if(adjacent){
  requirePlugin(separation(a,other)>eps&&separation(d,edge)>eps);
  return;
 }
 requirePlugin(cross(a,b,c)*cross(a,b,d)>0||cross(c,d,a)*cross(c,d,b)>0);
 requirePlugin(Math.min(separation(a,other),separation(b,other),separation(c,edge),separation(d,edge))>eps);
}
function tuple(value,n){
 requirePlugin(Array.isArray(value)&&value.length===n&&value.every(x=>Number.isFinite(x)&&x>=0&&x<=2000));
}

// One CCW rectangular boundary and disjoint, interior open paths and circles.
// This small schema is intentionally narrower than the native drawing reader.
export function vectorProposal(text){
 const data=JSON.parse(plainText(text));
 exact(data,['unit','origin','axes','thickness','outline','traces','holes']);
 const {unit,origin,axes,thickness,outline,traces,holes}=data;
 requirePlugin(unit==='mm'&&origin==='lower-left'&&axes==='+X+Y'&&
  Number.isFinite(thickness)&&thickness>=.001&&thickness<=2000);
 requirePlugin(Array.isArray(outline)&&outline.length===5&&Array.isArray(traces)&&traces.length<=16&&
  Array.isArray(holes)&&holes.length<=32);
 for(const p of outline)tuple(p,2);
 const [w,h]=outline[2];
 requirePlugin(w>eps&&h>eps&&JSON.stringify(outline)===JSON.stringify([[0,0],[w,0],[w,h],[0,h],[0,0]]));
 const segments=[],lines=[],circles=[];
 function inside([x,y],r=0){requirePlugin(Math.min(x,y,w-x,h-y)>r+eps);}
 for(let i=1;i<outline.length;i++)segments.push({a:outline[i-1],b:outline[i]});
 for(const path of traces){
  requirePlugin(Array.isArray(path)&&path.length>=2&&path.length<=32);
  for(const p of path){tuple(p,2);inside(p);}
  for(let i=1;i<path.length;i++){
   const edge={a:path[i-1],b:path[i]};
   requirePlugin(lines.length<96&&distance(edge.a,edge.b)>eps);
   for(const other of lines)checkPair(other,edge,i>1&&other===lines.at(-1));
   lines.push(edge);segments.push(edge);
  }
 }
 for(const hole of holes){
  tuple(hole,3);
  const [x,y,diameter]=hole,c=[x,y],r=diameter/2,a=[x+r,y];
  requirePlugin(r>=eps);inside(c,r);
  for(const edge of lines)requirePlugin(separation(c,edge)>r+eps);
  for(const other of circles)requirePlugin(distance(c,other.c)>r+other.r+eps);
  circles.push({c,r});segments.push({a,b:a,c,r,t:0,s:2*Math.PI,full:true});
 }
 return {unit,thickness,segments,counts:[1,traces.length,holes.length]};
}

export function pathLayer(path){
 return path.kind==='closed'&&(path.circle||path.drillCircle)?'circle':path.kind;
}
