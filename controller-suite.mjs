import {execFileSync} from 'node:child_process';
for(const name of ['post-processors','controller-planar','mach4-program','controller-rotary','post-project']){
 execFileSync(process.execPath,[name+'.test.mjs'],{stdio:'inherit'});
}
