# Mapa operacoes · 2851 a 3135 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [tests/auto/simulation/material-presets-operation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs)

- [ ] **OPR-D9CBC9A9D483** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L103) · `adaptive3d` — CAM-adaptive3d · testes · `const tool=defaultLibraryTools()[0],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-02AB9A04F885** · F5 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L113) · `adaptive3d` — CAM-adaptive3d · testes · `assert.equal(proposal.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],tool.diameter*profile.stepPercent/100);` · I□ V□ F□ R□
- [ ] **OPR-7655F740A934** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L114) · `adaptive3d` — CAM-adaptive3d · testes · `assert.equal(proposal.changes.depth,['rough','adaptive3d','profile2d'].includes(operation)?tool.diameter*profile.depthPercent/100:undefined);` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs)

- [ ] **OPR-794F207809D8** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L4) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,feed:1800,plunge:300,rpm:15000,step:.1,depth:10,adaptiveLoad:1.6,adaptiveFineS…` · I□ V□ F□ R□
- [ ] **OPR-21061E335A8D** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L5) · `adaptive3d` — CAM-adaptive3d · testes · `const materials=['softwood','plywood','hardwood','aluminum'],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-A153C34B4D38** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L57) · `adaptive3d` — CAM-adaptive3d · testes · `close(result.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],p.diameter*.25,'25% radial mapping');` · I□ V□ F□ R□
- [ ] **OPR-817D5A71AC9E** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L58) · `adaptive3d` — CAM-adaptive3d · testes · `if(['rough','adaptive3d','profile2d'].includes(operation))close(result.changes.depth,p.diameter*1.5,'150% axial mapping');` · I□ V□ F□ R□
- [ ] **OPR-8E11FCC57AEC** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L83) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['rough','adaptive3d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/simulation/rest-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/rest-simulation.test.mjs)

- [ ] **OPR-313C1D43AB80** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/rest-simulation.test.mjs#L6) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',restMachining:true,tool:'flat',diameter:.4,flute:10,flutes:2,reach:20,resolution:.5,step:.25,feed:1200,plunge:300,rpm:15000,safe:5,…` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-80467D5A0B4B** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L59) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-5FC51CE15E72** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-11C06D632B80** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-AEE80AB28E05** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L112) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['profile2d','contours2d','trace','parallel','rough','adaptive3d'])` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-23374EBD00C6** · F5 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L124) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['face','rough','adaptive3d','contours2d'])assert.equal(defaultToolForOperation(presets,op).id,presets[0].id);` · I□ V□ F□ R□
- [ ] **OPR-FD3B2E292DF6** · F5 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L128) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['face','rough','adaptive3d','contours2d'])assert.deepEqual(defaultToolForOperation([renumberedDefault,numberedFlat],op),numberedFlat,'T1 takes pre…` · I□ V□ F□ R□
- [ ] **OPR-361A8D1F2174** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L317) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['profile2d','face','contours2d','adaptive3d'])assert.equal(defaultToolForOperation(next,op).toolNumber,1);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-5E26491BA496** · F5 · P0 · L[389](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L389) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['profile2d','trace','face','contours2d','adaptive3d','scallop']){operation=op;assert.equal(listed(),false);}` · I□ V□ F□ R□
- [ ] **OPR-157369EFF633** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `adaptive3d` — CAM-adaptive3d · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/tools/tool-reach.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs)

- [ ] **OPR-CDB5DEAA8D66** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs#L11) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:20,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:0,margin…` · I□ V□ F□ R□
- [ ] **OPR-EA1D97434EB4** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs#L52) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['rough','adaptive3d'])assert.throws(()=›generate(model,{...base,operation,depth:16}),/camada.*(?:Corte útil¦comprimento de corte)/);` · I□ V□ F□ R□

## [tests/auto/ui/geometry-feedback.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/geometry-feedback.test.mjs)

- [ ] **OPR-AA7C300F00B1** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/geometry-feedback.test.mjs#L15) · `adaptive3d` — CAM-adaptive3d · testes · `assert.ok(outsideRoughingArea(model,'wall','adaptive3d'));` · I□ V□ F□ R□

## [tests/auto/ui/lead-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/lead-picker.test.mjs)

- [ ] **OPR-CCE516B7D03C** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/lead-picker.test.mjs#L96) · `adaptive3d` — CAM-adaptive3d · testes · `ui.operation='adaptive3d';` · I□ V□ F□ R□

## [tests/auto/ui/operation-needs.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/operation-needs.test.mjs)

- [ ] **OPR-72A65DC92542** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/operation-needs.test.mjs#L24) · `adaptive3d` — CAM-adaptive3d · testes · `assert.deepEqual(operationNeeds({...p,operation:'adaptive3d',areaMode:'stock'},limits,null),[]);` · I□ V□ F□ R□

## [tests/auto/ui/path-display.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-display.test.mjs)

