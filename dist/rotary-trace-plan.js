// Mach3 rotary Trace. Only rounded, absolute G54 moves are consumed by the
// collision check, the timeline and the post. Never send this to the XYZ post.
const messages={
 machine:['Aplique uma máquina com o eixo A paralelo a X.','Apply a machine with an A axis parallel to X.','Aplique una máquina con eje A paralelo a X.','Maschine mit A-Achse parallel zu X anwenden.','Applicare una macchina con asse A parallelo a X.','Appliquez une machine avec axe A parallèle à X.'],
 setup:['Confira o diâmetro, o comprimento e a folga do cilindro.','Check cylinder diameter, length and clearance.','Revise diámetro, longitud y holgura del cilindro.','Zylinderdurchmesser, Länge und Abstand prüfen.','Verificare diametro, lunghezza e distanza del cilindro.','Vérifiez le diamètre, la longueur et le dégagement du cylindre.'],
 mixed:['Selecione somente traços cilíndricos da mesma montagem.','Select only cylindrical traces from the same setup.','Seleccione solo trazos cilíndricos del mismo montaje.','Nur zylindrische Gravuren derselben Aufspannung auswählen.','Selezionare solo tracce cilindriche dello stesso staffaggio.','Sélectionnez uniquement des tracés cylindriques du même montage.'],
 tool:['Confira a ferramenta, os avanços e a rotação do spindle.','Check the tool, feeds and spindle speed.','Revise la herramienta, los avances y las revoluciones.','Werkzeug, Vorschübe und Drehzahl prüfen.','Controllare utensile, avanzamenti e giri mandrino.','Vérifiez l’outil, les avances et la vitesse de broche.'],
 depth:['A profundidade deve caber no corte útil e ser menor que o raio da peça.','Depth must fit the cutting length and be less than the stock radius.','La profundidad debe caber en la longitud de corte y ser inferior al radio del bloque.','Tiefe auf Schneidenlänge und unter den Rohteilradius begrenzen.','La profondità deve rientrare nella lunghezza utile ed essere minore del raggio del grezzo.','La profondeur doit respecter la longueur utile et rester inférieure au rayon du brut.'],
 outside:['O sulco ultrapassa a extremidade do cilindro. Ajuste X ou aumente o comprimento.','The groove extends past a cylinder end. Adjust X or increase the length.','La ranura excede el extremo del cilindro. Ajuste X o aumente la longitud.','Nut überragt das Zylinderende. X anpassen oder Länge vergrößern.','Il solco supera il bordo del cilindro. Regolare X o aumentare la lunghezza.','La rainure dépasse du cylindre. Ajustez X ou augmentez la longueur.'],
 wrap:['A altura selecionada excede uma volta do cilindro.','The selected height exceeds one full turn of the cylinder.','La altura seleccionada supera una vuelta del cilindro.','Auswahlhöhe überschreitet einen Zylinderumfang.','L’altezza selezionata supera un giro del cilindro.','La hauteur sélectionnée dépasse un tour de cylindre.'],
 invalid:['Percurso cilíndrico inválido. Recalcule o Trace.','Invalid cylindrical path. Recalculate Trace.','Trayectoria cilíndrica no válida. Vuelva a calcular Trace.','Ungültige Zylinderbahn. Gravur neu berechnen.','Percorso cilindrico non valido. Ricalcolare la traccia.','Parcours cylindrique invalide. Recalculez le tracé.'],
 small:['O traço é menor que a precisão do código. Aumente a escala.','A stroke is below NC precision. Increase its scale.','Un trazo es menor que la precisión del código. Aumente la escala.','Gravurstrich unterhalb der NC-Auflösung. Maßstab erhöhen.','Tratto inferiore alla precisione NC. Aumentare la scala.','Tracé inférieur à la précision CN. Augmentez l’échelle.'],
 large:['Muitos movimentos. Reduza a seleção de traços.','Too many moves. Select fewer strokes.','Demasiados movimientos. Seleccione menos trazos.','Zu viele Bewegungen. Weniger Linien auswählen.','Troppi movimenti. Selezionare meno tracce.','Trop de mouvements. Sélectionnez moins de tracés.']
};
const mm=v=>v.toFixed(3),deg=v=>v.toFixed(5);
const floorFeed=v=>Math.floor(v*1000)/1000;
const up=v=>Math.ceil(v*1000-1e-8)/1000;
const positive=v=>Number.isFinite(v)&&v>0;
const text=v=>String(v??'').normalize('NFD').replace(/[^A-Za-z0-9 ._+-]/g,' ').replace(/ +/g,' ').slice(0,44);
const stockKeys=['diameter','length','clearance','reverse'];
const same=(a,b,keys)=>a&&b&&keys.every(k=>a[k]===b[k]);

