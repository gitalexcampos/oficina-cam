# Mapa operacoes · 3421 a 3705 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-915F2A2691F7** · F5 · P0 · L[602](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L602) · `drill` — CAM-drill · testes · `assert.equal(presetProposal(twistPreset,{...legacy[0],operation:'drill',drillCycle:'chipBreak'},{tools}).changes.drillPeck,twistPreset.operations.drill.drillPeck);` · I□ V□ F□ R□
- [ ] **OPR-6BA858BDDFD4** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `drill` — CAM-drill · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/tools/tool-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library.test.mjs)

- [ ] **OPR-95C904C6FDDF** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library.test.mjs#L17) · `drill` — CAM-drill · testes · `for(const input of [{name:''},{toolNumber:0},{toolNumber:1.5},{tool:'drill'},{diameter:0},{flute:Infinity},{feed:NaN},{rpm:'12000'},{plunge:-1},{notes:'x'.repeat(5…` · I□ V□ F□ R□

## [tests/auto/ui/path-preparation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-preparation.test.mjs)

- [ ] **OPR-C12FAE4E3D29** · F5 · P0 · L[121](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-preparation.test.mjs#L121) · `drill` — CAM-drill · testes · `const drill=generate(demo(),{...defaultToolForOperation([],'drill','twist'),operation:'drill',drillCycle:'dwell',` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-A26DD96A7BF5** · F5 · P0 · L[205](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L205) · `drill` — CAM-drill · testes · `const h=harness(),drill=saveLibraryTool(h.storage,{name:'Broca para madeira',toolNumber:4,tool:'drill',diameter:5,drillAngle:118,flute:52});` · I□ V□ F□ R□
- [ ] **OPR-25239E82F1A0** · F5 · P0 · L[206](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L206) · `drill` — CAM-drill · testes · `Object.assign(h.current,drill,{operation:'drill',libraryToolId:drill.id,drillCycle:'peck',reach:null});` · I□ V□ F□ R□
- [ ] **OPR-4DCEC9DDD88D** · F5 · P0 · L[209](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L209) · `drill` — CAM-drill · testes · `assert.deepEqual(h.node('operation').children.map(option=›option.value),['drill']);` · I□ V□ F□ R□
- [ ] **OPR-D59CFD123935** · F5 · P0 · L[251](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L251) · `drill` — CAM-drill · testes · `const h=harness(),drill=saveLibraryTool(h.storage,{name:'Helicoidal',toolNumber:20,tool:'drill',diameter:6,drillAngle:118,flute:20});` · I□ V□ F□ R□
- [ ] **OPR-25239E82F1A0-2** · F5 · P0 · L[252](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L252) · `drill` — CAM-drill · testes · `Object.assign(h.current,drill,{operation:'drill',libraryToolId:drill.id,drillCycle:'peck',reach:null});` · I□ V□ F□ R□
- [ ] **OPR-C02622F921B4** · F5 · P0 · L[257](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L257) · `drill` — CAM-drill · testes · `const boring=saveLibraryTool(h.storage,{name:'Mandrilar',toolNumber:21,tool:'drill',drillKind:'boring',diameter:15,flute:18,flutes:1});` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-DB70AC9245DE** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L14) · `drill` — CAM-drill · testes · `assert.deepEqual(regionModes('drill',false,available),[]);` · I□ V□ F□ R□

## [tests/browser/cps-editor-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/cps-editor-browser.cjs)

- [ ] **OPR-FF21948AC98C** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/cps-editor-browser.cjs#L119) · `drill` — CAM-drill · testes · `await test.selectOption('drill');` · I□ V□ F□ R□

## [tests/browser/drill-cycles-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/drill-cycles-browser.cjs)

- [ ] **OPR-6639DCFA67D1** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/drill-cycles-browser.cjs#L17) · `drill` — CAM-drill · testes · `await page.locator('[data-cam-help="drill"]:visible').first().click();` · I□ V□ F□ R□
- [ ] **OPR-4ABF4B012960** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/drill-cycles-browser.cjs#L85) · `drill` — CAM-drill · testes · `await by('library-tool').selectOption('drill');` · I□ V□ F□ R□

## [tests/browser/plugin-vectors-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs)

- [ ] **OPR-316DECF115EB** · F5 · P0 · L[105](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L105) · `drill` — CAM-drill · testes · `for(const [id,kind,diameter] of [['trace','trace'],['small','drill',1],['large','drill',2],['outline','profile2d']]){` · I□ V□ F□ R□
- [ ] **OPR-E70B36F76919** · F5 · P0 · L[175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L175) · `drill` — CAM-drill · testes · `await manual('trace',.1,1);await manual('drill',.8,2,1);await manual('drill',.8,3,2);await manual('profile2d',.8,4);` · I□ V□ F□ R□

## [tests/browser/rotary-ab-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-ab-browser.cjs)

- [ ] **OPR-A36D55652365** · F5 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-ab-browser.cjs#L87) · `drill` — CAM-drill · testes · `await page.locator('[data-cam-help="drill"]:visible').first().click();` · I□ V□ F□ R□

## [tests/browser/rotary-guide-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs)

- [ ] **OPR-70233C869BDB** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L29) · `drill` — CAM-drill · testes · `const solid=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'];` · I□ V□ F□ R□

## [tests/browser/rotary-heights-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-heights-browser.cjs)

- [ ] **OPR-73DC52FEA04D** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-heights-browser.cjs#L50) · `drill` — CAM-drill · testes · `await open('indexed');await op('drill');await heights(true);` · I□ V□ F□ R□

## [tests/browser/rotary-playback-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-playback-browser.cjs)

- [ ] **OPR-7C21044D584F** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-playback-browser.cjs#L14) · `drill` — CAM-drill · testes · `Object.assign(p,{operation:'drill',tool:'drill',diameter:8,flute:30,reach:40,step:1,drillAngle:118,` · I□ V□ F□ R□

## [tests/external/cps-references.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/cps-references.mjs)

