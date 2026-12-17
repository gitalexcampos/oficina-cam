// Radial ball finishing in the part frame. No DOM, workers or CAM imports:
// the same pure solver is used for the portable app and for numerical tests.
const DEG=Math.PI/180, TAU=Math.PI*2, POINT_LIMIT=470000, FACE_LIMIT=1200000;
const messages={
 settings:['Confira o bruto, o passo, a crista e a tolerância do acabamento rotativo.','Check stock, stepover, scallop and rotary finishing tolerance.','Revise el bruto, el paso, la cresta y la tolerancia del acabado rotativo.','Rohling, Bahnabstand, Rautiefe und Toleranz prüfen.','Verificare grezzo, passo, cresta e tolleranza di finitura rotativa.','Vérifiez le brut, le pas, la crête et la tolérance de finition rotative.'],
 tool:['Use uma fresa esférica com corte útil suficiente para a profundidade radial.','Use a ball end mill with enough cutting length for the radial depth.','Use una fresa esférica con longitud de corte suficiente para la profundidad radial.','Kugelfräser mit ausreichender Schneidenlänge für die radiale Tiefe verwenden.','Usare una fresa sferica con tagliente sufficiente per la profondità radiale.','Utilisez une fraise boule avec une longueur taillée suffisante pour la profondeur radiale.'],
 model:['Selecione uma única malha 3D válida.','Select a single valid 3D mesh.','Seleccione una única malla 3D válida.','Ein einzelnes gültiges 3D-Netz auswählen.','Selezionare una sola mesh 3D valida.','Sélectionnez un seul maillage 3D valide.'],
 outside:['O modelo ultrapassa o cilindro. Confira o diâmetro, o comprimento e os deslocamentos.','Model extends outside the cylinder. Check diameter, length and offsets.','El modelo sobresale del cilindro. Revise diámetro, longitud y desplazamientos.','Modell außerhalb des Zylinders. Durchmesser, Länge und Versätze prüfen.','Il modello supera il cilindro. Verificare diametro, lunghezza e offset.','Le modèle dépasse du cylindre. Vérifiez diamètre, longueur et décalages.'],
 relief:['Use um mapa de altura plano, com variação de altura e sem inclinação.','Use a flat, untilted heightmap with height variation.','Use un mapa de altura plano, sin inclinar y con variación de altura.','Ebene, nicht geneigte Höhenkarte mit Höhenunterschieden verwenden.','Usare una mappa piana, non inclinata e con variazioni di altezza.','Utilisez une carte de hauteur plane, sans inclinaison et avec des variations de hauteur.'],
 gap:['Faltou superfície radial em parte da volta. Confira a malha e o centro do eixo A.','No radial surface on part of the turn. Check the mesh and A-axis centre.','Falta superficie radial en parte de la vuelta. Revise la malla y el centro del eje A.','Radialfläche fehlt auf einem Teil der Drehung. Netz und A-Achsenmitte prüfen.','Superficie radiale assente in parte del giro. Verificare mesh e centro dell’asse A.','Surface radiale absente sur une partie du tour. Vérifiez le maillage et le centre de l’axe A.'],
 limit:['Cálculo rotativo muito grande. Aumente o passo ou a tolerância, ou reduza a malha.','Rotary job too large. Increase stepover or tolerance, or simplify the mesh.','Cálculo rotativo demasiado grande. Aumente el paso o la tolerancia, o simplifique la malla.','Rotationsberechnung zu groß. Bahnabstand oder Toleranz erhöhen oder Netz vereinfachen.','Calcolo rotativo troppo grande. Aumentare passo o tolleranza o semplificare la mesh.','Calcul rotatif trop grand. Augmentez le pas ou la tolérance, ou simplifiez le maillage.'],
 precision:['Não foi possível validar a interpolação na precisão do código. Confira a escala e a tolerância.','Cannot validate interpolation at NC precision. Check scale and tolerance.','No se puede validar la interpolación con la precisión del código. Revise escala y tolerancia.','Interpolation bei NC-Genauigkeit nicht prüfbar. Maßstab und Toleranz prüfen.','Impossibile verificare l’interpolazione alla precisione NC. Verificare scala e tolleranza.','Impossible de valider l’interpolation à la précision CN. Vérifiez l’échelle et la tolérance.']
};
const positive=v=>Number.isFinite(v)&&v>0;
const sq=x=>x*x;
const cross=(a,b,c,d)=>a*d-b*c;
const clamp=x=>Math.min(1,Math.max(0,x));

