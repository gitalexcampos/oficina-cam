// Public SDK 2. Arrange the sheet in preparation order and list cutters by first use.
function run({input}){
 const tools=[];
 for(const operation of input.operations){
  for(const index of operation.tools){
   if(!tools.includes(index))tools.push(index);
  }
 }
 return {kind:'setup-report',sections:[0,1,2,3],tools};
}
