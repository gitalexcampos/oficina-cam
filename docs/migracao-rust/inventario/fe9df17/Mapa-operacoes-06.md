# Mapa operacoes · 1426 a 1710 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-7C0DCA1D4BE8** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L116) · `parallel` — CAM-parallel · testes · `assert.deepEqual(defaultToolForOperation([other,match],'parallel'),match);` · I□ V□ F□ R□
- [ ] **OPR-0D3A61034F73** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L117) · `parallel` — CAM-parallel · testes · `const customized={...other,diameter:4,flute:18,reach:36,flutes:3,feed:1750,rpm:14000};assert.deepEqual(defaultToolForOperation([cone,customized],'parallel'),custom…` · I□ V□ F□ R□
- [ ] **OPR-C9CEF6927A02** · F5 · P0 · L[118](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L118) · `parallel` — CAM-parallel · testes · `const editedPreset={...presets[1],diameter:6};assert.deepEqual(defaultToolForOperation([editedPreset,match],'parallel'),editedPreset);` · I□ V□ F□ R□
- [ ] **OPR-0574BDE9121C** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L119) · `parallel` — CAM-parallel · testes · `const sameIdCustomized={...presets[1],flute:14,feed:1630};assert.deepEqual(defaultToolForOperation([match,sameIdCustomized],'parallel'),sameIdCustomized,'preserve …` · I□ V□ F□ R□
- [ ] **OPR-C236B7B3308E** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L120) · `parallel` — CAM-parallel · testes · `const numbered={...other,id:'numbered-ball',toolNumber:2,feed:2450};assert.deepEqual(defaultToolForOperation([{...presets[1],toolNumber:8},numbered],'parallel'),nu…` · I□ V□ F□ R□
- [ ] **OPR-BA4C86576A58** · F5 · P0 · L[121](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L121) · `parallel` — CAM-parallel · testes · `const occupied=[{...presets[0],toolNumber:8},other];const before=structuredClone(occupied),fallback=defaultToolForOperation(occupied,'parallel');` · I□ V□ F□ R□
- [ ] **OPR-F4E9108A9730** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L123) · `parallel` — CAM-parallel · testes · `const unavailable=defaultToolForOperation([{...editedPreset,toolNumber:9}],'parallel');assert.equal(unavailable.diameter,4);assert.equal(Object.hasOwn(unavailable,…` · I□ V□ F□ R□
- [ ] **OPR-1E54D61E836C** · F5 · P0 · L[125](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L125) · `parallel` — CAM-parallel · testes · `const empty=defaultToolForOperation([],'parallel');assert.deepEqual([empty.tool,empty.diameter,empty.flute,empty.flutes,empty.toolNumber,empty.feed,empty.plunge,em…` · I□ V□ F□ R□
- [ ] **OPR-58CCAE4F2A76** · F5 · P0 · L[126](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L126) · `parallel` — CAM-parallel · testes · `const snapshot=structuredClone(cone),storageRaw=fresh.getItem(TOOL_LIBRARY_KEY);defaultToolForOperation(readToolLibrary(fresh),'parallel');assert.equal(fresh.getIt…` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-D3A861823F15** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L123) · `parallel` — CAM-parallel · testes · `const ball=h.ui.getDefaultForOperation('parallel');assert.equal(ball.id,'ball');assert.equal(ball.tool,'ball');assert.equal(ball.diameter,4);assert.equal(ball.flut…` · I□ V□ F□ R□
- [ ] **OPR-BB717FA713BF** · F5 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L124) · `parallel` — CAM-parallel · testes · `h.storageFailure=true;assert.deepEqual(h.ui.getDefaultForOperation('parallel'),ball);` · I□ V□ F□ R□
- [ ] **OPR-1EF0F8FDA5AC** · F5 · P0 · L[294](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L294) · `parallel` — CAM-parallel · testes · `for(operation of ['vcarve','parallel','drill','face','scallop','contours2d','adaptive2d'])assert.equal(listed(),false,operation);` · I□ V□ F□ R□
- [ ] **OPR-96AF37035268** · F5 · P0 · L[328](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L328) · `parallel` — CAM-parallel · testes · `xyz=true;for(operation of ['drill','parallel','vcarve','contours2d','face','scallop','adaptive2d'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-70EFE56FADAB** · F5 · P0 · L[390](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L390) · `parallel` — CAM-parallel · testes · `for(const op of ['parallel','zContour']){operation=op;assert.ok(listed());}` · I□ V□ F□ R□
- [ ] **OPR-B20B27C5D0BC** · F5 · P0 · L[403](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L403) · `parallel` — CAM-parallel · testes · `operation='parallel';assert.equal(listed(),kind!=='face-mill'&&kind!=='roundover');` · I□ V□ F□ R□
- [ ] **OPR-39D26BA7C2AF** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L443) · `parallel` — CAM-parallel · testes · `for(operation of ['bore','trace','profile2d','drill','face','parallel','scallop'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-79397ACE9611** · F5 · P0 · L[533](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L533) · `parallel` — CAM-parallel · testes · `operation='parallel';h.ui.updatePlungeNotice();` · I□ V□ F□ R□
- [ ] **OPR-0BE51D6D9671** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `parallel` — CAM-parallel · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/tools/tool-number-reuse.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-number-reuse.test.mjs)

- [ ] **OPR-C5A5373A5358** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-number-reuse.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:2,flute:12,step:1.5,resolution:1,feed:800,plunge:150,rpm:12000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,t…` · I□ V□ F□ R□

## [tests/auto/tools/tool-reach.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs)

- [ ] **OPR-6C5CDBBDCB6A** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs#L55) · `parallel` — CAM-parallel · testes · `const parallel=generate(model,{...base,operation:'parallel',depth:100,meshMode,meshTolerance:.1});assert.ok(parallel.paths.length);` · I□ V□ F□ R□
- [ ] **OPR-D5EE3B44D451** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs#L56) · `parallel` — CAM-parallel · testes · `assert.throws(()=›generate(model,{...base,operation:'parallel',meshMode,meshTolerance:.1,reach:15}),/Comprimento livre insuficiente/);` · I□ V□ F□ R□
- [ ] **OPR-077E774A6471** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs#L61) · `parallel` — CAM-parallel · testes · `const band={...base,operation:'parallel',limitTopRef:'model-top',limitTopOffset:-5,limitBottomRef:'model-bottom',limitBottomOffset:0,flute:10,reach:20};` · I□ V□ F□ R□

## [tests/auto/ui/app-settings-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/app-settings-integration.test.mjs)

- [ ] **OPR-4D01FC2E9FDC** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/app-settings-integration.test.mjs#L32) · `parallel` — CAM-parallel · testes · `importAppSettings(storage,serializeAppSettings(original));const h=dom(storage),node=id=›h.nodes.get(id),project={name:'Projeto preservado',operation:{...tools[0],o…` · I□ V□ F□ R□

## [tests/auto/ui/operation-needs.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/operation-needs.test.mjs)

- [ ] **OPR-FB44B9710F0A** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/operation-needs.test.mjs#L23) · `parallel` — CAM-parallel · testes · `assert.deepEqual(operationNeeds({...p,operation:'parallel',tool:'form',formRoughTool:{}},limits,null),[]);` · I□ V□ F□ R□

## [tests/auto/ui/path-display.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-display.test.mjs)

- [ ] **OPR-2B2B2B099B70** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/path-display.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:2,flute:6,step:1,resolution:.5,feed:333,plunge:333,rpm:12000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,…` · I□ V□ F□ R□

## [tests/auto/ui/preclear-region.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preclear-region.test.mjs)

- [ ] **OPR-409A5FF36CC4** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preclear-region.test.mjs#L5) · `parallel` — CAM-parallel · testes · `for(const [operation,tool] of [['zContour','ball'],['scallop','ball'],['parallel','barrel'],['parallel','form']]){` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-9ED9BC5BDC78** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L41) · `parallel` — CAM-parallel · testes · `const operationIds=['face','rough','adaptive3d','contours2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-2D10047AD8FC** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L49) · `parallel` — CAM-parallel · testes · `const h=harness(),third=h.tools[2];Object.assign(h.current,third,{libraryToolId:third.id,operation:'parallel'});h.ui.refresh();` · I□ V□ F□ R□
- [ ] **OPR-B3859964B4DB** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L67) · `parallel` — CAM-parallel · testes · `h.edit('feed',2222);h.edit('stepPercent',30);h.select('operation','parallel');assert.equal(h.node('confirm').hidden,true);assert.equal(h.node('feed').value,String(…` · I□ V□ F□ R□
- [ ] **OPR-487C5A018D3F** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L69) · `parallel` — CAM-parallel · testes · `h.submit();assert.equal(h.node('message').dataset.kind,'success');const saved=savedRecord(h,selected.id);assert.equal(profile(saved).feed,2222);assert.equal(profil…` · I□ V□ F□ R□
- [ ] **OPR-053AF255BE66** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L71) · `parallel` — CAM-parallel · testes · `h.select('operation','parallel');h.node('use').click();assert.equal(h.current.feed,2222);assert.equal(h.current.adaptiveLoad,1.2);assert.equal(h.current.depth,6);a…` · I□ V□ F□ R□
- [ ] **OPR-A146CF21BCEF** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L72) · `parallel` — CAM-parallel · testes · `h.current.operation='parallel';h.ui.refresh();h.node('use').click();assert.equal(h.current.feed,1600);assert.equal(h.current.step,.2);assert.equal(h.current.plunge…` · I□ V□ F□ R□
- [ ] **OPR-DB6C495BC5F7** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L81) · `parallel` — CAM-parallel · testes · `h.select('operation','parallel');for(const [key,value] of Object.entries({stepPercent:20,depthPercent:110,rpm:19000,feed:2100,plunge:210}))assert.equal(h.node(key)…` · I□ V□ F□ R□
- [ ] **OPR-B2B0409EA8FC** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L82) · `parallel` — CAM-parallel · testes · `const custom=h.records.find(record=›record.material.startsWith('custom-'));assert.ok(custom);assert.equal(custom.name,'Madeira teste');assert.equal(h.records.lengt…` · I□ V□ F□ R□
- [ ] **OPR-A811A1A5C2E7** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L84) · `parallel` — CAM-parallel · testes · `h.ui.edit(custom.id);h.select('operation','face');h.edit('feed',1900);h.submit();const revised=savedRecord(h,custom.id);assert.equal(profile(revised,'face').feed,1…` · I□ V□ F□ R□
- [ ] **OPR-EF95DBC024E4** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L93) · `parallel` — CAM-parallel · testes · `const h=harness();h.current.operation='parallel';h.choose();h.node('new').click();h.edit('name','Primeiro no desbaste');h.select('operation','adaptive3d');for(cons…` · I□ V□ F□ R□
- [ ] **OPR-40C44DDA1A39** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L94) · `parallel` — CAM-parallel · testes · `const manual=harness({coneNumber:9});manual.current.operation='parallel';manual.choose(manual.tools[2].id,'aluminum');manual.select('operation','rough');manual.edi…` · I□ V□ F□ R□
- [ ] **OPR-D172E34D8C5C** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L100) · `parallel` — CAM-parallel · testes · `const h=harness({mounted:true}),first=h.choose(),before=structuredClone(h.current);h.edit('feed','');h.select('operation','parallel');assert.equal(h.node('confirm'…` · I□ V□ F□ R□
- [ ] **OPR-9DB74570C459** · F5 · P0 · L[101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L101) · `parallel` — CAM-parallel · testes · `const second=h.records.find(item=›item.toolId===first.toolId&&item.material==='softwood');h.select('list',second.id);h.node('confirm-no').click();assert.equal(h.no…` · I□ V□ F□ R□
- [ ] **OPR-8020501440F8** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L117) · `parallel` — CAM-parallel · testes · `const h=harness(),record=h.choose();h.edit('stepPercent',35);h.edit('depthPercent',125);h.edit('feed',1234);h.select('operation','parallel');h.edit('feed',1111);h.…` · I□ V□ F□ R□
- [ ] **OPR-D0AABFF9ECEF** · F5 · P0 · L[118](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L118) · `parallel` — CAM-parallel · testes · `h.edit('feed',3001);h.submit();assert.equal(h.node('message').dataset.kind,'error');assert.deepEqual(h.records,saved);h.edit('feed',1800);h.edit('rpm',24001);h.sub…` · I□ V□ F□ R□
- [ ] **OPR-4CF9E3024DD4** · F5 · P0 · L[134](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L134) · `parallel` — CAM-parallel · testes · `h.edit('feed',900);h.edit('rpm',16000);h.edit('plunge',100);h.select('operation','parallel');assert.equal(h.node('feed').value,'900');h.edit('feed',700);h.select('…` · I□ V□ F□ R□
- [ ] **OPR-102495571112** · F5 · P0 · L[135](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L135) · `parallel` — CAM-parallel · testes · `const manual=savedRecord(h,record.id);assert.equal(manual.needsReview,false);assert.equal(manual.feed,1000);for(const operation of operationIds)assert.equal(profil…` · I□ V□ F□ R□
- [ ] **OPR-DB7E1DC721DC** · F5 · P0 · L[142](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L142) · `parallel` — CAM-parallel · testes · `h.ui.edit(record.id);assert.equal(h.node('review').hidden,false);h.submit();const reviewed=savedRecord(h,record.id);assert.equal(reviewed.needsReview,false);assert…` · I□ V□ F□ R□
- [ ] **OPR-FFD5AE9DFD7D** · F5 · P0 · L[157](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L157) · `parallel` — CAM-parallel · testes · `const h=harness(),record=h.choose(h.tools[0].id,'graphite');assert.equal(record.needsReview,false);assert.equal(h.node('feed').value,'1080');assert.equal(h.node('r…` · I□ V□ F□ R□
- [ ] **OPR-C61CE19E91CE** · F5 · P0 · L[173](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L173) · `parallel` — CAM-parallel · testes · `h.select('operation','parallel');near(h.node('feedPerTooth').value,profile(record,'parallel').feed/(profile(record,'parallel').rpm*2));` · I□ V□ F□ R□
- [ ] **OPR-C76BF18F65A1** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L177) · `parallel` — CAM-parallel · testes · `const saved=savedRecord(h,record.id);assert.equal(profile(saved).feed,1440);assert.equal(profile(saved,'parallel').feed,720);` · I□ V□ F□ R□
- [ ] **OPR-C965EA5FD7EC** · F5 · P0 · L[181](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L181) · `parallel` — CAM-parallel · testes · `h.current.operation='parallel';h.ui.edit(record.id);assert.equal(h.node('feedPerTooth').value,'0.02');h.node('use').click();assert.equal(h.current.feed,720);assert…` · I□ V□ F□ R□
- [ ] **OPR-9E004E4BEC33** · F5 · P0 · L[188](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L188) · `parallel` — CAM-parallel · testes · `h.edit('cuttingSpeed','100');near(h.node('rpm').value,100000/(Math.PI*4));near(h.node('feed').value,10000/(Math.PI*4));h.node('restore').click();near(h.node('feedP…` · I□ V□ F□ R□

