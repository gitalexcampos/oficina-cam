import {validateTaper,validateToolReachParameters,getToolReach} from './cutter.js';
// Speeds belong to the cutter, independently of strategy. 150% axial / 25%
// radial are editable user defaults, not a guarantee of constant engagement.
const presetSources={
 mekanika:{title:'Mekanika · carga por dente e avanço',url:'https://www.mekanika.io/en/blog/cnc-milling/cnc-feeds-speeds-explained'},
 sienci:{title:'Sienci · materiais e ferramentas para CNC',url:'https://resources.sienci.com/view/cnc-feeds-speeds/?print=print'},
 amana:{title:'Amana · fresas de perfil 3D, ponta de 1 mm',url:'https://www.amanatool.com/pub/media/productattachments/ZrN-3D-Profiling-Feed-Chip-Load-Chart-v9.pdf'}
};
const presetMaterials={
 softwood:{label:'MDF / Pinus / Madeira macia',rpm:20000,chip:[.04,.05,.06,.09,.10],taperChip:.040},
 plywood:{label:'Compensado / Madeira média',rpm:18000,chip:[.03,.05,.06,.08,.09],taperChip:.035},
 hardwood:{label:'Madeira dura · Ipê, Jatobá, Roxinho',rpm:16000,chip:[.02,.04,.06,.08,.10],taperChip:.030},
 aluminum:{label:'Alumínio · referência 6061',rpm:16000,chip:[.01,.02,.02,.03,.04]}
};
const presetOperationNames={face:'Faceamento',rough:'Desbaste em camadas',adaptive3d:'Desbaste Adaptativo 3D',contours2d:'Contornos 2D',parallel:'Paralelo 3D'};
const presetToolNames={flat:'Topo reto',ball:'Esférica','tapered-ball':'Cônica esférica'};
function presetInterpolate(d,values){const ds=[2,3,4,6,8];for(let i=1;i<ds.length;i++)if(d<=ds[i])return values[i-1]+(values[i]-values[i-1])*(d-ds[i-1])/(ds[i]-ds[i-1]);return values.at(-1);}
function presetRound(value){return Math.floor((value+1e-10)*1000)/1000;}
function presetCutterError(p){
 if(!p||!Object.hasOwn(presetToolNames,p.tool))return 'Geometria de fresa inválida.';
 if(!Number.isFinite(p.diameter)||p.diameter<=0||p.diameter>2000||!Number.isFinite(p.flute)||p.flute<=0||p.flute>2000)return 'Confira o diâmetro e o corte útil reais da ferramenta.';
 if(!Number.isInteger(p.flutes??2)||(p.flutes??2)<1||(p.flutes??2)>12||p.flutes===null)return 'Número de cortes: inteiro de 1 a 12.';
 try{validateTaper(p);validateToolReachParameters(p);}catch(error){return error.message;}
 return null;
}
export function getToolMaterialDefaults(material,p){
 const base={depthPercent:150,stepPercent:25,feed:null,rpm:null,plunge:null};
 const blocked=message=>({...base,blocked:message,notes:[message],sources:[]});
 if(!Object.hasOwn(presetMaterials,material))return blocked('Material inválido.');
 const invalid=presetCutterError(p);if(invalid)return blocked(invalid);
 const data=presetMaterials[material],cone=p.tool==='tapered-ball',metal=material==='aluminum',n=p.flutes??2,d=p.diameter;
 if(n>(metal?3:4)||cone&&n!==2)return blocked('Preencha as velocidades manualmente: não há referência automática para esta quantidade de cortes neste material.');
 if(d<(cone?.5:2)||d>(cone?2:8))return blocked('Velocidades manuais necessárias fora da faixa pesquisada: Ø2–8 mm para retas/esféricas e ponta Ø0,5–2 mm para cônicas.');
 if(cone&&metal)return blocked('Confirme que esta cônica é indicada para alumínio e preencha as velocidades do fabricante. Não há referência automática compatível.');
 if(cone&&p.taperAngle>10)return blocked('Para cônicas acima de 10° por lado, preencha as velocidades do fabricante.');
 const chip=cone?data.taperChip*Math.sqrt(d):presetInterpolate(d,data.chip),referenceRPM=cone?18000:data.rpm;
 // Cap RPM and feed together to retain chip load, not feed alone.
 const rpm=Math.floor(Math.min(referenceRPM,24000,3000/(n*chip))/100)*100;
 if(rpm<100)return blocked('Confira o número de cortes e os limites da máquina.');
 const feed=Math.min(3000,Math.round(rpm*n*chip)),plunge=Math.min(300,metal?100:cone?150:300,Math.max(1,Math.round(feed*.15)));
 const notes=['Passos iniciais do cadastro: descida de 150% e lateral de 25% do diâmetro, editáveis. Essas porcentagens foram escolhidas para seus presets; não certificam engajamento constante.',
 'Avanço = RPM × cortes × carga por dente. As velocidades usam referências por material e diâmetro, com adaptação para a máquina de até 3.000 mm/min e 24.000 RPM.'];
 if(rpm<referenceRPM)notes.push('Rotação e avanço reduzidos juntos para respeitar 3.000 mm/min. Confira se o spindle trabalha nesta rotação.');
 if(cone)notes.push('Na cônica, diâmetro significa o diâmetro da ponta esférica. Confira a montagem e a folga do cone nas paredes.');
 if(material==='hardwood')notes.push('Os valores não são uma tabela específica validada para Ipê, Jatobá ou Roxinho; salve os ajustes confirmados na sua máquina.');
 if(metal)notes.push('Referência para alumínio 6061 com fresa apropriada, lubrificação e retirada de cavacos.');
 return {...base,feed,rpm,plunge,label:data.label,notes,sources:cone?[presetSources.amana,presetSources.sienci]:[presetSources.mekanika,presetSources.sienci],metrics:{chipLoad:feed/(rpm*n),flutes:n}};
}
export function materialPresetChanges(settings,p){
 const fail=message=>({blocked:message,changes:{}}),invalid=presetCutterError(p);
 if(invalid)return fail(invalid);
 if(!Object.hasOwn(presetOperationNames,p.operation))return fail('Operação inválida.');
 if(['face','contours2d','adaptive3d'].includes(p.operation)&&p.tool!=='flat')return fail('Esta operação exige fresa de topo reto.');
 for(const [key,max] of [['feed',3000],['plunge',3000],['rpm',24000],['depthPercent',1000],['stepPercent',80]])if(!settings||!Object.hasOwn(settings,key)||!Number.isFinite(settings[key])||settings[key]<=0||settings[key]>max)return fail('Confira '+key+': valor maior que zero e até '+max+'.');
 const d=p.diameter,changes={feed:settings.feed,rpm:settings.rpm,plunge:settings.plunge},notes=[];
 const lateral=presetRound(d*settings.stepPercent/100);
 if(lateral<=0)return fail('Passo lateral abaixo da precisão suportada.');
 changes[p.operation==='adaptive3d'?'adaptiveLoad':'step']=lateral;
 if(['rough','adaptive3d'].includes(p.operation)){
  const requested=d*settings.depthPercent/100,depth=presetRound(Math.min(requested,p.flute,getToolReach(p)));
  if(depth<=0)return fail('Descida abaixo da precisão suportada.');changes.depth=depth;
  if(depth+1e-9<requested)notes.push('Descida limitada de '+presetRound(requested)+' para '+depth+' mm pelo corte útil/comprimento livre informado.');
  if(p.operation==='adaptive3d'&&(!Number.isFinite(p.adaptiveFineStep)||p.adaptiveFineStep<0||p.adaptiveFineStep>depth)){changes.adaptiveFineStep=presetRound(Math.min(d*.25,depth));notes.push('Subida nas paredes ajustada para caber na descida máxima.');}
 }else notes.push('Esta operação não usa descida por camadas; apenas velocidades e passo lateral serão aplicados.');
 if(['parallel','contours2d'].includes(p.operation))notes.push('Acabamento pressupõe desbaste prévio. O passo lateral do preset influencia as marcas na superfície.');
 return {changes,notes,context:presetOperationNames[p.operation]+' · '+presetToolNames[p.tool]+' Ø'+d+' mm'};
}
export function getMaterialPreset(material,p,options={}){
 const cutter={...p,...(options.flutes===undefined?{}:{flutes:options.flutes})},defaults=getToolMaterialDefaults(material,cutter);
 if(defaults.blocked)return {...defaults,changes:{}};
 const mapped=materialPresetChanges(defaults,cutter);if(mapped.blocked)return mapped;
 return {...defaults,...mapped,notes:[...defaults.notes,...mapped.notes]};
}
