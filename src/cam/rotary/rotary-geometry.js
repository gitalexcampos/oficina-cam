// The part is stationary throughout every XYZ operation. The calibrated A
// axis goes through the stock centre, including when the rotated mesh is
// asymmetric. Work from the same source on every index, never from the last pose.
const rad=Math.PI/180;
const up=x=>Math.ceil((x-1e-9)*1000)/1000;

// Axial stations (X, outside radius) from the rolled end bead to the
// crown of the grip. A mirrored profile keeps both ends concentric with A.
export function rotaryDemoModel(){
 const length=80,axis=18,sectors=48,flutes=6;
 const half=[[0,16.5],[.4,17],[1.15,17.54],[2.4,17.89],[3.8,18],[5.2,18],
  [6.7,17.82],[8,17.28],[9.8,16.48],[11.3,16.02],[12.8,15.85],[14.4,15.92],
  [16.4,16.13],[18.6,16.47],[21,16.78],[24.5,17.12],[29,17.42],[34,17.61],[40,17.7]];
 const stations=half.concat(half.slice(0,-1).reverse().map(([x,r])=>[length-x,r]));
 // Round toward the spindle: trig noise at the bead must not make the
 // automatic stock chooser round a 36 mm diameter up to 36.001 mm.
 const inward=v=>Math.trunc(v*1e9)/1e9;
 const rings=stations.map(([x,radius])=>{
  // Rotate the sampling spokes with the channels so each valley follows
  // a coherent, gently twisted line. Ease its depth into the end collars.
  const twist=30*rad*Math.max(0,Math.min(1,(x-13)/(length-26)));
  const u=Math.max(0,Math.min(1,(Math.min(x,length-x)-13)/11));
  const depth=1.85*u*u*(3-2*u);
  return Array.from({length:sectors},(_,i)=>{
   const a=2*Math.PI*i/sectors,r=radius-depth*((1+Math.cos(flutes*a))/2)**2;
   return [x,axis+inward(r*Math.cos(a+twist)),-axis+inward(r*Math.sin(a+twist))];
  });
 });
 const triangles=[],first=rings[0],last=rings.at(-1);
 for(let j=0;j<sectors;j++){
  const k=(j+1)%sectors;
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1][j],b=rings[i-1][k],c=rings[i][j],d=rings[i][k];
   triangles.push([...a,...b,...c],[...b,...d,...c]);
  }
  triangles.push([0,axis,-axis,...first[k],...first[j]],[length,axis,-axis,...last[j],...last[k]]);
 }
 return {size:[length,axis*2,axis*2],triangles};
}

