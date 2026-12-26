const number=(description,minimum=-1000000,maximum=1000000)=>({type:'number',minimum,maximum,description});
const integer=(minimum=0,maximum=1000000)=>({type:'integer',minimum,maximum});
const choice=(...values)=>({type:'string',enum:values});
const array=(items,maxItems=20)=>({type:'array',items,maxItems,uniqueItems:true});
const bool={type:'boolean'};
export const sharedOperationFields={
 tool:choice('flat','ball','tapered-ball'),diameter:number('Diameter; for tapered ball tools this is the spherical tip diameter, mm',.001,2000),flute:number('Cutting length, mm',.001,2000),flutes:integer(1,12),taperAngle:number('Cone half-angle per side, degrees',.001,45),
 reach:{type:['number','null'],minimum:.001,maximum:2000,description:'Stickout below collet, mm; null means unspecified'},shankDiameter:{type:['number','null'],minimum:.001,maximum:2000},
 feed:number('Cutting feed, mm/min',.001),plunge:number('Axial feed, mm/min',.001),rpm:number('Spindle speed, rpm',.001),feedPerTooth:number('mm/tooth; updates feed',.000001,1000),cuttingSpeed:number('Vc in m/min; updates rpm and feed',.000001),
 safe:number('Clearance above normalized model top, mm',.001),step:number('Stepover, mm',.000001),depth:number('Maximum stepdown, mm',.000001),allowance:number('Stock to leave, mm',0,10000),meshTolerance:number('Geometric toolpath tolerance, mm',.000001,1000),resolution:number('Support mesh spacing, mm',.000001,2000),
 areaMode:choice('stock','silhouette','faces','cavity'),areaFaces:array(integer(0,249999),250000),
 limitTopRef:choice('stock-top','model-top','model-bottom','custom'),limitTopOffset:number('Top height offset, mm'),limitBottomRef:choice('stock-top','model-top','model-bottom','custom'),limitBottomOffset:number('Bottom height offset, mm')
};
const facingFields={faceMultiPass:bool,faceMarginX:number('Extra facing margin X, mm',0,10000),faceMarginY:number('Extra facing margin Y, mm',0,10000),faceExtraPasses:integer(1,100000),facePattern:choice('zigzag','oneway'),faceExtension:number('Facing overtravel, mm',0,10000),direction:choice('x','y')};

// Closed native catalog. Describing the contract never loads a planner or a plugin.
function immutable(value){
 for(const item of Object.values(value))if(item&&typeof item==='object')immutable(item);
 return Object.freeze(value);
}
const facing=immutable({
 id:'face',schemaVersion:1,algorithmRevision:1,executor:'native',effect:'resolve',mode:'xyz',
 channels:['editor','mcp','workbench'],units:{length:'mm',feed:'mm/min',spindle:'rpm'},
 tools:['flat','bull','tapered-flat','face-mill'],
 parameters:{type:'object',properties:{...sharedOperationFields,...facingFields},additionalProperties:false}
});
Object.freeze(sharedOperationFields);
const reference={type:'string',minLength:1,maxLength:80};
function selectedOperation(id,areaMode,tool,maxItems,fields){
 const {feed,rpm,safe,step,resolution,meshTolerance,limitBottomRef,limitBottomOffset}=sharedOperationFields;
 const properties={feed,rpm,safe,step,resolution,meshTolerance,limitBottomRef,limitBottomOffset,...fields};
 return immutable({...facing,id,areaMode,tools:[tool],
  parameters:{type:'object',additionalProperties:false,required:['toolId','presetId','selectionRefs'],
   properties:{toolId:reference,presetId:reference,selectionRefs:{...array(reference,maxItems),minItems:1}}},
  preset:{type:'object',additionalProperties:false,required:Object.keys(properties),properties}});
}
const {plunge,depth}=sharedOperationFields;
const catalog=[facing,
 selectedOperation('drill','stock','drill',1000,{drillCycle:choice('simple'),drillRetract:number('Retract above entry, mm',.001)}),
 selectedOperation('contours2d','cad-pocket','flat',1,{plunge,depth,direction:choice('x','y'),contourMultiLayer:bool,contourOrder:choice('cavity','layer')})];
export function nativeOperationDescriptor(id,version){
 const descriptor=catalog.find(item=>item.id===id&&item.schemaVersion===version);
 if(!descriptor)throw Object.assign(Error('Unknown native operation or version.'),{code:'UNSUPPORTED_OPERATION'});
 return descriptor;
}

// Opening a vector editor is a separate effect from resolving a physical
// operation for a planner. It never makes these strategies available to MCP.
const vectorEditors=immutable([
 ['trace',['open']],['drill',['smaller','larger']],['profile2d',['outline']],['contours2d',['outline']]
].map(([id,selection])=>({id,mode:'xyz',effect:'editor',schemaVersion:1,channels:['workbench','editor'],
 parameters:{type:'object',required:['operation','version','selection'],
  properties:{operation:choice(id),version:integer(1,1),selection:choice(...selection)}}})));
export function vectorEditorDescriptor(request){
 const descriptor=vectorEditors.find(item=>item.id===request?.operation);
 if(!descriptor)throw Error('UNSUPPORTED_OPERATION');
 validateOperationInput(request,descriptor.parameters);
 return descriptor;
}

// Deliberately small validator for the exact JSON Schema vocabulary above.
// Tool callers cannot smuggle unknown fields, coercions or prototype properties.
export function validateOperationInput(value,schema,label='arguments'){
 const types=Array.isArray(schema.type)?schema.type:[schema.type];
 const kind=value===null?'null':Array.isArray(value)?'array':typeof value;
 if(!types.some(type=>type===kind||type==='integer'&&kind==='number'&&Number.isSafeInteger(value)))throw Error(label+': invalid type.');
 if(kind==='number'&&(!Number.isFinite(value)||value<(schema.minimum??-Infinity)||value>(schema.maximum??Infinity)))throw Error(label+': number outside allowed range.');
 if(kind==='string'&&(value.length<(schema.minLength??0)||value.length>(schema.maxLength??Infinity)||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)))throw Error(label+': invalid string.');
 if(schema.enum&&!schema.enum.includes(value))throw Error(label+': unsupported value.');
 if(schema.pattern&&!new RegExp(schema.pattern).test(value))throw Error(label+': invalid format.');
 if(kind==='object'){
  const prototype=Object.getPrototypeOf(value);if(prototype!==Object.prototype&&prototype!==null)throw Error(label+': expected plain object.');
  for(const key of schema.required??[])if(!Object.hasOwn(value,key))throw Error(label+': missing '+key+'.');
  for(const key of Object.keys(value)){if(['__proto__','prototype','constructor'].includes(key)||!Object.hasOwn(schema.properties??{},key))throw Error(label+': unsupported field '+key+'.');validateOperationInput(value[key],schema.properties[key],label+'.'+key);}
 }
 if(kind==='array'){
  if(value.length<(schema.minItems??0)||value.length>(schema.maxItems??Infinity))throw Error(label+': invalid length.');
  if(schema.uniqueItems&&new Set(value.map(item=>JSON.stringify(item))).size!==value.length)throw Error(label+': duplicate values.');
  for(let i=0;i<value.length;i++)validateOperationInput(value[i],schema.items,label+'['+i+']');
 }
 return value;
}
