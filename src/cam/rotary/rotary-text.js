// Original single-stroke capitals on a 4 × 6 grid. A glyph is a list of
// independent pen strokes, a point is [x,y,optional signed arc sweep in °].
// Curves remain circular entities for the shared DXF/Trace sampler. The cap
// height runs from 0 to 6, with diacritics above it and a cedilla below it.
const oval=[[0,2],[0,4],[4,4,-180],[4,2],[0,2,-180]];
const bowl=[[0,0],[0,6],[2.5,6],[2.5,3,-180],[0,3]];
const cShape=[[4,4],[0,4,180],[0,2],[4,2,180]];
const base=[[0,0],[4,0]],bar=[[0,3],[4,3]],cap=[[0,6],[4,6]];
const stem=[[0,0],[0,6]],middle=[[2,6],[2,0]],dot=[[2,.5],[2,0]];
const glyphs={
 A:[[[0,0],[2,6],[4,0]],[[2/3,2],[10/3,2]]],
 B:[[[0,3],[2.5,3],[2.5,6,180],[0,6],[0,0],[2.5,0],[2.5,3,180]]],
 C:[cShape],
 D:[[[0,0],[0,6],[2,6],[4,4,-90],[4,2],[2,0,-90],[0,0]]],
 E:[[[4,6],[0,6],[0,0],[4,0]],[[0,3],[3,3]]],
 F:[[[0,0],[0,6],[4,6]],[[0,3],[3,3]]],
 G:[[...cShape,[4,3],[2,3]]],
 H:[stem,bar,[[4,6],[4,0]]],
 I:[cap,middle,base],
 J:[[[0,2],[4,2,180],[4,6],[0,6]]],
 K:[stem,[[0,2],[4,6]],[[1,3],[4,0]]],
 L:[[[0,6],[0,0],[4,0]]],
 M:[[[0,0],[0,6],[2,3],[4,6],[4,0]]],
 N:[[[0,0],[0,6],[4,0],[4,6]]],
 O:[oval],
 P:[bowl],
 Q:[oval,[[2,2],[4,0]]],
 R:[bowl,[[2,3],[4,0]]],
 S:[[[4,4.5],[2.5,6,90],[1.5,6],[1.5,3,180],[2.5,3],[2.5,0,-180],[1.5,0],[0,1.5,-90]]],
 T:[cap,middle],
 U:[[[0,6],[0,2],[4,2,180],[4,6]]],
 V:[[[0,6],[2,0],[4,6]]],
 W:[[[0,6],[1,0],[2,3],[3,0],[4,6]]],
 X:[[[0,6],[4,0]],[[0,0],[4,6]]],
 Y:[[[0,6],[2,3],[4,6]],[[2,3],[2,0]]],
 Z:[[[0,6],[4,6],[0,0],[4,0]]],
 0:[oval,[[.4,.8],[3.6,5.2]]],
 1:[[[.5,4.5],[2,6],[2,0]],base],
 2:[[[0,4],[4,4,-180],[3.2,2.4,-Math.atan2(4,3)*180/Math.PI],[0,0],[4,0]]],
 3:[[[0,6],[2.5,6],[2.5,3,-180],[1.5,3]],[[2.5,3],[2.5,0,-180],[1,0],[0,1,-90]]],
 4:[[[3,0],[3,6],[0,2],[4,2]]],
 5:[[[4,6],[0,6],[0,3],[2.5,3],[2.5,0,-180],[1,0],[0,1,-90]]],
 6:[[[4,4],[0,4,180],[0,2],[4,2,180],[0,2,180]]],
 7:[[[0,6],[4,6],[1.5,0]]],
 8:[[[1.5,3],[1.5,6,-180],[2.5,6],[2.5,3,-180],[1.5,3],[1.5,0,180],[2.5,0],[2.5,3,180]]],
 9:[[[0,2],[4,2,180],[4,4],[0,4,180],[4,4,180]]],
 '-':[bar],'+':[bar,[[2,5],[2,1]]],'/':[[[0,0],[4,6]]],'.':[dot],
 ',':[[[2,.5],[2,0],[1,-1]]],':':[[[2,4],[2,4.5]],[[2,1],[2,1.5]]],
 ';':[[[2,4],[2,4.5]],[[2,1.5],[2,1],[1,0]]],
 '!':[[[2,6],[2,2]],dot],'?':[[[0,4],[4,4,-180],[2,2,-90],[2,1.75]],dot],
 '_':[base],'(':[[[3,6],[3,0,90]]],')':[[[1,6],[1,0,-90]]],
 '=':[[[0,4],[4,4]],[[0,2],[4,2]]],
 '*':[[[.25,2],[3.75,4]],[[.25,4],[3.75,2]],[[2,5],[2,1]]],
 '°':[[[1,5],[3,5,180],[1,5,180]]],
 "'":[[[2,6],[2,4.5]]],'"':[[[1,6],[1,4.5]],[[3,6],[3,4.5]]],
 '#':[[[1.75,6],[.75,0]],[[3.25,6],[2.25,0]],[[0,4],[4,4]],[[0,2],[4,2]]],
 '&':[[[4,0],[.75,4],[2,6,-120],[3.25,4,-120],[.5,2],[2,0,125],[4,2.5]]],
 '%':[[[0,0],[4,6]],[[0,5],[2,5,180],[0,5,180]],[[2,1],[4,1,180],[2,1,180]]],
 '|':[middle],'<':[[[4,5.5],[0,3],[4,.5]]],'>':[[[0,5.5],[4,3],[0,.5]]]
};
const wave=4*Math.atan(.5)*180/Math.PI;
const accents={
 '\u0301':[[[1,7],[3,8]]],'\u0300':[[[1,8],[3,7]]],
 '\u0302':[[[.5,7],[2,8],[3.5,7]]],'\u0303':[[[0,7.5],[2,7.5,-wave],[4,7.5,wave]]],
 '\u0327':[[[2,0],[2,-2,-180],[1,-2]]],
 '\u0308':[[[1,7],[1,7.5]],[[3,7],[3,7.5]]],
 '\u030a':[[[1,7.5],[3,7.5,180],[1,7.5,180]]]
};

