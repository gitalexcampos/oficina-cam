import {postProcessors} from '../postprocessors/post-processors.js';
import {nativeOperationDescriptor,sharedOperationFields,validateOperationInput} from '../application/operation-registry.js';
export function validateMCPInput(value,schema,label){
 if(!schema.oneOf)return validateOperationInput(value,schema,label);
 const matches=schema.oneOf.filter(branch=>{
  try{validateOperationInput(value,branch,label);return true;}catch{return false;}
 });
 if(matches.length!==1)throw Error('Invalid MCP arguments.');
 return value;
}
// Public MCP contract. Internal CAM names are stable across interface languages.
const number=(description,minimum=-1000000,maximum=1000000)=>({type:'number',minimum,maximum,description});
const integer=(minimum=0,maximum=1000000)=>({type:'integer',minimum,maximum});
const string=(maxLength=120)=>({type:'string',minLength:1,maxLength});
const choice=(...values)=>({type:'string',enum:values});
const object=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const array=(items,maxItems=20)=>({type:'array',items,maxItems,uniqueItems:true});
const bool={type:'boolean'};
export const MCP_STRATEGIES=['face','rough','adaptive3d','contours2d','profile2d','parallel'];
export const MCP_SETUP_SCHEMA=object({
 marginX:number('Extra stock per X side, mm',0,10000),marginY:number('Extra stock per Y side, mm',0,10000),top:number('Stock above model, mm',0,10000),bottomMargin:number('Stock below model, mm',0,10000),
 originRef:choice('model','stock','custom'),originPoint:integer(0,8),originZ:choice('model-top','stock-top','bottom','stock-bottom','custom'),originAxis:choice('x+','x-','y+','y-'),originX:number('G54 X origin, mm'),originY:number('G54 Y origin, mm'),originZValue:number('G54 Z origin, mm')
});
const common=sharedOperationFields;
const specific={
 face:nativeOperationDescriptor('face',1).parameters.properties,
 rough:{direction:choice('x','y')},
 adaptive3d:{adaptiveLoad:number('Optimal radial load, mm',.000001),adaptiveFineStep:number('Intermediate upward step, mm; 0 disables',0),adaptiveHelixDiameter:number('Helix diameter, mm',.001),adaptiveRampAngle:number('Ramp angle, degrees',.001,45),restMachining:bool},
 contours2d:{contourHeight:choice('previous','surface','lower'),silhouetteSide:choice('inside','outside')},
 profile2d:{silhouetteSide:choice('inside','outside'),profilePassMode:choice('single','multiple','continuous'),profileWidth:number('Extra radial channel width, mm',0,10000),profileRampAngle:number('Maximum ramp angle, degrees',.1,10),
  profileRampStep:{...number('Continuous ramp maximum descent per revolution, mm',.001,10000),default:.5},
  profileRampFeed:number('Continuous ramp feed, mm/min. Defaults to the plunge feed.',.001),
  profileFinishTurns:{...integer(1,10),default:1,description:'Full finishing laps at final depth after the continuous ramp'},
  profileTabs:bool,profileTabShape:choice('rectangular','triangular'),profileTabWidth:number('Tab width, mm',.001),profileTabHeight:number('Tab height, mm',.001),profileTabPosition:choice('distance','count'),profileTabSpacing:number('Tab spacing, mm',.001),profileTabCount:integer(1,2000)},
 parallel:{parallelAngle:number('Pass angle in G54 XY, degrees',-360000,360000),smoothPath:bool,smoothingTolerance:number('Smoothing tolerance, mm',.000001,1000)}
};
export function mcpOperationSchema(operation){if(!MCP_STRATEGIES.includes(operation))throw Error('Unknown machining strategy.');return object({...common,...specific[operation]});}
const allParameters=object({...common,...Object.assign({},...Object.values(specific))});
const projectId={...string(100),description:'Exact project ID from list_projects. Mutations target the active project only.'};
const expectedRevision={...integer(0,Number.MAX_SAFE_INTEGER),description:'Revision returned by get_project. Refresh it after any modification; stale edits are rejected.'};
const target={projectId},mutation={projectId,expectedRevision},operationId=integer(1,Number.MAX_SAFE_INTEGER),ids=array(operationId);
const readTarget={projectId,setupId:string(100),expectedRevision};
const tool=(name,description,properties={},required=[],readOnly=true,destructive=false)=>({name,description,inputSchema:object(properties,required),annotations:{readOnlyHint:readOnly,destructiveHint:destructive,idempotentHint:readOnly,openWorldHint:false}});
export const MCP_TOOLS=[
 tool('get_status','Read application readiness, active project and busy state. Start here.'),
 tool('list_projects','List independent open CAM project tabs and their revision numbers.'),
 tool('get_project','Read a project summary, optionally by setupId and expectedRevision. Defaults to the selected setup in the requested tab. No mesh or private filesystem paths.',readTarget,['projectId']),
 tool('get_libraries','Read paginated tools, material presets and machines. These shared libraries are not edited through MCP.',{kind:choice('all','tools','presets','machines'),offset:integer(),limit:integer(1,100)}),
 tool('get_operation_schema','Get supported parameters, units and defaults for a strategy. Existing strategy types cannot be changed.',{operation:choice(...MCP_STRATEGIES)},['operation']),
 tool('create_project','Create an independent unsaved project tab. Never replaces a project containing work.',{name:string()},['name'],false),
 tool('activate_project','Explicitly activate an existing tab; pending library edits or calculations prevent switching.',mutation,['projectId','expectedRevision'],false),
 tool('import_stl','Legacy input assumes millimeters (mm). Import binary or ASCII STL bytes encoded as base64 (max25MiB). No filesystem path access. replaceExisting=true preserves operations and invalidates paths on geometry changes.',{...mutation,name:string(255),dataBase64:{type:'string',minLength:1,maxLength:34952536},replaceExisting:bool},['projectId','expectedRevision','name','dataBase64'],false,true),
 tool('update_setup','Update stock/G54, absolute XYZ part rotation, project name or selected machine. Geometry/setup changes invalidate dependent toolpaths.',{...mutation,setup:MCP_SETUP_SCHEMA,rotation:{type:'array',items:number('Absolute XYZ angle, degrees',-360000,360000),minItems:3,maxItems:3},machineId:string(100),name:string()},['projectId','expectedRevision'],false),
 tool('add_operation','Add a validated operation with pending toolpath. Defaults match the interface. Optional presetMaterial applies the matching tool/material/strategy preset, then parameters override it.',{...mutation,operation:choice(...MCP_STRATEGIES),name:string(80),toolNumber:integer(1,255),toolId:string(80),presetMaterial:string(80),parameters:allParameters},['projectId','expectedRevision','operation'],false),
 tool('update_operation','Edit an existing operation, preserving its strategy. Tool/preset changes affect this operation only. Recalculate afterward.',{...mutation,operationId,name:string(80),toolNumber:integer(1,255),toolId:string(80),presetMaterial:string(80),parameters:allParameters},['projectId','expectedRevision','operationId'],false),
 tool('remove_operation','Remove exactly one operation and invalidate downstream stock/height dependencies.',{...mutation,operationId},['projectId','expectedRevision','operationId'],false,true),
 tool('reorder_operations','Provide every operation ID exactly once in execution order. Invalidates affected dependencies.',{...mutation,operationIds:ids},['projectId','expectedRevision','operationIds'],false),
 tool('select_operations','Select which operations appear in preview and are used by simulation and export.',{...mutation,operationIds:ids},['projectId','expectedRevision','operationIds'],false),
 tool('calculate_operations','Start an asynchronous CAM calculation, returning jobId. Omit operationId to recalculate the entire sequence. Poll get_job. Never executes on a CNC.',{...mutation,operationId},['projectId','expectedRevision'],false),
 tool('get_job','Read progress for a job in this session. Only a completed job publishes the entire requested set.',{jobId:string(100)},['jobId']),
 tool('cancel_job','Cancel a calculation in this session. No partial results are applied. Existing toolpaths are preserved.',{jobId:string(100)},['jobId'],false),
 tool('export_gcode','Legacy command. MCP always returns NC_ACCESS_DENIED, even with project changes enabled. Review and export NC locally in Oficina CAM.',{...target,operationIds:ids,postProcessor:{type:'string',enum:postProcessors.map(post=>post.id)}},['projectId']),
 tool('export_project','Request local approval for one full OFCAM copy including all setups and CAD. Optional setupId must match the selected setup. Custom post templates require local export.',readTarget,['projectId']),
 tool('read_artifact','Read only OFCAM project chunks from this MCP session. NC and legacy artifacts are unavailable. Follow nextOffset in UTF-8 bytes until eof. Artifacts expire after 30 minutes, project changes or reconfiguration. Cache limit is 4 artifacts and 128 MiB.',{artifactId:string(100),offset:integer(0,100000000),length:integer(4,65536)},['artifactId']),
 tool('capture_view','Capture the active project 3D canvas as PNG. This is a software preview, not a physical machining verification.',target,['projectId']),
 tool('set_view','Change the active project camera to a standard view; does not rotate the machining setup.',{...mutation,view:choice('isometric','top','side','fit')},['projectId','expectedRevision','view'],false),
 tool('show_simulation','Open software simulation for selected calculated operations. Optionally start playback. Does not execute a machine.',{...mutation,play:bool},['projectId','expectedRevision'],false),
 tool('close_simulation','Close simulation and restore the original model/stock view.',mutation,['projectId','expectedRevision'],false)
];

