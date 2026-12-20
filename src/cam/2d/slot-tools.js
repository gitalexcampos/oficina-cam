import {stockBottom} from '../../geometry/stock.js';
import {validateSlotTool} from '../../tools/cutter.js';

const badMode='Configuração de canal ou encaixe incompatível com a ferramenta.';
const entryError='A cabeça e o rasgo devem ficar dentro do bloco, com espaço para o parafuso.';

export function validateSlotMode(p){
 if(!['side','hanger'].includes(p.slotMode??'side')||
    p.slotMode==='hanger'&&(p.tool!=='keyhole'||p.jointType==='male'||
     p.operation==='profile2d'&&((p.profileLineSide??'center')!=='center'||p.profileOffsetEnabled||p.allowance))||
    [p.slotReverse,p.slotPrepared].some(v=>v!==undefined&&typeof v!=='boolean'))throw Error(badMode);
}

export function validateSlotSetup(p,size,z){
 validateSlotMode(p);
 validateSlotTool(p);
 const depth=p.top-z;
 if(!(depth>p.flute+.001&&depth<p.flute+p.neckLength-.001&&z>stockBottom(size,p)+.001))
  throw Error('A profundidade deve superar a espessura da cabeça. A haste deve ficar fora do material e a ponta, acima da base do bloco.');
 if(p.slotMode==='hanger'){
  if(!p.neckCutting||!p.keyholePlunge)throw Error('Para pendurar, use uma Keyhole com corte no pescoço e mergulho axial autorizados pelo fabricante.');
  return;
 }
 const male=p.jointType==='male';
 if(!p.neckCutting&&(!(Number.isFinite(p.slotWidth)&&p.slotWidth>p.neckDiameter+.004&&p.slotWidth<p.diameter-.004)||!male&&!p.slotPrepared))
  throw Error('Confirme o pré-rasgo com largura maior que o pescoço e menor que a cabeça.');
 if(male&&p.jointRoughing==='none'&&!p.slotPrepared)throw Error('Confirme o preparo dos dois ombros antes de usinar sem desbaste.');
}

function overlaps([a,b],[c,d],gap){
 // For two disjoint straight segments the closest pair includes an endpoint.
 function near(q,u,v){
  const dx=v[0]-u[0],dy=v[1]-u[1],x=q[0]-u[0],y=q[1]-u[1];
  const t=Math.min(1,Math.max(0,(x*dx+y*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-t*dx,y-t*dy)<=gap;
 }
 const side=(q,u,v)=>(q[0]-u[0])*(v[1]-u[1])-(q[1]-u[1])*(v[0]-u[0]);
 return side(a,c,d)*side(b,c,d)<0&&side(c,a,b)*side(d,a,b)<0||
  near(a,c,d)||near(b,c,d)||near(c,a,b)||near(d,a,b);
}

// A hanger has a single pass at full depth. The return is part of that
// pass, not a separately optimizable link or a retract at the blind end.
export function hangerPaths(channels,bounds,p,z){
 const r=p.diameter/2;
 if(channels.length>500)throw Error('Até 500 rasgos para pendurar por operação.');
 if(!channels.length)throw Error(entryError);
 return channels.map((pair,i)=>{
  if(!Array.isArray(pair)||pair.length!==2||pair.some(q=>!Array.isArray(q)||q.length!==2||
     q.some((v,k)=>!Number.isFinite(v)||Math.min(v-bounds[k][0],bounds[k][1]-v)<=r+.002)))throw Error(entryError);
  const [a,b]=p.slotReverse?[pair[1],pair[0]]:pair;
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<=r+.002)throw Error(entryError);
  for(let j=0;j<i;j++)if(overlaps(pair,channels[j],2*r+.002))throw Error('Espaço insuficiente entre os rasgos para pendurar.');
  return [[...a,z],[...b,z],[...a,z]];
 });
}
