import assert from 'node:assert/strict';
import {getToolMaterialDefaults,materialPresetChanges,getMaterialPreset} from '../../../src/tools/material-presets.js';

const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,feed:1800,plunge:300,rpm:15000,step:.1,depth:10,adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,meshTolerance:.01,resolution:.5,pathControl:'continuous',allowance:.2,top:0,bottomMargin:0,marginX:0,marginY:0,safe:45,areaMode:'faces',areaFaces:[3,6,7],toolNumber:1,libraryToolId:'flat-4'};
const materials=['softwood','plywood','hardwood','aluminum'],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];
const rates={softwood:[2400,20000],plywood:[2160,18000],hardwood:[1920,16000],aluminum:[640,16000]};
const expectedKeys={face:['feed','plunge','rpm','step'],rough:['depth','feed','plunge','rpm','step'],adaptive3d:['adaptiveLoad','depth','feed','plunge','rpm'],contours2d:['feed','plunge','rpm','step'],profile2d:['depth','feed','plunge','rpm','step'],parallel:['feed','plunge','rpm','step']};
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;}
function close(actual,expected,label){assert.ok(Math.abs(actual-expected)<=1e-9,`${label}: expected ${expected}, got ${actual}`);}
function defaults(material,p=base){
 const before=structuredClone(p);freeze(p);const result=getToolMaterialDefaults(material,p);
 assert.equal(result.blocked,undefined,`${material}/${p?.tool}: ${result.blocked}`);assert.deepEqual(p,before,'default lookup never changes a cutter');
 assert.equal(result.depthPercent,150);assert.equal(result.stepPercent,25);assert.ok(result.feed>0&&result.feed<=3000);assert.ok(result.rpm>0&&result.rpm<=24000);assert.ok(result.plunge>0&&result.plunge<=3000);
 assert.ok(result.sources.length&&result.sources.every(source=>source.title&&/^https:\/\//.test(source.url)));assert.ok(result.notes.length);close(result.metrics.chipLoad,result.feed/(result.rpm*result.metrics.flutes),'reported chip load');return result;
}
function mapped(settings,p=base){const before=structuredClone(p),saved=structuredClone(settings);freeze(p);freeze(settings);const result=materialPresetChanges(settings,p);assert.equal(result.blocked,undefined,result.blocked);assert.deepEqual(p,before);assert.deepEqual(settings,saved);return result;}
function defaultBlocked(material,p){const before=structuredClone(p),result=getToolMaterialDefaults(material,p);assert.ok(result.blocked);assert.equal(result.depthPercent,150);assert.equal(result.stepPercent,25);for(const key of ['feed','rpm','plunge'])assert.equal(result[key],null,'unsupported automatic rates stay blank');assert.deepEqual(p,before);return result;}
function mappingBlocked(settings,p){const before=structuredClone(p),saved=structuredClone(settings),result=materialPresetChanges(settings,p);assert.ok(result.blocked);assert.deepEqual(result.changes,{});assert.deepEqual(p,before);assert.deepEqual(settings,saved);return result;}

// Each material belongs to a cutter. Strategy, mounted length, previous feeds,
// selection and cutting-edge length do not reduce the researched speed pair.
for(const material of materials)for(const tool of ['flat','ball']){
 const expected=defaults(material,{...base,tool});assert.equal(expected.feed,rates[material][0]);assert.equal(expected.rpm,rates[material][1]);
 for(const operation of [...operations,undefined,'not-an-operation'])for(const [flute,reach] of [[1,4],[15,40],[40,2000],[15,null],[15,undefined]]){
  const result=defaults(material,{...base,tool,operation,flute,reach,feed:111,rpm:12345,depth:111,step:2});
  assert.deepEqual(result,expected,'tool presets cannot depend on an operation or a hidden length reduction');
 }
}
for(const [material,feed] of [['softwood',1440],['plywood',1260],['hardwood',1080]]){
 const p={...base,tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18},result=defaults(material,p);
 assert.equal(result.feed,feed);assert.equal(result.rpm,18000);assert.match(result.notes.join(' '),/diâmetro da ponta/);
 const finish=mapped(result,{...p,operation:'parallel'});close(finish.changes.step,.25,'tip diameter sets 25% lateral step');assert.ok(!Object.hasOwn(finish.changes,'depth'));
}
defaultBlocked('aluminum',{...base,tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18});

// A feed ceiling lowers RPM with feed, retaining the target chip load. More
// edges must never produce a clipped feed paired with the old high RPM.
for(const [flutes,feed,rpm] of [[1,1200,20000],[2,2400,20000],[3,2988,16600],[4,3000,12500]]){
 const result=defaults('softwood',{...base,flutes});assert.equal(result.feed,feed);assert.equal(result.rpm,rpm);close(result.metrics.chipLoad,.06,'D4 two-limit chip load');
 if(flutes>2)assert.match(result.notes.join(' '),/reduzidos juntos/);
}
const capped=defaults('softwood',{...base,diameter:8,flutes:4});assert.equal(capped.feed,3000);assert.equal(capped.rpm,7500);close(capped.metrics.chipLoad,.1,'D8 paired cap');
const interpolated=defaults('softwood',{...base,diameter:3.5});assert.equal(interpolated.feed,2200);close(interpolated.metrics.chipLoad,.055,'metric diameter interpolation');
const legacy={...base};delete legacy.flutes;assert.equal(defaults('softwood',legacy).metrics.flutes,2);
assert.equal(getMaterialPreset('softwood',base,{flutes:3}).changes.feed,2988,'legacy wrapper accepts an explicit edge-count override');

// The requested 150%/25% defaults become 6mm/1mm on D4. Only fields consumed
// by the selected operation are mapped; entry geometry remains independent.
let supported=0,unsupported=0;
for(const material of materials)for(const operation of operations)for(const tool of ['flat','ball','tapered-ball']){
 const p={...base,operation,tool,...(tool==='tapered-ball'?{diameter:1,flute:20,taperAngle:4.18}:{})};
 const valid=!(tool==='tapered-ball'&&material==='aluminum')&&(tool==='flat'||['rough','parallel'].includes(operation));
 const before=structuredClone(p),result=getMaterialPreset(material,p);assert.deepEqual(p,before);
 if(!valid){assert.ok(result.blocked);assert.deepEqual(result.changes,{});unsupported++;continue;}
 assert.equal(result.blocked,undefined);assert.deepEqual(Object.keys(result.changes).sort(),expectedKeys[operation]);supported++;
 for(const value of Object.values(result.changes))assert.ok(Number.isFinite(value)&&value>0);
 close(result.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],p.diameter*.25,'25% radial mapping');
 if(['rough','adaptive3d','profile2d'].includes(operation))close(result.changes.depth,p.diameter*1.5,'150% axial mapping');
 for(const key of ['adaptiveHelixDiameter','adaptiveRampAngle','safe','top','bottomMargin','allowance','meshTolerance','resolution','pathControl','areaMode','areaFaces','tool','diameter','flute','flutes','reach','toolNumber','libraryToolId'])assert.ok(!Object.hasOwn(result.changes,key),operation+' preserves '+key);
}
assert.equal(supported,38);assert.equal(unsupported,34);
const settings=defaults('softwood',{...base});
for(const operation of ['face','contours2d','parallel']){const result=mapped(settings,{...base,operation});for(const key of ['depth','adaptiveFineStep','adaptiveLoad'])assert.ok(!Object.hasOwn(result.changes,key));assert.match(result.notes.join(' '),/não usa descida por camadas/);}
// Facing consumes the preset's layer depth only after the operator explicitly
// enables material-removing passes. Presets do not enable that option, change
// its pass count, or turn operation-only margins into shared stock settings.
for(const faceMultiPass of [undefined,false,0,'true']){
 const result=mapped(settings,{...base,operation:'face',faceMultiPass,faceExtraPasses:3,faceMarginX:2,faceMarginY:4});
 assert.deepEqual(Object.keys(result.changes).sort(),expectedKeys.face);
 assert.match(result.notes.join(' '),/não usa descida por camadas/);
}
for(const material of [...materials,'graphite']){
 const p={...base,operation:'face',faceMultiPass:true,faceExtraPasses:3,faceMarginX:2,faceMarginY:4},before=structuredClone(p),result=getMaterialPreset(material,p);
 assert.equal(result.blocked,undefined);assert.equal(result.changes.depth,6);
 assert.deepEqual(Object.keys(result.changes).sort(),['depth','feed','plunge','rpm','step']);
 assert.ok(!result.notes.some(note=>note.includes('não usa descida por camadas')));
 assert.deepEqual(p,before,'applying a facing recipe does not mutate the operation or enable additional cuts');
}
const shallowFace=mapped(settings,{...base,operation:'face',faceMultiPass:true,faceExtraPasses:3,flute:2});
assert.equal(shallowFace.changes.depth,2,'facing preset depth respects the cutter edge length per layer');
assert.match(shallowFace.notes.join(' '),/limitada de 6 para 2/);
for(const key of ['faceMultiPass','faceExtraPasses','faceMarginX','faceMarginY','top','marginX','marginY'])assert.equal(Object.hasOwn(shallowFace.changes,key),false,'preset preserves facing geometry '+key);
for(const operation of ['rough','adaptive3d','profile2d']){
 const result=mapped(settings,{...base,operation,flute:2,reach:40});assert.equal(result.changes.depth,2);assert.match(result.notes.join(' '),/limitada de 6 para 2/);assert.equal(result.changes.feed,2400,'an axial cap does not silently reduce feed');
}
for(const adaptiveFineStep of [0,.2,1,6]){const result=mapped(settings,{...base,adaptiveFineStep});assert.ok(!Object.hasOwn(result.changes,'adaptiveFineStep'),'a valid existing wall-step setting stays unchanged, including disabled passes');}
for(const adaptiveFineStep of [6.01,20,NaN,undefined,-1]){const result=mapped(settings,{...base,adaptiveFineStep});assert.equal(result.changes.adaptiveFineStep,1);assert.match(result.notes.join(' '),/Subida nas paredes ajustada/);}
assert.equal(mapped(settings,{...base,flute:.25,reach:4,adaptiveFineStep:1}).changes.adaptiveFineStep,.25,'wall step cannot exceed a flute-limited layer');

// A manual material record may use cutters outside the automatic research
// range. It still obeys machine limits, cutter geometry and operation rules.
const manual={depthPercent:150,stepPercent:25,feed:1200,rpm:18000,plunge:100};
assert.equal(mapped(manual,{...base,diameter:10,flutes:12}).changes.depth,15);
assert.equal(mapped(manual,{...base,operation:'parallel',tool:'tapered-ball',diameter:1,flute:20,taperAngle:12}).changes.step,.25);
for(const [key,max] of [['feed',3000],['plunge',3000],['rpm',24000],['depthPercent',1000],['stepPercent',80]]){
 for(const value of [undefined,null,NaN,Infinity,-1,0,'1',max+.001])mappingBlocked({...manual,[key]:value},{...base});
 assert.equal(mapped({...manual,[key]:max},{...base}).blocked,undefined,'inclusive upper bound '+key);
}
for(const settings of [null,undefined,{},[]])mappingBlocked(settings,{...base});
const inherited=Object.create(manual),inheritedResult=materialPresetChanges(inherited,{...base});assert.ok(inheritedResult.blocked,'inherited settings cannot become applicable material values');assert.deepEqual(inheritedResult.changes,{});assert.deepEqual(Object.keys(inherited),[]);
mappingBlocked({...manual,stepPercent:.000001},{...base,diameter:.001});

// Unknown enum names cannot resolve inherited object members. Invalid geometry
// produces no automatic rates or partial applicable changes.
for(const material of ['',null,undefined,'steel','constructor','__proto__'])defaultBlocked(material,{...base});
for(const operation of ['',undefined,'unknown','constructor','__proto__'])mappingBlocked(manual,{...base,operation});
for(const tool of ['',undefined,'drill','constructor','__proto__']){defaultBlocked('softwood',{...base,tool});mappingBlocked(manual,{...base,tool});}
for(const p of [null,undefined,{},[]]){defaultBlocked('softwood',p);mappingBlocked(manual,p);}
for(const diameter of [0,-1,1.99,8.01,NaN,Infinity,'4'])defaultBlocked('softwood',{...base,diameter});
for(const flute of [0,-1,2001,NaN,Infinity,'15'])defaultBlocked('softwood',{...base,flute});
for(const reach of [0,-1,14.9,2001,NaN,Infinity,'40'])defaultBlocked('softwood',{...base,reach});
for(const flutes of [0,-1,1.5,13,NaN,Infinity,'2',null])defaultBlocked('softwood',{...base,flutes});
defaultBlocked('softwood',{...base,flutes:5});defaultBlocked('aluminum',{...base,flutes:4});
for(const diameter of [.49,2.01])defaultBlocked('softwood',{...base,tool:'tapered-ball',diameter,taperAngle:4.18});
for(const taperAngle of [0,-1,10.1,Infinity,NaN,undefined])defaultBlocked('softwood',{...base,tool:'tapered-ball',diameter:1,taperAngle});
for(const flutes of [1,3,4])defaultBlocked('softwood',{...base,tool:'tapered-ball',diameter:1,taperAngle:4.18,flutes});
defaultBlocked('softwood',{...base,tool:'tapered-ball',diameter:1,flute:.1,taperAngle:4.18});
const one=defaults('softwood',{...base});one.feed=1;one.notes.push('caller edit');const another=defaults('softwood',{...base});assert.equal(another.feed,2400);assert.ok(!another.notes.includes('caller edit'));

// Complete graphite suggestions apply explicitly like the other materials.
// Reference assumptions remain informative without blocking valid values.
for(const [tool,feed,plunge,chipLoad,page] of [['flat',1080,150,.03,462],['ball',720,100,.02,446]]){
 const p=freeze({...base,tool,flute:tool==='flat'?15:12}),before=structuredClone(p),result=defaults('graphite',p);
 assert.deepEqual(p,before);assert.equal(result.feed,feed);assert.equal(result.rpm,18000);assert.equal(result.plunge,plunge);close(result.metrics.chipLoad,chipLoad,'D4 graphite adaptation');
 assert.equal(result.needsReview,false);assert.equal(result.reviewReason,'');
 assert.match(result.notes.join(' '),/55 HRC/);assert.match(result.notes.join(' '),/NÃO correspondem/);assert.match(result.notes.join(' '),/0,5D.*0,05D.*0,1D.*0,3D/);
 assert.ok(result.sources.some(source=>source.url.endsWith('#page='+page)));
 for(const operation of [...operations,undefined]){
  assert.deepEqual(getToolMaterialDefaults('graphite',{...p,operation}),result,'graphite reference belongs to the cutter, not the operation');
  const proposal=getMaterialPreset('graphite',{...p,operation}),valid=!!operation&&(tool==='flat'||['rough','parallel'].includes(operation));
  if(valid){assert.equal(proposal.blocked,undefined);assert.equal(proposal.changes.feed,feed);}else{assert.ok(proposal.blocked);assert.deepEqual(proposal.changes,{});}
 }
 mappingBlocked({...result,needsReview:true,reviewReason:'A ferramenta mudou.'},{...p,operation:'parallel'});
 // Applying still changes only fields consumed by the operation.
 for(const operation of tool==='flat'?operations:['rough','parallel']){
  const proposal=mapped(result,{...p,operation});assert.deepEqual(Object.keys(proposal.changes).sort(),expectedKeys[operation]);
  assert.equal(proposal.changes.feed,feed);assert.equal(proposal.changes.rpm,18000);
 }
}
for(const tool of ['flat','ball'])for(const diameter of [2,2.5,3,3.5,4,5,6,7,8]){
 const result=defaults('graphite',{...base,tool,diameter});assert.equal(result.needsReview,false);
 assert.ok(result.rpm<=24000&&result.feed<=3000);assert.ok(result.plunge<=150);assert.match(result.notes.join(' '),/interpolada/);
}
close(defaults('graphite',{...base,diameter:3}).metrics.chipLoad,.02125,'graphite interpolates fz between actual 2mm and 4mm rows');
assert.equal(defaults('graphite',{...base,diameter:2}).rpm,24000,'D2 reference respects spindle ceiling');
const graphiteCone=defaultBlocked('graphite',{...base,tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18});
assert.equal(graphiteCone.needsReview,true);assert.match(graphiteCone.blocked,/fabricante/);
for(const tool of ['flat','ball']){
 for(const diameter of [.5,1,1.99,8.01,20])defaultBlocked('graphite',{...base,tool,diameter});
 for(const flutes of [1,3,4,12])defaultBlocked('graphite',{...base,tool,flutes});
}
const graphiteLegacy={...base};delete graphiteLegacy.flutes;assert.equal(defaults('graphite',graphiteLegacy).feed,1080);
const graphiteMutable=defaults('graphite',{...base});graphiteMutable.sources[0].url='https://example.invalid';graphiteMutable.notes.push('changed');
const graphiteAgain=defaults('graphite',{...base});
assert.equal(new URL(graphiteAgain.sources[0].url).hostname,'data.moldino.com');
assert.ok(!graphiteAgain.notes.includes('changed'));
console.log('PASS: tool-owned material defaults, strategy/length independence, 150%/25% mapping, paired feed/RPM caps, manual records, operation compatibility, flute caps, retained entry settings and invalid/input-isolated data.');
