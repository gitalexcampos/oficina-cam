import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getLanguage,setLanguage,INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {assemblyDisplayName,assemblyText} from '../../../src/assembly/assembly-i18n.js';

const keys='mode margins fixed fixedTitle stage oneOnly cannotDelete first sample position size add local cad select duplicate pattern remove name distances left right front back bottom top center centerX centerY centerZ alignBase alignTop rotation reset columns rows gapX gapY centerPattern count apply cancel outside overlap copies drag update disconnect auto refresh link choose shared linked saved sync missing error wait added invalid files fit total faces active return reconnect failed source more undo redo simRegion simEntire simRegionHint simRegionVolume packSources packFill packNest packFillHelp packNestHelp packGap packMargin packZ packKeep packPreview packApply packBusy packCaution packCopies packTurned packStock packClamp packCapped assembly.packFit assembly.packOptions assembly.packHeight assembly.packFixed assembly.packFull assembly.packFailed'.split(' ');
const source=readFileSync(new URL('../../../src/assembly/assembly.js',import.meta.url),'utf8');
const errors=new Set([...source.matchAll(/fail\('([^']+)'\)/g)].map(match=>'assembly.'+match[1]));
assert.ok(errors.size>=9);
assert.equal(getLanguage(),'en');
const stock={en:'Stock type',pt:'Tipo de bloco',es:'Tipo de bloque',de:'Rohteiltyp',it:'Tipo di grezzo',fr:'Type de brut',ru:'Тип заготовки',tr:'Kütük türü',pl:'Typ półfabrykatu'};
for(const lang of INTERFACE_LANGUAGES){
 setLanguage(lang,{persist:false});
 assert.equal(assemblyText('mode'),stock[lang]);
 const sample={id:'s1',name:'Superfície de exemplo',source:null},layout={sources:[sample]},part={sourceId:'s1',name:sample.name};
 assert.equal(assemblyDisplayName(layout,part),lang==='tr'?'Örnek yüzey':sample.name);
 assert.equal(assemblyDisplayName(layout,{...part,name:'Superfície de exemplo 2'}),'Superfície de exemplo 2');
 assert.equal(assemblyDisplayName({sources:[{...sample,source:{format:'stl'}}]},part),sample.name);
 const invalid=assemblyText('invalid');
 assert.equal(assemblyText('assembly.invalid'),invalid);
 for(const key of [...keys,...errors]){
  const text=assemblyText(key);
  assert.ok(typeof text==='string'&&text.trim(),lang+' '+key);
  if(key!=='invalid'&&key!=='assembly.invalid')assert.notEqual(text,invalid,lang+' '+key);
 }
}
console.log('Assembly panel and validation messages passed in all eight languages.');
