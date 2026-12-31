# Mapa operacoes · 856 a 1140 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [tests/browser/rotary-guide-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs)

- [ ] **OPR-483961BC7014** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L108) · `trace` — CAM-trace · testes · `await checkMenu(labels[2],['rough','model','relief','trace']);await visible('panel-stock');` · I□ V□ F□ R□
- [ ] **OPR-F7CB700EC9E7** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L114) · `trace` — CAM-trace · testes · `assert.deepEqual(await actions(),['rough','model','relief','trace']);assert(!await normal());` · I□ V□ F□ R□
- [ ] **OPR-E36B15CD0EBE** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L117) · `trace` — CAM-trace · testes · `for(const key of ['rough','model','relief','trace']){` · I□ V□ F□ R□
- [ ] **OPR-1681A89D7536** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L119) · `trace` — CAM-trace · testes · `await click('ribbon-active-'+key);const trace=key==='trace';` · I□ V□ F□ R□
- [ ] **OPR-31E79FF7F015** · F5 · P0 · L[236](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L236) · `trace` — CAM-trace · testes · `await checkMenu(labels[0],['trace','profile2d']);await checkActions(false);` · I□ V□ F□ R□
- [ ] **OPR-69CD87BC593A** · F5 · P0 · L[245](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L245) · `trace` — CAM-trace · testes · `await checkMenu(labels[0],['contours2d','vcarve','trace','profile2d']);` · I□ V□ F□ R□
- [ ] **OPR-89D5CCF0DBE2** · F5 · P0 · L[248](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L248) · `trace` — CAM-trace · testes · `await checkMenu(labels[0],['trace','profile2d']);` · I□ V□ F□ R□
- [ ] **OPR-F3000DF21DA7** · F5 · P0 · L[249](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L249) · `trace` — CAM-trace · testes · `await page.locator('#workbench-operations › [data-cam-help="trace"]').click();` · I□ V□ F□ R□
- [ ] **OPR-0F27618468A0** · F5 · P0 · L[250](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L250) · `trace` — CAM-trace · testes · `assert.equal((await state()).operation,'trace');` · I□ V□ F□ R□

## [tests/browser/rotary-output-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-output-browser.cjs)

- [ ] **OPR-2879A0BBA46F** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-output-browser.cjs#L13) · `trace` — CAM-trace · testes · `for(const [kind,index] of [['indexed',3],['trace',4]])for(const variant of ['bare','no-jaws','complete','no-holder','collision']){` · I□ V□ F□ R□

## [tests/browser/rotary-trace-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-trace-browser.cjs)

