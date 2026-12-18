// Lazy 3+1 post. An index is a separate, stopped event between XYZ
// programs. Never carry an angular coordinate into the XYZ/Wasm motion writer.
const messages={
 sides:['Corte fora dos limites laterais ou abaixo do eixo A. Confira Alturas e recalcule.','Cut outside the side limits or below the A axis. Check Heights and recalculate.','Corte fuera de los límites laterales o por debajo del eje A. Revise Alturas y recalcule.','Schnitt außerhalb der Seitengrenzen oder unter der A-Achse. Höhen prüfen und neu berechnen.','Taglio oltre i limiti laterali o sotto l’asse A. Verificare le altezze e ricalcolare.','Coupe hors limites latérales ou sous l’axe A. Vérifiez les hauteurs et recalculez.','Рез за боковыми границами или ниже оси A. Проверьте высоты и пересчитайте.'],
 post:['Escolha um pós-processador Mach3 ou outro perfil com indexação A.','Choose Mach3 or another post with A-axis indexing.','Elija Mach3 u otro perfil con indexación en A.','Wählen Sie Mach3 oder einen anderen Postprozessor mit A-Indexierung.','Scegliere Mach3 o un altro postprocessor con indicizzazione A.','Choisissez Mach3 ou un autre post-processeur avec indexation A.',"Выберите Mach3 или другой постпроцессор с индексацией по оси A."],
 setup:['Confira o bloco, o raio de giro, a folga e o avanço angular.','Check stock, swept radius, clearance and angular feed.','Compruebe el bloque, el radio de giro, la holgura y el avance angular.','Prüfen Sie Rohteil, Schwenkradius, Sicherheitsabstand und Winkelvorschub.','Controllare grezzo, raggio di rotazione, distanza di sicurezza e avanzamento angolare.','Vérifiez le brut, le rayon de rotation, le dégagement et l’avance angulaire.',"Проверьте заготовку, радиус вращения, зазор и угловую подачу."],
 invalid:['Confira o G54 no eixo A e recalcule as operações na posição indicada.','Check G54 on the A axis and recalculate the operations at the indicated angle.','Verifique G54 en el eje A y recalcule las operaciones en la posición indicada.','Prüfen Sie G54 auf der A-Achse und berechnen Sie die Bearbeitungen für den angegebenen Winkel neu.','Verificare G54 sull’asse A e ricalcolare le operazioni nella posizione indicata.','Vérifiez G54 sur l’axe A et recalculez les opérations à l’angle indiqué.',"Проверьте G54 по оси A и пересчитайте операции при указанном угле."],
 tools:['Use números de ferramenta de 1 a 255 no Mach3 / Mach4.','Use tool numbers from 1 to 255 in Mach3 / Mach4.','Use números de herramienta de 1 a 255 en Mach3 / Mach4.','Verwenden Sie in Mach3 / Mach4 Werkzeugnummern von 1 bis 255.','Usare numeri utensile da 1 a 255 in Mach3 / Mach4.','Utilisez les numéros d’outil de 1 à 255 dans Mach3 / Mach4.',"В Mach3 / Mach4 используйте номера инструментов от 1 до 255."],
};
const format=v=>v.toFixed(3);
const ascii=v=>String(v).normalize('NFD').replace(/[^a-zA-Z0-9 ._\/+-]/g,' ').replace(/\s+/g,' ').slice(0,80);
const validAngle=a=>Number.isFinite(a)&&Math.abs(a)<=360&&Math.round(a*1000)/1000===a;
const positive=v=>Number.isFinite(v)&&v>0&&v<=10000;
function validPose(entry,length,radius){
 const r=entry?.result,p=r?.p,o=r?.origin,size=r?.modelSize;
 if(!validAngle(entry?.angle)||!p||p.rotaryAngle!==entry.angle||
    (entry.parameters&&entry.parameters.rotaryAngle!==entry.angle)||
    !r.paths?.length||entry.needsAreaReview||r.assemblyParts||p.assemblyIds||
    p.restMachining||['trace','vcarve','photo'].includes(p.operation)||p.areaMode==='dxf-profile'||
    p.drillHoles?.some(h=>h.kind==='dxf')||
    p.operation==='contours2d'&&!p.contourMultiLayer&&p.areaMode!=='cad-pocket'&&(p.contourHeight??'previous')==='previous'||
    r.restStock&&(p.operation!=='contours2d'||!['initial-stock','previous-operations'].includes(r.contours?.wallClearance?.source))||
    !Number.isFinite(p.safe)||p.safe<=0||!Number.isFinite(p.rpm)||p.rpm<=0||
    !Array.isArray(o?.position)||o.position.length!==3||!o.position.every(Number.isFinite)||
    !Array.isArray(size)||size.length!==3||!size.every(positive))return false;
 // Origin coordinates are in each rotated, normalized mesh. They can differ
 // greatly at 0 and 180 degrees even though the physical pivot is stationary.
 const [x,y,z]=o.position,epsilon=.000001;
 if(p.originRef==='custom'&&(p.originX!==x||p.originY!==y)||p.originZ==='custom'&&p.originZValue!==z)return false;
 return (o.axisX??'x+')==='x+'&&(!o.axes||JSON.stringify(o.axes)==='[[1,0,0],[0,1,0],[0,0,1]]')&&
  Math.abs(x-size[0]/2)<=epsilon&&size[0]<=length+epsilon&&
  Math.max(Math.abs(y),Math.abs(size[1]-y),Math.abs(z),Math.abs(size[2]+z))<=radius+epsilon;
}