function meshForCut(model,c,stock,fail,report){
 const [length,width,height]=model.size,xc=length/2-(c.offsetX??0),
       yc=width/2+(c.offsetY??0),zc=-height/2+(c.offsetZ??0);
 const faces=[],relief=c.mode==='relief',angle=(c.angle??0)*DEG;
 const cos=Math.cos(angle),sin=Math.sin(angle);
 const top=[],seam=new Map();
 let low=Infinity,high=-Infinity,area=0,seamAdjusted=false;
 const add=tri=>{if(faces.length>=FACE_LIMIT)fail('limit');faces.push(tri);};
 for(const t of model.triangles){
  if(!(Array.isArray(t)||ArrayBuffer.isView(t))||t.length!==9||!t.every(Number.isFinite))fail('model');
  for(let k=0;k<9;k+=3){
   if(t[k]<-1e-6||t[k]>length+1e-6||t[k+1]<-1e-6||t[k+1]>width+1e-6||
      t[k+2]>1e-6||t[k+2]<-height-1e-6)fail('model');
  }
  if(!relief){
   const v=[];
   for(let j=0;j<9;j+=3){
    const y=t[j+1]-yc,z=t[j+2]-zc;
    if(y*y+z*z>sq(stock+1e-7))fail('outside');
    v.push(t[j]-xc,y*cos+z*sin,z*cos-y*sin);
   }
   add(v);
   continue;
  }
  // Both heightmap generators wind the top upwards, the base downwards.
  // Neither the bottom fan nor the vertical skirt is part of the pattern.
  const signed=cross(t[3]-t[0],t[4]-t[1],t[6]-t[0],t[7]-t[1]);
  if(signed<=1e-12)continue;
  top.push(t);area+=signed/2;
  for(let k=0;k<9;k+=3){
   const y=t[k+1],z=t[k+2];
   low=Math.min(low,z);high=Math.max(high,z);
   if(y<1e-7||width-y<1e-7){
    const x=t[k],pair=seam.get(x)??[];
    pair[y<width/2?0:1]=z;seam.set(x,pair);
   }
  }
 }
 report(.035);
 if(relief){
  if(!(high-low>1e-8)||Math.abs(area-length*width)>length*width*1e-5||seam.size<2)fail('relief');
  for(const [a,b] of seam.values()){
   if(!Number.isFinite(a+b))fail('relief');
   if(Math.abs(a-b)>1e-7)seamAdjusted=true;
  }
  // Lift the lower lip to its opposite, retaining material at a mismatched
  // seam. Ease back to the original height over a small fraction of a turn.
  function vertex(t,k){
   const x=t[k],y=t[k+1]/width,pair=seam.get(x);
   let z=t[k+2];
   if(pair&&seamAdjusted){
    const d=clamp(1-Math.min(y,1-y)*40);
    const change=Math.max(...pair)-pair[y<.5?0:1];
    z=Math.min(high,z+change*d*d*(3-2*d));
   }
   return [x-xc,y,stock-c.depth*(high-z)/(high-low)];
  }
  function wrap([x,y,r]){
   const a=angle+TAU*((y>=1-1e-12?0:y)-.5);
   return [x,r*Math.sin(a),r*Math.cos(a)];
  }
  // Slice each source triangle in the unrolled plane before wrapping.
  // In particular a two-row map must never collapse to a single meridian.
  function clip(poly,y,sign){
   const result=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],d0=(a[1]-y)*sign,d1=(b[1]-y)*sign;
    if(d0>=0)result.push(a);
    if(d0*d1<0){
     const u=d0/(d0-d1);
     result.push([a[0]+(b[0]-a[0])*u,y,a[2]+(b[2]-a[2])*u]);
    }
   }
   return result;
  }
  const maxArc=Math.min(.15,Math.sqrt(2*c.tolerance/stock));
  for(const t of top){
   const v=[vertex(t,0),vertex(t,3),vertex(t,6)];
   const lo=Math.min(v[0][1],v[1][1],v[2][1]),hi=Math.max(v[0][1],v[1][1],v[2][1]);
   const count=Math.max(1,Math.ceil((hi-lo)*TAU/maxArc));
   if(count>FACE_LIMIT)fail('limit');
   for(let i=0;i<count;i++){
    let strip=v;
    if(i)strip=clip(strip,lo+(hi-lo)*i/count,1);
    if(i+1<count)strip=clip(strip,lo+(hi-lo)*(i+1)/count,-1);
    const w=strip.map(wrap);
    for(let k=2;k<w.length;k++)add([...w[0],...w[k-1],...w[k]]);
   }
  }
 }
 if(!faces.length)fail('model');
 report(.08);
 return {faces,seamAdjusted};
}

