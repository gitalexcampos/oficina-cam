import {execFileSync} from 'node:child_process';
for(const name of ['geometry','indexed-limits','demo','project','nc','loader','volume','simulation','simulation-probe','stock-contact','renderer','machine','collisions','avoidance','hardware','guards','text','trace-collisions','trace-plan','trace-project','trace-simulation','surface','finish-plan','finish-project','finish-simulation','rough','rest','rough-simulation','rough-plan','regions','region-plan']){
 execFileSync(process.execPath,['rotary-'+name+'.test.mjs'],{stdio:'inherit'});
}
