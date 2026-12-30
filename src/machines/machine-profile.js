// Motion values affect simulation/time estimates; holder geometry belongs to
// the setup machine and is used by reach/fixture checks. Neither configures a
// controller or changes its exported G64 settings.
export function defaultMachineProfile(){return {name:'CNC 3 eixos',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0};}
// Only new projects and the factory library preset opt into A. Missing
// rotary data in a saved machine must never imply continuous rotation.
export function defaultProjectMachine(){
 // Illustrative K02-50 style mounting, ER16 nose and live centre (mm).
 // These are editable envelopes, never a measured setup or a motion preset.
 return {...defaultMachineProfile(),name:'CNC XYZ + A',holderDiameter:28,holderLength:35,
  rotaryA:{maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,side:'x-',continuous:true,safetyMargin:1,autoAvoid:true,
   exampleHardware:true,chuck:{diameter:50,length:40},
   jaws:{count:4,gripDiameter:36,depth:14,width:8,height:10,phase:0},
   tailstock:{diameter:40,length:60,tipDiameter:21,tipLength:18.2}}};
}
export function isBuiltInMachineName(machine){return machine.name==='CNC 3 eixos'&&(!machine.id||machine.id==='default-machine-3axis');}
const machineFields={maxFeed:['Avanço máximo',1000000,false],acceleration:['Aceleração',100000,false],rapidFeed:['Avanço rápido',1000000,false],junctionDeviation:['Desvio de junção da estimativa',100,true],toolChangeSeconds:['Tempo de troca de ferramenta',86400,true]};
function machineObject(value,label){if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error(label+' inválido.');return value;}
function machineNumber(value,label,max,zero=false){if(typeof value!=='number'||!Number.isFinite(value)||(zero?value<0:value<=0)||value>max)throw Error(label+': informe um número '+(zero?'de zero':'maior que zero')+' até '+max+'.');return value;}
// Rotary travel is measured in degrees. Keep it separate from the linear axes
// and their XYZ timing key. A malformed fixture must never disappear on import.
function machineRotaryAxis(a){
 const invalid=()=>{
  const lang=globalThis.document?.documentElement?.lang;
  const message=({
   pt:'Confira os limites do eixo A e as dimensões da fixação.',
   es:'Revise los límites del eje A y las dimensiones de la sujeción.',
   de:'Grenzwerte der A-Achse und Maße der Spannmittel prüfen.',
   it:'Verificare i limiti dell’asse A e le dimensioni dello staffaggio.',
   tr:'A ekseni sınırlarını ve bağlama elemanlarının ölçülerini kontrol edin.',pl:'Sprawdź granice osi A i wymiary mocowania.','zh-TW':'請檢查 A 軸界限與夾治具尺寸。',
   ru:'Проверьте пределы перемещения оси A и размеры креплений.',
   fr:'Vérifiez les limites de l’axe A et les dimensions du bridage.'
  })[lang]??'Check A-axis limits and workholding dimensions.';
  throw Error(a?.orientation==='B'?message.replace(/\bA\b/g,'B'):message);
 };
 function record(o,keys){
  if(!o||typeof o!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(o))||
    Object.keys(o).some(k=>!keys.includes(k)))invalid();
 }
 function range(v,lo=.001,hi=10000){
  if(!Number.isFinite(v)||v<lo||v>hi)invalid();
  return v;
 }
 record(a,['maxFeed','acceleration','minAngle','maxAngle','continuous','side','safetyMargin','autoAvoid','exampleHardware','chuck','jaws','tailstock','ddcsIndex','orientation','outputAxis']);
 // The historical rotaryA key and x-/x+ end identifiers are retained in
 // project snapshots. They refer to the longitudinal ends even on a Y bed.
 if(!['x-','x+'].includes(a.side))invalid();
 const out={maxFeed:range(a.maxFeed,1,360000),acceleration:range(a.acceleration,.001,100000),
  minAngle:range(a.minAngle,-360,0),maxAngle:range(a.maxAngle,0,360),side:a.side};
 if(out.minAngle===out.maxAngle)invalid();
 if(a.continuous!==undefined&&typeof a.continuous!=='boolean')invalid();
 if(a.continuous===true)out.continuous=true;
 // No orientation means A parallel to X. A legacy DDCS letter must never
 // change the physical mounting or the output of unrelated controllers.
 for(const key of ['orientation','outputAxis'])if(Object.hasOwn(a,key)){
  if(!['A','B'].includes(a[key]))invalid();
  out[key]=a[key];
 }
 if(Object.hasOwn(a,'ddcsIndex')){
  record(a.ddcsIndex,['letter','settleMs','stopMs']);
  const {letter,settleMs,stopMs}=a.ddcsIndex;
  if(!['A','B'].includes(letter)||!Number.isInteger(settleMs)||!Number.isInteger(stopMs))invalid();
  if(out.outputAxis&&out.outputAxis!==letter)invalid();
  out.ddcsIndex={letter,settleMs:range(settleMs,1,60000),stopMs:range(stopMs,0,60000)};
 }
 // Older setups had collision blocking only. Preserve that choice and the
 // old machine snapshot until the user explicitly edits these settings.
 if(Object.hasOwn(a,'safetyMargin'))out.safetyMargin=range(a.safetyMargin,0,1000);
 if(Object.hasOwn(a,'autoAvoid')){
  if(typeof a.autoAvoid!=='boolean')invalid();
  out.autoAvoid=a.autoAvoid;
 }
 if(Object.hasOwn(a,'exampleHardware')){
  if(typeof a.exampleHardware!=='boolean')invalid();
  if(a.exampleHardware)out.exampleHardware=true;
 }
 for(const [part,keys] of [['chuck',['diameter','length']],['jaws',['count','gripDiameter','depth','width','height','phase']],['tailstock',['diameter','length','tipDiameter','tipLength']]]){
  if(a[part]===undefined)continue;
  const v=a[part];record(v,keys);
  if(part==='jaws'&&(!out.chuck||!Number.isInteger(v.count)))invalid();
  out[part]={};
  for(const k of keys)out[part][k]=k==='count'?range(v[k],2,12):k==='phase'?range(v[k],-360,360):range(v[k]);
 }
 return out;
}
// Rigid tapping is opt-in per machine. These declarations are never inferred
// from the selected post, a library preset, or the presence of a fourth axis.
function machineTappingProfile(tapping){
 const allowed=['controller','synchronized','positionFeedback','reversible','minRPM','maxRPM','overrun'];
 if(!tapping||typeof tapping!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(tapping))||
    Object.keys(tapping).some(key=>!allowed.includes(key))||
    !allowed.every(key=>Object.hasOwn(tapping,key))||tapping.controller!=='linuxcnc'||
    tapping.synchronized!==true||tapping.positionFeedback!==true||tapping.reversible!==true)
  throw Error('Confirme o G33.1, a rotação atingida, a posição, o índice e a inversão do spindle.');
 const {controller,synchronized,positionFeedback,reversible,minRPM,maxRPM,overrun}=tapping;
 if(!Number.isInteger(minRPM)||!Number.isInteger(maxRPM)||minRPM<1||maxRPM>1000000||minRPM>maxRPM)
  throw Error('Confira a faixa de RPM para rosqueamento com macho. Use valores inteiros positivos.');
 if(!Number.isFinite(overrun)||overrun<.001||overrun>10000)
  throw Error('Informe o sobrecurso de inversão verificado, de 0,001 a 10000 mm.');
 return {controller,synchronized,positionFeedback,reversible,minRPM,maxRPM,overrun};
}

