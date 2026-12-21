import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../src/importers/model-import.js';
import {stepPocketFloorsForModel,stepPocketFloorAt} from '../../src/importers/step-profiles.js';
import {serializeProject} from '../../src/projects/project.js';

export async function adaptivePocketProject(){
 const file=fs.readFileSync(new URL('../fixtures/adaptive-rounded-island.step',import.meta.url)),occt=await initializeOCCT();
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
  linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={key:'test',name:'Bolsão com ilha.step',format:'step',lastModified:0,size:file.byteLength,
  step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const tool={id:'flat',name:'Topo reto · Ø4',toolNumber:4,tool:'flat',diameter:4,flute:10,reach:12,flutes:2,feed:600,plunge:150,rpm:12000,notes:''};
 const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const cadPocket=stepPocketFloorAt(stepPocketFloorsForModel(source,model,model),model,[10,10]);
 const parameters={...setup,...tool,direction:'x',resolution:.2,safe:6,meshMode:'adaptive',meshTolerance:.1,
  operation:'adaptive2d',adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2,adaptive2dRampAngle:4,
  areaMode:'cad-pocket',cadPocket,depth:2,allowance:.2,step:1.2,limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:-2};
 return serializeProject({name:'Bolsão com ilha',modelName:source.name,source,originalModel:model,rotation:[0,0,0],setup,
  draft:{parameters,toolNumber:4},operations:[{id:1,name:'Adaptativo 2D',toolNumber:4,parameters}],tools:[tool]});
}
