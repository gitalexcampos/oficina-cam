// @ts-check
// Reuse OCCT and the current oriented sources, never a saved picking result.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {chamferPickTargets,pickChamferGeometry} from '../../../src/cam/2d/chamfer-picking.js';
import {resolveModelContourLine} from '../../../src/cam/2d/model-lines.js';
import {cadFaceSelection} from '../../../src/geometry/selection-geometry.js';
import {sides} from './sides.mjs';
const fixtures=[
 ['plate',[[65.5,0,0],[42.75,30,0],[110.25,30,0]],[4,1,1]],
 ['rounded-pocket',[[40,10,0],[40,22,0]],[8,8]]
];
const top=[[8,0,0,100],[0,-8,0,700],[0,0,1,0]];
const inclined=[[6,4,0,150],[-3,4,-5,450],[.5,-.5,1,0]];
const far=[[.04,0,0,0],[0,-.04,0,0],[0,0,1,0]];
const project=view=>([x,y,z])=>view.map(([a,b,c,d])=>a*x+b*y+c*z+d);

export async function cases(){
 const occt=await initializeOCCT();
 const rows=[];
 for(const [name,sample,sizes] of fixtures){
  const bytes=readFileSync('tests/fixtures/chamfer-'+name+'.step');
  const mesh=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
   linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
  const {model,translationMM}=convertCADMesh(mesh,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
  const source={format:'step',step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
  const options={source,original:model,includeArcs:true};
  const {triangles,cadFaceRanges}=model;
  const ids=cadFaceRanges.map(r=>r.id);
  rows.push({id:'step-faces-'+name,input:{probe:'faces',model:{triangles,cadFaceRanges},ids},expected:cadFaceSelection(model,ids)});
  for(const kind of ['chain','edge','loop']){
   const {lines,loops}=chamferPickTargets(model,options,kind);
   const queries=[];
   const picked=[];
   function capture(view,point){
    const draw=project(view);
    const click=draw(point).slice(0,2);
    queries.push({view,click});
    try{
     picked.push(pickChamferGeometry(model,options,draw,click[0],click[1],kind));
    }catch(e){
     assert(e instanceof Error);
     picked.push({error:e.message});
    }
   }
   for(const view of [top,inclined,far]){
    for(const point of sample)capture(view,point);
    for(const point of [[0,0,0],[-100,-100,0],[40,15,0]])capture(view,point);
    for(const {a,b} of lines.slice(0,5)){
     capture(view,a);
     capture(view,a.map((x,i)=>(x+b[i])/2));
    }
   }
   if(kind==='chain'){
    assert.deepEqual(picked.slice(0,sample.length).map(q=>q.lines?.length??Number(!!q.profile)),sizes);
    const initial=picked.slice(0,sample.length);
    const lines=initial.flatMap(q=>q.lines??[]);
    const loops=initial.filter(q=>q.profile).map(q=>q.profile);
    rows.push(await sides(name,model,options,lines,loops));
   }
   const saved=[];
   for(const line of lines){
    const {a,b}=line;
    saved.push(line,{...line,a:b,b:a},{...line,id:'stale'},{...line,a:[a[0]+.001,a[1],a[2]]});
    if(!line.arc)continue;
    const {points,...arc}=line;
    const stale=structuredClone(line);
    stale.points[1][0]+=.01;
    saved.push(arc,stale,{...arc,arc:{...arc.arc,sweep:-arc.arc.sweep}});
   }
   const reopened=saved.map(line=>resolveModelContourLine(model,JSON.parse(JSON.stringify(line)),options));
   const input={probe:'step',kind,lines,loops,triangles,queries,saved};
   rows.push({id:'step-'+name+'-'+kind,input,expected:{picked,reopened}});
  }
 }
 return rows;
}
