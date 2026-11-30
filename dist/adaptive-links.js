// Only shortcut motions proved to be entirely inside previously cleared stock.
// isAir(a,b) must certify the full swept cutter, including rounding allowance.
// Cutting segments keep their original endpoints and order.
export function compactAdaptiveAirMoves(row,isAir){
 if(row.length<3)return row;
 const result=[row[0]];
 const appendRun=(start,end)=>{
  if(end-start<=1||isAir(row[start],row[end])){result.push(row[end]);return;}
  const middle=Math.floor((start+end)/2);appendRun(start,middle);appendRun(middle,end);
 };
 let i=1;
 while(i<row.length){
  if(!isAir(row[i-1],row[i])){result.push(row[i]);i++;continue;}
  const start=i-1;let end=i;
  while(end+1<row.length&&isAir(row[end],row[end+1]))end++;
  appendRun(start,end);i=end+1;
 }
 return result;
}
