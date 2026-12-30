import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {planarWallWarning} from '../../../src/cam/2d/planar-wall-warning.js';
import {translateText} from '../../../src/i18n/i18n.js';

const result=wall=>({contours:{wallClearance:wall}});
assert.equal(planarWallWarning(null),'');
assert.equal(planarWallWarning(result({active:false,adjusted:true})), '');
assert.equal(planarWallWarning(result({active:true,adjusted:false})), '', 'checking clear walls must not report an adjustment');
const wall={active:true,adjusted:true,source:'previous-operations',resolution:.125,assumedShankDiameter:true};
const warning=planarWallWarning(result(wall));
assert.match(warning,/Afastamento das paredes aplicado/);
assert.match(warning,/estoque previsto das operações anteriores/);
assert.match(warning,/Malha da verificação: 0\.125 mm/);
assert.match(warning,/Haste considerada com o diâmetro da fresa/);
const initial=planarWallWarning(result({...wall,source:'initial-stock',assumedShankDiameter:false}));
assert.match(initial,/bloco inicial/);
assert.doesNotMatch(initial,/Haste considerada|operações anteriores/);
const noResolution=planarWallWarning(result({...wall,resolution:NaN}));
assert.doesNotMatch(noResolution,/NaN|Malha da verificação/);
for(const [language,expected] of [['en',/Wall clearance applied:.*predicted stock.*Verification grid: 0\.125 mm\..*shank/s],['es',/Separación de las paredes aplicada:.*material previsto.*Malla de verificación: 0\.125 mm\..*mango/s]]){
 const localized=planarWallWarning(result(wall),value=>translateText(value,language));
 assert.match(localized,expected,language+': complete warning and source details');
 assert.doesNotMatch(localized,/Afastamento|Verificação|Haste considerada/);
 const error=translateText('Proteção das paredes: recalcule primeiro a operação “Meu desbaste 1”.',language);
 assert.match(error,/“Meu desbaste 1”/,'operation names remain unchanged');
 assert.doesNotMatch(error,/Proteção|recalcule primeiro a operação/);
 assert.notEqual(translateText('⚠ Afastamento das paredes',language),'⚠ Afastamento das paredes');
 assert.notEqual(translateText('Estoque das paredes alterado. Recalcule o acabamento.',language),'Estoque das paredes alterado. Recalcule o acabamento.');
 const unavailable=translateText('Recalcule a proteção das paredes da operação “Meu desbaste 1”: fontes de estoque indisponíveis.',language);
 const missing=translateText('Proteção das paredes de “Meu desbaste 1”: a seleção omite uma operação anterior necessária. Inclua as anteriores ou inicie a seleção por essa operação para usar o estoque previsto.',language);
 for(const value of [unavailable,missing]){assert.match(value,/“Meu desbaste 1”/);assert.doesNotMatch(value,/fontes de estoque|a seleção omite|proteção das paredes|Proteção das paredes/);}
}
{
 // Execute the real footer migration with DOM move semantics. The old sidebar
 // is removed afterwards, so retaining only a stale JS reference is not enough.
 class Node {
  constructor(id=''){this.id=id;this.children=[];this.parentElement=null;this.textContent='';}
  append(...nodes){for(const node of nodes){node.remove();this.children.push(node);node.parentElement=this;}}
  prepend(...nodes){for(const node of nodes.reverse()){node.remove();this.children.unshift(node);node.parentElement=this;}}
  remove(){if(this.parentElement){const siblings=this.parentElement.children;siblings.splice(siblings.indexOf(this),1);this.parentElement=null;}}
  find(id){if(this.id===id)return this;for(const child of this.children){const found=child.find(id);if(found)return found;}return null;}
 }
 const root=new Node('document'),oldAside=new Node('old-aside'),inspector=new Node('inspector'),draft=new Node('draft'),save=new Node('save'),resultbar=new Node('resultbar');root.append(oldAside,inspector);oldAside.append(draft,save,resultbar);
 for(const id of ['save-operation','generate','cancel-calc','discard-edit','operation-needs','calculation-status','planar-wall-warning','fixture-planning-warning','limits-result','contour-result','adaptive3d-result','mesh-result'])oldAside.append(new Node(id));
 save.append(root.find('save-operation'));const notice=root.find('planar-wall-warning');notice.textContent=warning;notice.hidden=false;
 const source=fs.readFileSync('src/ui/workspace.js','utf8'),start=source.indexOf(" const draft=q('.draft-fields')"),end=source.indexOf(" const exportPanel=",start);assert.ok(start>=0&&end>start);
 const context={inspector,make:()=>new Node(),$:id=>root.find(id),q:selector=>({'.draft-fields':draft,'.resultbar':resultbar})[selector]};vm.createContext(context);vm.runInContext(source.slice(start,end),context);const footer=vm.runInContext('operationFooter',context);
 oldAside.remove();
 assert.equal(root.find('planar-wall-warning'),notice,'wall warning survives removal of the old sidebar');
 assert.equal(notice.parentElement,footer,'warning belongs to the operation footer');
 assert.equal(footer.children[footer.children.indexOf(resultbar)+1],notice,'warning is immediately after calculation metrics');
 assert.equal(footer.children[footer.children.indexOf(notice)+1].id,'limits-result');
 assert.equal(root.find('fixture-planning-warning')?.parentElement,footer,'fixture exclusions warning survives sidebar migration too');
 assert.equal(notice.textContent,warning,'moving the notice preserves its current warning text');
 assert.equal(notice.hidden,false,'migration preserves warning visibility');
}
console.log('PASS: adjusted-path warnings, explicit stock/grid/shank assumptions, EN/ES with preserved user names, and warning DOM migration surviving sidebar removal.');
