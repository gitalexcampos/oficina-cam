import {selectedCavities} from './cavity.js';
import {generateContours2D,buildOutsideContourArea,dxfPocketParameters,generateLayeredContours2D} from './contours-2d.js';
import {generateProfile2D,validateProfile2D} from './profile-2d.js';
import {generateAdaptive3D,validateAdaptive3D} from './adaptive-3d.js';
import {createAdaptiveGeometry,validateAdaptiveGeometryOptions} from './adaptive-geometry.js';
import {generateToleranceSurface,createSurfaceOracle} from './surface-resolution.js';
import {applyFaceResolution} from './face-resolution.js';
import {compactLinearPaths} from './path-compaction.js';
import {applyPathSmoothing,validatePathSmoothing} from './path-smoothing.js';
import {applyLocalLinks} from './local-links.js';
import {orderParallelPaths} from './parallel-order.js';
import {parallelFrame,parallelScanBounds,parallelScanInterval} from './parallel-frame.js';
import {validatedParallelLoop} from './parallel-loops.js';
import {stockMargins,stockBottom,boundedResolution} from './stock.js';
import {validatedPathArcs,mach3ArcPlane} from './arc-motion.js';
import {cutterProfile,validateTaper,cutterComment,getToolReach,validateToolReachParameters} from './cutter.js';
import {buildArea,restrictArea} from './area.js';
import {getPostProcessor,postOutputLine,postProcessLines} from './post-processors.js';
import {validateFixtures,analyzeFixtureCollisions,assertFixtureClearance} from './fixtures.js';
import {createFixtureObstacles} from './fixture-obstacles.js';
import {applyFixtureAvoidance} from './fixture-paths.js';
import {simulationMotionSegments} from './simulation.js';
import {machineHolderKey} from './machine-profile.js';
import {withMachineHolder,machineHolderResultMatches} from './machine-tool.js';
import {MODEL_MIN_DIMENSION_MM,MODEL_MAX_DIMENSION_MM} from './model-dimensions.js';
export function parseSTL(buffer){
 const v=new DataView(buffer), out=[]; let n=buffer.byteLength>=84?v.getUint32(80,true):0;
 if(n>0 && 84+n*50===buffer.byteLength){if(n>250000)throw Error('Limite: 250 mil triângulos.');for(let i=0;i<n;i++){let t=[];for(let j=0;j<9;j++)t.push(v.getFloat32(84+i*50+12+j*4,true));out.push(t);}}
 else {const s=new TextDecoder().decode(buffer), re=/vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g;let m,a=[];while((m=re.exec(s))){a.push(+m[1],+m[2],+m[3]);if(a.length===9){out.push(a);a=[];}if(out.length>250000)throw Error('Limite: 250 mil triângulos.');}if(a.length)throw Error('STL incompleto.');}
 if(!out.length||out.some(t=>t.some(x=>!Number.isFinite(x))))throw Error('STL inválido ou vazio.');return normalize(out);
}
export function normalize(ts){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const t of ts)for(let j=0;j<9;j++){
  const a=j%3;lo[a]=Math.min(lo[a],t[j]);hi[a]=Math.max(hi[a],t[j]);
 }
 const size=hi.map((v,i)=>v-lo[i]);
 if(size.some(x=>!Number.isFinite(x)||x<MODEL_MIN_DIMENSION_MM||x>MODEL_MAX_DIMENSION_MM))throw Error('Dimensões inválidas: use STL em mm, até '+MODEL_MAX_DIMENSION_MM+' mm.');
 return {triangles:ts.map(t=>t.map((v,i)=>v-(i%3===2?hi[2]:lo[i%3]))),size};
}
// Absolute setup orientation from the original imported mesh. Rz * Ry * Rx;
// the machining axes and the stock stay aligned with the machine XYZ axes.
export function rotateModel(original,angles){
 if(original.dxf){if(angles.some(angle=>angle%360!==0))throw Error('O desenho DXF permanece no plano XY.');return original;}
 if(!Array.isArray(angles)||angles.length!==3||angles.some(a=>!Number.isFinite(a)||Math.abs(a)>360000))throw Error('Ângulos X, Y e Z devem ser números entre -360000 e 360000 graus.');
 const orientation=angles.map(a=>{const n=((a%360)+540)%360-180;return Object.is(n,-0)?0:n;});
 if(orientation.every(a=>a===0))return {size:original.size.slice(),triangles:original.triangles.map(t=>t.slice()),orientation};
 const trig=a=>{const clean=v=>Math.abs(v)<1e-14?0:Math.abs(v-1)<1e-14?1:Math.abs(v+1)<1e-14?-1:v;return [clean(Math.cos(a*Math.PI/180)),clean(Math.sin(a*Math.PI/180))];};
 const [[cx,sx],[cy,sy],[cz,sz]]=orientation.map(trig),center=[original.size[0]/2,original.size[1]/2,-original.size[2]/2];
 const triangles=original.triangles.map(t=>{const out=[];for(let i=0;i<9;i+=3){const x=t[i]-center[0],y=t[i+1]-center[1],z=t[i+2]-center[2],y1=cx*y-sx*z,z1=sx*y+cx*z,x2=cy*x+sy*z1,z2=-sy*x+cy*z1;out.push(cz*x2-sz*y1,sz*x2+cz*y1,z2);}return out;});
 return {...normalize(triangles),orientation};
}
export function demo(){let ts=[],n=24;const p=(i,j)=>[i*3,j*3,4+13*Math.exp(-((i-12)**2+(j-12)**2)/55)+2*Math.sin(i/3)*Math.sin(j/4)];for(let i=0;i<n;i++)for(let j=0;j<n;j++){let a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);ts.push([...a,...b,...c],[...a,...c,...d]);}return normalize(ts);}
function clip(poly,axis,k,above){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ai=above?a[axis]>=k:a[axis]<=k,bi=above?b[axis]>=k:b[axis]<=k;if(ai)out.push(a);if(ai!==bi){let f=(k-a[axis])/(b[axis]-a[axis]);out.push(a.map((x,j)=>x+f*(b[j]-x)));}}return out;}
export function heightGrid(model,h){let [w,d,z]=model.size,nx=Math.ceil(w/h),ny=Math.ceil(d/h);if(nx*ny>180000)throw Error('Malha muito grande. Aumente a resolução (mm).');let cells=new Float64Array(nx*ny).fill(-z),work=0;for(const t of model.triangles){let p=[t.slice(0,3),t.slice(3,6),t.slice(6,9)],xs=p.map(a=>a[0]),ys=p.map(a=>a[1]);let x0=Math.max(0,Math.floor(Math.min(...xs)/h)),x1=Math.min(nx-1,Math.floor(Math.max(...xs)/h)),y0=Math.max(0,Math.floor(Math.min(...ys)/h)),y1=Math.min(ny-1,Math.floor(Math.max(...ys)/h));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(++work>18000000)throw Error('STL muito complexo para esta resolução.');let q=clip(clip(clip(clip(p,0,x*h,true),0,(x+1)*h,false),1,y*h,true),1,(y+1)*h,false);if(q.length)cells[y*nx+x]=Math.max(cells[y*nx+x],...q.map(v=>v[2]));}}return {cells,nx,ny,h,z};}
export function validate(p,m){if(m.dxf&&(!['profile2d','contours2d'].includes(p.operation)||p.areaMode!=='dxf-profile'))throw Error('Use Contorno 2D ou Desbaste 2D com um perfil do DXF.');if(p.flutes!==undefined&&(!Number.isInteger(p.flutes)||p.flutes<1||p.flutes>12))throw Error('Número de cortes: inteiro de 1 a 12.');if(!['continuous','exact'].includes(p.pathControl??'continuous'))throw Error('Modo de movimento Mach3 inválido.');if(!['stock','silhouette','faces','cavity',...(p.operation==='profile2d'?['cad-profile','dxf-profile']:p.operation==='contours2d'?['dxf-profile']:[])].includes(p.areaMode??'stock'))throw Error('Área de usinagem inválida.');if(p.areaMode==='cavity'){const cavities=selectedCavities(p);if(!cavities.length||cavities.some(data=>!data||!Array.isArray(data.loops)||!data.loops.length))throw Error('Selecione a abertura de uma ou mais cavidades antes de calcular.');}if(['contours2d','profile2d'].includes(p.operation)&&p.silhouetteSide!==undefined&&!['inside','outside'].includes(p.silhouetteSide))throw Error('Escolha o lado interno ou externo da silhueta.');validateAdaptiveGeometryOptions(p);validateTaper(p);validateToolReachParameters(p);const [mx,my]=stockMargins(p),bottomMargin=p.bottomMargin??0,allowance=p.operation==='face'?0:p.allowance;for(const k of ['diameter',...(p.operation==='adaptive3d'||p.operation==='profile2d'&&!(p.profileWidth>0)?[]:['step']),'resolution','feed','plunge','rpm','safe',...(p.operation==='face'||p.operation==='profile2d'&&p.profilePassMode==='single'?[]:['depth']),'flute'])if(!Number.isFinite(p[k])||p[k]<=0||p[k]>1000000)throw Error('Parâmetros devem ser números positivos até 1000000.');if(!Number.isFinite(allowance)||allowance<0||![mx,my,bottomMargin].every(v=>Number.isFinite(v)&&v>=0)||!Number.isFinite(p.top)||p.top<0||Math.max(allowance,mx,my,bottomMargin,p.top)>10000)throw Error('Margem, topo e sobremetal devem estar entre 0 e 10000 mm.');if(p.operation!=='adaptive3d'&&p.step>p.diameter*.8)throw Error('Passo lateral máximo: 80% do diâmetro.');if(p.parallelMultiLayer!==undefined&&typeof p.parallelMultiLayer!=='boolean')throw Error('Ativação de múltiplas camadas inválida.');if(p.parallelMultiLayer&&p.operation!=='parallel')throw Error('Múltiplas camadas estão disponíveis no Paralelo 3D.');if(p.operation==='parallel'&&p.parallelMultiLayer&&p.depth<.001)throw Error('A descida por camada deve ser de pelo menos 0,001 mm.');if((p.operation==='rough'||p.operation==='parallel'&&p.parallelMultiLayer)&&p.depth>p.flute+1e-9)throw Error('A descida máxima por camada não pode superar o Corte útil da fresa.');const limits=resolveMachiningLimits(m.size,p);if(p.operation==='face')resolveFacePasses(m.size,p,limits);if(p.operation==='contours2d'){
 if(p.contourMultiLayer!==undefined&&typeof p.contourMultiLayer!=='boolean')throw Error('Ativação de múltiplas passadas inválida.');
 if(p.contourMultiLayer&&(p.depth<.001||p.depth>p.flute+1e-9))throw Error('O passo vertical deve ter pelo menos 0,001 mm e respeitar o Corte útil.');
 if(m.dxf&&p.contourDepthMode==='fixed'&&(!Number.isFinite(p.contourDepth)||p.contourDepth<.001))throw Error('Informe uma profundidade fixa de pelo menos 0,001 mm.');
 }if(p.safe<=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['parallel','rough','face','contours2d','adaptive3d','profile2d'].includes(p.operation)||!['ball','flat','tapered-ball'].includes(p.tool)||!['x','y'].includes(p.direction))throw Error('Operação inválida.');if(p.operation==='parallel')parallelFrame(p,resolveOrigin(m.size,p));validateAdaptive3D(p);validateProfile2D(p,limits);}