function toolRadius(p,depth,engine,fail){
 if(!['flat','ball','tapered-ball','vbit'].includes(p.tool)||![p.flute,p.diameter,p.plunge,p.feed,p.rpm].every(positive)||
    p.rpm<1||p.rpm>1000000||p.depth>p.flute+1e-9)fail('tool');
 const r=p.diameter/2;
 if(p.tool==='flat')return r;
 if(p.tool==='ball')return depth>=r?r:Math.sqrt(depth*(2*r-depth));
 if(p.tool==='vbit'&&(!positive(p.vAngle)||p.vAngle>=180||!Number.isFinite(p.tipDiameter)||p.tipDiameter<0||p.tipDiameter>=p.diameter)||
    p.tool==='tapered-ball'&&(!positive(p.taperAngle)||p.taperAngle>45))fail('tool');
 const profile=engine.cutterProfile(p);
 if(p.tool==='vbit'&&p.depth>profile.coneHeight+1e-9)fail('depth');
 const radius=profile.radiusAtHeight(depth);
 if(!positive(radius))fail('tool');
 return radius;
}

// In G61 each segment begins and ends at rest. Work in fractions of the
// move per second so that angular and linear velocity/acceleration limits
// are applied independently without treating a degree as a millimetre.
function stopped(tCruise,invAccel){
 const rampSeconds=Math.min(Math.sqrt(invAccel),invAccel/tCruise);
 return {duration:Math.max(tCruise,rampSeconds)+rampSeconds,rampSeconds};
}
function motion(kind,dx,dz,da,p,m,radius){
 const A=m.rotaryA;
 const cap=axis=>Math.min(m.maxFeed,m.axes?.[axis]?.maxFeed??m.maxFeed);
 const accel=axis=>Math.min(m.acceleration,m.axes?.[axis]?.acceleration??m.acceleration);
 if(kind==='cut'){
  // G93 uses inverse minutes for a whole block. Surface speed refers to
  // the original cylinder, even for a cut with a recessed tip.
  const length=Math.hypot(dx,da*radius*Math.PI/180);
  const t=60*Math.max(length/p.feed,dx/cap('x'),da/A.maxFeed);
  const invAccel=Math.max(dx/accel('x'),da/A.acceleration);
  const ideal=stopped(t,invAccel);
  // Round down, so the command cannot ask for a shorter interpolation.
  const feed=Math.floor(60e6/ideal.duration)/1e6,duration=60/feed;
  // Solve ramp * (duration - ramp) = invAccel without cancellation.
  const rampSeconds=2*invAccel/(duration+Math.sqrt(Math.max(0,duration*duration-4*invAccel)));
  return {feed,duration,rampSeconds};
 }
 if(kind==='index'){
  const feed=floorFeed(A.maxFeed);
  return {feed,...stopped(60*da/feed,da/A.acceleration)};
 }
 const axis=dx?'x':'z',length=dx||dz;
 const feed=floorFeed(Math.min(cap(axis),kind==='rapid'?m.rapidFeed:p.plunge));
 return {feed,...stopped(60*length/feed,length/accel(axis))};
}

