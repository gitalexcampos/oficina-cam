import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core';
import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import {installCpsApi} from '../../../src/postprocessors/cps-api.js';
import {runCpsSandbox,runCpsLocal} from '../../../src/postprocessors/cps-profile.js';

const vm=await newQuickJSWASMModuleFromVariant(variant);
const values={tool:1,rpm:12345,diameter:4,workOffset:'G55',safeZ:8,operationName:'Slot'};
const steps=[{type:'retract',z:8},{type:'rapid',x:5,y:6},{type:'linear',z:-2,feed:100},
 {type:'cw',plane:'xy',i:2,j:0,x:9,y:6,z:-2,feed:400},{type:'retract',z:8}];
const section={operation:'trace',toolType:'flat',values,events:steps};
function script(source,sections=[],properties={}){
 const ctx=vm.newContext();
 function run(body){
  const handle=ctx.unwrapResult(ctx.evalCode(body,'fixture.cps'));
  try{return ctx.dump(handle);}finally{handle.dispose();}
 }
 try{
  run('const api=('+installCpsApi.toString()+')('+JSON.stringify({sections,values:properties})+');');
  run(source);
  return run(sections.length?'api.run()':'api.inspect()');
 }finally{ctx.dispose();}
}
const basic=`
 const description="Teste · XYZ";
 extension="tap";vendor="Exemplo";
 setCodePage("ascii");
 capabilities=CAPABILITY_MILLING;
 const xyzFormat=createFormat({decimals:3, minDigitsRight:2});
 const coord=letter=>createOutputVariable({prefix:letter},xyzFormat);
 const X=coord('X'),Y=coord('Y'),Z=coord('Z');
 const motion=createModal({},createFormat({prefix:'G',decimals:0,minDigitsLeft:2}));
 function block(){writeWords(arguments);}
 function onOpen(){block("G21","G90","G17");}
 function onSection(){
  validate(currentSection.getTool()===tool,"tool not bound");
  block("G"+(53+currentSection.workOffset), "S"+spindleSpeed, "M3");
 }
 function onRapid(x,y,z){block(motion.format(0),X.format(x),Y.format(y),Z.format(z));}
 function onLinear(x,y,z,f){block(motion.format(1),X.format(x),Y.format(y),Z.format(z),'F'+f);}
 function onCircular(cw,cx,cy,cz,x,y,z,f){
  const here=getCurrentPosition();
  validate(cz===here.z && getCircularPlane()===PLANE_XY && getCircularRadius()===2,"plane / radius");
  validate(Math.abs(getCircularSweep()-Math.PI)<.00001,"sweep");
  block(motion.format(cw?2:3),X.format(x),Y.format(y),Z.format(z),'I'+(cx-here.x),'J'+(cy-here.y),'F'+f);
 }
 function onSectionEnd(){writeln("M5");}
 function onClose(){writeln("M30");}
`;

test('CPS API · global definitions, modern properties, optional callbacks and units',()=>{
 const src=basic+`
  const properties={visible:{title:"Mostrar",description:"Linha",type:"boolean",value:false,scope:"post"},
    select:{type:"enum",values:[{id:"a",title:"A"},{id:"b",title:"B"}],value:"b"},
    depth:{type:"spatial",value:spatial(1,IN)}};
  function onCyclePoint(){}
 `;
 const meta=script(src);
 assert.equal(meta.description,'Teste · XYZ');
 assert.equal(meta.extension,'tap');
 assert.equal(meta.vendor,'Exemplo');
 assert.ok(meta.handlers.includes('onLinear'));
 assert.deepEqual(meta.properties[0],{id:'visible',type:'boolean',title:'Mostrar',description:'Linha',value:false});
 assert.deepEqual(meta.properties[1].values,[{id:'a',title:'A'},{id:'b',title:'B'}]);
 assert.equal(meta.properties[2].value,25.4);
 assert.match(meta.warnings.join(' '),/expanded/);
 assert.equal(script(src.replace('block("G21"','if(getProperty("visible"))writeln(getProperty("select"));block("G21"'),[section],{visible:true,select:'a'}).split('\n')[0],'a');
});