export function workAxes(origin){return origin.axes??[[1,0,0],[0,1,0],[0,0,1]];}
export function toWork(point,origin){const delta=point.map((v,i)=>v-origin.position[i]);return workAxes(origin).map(axis=>axis.reduce((s,v,i)=>s+v*delta[i],0));}
export function fromWork(point,origin){const axes=workAxes(origin);return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
export function resolveOrigin(size,p){
 const ref=p.originRef??'model',point=p.originPoint??0,zMode=p.originZ??'model-top';
 if(!['model','stock','custom'].includes(ref)||!Number.isInteger(point)||point<0||point>8||!['model-top','stock-top','bottom','stock-bottom','custom'].includes(zMode))throw Error('Seleção do ponto zero inválida.');
 const [w,d,z]=size,[mx,my]=ref==='stock'?stockMargins(p):[0,0];let x,y;
 if(ref==='custom'){x=p.originX;y=p.originY;}else{x=-mx+(w+2*mx)*(point%3)/2;y=-my+(d+2*my)*Math.floor(point/3)/2;}
 const zz=zMode==='model-top'?0:zMode==='stock-top'?p.top:zMode==='bottom'?-z:zMode==='stock-bottom'?stockBottom(size,p):p.originZValue;
 if([x,y,zz].some(v=>!Number.isFinite(v)||Math.abs(v)>100000))throw Error('Coordenadas do zero devem ser finitas e estar entre -100000 e 100000 mm.');
 const names=['mínimo','centro','máximo'],xyLabel=ref==='custom'?'XY personalizado':`${ref==='stock'?'Bloco':'Modelo'} · X ${names[point%3]} / Y ${names[Math.floor(point/3)]}`,zLabel={'model-top':'Topo do modelo','stock-top':'Topo do bloco',bottom:(p.bottomMargin??0)>0?'Base do modelo STL':'Base do modelo/bloco','stock-bottom':'Base do bloco',custom:'Z personalizado'}[zMode];
 const axisX=p.originAxis??'x+',directions={'x+':[1,0,0],'y+':[0,1,0],'x-':[-1,0,0],'y-':[0,-1,0]};
 if(!Object.hasOwn(directions,axisX))throw Error('Orientação dos eixos do zero inválida.');
 const u=directions[axisX],v=[-u[1]||0,u[0],0],axisLabel='X+ → '+axisX.toUpperCase()+' da peça / Y+ → '+(v[0]?'X':'Y')+(v[0]+v[1]>0?'+':'-')+' da peça / Z+ para cima';
 return {position:[x,y,zz],xyLabel,zLabel,axisX,axes:[u,v,[0,0,1]],axisLabel};
}
export function resolveMachiningLimits(size,p){
 const enabled=['limitTopRef','limitBottomRef','limitTopOffset','limitBottomOffset'].some(k=>p[k]!==undefined),base=-size[2];
 if(!enabled)return {enabled:false,top:p.operation==='face'?resolveFaceTarget(size,p):p.top,bottom:base,stockTop:p.top,assumesClearedAbove:false};
 const oz=resolveOrigin(size,p).position[2],refs={'stock-top':p.top,'model-top':0,'model-bottom':base,custom:oz};
 const value=(prefix,fallback)=>{const ref=p[prefix+'Ref']??fallback,offset=p[prefix+'Offset']??0;if(!Object.hasOwn(refs,ref)||!Number.isFinite(offset)||Math.abs(offset)>100000)throw Error('Referências e deslocamentos dos limites de usinagem inválidos.');return refs[ref]+offset;};
 const requestedTop=value('limitTop','stock-top'),requestedBottom=value('limitBottom','model-bottom');
 if(!Number.isFinite(requestedTop)||!Number.isFinite(requestedBottom)||requestedBottom<(p.operation==='profile2d'?stockBottom(size,p):base)-1e-9)throw Error((p.bottomMargin??0)>0?'O limite inferior não pode ficar abaixo da base do modelo STL. A margem inferior do bloco não altera o limite de usinagem.':'O limite inferior não pode ficar abaixo da base do bloco.');
 // Facing always starts at the stock top. Do not reinterpret a lower upper limit
 // as already removed stock, and round the plane upward so NC cannot skim
 // below the nominal block just because G54 has a fractional zero.
 if(p.operation==='face'){
  if(requestedTop<p.top-1e-9)throw Error('Faceamento começa no topo do bloco. O limite superior não pode ficar abaixo desse topo.');
  if(requestedBottom>p.top+1e-9)throw Error('O limite inferior do faceamento não pode ficar acima do topo do bloco.');
  const top=oz+Math.ceil((requestedTop-oz)*1000-1e-8)/1000,bottom=oz+Math.ceil((requestedBottom-oz)*1000-1e-8)/1000;
  if(!Number.isFinite(p.safe)||p.safe<=top)throw Error('Z seguro deve ficar acima do topo do bloco e do limite superior de usinagem.');
  return {enabled:true,top,bottom,stockTop:p.top,assumesClearedAbove:false};
 }
 // Round inward in the coordinate system exported to Mach3. Cutting points
 // on either boundary then remain inside it after three-decimal export.
 const top=oz+Math.floor((requestedTop-oz)*1000+1e-8)/1000,bottom=oz+Math.ceil((requestedBottom-oz)*1000-1e-8)/1000,stockTop=Math.min(p.top,top);
 if(top-bottom<.001-1e-9)throw Error('O limite superior deve ficar acima do inferior, com faixa útil de pelo menos 0,001 mm.');
 if(stockTop-bottom<.001-1e-9)throw Error('A faixa de usinagem não contém espessura útil do bloco.');
 if(!Number.isFinite(p.safe)||p.safe<=top)throw Error('Z seguro deve ficar acima do limite superior de usinagem.');
 return {enabled:true,top,bottom,stockTop,assumesClearedAbove:stockTop<p.top-1e-9};
}
// Keep only the portions of an existing collision-cleared polyline that lie
// inside the Z band. Never lower an excluded point or join across a gap.
function clipPathToLimits(row,limits){
 if(!limits.enabled)return [row];
 const paths=[];let current=[];const same=(a,b)=>a&&b&&a.every((v,i)=>Math.abs(v-b[i])<1e-10),flush=()=>{if(current.length>1)paths.push(current);current=[];};
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i],dz=b[2]-a[2];let lo=0,hi=1;
  if(Math.abs(dz)<1e-14){if(a[2]<limits.bottom||a[2]>limits.top){flush();continue;}}
  else{const t0=(limits.bottom-a[2])/dz,t1=(limits.top-a[2])/dz;lo=Math.max(0,Math.min(t0,t1));hi=Math.min(1,Math.max(t0,t1));}
  if(hi-lo<=1e-12){flush();continue;}
  const at=t=>a.map((v,k)=>k===2?Math.max(limits.bottom,Math.min(limits.top,v+t*(b[k]-v))):v+t*(b[k]-v)),start=at(lo),end=at(hi);
  if(!same(current.at(-1),start)){flush();current.push(start);}if(!same(current.at(-1),end))current.push(end);if(hi<1-1e-12)flush();
 }
 flush();return paths;
}
export function resolveFaceTarget(size,p){
 const oz=resolveOrigin(size,p).position[2];
 return Math.max(p.top,oz+Math.ceil((p.top-oz)*1000-1e-8)/1000);
}
// Each extra pass removes one quantized step below the nominal stock top.
// Quantize the maximum step DOWN: neither the NC nor simulation may take a
// larger axial bite just because G54 uses a fractional work offset.
export function resolveFacePasses(size,p,limits=resolveMachiningLimits(size,p)){
 const top=resolveFaceTarget(size,p),enabled=p.faceMultiPass===undefined?false:p.faceMultiPass,selected=(p.areaMode??'stock')!=='stock';
 if(typeof enabled!=='boolean')throw Error('A opção de múltiplas passagens do faceamento deve ser marcada ou desmarcada.');
 const marginX=selected?0:p.faceMarginX===undefined?0:p.faceMarginX,marginY=selected?0:p.faceMarginY===undefined?0:p.faceMarginY;
 if(![marginX,marginY].every(v=>Number.isFinite(v)&&v>=0&&v<=10000))throw Error('As margens externas X e Y do faceamento devem ficar entre 0 e 10000 mm.');
 let extraPasses=0,stepdown=0;
 if(enabled){
  extraPasses=p.faceExtraPasses===undefined?1:p.faceExtraPasses;
  if(!Number.isInteger(extraPasses)||extraPasses<1||extraPasses>100000)throw Error('Passagens extras do faceamento: informe um número inteiro de 1 a 100000.');
  if(!Number.isFinite(p.depth)||p.depth<.001||p.depth>1000000)throw Error('A descida máxima por camada do faceamento deve ser pelo menos 0,001 mm.');
  if(p.depth>p.flute+1e-9)throw Error('A descida máxima por camada não pode superar o Corte útil da fresa.');
  stepdown=Math.floor(p.depth*1000+1e-8)/1000;
  if(stepdown<.001)throw Error('A descida máxima por camada do faceamento deve ser pelo menos 0,001 mm.');
 }
 const layers=extraPasses+1,oz=resolveOrigin(size,p).position[2],at=index=>oz+Math.round((top-oz-index*stepdown)*1000)/1000,target=extraPasses?at(extraPasses):top;
 if(target<limits.bottom-1e-9)throw Error('As passagens extras do faceamento ultrapassam o limite inferior. Reduza a quantidade de passagens ou a descida máxima por camada.');
 if(4*layers>350000)throw Error('Faceamento excede 350 mil pontos. Reduza a quantidade de passagens extras.');
 const levels=Array.from({length:layers},(_,index)=>index?at(index):top);
 return {top,target,levels,layers,extraPasses,stepdown,removed:Math.max(0,p.top-target),marginX,marginY,roundingLift:Math.max(0,top-p.top)};
}
export function generateFace(model,p){
 p={...p,faceZRef:'stock-top',faceZ:0,allowance:0};
 validate(p,model);const origin=resolveOrigin(model.size,p),alongX=(p.direction==='x')!==['y+','y-'].includes(origin.axisX),limits=resolveMachiningLimits(model.size,p),[w,d]=model.size,passes=resolveFacePasses(model.size,p,limits),{target,layers,levels}=passes,extension=p.faceExtension,pattern=p.facePattern??'zigzag';
 if(p.tool!=='flat')throw Error('Faceamento exige fresa de topo reto ou ferramenta de facear com fundo plano.');
 if(!Number.isFinite(extension)||extension<0||extension>10000||!['zigzag','oneway'].includes(pattern))throw Error('Confira a extensão e o padrão do faceamento.');
 if(p.safe<=passes.top)throw Error('Z seguro deve ficar acima do plano do faceamento sobre o bloco.');
 const [stockX,stockY]=stockMargins(p),mx=stockX+passes.marginX,my=stockY+passes.marginY,ma=alongX?mx:my,mc=alongX?my:mx,along=alongX?w:d,across=alongX?d:w,rows=Math.max(1,Math.ceil((across+2*mc)/p.step)),r=p.diameter/2,extra=r+extension+.002,lo=-ma-extra,hi=along+ma+extra;
 if(!Number.isFinite(rows)||2*(rows+1)*layers>350000)throw Error('Faceamento excede 350 mil pontos. Aumente o passo lateral ou reduza a região e as passagens extras.');
 const paths=[],coord=(a,b,h)=>alongX?[a,b,h]:[b,a,h];
 for(const h of levels){let pass=[];for(let row=0;row<=rows;row++){const cross=-mc+(across+2*mc)*row/rows,reverse=pattern==='zigzag'&&row%2===1,a=coord(reverse?hi:lo,cross,h),b=coord(reverse?lo:hi,cross,h);if(pattern==='oneway')paths.push([a,b]);else pass.push(a,b);}if(pass.length)paths.push(pass);}
 return {paths,p,modelSize:model.size,origin,limits,face:{...passes,reference:'stock-top',offset:passes.extraPasses?target-p.top:0,lanes:rows+1,cutPasses:(rows+1)*layers,extension}};
}
function generateUnrestricted(model,p){validate(p,model);if(p.operation==='face')return generateFace(model,p);const origin=resolveOrigin(model.size,p),parallelAxes=p.operation==='parallel'?parallelFrame(p,origin):null,alongX=parallelAxes?parallelAxes.along[0]!==0:(p.direction==='x')!==['y+','y-'].includes(origin.axisX),limits=resolveMachiningLimits(model.size,p),g=heightGrid(model,p.resolution),profile=cutterProfile(p),r=profile.radius,[w,d,z]=model.size,h=g.h,ds=Math.min(h,p.step),extra=ds;let queries=0;
 const height=(x,y)=>{let best=-z;for(let j=Math.max(0,Math.floor((y-r-extra)/h));j<=Math.min(g.ny-1,Math.floor((y+r+extra)/h));j++)for(let i=Math.max(0,Math.floor((x-r-extra)/h));i<=Math.min(g.nx-1,Math.floor((x+r+extra)/h));i++){if(++queries>50000000)throw Error('Cálculo muito grande. Aumente resolução/passo ou reduza modelo.');let dx=Math.max(i*h-x,0,x-(i+1)*h),dy=Math.max(j*h-y,0,y-(j+1)*h),dist=Math.max(0,Math.hypot(dx,dy)-extra);if(dist<=r){let offset=profile.offset(dist);best=Math.max(best,g.cells[j*g.nx+i]-offset);}}return best+p.allowance+.002;};
 const [mx,my]=stockMargins(p),ma=alongX?mx:my,mc=alongX?my:mx;let paths=[],along=alongX?w:d,across=alongX?d:w,rows=Math.ceil((across+2*mc)/p.step),cols=Math.ceil((along+2*ma)/ds),levels=p.operation==='rough'?Math.ceil((limits.stockTop-limits.bottom)/p.depth):1;
 const frame=parallelAxes&&parallelAxes.along[0]!==0&&parallelAxes.along[1]!==0?parallelAxes:null,bounds={minX:-mx,maxX:w+mx,minY:-my,maxY:d+my},scan=frame?parallelScanBounds(frame,bounds):null;
 if(scan){rows=Math.ceil((scan.maxV-scan.minV)/p.step);cols=Math.ceil((scan.maxU-scan.minU)/ds);}
 if((rows+1)*(cols+1)*levels>350000)throw Error('Percurso excede 350 mil pontos. Aumente passo ou profundidade.');let surfaces=[];
 for(let row=0;row<=rows;row++){
  const cross=scan?scan.minV+(scan.maxV-scan.minV)*row/Math.max(1,rows):-mc+(across+2*mc)*row/Math.max(1,rows),range=frame?parallelScanInterval(frame,cross,bounds):[-ma,along+ma];
  if(!range||range[1]-range[0]<1e-9)continue;
  const count=Math.max(1,Math.ceil((range[1]-range[0])/ds)),line=[];
  for(let col=0;col<=count;col++){const u=range[0]+(range[1]-range[0])*col/count,[x,y]=frame?frame.fromScan([u,cross]):alongX?[u,cross]:[cross,u];line.push([x,y,height(x,y)]);}
  if(row%2)line.reverse();surfaces.push(line);
 }
 for(let l=1;l<=levels;l++){let level=Math.max(limits.bottom,limits.stockTop-l*p.depth);for(const row of surfaces)paths.push(...clipPathToLimits(row.map(([x,y,v])=>[x,y,p.operation==='rough'?Math.max(level,v):v]),limits));}
 if(!paths.length)throw Error('Nenhum percurso dentro dos limites de usinagem. Ajuste as alturas, a ferramenta ou o sobremetal.');
 if(paths.reduce((n,row)=>n+row.length,0)>350000)throw Error('Percurso excede 350 mil pontos após limitar alturas. Aumente passo ou profundidade.');
 return {paths,p,modelSize:model.size,origin,limits,stockEnvelope:limits.assumesClearedAbove?g:undefined};
}
// Optional approach certificates come only from the planner. Invalid metadata
// falls back to the original safe-height approach. Continuations must meet at
// exactly the same exported coordinate; they cannot create a shortcut.
export function pathEntryHeight(result,index){
 if(result.pathContinuations?.[index]===true&&!pathContinues(result,index))return result.p.safe;
 const value=result.pathEntryHeights?.[index],first=result.paths[index]?.[0];
 return first&&Number.isFinite(value)&&value>=first[2]&&value<=result.p.safe?value:result.p.safe;
}
export function pathContinues(result,index){
 if(index<1||result.pathContinuations?.[index]!==true)return false;
 const a=result.paths[index-1]?.at(-1),b=result.paths[index]?.[0];if(!a||!b)return false;
 const origin=result.origin??resolveOrigin(result.modelSize,result.p),qa=toWork(a,origin),qb=toWork(b,origin);
 return qa.every((v,i)=>Number(v.toFixed(3))===Number(qb[i].toFixed(3)));
}
// Only planner-certified adjacent raster or constant-Z contour links replace
// an approach. These are cutting-feed moves, not rapids through uncut stock.
// Endpoint snapshots bind the certificate to the actual rounded NC geometry;
// altered or stale paths therefore revert to the normal retract sequence.
export function pathDirectLink(result,index){
 if(index<1||!['parallel','contours2d'].includes(result.p.operation))return false;
 const link=result.pathDirectLinks?.[index],a=result.paths[index-1]?.at(-1),b=result.paths[index]?.[0];
 if(!link||!a||!b||![link.from,link.to].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))return false;
 const origin=result.origin??resolveOrigin(result.modelSize,result.p),round=point=>fromWork(toWork(point,origin).map(v=>Number(v.toFixed(3))),origin),aa=round(a),bb=round(b);
 if(!aa.every((v,i)=>Math.abs(v-link.from[i])<1e-9)||!bb.every((v,i)=>Math.abs(v-link.to[i])<1e-9))return false;
 if(result.p.operation==='contours2d')return link.kind==='planar-contour'&&result.p.tool==='flat'&&link.diameter===result.p.diameter&&link.allowance===result.p.allowance&&Math.abs(aa[2]-bb[2])<1e-9&&(!result.limits?.enabled||(aa[2]>=result.limits.bottom-1e-9&&aa[2]<=result.limits.top+1e-9));
 let frame;try{frame=parallelFrame(result.p,origin);}catch{return false;}const delta=[bb[0]-aa[0],bb[1]-aa[1]],across=Math.abs(delta[0]*frame.cross[0]+delta[1]*frame.cross[1]),along=Math.abs(delta[0]*frame.along[0]+delta[1]*frame.along[1]);
 if(!Number.isFinite(result.p.step)||across<.0005||across>result.p.step+.002||along>result.p.step*2+.002||Math.hypot(bb[0]-aa[0],bb[1]-aa[1])>result.p.step*2+.004)return false;
 return !result.limits?.enabled||(Math.min(aa[2],bb[2])>=result.limits.bottom-1e-9&&Math.max(aa[2],bb[2])<=result.limits.top+1e-9);
}
export function pathRetractHeight(result,index){
 const value=result.pathRetractHeights?.[index],a=result.paths[index-1]?.at(-1),b=result.paths[index]?.[0],entry=pathEntryHeight(result,index);
 return index>0&&a&&b&&Number.isFinite(value)&&value>=Math.max(a[2],b[2],entry)&&value<=result.p.safe?value:result.p.safe;
}
// Feed values are per destination vertex, matching G1 and arc endpoint indices.
// Invalid/stale reductions cannot increase the nominal feed. Quantize once so
// the simulation uses exactly the F word emitted by the Mach3 post.
export function motionFeedValue(feed){if(!Number.isFinite(feed)||feed<=0)throw Error('Avanço inválido: informe um valor positivo em mm/min.');return Math.max(.001,Number(feed.toFixed(3)));}
export function pathSegmentFeed(result,pathIndex,pointIndex,endIndex=pointIndex){
 const nominal=result.pathFeeds?.[pathIndex]??result.p.feed,feeds=result.p.operation==='adaptive3d'?result.pathSegmentFeeds?.[pathIndex]:null;
 let feed=nominal;
 if(Array.isArray(feeds))for(let i=pointIndex;i<=endIndex;i++){const value=feeds[i];if(Number.isFinite(value)&&value>0&&value<=nominal)feed=Math.min(feed,value);}
 return motionFeedValue(feed);
}
// A micro-lift is not an air-cut inference made by the post. It requires a
// planner certificate from the stock BEFORE the move. Bind it to the rounded
// cutter/endpoints; stale metadata falls back to the ordinary cutting move.
export function validatedPathMicroLifts(result,index,origin=result.origin??resolveOrigin(result.modelSize,result.p)){
 if(result.p.operation!=='adaptive3d'||result.p.tool!=='flat')return [];
 const row=result.paths[index],source=result.pathMicroLifts?.[index];if(!row||!Array.isArray(source))return [];
 const round=point=>fromWork(toWork(point,origin).map(v=>Number(v.toFixed(3))),origin),safe=round([0,0,result.p.safe])[2],accepted=[],seen=new Set();
 for(const link of source){
  if(!link||!Number.isInteger(link.start)||link.start< -1||link.end!==link.start+1||link.end>=row.length||seen.has(link.start)||link.diameter!==result.p.diameter||link.allowance!==result.p.allowance)continue;
  const a=link.start===-1?result.paths[index-1]?.at(-1):row[link.start],b=row[link.end];
  if(!a||!b||![link.from,link.to].every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)))continue;
  const aa=round(a),bb=round(b);
  if(!aa.every((v,k)=>Math.abs(v-link.from[k])<1e-9)||!bb.every((v,k)=>Math.abs(v-link.to[k])<1e-9)||Math.abs(aa[2]-bb[2])>1e-9||Math.hypot(aa[0]-bb[0],aa[1]-bb[1])<.001)continue;
  const rampEnd=result.pathRampEnds?.[index]??0;
  if(!Number.isFinite(link.z)||Math.abs(link.z-aa[2]-.3)>1e-9||link.z>safe+1e-9||link.start===-1&&rampEnd>0||link.end<=rampEnd&&link.start>=0)continue;
  if((result.pathFeeds?.[index]??result.p.feed)!==result.p.feed)continue;
  accepted.push({...link,from:aa,to:bb,z:aa[2]+.3});seen.add(link.start);
 }
 return accepted;
}
// Consecutive certified transfers share one lift and one return. No chord is
// invented: every original XY destination remains a separate rapid movement.
export function pathMicroLiftRuns(result,index,origin=result.origin??resolveOrigin(result.modelSize,result.p)){
 const runs=[];
 for(const link of validatedPathMicroLifts(result,index,origin).sort((a,b)=>a.start-b.start)){
  const previous=runs.at(-1);
  if(previous&&previous.end===link.start&&Math.abs(previous.z-link.z)<1e-9&&previous.to.every((v,k)=>Math.abs(v-link.from[k])<1e-9)){
   previous.end=link.end;previous.to=link.to;previous.points.push(link.to);
  }else runs.push({...link,points:[link.to]});
 }
 return runs;
}
function* gcodeVerboseLines(result){const {paths,p}=result,origin=result.origin??resolveOrigin(result.modelSize,p),[ox,oy,oz]=origin.position,f=n=>n.toFixed(3),ascii=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 +/.-]/g,'').toUpperCase(),safe=p.safe-oz;
 const parallelComments=p.operation==='parallel'?[`(PARALELO 3D / ANGULO DOS PASSES ${f(parallelFrame(p,origin).angle)} GRAUS EM G54)`,...(result.links?.smoothLoops?['(VIRADAS TANGENCIAIS XY CERTIFICADAS / AVANCO DE CORTE)']:[])]:[];
 const limitComments=result.limits?.enabled?[`(LIMITES DE CORTE G54: INFERIOR Z${f(result.limits.bottom-oz)} / SUPERIOR Z${f(result.limits.top-oz)})`,'(LIMITES APLICADOS A PONTA EM CORTE - RETRACOES ACIMA DA FAIXA)',...(result.limits.assumesClearedAbove?[`(ESTOQUE PREPARADO: EXCESSO ACIMA DE G54 Z${f(result.limits.stockTop-oz)} JA REMOVIDO)`,...(p.operation==='face'?[]:['(SALIENCIAS DO STL COM SOBREMETAL PRESERVADAS)'])]:[])]:[];
 const a3=result.adaptive3d,adaptiveComments=a3?[`(DESBASTE ADAPTATIVO 3D / PASSO LATERAL XY ${f(p.adaptiveLoad)} MM)`,`(DESCIDA MAXIMA ${f(p.depth)} / SUBIDA NAS PAREDES ${f(p.adaptiveFineStep)} MM - DE BAIXO PARA CIMA)`,`(CAMADAS PRINCIPAIS ${a3.mainLayers} / ALTURAS INTERMEDIARIAS ${a3.fineLayers} / MALHA ${f(a3.resolution)})`,`(VOLUME RESIDUAL ESTIMADO ${a3.residualPercent.toFixed(1)} POR CENTO)`,'(CAVIDADES: ENTRADA HELICOIDAL EM AVANCO DE MERGULHO)','(CONTORNOS EM Z FIXO - SEM CONTROLE DE ENGAJAMENTO CONSTANTE)',(p.pathControl==='exact'?'(LINHAS E ARCOS / G61 - PARADA EXATA)':'(LINHAS E ARCOS / G64 - VELOCIDADE CONTINUA)'),result.restMachining?.enabled?'(RESIDUOS - ESTOQUE PREVISTO DAS OPERACOES ANTERIORES / DEVEM TER SIDO EXECUTADAS)':'(ESTOQUE DESTA OPERACAO - NAO USA REMOCAO DE OPERACOES ANTERIORES)']:[];
 if(a3?.mesh?.mode==='adaptive')adaptiveComments.push(`(REFINAMENTO LOCAL DE CONTORNOS / TOLERANCIA ALVO XY ${f(p.meshTolerance??.1)} MM)`);
 if(a3?.links?.microLifts)adaptiveComments.push('(LIGACOES INTERNAS LIVRES: MICRO-ELEVACAO Z 0.300 MM / RETORNO EM AVANCO DE MERGULHO)');
 if(a3?.corners?.reducedSegments)adaptiveComments.push('(CANTOS: REDUCAO LOCAL DE AVANCO E CONCORDANCIA QUANDO GEOMETRICAMENTE LIVRE)');
 const contourZs=result.contours?.zs??(result.contours?[result.contours.z]:[]),cavities=result.area?.mode==='cavity'?selectedCavities(p):[];
 const cavityComments=cavities.length===1?[`(ABERTURA DA CAVIDADE NO PLANO G54 Z${f(cavities[0].planeZ-oz)} / LIMITE XY COM ILHAS PRESERVADAS)`]:cavities.length?[`(CAVIDADES SELECIONADAS: ${cavities.length} / LIMITE XY COM ILHAS PRESERVADAS)`,...cavities.map((data,index)=>`(ABERTURA ${index+1} NO PLANO G54 Z${f(data.planeZ-oz)})`)]:[];
 yield* ['(OFICINA CAM - PROTOTIPO - VALIDAR ANTES DE USINAR)',...adaptiveComments,...parallelComments,...(result.profile2d?[`(CONTORNO 2D / ${result.profile2d.layers} ALTURAS / ${result.profile2d.radialPasses} PASSADAS LATERAIS)`,`(ENTRADA SEMPRE EM RAMPA / ANGULO ${f(result.profile2d.rampAngle)} GRAUS)`,`(GUIAS: ${result.profile2d.tabs} / LARGURA ${f(p.profileTabWidth??4)} / ALTURA ${f(p.profileTabHeight??1)})`]:[]),...(result.mesh?.mode==='adaptive'?[`(RESOLUCAO POR TOLERANCIA / ALVO ${f(result.mesh.tolerance)} MM / ${ascii(result.mesh.method)})`]:[]),...(result.contours?[(result.contours.layers?'(DESBASTE 2D / '+result.contours.layers.length+' CAMADAS / Z FINAL G54 '+f(result.contours.z-oz)+')':contourZs.length>1?`(ACABAMENTO PLANO / ALTURAS G54 ${contourZs.map(z=>'Z'+f(z-oz)).join(' / ')} / PASSADAS XY ${result.contours.passes})`:`(ACABAMENTO PLANO / Z FIXO G54 ${f(result.contours.z-oz)} / PASSADAS XY ${result.contours.passes})`),(result.mesh?.mode==='adaptive'?`(MALHA DE APOIO ${f(result.contours.resolution)} / REFINAMENTO POR TOLERANCIA ${f(result.mesh.tolerance)} MM)`:`(MALHA XY ${f(result.contours.resolution)} / MARGEM CONSERVADORA ${f(result.contours.approximationMargin)})`),(result.contours.layers?'(DESBASTE 2D: PASSADAS EM PROFUNDIDADE / ENTRADAS VERTICAIS)':'(ACABAMENTO: REGIAO PREVIAMENTE DESBASTADA / ENTRADAS VERTICAIS)'),...(result.contours.wallClearance?.adjusted?['(AFASTAMENTO DAS PAREDES - MATERIAL ACIMA DO CORTE UTIL PRESERVADO)',`(HASTE D${f(result.contours.wallClearance.shankDiameter)} / ESTOQUE PREVISTO / MALHA ${f(result.contours.wallClearance.resolution)} MM)`]:[])]:[]),...(['profile2d','contours2d'].includes(p.operation)&&p.areaMode==='silhouette'?[`(LADO DA SILHUETA: ${(p.silhouetteSide??(p.operation==='profile2d'?'outside':'inside'))==='outside'?'EXTERNO':'INTERNO'})`]:[]),...(cutterComment(p)?[cutterComment(p)]:[]),'(MM / G54 / ZERO SELECIONADO PELO USUARIO)',...(result.orientation?[`(ORIENTACAO DA PECA XYZ GRAUS: ${result.orientation.map(f).join(' / ')} - MONTAGEM FISICA)`,'(ROTA O STL NA PREPARACAO - SEM EIXOS ROTATIVOS NO PROGRAMA)']:[]),...limitComments,...(result.area?[`(AREA XY: ${result.area.mode==='cavity'?'CAVIDADE':result.area.mode==='silhouette'?'SILHUETA':'FACES SELECIONADAS'} - FRESA CONTIDA / ${result.area.method==='exact-selection-boundary'?'LIMITE GEOMETRICO':('MALHA '+f(result.area.h)+' MM')})`,...cavityComments,a3?'(ENTRADAS HELICOIDAIS E RETOMADAS EM AREA LIBERADA)':'(ENTRADAS VERTICAIS DENTRO DA AREA - VALIDAR PREPARACAO DO ESTOQUE)']:[]),...(p.operation==='face'?[`(FACEAMENTO - PLANO FINAL G54 Z${f(result.face.target-oz)})`,...(result.face.extraPasses?[`(TOPO DO BLOCO + ${result.face.extraPasses} PASSAGENS EXTRAS / DESCIDA ${f(result.face.stepdown)} MM)`,`(REMOCAO TOTAL ${f(result.face.removed)} MM / MARGEM EXTERNA XY ${f(result.face.marginX)} / ${f(result.face.marginY)} MM)`]:['(PASSAGEM NO TOPO DO BLOCO - SEM DESCIDA OU SOBREMETAL)'])]:[]),`(ZERO XY: ${ascii(origin.xyLabel)} / Z: ${ascii(origin.zLabel)})`,`(ZERO NO MODELO REPOSICIONADO: X${f(ox)} Y${f(oy)} Z${f(oz)})`,'(CONFIGURAR G54 NA MAQUINA NESTE PONTO - SEM G92 OU G10)','(PONTA DA FERRAMENTA ZERADA MANUALMENTE - G49)',(result.fixtureReport?'(FIXADORES: CONSULTE O RELATORIO E OS COMPONENTES NAO VERIFICADOS)':'(SEM VERIFICACAO DE FIXACOES OU PORTA-FERRAMENTA)'),'G21 G17 G90 G94 G40 G49 G80',...(result.pathArcs?.some(list=>list?.length)||result.pathSmoothLinks?.some(link=>link?.arcs?.length)?['G91.1',(result.pathArcs?.some(list=>list?.some(arc=>arc.plane&&arc.plane!=='G17'))?'(ARCOS G17/G18/G19 - I/J/K INCREMENTAIS - HELICES EM SEGMENTOS)':'(ARCOS XY G2/G3 - I/J INCREMENTAIS - HELICES EM SEGMENTOS)')]:[]),...(origin.axisLabel?['(EIXOS G54: '+ascii(origin.axisLabel)+')','(MONTAR A PECA ALINHADA AOS EIXOS DA MAQUINA - SEM G68)']:[]),(p.pathControl==='exact'?'G54 G61':'G54 G64'),...(p.pathControl==='exact'?[]:['(G64: ARREDONDAMENTO CONTROLADO PELAS CONFIGURACOES CV DO MACH3)']),`G0 Z${f(safe)}`,`S${Math.round(p.rpm)} M3`,'G4 P3'];
 let activeArcPlane='G17';
 function* arcLines(arc,feed){const [x,y,z]=arc.endPoint,plane=mach3ArcPlane(arc);if(activeArcPlane!==plane.code){yield plane.code;activeArcPlane=plane.code;}const offsets=arc.center.map((v,k)=>plane.offsets[k]+(v-arc.startPoint[plane.axes[k]]).toFixed(6));yield `${arc.clockwise?'G2':'G3'} X${f(x)} Y${f(y)} Z${f(z)} ${offsets.join(' ')} F${feed}`;}
 function* smoothLoopLines(loop){const arcs=new Map(loop.arcs.map(arc=>[arc.start,arc])),feed=f(motionFeedValue(p.feed));for(let i=1;i<loop.points.length;i++){const arc=arcs.get(i-1);if(arc){yield* arcLines(arc,feed);i=arc.end;}else{const [x,y,z]=toWork(loop.points[i],origin);yield `G1 X${f(x)} Y${f(y)} Z${f(z)} F${feed}`;}}} 
 function* microLiftLines(link){yield `G0 Z${f(link.z-oz)}`;for(const point of link.points){const [x,y]=toWork(point,origin);yield `G0 X${f(x)} Y${f(y)}`;}yield `G1 Z${f(link.to[2]-oz)} F${f(motionFeedValue(p.plunge))}`;}
 for(const [pathIndex,row] of paths.entries()){
  const microLifts=new Map(pathMicroLiftRuns(result,pathIndex,origin).map(link=>[link.start,link]));let firstPoint=1;
  if(microLifts.has(-1)){const lift=microLifts.get(-1);yield* microLiftLines(lift);firstPoint=lift.end+1;}
  else if(pathDirectLink(result,pathIndex)){
   const loop=validatedParallelLoop(result,pathIndex,origin);if(loop)yield* smoothLoopLines(loop);else{const [x,y,z]=toWork(row[0],origin);yield `G1 X${f(x)} Y${f(y)} Z${f(z)} F${f(motionFeedValue(p.feed))}`;}
  }else if(!pathContinues(result,pathIndex)){
   const retract=pathRetractHeight(result,pathIndex);yield `G0 Z${f(retract-oz)}`;
   yield `G0 X${f(toWork(row[0],origin)[0])} Y${f(toWork(row[0],origin)[1])}`;
   const entry=pathEntryHeight(result,pathIndex);if(entry<p.safe)yield `G0 Z${f(entry-oz)}`;
   yield `G1 Z${f(row[0][2]-oz)} F${f(motionFeedValue(p.plunge))}`;
  }
  const arcs=new Map(validatedPathArcs(result,pathIndex,origin).map(arc=>[arc.start,arc]));
  for(let i=firstPoint;i<row.length;i++){
   const lift=microLifts.get(i-1);if(lift){yield* microLiftLines(lift);i=lift.end;continue;}
   const arc=arcs.get(i-1),feed=f(pathSegmentFeed(result,pathIndex,i,arc?.end??i));
   if(arc){yield* arcLines(arc,feed);i=arc.end;}
   else{const [x,y,z]=toWork(row[i],origin);yield `G1 X${f(x)} Y${f(y)} Z${f(z)} F${feed}`;}
  }
 }
 if(activeArcPlane!=='G17')yield 'G17';
 yield `G0 Z${f(safe)}`;yield 'M5';yield 'M30';
}
// G1 and F are modal in Mach3. Arcs always state G2/G3 and I/J explicitly;
// returning to a line restores G1, including when its feed did not change.
function* compactMach3Motion(lines){
 let motion=null,feed=null,position=[null,null,null];
 for(const line of lines){
  const command=line.match(/^(G0|G1|G2|G3)\s/);
  if(!command){yield line;continue;}
  const mode=command[1],next=position.slice(),words=[];let nextFeed=feed,hasAxis=false;
  for(const match of line.matchAll(/([XYZFIJK])(-?\d+(?:\.\d+)?)/g)){
   const letter=match[1],value=Number(match[2]);
   if(letter==='F')nextFeed=value;else{if('XYZ'.includes(letter)){next['XYZ'.indexOf(letter)]=value;hasAxis=true;}words.push(letter+match[2]);}
  }
  if(mode==='G0'){motion=mode;position=next;yield line;continue;}
  // A dropped empty cut must not consume its F: the next actual cut still
  // needs that feed if it differs from the controller's current modal value.
  if(hasAxis&&next.every((value,i)=>value===position[i]))continue;
  const output=[];if(motion!==mode||mode==='G2'||mode==='G3')output.push(mode);output.push(...words);
  if(nextFeed!==feed&&nextFeed!==null)output.push('F'+nextFeed.toFixed(3));
  if(output.length)yield output.join(' ');
  motion=mode;feed=nextFeed;position=next;
 }
}
// Shared low-level iterator for program preflight/streaming. Public exports
// preflight every operation before yielding any part of a new-controller file.
export function* postOperationLines(result,options={}){
 const post=getPostProcessor(options.postProcessor);
 if(!['continuous','exact'].includes(result.p.pathControl??'continuous'))throw Error('Modo de movimento Mach3 inválido.');
 if(post.id!=='mach3'){
  // The modal formatter assumes valid coordinates and intentionally drops
  // empty cuts. Reject corrupt input before NaN words could be discarded.
  if(!Array.isArray(result.paths)||!result.paths.length||result.paths.some(row=>!Array.isArray(row)||!row.length||row.some(point=>!Array.isArray(point)||point.length!==3||point.some(value=>!Number.isFinite(value)))))throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');
 }
 function* checkedSource(){for(const line of gcodeVerboseLines(result)){if(!line.startsWith('('))postOutputLine(line,post);yield line;}}
 const lines=compactMach3Motion(post.id==='mach3'?gcodeVerboseLines(result):checkedSource());
 if(post.id==='mach3')yield* lines;else yield* postProcessLines(lines,post,result.p);
}
export function* gcodeLines(result,options={}){
 const post=getPostProcessor(options.postProcessor);
 if(post.id!=='mach3')for(const line of postOperationLines(result,options)){/* Validate before streaming. */}
 yield* postOperationLines(result,options);
}
// Bounded chunks avoid retaining an object/string per NC command during export.
export function* ncTextChunks(lines,chunkSize=65536){
 let buffer=[],size=0,first=true;
 for(const line of lines){const text=(first?'':'\n')+line;first=false;buffer.push(text);size+=text.length;
  if(size>=chunkSize){yield buffer.join('');buffer=[];size=0;}
 }
 if(buffer.length)yield buffer.join('');
}
export function gcode(result,options={}){return Array.from(ncTextChunks(gcodeLines(result,options))).join('');}

