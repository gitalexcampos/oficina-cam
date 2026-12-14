// Motion values affect simulation/time estimates; holder geometry belongs to
// the setup machine and is used by reach/fixture checks. Neither configures a
// controller or changes its exported G64 settings.
export function defaultMachineProfile(){return {name:'CNC 3 eixos',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0};}
export function isBuiltInMachineName(machine){return machine.name==='CNC 3 eixos'&&(!machine.id||machine.id==='default-machine-3axis');}
const machineFields={maxFeed:['Avanço máximo',1000000,false],acceleration:['Aceleração',100000,false],rapidFeed:['Avanço rápido',1000000,false],junctionDeviation:['Desvio de junção da estimativa',100,true],toolChangeSeconds:['Tempo de troca de ferramenta',86400,true]};
function machineObject(value,label){if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error(label+' inválido.');return value;}
function machineNumber(value,label,max,zero=false){if(typeof value!=='number'||!Number.isFinite(value)||(zero?value<0:value<=0)||value>max)throw Error(label+': informe um número '+(zero?'de zero':'maior que zero')+' até '+max+'.');return value;}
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
