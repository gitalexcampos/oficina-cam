// A tap is a single-start synchronized tool. No milling feed, tooth count
// or drill point angle enters the pitch-to-feed calculation.
export const tapProfileKeys=Object.freeze(['tapKind','threadPitch','threadHand','pilotDiameter','tapLeadLength']);
export const tapToolDefaults=Object.freeze({
 tool:'tap',tapKind:'cut',threadHand:'right',diameter:6,threadPitch:1,pilotDiameter:5,
 tapLeadLength:2.5,flute:15,flutes:3,shankDiameter:6,reach:25
});
export function copyTapProfile(tool){
 return Object.fromEntries(tapProfileKeys.map(key=>[key,tool[key]]));
}
export function validateTapGeometry(p){
 const size=v=>Number.isFinite(v)&&v>0&&v<=2000;
 if(p.tool!=='tap'||!['cut','form'].includes(p.tapKind)||!['right','left'].includes(p.threadHand))
  throw Error('Confira o tipo de macho e o sentido da rosca.');
 if(!size(p.diameter)||!size(p.flute)||!size(p.shankDiameter)||!size(p.reach)||p.reach<p.flute)
  throw Error('Confira o diâmetro, o comprimento útil, a haste e o comprimento livre do macho.');
 if(!size(p.threadPitch)||p.threadPitch>=p.diameter)
  throw Error('Informe um passo positivo menor que o diâmetro do macho.');
 if(!size(p.pilotDiameter)||p.pilotDiameter>=p.diameter)
  throw Error('Informe o diâmetro de pré-furo indicado pelo fabricante, menor que o diâmetro do macho.');
 if(!size(p.tapLeadLength)||p.tapLeadLength>=p.flute)
  throw Error('A entrada do macho deve ser positiva e menor que o comprimento útil.');
}
export function tapFeed(p){
 if(!Number.isInteger(p.rpm)||p.rpm<=0||p.rpm>1000000||!Number.isFinite(p.threadPitch)||p.threadPitch<=0||p.rpm*p.threadPitch>1000000)
  throw Error('Confira a rotação inteira do macho e o avanço sincronizado.');
 return p.rpm*p.threadPitch;
}
