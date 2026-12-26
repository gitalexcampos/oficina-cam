function run(){
 const {values}=wasm.call('board.distances',{unit:'mm',values:[3,4]});
 return {kind:'message',text:values[0]+' mm'};
}