// Ordinary orientation comments describe a manual three-axis setup. The
// program-wide G54 is the physical centre: never tell an operator to re-zero
// it to the normalized mesh at each index. Retain the XYZ cutting annotations.
function* indexedCut(result,gcodeLines,fail,guard,linearArcs){
 // The full setup and index have been validated. Only this transient copy
 // is a plain XYZ cut; originals and simulation groups stay index-tagged.
 const {rotaryAngle,...p}=result.p;
 const r={...result,p,orientation:null,origin:{...result.origin,axisLabel:''}};
 for(const line of gcodeLines(r,{postProcessor:'mach3',linearArcs})){
  if(line==='M30')continue;
  if(line.startsWith('(')){
   if(!/^\([^()\r\n]*\)$/.test(line))fail('invalid');
   if(guard?.hardware&&line==='(SEM VERIFICACAO DE FIXACOES OU PORTA-FERRAMENTA)'){
    // The header already flags an illustrative machine as unverified.
    if(!guard.axis?.exampleHardware)yield '(3+1 - ONLY REGISTERED WORKHOLDING CHECKED - VERIFY ACTUAL SETUP)';
    continue;
   }
   if(/^\((?:MM \/ G54|ZERO |CONFIGURAR G54)/.test(line))continue;
  }else if(!/^(?:[GMTFSXYZIJKPQ][-+]?\d+(?:\.\d+)? *)+$/.test(line))fail('invalid');
  yield line;
 }
}

// Check the rounded motion stream, not just the selected area. Retractions
// and transfers can cross X limits above the stock, never cutting blocks.
function checkIndexedBounds(program,length,engine,fail){
 const bands=program.operations.map(({result:r,parameters:saved})=>{
  const s=r.p.rotarySides,min=(length-r.modelSize[0])/2;
  const radius=engine.cutterProfile?.(r.p).radius??r.p.diameter/2;
  if(!s||![s.left,s.right,radius].every(Number.isFinite)||s.left<min-1e-7||s.right<min-1e-7||
    saved?.rotarySides&&(s.left!==saved.rotarySides.left||s.right!==saved.rotarySides.right))fail('sides');
  const [ox,,oz]=r.origin.position;
  return {lo:ox-length/2+s.left+radius,hi:ox+length/2-s.right-radius,oz};
 });
 function test(q,i,rapid=false,extra=0){
  const band=bands[i];
  if(!band||!Number.isFinite(q[0]+q[2])||q[2]<band.oz-1e-7||
    !rapid&&(q[0]<band.lo+extra-1e-7||q[0]>band.hi-extra+1e-7))fail('sides');
 }
 if(engine.simulationMotionSegments){
  for(const move of engine.simulationMotionSegments(program)){
   if(move.kind==='dwell')continue;
   const i=move.operationIndex??0,rapid=move.kind==='rapid',extra=move.arc?.0011:0;
   test(move.a,i,rapid,extra);test(move.b,i,rapid,extra);
  }
 }else for(const [i,e] of program.operations.entries()){
  for(const path of e.result.paths)for(const q of path)test(q,i);
 }
}

export function createRotaryProgram(entries,options,engine){
 const {createProgram,gcodeLines,requiresToolChange}=engine;
 const {guard}=options;
 const {postProcessor,shape,length,width,height,fixtureRadius=0,clearance,sweepRadius,degreesPerMinute,startAngle=0,acceleration}=options;
 const language=['pt','en','es','de','it','fr','ru'].indexOf(options.language);
 const fail=key=>{throw Error(messages[key][language<0?1:language]);};
 const post=postProcessor==='mach3'?null:engine.getPostProcessor?.(postProcessor);
 if(postProcessor!=='mach3'&&(!postProcessor||!post?.indexed||!engine.postRotaryLines))fail('post');
 if((options.axis??'A')!=='A'||!['cylinder','box'].includes(shape)||![length,width,height].every(positive)||
    shape==='cylinder'&&width!==height||!Number.isFinite(fixtureRadius)||fixtureRadius<0||fixtureRadius>10000||
    !positive(clearance)||clearance<.1||!validAngle(startAngle)||
    !Number.isFinite(degreesPerMinute)||degreesPerMinute<1||degreesPerMinute>360000||
    acceleration!==undefined&&!(Number.isFinite(acceleration)&&acceleration>0))fail('setup');
 if(guard){
  if(guard.sweepRadius>sweepRadius||degreesPerMinute>guard.degreesPerMinute)fail('setup');
  guard.angle(startAngle);
 }
 const radius=shape==='box'?Math.hypot(width,height)/2:width/2;
 if(!Number.isFinite(sweepRadius)||sweepRadius<Math.max(radius,fixtureRadius)-1e-9)fail('setup');
 if(!Array.isArray(entries)||!entries.length||entries.length>20)fail('invalid');
 const liftClearance=Math.max(clearance,guard?.effective?.clearance??0);
 let lift=Math.max(radius,fixtureRadius,sweepRadius)+liftClearance;
 for(const entry of entries){
  guard?.angle(entry?.angle);
  if(!validPose(entry,length,radius))fail('invalid');
  if(!Number.isInteger(entry.toolNumber)||entry.toolNumber<1||entry.toolNumber>(post?.manualPause?999:255))fail('tools');
  lift=Math.max(lift,entry.result.p.safe-entry.result.origin.position[2]);
 }
 // NC precision is 0.001 mm. Do not round down into the clearance or round
 // angular feed up beyond the requested limit.
 const safeZ=Math.ceil((lift-1e-9)*1000)/1000,rate=Math.floor(degreesPerMinute*1000)/1000;
 if(!Number.isFinite(safeZ)||safeZ>1000000)fail('setup');
 const groups=[];
 let indexSeconds=0,toolChanges=0,previous=startAngle;
 for(let i=0;i<entries.length;){
  const angle=entries[i].angle,start=i;
  while(i<entries.length&&entries[i].angle===angle)i++;
  const batch=entries.slice(start,i).map(entry=>{
   const r=entry.result;
   return {...entry,result:{...r,p:{...r.p,safe:safeZ+r.origin.position[2]}}};
  });
  // A signed absolute command can span more than a revolution. Do not
  // silently wrap the angle, reorder cuts or merge non-adjacent positions.
  const degrees=Math.abs(angle-previous),speed=rate/60;
  const seconds=!acceleration?degrees/speed:degrees<=speed*speed/acceleration?
   2*Math.sqrt(degrees/acceleration):degrees/speed+speed/acceleration;
  // A planar wall guard may have sampled stock. Only use dependencies
  // actually present earlier in this group, never another indexed face.
  const available=new Set();
  for(const entry of batch){
   const wall=entry.result.contours?.wallClearance;
   if(entry.result.restStock&&wall?.source==='previous-operations'&&
      (!wall.sourceOperationIds?.length||wall.sourceOperationIds.some(id=>!available.has(id))))fail('invalid');
   available.add(entry.id);
  }
  const program=createProgram(batch);
  checkIndexedBounds(program,length,engine,fail);
  if(groups.length&&requiresToolChange(groups.at(-1).program.operations.at(-1),program.operations[0]))toolChanges++;
  groups.push({angle,program,indexSeconds:seconds,...(acceleration?{rampSeconds:Math.min(seconds/2,speed/acceleration)}:{})});
  toolChanges+=program.toolChanges;indexSeconds+=seconds;previous=angle;
 }
 function* emit(){
  yield* ['(OFICINA CAM - MACH3 - EXPERIMENTAL 3+1 INDEXED)',
   '(G54 XYZ AT STOCK CENTER - A ABOUT X - ABSOLUTE DEGREES - DISABLE ROLLOVER)',
   '(START CLEAR WITH FIRST TOOL MOUNTED AND TOOL TIP ZEROED - G49)',
   '(M6 - STOP AND TOUCH OFF TOOL TIP IN SAME G54 BEFORE RESUMING)',
   '(VERIFY ROTARY DRIVE AND CLAMPING - NO CLAMP MACROS ISSUED)',
   '(SAFE Z'+format(safeZ)+' G54 / SWEEP R'+format(sweepRadius)+' / CLEARANCE '+format(liftClearance)+' MM)',
   '(KEEP G54 FIXED - START ABOVE STOCK AND CONFIRM MACHINE Z TRAVEL)'];
  if(guard?.outputWarning)yield guard.outputWarning;
  let prior=null,number=0;
  for(const [index,{program,angle}] of groups.entries()){
   for(const [i,entry] of program.operations.entries()){
    const r=entry.result,tool=entry.toolNumber;
    yield '(OP '+(++number)+' / A'+format(angle)+' DEG / '+ascii(entry.name)+')';
    yield '(TOOL T'+tool+' / '+ascii(r.p.tool)+' / D'+format(r.p.diameter)+' MM)';
    yield '(X RESERVES L '+format(r.p.rotarySides.left)+' R '+format(r.p.rotarySides.right)+' MM / G54 Z MIN 0)';
    if(r.rotaryExclusion)yield '(WORKHOLDING EXCLUSION - CHECK REMAINING STOCK'+(r.rotaryExclusion.holes?' / SKIPPED HOLES '+r.rotaryExclusion.holes.length:'')+')';
    if(!prior)yield 'T'+tool;
    else if(requiresToolChange(prior,entry)){
     if(tool===prior.toolNumber)yield '(SAME T NUMBER - DIFFERENT CUTTER - TOOL CHANGE REQUIRED)';
     yield 'T'+tool+' M6';
    }
    if(!i){
     // Mach3Mill 10.1: G94 F is deg/min for a pure rotary move. The
     // ordinary XYZ preamble restores G61/G64 and the first cut states F.
     yield '(INDEX '+(index+1)+'/'+groups.length+' / A'+format(angle)+' DEG)';
     yield 'G21 G17 G90 G94 G40 G49 G80';
     yield 'G54 G61';
     yield 'M5';
     yield 'G0 Z'+format(safeZ);
     yield 'G1 A'+format(angle)+' F'+format(rate);
    }
    yield* indexedCut(r,gcodeLines,fail,guard,post?.ddcs);
    prior=entry;
   }
  }
  yield 'M30';
 }
 // Preflight the entire program, including late operations, before
 // exposing bytes to the downloader. Avoid storing a second copy of the NC.
 function* lines(options={}){
  if(post||options.manualPause===true){yield* engine.postRotaryLines(emit,post??engine.getPostProcessor(postProcessor),groups.flatMap(g=>g.program.operations),engine,options);return;}
  for(const line of emit()){/* Validate even the last operation before writing. */}
  yield* emit();
 }
 const seq={groups,toolChanges,indexSeconds,safeZ,lines,postProcessor};
 guard?.verify(seq,engine);
 return seq;
}