- [ ] **OPR-C77A2054E385** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/cps-references.mjs#L98) · `drill` — CAM-drill · testes · `for(const kind of ['linear','drill','arcs']){` · I□ V□ F□ R□
- [ ] **OPR-91CF5341474E** · F5 · P0 · L[141](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/cps-references.mjs#L141) · `drill` — CAM-drill · testes · `for(const sample of ['linear','drill','arcs'])assert((await previewCustom(p,sample)).length›0);` · I□ V□ F□ R□

## [tests/helpers/cam-reference.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/cam-reference.mjs)

- [ ] **OPR-1273FA90E735** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/cam-reference.mjs#L39) · `drill` — CAM-drill · testes · `{id:2,name:'Through holes',toolNumber:2,parameters:{...common,operation:'drill',areaMode:'stock',drillCycle:'simple',` · I□ V□ F□ R□
- [ ] **OPR-13BF25A244FA** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/cam-reference.mjs#L40) · `drill` — CAM-drill · testes · `tool:'drill',diameter:5,drillAngle:118,drillRetract:2,step:1,feed:300,rpm:3000,limitBottomRef:'custom',limitBottomOffset:-11.7,` · I□ V□ F□ R□

## [tests/helpers/unit-reference.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/unit-reference.mjs)

- [ ] **OPR-70EC4C490973** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/unit-reference.mjs#L18) · `drill` — CAM-drill · testes · `const drilling={...common,operation:'drill',tool:'drill',diameter:3.175,drillAngle:118,flute:19.05,` · I□ V□ F□ R□

## [tests/portable/verify-contour-unlimited-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs)

- [ ] **OPR-EAF1663F97A8** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs#L69) · `drill` — CAM-drill · testes · `drill:{...face.p,operation:'drill',feed:face.p.plunge,drillCycle:'simple',drillAngle:180,drillRetract:2,` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-95EB60B1F8A5** · F5 · P0 · L[409](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L409) · `bore` — CAM-bore · fonte · `if(['bore','thread','screwSeat'].includes(operation))Object.assign(p,readHoleMilling(operation),{drillHoles:structuredClone(drillHoles)});` · I□ V□ F□ R□
- [ ] **OPR-F91DC37DDFBB** · F5 · P0 · L[434](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L434) · `bore` — CAM-bore · fonte · `if(stockBase)stockBase.hidden=stockBase.disabled=!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-34C481BFE372** · F5 · P0 · L[435](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L435) · `bore` — CAM-bore · fonte · `if((!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation))&&$('limitBottomRef').value==='stock-bottom')$('limitBottomRef').value='model-botto…` · I□ V□ F□ R□
- [ ] **OPR-B4EBA600D156** · F5 · P0 · L[441](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L441) · `bore` — CAM-bore · fonte · `ref.value=model.dxf&&!['drill','bore','thread','screwSeat','tap'].includes(operation)?'stock-bottom':'model-bottom';` · I□ V□ F□ R□
- [ ] **OPR-907E441D2303** · F5 · P0 · L[574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L574) · `bore` — CAM-bore · fonte · `$('pathControl').value='continuous';$('meshMode').value='adaptive';$('mesh-tolerance-field').hidden=operation==='trace';$('resolution-field').hidden=['face','threa…` · I□ V□ F□ R□
- [ ] **OPR-B485ABB79389** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `bore` — CAM-bore · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-FB6428B4B547** · F5 · P0 · L[1217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1217) · `bore` — CAM-bore · fonte · `if(op==='bore'¦¦op==='thread'¦¦op==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-253D5FD24391** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `bore` — CAM-bore · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-2A49B8AF0CAE** · F5 · P0 · L[1363](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1363) · `bore` — CAM-bore · fonte · `}else if(p.operation==='thread'¦¦p.operation==='bore'¦¦p.operation==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-4368AD88BBF8** · F5 · P0 · L[1431](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1431) · `bore` — CAM-bore · fonte · `if($('operation-coolant'))$('operation-coolant').value=entry.coolant??'';$('operation-name').value=entry.name;$('tool-number').value=entry.toolNumber??'';if(result…` · I□ V□ F□ R□
- [ ] **OPR-D57393D620B0** · F5 · P0 · L[1642](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1642) · `bore` — CAM-bore · fonte · `$('profile-fields').hidden=!active;$('profile-geometry').hidden=!active;$('common-area-fields').hidden=['drill','bore','thread','screwSeat','tap'].includes(operati…` · I□ V□ F□ R□
- [ ] **OPR-4BF931445CF4** · F5 · P0 · L[1891](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1891) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&pickingArea&&typeof drillHoles!=='undefined')$('area-message').textContent='Clique na aresta de…` · I□ V□ F□ R□
- [ ] **OPR-BC890202762F** · F5 · P0 · L[2081](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2081) · `bore` — CAM-bore · fonte · `const drill=operation==='drill',milling=operation==='tap'¦¦operation==='bore'¦¦operation==='thread'¦¦operation==='screwSeat';` · I□ V□ F□ R□
- [ ] **OPR-90986A2EDEDC** · F5 · P0 · L[2138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2138) · `bore` — CAM-bore · fonte · `if(['bore','thread','screwSeat'].includes(operation))$('blankConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-C1FA79A9FE03** · F5 · P0 · L[2184](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2184) · `bore` — CAM-bore · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(operation)¦¦!(model.assemblyParts?hasAssemblySTEP():projectSource?.step))throw Error('Selecione somente fu…` · I□ V□ F□ R□
- [ ] **OPR-16C5AA56E088** · F5 · P0 · L[2768](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2768) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&!simActive&&!simulationPanelOpen&&!pickingZero)drawDrillHoles(project,line);` · I□ V□ F□ R□
- [ ] **OPR-3E1B75D60444** · F5 · P0 · L[3163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3163) · `bore` — CAM-bore · fonte · `else if(select&&pickingArea){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(zRegionPicking)pickZRegionAt(x,y);else if(['drill','bor…` · I□ V□ F□ R□
- [ ] **OPR-BC610DA891C5** · F5 · P0 · L[3218](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3218) · `bore` — CAM-bore · fonte · `if((operation==='thread')!==(tool.tool==='threadMill')¦¦operation==='bore'&&tool.tool!=='flat')throw Error('Ferramenta incompatível com a operação.');` · I□ V□ F□ R□
- [ ] **OPR-02DA84B8D269** · F5 · P0 · L[3227](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3227) · `bore` — CAM-bore · fonte · `if(['thread','bore','screwSeat'].includes(operation))$('blankConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-93BD21469491** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `bore` — CAM-bore · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-59217675F913** · F5 · P0 · L[3385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3385) · `bore` — CAM-bore · fonte · `if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;` · I□ V□ F□ R□
- [ ] **OPR-67A8C525C474** · F5 · P0 · L[5519](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5519) · `bore` — CAM-bore · fonte · `review.onclick=()=›{const reviewLeads=typeof leadUI!=='undefined'&&leadUI?.reviewMessage?.();if(reviewLeads){status(reviewLeads,'error');return;}const p=readParame…` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-4D4A7BF7E529** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L163) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□
- [ ] **OPR-E7EF3F21E492** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L228) · `bore` — CAM-bore · fonte · `if(op==='chamfer'&&mode==='model-lines'¦¦mode==='cad-profile'¦¦mode==='cad-pocket'¦¦['drill','bore','thread','screwSeat','tap'].includes(op)¦¦op==='zContour'¦¦mode…` · I□ V□ F□ R□
- [ ] **OPR-E37BCB267048** · F5 · P0 · L[481](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L481) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation))result.assemblyDrillParts=selected.map(({id,min,max})=›({id,min:min.slice(),max:max.slice()}));` · I□ V□ F□ R□

## [src/assembly/assembly-targets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js)

- [ ] **OPR-98BE034BA286** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L96) · `bore` — CAM-bore · fonte · `if(layout&&!whole&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation())){` · I□ V□ F□ R□
- [ ] **OPR-58A129599EEA** · F5 · P0 · L[127](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L127) · `bore` — CAM-bore · fonte · `const useBounds=doc.getElementById('areaMode')?.value==='stock'&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation());` · I□ V□ F□ R□

## [src/cam/2d/hole-milling.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/hole-milling.js)

- [ ] **OPR-86CACB33029D** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/hole-milling.js#L73) · `bore` — CAM-bore · fonte · `if(!['bore','thread'].includes(p.operation)¦¦p.tool!==(thread?'threadMill':'flat')¦¦(p.areaMode??'stock')!=='stock'¦¦` · I□ V□ F□ R□

## [src/cam/2d/screw-seat.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/screw-seat.js)

- [ ] **OPR-3A8B17A4DF2F** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/screw-seat.js#L81) · `bore` — CAM-bore · fonte · `const bore={...p,operation:'bore',boreMode:'circular',boreDiameter:p.seatDiameter,` · I□ V□ F□ R□

## [src/cam/arc-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js)

- [ ] **OPR-31CB05333059** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js#L107) · `bore` — CAM-bore · fonte · `if(['bore','thread','screwSeat'].includes(result.p?.operation))return validateHelixRow(result,index,origin,arcWork,arcRound);` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-5F803EB5A0E9** · F5 · P0 · L[201](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L201) · `bore` — CAM-bore · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-67CED99668DF** · F5 · P0 · L[275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L275) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation)&&requestedTop‹p.top-1e-9)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele…` · I□ V□ F□ R□
- [ ] **OPR-1C90B3DB38E7** · F5 · P0 · L[277](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L277) · `bore` — CAM-bore · fonte · `const top=oz+(['drill','bore','thread','screwSeat','tap'].includes(p.operation)¦¦isVerticalProfile(p)?Math.ceil((requestedTop-oz)*1000-1e-8):Math.floor((requestedT…` · I□ V□ F□ R□
- [ ] **OPR-782F980239B2** · F5 · P0 · L[400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L400) · `bore` — CAM-bore · fonte · `const nominal=result.pathFeeds?.[pathIndex]??result.p.feed,feeds=(result.p.operation==='contours2d'&&result.p.leads?.enabled¦¦['adaptive3d','adaptive2d','bore','th…` · I□ V□ F□ R□
- [ ] **OPR-B23AB9FA9A50** · F5 · P0 · L[402](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L402) · `bore` — CAM-bore · fonte · `if(['bore','thread','screwSeat'].includes(result.p.operation)&&Array.isArray(feeds))return ncCheckedFeed(feeds[pointIndex]);` · I□ V□ F□ R□
- [ ] **OPR-603DE1E97E8D** · F5 · P0 · L[512](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L512) · `bore` — CAM-bore · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat'¦¦needsDrillPilot(p)){` · I□ V□ F□ R□
- [ ] **OPR-566615170EFF** · F5 · P0 · L[825](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L825) · `bore` — CAM-bore · fonte · `if(result.p.operation==='bore'¦¦result.p.operation==='thread'¦¦result.p.operation==='screwSeat'¦¦result.p.tool==='threadMill'¦¦result.holeMilling){` · I□ V□ F□ R□
- [ ] **OPR-1437F5464180** · F5 · P0 · L[828](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L828) · `bore` — CAM-bore · fonte · `if(!['bore','thread','screwSeat'].includes(p.operation))throw Error('Percurso helicoidal alterado. Recalcule a operação.');` · I□ V□ F□ R□
- [ ] **OPR-8F1317C27E63** · F5 · P0 · L[970](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L970) · `bore` — CAM-bore · fonte · `const linearHelix=(result.p.operation==='bore'¦¦result.p.operation==='thread'¦¦result.p.operation==='screwSeat')&&!helixPostEnabled(post.id);` · I□ V□ F□ R□
- [ ] **OPR-45D61B98D9B3** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `bore` — CAM-bore · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-FD86653DAA8C** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `bore` — CAM-bore · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/postprocessors/post-processors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js)

- [ ] **OPR-1C5BFAFED880** · F5 · P0 · L[192](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L192) · `bore` — CAM-bore · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat')key=helixPostEnabled(post.id)&&!options.linearArcs?'helicalXY':'linearXYZ';` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-4FD9AAC79FF7** · F5 · P0 · L[439](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L439) · `bore` — CAM-bore · fonte · `if(!program.operations.some(e=›e.result?.p?.pilotDiameter›0&&(needsDrillPilot(e.result.p)¦¦['bore','thread','screwSeat','tap'].includes(e.result.p.operation))))ret…` · I□ V□ F□ R□
- [ ] **OPR-A8E33260E280** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L443) · `bore` — CAM-bore · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(p.operation))continue;` · I□ V□ F□ R□
- [ ] **OPR-DF336ACF6C22** · F5 · P0 · L[451](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L451) · `bore` — CAM-bore · fonte · `if(p.pilotDiameter›0&&earlier.length&&(needsDrillPilot(p)¦¦['bore','thread','screwSeat','tap'].includes(p.operation))&&!(p.operation==='thread'&&p.threadSide==='ex…` · I□ V□ F□ R□
- [ ] **OPR-D94D470CD5C3** · F5 · P0 · L[452](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L452) · `bore` — CAM-bore · fonte · `const required=Math.max(stockFloor,p.operation==='tap'¦¦needsDrillPilot(p)?p.top-p.drillPilotDepth:p.operation==='screwSeat'?p.top-p.seatPilotDepth:limits.bottom+(…` · I□ V□ F□ R□
- [ ] **OPR-6D9E5F2E2F1D** · F5 · P0 · L[459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L459) · `bore` — CAM-bore · fonte · `}else if(p.operation==='bore'){` · I□ V□ F□ R□

## [src/projects/configuration-cad-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js)

- [ ] **OPR-468C2FC53BDA** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js#L94) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-0BB08811ED5E** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `bore` — CAM-bore · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-9506A0457AA6** · F5 · P0 · L[594](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L594) · `bore` — CAM-bore · fonte · `if((out.operation==='thread')!==(out.tool==='threadMill')¦¦out.operation==='bore'&&out.tool!=='flat')throw Error('Ferramenta incompatível com a operação.');` · I□ V□ F□ R□
- [ ] **OPR-CEA6C293C299** · F5 · P0 · L[610](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L610) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(out.operation)){` · I□ V□ F□ R□
- [ ] **OPR-5B0627BF5554** · F5 · P0 · L[1523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1523) · `bore` — CAM-bore · fonte · `const version=operations.some(item=›item.parameters.photo?.finish)?projectPhotoFinishVersion:state.source?.vectorEditor?projectVectorEditorVersion:state.source?.re…` · I□ V□ F□ R□
- [ ] **OPR-D0AECC151CE9** · F5 · P0 · L[1742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1742) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/setup-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js)

- [ ] **OPR-BC63AFF396D6** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js#L108) · `bore` — CAM-bore · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(copy.operation)){` · I□ V□ F□ R□

## [src/simulation/simulation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js)

- [ ] **OPR-D8B4B367EC5A** · F5 · P0 · L[371](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L371) · `bore` — CAM-bore · fonte · `if(!preparedDrill&&!['bore','thread','screwSeat'].includes(p.operation)¦¦!p.blankConfirmed¦¦!(p.pilotDiameter›0))return;` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-9EF24A23816F** · F5 · P0 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L136) · `bore` — CAM-bore · fonte · `if(operation==='bore')return kind==='flat';` · I□ V□ F□ R□

## [src/tools/operation-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js)

- [ ] **OPR-2FAA82587514** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L19) · `bore` — CAM-bore · fonte · `if(operation==='bore')return tool.tool==='flat';` · I□ V□ F□ R□

## [src/tools/preset-library-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js)

- [ ] **OPR-56618D1304B6** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L36) · `bore` — CAM-bore · fonte · `function currentOperation(){try{const parameters=getCurrent(),value=parameters?.operation;if(value==='screwSeat')return parameters.tool==='vbit'?'chamfer':'contour…` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-B47FB3D1C467** · F5 · P0 · L[288](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L288) · `bore` — CAM-bore · fonte · `return p.operation==='bore'?'contours2d':p.operation;` · I□ V□ F□ R□
- [ ] **OPR-03277A27CC0D** · F5 · P0 · L[311](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L311) · `bore` — CAM-bore · fonte · `if(p.operation==='thread'¦¦p.operation==='bore'¦¦p.operation==='chamfer'¦¦p.operation==='screwSeat')return {label:record.name,changes:{feed:settings.feed,plunge:se…` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-97018481ACED** · F5 · P0 · L[417](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L417) · `bore` — CAM-bore · fonte · `const occupied=tools;tools=tools.filter(tool=›operation==='bore'¦¦operation==='screwSeat'?tool.tool==='flat':['zContour','scallop'].includes(operation)?tool.tool==…` · I□ V□ F□ R□
- [ ] **OPR-C7C8BAB38DED** · F5 · P0 · L[769](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L769) · `bore` — CAM-bore · fonte · `if(operation==='bore'¦¦operation==='thread'¦¦tool.tool==='threadMill')return isMillCompatible(tool,operation);` · I□ V□ F□ R□
- [ ] **OPR-E6BE5962FCD7** · F5 · P0 · L[776](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L776) · `bore` — CAM-bore · fonte · `if((isSpecialMill(tool)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦['tap','drill','bore','thread','chamfer','screwSeat'].includes(getOperat…` · I□ V□ F□ R□

