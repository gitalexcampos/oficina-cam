// Controller dialect only: never fit, simplify or change the planned motion.
// GRBL 1.1: github.com/gnea/grbl/blob/master/grbl/gcode.c
// LinuxCNC: linuxcnc.org/docs/html/gcode/g-code.html and m-code.html
export const postProcessors=Object.freeze([
 Object.freeze({id:'mach3',name:'Mach3',extension:'tap',supportsToolChanges:true}),
 Object.freeze({id:'grbl',name:'GRBL 1.1',extension:'nc',supportsToolChanges:false}),
 Object.freeze({id:'linuxcnc',name:'LinuxCNC',extension:'ngc',supportsToolChanges:false}),
]);
export function getPostProcessor(id='mach3'){
 const post=postProcessors.find(item=>item.id===id);
 if(!post)throw Error('Pós-processador inválido. Escolha Mach3, GRBL ou LinuxCNC.');
 return post;
}
export function linuxCncBlendTolerance(p){
 const tolerance=typeof p.meshTolerance==='number'&&Number.isFinite(p.meshTolerance)&&p.meshTolerance>0?Math.min(.01,p.meshTolerance):.01;
 // Never round P upward beyond the allowed bound, or output P0 (unbounded).
 return Math.floor(tolerance*1e6+1e-10)/1e6;
}
export function postComment(text,post){
 const clean=String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 ._\/+-]/g,' ').replace(/\s+/g,' ').trim();
 // GRBL's default 80-byte line buffer includes its terminating NUL. Keep
 // comments <=79 raw ASCII bytes, even though firmware discards comments.
 return '('+clean.slice(0,post.id==='grbl'?77:230)+')';
}
export function postOutputLine(line,post){
 if(line.startsWith('('))return postComment(line.slice(1,-1),post);
 if(!/^(?:[GMTFSXYZIJKPQ][-+]?\d+(?:\.\d+)?\s*)+$/.test(line)||[...line.matchAll(/[A-Z]([-+]?\d+(?:\.\d+)?)/g)].some(match=>!Number.isFinite(Number(match[1]))))throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');
 if(post.id==='grbl'&&line.length>79){
  // Whitespace is not significant in RS274. Preserve all numeric digits and
  // keep the whole motion on one block; never split axes or truncate a word.
  const compact=line.replace(/\s/g,'');
  if(compact.length>79)throw Error('GRBL: um movimento excede o limite de 79 caracteres. Revise as coordenadas e os avanços da operação.');
  return compact;
 }
 return line;
}
// Reuse the already-certified XYZ/IJK emission. Only the explicit controller
// preamble, comments and end marker vary; all motion words retain precision.
export function* postProcessLines(lines,post,p){
 for(let line of lines){
  if(line==='G21 G17 G90 G94 G40 G49 G80'){
   yield line;yield 'G91.1';if(post.id==='linuxcnc')yield 'G97';continue;
  }
  if(line==='G91.1')continue;
  if(line==='G54 G64'||line==='G54 G61'){
   if(post.id==='grbl')line='G54';
   else{const tolerance=linuxCncBlendTolerance(p);line=p.pathControl==='exact'||tolerance===0?'G54 G61':`G54 G64 P${tolerance.toFixed(6)} Q0`;}
  }else if(line==='(G64: ARREDONDAMENTO CONTROLADO PELAS CONFIGURACOES CV DO MACH3)'||line==='(LINHAS E ARCOS / G64 - VELOCIDADE CONTINUA)'||line==='(LINHAS E ARCOS / G61 - PARADA EXATA)'){
   line=post.id==='grbl'?'(GRBL: TRANSICOES CONTROLADAS PELO PLANEJADOR DO FIRMWARE)':p.pathControl==='exact'||linuxCncBlendTolerance(p)===0?'(LINUXCNC G61: TRAJETORIA EXATA)':'(LINUXCNC G64: TOLERANCIA ADICIONAL DO CONTROLADOR / Q0)';
  }else if(line==='M30'&&post.id==='linuxcnc')line='M2';
  yield postOutputLine(line,post);
 }
}
