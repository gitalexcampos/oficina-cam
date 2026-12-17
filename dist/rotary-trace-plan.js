// Mach3 cylindrical Trace and rotary finishing. Only rounded G54 moves feed
// collision check, the timeline and the post. Never send this to the XYZ post.
const messages={
 roughTool:['Use uma fresa de topo reto ou esférica com corte útil suficiente.','Use a flat or ball end mill with enough cutting length.','Use una fresa plana o esférica con suficiente longitud de corte.','Flach- oder Kugelfräser mit ausreichender Schneidenlänge verwenden.','Usare una fresa piana o sferica con taglio utile sufficiente.','Utilisez une fraise plate ou boule avec une longueur taillée suffisante.'],
 stock:['Recalcule e inclua todas as operações anteriores de desbaste na ordem original.','Recalculate and include all previous roughing operations in their original order.','Recalcule e incluya todas las operaciones de desbaste previas en su orden original.','Alle vorigen Schruppvorgänge in der ursprünglichen Reihenfolge neu berechnen und auswählen.','Ricalcolare e includere tutte le sgrossature precedenti nel loro ordine originale.','Recalculez et incluez toutes les ébauches précédentes dans leur ordre initial.'],
 prepared:['Confirme que a peça já foi desbastada antes do acabamento rotativo.','Confirm that the part has already been roughed before rotary finishing.','Confirme que la pieza ya se ha desbastado antes del acabado rotativo.','Bestätigen Sie vor dem Drehachs-Schlichten, dass das Werkstück bereits geschruppt wurde.','Confermare che il pezzo sia già stato sgrossato prima della finitura rotativa.','Confirmez que la pièce est déjà ébauchée avant la finition rotative.'],
 spiral:['A espiral exige rotação contínua de A. Confira a máquina ou escolha outra estratégia.','Spiral requires continuous A rotation. Check the machine or choose another strategy.','La espiral requiere rotación continua de A. Revise la máquina o cambie de estrategia.','Die Spirale erfordert eine kontinuierliche A-Drehung. Maschine prüfen oder andere Strategie wählen.','La spirale richiede la rotazione continua di A. Controllare la macchina o cambiare strategia.','La spirale exige une rotation continue de A. Vérifiez la machine ou changez de stratégie.'],
 finishSetup:['Use somente acabamentos rotativos da mesma peça e montagem.','Use only rotary finishing operations on the same part and setup.','Use solo acabados rotativos de la misma pieza y montaje.','Nur Drehachs-Schlichtbahnen am selben Teil in derselben Aufspannung verwenden.','Usare solo finiture rotative sullo stesso pezzo e staffaggio.','Utilisez uniquement des finitions rotatives de la même pièce et du même montage.'],
 finishPath:['Percurso rotativo inválido ou fora do cilindro. Confira a montagem e recalcule.','Invalid rotary path or point outside cylinder. Check the setup and recalculate.','Recorrido rotativo no válido o fuera del cilindro. Revise el montaje y recalcule.','Ungültige Drehachsbahn oder Punkt außerhalb des Zylinders. Aufspannung prüfen und neu berechnen.','Percorso rotativo non valido o fuori dal cilindro. Controllare lo staffaggio e ricalcolare.','Parcours rotatif non valide ou hors du cylindre. Vérifiez le montage et recalculez.'],
 finishTool:['Use uma fresa esférica e confira o comprimento útil de corte.','Use a ball end mill and check its flute length.','Utilice una fresa esférica y compruebe su longitud de corte.','Kugelfräser verwenden und Schneidenlänge prüfen.','Usare una fresa sferica e controllare la lunghezza di taglio.','Utilisez une fraise boule et vérifiez sa longueur de coupe.'],
 finishLarge:['O acabamento excede 500 mil movimentos. Aumente o passo ou a tolerância.','Finishing exceeds 500,000 moves. Increase the stepover or tolerance.','El acabado supera 500 000 movimientos. Aumente el paso o la tolerancia.','Über 500 000 Bewegungen. Bahnabstand oder Toleranz erhöhen.','Oltre 500.000 movimenti. Aumentare il passo o la tolleranza.','Plus de 500 000 mouvements. Augmentez le pas ou la tolérance.'],
 finishTravel:['A excede o limite de 10 milhões de graus. Aumente o passo.','A exceeds the limit of 10 million degrees. Increase the stepover.','A supera el límite de 10 millones de grados. Aumente el paso.','A überschreitet 10 Millionen Grad. Bahnabstand erhöhen.','A supera 10 milioni di gradi. Aumentare il passo.','A dépasse la limite de 10 millions de degrés. Augmentez le pas.'],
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
const finishSetupKeys=[...stockKeys,'mode','offsetX','offsetY','offsetZ','angle','depth'];
const finishKeys=[...finishSetupKeys,'strategy','step','scallop','tolerance','prepared','roughing','stepDown','allowance','useRest','restLimit'];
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
function motion(kind,dx,dz,da,p,m,radius,descending){
 const A=m.rotaryA;
 const cap=axis=>Math.min(m.maxFeed,m.axes?.[axis]?.maxFeed??m.maxFeed);
 const accel=axis=>Math.min(m.acceleration,m.axes?.[axis]?.acceleration??m.acceleration);
 if(kind==='cut'){
  // G93 uses inverse minutes for a whole block. Surface speed refers to
  // the original cylinder, even for a cut with a recessed tip.
  const length=Math.hypot(dx,da*radius*Math.PI/180,dz);
  const t=60*Math.max(length/p.feed,dx/cap('x'),da/A.maxFeed,dz/cap('z'),descending?dz/p.plunge:0);
  const invAccel=Math.max(dx/accel('x'),da/A.acceleration,dz/accel('z'));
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

// Compare the actual air blocks with the same G61 retract, transfer and
// plunge the post would emit. A tie keeps the original certified path.
export function rotaryAirLink(p,machine,safeZ){
 const radius=p.rotaryFinish.diameter/2;
 return (path,start,end)=>{
  const a=path[start],b=path[end];
  const dx=Math.abs(b[0]-a[0]),da=b[1]-a[1];
  const turn=Math.abs(machine.rotaryA.continuous?da-360*Math.round(da/360):da);
  let transfer=motion('rapid',0,safeZ-a[2],0,p,machine).duration+
   motion('plunge',0,safeZ-b[2],0,p,machine).duration;
  if(dx)transfer+=motion('rapid',dx,0,0,p,machine).duration;
  if(turn)transfer+=motion('index',0,0,turn,p,machine).duration;
  let air=0;
  for(let i=start;i<end;i++){
   const q=path[i],r=path[i+1];
   air+=motion('cut',Math.abs(q[0]-r[0]),Math.abs(q[2]-r[2]),Math.abs(q[1]-r[1]),
    p,machine,Math.max(radius,q[2],r[2]),r[2]<q[2]).duration;
   if(air>transfer)return true;
  }
  return false;
 };
}

export function createCylindricalProgram(entries,machine,kit,engine,lang='en'){
 const language=['pt','en','es','de','it','fr'].indexOf(lang);
 const finish=!!entries?.[0]?.result?.p?.rotaryFinish;
 const finishErrors={mixed:'finishSetup',invalid:'finishPath',small:'finishPath',large:'finishLarge'};
 const fail=k=>{throw Error(messages[finish?finishErrors[k]??k:k][language<0?1:language]);};
 const t=k=>kit.rotaryGuardText(k,lang),axis=machine?.rotaryA;
 if(!axis||![machine.maxFeed,machine.rapidFeed,machine.acceleration,axis.maxFeed,axis.acceleration].every(positive)||
    ![axis.minAngle,axis.maxAngle].every(Number.isFinite)||axis.minAngle>0||axis.maxAngle<0||
    axis.minAngle< -360||axis.maxAngle>360||axis.maxAngle<=axis.minAngle||axis.maxFeed<1||axis.maxFeed>360000)fail('machine');
 if(!Array.isArray(entries)||!entries.length||entries.length>20)fail('mixed');
 const operation=finish?'parallel':'trace',key=finish?'rotaryFinish':'cylinderTrace',other=finish?'cylinderTrace':'rotaryFinish';
 const continuous=finish&&axis.continuous===true;
 const setup=entries[0]?.result?.p?.[key];
 if(!setup)fail('mixed');
 const {length,diameter,reverse,clearance}=setup,radius=diameter/2;
 if(![diameter,length,clearance].every(v=>positive(v)&&v<=10000)||clearance<.1||typeof reverse!=='boolean')fail('setup');
 const config={shape:'cylinder',length,width:diameter,height:diameter,reverse,fixtureRadius:0,clearance,degreesPerMinute:axis.maxFeed};
 const guard=kit.guardRotarySetup(config,machine,kit,t);
 const checkAngle=value=>{
  if(!continuous)guard.angle(value);
  else if(Math.abs(value)>1e7)fail('finishTravel');
 };
 if(axis.jaws&&axis.jaws.gripDiameter>diameter+2e-6)throw Error(t('gap'));
 let lift=guard.sweepRadius+clearance;
 const fromStock=finish&&setup.roughing===true;
 const sources=[];
 let finished=false;
 for(const e of entries){
  const r=e?.result,p=r?.p,c=p?.[key];
  if(finish&&c){
   const rough=c.roughing===true,rest=c.useRest===true;
   if(!rough&&!rest&&(c.prepared!==true||e.parameters?.rotaryFinish&&e.parameters.rotaryFinish.prepared!==true))fail('prepared');
   if(c.roughing!=null&&typeof c.roughing!=='boolean'||c.useRest!=null&&typeof c.useRest!=='boolean')fail('finishSetup');
   if(fromStock){
    if(typeof r.rotaryId!=='string'||!r.rotaryId.trim()||sources.includes(r.rotaryId)||rough&&finished)fail('stock');
    if(e.parameters&&!same(p,e.parameters,['tool','diameter','flute']))fail('tool');
    if(!rough)finished=true;
   }
   if((rough||rest)&&(c.prepared!==false||c.mode!=='model'||!fromStock))fail('stock');
   if(rough&&(!positive(c.stepDown)||c.stepDown<.001||c.stepDown>10000||typeof c.useRest!=='boolean'||
      !Number.isFinite(c.allowance)||c.allowance<0||c.allowance>10000))fail('finishSetup');
   if(rest){
    const stats=r.surfaceStats,ids=r.rotarySources;
    if(!sources.length||stats?.restApplied!==true||stats.restOperations!==sources.length||
       !Array.isArray(ids)||ids.length!==sources.length||sources.some((id,i)=>!id||id!==ids[i])||
       !rough&&(!positive(c.restLimit)||!Number.isFinite(stats.restMaxMM)||stats.restMaxMM<0||stats.restMaxMM>c.restLimit+1e-8))fail('stock');
   }else if(fromStock&&!rough)fail('stock');
   sources.push(r.rotaryId);
  }
  if(p?.operation!==operation||p[other]!=null||p.rotaryAngle!==undefined||p.assemblyIds||p.restMachining||r.assemblyParts||
     !same(c,setup,finish?finishSetupKeys:stockKeys)||e.needsAreaReview||
     e.parameters&&(e.parameters.operation!==operation||e.parameters[other]!=null||
      !same(c,e.parameters[key],finish?finishKeys:[...stockKeys,'offsetX','angle'])))fail('mixed');
  if(!Number.isInteger(e.toolNumber)||e.toolNumber<1||e.toolNumber>255)fail('tool');
  if(![p.safe,p.top].every(Number.isFinite)||p.safe<=p.top||p.safe>1e6||
     (!finish&&![c.offsetX,c.angle].every(Number.isFinite))||
     !Array.isArray(r.modelSize)||r.modelSize.length!==3||!r.modelSize.every(Number.isFinite)||
     !Array.isArray(r.paths)||!r.paths.length)fail('invalid');
  if(finish){
   if(!['model','relief'].includes(c.mode)||!['circular','longitudinal','spiral'].includes(c.strategy)||
      p.areaMode!=null&&p.areaMode!=='stock'||p.areaFaces?.length||
      ![c.offsetX,c.offsetY,c.offsetZ,c.angle].every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)||Math.abs(c.angle)>360||
      ![c.step,c.scallop,c.tolerance,c.depth].every(x=>Number.isFinite(x)&&x>=.001&&x<=10000)||
      c.mode==='relief'&&(c.depth>=radius||c.offsetY!==0||c.offsetZ!==0))fail('finishSetup');
   if(c.strategy==='spiral'&&!continuous)fail('spiral');
   if(!(p.tool==='ball'||c.roughing&&p.tool==='flat')||!positive(p.diameter)||!positive(p.flute)||p.tool==='ball'&&p.flute<p.diameter/2||
      p.reach!=null&&p.reach!==''&&(!positive(p.reach)||p.reach+1e-9<p.flute))fail(c.roughing?'roughTool':'finishTool');
   if(!positive(p.feed)||!positive(p.plunge)||!Number.isFinite(p.rpm)||p.rpm<1||p.rpm>1e6)fail('tool');
  }else if(!positive(p.depth)||p.depth<.001||p.depth>=radius||p.depth>p.flute+1e-9)fail('depth');
  checkAngle((finish&&reverse?-1:1)*c.angle);
  lift=Math.max(lift,radius+p.safe-p.top);
 }
 const safeZ=up(lift),moves=[],operations=entries.slice(),headers=[];
 if(!positive(safeZ)||safeZ>1e6)fail('setup');
 let pos=Object.freeze([0,0,safeZ,0]),duration=0,toolChanges=0;
 for(const [operationIndex,e] of operations.entries()){
  const {modelSize:[width,height],paths,p}=e.result,c=p[key];
  const traceZ=finish?null:up(radius-p.depth);
  if(!finish&&(traceZ<=0||traceZ>=radius))fail('depth');
  const halfGroove=finish?0:toolRadius(p,radius-traceZ,engine,fail);
  let pathIndex=0,ymin=Infinity,ymax=-Infinity;
  const add=(kind,x,h,a,pause=0)=>{
   const dx=Math.abs(x-pos[0]),dz=Math.abs(h-pos[2]),da=Math.abs(a-pos[3]);
   if(!pause&&!dx&&!dz&&!da)return;
   if(moves.length>=500000)fail('large');
   const info=kind==='dwell'?{duration:pause,feed:0,rampSeconds:0}:motion(kind,dx,dz,da,p,machine,Math.max(radius,pos[2],h),h<pos[2]);
   if(!positive(info.duration)||kind!=='dwell'&&!positive(info.feed)||!Number.isFinite(info.rampSeconds))fail('invalid');
   const b=Object.freeze([x,0,h,a]),end=duration+info.duration;
   if(!Number.isFinite(end)||end<=duration)fail('invalid');
   moves.push(Object.freeze({kind,a:pos,b,start:duration,end,rampSeconds:info.rampSeconds,operationIndex,pathIndex,feed:info.feed}));
   duration=end;pos=b;
  };
  const change=operationIndex>0&&engine.requiresToolChange(operations[operationIndex-1],e);
  const stage=!finish?'':c.roughing?'(ROUGH / RADIAL STEP '+mm(c.stepDown)+' / ALLOWANCE '+mm(c.allowance)+(c.useRest?' / REST':'')+')':
   c.useRest?'(FINISH / VERIFIED STOCK UP TO '+mm(e.result.surfaceStats.restMaxMM)+' MM)':'';
  headers.push({stage,change,tool:e.toolNumber,rpm:Math.round(p.rpm),name:text(e.name),cutter:text(p.tool),diameter:mm(p.diameter)});
  if(change){
   toolChanges++;
   if(machine.toolChangeSeconds)add('dwell',pos[0],safeZ,pos[3],machine.toolChangeSeconds);
  }
  add('dwell',pos[0],safeZ,pos[3],3);
  for(const path of paths){
   if(!Array.isArray(path)||path.length<2)fail('invalid');
   let first=null,cut=false,offsetA=0;
   for(const point of path){
    if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))fail('invalid');
    let rawA,x,z;
    if(finish){
     // The surface planner already applied X offsets and cutter compensation.
     // Its angles are unwrapped and physical. Change sign exactly once here.
     x=Number(mm(point[0]));rawA=reverse?-point[1]:point[1];z=up(point[2]);
     // Choose the nearest equivalent turn only at safe Z. Keep every
     // subsequent delta intact, including multi-turn spiral segments.
     if(fromStock&&continuous){
      if(!first)offsetA=Math.round((pos[3]-rawA)/360)*360;
      rawA+=offsetA;
     }
     if(Math.abs(point[0])>length/2+1e-8||Math.abs(x)>length/2+.00050001||
        point[2]<=0||point[2]>radius+.05000001||z<=0||z>=safeZ)fail('finishPath');
     if(radius-point[2]>p.flute+1e-8)fail(c.roughing?'roughTool':'finishTool');
    }else{
     if(Math.abs(point[2]-(p.top-p.depth))>.00100001)fail('invalid');
     const y=point[1]-height/2;
     ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
     if(ymax-ymin>Math.PI*diameter+1e-7)fail('wrap');
     const rawX=c.offsetX+point[0]-width/2;
     x=Number(mm(rawX));z=traceZ;
     if(Math.max(Math.abs(x),Math.abs(rawX))+halfGroove>length/2+1e-8)fail('outside');
     rawA=c.angle+(reverse?-1:1)*360*y/(Math.PI*diameter);
    }
    const a=Number(deg(rawA));
    checkAngle(a);
    if(rawA<axis.minAngle-1e-8||rawA>axis.maxAngle+1e-8)checkAngle(rawA);
    if(!first){
     first=[x,a,z];
     add('rapid',x,safeZ,pos[3]);
     add('index',x,safeZ,a);
     add('plunge',x,z,a);
    }else if(x!==pos[0]||a!==pos[3]||z!==pos[2]){
     add('cut',x,z,a);cut=true;
    }
   }
   // Do not turn a collapsed polyline into a drill, or round an open
   // stroke closed without making the loss of resolution visible.
   if(!cut||first[0]===pos[0]&&first[1]===pos[3]&&first[2]===pos[2]&&
      Math.hypot(path[0][0]-path.at(-1)[0],path[0][1]-path.at(-1)[1],path[0][2]-path.at(-1)[2])>1e-8)fail('small');
   add('rapid',pos[0],safeZ,pos[3]);
   pathIndex++;
  }
 }
 Object.freeze(moves);
 const plan={cylindrical:true,...(finish?{rotaryFinish:true}:{}),moves,operations,config,duration,safeZ,toolChanges};
 const hit=kit.checkCylindricalCollisions(plan,config,machine,engine);
 if(hit)throw Object.assign(Error(kit.rotaryHitText(t,hit)),{rotaryHit:hit});
 const rate=mm(floorFeed(axis.maxFeed));
 // Do not expose a partial program before checking even the final move.
 // Metadata and frozen moves are snapshots, independent of later UI edits.
 function* lines(){
  yield* [fromStock?'(OFICINA CAM - EXPERIMENTAL ROTARY ROUGHING - MACH3)':finish?'(OFICINA CAM - EXPERIMENTAL ROTARY FINISHING - MACH3)':'(OFICINA CAM - EXPERIMENTAL CYLINDRICAL TRACE - MACH3)',
   ...(finish?[fromStock?'(CYLINDRICAL STOCK - CHECK CUTTER REACH AND STEP DEPTH)':'(FINISH ONLY - REQUIRES PRE-ROUGHED STOCK AND BALL END MILL)',
    ...(continuous?['(ABSOLUTE UNWRAPPED A - CONFIRM UNLIMITED TRAVEL AND CABLE CLEARANCE)']:[])]:[]),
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
    if(op.stage)yield op.stage;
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
    yield 'G1 X'+mm(x)+(finish?' Z'+mm(z):'')+' A'+deg(a)+' F'+m.feed.toFixed(6);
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
