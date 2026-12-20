// A reference for editing or testing when the user has no saved thread mill.
// Never seed it into an existing library or infer a user's physical setup.
export const threadToolDefaults=Object.freeze({
 tool:'threadMill',diameter:4,neckDiameter:2.3,neckLength:16,shankDiameter:6,reach:25,
 flute:1.2,flutes:3,threadAngle:60,threadTeeth:1,threadPitchMin:1,threadPitchMax:1.25,
 feed:300,plunge:100,rpm:12000
});
export const threadToolKeys=Object.freeze(['threadAngle','threadTeeth','threadPitchMin','threadPitchMax']);
export const threadReferenceKeys=Object.freeze([...threadToolKeys,'neckDiameter','neckLength','shankDiameter']);

// Z is measured from the physical end, not from the apex of the first tooth.
// The cutter is described by a symmetric sharp V profile. The blank margins
// above and below the tooth array are equal. A multi-form mill has one pitch.
export function validateThreadMill(p,pitch){
 const positive=n=>Number.isFinite(n)&&n>=.001&&n<=2000;
 if(p?.tool!=='threadMill'||!positive(p.diameter)||!positive(p.flute))throw Error('Confira o diâmetro e a altura da cabeça da fresa de rosca.');
 if(!positive(p.neckDiameter)||p.neckDiameter>=p.diameter)throw Error('O diâmetro do pescoço deve ser positivo e menor que o da cabeça.');
 if(!positive(p.neckLength))throw Error('Informe um comprimento positivo para o pescoço.');
 if(!positive(p.shankDiameter)||!positive(p.reach))throw Error('Informe o diâmetro da haste e o comprimento livre reais da fresa.');
 if(p.flute+p.neckLength>p.reach+1e-9)throw Error('O comprimento livre deve cobrir o corte útil e o pescoço.');
 if(!Number.isFinite(p.threadAngle)||p.threadAngle<=0||p.threadAngle>=180)throw Error('O ângulo do perfil de rosca deve ficar entre 0° e 180°.');
 const count=p.threadTeeth;
 if(!Number.isInteger(count)||count<1||count>64)throw Error('Informe de 1 a 64 dentes axiais.');
 if(!positive(p.threadPitchMin)||!positive(p.threadPitchMax)||p.threadPitchMax<p.threadPitchMin)throw Error('Confira a faixa de passos da fresa de rosca.');
 if(count>1&&p.threadPitchMax!==p.threadPitchMin)throw Error('Para vários dentes axiais, use o mesmo passo mínimo e máximo.');
 if(pitch!==undefined&&(!Number.isFinite(pitch)||pitch<p.threadPitchMin-1e-9||pitch>p.threadPitchMax+1e-9))throw Error('O passo da rosca é incompatível com a fresa.');
 const spacing=count===1?0:p.threadPitchMin,toothHeight=(p.diameter-p.neckDiameter)*Math.tan(p.threadAngle*Math.PI/360);
 const span=(count-1)*spacing,firstTooth=(p.flute-span)/2,lastTooth=firstTooth+span;
 if(toothHeight<.001||toothHeight+span>p.flute+1e-9||count>1&&toothHeight>spacing+1e-9)
  throw Error('Os dentes não cabem na altura ou no passo da fresa de rosca.');
 return {firstTooth,lastTooth,spacing,count,toothHeight,cutLow:Math.max(0,firstTooth-toothHeight/2),cutHigh:Math.min(p.flute,lastTooth+toothHeight/2)};
}

export function threadMillSections(p,assembly=false){
 const {firstTooth,spacing,count,toothHeight}=validateThreadMill(p);
 const root=p.neckDiameter/2,tip=p.diameter/2,sections=[[0,root]];
 function add(z,r){
  const [height,radius]=sections.at(-1);
  if(Math.abs(z-height)<1e-9&&radius===r)return;
  sections.push([Math.max(height,z),r]);
 }
 for(let i=0;i<count;i++){
  const z=firstTooth+i*spacing;
  add(z-toothHeight/2,root);
  add(z,tip);
  add(Math.min(p.flute,z+toothHeight/2),root);
 }
 add(p.flute,root);
 if(assembly){
  const shoulder=Math.min(p.reach,p.flute+p.neckLength);
  add(shoulder,root);
  add(shoulder,p.shankDiameter/2);
  add(p.reach,p.shankDiameter/2);
 }
 return sections;
}
