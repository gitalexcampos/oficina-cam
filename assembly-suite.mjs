// Keep npm test below cmd.exe's command length limit on Windows.
import {execFileSync} from 'node:child_process';
for(const test of ['assembly','assembly-project','assembly-view','assembly-i18n','assembly-solidcraft','assembly-cam','assembly-targets','assembly-machining','assembly-cad','assembly-machining-cad','assembly-simulation','assembly-clearance','assembly-kernel','assembly-packing']){
 execFileSync(process.execPath,[test+'.test.mjs'],{stdio:'inherit'});
}