// Partition once in stock coordinates. Per tool pose only the query frame
// changes, never the mesh. Visit the outermost children first.
function buildIndex(faces){
 function split(lo,hi){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=lo;i<hi;i++){
   const t=faces[i];
   x0=Math.min(x0,t[0],t[3],t[6]);x1=Math.max(x1,t[0],t[3],t[6]);
   y0=Math.min(y0,t[1],t[4],t[7]);y1=Math.max(y1,t[1],t[4],t[7]);
   z0=Math.min(z0,t[2],t[5],t[8]);z1=Math.max(z1,t[2],t[5],t[8]);
  }
  const x=(x1+x0)/2,y=(y1+y0)/2,z=(z1+z0)/2,dx=(x1-x0)/2,dy=(y1-y0)/2,dz=(z1-z0)/2;
  const node={x,y,z,dx,dy,dz,lo,hi,left:null,right:null};
  if(hi-lo<=8)return node;
  const axis=dx>=dy&&dx>=dz?0:dy>=dz?1:2,pivot=3*[x,y,z][axis];
  let mid=lo;
  for(let i=lo;i<hi;i++){
   const t=faces[i];
   if(t[axis]+t[axis+3]+t[axis+6]<pivot){
    faces[i]=faces[mid];faces[mid++]=t;
   }
  }
  if(Math.min(mid-lo,hi-mid)<(hi-lo)/32)mid=(lo+hi)>>1;
  node.left=split(lo,mid);node.right=split(mid,hi);
  return node;
 }
 return split(0,faces.length);
}

