// Geometry, libraries, project parameters and simulation stay in their native
// metric units. Only committed user edits and the NC writer cross this boundary.
export const DEFAULT_UNIT_KEY='oficina-cam.default-length-unit.v1';
export const STL_PROMPT_KEY='oficina-cam.stl-unit-prompt.v1';
export const MM_PER_INCH=25.4;
let activeUnit='mm';
const measures={
 length:['mm','in',MM_PER_INCH],feed:['mm/min','in/min',MM_PER_INCH],
 acceleration:['mm/s²','in/s²',MM_PER_INCH],surfaceSpeed:['m/min','ft/min',.3048],
 perTooth:['mm/tooth','in/tooth',MM_PER_INCH],perRev:['mm/rev','in/rev',MM_PER_INCH],
 area:['mm²','in²',MM_PER_INCH**2],volume:['mm³','in³',MM_PER_INCH**3]
};
export function getProjectUnit(){return activeUnit;}
export function setProjectUnit(unit){
 if(unit!=='mm'&&unit!=='in')throw new RangeError('Invalid length unit');
 activeUnit=unit;
}
export function measureSuffix(kind='length',unit=activeUnit){return measures[kind][unit==='in'?1:0];}
export function displayMeasure(metric,kind='length',unit=activeUnit){
 return unit==='in'?metric/measures[kind][2]:metric;
}
export function formatMeasure(metric,kind='length',unit=activeUnit){
 if(metric===''||metric==null||!Number.isFinite(Number(metric)))return '';
 const n=displayMeasure(Number(metric),kind,unit);
 // Keep small tolerances visible. Never write this rounded text back into
 // canonical parameters just because a tab, language or unit changed.
 if(!n)return '0';
 return String(Number(n.toFixed(Math.max(6,Math.min(14,4-Math.floor(Math.log10(Math.abs(n))))))));
}
export function parseMeasure(text,kind='length',unit=activeUnit){
 const spec=measures[kind];
 if(!spec||!['mm','in'].includes(unit))return NaN;
 let value=String(text).trim().toLowerCase().replaceAll('−','-').replaceAll('″','"');
 if(!value||value.length>100)return NaN;
 // A suffix overrides the project for this entry only. Don't treat e.g.
 // a speed suffix as a length, or guess at thousands separators.
 const match=value.match(/((?:mm|inches|inch|in|ft|m|"|[а-я]+)(?:[²³]|\^?[23]|\/[a-z²^\d]+)?)$/);
 if(match){
  const suffix=match[1].replace(/\^?2$/,'²').replace(/\^?3$/,'³');
  const simple=['length','feed','perTooth','perRev','acceleration'].includes(kind);
  if(suffix===spec[0]||simple&&suffix==='mm')unit='mm';
  else if(suffix===spec[1]||simple&&['in','"','inch','inches'].includes(suffix))unit='in';
  else return NaN;
  value=value.slice(0,match.index).trim();
 }
 const fraction=value.match(/^([+-]?)(?:(\d+)[\s-]+)?(\d+)\s*\/\s*(\d+)$/);
 let n;
 if(fraction){
  const [,sign,whole,a,b]=fraction;
  if(!Number(b)||whole!==undefined&&Number(a)>=Number(b))return NaN;
  n=(sign==='-'?-1:1)*(Number(whole||0)+Number(a)/Number(b));
 }else{
  if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/.test(value))return NaN;
  n=Number(value.replace(',','.'));
 }
 if(unit==='in')n*=spec[2];
 return Number.isFinite(n)?Number(n.toPrecision(15)):NaN;
}
export function projectUnitSettings(value){
 if(value===undefined)return {display:'mm',output:'project'};
 if(!value||typeof value!=='object'||Array.isArray(value)||!['mm','in'].includes(value.display)||
   !['project','mm','in'].includes(value.output))throw Error('Formato ou versão de projeto não reconhecido.');
 return {display:value.display,output:value.output};
}
export function resolveOutputUnit(settings){
 const {display,output}=projectUnitSettings(settings);
 return output==='project'?display:output;
}
