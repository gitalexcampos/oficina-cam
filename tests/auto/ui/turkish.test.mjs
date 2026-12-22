import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {test} from 'node:test';
import {I18N_TR} from '../../../src/i18n/i18n-tr.js';
import {translateText,selectedOperationsLabel,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';

test('Türkçe covers the core and operation catalogs including multiline tips and NC tokens',async()=>{
 const directory=new URL('../../../src/i18n/',import.meta.url);
 const phrases=new Set();
 for(const file of readdirSync(directory)){
  if(!file.endsWith('.js')||['i18n-tr.js','i18n-ru.js','i18n-europe.js'].includes(file))continue;
  for(const [name,rows] of Object.entries(await import(new URL(file,directory)))){
   if(name.startsWith('I18N_'))for(const phrase of Object.keys(rows))phrases.add(phrase);
  }
 }
 assert.ok(phrases.size>=4000);
 assert.deepEqual(new Set(Object.keys(I18N_TR)),phrases);
 const tokens=text=>(text.match(/\b[GMT]\d+(?:\.\d+)?\b|\{\w+\}|%[sd]/g)??[]).sort();
 for(const key of phrases){
  const tr=I18N_TR[key];
  assert.ok(tr.trim(),key);
  assert.deepEqual(tokens(key),tokens(tr),key);
  assert.equal(tr.split('\n\n').length,key.split('\n\n').length,key);
  if(key===key.trim())assert.equal(translateText(key,'tr'),tr,key);
 }
});

test('Turkish keeps user text, file names, work coordinates and control words intact',()=>{
 assert.ok(INTERFACE_LANGUAGES.includes('tr'));
 for(const s of ['İş parçası ıĞüşöç.step','“Madeira”','G54 G1 X1.25 F300','C:\\Örnek\\Madeira.stl'])assert.equal(translateText(s,'tr'),s);
 assert.equal(translateText('Superior: G54 Z-2.500','tr'),'Üst: G54 Z-2.500');
 assert.equal(translateText(selectedOperationsLabel(1,3)+' · Calcular percurso','tr'),'1/3 işlem seçildi · Takım yolunu hesapla');
 assert.equal(translateText('2 de 3 operações processadas','tr'),'2/3 işlem tamamlandı');
 assert.equal(translateText('Não foi possível calcular: Selecione uma ferramenta.','tr'),'Hesaplanamadı: Bir takım seçin.');
});