## [tests/auto/ui/project-units.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/project-units.test.mjs)

- [ ] **OPR-CBEBC9E80232** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/project-units.test.mjs#L41) · `parallel` — CAM-parallel · testes · `setup:{marginX:3.175},draft:{parameters:{operation:'parallel',diameter:6.35},toolNumber:1},` · I□ V□ F□ R□
- [ ] **OPR-E5AE9706CD05** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/project-units.test.mjs#L42) · `parallel` — CAM-parallel · testes · `operations:[{id:1,name:'Finishing',toolNumber:1,parameters:{operation:'parallel',tool:'ball',diameter:6.35,feed:1270}}],tools:[]});` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-0376FD1DC4BE** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L7) · `parallel` — CAM-parallel · testes · `for(const op of ['adaptive3d','parallel']){` · I□ V□ F□ R□

## [tests/auto/ui/smoothing-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs)

- [ ] **OPR-D8CC18E5D087** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const defaults={operation:'parallel',parallelAngle:45,smoothPath:false,smoothingTolerance:.01,direction:'x',tool:'ball',diameter:4,flute:15,flutes:2,reach:40,depth…` · I□ V□ F□ R□
- [ ] **OPR-7343DCA99167** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L14) · `parallel` — CAM-parallel · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-B42CC438F419** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L15) · `parallel` — CAM-parallel · testes · `const c={operation:'parallel',editingId:null,editingDirty:false,draftPending:false,projectDefaultParameters:{...defaults,smoothPath:true,smoothingTolerance:.5},sel…` · I□ V□ F□ R□
- [ ] **OPR-8279F3D10B68** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L36) · `parallel` — CAM-parallel · testes · `for(const b of strategies){b.click();assert.equal(c.$('parallel-smoothing-fields').hidden,b.dataset.op!=='parallel');for(const field of ['smoothPath','smoothingTol…` · I□ V□ F□ R□
- [ ] **OPR-9F9E7FB88BE2** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L41) · `parallel` — CAM-parallel · testes · `c.applyMaterialPreset({feed:2000,plunge:333,rpm:18000,step:.1});c.applyLibraryTool(defaultLibraryTools()[1]);c.applyNewOperationTool('parallel');` · I□ V□ F□ R□
- [ ] **OPR-BA62EC0F8FC0** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L51) · `parallel` — CAM-parallel · testes · `const text=operationOptimizationText({p:{operation:'parallel',smoothPath:true},pathSmoothing});` · I□ V□ F□ R□
- [ ] **OPR-EE6A946AAAC9** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L53) · `parallel` — CAM-parallel · testes · `assert.doesNotMatch(operationOptimizationText({p:{operation:'parallel',smoothPath:false},pathSmoothing}),/Suavização:/);` · I□ V□ F□ R□

## [tests/auto/ui/tablet-web.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs)

- [ ] **OPR-5834C3A928E8** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const known=new Set(['contours2d','parallel','face','trace','rotary-trace']);` · I□ V□ F□ R□
- [ ] **OPR-C60985963CA7** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const defaults=['contours2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-BDD7C94B7C2A** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L18) · `parallel` — CAM-parallel · testes · `const updated=moveTabletShortcut(defaults,'face',true,'parallel');` · I□ V□ F□ R□
- [ ] **OPR-8E41F134339A** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L19) · `parallel` — CAM-parallel · testes · `assert.deepEqual(updated,['contours2d','face','parallel']);` · I□ V□ F□ R□
- [ ] **OPR-802AD5BBE65B** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L20) · `parallel` — CAM-parallel · testes · `assert.deepEqual(moveTabletShortcut(updated,'parallel',true,'face'),['contours2d','parallel','face']);` · I□ V□ F□ R□

## [tests/auto/ui/workspace-navigation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs)

- [ ] **OPR-8155A140C7D8** · F5 · P0 · L[158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L158) · `parallel` — CAM-parallel · testes · `const parallel=ribbonContext.q('[data-op="parallel"]'),button=commands.find(item=›item.dataset.camHelp==='parallel');` · I□ V□ F□ R□
- [ ] **OPR-F1C212E1C6D9** · F5 · P0 · L[159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L159) · `parallel` — CAM-parallel · testes · `button.onclick();assert.deepEqual(newOperations,['parallel']);assert.deepEqual(openedOperations,[['operation',undefined]]);` · I□ V□ F□ R□
- [ ] **OPR-5BC4CC7C02AB** · F5 · P0 · L[315](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L315) · `parallel` — CAM-parallel · testes · `const params={operation:'parallel',feed:2175,step:.15,tool:'taperball'},savedOperation={id:17,name:'Paredes',parameters:{feed:1800}};` · I□ V□ F□ R□

## [tests/browser/barrel-stock-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/barrel-stock-browser.cjs)

- [ ] **OPR-0087BA38B8D1** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/barrel-stock-browser.cjs#L17) · `parallel` — CAM-parallel · testes · `const p={tool:'barrel',operation:'parallel',diameter:10,cornerRadius:2,barrelRadius:50,tipDiameter:4,flute:21,` · I□ V□ F□ R□

## [tests/browser/controller-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/controller-browser.cjs)

- [ ] **OPR-93276A194623** · F5 · P0 · L[252](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/controller-browser.cjs#L252) · `parallel` — CAM-parallel · testes · `const parameters={...face,operation:'parallel',tool:'ball',diameter:4,step:.45,flute:16,reach:22,meshTolerance:.04};` · I□ V□ F□ R□

## [tests/browser/custom-post-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/custom-post-portable.cjs)

- [ ] **OPR-1741E57F1F3C** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/custom-post-portable.cjs#L11) · `parallel` — CAM-parallel · testes · `const ops=[face,{...face,operation:'parallel',tool:'ball',direction:'y',step:1.8}].map((parameters,i)=›({name:'Face '+(i+1),parameters,toolNumber:i+1,id:i+1,select…` · I□ V□ F□ R□

## [tests/browser/finishing-leads-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs)

- [ ] **OPR-17A815C3551F** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L23) · `parallel` — CAM-parallel · testes · `if(operation!=='parallel')Object.assign(parameters,{zPrecleared:true,zSlopeMin:operation==='scallop'?0:45,zSlopeMax:operation==='scallop'?45:90});` · I□ V□ F□ R□
- [ ] **OPR-F18554693213** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L56) · `parallel` — CAM-parallel · testes · `assert.equal(await by('lead-precleared').isVisible(),operation==='parallel');` · I□ V□ F□ R□
- [ ] **OPR-07B7D66664F1** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L57) · `parallel` — CAM-parallel · testes · `if(operation==='parallel'){` · I□ V□ F□ R□
- [ ] **OPR-B500B1888E9E** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L85) · `parallel` — CAM-parallel · testes · `const optimizeTransfers=operation!=='scallop',reduceFragments=operation!=='parallel';` · I□ V□ F□ R□
- [ ] **OPR-7C318D47E7DF** · F5 · P0 · L[90](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L90) · `parallel` — CAM-parallel · testes · `if(operation==='parallel')await by('lead-follow-surface').uncheck();` · I□ V□ F□ R□
- [ ] **OPR-8E576359D7E0** · F5 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L113) · `parallel` — CAM-parallel · testes · `const left=operation==='parallel'?[23.75,15.5]:operation==='zContour'?[6.058,13.461]:[11.141,11.049];` · I□ V□ F□ R□
- [ ] **OPR-3B0D5D0FE6C8** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L120) · `parallel` — CAM-parallel · testes · `for(const [x,y] of [operation==='parallel'?[6.25,6.5]:left,[49,20]]){` · I□ V□ F□ R□
- [ ] **OPR-C2E848BC8C3A** · F5 · P0 · L[175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L175) · `parallel` — CAM-parallel · testes · `assert.equal(saved.leads.precleared,operation==='parallel'?true:undefined);` · I□ V□ F□ R□
- [ ] **OPR-F3FBB0B7896C** · F5 · P0 · L[187](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L187) · `parallel` — CAM-parallel · testes · `if(operation==='parallel')assert.ok(await by('lead-precleared').isChecked());` · I□ V□ F□ R□
- [ ] **OPR-42784E025042** · F5 · P0 · L[196](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L196) · `parallel` — CAM-parallel · testes · `assert.equal(await by(operation==='parallel'?'lead-precleared':'zPrecleared').isChecked(),false);` · I□ V□ F□ R□
- [ ] **OPR-B6724495CC5B** · F5 · P0 · L[203](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L203) · `parallel` — CAM-parallel · testes · `const approval=by(operation==='parallel'?'lead-precleared':'zPrecleared');` · I□ V□ F□ R□
- [ ] **OPR-07B7D66664F1-2** · F5 · P0 · L[209](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L209) · `parallel` — CAM-parallel · testes · `if(operation==='parallel'){` · I□ V□ F□ R□
- [ ] **OPR-EF632011D23C** · F5 · P0 · L[332](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/finishing-leads-browser.cjs#L332) · `parallel` — CAM-parallel · testes · `if(!process.env.CAM_REFINE_TEST)for(const [op,hint] of [['parallel','parallel'],['zContour','z'],['scallop','scallop']])await test(op,hint);` · I□ V□ F□ R□

## [tests/browser/image-layout-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/image-layout-portable.cjs)

- [ ] **OPR-8A9795D85E41** · F5 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/image-layout-portable.cjs#L87) · `parallel` — CAM-parallel · testes · `assert.deepEqual(state,{triangles:saved.model.triangleCount,size:saved.model.size,op:'parallel'});` · I□ V□ F□ R□

## [tests/browser/operation-drafts.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-drafts.cjs)

- [ ] **OPR-15484685C1FE** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-drafts.cjs#L37) · `parallel` — CAM-parallel · testes · `if(hasTouch)await launch('parallel');else await click('.ribbon [data-cam-help="parallel"]');` · I□ V□ F□ R□

## [tests/browser/relief-reedit-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/relief-reedit-portable.cjs)

- [ ] **OPR-CD59D60059BD** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/relief-reedit-portable.cjs#L72) · `parallel` — CAM-parallel · testes · `await addOperation('face',1);await addOperation('parallel',2);` · I□ V□ F□ R□

## [tests/browser/rotary-guide-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs)

- [ ] **OPR-0F8A454677AE** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L28) · `parallel` — CAM-parallel · testes · `const normal=()=›page.locator('.ribbon [data-cam-help="parallel"]').isVisible();` · I□ V□ F□ R□
- [ ] **OPR-7E708AB39391** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L29) · `parallel` — CAM-parallel · testes · `const solid=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'];` · I□ V□ F□ R□

## [tests/browser/rotary-heights-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-heights-browser.cjs)

- [ ] **OPR-E238B0F9B9A9** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-heights-browser.cjs#L31) · `parallel` — CAM-parallel · testes · `await open('xyz');await op('parallel');await heights();` · I□ V□ F□ R□

## [tests/browser/rotary-indexed-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-indexed-browser.cjs)

- [ ] **OPR-79A2E9FF8338** · F5 · P0 · L[238](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-indexed-browser.cjs#L238) · `parallel` — CAM-parallel · testes · `await page.locator('.ribbon [data-cam-help="parallel"]').first().click();` · I□ V□ F□ R□

## [tests/browser/rotary-indexed-stock-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-indexed-stock-browser.cjs)

- [ ] **OPR-EFD8912A5D05** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-indexed-stock-browser.cjs#L21) · `parallel` — CAM-parallel · testes · `for(const [k,id] of ['adaptive3d','parallel'].entries()){` · I□ V□ F□ R□

## [tests/browser/rotary-loader-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-loader-browser.cjs)

- [ ] **OPR-2C01917C73C8** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-loader-browser.cjs#L79) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',flute:10,diameter:3,rotaryFinish:{mode:'relief',strategy:'spiral',depth:1,diameter:12,length:20,offsetX:0,offsetY:0,offse…` · I□ V□ F□ R□

## [tests/browser/rotary-multiple-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-multiple-browser.cjs)

- [ ] **OPR-7E39A3072471** · F5 · P0 · L[106](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-multiple-browser.cjs#L106) · `parallel` — CAM-parallel · testes · `await page.locator('.ribbon [data-cam-help="parallel"]').first().click();` · I□ V□ F□ R□

## [tests/browser/rotary-sides-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-sides-browser.cjs)

- [ ] **OPR-ABF4C66647D1** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-sides-browser.cjs#L59) · `parallel` — CAM-parallel · testes · `await page.locator('.ribbon [data-cam-help="parallel"]').first().click();` · I□ V□ F□ R□

## [tests/browser/rotary-surface-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-surface-browser.cjs)

- [ ] **OPR-627271546103** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-surface-browser.cjs#L62) · `parallel` — CAM-parallel · testes · `assert.equal(await page.locator('.ribbon [data-cam-help="parallel"]:visible').count(),0);` · I□ V□ F□ R□

## [tests/browser/tablet-offline.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs)

- [ ] **OPR-02AD9048D033** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs#L88) · `parallel` — CAM-parallel · testes · `assert.deepEqual(await shortcuts(),['contours2d','parallel','face']);` · I□ V□ F□ R□
- [ ] **OPR-02AD9048D033-2** · F5 · P0 · L[133](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs#L133) · `parallel` — CAM-parallel · testes · `assert.deepEqual(await shortcuts(),['contours2d','parallel','face']);` · I□ V□ F□ R□
- [ ] **OPR-07263976730D** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs#L163) · `parallel` — CAM-parallel · testes · `assert.deepEqual(await shortcuts(),['contours2d','parallel','face'],'persist across offline reload and layout changes');` · I□ V□ F□ R□
- [ ] **OPR-36A7751E0F93** · F5 · P0 · L[168](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs#L168) · `parallel` — CAM-parallel · testes · `assert.deepEqual(await shortcuts(),['contours2d','parallel']);` · I□ V□ F□ R□
- [ ] **OPR-A045B0AF3443** · F5 · P0 · L[182](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs#L182) · `parallel` — CAM-parallel · testes · `await touch('[data-shortcut="parallel"]');` · I□ V□ F□ R□

## [tests/browser/tool-files-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tool-files-browser.cjs)

- [ ] **OPR-3B92B618370E** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tool-files-browser.cjs#L32) · `parallel` — CAM-parallel · testes · `{toolNumber:2,name:'3D Parallel',parameters:{...common,operation:'parallel',tool:'ball',diameter:4}},` · I□ V□ F□ R□

## [tests/external/cps-references.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/cps-references.mjs)

- [ ] **OPR-A2FCA7A90B3E** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/cps-references.mjs#L42) · `parallel` — CAM-parallel · testes · `const finish=generate(model,{...base,operation:'parallel',tool:'ball',direction:'y',areaMode:'stock'});` · I□ V□ F□ R□

## [tests/external/scallop-hand.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/scallop-hand.mjs)

- [ ] **OPR-D0AD9B4718FF** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/scallop-hand.mjs#L54) · `parallel` — CAM-parallel · testes · `const trials=[0,30,45,60,90].map(angle=›({angle,result:run('Paralelo '+angle,{...gentle,operation:'parallel',parallelAngle:angle},{parallelCAD:cad})}));` · I□ V□ F□ R□
- [ ] **OPR-742BD92FF822** · F5 · P0 · L[122](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/scallop-hand.mjs#L122) · `parallel` — CAM-parallel · testes · `for(const [name,finish] of [['parallel',parallel],['baseline',baseline],['scallop',scallop]]){` · I□ V□ F□ R□
- [ ] **OPR-012F2D9C8E4D** · F5 · P0 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/scallop-hand.mjs#L136) · `parallel` — CAM-parallel · testes · `links:finish.links??null,blocks:nc.split('\n').length,compute:measures[name==='parallel'?'Paralelo '+angle:name==='baseline'?'Scallop original':'Scallop'].compute,…` · I□ V□ F□ R□
- [ ] **OPR-B0C5F280FE54** · F5 · P0 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/scallop-hand.mjs#L154) · `parallel` — CAM-parallel · testes · `{id:3,name:'Paralelo 3D',parameters:{...gentle,operation:'parallel',parallelAngle:angle},toolNumber:2,selected:false}]` · I□ V□ F□ R□

## [tests/external/z-contour-hand.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/z-contour-hand.mjs)

- [ ] **OPR-DEDABDBE17CB** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/z-contour-hand.mjs#L41) · `parallel` — CAM-parallel · testes · `{...p,operation:'parallel',parallelAngle,cadFaces:details},{parallelCAD:cad})}));` · I□ V□ F□ R□
- [ ] **OPR-96CD5F3AACBD** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/z-contour-hand.mjs#L67) · `parallel` — CAM-parallel · testes · `const raster=run('Paralelo na palma e nas curvas',{...p,operation:'parallel',parallelAngle,areaFaces},{parallelCAD:cad});` · I□ V□ F□ R□

## [tests/helpers/cam-reference.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/cam-reference.mjs)

- [ ] **OPR-9D041EC4C991** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/cam-reference.mjs#L59) · `parallel` — CAM-parallel · testes · `return {model:demo(),p:{operation:'parallel',tool:'ball',diameter:id==='heavy'?2.6:5,flute:20,reach:30,taperAngle:4.18,` · I□ V□ F□ R□

## [tests/helpers/machine-program.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/machine-program.mjs)

- [ ] **OPR-DF67152F65AE** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/machine-program.mjs#L16) · `parallel` — CAM-parallel · testes · `const common = {operation:'parallel',tool:'flat',diameter:12,flute:22,reach:36,resolution:.6,feed:1500,plunge:500,` · I□ V□ F□ R□

## [tests/helpers/parallel-grid-fixture.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/parallel-grid-fixture.mjs)

- [ ] **OPR-1A972E3A0E51** · F5 · P0 · L[3](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/parallel-grid-fixture.mjs#L3) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',diameter:1,flute:8,reach:12,taperAngle:4.18,` · I□ V□ F□ R□

## [tests/portable/verify-bottom-margin-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-bottom-margin-portable.mjs)

- [ ] **OPR-04C620C738AE** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-bottom-margin-portable.mjs#L13) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1,resolution:.5,feed:800,plunge:150,rpm:10000,safe:10,depth:1,allowance:.1,marginX:0,marginY:…` · I□ V□ F□ R□
- [ ] **OPR-BD2B14D1E0B9** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-bottom-margin-portable.mjs#L15) · `parallel` — CAM-parallel · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face'])for(const bottomMargin of [0,2.5]){` · I□ V□ F□ R□

## [tests/portable/verify-cavity-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-cavity-portable.mjs)

- [ ] **OPR-918499536DAB** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-cavity-portable.mjs#L20) · `parallel` — CAM-parallel · testes · `const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];` · I□ V□ F□ R□

## [tests/portable/verify-contour-unlimited-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs)

- [ ] **OPR-8352839333E2** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs#L74) · `parallel` — CAM-parallel · testes · `for(const operation of ['adaptive3d','parallel','rough','face','contours2d',...Object.keys(axial)]){` · I□ V□ F□ R□

## [tests/portable/verify-multi-cavity-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs)

- [ ] **OPR-ABE670EFD678** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs#L24) · `parallel` — CAM-parallel · testes · `const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];` · I□ V□ F□ R□
- [ ] **OPR-31464B98AEEC** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs#L32) · `parallel` — CAM-parallel · testes · `run({model,p:{...base,operation:'parallel',meshMode:'adaptive',areaCavities:[],areaCavity:areaCavities[0]}});` · I□ V□ F□ R□

## [tests/portable/verify-optimized-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-optimized-portable.mjs)

- [ ] **OPR-651A234BB66C** · F5 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-optimized-portable.mjs#L140) · `parallel` — CAM-parallel · testes · `for(const [axis,direction,plane] of [['x+','x','G18'],['y+','y','G19']])verifyFinishingFixture('parallel-'+plane,curved,{...p,operation:'parallel',tool:'ball',diam…` · I□ V□ F□ R□

## [tests/portable/verify-project-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-project-portable.mjs)

- [ ] **OPR-BCC03F014459** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-project-portable.mjs#L14) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',diameter:4,flute:15,step:1,resolution:.5,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.1,marginX:0,marginY:0,t…` · I□ V□ F□ R□

## [tests/portable/verify-tolerance-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-tolerance-portable.mjs)

- [ ] **OPR-17F0CC3FD399** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-tolerance-portable.mjs#L12) · `parallel` — CAM-parallel · testes · `const model={size:[12,8,4],triangles},base={operation:'parallel',tool:'flat',diameter:2,flute:20,taperAngle:5,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,s…` · I□ V□ F□ R□

## [tests/qualification/plugin-machining.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/qualification/plugin-machining.mjs)

- [ ] **OPR-88EAC82CCB96** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/qualification/plugin-machining.mjs#L38) · `parallel` — CAM-parallel · testes · `draft:{parameters:xyz?{operation:'profile2d',areaMode:'dxf-profile'}:{operation:'parallel'},toolNumber:1},operations:[],tools:[]};` · I□ V□ F□ R□

## [sdk/plugins/example/editors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js)

- [ ] **OPR-25B2560224DE** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js#L5) · `rough` — CAM-rough · fonte · `'zContour','scallop','drill','rough','model','relief','trace'])};` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-869F6473CDC0** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `rough` — CAM-rough · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-E84AD904A0A1** · F5 · P0 · L[991](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L991) · `rough` — CAM-rough · fonte · `h.textContent=(r.operations?selectedOperationsLabel(r.operations.filter(e=›e.result?.jointStage!=='rough'&&e.result?.formStage!=='rough').length):'Operação atual')…` · I□ V□ F□ R□
- [ ] **OPR-3CE21D9B63D7** · F5 · P0 · L[1174](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1174) · `rough` — CAM-rough · fonte · `if(op==='rough')return;` · I□ V□ F□ R□
- [ ] **OPR-55E1AB5EF207** · F5 · P0 · L[2913](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2913) · `rough` — CAM-rough · fonte · `$('sim-scope').textContent=target.operations?selectedOperationsLabel(target.operations.filter(e=›e.result?.jointStage!=='rough'&&e.result?.formStage!=='rough').len…` · I□ V□ F□ R□
- [ ] **OPR-25849C90EC71** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `rough` — CAM-rough · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-04106D528C68** · F5 · P0 · L[3461](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3461) · `rough` — CAM-rough · fonte · `return mode==='continuous'&&post.inverseTime?['rough','model','relief','trace'].filter(camWorkspace.rotaryActionAllowed):[];` · I□ V□ F□ R□
- [ ] **OPR-E5FFE0E694D7** · F5 · P0 · L[3609](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3609) · `rough` — CAM-rough · fonte · `message:cylTrace.surface.tr(p.rotaryFinish.roughing?'rough':p.rotaryFinish.useRest?'useRest':'working')};` · I□ V□ F□ R□
- [ ] **OPR-2BA9F9CFDC31** · F5 · P0 · L[3631](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3631) · `rough` — CAM-rough · fonte · `if(mode==='rough')applyNewOperationTool('adaptive3d');` · I□ V□ F□ R□
- [ ] **OPR-882678331CC6** · F5 · P0 · L[3736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3736) · `rough` — CAM-rough · fonte · `for(const mode of ['rough','relief','model']){` · I□ V□ F□ R□
- [ ] **OPR-7359FD9E510D** · F5 · P0 · L[3738](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3738) · `rough` — CAM-rough · fonte · `if(button)button.querySelector('span').textContent=rotaryLabel(mode==='rough'?` · I□ V□ F□ R□

## [src/cam/2d/dovetail-trace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/dovetail-trace.js)

- [ ] **OPR-6427ABE75FC2** · F5 · P0 · L[92](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/dovetail-trace.js#L92) · `rough` — CAM-rough · fonte · `if(finish?.jointStage==='rough'&&entries[i+1]?.result?.jointStage!=='finish')invalid();` · I□ V□ F□ R□
- [ ] **OPR-306E25298C2E** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/dovetail-trace.js#L95) · `rough` — CAM-rough · fonte · `if(!r¦¦r.jointStage!=='rough'¦¦finish.jointStage!=='finish'¦¦entry.toolNumber!==p.jointFinishNumber¦¦` · I□ V□ F□ R□
- [ ] **OPR-AD24C562677C** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/dovetail-trace.js#L116) · `rough` — CAM-rough · fonte · `if(result.jointStage!=='rough'¦¦p.tool!=='flat'¦¦p.operation!=='trace'¦¦p.pathControl!=='exact'¦¦` · I□ V□ F□ R□

## [src/cam/3d/form-prerough.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-prerough.js)

- [ ] **OPR-9C15F155B97B** · F5 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-prerough.js#L45) · `rough` — CAM-rough · fonte · `const rough={...shared,operation:'rough',tool:'flat',depth:p.formRoughStepdown,` · I□ V□ F□ R□

## [src/cam/3d/form-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-program.js)

- [ ] **OPR-B580F98E0968** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-program.js#L52) · `rough` — CAM-rough · fonte · `if(stage.formStage==='rough'){` · I□ V□ F□ R□
- [ ] **OPR-B8D7098EE7A2** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-program.js#L61) · `rough` — CAM-rough · fonte · `if(!isFormFinish(p)¦¦stage.formStage!=='finish'¦¦rough?.formStage!=='rough'¦¦` · I□ V□ F□ R□

## [src/cam/3d/parallel-grid.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js)

- [ ] **OPR-96316E8E2594** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js#L43) · `rough` — CAM-rough · fonte · `p.operation==='rough'¦¦p.operation==='adaptive3d'&&!p.adaptiveEngagement?'OFICINA_CONVENTIONAL_JS':null;` · I□ V□ F□ R□

## [src/cam/3d/parallel-kernel.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-kernel.js)

- [ ] **OPR-2DA593168CE1** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-kernel.js#L55) · `rough` — CAM-rough · fonte · `p.operation==='rough'?'OFICINA_CONVENTIONAL_JS':null;` · I□ V□ F□ R□

## [src/cam/3d/rest-stock.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js)

- [ ] **OPR-C2851E1974FB** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js#L41) · `rough` — CAM-rough · fonte · `result.operations[0]?.result?.formStage!=='rough'¦¦result.operations[1]?.result?.formStage!=='finish'))throw formSequenceError();` · I□ V□ F□ R□

## [src/cam/3d/surface-resolution.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js)

- [ ] **OPR-C0FE422C005A** · F5 · P0 · L[281](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L281) · `rough` — CAM-rough · fonte · `const requestedTolerance=p.meshTolerance??.1,tolerance=requestedTolerance*(p.operation==='parallel'?.8:1),alongX=oblique?true:frame?frame.along[0]!==0:(p.direction…` · I□ V□ F□ R□
- [ ] **OPR-7D6FEF720BF9** · F5 · P0 · L[306](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L306) · `rough` — CAM-rough · fonte · `const level=p.operation==='rough'?ceilZ(Math.max(limits.bottom,limits.stockTop-layer*p.depth)):floor,at=u=›{const s=sample(u);return {...s,point:[s.point[0],s.poin…` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-63A30FE7BEAC** · F5 · P0 · L[164](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L164) · `rough` — CAM-rough · fonte · `const width=['face','rough','contours2d'].includes(p.operation)¦¦p.operation==='profile2d'&&p.profileWidth›0?p.step:0;` · I□ V□ F□ R□
- [ ] **OPR-8824D62F36B7** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L217) · `rough` — CAM-rough · fonte · `}if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode===…` · I□ V□ F□ R□
- [ ] **OPR-6BE4D63FF148** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L223) · `rough` — CAM-rough · fonte · `}if(p.safe‹=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','fac…` · I□ V□ F□ R□
- [ ] **OPR-29363CA75624** · F5 · P0 · L[339](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L339) · `rough` — CAM-rough · fonte · `parallelGrid=parallelAxes¦¦p.operation==='rough'?createParallelGrid(model,p,p.resolution,limits,profile,replay):null,` · I□ V□ F□ R□
- [ ] **OPR-23889D5034DC** · F5 · P0 · L[342](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L342) · `rough` — CAM-rough · fonte · `const [mx,my]=stockMargins(p),ma=alongX?mx:my,mc=alongX?my:mx;let paths=[],along=alongX?w:d,across=alongX?d:w,rows=Math.ceil((across+2*mc)/p.step),cols=Math.ceil((…` · I□ V□ F□ R□
- [ ] **OPR-BA55B741FB1F** · F5 · P0 · L[356](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L356) · `rough` — CAM-rough · fonte · `for(let l=1;l‹=levels;l++){let level=Math.max(limits.bottom,limits.stockTop-l*p.depth);for(const row of surfaces)paths.push(...clipPathToLimits(row.map(([x,y,v])=›…` · I□ V□ F□ R□
- [ ] **OPR-77DFE3C2607C** · F5 · P0 · L[958](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L958) · `rough` — CAM-rough · fonte · `const rough=inProgram&&result.jointStage==='rough';` · I□ V□ F□ R□
- [ ] **OPR-15FF2958AB2E** · F5 · P0 · L[1360](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1360) · `rough` — CAM-rough · fonte · `const rough={...base,paths:roughPaths,p:roughP,jointStage:'rough'};` · I□ V□ F□ R□
- [ ] **OPR-9F7A42F6C789** · F5 · P0 · L[1432](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1432) · `rough` — CAM-rough · fonte · `const rough={...planFormPrerough(model,finish,progress??undefined),formStage:'rough',orientation:finish.orientation};` · I□ V□ F□ R□
- [ ] **OPR-DFB350BB1CD1** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `rough` — CAM-rough · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□

## [src/cam/rotary/rotary-surface-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js)

- [ ] **OPR-2B2CDED39279** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L177) · `rough` — CAM-rough · fonte · `dialog.querySelector('h2').textContent=tr(k);dialog.querySelector('p').textContent=tr(relief?'sourceRelief':k==='rough'?'roughSource':'sourceModel');` · I□ V□ F□ R□
- [ ] **OPR-3378A2AF5372** · F5 · P0 · L[215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L215) · `rough` — CAM-rough · fonte · `if(k==='rough')k='model';` · I□ V□ F□ R□
- [ ] **OPR-6F9FE01E0FAE** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L223) · `rough` — CAM-rough · fonte · `const isRough=k==='rough';` · I□ V□ F□ R□
- [ ] **OPR-39EC57E4E749** · F5 · P0 · L[234](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L234) · `rough` — CAM-rough · fonte · `$('operation-name').value=tr(isRough?useRest?'restRough':'rough':k);` · I□ V□ F□ R□
- [ ] **OPR-F2E3B365506C** · F5 · P0 · L[258](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L258) · `rough` — CAM-rough · fonte · `const role=rough?f.useRest?'restRough':'rough':mode;` · I□ V□ F□ R□
- [ ] **OPR-A12FD6BF5D5D** · F5 · P0 · L[331](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L331) · `rough` — CAM-rough · fonte · `current:()=›mode,operation:()=›rough?'rough':mode,` · I□ V□ F□ R□

## [src/cam/rotary/rotary-surface.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface.js)

- [ ] **OPR-CCEB1C2E32F1** · F5 · P0 · L[602](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface.js#L602) · `rough` — CAM-rough · fonte · `!Number.isFinite(c.allowance)¦¦c.allowance‹0¦¦c.allowance›10000¦¦typeof c.useRest!=='boolean'¦¦c.prepared!==false))fail('rough');` · I□ V□ F□ R□

## [src/cam/rotary/rotary-trace-plan.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js)

- [ ] **OPR-A65474DCB060** · F5 · P0 · L[429](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js#L429) · `rough` — CAM-rough · fonte · `const stage=!finish?null:c.roughing?['rough',mm(c.stepDown),mm(c.allowance)]:` · I□ V□ F□ R□
- [ ] **OPR-B3D7AFD8F900** · F5 · P0 · L[556](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js#L556) · `rough` — CAM-rough · fonte · `if(op.stage)yield '('+describe(...op.stage)+(op.stage[0]==='rough'&&op.parameters.rotaryFinish.useRest?' / '+tr('rest'):'')+')';` · I□ V□ F□ R□

## [src/cam/rotary/rotary-trace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js)

- [ ] **OPR-576B3A414A25** · F5 · P0 · L[91](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js#L91) · `rough` — CAM-rough · fonte · `const title=f=›f?.mode?surface.tr(f.roughing?f.useRest?'restRough':'rough':f.mode):t('title');` · I□ V□ F□ R□

## [src/desktop/mcp-schema.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js)

- [ ] **OPR-25B2D7E48472** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L19) · `rough` — CAM-rough · fonte · `export const MCP_STRATEGIES=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-221DB2BD6E0C** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `rough` — CAM-rough · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **OPR-444500163B7C** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L48) · `rough` — CAM-rough · fonte · `const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];` · I□ V□ F□ R□

## [src/postprocessors/nc-language.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/nc-language.js)

- [ ] **OPR-5FBB83ADC1E5** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/nc-language.js#L79) · `rough` — CAM-rough · fonte · `const rotary=surface&&ncSurfaceNames[surface.roughing?(surface.useRest?'rest':'rough'):surface.mode];` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-6AC89C7B5B6D** · F5 · P0 · L[183](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L183) · `rough` — CAM-rough · fonte · `if(stages?.length!==2¦¦stages[1].toolNumber!==e.toolNumber¦¦stages[0].result?.formStage!=='rough'¦¦stages[1].result?.formStage!=='finish')throw formSequenceError();` · I□ V□ F□ R□
- [ ] **OPR-40BC699A5A9D** · F5 · P0 · L[188](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L188) · `rough` — CAM-rough · fonte · `if(e.result.operations.length!==2¦¦finish?.toolNumber!==e.toolNumber¦¦rough?.result?.jointStage!=='rough'¦¦finish?.result?.jointStage!=='finish')` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-83AC881C394C** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `rough` — CAM-rough · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□

## [src/safety/fixture-paths.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixture-paths.js)

- [ ] **OPR-55EA1273E51A** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixture-paths.js#L66) · `rough` — CAM-rough · fonte · `const original=result.paths,originalEntries=result.pathEntryHeights,profile=result.p.operation==='profile2d',rough=result.p.operation==='rough';` · I□ V□ F□ R□

## [src/simulation/simulation-tool-view.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-tool-view.js)

- [ ] **OPR-F7B2F4F0F64C** · F5 · P0 · L[270](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-tool-view.js#L270) · `rough` — CAM-rough · fonte · `if(result.operations[operationIndex]?.result.jointStage==='rough'){` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-E04799B995EF** · F5 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L155) · `rough` — CAM-rough · fonte · `return ['face','trace','profile2d','contours2d','adaptive3d','parallel','rough'].includes(operation);` · I□ V□ F□ R□

## [src/tools/material-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js)

- [ ] **OPR-F19180DCF57F** · F5 · P0 · L[91](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L91) · `rough` — CAM-rough · fonte · `if(['rough','adaptive3d','profile2d'].includes(p.operation)¦¦p.operation==='face'&&p.faceMultiPass===true){` · I□ V□ F□ R□

## [src/tools/preset-library-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js)

- [ ] **OPR-00B77D4D587B** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L58) · `rough` — CAM-rough · fonte · `const select=find('operation');select.replaceChildren(...operations.map(id=›{const item=option(id,PRESET_OPERATION_NAMES[id]);item.hidden=id==='rough';return item;…` · I□ V□ F□ R□

## [src/ui/help.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js)

- [ ] **OPR-1079E3BEDF31** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L50) · `rough` — CAM-rough · fonte · `if(info&&node.disabled&&['face','rough','adaptive3d','contours2d','parallel'].includes(node.dataset.op??node.dataset.camHelp))info={...info,text:info.text+' O tipo…` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-AC612057138E** · F5 · P0 · L[437](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L437) · `rough` — CAM-rough · fonte · `['rough',{source:'model',icon:'adaptive3d'}],['model',{source:'model',icon:'parallel'}],` · I□ V□ F□ R□

## [tests/auto/2d/area.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs)

- [ ] **OPR-090A4B9D737E** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs#L9) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough','face'])for(const direction of ['x','y']){` · I□ V□ F□ R□
- [ ] **OPR-0EED020CE24C** · F5 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs#L30) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough']){` · I□ V□ F□ R□

## [tests/auto/2d/face-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs)

- [ ] **OPR-658E81EEEB9D** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs#L11) · `rough` — CAM-rough · testes · `const strategies=['parallel','rough','face','contours2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/2d/future-drill-caps.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs)

- [ ] **OPR-CDF941118147** · F5 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs#L115) · `rough` — CAM-rough · testes · `assert.ok(near[0]‹p.diameter/2,'rough across the future drill');` · I□ V□ F□ R□

## [tests/auto/2d/profile-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs)

- [ ] **OPR-84173BC24224** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L27) · `rough` — CAM-rough · testes · `const strategies=['parallel','rough','face','contours2d','adaptive2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/3d/barrel-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs)

- [ ] **OPR-2DA1FD912191** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L100) · `rough` — CAM-rough · testes · `for(const operation of ['rough','contours2d','profile2d','face','trace','scallop','adaptive3d','adaptive2d'])` · I□ V□ F□ R□

## [tests/auto/3d/cavity-openings.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs)

- [ ] **OPR-F60ABBE436F7** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs#L57) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough','face','contours2d','adaptive3d','profile2d']){` · I□ V□ F□ R□
- [ ] **OPR-3469E664011F** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs#L67) · `rough` — CAM-rough · testes · `const sim=new Simulation(results.find(result=›result.p.operation==='rough'));while(!sim.advance(sim.plan.duration,100000,Infinity)){};` · I□ V□ F□ R□

## [tests/auto/3d/cavity-selection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs)

- [ ] **OPR-BE7D3677F760** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs#L60) · `rough` — CAM-rough · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□
- [ ] **OPR-F25A5371AF63** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs#L70) · `rough` — CAM-rough · testes · `const rough=outputs.find(x=›x.operation==='rough'&&x.meshMode==='fixed').result,parallel=outputs.find(x=›x.operation==='parallel'&&x.meshMode==='adaptive').result;` · I□ V□ F□ R□

## [tests/auto/3d/form-prerough.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-prerough.test.mjs)

- [ ] **OPR-4E527A79F6C2** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-prerough.test.mjs#L60) · `rough` — CAM-rough · testes · `assert.equal(r.p.operation,'rough');assert.equal(r.p.tool,'flat');` · I□ V□ F□ R□

## [tests/auto/3d/form-stock.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-stock.test.mjs)

- [ ] **OPR-96E1FB4BC389** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-stock.test.mjs#L19) · `rough` — CAM-rough · testes · `const combined={...createProgram([{result:{...rough,formStage:'rough'},toolNumber:1},{result:finish,toolNumber:24}]),` · I□ V□ F□ R□

## [tests/auto/3d/multi-cavity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs)

- [ ] **OPR-4AC28AA99F2F** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs#L71) · `rough` — CAM-rough · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□
- [ ] **OPR-84A816C9E841** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs#L112) · `rough` — CAM-rough · testes · `const rough=outputs.find(x=›x.operation==='rough'&&x.meshMode==='fixed').result,parallel=outputs.find(x=›x.operation==='parallel'&&x.meshMode==='adaptive').result;` · I□ V□ F□ R□

## [tests/auto/3d/parallel-angle-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs)

- [ ] **OPR-D42B6EC6C193** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L17) · `rough` — CAM-rough · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d',...extraStrategies].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-068EABFB97B2** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L39) · `rough` — CAM-rough · testes · `for(const b of strategies){b.click();assert.equal(c.$('parallel-angle-field').hidden,b.dataset.op!=='parallel');assert.equal(c.$('direction-field').hidden,!['face'…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-capacity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-capacity.test.mjs)

- [ ] **OPR-D1AC6440322A** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-capacity.test.mjs#L55) · `rough` — CAM-rough · testes · `assert.throws(()=›generateToleranceSurface(flat,{...p,operation:'rough',step:.001},context),/350 mil pontos/,'other operations retain their existing limit');` · I□ V□ F□ R□
- [ ] **OPR-C4E4B981EBD9** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-capacity.test.mjs#L65) · `rough` — CAM-rough · testes · `const roughOracle=createSurfaceOracle(flat,{...p,operation:'rough'});roughOracle.stats.facetChecks=15000000;` · I□ V□ F□ R□

## [tests/auto/3d/parallel-grid-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs)

- [ ] **OPR-49367F52B426** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs#L18) · `rough` — CAM-rough · testes · `for(const operation of ['rough','adaptive3d','contours2d']){` · I□ V□ F□ R□

## [tests/auto/3d/rest-machining-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs)

- [ ] **OPR-3AD0B214DE85** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L21) · `rough` — CAM-rough · testes · `const nodes=new Map(),workers=[],messages=[],strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-capacity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-capacity.test.mjs)

- [ ] **OPR-F9D6813855AB** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-capacity.test.mjs#L123) · `rough` — CAM-rough · testes · `const ordinary={...largeResult,p:{...largeResult.p,operation:'rough'}};` · I□ V□ F□ R□

## [tests/auto/core/bottom-margin.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs)

- [ ] **OPR-B8D179BDB6D1** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L21) · `rough` — CAM-rough · testes · `const lanes=Math.ceil((model.size[1]+2*p.marginY)/p.step)+1,levels=p.operation==='rough'?Math.ceil((p.top+model.size[2])/p.depth):1;` · I□ V□ F□ R□
- [ ] **OPR-ED768B7BAC64** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L37) · `rough` — CAM-rough · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face']){` · I□ V□ F□ R□
- [ ] **OPR-3884E454174F** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L66) · `rough` — CAM-rough · testes · `const same=generate(model,{...base,bottomMargin:3,operation:'rough'}),program=createProgram([{result,toolNumber:1},{result:same,toolNumber:1}]);` · I□ V□ F□ R□

## [tests/auto/core/engine.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/engine.test.mjs)

- [ ] **OPR-815B6BDA0E42** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/engine.test.mjs#L14) · `rough` — CAM-rough · testes · `const rough=generate(ramp,{...p,operation:'rough'}),finish=generate(ramp,p);assert.equal(rough.paths.length,finish.paths.length*6);for(let i=0;i‹rough.paths.length…` · I□ V□ F□ R□

## [tests/auto/core/heights.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs)

- [ ] **OPR-7C8D58CA3322** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L52) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough'])for(const direction of ['x','y'])for(const tool of ['flat','ball']){` · I□ V□ F□ R□
- [ ] **OPR-6A0893CDEBCB** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L73) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough']){` · I□ V□ F□ R□
- [ ] **OPR-C7CCCACF4482** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L95) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough'])assert.throws(()=›generate(plane,{...base,...band,operation,limitTopOffset:-4.5,limitBottomOffset:-5}),'region entirely…` · I□ V□ F□ R□

## [tests/auto/core/local-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/local-links.test.mjs)

- [ ] **OPR-18B81DC30F9D** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/local-links.test.mjs#L22) · `rough` — CAM-rough · testes · `const op=result(paths,{tool,...(tool==='tapered-ball'?{diameter:1,taperAngle:4.18}:{}),operation:tool==='flat'?'rough':'parallel'}),geometry=JSON.stringify(op.path…` · I□ V□ F□ R□

## [tests/auto/core/operation-editing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs)

- [ ] **OPR-D34D354917F1** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L25) · `rough` — CAM-rough · testes · `const nodes=new Map(),messages=[],strategies=['face','rough','adaptive3d','contours2d','parallel','zContour','scallop'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-FE9982820620** · F5 · P0 · L[198](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L198) · `rough` — CAM-rough · testes · `for(const op of ['face','rough','adaptive3d','contours2d','parallel']){c.operation=op;const p=c.readParameters();assert.equal(p.pathControl,'continuous');assert.eq…` · I□ V□ F□ R□
- [ ] **OPR-2600753A371D** · F5 · P0 · L[261](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L261) · `rough` — CAM-rough · testes · `dirty=true;c.worker={};c.startNewOperation('adaptive3d',()=›opened++);c.worker=null;c.startNewOperation('rough',()=›opened++);c.startNewOperation('unknown',()=›ope…` · I□ V□ F□ R□
- [ ] **OPR-C920CC7FF5E3** · F5 · P0 · L[364](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L364) · `rough` — CAM-rough · testes · `c.result={...structuredClone(calculated),p:{...calculated.p,operation:'rough'}};c.editingDirty=true;assert.equal(c.saveOperation(),false);` · I□ V□ F□ R□

## [tests/auto/core/operation-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs)

- [ ] **OPR-83E8D778724A** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L317) · `rough` — CAM-rough · testes · `const profiles=Object.fromEntries(['face','rough','adaptive3d','contours2d','profile2d','parallel'].map(op=›[op,{...baseline}]));` · I□ V□ F□ R□

## [tests/auto/core/planar-wall-clearance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-wall-clearance.test.mjs)

- [ ] **OPR-A27E26E4C837** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-wall-clearance.test.mjs#L18) · `rough` — CAM-rough · testes · `const p={...params,operation:'rough',diameter:6,flute:12,shankDiameter:6,depth:2,allowance:wall},paths=[],r=p.diameter/2,box=expand(island,wall),pitch=.2;` · I□ V□ F□ R□
- [ ] **OPR-6CEC44961F93** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-wall-clearance.test.mjs#L114) · `rough` — CAM-rough · testes · `const externalTool={...externalP,operation:'rough',diameter:6,flute:12,shankDiameter:6},externalPaths=[];` · I□ V□ F□ R□

## [tests/auto/core/planar-wall-dependencies.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-wall-dependencies.test.mjs)

- [ ] **OPR-654055F053B2** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-wall-dependencies.test.mjs#L7) · `rough` — CAM-rough · testes · `const base={operation:'rough',tool:'flat',diameter:.4,flute:10,flutes:2,reach:20,resolution:.5,step:.25,feed:1200,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,m…` · I□ V□ F□ R□

## [tests/auto/core/plugin-rotary.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs)

- [ ] **OPR-F2CD3A7A7E6A** · F5 · P0 · L[231](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L231) · `rough` — CAM-rough · testes · `assert.deepEqual(proposedEditors(response,['rough','model']),['rough','model']);` · I□ V□ F□ R□
- [ ] **OPR-48C9AE12E7A1** · F5 · P0 · L[233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L233) · `rough` — CAM-rough · testes · `for(const item of [['trace','trace'],['rough','external'],['M30'],{id:'drill'}])` · I□ V□ F□ R□
- [ ] **OPR-D0046927F558** · F5 · P0 · L[234](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L234) · `rough` — CAM-rough · testes · `assert.throws(()=›proposedEditors({kind:'message',text:JSON.stringify(item)},['trace','rough','drill']));` · I□ V□ F□ R□

## [tests/auto/core/preset-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs)

- [ ] **OPR-148164004980** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L70) · `rough` — CAM-rough · testes · `if(['rough','adaptive3d','profile2d'].includes(operation))assert.equal(proposal.changes.depth,6);else assert.equal(Object.hasOwn(proposal.changes,'depth'),false);` · I□ V□ F□ R□
- [ ] **OPR-E223BCBCBB77** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L228) · `rough` — CAM-rough · testes · `if(['rough','adaptive3d','profile2d'].includes(operation))assert.equal(proposal.changes.depth,Math.round(settings.depthPercent*.04*1e4)/1e4);else assert.equal(Obje…` · I□ V□ F□ R□
- [ ] **OPR-7499DBBDADB8** · F5 · P0 · L[284](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L284) · `rough` — CAM-rough · testes · `for(const operation of ['rough','parallel']){const proposed=presetProposal(actual,target(actual,operation),{tools});assert.equal(proposed.blocked,undefined);for(co…` · I□ V□ F□ R□

## [tests/auto/core/program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/program.test.mjs)

- [ ] **OPR-DBF434357C40** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/program.test.mjs#L9) · `rough` — CAM-rough · testes · `{name:'Desbaste',toolNumber:1,result:generate(model,{...p,operation:'rough',allowance:.5,limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'model-bottom',lim…` · I□ V□ F□ R□

## [tests/auto/core/stock-margins.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs)

- [ ] **OPR-C1C41F1AD979** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L9) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough','face'])for(const direction of ['x','y'])for(const originAxis of ['x+','y+']){` · I□ V□ F□ R□

## [tests/auto/core/surface-resolution.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/surface-resolution.test.mjs)

- [ ] **OPR-D133C76193FA** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/surface-resolution.test.mjs#L24) · `rough` — CAM-rough · testes · `for(const variant of [{tool:'flat'},{tool:'ball'},{tool:'tapered-ball'},{operation:'rough',tool:'flat'}]){const r=generate(ridge,{...p,diameter:2,flute:20,taperAng…` · I□ V□ F□ R□

## [tests/auto/core/tolerance-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs)

- [ ] **OPR-E3B443C5CEBB** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L88) · `rough` — CAM-rough · testes · `const legacyFixtures=[['parallel',plane,base],['rough',plane,{...base,operation:'rough'}],['face',frame,faceP],['contours2d',demoContours2D(),contourP]];` · I□ V□ F□ R□
- [ ] **OPR-97830CAB7044** · F5 · P0 · L[111](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L111) · `rough` — CAM-rough · testes · `if(name==='parallel'¦¦name==='rough'){` · I□ V□ F□ R□
- [ ] **OPR-42ABCB10ED08** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L112) · `rough` — CAM-rough · testes · `const alongX=(p.direction==='x')!==['y+','y-'].includes(result.origin.axisX),axis=alongX?0:1,cross=1-axis,lanes=Math.ceil(model.size[cross]/p.step)+1,levels=name==…` · I□ V□ F□ R□
- [ ] **OPR-021F9E9EF71F** · F5 · P0 · L[141](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L141) · `rough` — CAM-rough · testes · `for(const [operation,tool,budget] of [['parallel','flat',2000],['parallel','ball',2000],['rough','flat',5000]]){` · I□ V□ F□ R□
- [ ] **OPR-F7D9DE7F8DCF** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L176) · `rough` — CAM-rough · testes · `const rough=generate(curve,{...base,...adaptive,operation:'rough',tool:'ball',originAxis:'x+'});meshContract(rough);assertProfileProtection(rough,curve);` · I□ V□ F□ R□

## [tests/auto/core/zero-axes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/zero-axes.test.mjs)

- [ ] **OPR-1D231237E3EA** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/zero-axes.test.mjs#L20) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough','face']){const r=generate(model,{...p,originAxis:axis,operation}),baseline=generate(model,{...p,operation,direction:axis…` · I□ V□ F□ R□

## [tests/auto/kernel/conventional-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/conventional-kernel-parity.test.mjs)

- [ ] **OPR-237A9F184B6F** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/conventional-kernel-parity.test.mjs#L33) · `rough` — CAM-rough · testes · `{operation:'rough',meshMode:'fixed',tool:'ball',direction:'y'},` · I□ V□ F□ R□
- [ ] **OPR-34B4B2EDCC8E** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/conventional-kernel-parity.test.mjs#L34) · `rough` — CAM-rough · testes · `{operation:'rough',meshMode:'adaptive',meshTolerance:.12,tool:'flat'}` · I□ V□ F□ R□

## [tests/auto/kernel/link-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs)

- [ ] **OPR-6D0A458C8446** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L61) · `rough` — CAM-rough · testes · `assert.ok(replay({...p,operation:'rough'}).links.localRetracts›0);` · I□ V□ F□ R□
- [ ] **OPR-A761A18E321B** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L70) · `rough` — CAM-rough · testes · `const limited=replay({...base,operation:'rough',diameter:1.2},diagonal);` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-app.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs)

- [ ] **OPR-E5232D65945B** · F5 · P0 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L154) · `rough` — CAM-rough · testes · `error(await h.call('add_operation',{...h.target(),operation:'rough',parameters:{depth:100}}),'INVALID_ARGUMENT');` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs)

- [ ] **OPR-69B6194216B5** · F5 · P0 · L[451](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L451) · `rough` — CAM-rough · testes · `const first={id:1,name:'Rough',toolNumber:1,parameters:{...base,operation:'rough'},result:{paths:[[[0,0,-1],[1,0,-1]]]},selected:false};` · I□ V□ F□ R□

## [tests/auto/projects/project-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-session.test.mjs)

- [ ] **OPR-8BCDEEF6E823** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-session.test.mjs#L81) · `rough` — CAM-rough · testes · `c.entries=[{id:1,name:'Desbaste pendente',toolNumber:1,parameters:{...base,operation:'rough',tool:'flat'},result:null},{id:2,name:'Cavidade pendente',toolNumber:2,…` · I□ V□ F□ R□
- [ ] **OPR-20456D582CA7** · F5 · P0 · L[201](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-session.test.mjs#L201) · `rough` — CAM-rough · testes · `const rough={...base,operation:'rough',tool:'flat'},planar={...base,operation:'contours2d',tool:'flat',contourHeight:'previous'};` · I□ V□ F□ R□

## [tests/auto/projects/project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs)

- [ ] **OPR-801BF6853E91** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L12) · `rough` — CAM-rough · testes · `const state={name:'Peça com cavidades',modelName:'Peça.stl',originalModel:model,rotation:[20,-15,30],setup:{marginX:1,marginY:2,bottomMargin:0,top:0,originRef:'sto…` · I□ V□ F□ R□
- [ ] **OPR-7C684B7B504E** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L176) · `rough` — CAM-rough · testes · `for(const version of [1,PROJECT_VERSION])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/projects/rest-machining-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs)

- [ ] **OPR-4897160F1D52** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs#L19) · `rough` — CAM-rough · testes · `for(const operation of ['face','rough','parallel','contours2d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/projects/roughing-3d-order.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs)

- [ ] **OPR-CF5FF1B3C961** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L58) · `rough` — CAM-rough · testes · `for(const operation of ['adaptive2d','parallel','profile2d','face','rough']){` · I□ V□ F□ R□

## [tests/auto/projects/smoothing-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs)

- [ ] **OPR-B31F2705CC6A** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs#L24) · `rough` — CAM-rough · testes · `for(const operation of ['face','rough','adaptive3d','contours2d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/projects/startup-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/startup-project.test.mjs)

- [ ] **OPR-1081B4779FEE** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/startup-project.test.mjs#L36) · `rough` — CAM-rough · testes · `const backupState={name:'Trabalho anterior',modelName:'Malha anterior.stl',originalModel:backupModel,rotation:[0,0,45],setup:{marginX:2,marginY:1,top:.5,bottomMarg…` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-demo.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-demo.test.mjs)

- [ ] **OPR-AA36648B6067** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-demo.test.mjs#L76) · `rough` — CAM-rough · testes · `return {...result,p,modelSize:model.size,rotaryId:roughing?'rough':'finish'};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-finish-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-project.test.mjs)

- [ ] **OPR-F34A902B6148** · F5 · P0 · L[145](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-project.test.mjs#L145) · `rough` — CAM-rough · testes · `for(const patch of [{tool:'flat'},{operation:'rough'},{areaMode:'faces'},{areaFaces:[0]},{rotaryAngle:0},` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-region-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-region-plan.test.mjs)

- [ ] **OPR-88AD5F9B8995** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-region-plan.test.mjs#L26) · `rough` — CAM-rough · testes · `rotaryId:rough?'rough':'finish',rotarySources:[],paths,surfaceStats:{regions:structuredClone(regions)}}};` · I□ V□ F□ R□
- [ ] **OPR-A7D1E90A3061** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-region-plan.test.mjs#L110) · `rough` — CAM-rough · testes · `finish.result.rotarySources=['rough'];` · I□ V□ F□ R□

## [tests/auto/safety/fixture-paths.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs)

- [ ] **OPR-62226F8ED50F** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs#L27) · `rough` — CAM-rough · testes · `const rough=manual([[[0,6,-1],[20,6,-1]],[[0,0,-1],[20,0,-1]],[[0,6,-2],[4,6,-2]],[[0,0,-2],[20,0,-2]]],{operation:'rough'});` · I□ V□ F□ R□

## [tests/auto/simulation/dovetail-male.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/dovetail-male.test.mjs)

- [ ] **OPR-AB232F599BC0** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/dovetail-male.test.mjs#L15) · `rough` — CAM-rough · testes · `const rough={p:flat,paths:roughPaths,modelSize,jointStage:'rough'};` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets-operation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs)

- [ ] **OPR-A8927177450B** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L48) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-210E636A1961** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L50) · `rough` — CAM-rough · testes · `const forbidden=['operation','tool','libraryToolId','diameter','flute','flutes','reach','taperAngle','safe','top','originX','areaFaces','allowance','faceZ','limitB…` · I□ V□ F□ R□
- [ ] **OPR-5754244804CB** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L54) · `rough` — CAM-rough · testes · `for(const [key,value] of [['feed',3000.001],['plunge',3000.001],['rpm',24000.001],[operation==='adaptive3d'?'adaptiveLoad':'step',3.201],...(['rough','adaptive3d',…` · I□ V□ F□ R□
- [ ] **OPR-A8927177450B-2** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L61) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-6FC755CD8CB6** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L62) · `rough` — CAM-rough · testes · `const h=harness(operation),changes={feed:3000,plunge:3000,rpm:24000,[operation==='adaptive3d'?'adaptiveLoad':'step']:3.2,...(['rough','adaptive3d','profile2d'].inc…` · I□ V□ F□ R□
- [ ] **OPR-A8927177450B-3** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L80) · `rough` — CAM-rough · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-5CBA01B12726** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L103) · `rough` — CAM-rough · testes · `const tool=defaultLibraryTools()[0],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-601093FD33B4** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L114) · `rough` — CAM-rough · testes · `assert.equal(proposal.changes.depth,['rough','adaptive3d','profile2d'].includes(operation)?tool.diameter*profile.depthPercent/100:undefined);` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-ui.test.mjs)

- [ ] **OPR-E45C9E70D7A5** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-ui.test.mjs#L56) · `rough` — CAM-rough · testes · `h.current.operation='rough';h.ui.refresh();assert.equal(h.requests.at(-1).p.operation,'rough');assert.equal(h.applications.length,1);` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs)

- [ ] **OPR-006180D412F5** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L5) · `rough` — CAM-rough · testes · `const materials=['softwood','plywood','hardwood','aluminum'],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-0758CFA33B0C** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L52) · `rough` — CAM-rough · testes · `const valid=!(tool==='tapered-ball'&&material==='aluminum')&&(tool==='flat'¦¦['rough','parallel'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-73FAA11D137A** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L58) · `rough` — CAM-rough · testes · `if(['rough','adaptive3d','profile2d'].includes(operation))close(result.changes.depth,p.diameter*1.5,'150% axial mapping');` · I□ V□ F□ R□
- [ ] **OPR-337C0CD94E18** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L83) · `rough` — CAM-rough · testes · `for(const operation of ['rough','adaptive3d','profile2d']){` · I□ V□ F□ R□
- [ ] **OPR-3CDFA652DAB3** · F5 · P0 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L130) · `rough` — CAM-rough · testes · `const proposal=getMaterialPreset('graphite',{...p,operation}),valid=!!operation&&(tool==='flat'¦¦['rough','parallel'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-4E56A427D8B7** · F5 · P0 · L[135](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L135) · `rough` — CAM-rough · testes · `for(const operation of tool==='flat'?operations:['rough','parallel']){` · I□ V□ F□ R□

## [tests/auto/simulation/simulation-quality.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-quality.test.mjs)

- [ ] **OPR-093843B7AC39** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-quality.test.mjs#L44) · `rough` — CAM-rough · testes · `const small={...result,p:{...p,diameter:.8,step:.1,resolution:1},paths:[[[0,1.5,-1.5],[12,1.5,-1.5]]]},rough={...result,p:{...p,operation:'rough',tool:'flat',diame…` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-D4E0DED3D35A** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L59) · `rough` — CAM-rough · testes · `for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-A79C6908A7D2** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `rough` — CAM-rough · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-7043D76EF775** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `rough` — CAM-rough · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-7C14839AD616** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L112) · `rough` — CAM-rough · testes · `for(const operation of ['profile2d','contours2d','trace','parallel','rough','adaptive3d'])` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-5524D3A9C866** · F5 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L124) · `rough` — CAM-rough · testes · `for(const op of ['face','rough','adaptive3d','contours2d'])assert.equal(defaultToolForOperation(presets,op).id,presets[0].id);` · I□ V□ F□ R□
- [ ] **OPR-C4252F552028** · F5 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L128) · `rough` — CAM-rough · testes · `for(const op of ['face','rough','adaptive3d','contours2d'])assert.deepEqual(defaultToolForOperation([renumberedDefault,numberedFlat],op),numberedFlat,'T1 takes pre…` · I□ V□ F□ R□

## [tests/auto/tools/tool-reach.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs)

- [ ] **OPR-6A4A88071D58** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs#L52) · `rough` — CAM-rough · testes · `for(const operation of ['rough','adaptive3d'])assert.throws(()=›generate(model,{...base,operation,depth:16}),/camada.*(?:Corte útil¦comprimento de corte)/);` · I□ V□ F□ R□
- [ ] **OPR-17C1E2190FA2** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-reach.test.mjs#L54) · `rough` — CAM-rough · testes · `const rough=generate(model,{...base,operation:'rough',meshMode,meshTolerance:.1});assert.ok(rough.paths.length);` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-DCEEB8CE96B1** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L41) · `rough` — CAM-rough · testes · `const operationIds=['face','rough','adaptive3d','contours2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-03A078668296** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L69) · `rough` — CAM-rough · testes · `h.submit();assert.equal(h.node('message').dataset.kind,'success');const saved=savedRecord(h,selected.id);assert.equal(profile(saved).feed,2222);assert.equal(profil…` · I□ V□ F□ R□
- [ ] **OPR-1D9BF300E6E2** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L84) · `rough` — CAM-rough · testes · `h.ui.edit(custom.id);h.select('operation','face');h.edit('feed',1900);h.submit();const revised=savedRecord(h,custom.id);assert.equal(profile(revised,'face').feed,1…` · I□ V□ F□ R□
- [ ] **OPR-E4AF7BD92CDC** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L94) · `rough` — CAM-rough · testes · `const manual=harness({coneNumber:9});manual.current.operation='parallel';manual.choose(manual.tools[2].id,'aluminum');manual.select('operation','rough');manual.edi…` · I□ V□ F□ R□
- [ ] **OPR-B09B2EBA540F** · F5 · P0 · L[179](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L179) · `rough` — CAM-rough · testes · `for(const operation of ['face','rough','contours2d'])assert.deepEqual(profile(saved,operation),profile(record,operation));` · I□ V□ F□ R□