export function createCylindricalProgram(entries,machine,kit,engine,lang='en'){
 const language=['pt','en','es','de','it','fr'].indexOf(lang);
 const fail=k=>{throw Error(messages[k][language<0?1:language]);};
 const t=k=>kit.rotaryGuardText(k,lang),axis=machine?.rotaryA;
 if(!axis||![machine.maxFeed,machine.rapidFeed,machine.acceleration,axis.maxFeed,axis.acceleration].every(positive)||
    ![axis.minAngle,axis.maxAngle].every(Number.isFinite)||axis.minAngle>0||axis.maxAngle<0||
    axis.minAngle< -360||axis.maxAngle>360||axis.maxAngle<=axis.minAngle||axis.maxFeed<1||axis.maxFeed>360000)fail('machine');
 if(!Array.isArray(entries)||!entries.length||entries.length>20)fail('mixed');
 const setup=entries[0]?.result?.p?.cylinderTrace;
 if(!setup)fail('mixed');
 const {length,diameter,reverse,clearance}=setup,radius=diameter/2;
 if(![diameter,length,clearance].every(v=>positive(v)&&v<=10000)||clearance<.1||typeof reverse!=='boolean')fail('setup');
 const config={shape:'cylinder',length,width:diameter,height:diameter,reverse,fixtureRadius:0,clearance,degreesPerMinute:axis.maxFeed};
 const guard=kit.guardRotarySetup(config,machine,kit,t);
 if(axis.jaws&&axis.jaws.gripDiameter>diameter+2e-6)throw Error(t('gap'));
 let lift=guard.sweepRadius+clearance;
 for(const e of entries){
  const r=e?.result,p=r?.p,c=p?.cylinderTrace;
  if(p?.operation!=='trace'||p.rotaryAngle!==undefined||p.assemblyIds||p.restMachining||r.assemblyParts||
     !same(c,setup,stockKeys)||e.needsAreaReview||
     e.parameters&&(e.parameters.operation!=='trace'||!same(c,e.parameters.cylinderTrace,[...stockKeys,'offsetX','angle'])))fail('mixed');
  if(!Number.isInteger(e.toolNumber)||e.toolNumber<1||e.toolNumber>255)fail('tool');
  if(![c.offsetX,c.angle,p.safe,p.top].every(Number.isFinite)||p.safe<=p.top||p.safe>1e6||
     !Array.isArray(r.modelSize)||r.modelSize.length!==3||!r.modelSize.every(Number.isFinite)||
     !Array.isArray(r.paths)||!r.paths.length)fail('invalid');
  if(!positive(p.depth)||p.depth<.001||p.depth>=radius||p.depth>p.flute+1e-9)fail('depth');
  guard.angle(c.angle);
  lift=Math.max(lift,radius+p.safe-p.top);
 }
 const safeZ=up(lift),moves=[],operations=entries.slice(),headers=[];
 if(!positive(safeZ)||safeZ>1e6)fail('setup');
 let pos=Object.freeze([0,0,safeZ,0]),duration=0,toolChanges=0;
 for(const [operationIndex,e] of operations.entries()){
  const {modelSize:[width,height],paths,p}=e.result,c=p.cylinderTrace;
  const z=up(radius-p.depth);
  if(z<=0||z>=radius)fail('depth');
  const halfGroove=toolRadius(p,radius-z,engine,fail);
  let pathIndex=0,ymin=Infinity,ymax=-Infinity;
  const add=(kind,x,h,a,pause=0)=>{
   const dx=Math.abs(x-pos[0]),dz=Math.abs(h-pos[2]),da=Math.abs(a-pos[3]);
   if(!pause&&!dx&&!dz&&!da)return;
   if(moves.length>=500000)fail('large');
   const info=kind==='dwell'?{duration:pause,feed:0,rampSeconds:0}:motion(kind,dx,dz,da,p,machine,radius);
   if(!positive(info.duration)||kind!=='dwell'&&!positive(info.feed)||!Number.isFinite(info.rampSeconds))fail('invalid');
   const b=Object.freeze([x,0,h,a]),end=duration+info.duration;
   if(!Number.isFinite(end)||end<=duration)fail('invalid');
   moves.push(Object.freeze({kind,a:pos,b,start:duration,end,rampSeconds:info.rampSeconds,operationIndex,pathIndex,feed:info.feed}));
   duration=end;pos=b;
  };
  const change=operationIndex>0&&engine.requiresToolChange(operations[operationIndex-1],e);
  headers.push({change,tool:e.toolNumber,rpm:Math.round(p.rpm),name:text(e.name),cutter:text(p.tool),diameter:mm(p.diameter)});
  if(change){
   toolChanges++;
   if(machine.toolChangeSeconds)add('dwell',pos[0],safeZ,pos[3],machine.toolChangeSeconds);
  }
  add('dwell',pos[0],safeZ,pos[3],3);
  for(const path of paths){
   if(!Array.isArray(path)||path.length<2)fail('invalid');
   let first=null,cut=false;
   for(const point of path){
    if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)||
       Math.abs(point[2]-(p.top-p.depth))>.00100001)fail('invalid');
    const y=point[1]-height/2;
    ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
    if(ymax-ymin>Math.PI*diameter+1e-7)fail('wrap');
    const rawX=c.offsetX+point[0]-width/2,x=Number(mm(rawX));
    if(Math.max(Math.abs(x),Math.abs(rawX))+halfGroove>length/2+1e-8)fail('outside');
    const rawA=c.angle+(reverse?-1:1)*360*y/(Math.PI*diameter),a=Number(deg(rawA));
    guard.angle(a);
    if(rawA<axis.minAngle-1e-8||rawA>axis.maxAngle+1e-8)guard.angle(rawA);
    if(!first){
     first=[x,a];
     add('rapid',x,safeZ,pos[3]);
     add('index',x,safeZ,a);
     add('plunge',x,z,a);
    }else if(x!==pos[0]||a!==pos[3]){
     add('cut',x,z,a);cut=true;
    }
   }
   // Do not turn a collapsed polyline into a drill, or round an open
   // stroke closed without making the loss of resolution visible.
   if(!cut||first[0]===pos[0]&&first[1]===pos[3]&&Math.hypot(path[0][0]-path.at(-1)[0],path[0][1]-path.at(-1)[1])>1e-8)fail('small');
   add('rapid',pos[0],safeZ,pos[3]);
   pathIndex++;
  }
 }
 Object.freeze(moves);
 const plan={cylindrical:true,moves,operations,config,duration,safeZ,toolChanges};
 const hit=kit.checkCylindricalCollisions(plan,config,machine,engine);
 if(hit)throw Object.assign(Error(kit.rotaryHitText(t,hit)),{rotaryHit:hit});
 const rate=mm(floorFeed(axis.maxFeed));
 // Do not expose a partial program before checking even the final move.
 // Metadata and frozen moves are snapshots, independent of later UI edits.
 function* lines(){
  yield* ['(OFICINA CAM - EXPERIMENTAL CYLINDRICAL TRACE - MACH3)',
   '(A ABOUT X / G54 AT CYLINDER CENTRE / A0 START / ROLLOVER OFF)',
   '(CONFIRM G93 INVERSE TIME AND CONTINUOUS ROTARY DRIVE BEFORE USE)',
   '(FIRST TOOL MOUNTED / G49 TOOL TIP ZERO / START CLEAR / CHECK Z TRAVEL)',
   '(M6 - REZERO TIP IN SAME G54 AND RETURN TO SAME XYZ A BEFORE RESUMING)',
   '(D'+mm(diameter)+' / LENGTH '+mm(length)+' / SAFE Z'+mm(safeZ)+')',
   guard.hardware?'(ONLY REGISTERED WORKHOLDING CHECKED - VERIFY ACTUAL SETUP)':'(NO WORKHOLDING GEOMETRY - VERIFY CLEARANCES)',
   'G21 G17 G90 G94 G40 G49 G80','G54 G61','M5','G0 Z'+mm(safeZ),'G0 X0.000 Y0.000','G1 A0.00000 F'+rate];
  let prior=-1,inverse=false;
  for(const m of moves){
   if(m.operationIndex!==prior){
    const op=headers[m.operationIndex];
    if(prior>=0)yield 'M5';
    yield '(OP '+(m.operationIndex+1)+' / '+op.name+')';
    yield '(TOOL T'+op.tool+' / '+op.cutter+' / D'+op.diameter+')';
    if(prior<0)yield 'T'+op.tool;
    if(op.change){
     if(op.tool===headers[prior].tool)yield '(SAME T NUMBER - DIFFERENT CUTTER - TOOL CHANGE REQUIRED)';
     yield 'T'+op.tool+' M6';
     yield 'G21 G17 G90 G94 G40 G49 G80';yield 'G54 G61';yield 'G0 Z'+mm(safeZ);
    }
    yield 'S'+op.rpm+' M3';yield 'G4 P3';prior=m.operationIndex;
   }
   if(m.kind==='dwell')continue;
   const [x,,z,a]=m.b;
   if(m.kind==='cut'){
    if(!inverse){yield 'G93';inverse=true;}
    yield 'G1 X'+mm(x)+' A'+deg(a)+' F'+m.feed.toFixed(6);
   }else{
    if(inverse){yield 'G94';inverse=false;}
    if(m.kind==='rapid')yield m.a[2]!==z?'G0 Z'+mm(z):'G0 X'+mm(x);
    else if(m.kind==='index')yield 'G1 A'+deg(a)+' F'+mm(m.feed);
    else yield 'G1 Z'+mm(z)+' F'+mm(m.feed);
   }
  }
  yield 'G94';yield 'M5';yield 'M30';
 }
 return {...plan,lines};
}
