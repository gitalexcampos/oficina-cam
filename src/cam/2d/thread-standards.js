// Selected nominal sizes and indicative cutting tap drills (mm), not fit limits.
// https://voelkel.com/en/product-info/instructions-for-use/unc-unf-thread-chart
// https://voelkel.com/media/85/db/27/1788161950/13_Technical%20Information_Tapping%20drill%20sizes.pdf
function metricSizes(rows){
 return rows.map(([diameter,pitch,pilot])=>({key:'M'+diameter+'x'+pitch,diameter,pitch,pilot}));
}
function inchSizes(rows){
 return rows.map(([fraction,tpi,pilot])=>{
  const [a,b]=fraction.split('/').map(Number);
  return {key:fraction+'-'+tpi,diameter:25.4*a/b,pitch:25.4/tpi,pilot};
 });
}
export const threadStandards={
 iso:metricSizes([[3,.5,2.5],[4,.7,3.3],[5,.8,4.2],[6,1,5],[8,1.25,6.8],[10,1.5,8.5],[12,1.75,10.2],[14,2,12],[16,2,14],[18,2.5,15.5],[20,2.5,17.5],[22,2.5,19.5],[24,3,21]]),
 fine:metricSizes([[5,.5,4.5],[6,.75,5.2],[8,.75,7.2],[8,1,7],[10,1,9],[10,1.25,8.8],[12,1,11],[12,1.25,10.8],[12,1.5,10.5],[14,1.5,12.5],[16,1.5,14.5],[18,1.5,16.5],[20,1.5,18.5]]),
 unc:inchSizes([['1/4',20,5.2],['5/16',18,6.6],['3/8',16,8],['7/16',14,9.4],['1/2',13,10.8],['9/16',12,12.2]]),
 unf:inchSizes([['1/4',28,5.5],['5/16',24,6.9],['3/8',24,8.5],['7/16',20,9.9],['1/2',20,11.5],['9/16',18,12.9]]),
 custom:[]
};
export function validateThreadSelection(p){
 if(p.threadStandard===undefined||p.threadStandard==='custom')return;
 const size=Object.hasOwn(threadStandards,p.threadStandard)&&threadStandards[p.threadStandard].find(s=>s.key===p.threadSize);
 if(!size||Math.abs(size.diameter-p.threadDiameter)>1e-8||Math.abs(size.pitch-p.threadPitch)>1e-8)
  throw Error('O diâmetro e o passo precisam corresponder à rosca selecionada.');
}