export function validateTappingMachine(machine,p){
 if(!machine?.tapping||!Number.isFinite(machine.maxFeed))
  throw Error('Habilite o rosqueamento sincronizado com macho em Máquinas.');
 const m=validateMachineProfile(machine),t=m.tapping;
 if(!Number.isInteger(p?.rpm)||p.rpm<t.minRPM||p.rpm>t.maxRPM)
  throw Error('A rotação do macho deve ser inteira e ficar na faixa verificada da máquina.');
 const feed=p.rpm*p.threadPitch;
 if(!Number.isFinite(p.threadPitch)||!(feed>0)||feed>Math.min(m.maxFeed,m.axes?.z?.maxFeed??Infinity))
  throw Error('O avanço sincronizado pelo passo e pela rotação excede o limite da máquina ou do eixo Z.');
 return t;
}

// Include machine identity as well as verified reversal and physical limits.
// Switching between registrations must not transfer a tap authorization.
export function tappingMachineKey(machine){
 if(!machine?.tapping)return '';
 const m=validateMachineProfile(machine);
 return JSON.stringify([m.id??null,m.name,m.tapping,m.maxFeed,m.acceleration,m.axes?.z?.maxFeed??m.maxFeed,m.axes?.z?.acceleration??m.acceleration]);
}

