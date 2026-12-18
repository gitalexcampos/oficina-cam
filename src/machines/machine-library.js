import {appStorage} from '../desktop/desktop.js';
import {defaultMachineProfile,defaultProjectMachine,validateMachineProfile} from './machine-profile.js';
export const MACHINE_LIBRARY_KEY='oficina-cam.machines.v1';
export const MACHINE_DEFAULTS_KEY='oficina-cam.default-machines.v1';
// Settings imports still write the original seed marker. Keep this one-time
// upgrade local so restoring a backup cannot bring a deleted preset back.
const machineXYZASeedKey='oficina-cam.default-machine-xyza.v1';
const machineXYZAHardwareKey='oficina-cam.default-machine-xyza-hardware.v1';
const machineLibraryFormat='oficina-cam-machine-library',machineLibraryLimit=100;
const machineNameKey=name=>name.trim().normalize('NFC').toLocaleLowerCase('pt-BR');
function machineRecord(input){const profile=validateMachineProfile(input);if(!profile.id)throw Error('Identificador de máquina inválido.');return profile;}
function machineRecords(records){
 if(!Array.isArray(records)||records.length>machineLibraryLimit)throw Error('A biblioteca deve conter até 100 máquinas.');const names=new Set(),ids=new Set();
 return records.map(input=>{const profile=machineRecord(input),name=machineNameKey(profile.name);if(names.has(name)||ids.has(profile.id))throw Error('A biblioteca contém nomes ou identificadores de máquina repetidos.');names.add(name);ids.add(profile.id);return profile;});
}
function machineSameRecord(a,b){const left=validateMachineProfile(a),right=validateMachineProfile(b);for(const value of [left,right]){const diameter=value.holderDiameter??null,length=value.holderLength??null;delete value.id;delete value.holderDiameter;delete value.holderLength;value.holderDiameter=diameter;value.holderLength=length;}return JSON.stringify(left)===JSON.stringify(right);}
export function parseMachineLibrary(raw){
 let data;try{data=JSON.parse(raw);}catch{throw Error('Arquivo da biblioteca de máquinas não é um JSON válido.');}
 if(data?.format!==machineLibraryFormat||data.version!==1)throw Error('Formato ou versão da biblioteca de máquinas não reconhecido.');return machineRecords(data.machines);
}
export function serializeMachineLibrary(machines){return JSON.stringify({format:machineLibraryFormat,version:1,machines:machineRecords(machines)},null,2);}
export function readMachineLibrary(storage=appStorage()){const raw=storage.getItem(MACHINE_LIBRARY_KEY);return raw===null?[]:parseMachineLibrary(raw);}
function writeMachineLibrary(storage,machines){const raw=serializeMachineLibrary(machines);storage.setItem(MACHINE_LIBRARY_KEY,raw);return parseMachineLibrary(raw);}
function machineUntouchedXYZA(machine){
 if(machine.id!=='default-machine-xyza')return false;
 // These are the two historical factory profiles, before and after adding
 // avoidance. Match every field including the name and absent holder values.
 const previous={id:'default-machine-xyza',name:'CNC XYZ + A',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0};
 const axis={maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,side:'x-',continuous:true};
 return [axis,{...axis,safetyMargin:1,autoAvoid:true}].some(rotaryA=>
  JSON.stringify(machine)===JSON.stringify(machineRecord({...previous,rotaryA})));
}
export function seedDefaultMachines(storage=appStorage()){
 const machines=readMachineLibrary(storage);
 const seeded=storage.getItem(MACHINE_DEFAULTS_KEY)==='1';
 if(storage.getItem(machineXYZASeedKey)==='1'){
  if(storage.getItem(machineXYZAHardwareKey)==='1')return machines;
  // Upgrade a seeded registration in place only once. Never infer hardware
  // when parsing a project, importing a backup or reading a user profile.
  const index=seeded?machines.findIndex(machineUntouchedXYZA):-1;
  if(index>=0){
   machines[index]=machineRecord({id:machines[index].id,...defaultProjectMachine()});
   writeMachineLibrary(storage,machines);
  }
  storage.setItem(machineXYZAHardwareKey,'1');
  return machines;
 }
 const fresh=!seeded&&!machines.length&&storage.getItem(MACHINE_LIBRARY_KEY)===null;
 // A prior seed is eligible only if the original, untouched XYZ record is
 // still present. Keep it for old projects and append rather than replace.
 const legacy=machineRecord({id:'default-machine-3axis',...defaultMachineProfile()});
 const untouched=seeded&&machines.some(m=>m.id===legacy.id&&JSON.stringify(m)===JSON.stringify(legacy));
 const preset={id:'default-machine-xyza',...defaultProjectMachine()};
 if((fresh||untouched)&&machines.length<machineLibraryLimit&&
    !machines.some(machine=>machine.id===preset.id||machineNameKey(machine.name)===machineNameKey(preset.name))){
  machines.push(preset);writeMachineLibrary(storage,machines);
 }
 // Commit the data before marking seeding complete. A failed marker write is
 // retryable; subsequent intentional deletion/edits are never undone.
 if(!seeded)storage.setItem(MACHINE_DEFAULTS_KEY,'1');
 storage.setItem(machineXYZAHardwareKey,'1');
 storage.setItem(machineXYZASeedKey,'1');return machines;
}
export function saveLibraryMachine(storage,input,original=null){
 const profile=validateMachineProfile(input),machines=readMachineLibrary(storage);let index=-1;
 if(original){index=machines.findIndex(machine=>machine.id===original.id);if(index<0||!machineSameRecord(machines[index],original))throw Error('Este cadastro mudou em outra aba. Selecione a máquina novamente antes de salvar.');}
 if(machines.some((machine,i)=>i!==index&&machineNameKey(machine.name)===machineNameKey(profile.name)))throw Error('Já existe uma máquina com esse nome. Edite o cadastro ou escolha outro nome.');
 const saved={...profile,id:original?.id??crypto.randomUUID()};if(index<0)machines.push(saved);else machines[index]=saved;
 writeMachineLibrary(storage,machines);return saved;
}
export function deleteLibraryMachine(storage,original){
 const machines=readMachineLibrary(storage),current=machines.find(machine=>machine.id===original?.id);
 if(!current||!machineSameRecord(current,original))throw Error('Este cadastro mudou em outra aba. Selecione a máquina novamente antes de excluir.');
 return writeMachineLibrary(storage,machines.filter(machine=>machine.id!==original.id));
}
export function importMachineLibrary(storage,raw){
 const incoming=parseMachineLibrary(raw),machines=readMachineLibrary(storage);let added=0,skipped=0;
 for(const machine of incoming){
  const sameId=machines.find(item=>item.id===machine.id),sameName=machines.find(item=>machineNameKey(item.name)===machineNameKey(machine.name));
  if(sameName){if(machineSameRecord(sameName,machine)){skipped++;continue;}throw Error('Importação cancelada: a máquina “'+machine.name+'” já existe com outros dados. Nenhuma máquina foi alterada.');}
  machines.push({...machine,id:sameId?crypto.randomUUID():machine.id});added++;
 }
 writeMachineLibrary(storage,machines);return {added,skipped};
}