// In the moving frame each point on a face contributes
// h + sqrt(ball² - x² - u²) to the outermost permissible centre height.
// The maximum is either tangent to the plane inside the projected triangle
// or on an edge (including its endpoints). No assumptions about face winding,
// cavities or the number of layers at the same X and angle are needed.
function contactSolver(faces,root,ball){
 const rr=ball*ball;
 let x,s,c,sa,ca,best;
 function edge(ax,ay,az,bx,by,bz){
  const dx=bx-ax,dy=by-ay,dz=bz-az,d=dx*dx+dy*dy;
  if(d<1e-22){
   const q=rr-ax*ax-ay*ay;
   if(q>=0)best=Math.max(best,Math.max(az,bz)+Math.sqrt(q));
   return;
  }
  const t0=-(ax*dx+ay*dy)/d;
  const q=rr-sq(ax+t0*dx)-sq(ay+t0*dy);
  if(q<0)return;
  const t=clamp(t0+dz*Math.sqrt(q/(d*(d+dz*dz))));
  const h=rr-sq(ax+t*dx)-sq(ay+t*dy);
  if(h>=-1e-12)best=Math.max(best,az+t*dz+Math.sqrt(Math.max(0,h)));
 }
 function test(t){
  const ax=t[0]-x,bx=t[3]-x,cx=t[6]-x;
  if(Math.min(ax,bx,cx)>ball||Math.max(ax,bx,cx)<-ball)return;
  const ay=t[1]*c-t[2]*s,by=t[4]*c-t[5]*s,cy=t[7]*c-t[8]*s;
  if(Math.min(ay,by,cy)>ball||Math.max(ay,by,cy)<-ball)return;
  const az=t[1]*s+t[2]*c,bz=t[4]*s+t[5]*c,cz=t[7]*s+t[8]*c;
  if(Math.max(az,bz,cz)+ball<=best)return;
  const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
  const nz=ux*vy-uy*vx;
  if(Math.abs(nz)>1e-15){
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz;
   const k=ball*Math.sign(nz)/Math.sqrt(nx*nx+ny*ny+nz*nz);
   const px=-nx*k-ax,py=-ny*k-ay;
   const u=(px*vy-py*vx)/nz,v=(ux*py-uy*px)/nz;
   if(u>=-1e-11&&v>=-1e-11&&u+v<=1+1e-11){
    best=Math.max(best,az+u*uz+v*vz+nz*k);
    return;
   }
  }
  edge(ax,ay,az,bx,by,bz);edge(bx,by,bz,cx,cy,cz);edge(cx,cy,cz,ax,ay,az);
 }
 function visit(n){
  const dx=Math.max(0,Math.abs(n.x-x)-n.dx);
  if(dx>ball)return;
  const dy=Math.max(0,Math.abs(n.y*c-n.z*s)-ca*n.dy-sa*n.dz);
  const h=rr-dx*dx-dy*dy;
  if(h<0||n.y*s+n.z*c+n.dy*sa+n.dz*ca+Math.sqrt(h)<=best)return;
  if(n.left){
   const a=n.left,b=n.right;
   if((a.y-b.y)*s+(a.z-b.z)*c>=0){visit(a);visit(b);}
   else{visit(b);visit(a);}
  }else for(let i=n.lo;i<n.hi;i++)test(faces[i]);
 }
 return (xx,aa)=>{
  x=xx;s=Math.sin(aa);c=Math.cos(aa);sa=Math.abs(s);ca=Math.abs(c);
  best=-Infinity;visit(root);
  return best;
 };
}