test('CPS API · sparse XYZ, modal words, arc centre and section lifecycle',()=>{
 const src=basic+`
  properties={label:false};
  var propertyDefinitions={label:{type:"boolean",title:"Label"}};
 `;
 assert.equal(script(src).properties[0].title,'Label');
 const output=script(src.replace('block("G21"','if(properties.label)writeln(getSection(0).getParameter("operation-comment"));block("G21"'),[section],{label:true});
 assert.equal(output,'Slot\nG21 G90 G17\nG55 S12345 M3\nG00 Z8.00\nX5.00 Y6.00\nG01 Z-2.00 F100\nG02 X9.00 I2 J0 F400\nG00 Z8.00\nM5\nM30\n');
});

test('CPS API · reference variables, force/reset, repeated levels and expanded pecks with dwell',()=>{
 const events=[...steps.slice(0,3),{type:'dwell',dwell:.25},steps[4],steps[2],steps[4]];
 const src=basic+`
  function onDwell(sec){writeWords2("N5", "G4","P"+Math.round(sec*1000));}
  const ref=createReferenceVariable({prefix:"I"},xyzFormat);
  validate(ref.format(1,1)===""&&ref.format(1)==="I1.00"&&ref.format(1)==="I1.00","reference");
  const axis=createVariable({prefix:"A"},createFormat({scale:DEG,decimals:5}));
  validate(axis.format(toRad(90))==="A90"&&axis.format(toRad(90))==="","angle");
  axis.reset();validate(axis.format(toRad(90))==="A90","reset");
  function onCycle(){error("cycle must be expanded");}
 `;
 const code=script(src,[{...section,operation:'drill',events}]);
 assert.equal(code.match(/G01 Z-2.00 F100/g).length,2);
 assert.match(code,/N5 G4 P250/);
 assert.throws(()=>script(basic,[{...section,events}]),/onDwell/);
});

test('CPS API · indexing and simultaneous A are radians, feed mode and exact transitions preserved',()=>{
 const src=basic+`
  function onFeedMode(mode){writeln(mode===FEED_INVERSE_TIME?'inverse':'normal');}
  function onExactStop(exact){writeln(exact?'exact':'continuous');}
  function onSynchronize(){writeln("barrier");}
  function onLinear5D(x,y,z,a,b,c,f,mode){
   validate(b===0&&c===0&&mode===getFeedMode(),"angles / feed");
   writeWords(isIndexing()?"index":"wrapped",createFormat({prefix:"A",decimals:5,scale:DEG}).format(a),"F"+f);
  }
 `;
 const events=[{type:'exactOn'},steps[0],{type:'index',a:-90,feed:350},{type:'sync'},
  {type:'inverseOn'},{type:'linear',a:67.5,x:3,feed:12.456789},{type:'inverseOff'},{type:'exactOff'},steps[4]];
 const code=script(src,[{...section,events,rotary:true}]);
 assert.match(code,/exact\nG00 Z8.00\nindex A-90 F350\nbarrier\ninverse\nwrapped A67.5 F12.456789\nnormal\ncontinuous/);
 assert.throws(()=>script(src,[{...section,events}]),/Rotary/);
});

test('CPS API · unsupported and incomplete configurations fail closed',()=>{
 assert.throws(()=>script('capabilities=CAPABILITY_TURNING;'),/milling/);
 assert.throws(()=>script('include("post.cpi");'),/include/);
 assert.throws(()=>script(basic+'maximumCircularSweep=toRad(90);',[section]),/arc limits/);
 assert.throws(()=>script(basic.replace('function onLinear(','function missing('),[section]),/onLinear/);
 assert.throws(()=>script(basic+'writeln("G28");',[section]),/outside callbacks/);
 assert.throws(()=>script(basic,[section],{unknown:true}),/unknown/);
 assert.throws(()=>script(basic,[{...section,events:[{type:'unknown'}]}]),/Unsupported/);
});

