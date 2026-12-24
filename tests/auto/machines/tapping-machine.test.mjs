import assert from 'node:assert/strict';
import {I18N_TAPPING} from '../../../src/i18n/tapping-i18n.js';
import {I18N_TR} from '../../../src/i18n/i18n-tr.js';
import {I18N_PL} from '../../../src/i18n/i18n-pl.js';
import {translateText,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {defaultMachineProfile,defaultProjectMachine,validateMachineProfile,validateTappingMachine,tappingMachineKey,machineProfileKey} from '../../../src/machines/machine-profile.js';
import {captureAppSettings,serializeAppSettings,parseAppSettings} from '../../../src/app/app-settings.js';
import {parseMachineLibrary,serializeMachineLibrary,importMachineLibrary} from '../../../src/machines/machine-library.js';

const tapping={controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:800,overrun:.8};
const machine={...defaultMachineProfile(),id:'tap-test',tapping,axes:{z:{maxFeed:600,acceleration:120}}};
const operation={tool:'tap',operation:'tap',rpm:400,threadPitch:1.5};
for(const legacy of [defaultMachineProfile(),defaultProjectMachine(),undefined]){
 assert.equal(tappingMachineKey(legacy),'');
 assert.throws(()=>validateTappingMachine(legacy,operation),/Habilite/);
}
assert.deepEqual(validateTappingMachine(machine,operation),tapping);
for(const rpm of [100,800])assert.doesNotThrow(()=>validateTappingMachine(machine,{...operation,rpm,threadPitch:.5}));
for(const rpm of [99,801,100.5,NaN,'400',undefined])assert.throws(()=>validateTappingMachine(machine,{...operation,rpm}),/rotação/);
for(const threadPitch of [0,-1,1.51,'1.5',Infinity,NaN])assert.throws(()=>validateTappingMachine(machine,{...operation,threadPitch}),/avanço/);
assert.throws(()=>validateTappingMachine({...machine,maxFeed:599},operation),/avanço/,'Z-specific limit cannot relax the global feed limit');
assert.throws(()=>validateTappingMachine({...machine,maxFeed:undefined},operation),/Habilite/);
for(const key of Object.keys(tapping)){
 const incomplete={...tapping};delete incomplete[key];
 assert.throws(()=>validateMachineProfile({...machine,tapping:incomplete}),'no default for '+key);
}
for(const patch of [{synchronized:false},{positionFeedback:1},{reversible:'true'},{controller:'mach3'},{controller:'linuxcnc\n'},{unknown:true},{overrun:0},{overrun:.0001},{overrun:Infinity},{overrun:-1},{overrun:'0.8'},{minRPM:0},{minRPM:800.5},{minRPM:801},{maxRPM:1000001},{maxRPM:'800'}]){
 const damaged={...machine,tapping:{...tapping,...patch}};
 assert.throws(()=>validateMachineProfile(damaged));
 assert.throws(()=>validateTappingMachine(damaged,operation));
 assert.throws(()=>serializeMachineLibrary([damaged]));
}
for(const malformed of [null,[],false,'true'])assert.throws(()=>validateMachineProfile({...machine,tapping:malformed}));
const [restored]=parseMachineLibrary(serializeMachineLibrary([machine]));
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
importMachineLibrary(storage,serializeMachineLibrary([machine]));
assert.deepEqual(parseAppSettings(serializeAppSettings(captureAppSettings(storage))).machines,[machine]);
assert.deepEqual(restored,machine);assert.notEqual(restored.tapping,tapping);
assert.equal(tappingMachineKey(restored),tappingMachineKey(machine));
for(const patch of [{id:'other'},{name:'Another'},{tapping:{...tapping,overrun:.9}},{axes:{z:{maxFeed:500}}},{maxFeed:3100},{acceleration:140},{axes:{z:{maxFeed:600,acceleration:121}}}])
 assert.notEqual(tappingMachineKey(machine),tappingMachineKey({...machine,...patch}));
assert.equal(machineProfileKey(machine),machineProfileKey({...machine,tapping:undefined}),'regular machining estimates are independent of tap capability');
for(const [source,row] of Object.entries(I18N_TAPPING))for(const lang of INTERFACE_LANGUAGES){
 const expected=lang==='pt'?source:lang==='tr'?I18N_TR[source]:lang==='pl'?I18N_PL[source]:row[lang];
 assert.ok(expected?.trim(),lang+': '+source);
 assert.equal(translateText(source,lang),expected,lang+': '+source);
}
assert.equal(translateText('Macho','en'),'Male tenon','tap translations must not replace the joinery term');
assert.equal(translateText('Macho de roscar','en'),'Tap');
console.log('PASS: opt-in rigid tapping, machine limits, reversal overrun, machine identity and portable library validation.');
