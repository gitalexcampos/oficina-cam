// Controller dialect only: never fit, simplify or change the planned motion.
// GRBL 1.1: github.com/gnea/grbl/blob/master/grbl/gcode.c
// LinuxCNC: linuxcnc.org/docs/html/gcode/g-code.html and m-code.html
export const postProcessors=Object.freeze([
 Object.freeze({id:'mach3',name:'Mach3',manualPause:true,extension:'tap',supportsToolChanges:true,indexed:true,inverseTime:true}),
 Object.freeze({id:'grbl',name:'GRBL 1.1',extension:'nc',supportsToolChanges:false}),
 Object.freeze({id:'linuxcnc',name:'LinuxCNC',extension:'ngc',supportsToolChanges:false}),
 Object.freeze({id:'mach4',adaptMotion:true,name:'Mach4',extension:'tap',supportsToolChanges:true,indexed:true,inverseTime:true}),
 Object.freeze({id:'fluidnc',adaptMotion:true,name:'FluidNC',extension:'nc',supportsToolChanges:false,manualPause:true,indexed:true,inverseTime:true}),
 Object.freeze({id:'ddcs31',adaptMotion:true,name:'DDCS 3.1',extension:'nc',supportsToolChanges:false,manualPause:true,indexed:true,inverseTime:true,ddcs:true}),
 Object.freeze({id:'ddcs41',adaptMotion:true,name:'DDCS 4.1',extension:'nc',supportsToolChanges:false,manualPause:true,indexed:true,ddcs:true}),
 Object.freeze({id:'ddcsexpert',adaptMotion:true,name:'DDCS Expert',extension:'nc',supportsToolChanges:false,manualPause:true,indexed:true,ddcs:true}),
]);
export function getPostProcessor(id='mach3'){
 const post=postProcessors.find(item=>item.id===id);
 if(!post)throw Error('Pós-processador inválido. Selecione um perfil da lista.');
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
 return '('+clean.slice(0,post.id==='grbl'?77:post.ddcs||post.id==='fluidnc'?110:230)+')';
}
export function postOutputLine(line,post,rotary=false){
 if(line.startsWith('('))return postComment(line.slice(1,-1),post);
 if((line.includes('A')&&!(rotary&&post.indexed))||!/^(?:[GMTFSXYZAIJKPQ][-+]?\d+(?:\.\d+)?\s*)+$/.test(line)||[...line.matchAll(/[A-Z]([-+]?\d+(?:\.\d+)?)/g)].some(match=>!Number.isFinite(Number(match[1]))))throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');
 if(post.id==='grbl'&&line.length>79){
  // Whitespace is not significant in RS274. Preserve all numeric digits and
  // keep the whole motion on one block; never split axes or truncate a word.
  const compact=line.replace(/\s/g,'');
  if(compact.length>79)throw Error('GRBL: um movimento excede o limite de 79 caracteres. Revise as coordenadas e os avanços da operação.');
  return compact;
 }
 return line;
}
// Reuse the already-certified XYZ/IJK emission. Extended profiles can also
// add synchronization blocks around protected arrivals.
export function* postProcessLines(lines,post,p){
 if(post.adaptMotion){yield* controllerBlocks(lines,post);return;}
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

// Keep the program frame, XYZ/A moves and tool feeds separate from the
// controller's modal setup. DDCS uses milliseconds, Mach4 and FluidNC seconds.
// DDCS V3.1 manual V3 pp. 75-79, V4.1 V1 pp. 87-89, Expert V1 pp. 133-136.
// Mach4 Mill manual pp. 25-32. FluidNC v4.1.1 GCode.cpp and mc_dwell().
function* controllerBlocks(lines,post,rotary=false){
 const mach4=post.id==='mach4',label=post.name.toUpperCase();
 const sync=post.ddcs?'G4 P1':'G4 P0';
 let inverse=false,exact=false,seenHeader=false;
 const invalid=()=>{throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');};
 for(let line of lines){
  if(line.startsWith('(')){
   if(!post.supportsToolChanges&&line.startsWith('(M6 -'))continue;
   if(!mach4&&/^\((G64:|LINHAS E ARCOS \/ G6[14]|MACH3 HIBRIDO)/.test(line))continue;
   if(post.ddcs&&/^\(ARCOS /.test(line))continue;
   if(/^\(OFICINA CAM - /.test(line)&&!seenHeader){
    seenHeader=true;
    yield postComment('OFICINA CAM - '+label,post);
    if(rotary){
     yield '(CHECK ABSOLUTE A IN DEGREES - ROLLOVER OFF - USE PROGRAM FEEDS)';
     if(post.id==='ddcs31')yield '(G93 REQUIRES DDCS 3.1 FIRMWARE 2019-05-27-111 OR LATER)';
     if(mach4)yield '(CHECK M6 MACRO - VERIFY TOOL AND G54 AT M0 BEFORE RESUMING)';
    }
    if(post.ddcs)yield '(DDCS - G4 P IN MS - LINEARIZED ARCS - USE PROGRAM FEEDS)';
    if(!mach4)yield '(TOOL TIP ZERO IN G54 - CHECK CONTROLLER BLENDING)';
   }
   if(post.id==='ddcs31')line=line.replace('G49','NO TOOL OFFSET');
   yield postComment(line.slice(1,-1).replace(/\bMACH3\b/g,label),post);
   continue;
  }
  if(line==='G21 G17 G90 G94 G40 G49 G80'){
   if(inverse)invalid();
   if(post.ddcs){
    // Do not assume the extended modal set of another firmware revision.
    yield 'G21 G17 G90';
    if(post.id==='ddcs31')yield 'G94';
    if(post.id==='ddcsexpert')yield 'G40';
    if(post.id!=='ddcs31')yield 'G49';
   }else{
    yield line;yield 'G91.1';
    if(mach4)yield 'G97';
   }
   continue;
  }
  if(line==='G91.1')continue;
  if(line==='G54 G61'||line==='G54 G64'||line==='G61'||line==='G64'){
   exact=line.endsWith('G61');
   if(mach4)yield line;
   else if(line.startsWith('G54 '))yield 'G54';
   continue;
  }
  if(line==='G93'||line==='G94'){
   if(!rotary||!post.inverseTime)invalid();
   inverse=line==='G93';yield line;
   continue;
  }
  if(inverse&&(!/^G1 /.test(line)||!/\bF\d+(?:\.\d+)?$/.test(line)||!(Number(line.split(' F').at(-1))>0)))invalid();
  if(/^T/.test(line)){
   if(!rotary||!/^T\d+( M6)?$/.test(line))invalid();
   if(!post.supportsToolChanges){
    if(line.endsWith(' M6'))invalid();
    continue;
   }
   yield line;
   if(line.endsWith(' M6'))yield* ['G90 G54 G49','M0'];
   continue;
  }
  if(post.ddcs){
   if(/^(?:G[23] |G1[89]\b)/.test(line))invalid();
   if(line==='G4 P3')line='G4 P3000';
   else if(/^G4 /.test(line))invalid();
  }
  yield postOutputLine(line,post,rotary);
  // Neither DDCS nor FluidNC guarantees Mach-style G61. Drain the planner
  // at protected arrivals, including rotary segments timed from rest.
  // Dwell is non-interpolated. Every G93 move still carries its own F.
  if(!mach4&&(exact||/^G0 /.test(line))&&/^(?:G[0123] |[XYZA])/.test(line))yield sync;
 }
 if(inverse)invalid();
}

// Only for preset cutters of identical gauge length. A bare M0 avoids
// triggering T.nc, an ATC or an offset table. M5 and clearance precede it.
export function* manualPauseLines(number){
 yield '(MANUAL CHANGE TO T'+number+' - SAME GAUGE LENGTH - KEEP XYZ A AND G54)';
 yield 'M0';
}

function* manualRotaryBlocks(lines){
 for(const line of lines){
  if(line.startsWith('(M6 -'))yield '(MANUAL M0 - PRESET TO SAME GAUGE LENGTH - KEEP XYZ A AND G54)';
  else if(/^T\d+ M6$/.test(line))yield* manualPauseLines(line.slice(1,-3));
  else if(!/^T\d+$/.test(line))yield line;
 }
}

// The lazy rotary planners own motion, clearance and collision checks.
// Multi-tool simulation remains available even for a single-tool post.
// Validate every selected operation and every block before emitting a byte.
export function* postRotaryLines(emit,post,operations,engine,options={}){
 const manual=post.manualPause&&options.manualPause===true;
 if(post.id==='mach4')engine.validateMach4Tools(operations);
 else engine.validateControllerProgram({operations},post,manual);
 function blocks(){
  const source=manual?manualRotaryBlocks(emit()):emit();
  return post.id==='mach3'?source:controllerBlocks(source,post,true);
 }
 for(const line of blocks()){/* preflight */}
 yield* blocks();
}