// The legacy variants keep their original closed schemas. Versioned variants
// cannot fall through to a live editor write when a draft field is omitted.
const contractVersion=integer(2,2),id=string(80),setupId=string(100),draftId=id,policyId=id,intentId=id;
const base={contractVersion,projectId,setupId,expectedRevision};
const draft={...base,draftId},edit={...draft,policyId,intentId};
const page={offset:integer(),limit:integer(1,100)},xyz={type:'array',items:number('mm'),minItems:3,maxItems:3};
const fixture=object({id,type:choice('box','cylinder'),x:number('Centre X'),y:number('Centre Y'),z:number('Bottom Z'),
 width:number('Width',.001,10000),depth:number('Depth',.001,10000),diameter:number('Diameter',.001,10000),
 height:number('Height',.001,10000),clearance:number('Clearance',0,1000),rotation:number('Rotation around Z',-360000,360000)},
 ['id','type','x','y','z','height','clearance']);
export const inputTools=new Set();
function input(name,description,required,optional={},readOnly=false){
 const spec=tool(name,description,{...required,...optional},Object.keys(required),readOnly);
 const legacy=MCP_TOOLS.find(t=>t.name===name);
 if(legacy){
  legacy.description+=' V2: '+description;
  const oneOf=[...(legacy.inputSchema.oneOf??[legacy.inputSchema]),spec.inputSchema];
  const properties={};
  for(const branch of oneOf)for(const [key,value] of Object.entries(branch.properties)){
   const prior=properties[key];
   if(!prior)properties[key]=value;
   else properties[key]={anyOf:[...(prior.anyOf??[prior]),value]};
  }
  legacy.inputSchema={...object(properties),oneOf};
 }else{
  inputTools.add(name);
  MCP_TOOLS.push(spec);
 }
}
input('get_capabilities','Negotiate contract 2 for this authenticated session. Use the returned policyId for draft changes. Only listed candidates are available for private XYZ calculation.',
 {contractVersion,scope:choice('read','prepare')},{},true);
