import {execFileSync} from 'node:child_process';
for(const name of ['geometry','project','nc','loader','volume','simulation','renderer']){
 execFileSync(process.execPath,['rotary-'+name+'.test.mjs'],{stdio:'inherit'});
}