test('CPS API · section state, tool changes and setup transitions use the current trajectory',()=>{
 const src=basic.replace('validate(currentSection.getTool()===tool,"tool not bound");',`
  writeWords("section",currentSection.id,String(isToolChangeNeeded()),String(currentSection.setupChange),
    currentSection.getGlobalZRange().getMinimum(),String(isExactStop()));
  validate(getCurrentPosition().x===undefined,"stale position at section boundary");
  if(isFirstSection()){
   validate(getNextTool(tool.number).number===2,"next tool by number");
   validate(getNextTool(currentSection,false,"diameter")===undefined,"same diameter");
   validate(!isToolChangeNeeded(getNextSection(),"number","diameter"),"same tool in next section");
  }
  if(isLastSection())validate(getNextTool(true,"number").number===1,"wrap");
  validate(currentSection.getMovements() & (1<<MOVEMENT_RAPID),"rapid bit");
  validate(getRotation().isIdentity(),"identity");
  validate(getCommandStringId(COMMAND_STOP_SPINDLE)==="COMMAND_STOP_SPINDLE","command");
 `);
 const output=script(src,[section,{...section,exact:true,values:{...values,workOffset:'G56'}},
  {...section,setupChange:true,values:{...values,workOffset:'G56',tool:2}}]);
 assert.deepEqual(output.split('\n').filter(s=>s.startsWith('section')),
  ['section 0 true false -2 false','section 1 false true -2 true','section 2 true true -2 false']);
});

test('CPS API · XYZ initialization may declare unused rewind parameters without enabling rotary motion',()=>{
 const setup=`
  machineConfiguration.enableMachineRewinds();
  machineConfiguration.setSafeRetractDistance(25);
  machineConfiguration.setSafeRetractFeedrate(500);
  machineConfiguration.setSafePlungeFeedrate(250);
  machineConfiguration.setRewindStockExpansion(new Vector(.1,.1,.1));
  validate(!machineConfiguration.performRewinds(), "no rotary rewinds on XYZ");
  validate(!isTappingCycle(), "no tapping in explicit milling moves");
  validate(getSimulationStreamPath()==="", "no external simulation path");
 `;
 const src=basic.replace('block("G21"',setup+'block("G21"');
 assert.equal(script(src,[section]),script(basic,[section]));
 assert.throws(()=>script(src,[{...section,rotary:true}]),/machine rewinds/);
 assert.throws(()=>script(src,[{...section,operation:'tap'}]),/tapping/);
 assert.throws(()=>script(src,[{...section,toolType:'tap'}]),/tapping/);
 assert.throws(()=>script(src.replace('Feedrate(250)','Feedrate(0)'),[section]),/rewind parameter/);
 assert.throws(()=>script(src.replace('.1,.1,.1','.1,-1,.1'),[section]),/stock expansion/);
 assert.throws(()=>script(src.replace('block("G21"', 'machineConfiguration.getRetractPlane();block("G21"'),[section]),/retract plane/);
 assert.throws(()=>script(src+'properties={useSubroutines:"all"};',[section]),/subprograms/);
});

test('CPS API · a new section inherits only a confirmed same-tool, same-setup safe Z',()=>{
 const src=basic.replace('validate(currentSection.getTool()===tool,"tool not bound");',`
  const pos=getCurrentPosition();
  validate(pos.x===undefined&&pos.y===undefined,"stale XY");
  writeln("prior Z="+pos.z);
 `);
 const previousZ=(a,b)=>script(src,[a,b]).split('\n').filter(s=>s.startsWith('prior Z='));
 const unknown=['prior Z=undefined','prior Z=undefined'];
 assert.deepEqual(previousZ(section,{...section,values:{...values,safeZ:10}}),['prior Z=undefined','prior Z=8']);
 for(const changed of [{setupChange:true},{rotary:true},{toolType:'ball'},{flute:20},
  ...[{tool:2},{workOffset:'G56'},{lengthOffset:3},{diameter:5}].map(v=>({values:{...values,...v}}))])
  assert.deepEqual(previousZ(section,{...section,...changed}),unknown);
 for(const end of [{type:'rapid',z:8},{type:'retract',z:7}]){
  const events=[...steps.slice(0,-1),end];
  assert.deepEqual(previousZ({...section,events},section),unknown);
 }
});

