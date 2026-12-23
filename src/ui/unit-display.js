import {setMeasureRenderer} from '../i18n/i18n.js';
import {getProjectUnit,formatMeasure,displayMeasure,measureSuffix,MM_PER_INCH} from './units.js';

// All inputs, geometry and post-processors own their canonical values. This
// renderer only sees localized *output* and never feeds a rounded value back.
// Reuse the i18n source cache instead of observing and rewriting its output.
export function refreshUnitDisplay(){
 setMeasureRenderer(getProjectUnit()==='in'?inchText:null);
}
export function installUnitDisplay(){refreshUnitDisplay();}

// Use the source numbers for small features in the viewport. Converting the
// old two-place label for a 1/8" cutter (3.18 mm) would show a false diameter.
const liveValues=new WeakMap();
export function setMeasureReadout(element,text,values){
 liveValues.set(element,{text,values});
 element.textContent=text;
}
// Reports are localized and converted after formatting. Keep at least
// three decimals in mm, but don't first round a 0.001" tolerance to 0.025 mm.
export function reportMillimeters(value){
 return value.toFixed(9).replace(/(\.\d{3}\d*?)0+$/,'$1');
}
export function displayLength(value,digits=3){
 return getProjectUnit()==='in'?formatMeasure(value):value.toFixed(digits);
}
export function drawingLength(value,locale){
 const digits=getProjectUnit()==='in'?5:3;
 return displayMeasure(value).toLocaleString(locale,{maximumFractionDigits:digits})+' '+measureSuffix();
}
// Image panels are modal. Retain source precision until the renderer scales
// the complete caption, including both sides of an aspect-locked size.
export function captionMetric(value,digits=3,keepZeroes=false){
 if(getProjectUnit()==='in')return String(value);
 return keepZeroes?value.toFixed(digits):String(Number(value.toFixed(digits)));
}

