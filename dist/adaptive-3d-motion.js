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

export function validateAdaptive3DMotion(p){
 const strategy=p.adaptiveStrategy;
 if(strategy!==undefined&&!['trochoidal','auto'].includes(strategy))throw Error('Ativação do Adaptativo 3D inválida.');
 if(!adaptive3DMotion(p)||((strategy!==undefined||p.adaptiveMotion!==undefined||p.adaptiveHybrid===true)&&
    (p.operation!=='adaptive3d'||p.adaptiveEngagement!==true))){
  throw Error('Ativação do Adaptativo 3D inválida.');
 }
}
