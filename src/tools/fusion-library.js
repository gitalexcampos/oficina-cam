// @ts-check
// Decode Fusion's per-tool dimensions and cutting records without consulting storage or mutating the input.
const kinds = new Map([
 ['flat end mill','flat'], ['ball end mill','ball'], ['bull nose end mill','bull'],
 ['chamfer mill','vbit'], ['drill','drill'], ['tapered mill','tapered']
]);
const positive = value => Number.isFinite(value) && value > 0;
const label = value => typeof value === 'string' ? value.trim() : '';
const guidPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function invalid(reason){
 throw new Error(reason);
}

function cuttingRates(preset,scale,drill){
 const rpm = preset?.n;
 const feed = drill ? preset?.v_f_plunge : preset?.v_f;
 const plunge = preset?.v_f_plunge;
 if(!positive(feed) || !positive(plunge) || !positive(rpm) || rpm === 1 && feed === 1) return null;
 return drill ? {feed:feed*scale,rpm} : {feed:feed*scale,plunge:plunge*scale,rpm};
}

function readTool(row,validate){
 const g = row?.geometry;
 const kind = kinds.get(row?.type);
 if(!kind) return invalid('type');
 const scale = row.unit === 'millimeters' ? 1 : row.unit === 'inches' ? 25.4 : 0;
 if(!scale) return invalid('unit');
 if(!g || ![g.DC,g.LCF,g.LB,g.SFDM].every(positive)) return invalid('geometry');
 if(!Number.isInteger(g.NOF) || g.NOF < 1 || g.NOF > 12) return invalid('flutes');
 if(g.LB < g.LCF) return invalid('reach');
 if(g.HAND !== undefined && g.HAND !== true) return invalid('hand');
 const name = label(row.description) || [label(row.vendor),label(row['product-id'])].filter(Boolean).join(' ');
 if(!name || name.length > 500 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(name)) return invalid('name');
 const start = row['start-values'];
 const settings = Array.isArray(start?.presets) ? start.presets : start?.['*'] ? [start['*']] : [];
 const rates = settings.map(p => cuttingRates(p,scale,kind === 'drill'));
 const first = rates.find(Boolean);
 if(!first) return invalid('rates');
 const number = row['post-process']?.number;
 const requested = Number.isInteger(number) && number >= 1 && number <= 999 ? number : null;
 const raw = {
  name:name.slice(0,80), notes:name.length > 80 ? name : '', toolNumber:requested ?? 1,
  tool:kind, diameter:g.DC*scale, flute:g.LCF*scale, reach:g.LB*scale, shankDiameter:g.SFDM*scale, flutes:g.NOF, ...first
 };
 switch(kind){
  case 'bull':
   if(!positive(g.RE)) return invalid('geometry');
   raw.cornerRadius = g.RE*scale;
   break;
  case 'vbit':
   if(!positive(g.TA) || !Number.isFinite(g['tip-diameter'])) return invalid('geometry');
   raw.vAngle = 2*g.TA;
   raw.tipDiameter = g['tip-diameter']*scale;
   break;
  case 'tapered':
   if(!positive(g.TA) || !Number.isFinite(g.RE)) return invalid('geometry');
   if(g.RE !== 0 && g.RE !== g.DC/2) return invalid('profile');
   raw.tool = g.RE === 0 ? 'tapered-flat' : 'tapered-ball';
   raw.taperAngle = g.TA;
   break;
  case 'drill':
   if(!positive(g.SIG)) return invalid('geometry');
   raw.drillAngle = g.SIG;
   break;
 }
 try{
  return {tool:validate(raw),requested,settings,rates,scale};
 }catch{
  return invalid('validation');
 }
}

function makePreset(tool,source,rates,scale,position,validate){
 if(!rates) return invalid('rates');
 const name = label(source.name);
 if(!name || name.length > 120) return invalid('presetName');
 const drill = tool.tool === 'drill';
 const steps = {};
 if(!drill){
  if(source['use-stepdown'] !== true || source['use-stepover'] !== true ||
   !positive(source.stepdown) || !positive(source.stepover)) return invalid('steps');
  const depth = source.stepdown*scale/tool.diameter*100;
  const lateral = source.stepover*scale/tool.diameter*100;
  if(depth > 1000 || lateral > 80) return invalid('bounds');
  // These two profiles only expose cutting rates in the chamfer preset editor.
  if(tool.tool !== 'tapered-flat' && tool.tool !== 'vbit'){
   steps.depthPercent = depth;
   steps.stepPercent = lateral;
  }
 }
 if(tool.tool === 'bull') return invalid('presetKind');
 const id = tool.id+'-p'+position;
 try{
  return validate(tool,{id,toolId:tool.id,material:'custom-'+id,name,...rates,...steps});
 }catch{
  return invalid('bounds');
 }
}

