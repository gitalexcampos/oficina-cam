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
// A travel is measured in degrees. Keep it separate from the linear axes
// and their XYZ timing key. A malformed fixture must never disappear on import.
function machineRotaryAxis(a){
 const invalid=()=>{
  const lang=globalThis.document?.documentElement?.lang?.slice(0,2);
  throw Error(({
   pt:'Confira os limites do eixo A e as dimensões da fixação.',
   es:'Revise los límites del eje A y las dimensiones de la sujeción.',
   de:'Grenzwerte der A-Achse und Maße der Spannmittel prüfen.',
   it:'Verificare i limiti dell’asse A e le dimensioni dello staffaggio.',
   ru:'Проверьте пределы перемещения оси A и размеры креплений.',
   fr:'Vérifiez les limites de l’axe A et les dimensions du bridage.'
  })[lang]??'Check A-axis limits and workholding dimensions.');
 };
 function record(o,keys){
  if(!o||typeof o!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(o))||
    Object.keys(o).some(k=>!keys.includes(k)))invalid();
 }
 function range(v,lo=.001,hi=10000){
  if(!Number.isFinite(v)||v<lo||v>hi)invalid();
  return v;
 }
 record(a,['maxFeed','acceleration','minAngle','maxAngle','continuous','side','safetyMargin','autoAvoid','exampleHardware','chuck','jaws','tailstock','ddcsIndex']);
 if(!['x-','x+'].includes(a.side))invalid();
 const out={maxFeed:range(a.maxFeed,1,360000),acceleration:range(a.acceleration,.001,100000),
  minAngle:range(a.minAngle,-360,0),maxAngle:range(a.maxAngle,0,360),side:a.side};
 if(out.minAngle===out.maxAngle)invalid();
 if(a.continuous!==undefined&&typeof a.continuous!=='boolean')invalid();
 if(a.continuous===true)out.continuous=true;
 // The DDCS address is only an output alias for the existing axis about X.
 // Keep legacy snapshots unchanged unless an override was actually saved.
 if(Object.hasOwn(a,'ddcsIndex')){
  record(a.ddcsIndex,['letter','settleMs','stopMs']);
  const {letter,settleMs,stopMs}=a.ddcsIndex;
  if(!['A','B'].includes(letter)||!Number.isInteger(settleMs)||!Number.isInteger(stopMs))invalid();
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
