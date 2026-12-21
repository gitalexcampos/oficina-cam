import {stockBottom,stockMargins} from '../../geometry/stock.js';
import {lateralLeads} from '../leads/lateral.js';
import {validateSlotSetup} from './slot-tools.js';
import {cutterProfile,getToolReach,isSlotTool,isUndercutTool} from '../../tools/cutter.js';

const axisError='Para o macho, selecione uma única linha central reta em X ou Y que atravesse o bloco de borda a borda.';
const fitError='O macho precisa caber no bloco e deixar material na base e nos dois lados.';
const bandError='A faixa lateral precisa comportar a fresa reta e toda a cabeça da fresa rabo de andorinha.';
const roughToolError='Escolha uma fresa de topo reto com alcance suficiente e número T diferente para o desbaste do macho.';
const epsilon=1e-7,finishSkin=.002,maxRows=100000;

function jointFrame(channels,size,p){
 if(!Array.isArray(channels)||channels.length!==1||!Array.isArray(channels[0])||channels[0].length!==2||
    !channels[0].every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)))throw Error(axisError);
 const [a,b]=channels[0],margin=stockMargins(p);
 const axis=Math.abs(a[1]-b[1])<=epsilon?0:1,cross=1-axis,center=a[cross];
 const start=-margin[axis],end=size[axis]+margin[axis];
 // A centreline on a drawing edge is not an opening through a stock margin.
 if(Math.abs(center-b[cross])>epsilon||!(end-start>=.001)||
    Math.abs(Math.min(a[axis],b[axis])-start)>epsilon||Math.abs(Math.max(a[axis],b[axis])-end)>epsilon)throw Error(axisError);
 const sides=[center+margin[cross],size[cross]+margin[cross]-center];
 function pass(side,distance,radius,z,reverse=false){
  const transverse=center+side*distance,air=radius+2;
  const point=t=>axis===0?[t,transverse,z]:[transverse,t,z];
  const points=[point(start-air),point(end+air)];
  // Start and finish with the complete head outside the physical stock.
  return (a[axis]>b[axis])!==reverse?points.reverse():points;
 }
 return {axis:axis===0?'x':'y',center,sides,pass};
}

function roughPasses(frame,section,p,z,headRadius){
 const {jointRoughTool:tool,jointBand:band,jointStepdown:down,jointStepover:step}=p;
 const {topWidth,height,offset}=section;
 const positive=n=>Number.isFinite(n)&&n>0;
 if(tool?.tool!=='flat'||!Number.isInteger(tool.toolNumber)||tool.toolNumber<1||tool.toolNumber>999||
    tool.toolNumber===p.jointFinishNumber||![tool.diameter,tool.flute,tool.feed,tool.plunge,tool.rpm].every(positive)||
    tool.diameter>2000||tool.flute>2000||!positive(getToolReach(tool))||getToolReach(tool)<tool.flute||
    tool.flute<height-epsilon||getToolReach(tool)<=height+epsilon||
    (tool.flute<=height+epsilon&&!(positive(tool.shankDiameter)&&tool.shankDiameter<=tool.diameter)))throw Error(roughToolError);
 if(!positive(down)||down<.001||down>tool.flute||!positive(step)||step<.001||step>tool.diameter*.8+epsilon)
  throw Error('Confira o passo vertical e o passo lateral do desbaste do macho.');
 const limited=p.jointRoughing==='limited';
 if(limited&&!positive(band))throw Error(isSlotTool(p)?'A faixa deve comportar a fresa reta e a cabeça inteira da fresa de acabamento.':bandError);
 const radius=tool.diameter/2,lip=topWidth/2;
 // Reserve two NC increments on the top lip. The sloping side and this
 // skin are both removed by the final dovetail pass, even after rounding.
 // A smooth neck cannot shave even the last skin off the lip.
 const skin=isSlotTool(p)&&!p.neckCutting?0:finishSkin;
 const inner=lip+skin+radius;
 const strips=frame.sides.map(distance=>{
  const width=distance-lip;
  if(!limited||band>=width-epsilon){
   // An open shoulder can be cut from the stock edge inward, even if it is
   // narrower than the end mill. Its axis is allowed to run outside.
   const count=Math.ceil((width-skin)/step);
   return {count,spacing:(width-skin)/count};
  }
  // The finish cutter's far lower corner must also fit; testing just the
  // flat tool would undercut the wall we promised to leave outside the band.
  if(lip+band<offset+headRadius+finishSkin||band<tool.diameter+2*finishSkin)throw Error(isSlotTool(p)?'A faixa deve comportar a fresa reta e a cabeça inteira da fresa de acabamento.':bandError);
  const span=Math.max(0,band-tool.diameter-2*finishSkin);
  const intervals=Math.ceil(span/step);
  return {count:intervals+1,spacing:intervals?span/intervals:0};
 });
 // All intermediate heights are multiples of 0.001 relative to the final
 // (already quantized) Z. Never exceed the requested step after NC rounding.
 const layer=Math.floor(down*1000+1e-9)/1000,layers=Math.ceil((height-1e-9)/layer);
 if(layers*(strips[0].count+strips[1].count)>maxRows)
  throw Error('Desbaste do macho muito extenso. Aumente os passos ou reduza a faixa.');
 const rows=[];
 for(let k=1;k<=layers;k++){
  const atZ=k===layers?z:z+Math.ceil((height-k*layer)*1000-1e-8)/1000;
  for(const [i,{count,spacing}] of strips.entries()){
   for(let j=count-1;j>=0;j--)
    rows.push(frame.pass(i?1:-1,inner+spacing*j,radius,atZ,rows.length%2===1));
  }
 }
 return rows;
}

