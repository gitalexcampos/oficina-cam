import assert from 'node:assert/strict';
import {getMaterialPreset} from './dist/material-presets.js';

const base={
 operation:'adaptive3d',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,
 feed:1800,plunge:300,rpm:15000,step:.1,depth:10,adaptiveLoad:1.6,
 adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,
 tolerance:.01,resolution:.5,resolutionMode:'adaptive',pathControl:'continuous',
 allowance:.2,top:0,bottomMargin:0,marginX:0,marginY:0,safe:45,
 areaMode:'faces',selectedFaces:{triangles:[3,6,7]},toolNumber:1
};
const materials=['softwood','plywood','hardwood','aluminum'];
const operations=['face','rough','adaptive3d','contours2d','parallel'];
const tools=['flat','ball','tapered-ball'];
const expectedKeys={
 face:['feed','plunge','rpm','step'],
 rough:['depth','feed','plunge','rpm','step'],
 adaptive3d:['adaptiveFineStep','adaptiveHelixDiameter','adaptiveLoad','adaptiveRampAngle','depth','feed','plunge','rpm'],
 contours2d:['feed','plunge','rpm','step'],
 parallel:['feed','plunge','rpm','step']
};
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;}
function close(actual,expected,label){assert.ok(Math.abs(actual-expected)<=1e-9,`${label}: expected ${expected}, got ${actual}`);}
function accepted(material,p=base,options){
 const snapshot=structuredClone(p),settings=options===undefined?undefined:structuredClone(options);
 freeze(p);if(options)freeze(options);
 const result=getMaterialPreset(material,p,options);
 assert.equal(result.blocked,undefined,`${material}/${p.operation}/${p.tool}: ${result.blocked}`);
 assert.deepEqual(p,snapshot,'consulting a preset must not modify current operation parameters');
 assert.deepEqual(options,settings,'consulting a preset must not modify caller options');
 assert.deepEqual(Object.keys(result.changes).sort(),expectedKeys[p.operation],'only parameters consumed by this operation may be proposed');
 for(const value of Object.values(result.changes))assert.ok(Number.isFinite(value)&&value>0,'all proposed numeric values must be usable');
 assert.ok(result.label&&result.context);assert.ok(result.notes.length>0&&result.notes.every(note=>typeof note==='string'&&note.length>0));
 assert.ok(result.sources.length>0&&result.sources.every(source=>/^https:\/\//.test(source.url)&&source.title));
 close(result.metrics.chipLoad,result.changes.feed/(result.changes.rpm*result.metrics.flutes),'reported chip load');
 if(result.changes.depth!==undefined){assert.ok(result.changes.depth<=p.flute+1e-9);assert.ok(result.changes.depth<=(p.reach??p.flute)+1e-9);}
 if(p.operation==='adaptive3d'){
  assert.ok(result.changes.adaptiveFineStep<=result.changes.depth);
  assert.ok(result.changes.adaptiveLoad<=p.diameter*.8);
  assert.ok(result.changes.adaptiveHelixDiameter<=p.diameter*.8);
  assert.ok(result.changes.adaptiveRampAngle<=10);
 }else assert.ok(result.changes.step<=p.diameter*.8);
 return result;
}
function blocked(material,p,options){
 const snapshot=structuredClone(p),result=getMaterialPreset(material,p,options);
 assert.equal(typeof result.blocked,'string');assert.ok(result.blocked.length>0);
 assert.deepEqual(result.changes,{},'unsupported or malformed cases must never return partial proposed settings');
 assert.deepEqual(p,snapshot,'blocked lookup must also preserve the current operation');
 return result;
}

// Exercise the entire material/operation/geometry matrix. Roughing and facing
// are square-end only; a cone has no generic aluminum recipe.
let supported=0,unsupported=0;
for(const material of materials)for(const operation of operations)for(const tool of tools){
 const p={...base,operation,tool,...(tool==='tapered-ball'?{diameter:1,flute:20,taperAngle:4.18}:{})};
 if(tool==='flat'||operation==='parallel'&&(tool==='ball'||material!=='aluminum')){accepted(material,p);supported++;}
 else{blocked(material,p);unsupported++;}
}
assert.equal(supported,27);assert.equal(unsupported,33);

// User's default D4, 15mm cutting length, 40mm mounted reach: these are shallow
// starting points for this contour algorithm, not 150%-diameter HSM cuts.
for(const [material,load,depth,feed,rpm] of [
 ['softwood',1,1,1920,16000],['plywood',.8,.7,1800,15000],
 ['hardwood',.6,.4,1440,15000],['aluminum',.4,.2,600,15000]
]){
 const result=accepted(material,{...base});
 close(result.changes.adaptiveLoad,load,`${material} lateral engagement`);
 close(result.changes.depth,depth,`${material} axial step`);
 assert.equal(result.changes.feed,feed);assert.equal(result.changes.rpm,rpm);
 assert.match(result.notes.join(' '),/engajamento constante/);
 assert.match(result.notes.join(' '),/40 mm/);
}

// fz is feed/(RPM*edges). One to four supported cutting edges changes feed
// proportionally, without altering speed or depth; an explicit option wins.
const one=accepted('softwood',{...base,flutes:1}),two=accepted('softwood',{...base,flutes:2});
const three=accepted('softwood',{...base,flutes:3}),four=accepted('softwood',{...base,flutes:4});
assert.equal(two.changes.feed,one.changes.feed*2);assert.equal(three.changes.feed,one.changes.feed*3);assert.equal(four.changes.feed,one.changes.feed*4);
for(const result of [one,two,three,four]){close(result.metrics.chipLoad,.06,'D4 softwood fz');assert.equal(result.changes.rpm,16000);assert.equal(result.changes.depth,1);}
const legacy={...base};delete legacy.flutes;assert.equal(accepted('softwood',legacy).metrics.flutes,2);
assert.equal(accepted('softwood',{...base},{flutes:3}).changes.feed,three.changes.feed);
assert.equal(accepted('softwood',{...base,diameter:3.5}).changes.feed,1760,'diameter interpolation remains metric');

// The spherical tip, not the body of the taper, sets lateral spacing. Existing
// cone geometry and 40mm reach are never replaced by the smaller tip diameter.
for(const [material,feed,step] of [['softwood',1080,.1],['plywood',900,.08],['hardwood',720,.06]]){
 const p={...base,operation:'parallel',tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18};
 const result=accepted(material,p);
 assert.equal(result.changes.feed,feed);assert.equal(result.changes.rpm,18000);close(result.changes.step,step,'cone tip stepover');
 assert.match(result.notes.join(' '),/diâmetro da ponta/);assert.match(result.notes.join(' '),/desbaste prévio/);
 assert.ok(!('depth' in result.changes)&&!('reach' in result.changes)&&!('taperAngle' in result.changes));
}
assert.equal(accepted('softwood',{...base,operation:'parallel',tool:'ball'}).changes.feed,1536);

// Long reach reduces only the proposed cutting depth. Actual mounting geometry
// remains unchanged, and a shorter cutting edge caps all axial suggestions.
const short=accepted('softwood',{...base,reach:16}),medium=accepted('softwood',{...base,reach:20}),long=accepted('softwood',{...base,reach:40});
assert.equal(short.changes.depth,2);assert.equal(medium.changes.depth,1.5);assert.equal(long.changes.depth,1);
assert.equal(long.changes.feed,short.changes.feed);
for(const operation of ['rough','adaptive3d']){
 const result=accepted('softwood',{...base,operation,flute:.25,reach:4});
 assert.equal(result.changes.depth,.25);
}
const unmeasured={...base};delete unmeasured.reach;
assert.match(accepted('softwood',unmeasured).notes.join(' '),/Comprimento livre não informado/);
assert.equal(accepted('softwood',{...base,operation:'rough'}).changes.feed,1632);

// Facing preserves the stock-top skim. Finishing presets must not change
// hidden roughing depths, Z bounds, stock allowances, selection or resolution.
for(const operation of ['face','contours2d','parallel']){
 const result=accepted('softwood',{...base,operation});
 for(const key of ['depth','adaptiveLoad','adaptiveFineStep','top','bottom','allowance','safe','resolution','tolerance','pathControl','areaMode','selectedFaces','tool','diameter','flute','flutes','reach','toolNumber'])assert.ok(!(key in result.changes),`${operation} must not propose ${key}`);
}
assert.match(accepted('softwood',{...base,operation:'face'}).notes.join(' '),/sem descida/);
assert.match(accepted('softwood',{...base,operation:'contours2d'}).notes.join(' '),/altura fixa/);

// Repeated lookup remains independent after a caller changes its result.
const first=accepted('softwood',{...base});first.changes.feed=1;first.notes.push('caller-owned note');
assert.equal(getMaterialPreset('softwood',base).changes.feed,1920);
assert.ok(!getMaterialPreset('softwood',base).notes.includes('caller-owned note'));

for(const material of ['',null,undefined,'steel','constructor','__proto__'])blocked(material,{...base});
for(const operation of ['',undefined,'unknown','constructor','__proto__'])blocked('softwood',{...base,operation});
for(const tool of ['',undefined,'drill','constructor','__proto__'])blocked('softwood',{...base,tool});
for(const p of [null,undefined,{},[]])blocked('softwood',p);
for(const diameter of [0,-1,1.99,8.01,NaN,Infinity,'4'])blocked('softwood',{...base,diameter});
for(const flute of [0,-1,2001,NaN,Infinity,'15'])blocked('softwood',{...base,flute});
for(const reach of [0,-1,14.9,2001,NaN,Infinity,'40'])blocked('softwood',{...base,reach});
for(const flutes of [0,-1,1.5,13,NaN,Infinity,'2',null])blocked('softwood',{...base,flutes});
for(const flutes of [0,1.5,13,'2',null])blocked('softwood',{...base},{flutes});
blocked('softwood',{...base,flutes:5});blocked('aluminum',{...base,flutes:4});
for(const diameter of [.49,2.01])blocked('softwood',{...base,operation:'parallel',tool:'tapered-ball',diameter,taperAngle:4.18});
for(const taperAngle of [0,-1,10.1,Infinity,NaN,undefined])blocked('softwood',{...base,operation:'parallel',tool:'tapered-ball',diameter:1,taperAngle});
for(const flutes of [1,3,4])blocked('softwood',{...base,operation:'parallel',tool:'tapered-ball',diameter:1,taperAngle:4.18,flutes});
blocked('softwood',{...base,operation:'parallel',tool:'tapered-ball',diameter:1,flute:.1,taperAngle:4.18});

console.log('Material presets: full compatibility matrix, operation-only updates, unit math, edge count, default cutters, reach/cutting-length caps, invalid data and input isolation OK.');