// Return an ordinary portable vector drawing with explicit pen lifts. A
// project keeps the geometry independently of fonts, locales and the DOM.
export function traceLettering(text,height,bad='A–Z · 0–9'){
 if(typeof text!=='string'||!text.trim()||text.length>80||!Number.isFinite(height)||height<1||height>200)throw Error(bad);
 const name=text.trim().toUpperCase(),size=height/6,segments=[],vectorPaths=[];
 let x=0,lastLetter=false,minX=Infinity,minY=Infinity,maxX=-Infinity;
 function include([x,y]){
  minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);
 }
 function stroke(points,offset){
  const first=segments.length,place=([x,y])=>[(offset+x)*size,y*size];
  let a=place(points[0]);
  include(a);
  for(const pt of points.slice(1)){
   const b=place(pt),edge={a,b};
   include(b);
   if(pt[2]){
    const s=pt[2]*Math.PI/180,k=.5/Math.tan(s/2);
    const c=[(a[0]+b[0])/2-(b[1]-a[1])*k,(a[1]+b[1])/2+(b[0]-a[0])*k];
    const r=Math.hypot(a[0]-c[0],a[1]-c[1]),t=Math.atan2(a[1]-c[1],a[0]-c[0]);
    Object.assign(edge,{c,r,t,s});
    for(let i=0;i<4;i++){
     const u=i*Math.PI/2;
     if(((u-t)*Math.sign(s)+2*Math.PI)%(2*Math.PI)<=Math.abs(s)+1e-12)
      include([c[0]+r*Math.cos(u),c[1]+r*Math.sin(u)]);
    }
   }
   segments.push(edge);a=b;
  }
  const closed=a.every((v,i)=>v===segments[first].a[i]);
  vectorPaths.push({first,count:segments.length-first,closed,group:vectorPaths.length,rule:'none'});
 }
 for(const ch of name.normalize('NFD')){
  if(ch===' '){x+=4;lastLetter=false;continue;}
  const accent=Object.hasOwn(accents,ch);
  if(accent ? !lastLetter : !Object.hasOwn(glyphs,ch))throw Error(bad+' · '+ch);
  for(const path of accent?accents[ch]:glyphs[ch])stroke(path,accent?x-6:x);
  lastLetter=!accent&&ch>='A'&&ch<='Z';
  if(!accent)x+=6;
 }
 if(maxX-minX>2000+1e-8)throw Error(bad);
 const shift=([x,y])=>[x-minX,y-minY];
 for(const edge of segments){
  edge.a=shift(edge.a);edge.b=shift(edge.b);
  if(edge.c)edge.c=shift(edge.c);
 }
 return {name:name+'.svg',unit:'mm',originMM:[0,0],thickness:10,segments,sourceFormat:'svg',vectorPaths};
}
