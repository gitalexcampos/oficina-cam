// Test-side modal interpreter, independent of the post-processor. Expand only
// motion/feed words so older geometric checks also see compact Mach3 blocks.
export function* expandModalNC(lines){
 let motion=null,feed=null,position=[null,null,null],incrementalIJ=null,plane=17;
 for(const line of lines){
  const clean=line.replace(/\([^)]*\)/g,'').trim();
  if(!clean){yield line;continue;}
  const words=[...clean.matchAll(/([A-Z])\s*([-+]?\d+(?:\.\d*)?)/gi)];
  for(const [,letter,value] of words)if(letter.toUpperCase()==='G'){
   const code=Number(value);if([0,1,2,3].includes(code))motion='G'+code;
   else if(code===91.1)incrementalIJ=true;else if(code===90.1)incrementalIJ=false;else if([17,18,19].includes(code))plane=code;
   else if(code===80)motion=null;
  }else if(letter.toUpperCase()==='F')feed=Number(value);
  const axes=words.some(([,letter])=>'XYZ'.includes(letter.toUpperCase()));
  if(!axes||!motion){yield line;continue;}
  const next=position.slice();for(const [,letter,value] of words)if('XYZ'.includes(letter.toUpperCase()))next['XYZ'.indexOf(letter.toUpperCase())]=Number(value);
  if(motion==='G2'||motion==='G3'){
   if(!position.every(Number.isFinite)||!next.every(Number.isFinite)||incrementalIJ===null)throw Error('Arc lacks a complete start or explicit IJ mode');
   const [u,v,w]=plane===18?[2,0,1]:plane===19?[1,2,0]:[0,1,2],offset=letter=>Number(words.find(([,word])=>word.toUpperCase()===letter)?.[2]??0),cx=offset('IJK'[u])+(incrementalIJ?position[u]:0),cy=offset('IJK'[v])+(incrementalIJ?position[v]:0),radius=Math.hypot(position[u]-cx,position[v]-cy);
   const theta=Math.atan2(position[v]-cy,position[u]-cx),end=Math.atan2(next[v]-cy,next[u]-cx),sign=motion==='G2'?-1:1;
   let sweep=sign*(end-theta);while(sweep<=0)sweep+=2*Math.PI;while(sweep>2*Math.PI)sweep-=2*Math.PI;
   const count=Math.max(2,Math.ceil(sweep/Math.max(2*Math.acos(Math.max(-1,Math.min(1,1-.001/radius))),1e-6)));
   for(let i=1;i<=count;i++){const a=theta+sign*sweep*i/count,point=next.slice();if(i!==count){point[u]=cx+radius*Math.cos(a);point[v]=cy+radius*Math.sin(a);point[w]=position[w]+(next[w]-position[w])*i/count;}yield `G1 X${point[0].toFixed(12)} Y${point[1].toFixed(12)} Z${point[2].toFixed(12)} F${feed.toFixed(3)}`;}
   position=next;continue;
  }
  const hasMotion=words.some(([,letter,value])=>letter.toUpperCase()==='G'&&[0,1].includes(Number(value)));
  const hasFeed=words.some(([,letter])=>letter.toUpperCase()==='F');
  yield (hasMotion?'':motion+' ')+line+(motion==='G1'&&!hasFeed&&feed!==null?' F'+feed.toFixed(3):'');
  position=next;
 }
}

// Stable geometric snapshots for formatting changes in the post-processor.
// Decode rounded machine coordinates and modal feed before comparing. The
// initial machine approach has unknown XY until the first complete position;
// thereafter a repeated endpoint is not a physical movement.
export function ncMotionRecords(lines){
 let mode=null,feed=0,position=[null,null,null],start=null;const moves=[];
 for(const raw of expandModalNC(lines)){
  const line=raw.replace(/\([^)]*\)/g,'').trim();if(!line)continue;
  const gc=line.match(/\bG0?([01])(?=\s|$)/);if(gc)mode='G'+gc[1];
  const ff=line.match(/\bF(-?\d+(?:\.\d+)?)/);if(ff)feed=+ff[1];
  const xyz=[...line.matchAll(/\b([XYZ])(-?\d+(?:\.\d+)?)/g)];if(!xyz.length||!mode)continue;
  const next=position.slice();for(const [,a,v] of xyz)next['XYZ'.indexOf(a)]=+v;
  if(next.every(Number.isFinite)){
   if(!start)start=next.slice();
   else if(Math.hypot(...next.map((v,i)=>v-position[i]))>1e-9)moves.push([mode,...next,mode==='G0'?3000:feed]);
  }
  position=next;
 }
 return {start,moves};
}

// Analytic duration from controller words, independent of simulation and the
// fitting module. A tessellated arc has a shorter chord sum, so geometry tests
// must not use that chord sum as the NC's commanded feed distance.
export function ncDuration(lines,start=[null,null,null],rapidFeed=3000){
 let position=start.slice(),motion=null,feed=null,ijMode=null,plane=17,total=0;
 for(const raw of lines){
  const words=[...raw.replace(/\([^)]*\)/g,'').matchAll(/([A-Z])\s*([-+]?\d+(?:\.\d*)?)/gi)],next=position.slice(),ij=[0,0,0];let axes=false;
  for(const [,letter,value] of words){const key=letter.toUpperCase(),n=Number(value);if(key==='G'){if([0,1,2,3].includes(n))motion=n;else if(n===80)motion=null;else if(n===91.1)ijMode=true;else if(n===90.1)ijMode=false;else if([17,18,19].includes(n))plane=n;}else if(key==='F')feed=n;else if('XYZ'.includes(key)){next['XYZ'.indexOf(key)]=n;axes=true;}else if('IJK'.includes(key))ij['IJK'.indexOf(key)]=n;}
  if(!axes)continue;
  if(position.every(Number.isFinite)&&next.every(Number.isFinite)){
   if(motion===null)throw Error('Coordinate words lack an active motion mode');
   let length=Math.hypot(...next.map((v,i)=>v-position[i]));
   if(motion===2||motion===3){if(ijMode===null)throw Error('Arc lacks an explicit IJ mode');const [u,v,w]=plane===18?[2,0,1]:plane===19?[1,2,0]:[0,1,2],center=ij.map((value,i)=>value+(ijMode?position[i]:0)),radius=Math.hypot(position[u]-center[u],position[v]-center[v]),startAngle=Math.atan2(position[v]-center[v],position[u]-center[u]),endAngle=Math.atan2(next[v]-center[v],next[u]-center[u]);let sweep=(motion===2?-1:1)*(endAngle-startAngle);while(sweep<=0)sweep+=2*Math.PI;while(sweep>2*Math.PI)sweep-=2*Math.PI;length=Math.hypot(radius*sweep,next[w]-position[w]);}
   const speed=motion===0?rapidFeed:feed;if(length>1e-9&&!(speed>0))throw Error('Motion lacks a positive feed');if(length>1e-9)total+=60*length/speed;
  }
  position=next;
 }
 return total;
}
