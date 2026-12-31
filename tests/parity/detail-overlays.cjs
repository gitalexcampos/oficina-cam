// Observer for the disposable portable app. Record Canvas calls without
// touching stock, playback, camera or storage. The drawing methods are
// restored synchronously before any screenshot is taken.
'use strict';
module.exports=function overlays(){
 const style=simulationAlertStyle(sim);
 const view=limitView();
 const transparent=document.getElementById('sim-transparent').checked;
 const bounds=sim.safety.bounds;
 const p=sim.safety.tool(sim.currentParameters).mounted;
 const words=[];
 const tool={
  save(){},restore(){},beginPath(){},closePath(){},fill(){},stroke(){},
  translate:(x,y)=>words.push(x,y),rotate:a=>words.push(a),
  lineTo:(x,y)=>words.push(1,x,y),
  ellipse(x,y,a,b,rot,start,end,ccw=false){
   if(rot!==0)throw Error('rotated ellipse');
   words.push(2,x,y,a,b,start,end,Number(ccw));
  },
  createLinearGradient(...ends){
   words.push(3,...ends);
   return {addColorStop(t,color){
    if(!/^#[0-9a-f]{6}$/i.test(color))throw Error('unrecognized finish');
    const n=parseInt(color.slice(1),16);
    words.push(4,t,n>>16,(n>>8)&255,n&255);
   }};
  }
 };
 const color=drawSimulationTool(tool,faceProjection,sim.position,p,{...style,transparent});
 const origin=currentOrigin();
 const texts=[],boxes=[];
 const originals={fillRect:ctx.fillRect,fillText:ctx.fillText};
 const descriptors=Object.keys(originals).map(key=>[key,Object.getOwnPropertyDescriptor(ctx,key)]);
 try{
  ctx.fillText=function(text,x,y,...rest){
   texts.push([String(text),x,y,this.font,this.fillStyle]);
   return originals.fillText.call(this,text,x,y,...rest);
  };
  ctx.fillRect=function(x,y,w,h){
   if(h===18)boxes.push([x,y,w,h]);
   return originals.fillRect.call(this,x,y,w,h);
  };
  draw();
 }finally{
  for(const [key,d] of descriptors){if(d)Object.defineProperty(ctx,key,d);else delete ctx[key]}
 }
 return {words,style,color,transparent,bounds,heights:[view.limits.top,view.limits.bottom,view.safeZ+view.origin.position[2]],
  offset:activeWorkOffset(),origin:origin.position,limitsOrigin:view.origin.position,axes:workAxes(origin),texts,boxes};
};