function signature(tool,geometryOnly=false){
 const {id,toolNumber,feed,plunge,rpm,notes,...shape} = tool;
 return JSON.stringify(geometryOnly ? shape : {...shape,feed,plunge,rpm,notes});
}

// A deterministic local id survives a repeated import without relying on the T number.
// A collision or a local edit is a conflict, never permission to overwrite the existing record.
function localId(shape){
 let code = 0;
 for(let i=0;i<shape.length;i++) code = (Math.imul(code,31) + shape.charCodeAt(i)) >>> 0;
 return 'fusion-local-'+code.toString(36);
}

export function decodeToolFile(raw){
 let data;
 try{
  data = JSON.parse(raw.replace(/^\uFEFF/,''));
 }catch{
  return invalid('json');
 }
 if(data?.format === 'oficina-cam-tool-library') return null;
 const isTool = t => t && typeof t === 'object' && ['type','unit','geometry'].filter(k => Object.hasOwn(t,k)).length >= 2;
 if(!data || data.format != null || !Array.isArray(data.data) || !data.data.some(isTool)) return invalid('format');
 return data.data;
}

export function convertFusionTools(rows,existing,validateTool,validatePreset,previousPresets=[]){
 // Deleting a tool retains its presets. Re-importing must preserve those records.
 const presetIds = new Set(previousPresets.map(p => p.id));
 const materials = new Set(previousPresets.map(p => p.toolId+':'+p.material));
 const tools = [];
 const presets = [];
 const skipped = [];
 const byId = new Map(existing.map(t => [t.id,t]));
 const byShape = new Map(existing.map(t => [signature(t,true),t]));
 const sourceIds = new Map();
 const used = new Set(existing.map(t => t.toolNumber));
 const reserved = new Set(rows.map(row => row?.['post-process']?.number));
 let duplicates = 0;
 let renumbered = 0;
 let next = 1;
 for(const [i,row] of rows.entries()){
  let entry;
  try{
   entry = readTool(row,validateTool);
  }catch(error){
   skipped.push({row:i+1,reason:failureKind(error)});
   continue;
  }
  const {tool,requested,settings,rates,scale} = entry;
  const shape = signature(tool,true);
  const guid = label(row.guid).toLowerCase();
  let id = guidPattern.test(guid) ? 'fusion-'+guid : '';
  if(id){
   const previous = sourceIds.get(id);
   if(previous && previous !== signature(tool)) id = '';
   else sourceIds.set(id,signature(tool));
  }
  let match = byId.get(id);
  if(!id){
   id = localId(shape);
   match = byId.get(id) ?? byShape.get(shape);
  }
  if(match){
   if(signature(match) === signature(tool)) duplicates++;
   else skipped.push({row:i+1,reason:'conflict'});
   continue;
  }
  if(existing.length + tools.length >= 500) return invalid('toolLimit');
  if(!requested || used.has(requested)){
   while(next <= 999 && (used.has(next) || reserved.has(next))) next++;
   if(next > 999){
    next = 1;
    while(used.has(next)) next++;
   }
   tool.toolNumber = next;
   renumbered++;
  }
  const saved = {id,...tool};
  used.add(saved.toolNumber);
  byId.set(id,saved);
  byShape.set(shape,saved);
  tools.push(saved);
  for(const [p,setting] of settings.entries()){
   try{
    const preset = makePreset(saved,setting,rates[p],scale,p+1,validatePreset);
    if(presetIds.has(preset.id) || materials.has(id+':'+preset.material)) invalid('conflict');
    presets.push(preset);
   }catch(error){
    skipped.push({row:i+1,preset:p+1,reason:failureKind(error)});
   }
   if(presets.length > 2500) return invalid('presetLimit');
  }
 }
 return {tools,presets,skipped,duplicates,renumbered};
}

function failureKind(error){
 if(!(error instanceof Error)) throw error;
 return error.message;
}
