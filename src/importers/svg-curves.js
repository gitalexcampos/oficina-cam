// SVG coordinates are transformed to CAM millimetres before subdivision.
const number=/[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/gy;
const invalid=()=>Error('Coordenadas ou caminho SVG inválidos.');
export function svgTokens(input,commands=false){
 const tokens=[];let i=0;
 while(i<input.length){
  if(/[\s,]/.test(input[i])){i++;continue;}
  if(commands&&/[a-z]/i.test(input[i])){tokens.push(input[i++]);continue;}
  number.lastIndex=i;const match=number.exec(input);if(!match||!Number.isFinite(Number(match[0])))throw invalid();
  tokens.push(commands?match[0]:Number(match[0]));i=number.lastIndex;
  if(tokens.length>300000)throw invalid();
 }
 return tokens;
}
export function svgMatrix(a,b){
 return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
}
export function svgTransform(text){
 let matrix=[1,0,0,1,0,0],remaining=text.trim();
 while(remaining){
  const m=/^(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^()]*)\)[\s,]*/.exec(remaining);if(!m)throw invalid();
  remaining=remaining.slice(m[0].length);const p=svgTokens(m[2]),[x,y,z]=p,a=x*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  let next;
  if(m[1]==='matrix'&&p.length===6)next=p;
  if(m[1]==='translate'&&[1,2].includes(p.length))next=[1,0,0,1,x,y??0];
  if(m[1]==='scale'&&[1,2].includes(p.length))next=[x,0,0,y??x,0,0];
  if(m[1]==='rotate'&&[1,3].includes(p.length))next=[c,s,-s,c,(y??0)*(1-c)+(z??0)*s,(z??0)*(1-c)-(y??0)*s];
  if(m[1]==='skewX'&&p.length===1)next=[1,0,Math.tan(a),1,0,0];
  if(m[1]==='skewY'&&p.length===1)next=[1,Math.tan(a),0,1,0,0];
  if(!next)throw invalid();matrix=svgMatrix(matrix,next);
 }
 return matrix;
}
const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
// A native SVG circle already specifies the centre. Reconstructing it from
// the endpoints of two diameters can split their centres by more than the
// DXF join tolerance. Keep the two edge identities for Trace and preserve
// the original direction under reflections. A shear or a nonuniform scale
// must fall back to the ordinary ellipse approximation.
export function svgCircleData(cx,cy,radius,matrix){
 if(!(radius>0))throw invalid();
 const [a,b,c,d,e,f]=matrix,sx=Math.hypot(a,b),sy=Math.hypot(c,d);
 const epsilon=64*Number.EPSILON;
 if(Math.abs(sx-sy)>epsilon*Math.max(sx,sy)||Math.abs(a*c+b*d)>epsilon*sx*sy)return null;
 const center=[a*cx+c*cy+e,b*cx+d*cy+f];
 const left=[center[0]-a*radius,center[1]-b*radius],right=[center[0]+a*radius,center[1]+b*radius];
 const r=sx*radius,t=Math.atan2(b,a),s=Math.sign(a*d-b*c)*Math.PI;
 return {closed:true,edges:[{a:right,b:left,c:center,r,t,s},{a:left,b:right,c:center,r,t:t+s,s}]};
}
function chordDistance(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy,t=n?Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/n)):0;
 return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);
}
export function svgPathData(data,matrix,tolerance=.002,allowCircularArcs=true){
 const tokens=svgTokens(data,true),paths=[];let edges=[],i=0,cmd='',last='',p=[0,0],start=null,control=null,count=0,approximated=false;
 const [a,b,c,d,e,f]=matrix,transform=([x,y])=>[a*x+c*y+e,b*x+d*y+f];
 function add(edge){if(++count>40000)throw Error('O vetor excede o limite de segmentos.');edges.push(edge);}
 function line(A,B){if(!same(A,B))add({a:A,b:B});}
 function finish(closed){if(edges.length)paths.push({edges,closed,approximated});edges=[];approximated=false;}
 function num(){if(i>=tokens.length||/^[a-z]$/i.test(tokens[i]))throw invalid();return Number(tokens[i++]);}
 function flag(){if(!/^[01]/.test(tokens[i]??''))throw invalid();const t=tokens[i];if(t.length===1)i++;else tokens[i]=t.slice(1);return t[0]==='1';}
 const point=rel=>[num()+(rel?p[0]:0),num()+(rel?p[1]:0)];
 function bez(A,B,C,D,level=0){
  approximated=true;
  if(Math.max(chordDistance(B,A,D),chordDistance(C,A,D))<=tolerance){line(A,D);return;}
  if(level>24)throw invalid();const ab=midpoint(A,B),bc=midpoint(B,C),cd=midpoint(C,D),l=midpoint(ab,bc),r=midpoint(bc,cd),mid=midpoint(l,r);
  bez(A,ab,l,mid,level+1);bez(mid,r,cd,D,level+1);
 }
 function arc(end,rx,ry,angle,large,sweep){
  if(same(p,end))return;
  if(rx<0||ry<0)throw invalid();if(!rx||!ry){line(transform(p),transform(end));return;}
  const phi=angle*Math.PI/180,co=Math.cos(phi),si=Math.sin(phi),dx=(p[0]-end[0])/2,dy=(p[1]-end[1])/2;
  const X=co*dx+si*dy,Y=-si*dx+co*dy,scale=Math.max(1,Math.hypot(X/rx,Y/ry));rx*=scale;ry*=scale;
  const u=X/rx,v=Y/ry,n=u*u+v*v,k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,(1-n)/n));
  const cx=k*rx*v,cy=-k*ry*u,center=transform([(p[0]+end[0])/2+co*cx-si*cy,(p[1]+end[1])/2+si*cx+co*cy]);
  const ux=(X-cx)/rx,uy=(Y-cy)/ry,vx=(-X-cx)/rx,vy=(-Y-cy)/ry,t=Math.atan2(uy,ux);
  let s=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);if(sweep&&s<0)s+=2*Math.PI;if(!sweep&&s>0)s-=2*Math.PI;
  const U=[rx*(a*co+c*si),rx*(b*co+d*si)],V=[ry*(-a*si+c*co),ry*(-b*si+d*co)],ru=Math.hypot(...U),rv=Math.hypot(...V);
  const A=transform(p),B=transform(end);
  if(allowCircularArcs&&Math.abs(ru-rv)<1e-9&&Math.abs(U[0]*V[0]+U[1]*V[1])<1e-10*ru*rv&&ru>0){
   add({a:A,b:B,c:center,r:ru,t:Math.atan2(A[1]-center[1],A[0]-center[0]),s:s*Math.sign(a*d-b*c)});return;
  }
  approximated=true;const bound=ru+rv,steps=Math.max(1,Math.ceil(Math.abs(s)/Math.min(Math.PI/2,4*Math.asin(Math.sqrt(Math.min(1,tolerance/(2*bound)))))));
  if(!Number.isFinite(steps)||steps>40000)throw invalid();
  let prev=A;for(let j=1;j<=steps;j++){const q=t+s*j/steps,next=j===steps?B:center.map((x,h)=>x+U[h]*Math.cos(q)+V[h]*Math.sin(q));line(prev,next);prev=next;}
 }
 while(i<tokens.length){
  if(/^[a-z]$/i.test(tokens[i]))cmd=tokens[i++];
  const type=cmd.toUpperCase(),rel=cmd!==type;
  if(!start&&type!=='M')throw invalid();
  if(type==='M'){finish(false);p=point(rel);start=p;cmd=rel?'l':'L';}
  else if(type==='Z'){line(transform(p),transform(start));finish(true);p=start;cmd='';}
  else if(['L','H','V'].includes(type)){const q=type==='L'?point(rel):type==='H'?[num()+(rel?p[0]:0),p[1]]:[p[0],num()+(rel?p[1]:0)];line(transform(p),transform(q));p=q;}
  else if(type==='A'){const rx=num(),ry=num(),angle=num(),large=flag(),sweep=flag(),q=point(rel);arc(q,rx,ry,angle,large,sweep);p=q;}
  else if(['C','S','Q','T'].includes(type)){
   const cubic=type==='C'||type==='S',reflect=control&&((type==='S'&&['C','S'].includes(last))||(type==='T'&&['Q','T'].includes(last)));
   let B=['C','Q'].includes(type)?point(rel):reflect?p.map((v,j)=>2*v-control[j]):p;
   let C=cubic?point(rel):B;const q=point(rel);control=C;
   if(!cubic){B=B.map((v,j)=>(p[j]+2*v)/3);C=C.map((v,j)=>(q[j]+2*v)/3);}
   bez(transform(p),transform(B),transform(C),transform(q));p=q;
  }else throw invalid();
  last=type;
 }
 finish(false);return paths;
}