// Machine coordinates in mm. Neither a home position nor a work offset
// establishes the controller's stored G28 position. Never infer one from
// the other, or round an out-of-range target to a controller precision.
export function validateRetractReference(value){
 const invalid=()=>{
  const lang=globalThis.document?.documentElement?.lang;
  throw Error(({
   pt:'Confira os limites e destinos em coordenadas de máquina. Informe Z de G53 ou G28 dentro dos limites, com até 3 casas decimais. O estacionamento XY exige Z de G53.',
   es:'Revise los límites y destinos en coordenadas de máquina. Introduzca Z de G53 o G28 dentro de los límites, con hasta 3 decimales. El estacionamiento XY requiere Z de G53.',
   de:'Maschinengrenzen und Ziele prüfen. Z für G53 oder G28 innerhalb der Grenzen mit maximal 3 Nachkommastellen angeben. Die XY-Parkposition erfordert Z für G53.',
   it:'Verificare limiti e destinazioni in coordinate macchina. Inserire Z di G53 o G28 entro i limiti, con massimo 3 decimali. Il parcheggio XY richiede Z di G53.',
   fr:'Vérifiez les limites et les cibles en coordonnées machine. Indiquez Z pour G53 ou G28 dans les limites, avec 3 décimales maximum. Le stationnement XY exige Z pour G53.',
   tr:'Tezgâh koordinatlarındaki sınırları ve hedefleri kontrol edin. G53 veya G28 için hareket sınırları içinde en fazla 3 ondalık basamaklı bir Z değeri girin. XY park konumu için G53 Z değeri gereklidir.',pl:'Sprawdź granice i cele we współrzędnych maszyny. Podaj Z dla G53 lub G28 w granicach, z dokładnością do 3 miejsc po przecinku. Parkowanie XY wymaga Z dla G53.','zh-TW':'請檢查機械座標中的界限與目標位置。G53 或 G28 的 Z 值須在行程界限內，最多 3 位小數。XY 停靠位置需要 G53 的 Z 值。',
   ru:'Проверьте пределы и цели в координатах станка. Введите Z для G53 или G28 в пределах хода, до 3 знаков после запятой. Для парковки XY нужен Z для G53.'
  })[lang]??'Check limits and targets in machine coordinates. Enter G53 or G28 Z within travel, with at most 3 decimal places. XY parking requires G53 Z.');
 };
 function record(input,keys){
  if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input))||
     Object.keys(input).some(key=>!keys.includes(key)))invalid();
 }
 function coordinate(input,key){
  const n=input[key];
  if(!Object.hasOwn(input,key)||!Number.isFinite(n)||Math.abs(n)>1000000||Number(n.toFixed(3))!==n)invalid();
  return n===0?0:n;
 }
 function travel(input,out,axis,targets){
  const min=coordinate(input,'min'+axis),max=coordinate(input,'max'+axis);
  if(min>=max)invalid();
  out['min'+axis]=min;out['max'+axis]=max;
  for(const key of targets){
   const destination=coordinate(input,key);
   if(destination<min||destination>max)invalid();
   out[key]=destination;
  }
 }
 record(value,['minZ','maxZ','parkZ','storedZ','parkXY']);
 const out={},targets=['parkZ','storedZ'].filter(key=>Object.hasOwn(value,key));
 if(!targets.length)invalid();
 travel(value,out,'Z',targets);
 if(Object.hasOwn(value,'parkXY')){
  if(!Object.hasOwn(out,'parkZ'))invalid();
  record(value.parkXY,['minX','maxX','minY','maxY','x','y']);
  out.parkXY={};
  for(const axis of ['X','Y'])travel(value.parkXY,out.parkXY,axis,[axis.toLowerCase()]);
 }
 return out;
}

