// Shared by the draft result and saved operation badge. Stock is predicted
// from programmed paths, never inferred from a predecessor's allowance field.
export function planarWallWarning(result,translate=value=>value){
 const wall=result?.contours?.wallClearance;
 if(!wall?.active||!wall.adjusted)return '';
 const text=[translate('Afastamento das paredes aplicado: o material acima do corte útil foi preservado para evitar contato da haste.')];
 text.push(translate(wall.source==='previous-operations'?'Verificação pelo estoque previsto das operações anteriores.':'Verificação pelo bloco inicial.'));
 if(Number.isFinite(wall.resolution))text.push(translate('Malha da verificação:')+' '+wall.resolution.toFixed(3)+' mm.');
 if(wall.assumedShankDiameter)text.push(translate('Haste considerada com o diâmetro da fresa. Confira o diâmetro cadastrado.'));
 return text.join(' ');
}
