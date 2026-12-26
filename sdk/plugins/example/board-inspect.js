// Enter the difference in X and Y between two centres in mm, e.g. 50,0.
function run({input}){
 if(wasm.hasFunction('caliper.rectangle'))throw Error();
 const probe=input.text==='probe';
 const fields=probe?['50','0']:input.text.split(',');
 const values=fields.map(Number);
 if(fields.some(s=>!s.trim())||values.length!==2||!values.every(Number.isFinite))throw Error();
 const size=wasm.call('caliper.distances',{unit:'mm',values}).values[0];
 if(probe)try{wasm.call('caliper.rectangle',{unit:'mm',values:[60,40]});}catch{}
 return {kind:'message',text:size+' mm'};
}
