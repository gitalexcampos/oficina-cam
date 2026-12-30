// @ts-check
// A separate reader for the absolute metric linear NC in these fixtures.
// No CAM, tessellation, simulation or post imports. Reject other interpolation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export function readMotion(lines,{orientation='A',reverse=false}={}){
 let current=[0,0,NaN,0],mode=-1,feed=0,inverse=false,metric=false,absolute=false,work=false;
 const moves=[];
 for(const raw of lines){
  const line=raw.replace(/\([^()]*\)|;.*/g,'').trim();
  if(!line)continue;
  const words={};
  for(const [,letter,word] of line.matchAll(/([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/g)){
   const n=Number(word);
   if(letter==='G'){
    if(n===0||n===1)mode=n;
    else if(n===90)absolute=true;
    else if(n===21)metric=true;
    else if(n===54)work=true;
    else if(n===93||n===94)inverse=n===93;
    else assert.ok([4,17,40,49,61,61.1,64,80,91.1,97].includes(n),'Unexpected mode '+line);
   }else if(letter==='F')words.F=feed=n;
   else if('XYZAB'.includes(letter))words[letter]=n;
  }
  const explicitFeed=words.F;
  delete words.F;
  if(!Object.keys(words).length)continue;
  assert.ok(metric&&absolute&&work&&mode>=0,'Unknown coordinate state');
  assert.equal(words[orientation==='B'?'A':'B'],undefined,'Wrong rotary address');
  const [x,y,z,a]=current;
  const axial=orientation==='B'?words.Y:words.X;
  const lateral=orientation==='B'?(words.X==null?undefined:-words.X):words.Y;
  const angle=words[orientation];
  const next=[axial??x,lateral??y,words.Z??z,angle==null?a:reverse?-angle:angle].map(v=>v===0?0:v);
  if(!Number.isFinite(z)){
   assert.ok(mode===0&&Number.isFinite(words.Z)&&words.Z>0&&Object.keys(words).length===1);
  }else if(!next.every((v,i)=>v===current[i])){
   assert.ok(!mode||feed>0);
   if(inverse&&mode)assert.ok(explicitFeed>0,'G93 requires F on every feed block');
   moves.push({from:current,to:next,mode,feed:mode?feed:0,inverse:!!mode&&inverse});
  }
  current=next;
 }
 assert.ok(moves.length&&current[2]>=moves[0].from[2]);
 return moves;
}

// Return the lowest point of a ball sweeping a straight G1 segment at fixed angle.
// In the horizontal projection, minimize z(t)+R-sqrt(R²-d(t)²) over the segment.
function sweep(from,to){
 const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
 const len=Math.hypot(dx,dy),slope=len?dz/Math.hypot(len,dz):0;
 return (u,v)=>{
  const a=u-x,b=v-y;
  const along=len?(a*dx+b*dy)/len:0;
  const square=9-a*a-b*b+along*along;
  if(square<0)return Infinity;
  const d=len?Math.min(len,Math.max(0,along-slope*Math.sqrt(square))):0;
  const disc=square-(d-along)**2;
  if(disc<0)return Infinity;
  return z+(len?dz*d/len:Math.min(0,dz))+3-Math.sqrt(disc);
 };
}

// Section centres of the reference, independently reconstructed from its dimensions.
function section(x,spec){
 if(!spec.curved)return spec.offset;
 const u=(x+24)/3,i=Math.floor(u),f=u-i;
 return spec.offset*(1-(1-f)*Math.cos(i*Math.PI/8)-f*Math.cos((i+1)*Math.PI/8))/2;
}
function sideways(x,spec){
 if(!spec.asymmetric)return 0;
 const u=(x+24)/3,i=Math.floor(u),f=u-i;
 return 1.2*((1-f)*Math.sin(i*Math.PI/8)+f*Math.sin((i+1)*Math.PI/8));
}
const rounded=v=>Math.round(v*1000)/1000;
export function inspectNC(moves,spec){
 const stock=spec.indexed?14:spec.stockRadius??30;
 const floorLimit=spec.signedMinimum??0;
 const jawHeight=spec.signedMinimum==null?37.085:Math.hypot(stock+7,2.5);
 const safe=moves[0].from[2];
 assert.ok(safe>=Math.max(36,Math.hypot(stock+7,2.5))+5,'Chuck clearance');
 const passes=[];
 let minZ=Infinity,gap=Infinity,collisions=0;
 // Bounding solids of the chuck/jaws and tailstock reach X=-35 and +40 respectively.
 // The holder begins at Ztip+42. Its radius is 9. The shank begins at Ztip+36.
 for(const {from:a,to:b,mode} of moves){
  if(!spec.indexed)assert.equal(b[1],0,'Unexpected lateral motion');
  const low=Math.min(a[2],b[2]),x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]);
  minZ=Math.min(minZ,low);
  if(low<floorLimit||low+(spec.flute??36)<stock||low+(spec.reach??42)<jawHeight||x0-3<=-35||x1+3>=40)collisions++;
  if(a[3]!==b[3]){
   assert.ok(low>=safe,'Unexpected rotation below safe Z');
   continue;
  }
  if(low>=stock)continue;
  if(!mode&&a[0]===b[0]&&a[1]===b[1]&&b[2]>a[2])continue;
  if(passes.at(-1)?.[0]!==a[3])passes.push([a[3],[]]);
  const theta=a[3]*Math.PI/180;
  const sin=Math.sin(theta),cos=Math.cos(theta);
  const floor=sweep(a,b);
  passes.at(-1)[1].push({x0,x1,y0:Math.min(a[1],b[1]),y1:Math.max(a[1],b[1]),floor,mode});
  // Signed gap to the design's circumscribed circular sections. Probe the
  // spherical end and the entire straight flank, not just the tool tip.
  const count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25));
  for(let j=0;j<=count;j++){
   const t=j/count,u=a[0]+t*(b[0]-a[0]),v=a[1]+t*(b[1]-a[1]),w=a[2]+t*(b[2]-a[2])+3;
   for(let x=Math.max(-24,Math.ceil((u-4)*4)/4);x<=Math.min(24,u+4);x+=.25){
    const off=section(x,spec);
    const side=sideways(x,spec);
    const h=Math.hypot(v+off*sin-side*cos,Math.max(0,w-off*cos-side*sin));
    gap=Math.min(gap,Math.hypot(u-x,Math.max(0,h-10))-3);
   }
  }
 }
 const angles=passes.map(([a,segments])=>({s:Math.sin(a*Math.PI/180),c:Math.cos(a*Math.PI/180),segments}));
 // Independent occupancy probes. Leave both support ends out of the measurement.
 // No single-radius representation and no reliance on a prepared stock assumption.
 let residual=0,gouged=0,rapidHits=0;
 for(let x=-23;x<24;x+=2){
  const off=section(x,spec);
  const rows=angles.map(({s,c,segments})=>({s,c,list:segments.filter(m=>x>=m.x0-3&&x<=m.x1+3)}));
  for(let y=.5-stock;y<stock;y++)for(let z=.5-stock;z<stock;z++){
   if(y*y+z*z>stock*stock)continue;
   const inside=(y-sideways(x,spec))**2+(z-off)**2<=100;
   let removed=false;
   outer:for(const {s,c,list} of rows){
    const v=y*c-z*s,w=y*s+z*c;
    if(w<floorLimit||!spec.indexed&&Math.abs(v)>3)continue;
    for(const m of list){
     if(v<m.y0-3||v>m.y1+3)continue;
     if(w>=m.floor(x,v)){
      if(!m.mode)rapidHits++;
      removed=true;
      break outer;
     }
    }
   }
   if(!removed&&!inside)residual+=2;
   if(removed&&inside)gouged+=2;
  }
 }
 return {blocks:moves.length,minZ,clearance:rounded(gap),residual,gouged,collisions,rapidHits,
  motion:createHash('sha256').update(JSON.stringify(moves)).digest('hex')};
}
