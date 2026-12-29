// @ts-check

export function verifyContourSpindle(result,spindle='cw'){
 const planned=result?.profile2d?.spindle;
 if(planned!==undefined&&planned!==spindle)
  throw Error('O sentido do spindle mudou. Recalcule o Contorno 2D.');
}

// The upper machining limit may be below the physical stock. Round the rapid
// endpoint in G54 without moving the first point of a ramp or a raised lead.
export function profileRapidHeight(p,oz,start){
 const z=Math.max(p.top+2,start);
 const rounded=oz+Math.ceil((z-oz)*1000-1e-8)/1000;
 return Math.min(p.safe,Math.max(start,rounded));
}

// Angles above the legacy limit are opt-in. A vertical choice is a
// separate, authorized job even when entered in the same numeric field.
export function contourAngleLimit(mode,tool){
 if(!['flat','bull','tapered-flat'].includes(tool))return 10;
 if(mode==='continuous')return 45;
 return mode==='multiple'?89.9:10;
}

const resolutionError='A rampa é curta demais para a precisão de saída. Reduza o ângulo ou aumente a descida.';

// Every line and profile uses the same policy. Only steeper opt-in ramps
// require the extra NC-resolution proof. Legacy shallow entries stay unchanged.
export function verifyRampResolution(row,origin,angle=90){
 if(!Number.isFinite(angle))throw Error(resolutionError);
 if(angle<=10)return;
 if(!Array.isArray(row)||row.length<2||!origin?.position)throw Error(resolutionError);
 const tick=(q,k)=>{
  const axis=origin.axes?.[k];
  const v=axis?axis.reduce((s,x,i)=>s+x*(q[i]-origin.position[i]),0):q[k]-origin.position[k];
  if(!Number.isFinite(v))throw Error(resolutionError);
  return v.toFixed(3);
 };
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i];
  if(b[2]<a[2]&&+tick(b,2)<+tick(a,2)&&+tick(a,0)===+tick(b,0)&&+tick(a,1)===+tick(b,1))
   throw Error(resolutionError);
 }
}

// Split the compensated centreline at the end of the ramp. Start the
// level lap there and reuse the very same point on the next layer.
// Keep every original corner, the tab envelope and the chosen direction.
export function partialContourLayer({samples,circle,clockwise,count,start,from,to,slope,budget}){
 const perimeter=circle?2*Math.PI*circle.radius:samples.at(-1).distance;
 const run=(from-to)/slope;
 const size=circle?count:samples.length-1;
 const turns=Math.floor(run/perimeter);
 if(!(run>=.0015&&perimeter>0)||!Number.isFinite(run)||size*(turns+2)>budget)throw Error(resolutionError);
 if(circle){
  const {center,radius}=circle;
  const phase=Math.atan2(samples[0].point[1]-center[1],samples[0].point[0]-center[0]);
  const point=(distance,z)=>{
   const angle=phase+(clockwise?-1:1)*distance/radius;
   return [center[0]+radius*Math.cos(angle),center[1]+radius*Math.sin(angle),z];
  };
  const n=Math.max(1,Math.ceil(size*run/perimeter));
  if(n+size+2>budget)throw Error(resolutionError);
  const end=start+run;
  const ramp=Array.from({length:n},(_,i)=>point(start+run*i/n,from-(from-to)*i/n));
  const cut=Array.from({length:size},(_,i)=>point(end+perimeter*i/size,to));
  ramp.push(cut[0].slice());
  cut.push(cut[0].slice());
  return {ramp,cut,end};
 }
 const sampleAt=d=>{
  let l=0,h=size;
  while(h-l>1){
   const mid=(l+h)>>1;
   if(samples[mid].distance<=d)l=mid;
   else h=mid;
  }
  const a=samples[l],b=samples[h];
  if(d===a.distance)return a;
  const t=(d-a.distance)/(b.distance-a.distance);
  const point=a.point.map((v,i)=>v+(b.point[i]-v)*t);
  return {point};
 };
 const begin=sampleAt(start);
 const ramp=[[...begin.point,from]];
 let end,previous=start;
 // A holding bridge may lift the cutter during entry. Resume from its
 // actual height and extend the ramp instead of catching up in one step.
 for(let lap=0;lap<=turns+2&&end===undefined;lap++){
  for(let i=0;i<size;i++){
   const s=samples[i],d=lap*perimeter+s.distance;
   if(d<=previous+1e-10)continue;
   const a=ramp[ramp.length-1];
   const reach=(a[2]-to)/slope;
   if(s.floor<=to&&reach<=d-previous){
    end=(previous+reach)%perimeter;
    ramp.push([...sampleAt(end).point,to]);
    break;
   }
   ramp.push([...s.point,Math.max(s.floor,a[2]-(d-previous)*slope)]);
   if(ramp.length+size>budget)throw Error(resolutionError);
   previous=d;
  }
 }
 if(end===undefined)throw Error(resolutionError);
 const cut=[ramp[ramp.length-1].slice()];
 for(let lap=0;lap<2;lap++)for(let i=0;i<size;i++){
  const s=samples[i],d=lap*perimeter+s.distance-end;
  if(d>1e-10&&d<perimeter-1e-10)cut.push([...s.point,Math.max(to,s.floor)]);
 }
 cut.push(cut[0].slice());
 if(ramp.length+cut.length>budget)throw Error(resolutionError);
 return {ramp,cut,end};
}