// Endpoints have already been proved clear with an oversized ball. The
// shortest distance between an edge and the interior of the centre chord
// is found by projecting the edge perpendicular to the chord. If the nearest
// point is beyond an endpoint the endpoint certificate already applies.
function segmentVerifier(faces,root,stock,r,margin){
 let ax,ay,az,dx,dy,dz,len2,rr,midX,s,c,sa,ca,proj,low,high,spanX;
 function nearEdge(t,i,j){
  const px=t[i]-ax,py=t[i+1]-ay,pz=t[i+2]-az;
  const ex=t[j]-t[i],ey=t[j+1]-t[i+1],ez=t[j+2]-t[i+2];
  const u=(px*dx+py*dy+pz*dz)/len2,v=(ex*dx+ey*dy+ez*dz)/len2;
  const vx=ex-v*dx,vy=ey-v*dy,vz=ez-v*dz;
  const d=vx*vx+vy*vy+vz*vz;
  // A parallel edge spanning the chord is covered at an endpoint. If it
  // is shorter than the chord, either edge endpoint gives the distance.
  const k=d>1e-22?clamp(-(px*vx+py*vy+pz*vz)/d):0;
  const m=u+v*k;
  if(m<=0||m>=1)return false;
  return sq(px+ex*k-dx*m)+sq(py+ey*k-dy*m)+sq(pz+ez*k-dz*m)<rr;
 }
 function pierces(t){
  // With clear endpoints, a closest point strictly inside a face and the
  // segment either intersects the plane or ties an edge/endpoint.
  const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2];
  const hx=dy*vz-dz*vy,hy=dz*vx-dx*vz,hz=dx*vy-dy*vx;
  const det=ux*hx+uy*hy+uz*hz;
  if(Math.abs(det)<1e-20)return false;
  const px=ax-t[0],py=ay-t[1],pz=az-t[2];
  const u=(px*hx+py*hy+pz*hz)/det;
  if(u<0||u>1)return false;
  const qx=py*uz-pz*uy,qy=pz*ux-px*uz,qz=px*uy-py*ux;
  const v=(dx*qx+dy*qy+dz*qz)/det;
  if(v<0||u+v>1)return false;
  const k=(vx*qx+vy*qy+vz*qz)/det;
  return k>0&&k<1;
 }
 function shaftPossible(t){
  // Clip to points which could rise above the ball equator. Test their
  // projected polygon against the shank enlarged by half the pose change.
  const v=[];
  for(let i=0;i<9;i+=3){
   const j=(i+3)%9,h=t[i+1]*s+t[i+2]*c-low,k=t[j+1]*s+t[j+2]*c-low;
   const x=t[i]-midX,y=t[i+1]*c-t[i+2]*s;
   if(h>=0)v.push(x,y);
   if(h*k<0){
    const f=h/(h-k);
    v.push(x+f*(t[j]-t[i]),y+f*((t[j+1]-t[i+1])*c-(t[j+2]-t[i+2])*s));
   }
  }
  let pos=false,neg=false;
  for(let i=0;i<v.length;i+=2){
   const j=(i+2)%v.length,x=v[i],y=v[i+1],ex=v[j]-x,ey=v[j+1]-y;
   const q=x*ey-y*ex;
   if(q>0)pos=true;
   if(q<0)neg=true;
   const k=clamp(-(x*ex+y*ey)/(ex*ex+ey*ey||1));
   if(sq(x+ex*k)+sq(y+ey*k)<=proj*proj)return true;
  }
  return v.length>=6&&pos!==neg;
 }
 function visit(n){
  if(Math.abs(n.x-midX)>n.dx+spanX||Math.abs(n.y*c-n.z*s)>ca*n.dy+sa*n.dz+proj)return true;
  const h=n.y*s+n.z*c+n.dy*sa+n.dz*ca;
  if(h<low-r)return true;
  if(n.left)return visit(n.left)&&visit(n.right);
  for(let i=n.lo;i<n.hi;i++){
   const t=faces[i];
   if(Math.min(t[0],t[3],t[6])>midX+spanX||Math.max(t[0],t[3],t[6])<midX-spanX)continue;
   if(nearEdge(t,0,3)||nearEdge(t,3,6)||nearEdge(t,6,0)||pierces(t))return false;
   if(h>=low&&high>=low&&shaftPossible(t))return false;
  }
  return true;
 }
 return (a,b)=>{
  const arc=Math.abs(b[1]-a[1])*DEG,travel=Math.hypot(b[0]-a[0],stock*arc);
  // In the cutter frame every material point moves by at most 'travel'
  // relative to the lower endpoint, before the additional outward lift.
  if(travel<=margin-1e-8)return true;
  // The real interpolant is not a straight line in the stock frame.
  // Max chord error <= max |centre''(t)| / 8 on a unit time interval.
  const sag=((Math.max(a[2],b[2])+r)*arc*arc+2*Math.abs(a[2]-b[2])*arc)/8;
  if(sag>margin*.8)return false;
  const a0=a[1]*DEG,a1=b[1]*DEG,m=(a0+a1)/2;
  ax=a[0];ay=(a[2]+r)*Math.sin(a0);az=(a[2]+r)*Math.cos(a0);
  dx=b[0]-ax;dy=(b[2]+r)*Math.sin(a1)-ay;dz=(b[2]+r)*Math.cos(a1)-az;
  len2=dx*dx+dy*dy+dz*dz;
  rr=sq(r+sag+1e-8);midX=ax+dx/2;
  s=Math.sin(m);c=Math.cos(m);sa=Math.abs(s);ca=Math.abs(c);
  spanX=r+Math.abs(dx)/2+1e-8;proj=r+travel/2+1e-8;
  low=Math.min(a[2],b[2])+r-stock*arc/2-1e-8;high=stock;
  return visit(root);
 };
}