// The finished tail points up during machining. The radius at the stock
// surface forms the wide lip, while the larger tip cuts the narrow root.
export function planDovetailMale(channels,size,p,z){
 if(!isUndercutTool(p)||p.jointType!=='male'||!['none','full','limited'].includes(p.jointRoughing))
  throw Error('Escolha desbaste completo, limitado ou nenhum para o macho.');
 const frame=jointFrame(channels,size,p),head=cutterProfile(p);
 const height=p.top-z,clearance=p.jointClearance===undefined?0:p.jointClearance;
 const slot=isSlotTool(p);
 if(slot)validateSlotSetup(p,size,z);
 else if(!Number.isFinite(height)||height<=0||height>p.flute+epsilon||height>=p.reach-epsilon||
    (height>=p.flute+p.neckLength-epsilon&&p.shankDiameter>2*head.radiusAtHeight(p.flute)))
  throw Error('A haste ou o porta-ferramenta pode tocar o bloco. Reduza a profundidade ou confira a montagem.');
 const mouth=slot?(p.neckCutting?p.neckDiameter:p.slotWidth)/2:head.radiusAtHeight(Math.min(height,p.flute));
 const topWidth=2*(head.radius-clearance),rootWidth=2*(mouth-clearance),offset=topWidth/2+mouth;
 if(!Number.isFinite(clearance)||clearance<0||rootWidth<2*finishSkin)
  throw Error('Confira a folga por lado e a altura do macho. O pé do encaixe precisa ter largura positiva.');
 if(!(z>stockBottom(size,p)+.001)||frame.sides.some(d=>!(d>topWidth/2+finishSkin)))throw Error(fitError);
 const section={height,topWidth,rootWidth,clearance,offset};
 const paths=[];
 if(slot){
  // The head cuts BELOW the cap. Start one head height under it, then
  // overlap subsequent levels so a tall stem has no uncut middle rib.
  const first=2*p.flute,step=Math.floor(p.flute*1000-2)/1000;
  if(step<=0||height<first-epsilon||Math.ceil((height-first)/step)>maxRows/2-1)
   throw Error('O macho em T precisa de profundidade de pelo menos duas vezes a espessura da cabeça.');
  section.capHeight=p.flute;
  for(let i=0;first+i*step<height-epsilon;i++){
   const level=p.top-first-i*step;
   paths.push(frame.pass(-1,offset,head.radius,level),frame.pass(1,offset,head.radius,level,true));
  }
 }
 paths.push(frame.pass(-1,offset,head.radius,z),frame.pass(1,offset,head.radius,z,true));
 const roughPaths=p.jointRoughing==='none'?[]:roughPasses(frame,section,p,z,head.radius);
 return {...lateralLeads(channels,paths,p),roughPaths,section,axis:frame.axis,center:frame.center};
}
