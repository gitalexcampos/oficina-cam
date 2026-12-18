export const OBJ_UNITS = Object.freeze({mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8});
const objTriangleLimit = 250000;
const objNumber = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

function triangulateOBJFace(vertices, line) {
 if(vertices.length===3)return [vertices.flat()];
 if(vertices.length>512)throw Error('OBJ: uma face excede 512 vértices.');
 const base=vertices[0], local=vertices.map(v=>v.map((value,i)=>value-base[i]));
 const normal=[0,0,0];
 for(let i=0;i<local.length;i++){
  const a=local[i],b=local[(i+1)%local.length];
  normal[0]+=a[1]*b[2]-a[2]*b[1];
  normal[1]+=a[2]*b[0]-a[0]*b[2];
  normal[2]+=a[0]*b[1]-a[1]*b[0];
 }
 const axis=normal.reduce((best,value,i)=>Math.abs(value)>Math.abs(normal[best])?i:best,0);
 const sign=Math.sign(normal[axis]);
 const points=local.map(v=>[v[(axis+1)%3],v[(axis+2)%3]]);
 const scale=Math.max(...points.flat().map(Math.abs));
 const epsilon=scale*scale*1e-12;
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const onSegment=(a,b,p)=>p.every((v,i)=>v>=Math.min(a[i],b[i])&&v<=Math.max(a[i],b[i]));
 const invalid=()=>Error('OBJ: face degenerada ou cruzada na linha '+line+'.');
 if(Math.abs(normal[axis])<=epsilon)throw invalid();
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  for(let j=i+2;j<points.length;j++){
   if(i===0&&j===points.length-1)continue;
   const c=points[j],d=points[(j+1)%points.length];
   const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);
   if((x*y<0&&z*w<0)||Math.abs(x)<=epsilon&&onSegment(a,b,c)||Math.abs(y)<=epsilon&&onSegment(a,b,d)||Math.abs(z)<=epsilon&&onSegment(c,d,a)||Math.abs(w)<=epsilon&&onSegment(c,d,b))throw invalid();
  }
 }
 const ring=points.map((_,i)=>i), triangles=[];
 while(ring.length>3){
  let clipped=false;
  for(let j=0;j<ring.length;j++){
   const a=ring[(j+ring.length-1)%ring.length],b=ring[j],c=ring[(j+1)%ring.length];
   const turn=sign*cross(points[a],points[b],points[c]);
   if(Math.abs(turn)<=epsilon&&onSegment(points[a],points[c],points[b])){ring.splice(j,1);clipped=true;break;}
   if(turn<=epsilon)continue;
   const contains=ring.some(i=>i!==a&&i!==b&&i!==c&&[
    cross(points[a],points[b],points[i]),cross(points[b],points[c],points[i]),cross(points[c],points[a],points[i])
   ].every(value=>sign*value>=-epsilon));
   if(contains)continue;
   triangles.push([...vertices[a],...vertices[b],...vertices[c]]);
   ring.splice(j,1);clipped=true;break;
  }
  if(!clipped)throw invalid();
 }
 triangles.push(ring.flatMap(i=>vertices[i]));
 return triangles;
}

export function readOBJ(text) {
 const vertices=[], triangles=[];
 let line=0, extraWork=0;
 for(const match of text.replace(/\\\r?\n/g,' ').matchAll(/[^\r\n]*(?:\r\n|\r|\n|$)/g)){
  line++;
  const row=match[0].split('#',1)[0].trim();
  if(!row)continue;
  const [type,...fields]=row.split(/\s+/);
  if(type==='v'){
   if(fields.length<3||fields.length===4&&(!objNumber.test(fields[3])||+fields[3]===0)||fields.slice(0,3).some(value=>!objNumber.test(value)))throw Error('OBJ: vértice inválido na linha '+line+'.');
   const weight=fields.length===4?Number(fields[3]):1;
   const vertex=fields.slice(0,3).map(value=>Number(value)/weight);
   if(!Number.isFinite(weight)||vertex.some(value=>!Number.isFinite(value)||Math.abs(value)>1e12))throw Error('OBJ: vértice inválido na linha '+line+'.');
   vertices.push(vertex);
   if(vertices.length>750000)throw Error('OBJ: o arquivo excede 750 mil vértices.');
  }else if(type==='f'){
   if(fields.length<3||fields.length>512)throw Error('OBJ: uma face deve ter entre 3 e 512 vértices.');
   if(fields.length>3&&(extraWork+=fields.length**2)>20_000_000)throw Error('OBJ: faces poligonais muito complexas.');
   const indices=fields.map(field=>{
    if(!/^[+-]?\d+(?:\/[+-]?\d+|\/\/[+-]?\d+|\/[+-]?\d+\/[+-]?\d+)?$/.test(field))throw Error('OBJ: índice inválido na linha '+line+'.');
    const index=Number(field.split('/',1)[0]),resolved=index<0?vertices.length+index:index-1;
    if(!Number.isSafeInteger(index)||resolved<0||resolved>=vertices.length)throw Error('OBJ: vértice inexistente na linha '+line+'.');
    return resolved;
   });
   if(new Set(indices).size!==indices.length)throw Error('OBJ: face com vértices repetidos na linha '+line+'.');
   for(const triangle of triangulateOBJFace(indices.map(i=>vertices[i]),line)){
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=triangle;
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
    if(uy*vz-uz*vy||uz*vx-ux*vz||ux*vy-uy*vx)triangles.push(triangle);
   }
   if(triangles.length>objTriangleLimit)throw Error('Limite: 250 mil triângulos.');
  }
 }
 if(!triangles.length)throw Error('OBJ inválido ou sem faces poligonais.');
 return triangles;
}