export function rotarySurfacePaths(model,p,progress=()=>{},lang='en'){
 const n=['pt','en','es','de','it','fr'].indexOf(lang);
 const fail=k=>{throw Error(messages[k][n<0?1:n]);};
 const c=p?.rotaryFinish;
 if(!c||p.operation!=='parallel'||!['relief','model'].includes(c.mode)||
    !['circular','longitudinal','spiral'].includes(c.strategy)||
    ![c.diameter,c.length,c.step,c.tolerance,c.scallop,c.clearance].every(x=>positive(x)&&x<=10000)||
    c.clearance<.1||![c.offsetX,c.offsetY,c.offsetZ,c.angle].every(x=>x==null||Number.isFinite(x))||
    Math.abs(c.angle??0)>360||typeof c.reverse!=='boolean')fail('settings');
 if(p.tool!=='ball'||!positive(p.diameter)||!positive(p.flute)||p.flute<p.diameter/2)fail('tool');
 if(!Array.isArray(model?.size)||model.size.length!==3||!model.size.every(positive)||
    !Array.isArray(model.triangles)||!model.triangles.length||model.assemblyParts||model.dxf)fail('model');
 if(model.triangles.length>FACE_LIMIT)fail('limit');
 const stock=c.diameter/2,r=p.diameter/2,length=model.size[0],offset=c.offsetX??0;
 if(length+2*Math.abs(offset)>c.length+1e-7)fail('outside');
 if(c.tolerance<.004)fail('precision');
 if(c.mode==='relief'){
  if(c.offsetY||c.offsetZ||!positive(c.depth)||c.depth>=stock)fail('settings');
  if(c.depth>p.flute)fail('tool');
 }
 const circular=c.strategy==='circular',spiral=c.strategy==='spiral',longitudinal=c.strategy==='longitudinal';
 const circumference=TAU*stock,scallop=Math.min(c.scallop,r),chord=Math.sqrt(scallop*(2*r-scallop));
 // On a convex cylinder the same projected spacing leaves a higher crest
 // than on a plane. This is the exact circular-section limit at the blank.
 const arcSpacing=4*stock*Math.asin(chord/(2*Math.sqrt((stock+r)*(stock+scallop))));
 const pitch=Math.min(c.step,longitudinal?arcSpacing:2*chord);
 const extent=longitudinal?circumference:length;
 const intervals=Math.max(longitudinal?3:1,Math.ceil(extent/pitch));
 const step=extent/intervals,passes=longitudinal?intervals:circular?intervals+1:1;
 const turns=spiral?intervals+2:circular?passes:0;
 const tolerance=c.tolerance,margin=Math.min(.045,Math.max(.002,tolerance*.3));
 const axialResolution=Math.max(.15,Math.min(2,Math.sqrt(6*r*tolerance)));
 const angularResolution=Math.min(.12,Math.sqrt(5*margin/(stock+r+margin)),axialResolution/stock);
 const samples=longitudinal?Math.max(2,Math.ceil(length/axialResolution)):
   Math.ceil(Math.max(TAU/angularResolution,spiral?step/axialResolution:0));
 const chunks=longitudinal?passes:turns;
 if(intervals>10000||chunks*samples+passes>POINT_LIMIT)fail('limit');
 if(!longitudinal&&step<.001)fail('precision');
 progress(0);
 const {faces,seamAdjusted}=meshForCut(model,c,stock,fail,progress);
 const root=buildIndex(faces),touch=contactSolver(faces,root,r+margin);
 const safe=segmentVerifier(faces,root,stock,r,margin);
 progress(.15);
 let points=0,minZ=Infinity,maxZ=-Infinity,checks=0,splits=0,merged=0;
 const paths=[];
 const xBound=Math.floor(c.length*500+1e-7)/1000;
 // Certify exactly the rounded X/A consumed by the post. Rounding Z
 // outwards can only move the cutter farther along its cleared axis.
 function sample(x,a){
  const xx=Math.max(-xBound,Math.min(xBound,+x.toFixed(3))),aa=+a.toFixed(5);
  const z=Math.ceil((touch(xx,(aa%360)*DEG)-r)*1000-1e-8)/1000;
  if(!positive(z)||z>stock+.05+1e-7)fail('gap');
  if(stock-z>p.flute+1e-8)fail('tool');
  return [xx,aa,z];
 }
 let path;
 function put(pt){
  minZ=Math.min(minZ,pt[2]);maxZ=Math.max(maxZ,pt[2]);
  // Longitudinal X is monotone and A is fixed. Collinearity in integer
  // NC microns leaves the certified interpolant identical, without a G61
  // stop at every internal sample of a cylindrical or conical flank.
  if(longitudinal&&path.length>=2){
   const a=path.at(-2),b=path.at(-1);
   const dx=Math.round((b[0]-a[0])*1000),dz=Math.round((b[2]-a[2])*1000);
   if(dx*Math.round((pt[2]-b[2])*1000)===dz*Math.round((pt[0]-b[0])*1000)){
    path[path.length-1]=pt;merged++;return;
   }
  }
  if(++points>POINT_LIMIT)fail('limit');
  path.push(pt);
 }
 function refine(a,b,level){
  if(a[0]===b[0]&&a[1]===b[1])return;
  if(level>28)fail('precision');
  const m=sample((a[0]+b[0])/2,(a[1]+b[1])/2);
  const coincident=(a[0]===m[0]&&a[1]===m[1])||(b[0]===m[0]&&b[1]===m[1]);
  checks++;
  if((coincident||Math.abs((a[2]+b[2])/2-m[2])<=Math.max(.001,tolerance*.55))&&safe(a,b)){
   put(b);return;
  }
  if(coincident)fail('precision');
  splits++;
  refine(a,m,level+1);refine(m,b,level+1);
 }
 let lastProgress=0;
 for(let i=0;i<chunks;i++){
  const start=offset-length/2,end=offset+length/2;
  let x0,x1,a0,a1;
  if(longitudinal){
   x0=i%2?end:start;x1=i%2?start:end;
   a0=a1=-180+360*i/intervals;
  }else if(circular){
   x0=x1=start+length*i/intervals;
   a0=i%2?180:-180;a1=-a0;
  }else{
   // Two edge laps cover the triangular slivers left by a bare helix.
   // No retract, reset or modulo reduction is inserted between turns.
   x0=start+length*clamp((i-1)/intervals);x1=start+length*clamp(i/intervals);
   a0=360*i;a1=360*(i+1);
  }
  if(!spiral||i===0){
   path=[];paths.push(path);put(sample(x0,a0));
  }
  for(let j=1;j<=samples;j++){
   const b=sample(x0+(x1-x0)*j/samples,a0+(a1-a0)*j/samples);
   refine(path.at(-1),b,0);
   const f=(i+j/samples)/chunks;
   if(f-lastProgress>=.005){progress(.15+.84*f);lastProgress=f;}
  }
  if(path.length<2)fail('precision');
 }
 progress(1);
 return {paths,stats:{mode:c.mode,strategy:c.strategy,step,scallop:c.scallop,tolerance,passes,turns,points,
  minZ,maxZ,maxDepth:Math.max(0,stock-minZ),seamAdjusted,margin,checks,splits,merged,triangles:faces.length}};
}

// Sole entry for this optional module worker. Never route radial points into
// the conventional XYZ generator, and keep the selected holder fingerprint.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=({data})=>{
  try{
   const {model,p,context}=data;
   const {machineHolderFingerprint,message,lang}=context;
   const report=fraction=>self.postMessage({progress:{message,fraction}});
   const {paths,stats}=rotarySurfacePaths(model,p,report,lang);
   self.postMessage({result:{paths,p,modelSize:model.size.slice(),machineHolderFingerprint,
    origin:{position:[0,0,0],axisX:'x+',axes:[[1,0,0],[0,1,0],[0,0,1]]},surfaceStats:stats}});
  }catch(e){self.postMessage({error:e.message||'X/Z/A'});}
 };
}
