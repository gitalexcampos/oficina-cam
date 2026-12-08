import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {renderManual} from './build-manual.mjs';
import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from './dist/help-content.js';

const result=renderManual(),html=result.html;
assert.equal(result.chapters.length,24);
const machineChapter=html.match(/<article[^>]*id="maquinas"[\s\S]*?<\/article>/)?.[0];assert.ok(machineChapter);
for(const term of ['3.000 mm/min','150 mm/s²','Aplicar ao projeto','Limites por eixo','G4 P3','CV Distance Tolerance'])assert.ok(machineChapter.includes(term),'Machine guide explains '+term);
for(const id of ['faceamento','desbaste-camadas','adaptativo-3d','desbaste-2d','contorno-externo','paralelo-3d']){
 assert.ok(result.chapters.some(chapter=>chapter.id===id),'Operation has its own chapter: '+id);
 assert.ok(result.diagrams.includes(id),'Operation has its own illustration: '+id);
 const article=html.match(new RegExp('<article[^>]*id="'+id+'"[\\s\\S]*?<\\/article>'))?.[0];
 assert.ok(article&&article.includes('<table')&&article.includes('<ol>'),'Operation includes parameters and a procedure: '+id);
}
assert.equal(result.diagrams.length,12);
{
 const article=html.match(/<article[^>]*id="paralelo-3d"[\s\S]*?<\/article>/)?.[0];assert.ok(article);
 for(const term of ['Ângulo dos passes · °','Padrão 0°','90°','45°','positivo ou negativo','perpendicular','G54','Projetos antigos','semicírculo tangente','sem encurtar','até um passo lateral','G2/G3 em G17','G18/G19','G1 em XYZ','plano vertical oblíquo','Nem toda transição'])assert.ok(article.includes(term),'Parallel guide documents '+term);
 assert.ok(html.includes('campo-parallelAngle'),'New angle has a field-reference entry');
}

{
 const article=html.match(/<article[^>]*id="adaptativo-3d"[\s\S]*?<\/article>/)?.[0];assert.ok(article);
 for(const term of ['adaptativo-3d-ligacoes','0,3 mm','G0','G1','Mergulho · mm/min','Trechos livres consecutivos','100%, 90%, 80%, 70% e 60%','regra geométrica baseada no ângulo','não garante uma operação mais rápida'])assert.ok(article.includes(term),'Adaptive guide explains '+term);
 assert.ok(article.includes('não implementa controle industrial de engajamento constante'),'Corner heuristics must not be documented as constant engagement');
}
for(const [id,title] of [['desbaste-2d','Acabamento Plano'],['contorno-externo','Contorno 2D']]){
 assert.equal(result.chapters.find(chapter=>chapter.id===id).title,title,'Renaming preserves existing manual deep links');
 const article=html.match(new RegExp('<article[^>]*id="'+id+'"[\\s\\S]*?<\\/article>'))?.[0];
 for(const term of ['Interna','Externa','Lado da silhueta','Usar silhueta inteira do STL'])assert.ok(article.includes(term),title+' documents '+term);
}
assert.ok(html.includes('Interna não significa selecionar somente os furos'),'Inside means the whole silhouette, not just holes');
assert.ok(html.includes('Externa usa o espaço entre o contorno externo e os limites do bloco'),'Planar exterior is bounded by the stock');
{
 const article=html.match(/<article[^>]*id="desbaste-2d"[\s\S]*?<\/article>/)?.[0];
 assert.ok(article);
 for(const term of ['cobrir a região','Operação anterior','imediatamente anterior na ordem da árvore','desmarcada','recalcule a operação anterior','não seleciona apenas o material residual','passagem livre','retração segura'])assert.ok(article.includes(term),'Planar finish explains '+term);
 assert.ok(article.includes('A proteção da haste descrita abaixo verifica o estoque previsto'),'Height reference and wall-stock protection are separate responsibilities');
 for(const term of ['desbaste-2d-paredes','Corte útil','afasta os passes para que a haste não encoste','percursos válidos anteriores na sequência','Sem histórico anterior, o bloco inicial','O resultado informa quando a proteção reduz a região usinável','mapa de alturas do estoque previsto, não uma medição','assume o diâmetro da fresa e informa essa hipótese'])assert.ok(article.includes(term),'Wall protection guide explains '+term);
 assert.ok(article.includes('Se não houver uma operação anterior'),'Manual explains the explicit surface fallback');
 assert.ok(article.includes('Soma o sobremetal e enquadra o resultado'),'Manual describes the bounded previous-height reference');
 assert.ok(!article.includes('Passadas XY'),'Removed count is absent from the operation guide');
 assert.ok(!html.includes('campo-contourPasses'),'Removed control is absent from the generated field index');
 assert.ok(article.includes('cobertura, ligações e altura anterior'),'Illustration explains the new operation behavior');
}
assert.equal((html.match(/data:image\/jpeg;base64,/g)||[]).length,2,'Screenshots are available offline');
for(const item of Object.values({...CAM_COMMAND_HELP,...CAM_TAB_HELP,...CAM_HELP}))assert.ok(html.includes(item.title.replaceAll('&','&amp;')),'Help field included: '+item.title);
assert.ok(result.fields>=180);
assert.ok(!/\{\{(?:diagram|screenshot):/.test(html));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);assert.equal(new Set(ids).size,ids.length);
for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(id),'All deep links resolve: '+id);
for(const [,src] of html.matchAll(/<img[^>]*\bsrc="([^"]+)"/g))assert.ok(src.startsWith('data:'),'No image network dependency');
assert.ok(!/<script[^>]+src=|<link[^>]+rel="stylesheet"/.test(html),'Manual is a standalone file');
const script=html.match(/<script>([\s\S]*)<\/script>/)?.[1];assert.ok(script);new vm.Script(script,{filename:'manual-navigation.js'});
assert.ok(script.includes("target?.closest('.article')"),'Deep section links activate their parent chapter');
assert.ok(script.includes("normalize('NFD')"),'Search handles accent variants');
const app=fs.readFileSync('dist/index.html','utf8');
const link=app.match(/<a\b[^>]*\bid="documentation"[^>]*>/)?.[0];assert.ok(link);
assert.match(link,/href="https:\/\/gitalexcampos\.github\.io\/oficina-cam\/manual\.html"/);assert.match(link,/target="_blank"/);assert.match(link,/rel="[^\"]*noopener/);
assert.ok(fs.readFileSync('build-pages.mjs','utf8').includes('build-manual.mjs'),'Pages build includes the manual');
console.log('PASS: complete illustrated manual, six strategy chapters, 12 schematics, embedded screenshots, full help-field reference, unique anchors, valid deep links, standalone navigation/search syntax and application documentation link.');
