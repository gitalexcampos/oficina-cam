import {validateTaper,validateToolReachParameters} from './cutter.js';
// Starting points, not a guarantee of machine/tool capacity. Chip loads use
// manufacturer beginner data; engagement and long-reach reductions below are
// conservative app-specific adaptations, not manufacturer-certified recipes.
const presetSources={
 mekanika:{title:'Mekanika · carga por dente e profundidade inicial',url:'https://www.mekanika.io/en/blog/cnc-milling/cnc-feeds-speeds-explained'},
 sienci:{title:'Sienci · madeira, alumínio e acabamento 3D',url:'https://resources.sienci.com/view/cnc-feeds-speeds/?print=print'},
 amana:{title:'Amana · fresas de perfil 3D, ponta de 1 mm',url:'https://www.amanatool.com/pub/media/productattachments/ZrN-3D-Profiling-Feed-Chip-Load-Chart-v9.pdf'},
 reach:{title:'Harvey · comprimento livre e flexão da ferramenta',url:'https://www.harveyperformance.com/in-the-loupe/tool-deflection-remedies/'},
 ball:{title:'Harvey · contato da ponta esférica',url:'https://www.harveyperformance.com/in-the-loupe/ball-nose-milling-strategy-guide/'}
};
const presetMaterials={
 softwood:{label:'MDF / Pinus / Madeira macia',rpm:16000,chip:[.04,.05,.06,.09,.10],factor:1,ae:.30,ap:.50,finish:.10,taperChip:.030},
 plywood:{label:'Compensado / Madeira média',rpm:15000,chip:[.03,.05,.06,.08,.09],factor:1,ae:.25,ap:.35,finish:.08,taperChip:.025},
 hardwood:{label:'Madeira dura · Ipê, Jatobá, Roxinho',rpm:15000,chip:[.02,.04,.06,.08,.10],factor:.80,ae:.20,ap:.20,finish:.06,taperChip:.020},
 aluminum:{label:'Alumínio · referência 6061',rpm:15000,chip:[.01,.02,.02,.03,.04],factor:1,ae:.10,ap:.10,finish:.05}
};
const presetOperationNames={face:'Faceamento',rough:'Desbaste em camadas',adaptive3d:'Desbaste Adaptativo 3D',contours2d:'Contornos 2D',parallel:'Paralelo 3D'};
const presetToolNames={flat:'Topo reto',ball:'Esférica','tapered-ball':'Cônica esférica'};
function presetInterpolate(d,values){const ds=[2,3,4,6,8];for(let i=1;i<ds.length;i++)if(d<=ds[i])return values[i-1]+(values[i]-values[i-1])*(d-ds[i-1])/(ds[i]-ds[i-1]);return values.at(-1);}
function presetRound(value){return Math.floor((value+1e-10)*1000)/1000;}
export function getMaterialPreset(material,p,options={}){
 const data=Object.hasOwn(presetMaterials,material)?presetMaterials[material]:null,operation=Object.hasOwn(presetOperationNames,p?.operation)?presetOperationNames[p.operation]:null,tool=Object.hasOwn(presetToolNames,p?.tool)?presetToolNames[p.tool]:null;
 const blocked=message=>({blocked:message,changes:{}});
 if(!data||!operation||!tool)return blocked('Selecione um material, uma operação e uma geometria de fresa válidos.');
 const n=options.flutes!==undefined?options.flutes:p.flutes!==undefined?p.flutes:2,d=p.diameter,cone=p.tool==='tapered-ball',metal=material==='aluminum',finish=p.operation==='parallel'||p.operation==='contours2d';
 if(!Number.isInteger(n)||n<1||n>12)return blocked('Número de cortes: informe um inteiro de 1 a 12 na ferramenta.');
 if(n>(metal?3:4)||cone&&n!==2)return blocked(cone?'A referência da cônica usa 2 cortes. Para outra quantidade, use os dados do fabricante.':'Não há preset genérico para esta quantidade de cortes neste material. Use os dados do fabricante.');
 if(!Number.isFinite(d)||d<(cone?.5:2)||d>(cone?2:8))return blocked(cone?'Presets de cônica disponíveis para ponta de 0,5 a 2 mm de diâmetro.':'Presets disponíveis para diâmetros de 2 a 8 mm. Fora dessa faixa, consulte o fabricante.');
 if(!Number.isFinite(p.flute)||p.flute<=0||p.flute>2000)return blocked('Informe o corte útil real da fresa antes de consultar o preset.');
 try{validateTaper(p);validateToolReachParameters(p);}catch(error){return blocked(error.message);}
 if(p.reach!=null&&(!Number.isFinite(p.reach)||p.reach<p.flute))return blocked('Confira o comprimento livre: ele não pode ser menor que o corte útil.');
 if(cone&&(!Number.isFinite(p.taperAngle)||p.taperAngle<=0||p.taperAngle>10))return blocked('A referência da cônica cobre pequenos ângulos, até 10° por lado. Confira a ferramenta.');
 if(cone&&metal)return blocked('Sem preset de alumínio para esta cônica: não há referência compatível com a ponta e o alcance informados. Use uma ferramenta indicada pelo fabricante para alumínio.');
 if(p.operation!=='parallel'&&p.tool!=='flat')return blocked('Para esta operação, os presets usam fresa de topo reto. A esférica e a cônica têm presets de acabamento no Paralelo 3D.');
 const notes=['Ponto de partida adaptado das referências; confirme RPM e avanço permitidos pela sua máquina e pela fresa.'],sources=[presetSources.mekanika,presetSources.sienci];
 const rpm=cone?18000:data.rpm;
 let chip=cone?data.taperChip*Math.sqrt(d):presetInterpolate(d,data.chip)*data.factor;
 if(!cone&&p.operation==='parallel')chip*=p.tool==='ball'?.8:.9;
 if(p.operation==='rough')chip*=.85;
 const feed=Math.max(1,Math.round(rpm*n*chip));
 const changes={feed,rpm,plunge:Math.max(1,Math.min(metal?100:cone?150:300,Math.round(feed*(metal?.15:cone?.12:.18))))};
 let radial=finish?data.finish:data.ae,axial=data.ap;
 if(p.operation==='face')radial=metal?.20:.40;
 if(p.operation==='adaptive3d')radial=Math.min(radial,metal?.10:material==='hardwood'?.15:material==='plywood'?.20:.25);
 const reach=p.reach??p.flute,ratio=reach/d,longReach=!cone&&ratio>4;
 if(longReach){axial*=ratio>=8?.5:.75;notes.push('Comprimento livre de '+reach+' mm ('+Number(ratio.toFixed(1))+'×Ø): '+(['rough','adaptive3d'].includes(p.operation)?'profundidade sugerida reduzida. ':'confira a flexão na montagem. ')+'A rigidez real depende também da haste e da fixação.');sources.push(presetSources.reach);}
 if(p.reach==null)notes.push('Comprimento livre não informado: confirme a montagem real; o cálculo usa o corte útil como referência.');
 if(p.operation==='adaptive3d'){
  changes.adaptiveLoad=presetRound(d*radial);
  changes.depth=presetRound(Math.min(d*axial,p.flute,reach));
  changes.adaptiveFineStep=presetRound(Math.min(changes.depth,Math.max(.01,changes.depth/2)));
  changes.adaptiveHelixDiameter=presetRound(d*.75);
  changes.adaptiveRampAngle=metal?.5:material==='hardwood'?1:2;
  notes.push('O desbaste atual segue contornos; não controla engajamento constante. Por isso o preset não adota profundidades HSM de 150% do diâmetro.');
 }else{
  changes.step=presetRound(d*radial);
  if(p.operation==='rough')changes.depth=presetRound(Math.min(d*axial,p.flute,reach));
 }
 if(finish)notes.push('Acabamento pressupõe desbaste prévio e pouco material restante. Este preset não limita a espessura real encontrada nas paredes e no fundo; confira o estoque na simulação.');
 if(p.operation==='contours2d')notes.push('Contornos 2D usa altura fixa: o preset altera o espaçamento XY, sem criar camadas em Z.');
 if(p.operation==='face')notes.push('Faceamento continua passando no topo do bloco, sem descida ou remoção de espessura.');
 if(p.operation==='rough')notes.push('Passadas raster podem cortar em largura total na entrada. Use fresa com corte ao centro e confira o material na descida.');
 if(cone){notes.push('Passo lateral calculado pelo diâmetro da ponta, não pelo corpo do cone. Avanço adaptado da referência de ponta de 1 mm; confirme a ferramenta real e a folga do cone nas paredes.');sources.push(presetSources.amana,presetSources.ball);}
 else if(p.tool==='ball'){notes.push('A ponta esférica tem velocidade superficial muito baixa no centro. Evite mergulho em material cheio e confira o acabamento nas áreas planas.');sources.push(presetSources.ball);}
 if(material==='hardwood')notes.push('Redução inicial para madeiras muito densas. Não há tabela específica validada para Ipê, Jatobá ou Roxinho com estas fresas.');
 if(metal)notes.push('Referência inicial para alumínio 6061, com fresa apropriada, lubrificação e evacuação de cavacos. Outras ligas e ferramentas exigem revisão.');
 notes.push('Avanço = RPM × número de cortes × carga por dente ('+chip.toFixed(4)+' mm/dente). Passos e reduções são adaptações para este aplicativo.');
 if(Object.values(changes).some(v=>!Number.isFinite(v)||v<=0))return blocked('Dimensões insuficientes para sugerir parâmetros nesta faixa.');
 return {label:data.label,context:operation+' · '+tool+' Ø'+d+' mm',changes,notes,sources,metrics:{chipLoad:feed/(rpm*n),flutes:n,radialPercent:radial*100,axialPercent:changes.depth==null?null:changes.depth/d*100}};
}
