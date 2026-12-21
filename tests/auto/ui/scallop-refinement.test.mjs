import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';

const app=readFileSync('src/app/app.js','utf8');
const reportSource=app.slice(app.indexOf('function scallopStatusText('),app.indexOf('function adaptiveStrategyName('));
const audit={p95:.035,max:.076,covered:90,atTarget:70,samples:100,above:20,checkedShank:true,checkedHolder:true};
const refinement={passes:5,beforeCovered:77,beforeAtTarget:60,topLimited:4};
test('Scallop report keeps warnings and distinguishes uncovered samples from target misses in all languages',()=>{
 for(const lang of INTERFACE_LANGUAGES){
  const format=vm.runInNewContext(reportSource+'\nscallopStatusText',{getLanguage:()=>lang});
  const report=s=>translateText(format(s),lang);
  const before=report(audit),after=report({...audit,refinement});
  const labels=['Passadas adicionais','Amostras cobertas','Amostras na meta','Amostras sem cobertura pelo limite superior de Z'];
  for(const key of labels)assert.ok(after.includes(translateText(key,lang)),lang+' '+after);
  assert.ok(!before.includes(translateText(labels[0],lang)));
  assert.ok(!report({...audit,refinement:{...refinement,topLimited:0}}).includes(translateText(labels[3],lang)));
  assert.ok(after.includes('77 → 90 / 100')&&after.includes('60 → 70 / 100'));
  const warning=translateText('Há regiões sem cobertura confirmada ou acima da crista-alvo.',lang);
  assert.ok(before.includes(warning)&&after.includes(warning),lang+' '+after);
 }
});
