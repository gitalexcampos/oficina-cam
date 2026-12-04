import {validateTaper,validateToolReachParameters,getToolReach} from './cutter.js';
// Speeds belong to the cutter, independently of strategy. 150% axial / 25%
// radial are editable user defaults, not a guarantee of constant engagement.
const presetSources={
 mekanika:{title:'Mekanika · carga por dente e avanço',url:'https://www.mekanika.io/en/blog/cnc-milling/cnc-feeds-speeds-explained'},
 sienci:{title:'Sienci · materiais e ferramentas para CNC',url:'https://resources.sienci.com/view/cnc-feeds-speeds/?print=print'},
 amana:{title:'Amana · fresas de perfil 3D, ponta de 1 mm',url:'https://www.amanatool.com/pub/media/productattachments/ZrN-3D-Profiling-Feed-Chip-Load-Chart-v9.pdf'},
 graphiteFlat:{title:'MOLDINO · GSR/GSL/GXR para grafite, A461',url:'https://data.moldino.com/catalog_pdf/mdctlg25-26_endmill.pdf#page=462'},
 graphiteBall:{title:'MOLDINO · GBR/GBL/GXB para grafite, A445',url:'https://data.moldino.com/catalog_pdf/mdctlg25-26_endmill.pdf#page=446'}
};
const presetMaterials={
 softwood:{label:'MDF / Pinus / Madeira macia',rpm:20000,chip:[.04,.05,.06,.09,.10],taperChip:.040},
 plywood:{label:'Compensado / Madeira média',rpm:18000,chip:[.03,.05,.06,.08,.09],taperChip:.035},
 hardwood:{label:'Madeira dura · Ipê, Jatobá, Roxinho',rpm:16000,chip:[.02,.04,.06,.08,.10],taperChip:.030},
 aluminum:{label:'Alumínio · referência 6061',rpm:16000,chip:[.01,.02,.02,.03,.04]},
 graphite:{label:'Grafite'}
};
const presetOperationNames={face:'Faceamento',rough:'Desbaste em camadas',adaptive3d:'Desbaste Adaptativo 3D',contours2d:'Desbaste 2D',profile2d:'Contorno externo 2D',parallel:'Paralelo 3D'};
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
function graphiteMaterialDefaults(p,base){
 const notes=['Ponto de partida adaptado para metal duro; não é uma velocidade ideal nem uma tabela validada para a fresa genérica anunciada como 55 HRC. Não pressupõe revestimento diamantado.',
  'Os 150% de descida e 25% de lateral foram mantidos do cadastro escolhido. NÃO correspondem às condições da referência: reta GSR/GSL/GXR usa ap=0,5D e ae=0,05D; esférica GBR/GBL/GXB usa ap=0,1D e ae=0,3D. Revise esses passos antes de aplicar.',
  'Confira o fabricante, o grau do grafite e a rigidez da montagem, sobretudo com 40 mm livres. O desgaste de metal duro comum pode ser rápido no grafite abrasivo. Use captação de pó apropriada à máquina.'];
 const review={...base,label:'Grafite',needsReview:true,notes,sources:[]};
 if(p.tool==='tapered-ball'){
  const message='Grafite com cônica esférica: preencha os avanços e RPM do fabricante. Não foi encontrada referência compatível para a ponta R0,5 mm, 4,18° por lado e metal duro 55 HRC sem revestimento identificado.';
  return {...review,blocked:message,reviewReason:message,notes:[...notes,message]};
 }
 if((p.flutes??2)!==2||p.diameter<2||p.diameter>8){
  const message='Grafite: a referência automática cobre apenas retas/esféricas de 2 cortes e Ø2–8 mm. Preencha os valores do fabricante para esta ferramenta.';
  return {...review,blocked:message,reviewReason:message,notes:[...notes,message]};
 }
 // Original manufacturer rows at D=2,4,6,8 mm, two cutting edges. The
 // lower published feed is converted to fz before interpolation. Reductions
 // below are engineering starting assumptions, NOT manufacturer values.
 const ball=p.tool==='ball',diameters=[2,4,6,8],speeds=ball?[44000,22000,15000,11000]:[36000,18000,12000,9000],feeds=ball?[800,1000,1200,1800]:[1000,1200,1400,2000],factor=ball?.88:.9;
 const loads=feeds.map((feed,index)=>feed/(speeds[index]*2)*factor),d=p.diameter;
 let right=1;while(right<diameters.length-1&&d>diameters[right])right++;
 const ratio=(d-diameters[right-1])/(diameters[right]-diameters[right-1]),chip=loads[right-1]+ratio*(loads[right]-loads[right-1]);
 const rpm=Math.floor(Math.min(72000/d,24000,3000/(2*chip))/100)*100,feed=Math.min(3000,Math.round(rpm*2*chip)),plunge=Math.max(10,Math.min(150,Math.floor(feed*.15/10)*10));
 const source=ball?presetSources.graphiteBall:presetSources.graphiteFlat;
 notes.push('Referência para 2 cortes, Ø2–8 mm; carga por dente interpolada entre os diâmetros tabelados. A adaptação usa '+(ball?'88%':'90%')+' da carga calculada a partir do menor avanço da tabela; rotação adaptada de 72.000/diâmetro, limitada a 24.000 RPM e 3.000 mm/min.');
 notes.push('Mergulho provisório: até 15% do avanço, arredondado para baixo e limitado a 150 mm/min; confirme a capacidade de entrada da fresa. Esses ajustes não validam corte de canal cheio nem profundidade elevada.');
 notes.push('Fonte: '+source.title+' — '+source.url);
 return {...review,needsReview:false,reviewReason:'',feed,rpm,plunge,sources:[{...source}],metrics:{chipLoad:feed/(rpm*2),flutes:2}};
}
export function getToolMaterialDefaults(material,p){
 const base={depthPercent:150,stepPercent:25,feed:null,rpm:null,plunge:null};
 const blocked=message=>({...base,blocked:message,notes:[message],sources:[]});
 if(!Object.hasOwn(presetMaterials,material))return blocked('Material inválido.');
 const invalid=presetCutterError(p);if(invalid)return blocked(invalid);
 if(material==='graphite')return graphiteMaterialDefaults(p,base);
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
 if(settings?.needsReview)return fail(settings.reviewReason||'Revise e salve este preset na biblioteca antes de aplicar.');
 if(!Object.hasOwn(presetOperationNames,p.operation))return fail('Operação inválida.');
 if(['face','contours2d','profile2d','adaptive3d'].includes(p.operation)&&p.tool!=='flat')return fail('Esta operação exige fresa de topo reto.');
 for(const [key,max] of [['feed',3000],['plunge',3000],['rpm',24000],['depthPercent',1000],['stepPercent',80]])if(!settings||!Object.hasOwn(settings,key)||!Number.isFinite(settings[key])||settings[key]<=0||settings[key]>max)return fail('Confira '+key+': valor maior que zero e até '+max+'.');
 const d=p.diameter,changes={feed:settings.feed,rpm:settings.rpm,plunge:settings.plunge},notes=[];
 const lateral=presetRound(d*settings.stepPercent/100);
 if(lateral<=0)return fail('Passo lateral abaixo da precisão suportada.');
 changes[p.operation==='adaptive3d'?'adaptiveLoad':'step']=lateral;
 if(['rough','adaptive3d','profile2d'].includes(p.operation)||p.operation==='face'&&p.faceMultiPass===true){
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
 if(defaults.needsReview)return {...defaults,blocked:defaults.reviewReason,changes:{}};
 const mapped=materialPresetChanges(defaults,cutter);if(mapped.blocked)return mapped;
 return {...defaults,...mapped,notes:[...defaults.notes,...mapped.notes]};
}
