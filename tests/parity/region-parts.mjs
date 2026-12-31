// UI-7D2980227142 / EVT-72C4176F258F · smaller windows and the whole-view snapshot.
// The expected camera values come from the running portable app, including the
// intermediate model edit. No renderer, stock or playback is emulated in Rust.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cutterProfile} from '../../src/tools/cutter.js';
import {assemblySimulationRegion} from '../../src/assembly/assembly-simulation.js';

export function compareParts({sha,hash,add,presentation}){
 const dir='artifacts/131/region-parts/reference/';
 const raw=fs.readFileSync(dir+'report.json');
 assert.equal(hash(raw),'3d76ce7f830706051b4f3fe664e5a8b43f52607c708ad518d3b9dc3a0bc99ded');
 const ref=JSON.parse(raw);
 assert.equal(ref.sha,sha);
 const collector=fs.readFileSync(new URL('./stock-region-parts.cjs',import.meta.url),'utf8');
 assert.equal(hash(collector.replaceAll('\r\n','\n')),ref.script);
 assert.deepEqual(ref.runs.map(run=>run.mode),['classic','landscape','portrait']);
 for(const run of ref.runs){
  assert.ok(run.passed);
  assert.deepEqual(run.errors,[]);
  assert.deepEqual(run.states.map(s=>s.stage),['before','i1','changed','i2','i3','returned']);
  const {size,resultSize,parts,tool:[operation,tool,diameter]}=run.info;
  const p={operation,tool,diameter};
  const radius=cutterProfile(p).radius;
  const pieces=parts.flatMap(part=>[part.id,part.min,part.max]);
  let previous;
  for(const state of run.states){
   const {id,bounds,stage,camera,saved}=state;
   const bytes=fs.readFileSync(dir+state.file);
   assert.equal(hash(bytes),state.hash);
   assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[run.width,run.height]);
   assert.deepEqual(assemblySimulationRegion({size,assemblyParts:parts},{modelSize:resultSize,p},id),bounds);
   const xy=bounds?[id,bounds.x0,bounds.x1,bounds.y0,bounds.y1].join('\t'):'whole';
   add('windows',['region',id,size,resultSize,radius,...pieces],xy);
   presentation('choices',true,parts,{stock:{region:bounds}},
    {snapshot:state,fields:[{value:id,options:state.options}]});
   // The changed stage is a user edit within i1, not another region command.
   if(previous&&stage!=='changed'){
    assert.notEqual(id,previous.id);
    add('switches',['region_view',previous.id,id,previous.camera,previous.saved??'-'],
        [camera,saved??'-'].join('\t'));
   }
   previous=state;
  }
 }
}
