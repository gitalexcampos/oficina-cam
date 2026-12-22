import {runtimeSource} from '../../../scripts/build/sources.mjs';
import assert from 'node:assert/strict';
import {translateText} from '../../../src/i18n/i18n.js';
import {I18N_EXTRA} from '../../../src/i18n/i18n-extra.js';
import {I18N_EUROPE} from '../../../src/i18n/i18n-europe.js';
import {I18N_TR} from '../../../src/i18n/i18n-tr.js';
import {I18N_RU} from '../../../src/i18n/i18n-ru.js';
const targets=['en','es','de','it','fr','ru','tr'];
import {applyFixtureAvoidance} from '../../../src/safety/fixture-paths.js';
import {assertFixtureClearance} from '../../../src/safety/fixtures.js';

// Reproduce the actual CAM error, not a translation of only its UI prefix.
let blocked;
try{applyFixtureAvoidance({}, {p:{operation:'profile2d'},paths:[[[0,0,0],[1,0,-1]]]}, {segmentClear:()=>false});}catch(error){blocked=error.message;}
assert.equal(blocked,'Os fixadores impedem todas as cadeias de Contorno 2D. Reposicione a fixação; as rampas não podem ser interrompidas com uma descida vertical.');
assert.equal(translateText('Não foi possível calcular: '+blocked,'en'),'Could not calculate: Fixtures block all 2D Contour chains. Reposition the fixtures; ramps cannot be interrupted with a vertical plunge.');
assert.equal(translateText(blocked,'es'),'Las fijaciones bloquean todas las cadenas de Contorno 2D. Reposicione las fijaciones; las rampas no pueden interrumpirse con una penetración vertical.');
assert.equal(translateText(blocked,'pt'),blocked);
// Audit every error literal/prefix in the fixture core so new warnings cannot
// silently regress into partial translations. Parameter names remain intact.
let audited=0;
for(const file of ['fixtures.js','fixture-obstacles.js','fixture-paths.js']){
 const source=runtimeSource(file);
 for(const match of source.matchAll(/(?:Error\(|throw Error\()'([^']+)'/g)){
  const phrase=match[1].trim();if(phrase==='Fixador “')continue;
  assert(I18N_EXTRA[phrase],file+': missing authored translation for '+phrase);
  for(const language of targets)assert.equal(translateText('Não foi possível calcular: '+phrase,language),translateText('Não foi possível calcular:',language)+' '+(I18N_EXTRA[phrase][language]??I18N_EUROPE[phrase][language]??(language==='tr'?I18N_TR[phrase]:I18N_RU[phrase])));
  audited++;
 }
}
for(const [key,label] of Object.entries({width:'Ширина X',depth:'Ширина Y',height:'Высота',diameter:'Диаметр'})){
 assert.equal(translateText('Dimensão do fixador inválida: '+key+'.','ru'),'Недопустимый размер крепления: '+label+'.');
}
for(const component of ['cutter','shank','holder']){
 let message;try{assertFixtureClearance({status:'collision',collisions:[{fixtureName:'Fixador Madeira 1',component}]});}catch(error){message=error.message;}
 for(const language of targets){const translated=translateText(message,language);assert(translated.includes('“Fixador Madeira 1”'),'user fixture name is preserved');assert(!translated.includes('interferência com'));assert(!translated.includes('Revise a posição'));}
}
assert.equal(translateText('Afastando o percurso dos fixadores: 12/400…','en'),'Routing the toolpath away from fixtures: 12/400…');
assert.equal(translateText('Contorno 2D: altura 10/15 · passagem 1/1…','en'),'2D Contour: level 10/15 · pass 1/1…');
assert.equal(translateText('Contorno 2D: altura 10/15 · passagem 1/1…','es'),'Contorno 2D: nivel 10/15 · pasada 1/1…');
assert.equal(translateText('Porta-ferramenta da máquina alterado: recalcule primeiro a operação “Madeira”.','en'),'Machine holder changed: first recalculate operation “Madeira”.');
console.log('PASS: actual blocked contour error, '+audited+' fixture error literals/prefixes, named collisions, progress counts and machine-holder dependencies in EN/ES/DE/IT/FR/RU/TR; PT and user names preserved.');