export function generate(model,p,progress,jobContext={}){
 const machine=jobContext?.machine;
 if(machine!==undefined)p=withMachineHolder(p,machine);
 validatePathSmoothing(p);
 if(p.restMachining&&p.operation!=='adaptive3d')throw Error('Usinagem de resíduos está disponível no Desbaste 3D.');
 if(p.operation==='face')p={...p,faceZRef:'stock-top',faceZ:0,allowance:0};
 validate(p,model);
 if(machine!==undefined&&(p.restMachining||p.operation==='contours2d'))for(const entry of jobContext?.previousOperations??[])if(!machineHolderResultMatches(entry.result,machine))throw Error('Porta-ferramenta da máquina alterado: recalcule primeiro a operação “'+(entry.name??entry.id??'anterior')+'”.');
 const fixtures=validateFixtures(jobContext?.fixtures??[]),fixtureObstacles=fixtures.length?createFixtureObstacles(fixtures,p):null,originalSafeZ=p.safe;
 if(fixtureObstacles){
  p={...p,safe:fixtureObstacles.requiredSafeZ};
  const fingerprint=JSON.stringify(fixtures);
  if(p.restMachining||p.operation==='contours2d')for(const entry of jobContext?.previousOperations??[])if(entry.result?.fixtureFingerprint!==fingerprint||entry.result?.fixtureAvoidance?.version!==1)throw Error('Fixadores alterados: recalcule primeiro a operação “'+(entry.name??entry.id??'anterior')+'” para atualizar o estoque.');
  progress?.({message:'Preparando áreas proibidas e altura de passagem dos fixadores…'});
 }
 progress?.({message:model.dxf?'Preparando os perfis vetoriais do DXF…':p.areaMode==='faces'?'Projetando a silhueta XY das faces selecionadas…':'Preparando a área e a malha de apoio do STL…'});
 const profile=p.operation==='profile2d',contours=p.operation==='contours2d',adaptive=p.operation==='adaptive3d',surfaceTolerance=p.operation==='parallel'&&p.parallelMultiLayer===true||p.meshMode==='adaptive'&&['parallel','rough'].includes(p.operation),faceTolerance=p.meshMode==='adaptive'&&p.operation==='face',planned=contours||adaptive||surfaceTolerance;
 const h=planned?boundedResolution(model.size,p,adaptive?Math.min(p.resolution,p.adaptiveLoad/3,p.diameter/16):p.resolution,adaptive||surfaceTolerance?65000:155000):p.resolution;
 if(adaptive&&p.restMachining&&h>Math.min(p.resolution,p.adaptiveLoad/3,p.diameter/16)+1e-9)throw Error('O modelo excede a grade detalhada necessária para os resíduos desta fresa. Use um STL de uma região menor ou uma ferramenta maior; a resolução do estoque não será engrossada automaticamente.');
 const outsideSelection=contours&&p.areaMode==='silhouette'&&p.silhouetteSide==='outside'?buildOutsideContourArea(model,{...p,resolution:h}):null;
 const planningParameters=contours&&model.dxf?dxfPocketParameters(model,p):p;
 const area=outsideSelection?.area??(faceTolerance||profile?null:buildArea(model,{...planningParameters,resolution:h},contours||adaptive));
 const context=planned?{area,selection:outsideSelection?.selection,origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p),grid:heightGrid(model,h),geometry:adaptive&&p.meshMode==='adaptive'?createAdaptiveGeometry(model,p):undefined,clipLimits:clipPathToLimits,progress,...(fixtureObstacles?{fixtureObstacles}:{}),...(contours||adaptive&&p.restMachining?{previousOperations:jobContext?.previousOperations}:{})}:null;
 if(surfaceTolerance&&p.operation==='parallel')context.oracle=createSurfaceOracle(model,p,progress);
 const result=profile?generateProfile2D(model,p,{origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p)},progress):adaptive?generateAdaptive3D(model,p,context,progress):contours?(p.contourMultiLayer||model.dxf?generateLayeredContours2D(model,p,context,planningParameters):generateContours2D(model,p,context)):surfaceTolerance?generateToleranceSurface(model,p,context,progress):faceTolerance?applyFaceResolution(model,p,generateFace(model,p)):generateUnrestricted(model,p);
 if(area&&!planned){result.paths=restrictArea(result.paths,area);result.area=area;if(result.face)result.face.cutPasses=result.paths.length;}
 if(p.operation==='parallel'&&!surfaceTolerance){const ordered=orderParallelPaths(result.paths);result.paths=ordered.paths;result.parallelOptimization=ordered.stats;}
 if(!adaptive&&!profile){compactLinearPaths(result);if(p.smoothPath)applyPathSmoothing(model,result,progress,context?.oracle);if(!result.contours?.wallClearance?.active&&!result.parallelLayers)applyLocalLinks(model,result,progress,context?.oracle);}
 if(fixtureObstacles&&!adaptive)applyFixtureAvoidance(model,result,fixtureObstacles,progress);
 result.orientation=model.orientation?.slice()??[0,0,0];
 const oz=result.origin.position[2],roundedZ=v=>Number((v-oz).toFixed(3))+oz;let lowest=Infinity;for(const row of result.paths)for(const point of row)lowest=Math.min(lowest,roundedZ(point[2]));
 // A lower machining top assumes cleared stock, but preserves taller model
 // islands. This global vertical bound is conservative; it does not certify
 // collisions against the shaft, holder or machine fixture geometry.
 const ceiling=result.limits.assumesClearedAbove?Math.max(result.limits.stockTop,p.allowance??0):result.limits.stockTop,required=Math.max(0,ceiling-lowest),reach=getToolReach(p);
 if(reach+1e-9<required){
  const measured=p.reach!==undefined&&p.reach!==null&&p.reach!=='';
  throw Error(measured?'Comprimento livre insuficiente: informado '+reach.toFixed(3)+' mm; alcance vertical necessário '+required.toFixed(3)+' mm. Reduza a profundidade ou confira a medida real da ponta até a fixação.':'Comprimento livre não informado: o percurso exige alcance de '+required.toFixed(3)+' mm, maior que o Corte útil de '+p.flute.toFixed(3)+' mm usado como limite conservador. Informe o Comprimento livre real, da ponta até a fixação. Não aumente Corte útil para informar o alcance.');
 }
 if(fixtureObstacles){
  result.fixtureAvoidance={...result.fixtureAvoidance,enabled:true,version:1,fixtureCount:fixtures.length,originalSafeZ,safeZ:result.p.safe,raisedSafeZ:result.p.safe>originalSafeZ+.0001};
  result.fixtureFingerprint=JSON.stringify(fixtures);
  progress?.({message:'Conferindo cortes, entradas, arcos e ligações finais contra os fixadores…'});
  result.fixtureReport=analyzeFixtureCollisions(result,fixtures,{segments:simulationMotionSegments(result)});
  assertFixtureClearance(result.fixtureReport);
 }
 if(machine!==undefined)result.machineHolderFingerprint=machineHolderKey(machine);
 return result;}
