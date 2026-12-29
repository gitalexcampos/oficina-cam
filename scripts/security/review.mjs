// @ts-check
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {report,scan} from './changes.mjs';

export function decide(result,manual){
 if(result==='block')return ['failure','Critical finding. Correct the change and push a new commit.'];
 if(result==='clean')return ['success','No indicators in the new changes.'];
 if(result==='review'&&manual)return ['success','Owner reviewed these changes at this exact SHA.'];
 if(result==='review')return ['failure','Sensitive changes. Review the report and confirm the SHA in Security review.'];
 throw Error('Unknown scan result');
}

// Accept only the four metadata fields needed from Actions. Never read the raw event or contributor files.
export function reviewEvent(env){
 const {REVIEW_SHA:sha,REVIEW_PR:pr,CI_EVENT:event,CI_PATH:path}=env;
 if(pr&&!/^[1-9][0-9]{0,9}$/.test(pr))throw Error('Invalid PR number');
 if(env.GITHUB_EVENT_NAME==='workflow_dispatch'){
  if(!pr)throw Error('Missing PR number');
  return {inputs:{sha,pr}};
 }
 return {workflow_run:{event,path,head_sha:sha,pull_requests:pr?[{number:Number(pr)}]:[]}};
}

export async function review(env,event,request=fetch,verify=verifyGit){
 const repo=env.GITHUB_REPOSITORY;
 if(repo!=='gitalexcampos/oficina-cam'||env.GITHUB_REF!=='refs/heads/main')throw Error('Expected the protected main branch');
 const manual=env.GITHUB_EVENT_NAME==='workflow_dispatch';
 const owner=repo.split('/')[0];
 if(manual&&(env.GITHUB_ACTOR!==owner||env.GITHUB_TRIGGERING_ACTOR!==owner))throw Error('Owner review required');
 const ci=event.workflow_run;
 if(!manual&&(env.GITHUB_EVENT_NAME!=='workflow_run'||ci.event!=='pull_request'||ci.path!=='.github/workflows/ci.yml'))
  throw Error('Unexpected event');
 const sha=manual?event.inputs.sha:ci.head_sha;
 if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Invalid commit');
 async function api(path,payload=undefined){
  const response=await request('https://api.github.com/repos/'+repo+'/'+path,{
   method:payload?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(30000),
   headers:{Authorization:'Bearer '+env.GH_TOKEN,'Content-Type':'application/json'},
   body:payload?JSON.stringify(payload):undefined
  });
  if(!response.ok)throw Error('GitHub API status '+response.status);
  return response.json();
 }
 const number=manual?Number(event.inputs.pr):ci.pull_requests?.[0]?.number;
 let pr;
 if(number&&Number.isSafeInteger(number))pr=await api('pulls/'+number);
 else if(!manual){
  // GitHub can omit pull_requests on forks. Resolve by actual head, not a supplied branch name.
  const matches=(await api('commits/'+sha+'/pulls')).filter(p=>p.head.sha===sha&&p.state==='open'&&p.base.ref==='main');
  if(matches.length===1)pr=matches[0];
 }
 if(!pr||pr.state!=='open'||pr.head.sha!==sha||pr.base.ref!=='main'||pr.base.repo.full_name!==repo){
  if(manual)throw Error('PR or SHA changed');
  console.log('No current open PR for this revision.');
  return;
 }
 const context='Security review';
 const target_url='https://github.com/'+repo+'/actions/runs/'+env.GITHUB_RUN_ID;
 const post=(state,description)=>api('statuses/'+sha,{state,description,context,target_url});
 // A new run must never clear a critical finding merely because someone approved a previous commit.
 await post('pending','Inspecting changes using the protected main branch.');
 try{
  const result=verify(pr,sha,repo);
  const [state,description]=decide(result,manual);
  console.log('PR',pr.number,sha,description);
  await post(state,description);
  return state;
 }catch(error){
  await post('error','Unable to verify the changes. Inspect the review run.');
  throw error;
 }
}

function verifyGit(pr,sha,repo){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',env:{PATH:process.env.PATH,GIT_TERMINAL_PROMPT:'0'}}).trim();
 const base=git('rev-parse','HEAD');
 if(base!==pr.base.sha)throw Error('Base changed. Run the review on main again.');
 const ref='refs/pull/'+pr.number+'/head';
 git('fetch','--no-tags','https://github.com/'+repo+'.git',ref);
 if(git('rev-parse','FETCH_HEAD')!==sha)throw Error('PR changed');
 return report(scan(base,sha));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const event=reviewEvent(process.env);
 const state=await review(process.env,event);
 if(state&&state!=='success')process.exitCode=1;
}