export function validateMachineProfile(input={}){
 machineObject(input,'Cadastro de máquina');const defaults=defaultMachineProfile(),name=input.name===undefined?defaults.name:input.name;
 if(typeof name!=='string'||!name.trim()||name.trim().length>80||/[\u0000-\u001f]/.test(name))throw Error('Nome da máquina: informe até 80 caracteres.');
 const out={name:name.trim()};
 if(input.id!==undefined){if(typeof input.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(input.id))throw Error('Identificador de máquina inválido.');out.id=input.id;}
 for(const [key,[label,max,zero]] of Object.entries(machineFields))out[key]=machineNumber(input[key]===undefined?defaults[key]:input[key],label,max,zero);
 // Keep absence distinct from explicit unknown for one-time migration of old
 // tool-local holders. Empty UI fields deliberately clear the machine geometry.
 for(const [key,label] of [['holderDiameter','Diâmetro do porta-ferramenta'],['holderLength','Comprimento do porta-ferramenta']])if(Object.hasOwn(input,key))out[key]=input[key]===undefined||input[key]===null||input[key]===''?null:machineNumber(input[key],label,2000);
 if(input.axes!==undefined){
  machineObject(input.axes,'Limites por eixo');if(Object.keys(input.axes).some(key=>!['x','y','z'].includes(key)))throw Error('Limites por eixo: use somente X, Y e Z.');const axes={};
  for(const axis of ['x','y','z'])if(Object.hasOwn(input.axes,axis)){
   const source=machineObject(input.axes[axis],'Eixo '+axis.toUpperCase());if(Object.keys(source).some(key=>!['maxFeed','acceleration'].includes(key)))throw Error('Eixo '+axis.toUpperCase()+': use avanço máximo e aceleração.');const values={};
   for(const key of ['maxFeed','acceleration'])if(Object.hasOwn(source,key)){const [label,max]=machineFields[key];values[key]=machineNumber(source[key],label+' do eixo '+axis.toUpperCase(),max);}
   if(Object.keys(values).length)axes[axis]=values;
  }
  if(Object.keys(axes).length)out.axes=axes;
 }
 if(input.rotaryA!==undefined)out.rotaryA=machineRotaryAxis(input.rotaryA);
 if(input.tapping!==undefined)out.tapping=machineTappingProfile(input.tapping);
 if(Object.hasOwn(input,'retractReference'))out.retractReference=validateRetractReference(input.retractReference);
 return out;
}
export function machineProfileKey(profile){
 const p=validateMachineProfile(profile);
 // A renamed/copied registration has identical physics. Explicit overrides
// equal to the inherited value also share cached timing, without losing the
// sparse saved overrides which must follow later edits of the global fields.
 return JSON.stringify([p.maxFeed,p.acceleration,p.rapidFeed,p.junctionDeviation,p.toolChangeSeconds,...['x','y','z'].flatMap(axis=>[p.axes?.[axis]?.maxFeed??p.maxFeed,p.axes?.[axis]?.acceleration??p.acceleration])]);
}
export function machineHolderKey(profile){const p=validateMachineProfile(profile);return JSON.stringify([p.holderDiameter??null,p.holderLength??null]);}