- [ ] **OPR-A6E924382E0D** · F5 · P0 · L[46](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-trace-browser.cjs#L46) · `trace` — CAM-trace · testes · `assert.deepEqual(await page.locator('.ribbon [data-rotary-action]:visible:enabled').evaluateAll(ns=›ns.map(n=›n.dataset.rotaryAction)),['trace']);` · I□ V□ F□ R□

## [tests/browser/svg-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/svg-portable.cjs)

- [ ] **OPR-B16FFCF21BA7** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/svg-portable.cjs#L67) · `trace` — CAM-trace · testes · `const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'trace',tool:'vbit',depth:.4,areaMode:'dxf-profile',dxfProfileIds:dxfPaths(model.dxf).map(p…` · I□ V□ F□ R□

## [tests/browser/vector-reedit-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-reedit-portable.cjs)

- [ ] **OPR-1E8F5E451486** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-reedit-portable.cjs#L60) · `trace` — CAM-trace · testes · `await page.locator('#workbench-operations › [data-cam-help="trace"]').click();` · I□ V□ F□ R□
- [ ] **OPR-C09A01D706AD** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-reedit-portable.cjs#L74) · `trace` — CAM-trace · testes · `await page.waitForFunction(()=›result?.p.operation==='trace'&&result.paths.length===1&&!worker,null,{timeout:60000});` · I□ V□ F□ R□

## [tests/browser/vector-studio-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-studio-portable.cjs)

- [ ] **OPR-6D851921FB55** · F5 · P0 · L[99](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-studio-portable.cjs#L99) · `trace` — CAM-trace · testes · `const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'trace',dxfProfileIds:dxfPaths(model.dxf).map(q=›q.id),areaMode:'dxf-profile',depth:.4,safe…` · I□ V□ F□ R□

## [tests/qualification/plugin-host.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/qualification/plugin-host.mjs)

- [ ] **OPR-6273C68548A2** · F5 · P0 · L[139](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/qualification/plugin-host.mjs#L139) · `trace` — CAM-trace · testes · `const request=JSON.parse((await run(pcb,'trace',null)).text);` · I□ V□ F□ R□

## [cam-core/src/parallel.rs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/cam-core/src/parallel.rs)

- [ ] **OPR-A08B04463086** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/cam-core/src/parallel.rs#L292) · `parallel` — CAM-parallel · fonte · `SURFACE.with_borrow_mut(¦s¦ f(s.as_mut().expect("parallel surface not initialized")))` · I□ V□ F□ R□

## [sdk/plugins/example/editors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js)

- [ ] **OPR-A4E941723D52** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js#L4) · `parallel` — CAM-parallel · fonte · `return {kind:'message',text:JSON.stringify(['face','contours2d','profile2d','adaptive3d','parallel',` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-48FDC0160238** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L228) · `parallel` — CAM-parallel · fonte · `const $=id=›document.getElementById(id),ids=['silhouetteSide','libraryToolId','faceSelectionMode','faceAngle','pathControl','meshMode','meshTolerance','adaptiveLoa…` · I□ V□ F□ R□
- [ ] **OPR-A74C9282002E** · F5 · P0 · L[353](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L353) · `parallel` — CAM-parallel · fonte · `function readParameters(){const p={operation};if($('tool').value==='form')p.formProfile=structuredClone($('tool').formProfile);for(const id of ids)if((id!=='barrel…` · I□ V□ F□ R□
- [ ] **OPR-1EACFB207F18** · F5 · P0 · L[361](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L361) · `parallel` — CAM-parallel · fonte · `}if(operation==='face'){p.faceMultiPass=$('faceMultiPass').checked;if(!p.faceMultiPass&&(!Number.isInteger(p.faceExtraPasses)¦¦p.faceExtraPasses‹1¦¦p.faceExtraPass…` · I□ V□ F□ R□
- [ ] **OPR-3BFB765BB561** · F5 · P0 · L[386](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L386) · `parallel` — CAM-parallel · fonte · `if(operation==='parallel'&&typeof cylTrace!=='undefined'&&cylTrace?.surface.current()){` · I□ V□ F□ R□
- [ ] **OPR-D73ADEF86DA8** · F5 · P0 · L[416](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L416) · `parallel` — CAM-parallel · fonte · `if(p.tool==='form'&&['parallel','zContour'].includes(operation)&&typeof formFinishUI!=='undefined')Object.assign(p,formFinishUI?.read());` · I□ V□ F□ R□
- [ ] **OPR-430267881D07** · F5 · P0 · L[502](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L502) · `parallel` — CAM-parallel · fonte · `$('smoothPath').parentElement.hidden=p.operation==='parallel'&&p.tool==='form';` · I□ V□ F□ R□
- [ ] **OPR-12EB6E82D158** · F5 · P0 · L[520](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L520) · `parallel` — CAM-parallel · fonte · `$(key).required=p.tool==='tap'¦¦p.tool==='threadMill'¦¦undercut¦¦faceMill¦¦lateral¦¦p.tool==='form'&&['parallel','zContour'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-ED779B32F535** · F5 · P0 · L[661](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L661) · `parallel` — CAM-parallel · fonte · `if($('tool').value==='form'&&['parallel','zContour'].includes(operation))prepareFormOperation();` · I□ V□ F□ R□
- [ ] **OPR-EB82A1904B3C** · F5 · P0 · L[734](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L734) · `parallel` — CAM-parallel · fonte · `$('parallelMultiLayer')?.addEventListener('change',()=›{if(operation==='parallel'){$('depthlabel').style.display=$('parallelMultiLayer').checked?'block':'none';$('…` · I□ V□ F□ R□
- [ ] **OPR-9B0B8B5BBAA6** · F5 · P0 · L[735](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L735) · `parallel` — CAM-parallel · fonte · `$('smoothPath').addEventListener('change',()=›{$('smoothing-tolerance-field').hidden=operation!=='parallel'¦¦!$('smoothPath').checked;invalidate();});` · I□ V□ F□ R□
- [ ] **OPR-D780DA3E92FE** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `parallel` — CAM-parallel · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-8EFF51B8E04D** · F5 · P0 · L[779](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L779) · `parallel` — CAM-parallel · fonte · `if((['zContour','scallop'].includes(p.operation)¦¦p.tool==='barrel'¦¦p.operation==='parallel'&&p.tool==='form')&&!p.zPrecleared&&!Object.hasOwn(p,'formRoughTool')){` · I□ V□ F□ R□
- [ ] **OPR-C256196DB807** · F5 · P0 · L[873](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L873) · `parallel` — CAM-parallel · fonte · `if(typeof cylTrace!=='undefined'&&cylTrace&&!post.inverseTime&&!projectRestoring&&(entries.some(isWrapped)¦¦operation==='trace'&&cylTrace.read()¦¦operation==='para…` · I□ V□ F□ R□
- [ ] **OPR-C6B9A6DC6F78** · F5 · P0 · L[1179](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1179) · `parallel` — CAM-parallel · fonte · `if(editingId===null&&draftPending&&(op!=='parallel'¦¦surface===(typeof cylTrace!=='undefined'&&cylTrace?.surface.operation()¦¦false))&&(op===operation¦¦op==='conto…` · I□ V□ F□ R□
- [ ] **OPR-1D2760A76943** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `parallel` — CAM-parallel · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-BD4B7896B8E5** · F5 · P0 · L[1385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1385) · `parallel` — CAM-parallel · fonte · `if($('parallelMultiLayer'))$('parallelMultiLayer').checked=p.operation==='parallel'&&p.parallelMultiLayer===true;` · I□ V□ F□ R□
- [ ] **OPR-0B237877D1E9** · F5 · P0 · L[1386](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1386) · `parallel` — CAM-parallel · fonte · `$('faceMultiPass').checked=!!p.faceMultiPass;$('restMachining').checked=p.operation==='adaptive3d'&&p.restMachining===true;$('smoothPath').checked=p.operation==='p…` · I□ V□ F□ R□
- [ ] **OPR-2B383DABA96A** · F5 · P0 · L[1406](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1406) · `parallel` — CAM-parallel · fonte · `selectedFaces=new Set(p.areaFaces??[]);cavitySelections=structuredClone(selectedCavities(p));profileTabPoints=structuredClone(p.profileTabPoints??[]);$('profileTab…` · I□ V□ F□ R□
- [ ] **OPR-05AAA292BE7C** · F5 · P0 · L[1482](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1482) · `parallel` — CAM-parallel · fonte · `if(operation==='parallel'&&$('areaMode').value==='faces'&&typeof parallelCADSelection!=='undefined'&¶llelCADSelection)return (model.assemblyParts?assemblyCAD(assem…` · I□ V□ F□ R□
- [ ] **OPR-C86075CC98B3** · F5 · P0 · L[1542](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1542) · `parallel` — CAM-parallel · fonte · `if(['parallel','zContour'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-6B81D0429A11** · F5 · P0 · L[1545](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1545) · `parallel` — CAM-parallel · fonte · `if(operation==='parallel')$('depthlabel').style.display='none';` · I□ V□ F□ R□
- [ ] **OPR-8C43900E4576** · F5 · P0 · L[1565](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1565) · `parallel` — CAM-parallel · fonte · `surface:['parallel','zContour'].includes(operation),` · I□ V□ F□ R□
- [ ] **OPR-C229BC4D3FAB** · F5 · P0 · L[1596](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1596) · `parallel` — CAM-parallel · fonte · `const custom=$('tool')?.value==='form'&&['trace','profile2d','parallel','zContour'].includes(operation),lateral=custom&&selectedLateralForm(),surface=custom&&['par…` · I□ V□ F□ R□
- [ ] **OPR-12A9BE2CB571** · F5 · P0 · L[1792](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1792) · `parallel` — CAM-parallel · fonte · `const sharedCAD=faces&&['adaptive3d','parallel','zContour','scallop'].includes(operation)&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)&&model.cadFa…` · I□ V□ F□ R□
- [ ] **OPR-9C86E92652E7** · F5 · P0 · L[1793](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1793) · `parallel` — CAM-parallel · fonte · `const cadParallel=faces&&operation==='parallel'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step);` · I□ V□ F□ R□
- [ ] **OPR-C15434B2DF75** · F5 · P0 · L[1839](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1839) · `parallel` — CAM-parallel · fonte · `if(faces&&operation==='parallel'&&projectSource?.format==='iges')$('area-message').textContent='Este arquivo IGES usa a malha importada para selecionar faces e cal…` · I□ V□ F□ R□
- [ ] **OPR-27437ECE5887** · F5 · P0 · L[1916](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1916) · `parallel` — CAM-parallel · fonte · `}else if($.guidance){$.walls?.reset();$.needs=operation==='parallel'?operationNeeds(readParameters(),null,null):[];}` · I□ V□ F□ R□
- [ ] **OPR-72E016D7A76F** · F5 · P0 · L[1929](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1929) · `parallel` — CAM-parallel · fonte · `!['zContour','scallop'].includes(operation)&&!(operation==='parallel'&&['barrel','form'].includes($('tool').value));` · I□ V□ F□ R□
- [ ] **OPR-7C769D58CE28** · F5 · P0 · L[2070](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2070) · `parallel` — CAM-parallel · fonte · `if(model.assemblyParts&&(tool?.tool??tool)==='form'&&(['parallel','zContour'].includes(op)¦¦isLateralForm(tool)))return false;` · I□ V□ F□ R□
- [ ] **OPR-67FB7A147266** · F5 · P0 · L[2412](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2412) · `parallel` — CAM-parallel · fonte · `if(['parallel','adaptive3d','zContour','scallop'].includes(operation)&&step&&mapped&&!parallelCADSelection?.length){` · I□ V□ F□ R□
- [ ] **OPR-EA06565E864C** · F5 · P0 · L[2415](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2415) · `parallel` — CAM-parallel · fonte · `if(operation==='parallel'&&step){pickParallelCADFace(hit);return;}` · I□ V□ F□ R□
- [ ] **OPR-F9089396BA56** · F5 · P0 · L[2444](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2444) · `parallel` — CAM-parallel · fonte · `if(p.operation!=='parallel')return undefined;` · I□ V□ F□ R□
- [ ] **OPR-B46F63D3BA26** · F5 · P0 · L[2920](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2920) · `parallel` — CAM-parallel · fonte · `if(typeof cylTrace!=='undefined'&&cylTrace&&(entries.some(isWrapped)¦¦operation==='trace'&&cylTrace.read()¦¦operation==='parallel'&&cylTrace.surface.current())){` · I□ V□ F□ R□
- [ ] **OPR-6B81D0429A11-2** · F5 · P0 · L[3249](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3249) · `parallel` — CAM-parallel · fonte · `if(operation==='parallel')$('depthlabel').style.display='none';` · I□ V□ F□ R□
- [ ] **OPR-CCC3A5B64651** · F5 · P0 · L[3278](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3278) · `parallel` — CAM-parallel · fonte · `const tool=$('tool').value,finishing=['parallel','zContour','scallop'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-AAA0A4E81597** · F5 · P0 · L[3284](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3284) · `parallel` — CAM-parallel · fonte · `const finishTool=finishing&&(operation==='parallel'?['flat','ball','tapered-ball','bull','tapered-flat','barrel','form'].includes(tool):` · I□ V□ F□ R□
- [ ] **OPR-FBB8134252E7** · F5 · P0 · L[3288](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3288) · `parallel` — CAM-parallel · fonte · `const allowPreclear=operation==='parallel'&&finishTool&&!['barrel','form'].includes(tool)&&!$('parallelMultiLayer')?.checked;` · I□ V□ F□ R□
- [ ] **OPR-DAB07D5AEDAE** · F5 · P0 · L[3289](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3289) · `parallel` — CAM-parallel · fonte · `const restrictedFinish=finishing&&(operation==='parallel'&&$('parallelMultiLayer')?.checked¦¦tool==='form'&&$('form-auto-rough')?.checked);` · I□ V□ F□ R□
- [ ] **OPR-B7324E6E7003** · F5 · P0 · L[3304](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3304) · `parallel` — CAM-parallel · fonte · `if(mode==='stock'&&operation!=='parallel'&&!zRegion)return [];` · I□ V□ F□ R□
- [ ] **OPR-228F1A1BA351** · F5 · P0 · L[3459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3459) · `parallel` — CAM-parallel · fonte · `return ['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'].filter(supportsRibbonOperation);` · I□ V□ F□ R□
- [ ] **OPR-F01CDD01919A** · F5 · P0 · L[3574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3574) · `parallel` — CAM-parallel · fonte · `applyNewOperationTool('parallel');` · I□ V□ F□ R□
- [ ] **OPR-6402EA7C56EE** · F5 · P0 · L[3629](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3629) · `parallel` — CAM-parallel · fonte · `startNewOperation('parallel',()=›{` · I□ V□ F□ R□
- [ ] **OPR-9008C3AA62BE** · F5 · P0 · L[4602](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4602) · `parallel` — CAM-parallel · fonte · `!jobModel.assemblyParts&&!p.assemblyIds&&['face','parallel','contours2d','drill'].includes(p.operation)){` · I□ V□ F□ R□

## [src/application/calculation-jobs.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/calculation-jobs.js)

- [ ] **OPR-F7631FA5D50C** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/calculation-jobs.js#L93) · `parallel` — CAM-parallel · fonte · `if(p?.operation!=='parallel'¦¦!['stock','silhouette','faces'].includes(p.areaMode??'stock'))return null;` · I□ V□ F□ R□

## [src/application/operation-report.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-report.js)

- [ ] **OPR-BE55748A225B** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-report.js#L16) · `parallel` — CAM-parallel · fonte · `if(p?.operation==='parallel'){` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-73668ACD395C** · F5 · P0 · L[202](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L202) · `parallel` — CAM-parallel · fonte · `if(op!=='parallel'¦¦!Array.isArray(p.cadParallelFaces)¦¦!p.cadParallelFaces.length¦¦p.areaFaces?.length)fail('wrongArea');` · I□ V□ F□ R□
- [ ] **OPR-15C13DC9E740** · F5 · P0 · L[448](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L448) · `parallel` — CAM-parallel · fonte · `}else if(p.operation==='parallel'){` · I□ V□ F□ R□

## [src/cam/2d/area.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/area.js)

- [ ] **OPR-D5C6393BA21C** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/area.js#L72) · `parallel` — CAM-parallel · fonte · `const cadTrim=p.operation==='parallel'&&mode==='faces'&&p.cadParallelFaces;` · I□ V□ F□ R□

## [src/cam/3d/form-prerough.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-prerough.js)

- [ ] **OPR-44336BC7FBC0** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-prerough.js#L21) · `parallel` — CAM-parallel · fonte · `if(!['parallel','zContour'].includes(p?.operation))throw invalid();` · I□ V□ F□ R□
- [ ] **OPR-332A86FB0747** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-prerough.js#L44) · `parallel` — CAM-parallel · fonte · `!key.startsWith('form')&&!key.startsWith('parallel')&&!omitted.has(key)));` · I□ V□ F□ R□

## [src/cam/3d/form-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-program.js)

- [ ] **OPR-B0F729A02055** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/form-program.js#L6) · `parallel` — CAM-parallel · fonte · `return p?.tool==='form'&&(p.operation==='parallel'¦¦p.operation==='zContour');` · I□ V□ F□ R□

## [src/cam/3d/parallel-grid.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js)

- [ ] **OPR-8C3BAEBAF0A7** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js#L5) · `parallel` — CAM-parallel · fonte · `export const parallelGridReplay=Symbol('parallel grid replay');` · I□ V□ F□ R□
- [ ] **OPR-5F689FAD3FCF** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js#L42) · `parallel` — CAM-parallel · fonte · `const reference=p.operation==='parallel'?'OFICINA_PARALLEL_JS':p.operation==='contours2d'?'OFICINA_POCKET_JS':` · I□ V□ F□ R□
- [ ] **OPR-08251331986E** · F5 · P0 · L[77](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js#L77) · `parallel` — CAM-parallel · fonte · `if(p.operation==='parallel'&&replay&&k.parallel_grid_heights)` · I□ V□ F□ R□

## [src/cam/3d/parallel-kernel.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-kernel.js)

- [ ] **OPR-0ED81CD8732D** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-kernel.js#L54) · `parallel` — CAM-parallel · fonte · `const reference=p.operation==='parallel'?'OFICINA_PARALLEL_JS':p.operation==='zContour'?'OFICINA_Z_CONTOUR_JS':` · I□ V□ F□ R□

## [src/cam/3d/parallel-loops.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-loops.js)

- [ ] **OPR-F86F5409C854** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-loops.js#L54) · `parallel` — CAM-parallel · fonte · `const {p,origin}=result;if(p.operation!=='parallel'¦¦p.tool==='form'¦¦index‹1¦¦typeof certify!=='function'¦¦!(p.step›0))return null;` · I□ V□ F□ R□
- [ ] **OPR-37F98ACDBC9E** · F5 · P0 · L[86](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-loops.js#L86) · `parallel` — CAM-parallel · fonte · `const source=result?.pathSmoothLinks?.[index];if(!source¦¦source.version!==1¦¦result.p?.operation!=='parallel'¦¦result.p.tool==='form'¦¦!origin¦¦index‹1)return nul…` · I□ V□ F□ R□

## [src/cam/3d/surface-resolution.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js)

- [ ] **OPR-9EB042BB8716** · F5 · P0 · L[162](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L162) · `parallel` — CAM-parallel · fonte · `const tick=(count=1)=›{stats.facetChecks+=count;if(p.operation!=='parallel'?stats.facetChecks›15000000:optionalStart!==null&&stats.facetChecks-optionalStart›150000…` · I□ V□ F□ R□
- [ ] **OPR-6D4A412E5656** · F5 · P0 · L[275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L275) · `parallel` — CAM-parallel · fonte · `const modelOracle=sharedOracle??createSurfaceOracle(model,p,progress),frame=p.operation==='parallel'?parallelFrame(p,origin):null,oblique=frame&&frame.along[0]!==0…` · I□ V□ F□ R□
- [ ] **OPR-C27846184DB7** · F5 · P0 · L[280](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L280) · `parallel` — CAM-parallel · fonte · `const layeredParallel=p.operation==='parallel'&&p.parallelMultiLayer===true,layerStep=layeredParallel?Math.floor(p.depth*1000+1e-8)/1000:p.depth;` · I□ V□ F□ R□
- [ ] **OPR-1DDB2A9B4B32** · F5 · P0 · L[281](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L281) · `parallel` — CAM-parallel · fonte · `const requestedTolerance=p.meshTolerance??.1,tolerance=requestedTolerance*(p.operation==='parallel'?.8:1),alongX=oblique?true:frame?frame.along[0]!==0:(p.direction…` · I□ V□ F□ R□
- [ ] **OPR-50111A1BA651** · F5 · P0 · L[283](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L283) · `parallel` — CAM-parallel · fonte · `if((p.operation!=='parallel'¦¦layeredParallel)&&(rows+1)*levels›175000)throw Error('Percurso excede 350 mil pontos. Aumente o passo lateral ou a camada.');` · I□ V□ F□ R□
- [ ] **OPR-3D1816BE355D** · F5 · P0 · L[290](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L290) · `parallel` — CAM-parallel · fonte · `const addPath=row=›{if(row.length‹2)return;points+=row.length;if(p.operation!=='parallel'&&points›350000)throw Error('Percurso por tolerância excede 350 mil pontos…` · I□ V□ F□ R□
- [ ] **OPR-01FA5DF2927F** · F5 · P0 · L[303](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L303) · `parallel` — CAM-parallel · fonte · `if(p.operation!=='parallel'¦¦layeredParallel)rowPlans[row]=plan;` · I□ V□ F□ R□
- [ ] **OPR-F2E2054C0AEA** · F5 · P0 · L[326](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L326) · `parallel` — CAM-parallel · fonte · `const parallelOrder=p.operation==='parallel'&&!layeredParallel?orderParallelPaths(paths):null;if(parallelOrder)paths=parallelOrder.paths;` · I□ V□ F□ R□
- [ ] **OPR-9FC4A169C4DC** · F5 · P0 · L[331](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-resolution.js#L331) · `parallel` — CAM-parallel · fonte · `const allowArcs=p.operation==='parallel'&&p.tool!=='form'&&!layeredParallel;` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-D3CE0BDB090A** · F5 · P0 · L[172](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L172) · `parallel` — CAM-parallel · fonte · `if(p.cadFaces!==undefined&&(!['adaptive3d','parallel','zContour','scallop'].includes(p.operation)¦¦p.areaMode!=='faces'¦¦p.areaFaces?.length¦¦p.cadParallelFaces!==…` · I□ V□ F□ R□
- [ ] **OPR-7A6D8EC17AE9** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L217) · `parallel` — CAM-parallel · fonte · `}if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode===…` · I□ V□ F□ R□
- [ ] **OPR-7B353D77071F** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L223) · `parallel` — CAM-parallel · fonte · `}if(p.safe‹=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','fac…` · I□ V□ F□ R□
- [ ] **OPR-2697FF399F00** · F5 · P0 · L[338](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L338) · `parallel` — CAM-parallel · fonte · `function generateUnrestricted(model,p,replay){validate(p,model);if(p.operation==='face')return generateFace(model,p);const origin=resolveOrigin(model.size,p),paral…` · I□ V□ F□ R□
- [ ] **OPR-8199F9C88748** · F5 · P0 · L[380](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L380) · `parallel` — CAM-parallel · fonte · `if(index‹1¦¦!['parallel','contours2d'].includes(result.p.operation))return false;` · I□ V□ F□ R□
- [ ] **OPR-7EDECD257002** · F5 · P0 · L[545](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L545) · `parallel` — CAM-parallel · fonte · `if(p.operation==='parallel'){` · I□ V□ F□ R□
- [ ] **OPR-D3112D323F58** · F5 · P0 · L[546](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L546) · `parallel` — CAM-parallel · fonte · `yield comment('parallel',angle(parallelFrame(p,origin).angle));` · I□ V□ F□ R□
- [ ] **OPR-8BDECFB35C52** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `parallel` — CAM-parallel · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□
- [ ] **OPR-27159B6ECA42** · F5 · P0 · L[1498](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1498) · `parallel` — CAM-parallel · fonte · `const parallelCAD=p.operation==='parallel'?jobContext?.parallelCAD:undefined;` · I□ V□ F□ R□
- [ ] **OPR-589560DEBF50** · F5 · P0 · L[1515](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1515) · `parallel` — CAM-parallel · fonte · `const keepBoundary=caps¦¦adaptive&&p.areaMode==='faces'?geometry=›{selection=geometry;}:p.operation==='parallel'&&leadProof?.fragments&&finishingOptions.precleared?` · I□ V□ F□ R□
- [ ] **OPR-B001AFC9E234** · F5 · P0 · L[1526](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1526) · `parallel` — CAM-parallel · fonte · `if(surfaceTolerance&&p.operation==='parallel')context.oracle=createSurfaceOracle(model,p,progress,parallelCAD,0,surfaceSort);` · I□ V□ F□ R□
- [ ] **OPR-FF14BC64AF93** · F5 · P0 · L[1539](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1539) · `parallel` — CAM-parallel · fonte · `if(p.operation==='parallel'&&!surfaceTolerance){const ordered=orderParallelPaths(result.paths);result.paths=ordered.paths;result.parallelOptimization=ordered.stats…` · I□ V□ F□ R□

## [src/cam/leads/finishing-leads.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/finishing-leads.js)

- [ ] **OPR-0701FD4734ED** · F5 · P0 · L[188](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/finishing-leads.js#L188) · `parallel` — CAM-parallel · fonte · `const manualParallel=p.operation==='parallel'&&!['form','barrel'].includes(p.tool);` · I□ V□ F□ R□

## [src/cam/leads/finishing-links.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/finishing-links.js)

- [ ] **OPR-7835DF2DFDCD** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/finishing-links.js#L88) · `parallel` — CAM-parallel · fonte · `const parallel=p.operation==='parallel'&&!['form','barrel'].includes(p.tool);` · I□ V□ F□ R□
- [ ] **OPR-565D64A4BC1F** · F5 · P0 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/finishing-links.js#L154) · `parallel` — CAM-parallel · fonte · `if(p.operation==='parallel'&&p.leads.precleared&&!['form','barrel'].includes(p.tool)&&!p.parallelMultiLayer)` · I□ V□ F□ R□

## [src/cam/leads/options.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js)

- [ ] **OPR-B223108DF983** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L13) · `parallel` — CAM-parallel · fonte · `return ['parallel','zContour','scallop'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-3A49E0649873** · F5 · P0 · L[142](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L142) · `parallel` — CAM-parallel · fonte · `p.leads?.precleared&&(p.operation!=='parallel'¦¦p.parallelMultiLayer¦¦['form','barrel'].includes(p.tool)))` · I□ V□ F□ R□

## [src/cam/local-links.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js)

- [ ] **OPR-E40468A6FE9F** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L23) · `parallel` — CAM-parallel · fonte · `if(p.operation==='adaptive3d'¦¦!transferReplay&&p.tool==='form'&&p.operation==='parallel'¦¦!paths?.length¦¦!origin)return result;` · I□ V□ F□ R□
- [ ] **OPR-D7311DCC793B** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L43) · `parallel` — CAM-parallel · fonte · `const connections=new Array(paths.length).fill(null),smoothConnections=new Array(paths.length).fill(null),frame=p.operation==='parallel'?parallelFrame(p,origin):nu…` · I□ V□ F□ R□
- [ ] **OPR-128C14312EA0** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L52) · `parallel` — CAM-parallel · fonte · `if(p.operation!=='parallel'¦¦!Number.isFinite(p.step))return false;` · I□ V□ F□ R□
- [ ] **OPR-2DC7EE496E60** · F5 · P0 · L[143](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L143) · `parallel` — CAM-parallel · fonte · `const loop=p.operation==='parallel'?createParallelLoop(result,index,certifyLoop):null;` · I□ V□ F□ R□
- [ ] **OPR-80018CA2D572** · F5 · P0 · L[193](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L193) · `parallel` — CAM-parallel · fonte · `if(!transferReplay&&p.operation==='parallel'){result.pathDirectLinks=connections;result.pathSmoothLinks=smoothConnections;}` · I□ V□ F□ R□

## [src/cam/path-smoothing.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/path-smoothing.js)

- [ ] **OPR-915D552E4DFE** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/path-smoothing.js#L11) · `parallel` — CAM-parallel · fonte · `if(p.operation!=='parallel')throw Error('Suavização do percurso está disponível no Paralelo 3D.');` · I□ V□ F□ R□

## [src/cam/rotary/rotary-collisions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-collisions.js)

- [ ] **OPR-78A7C55B305A** · F5 · P0 · L[398](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-collisions.js#L398) · `parallel` — CAM-parallel · fonte · `r.p.operation==='parallel'&&(r.p.rotaryFinish?.prepared===true¦¦r.p.rotaryFinish?.roughing===true¦¦r.p.rotaryFinish?.useRest===true&&r.surfaceStats?.restApplied===…` · I□ V□ F□ R□

## [src/cam/rotary/rotary-regions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-regions.js)

- [ ] **OPR-265F3ACB34B5** · F5 · P0 · L[414](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-regions.js#L414) · `parallel` — CAM-parallel · fonte · `if(!enabled¦¦operation!=='parallel'¦¦!model¦¦!settings.active())return null;` · I□ V□ F□ R□

## [src/cam/rotary/rotary-rest.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-rest.js)

- [ ] **OPR-7C2706A27440** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-rest.js#L78) · `parallel` — CAM-parallel · fonte · `if(q.operation!=='parallel'¦¦c.prepared===true¦¦rough&&!c.roughing¦¦` · I□ V□ F□ R□

## [src/cam/rotary/rotary-surface.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface.js)

- [ ] **OPR-33D85B246351** · F5 · P0 · L[595](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface.js#L595) · `parallel` — CAM-parallel · fonte · `if(!c¦¦p.operation!=='parallel'¦¦!['relief','model'].includes(c.mode)¦¦` · I□ V□ F□ R□

## [src/cam/rotary/rotary-trace-plan.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js)

- [ ] **OPR-A3DCAB4139F9** · F5 · P0 · L[319](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js#L319) · `parallel` — CAM-parallel · fonte · `const operation=finish?'parallel':'trace',key=finish?'rotaryFinish':'cylinderTrace',other=finish?'cylinderTrace':'rotaryFinish';` · I□ V□ F□ R□

## [src/cam/rotary/rotary-trace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js)

- [ ] **OPR-EF5919962ECC** · F5 · P0 · L[168](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js#L168) · `parallel` — CAM-parallel · fonte · `const editingFinish=operation==='parallel'&&!!surface.current();` · I□ V□ F□ R□

## [src/desktop/mcp-app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js)

- [ ] **OPR-E0209E79B667** · F5 · P0 · L[77](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L77) · `parallel` — CAM-parallel · fonte · `allowance:['parallel','contours2d','profile2d','face'].includes(strategy)?0:.4,areaMode:['contours2d','profile2d'].includes(strategy)?'silhouette':'stock',areaFace…` · I□ V□ F□ R□

## [src/desktop/mcp-schema.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js)

- [ ] **OPR-AE6C770CC6F4** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L19) · `parallel` — CAM-parallel · fonte · `export const MCP_STRATEGIES=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-C9B7F1FA1A86** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `parallel` — CAM-parallel · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **OPR-D878B551F969** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L48) · `parallel` — CAM-parallel · fonte · `const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];` · I□ V□ F□ R□

## [src/postprocessors/custom-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-motion.js)

- [ ] **OPR-C1F4B75A8102** · F5 · P0 · L[398](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-motion.js#L398) · `parallel` — CAM-parallel · fonte · `const p={operation:'parallel',tool:'flat',diameter:4,safe:16,top:10,feed:600,plunge:150,rpm:10000,flute:15,step:1,pathControl:'exact'};` · I□ V□ F□ R□

## [src/postprocessors/custom-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js)

- [ ] **OPR-34DA778C0904** · F5 · P0 · L[323](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js#L323) · `parallel` — CAM-parallel · fonte · `const origin={position:[0,0,0]},params={operation:'parallel',tool:n===1?'flat':'ball',diameter:4,flute:12,step:1,safe:5,top:0,feed:600,plunge:150,rpm:10000,meshTol…` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-75F9C83D1FA5** · F5 · P0 · L[226](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L226) · `parallel` — CAM-parallel · fonte · `if(!['adaptive3d','parallel'].includes(r.p.operation))for(const row of r.paths)nonContourPoints+=row.length;` · I□ V□ F□ R□

## [src/postprocessors/setup-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/setup-program.js)

- [ ] **OPR-921E7F86F8EC** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/setup-program.js#L73) · `parallel` — CAM-parallel · fonte · `if(!['adaptive3d','parallel'].includes(r.p.operation))for(const row of r.paths){` · I□ V□ F□ R□

## [src/projects/project-regions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js)

- [ ] **OPR-41800D3389C9** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L23) · `parallel` — CAM-parallel · fonte · `if(p.operation==='parallel'&&p.leads)delete p.leads.precleared;` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-38A6D562A601** · F5 · P0 · L[235](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L235) · `parallel` — CAM-parallel · fonte · `if(!f¦¦input.operation!=='parallel'¦¦!(input.tool==='ball'¦¦tapered¦¦rough&&input.tool==='flat')¦¦input.areaMode!=='stock'¦¦input.cylinderTrace¦¦` · I□ V□ F□ R□
- [ ] **OPR-9E4D4EC2D05E** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `parallel` — CAM-parallel · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-B0EE50D786FF** · F5 · P0 · L[644](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L644) · `parallel` — CAM-parallel · fonte · `if(Object.hasOwn(input,'parallelMultiLayer')){out.parallelMultiLayer=projectBool(input.parallelMultiLayer,'Múltiplas camadas');if(out.parallelMultiLayer&&out.opera…` · I□ V□ F□ R□
- [ ] **OPR-FDD716711323** · F5 · P0 · L[645](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L645) · `parallel` — CAM-parallel · fonte · `if(Object.hasOwn(input,'smoothPath')){out.smoothPath=projectBool(input.smoothPath,'Suavizar percurso');if(out.smoothPath&&out.operation!=='parallel')throw Error('S…` · I□ V□ F□ R□
- [ ] **OPR-2A1FB34FBE62** · F5 · P0 · L[742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L742) · `parallel` — CAM-parallel · fonte · `if(!['adaptive3d','parallel','zContour','scallop'].includes(out.operation)¦¦out.areaMode!=='faces'¦¦out.areaFaces?.length¦¦input.cadParallelFaces!==undefined¦¦!Arr…` · I□ V□ F□ R□
- [ ] **OPR-BB0ECEB8764D** · F5 · P0 · L[757](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L757) · `parallel` — CAM-parallel · fonte · `if(out.operation==='parallel'&&['barrel','form'].includes(out.tool)&&input.zPrecleared!==undefined)out.zPrecleared=projectBool(input.zPrecleared,'Desbaste prévio');` · I□ V□ F□ R□
- [ ] **OPR-EAA3A065ACE4** · F5 · P0 · L[766](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L766) · `parallel` — CAM-parallel · fonte · `if(out.operation!=='parallel'¦¦out.areaMode!=='faces'¦¦out.areaFaces?.length¦¦!Array.isArray(ids)¦¦ids.length›2000¦¦new Set(ids).size!==ids.length¦¦ids.some(id=›!v…` · I□ V□ F□ R□

## [src/safety/fixture-paths.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixture-paths.js)

- [ ] **OPR-3716EC30AE24** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixture-paths.js#L117) · `parallel` — CAM-parallel · fonte · `if(result.p.operation==='parallel'){` · I□ V□ F□ R□

## [src/safety/tool-reach-analysis.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/tool-reach-analysis.js)

- [ ] **OPR-851E094922BC** · F5 · P0 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/tool-reach-analysis.js#L130) · `parallel` — CAM-parallel · fonte · `const local={size:[1,1,Math.max(1,-pose[2]+shape.flute+shape.diameter+1)],triangles},p={...shape,operation:'parallel',allowance:-.004};` · I□ V□ F□ R□

## [src/simulation/simulation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js)

- [ ] **OPR-80917DBA928F** · F5 · P0 · L[301](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L301) · `parallel` — CAM-parallel · fonte · `if(p.operation==='parallel'&&Number.isFinite(p.step)&&p.step›0)requestedSpacing=Math.min(requestedSpacing,p.step/stepDivisor);` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-7B2557CAFEFC** · F5 · P0 · L[147](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L147) · `parallel` — CAM-parallel · fonte · `if(kind==='barrel')return operation==='parallel'¦¦operation==='zContour';` · I□ V□ F□ R□
- [ ] **OPR-11207A37894B** · F5 · P0 · L[148](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L148) · `parallel` — CAM-parallel · fonte · `if(kind==='form'&&(operation==='parallel'¦¦operation==='zContour')){` · I□ V□ F□ R□
- [ ] **OPR-8D19C540427C** · F5 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L155) · `parallel` — CAM-parallel · fonte · `return ['face','trace','profile2d','contours2d','adaptive3d','parallel','rough'].includes(operation);` · I□ V□ F□ R□

## [src/tools/material-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js)

- [ ] **OPR-AEF79B636939** · F5 · P0 · L[97](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L97) · `parallel` — CAM-parallel · fonte · `if(['parallel','contours2d'].includes(p.operation))notes.push('Acabamento pressupõe desbaste prévio. O passo lateral do preset influencia as marcas na superfície.'…` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-B558406522A5** · F5 · P0 · L[418](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L418) · `parallel` — CAM-parallel · fonte · `const parallel=['parallel','zContour','scallop'].includes(operation),preset=defaultLibraryTools()[parallel?1:0];` · I□ V□ F□ R□

## [src/ui/form-3d-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-3d-ui.js)

- [ ] **OPR-15F2419CCB51** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-3d-ui.js#L34) · `parallel` — CAM-parallel · fonte · `panel.hidden=!(p.tool==='form'&&['parallel','zContour'].includes(p.operation));` · I□ V□ F□ R□

## [src/ui/geometry-feedback.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js)

- [ ] **OPR-5093132F9E71** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L57) · `parallel` — CAM-parallel · fonte · `if(!['adaptive3d','zContour','scallop','parallel'].includes(operation))return;` · I□ V□ F□ R□

## [src/ui/help-content.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js)

- [ ] **OPR-D2DD1DE96CB1** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L29) · `parallel` — CAM-parallel · fonte · `parallel:{title:'Paralelo 3D',text:'Acaba a superfície com passadas no ângulo escolhido. Um passo lateral menor reduz marcas e aumenta o tempo. As curvas de ligaçã…` · I□ V□ F□ R□
- [ ] **OPR-49F9002CF45A** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L80) · `parallel` — CAM-parallel · fonte · `direction:{title:'Direção das passadas',text:'No Faceamento e Desbaste em camadas, escolhe se as linhas de corte seguem X ou Y do zero G54. O Paralelo 3D usa seu p…` · I□ V□ F□ R□
- [ ] **OPR-A9CAE3DC6A54** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L81) · `parallel` — CAM-parallel · fonte · `parallelAngle:{title:'Ângulo dos passes',text:'Orienta as linhas do Paralelo 3D em relação ao X do zero G54: 0° segue X, 90° segue Y e 45° cria passadas diagonais.…` · I□ V□ F□ R□

## [src/ui/help.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js)

- [ ] **OPR-2642678B71D9** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L50) · `parallel` — CAM-parallel · fonte · `if(info&&node.disabled&&['face','rough','adaptive3d','contours2d','parallel'].includes(node.dataset.op??node.dataset.camHelp))info={...info,text:info.text+' O tipo…` · I□ V□ F□ R□

## [src/ui/lead-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js)

- [ ] **OPR-FDCCDFD2DF9B** · F5 · P0 · L[282](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L282) · `parallel` — CAM-parallel · fonte · `get('finish-parallel').hidden=operation!=='parallel';` · I□ V□ F□ R□

## [src/ui/operation-needs.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js)

- [ ] **OPR-F6235DC00BD2** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js#L17) · `parallel` — CAM-parallel · fonte · `if((z¦¦scallop¦¦p.operation==='parallel'&&['barrel','form'].includes(p.tool))&&` · I□ V□ F□ R□

## [src/ui/region-picker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js)

- [ ] **OPR-5A2B23EABFC8** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L8) · `parallel` — CAM-parallel · fonte · `if(vector¦¦!['adaptive3d','zContour','scallop','parallel','profile2d','chamfer','contours2d','adaptive2d'].includes(op))return [];` · I□ V□ F□ R□

## [src/ui/tablet-shortcuts.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js)

- [ ] **OPR-6B89F118B224** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js#L6) · `parallel` — CAM-parallel · fonte · `const values=Array.isArray(saved)?saved:['contours2d','parallel'];` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-A0ED90C774E8** · F5 · P0 · L[437](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L437) · `parallel` — CAM-parallel · fonte · `['rough',{source:'model',icon:'adaptive3d'}],['model',{source:'model',icon:'parallel'}],` · I□ V□ F□ R□
- [ ] **OPR-144F569B13B7** · F5 · P0 · L[478](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L478) · `parallel` — CAM-parallel · fonte · `const indexedOperations=new Set(['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']);` · I□ V□ F□ R□
- [ ] **OPR-BCA7FD9D1FC9** · F5 · P0 · L[521](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L521) · `parallel` — CAM-parallel · fonte · `for(const [op,label,image] of [['adaptive3d','Desbaste 3D','adaptive3d'],['parallel','Paralelo 3D','parallel'],['zContour','Contorno 3D em Z','zContour'],['scallop…` · I□ V□ F□ R□
- [ ] **OPR-AB2CBA6D4EBD** · F5 · P0 · L[550](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L550) · `parallel` — CAM-parallel · fonte · `strategySync.push(()=›{inspect.hidden=!available('parallel');});` · I□ V□ F□ R□

## [src/workers/worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js)

- [ ] **OPR-4D70A092A4D9** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L60) · `parallel` — CAM-parallel · fonte · `data.p?.operation==='parallel'&&typeof key==='string'&&key.length›0&&key.length‹=8192;` · I□ V□ F□ R□

## [tests/auto/2d/area.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs)

- [ ] **OPR-D89375F42DC0** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs#L7) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',diameter:2,step:.5,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:1,top:1,tool:'flat',direc…` · I□ V□ F□ R□
- [ ] **OPR-6CA2E9CF27A5** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs#L9) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough','face'])for(const direction of ['x','y']){` · I□ V□ F□ R□
- [ ] **OPR-B56DBFE1A746** · F5 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs#L30) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough']){` · I□ V□ F□ R□

## [tests/auto/2d/dovetail.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/dovetail.test.mjs)

- [ ] **OPR-EF0A271D1B80** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/dovetail.test.mjs#L109) · `parallel` — CAM-parallel · testes · `{neckDiameter:11},{reach:10},{operation:'profile2d'},{operation:'parallel'},{rotaryAngle:0},{cylinderTrace:true}])` · I□ V□ F□ R□

## [tests/auto/2d/drilling.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs)

- [ ] **OPR-667EDFCBBF10** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs#L67) · `parallel` — CAM-parallel · testes · `assert.throws(()=›generate(demo(),{...p,operation:'parallel'}),/Brocas só podem/);` · I□ V□ F□ R□
- [ ] **OPR-FAD9F2FF04EB** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs#L68) · `parallel` — CAM-parallel · testes · `assert.throws(()=›gcode({...result,p:{...result.p,operation:'parallel'}}),/Brocas só podem/);` · I□ V□ F□ R□

## [tests/auto/2d/face-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs)

- [ ] **OPR-53247D8D9C68** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const strategies=['parallel','rough','face','contours2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-62B37C0A2388** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs#L52) · `parallel` — CAM-parallel · testes · `c.operation='parallel';const other=c.readParameters();for(const key of ['faceMultiPass','faceMarginX','faceMarginY','faceExtraPasses'])assert.equal(other[key],unde…` · I□ V□ F□ R□

## [tests/auto/2d/form-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs)

- [ ] **OPR-CB665ADE75E7** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs#L112) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','zContour'])` · I□ V□ F□ R□

## [tests/auto/2d/lead-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lead-motion.test.mjs)

- [ ] **OPR-FE4D66A64DBA** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lead-motion.test.mjs#L51) · `parallel` — CAM-parallel · testes · `for(const change of [{operation:'parallel'},{operation:'adaptive2d'},{rotaryAngle:0},{assemblyIds:['one']},{cylinderTrace:{}}])` · I□ V□ F□ R□

## [tests/auto/2d/profile-spoilboard.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs)

- [ ] **OPR-9DF56B0B6C83** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs#L82) · `parallel` — CAM-parallel · testes · `for(const operation of ['contours2d','adaptive3d','parallel','trace','face','drill'])assert.throws(()=›limits({operation}));` · I□ V□ F□ R□
- [ ] **OPR-39FFAD5FA811** · F5 · P0 · L[97](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs#L97) · `parallel` — CAM-parallel · testes · `incompatible.operations[0].parameters.operation='parallel';` · I□ V□ F□ R□

## [tests/auto/2d/profile-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs)

- [ ] **OPR-5393EBBA369F** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L27) · `parallel` — CAM-parallel · testes · `const strategies=['parallel','rough','face','contours2d','adaptive2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-864390979794** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L68) · `parallel` — CAM-parallel · testes · `for(const [op,bench] of [['profile2d','indexed'],['profile2d','continuous'],['parallel','xyz'],['drill','xyz']]){` · I□ V□ F□ R□
- [ ] **OPR-FBB81B5FDB71** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L83) · `parallel` — CAM-parallel · testes · `c.operation='parallel';const other=c.readParameters();assert.equal(other.profileTabs,undefined);assert.equal(other.profileTabPoints,undefined,'other operations nev…` · I□ V□ F□ R□
- [ ] **OPR-BFD7C842BC75** · F5 · P0 · L[134](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L134) · `parallel` — CAM-parallel · testes · `c.resetDraft();c.operation='parallel';c.updateProfileUI();assert.equal($('profile-geometry').hidden,true);assert.equal($('common-area-fields').hidden,false);assert…` · I□ V□ F□ R□

## [tests/auto/2d/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/roundover.test.mjs)

- [ ] **OPR-081D68CA5E59** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/roundover.test.mjs#L95) · `parallel` — CAM-parallel · testes · `assert.throws(()=›generate(box,{...profile,operation:'parallel',areaMode:'stock'}),/incompatível/);` · I□ V□ F□ R□

## [tests/auto/2d/slot-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/slot-operations.test.mjs)

- [ ] **OPR-FF8C462154F3** · F5 · P0 · L[152](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/slot-operations.test.mjs#L152) · `parallel` — CAM-parallel · testes · `for(const change of [{slotWidth:6},{slotWidth:12},{slotPrepared:false},{depth:2},{neckLength:3},{operation:'parallel'}])` · I□ V□ F□ R□

## [tests/auto/3d/barrel-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-contact.test.mjs)

- [ ] **OPR-9A478B5832D7** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-contact.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const p={...defaultBarrelTools()[0],operation:'parallel',zPrecleared:true,step:.8,resolution:.5,allowance:.1,safe:6,` · I□ V□ F□ R□

## [tests/auto/3d/barrel-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs)

- [ ] **OPR-3F60D800AD30** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L68) · `parallel` — CAM-parallel · testes · `for(const operation of ['zContour','parallel']){` · I□ V□ F□ R□
- [ ] **OPR-3E49495C0733** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L70) · `parallel` — CAM-parallel · testes · `if(operation==='parallel'){delete p.zRegion;delete p.zSlopeMin;delete p.zSlopeMax;}` · I□ V□ F□ R□
- [ ] **OPR-229A9D80B187** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L71) · `parallel` — CAM-parallel · testes · `const toolNumber=tool.toolNumber,name=operation==='parallel'?'Barril-Paralelo':'Barril-Z';` · I□ V□ F□ R□
- [ ] **OPR-C11132D212F5** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L98) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','zContour'])assert.throws(()=›generate(model,{...config,operation,zPrecleared:false}),/desbastada/);` · I□ V□ F□ R□
- [ ] **OPR-B96C6119B570** · F5 · P0 · L[99](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L99) · `parallel` — CAM-parallel · testes · `assert.throws(()=›generate(model,{...config,operation:'parallel',parallelMultiLayer:true}),/única camada/);` · I□ V□ F□ R□

## [tests/auto/3d/cavity-openings.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs)

- [ ] **OPR-CA07574BC6C1** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs#L57) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough','face','contours2d','adaptive3d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/3d/cavity-selection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs)

- [ ] **OPR-73FCB75C8F31** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs#L57) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:1,flute:12,step:.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:5,depth:3,allowance:0,marginX:0,marginY:0…` · I□ V□ F□ R□
- [ ] **OPR-128E9A18402A** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs#L60) · `parallel` — CAM-parallel · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□
- [ ] **OPR-F86366923A89** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs#L70) · `parallel` — CAM-parallel · testes · `const rough=outputs.find(x=›x.operation==='rough'&&x.meshMode==='fixed').result,parallel=outputs.find(x=›x.operation==='parallel'&&x.meshMode==='adaptive').result;` · I□ V□ F□ R□

## [tests/auto/3d/cavity-ui-state.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-ui-state.test.mjs)

- [ ] **OPR-114706E625E4** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-ui-state.test.mjs#L32) · `parallel` — CAM-parallel · testes · `operation:'parallel',profileTabPoints:[],pickingProfileTabs:false,` · I□ V□ F□ R□

## [tests/auto/3d/finishing-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-leads.test.mjs)

- [ ] **OPR-26EBFA81FE1F** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-leads.test.mjs#L22) · `parallel` — CAM-parallel · testes · `const parallel={...base,operation:'parallel',safe:12,depth:2,meshTolerance:.03,resolution:.5};` · I□ V□ F□ R□
- [ ] **OPR-31FC160C4EAB** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-leads.test.mjs#L292) · `parallel` — CAM-parallel · testes · `const options={enabled:true,in:{length:.1},...(p.operation==='parallel'?{precleared:true}:{})};` · I□ V□ F□ R□

## [tests/auto/3d/finishing-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs)

- [ ] **OPR-914D6C32C1B0** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs#L23) · `parallel` — CAM-parallel · testes · `const parallel={...base,operation:'parallel'};` · I□ V□ F□ R□

## [tests/auto/3d/form-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-contact.test.mjs)

- [ ] **OPR-269CFA8B8EFC** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-contact.test.mjs#L14) · `parallel` — CAM-parallel · testes · `shankDiameter:4,reach:15,operation:'parallel',allowance:.05,formProfile:{points,reference:'max',...extra}});` · I□ V□ F□ R□
- [ ] **OPR-67DD323AEEAD** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-contact.test.mjs#L22) · `parallel` — CAM-parallel · testes · `for(const op of ['parallel','zContour']){` · I□ V□ F□ R□

## [tests/auto/3d/form-prerough.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-prerough.test.mjs)

- [ ] **OPR-F2D24BEC7EB4** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-prerough.test.mjs#L11) · `parallel` — CAM-parallel · testes · `tool:'form',operation:'parallel',diameter:8,flute:9,reach:25,shankDiameter:6,feed:1200,plunge:250,rpm:17000,` · I□ V□ F□ R□

## [tests/auto/3d/form-program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-program.test.mjs)

- [ ] **OPR-7D82C690AAF9** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-program.test.mjs#L38) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','zContour'])test('Form · '+operation+' · two-tool relief, restore, edit and simulate the exported sequence',()=›{` · I□ V□ F□ R□
- [ ] **OPR-6AA20B06F2F4** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-program.test.mjs#L94) · `parallel` — CAM-parallel · testes · `const p={...finish('parallel'),...relief};` · I□ V□ F□ R□

## [tests/auto/3d/form-stock.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-stock.test.mjs)

- [ ] **OPR-8716413A3F27** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-stock.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const base={...setup,operation:'parallel',tool:'form',diameter:8,flute:9,reach:20,shankDiameter:6,flutes:2,` · I□ V□ F□ R□

## [tests/auto/3d/multi-cavity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs)

- [ ] **OPR-51BECD24DB89** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs#L71) · `parallel` — CAM-parallel · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□
- [ ] **OPR-0C0D678312F5** · F5 · P0 · L[105](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs#L105) · `parallel` — CAM-parallel · testes · `const a=generate(model,{...base,areaCavities:[left],operation:'parallel',meshMode}),b=generate(model,{...base,areaCavities:undefined,areaCavity:left,operation:'par…` · I□ V□ F□ R□
- [ ] **OPR-161AC23E2676** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs#L112) · `parallel` — CAM-parallel · testes · `const rough=outputs.find(x=›x.operation==='rough'&&x.meshMode==='fixed').result,parallel=outputs.find(x=›x.operation==='parallel'&&x.meshMode==='adaptive').result;` · I□ V□ F□ R□

## [tests/auto/3d/parallel-angle-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs)

- [ ] **OPR-A40271775C95** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L15) · `parallel` — CAM-parallel · testes · `const defaults={operation:'parallel',parallelAngle:0,direction:'x',tool:'ball',diameter:4,flute:15,flutes:2,reach:40,depth:2,step:.5,feed:1800,plunge:300,rpm:15000…` · I□ V□ F□ R□
- [ ] **OPR-4F6721692243** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L17) · `parallel` — CAM-parallel · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d',...extraStrategies].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-113537CA159C** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L18) · `parallel` — CAM-parallel · testes · `const c={operation:'parallel',editingId:null,editingDirty:false,draftPending:false,projectDefaultParameters:defaults,selectedFaces:new Set(),cavitySelections:[],pr…` · I□ V□ F□ R□
- [ ] **OPR-7EF51BE3F75B** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L39) · `parallel` — CAM-parallel · testes · `for(const b of strategies){b.click();assert.equal(c.$('parallel-angle-field').hidden,b.dataset.op!=='parallel');assert.equal(c.$('direction-field').hidden,!['face'…` · I□ V□ F□ R□
- [ ] **OPR-58855B201E90** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L40) · `parallel` — CAM-parallel · testes · `c.operation='parallel';` · I□ V□ F□ R□
- [ ] **OPR-9D779E6520F7** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L54) · `parallel` — CAM-parallel · testes · `c.applyNewOperationTool('parallel');assert.equal(c.readParameters().parallelAngle,before,'tool defaults do not silently reset a restored direction');` · I□ V□ F□ R□
- [ ] **OPR-17614EC9B247** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L56) · `parallel` — CAM-parallel · testes · `c.applyParameterInputs({...defaults,operation:'parallel',parallelMultiLayer:true,depth:2});` · I□ V□ F□ R□
- [ ] **OPR-FA71E3C6B08A** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L59) · `parallel` — CAM-parallel · testes · `c.applyParameterInputs({...defaults,operation:'parallel'});` · I□ V□ F□ R□
- [ ] **OPR-7C3685210BFA** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L66) · `parallel` — CAM-parallel · testes · `const text=operationOptimizationText({p:{operation:'parallel',parallelAngle:-315},links:{smoothLoops:8,loopArcs:6,directLinks:2,localRetracts:1},pathArcs:[[{plane:…` · I□ V□ F□ R□
- [ ] **OPR-6E172D1E19AE** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L68) · `parallel` — CAM-parallel · testes · `assert.match(operationOptimizationText({p:{operation:'parallel',direction:'y'}}),/Ângulo 90° em G54/);` · I□ V□ F□ R□
- [ ] **OPR-58855B201E90-2** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L78) · `parallel` — CAM-parallel · testes · `c.operation='parallel';` · I□ V□ F□ R□

## [tests/auto/3d/parallel-angle.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle.test.mjs)

- [ ] **OPR-72D02A429D0D** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:2,flute:20,reach:40,taperAngle:4.18,step:.7,resolution:.5,feed:1800,plunge:300,rpm:18000,safe:8,depth:2,allow…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-capacity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-capacity.test.mjs)

- [ ] **OPR-99B2B76AC142** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-capacity.test.mjs#L4) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18,step:.1,resolution:.5,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-extra-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-extra-links.test.mjs)

- [ ] **OPR-61C1BB1FC4C9** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-extra-links.test.mjs#L18) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:2,flute:12,reach:26,shankDiameter:2,step:.6,depth:.5,feed:800,plunge:150,rpm:15000,` · I□ V□ F□ R□

## [tests/auto/3d/parallel-grid-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs)

- [ ] **OPR-61751E5877A0** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs#L6) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:2,flute:12,reach:20,taperAngle:4.18,` · I□ V□ F□ R□

## [tests/auto/3d/parallel-layers.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-layers.test.mjs)

- [ ] **OPR-C773FC607BD5** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-layers.test.mjs#L7) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:2,flute:12,reach:20,step:1,resolution:.5,meshMode:'adaptive',meshTolerance:.05,feed:1000,plunge:250,rpm:15000…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-links.test.mjs)

- [ ] **OPR-F3CB9B219B6B** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-links.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:4,flute:20,reach:40,taperAngle:4.18,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:8,depth:2,allow…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-loops.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-loops.test.mjs)

- [ ] **OPR-474151C895B7** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-loops.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:.1,flute:20,reach:40,taperAngle:4.18,step:.5,resolution:.1,feed:1800,plunge:300,rpm:18000,safe:8,depth:2,allo…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-motion.test.mjs)

- [ ] **OPR-A2B2D86159B3** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-motion.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:4,flute:20,reach:40,taperAngle:4.18,step:.4,resolution:.5,feed:1800.1234,plunge:300.1234,rpm:15000,safe:8,dep…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-optimization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-optimization.test.mjs)

- [ ] **OPR-A6A2AC7E88C4** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-optimization.test.mjs#L15) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:4,flute:20,taperAngle:4.18,step:1.6,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.2…` · I□ V□ F□ R□
- [ ] **OPR-28F3924B6195** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-optimization.test.mjs#L49) · `parallel` — CAM-parallel · testes · `assert.equal(current[w],next[w],'parallel fitting never introduces a helix');assert.ok(sweep‹=Math.PI+1e-8);assert.ok(Math.abs(Math.hypot(next[u]-center[u],next[v]…` · I□ V□ F□ R□

## [tests/auto/3d/parallel-surface-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-surface-parity.test.mjs)

- [ ] **OPR-1879CEE9EE64** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-surface-parity.test.mjs#L26) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',diameter:2,tool:'ball',flute:20,step:1,resolution:.5,` · I□ V□ F□ R□

## [tests/auto/3d/rest-machining-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs)

- [ ] **OPR-AB432F76F441** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L21) · `parallel` — CAM-parallel · testes · `const nodes=new Map(),workers=[],messages=[],strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-C723DA3FF3D3** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L51) · `parallel` — CAM-parallel · testes · `c.applyParameterInputs({...base,operation:'parallel',restMachining:true});assert.equal(c.$('restMachining').checked,false);assert.equal(Object.hasOwn(c.readParamet…` · I□ V□ F□ R□

## [tests/auto/3d/rest-stock-audit.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-stock-audit.test.mjs)

- [ ] **OPR-5EB2CF6C5A11** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-stock-audit.test.mjs#L81) · `parallel` — CAM-parallel · testes · `const smooth=source([[[2,4,-2],[8,4,-2]],[[8,4.5,-2],[2,4.5,-2]]],{operation:'parallel',diameter:.1,flute:5,step:.5});applyLocalLinks(model,smooth);assert.equal(sm…` · I□ V□ F□ R□
- [ ] **OPR-F9EBF8E292F9** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-stock-audit.test.mjs#L120) · `parallel` — CAM-parallel · testes · `const edgePrior={p:{...edgeParameters,operation:'parallel'},paths:columns.map(x=›[[x,-2,-1.998],[x,10,-1.998]]),origin:resolveOrigin(edgeModel.size,edgeParameters)…` · I□ V□ F□ R□

## [tests/auto/3d/rest-worker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-worker.test.mjs)

- [ ] **OPR-ED19472BAAA9** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-worker.test.mjs#L63) · `parallel` — CAM-parallel · testes · `const finishing={...p,operation:'parallel',areaMode:'stock',areaFaces:[],tool:'ball',diameter:2,allowance:0,step:1,smoothPath:true,smoothingTolerance:.01};` · I□ V□ F□ R□

## [tests/auto/3d/roughing-2d-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-2d-ui.test.mjs)

- [ ] **OPR-7A8D3C222BBC** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-2d-ui.test.mjs#L33) · `parallel` — CAM-parallel · testes · `const buttons=['adaptive2d','contours2d','parallel'].map(op=›Object.assign($(op),{dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/3d/scallop-refinement.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/scallop-refinement.test.mjs)

- [ ] **OPR-046B8D7A838B** · F5 · P0 · L[91](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/scallop-refinement.test.mjs#L91) · `parallel` — CAM-parallel · testes · `assert.throws(()=›generate(flat,{...q,operation:'parallel'}),/Reforço/);` · I□ V□ F□ R□

## [tests/auto/3d/special-mill-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/special-mill-contact.test.mjs)

- [ ] **OPR-E518570BC658** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/special-mill-contact.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',flute:8,reach:20,step:.8,resolution:.5,feed:900,plunge:180,rpm:12000,` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-3d-load-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load-ui.test.mjs)

- [ ] **OPR-5FB58A9081D4** · F5 · P0 · L[184](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load-ui.test.mjs#L184) · `parallel` — CAM-parallel · testes · `for(const bad of [{operation:'parallel'},{restMachining:true},{adaptiveEngagement:'true'}]){` · I□ V□ F□ R□
- [ ] **OPR-D1CEB1BD87CB** · F5 · P0 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load-ui.test.mjs#L186) · `parallel` — CAM-parallel · testes · `if(bad.operation==='parallel')delete opened.draft.parameters.contourOrder;` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-3d-load.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load.test.mjs)

- [ ] **OPR-4A08267D10E4** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load.test.mjs#L21) · `parallel` — CAM-parallel · testes · `{restMachining:true},{tool:'ball'},{flute:1.5},{shankDiameter:5},{operation:'parallel'}]){` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-3d-modes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-modes.test.mjs)

- [ ] **OPR-F4B8FB403075** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-modes.test.mjs#L78) · `parallel` — CAM-parallel · testes · `for(const operation of ['adaptive3d','parallel']){` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-capacity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-capacity.test.mjs)

- [ ] **OPR-71575349D0A0** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-capacity.test.mjs#L109) · `parallel` — CAM-parallel · testes · `const largeParallel={...largeResult,p:{...largeResult.p,operation:'parallel',meshMode:'adaptive',meshTolerance:.01}};` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-motion.test.mjs)

- [ ] **OPR-5CA5536CEE64** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-motion.test.mjs#L41) · `parallel` — CAM-parallel · testes · `assert.equal(validatedPathMicroLifts({...result,p:{...p,operation:'parallel'}},0).length,0);` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-cam.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-cam.test.mjs)

- [ ] **OPR-78493489EA4B** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-cam.test.mjs#L28) · `parallel` — CAM-parallel · testes · `const op={operation:'parallel',assemblyIds:['i1','i3'],areaMode:'stock',areaFaces:[2],feed:1200};` · I□ V□ F□ R□
- [ ] **OPR-FF11E9B5636F** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-cam.test.mjs#L42) · `parallel` — CAM-parallel · testes · `assert.equal(updateAssemblyParameters({operation:'parallel'},c,{legacy:true}).review,true);` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining-cad.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs)

- [ ] **OPR-71559295593F** · F5 · P0 · L[92](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs#L92) · `parallel` — CAM-parallel · testes · `const selection={...base,operation:'parallel',tool:'ball',diameter:3,step:1,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs)

- [ ] **OPR-428562A6A1B7** · F5 · P0 · L[46](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs#L46) · `parallel` — CAM-parallel · testes · `for(const params of [p,{...p,assemblyIds:['i3'],operation:'parallel',tool:'ball',flute:12,step:.4,allowance:0}]){` · I□ V□ F□ R□
- [ ] **OPR-F2B844BFE382** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs#L67) · `parallel` — CAM-parallel · testes · `const patch=generate(model,{...setup,operation:'parallel',assemblyIds:['i1'],areaMode:'faces',areaFaces:[0,1]});` · I□ V□ F□ R□
- [ ] **OPR-50AC86A0D597** · F5 · P0 · L[86](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs#L86) · `parallel` — CAM-parallel · testes · `const all=generate(model,{...setup,operation:'parallel',tool:'ball',assemblyIds:['i1','i2','i3']});` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-packing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-packing.test.mjs)

- [ ] **OPR-1F5D45FFB9B4** · F5 · P0 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-packing.test.mjs#L75) · `parallel` — CAM-parallel · testes · `assert(updateAssemblyParameters({operation:'parallel',assemblyIds:['i1'],areaMode:'faces',cadFaces:['i1:occt:old']},mixed).review);` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs)

- [ ] **OPR-184A220545D7** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L9) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',areaMode:'faces',areaFaces:[0,1]};` · I□ V□ F□ R□
- [ ] **OPR-A6EA90D88765** · F5 · P0 · L[162](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L162) · `parallel` — CAM-parallel · testes · `const cadFace={operation:'parallel',tool:'ball',areaMode:'faces',assemblyIds:['i3','i4'],` · I□ V□ F□ R□
- [ ] **OPR-8726C3F06B4C** · F5 · P0 · L[170](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L170) · `parallel` — CAM-parallel · testes · `{operation:'parallel',tool:'ball',areaMode:'faces',assemblyIds:['i3'],cadParallelFaces:['i3:step-face-'+'1'.repeat(32)]},` · I□ V□ F□ R□
- [ ] **OPR-26FD79AD3C11** · F5 · P0 · L[221](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L221) · `parallel` — CAM-parallel · testes · `operation:'parallel',tool:'ball',areaMode:'faces',cadFaces:['occt:1234567890abcdef']};` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-simulation.test.mjs)

- [ ] **OPR-CA58016F3600** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-simulation.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:4,step:1,resolution:2,feed:1000,plunge:333,rpm:12000,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-targets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-targets.test.mjs)

- [ ] **OPR-177FD3A51AF0** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-targets.test.mjs#L100) · `parallel` — CAM-parallel · testes · `operation='parallel';ui.sync();` · I□ V□ F□ R□

## [tests/auto/core/arc-planes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/arc-planes.test.mjs)

- [ ] **OPR-38D4F0E8B50F** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/arc-planes.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',diameter:4,flute:30,resolution:.5,feed:1500,plunge:333,rpm:12000,safe:40,depth:4,allowance:0,marginX:0,marginY:0,top:0,di…` · I□ V□ F□ R□

## [tests/auto/core/bottom-margin.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs)

- [ ] **OPR-FDA5A59FC6A9** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1,resolution:.5,feed:800,plunge:150,rpm:10000,safe:10,depth:1,allowance:.1,marginX:2,marginY:…` · I□ V□ F□ R□
- [ ] **OPR-43E99E4EB89D** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L37) · `parallel` — CAM-parallel · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face']){` · I□ V□ F□ R□

## [tests/auto/core/calculation-timeout.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs)

- [ ] **OPR-48D8BEB3F7D9** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs#L25) · `parallel` — CAM-parallel · testes · `operationNames,operation:'parallel',withPreviousPlanarHeight,prepareMachiningContext,entries:[],` · I□ V□ F□ R□
- [ ] **OPR-B0526DCEF5C6** · F5 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs#L30) · `parallel` — CAM-parallel · testes · `p:{operation:'parallel',tool:'ball',diameter:4,meshMode,areaMode:'stock'},` · I□ V□ F□ R□
- [ ] **OPR-80B8A2E6C0B9** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs#L49) · `parallel` — CAM-parallel · testes · `const result={paths:[[[0,0,-1],[10,0,-1]]],p:{operation:'parallel'},origin:{position:[0,0,0]}};` · I□ V□ F□ R□

## [tests/auto/core/curved-selection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/curved-selection.test.mjs)

- [ ] **OPR-6BDE7C857620** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/curved-selection.test.mjs#L23) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',pathControl:'continuous',meshMode:'adaptive',faceSelectionMode:'curved',faceAngle:20,meshTolerance:.05,tool:'ball',diameter:1,flut…` · I□ V□ F□ R□
- [ ] **OPR-183653036489** · F5 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/curved-selection.test.mjs#L30) · `parallel` — CAM-parallel · testes · `const context={syncContourPasses,fixtureManager:null,model,operation:'parallel',profileTabPoints:[],pickingProfileTabs:false,selectedFaces:new Set(),cavitySelectio…` · I□ V□ F□ R□

## [tests/auto/core/curved-silhouette.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/curved-silhouette.test.mjs)

- [ ] **OPR-414D1DD38867** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/curved-silhouette.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',meshMode:'adaptive',meshTolerance:.05,pathControl:'continuous',tool:'ball',diameter:1,flute:15,step:.4,resolution:4,feed:800,plung…` · I□ V□ F□ R□

## [tests/auto/core/engine.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/engine.test.mjs)

- [ ] **OPR-5095975CF6E0** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/engine.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',diameter:4,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:1,top:1,tool:'ball',direct…` · I□ V□ F□ R□

## [tests/auto/core/file-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/file-session.test.mjs)

- [ ] **OPR-4414A3FDF30E** · F5 · P0 · L[225](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/file-session.test.mjs#L225) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'flat',diameter:4,flute:15,flutes:2,feed:600,step:.5,areaMode:'faces',areaFaces:[0]};` · I□ V□ F□ R□

## [tests/auto/core/future-drill-plans.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs)

- [ ] **OPR-DA4FE1000A3A** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L43) · `parallel` — CAM-parallel · testes · `for(const patch of [{operation:'adaptive2d'},{operation:'parallel'},{areaMode:'stock'},{rotaryAngle:0},{assemblyIds:[1]}])` · I□ V□ F□ R□
- [ ] **OPR-ED8983F00F86** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L49) · `parallel` — CAM-parallel · testes · `const independent=row(3,{...rough,operation:'parallel'}),consumer=row(4,{...rough,areaMode:'stock',restMachining:true});` · I□ V□ F□ R□

## [tests/auto/core/heights.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs)

- [ ] **OPR-6899A7463675** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',diameter:1,step:.5,resolution:.2,feed:800,plunge:120,rpm:12000,safe:8,depth:1,flute:20,allowance:.15,margin:0,top:1.5,tool:'flat',…` · I□ V□ F□ R□
- [ ] **OPR-9B5A2BF212EE** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L52) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough'])for(const direction of ['x','y'])for(const tool of ['flat','ball']){` · I□ V□ F□ R□
- [ ] **OPR-298389742377** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L69) · `parallel` — CAM-parallel · testes · `for(const row of valleyResult.paths)assert(row.every(v=›v[0]‹6)¦¦row.every(v=›v[0]›6),'parallel must not bridge across an excluded low valley');` · I□ V□ F□ R□
- [ ] **OPR-EB26A9F65FA9** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L73) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough']){` · I□ V□ F□ R□
- [ ] **OPR-40F32D1F578B** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L95) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough'])assert.throws(()=›generate(plane,{...base,...band,operation,limitTopOffset:-4.5,limitBottomOffset:-5}),'region entirely…` · I□ V□ F□ R□
- [ ] **OPR-A929D7E52FF1** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L96) · `parallel` — CAM-parallel · testes · `assert.throws(()=›generate(plane,{...base,...band,limitBottomOffset:-3}),'parallel surface entirely below bottom must be omitted');` · I□ V□ F□ R□

## [tests/auto/core/help.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/help.test.mjs)

- [ ] **OPR-790C10CBEF37** · F5 · P0 · L[171](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/help.test.mjs#L171) · `parallel` — CAM-parallel · testes · `const h=harness(),field=h.control('','button');field.dataset.camHelp='parallel';field.disabled=true;` · I□ V□ F□ R□

## [tests/auto/core/local-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/local-links.test.mjs)

- [ ] **OPR-E137FBC54FDA** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/local-links.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:4,flute:20,step:.5,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.2,marginX:0,margin…` · I□ V□ F□ R□
- [ ] **OPR-439AE3FCB74E** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/local-links.test.mjs#L22) · `parallel` — CAM-parallel · testes · `const op=result(paths,{tool,...(tool==='tapered-ball'?{diameter:1,taperAngle:4.18}:{}),operation:tool==='flat'?'rough':'parallel'}),geometry=JSON.stringify(op.path…` · I□ V□ F□ R□

## [tests/auto/core/model-source-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/model-source-session.test.mjs)

- [ ] **OPR-DA657107D21B** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/model-source-session.test.mjs#L67) · `parallel` — CAM-parallel · testes · `const detached=structuredClone(c.projectSource),state={name:'Detached CAD',modelName:metadata.name,originalModel:{size:[1,1,1],triangles:[[0,0,-1,1,0,0,0,1,0]]},dr…` · I□ V□ F□ R□

## [tests/auto/core/operation-editing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs)

- [ ] **OPR-A9762537F066** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L21) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:12…` · I□ V□ F□ R□
- [ ] **OPR-85EECAFAE5C9** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L25) · `parallel` — CAM-parallel · testes · `const nodes=new Map(),messages=[],strategies=['face','rough','adaptive3d','contours2d','parallel','zContour','scallop'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-770D144E63C2** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L27) · `parallel` — CAM-parallel · testes · `operation:'parallel',selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,` · I□ V□ F□ R□
- [ ] **OPR-BEB03EB6BE5E** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L103) · `parallel` — CAM-parallel · testes · `c.startNewOperation('parallel',()=›{});` · I□ V□ F□ R□
- [ ] **OPR-C52AB5F987B0** · F5 · P0 · L[198](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L198) · `parallel` — CAM-parallel · testes · `for(const op of ['face','rough','adaptive3d','contours2d','parallel']){c.operation=op;const p=c.readParameters();assert.equal(p.pathControl,'continuous');assert.eq…` · I□ V□ F□ R□
- [ ] **OPR-3C7CEA460838** · F5 · P0 · L[210](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L210) · `parallel` — CAM-parallel · testes · `for(const op of ['face','adaptive3d','contours2d','parallel']){` · I□ V□ F□ R□
- [ ] **OPR-385E251128E0** · F5 · P0 · L[215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L215) · `parallel` — CAM-parallel · testes · `assert.equal(c.readParameters().allowance,['parallel','contours2d','face'].includes(op)?0:.4,op+' starts with its own allowance default');` · I□ V□ F□ R□
- [ ] **OPR-63D2AAED781C** · F5 · P0 · L[218](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L218) · `parallel` — CAM-parallel · testes · `const next=op==='face'?'parallel':'face';c.startNewOperation(next,()=›opened++);` · I□ V□ F□ R□
- [ ] **OPR-6557F967AC86** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L228) · `parallel` — CAM-parallel · testes · `const result=c.result;c.$('feed').value='975';c.startNewOperation('parallel',resume);` · I□ V□ F□ R□
- [ ] **OPR-D67F00247370** · F5 · P0 · L[243](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L243) · `parallel` — CAM-parallel · testes · `for(const next of ['parallel','face']){` · I□ V□ F□ R□
- [ ] **OPR-394030C615EF** · F5 · P0 · L[247](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L247) · `parallel` — CAM-parallel · testes · `const unchanged=()=›{assert.equal(opened,0);assert.equal(c.operation,'parallel');assert.equal(c.draftPending,true);assert.equal(c.result,result);assert.deepEqual(p…` · I□ V□ F□ R□
- [ ] **OPR-9C747881E626** · F5 · P0 · L[255](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L255) · `parallel` — CAM-parallel · testes · `if(next==='parallel'){` · I□ V□ F□ R□
- [ ] **OPR-BEB03EB6BE5E-2** · F5 · P0 · L[277](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L277) · `parallel` — CAM-parallel · testes · `c.startNewOperation('parallel',()=›{});` · I□ V□ F□ R□
- [ ] **OPR-E9E0D46265B6** · F5 · P0 · L[282](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L282) · `parallel` — CAM-parallel · testes · `c.$('feed').value='1250';c.$('allowance').value='0.37';c.invalidate();c.startNewOperation('parallel',()=›{});assert.equal(c.$('feed').value,'1250');assert.equal(c.…` · I□ V□ F□ R□
- [ ] **OPR-A914452AC8D1** · F5 · P0 · L[288](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L288) · `parallel` — CAM-parallel · testes · `for(const op of ['parallel','face','parallel','adaptive3d','contours2d']){c.document.querySelector('[data-op="'+op+'"]').onclick({isTrusted:true});const expected=d…` · I□ V□ F□ R□
- [ ] **OPR-B286FDE8E12B** · F5 · P0 · L[289](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L289) · `parallel` — CAM-parallel · testes · `c.document.querySelector('[data-op="parallel"]').onclick({isTrusted:true});c.$('libraryToolId').value='custom-t3';c.$('operation-library-select').value='custom-t3'…` · I□ V□ F□ R□
- [ ] **OPR-BFFF908E5609** · F5 · P0 · L[313](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L313) · `parallel` — CAM-parallel · testes · `assert.equal(c.entries[0].parameters.feed,1200);assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].selected,true);` · I□ V□ F□ R□
- [ ] **OPR-F2EFD20AC829** · F5 · P0 · L[345](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L345) · `parallel` — CAM-parallel · testes · `assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].parameters.feed,1100);assert.equal(c.entries[0].name,'Acabamento revisado');as…` · I□ V□ F□ R□
- [ ] **OPR-44D470059FDF** · F5 · P0 · L[347](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L347) · `parallel` — CAM-parallel · testes · `assert.equal(c.entries[0].id,1);assert.equal(c.entries[0].selected,false);assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].para…` · I□ V□ F□ R□
- [ ] **OPR-1ECF239CAEDE** · F5 · P0 · L[363](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L363) · `parallel` — CAM-parallel · testes · `for(const button of h.strategies)button.onclick();assert.equal(c.operation,'parallel');assert.equal(c.result,oldResult);assert.equal(c.version,oldVersion);assert.e…` · I□ V□ F□ R□