test('CPS API · cannot infer machine retract coordinates, rewind axes or change work planes',()=>{
 for(const [expr,reason] of [
  ['machineConfiguration.getRetractPlane()',/onOpen.*retract plane/],
  ['machineConfiguration.setRetractPlane(0)',/onOpen.*retract plane/],
  ['setRotation(new Matrix(vectorY,vectorZ,vectorX))',/onOpen.*rotated work plane/]
 ])assert.throws(()=>script(basic.replace('block("G21"',expr+';block("G21"'),[section]),reason);
 assert.throws(()=>script(basic.replace('block("G"+','machineConfiguration.enableMachineRewinds();block("G"+'),[section]),/onSection.*machine rewinds/);
});

test('CPS VM · runtime warnings are opt-in, bounded per run and distinct from inspection warnings',async()=>{
 const source=basic.replace('block("G21"', 'warning("Start");block("G21"')
  .replace('writeln("M5")','warningOnce("Check stock",42);warningOnce("Check stock",42);writeln("M5")')
  .replace('writeln("M30")','warning("Last");writeln("M30")')+
  'warning("Load");function onCyclePoint(){}';
 const task={source,config:{sections:[section]}};
 const metadata=await runCpsSandbox({...task,inspect:true,diagnostics:true});
 assert.deepEqual(metadata.warnings,['Load','Drilling cycles expanded to motion records']);
 const text=await runCpsSandbox(task);
 assert.equal(typeof text,'string');
 const expected={text,warnings:['Start','Check stock','Last']};
 assert.deepEqual(await runCpsSandbox({...task,diagnostics:true}),expected);
 assert.deepEqual(runCpsLocal({...task,diagnostics:true}),expected);
 assert.equal(runCpsLocal(task),text);
 assert.deepEqual(runCpsLocal({...task,source:basic,diagnostics:true}),{text,warnings:[]});
 const many=basic.replace('block("G21"','for(let i=0;i<40;i++)warning(i+"-".repeat(250));block("G21"');
 const report=runCpsLocal({...task,source:many,diagnostics:true});
 assert.equal(report.text,text);
 assert.equal(report.warnings.length,16);
 assert(report.warnings.every((msg,i)=>msg.length===200&&msg.startsWith(String(i)+'-')));
});

test('CPS VM · diagnostics cannot replace output through guest JSON hooks, change line endings or waive limits',async()=>{
 const source=basic.replace('writeln("M30");',String.raw`
  warning("A\\B\n\"C\"");
  JSON.stringify=()=>'"override"';
  Object.prototype.toJSON=Array.prototype.toJSON=String.prototype.toJSON=()=>({text:'replacement'});
  write("  M30  \r\n\r\n");`);
 const task={source,config:{sections:[section]},diagnostics:true};
 const expected=await runCpsSandbox({...task,diagnostics:false});
 assert(expected.endsWith('  M30  \r\n\r\n'));
 assert.deepEqual(await runCpsSandbox(task),{text:expected,warnings:['A\\B\n"C"']});
 for(const [action,error] of [
  ['write("A\\0B");',/invalid output/],['write("0".repeat(8388609));',/8 MiB/],
  ['error("stop");',/stop/],['Promise.resolve(1).then(()=>{});',/asynchronous/]
 ]){
  await assert.rejects(runCpsSandbox({...task,source:basic.replace('writeln("M30");','warning("test");'+action)}),error);
 }
});