const number=String.raw`[+\-−]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+\-]?\d+)?`;
const readNumber=s=>Number(s.replace(',','.').replace('−','-'));
const allNumbers=new RegExp(number,'gu');
const unitName=String.raw`(?:(?:mm|мм)(?:[²³]|\/[\p{L}²]+)?|(?:cm|см)³|(?:m|м)\/(?:min|dk|dak|мин))(?![\p{L}\p{N}])`;
// Handle dimensions, signed coordinates, ranges and unit-only captions as
// separate tokens. In particular do not scale tool numbers, G54, A or RPM.
const tokens=new RegExp([
 String.raw`(?<literal>“[^”]*”|"[^"\n]*"|(?:[A-Za-z]:[\\/]|\\\\)[^\n]*|[^\s<>"“”]*\.(?:stl|step|stp|ste|igs|iges|obj|dxf|svg|png|jpe?g|tap|ofcam|nc|json)\b)`,
 String.raw`(?<density>${number})\s+(?<noun>[\p{L}]+)\/(?:mm|мм)(?!\p{L})`,
 String.raw`(?<![\p{L}\d.,])(?<prefix>[XYZRØ]\s*)?(?<amount>${number}(?:\s*(?:×|–|…|\/)\s*${number})*)(?<gap>\s*)(?<symbol>${unitName})`,
 String.raw`(?<![\p{L}\d])(?<coord>[XYZRØ]\s*)(${number})(?![\d.,]*\d|°|%|\p{L})`,
 String.raw`(?<![\p{L}\d])(?<label>${unitName})`
].join('|'),'gu');
function convertQuantity(values,symbol,original){
 const kind=symbol.endsWith('³')?'volume':symbol.includes('/')?(/^[mм]\//.test(symbol)?'surfaceSpeed':'length'):symbol.endsWith('²')?'area':'length';
 const multiplier=/^(cm|см)³/.test(symbol)?1000:1;
 return values.replace(allNumbers,n=>(n.startsWith('+')?'+':'')+formatMeasure(original?.next().value??readNumber(n)*multiplier,kind,'in'));
}
function unitLabel(symbol){
 if(/^[mм]\//.test(symbol))return 'ft'+symbol.slice(1);
 return 'in'+symbol.slice(2);
}
function imperialText(text,original){
 return text.replace(tokens,(match,...args)=>{
  const g=args.at(-1);
  if(g.literal)return match;
  if(g.density)return Number((readNumber(g.density)*MM_PER_INCH).toFixed(3))+' '+g.noun+'/in';
  if(g.symbol)return (g.prefix||'')+convertQuantity(g.amount,g.symbol,original)+g.gap+unitLabel(g.symbol);
  if(g.coord)return g.coord+convertQuantity(match.slice(g.coord.length),'mm',original);
  return unitLabel(g.label);
 });
}

const numericDisplays=new Set(['library-special-value','barrel-peak']);
const projectSelectors=new Set(['library-list','operation-library-select','jointRoughTool','formRoughTool','reach-tool','vector-inspect-tool','preset-library-tool']);
// These panels handle their own translations, but opt in to project measures.
const ownTranslations='.asm-panel [data-label],.asm-pack-dialog [data-key],#asm-pack-size,.fixtures-panel,.rotary-panel,#rr-editor,#finish-dialog,#wrap-dialog,.machine-library,#sim-safety';
const excluded='.export-panel,.tree-heading,.workspace-top,.asm-operation-parts,#asm-source,#asm-docs,#fixture-list,#machine-list,pre,code,script,style,textarea,[data-unit-skip]';
const unitWord=/milímetros|millim(?:eters|etres|etri|ètres|etern?)|миллиметрах|milimetre/giu;

function inchText(text,el,skip,source){
 if(!el||!text)return text;
 const id=el.id,tag=el.tagName?.toLowerCase();
 if(tag==='option'&&/^(?:mm|cm|in|м[м]|m|ft)$/.test(el.value))return text;
 if(el.closest?.(excluded))return text;
 const live=liveValues.get(el);
 if(live&&live.text===source){
  if(!live.values.length)return text;
  if(id==='rotation-summary'||id==='stock-summary')return imperialText(text,live.values.values());
  if(id==='sim-volume')return text.replace(/[\d.,]+\s*(?:cm|см)³/u,formatMeasure(live.values[0],'volume')+' in³');
  const values=live.values.map(n=>formatMeasure(n));
  return id==='sim-position'?values.map((v,i)=>'XYZ'[i]+' '+v).join('   '):values.join(' × ');
 }
 // Author-defined names can contain literal dimensions. Only the separate,
 // app-generated suffix belongs to our display unit.
 if(id==='reach-map-tool'||tag==='option'&&projectSelectors.has(el.parentElement?.id)&&!el.hasAttribute?.('data-i18n-authored')){
  return text.replace(/ · Ø\s*[\d.,]+(?: mm)?$/u,match=>imperialText(match));
 }
 if(skip&&!el.closest?.(ownTranslations))return text;
 if(numericDisplays.has(id)){
  const value=readNumber(text);
  if(text.trim()&&Number.isFinite(value))return formatMeasure(value);
 }
 if(id==='viewport-stl-dimensions'||id==='viewport-stock-dimensions')return convertQuantity(text,'mm');
 if(id==='viewport-dimensions')return 'X × Y × Z · in';
 if(el.closest?.('#cam-context-help')){
  // Unit-bearing formulas are rewritten together, including the divisor.
  if(source.startsWith('Referência em metros por minuto:'))return text.replace(/^.*?1000[^.]*\./u,'Vc [ft/min] = π × Ø [in] × RPM ÷ 12.');
  text=text.replace(unitWord,'in').replace(/3[.,\s]000(?=\s*(?:mm|мм)\/)/gu,'3000');
  if(source.includes('até 3.000'))text=text.replace(/3[.,\s]?000/u,formatMeasure(3000,'feed'));
 }
 return imperialText(text);
}
