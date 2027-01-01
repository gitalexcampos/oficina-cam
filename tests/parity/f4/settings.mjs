// Observe the fixture values produced by the pinned suite without editing it.
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
import {appSettingsSnapshot,importAppSettings,serializeAppSettings} from '../../../src/app/app-settings.js';
execFileSync('git',['diff','--exit-code','fe9df17','--','src','tests/auto/ui/app-settings.test.mjs']);
const hook=registerHooks({
 load(url,context,next){
  const result=next(url,context);
  if(!url.endsWith('/tests/auto/ui/app-settings.test.mjs'))return result;
  return {...result,source:Buffer.from(result.source).toString()+'\nexport {memory,captured,empty,invalids};'};
 }
});
const {memory,captured,empty,invalids}=await import('../../auto/ui/app-settings.test.mjs');
hook.deregister();
export const runs=[empty,captured,{...captured,posts:[],preferences:{...captured.preferences,defaultUnit:'in',askStlUnit:true}}].map(data=>{
 const raw=serializeAppSettings(data);
 const storage=memory([['oficina-cam.language.v1','tr'],['oficina-cam.custom-posts.v1','[]']]);
 const before=appSettingsSnapshot(storage);
 const {counts}=importAppSettings(storage,raw,{expectedSnapshot:before});
 return {before,raw,after:appSettingsSnapshot(storage),counts:Object.values(counts)};
});
if(import.meta.main)process.stdout.write('\nF4_SETTINGS='+JSON.stringify({runs,invalids}));
