import {postProcessors} from '../postprocessors/post-processors.js';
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
const common={
 tool:choice('flat','ball','tapered-ball'),diameter:number('Diameter; for tapered ball tools this is the spherical tip diameter, mm',.001,2000),flute:number('Cutting length, mm',.001,2000),flutes:integer(1,12),taperAngle:number('Cone half-angle per side, degrees',.001,45),
 reach:{type:['number','null'],minimum:.001,maximum:2000,description:'Stickout below collet, mm; null means unspecified'},shankDiameter:{type:['number','null'],minimum:.001,maximum:2000},
 feed:number('Cutting feed, mm/min',.001),plunge:number('Axial feed, mm/min',.001),rpm:number('Spindle speed, rpm',.001),feedPerTooth:number('mm/tooth; updates feed',.000001,1000),cuttingSpeed:number('Vc in m/min; updates rpm and feed',.000001),
 safe:number('Clearance above normalized model top, mm',.001),step:number('Stepover, mm',.000001),depth:number('Maximum stepdown, mm',.000001),allowance:number('Stock to leave, mm',0,10000),meshTolerance:number('Geometric toolpath tolerance, mm',.000001,1000),resolution:number('Support mesh spacing, mm',.000001,2000),
 areaMode:choice('stock','silhouette','faces','cavity'),areaFaces:array(integer(0,249999),250000),
 limitTopRef:choice('stock-top','model-top','model-bottom','custom'),limitTopOffset:number('Top height offset, mm'),limitBottomRef:choice('stock-top','model-top','model-bottom','custom'),limitBottomOffset:number('Bottom height offset, mm')
};
const specific={
 face:{faceMultiPass:bool,faceMarginX:number('Extra facing margin X, mm',0,10000),faceMarginY:number('Extra facing margin Y, mm',0,10000),faceExtraPasses:integer(1,100000),facePattern:choice('zigzag','oneway'),faceExtension:number('Facing overtravel, mm',0,10000),direction:choice('x','y')},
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
const tool=(name,description,properties={},required=[],readOnly=true,destructive=false)=>({name,description,inputSchema:object(properties,required),annotations:{readOnlyHint:readOnly,destructiveHint:destructive,idempotentHint:readOnly,openWorldHint:false}});
export const MCP_TOOLS=[
 tool('get_status','Read application readiness, active project and busy state. Start here.'),
 tool('list_projects','List independent open CAM project tabs and their revision numbers.'),
 tool('get_project','Read model dimensions, setup, operation parameters, selection and calculated state. No mesh or private filesystem paths.',target,['projectId']),
 tool('get_libraries','Read paginated tools, material presets and machines. These shared libraries are not edited through MCP.',{kind:choice('all','tools','presets','machines'),offset:integer(),limit:integer(1,100)}),
 tool('get_operation_schema','Get supported parameters, units and defaults for a strategy. Existing strategy types cannot be changed.',{operation:choice(...MCP_STRATEGIES)},['operation']),
 tool('create_project','Create an independent unsaved project tab. Never replaces a project containing work.',{name:string()},['name'],false),
 tool('activate_project','Explicitly activate an existing tab; pending library edits or calculations prevent switching.',mutation,['projectId','expectedRevision'],false),
 tool('import_stl','Import binary or ASCII STL bytes encoded as base64 (max25MiB). No filesystem path access. replaceExisting=true preserves operations and invalidates paths on geometry changes.',{...mutation,name:string(255),dataBase64:{type:'string',minLength:1,maxLength:34952536},replaceExisting:bool},['projectId','expectedRevision','name','dataBase64'],false,true),
 tool('update_setup','Update stock/G54, absolute XYZ part rotation, project name or selected machine. Geometry/setup changes invalidate dependent toolpaths.',{...mutation,setup:MCP_SETUP_SCHEMA,rotation:{type:'array',items:number('Absolute XYZ angle, degrees',-360000,360000),minItems:3,maxItems:3},machineId:string(100),name:string()},['projectId','expectedRevision'],false),
 tool('add_operation','Add a validated operation with pending toolpath. Defaults match the interface. Optional presetMaterial applies the matching tool/material/strategy preset, then parameters override it.',{...mutation,operation:choice(...MCP_STRATEGIES),name:string(80),toolNumber:integer(1,255),toolId:string(80),presetMaterial:string(80),parameters:allParameters},['projectId','expectedRevision','operation'],false),
 tool('update_operation','Edit an existing operation, preserving its strategy. Tool/preset changes affect this operation only. Recalculate afterward.',{...mutation,operationId,name:string(80),toolNumber:integer(1,255),toolId:string(80),presetMaterial:string(80),parameters:allParameters},['projectId','expectedRevision','operationId'],false),
 tool('remove_operation','Remove exactly one operation and invalidate downstream stock/height dependencies.',{...mutation,operationId},['projectId','expectedRevision','operationId'],false,true),
 tool('reorder_operations','Provide every operation ID exactly once in execution order. Invalidates affected dependencies.',{...mutation,operationIds:ids},['projectId','expectedRevision','operationIds'],false),
 tool('select_operations','Select which operations appear in preview and are used by simulation and export.',{...mutation,operationIds:ids},['projectId','expectedRevision','operationIds'],false),
 tool('calculate_operations','Start an asynchronous CAM calculation, returning jobId. Omit operationId to recalculate the entire sequence. Poll get_job. Never executes on a CNC.',{...mutation,operationId},['projectId','expectedRevision'],false),
 tool('get_job','Read an MCP calculation job and progress. Completion may include individual operation failures.',{jobId:string(100)},['jobId']),
 tool('cancel_job','Cancel an MCP-owned calculation. Completed operations remain; unfinished operations stay pending.',{jobId:string(100)},['jobId'],false),
 tool('export_gcode','Create an immutable text artifact for selected calculated operations in tree order, or explicit operationIds. Uses the configured G-code unit (mm for legacy projects). The artifact reports outputUnit. Defaults to the project post (Mach3 for older projects); postProcessor optionally overrides it for this export only. GRBL, LinuxCNC, DDCS, Estlcam, MASSO G3 and FluidNC require one physical tool per file. Estlcam requires XYZ motion, a manual work zero, mm, mm/min and spindle start delay configured in the controller. Never writes a disk file or runs CNC code.',{...target,operationIds:ids,postProcessor:{type:'string',enum:postProcessors.map(post=>post.id)}},['projectId']),
 tool('export_project','Create an immutable OFCAM text artifact with embedded STL. Read it in chunks using read_artifact; no direct disk writes.',target,['projectId']),
 tool('read_artifact','Read text chunks of an immutable export. Offsets count UTF-8 bytes; use nextOffset until eof. Artifacts expire after30minutes; cache holds at most4 artifacts/128MiB and is not persistent.',{artifactId:string(100),offset:integer(0,100000000),length:integer(4,65536)},['artifactId']),
 tool('capture_view','Capture the active project 3D canvas as PNG. This is a software preview, not a physical machining verification.',target,['projectId']),
 tool('set_view','Change the active project camera to a standard view; does not rotate the machining setup.',{...mutation,view:choice('isometric','top','side','fit')},['projectId','expectedRevision','view'],false),
 tool('show_simulation','Open software simulation for selected calculated operations. Optionally start playback. Does not execute a machine.',{...mutation,play:bool},['projectId','expectedRevision'],false),
 tool('close_simulation','Close simulation and restore the original model/stock view.',mutation,['projectId','expectedRevision'],false)
];

// Deliberately small validator for the exact JSON Schema vocabulary above.
// Tool callers cannot smuggle unknown fields, coercions or prototype properties.
export function validateMCPInput(value,schema,label='arguments'){
 const types=Array.isArray(schema.type)?schema.type:[schema.type];
 const kind=value===null?'null':Array.isArray(value)?'array':typeof value;
 if(!types.some(type=>type===kind||type==='integer'&&kind==='number'&&Number.isSafeInteger(value)))throw Error(label+': invalid type.');
 if(kind==='number'&&(!Number.isFinite(value)||value<(schema.minimum??-Infinity)||value>(schema.maximum??Infinity)))throw Error(label+': number outside allowed range.');
 if(kind==='string'&&(value.length<(schema.minLength??0)||value.length>(schema.maxLength??Infinity)||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)))throw Error(label+': invalid string.');
 if(schema.enum&&!schema.enum.includes(value))throw Error(label+': unsupported value.');
 if(kind==='object'){
  const prototype=Object.getPrototypeOf(value);if(prototype!==Object.prototype&&prototype!==null)throw Error(label+': expected plain object.');
  for(const key of schema.required??[])if(!Object.hasOwn(value,key))throw Error(label+': missing '+key+'.');
  for(const key of Object.keys(value)){if(['__proto__','prototype','constructor'].includes(key)||!Object.hasOwn(schema.properties??{},key))throw Error(label+': unsupported field '+key+'.');validateMCPInput(value[key],schema.properties[key],label+'.'+key);}
 }
 if(kind==='array'){
  if(value.length<(schema.minItems??0)||value.length>(schema.maxItems??Infinity))throw Error(label+': invalid length.');
  if(schema.uniqueItems&&new Set(value.map(item=>JSON.stringify(item))).size!==value.length)throw Error(label+': duplicate values.');
  for(let i=0;i<value.length;i++)validateMCPInput(value[i],schema.items,label+'['+i+']');
 }
 return value;
}
