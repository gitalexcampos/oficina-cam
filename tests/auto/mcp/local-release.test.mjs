import test from 'node:test';
import assert from 'node:assert/strict';
import {sealProgram,startLocalReview} from '../../../src/application/local-release.js';
import {reviewRelease} from '../../../src/desktop/mcp-release-review.js';

// Deliberately synthetic. Production P01 evidence cannot be made complete
// by a client, checkbox, host setting or serialized document.
const example='Synthetic UTF-8 fixture · 0.001 mm\nNo executable program.\n';
async function fixture(changes={}){
 const approved={approved:true,operator:'Test operator'};
 const seal=await sealProgram(example),session=new AbortController();
 const receipt={releaseId:'R1',expiresAt:10,status:'awaiting_operator',blockers:[],findings:[]};
 let time=1,valid=true,picked=0,written=0,staged,shown=0;
 const records=[],done=Promise.withResolvers();
 const writer={
  async write(value){staged=value;changes.staging?.(f);},
  async close(){written++;if(changes.fail)throw Error('private folder');},
  async abort(){staged=null;}
 };
 const ports={
  reviewRelease:async data=>{
   shown++;assert.equal(data.program,example);assert.equal(data.sha256,seal.sha256);
   changes.review?.(f);return changes.decline?null:approved;
  },
  pickRelease:async()=>{picked++;changes.picking?.(f);return changes.cancel?null:{createWritable:async()=>writer};},
  recordRelease:row=>{
   records.push(row);
   if(!['approved','consumed'].includes(row.status))done.resolve();
  }
 };
 const check=()=>{if(!valid)throw Error('stale');};
 const f={session,receipt,seal,records,stale:()=>{valid=false;},expire:()=>{time=10;},corrupt:()=>seal.bytes[1]++};
 changes.before?.(f);
 const review=startLocalReview({ports,now:()=>time,signal:session.signal,check,receipt,details:{audit:{version:'test'}},seal});
 await done.promise;
 return {...f,shown,picked,written,staged,review};
}

test('One deliberate local decision writes the exact sealed bytes once and retains only a bounded audit record',async()=>{
 const f=await fixture();
 assert.equal(f.receipt.status,'written');
 assert.deepEqual(new Uint8Array(await f.staged.arrayBuffer()),new TextEncoder().encode(example));
 f.review.refresh();f.review.revoke();f.session.abort();
 assert.equal(f.picked,1);assert.equal(f.written,1);
 assert.deepEqual(f.records.map(r=>r.status),['approved','consumed','written']);
 for(const row of f.records){
  assert.equal(row.operator,'Test operator');assert.equal(row.sha256,f.seal.sha256);
  assert.equal(row.version,'test');assert.equal(row.at,1);
 }
 assert.ok(f.seal.bytes.every(n=>n===0));
 assert.doesNotMatch(JSON.stringify([f.records,f.receipt]),/UTF-8|fixture|token|folder/);
});

test('Tampering, changed resource, expiry, cancellation, refusal, stale session and write failure are final',async()=>{
 for(const [changes,status,picks] of [
  [{before:f=>f.corrupt()},'failed',0],
  [{review:f=>f.corrupt()},'failed',0],
  [{picking:f=>f.corrupt()},'failed',1],
  [{staging:f=>f.corrupt()},'failed',1],
  [{review:f=>f.stale()},'revoked',0],
  [{picking:f=>f.session.abort()},'revoked',1],
  [{staging:f=>f.stale()},'revoked',1],
  [{staging:f=>f.expire()},'expired',1],
  [{cancel:true},'cancelled',1],[{decline:true},'refused',0],[{fail:true},'failed',1],
  [{before:f=>{f.receipt.status='blocked';f.receipt.blockers=['MACHINE_ZERO'];}},'blocked',0]
 ]){
  const f=await fixture(changes);
  assert.equal(f.picked,picks);assert.equal(f.receipt.status,status);
  assert.equal(f.written,changes.fail?1:0);
  if(changes.before&&status==='failed')assert.equal(f.shown,0);
  assert.ok(f.seal.bytes.every(n=>n===0));
  assert.doesNotMatch(JSON.stringify(f.records),/private folder|UTF-8/);
 }
});

test('Narrow program viewport displays the first, scrolled and last lines with a fixed scale and no DOM text',async()=>{
 const painted=[],nodes=[],session=new AbortController();
 const ctx={clearRect(){painted.length=0;},fillText(value,x,y){painted.push({value,x,y});}};
 function createElement(tag){
  const node={tag,children:[],scrollTop:0,style:{},setAttribute(){},append(...items){this.children.push(...items);},
   getContext:()=>ctx,showModal(){this.open=true;},focus(){},remove(){}};
  nodes.push(node);return node;
 }
 const doc={createElement,getElementById:()=>null,body:createElement('body')};
 const lines=Array.from({length:389},(_,i)=>i+' · 0.001 mm '+'.'.repeat(90));
 const done=reviewRelease(doc,{program:lines.join('\n'),sha256:'digest',blocked:true,sequence:[],checks:[],summary:{},
  fabrication:{stock:{size:[1,2,3]},support:{}},audit:{},findings:[],blockers:['MACHINE_ZERO'],expiresAt:1000},session.signal);
 const box=nodes.find(n=>n.onscroll),canvas=nodes.find(n=>n.tag==='canvas');
 assert.match(canvas.style.cssText,/height:180px/);
 assert.match(canvas.style.cssText,new RegExp('width:'+canvas.width+'px'));
 assert.ok(canvas.width>=900);assert.match(box.style.cssText,/overflow:auto/);
 assert.equal(painted.length,10);assert.ok(painted[0].value.endsWith(lines[0]));
 box.scrollTop=900;box.onscroll();
 assert.ok(painted[0].value.endsWith(lines[50]));
 box.scrollTop=389*18-165;box.onscroll();
 assert.ok(painted.at(-1).value.endsWith(lines.at(-1)));
 assert.ok(nodes.every(n=>!n.textContent?.includes('0.001 mm')));
 session.abort();await done;assert.equal(canvas.width,0);
});
