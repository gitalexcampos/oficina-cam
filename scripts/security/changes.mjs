// @ts-check
// Read Git objects, never check out or import code from an untrusted PR.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const protectedPath=/^(?:\.github\/|(?:scripts|tests)\/(?:security|release|build)\/|tests\/auto\/(?:safety|release)\/)/i;
const safety=/^(?:src\/(?:safety\/|desktop\/(?:agent|mcp|desktop-updater)|plugins\/)|benchmarks\/reference\/)/i;
const native=/^src-tauri\/(?:capabilities\/|permissions\/|tauri.*\.json|src\/.*(?:mcp|agent|updat|permission)|build\.rs)/i;
const automation=/(?:^|\/)(?:build\.rs|\.cargo\/config(?:\.toml)?|\.npmrc|\.gitattributes|\.gitmodules|CODEOWNERS)$/i;
const executable=/\.(?:dll|exe|msi|so|dylib|node|wasm|com|bat|cmd|ps1|vbs|scr|zip|7z|jar|AppImage|deb|dmg)$/i;
const maxFile=8*1024*1024;
const checks=[
 ['process invocation',/\b(?:exec(?:Sync|File|FileSync)?|spawn(?:Sync)?|Command::new|powershell|pwsh|cmd\.exe|Start-Process)\b/i],
 ['network output',/\b(?:fetch|WebSocket|sendBeacon|XMLHttpRequest|reqwest|TcpStream|Invoke-WebRequest|curl|wget)\b/i],
 ['credentials or host data',/(?:\.ssh\b|\.aws\b|\.npmrc\b|Login Data|keychain|credential|process\.env|std::env|secrets\.)/i],
 ['dynamic or encoded code',/(?:\b(?:eval|Function|atob|fromCharCode|fromBase64String)\s*\(|[a-z\d+/]{240}|(?:\\x[\da-f]{2}){8})/i],
 ['persistent execution',/\b(?:schtasks|crontab|RunOnce|StartupFolder|launchagents|systemctl)\b/i],
 ['security control',/(?:allowlist|capabilit|authorized|bypass|executionpolicy|disable.*(?:guard|scan|protection))/i]
];
const critical=[
 ['private key material',/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
 ['encoded shell command',/\b(?:powershell|pwsh)(?:\.exe)?\b[^\n]{0,300}\s-(?:enc|encodedcommand)\s+\S+/i],
 ['download piped into a shell',/\b(?:curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^|]{0,500}\|\s*(?:sh|bash|iex|Invoke-Expression)\b/i],
 ['antivirus tampering',/\b(?:Set|Add)-MpPreference\b[^\n]{0,300}-(?:Exclusion|Disable)/i]
];

export function inspect(path,lines,mode='100644'){
 const block=new Set(),review=new Set();
 if([protectedPath,safety,native,automation].some(re=>re.test(path)))review.add('protected file');
 if(executable.test(path)||mode==='100755')review.add('executable or archive');
 if(mode==='120000'||mode==='160000')review.add('link or submodule');
 if(lines===null){
  review.add('binary or oversized file');
 }else{
  const added=lines.join('\n');
  if(/(^|\/)package(-lock)?\.json$/i.test(path)&&
    /"(?:preinstall|install|postinstall|prepare|prepublish|hasInstallScript)"\s*:/i.test(added))review.add('install hook');
  if(/(^|\/)(?:package(-lock)?\.json|Cargo\.(?:lock|toml))$/i.test(path)&&
   /(?:git\+|file:|git\s*=|https?:\/\/(?!registry\.npmjs\.org\/|github\.com\/rust-lang\/crates\.io-index))/i.test(added))
   review.add('dependency source');
  for(const [label,pattern] of critical)if(pattern.test(added))block.add(label);
  for(const [label,pattern] of checks)if(pattern.test(added))review.add(label);
 }
 return {block:[...block],review:[...review]};
}

export function scan(base,head,cwd=process.cwd()){
 if(![base,head].every(s=>/^[a-f0-9]{40}$/.test(s)))throw Error('Expected two commit SHAs');
 const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:32*1024*1024,timeout:30000});
 const ancestor=git('merge-base',base,head).toString().trim();
 const raw=git('diff','--raw','-z','--no-renames','--no-abbrev',ancestor,head).toString('utf8').split('\0');
 const results=[];
 let budget=64*1024*1024;
 for(let i=0;i<raw.length-1;i+=2){
  const [,mode,oldId,newId,status]=raw[i].split(' ');
  const file=raw[i+1];
  let lines=[];
  if(status!=='D'&&mode!=='160000'){
   const size=Number(git('cat-file','-s',newId));
   if(size>maxFile||size>budget)lines=null;
   else{
    budget-=size;
    if(status==='A'||status==='T'){
     const blob=git('cat-file','blob',newId);
     lines=blob.includes(0)?null:blob.toString('utf8').split('\n');
    }else{
     const patch=git('diff','--no-color','--no-ext-diff','--no-textconv','-U0',oldId,newId).toString('utf8');
     lines=/^Binary files /m.test(patch)?null:patch.split('\n').slice(4).filter(l=>l.startsWith('+')).map(l=>l.slice(1));
    }
   }
  }
  const result=inspect(file,lines,mode);
  if(result.block.length||result.review.length)results.push({file,...result});
 }
 return results;
}

export function report(results){
 for(const row of results){
  // Never echo source snippets, tokens or runner commands from contributor files.
  const name=JSON.stringify(row.file).replaceAll('%','_').replaceAll(':','_').replaceAll('##','__');
  console.log(name,'|',row.block.length?'BLOCK':'REVIEW',row.block.concat(row.review).join(', '));
 }
 if(results.some(row=>row.block.length))return 'block';
 return results.length?'review':'clean';
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const state=report(scan(process.argv[2],process.argv[3]));
 console.log('Change inspection:',state);
 if(state==='block')process.exitCode=1;
}
