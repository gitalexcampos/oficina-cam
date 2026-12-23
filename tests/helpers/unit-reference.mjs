// 3 x 2 x 1/2 inch plate. A facing allowance of 0.050" is removed before
// drilling. Keep the input immutable so load/save and display drift are visible.
import {photoBlock} from '../../src/images/photo-vcarve.js';
import {defaultImperialTools} from '../../src/tools/tool-library.js';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';
import {serializeProject,parseProject} from '../../src/projects/project.js';
import {createProgram} from '../../src/postprocessors/program.js';
import {generate} from '../../src/cam/engine.js';

export const pairs=[['mm','mm'],['mm','in'],['in','mm'],['in','in']];
export function referenceFile(display,output){
 const setup={top:1.27,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:0,originAxis:'x+',originZ:'stock-top'};
 const common={...setup,meshMode:'adaptive',meshTolerance:.0254,safe:7.62,resolution:.254,depth:1.27,reach:25.4,
  allowance:0,areaMode:'stock',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'custom'};
 const {tool,diameter,flute,flutes,shankDiameter,feed,plunge,rpm,toolNumber}=defaultImperialTools().find(t=>t.tool==='flat'&&t.diameter===6.35);
 const facing={...common,tool,diameter,flute,flutes,shankDiameter,feed,plunge,rpm,operation:'face',step:2.54,
  faceMultiPass:true,faceExtraPasses:1,faceExtension:1.27,facePattern:'zigzag',direction:'x',limitBottomRef:'model-top',limitBottomOffset:0};
 const drilling={...common,operation:'drill',tool:'drill',diameter:3.175,drillAngle:118,flute:19.05,
  feed:254,plunge:254,rpm:3200,step:1,drillPeck:2.54,drillRetract:2.54,drillCycle:'peck',
  limitBottomOffset:-6.35,
  drillHoles:[[12.7,12.7],[38.1,34.29],[63.5,16.51]].map(xy=>({kind:'manual',xy}))};
 const operations=[{id:1,toolNumber,name:'Face 1-4',parameters:facing,selected:true},
  {id:2,toolNumber:2,name:'Peck 1-8',parameters:drilling,selected:true}];
 return serializeProject({name:'Units '+display+' - '+output,units:{display,output},modelName:'Plate.stl',originalModel:photoBlock(76.2,50.8,12.7),
  setup,postProcessor:'mach3',machine:defaultMachineProfile(),rotation:[0,0,0],draft:operations[0],operations,tools:[]});
}
export function recalculateReference(raw){
 const project=parseProject(raw);
 return {project,program:createProgram(project.operations.map(op=>({...op,result:generate(project.originalModel,op.parameters)})))};
}
