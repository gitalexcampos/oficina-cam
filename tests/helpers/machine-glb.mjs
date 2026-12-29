// Four named nodes with several primitives each. Distances below are in mm.
export function routerGLB(change=()=>{}){
 const json={asset:{version:'2.0'},scene:0,scenes:[{nodes:[4]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
 const bin=[];
 const mm=([x,y,z])=>[x*.001,z*.001,-y*.001];
 function node(name,offset){
  json.nodes.push({name,mesh:json.meshes.length,translation:mm(offset)});
  json.meshes.push({primitives:[]});
 }
 function add(values,indices,color){
  const pts=values.map(mm),flat=pts.flat(),xyz=pts.map(p=>p.map(Math.fround));
  const pos=json.accessors.length;
  for(const [i,a] of [new Float32Array(flat),new Uint16Array(indices)].entries()){
   json.accessors.push(i?{bufferView:pos+1,componentType:5123,type:'SCALAR',count:a.length}:
    {bufferView:pos,componentType:5126,type:'VEC3',count:pts.length,
     min:[0,1,2].map(k=>Math.min(...xyz.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...xyz.map(p=>p[k])))});
   json.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:a.byteLength});
   bin.push(...new Uint8Array(a.buffer));
   while(bin.length%4)bin.push(0);
  }
  let material=json.materials.findIndex(item=>item.name===color);
  if(material<0)material=json.materials.push({name:color,pbrMetallicRoughness:{baseColorFactor:
    [0,2,4].map(k=>(parseInt(color.slice(k,k+2),16)/255)**2.2).concat(1)}})-1;
  json.meshes.at(-1).primitives.push({attributes:{POSITION:pos},indices:pos+1,material});
 }
 const silver='a7b9c5',steel='465c74',blue='1786b2',gold='e7a244',dark='293746';
 function box(x,y,z,w,d,h,c){
  const corners=[-1,1].flatMap(k=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2,y+j*d/2,z+k*h/2]));
  add(corners,[0,2,1,2,0,3,4,5,6,6,7,4,0,1,5,5,4,0,1,2,6,6,5,1,2,3,7,7,6,2,3,0,4,4,7,3],c);
 }
 function tube(x,y,z,r,h,c){
  const n=48,pts=[],faces=[];
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n;
   for(const t of [z,z+h])pts.push([x+r*Math.cos(a),y+r*Math.sin(a),t]);
   const j=2*i,k=(j+2)%(2*n);
   if(i>0&&i<n-1)faces.push(0,k,j,1,j+1,k+1);
   faces.push(j,k,k+1,k+1,j+1,j);
  }
  add(pts,faces,c);
 }
 node('01 · Mesa',[0,0,0]);
 box(0,0,-9,258,240,18,silver);
 box(0,0,-25,306,240,14,steel);
 for(let i=-5;i<=5;i++) for(const s of [-1,1])box(22*i,s*86,.04,3,68,.08,dark);
 for(const s of [-1,1]){
  box(142*s,0,-10,20,240,16,blue);
  box(142*s,0,0,9,236,6,silver);
  for(const t of [-1,1])box(130*s,96*t,-37,30,25,10,dark);
 }
 node('02 · Y',[0,45,0]);
 box(0,0,139,308,21,57,blue);
 for(const z of [120,158])box(0,-13,z,282,5,5,silver);
 for(const s of [-1,1]){
  box(142*s,0,62,16,35,118,steel);
  box(142*s,0,9,23,48,12,silver);
  box(142*s,0,109,22,35,13,blue);
  for(const z of [121,157])box(143*s,-11,z,8,3,8,dark);
 }
 node('03 · X',[0,22,0]);
 box(0,4,137,58,10,82,steel);
 for(const s of [-1,1])box(s*19,-2,137,5,4,74,silver);
 box(0,5,182,21,12,13,dark);
 node('04 · Z',[0,0,80]);
 tube(0,0,0,11,12,dark);
 tube(0,0,12,15,86,silver);
 tube(0,0,98,15,12,dark);
 tube(0,0,110,12,4,blue);
 box(0,15,53,44,5,82,steel);
 for(const z of [22,74])tube(0,0,z,18,10,gold);
 json.nodes.push({children:[0,1,2,3]});
 json.buffers=[{byteLength:bin.length}];
 change(json,bin);
 const txt=new TextEncoder().encode(JSON.stringify(json));
 const len=Math.ceil(txt.length/4)*4;
 const buf=new ArrayBuffer(28+len+bin.length),dv=new DataView(buf);
 const header=(start,...words)=>words.forEach((n,k)=>dv.setUint32(start+k*4,n,true));
 header(0,0x46546c67,2,buf.byteLength,len,0x4e4f534a);
 new Uint8Array(buf,20,len).fill(32).set(txt);
 header(20+len,bin.length,0x004e4942);
 new Uint8Array(buf,28+len).set(bin);
 return buf;
}