input('get_project','Read selected fields of an exact project or draft revision. For drafts expectedRevision is draftRevision.',
 {...base,fields:{...array(choice('model','setup','stock','fixtures','resources','operations','pending'),7),minItems:1}},{draftId},true);
input('begin_draft','Start a private draft from an exact live base. newProject starts empty without creating a tab.',
 {...base,policyId,intentId},{newProject:bool});
input('import_model','Request a local operator selection or reuse the current linked SolidCraft body. Only the operator picks files. STL requires unit.',
 {...edit,sourceRef:choice('local-picker','linked-body'),format:choice('step','stl'),mode:choice('insert','replace')},{unit:choice('mm','in'),bodyId:id});
input('get_libraries','Read locally approved draft resources and their catalog version.',
 {...draft,kind:choice('tools','machines','materials','assemblies','presets','posts')},{...page,machineId:id,materialId:id,toolId:id},true);
input('set_resources','Bind an exact local catalog version. This does not verify the installed machine or tool.',
 {...edit,catalogVersion:id,machineId:id,materialId:id,toolIds:{...array(id),minItems:1},assemblyIds:{...array(id),minItems:1},postId:id});
input('update_setup','Set stock dimensions (mm), XYZ rotation (degrees) and G54 origin. All margins and origin references are required.',
 {...edit,setup:{...MCP_SETUP_SCHEMA,required:['marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originAxis']},
 stockSize:xyz,rotation:{...xyz,items:number('Degrees',-360000,360000)},workOffset:choice('G54')});
input('set_fixtures','Replace the proposed fixtures in oriented model coordinates (mm). Boxes require width/depth, cylinders require diameter.',
 {...edit,frame:choice('model'),fixtures:array(fixture,64)});
