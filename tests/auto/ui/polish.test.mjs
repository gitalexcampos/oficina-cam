import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {test} from 'node:test';
import {I18N_PL} from '../../../src/i18n/i18n-pl.js';
import {translateText,selectedOperationsLabel,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';

test('Polski covers the core and operation catalogs including multiline tips and NC tokens',async()=>{
 const directory=new URL('../../../src/i18n/',import.meta.url);
 const phrases=new Set();
 for(const file of readdirSync(directory)){
  if(!file.endsWith('.js')||['i18n-pl.js','i18n-tr.js','i18n-ru.js','i18n-europe.js'].includes(file))continue;
  for(const [name,rows] of Object.entries(await import(new URL(file,directory)))){
   if(name.startsWith('I18N_'))for(const phrase of Object.keys(rows))phrases.add(phrase);
  }
 }
 assert.ok(phrases.size>=4000);
 assert.deepEqual(new Set(Object.keys(I18N_PL)),phrases);
 const tokens=text=>(text.match(/\b[GMT]\d+(?:\.\d+)?\b|\{\w+\}|%[sd]/g)??[]).sort();
 for(const key of phrases){
  const pl=I18N_PL[key];
  assert.ok(pl.trim(),key);
  assert.deepEqual(tokens(key),tokens(pl),key);
  assert.equal(pl.split('\n\n').length,key.split('\n\n').length,key);
  if(key===key.trim())assert.equal(translateText(key,'pl'),pl,key);
 }
});

test('Polish keeps user text, file names, work coordinates and control words intact',()=>{
 assert.ok(INTERFACE_LANGUAGES.includes('pl'));
 for(const s of ['Część żółć ąęłńóśź.step','“Madeira”','G54 G1 X1.25 F300','C:\\Przykład\\Madeira.stl'])assert.equal(translateText(s,'pl'),s);
 assert.equal(translateText('Superior: G54 Z-2.500','pl'),'Górna: G54 Z-2.500');
 assert.equal(translateText('Não foi possível calcular: Selecione uma ferramenta.','pl'),'Nie udało się obliczyć: Wybierz narzędzie.');
});

test('Polish operation counters follow the one, few and many plural forms',()=>{
 assert.equal(translateText(selectedOperationsLabel(1,3)+' · Calcular percurso','pl'),'Wybrane operacje: 1 z 3 · Oblicz ścieżkę narzędzia');
 assert.equal(translateText('2 de 3 operações processadas','pl'),'Przetworzone operacje: 2 z 3');
 assert.equal(translateText(selectedOperationsLabel(1),'pl'),'1 operacja wybrana');
 assert.equal(translateText(selectedOperationsLabel(3),'pl'),'3 operacje wybrane');
 assert.equal(translateText(selectedOperationsLabel(5),'pl'),'5 operacji wybranych');
 assert.equal(translateText(selectedOperationsLabel(22),'pl'),'22 operacje wybrane');
});

test('Polish machining terms match the operator vocabulary',()=>{
 for(const [key,label] of Object.entries({
  'Desbaste 3D':'Obróbka zgrubna 3D',
  'Acabamento':'Obróbka wykańczająca',
  'Bloco':'Półfabrykat',
  'Sobremetal':'Naddatek',
  'Passo lateral':'Krok boczny',
  'Calcular percurso':'Oblicz ścieżkę narzędzia',
  'Fresa esférica':'Frez kulowy',
  'Macho de roscar':'Gwintownik',
  'Altura de segurança':'Wysokość bezpieczna'
 }))assert.equal(translateText(key,'pl'),label);
});