- [ ] **OPR-8E3C86B19393** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-display.test.mjs#L40) · `adaptive3d` — CAM-adaptive3d · testes · `const fixture=roundPocket(),p={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:333,plunge:333,rpm:12000,safe:10,depth:10,allowance…` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-1420F958D302** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L11) · `adaptive3d` — CAM-adaptive3d · testes · `const current={...tools[0],operation:'adaptive3d',libraryToolId:tools[0]?.id,depth:2,adaptiveLoad:.8,adaptiveFineStep:.5,adaptiveHelixDiameter:3,adaptiveRampAngle:…` · I□ V□ F□ R□
- [ ] **OPR-7A2FF59AB253** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L41) · `adaptive3d` — CAM-adaptive3d · testes · `const operationIds=['face','rough','adaptive3d','contours2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-E1F263E85C32** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L43) · `adaptive3d` — CAM-adaptive3d · testes · `const profile=(record,operation='adaptive3d')=›record.operations[operation];` · I□ V□ F□ R□
- [ ] **OPR-CE501D3A34BD** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L65) · `adaptive3d` — CAM-adaptive3d · testes · `const selected=h.choose();assert.equal(h.node('operation').children.length,6);assert.equal(h.node('operation').value,'adaptive3d');assert.equal(h.node('stepPercent…` · I□ V□ F□ R□
- [ ] **OPR-4A5303400CEB** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L68) · `adaptive3d` — CAM-adaptive3d · testes · `h.edit('rpm',17000);h.edit('feed',1600);h.edit('stepPercent',5);h.edit('depthPercent',90);h.edit('plunge',110);h.select('operation','adaptive3d');assert.equal(h.no…` · I□ V□ F□ R□
- [ ] **OPR-26EB3D36EDE8** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L81) · `adaptive3d` — CAM-adaptive3d · testes · `h.select('operation','parallel');for(const [key,value] of Object.entries({stepPercent:20,depthPercent:110,rpm:19000,feed:2100,plunge:210}))assert.equal(h.node(key)…` · I□ V□ F□ R□
- [ ] **OPR-12E81E5DF8B7** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L93) · `adaptive3d` — CAM-adaptive3d · testes · `const h=harness();h.current.operation='parallel';h.choose();h.node('new').click();h.edit('name','Primeiro no desbaste');h.select('operation','adaptive3d');for(cons…` · I□ V□ F□ R□
- [ ] **OPR-8C3BD06DE703** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L100) · `adaptive3d` — CAM-adaptive3d · testes · `const h=harness({mounted:true}),first=h.choose(),before=structuredClone(h.current);h.edit('feed','');h.select('operation','parallel');assert.equal(h.node('confirm'…` · I□ V□ F□ R□
- [ ] **OPR-DCBF80798B19** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L117) · `adaptive3d` — CAM-adaptive3d · testes · `const h=harness(),record=h.choose();h.edit('stepPercent',35);h.edit('depthPercent',125);h.edit('feed',1234);h.select('operation','parallel');h.edit('feed',1111);h.…` · I□ V□ F□ R□
- [ ] **OPR-CB2EEF0319C4** · F5 · P0 · L[134](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L134) · `adaptive3d` — CAM-adaptive3d · testes · `h.edit('feed',900);h.edit('rpm',16000);h.edit('plunge',100);h.select('operation','parallel');assert.equal(h.node('feed').value,'900');h.edit('feed',700);h.select('…` · I□ V□ F□ R□
- [ ] **OPR-19A220167B9E** · F5 · P0 · L[169](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L169) · `adaptive3d` — CAM-adaptive3d · testes · `h.select('operation','adaptive3d');h.edit('feedPerTooth','0.05');near(h.node('feed').value,record.rpm*.1);assert.equal(h.node('feedPerTooth').value,'0.05');` · I□ V□ F□ R□
- [ ] **OPR-ACF5753C3BBD** · F5 · P0 · L[175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L175) · `adaptive3d` — CAM-adaptive3d · testes · `h.select('operation','adaptive3d');assert.equal(h.node('feedPerTooth').value,'0.04');near(h.node('cuttingSpeed').value,Math.PI*4*18);` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-CD6D250D0161** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L7) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['adaptive3d','parallel']){` · I□ V□ F□ R□

## [tests/auto/ui/smoothing-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs)

- [ ] **OPR-92561FDED4D9** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L14) · `adaptive3d` — CAM-adaptive3d · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/browser/manual-rotary-screenshots.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-rotary-screenshots.cjs)

- [ ] **OPR-1D2A86C86871** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-rotary-screenshots.cjs#L41) · `adaptive3d` — CAM-adaptive3d · testes · `await page.locator('.ribbon [data-cam-help="adaptive3d"]').first().click();` · I□ V□ F□ R□

## [tests/browser/manual-screenshots.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs)

- [ ] **OPR-603F428DBC6F** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L76) · `adaptive3d` — CAM-adaptive3d · testes · `p={...p,operation:'adaptive3d',tool:'flat',diameter:4,step:1,depth:2,adaptiveLoad:.8,adaptiveFineStep:.5,` · I□ V□ F□ R□

## [tests/browser/operation-drafts.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-drafts.cjs)

- [ ] **OPR-5608E03F382C** · F5 · P0 · L[86](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-drafts.cjs#L86) · `adaptive3d` — CAM-adaptive3d · testes · `if(hasTouch)await launch('adaptive3d');else await click('.ribbon [data-cam-help="adaptive3d"]');` · I□ V□ F□ R□

## [tests/browser/operation-ui-benchmark-geometry.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-ui-benchmark-geometry.cjs)

- [ ] **OPR-6AC586241068** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-ui-benchmark-geometry.cjs#L43) · `adaptive3d` — CAM-adaptive3d · testes · `const rough=()=›open('adaptive3d','Desbaste 3D');` · I□ V□ F□ R□
- [ ] **OPR-3ED9328687F0** · F5 · P0 · L[159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-ui-benchmark-geometry.cjs#L159) · `adaptive3d` — CAM-adaptive3d · testes · `await click(scenario==='faces'?'[data-cam-help="adaptive3d"]':'[data-cam-help="zContour"]');` · I□ V□ F□ R□

## [tests/browser/pocket-order-3d-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/pocket-order-3d-browser.cjs)

- [ ] **OPR-3D89B36A8ABA** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/pocket-order-3d-browser.cjs#L110) · `adaptive3d` — CAM-adaptive3d · testes · `await page.locator('#workbench-operations button[data-cam-help="adaptive3d"]').click();` · I□ V□ F□ R□

## [tests/browser/rotary-guide-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs)

- [ ] **OPR-50511352385B** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L29) · `adaptive3d` — CAM-adaptive3d · testes · `const solid=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'];` · I□ V□ F□ R□

## [tests/browser/rotary-heights-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-heights-browser.cjs)

- [ ] **OPR-EB97865EB502** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-heights-browser.cjs#L33) · `adaptive3d` — CAM-adaptive3d · testes · `await open('indexed');await op('adaptive3d');await heights();` · I□ V□ F□ R□

## [tests/browser/rotary-indexed-stock-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-indexed-stock-browser.cjs)

- [ ] **OPR-7E40B3604954** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-indexed-stock-browser.cjs#L21) · `adaptive3d` — CAM-adaptive3d · testes · `for(const [k,id] of ['adaptive3d','parallel'].entries()){` · I□ V□ F□ R□

## [tests/browser/roughing-3d-leads-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/roughing-3d-leads-browser.cjs)

- [ ] **OPR-D297474D3825** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/roughing-3d-leads-browser.cjs#L15) · `adaptive3d` — CAM-adaptive3d · testes · `const parameters={...setup,...tool,operation:'adaptive3d',areaMode:'cavity',areaCavities,contourOrder:'cavity',depth:3,step:1,` · I□ V□ F□ R□

## [tests/browser/tool-files-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tool-files-browser.cjs)

- [ ] **OPR-90C7B7E87179** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tool-files-browser.cjs#L31) · `adaptive3d` — CAM-adaptive3d · testes · `{toolNumber:1,name:'3D Roughing',parameters:{...common,operation:'adaptive3d'}},` · I□ V□ F□ R□

## [tests/external/coletor-adaptive.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/coletor-adaptive.test.mjs)

- [ ] **OPR-A218D054F00F** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/coletor-adaptive.test.mjs#L17) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:10,allowance:.2,marginX:3,marginY:…` · I□ V□ F□ R□

## [tests/helpers/roughing-reference.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/roughing-reference.mjs)

- [ ] **OPR-D027987B4589** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/roughing-reference.mjs#L84) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter,step,allowance,shankDiameter:diameter,flute:20,reach:30,depth:2,` · I□ V□ F□ R□

## [tests/portable/verify-cavity-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-cavity-portable.mjs)

- [ ] **OPR-52AB722A4ACC** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-cavity-portable.mjs#L20) · `adaptive3d` — CAM-adaptive3d · testes · `const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];` · I□ V□ F□ R□

## [tests/portable/verify-contour-unlimited-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs)

- [ ] **OPR-7CA650D13FEC** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs#L74) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['adaptive3d','parallel','rough','face','contours2d',...Object.keys(axial)]){` · I□ V□ F□ R□

## [tests/portable/verify-multi-cavity-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs)

- [ ] **OPR-C9D1792195C0** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs#L24) · `adaptive3d` — CAM-adaptive3d · testes · `const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];` · I□ V□ F□ R□
- [ ] **OPR-78FB3EDFCC5E** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs#L38) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/portable/verify-optimized-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-optimized-portable.mjs)

- [ ] **OPR-35F00CA476F2** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-optimized-portable.mjs#L26) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,` · I□ V□ F□ R□
- [ ] **OPR-399B7FCE1003** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-optimized-portable.mjs#L68) · `adaptive3d` — CAM-adaptive3d · testes · `const fixtures=[{operation:'adaptive3d',paths:computed.paths.length,arcs:arcCount,localRetracts:computed.adaptive3d.links.localRetracts,segments:portablePlan.segme…` · I□ V□ F□ R□

## [tests/portable/verify-path-display-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-path-display-portable.mjs)

- [ ] **OPR-5DB9A2D7EBEA** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-path-display-portable.mjs#L11) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:2,flute:10,step:1,resolution:.5,feed:333,plunge:333,rpm:12000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,…` · I□ V□ F□ R□

## [tests/portable/verify-portable-capacity.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-portable-capacity.mjs)

- [ ] **OPR-E02E2088166C** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-portable-capacity.mjs#L26) · `adaptive3d` — CAM-adaptive3d · testes · `p={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:.2,marginX:3,marginY:3,top…` · I□ V□ F□ R□

## [src/ui/help.css](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.css)

- [ ] **OPR-DBB8CA17CE08** · F5 · P0 · L[3](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.css#L3) · `adaptive3d` — CAM-adaptive3d · estilo · `.cam-help-diagram[data-diagram="adaptive3d"] svg{max-height:220px}` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-78CB6BFE903C** · F5 · P0 · L[353](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L353) · `adaptive2d` — CAM-adaptive2d · fonte · `function readParameters(){const p={operation};if($('tool').value==='form')p.formProfile=structuredClone($('tool').formProfile);for(const id of ids)if((id!=='barrel…` · I□ V□ F□ R□
- [ ] **OPR-D5A3F6EB513C** · F5 · P0 · L[361](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L361) · `adaptive2d` — CAM-adaptive2d · fonte · `}if(operation==='face'){p.faceMultiPass=$('faceMultiPass').checked;if(!p.faceMultiPass&&(!Number.isInteger(p.faceExtraPasses)¦¦p.faceExtraPasses‹1¦¦p.faceExtraPass…` · I□ V□ F□ R□
- [ ] **OPR-F516F77253F1** · F5 · P0 · L[367](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L367) · `adaptive2d` — CAM-adaptive2d · fonte · `if(operation==='adaptive2d')readAdaptivePasses($,p,roughing2dDraft);` · I□ V□ F□ R□
- [ ] **OPR-37C4F08AD8FC** · F5 · P0 · L[543](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L543) · `adaptive2d` — CAM-adaptive2d · fonte · `const pocket=operation==='contours2d'¦¦operation==='adaptive2d',adaptive2d=operation==='adaptive2d';` · I□ V□ F□ R□
- [ ] **OPR-F92FD4D79CB4** · F5 · P0 · L[701](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L701) · `adaptive2d` — CAM-adaptive2d · fonte · `if(!['contours2d','adaptive2d'].includes(operation))return;` · I□ V□ F□ R□
- [ ] **OPR-9941FBD73000** · F5 · P0 · L[702](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L702) · `adaptive2d` — CAM-adaptive2d · fonte · `const mode=$('roughing2dStrategy').value,next=mode==='contour'?'contours2d':'adaptive2d';` · I□ V□ F□ R□
- [ ] **OPR-C0D801949988** · F5 · P0 · L[714](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L714) · `adaptive2d` — CAM-adaptive2d · fonte · `$('step').value=roughing2dDraft[next]??(next==='adaptive2d'&&diameter›0?String(diameter/4):$('step').value);` · I□ V□ F□ R□
- [ ] **OPR-CF30590A3DAA** · F5 · P0 · L[719](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L719) · `adaptive2d` — CAM-adaptive2d · fonte · `const adaptive=operation==='adaptive2d';` · I□ V□ F□ R□
- [ ] **OPR-72AD463A9E01** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `adaptive2d` — CAM-adaptive2d · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-9B6086928FC2** · F5 · P0 · L[760](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L760) · `adaptive2d` — CAM-adaptive2d · fonte · `operation==='adaptive2d'&&['trochoidal','auto'].includes($('roughing2dStrategy').value)` · I□ V□ F□ R□
- [ ] **OPR-7A6CAD668719** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `adaptive2d` — CAM-adaptive2d · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-48BA032B9E5C** · F5 · P0 · L[1179](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1179) · `adaptive2d` — CAM-adaptive2d · fonte · `if(editingId===null&&draftPending&&(op!=='parallel'¦¦surface===(typeof cylTrace!=='undefined'&&cylTrace?.surface.operation()¦¦false))&&(op===operation¦¦op==='conto…` · I□ V□ F□ R□
- [ ] **OPR-131C2850A6AB** · F5 · P0 · L[1236](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1236) · `adaptive2d` — CAM-adaptive2d · fonte · `if(op==='adaptive2d'){roughing2dDraft={};$('roughing2dStrategy').value='engagement';$('adaptive2dMotion').value='hybrid';$('adaptive2dHelixDiameter').value='';$('a…` · I□ V□ F□ R□
- [ ] **OPR-CA74FCD6B2FD** · F5 · P0 · L[1370](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1370) · `adaptive2d` — CAM-adaptive2d · fonte · `roughing2dDraft={legacy:p.operation==='adaptive2d'&&!p.adaptive2dStrategy,circular:p.adaptive2dCircular};` · I□ V□ F□ R□
- [ ] **OPR-E7757E0E33D5** · F5 · P0 · L[1371](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1371) · `adaptive2d` — CAM-adaptive2d · fonte · `$('roughing2dStrategy').value=p.operation==='adaptive2d'?p.adaptive2dStrategy??'engagement':'contour';` · I□ V□ F□ R□
- [ ] **OPR-84AB6B955B46** · F5 · P0 · L[1377](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1377) · `adaptive2d` — CAM-adaptive2d · fonte · `$('optimizeAdaptiveLinks').checked=p.operation==='adaptive2d'&&p.optimizeAdaptiveLinks===true;` · I□ V□ F□ R□
- [ ] **OPR-CCCCE08978B1** · F5 · P0 · L[1492](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1492) · `adaptive2d` — CAM-adaptive2d · fonte · `if(operation==='adaptive2d'&&hasAssemblySTEP())view.profile={loops:[],boundarySegments:assemblyCAD(assembly,model).boundary(ids)};` · I□ V□ F□ R□
- [ ] **OPR-CFF463B4A6CB** · F5 · P0 · L[1511](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1511) · `adaptive2d` — CAM-adaptive2d · fonte · `if(operation==='adaptive2d'&&$('areaMode').value==='silhouette'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)){` · I□ V□ F□ R□
- [ ] **OPR-3E21FC2388A4** · F5 · P0 · L[1515](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1515) · `adaptive2d` — CAM-adaptive2d · fonte · `if(['profile2d','chamfer'].includes(operation)&&(!['stock','silhouette'].includes($('areaMode').value)¦¦$('profileOffsetEnabled')?.checked)¦¦['contours2d','adaptiv…` · I□ V□ F□ R□
- [ ] **OPR-D3890A0A2435** · F5 · P0 · L[1533](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1533) · `adaptive2d` — CAM-adaptive2d · fonte · `if(['contours2d','adaptive2d'].includes(operation))return 'cad-pocket';` · I□ V□ F□ R□
- [ ] **OPR-9A568890F6DC** · F5 · P0 · L[1628](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1628) · `adaptive2d` — CAM-adaptive2d · fonte · `const roughing=operation==='contours2d',pocket=roughing¦¦operation==='adaptive2d',vectorPocket=pocket&&!!model.dxf,multiple=roughing&&!!$('contourMultiLayer')?.che…` · I□ V□ F□ R□
- [ ] **OPR-D29D2AF67519** · F5 · P0 · L[1811](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1811) · `adaptive2d` — CAM-adaptive2d · fonte · `const xyLabel=['adaptive2d','adaptive3d'].includes(operation)?' mm (XY)':' mm em XY. A fresa fica dentro do contorno rosa.';` · I□ V□ F□ R□
- [ ] **OPR-5331A8519CAC** · F5 · P0 · L[1813](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1813) · `adaptive2d` — CAM-adaptive2d · fonte · `summary.textContent=summary.hidden?'':typeof assembly!=='undefined'&&assembly&&operation!=='face'&&(mode==='stock'¦¦mode==='silhouette'&&$('silhouetteSide').value!…` · I□ V□ F□ R□
- [ ] **OPR-EE242CFD4CC0** · F5 · P0 · L[1848](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1848) · `adaptive2d` — CAM-adaptive2d · fonte · `if(mode==='silhouette'&&operation==='adaptive2d'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)){` · I□ V□ F□ R□
- [ ] **OPR-7CC31797B08B** · F5 · P0 · L[1852](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1852) · `adaptive2d` — CAM-adaptive2d · fonte · `if(['contours2d','adaptive2d'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-9B4809EEAA6D** · F5 · P0 · L[1855](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1855) · `adaptive2d` — CAM-adaptive2d · fonte · `const cad=operation==='adaptive2d'?floors.slice(0,1):floors;` · I□ V□ F□ R□
- [ ] **OPR-7E0D16BB7949** · F5 · P0 · L[1951](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1951) · `adaptive2d` — CAM-adaptive2d · fonte · `$('areaMode').addEventListener('change',()=›{pickingArea=false;cadFaceLoops=[];if(operation==='profile2d')profileTabPoints=[];invalidate();const mode=$('areaMode')…` · I□ V□ F□ R□
- [ ] **OPR-D0E678B9CC3E** · F5 · P0 · L[1954](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1954) · `adaptive2d` — CAM-adaptive2d · fonte · `const cadCavity=operation==='adaptive2d'&&!!(model.assemblyParts?hasAssemblySTEP():projectSource?.step),mode=cadCavity?'cad-pocket':'cavity';` · I□ V□ F□ R□
- [ ] **OPR-D94A8F28D95B** · F5 · P0 · L[2320](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2320) · `adaptive2d` — CAM-adaptive2d · fonte · `if(['adaptive2d','contours2d'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-D2741BECA94E** · F5 · P0 · L[2450](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2450) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p.operation!=='adaptive2d'¦¦view.dxf)return undefined;` · I□ V□ F□ R□
- [ ] **OPR-A7BA31B30558** · F5 · P0 · L[2483](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2483) · `adaptive2d` — CAM-adaptive2d · fonte · `if(Math.abs(Math.cos(pitch))›1e-6¦¦pitch‹0&&['contours2d','adaptive2d'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-2FE79DCA6A86** · F5 · P0 · L[2761](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2761) · `adaptive2d` — CAM-adaptive2d · fonte · `if((['vcarve','trace','profile2d','chamfer'].includes(operation)¦¦['contours2d','adaptive2d'].includes(operation)&&['silhouette','dxf-profile'].includes($('areaMod…` · I□ V□ F□ R□
- [ ] **OPR-E0C687A1E8F7** · F5 · P0 · L[2762](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2762) · `adaptive2d` — CAM-adaptive2d · fonte · `if(!reachDisplay&&!simActive&&!simulationPanelOpen&&!pickingZero&&['contours2d','adaptive2d'].includes(operation)&&` · I□ V□ F□ R□
- [ ] **OPR-29FF9854FCED** · F5 · P0 · L[3234](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3234) · `adaptive2d` — CAM-adaptive2d · fonte · `if(['face','contours2d','adaptive3d','adaptive2d','profile2d'].includes(operation)&&tool.tool!=='flat'&&!isSpecialMill(tool)&&!(operation==='profile2d'&&['dovetail…` · I□ V□ F□ R□
- [ ] **OPR-39614F0D3C67** · F5 · P0 · L[3280](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3280) · `adaptive2d` — CAM-adaptive2d · fonte · `const adaptive=operation==='adaptive2d'&&typeof roughing2dDraft!=='undefined'&&!roughing2dDraft.legacy;` · I□ V□ F□ R□
- [ ] **OPR-8DA890A9029A** · F5 · P0 · L[3308](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3308) · `adaptive2d` — CAM-adaptive2d · fonte · `if(operation==='contours2d'¦¦operation==='adaptive2d'){` · I□ V□ F□ R□
- [ ] **OPR-7D4F52BF12EC** · F5 · P0 · L[3386](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3386) · `adaptive2d` — CAM-adaptive2d · fonte · `if(!['vcarve','profile2d','contours2d','adaptive2d'].includes(op))return false;` · I□ V□ F□ R□
- [ ] **OPR-4337F4091664** · F5 · P0 · L[3571](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3571) · `adaptive2d` — CAM-adaptive2d · fonte · `onExternalNC:()=›loadRotary().then(kit=›kit.openExternalNC(kit,{bindTouchGestures,anchoredView,lang:getLanguage(),machine:selectedMachine,tools:readToolLibrary(app…` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-E0999309EDDE** · F5 · P0 · L[180](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L180) · `adaptive2d` — CAM-adaptive2d · fonte · `if(!['contours2d','adaptive2d'].includes(op))fail('unsupportedArea');` · I□ V□ F□ R□
- [ ] **OPR-C925D54B4896** · F5 · P0 · L[185](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L185) · `adaptive2d` — CAM-adaptive2d · fonte · `if(op==='adaptive2d'){` · I□ V□ F□ R□
- [ ] **OPR-370D14663292** · F5 · P0 · L[233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L233) · `adaptive2d` — CAM-adaptive2d · fonte · `if(['contours2d','adaptive2d'].includes(op)&&mode==='silhouette'&&p.silhouetteSide==='outside'){` · I□ V□ F□ R□
- [ ] **OPR-DA18378A30F7** · F5 · P0 · L[451](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L451) · `adaptive2d` — CAM-adaptive2d · fonte · `}else if(p.operation==='adaptive2d'&&!['cad-pocket','cavity'].includes(scoped.areaMode)){` · I□ V□ F□ R□

## [src/cam/2d/open-ends.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/open-ends.js)

- [ ] **OPR-55E6CD6BB54C** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/open-ends.js#L120) · `adaptive2d` — CAM-adaptive2d · fonte · `const diameter=p.operation==='adaptive2d'?p.adaptive2dHelixDiameter:p.adaptiveHelixDiameter;` · I□ V□ F□ R□

## [src/cam/adaptive/adaptive-3d-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-3d-motion.js)

- [ ] **OPR-A513F910D6D2** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-3d-motion.js#L16) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p.operation!=='adaptive2d'¦¦!['engagement','trochoidal','auto'].includes(p.adaptive2dStrategy)¦¦` · I□ V□ F□ R□

## [src/cam/adaptive/adaptive-wall-finish.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-wall-finish.js)

- [ ] **OPR-751E7B5D4E2D** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-wall-finish.js#L21) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p.operation!=='adaptive2d'¦¦!p.adaptive2dStrategy)throw Error(unsupported);` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-CB35C0D926A3** · F5 · P0 · L[174](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L174) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p.operation==='adaptive2d'&&(p.tool!=='flat'¦¦p.depth‹.001¦¦p.depth›p.flute¦¦p.shankDiameter›p.diameter))throw Error('Adaptativo 2D experimental exige fresa ret…` · I□ V□ F□ R□
- [ ] **OPR-F9945A57F495** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L217) · `adaptive2d` — CAM-adaptive2d · fonte · `}if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode===…` · I□ V□ F□ R□
- [ ] **OPR-1C931F1715F6** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L223) · `adaptive2d` — CAM-adaptive2d · fonte · `}if(p.safe‹=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','fac…` · I□ V□ F□ R□
- [ ] **OPR-28D57449977E** · F5 · P0 · L[400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L400) · `adaptive2d` — CAM-adaptive2d · fonte · `const nominal=result.pathFeeds?.[pathIndex]??result.p.feed,feeds=(result.p.operation==='contours2d'&&result.p.leads?.enabled¦¦['adaptive3d','adaptive2d','bore','th…` · I□ V□ F□ R□
- [ ] **OPR-CD177511D619** · F5 · P0 · L[403](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L403) · `adaptive2d` — CAM-adaptive2d · fonte · `if(Array.isArray(feeds))for(let i=pointIndex;i‹=endIndex;i++){const value=feeds[i];if(Number.isFinite(value)&&value›0&&(result.p.operation==='adaptive2d'¦¦value‹=n…` · I□ V□ F□ R□
- [ ] **OPR-5595F6661305** · F5 · P0 · L[414](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L414) · `adaptive2d` — CAM-adaptive2d · fonte · `const planar=p.operation==='adaptive2d'&&['engagement','trochoidal','auto'].includes(p.adaptive2dStrategy)&&` · I□ V□ F□ R□
- [ ] **OPR-831E7386FDE2** · F5 · P0 · L[537](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L537) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p.operation==='adaptive2d'){` · I□ V□ F□ R□
- [ ] **OPR-0FABE5A888DE** · F5 · P0 · L[538](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L538) · `adaptive2d` — CAM-adaptive2d · fonte · `yield comment('adaptive2d');` · I□ V□ F□ R□
- [ ] **OPR-0CC6D1D968F5** · F5 · P0 · L[1466](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1466) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p?.operation==='adaptive2d')jobContext={...jobContext,adaptiveAssembly:true};` · I□ V□ F□ R□
- [ ] **OPR-AC23503432E1** · F5 · P0 · L[1517](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1517) · `adaptive2d` — CAM-adaptive2d · fonte · `const area=outsideSelection?.area??(zContour¦¦scallop¦¦chamfer¦¦drilling¦¦['vcarve','photo','trace'].includes(p.operation)¦¦faceTolerance¦¦profile¦¦p.operation==='…` · I□ V□ F□ R□
- [ ] **OPR-55CE5D35900A** · F5 · P0 · L[1531](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1531) · `adaptive2d` — CAM-adaptive2d · fonte · `let result=chamfer?generateChamfer(model,p,chamferContext,chamferEdges(model,p,chamferContext)):scallop?generateScallop(model,p,{origin:resolveOrigin(model.size,p)…` · I□ V□ F□ R□
- [ ] **OPR-AA0B88D8A24A** · F5 · P0 · L[1540](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1540) · `adaptive2d` — CAM-adaptive2d · fonte · `if(!zContour&&!scallop&&!chamfer&&!drilling&&!adaptive&&!profile&&!['vcarve','photo','trace','adaptive2d'].includes(p.operation)){compactLinearPaths(result);if(p.s…` · I□ V□ F□ R□
- [ ] **OPR-FCB679D53B8E** · F5 · P0 · L[1549](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1549) · `adaptive2d` — CAM-adaptive2d · fonte · `if(fixtureObstacles&&!isVerticalProfile(p)&&!p.leads&&!chamfer&&p.tool!=='barrel'&&p.tool!=='roundover'&&p.tool!=='form'&&p.tool!=='face-mill'&&p.areaMode!=='model…` · I□ V□ F□ R□
- [ ] **OPR-A9227FE1F4FE** · F5 · P0 · L[1621](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1621) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p.operation==='adaptive2d'&&!p.adaptive2dStrategy&&p.optimizeAdaptiveLinks===true&&machine!==undefined){` · I□ V□ F□ R□

## [src/cam/leads/lead-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js)

- [ ] **OPR-ED75ABDA7E84** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js#L8) · `adaptive2d` — CAM-adaptive2d · fonte · `const adaptive=p.operation==='adaptive2d'&&['engagement','trochoidal','auto'].includes(p.adaptive2dStrategy)&&p.tool==='flat';` · I□ V□ F□ R□
- [ ] **OPR-9DC8A912FDCA** · F5 · P0 · L[144](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js#L144) · `adaptive2d` — CAM-adaptive2d · fonte · `...(p.operation==='adaptive2d'?[p.adaptive2dStrategy,p.adaptive2dMotion,p.adaptive2dHelixDiameter,p.adaptive2dRampAngle,` · I□ V□ F□ R□

## [src/cam/leads/options.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js)

- [ ] **OPR-BEA397AEB733** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L17) · `adaptive2d` — CAM-adaptive2d · fonte · `const pocket=p.operation==='contours2d'¦¦p.operation==='adaptive2d',mode=p.areaMode??(finishing¦¦pocket¦¦p.operation==='adaptive3d'?'stock':'silhouette');` · I□ V□ F□ R□
- [ ] **OPR-0D149A5E9B51** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L81) · `adaptive2d` — CAM-adaptive2d · fonte · `if(operation!==undefined&&!isFinishingLeadOperation(operation)&&!['contours2d','adaptive3d','adaptive2d'].includes(operation))throw Error(leadErrors.unsupported);` · I□ V□ F□ R□
- [ ] **OPR-3687EC891FA3** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L107) · `adaptive2d` — CAM-adaptive2d · fonte · `const adaptive=operation==='adaptive2d';` · I□ V□ F□ R□

## [src/cam/rotary/rotary-avoidance.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-avoidance.js)

- [ ] **OPR-9F7D6876EBD6** · F5 · P0 · L[132](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-avoidance.js#L132) · `adaptive2d` — CAM-adaptive2d · fonte · `if(p.operation==='adaptive2d')return null;` · I□ V□ F□ R□

## [src/desktop/mcp-app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js)

- [ ] **OPR-6636B5799CC2** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L83) · `adaptive2d` — CAM-adaptive2d · fonte · `if(strategy==='adaptive2d')Object.assign(p,{adaptive2dStrategy:'auto',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:t.diameter*.5,` · I□ V□ F□ R□

## [src/desktop/mcp-schema.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js)

- [ ] **OPR-EE91C6543C8A** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L24) · `adaptive2d` — CAM-adaptive2d · fonte · `export const liveStrategies=[...MCP_STRATEGIES,'adaptive2d','drill'];` · I□ V□ F□ R□

## [src/geometry/vector-pockets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/geometry/vector-pockets.js)

- [ ] **OPR-4DD5AE3D689E** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/geometry/vector-pockets.js#L93) · `adaptive2d` — CAM-adaptive2d · fonte · `if(!['adaptive2d','contours2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'¦¦!Array.isArray(ids)¦¦` · I□ V□ F□ R□
- [ ] **OPR-C2B3BB45FFEE** · F5 · P0 · L[135](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/geometry/vector-pockets.js#L135) · `adaptive2d` — CAM-adaptive2d · fonte · `if(next.length)validatePocketGroups({operation:'adaptive2d',areaMode:'dxf-profile',...result},model);` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-A72B92D1590D** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `adaptive2d` — CAM-adaptive2d · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/projects/project-regions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js)

- [ ] **OPR-A8A275B26163** · F5 · P0 · L[225](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L225) · `adaptive2d` — CAM-adaptive2d · fonte · `(isFinishingLeadOperation(copy.operation)¦¦copy.operation==='adaptive2d')&&markLeadReview();` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-C8DEC99BC65A** · F5 · P0 · L[149](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L149) · `adaptive2d` — CAM-adaptive2d · fonte · `if(has(item=›usesLeads(item)&&projectInputs(item).operation==='adaptive2d'))return projectAdaptiveLeadVersion;` · I□ V□ F□ R□
- [ ] **OPR-BD7D034C9249** · F5 · P0 · L[289](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L289) · `adaptive2d` — CAM-adaptive2d · fonte · `const projectPocketOperations=new Set(['contours2d','adaptive2d']);` · I□ V□ F□ R□
- [ ] **OPR-B20079AE35F5** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `adaptive2d` — CAM-adaptive2d · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-1C05EFEB649D** · F5 · P0 · L[558](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L558) · `adaptive2d` — CAM-adaptive2d · fonte · `out.operation==='adaptive2d'?input.adaptive2dStrategy!==undefined&&!input.rotaryFinish:` · I□ V□ F□ R□
- [ ] **OPR-23C5FC21A315** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L635) · `adaptive2d` — CAM-adaptive2d · fonte · `if(Object.hasOwn(input,'optimizeAdaptiveLinks')&&out.operation==='adaptive2d')out.optimizeAdaptiveLinks=projectBool(input.optimizeAdaptiveLinks,'Otimizar ligações'…` · I□ V□ F□ R□
- [ ] **OPR-85868EB0FEFB** · F5 · P0 · L[642](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L642) · `adaptive2d` — CAM-adaptive2d · fonte · `if(out.adaptive2dCircular&&out.operation!=='adaptive2d')throw Error('Passadas circulares estão disponíveis no Adaptativo 2D.');` · I□ V□ F□ R□

## [src/ui/geometry-feedback.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js)

- [ ] **OPR-D491ECA7774B** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L52) · `adaptive2d` — CAM-adaptive2d · fonte · `if(['contours2d','adaptive2d'].includes(operation)){` · I□ V□ F□ R□

## [src/ui/lead-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js)

- [ ] **OPR-2A3EFEEA8D5E** · F5 · P0 · L[180](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L180) · `adaptive2d` — CAM-adaptive2d · fonte · `const multiple=({operation,cavityCount,finishing}=context())=›finishing¦¦operation==='adaptive2d'¦¦operation==='contours2d'¦¦operation==='adaptive3d'&&cavityCount›…` · I□ V□ F□ R□
- [ ] **OPR-3E31E458BD5F** · F5 · P0 · L[181](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L181) · `adaptive2d` — CAM-adaptive2d · fonte · `const freeXY=({operation,finishing}=context())=›finishing¦¦['contours2d','adaptive3d','adaptive2d'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-969B36A78377** · F5 · P0 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L186) · `adaptive2d` — CAM-adaptive2d · fonte · `return get('enabled').checked&&(context().finishing¦¦context().operation==='adaptive2d')&&roles.some(role=›refs[role].some(ref=›ref.id==='review'))?reviewHint:'';` · I□ V□ F□ R□
- [ ] **OPR-F3EC69A18C3C** · F5 · P0 · L[193](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L193) · `adaptive2d` — CAM-adaptive2d · fonte · `const adaptive=state.operation==='adaptive2d',spatial=state.operation==='adaptive3d';` · I□ V□ F□ R□
- [ ] **OPR-A8EB7958B755** · F5 · P0 · L[222](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L222) · `adaptive2d` — CAM-adaptive2d · fonte · `field(role,'mode').value='auto';field(role,'kind').value=finishing¦¦['adaptive3d','adaptive2d'].includes(operation)?'point':endpoints?'vertex':'edge';` · I□ V□ F□ R□
- [ ] **OPR-85E861B99DEE** · F5 · P0 · L[253](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L253) · `adaptive2d` — CAM-adaptive2d · fonte · `const xy=context().operation==='adaptive2d'&&Number.isFinite(x)&&Number.isFinite(y)?originPointLabel([x,y]):null;` · I□ V□ F□ R□
- [ ] **OPR-6C55CA1CB445** · F5 · P0 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L272) · `adaptive2d` — CAM-adaptive2d · fonte · `const adaptive=operation==='adaptive2d',spatial=operation==='adaptive3d',pointOnly=spatial¦¦finishing;` · I□ V□ F□ R□
- [ ] **OPR-587FE5D5FDD5** · F5 · P0 · L[499](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L499) · `adaptive2d` — CAM-adaptive2d · fonte · `const adaptive=operation==='adaptive2d';` · I□ V□ F□ R□

## [src/ui/region-picker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js)

- [ ] **OPR-9723B1742B8B** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L8) · `adaptive2d` — CAM-adaptive2d · fonte · `if(vector¦¦!['adaptive3d','zContour','scallop','parallel','profile2d','chamfer','contours2d','adaptive2d'].includes(op))return [];` · I□ V□ F□ R□

## [tests/auto/2d/contour-transfer-proof.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/contour-transfer-proof.test.mjs)

- [ ] **OPR-FF323EE2D1D8** · F5 · P0 · L[111](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/contour-transfer-proof.test.mjs#L111) · `adaptive2d` — CAM-adaptive2d · testes · `for(const change of [{operation:'adaptive2d'},{tool:'ball'},{leads:{enabled:true,entry:{mode:'required'}}}])` · I□ V□ F□ R□

## [tests/auto/2d/form-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs)

- [ ] **OPR-8BB2CBF647C9** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs#L110) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['face','contours2d','adaptive2d','adaptive3d','scallop','vcarve'])` · I□ V□ F□ R□

## [tests/auto/2d/lead-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lead-motion.test.mjs)

- [ ] **OPR-8B7B2DBE4A95** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lead-motion.test.mjs#L51) · `adaptive2d` — CAM-adaptive2d · testes · `for(const change of [{operation:'parallel'},{operation:'adaptive2d'},{rotaryAngle:0},{assemblyIds:['one']},{cylinderTrace:{}}])` · I□ V□ F□ R□

## [tests/auto/2d/pocket-lead-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/pocket-lead-project.test.mjs)

- [ ] **OPR-33EDE5E8874D** · F5 · P0 · L[139](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/pocket-lead-project.test.mjs#L139) · `adaptive2d` — CAM-adaptive2d · testes · `assert.throws(()=›validateOperationParameters({...p,operation:'adaptive2d'},12),{message:leadErrors.unsupported});` · I□ V□ F□ R□

## [tests/auto/2d/profile-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs)

- [ ] **OPR-4DDC559BC6CC** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L27) · `adaptive2d` — CAM-adaptive2d · testes · `const strategies=['parallel','rough','face','contours2d','adaptive2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-24868B8D139B** · F5 · P0 · L[207](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L207) · `adaptive2d` — CAM-adaptive2d · testes · `assert.equal(c.facePickerMode(),op==='profile2d'?'cad-profile':['contours2d','adaptive2d'].includes(op)?'cad-pocket':'faces',op);` · I□ V□ F□ R□
- [ ] **OPR-4FE554D4E193** · F5 · P0 · L[212](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L212) · `adaptive2d` — CAM-adaptive2d · testes · `for(const [operation,step,mode] of [['profile2d',true,'cad-profile'],['contours2d',true,'cad-pocket'],['adaptive2d',true,'cad-pocket'],['adaptive3d',true,'faces'],…` · I□ V□ F□ R□
- [ ] **OPR-DF81FC7E5D46** · F5 · P0 · L[226](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L226) · `adaptive2d` — CAM-adaptive2d · testes · `c.applyParameterInputs({...base,operation:'adaptive2d',areaMode:'dxf-profile',dxfProfileIds:['closed-circle'],contourDepthMode:'fixed',contourDepth:2.5});` · I□ V□ F□ R□
- [ ] **OPR-D55A535918DB** · F5 · P0 · L[237](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L237) · `adaptive2d` — CAM-adaptive2d · testes · `c.applyParameterInputs({...base,operation:'adaptive2d',areaMode:'silhouette',silhouetteSide:'outside'});` · I□ V□ F□ R□
- [ ] **OPR-EC584B7C7C11** · F5 · P0 · L[436](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L436) · `adaptive2d` — CAM-adaptive2d · testes · `c.operation='adaptive2d';` · I□ V□ F□ R□
- [ ] **OPR-8C258B976E68** · F5 · P0 · L[480](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L480) · `adaptive2d` — CAM-adaptive2d · testes · `c.applyParameterInputs({...base,operation:'adaptive2d',areaMode:'cad-pocket'});` · I□ V□ F□ R□
- [ ] **OPR-693EB9468F3F** · F5 · P0 · L[495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L495) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['contours2d','adaptive2d']){` · I□ V□ F□ R□
- [ ] **OPR-B01DDBD5EB3C** · F5 · P0 · L[526](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L526) · `adaptive2d` — CAM-adaptive2d · testes · `c.applyNewOperationTool('adaptive2d');` · I□ V□ F□ R□

## [tests/auto/2d/special-mill-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs)

- [ ] **OPR-ADC4CEE68C2A** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs#L80) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['adaptive2d','drill','photo','scallop','zContour','vcarve']){` · I□ V□ F□ R□

## [tests/auto/3d/barrel-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs)

- [ ] **OPR-8EEC5A88B276** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L100) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['rough','contours2d','profile2d','face','trace','scallop','adaptive3d','adaptive2d'])` · I□ V□ F□ R□

## [tests/auto/3d/cavity-ui-state.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-ui-state.test.mjs)

- [ ] **OPR-2EA9DA746E12** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-ui-state.test.mjs#L67) · `adaptive2d` — CAM-adaptive2d · testes · `adaptive.context.operation='adaptive2d';` · I□ V□ F□ R□

## [tests/auto/3d/parallel-angle-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs)

- [ ] **OPR-4572C6D5D439** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L73) · `adaptive2d` — CAM-adaptive2d · testes · `const {c}=harness(['adaptive2d']);` · I□ V□ F□ R□
- [ ] **OPR-4118223592ED** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L74) · `adaptive2d` — CAM-adaptive2d · testes · `c.operation='adaptive2d';` · I□ V□ F□ R□
- [ ] **OPR-886C8A1BE14F** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L80) · `adaptive2d` — CAM-adaptive2d · testes · `c.applyParameterInputs({...defaults,operation:'adaptive2d',optimizeAdaptiveLinks:true});` · I□ V□ F□ R□
- [ ] **OPR-C0E505E3A733** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L82) · `adaptive2d` — CAM-adaptive2d · testes · `c.applyParameterInputs({...defaults,operation:'adaptive2d'});` · I□ V□ F□ R□

## [tests/auto/3d/roughing-2d-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-2d-ui.test.mjs)

- [ ] **OPR-EC4A951836E9** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-2d-ui.test.mjs#L24) · `adaptive2d` — CAM-adaptive2d · testes · `assert.match(html,/‹button data-op="adaptive2d" hidden›/);` · I□ V□ F□ R□
- [ ] **OPR-8F873F17306B** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-2d-ui.test.mjs#L33) · `adaptive2d` — CAM-adaptive2d · testes · `const buttons=['adaptive2d','contours2d','parallel'].map(op=›Object.assign($(op),{dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-EE87E1984E66** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-2d-ui.test.mjs#L65) · `adaptive2d` — CAM-adaptive2d · testes · `assert.equal(first.operation,'adaptive2d');assert.equal(first.adaptive2dMotion,'hybrid');` · I□ V□ F□ R□
- [ ] **OPR-E54027B5F534** · F5 · P0 · L[127](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-2d-ui.test.mjs#L127) · `adaptive2d` — CAM-adaptive2d · testes · `editor.applyParameterInputs({...base,operation:'adaptive2d',optimizeAdaptiveLinks:true,adaptive2dCircular:true});` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-2d-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-2d-integration.test.mjs)

- [ ] **OPR-82037EA95BFE** · F5 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-2d-integration.test.mjs#L128) · `adaptive2d` — CAM-adaptive2d · testes · `assert.equal(opened.operations[0].parameters.operation,'adaptive2d');` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive15-cases.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive15-cases.test.mjs)

- [ ] **OPR-2504E14679B9** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive15-cases.test.mjs#L17) · `adaptive2d` — CAM-adaptive2d · testes · `['adaptive2d','engagement','hybrid',false]);` · I□ V□ F□ R□

## [tests/auto/adaptive/pocket-selection43.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-selection43.test.mjs)

- [ ] **OPR-CA28430C21BF** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-selection43.test.mjs#L22) · `adaptive2d` — CAM-adaptive2d · testes · `const area={operation:'adaptive2d',areaMode:'dxf-profile',dxfProfileIds:[pocket.id]};` · I□ V□ F□ R□
- [ ] **OPR-B8E2B2A59E45** · F5 · P0 · L[166](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-selection43.test.mjs#L166) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['contours2d','adaptive2d']){` · I□ V□ F□ R□
- [ ] **OPR-8DDE4EFCAE69** · F5 · P0 · L[174](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-selection43.test.mjs#L174) · `adaptive2d` — CAM-adaptive2d · testes · `for(const strategy of ['contours2d','adaptive2d']){` · I□ V□ F□ R□
- [ ] **OPR-21937A822FB7** · F5 · P0 · L[200](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-selection43.test.mjs#L200) · `adaptive2d` — CAM-adaptive2d · testes · `const p={operation:'adaptive2d',areaMode:'cad-pocket',cadPocket:floor};` · I□ V□ F□ R□
- [ ] **OPR-8A07263044DE** · F5 · P0 · L[224](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-selection43.test.mjs#L224) · `adaptive2d` — CAM-adaptive2d · testes · `const options={$,operation:'adaptive2d',model:{},origin,selected:[floor],step:true,mode:'cad-pocket'};` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining-cad.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs)

- [ ] **OPR-681A705589E6** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs#L73) · `adaptive2d` — CAM-adaptive2d · testes · `const adaptive={...pocket,operation:'adaptive2d'};` · I□ V□ F□ R□
- [ ] **OPR-C5D8A914AD22** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs#L116) · `adaptive2d` — CAM-adaptive2d · testes · `const mesh={...base,operation:'adaptive2d',areaMode:'silhouette',silhouetteSide:'inside',assemblyIds:['i3'],` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs)

- [ ] **OPR-69706B068C01** · F5 · P0 · L[142](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L142) · `adaptive2d` — CAM-adaptive2d · testes · `autoJob.operations[0].parameters={assemblyIds:['i1','i2'],operation:'adaptive2d',tool:'flat',` · I□ V□ F□ R□
- [ ] **OPR-68887C585797** · F5 · P0 · L[233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L233) · `adaptive2d` — CAM-adaptive2d · testes · `adaptive.operations[0].parameters={operation:'adaptive2d',tool:'flat',adaptive2dStrategy:'auto',adaptive2dMotion:'continuous'};` · I□ V□ F□ R□

## [tests/auto/core/calculation-timeout.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs)

- [ ] **OPR-191BFE803324** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs#L109) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['adaptive3d','adaptive2d']){` · I□ V□ F□ R□
- [ ] **OPR-9EE0EE58F4F6** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs#L116) · `adaptive2d` — CAM-adaptive2d · testes · `const h=harness(),c=h.context;c.operation=c.p.operation='adaptive2d';c.$('generate').onclick();` · I□ V□ F□ R□

## [tests/auto/core/future-drill-plans.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs)

- [ ] **OPR-42C6688C6F45** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L43) · `adaptive2d` — CAM-adaptive2d · testes · `for(const patch of [{operation:'adaptive2d'},{operation:'parallel'},{areaMode:'stock'},{rotaryAngle:0},{assemblyIds:[1]}])` · I□ V□ F□ R□

## [tests/auto/geometry/closed-profiles.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/closed-profiles.test.mjs)

- [ ] **OPR-489F51DAB077** · F5 · P0 · L[333](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/closed-profiles.test.mjs#L333) · `adaptive2d` — CAM-adaptive2d · testes · `const parameters={...pocket,operation:'adaptive2d',step:1.6,meshTolerance:.16,marginX:0,marginY:0};` · I□ V□ F□ R□
- [ ] **OPR-49EB4FDD8E01** · F5 · P0 · L[421](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/closed-profiles.test.mjs#L421) · `adaptive2d` — CAM-adaptive2d · testes · `const parameters={...base,operation:'adaptive2d',areaMode:'cad-pocket',cadPocket:floor,step:1.6,depth:3,allowance:.4,marginX:0,marginY:0,meshTolerance:.125};` · I□ V□ F□ R□

## [tests/auto/kernel/roughing-measurement.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/roughing-measurement.test.mjs)

- [ ] **OPR-800E70FBC91E** · F5 · P0 · L[129](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/roughing-measurement.test.mjs#L129) · `adaptive2d` — CAM-adaptive2d · testes · `const run=(patch={},width=.11)=›({operations:[{operation:'adaptive2d',thresholds,locations:{},field:[0],load:[0],` · I□ V□ F□ R□
- [ ] **OPR-AB00A526E2F4** · F5 · P0 · L[185](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/roughing-measurement.test.mjs#L185) · `adaptive2d` — CAM-adaptive2d · testes · `const run=(peak,wall=0)=›({operations:[{operation:'adaptive2d',metrics:{contactMax:peak,wall,height:.3},` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-app.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs)

- [ ] **OPR-4AA39291451B** · F5 · P0 · L[97](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L97) · `adaptive2d` — CAM-adaptive2d · testes · `await query('add_operation',{operation:'adaptive2d',toolId:'default-flat-4-15',parameters:{...settings,adaptiveLoad:1}});` · I□ V□ F□ R□
- [ ] **OPR-001F70AD3886** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L98) · `adaptive2d` — CAM-adaptive2d · testes · `assert.equal(h.current().entries.at(-1).parameters.operation,'adaptive2d');` · I□ V□ F□ R□

## [tests/auto/projects/project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs)

- [ ] **OPR-EDBF12C36A24** · F5 · P0 · L[286](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L286) · `adaptive2d` — CAM-adaptive2d · testes · `const adaptive={...base,operation:'adaptive2d',tool:'flat'};` · I□ V□ F□ R□

## [tests/auto/projects/roughing-3d-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-leads.test.mjs)

- [ ] **OPR-6C829384F27A** · F5 · P0 · L[122](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-leads.test.mjs#L122) · `adaptive2d` — CAM-adaptive2d · testes · `state.operations.push({id:2,name:'Adaptive 2D',toolNumber:1,parameters:{operation:'adaptive2d',tool:'flat',` · I□ V□ F□ R□

## [tests/auto/projects/roughing-3d-order.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs)

- [ ] **OPR-94C314154D6B** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L58) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['adaptive2d','parallel','profile2d','face','rough']){` · I□ V□ F□ R□

## [tests/auto/projects/vector-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/vector-project.test.mjs)

- [ ] **OPR-AFC8F9476D23** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/vector-project.test.mjs#L26) · `adaptive2d` — CAM-adaptive2d · testes · `const adaptive={operation:'adaptive2d',adaptive2dStrategy:'engagement',adaptive2dMotion:'continuous',` · I□ V□ F□ R□
- [ ] **OPR-CF322A26B886** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/vector-project.test.mjs#L79) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['profile2d','contours2d','adaptive2d','vcarve','trace']){` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-indexed-limits.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs)

- [ ] **OPR-01CEE892ADAC** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs#L25) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['face','contours2d','adaptive2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']){` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-12A3046A7913** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L59) · `adaptive2d` — CAM-adaptive2d · testes · `for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-72A2AE48BE33** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `adaptive2d` — CAM-adaptive2d · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-70B062895574** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `adaptive2d` — CAM-adaptive2d · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-258867869F6F** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L114) · `adaptive2d` — CAM-adaptive2d · testes · `for(const operation of ['adaptive2d','zContour','scallop','drill','vcarve','photo',null,'unknown'])` · I□ V□ F□ R□
- [ ] **OPR-4495E85C7ABD** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L117) · `adaptive2d` — CAM-adaptive2d · testes · `assert.equal(isMillCompatible('flat','adaptive2d'),true);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-394045D13179** · F5 · P0 · L[294](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L294) · `adaptive2d` — CAM-adaptive2d · testes · `for(operation of ['vcarve','parallel','drill','face','scallop','contours2d','adaptive2d'])assert.equal(listed(),false,operation);` · I□ V□ F□ R□
- [ ] **OPR-445D2B297DEB** · F5 · P0 · L[328](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L328) · `adaptive2d` — CAM-adaptive2d · testes · `xyz=true;for(operation of ['drill','parallel','vcarve','contours2d','face','scallop','adaptive2d'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-538C1EFB7A8B** · F5 · P0 · L[402](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L402) · `adaptive2d` — CAM-adaptive2d · testes · `allowed=true;operation='adaptive2d';assert.equal(listed(),false);` · I□ V□ F□ R□

## [tests/auto/ui/lead-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/lead-picker.test.mjs)

- [ ] **OPR-6B200A2BE0CD** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/lead-picker.test.mjs#L85) · `adaptive2d` — CAM-adaptive2d · testes · `delete ui.model.assemblyParts;ui.operation='adaptive2d';` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-AD7C46291E98** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L17) · `adaptive2d` — CAM-adaptive2d · testes · `for(const op of ['adaptive2d','contours2d']){` · I□ V□ F□ R□

## [tests/auto/ui/workspace-navigation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs)

- [ ] **OPR-8DC47BC1F853** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L96) · `adaptive2d` — CAM-adaptive2d · testes · `assert.equal(commands.filter(c=›c.dataset.camHelp==='adaptive2d').length,0);` · I□ V□ F□ R□

## [tests/helpers/adaptive-2d-benchmark-fixtures.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/adaptive-2d-benchmark-fixtures.mjs)

- [ ] **OPR-AAA2B2E18613** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/adaptive-2d-benchmark-fixtures.mjs#L10) · `adaptive2d` — CAM-adaptive2d · testes · `const p={operation:'adaptive2d',tool:'flat',diameter:4,flute:12,reach:25,step:1,resolution:.15,meshMode:'adaptive',meshTolerance:.24,feed:1200,plunge:300,rpm:15000…` · I□ V□ F□ R□

## [tests/helpers/adaptive-lead-model.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/adaptive-lead-model.mjs)

- [ ] **OPR-A9337BC26852** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/adaptive-lead-model.mjs#L18) · `adaptive2d` — CAM-adaptive2d · testes · `operation:'adaptive2d',adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2,adaptive2dRampAngle:4,` · I□ V□ F□ R□

## [tests/helpers/adaptive15-cases.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/adaptive15-cases.mjs)

- [ ] **OPR-9F462496EBAA** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/adaptive15-cases.mjs#L12) · `adaptive2d` — CAM-adaptive2d · testes · `operation:'adaptive2d',adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',pathControl:'exact',` · I□ V□ F□ R□

## [sdk/plugins/example/editors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js)

- [ ] **OPR-5DDC812CEF6A** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js#L5) · `drill` — CAM-drill · fonte · `'zContour','scallop','drill','rough','model','relief','trace'])};` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-7EDA19A792CA** · F5 · P0 · L[412](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L412) · `drill` — CAM-drill · fonte · `if(operation==='drill'){p.areaMode='stock';p.drillHoles=structuredClone(drillHoles);p.drillCycle=$('drillCycle').value;if(!['simple','peck'].includes(p.drillCycle)…` · I□ V□ F□ R□
- [ ] **OPR-25D97B3BF2EA** · F5 · P0 · L[434](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L434) · `drill` — CAM-drill · fonte · `if(stockBase)stockBase.hidden=stockBase.disabled=!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-F43074A009C2** · F5 · P0 · L[435](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L435) · `drill` — CAM-drill · fonte · `if((!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation))&&$('limitBottomRef').value==='stock-bottom')$('limitBottomRef').value='model-botto…` · I□ V□ F□ R□
- [ ] **OPR-83CDE3FD9646** · F5 · P0 · L[441](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L441) · `drill` — CAM-drill · fonte · `ref.value=model.dxf&&!['drill','bore','thread','screwSeat','tap'].includes(operation)?'stock-bottom':'model-bottom';` · I□ V□ F□ R□
- [ ] **OPR-7BA452F6C2FF** · F5 · P0 · L[480](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L480) · `drill` — CAM-drill · fonte · `const flatDrill=operation==='drill'&&$('tool').value==='flat';` · I□ V□ F□ R□
- [ ] **OPR-583344562937** · F5 · P0 · L[651](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L651) · `drill` — CAM-drill · fonte · `if(operation==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-0704E060B6A7** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `drill` — CAM-drill · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-5FB64FB4A75D** · F5 · P0 · L[741](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L741) · `drill` — CAM-drill · fonte · `if(operation==='drill'¦¦operation==='profile2d')plungeChoices.select(event,readParameters(),Number($('tool-number').value));` · I□ V□ F□ R□
- [ ] **OPR-D60041379E30** · F5 · P0 · L[745](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L745) · `drill` — CAM-drill · fonte · `if(operation==='drill'¦¦operation==='profile2d')plungeChoices.change(event,readParameters(),Number($('tool-number').value));` · I□ V□ F□ R□
- [ ] **OPR-0DC1A644C167** · F5 · P0 · L[1018](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1018) · `drill` — CAM-drill · fonte · `const materialPresets=$('material-presets');if(materialPresets)materialPresets.hidden=operation==='drill'&&$('tool').value==='flat'¦¦operation==='profile2d'&&$('pr…` · I□ V□ F□ R□
- [ ] **OPR-170D28C09CE7** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `drill` — CAM-drill · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-B32829A15EE6** · F5 · P0 · L[1194](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1194) · `drill` — CAM-drill · fonte · `if(op==='drill')fillDrillCycle();` · I□ V□ F□ R□
- [ ] **OPR-735F457F41D0** · F5 · P0 · L[1226](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1226) · `drill` — CAM-drill · fonte · `if(op==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-915347309BFD** · F5 · P0 · L[1233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1233) · `drill` — CAM-drill · fonte · `for(const id of ['tool','diameter','taperAngle','flute','flutes','feed','plunge','rpm'])$(id).value=String(tool[id]??(['drill','tap'].includes(op)&&['feed','rpm','…` · I□ V□ F□ R□
- [ ] **OPR-F761B711B5FC** · F5 · P0 · L[1339](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1339) · `drill` — CAM-drill · fonte · `if(p.operation==='drill'&&p.tool==='flat'){` · I□ V□ F□ R□
- [ ] **OPR-3CCB6D08E8C2** · F5 · P0 · L[1366](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1366) · `drill` — CAM-drill · fonte · `}else if(p.operation==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-F51076F67EE1** · F5 · P0 · L[1431](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1431) · `drill` — CAM-drill · fonte · `if($('operation-coolant'))$('operation-coolant').value=entry.coolant??'';$('operation-name').value=entry.name;$('tool-number').value=entry.toolNumber??'';if(result…` · I□ V□ F□ R□
- [ ] **OPR-638E1A22A12D** · F5 · P0 · L[1642](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1642) · `drill` — CAM-drill · fonte · `$('profile-fields').hidden=!active;$('profile-geometry').hidden=!active;$('common-area-fields').hidden=['drill','bore','thread','screwSeat','tap'].includes(operati…` · I□ V□ F□ R□
- [ ] **OPR-8B3E79D889E2** · F5 · P0 · L[1891](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1891) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&pickingArea&&typeof drillHoles!=='undefined')$('area-message').textContent='Clique na aresta de…` · I□ V□ F□ R□
- [ ] **OPR-54ABAA23CEA3** · F5 · P0 · L[2081](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2081) · `drill` — CAM-drill · fonte · `const drill=operation==='drill',milling=operation==='tap'¦¦operation==='bore'¦¦operation==='thread'¦¦operation==='screwSeat';` · I□ V□ F□ R□
- [ ] **OPR-47BD273EF0F1** · F5 · P0 · L[2096](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2096) · `drill` — CAM-drill · fonte · `for(const option of $('tool').options)option.hidden=option.disabled=vertical?option.value!=='flat':operation==='tap'?option.value!=='tap':option.value==='tap'?true…` · I□ V□ F□ R□
- [ ] **OPR-E6246E0EB903** · F5 · P0 · L[2139](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2139) · `drill` — CAM-drill · fonte · `if(operation==='drill'&&$('drillPrepared'))$('drillPrepared').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-2ED2768D3A66** · F5 · P0 · L[2158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2158) · `drill` — CAM-drill · fonte · `heights.hidden=operation==='tap'¦¦operation==='screwSeat'¦¦operation==='drill'&&drillKindForCycle($('drillCycle').value)!=='twist'¦¦details.hidden¦¦!drillHoles.som…` · I□ V□ F□ R□
- [ ] **OPR-44EC6C5ABD7E** · F5 · P0 · L[2184](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2184) · `drill` — CAM-drill · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(operation)¦¦!(model.assemblyParts?hasAssemblySTEP():projectSource?.step))throw Error('Selecione somente fu…` · I□ V□ F□ R□
- [ ] **OPR-D07EA2B69A90** · F5 · P0 · L[2198](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2198) · `drill` — CAM-drill · fonte · `$('step-drill-confirm-note').textContent=operation!=='drill'¦¦$('tool').value==='flat'?'Confira o limite da ponta da fresa e a folga no fundo. A altura do CAD não …` · I□ V□ F□ R□
- [ ] **OPR-FB649A599288** · F5 · P0 · L[2209](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2209) · `drill` — CAM-drill · fonte · `if(operation==='drill'&&limits.top-limits.bottom›p.flute+1e-9)throw Error('A profundidade da ponta excede o comprimento útil da broca.');` · I□ V□ F□ R□
- [ ] **OPR-198A3C32272B** · F5 · P0 · L[2212](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2212) · `drill` — CAM-drill · fonte · `if(operation!=='drill')$('blankConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-5B9095A875EF** · F5 · P0 · L[2231](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2231) · `drill` — CAM-drill · fonte · `initDrillCyclesUI({isDrilling:()=›operation==='drill',invalidate,refreshPicker:()=›toolLibrary.refreshPicker(),changeTool(kind){` · I□ V□ F□ R□
- [ ] **OPR-20ADC800BB20** · F5 · P0 · L[2233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2233) · `drill` — CAM-drill · fonte · `const tool=toolLibrary.getDefaultForOperation('drill',kind);` · I□ V□ F□ R□
- [ ] **OPR-D317F28BD6FA** · F5 · P0 · L[2768](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2768) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&!simActive&&!simulationPanelOpen&&!pickingZero)drawDrillHoles(project,line);` · I□ V□ F□ R□
- [ ] **OPR-F3D42639ABA4** · F5 · P0 · L[3163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3163) · `drill` — CAM-drill · fonte · `else if(select&&pickingArea){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(zRegionPicking)pickZRegionAt(x,y);else if(['drill','bor…` · I□ V□ F□ R□
- [ ] **OPR-86C85AF496B0** · F5 · P0 · L[3215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3215) · `drill` — CAM-drill · fonte · `const flatDrill=operation==='drill'&&tool.tool==='flat';` · I□ V□ F□ R□
- [ ] **OPR-377A06CED49D** · F5 · P0 · L[3217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3217) · `drill` — CAM-drill · fonte · `if(!flatDrill&&(operation==='drill')!==(tool.tool==='drill'))throw Error(operation==='drill'?'Escolha uma ferramenta compatível com o ciclo de furação.':'Ferrament…` · I□ V□ F□ R□
- [ ] **OPR-583344562937-2** · F5 · P0 · L[3228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3228) · `drill` — CAM-drill · fonte · `if(operation==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-72649EAE6C32** · F5 · P0 · L[3244](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3244) · `drill` — CAM-drill · fonte · `for(const id of ['tool','diameter','taperAngle','flute','flutes','feed','plunge','rpm'])$(id).value=String(tool[id]??(['drill','tap'].includes(operation)&&['feed',…` · I□ V□ F□ R□
- [ ] **OPR-FF8B37B1C4B2** · F5 · P0 · L[3258](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3258) · `drill` — CAM-drill · fonte · `if(operation==='drill'&&!tool.id){` · I□ V□ F□ R□
- [ ] **OPR-35D408209183** · F5 · P0 · L[3269](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3269) · `drill` — CAM-drill · fonte · `getCurrent:()=›({...($('tool').value==='tap'?copyTapProfile(readTapping()):{}),...($('tool').value==='threadMill'?readThreadTool():{}),...($('tool').value==='form'…` · I□ V□ F□ R□
- [ ] **OPR-DBFF6D22E65F** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `drill` — CAM-drill · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-8A4C33D4CB3B** · F5 · P0 · L[3361](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3361) · `drill` — CAM-drill · fonte · `if(operation==='drill'&&(p.tool!=='drill'¦¦changes.rpm‹1¦¦changes.drillPeck!==undefined&&(changes.drillPeck‹.001¦¦!Number.isFinite(p.flute)¦¦changes.drillPeck›p.fl…` · I□ V□ F□ R□
- [ ] **OPR-CE80AD875CFF** · F5 · P0 · L[3368](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3368) · `drill` — CAM-drill · fonte · `toolReachUI=initToolReachUI({getMachine:()=›selectedMachine,getModel:()=›model,getTools:()=›readToolLibrary(appStorage()).filter(tool=›!['tap','threadMill','vbit',…` · I□ V□ F□ R□
- [ ] **OPR-5FEBCC5100FF** · F5 · P0 · L[3385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3385) · `drill` — CAM-drill · fonte · `if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;` · I□ V□ F□ R□
- [ ] **OPR-831B3385D82D** · F5 · P0 · L[3459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3459) · `drill` — CAM-drill · fonte · `return ['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'].filter(supportsRibbonOperation);` · I□ V□ F□ R□
- [ ] **OPR-BDC8F0EF0187** · F5 · P0 · L[3523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3523) · `drill` — CAM-drill · fonte · `const op=plan.operation,number=op==='drill'?exampleToolNumber():null;` · I□ V□ F□ R□
- [ ] **OPR-735F457F41D0-2** · F5 · P0 · L[3529](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3529) · `drill` — CAM-drill · fonte · `if(op==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-481AB947FF3B** · F5 · P0 · L[3538](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3538) · `drill` — CAM-drill · fonte · `invalidate();camWorkspace.open('operation',op==='drill'?'tool':'area',{force:true});` · I□ V□ F□ R□
- [ ] **OPR-5947F29A32DE** · F5 · P0 · L[3539](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3539) · `drill` — CAM-drill · fonte · `if(op==='drill')status(drillNotice,'warning');` · I□ V□ F□ R□
- [ ] **OPR-891E447F5DBE** · F5 · P0 · L[4512](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4512) · `drill` — CAM-drill · fonte · `for(const draft of drafts){try{const p=draft.parameters,candidate={...(p.tool==='tap'?copyTapProfile(p):{}),...(p.tool==='threadMill'?Object.fromEntries(threadRefe…` · I□ V□ F□ R□
- [ ] **OPR-C4E4BEC19119** · F5 · P0 · L[4602](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4602) · `drill` — CAM-drill · fonte · `!jobModel.assemblyParts&&!p.assemblyIds&&['face','parallel','contours2d','drill'].includes(p.operation)){` · I□ V□ F□ R□
- [ ] **OPR-7AB26EB7579A** · F5 · P0 · L[5519](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5519) · `drill` — CAM-drill · fonte · `review.onclick=()=›{const reviewLeads=typeof leadUI!=='undefined'&&leadUI?.reviewMessage?.();if(reviewLeads){status(reviewLeads,'error');return;}const p=readParame…` · I□ V□ F□ R□

## [src/application/input-draft.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/input-draft.js)

- [ ] **OPR-B1C575D3E6EE** · F5 · P0 · L[196](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/input-draft.js#L196) · `drill` — CAM-drill · fonte · `pilot:{id:'P01',releaseReview:c.scope==='prepare',releasePosts:['mach3'],localCommit:c.scope==='prepare',assistedRelease:false,order:['contours2d','drill'],regions…` · I□ V□ F□ R□
- [ ] **OPR-8D00379638A5** · F5 · P0 · L[199](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/input-draft.js#L199) · `drill` — CAM-drill · fonte · `formats:{step:'single-body',stl:'diagnostic-mm-or-in'},operations:['contours2d','drill'],access:['+Z'],workOffsets:['G54'],` · I□ V□ F□ R□

## [src/application/input-geometry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/input-geometry.js)

- [ ] **OPR-3BD0F012C661** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/input-geometry.js#L103) · `drill` — CAM-drill · fonte · `const strategies=['contours2d','drill'];` · I□ V□ F□ R□

## [src/application/operation-registry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-registry.js)

- [ ] **OPR-495818D2CFA8** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-registry.js#L40) · `drill` — CAM-drill · fonte · `selectedOperation('drill','stock','drill',1000,{drillCycle:choice('simple'),drillRetract:number('Retract above entry, mm',.001)}),` · I□ V□ F□ R□
- [ ] **OPR-7CFEA52483BB** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-registry.js#L51) · `drill` — CAM-drill · fonte · `['trace',['open']],['drill',['smaller','larger']],['profile2d',['outline']],['contours2d',['outline']]` · I□ V□ F□ R□

## [src/application/plate-plan.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/plate-plan.js)

- [ ] **OPR-09D90217E8EF** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/plate-plan.js#L16) · `drill` — CAM-drill · fonte · `const order=['contours2d','drill'];` · I□ V□ F□ R□
- [ ] **OPR-39DD75A19936** · F5 · P0 · L[46](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/plate-plan.js#L46) · `drill` — CAM-drill · fonte · `const count=operation==='drill'?4:1;` · I□ V□ F□ R□
- [ ] **OPR-1EB61990AF85** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/plate-plan.js#L137) · `drill` — CAM-drill · fonte · `if(parameters.operation==='drill')expected.plunge=parameters.feed;` · I□ V□ F□ R□

## [src/application/selection-service.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js)

- [ ] **OPR-BD11EB433FB6** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js#L25) · `drill` — CAM-drill · fonte · `if(operation==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-EF68B868F8F3** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js#L109) · `drill` — CAM-drill · fonte · `if(id==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-B652ECF58B80** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js#L176) · `drill` — CAM-drill · fonte · `if(id==='drill')parameters.drillHoles=selected.map(row=›row.geometry);` · I□ V□ F□ R□
- [ ] **OPR-6B414088433D** · F5 · P0 · L[181](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js#L181) · `drill` — CAM-drill · fonte · `if(id==='drill')checkThrough(s,p,regions.map(row=›row.profile),origin,limits);` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-651AEDB0F522** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L163) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□
- [ ] **OPR-B2E04C6C745A** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L228) · `drill` — CAM-drill · fonte · `if(op==='chamfer'&&mode==='model-lines'¦¦mode==='cad-profile'¦¦mode==='cad-pocket'¦¦['drill','bore','thread','screwSeat','tap'].includes(op)¦¦op==='zContour'¦¦mode…` · I□ V□ F□ R□
- [ ] **OPR-D8EA1AC73516** · F5 · P0 · L[481](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L481) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation))result.assemblyDrillParts=selected.map(({id,min,max})=›({id,min:min.slice(),max:max.slice()}));` · I□ V□ F□ R□

## [src/assembly/assembly-targets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js)

- [ ] **OPR-36FFED9DCC6F** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L96) · `drill` — CAM-drill · fonte · `if(layout&&!whole&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation())){` · I□ V□ F□ R□
- [ ] **OPR-D43C78964F2A** · F5 · P0 · L[127](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L127) · `drill` — CAM-drill · fonte · `const useBounds=doc.getElementById('areaMode')?.value==='stock'&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation());` · I□ V□ F□ R□

## [src/cam/2d/drilling.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/drilling.js)

- [ ] **OPR-E0A75F51CB7C** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/drilling.js#L7) · `drill` — CAM-drill · fonte · `export function isFlatDrill(p){return p?.operation==='drill'&&p.tool==='flat';}` · I□ V□ F□ R□
- [ ] **OPR-8AFBB4B78DD1** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/drilling.js#L40) · `drill` — CAM-drill · fonte · `return p.operation==='drill'&&['countersink','ream'].includes(p.drillCycle);` · I□ V□ F□ R□
- [ ] **OPR-7EE8ABACF568** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/drilling.js#L89) · `drill` — CAM-drill · fonte · `}else if(p.tool!=='drill')throw Error('Escolha uma ferramenta compatível com o ciclo de furação.');` · I□ V□ F□ R□

## [src/cam/2d/future-drill-caps.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/future-drill-caps.js)

- [ ] **OPR-4AABD7221BE6** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/future-drill-caps.js#L23) · `drill` — CAM-drill · fonte · `if(drill?.operation!=='drill'¦¦drill.tool!=='drill'¦¦!singlePartXYZ(drill)¦¦` · I□ V□ F□ R□

## [src/cam/3d/rest-stock.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js)

- [ ] **OPR-04E949419A9A** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js#L29) · `drill` — CAM-drill · fonte · `if((!isSpecialMill(tool)&&!(tool.tool==='tap'&&tool.operation==='tap')&&!['flat','ball','tapered-ball','drill','vbit'].includes(tool.tool))¦¦![tool.diameter,tool.f…` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-62224614B7E0** · F5 · P0 · L[174](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L174) · `drill` — CAM-drill · fonte · `if(p.operation==='adaptive2d'&&(p.tool!=='flat'¦¦p.depth‹.001¦¦p.depth›p.flute¦¦p.shankDiameter›p.diameter))throw Error('Adaptativo 2D experimental exige fresa ret…` · I□ V□ F□ R□
- [ ] **OPR-E6F87A79E90D** · F5 · P0 · L[211](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L211) · `drill` — CAM-drill · fonte · `if(p.operation==='drill'){` · I□ V□ F□ R□