export function indexedDefaults(model){
 const [x,y,z]=model.size.map(v=>Math.ceil(v*1000)/1000);
 return {axis:'A',shape:'box',length:x,width:y,height:z,offsetY:0,offsetZ:0,
  clearance:5,fixtureRadius:0,degreesPerMinute:360,reverse:false};
}
export function sweptRadius(c){
 return Math.max(c.fixtureRadius,c.shape==='box'?Math.hypot(c.width,c.height)/2:c.width/2);
}
export function indexedEnvelope(c,angle){
 const t=(c.reverse?-angle:angle)*rad,cos=Math.cos(t),sin=Math.sin(t);
 const [a,b]=[c.width/2,c.height/2],box=c.shape==='box';
 return {cos,sin,y:box?Math.abs(cos)*a+Math.abs(sin)*b:a,z:box?Math.abs(sin)*a+Math.abs(cos)*b:a};
}
// Euler angles for Rx(index) * Rz(rz) * Ry(ry) * Rx(rx). The STEP selection
// and the mesh must see the exact same orientation, even after pre-alignment.
function compound([x,y,z],a){
 if(!a||!(y%360||z%360))return [(x+a)%360,y,z];
 const [cx,cy,cz,ca]=[x,y,z,a].map(v=>Math.cos(v*rad));
 const [sx,sy,sz,sa]=[x,y,z,a].map(v=>Math.sin(v*rad));
 const m00=cz*cy,m10=ca*sz*cy+sa*sy,m20=sa*sz*cy-ca*sy,
  m21=sa*(sz*sy*sx+cz*cx)+ca*cy*sx,m22=sa*(sz*sy*cx-cz*sx)+ca*cy*cx;
 const horizontal=Math.hypot(m00,m10);
 return [horizontal<1e-12?Math.atan2(Math.sign(-m20)*(cz*sy*sx-sz*cx),Math.sign(-m20)*(cz*sy*cx+sz*sx)):Math.atan2(m21,m22),
  Math.atan2(-m20,horizontal),horizontal<1e-12?0:Math.atan2(m10,m00)].map(v=>v/rad);
}
export function createIndexedGeometry(source,rotation,config,rotateModel,error=k=>k){
 const c={...config};
 const fail=k=>{throw Error(error(k));};
 if(source.dxf||source.assemblyParts||!source.triangles?.length)fail('single');
 if(c.axis!=='A'||!['box','cylinder'].includes(c.shape)||typeof c.reverse!=='boolean'||
    ![c.width,c.height,c.length].every(v=>Number.isFinite(v)&&v>0&&v<=10000)||
    ![c.offsetY,c.offsetZ].every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)||
    !(Number.isFinite(c.clearance)&&c.clearance>=.1&&c.clearance<=10000)||
    !(Number.isFinite(c.fixtureRadius)&&c.fixtureRadius>=0&&c.fixtureRadius<=10000)||
    !(Number.isFinite(c.degreesPerMinute)&&c.degreesPerMinute>=1&&c.degreesPerMinute<=360000)||
    (c.shape==='cylinder'&&c.width!==c.height))fail('invalid');
 const base=rotation.some(v=>v%360)?rotateModel(source,rotation):source;
 const [w,d,h]=base.size, py=d/2+c.offsetY,pz=-h/2+c.offsetZ;
 if(c.length+1e-7<w)fail('outside');
 let radius=0;
 for(const tri of base.triangles)for(let j=0;j<9;j+=3){
  const y=tri[j+1]-py,z=tri[j+2]-pz;
  if(c.shape==='box'&&(Math.abs(y)>c.width/2+1e-7||Math.abs(z)>c.height/2+1e-7))fail('outside');
  radius=Math.max(radius,y*y+z*z);
 }
 radius=Math.sqrt(radius);
 if(c.shape==='cylinder'&&radius>c.width/2+1e-7)fail('outside');
 const first=base.triangles[0],y=first[1]-py,z=first[2]-pz;
 const safety=up(sweptRadius(c)+c.clearance);
 let last;
 function pose(angle){
  if(!Number.isFinite(angle)||Math.abs(angle)>360||Math.abs(Math.round(angle*1000)-angle*1000)>1e-7)fail('badAngle');
  if(last?.angle===angle)return last;
  const a=c.reverse?-angle:angle;
  const model=rotateModel(source,compound(rotation,a)),[sx,sy,sz]=model.size;
  const {cos,sin,y:hy,z:hz}=indexedEnvelope(c,angle);
  // normalize() translates the minima in X/Y and the maximum in Z.
  // Recover the pivot from a corresponding vertex instead of recentering
  // on the new bounding box, whose centre need not lie on the A axis.
  const originY=model.triangles[0][1]-(cos*y-sin*z);
  const originZ=model.triangles[0][2]-(sin*y+cos*z);
  if(Math.abs(sx-w)>1e-6||originY+hy<sy-1e-6||originY>hy+1e-6||
     originZ+hz< -1e-6||hz-originZ<sz-1e-6)fail('outside');
  // The XYZ planner accepts symmetric Y margins. Keep a conservative
  // bounding prism here. The preview clips to the true upper stock surface.
  const setup={originRef:'custom',originAxis:'x+',originPoint:4,originZ:'custom',originX:sx/2,originY,originZValue:originZ,
   marginX:Math.max(0,(c.length-sx)/2),marginY:Math.max(0,hy-originY,hy+originY-sy),
   top:Math.max(0,originZ+hz),bottomMargin:Math.max(0,hz-originZ-sz)};
  return last={angle,model,setup,minSafe:Math.max(1,up(safety+originZ)),safeZ:safety};
 }
 function parameters(p,view=pose(p.rotaryAngle)){
  if(p.rotaryAngle!==view.angle||p.assemblyIds||p.restMachining||p.areaMode==='dxf-profile'||
    ['photo','trace','vcarve'].includes(p.operation)||p.operation==='contours2d'&&!p.contourMultiLayer&&p.areaMode!=='cad-pocket'&&(p.contourHeight??'previous')==='previous')fail('unsupported');
  const hold=up(view.setup.marginX),rotarySides=p.rotarySides??{left:hold,right:hold};
  return {...p,...view.setup,rotarySides,safe:Number.isFinite(p.safe)?Math.max(p.safe,view.minSafe):p.safe};
 }
 return {config:c,pose,parameters,safety,radius};
}

// Trim the initial height field for this angle only. Never seed it with
// material from another angle. A height field cannot model the underside.
export function indexedStockTop(c,angle){
 const {cos,sin,y:half}=indexedEnvelope(c,angle);
 return (y,bottom)=>{
  if(Math.abs(y)>half+1e-8)return bottom;
  if(c.shape==='cylinder')return Math.sqrt(Math.max(0,half*half-y*y));
  const limit=(k,t,b)=>Math.abs(k)<1e-12?Infinity:(Math.sign(k)*b/2-t*y)/k;
  return Math.min(limit(sin,cos,c.width),limit(cos,-sin,c.height));
 };
}

// Stock, CAD selection identities and the planner stay in the part frame.
// The B mounting maps (longitudinal, transverse, height) to (-T, L, Z).
// Offset fields are signed machine coordinates. Negation is its own inverse.
const angularLabels=new Set(['indexedFloor','batch','sameAngle','fixedHint','centre','speed','reverse','angle','post','indexing','hint','time','duration','ready','repeat','disabled','travel','machine','drive','machineNote','start','overlap','invalid','traceLimit']);
const linearLabels=new Set(['reserveX','length','width','offsetX','offsetY','centre','ddcsSettings','machine','alignX','sourceRelief','sourceModel','roughSource','fromX','toX','nextX','fit','invalid','overlap']);
const frames=['A','B'].map((angle,i)=>Object.freeze({
 angle,longitudinal:i?'Y':'X',transverse:i?'X':'Y',
 offset:value=>i&&value?-value:value,
 pathLabel:surface=>(i?'Y':'X')+(surface?'/Z/':'/')+angle,
 label(key,text){
  if(!i||!text)return text;
  if(key==='sideLeft')return 'Y−';
  if(key==='sideRight')return 'Y+';
  // Restrict substitutions to axis tokens in known labels (never names,
  // drawings or NC). A0/A180 in sentences differ from the article "A".
  if(linearLabels.has(key))text=text.replace(/\b[XY]\b/g,c=>c==='X'?'Y':'X');
  if(angularLabels.has(key))text=text.replace(/\bA\b(?! (?:espiral|marca|simulação)\b)/g,'B').replace(/\ban B\b/,'a B');
  if(['noTurn','timing','hint'].includes(key))text=text.replace(/\bA(?=\d)/g,'B');
  return text;
 }
}));
export function rotaryPanelFrame(axis){return frames[axis?.orientation==='B'?1:0];}