## [tests/auto/ui/smoothing-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs)

- [ ] **OPR-3060093BE9D9** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L14) · `rough` — CAM-rough · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/ui/workspace-navigation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs)

- [ ] **OPR-B4AA44DCB4DD** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L117) · `rough` — CAM-rough · testes · `assert.deepEqual(ribbon.children.filter(item=›item.dataset.rotaryAction).map(item=›item.dataset.rotaryAction),['rough','model','relief','trace']);` · I□ V□ F□ R□

## [tests/browser/rotary-guide-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs)

- [ ] **OPR-CA7A32840979** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L108) · `rough` — CAM-rough · testes · `await checkMenu(labels[2],['rough','model','relief','trace']);await visible('panel-stock');` · I□ V□ F□ R□
- [ ] **OPR-9F22E2A77048** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L114) · `rough` — CAM-rough · testes · `assert.deepEqual(await actions(),['rough','model','relief','trace']);assert(!await normal());` · I□ V□ F□ R□
- [ ] **OPR-6B28C5B575DF** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L117) · `rough` — CAM-rough · testes · `for(const key of ['rough','model','relief','trace']){` · I□ V□ F□ R□
- [ ] **OPR-931994C6BED4** · F5 · P0 · L[148](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L148) · `rough` — CAM-rough · testes · `await checkMenu(labels[2],['rough','model']);assert(!await normal());` · I□ V□ F□ R□
- [ ] **OPR-F2E408EE9F68** · F5 · P0 · L[172](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L172) · `rough` — CAM-rough · testes · `assert.deepEqual(await actions(),['rough','model']);assert(!await normal());` · I□ V□ F□ R□
