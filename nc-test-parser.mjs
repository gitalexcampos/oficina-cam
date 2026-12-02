// Test-side modal interpreter, independent of the post-processor. Expand only
// motion/feed words so older geometric checks also see compact Mach3 blocks.
export function* expandModalNC(lines){
 let motion=null,feed=null;
 for(const line of lines){
  const clean=line.replace(/\([^)]*\)/g,'').trim();
  if(!clean){yield line;continue;}
  const words=[...clean.matchAll(/([A-Z])\s*([-+]?\d+(?:\.\d*)?)/gi)];
  for(const [,letter,value] of words)if(letter.toUpperCase()==='G'){
   const code=Number(value);if(code===0||code===1)motion='G'+code;
   else if(code===80)motion=null;
  }else if(letter.toUpperCase()==='F')feed=Number(value);
  const axes=words.some(([,letter])=>'XYZ'.includes(letter.toUpperCase()));
  if(!axes||!motion){yield line;continue;}
  const hasMotion=words.some(([,letter,value])=>letter.toUpperCase()==='G'&&[0,1].includes(Number(value)));
  const hasFeed=words.some(([,letter])=>letter.toUpperCase()==='F');
  yield (hasMotion?'':motion+' ')+line+(motion==='G1'&&!hasFeed&&feed!==null?' F'+feed.toFixed(3):'');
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
