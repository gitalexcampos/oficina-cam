import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {inspect,scan} from '../../scripts/security/changes.mjs';
import {decide,review,reviewEvent} from '../../scripts/security/review.mjs';

test('sensitive diffs require owner review and critical findings cannot be approved',()=>{
 for(const file of ['.github/workflows/ci.yml','tools/extra.dll','src-tauri/permissions/test.toml',
  'scripts/security/review.mjs','src/safety/fixtures.js','scripts/release/package.mjs','build.rs','tests/security/test.mjs'])
  assert.ok(inspect(file,[]).review.length,file);
 for(const line of ['fetch(destination)','Command::new(name)','process.env.KEY','atob(data)','child_process.exec(command)'])
  assert.ok(inspect('file.js',[line]).review.length,line);
 assert.ok(inspect('package.json',['"postinstall": "placeholder"']).review.length);
 assert.ok(inspect('file',null).review.length);
 assert.ok(inspect('file',[],'120000').review.length);
 // Non-executable fragments, no URLs, payloads, secrets or external commands.
 for(const parts of [['-----BEGIN','PRIVATE KEY-----'],['curl','placeholder','|','sh'],['pwsh','-enc','placeholder']])
  assert.ok(inspect('example',[parts.join(' ')]).block.length);
 assert.deepEqual(inspect('main.js',['const total=2;']),{review:[],block:[]});
 assert.equal(decide('clean',false)[0],'success');
 assert.equal(decide('review',false)[0],'failure');
 assert.equal(decide('review',true)[0],'success');
 assert.equal(decide('block',true)[0],'failure');
 assert.throws(()=>decide('missing',true));
});

test('compare git objects without running changed scripts, following links or trusting patch filenames',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'ofcam-check-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
 git('init','-q');
 const save=()=>{
  git('add','.');
  git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','fixture');
  return git('rev-parse','HEAD');
 };
 const put=(file,body)=>writeFileSync(join(cwd,file),body);
 put('prior.js','fetch(destination)\n');
 put('new.js','// safe\n');
 const base=save();
 put('prior.js','fetch(destination)\n// safe\n');
 put('new.js','// safe\nspawn(placeholder)\n');
 put('binary',Buffer.from([0,1,2]));
 put('file with spaces','atob(data)');
 const head=save();
 const rows=scan(base,head,cwd);
 assert.deepEqual(rows.map(row=>row.file),['binary','file with spaces','new.js']);
 assert.deepEqual(rows[2].review,['process invocation']);
 assert.throws(()=>scan('--not-a-ref',head,cwd));
});
test('privileged gate only publishes against the exact PR head, including a fork without PR metadata',async()=>{
 const repo='gitalexcampos/oficina-cam',sha='b'.repeat(40);
 const env={GITHUB_REPOSITORY:repo,GITHUB_REF:'refs/heads/main',GITHUB_EVENT_NAME:'workflow_run'};
 const pr={number:12,state:'open',base:{ref:'main',repo:{full_name:repo}},head:{sha}};
 const event={workflow_run:{event:'pull_request',path:'.github/workflows/ci.yml',head_sha:sha}};
 assert.deepEqual(reviewEvent({...env,REVIEW_SHA:sha,CI_EVENT:'pull_request',CI_PATH:event.workflow_run.path}).workflow_run.pull_requests,[]);
 assert.equal(reviewEvent({...env,REVIEW_SHA:sha,REVIEW_PR:'12'}).workflow_run.pull_requests[0].number,12);
 assert.throws(()=>reviewEvent({...env,REVIEW_PR:'12/commits'}),/Invalid PR/);
 const states=[];
 const request=async(url,opts)=>{
  if(opts.method==='POST'){
   assert.ok(url.endsWith('/statuses/'+sha));
   const payload=JSON.parse(opts.body);
   assert.equal(payload.context,'Security review');
   states.push(payload.state);
   return Response.json({});
  }
  return Response.json(url.endsWith('/pulls/12')?pr:[pr]);
 };
 assert.equal(await review(env,event,request,()=> 'clean'),'success');
 assert.equal(await review(env,event,request,()=> 'review'),'failure');
 const manual={...env,GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_ACTOR:'gitalexcampos',GITHUB_TRIGGERING_ACTOR:'gitalexcampos'};
 const input=reviewEvent({...manual,REVIEW_PR:'12',REVIEW_SHA:sha});
 await assert.rejects(review({...manual,GITHUB_TRIGGERING_ACTOR:'contributor'},input,request),/Owner/);
 await assert.rejects(review({...manual,GITHUB_REF:'refs/heads/other'},input,request),/protected/);
 await assert.rejects(review(manual,{inputs:{pr:'12',sha:'c'.repeat(40)}},request),/changed/);
 assert.equal(await review(manual,input,request,()=> 'review'),'success');
 assert.equal(await review(manual,input,request,()=> 'block'),'failure');
 await assert.rejects(review(env,event,request,()=>{throw Error('cannot scan');}),/cannot scan/);
 assert.deepEqual(states,['pending','success','pending','failure','pending','success','pending','failure','pending','error']);
});
