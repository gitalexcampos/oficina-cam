// The generic pathControl on older drafts was always "continuous", even
// when the engagement planner exported G61. Only the adaptive field (or
// its former opt-in checkbox) expresses a choice for this strategy.
export function adaptive3DMotion(p){
 const {adaptiveMotion:mode,adaptiveHybrid:legacy}=p;
 if(legacy!==undefined&&typeof legacy!=='boolean')return null;
 if(mode===undefined)return legacy===true?'hybrid':'exact';
 if(!['continuous','hybrid','exact'].includes(mode))return null;
 if(legacy!==undefined&&legacy!==(mode==='hybrid'))return null;
 return mode;
}

// Strategy-free 2D operations keep the original exact-stop planner.
export function validatePlanarStrategy(p){
 if(p.adaptive2dStrategy===undefined&&p.adaptive2dMotion===undefined&&p.adaptive2dHelixDiameter===undefined)return;
 if(p.operation!=='adaptive2d'||!['engagement','trochoidal','auto'].includes(p.adaptive2dStrategy)||
    !['exact','hybrid','continuous'].includes(p.adaptive2dMotion??'hybrid')||p.adaptive2dMotion===null)
  throw Error('Estratégia experimental do Desbaste 2D inválida.');
}

export function validateAdaptive3DMotion(p){
 const strategy=p.adaptiveStrategy;
 if(strategy!==undefined&&!['trochoidal','auto'].includes(strategy))throw Error('Ativação do Adaptativo 3D inválida.');
 if(!adaptive3DMotion(p)||((strategy!==undefined||p.adaptiveMotion!==undefined||p.adaptiveHybrid===true)&&
    (p.operation!=='adaptive3d'||p.adaptiveEngagement!==true))){
  throw Error('Ativação do Adaptativo 3D inválida.');
 }
}
