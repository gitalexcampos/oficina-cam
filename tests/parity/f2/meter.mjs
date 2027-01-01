// @ts-check
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
import {createHash} from 'node:crypto';

export const hash=b=>createHash('sha256').update(b).digest('hex');
export function channel(file,args){
 const child=spawn(file,args,{windowsHide:true,stdio:['pipe','pipe','inherit']});
 const done=once(child,'exit');
 const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
 return {
  pid:child.pid,
  async read(line){
   if(line!==undefined)child.stdin.write(line+'\n');
   const row=await lines.next();
   assert.ok(!row.done,file+' ended early');
   return row.value;
  },
  async close(){
   child.stdin.end();
   assert.equal((await done)[0],0);
  }
 };
}

// Windows only. Read process counters outside frame timers. Never persist PIDs.
export function monitor(){
 const source=`
 $ErrorActionPreference='Stop'
 while ($null -ne ($line=[Console]::ReadLine())) {
   $row=foreach ($number in $line.Split(',')) {
     try {
       $proc=[Diagnostics.Process]::GetProcessById([int]$number)
       [pscustomobject]@{id=$proc.Id; cpu=$proc.TotalProcessorTime.TotalMilliseconds; rss=$proc.WorkingSet64}
     } catch [ArgumentException] { continue }
   }
   [Console]::WriteLine((ConvertTo-Json -InputObject @($row) -Compress))
 }`;
 const ps=channel('pwsh.exe',['-NoProfile','-NonInteractive','-Command',source]);
 async function snapshot(scope){
  if(scope===process.pid){
   const {user,system}=process.cpuUsage();
   return [{id:scope,cpu:(user+system)/1000,rss:process.memoryUsage.rss()}];
  }
  const ids=typeof scope==='number'?[scope]:(await scope.send('SystemInfo.getProcessInfo')).processInfo.map(p=>p.id);
  assert.ok(ids.length && ids.every(id=>Number.isInteger(id)&&id>0));
  return JSON.parse(await ps.read(ids.join(',')));
 }
 return {
  close:ps.close,
  async batch(scope,run){
   const before=await snapshot(scope);
   const output=await run();
   const after=await snapshot(scope);
   const stable=after.filter(a=>before.some(b=>a.id===b.id));
   assert.ok(stable.length);
   const mib=row=>row.reduce((s,x)=>s+x.rss,0)/1048576;
   const cpu=stable.reduce((s,x)=>s+x.cpu-before.find(y=>y.id===x.id).cpu,0);
   return {cpuMs:cpu,beforeMiB:mib(before),afterMiB:mib(after),processes:stable.length,
    changed:before.length+after.length-2*stable.length,...output};
  }
 };
}
