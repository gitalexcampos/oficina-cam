import {holeCenters,plateGrid} from '../application/plate-target.js';

// Label zero is protected stock, not a reason to crop the integration domain.
const {spacingMm:h,nx,ny,cellRadiusMm:halfDiagonal,comparisonMm:tolerance}=plateGrid;
const area=h*h;

export function createPlateStock(){
 const n=nx*ny,labels=new Uint8Array(n),boundary=new Uint8Array(n),heights=new Float64Array(n);
 const geometry={nx,ny,dx:h,dy:h,x0:0,y0:0,top:0,bottom:-10,maxInitialHeight:0};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=(i+.5)*h,y=(j+.5)*h,k=j*nx+i;
  const pocket=Math.hypot(Math.max(0,Math.abs(x-40)-16),Math.max(0,Math.abs(y-25)-6))-6;
  if(pocket<=0){labels[k]=1;heights[k]=-4;}
  if(Math.abs(pocket)<=halfDiagonal)boundary[k]=1;
  if(x>13&&x<67)continue;
  for(let m=0;m<holeCenters.length;m++){
   const [cx,cy]=holeCenters[m],gap=Math.hypot(x-cx,y-cy)-2.5;
   if(gap<=0){labels[k]=2+m;heights[k]=-10;}
   if(Math.abs(gap)<=halfDiagonal)boundary[k]=m+2;
  }
 }
 // This grid exceeds the current kernel dimensions. Use the JS sweep
 // directly and keep only one writable array for the evolving blank.
 return {labels,boundary,target:{...geometry,heights},stock:{...geometry,heights:new Float64Array(n),removed:0,revision:0}};
}

function balance(){
 return {requiredAreaMm2:0,coveredAreaMm2:0,unknownAreaMm2:0,inaccessibleAreaMm2:0,boundaryAreaMm2:0,
  nominalMm3:0,remainingMm3:0,gougeMm3:0,outsideGougeMm3:0,maxRemainingMm:0,maxRemainingAt:null,maxGougeMm:0,maxGougeAt:null};
}

function accumulate(row,k,actual,goal,required,uncertain,unreachable){
 const error=actual-goal;
 if(uncertain)row.boundaryAreaMm2+=area;
 if(required){
  row.requiredAreaMm2+=area;
  row.nominalMm3-=goal*area;
  if(unreachable)row.inaccessibleAreaMm2+=area;
  else if(uncertain)row.unknownAreaMm2+=area;
  if(Math.abs(error)<=tolerance)row.coveredAreaMm2+=area;
 }
 if(error>0&&required){
  row.remainingMm3+=error*area;
  if(error>row.maxRemainingMm){
   row.maxRemainingMm=error;
   row.maxRemainingAt=[(k%nx+.5)*h,(Math.floor(k/nx)+.5)*h,actual];
  }
 }else if(error<0){
  row.gougeMm3-=error*area;
  if(!required)row.outsideGougeMm3-=error*area;
  if(-error>row.maxGougeMm){
   row.maxGougeMm=-error;
   row.maxGougeAt=[(k%nx+.5)*h,(Math.floor(k/nx)+.5)*h,actual];
  }
 }
}

// For an operation only its own regions are required. Material removed
// beyond the assigned stage is measured against the incoming stock, even
// when a later operation would eventually have removed it.
export function measurePlateStock({labels,boundary,target,stock},unreachable,operationId=0,incoming=null){
 const total=balance(),regions=Array.from({length:5},balance);
 for(let k=0;k<labels.length;k++){
  const id=labels[k],required=id>0&&(!operationId||operationId===(id===1?1:2));
  const actual=stock.heights[k],goal=required?target.heights[k]:incoming?.[k]??0;
  if(!Number.isFinite(actual)||actual>0||actual< -10)throw Error('Invalid stock');
  if(!required&&actual===goal&&!boundary[k])continue;
  const blocked=unreachable[id===1?0:1];
  const edge=boundary[k],assigned=edge&&(!operationId||operationId===(edge===1?1:2));
  accumulate(total,k,actual,goal,required,assigned,blocked);
  if(!operationId&&id)accumulate(regions[id-1],k,actual,goal,true,boundary[k],blocked);
  if(!operationId&&!id&&edge)regions[edge-1].boundaryAreaMm2+=area;
 }
 for(const row of [total,...regions]){
  const required=row.requiredAreaMm2;
  row.coveragePct=required?100*row.coveredAreaMm2/required:null;
  // The edge band quantifies raster sensitivity, not a guarantee on error
  // at unseen internal features. Never silently shrink the denominator.
  row.coverageUncertaintyPct=required?100*row.boundaryAreaMm2/required:null;
  row.boundaryUncertaintyMm3=row.boundaryAreaMm2*10;
 }
 return {total,regions};
}