## [src/ui/hole-milling-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js)

- [ ] **OPR-4CBE01E06650** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js#L109) · `bore` — CAM-bore · fonte · `const thread=op==='thread',bore=op==='bore',seat=op==='screwSeat',active=thread¦¦bore¦¦seat;` · I□ V□ F□ R□

## [src/ui/operation-draft-state.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js)

- [ ] **OPR-027838D55E45** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js#L53) · `bore` — CAM-bore · fonte · `if(dxf&&!['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-64CECCCE30A9** · F5 · P0 · L[479](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L479) · `bore` — CAM-bore · fonte · `const planarOperations=new Set([...indexedOperations,'trace','vcarve','bore','thread','chamfer','screwSeat','tap']);` · I□ V□ F□ R□
- [ ] **OPR-3A9FC0400C57** · F5 · P0 · L[524](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L524) · `bore` — CAM-bore · fonte · `(menu,choose)=›[strategyButton(menu,'bore','Fresamento de furos','bore',choose),strategyButton(menu,'screwSeat','Alojamentos de parafusos','screwSeat',choose),stra…` · I□ V□ F□ R□
- [ ] **OPR-FCB7D02A7FB1** · F5 · P0 · L[527](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L527) · `bore` — CAM-bore · fonte · `holeGroup.hidden=!['drill','bore','thread','screwSeat','tap'].some(available);` · I□ V□ F□ R□
- [ ] **OPR-35D181BC6FEB** · F5 · P0 · L[528](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L528) · `bore` — CAM-bore · fonte · `holeGroup.querySelector('.ribbon-split-toggle').hidden=!available('bore')&&!available('thread')&&!available('screwSeat')&&!available('tap');` · I□ V□ F□ R□

## [tests/auto/2d/hole-milling.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs)

- [ ] **OPR-880A09855CBE** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs#L15) · `bore` — CAM-bore · testes · `const bore={operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',boreMode:'helical',boreDiameter:12,pilotDiameter:0,diameter:4,flu…` · I□ V□ F□ R□
- [ ] **OPR-2CD1D3917745** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs#L43) · `bore` — CAM-bore · testes · `operations:[{id:1,name:'Bore',toolNumber:1,parameters:bp},{id:2,name:'Thread',toolNumber:2,parameters:tp}],tools:[{id:'bore',name:'Flat',toolNumber:1,tool:'flat',d…` · I□ V□ F□ R□
- [ ] **OPR-1BE97469C20D** · F5 · P0 · L[202](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs#L202) · `bore` — CAM-bore · testes · `assert.deepEqual(opened.operations.map(o=›o.parameters.operation),['bore','thread']);` · I□ V□ F□ R□

## [tests/auto/2d/screw-seat-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat-project.test.mjs)

- [ ] **OPR-61FD5DA5573E** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat-project.test.mjs#L22) · `bore` — CAM-bore · testes · `const bore={...base,operation:'bore',boreDiameter:6.6,boreMode:'circular',pilotDiameter:5,blankConfirmed:true,` · I□ V□ F□ R□

## [tests/auto/manual/manual-localization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs)

- [ ] **OPR-F23651FAA3EE** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L29) · `bore` — CAM-bore · testes · `const pendingPolish=new Set(['bore','thread','tap','screw-seat','chamfer','chamfer-sides','fanuc']);` · I□ V□ F□ R□
- [ ] **OPR-357BFC292C61** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L109) · `bore` — CAM-bore · testes · `['furacao-simples','Furação'],['furacao-fresamento','Fresamento de furos','bore'],` · I□ V□ F□ R□

## [tests/auto/manual/manual-posts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs)

- [ ] **OPR-B69CF55B8CD7** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs#L76) · `bore` — CAM-bore · testes · `for(const feature of ['bore','thread','screwSeat'])assert.equal(op(feature),'ok');` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs)

- [ ] **OPR-DCA70DB8E6FC** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L85) · `bore` — CAM-bore · testes · `const result=generate(demo(),{operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',` · I□ V□ F□ R□

## [tests/auto/postprocessors/helix.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/helix.test.mjs)

- [ ] **OPR-D4938E61D0DD** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/helix.test.mjs#L12) · `bore` — CAM-bore · testes · `const bore={operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',` · I□ V□ F□ R□
- [ ] **OPR-A9D8EE91D20D** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/helix.test.mjs#L43) · `bore` — CAM-bore · testes · `const key=params.operation==='bore'?'G3':'G2';` · I□ V□ F□ R□

