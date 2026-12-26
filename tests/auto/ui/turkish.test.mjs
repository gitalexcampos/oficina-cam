import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {test} from 'node:test';
import {I18N_TR} from '../../../src/i18n/i18n-tr.js';
import {bindOperationName,setLanguage,translateText,selectedOperationsLabel,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {retractText} from '../../../src/i18n/retract-text.js';
import {customEditorText,customErrorText} from '../../../src/postprocessors/custom-editor-i18n.js';

test('Türkçe covers the core and operation catalogs including multiline tips and NC tokens',async()=>{
 const directory=new URL('../../../src/i18n/',import.meta.url);
 const phrases=new Set();
 for(const file of readdirSync(directory)){
  if(!file.endsWith('.js')||['i18n-tr.js','i18n-pl.js','i18n-ru.js','i18n-europe.js'].includes(file))continue;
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

test('Turkish machining terms, setup actions and view label match the operator vocabulary',()=>{
 for(const [key,label] of Object.entries({
  'Crista Constante':'Sabit Tepe Yüksekliği',
  'Altura de crista-alvo · mm':'Hedef tepe yüksekliği · mm',
  'Contorno 3D em Z':'Sabit Z Kontur',
  'Orientação':'Parça yönü',
  'Bloco e orientação':'Kütük ve parça yönü',
  'Bloco':'Kütük',
  'Topo do bloco':'Kütüğün üstü',
  'Base do bloco':'Kütüğün altı',
  'PÓS-PROCESSADOR':'POST İŞLEMCİ',
  'Superfície de exemplo':'Örnek yüzey',
  'Contorno 2D':'2B Kontur',
  '1. Contorno 2D':'1. 2B Kontur',
  'Editar Contorno 2D':'Düzenle 2B Kontur',
  'Aplicar orientação':'Parça yönünü uygula'
 }))assert.equal(translateText(key,'tr'),label);
 for(const lang of INTERFACE_LANGUAGES)assert.equal(translateText('3D',lang),lang==='tr'?'3B':'3D');
 assert.equal(translateText('3Dconnexion','tr'),'3Dconnexion');
 assert.equal(translateText('3D.step','tr'),'3D.step');
});

test('Turkish post and clearance messages preserve the other languages and controller tokens',()=>{
 assert.doesNotMatch(Object.values(I18N_TR).join('\n').toLocaleLowerCase('tr'),/ham parça|son işlemci|clearance height/);
 assert.equal(customEditorText('tr')('title'),'Post işlemci kütüphanesi');
 assert.equal(retractText('clearance','tr'),'Operasyonun güvenli yüksekliği');
 assert.match(retractText('override','tr'),/güvenli yükseklik kullanılır/);
 assert.match(retractText('unsupported','tr'),/post işlemci/);
 assert.equal(retractText('clearance','pt'),'Altura de segurança (Clearance Height)');
 assert.equal(retractText('clearance','en'),'Operation clearance height');
 for(const language of ['es','de','it','fr','ru','pl'])assert.match(retractText('clearance',language),/\(Clearance Height\)$/);
 const diagnostic=customErrorText('CPS · safePositionMethod · G53','tr');
 assert.match(diagnostic,/güvenli yükseklik/);
 assert.match(diagnostic,/safePositionMethod · G53/);
});

test('editing a built-in Turkish contour preserves the canonical name until an operator types',()=>{
 class Field extends EventTarget{
  ownerDocument={defaultView:{HTMLInputElement:Field}};
  shown='';
  get value(){return this.shown;}
  set value(text){this.shown=text;}
 }
 const field=new Field();
 let standard='Contorno 2D';
 const language=lang=>setLanguage(lang,{persist:false});
 language('pt');
 field.value=standard;
 bindOperationName(field,()=>standard);
 language('tr');
 assert.equal(field.shown,'2B Kontur');
 assert.equal(field.value,'Contorno 2D');
 language('pt');
 assert.equal(field.shown,'Contorno 2D');
 language('tr');
 field.shown='Contorno 2D · müşteri';
 field.dispatchEvent(new Event('input'));
 language('en');
 assert.equal(field.value,'Contorno 2D · müşteri');
 language('tr');
 assert.equal(field.shown,'Contorno 2D · müşteri');
 field.shown='Contorno 2D';
 field.dispatchEvent(new Event('input'));
 language('pt');
 language('tr');
 assert.equal(field.shown,'Contorno 2D');
 standard='Paralelo 3D';
 field.value='Contorno 2D';
 assert.equal(field.shown,'Contorno 2D');
 language('en');
});
