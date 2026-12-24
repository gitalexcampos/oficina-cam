import {getProjectUnit,formatMeasure,parseMeasure,measureSuffix} from './units.js';

// Explicit dimensional schema. Never infer the quantity from translated text,
// or from the numeric input type alone (angles, counts, pixels, RPM, etc.).
const dimensions=new Map();
function register(kind,keys,prefixes=['']){
 for(const prefix of prefixes)for(const key of keys.trim().split(/\s+/))dimensions.set(prefix+key,kind);
}
register('length',`
 originX originY originZValue marginX marginY top bottomMargin
 scallopHeight meshTolerance step allowance resolution depth smoothingTolerance
 adaptive2dHelixDiameter adaptiveLoad adaptiveFineStep adaptiveHelixDiameter contourDepth
 profileWidth profileOffset profileRampStep profileTabWidth profileTabHeight profileTabSpacing
 faceMarginX faceMarginY faceExtension cavity-height limitTopOffset limitBottomOffset safe
 drill-x drill-y drill-safe drillRetract drillChipLift drillPilotDiameter drillPilotDepth step-drill-tip
 tapRetract tapPilotDiameter tapPilotDepth boreDiameter axialAllowance radialCorrection
 threadDiameter threadMinorDiameter holeClearance seatDiameter seatDepth seatTipOffset seatPilotDepth
 chamferWidth chamferDepth chamferTipOffset jointClearance jointBand jointStepdown jointStepover
 formRoughStepdown formRoughAllowance slotWidth reach-resolution post-retract-zero
 dxf-thickness svg-thickness svg-length relief-width image-height relief-range relief-base
 photo-spacing photo-depth photo-reserve photo-min-depth photo-stock photo-z-error photo-tip-error
 vector-spur vector-spacing vector-window vector-tolerance vector-stock
 asm-gap-x asm-gap-y asm-pack-gap asm-pack-margin rr-x0 rr-x1
`);
register('length',`
 diameter barrelRadius cornerRadius bodyDiameter bodyLength neckDiameter neckLength tipDiameter
 tapLeadLength drillTipDiameter drillPilotLength flute reach shankDiameter
 pilotDiameter threadPitchMin threadPitchMax
`,['','library-']);
register('perRev','tapPitch threadPitch library-threadPitch');
const rateGroups=['','library-','preset-library-'];
register('length','drillPeck',['','preset-library-']);
register('feed','feed plunge',rateGroups);
register('feed','profileRampFeed');
register('perTooth','feedPerTooth',rateGroups);
register('surfaceSpeed','cuttingSpeed',rateGroups);
register('area','vector-min-area');
register('length','width depth diameter height clearance x y z',['fixture-']);
register('length','0 1 2',['asm-size-','asm-min-','asm-max-']);
register('length','x y',['lead-entry-','lead-exit-']);
register('length','length radius vertical',['lead-in-','lead-out-']);
register('length','holderDiameter holderLength junctionDeviation tapping-overrun',['machine-']);
register('length','minX minY minZ maxX maxY maxZ x y parkZ storedZ',['machine-retract-']);
const machineAxes=['machine-','machine-x-','machine-y-','machine-z-'];
register('feed','maxFeed',machineAxes);
register('feed','machine-rapidFeed');
register('acceleration','acceleration',machineAxes);
register('length',`
 safetyMargin chuck-diameter chuck-length jaws-gripDiameter jaws-depth jaws-width jaws-height
 tailstock-diameter tailstock-length tailstock-tipDiameter tailstock-tipLength
`,['machine-a-']);
register('length','length width height offsetY offsetZ fixtureRadius clearance side-left side-right',['rotary-']);
register('length','diameter length offsetX clearance',['wrap-','finish-']);
register('length','wrap-height');
register('length','stock-diameter stock-length offsetY offsetZ step scallop tolerance depth stepDown allowance restLimit',['finish-']);

export function fieldMeasureKind(input){
 return dimensions.get(input.id)??(input.closest?.('.form-editor')?'length':null);
}

const editors=new WeakMap();
const installed=new WeakSet();
const selector='input[type=number],input[data-unit-field]';
const invalid={
 pt:'Medida inválida',en:'Invalid measurement',es:'Medida no válida',de:'Ungültiges Maß',
 fr:'Mesure non valide',it:'Misura non valida',ru:'Неверное значение',tr:'Geçersiz ölçü',pl:'Nieprawidłowy wymiar'
};
function bound(input,key){
 return input[key]===''?NaN:Number(input[key]);
}
function validate(input,state){
 const n=Number(state.metric),unit=measureSuffix(state.kind,state.unit);
 let message='';
 if(state.metric!==''){
  if(!Number.isFinite(n))message=invalid[input.ownerDocument.documentElement.lang]??invalid.en;
  else for(const [key,symbol] of [['min','≥'],['max','≤']]){
   const limit=bound(input,key);
   if(key==='min'?n<limit:n>limit){
    message=symbol+' '+formatMeasure(limit,state.kind,state.unit)+' '+unit;
    break;
   }
  }
 }
 input.setCustomValidity(message);
}