## [tests/auto/postprocessors/tool-files.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/tool-files.test.mjs)

- [ ] **OPR-8EC881FCDA5F** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/tool-files.test.mjs#L88) · `bore` — CAM-bore · testes · `const pilot=entry(1,1,drilling),bore=entry(2,2,{operation:'bore',pilotDiameter:4,axialAllowance:0,drillHoles:drilling.drillHoles});` · I□ V□ F□ R□

## [tests/auto/postprocessors/unit-arcs-replay.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/unit-arcs-replay.test.mjs)

- [ ] **OPR-A22E1A88A3C5** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/unit-arcs-replay.test.mjs#L137) · `bore` — CAM-bore · testes · `const bore={...setup,operation:'bore',drillHoles:[{kind:'manual',xy:[21.394,20.856]}],areaMode:'stock',` · I□ V□ F□ R□

## [tests/auto/tools/thread-mill.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs)

- [ ] **OPR-9A68EE5B4939** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L34) · `bore` — CAM-bore · testes · `assert.equal(defaultToolForOperation(parsed,'bore').tool,'flat');` · I□ V□ F□ R□
- [ ] **OPR-D4AA27D24869** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L36) · `bore` — CAM-bore · testes · `for(const op of ['bore','profile2d','parallel','trace','face','zContour','drill','scallop'])assert.equal(isMillCompatible(saved,op),false);` · I□ V□ F□ R□
- [ ] **OPR-CA0E90557867** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L38) · `bore` — CAM-bore · testes · `assert.equal(isMillCompatible('ball','bore'),false);` · I□ V□ F□ R□
- [ ] **OPR-B2AFD1A3BE84** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L47) · `bore` — CAM-bore · testes · `const bore=presetProposal(presets.find(x=›x.toolId===tools[0].id),{...tools[0],operation:'bore'});` · I□ V□ F□ R□
- [ ] **OPR-A205B7AB5465** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L119) · `bore` — CAM-bore · testes · `const first={...thread,p:{...thread.p,operation:'bore',tool:'flat',pilotDiameter:0}};` · I□ V□ F□ R□
- [ ] **OPR-616C0C473D06** · F5 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L155) · `bore` — CAM-bore · testes · `const bore=fixture({operation:'bore',boreMode:'helical',tool:'flat',diameter:4,boreDiameter:diameter,flute:15,` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-DE9D4A72D3D9** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L443) · `bore` — CAM-bore · testes · `for(operation of ['bore','trace','profile2d','drill','face','parallel','scallop'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-5333435C6683** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `bore` — CAM-bore · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/ui/path-preparation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-preparation.test.mjs)

- [ ] **OPR-6028D76ECFE1** · F5 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-preparation.test.mjs#L113) · `bore` — CAM-bore · testes · `const bore=generate(demo(),{operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-3420ECA5E85E** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L26) · `bore` — CAM-bore · testes · `for(const op of ['vcarve','trace','thread','bore','face'])assert.deepEqual(regionModes(op,false,()=›true),[]);` · I□ V□ F□ R□

## [tests/browser/hole-milling-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs)

- [ ] **OPR-F19DFED9D757** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L17) · `bore` — CAM-bore · testes · `for(const op of ['bore','thread']){` · I□ V□ F□ R□
- [ ] **OPR-A83E0986A4E5** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L20) · `bore` — CAM-bore · testes · `if(op==='bore')await by('boreDiameter').fill('6.8');` · I□ V□ F□ R□
- [ ] **OPR-7C8475722422** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L63) · `bore` — CAM-bore · testes · `await by('limitBottomRef').selectOption('custom');await by('limitBottomOffset').fill(op==='bore'?'-10':'-8');` · I□ V□ F□ R□
- [ ] **OPR-B2923DFB6293** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L81) · `bore` — CAM-bore · testes · `assert.deepEqual(info[0],['bore','thread']);assert.ok(info[1].includes('threadMill'));assert.ok(info[2]›1);` · I□ V□ F□ R□

## [tests/browser/svg-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/svg-portable.cjs)

