// @ts-check
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {hash} from './meter.mjs';

export function trace(sha){
 const src='artifacts/131/f1-inventory-QMYkLx/';
 const raw=readFileSync(src+'report.json');
 assert.equal(hash(raw),'2b25590547fde7d8ffbe769eb8cf2faeb7177083ca77db81fef2932f612d9f6e');
 const tests=readFileSync(src+'testes.jsonl');
 assert.equal(hash(tests),JSON.parse(raw).hashes['testes.jsonl']);
 const rows=tests.toString().trim().split('\n').map(line=>JSON.parse(line)).filter(t=>t.phase==='F2');
 const tree=execFileSync('git',['ls-tree','-rz',sha],{encoding:'utf8',windowsHide:true});
 const files=new Map(tree.trim().split('\0').map(s=>[s.split('\t')[1],s.split('\t')[0].split(' ')[2]]));
 assert.deepEqual([rows.length,rows.filter(r=>r.original==='F1').length,new Set(rows.map(r=>r.id)).size],[106,36,106]);
 const groups={};
 for(const {file,id,blob} of rows){
  assert.equal(files.get(file),blob,file);
  let route;
  if(file.startsWith('tests/auto/')||file.startsWith('tests/benchmarks/'))route='direct';
  else if(file.endsWith('/adaptive-3d-load-benchmark.mjs'))route='square';
  else if(file.endsWith('/viewport-scenarios.mjs'))route='viewport';
  else if(file.endsWith('/path-renderer.mjs'))route='F7';
  else if(file.startsWith('tests/browser/'))route='F3';
  else if(file.startsWith('benchmarks/rotary'))route='F6/F7';
  else if(file.startsWith('benchmarks/reference/')||file.endsWith('cam-compare.mjs'))route='T1/F11';
  else if(file.endsWith('machine-timing-benchmark.mjs'))route='F6';
  else route='F5';
  ((groups[route]??={})[file]??=[]).push(id);
 }
 return groups;
}