// Only the native editor holds display text. The existing CAM forms, library
// and setup code read/write metric .value and .valueAsNumber. The accessors
// are local to the bound element. Never change a browser prototype or parse a
// rounded display value on a programmatic refresh.
export function displayedFieldValue(input){
 const state=editors.get(input);
 return state?state.native.get.call(input):input.value;
}
function capture(input,state){
 const raw=state.native.get.call(input);
 if(raw!==state.shown){
  state.shown=raw;
  state.metric=raw.trim()===''?'':String(parseMeasure(raw,state.kind,state.unit));
  validate(input,state);
 }
 return state.metric;
}
function write(input,state,value){
 const text=String(value??'').trim();
 state.metric=text!==''&&Number.isFinite(Number(text))?text:'';
 // Entering a suffix after a precise decimal must preserve every typed digit.
 state.shown=state.unit==='mm'?state.metric:formatMeasure(state.metric,state.kind,state.unit);
 state.native.set.call(input,state.shown);
 validate(input,state);
}
function bind(input,kind,unit){
 const value=input.value;
 const proto=input.ownerDocument.defaultView.HTMLInputElement.prototype;
 const state={unit,kind,native:Object.getOwnPropertyDescriptor(proto,'value')};
 editors.set(input,state);
 input.dataset.unitField=kind;
 input.type='text';
 Object.defineProperties(input,{
  value:{configurable:true,get(){return capture(input,state);},set(v){write(input,state,v);}},
  valueAsNumber:{configurable:true,get(){const s=capture(input,state);return s===''?NaN:Number(s);},set(v){write(input,state,v);}}
 });
 write(input,state,value);
 return state;
}
function restore(input,state){
 const value=capture(input,state);
 if(value==='NaN')return;
 editors.delete(input);
 delete input.value;
 delete input.valueAsNumber;
 delete input.dataset.unitField;
 input.setCustomValidity('');
 input.type='number';
 input.value=value;
}
function adapt(input){
 const state=editors.get(input),unit=getProjectUnit();
 if(state){
  if(state.unit!==unit){
   capture(input,state);
   state.unit=unit;
   if(unit==='mm')restore(input,state);
   else if(state.metric!=='NaN')write(input,state,state.metric);
  }
  if(editors.has(input))validate(input,state);
 }else if(unit==='in'&&input.type==='number'){
  const kind=fieldMeasureKind(input);
  if(kind)bind(input,kind,unit);
 }
}
export function refreshUnitFields(root=globalThis.document){
 if(root?.matches?.(selector))adapt(root);
 for(const input of root?.querySelectorAll?.(selector)??[])adapt(input);
}

// Native numeric controls in metric projects keep their spinners and browser
// validation until an explicit unit, fraction or locale separator is typed.
function expression(input){
 if(input?.type!=='number'||input.disabled||input.readOnly)return;
 const kind=fieldMeasureKind(input);
 if(!kind)return;
 bind(input,kind,getProjectUnit());
 const end=displayedFieldValue(input).length;
 input.setSelectionRange(end,end);
}
function keydown(event){
 const input=event.target;
 if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||input.disabled||input.readOnly)return;
 if(/^[\s/,"a-z″]$/i.test(event.key)&&event.key.toLowerCase()!=='e')expression(input);
 const state=editors.get(input);
 if(!state||!['ArrowUp','ArrowDown'].includes(event.key))return;
 event.preventDefault();
 // 'step' is a keyboard increment in internal units. It must not quantize a
 // typed fraction (e.g. 1/4 in is not a multiple of a 0.1 mm arrow step).
 const step=Number(input.step)||1,sign=event.key==='ArrowUp'?1:-1;
 const min=bound(input,'min'),max=bound(input,'max');
 const n=(input.valueAsNumber||0)+sign*step;
 input.value=Number(Math.max(Number.isFinite(min)?min:-Infinity,Math.min(Number.isFinite(max)?max:Infinity,n)).toPrecision(15));
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.dispatchEvent(new Event('change',{bubbles:true}));
}
export function installUnitFields(doc=globalThis.document){
 if(!doc||installed.has(doc))return;
 installed.add(doc);
 refreshUnitFields(doc);
 doc.addEventListener('focusin',e=>{if(e.target.matches?.(selector))adapt(e.target);},true);
 doc.addEventListener('keydown',keydown,true);
 doc.addEventListener('paste',e=>{
  const input=e.target,text=e.clipboardData?.getData('text/plain');
  if(input.type==='number'&&text&&/[^\d.eE+\-]/.test(text)){
   expression(input);
   if(editors.has(input))input.select();
  }
 },true);
 for(const name of ['input','change','blur'])doc.addEventListener(name,e=>{
  const input=e.target,state=editors.get(input);
  if(!state)return;
  const value=capture(input,state);
  if(name==='blur'&&value!=='NaN'){
   if(state.unit==='mm')restore(input,state);
   else write(input,state,value);
  }
 },true);
 // Library, rotary, import and form-profile editors are mounted on demand.
 new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='attributes'){
    const input=record.target,state=editors.get(input);
    if(state)validate(input,state);
   }else for(const node of record.addedNodes){
    if(node.nodeType===1&&(node.tagName==='INPUT'||node.childElementCount))refreshUnitFields(node);
   }
  }
 }).observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['min','max']});
}