- [ ] **OPR-A11CE6A09387** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/svg-portable.cjs#L44) · `bore` — CAM-bore · testes · `const bore={operation:'bore',tool:'flat',drillHoles,areaMode:'stock',boreMode:'helical',boreDiameter:0,pilotDiameter:0,` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-B499FFC53192** · F5 · P0 · L[409](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L409) · `thread` — CAM-thread · fonte · `if(['bore','thread','screwSeat'].includes(operation))Object.assign(p,readHoleMilling(operation),{drillHoles:structuredClone(drillHoles)});` · I□ V□ F□ R□
- [ ] **OPR-9B4E647FE4BB** · F5 · P0 · L[434](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L434) · `thread` — CAM-thread · fonte · `if(stockBase)stockBase.hidden=stockBase.disabled=!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-2F73FDB07E25** · F5 · P0 · L[435](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L435) · `thread` — CAM-thread · fonte · `if((!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation))&&$('limitBottomRef').value==='stock-bottom')$('limitBottomRef').value='model-botto…` · I□ V□ F□ R□
- [ ] **OPR-B95A93DD5C5E** · F5 · P0 · L[441](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L441) · `thread` — CAM-thread · fonte · `ref.value=model.dxf&&!['drill','bore','thread','screwSeat','tap'].includes(operation)?'stock-bottom':'model-bottom';` · I□ V□ F□ R□
- [ ] **OPR-433E4C6085E9** · F5 · P0 · L[574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L574) · `thread` — CAM-thread · fonte · `$('pathControl').value='continuous';$('meshMode').value='adaptive';$('mesh-tolerance-field').hidden=operation==='trace';$('resolution-field').hidden=['face','threa…` · I□ V□ F□ R□
- [ ] **OPR-5A3FF6DC5267** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `thread` — CAM-thread · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-95182B29BCF4** · F5 · P0 · L[1217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1217) · `thread` — CAM-thread · fonte · `if(op==='bore'¦¦op==='thread'¦¦op==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-175AAE2CD93B** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `thread` — CAM-thread · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-A7121FC8408C** · F5 · P0 · L[1363](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1363) · `thread` — CAM-thread · fonte · `}else if(p.operation==='thread'¦¦p.operation==='bore'¦¦p.operation==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-33782DC71B28** · F5 · P0 · L[1431](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1431) · `thread` — CAM-thread · fonte · `if($('operation-coolant'))$('operation-coolant').value=entry.coolant??'';$('operation-name').value=entry.name;$('tool-number').value=entry.toolNumber??'';if(result…` · I□ V□ F□ R□
- [ ] **OPR-FBF642BBA556** · F5 · P0 · L[1642](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1642) · `thread` — CAM-thread · fonte · `$('profile-fields').hidden=!active;$('profile-geometry').hidden=!active;$('common-area-fields').hidden=['drill','bore','thread','screwSeat','tap'].includes(operati…` · I□ V□ F□ R□
- [ ] **OPR-2E8B1A9E2F72** · F5 · P0 · L[1891](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1891) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&pickingArea&&typeof drillHoles!=='undefined')$('area-message').textContent='Clique na aresta de…` · I□ V□ F□ R□
- [ ] **OPR-42A8190BFF64** · F5 · P0 · L[2081](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2081) · `thread` — CAM-thread · fonte · `const drill=operation==='drill',milling=operation==='tap'¦¦operation==='bore'¦¦operation==='thread'¦¦operation==='screwSeat';` · I□ V□ F□ R□
- [ ] **OPR-D49DEF031831** · F5 · P0 · L[2096](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2096) · `thread` — CAM-thread · fonte · `for(const option of $('tool').options)option.hidden=option.disabled=vertical?option.value!=='flat':operation==='tap'?option.value!=='tap':option.value==='tap'?true…` · I□ V□ F□ R□
- [ ] **OPR-BC0CB851047B** · F5 · P0 · L[2138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2138) · `thread` — CAM-thread · fonte · `if(['bore','thread','screwSeat'].includes(operation))$('blankConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-085868426F8D** · F5 · P0 · L[2184](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2184) · `thread` — CAM-thread · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(operation)¦¦!(model.assemblyParts?hasAssemblySTEP():projectSource?.step))throw Error('Selecione somente fu…` · I□ V□ F□ R□
- [ ] **OPR-FC2B503B85E6** · F5 · P0 · L[2768](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2768) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&!simActive&&!simulationPanelOpen&&!pickingZero)drawDrillHoles(project,line);` · I□ V□ F□ R□
- [ ] **OPR-B2EC5654D5ED** · F5 · P0 · L[3163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3163) · `thread` — CAM-thread · fonte · `else if(select&&pickingArea){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(zRegionPicking)pickZRegionAt(x,y);else if(['drill','bor…` · I□ V□ F□ R□
- [ ] **OPR-9BCBE9B94CCA** · F5 · P0 · L[3218](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3218) · `thread` — CAM-thread · fonte · `if((operation==='thread')!==(tool.tool==='threadMill')¦¦operation==='bore'&&tool.tool!=='flat')throw Error('Ferramenta incompatível com a operação.');` · I□ V□ F□ R□
- [ ] **OPR-2477EE2A2BCE** · F5 · P0 · L[3225](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3225) · `thread` — CAM-thread · fonte · `if(operation==='thread')fillThreadTool(tool);` · I□ V□ F□ R□
- [ ] **OPR-A34AE608C674** · F5 · P0 · L[3227](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3227) · `thread` — CAM-thread · fonte · `if(['thread','bore','screwSeat'].includes(operation))$('blankConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-61E679AB54EE** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `thread` — CAM-thread · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-3BD862ED6489** · F5 · P0 · L[3385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3385) · `thread` — CAM-thread · fonte · `if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;` · I□ V□ F□ R□
- [ ] **OPR-2A4DEA696323** · F5 · P0 · L[5519](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5519) · `thread` — CAM-thread · fonte · `review.onclick=()=›{const reviewLeads=typeof leadUI!=='undefined'&&leadUI?.reviewMessage?.();if(reviewLeads){status(reviewLeads,'error');return;}const p=readParame…` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-A8FCE6B9C750** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L163) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□
- [ ] **OPR-05291F0A4A60** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L228) · `thread` — CAM-thread · fonte · `if(op==='chamfer'&&mode==='model-lines'¦¦mode==='cad-profile'¦¦mode==='cad-pocket'¦¦['drill','bore','thread','screwSeat','tap'].includes(op)¦¦op==='zContour'¦¦mode…` · I□ V□ F□ R□
- [ ] **OPR-E6FE4CA894A0** · F5 · P0 · L[481](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L481) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation))result.assemblyDrillParts=selected.map(({id,min,max})=›({id,min:min.slice(),max:max.slice()}));` · I□ V□ F□ R□

## [src/assembly/assembly-targets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js)

- [ ] **OPR-7058E93FB235** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L96) · `thread` — CAM-thread · fonte · `if(layout&&!whole&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation())){` · I□ V□ F□ R□
- [ ] **OPR-C20FC5F5C6A3** · F5 · P0 · L[127](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L127) · `thread` — CAM-thread · fonte · `const useBounds=doc.getElementById('areaMode')?.value==='stock'&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation());` · I□ V□ F□ R□

## [src/cam/2d/hole-milling.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/hole-milling.js)

- [ ] **OPR-65EA6A5868C5** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/hole-milling.js#L72) · `thread` — CAM-thread · fonte · `const thread=p.operation==='thread';` · I□ V□ F□ R□
- [ ] **OPR-B989054A9CA7** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/hole-milling.js#L73) · `thread` — CAM-thread · fonte · `if(!['bore','thread'].includes(p.operation)¦¦p.tool!==(thread?'threadMill':'flat')¦¦(p.areaMode??'stock')!=='stock'¦¦` · I□ V□ F□ R□

## [src/cam/arc-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js)

- [ ] **OPR-72CAA93A9DE6** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js#L107) · `thread` — CAM-thread · fonte · `if(['bore','thread','screwSeat'].includes(result.p?.operation))return validateHelixRow(result,index,origin,arcWork,arcRound);` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-3834F29100D4** · F5 · P0 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L186) · `thread` — CAM-thread · fonte · `if(p.tool==='threadMill'&&p.operation!=='thread')throw Error('Use uma fresa de rosca apenas no rosqueamento.');` · I□ V□ F□ R□
- [ ] **OPR-C3D50EAD347D** · F5 · P0 · L[201](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L201) · `thread` — CAM-thread · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-A7EE748EFB91** · F5 · P0 · L[206](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L206) · `thread` — CAM-thread · fonte · `if(p.operation==='thread')validateThreadSelection(p);` · I□ V□ F□ R□
- [ ] **OPR-59DC34B657E6** · F5 · P0 · L[275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L275) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation)&&requestedTop‹p.top-1e-9)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele…` · I□ V□ F□ R□
- [ ] **OPR-4DA86C2DB8AA** · F5 · P0 · L[277](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L277) · `thread` — CAM-thread · fonte · `const top=oz+(['drill','bore','thread','screwSeat','tap'].includes(p.operation)¦¦isVerticalProfile(p)?Math.ceil((requestedTop-oz)*1000-1e-8):Math.floor((requestedT…` · I□ V□ F□ R□
- [ ] **OPR-AFE0F4ABC9BD** · F5 · P0 · L[400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L400) · `thread` — CAM-thread · fonte · `const nominal=result.pathFeeds?.[pathIndex]??result.p.feed,feeds=(result.p.operation==='contours2d'&&result.p.leads?.enabled¦¦['adaptive3d','adaptive2d','bore','th…` · I□ V□ F□ R□
- [ ] **OPR-230CAFB3011A** · F5 · P0 · L[402](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L402) · `thread` — CAM-thread · fonte · `if(['bore','thread','screwSeat'].includes(result.p.operation)&&Array.isArray(feeds))return ncCheckedFeed(feeds[pointIndex]);` · I□ V□ F□ R□
- [ ] **OPR-53483A24B309** · F5 · P0 · L[512](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L512) · `thread` — CAM-thread · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat'¦¦needsDrillPilot(p)){` · I□ V□ F□ R□
- [ ] **OPR-9BBC4155649F** · F5 · P0 · L[513](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L513) · `thread` — CAM-thread · fonte · `if(p.pilotDiameter›0)yield comment(p.operation==='thread'&&p.threadSide==='external'?'preparedBoss':'preparedBore',f(p.pilotDiameter));` · I□ V□ F□ R□
- [ ] **OPR-FD4426A211D5** · F5 · P0 · L[514](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L514) · `thread` — CAM-thread · fonte · `if(p.operation==='thread')yield comment('threadGeometry',f(p.threadDiameter),f(p.threadPitch),p.threadStarts,p.threadHand==='right'?'RH':'LH');` · I□ V□ F□ R□
- [ ] **OPR-0F2629CC5C4F** · F5 · P0 · L[825](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L825) · `thread` — CAM-thread · fonte · `if(result.p.operation==='bore'¦¦result.p.operation==='thread'¦¦result.p.operation==='screwSeat'¦¦result.p.tool==='threadMill'¦¦result.holeMilling){` · I□ V□ F□ R□
- [ ] **OPR-00BCE03C6BF9** · F5 · P0 · L[828](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L828) · `thread` — CAM-thread · fonte · `if(!['bore','thread','screwSeat'].includes(p.operation))throw Error('Percurso helicoidal alterado. Recalcule a operação.');` · I□ V□ F□ R□
- [ ] **OPR-5BC90C9624B2** · F5 · P0 · L[970](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L970) · `thread` — CAM-thread · fonte · `const linearHelix=(result.p.operation==='bore'¦¦result.p.operation==='thread'¦¦result.p.operation==='screwSeat')&&!helixPostEnabled(post.id);` · I□ V□ F□ R□
- [ ] **OPR-8929A2913E0E** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `thread` — CAM-thread · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-2B1B033C4FC1** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `thread` — CAM-thread · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/postprocessors/cps-api.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js)

- [ ] **OPR-C7826E10703F** · F5 · P0 · L[249](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js#L249) · `thread` — CAM-thread · fonte · `33:'form mill',38:'thread mill',43:'circle segment barrel'` · I□ V□ F□ R□

## [src/postprocessors/post-processors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js)

- [ ] **OPR-0F9FDE6C88F0** · F5 · P0 · L[192](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L192) · `thread` — CAM-thread · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat')key=helixPostEnabled(post.id)&&!options.linearArcs?'helicalXY':'linearXYZ';` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-280C61A2280B** · F5 · P0 · L[439](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L439) · `thread` — CAM-thread · fonte · `if(!program.operations.some(e=›e.result?.p?.pilotDiameter›0&&(needsDrillPilot(e.result.p)¦¦['bore','thread','screwSeat','tap'].includes(e.result.p.operation))))ret…` · I□ V□ F□ R□
- [ ] **OPR-A1241B354E5A** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L443) · `thread` — CAM-thread · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(p.operation))continue;` · I□ V□ F□ R□
- [ ] **OPR-80240A044DAA** · F5 · P0 · L[451](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L451) · `thread` — CAM-thread · fonte · `if(p.pilotDiameter›0&&earlier.length&&(needsDrillPilot(p)¦¦['bore','thread','screwSeat','tap'].includes(p.operation))&&!(p.operation==='thread'&&p.threadSide==='ex…` · I□ V□ F□ R□

## [src/projects/configuration-cad-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js)

- [ ] **OPR-DD07EC293913** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js#L94) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-7E849F06AD07** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `thread` — CAM-thread · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-F5303B983F1D** · F5 · P0 · L[594](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L594) · `thread` — CAM-thread · fonte · `if((out.operation==='thread')!==(out.tool==='threadMill')¦¦out.operation==='bore'&&out.tool!=='flat')throw Error('Ferramenta incompatível com a operação.');` · I□ V□ F□ R□
- [ ] **OPR-D63E28C5AA0F** · F5 · P0 · L[606](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L606) · `thread` — CAM-thread · fonte · `if(out.operation==='thread'){` · I□ V□ F□ R□
- [ ] **OPR-9AD86C8E1E8E** · F5 · P0 · L[610](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L610) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(out.operation)){` · I□ V□ F□ R□
- [ ] **OPR-B942AD3C9751** · F5 · P0 · L[1523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1523) · `thread` — CAM-thread · fonte · `const version=operations.some(item=›item.parameters.photo?.finish)?projectPhotoFinishVersion:state.source?.vectorEditor?projectVectorEditorVersion:state.source?.re…` · I□ V□ F□ R□
- [ ] **OPR-9CA755AE2D61** · F5 · P0 · L[1742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1742) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/setup-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js)

- [ ] **OPR-A7A602F95D12** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js#L108) · `thread` — CAM-thread · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(copy.operation)){` · I□ V□ F□ R□

## [src/simulation/simulation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js)

- [ ] **OPR-96386418B767** · F5 · P0 · L[371](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L371) · `thread` — CAM-thread · fonte · `if(!preparedDrill&&!['bore','thread','screwSeat'].includes(p.operation)¦¦!p.blankConfirmed¦¦!(p.pilotDiameter›0))return;` · I□ V□ F□ R□
- [ ] **OPR-0C5E73B1FD49** · F5 · P0 · L[372](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L372) · `thread` — CAM-thread · fonte · `const {nx,ny,dx,dy,x0,y0,heights}=stock,external=p.operation==='thread'&&p.threadSide==='external';` · I□ V□ F□ R□
- [ ] **OPR-3EB33676651E** · F5 · P0 · L[374](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L374) · `thread` — CAM-thread · fonte · `const bottom=Math.max(stock.bottom,preparedDrill?p.top-p.drillPilotDepth:p.operation==='screwSeat'?p.top-p.seatPilotDepth:limits.bottom-(p.operation==='thread'&&!e…` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-F61E5E9184FB** · F5 · P0 · L[134](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L134) · `thread` — CAM-thread · fonte · `if(operation==='thread'¦¦kind==='threadMill')return operation==='thread'&&kind==='threadMill';` · I□ V□ F□ R□

## [src/tools/operation-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js)

- [ ] **OPR-E3CF26CD0F37** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L18) · `thread` — CAM-thread · fonte · `if(operation==='thread')return tool.tool==='threadMill';` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-DE5C26505845** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L22) · `thread` — CAM-thread · fonte · `if(tool==='threadMill')return ['thread'];` · I□ V□ F□ R□
- [ ] **OPR-2237D6D63A85** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L24) · `thread` — CAM-thread · fonte · `return Object.keys(PRESET_OPERATION_NAMES).filter(operation=›!['drill','thread','tap','chamfer'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-9E8C56AF0C4F** · F5 · P0 · L[311](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L311) · `thread` — CAM-thread · fonte · `if(p.operation==='thread'¦¦p.operation==='bore'¦¦p.operation==='chamfer'¦¦p.operation==='screwSeat')return {label:record.name,changes:{feed:settings.feed,plunge:se…` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-3A2233FBBCAA** · F5 · P0 · L[382](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L382) · `thread` — CAM-thread · fonte · `if(operation==='thread'¦¦operation==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-60E360805214** · F5 · P0 · L[769](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L769) · `thread` — CAM-thread · fonte · `if(operation==='bore'¦¦operation==='thread'¦¦tool.tool==='threadMill')return isMillCompatible(tool,operation);` · I□ V□ F□ R□
- [ ] **OPR-A7131444EB82** · F5 · P0 · L[776](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L776) · `thread` — CAM-thread · fonte · `if((isSpecialMill(tool)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦['tap','drill','bore','thread','chamfer','screwSeat'].includes(getOperat…` · I□ V□ F□ R□

## [src/ui/hole-milling-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js)

- [ ] **OPR-E0F64F6FB900** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js#L89) · `thread` — CAM-thread · fonte · `if(op==='thread')Object.assign(values,readThreadTool(),{allowance:0});` · I□ V□ F□ R□
- [ ] **OPR-46F9B80A6460** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js#L94) · `thread` — CAM-thread · fonte · `const thread=p.operation==='thread';` · I□ V□ F□ R□
- [ ] **OPR-FED96071BE0C** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js#L109) · `thread` — CAM-thread · fonte · `const thread=op==='thread',bore=op==='bore',seat=op==='screwSeat',active=thread¦¦bore¦¦seat;` · I□ V□ F□ R□

## [src/ui/operation-draft-state.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js)

- [ ] **OPR-16C58DE245F1** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js#L53) · `thread` — CAM-thread · fonte · `if(dxf&&!['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-091DBB2798B5** · F5 · P0 · L[479](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L479) · `thread` — CAM-thread · fonte · `const planarOperations=new Set([...indexedOperations,'trace','vcarve','bore','thread','chamfer','screwSeat','tap']);` · I□ V□ F□ R□
- [ ] **OPR-2A665BC3BFD9** · F5 · P0 · L[524](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L524) · `thread` — CAM-thread · fonte · `(menu,choose)=›[strategyButton(menu,'bore','Fresamento de furos','bore',choose),strategyButton(menu,'screwSeat','Alojamentos de parafusos','screwSeat',choose),stra…` · I□ V□ F□ R□
- [ ] **OPR-32D6C3E86C13** · F5 · P0 · L[527](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L527) · `thread` — CAM-thread · fonte · `holeGroup.hidden=!['drill','bore','thread','screwSeat','tap'].some(available);` · I□ V□ F□ R□
- [ ] **OPR-7AD91A38E677** · F5 · P0 · L[528](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L528) · `thread` — CAM-thread · fonte · `holeGroup.querySelector('.ribbon-split-toggle').hidden=!available('bore')&&!available('thread')&&!available('screwSeat')&&!available('tap');` · I□ V□ F□ R□

## [tests/auto/2d/helix.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/helix.test.mjs)

- [ ] **OPR-C18EA9539E2F** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/helix.test.mjs#L11) · `thread` — CAM-thread · testes · `return {spec,row,arcs,result:{p:{operation:'thread'},paths:[row],pathArcs:[arcs]}};` · I□ V□ F□ R□

## [tests/auto/2d/hole-milling.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs)

- [ ] **OPR-A7C3831B3CD3** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs#L16) · `thread` — CAM-thread · testes · `const thread={...bore,...threadToolDefaults,operation:'thread',tool:'threadMill',threadSide:'internal',threadHand:'right',threadStarts:1,threadPasses:3,threadDiame…` · I□ V□ F□ R□
- [ ] **OPR-FF9B63E41474** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs#L43) · `thread` — CAM-thread · testes · `operations:[{id:1,name:'Bore',toolNumber:1,parameters:bp},{id:2,name:'Thread',toolNumber:2,parameters:tp}],tools:[{id:'bore',name:'Flat',toolNumber:1,tool:'flat',d…` · I□ V□ F□ R□
- [ ] **OPR-C4104EAFADA1** · F5 · P0 · L[202](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/hole-milling.test.mjs#L202) · `thread` — CAM-thread · testes · `assert.deepEqual(opened.operations.map(o=›o.parameters.operation),['bore','thread']);` · I□ V□ F□ R□

## [tests/auto/manual/manual-localization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs)

- [ ] **OPR-AA5982850D96** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L29) · `thread` — CAM-thread · testes · `const pendingPolish=new Set(['bore','thread','tap','screw-seat','chamfer','chamfer-sides','fanuc']);` · I□ V□ F□ R□
- [ ] **OPR-764670137687** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L110) · `thread` — CAM-thread · testes · `['furacao-alojamentos','Alojamentos de parafusos','screw-seat'],['furacao-rosca','Rosqueamento com fresa','thread'],` · I□ V□ F□ R□

## [tests/auto/manual/manual-posts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs)

- [ ] **OPR-284689AB08A3** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs#L76) · `thread` — CAM-thread · testes · `for(const feature of ['bore','thread','screwSeat'])assert.equal(op(feature),'ok');` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs)

- [ ] **OPR-6CE0ACF0BBE9** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L54) · `thread` — CAM-thread · testes · `['threadMill',{threadPitch:1.25},38,'thread mill',0],['form',{},33,'form mill',null],` · I□ V□ F□ R□

## [tests/auto/postprocessors/helix.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/helix.test.mjs)

- [ ] **OPR-EF53DEB09764** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/helix.test.mjs#L17) · `thread` — CAM-thread · testes · `const thread={...bore,...threadToolDefaults,operation:'thread',threadSide:'internal',threadHand:'right',threadStarts:1,` · I□ V□ F□ R□
- [ ] **OPR-EC0E6C7D1019** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/helix.test.mjs#L49) · `thread` — CAM-thread · testes · `if(params.operation==='thread'&&id!=='estlcam'){` · I□ V□ F□ R□

## [tests/auto/postprocessors/unit-arcs-replay.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/unit-arcs-replay.test.mjs)

- [ ] **OPR-D6EABCB96869** · F5 · P0 · L[141](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/unit-arcs-replay.test.mjs#L141) · `thread` — CAM-thread · testes · `const thread={...bore,...threadToolDefaults,operation:'thread',threadPitchMax:1.27,allowance:0,axialAllowance:0,radialCorrection:0,` · I□ V□ F□ R□

## [tests/auto/tools/chamfer-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs)

- [ ] **OPR-57106C58CFC3** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L73) · `thread` — CAM-thread · testes · `for(const other of ['thread','trace','profile2d','vcarve'])assert.ok(presetProposal(saved,{...op,operation:other}).blocked);` · I□ V□ F□ R□

## [tests/auto/tools/operation-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs)

- [ ] **OPR-E5E2F00713E8** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L15) · `thread` — CAM-thread · testes · `for(const operation of ['drill','tap','thread','chamfer'])assert.equal(resolvePresetTool(linked(operation),tools),null,operation);` · I□ V□ F□ R□

## [tests/auto/tools/tap-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs)

- [ ] **OPR-E28230BAE293** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L38) · `thread` — CAM-thread · testes · `for(const fields of [{threadHand:'right'},{threadPitch:.5},{pilotDiameter:5.35},{tapKind:'form'},{tapLeadLength:3},{operation:'thread'}])` · I□ V□ F□ R□

## [tests/auto/tools/thread-mill.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs)

- [ ] **OPR-E66851A26252** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L29) · `thread` — CAM-thread · testes · `assert.deepEqual(defaultToolForOperation(tools,'thread'),{...threadToolDefaults,toolNumber:4});` · I□ V□ F□ R□
- [ ] **OPR-9485982B84C0** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L33) · `thread` — CAM-thread · testes · `assert.deepEqual(defaultToolForOperation(parsed,'thread'),saved);` · I□ V□ F□ R□
- [ ] **OPR-1106B390A127** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L35) · `thread` — CAM-thread · testes · `assert.equal(isMillCompatible(saved,'thread'),true);` · I□ V□ F□ R□
- [ ] **OPR-55E41CFB5517** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L37) · `thread` — CAM-thread · testes · `assert.equal(isMillCompatible('flat','thread'),false);` · I□ V□ F□ R□
- [ ] **OPR-DBB26220288F** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L41) · `thread` — CAM-thread · testes · `assert.deepEqual(Object.keys(item.operations),['thread']);` · I□ V□ F□ R□
- [ ] **OPR-8CA646B17162** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L42) · `thread` — CAM-thread · testes · `const p={...saved,operation:'thread',libraryToolId:saved.id};` · I□ V□ F□ R□
- [ ] **OPR-97A57B66B62F** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L100) · `thread` — CAM-thread · testes · `const p={...single,operation:'thread',threadDiameter:8,threadSide:'internal',threadPitch:1.25,` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-24C906E10FA8** · F5 · P0 · L[200](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L200) · `thread` — CAM-thread · testes · `assert.deepEqual(defaultToolForOperation(presets,'thread'),single);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-8FC3A71C3F2A** · F5 · P0 · L[417](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L417) · `thread` — CAM-thread · testes · `let operation='thread';` · I□ V□ F□ R□
- [ ] **OPR-897EB1B1E8E2** · F5 · P0 · L[463](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L463) · `thread` — CAM-thread · testes · `operation='thread';assert.ok(visible().every(t=›t.tool==='threadMill'));` · I□ V□ F□ R□
- [ ] **OPR-A363FB8CE335** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `thread` — CAM-thread · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/ui/path-preparation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-preparation.test.mjs)

- [ ] **OPR-0DCE092F5A0A** · F5 · P0 · L[118](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-preparation.test.mjs#L118) · `thread` — CAM-thread · testes · `const thread=generate(demo(),{...bore.p,...threadToolDefaults,operation:'thread',tool:'threadMill',threadSide:'internal',` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-0D4FCA7D4E46** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L26) · `thread` — CAM-thread · testes · `for(const op of ['vcarve','trace','thread','bore','face'])assert.deepEqual(regionModes(op,false,()=›true),[]);` · I□ V□ F□ R□

## [tests/browser/hole-milling-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs)

- [ ] **OPR-52396A96421B** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L17) · `thread` — CAM-thread · testes · `for(const op of ['bore','thread']){` · I□ V□ F□ R□
- [ ] **OPR-75A169A79CE8** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L65) · `thread` — CAM-thread · testes · `if(op==='thread'){` · I□ V□ F□ R□
- [ ] **OPR-D12E1AF2AC33** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L81) · `thread` — CAM-thread · testes · `assert.deepEqual(info[0],['bore','thread']);assert.ok(info[1].includes('threadMill'));assert.ok(info[2]›1);` · I□ V□ F□ R□

## [tests/browser/svg-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/svg-portable.cjs)

- [ ] **OPR-3F2309C42D84** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/svg-portable.cjs#L47) · `thread` — CAM-thread · testes · `const thread={...bore,...threadToolDefaults,operation:'thread',threadSide:'internal',threadHand:'right',threadStarts:1,threadPasses:2,` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-7395097BC172** · F5 · P0 · L[409](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L409) · `screwSeat` — CAM-screwSeat · fonte · `if(['bore','thread','screwSeat'].includes(operation))Object.assign(p,readHoleMilling(operation),{drillHoles:structuredClone(drillHoles)});` · I□ V□ F□ R□
- [ ] **OPR-2E6B2BBA77E3** · F5 · P0 · L[410](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L410) · `screwSeat` — CAM-screwSeat · fonte · `if(operation==='screwSeat')Object.assign(p,readScrewSeat());` · I□ V□ F□ R□
- [ ] **OPR-FDCE52CA1CC4** · F5 · P0 · L[434](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L434) · `screwSeat` — CAM-screwSeat · fonte · `if(stockBase)stockBase.hidden=stockBase.disabled=!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-D2127BADA9EB** · F5 · P0 · L[435](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L435) · `screwSeat` — CAM-screwSeat · fonte · `if((!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation))&&$('limitBottomRef').value==='stock-bottom')$('limitBottomRef').value='model-botto…` · I□ V□ F□ R□
- [ ] **OPR-A32C687A93F6** · F5 · P0 · L[441](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L441) · `screwSeat` — CAM-screwSeat · fonte · `ref.value=model.dxf&&!['drill','bore','thread','screwSeat','tap'].includes(operation)?'stock-bottom':'model-bottom';` · I□ V□ F□ R□
- [ ] **OPR-0143E60D93E8** · F5 · P0 · L[538](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L538) · `screwSeat` — CAM-screwSeat · fonte · `try{validateTaper(p);if(operation==='chamfer'¦¦operation==='screwSeat')$('taper-summary').hidden=true;else $('taper-summary').textContent='Largura do sulco: '+(2*c…` · I□ V□ F□ R□
- [ ] **OPR-44E175BC132C** · F5 · P0 · L[574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L574) · `screwSeat` — CAM-screwSeat · fonte · `$('pathControl').value='continuous';$('meshMode').value='adaptive';$('mesh-tolerance-field').hidden=operation==='trace';$('resolution-field').hidden=['face','threa…` · I□ V□ F□ R□
- [ ] **OPR-BC2DA7B63A5E** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `screwSeat` — CAM-screwSeat · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-84D0584C1528** · F5 · P0 · L[1217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1217) · `screwSeat` — CAM-screwSeat · fonte · `if(op==='bore'¦¦op==='thread'¦¦op==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-195B0896F30A** · F5 · P0 · L[1219](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1219) · `screwSeat` — CAM-screwSeat · fonte · `if(op==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-A828007881DD** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `screwSeat` — CAM-screwSeat · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-4C54B57723CA** · F5 · P0 · L[1363](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1363) · `screwSeat` — CAM-screwSeat · fonte · `}else if(p.operation==='thread'¦¦p.operation==='bore'¦¦p.operation==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-C801EB12C12F** · F5 · P0 · L[1365](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1365) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='screwSeat')fillScrewSeat(p);` · I□ V□ F□ R□
- [ ] **OPR-FB7E362B0B43** · F5 · P0 · L[1431](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1431) · `screwSeat` — CAM-screwSeat · fonte · `if($('operation-coolant'))$('operation-coolant').value=entry.coolant??'';$('operation-name').value=entry.name;$('tool-number').value=entry.toolNumber??'';if(result…` · I□ V□ F□ R□
- [ ] **OPR-306091E72C14** · F5 · P0 · L[1642](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1642) · `screwSeat` — CAM-screwSeat · fonte · `$('profile-fields').hidden=!active;$('profile-geometry').hidden=!active;$('common-area-fields').hidden=['drill','bore','thread','screwSeat','tap'].includes(operati…` · I□ V□ F□ R□
- [ ] **OPR-A7C1CA72938A** · F5 · P0 · L[1891](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1891) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&pickingArea&&typeof drillHoles!=='undefined')$('area-message').textContent='Clique na aresta de…` · I□ V□ F□ R□
- [ ] **OPR-451C3373D7EF** · F5 · P0 · L[2081](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2081) · `screwSeat` — CAM-screwSeat · fonte · `const drill=operation==='drill',milling=operation==='tap'¦¦operation==='bore'¦¦operation==='thread'¦¦operation==='screwSeat';` · I□ V□ F□ R□
- [ ] **OPR-D6CB07C5B7A4** · F5 · P0 · L[2096](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2096) · `screwSeat` — CAM-screwSeat · fonte · `for(const option of $('tool').options)option.hidden=option.disabled=vertical?option.value!=='flat':operation==='tap'?option.value!=='tap':option.value==='tap'?true…` · I□ V□ F□ R□
- [ ] **OPR-418573CA10F8** · F5 · P0 · L[2098](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2098) · `screwSeat` — CAM-screwSeat · fonte · `$('limit-bottom-title').textContent=operation==='tap'?'Z de inversão da ponta':operation==='screwSeat'?'Limite de segurança da ponta':drill&&!flatDrill?'Profundida…` · I□ V□ F□ R□
- [ ] **OPR-8A7CC6C5DB2C** · F5 · P0 · L[2138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2138) · `screwSeat` — CAM-screwSeat · fonte · `if(['bore','thread','screwSeat'].includes(operation))$('blankConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-9020CE7F58D4** · F5 · P0 · L[2158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2158) · `screwSeat` — CAM-screwSeat · fonte · `heights.hidden=operation==='tap'¦¦operation==='screwSeat'¦¦operation==='drill'&&drillKindForCycle($('drillCycle').value)!=='twist'¦¦details.hidden¦¦!drillHoles.som…` · I□ V□ F□ R□
- [ ] **OPR-930FF1668447** · F5 · P0 · L[2184](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2184) · `screwSeat` — CAM-screwSeat · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(operation)¦¦!(model.assemblyParts?hasAssemblySTEP():projectSource?.step))throw Error('Selecione somente fu…` · I□ V□ F□ R□
- [ ] **OPR-8196D62B0E0D** · F5 · P0 · L[2256](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2256) · `screwSeat` — CAM-screwSeat · fonte · `if(operation==='screwSeat'&&drillHoles.length)drawScrewSeats(readParameters(),Number($('top').value)¦¦0,line);` · I□ V□ F□ R□
- [ ] **OPR-1B1B4A51EADA** · F5 · P0 · L[2768](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2768) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&!simActive&&!simulationPanelOpen&&!pickingZero)drawDrillHoles(project,line);` · I□ V□ F□ R□
- [ ] **OPR-2A8FECEE1FEF** · F5 · P0 · L[3163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3163) · `screwSeat` — CAM-screwSeat · fonte · `else if(select&&pickingArea){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(zRegionPicking)pickZRegionAt(x,y);else if(['drill','bor…` · I□ V□ F□ R□
- [ ] **OPR-D19CC3E36CF3** · F5 · P0 · L[3179](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3179) · `screwSeat` — CAM-screwSeat · fonte · `if(operation!=='screwSeat')return;` · I□ V□ F□ R□
- [ ] **OPR-CB6D3D43B3EE** · F5 · P0 · L[3191](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3191) · `screwSeat` — CAM-screwSeat · fonte · `}else tool=toolLibrary.getDefaultForOperation('screwSeat',type);` · I□ V□ F□ R□
- [ ] **OPR-3F8DA75D115E** · F5 · P0 · L[3214](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3214) · `screwSeat` — CAM-screwSeat · fonte · `if(tool.tool==='vbit'&&!['vcarve','trace','chamfer','screwSeat'].includes(operation))throw Error('Use a fresa em V na Gravação em Linha.');` · I□ V□ F□ R□
- [ ] **OPR-35E979F8D835** · F5 · P0 · L[3226](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3226) · `screwSeat` — CAM-screwSeat · fonte · `if(operation==='screwSeat'&&tool.tool!==($('seatType').value==='countersink'?'vbit':'flat'))throw Error('Ferramenta incompatível com a operação.');` · I□ V□ F□ R□
- [ ] **OPR-F2EBA29777D4** · F5 · P0 · L[3227](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3227) · `screwSeat` — CAM-screwSeat · fonte · `if(['thread','bore','screwSeat'].includes(operation))$('blankConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-ADFB4471B4A3** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `screwSeat` — CAM-screwSeat · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-1FA8815FB088** · F5 · P0 · L[3385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3385) · `screwSeat` — CAM-screwSeat · fonte · `if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;` · I□ V□ F□ R□
- [ ] **OPR-536F681BCB4B** · F5 · P0 · L[5519](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5519) · `screwSeat` — CAM-screwSeat · fonte · `review.onclick=()=›{const reviewLeads=typeof leadUI!=='undefined'&&leadUI?.reviewMessage?.();if(reviewLeads){status(reviewLeads,'error');return;}const p=readParame…` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-02499A1F5267** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L163) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□
- [ ] **OPR-19D345970040** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L228) · `screwSeat` — CAM-screwSeat · fonte · `if(op==='chamfer'&&mode==='model-lines'¦¦mode==='cad-profile'¦¦mode==='cad-pocket'¦¦['drill','bore','thread','screwSeat','tap'].includes(op)¦¦op==='zContour'¦¦mode…` · I□ V□ F□ R□
- [ ] **OPR-A10B7EFBBF55** · F5 · P0 · L[481](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L481) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation))result.assemblyDrillParts=selected.map(({id,min,max})=›({id,min:min.slice(),max:max.slice()}));` · I□ V□ F□ R□

## [src/assembly/assembly-targets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js)

- [ ] **OPR-898066E094C0** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L96) · `screwSeat` — CAM-screwSeat · fonte · `if(layout&&!whole&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation())){` · I□ V□ F□ R□
- [ ] **OPR-99C0F628FC41** · F5 · P0 · L[127](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L127) · `screwSeat` — CAM-screwSeat · fonte · `const useBounds=doc.getElementById('areaMode')?.value==='stock'&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation());` · I□ V□ F□ R□

## [src/cam/2d/screw-seat.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/screw-seat.js)

- [ ] **OPR-485D98004546** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/screw-seat.js#L56) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation!=='screwSeat'¦¦(p.areaMode??'stock')!=='stock'¦¦p.rotaryAngle!==undefined¦¦` · I□ V□ F□ R□

## [src/cam/arc-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js)

- [ ] **OPR-C6501F12EE86** · F5 · P0 · L[106](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js#L106) · `screwSeat` — CAM-screwSeat · fonte · `if(result.p?.operation==='screwSeat'&&result.pathArcs?.[index]?.length===0)return [];` · I□ V□ F□ R□
- [ ] **OPR-F57EA5878BB7** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js#L107) · `screwSeat` — CAM-screwSeat · fonte · `if(['bore','thread','screwSeat'].includes(result.p?.operation))return validateHelixRow(result,index,origin,arcWork,arcRound);` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-474D7D0D41D3** · F5 · P0 · L[143](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L143) · `screwSeat` — CAM-screwSeat · fonte · `const generate=p.operation==='screwSeat'?generateScrewSeat:generateHoleMilling;` · I□ V□ F□ R□
- [ ] **OPR-AF0C9609CECB** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L177) · `screwSeat` — CAM-screwSeat · fonte · `if(p.tool==='vbit'&&!['vcarve','photo','trace','chamfer','screwSeat'].includes(p.operation))throw Error('Use a fresa em V na Gravação em Linha.');` · I□ V□ F□ R□
- [ ] **OPR-531C73B416DE** · F5 · P0 · L[201](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L201) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-530345175FA4** · F5 · P0 · L[207](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L207) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='screwSeat')validateScrewSeat(m,p,drillingContext(m,p));` · I□ V□ F□ R□
- [ ] **OPR-B2E09132B5DE** · F5 · P0 · L[275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L275) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation)&&requestedTop‹p.top-1e-9)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele…` · I□ V□ F□ R□
- [ ] **OPR-0D8E3DE1FFEC** · F5 · P0 · L[277](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L277) · `screwSeat` — CAM-screwSeat · fonte · `const top=oz+(['drill','bore','thread','screwSeat','tap'].includes(p.operation)¦¦isVerticalProfile(p)?Math.ceil((requestedTop-oz)*1000-1e-8):Math.floor((requestedT…` · I□ V□ F□ R□
- [ ] **OPR-D5BF9D1483D2** · F5 · P0 · L[400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L400) · `screwSeat` — CAM-screwSeat · fonte · `const nominal=result.pathFeeds?.[pathIndex]??result.p.feed,feeds=(result.p.operation==='contours2d'&&result.p.leads?.enabled¦¦['adaptive3d','adaptive2d','bore','th…` · I□ V□ F□ R□
- [ ] **OPR-D73CA71DE230** · F5 · P0 · L[402](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L402) · `screwSeat` — CAM-screwSeat · fonte · `if(['bore','thread','screwSeat'].includes(result.p.operation)&&Array.isArray(feeds))return ncCheckedFeed(feeds[pointIndex]);` · I□ V□ F□ R□
- [ ] **OPR-1F781587E893** · F5 · P0 · L[512](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L512) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat'¦¦needsDrillPilot(p)){` · I□ V□ F□ R□
- [ ] **OPR-14F923A7510E** · F5 · P0 · L[825](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L825) · `screwSeat` — CAM-screwSeat · fonte · `if(result.p.operation==='bore'¦¦result.p.operation==='thread'¦¦result.p.operation==='screwSeat'¦¦result.p.tool==='threadMill'¦¦result.holeMilling){` · I□ V□ F□ R□
- [ ] **OPR-7A14CDEC8418** · F5 · P0 · L[828](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L828) · `screwSeat` — CAM-screwSeat · fonte · `if(!['bore','thread','screwSeat'].includes(p.operation))throw Error('Percurso helicoidal alterado. Recalcule a operação.');` · I□ V□ F□ R□
- [ ] **OPR-E4A231C07FBC** · F5 · P0 · L[833](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L833) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='screwSeat'&&JSON.stringify(result.screwSeat)!==JSON.stringify(checked.screwSeat))throw Error('Percurso helicoidal alterado. Recalcule a operação.…` · I□ V□ F□ R□
