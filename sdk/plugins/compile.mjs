import {execFileSync} from 'node:child_process';
import {basename,dirname,resolve} from 'node:path';

// Rust panic locations survive strip=symbols. Pass only the local source
// name and remap the compilation directory before signing the resulting bytes.
export function compileRust(file,output,{pages=4,cfg=[]}={}){
 const cwd=dirname(resolve(file));
 execFileSync('rustc',['--target','wasm32-unknown-unknown','--crate-type','cdylib',
  '-C','opt-level=s','-C','panic=abort','-C','strip=symbols',
  '-C','link-arg=-zstack-size=65536','-C','link-arg=--max-memory='+pages*65536,
  '--remap-path-prefix',cwd+'=.',...cfg.flatMap(v=>['--cfg',v]),
  basename(file),'-o',resolve(output)],{cwd});
}
