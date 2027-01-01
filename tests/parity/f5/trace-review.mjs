// @ts-check
// P26 and B20. Test the DXF trace generation gate before any rotary clipping.
// The Rust planar worker accepts only XYZ requests. An explicit JS-only
// control checks that adding the B20 setup still reaches the same depth gate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate} from '../../../src/cam/engine.js';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
const raw=readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',name:'trace.dxf',thickness:3}));
const dxfProfileIds=dxfPaths(model.dxf).map(path=>path.id);
const settings={operation:'trace',tool:'ball',diameter:4,flute:12,reach:16,flutes:2,plunge:150,feed:300,rpm:12000,
 marginX:3,marginY:3,bottomMargin:0,originRef:'model',originZ:'model-top',originPoint:0,
 areaMode:'dxf-profile',dxfProfileIds,direction:'x',resolution:.2,safe:6,allowance:0,step:1,
 limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const cylinder={cylinderTrace:{length:40,diameter:20.0008,offsetX:.25},rotarySides:{left:1,right:1}};
const depthError='A profundidade do traço deve caber nos limites da peça e da usinagem.';

// The two adjacent binary64 values distinguish the exact .001 mm floor
// from rounding the final Z to the program grid.
const depths=[.0002,.0009999999999999998,.001,.0010000000000000002,.0014,.002];
const setups=[
 {name:'aligned',top:0,z:[null,null,-.001,-.001,-.001,-.002]},
 {name:'offset',top:.0004,z:[null,null,0,0,-.001,-.001]}
];

export function cases(){
 const rows=[];
 assert.deepEqual(dxfProfileIds,[0,1,2,6]);
 for(const {name,top,z} of setups){
  for(const [i,depth] of depths.entries()){
   const id='trace-review-'+name+'-'+i;
   const input=structuredClone({model,p:{...settings,top,depth}});
   function plan(extra){
    return generate(structuredClone(model),structuredClone({...input.p,...extra}));
   }
   if(z[i]===null){
    assert.throws(()=>plan({}),{name:'Error',message:depthError},id);
    assert.throws(()=>plan(cylinder),{name:'Error',message:depthError},id+' JS cylinder');
    rows.push({id,input,error:depthError});
    continue;
   }
   const result=plan({});
   assert.equal(result.paths.length,4,id);
   for(const path of result.paths){
    assert(path.length>1,id);
    for(const point of path){
     assert(point.length===3&&point.every(Number.isFinite),id);
     assert.equal(point[2],z[i],id);
    }
   }
   assert.deepEqual(plan(cylinder).paths,result.paths,id+' JS before clipping');
   const expected=Object.fromEntries(Object.entries(result).filter(([key])=>
    key.startsWith('path')||['modelSize','origin','limits'].includes(key)));
   rows.push({id,input,expected});
  }
 }
 return rows;
}
