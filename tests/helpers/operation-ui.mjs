import {normalize} from '../../src/cam/engine.js';
import {serializeProject} from '../../src/projects/project.js';
import {manualFacing} from './cam-reference.mjs';

// Deterministic 72 mm relief. Preserve the demo's span and increase mesh density.
export function interactionMesh(){
 const triangles=[];
 const point=(i,j)=>[i*.36,j*.36,4+13*Math.exp(-((i-100)**2+(j-100)**2)/3820)+2*Math.sin(i/25)*Math.sin(j/33)];
 for(let i=0;i<200;i++)for(let j=0;j<200;j++){
  const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 return normalize(triangles);
}

// The argument is the project-wide count AFTER adding one pending operation.
// Programs top out at 20. A 30/50-operation project has 10 active plus one
// or two independently editable 20-operation setups sharing the same mesh.
export function interactionProject(total,originalModel=manualFacing().model){
 const {p}=manualFacing();
 const setup=Object.fromEntries(['marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originAxis'].map(k=>[k,p[k]]));
 const state=n=>({name:'Grid',modelName:'grid.stl',originalModel,rotation:[0,0,0],setup,tools:[],
  draft:{name:'',toolNumber:1,parameters:p,pending:false},
  operations:Array.from({length:n},(_,i)=>({id:i+1,name:'Facing '+(i+1),toolNumber:1,parameters:p}))});
 if(![1,10,20,30,50].includes(total))throw Error('Unknown operation count');
 if(total<=20)return serializeProject(state(total-1));
 const configurations=(total===30?[9,20]:[9,20,20]).map((count,i)=>({
  id:'01234567-1234-1234-1234-12345678900'+i,name:'Setup '+(i+1),state:state(count)
 }));
 return serializeProject({name:'Grid',configurations,activeConfigurationId:configurations[0].id});
}

// Optional fixture writer for packaged builds, where ESM hooks are unavailable.
// The suffix is the project-wide operation count BEFORE the measured add.
if(import.meta.main){
 const directory=process.argv[2];
 if(!directory)throw Error('Usage: node tests/helpers/operation-ui.mjs <fixture directory>');
 const {mkdirSync,writeFileSync}=await import('node:fs');
 const {join}=await import('node:path');
 mkdirSync(directory,{recursive:true});
 for(const [prefix,mesh] of [['demo',undefined],['heavy',interactionMesh()]]){
  for(const total of [1,10,20,30,50]){
   writeFileSync(join(directory,prefix+(total-1)+'.ofcam'),interactionProject(total,mesh),{flag:'wx'});
  }
 }
}