input('analyze_geometry','Analyze the current model from above. No toolpath is created.',{...edit,modelId:id,access:choice('+Z')});
input('list_features','Read a revision-bound page of regions. A mesh diagnosis cannot authorize automatic machining.',
 {...draft,modelId:id},{kind:choice('through-hole','pocket','mesh'),cursor:integer(),limit:page.limit},true);
input('get_job','Read an owned job. Use the submission revision for job requests, including after publication.',
 {...draft,jobId:id},{},true);
input('cancel_job','Cancel an owned job by submission revision. The transport request and job lifetimes are independent.',
 {...edit,jobId:id});

const pilotOperation=choice('contours2d','drill'),planId=id,baseRevision=expectedRevision;
const selected=object({operation:pilotOperation,selectionRefs:{...array(id,4),minItems:1},toolId:id,presetId:id},
 ['operation','selectionRefs','toolId','presetId']);
const planTarget={...edit,planId,operationIds:{...array(operationId,2),minItems:2}};
input('get_operation_schema','Inspect the native selection contract and approved presets for a feature in the qualified STEP pilot.',
 {...draft,operation:pilotOperation,featureId:id,toolId:id,catalogVersion:id},{},true);
input('propose_plan','Propose one native CAD pocket followed by four through holes in one drilling operation. Use only current selection references.',
 {...edit,catalogVersion:id,operations:{...array(selected,2),minItems:2}});
input('validate_plan','Check the proposal against the current setup, native selections, tooling and support. Review all remaining risks.',
 {...draft,planId},{},true);
input('apply_plan','Apply the exact validated operationIds in order to the private draft. Use the returned draftRevision.',planTarget);
input('calculate_operations','Calculate the applied draft in order. Poll get_job with the submission revision. No NC output.',planTarget);
input('simulate_plan','Simulate both current P01 paths in order. Poll get_job for reportId. Optionally repeat with a new intent and compareToReportId set to that current reportId for a single analytical drilling-order comparison per session. No edits or physical approval.',
 {...planTarget,toolpathIds:{...array(id,2),minItems:2}},{compareToReportId:id});
input('get_report','Read a current P01 simulation section. Use zero-based offset and limit up to 100. Estimates are incomplete and cannot authorize machining.',
 {...draft,planId,reportId:id,section:choice('summary','operations','regions','contacts','checks')},page,true);
input('commit_draft','Request local review of the calculated draft. Only local acceptance creates or updates a project. Poll get_job.',
 {...edit,planId,baseRevision});
input('list_posts','List posts compatible with this incorporated P01 revision. Use the project and setup returned by commit_draft and the originating draftId.',
 {...draft,planId},{},true);
input('prepare_release','Check the incorporated Mach3 sequence locally. Use the committed revision and original draftId. Poll get_job for status and blockers. No NC access or remote approval.',
 {...planTarget,postId:choice('mach3'),reportId:id});
input('discard_draft','Close this draft and cancel its pending job. The original project is preserved.',{...edit,baseRevision});

// Candidate XYZ has its own closed variants. No widening of legacy writes,
// P01 selections or the commit/simulation/release contracts.
const candidate={...string(286),pattern:'^[a-z][a-z0-9-]{0,39}(?:\\.[a-z][a-z0-9-]{0,39}){1,5}:[a-z][a-z0-9-]{0,39}$'};
const cuts=object({operation:candidate,selectionRef:id,parameters:object({
 pitch:number('Lane pitch in mm',.01,50),depth:number('Cut depth in mm',.01,50)
},['pitch','depth'])},['operation','selectionRef','parameters']);
const candidateTarget={...edit,catalogVersion:id,planId,operationIds:{...array(operationId,1),minItems:1}};
input('begin_draft','For an eligible desktop XYZ candidate, pin the current local drawing and catalog.',
 {...base,policyId,intentId,candidate,catalogVersion:id});
input('get_operation_schema','Read the qualified XYZ selection and limits for this candidate draft.',
 {...draft,operation:candidate,catalogVersion:id},{},true);
input('propose_plan','Propose one qualified XYZ operation using the host selection and metric parameters.',
 {...edit,catalogVersion:id,operations:{...array(cuts,1),minItems:1}});
input('apply_plan','Apply one validated XYZ candidate privately.',candidateTarget);
input('calculate_operations','Calculate one applied XYZ candidate privately. No release or NC.',candidateTarget);
