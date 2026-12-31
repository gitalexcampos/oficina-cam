# Mapa operacoes · 1711 a 1995 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [tests/browser/rotary-guide-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs)

- [ ] **OPR-F2E408EE9F68-2** · F5 · P0 · L[178](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L178) · `rough` — CAM-rough · testes · `assert.deepEqual(await actions(),['rough','model']);assert(!await normal());` · I□ V□ F□ R□
- [ ] **OPR-3DFE0ABDAF00** · F5 · P0 · L[181](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L181) · `rough` — CAM-rough · testes · `assert.equal(await page.evaluate(()=›cylTrace.surface.operation()),'rough');` · I□ V□ F□ R□

## [tests/browser/rotary-rough-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-rough-browser.cjs)

- [ ] **OPR-7DE56C7A47E6** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-rough-browser.cjs#L37) · `rough` — CAM-rough · testes · `await menu('rough');await click('finish-cancel');assert(await page.evaluate(()=›!entries.length&&!projectSource));` · I□ V□ F□ R□
- [ ] **OPR-A04832B52096** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-rough-browser.cjs#L38) · `rough` — CAM-rough · testes · `await menu('rough');await $('finish-file').setInputFiles(path.join(samples,'Cabo-canelado.stl'));` · I□ V□ F□ R□
- [ ] **OPR-0FC2D66DD719** · F5 · P0 · L[102](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-rough-browser.cjs#L102) · `rough` — CAM-rough · testes · `await menu(i‹2?'rough':'model');await click('finish-current');` · I□ V□ F□ R□

## [tests/browser/rotary-surface-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-surface-browser.cjs)

- [ ] **OPR-13952EBA590E** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-surface-browser.cjs#L61) · `rough` — CAM-rough · testes · `assert.deepEqual(await page.locator('.ribbon [data-rotary-action]:visible:enabled').evaluateAll(ns=›ns.map(n=›n.dataset.rotaryAction)),mode==='relief'?['relief']:[…` · I□ V□ F□ R□

## [tests/helpers/roughing-reference.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/roughing-reference.mjs)

- [ ] **OPR-58BEAC5F8D33** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/roughing-reference.mjs#L89) · `rough` — CAM-rough · testes · `return {...ridge(),p:{...p,operation:'rough',tool:b?'ball':'flat',limitBottomOffset:-4,direction:b?'y':'x'}};` · I□ V□ F□ R□

## [tests/portable/verify-bottom-margin-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-bottom-margin-portable.mjs)

- [ ] **OPR-093349215B9E** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-bottom-margin-portable.mjs#L15) · `rough` — CAM-rough · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face'])for(const bottomMargin of [0,2.5]){` · I□ V□ F□ R□

## [tests/portable/verify-cavity-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-cavity-portable.mjs)

- [ ] **OPR-D1AF363C4ADB** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-cavity-portable.mjs#L20) · `rough` — CAM-rough · testes · `const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];` · I□ V□ F□ R□

## [tests/portable/verify-contour-unlimited-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs)

- [ ] **OPR-E09176087DF4** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs#L74) · `rough` — CAM-rough · testes · `for(const operation of ['adaptive3d','parallel','rough','face','contours2d',...Object.keys(axial)]){` · I□ V□ F□ R□

## [tests/portable/verify-multi-cavity-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs)

- [ ] **OPR-83F4C124D9FC** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-multi-cavity-portable.mjs#L24) · `rough` — CAM-rough · testes · `const cases=[['parallel','adaptive'],['rough','fixed'],['face','adaptive'],['contours2d','adaptive'],['adaptive3d','adaptive']],counts=[];` · I□ V□ F□ R□

## [tests/portable/verify-project-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-project-portable.mjs)

- [ ] **OPR-5A07EAA94FDB** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-project-portable.mjs#L15) · `rough` — CAM-rough · testes · `const state={name:'Projeto portátil',modelName:'Modelo de teste',originalModel:model,rotation:[0,0,90],setup:{marginX:0,marginY:0,top:1,bottomMargin:2,originAxis:'…` · I□ V□ F□ R□

## [tests/portable/verify-tolerance-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-tolerance-portable.mjs)

- [ ] **OPR-94095BC74F44** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-tolerance-portable.mjs#L13) · `rough` — CAM-rough · testes · `const cases=[...['flat','ball','tapered-ball'].map(tool=›({model,p:{...base,tool}})),{model,p:{...base,operation:'rough'}},{model,p:{...base,operation:'face',faceZ…` · I□ V□ F□ R□

## [sdk/plugins/example/editors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js)

- [ ] **OPR-CF587CD60FAA** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js#L4) · `face` — CAM-face · fonte · `return {kind:'message',text:JSON.stringify(['face','contours2d','profile2d','adaptive3d','parallel',` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-EC1B6364A260** · F5 · P0 · L[353](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L353) · `face` — CAM-face · fonte · `function readParameters(){const p={operation};if($('tool').value==='form')p.formProfile=structuredClone($('tool').formProfile);for(const id of ids)if((id!=='barrel…` · I□ V□ F□ R□
- [ ] **OPR-DFCF9079B290** · F5 · P0 · L[361](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L361) · `face` — CAM-face · fonte · `}if(operation==='face'){p.faceMultiPass=$('faceMultiPass').checked;if(!p.faceMultiPass&&(!Number.isInteger(p.faceExtraPasses)¦¦p.faceExtraPasses‹1¦¦p.faceExtraPass…` · I□ V□ F□ R□
- [ ] **OPR-E3D1799A60E5** · F5 · P0 · L[421](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L421) · `face` — CAM-face · fonte · `if(operation==='face'){p.areaMode='stock';p.areaFaces=[];delete p.areaCavities;}` · I□ V□ F□ R□
- [ ] **OPR-199CD53CE896** · F5 · P0 · L[454](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L454) · `face` — CAM-face · fonte · `try{const p=readParameters(),limits=resolveMachiningLimits(model.size,model.assemblyParts?assemblyHeightParameters(model,p):p),oz=currentOrigin().position[2];summa…` · I□ V□ F□ R□
- [ ] **OPR-97DB51088023** · F5 · P0 · L[467](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L467) · `face` — CAM-face · fonte · `if(operation!=='face')return;` · I□ V□ F□ R□
- [ ] **OPR-9D0E5DF83F11** · F5 · P0 · L[574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L574) · `face` — CAM-face · fonte · `$('pathControl').value='continuous';$('meshMode').value='adaptive';$('mesh-tolerance-field').hidden=operation==='trace';$('resolution-field').hidden=['face','threa…` · I□ V□ F□ R□
- [ ] **OPR-1BD8F2A5448A** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `face` — CAM-face · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-310089EF9AB4** · F5 · P0 · L[786](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L786) · `face` — CAM-face · fonte · `if(p.operation==='face'&&p.rotaryAngle===undefined&&!model.assemblyParts){` · I□ V□ F□ R□
- [ ] **OPR-267450DFC92C** · F5 · P0 · L[787](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L787) · `face` — CAM-face · fonte · `p=resolveNativeOperation('face',1,{channel:'editor',mode:'xyz',model,snapshot:p,` · I□ V□ F□ R□
- [ ] **OPR-921E146E8067** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `face` — CAM-face · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-B6FC099628D8** · F5 · P0 · L[1813](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1813) · `face` — CAM-face · fonte · `summary.textContent=summary.hidden?'':typeof assembly!=='undefined'&&assembly&&operation!=='face'&&(mode==='stock'¦¦mode==='silhouette'&&$('silhouetteSide').value!…` · I□ V□ F□ R□
- [ ] **OPR-D95A1BE547BA** · F5 · P0 · L[2724](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2724) · `face` — CAM-face · fonte · `const targetPanel=model.assemblyParts&&!reachDisplay&&!simActive&&!simulationPanelOpen&&operation!=='face'&&camWorkspace?.getViewState();` · I□ V□ F□ R□
- [ ] **OPR-220796E16F06** · F5 · P0 · L[3234](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3234) · `face` — CAM-face · fonte · `if(['face','contours2d','adaptive3d','adaptive2d','profile2d'].includes(operation)&&tool.tool!=='flat'&&!isSpecialMill(tool)&&!(operation==='profile2d'&&['dovetail…` · I□ V□ F□ R□
- [ ] **OPR-4ADFD213939D** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `face` — CAM-face · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-9157B85BC59F** · F5 · P0 · L[3459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3459) · `face` — CAM-face · fonte · `return ['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'].filter(supportsRibbonOperation);` · I□ V□ F□ R□
- [ ] **OPR-BD58D8340B28** · F5 · P0 · L[4602](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4602) · `face` — CAM-face · fonte · `!jobModel.assemblyParts&&!p.assemblyIds&&['face','parallel','contours2d','drill'].includes(p.operation)){` · I□ V□ F□ R□
- [ ] **OPR-F16B90B00650** · F5 · P0 · L[4802](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4802) · `face` — CAM-face · fonte · `if(p.operation!=='face'&&(!p.assemblyIds?.length¦¦p.assemblyIds.some(id=›!model.assemblyParts.some(part=›part.id===id))))throw Error(assemblyText('pickParts'));` · I□ V□ F□ R□
- [ ] **OPR-3818BA78044A** · F5 · P0 · L[4837](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4837) · `face` — CAM-face · fonte · `if(legacy&&operation!=='face')param.assemblyIds=[assembly.instances[0].id];` · I□ V□ F□ R□

## [src/application/operation-registry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-registry.js)

- [ ] **OPR-8D800977CA7B** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-registry.js#L23) · `face` — CAM-face · fonte · `id:'face',schemaVersion:1,algorithmRevision:1,executor:'native',effect:'resolve',mode:'xyz',` · I□ V□ F□ R□

## [src/application/operation-resolution.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-resolution.js)

- [ ] **OPR-826B0AF661F4** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-resolution.js#L32) · `face` — CAM-face · fonte · `if(id!=='face')throw Object.assign(Error('Use host-issued STEP selections.'),{code:'UNSUPPORTED_OPERATION'});` · I□ V□ F□ R□

## [src/assembly/assembly-cam.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-cam.js)

- [ ] **OPR-E4DAF2FFF48C** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-cam.js#L223) · `face` — CAM-face · fonte · `const ids=layout.instances.map(i=›i.id),face=p.operation==='face';` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-E8B08FDB9107** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L25) · `face` — CAM-face · fonte · `if(!model?.assemblyParts¦¦!p?.assemblyIds?.length¦¦p.operation==='face')return p;` · I□ V□ F□ R□
- [ ] **OPR-7FC7CBCBC042** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L108) · `face` — CAM-face · fonte · `if(p.operation==='face')return parts;` · I□ V□ F□ R□
- [ ] **OPR-239D361BD762** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L120) · `face` — CAM-face · fonte · `if(op==='face')return parts;` · I□ V□ F□ R□
- [ ] **OPR-5322EAD2A673** · F5 · P0 · L[227](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L227) · `face` — CAM-face · fonte · `if(op==='face')return {...p,areaMode:'stock',areaFaces:[],areaCavities:[]};` · I□ V□ F□ R□
- [ ] **OPR-C03DD6D32A03** · F5 · P0 · L[462](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L462) · `face` — CAM-face · fonte · `if(p.operation==='face'){` · I□ V□ F□ R□
- [ ] **OPR-67413424936D** · F5 · P0 · L[482](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L482) · `face` — CAM-face · fonte · `result.p.assemblyIds=p.operation==='face'?parts.map(part=›part.id):assemblyIds.slice();` · I□ V□ F□ R□

## [src/assembly/assembly-targets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js)

- [ ] **OPR-F26AAB67D4AA** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L33) · `face` — CAM-face · fonte · `const facing=()=›getOperation()==='face';` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-B4ADF4C9B84E** · F5 · P0 · L[164](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L164) · `face` — CAM-face · fonte · `const width=['face','rough','contours2d'].includes(p.operation)¦¦p.operation==='profile2d'&&p.profileWidth›0?p.step:0;` · I□ V□ F□ R□
- [ ] **OPR-7F929FA98D0F** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L217) · `face` — CAM-face · fonte · `}if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode===…` · I□ V□ F□ R□
- [ ] **OPR-7348C9DADFFC** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L223) · `face` — CAM-face · fonte · `}if(p.safe‹=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','fac…` · I□ V□ F□ R□
- [ ] **OPR-A56AB874DC0F** · F5 · P0 · L[243](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L243) · `face` — CAM-face · fonte · `if(!enabled)return {enabled:false,top:p.operation==='face'?resolveFaceTarget(size,p):p.top,bottom:base,stockTop:p.top,assumesClearedAbove:false};` · I□ V□ F□ R□
- [ ] **OPR-A5112CB0A858** · F5 · P0 · L[266](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L266) · `face` — CAM-face · fonte · `if(p.operation==='face'){` · I□ V□ F□ R□
- [ ] **OPR-A3D16F380248** · F5 · P0 · L[338](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L338) · `face` — CAM-face · fonte · `function generateUnrestricted(model,p,replay){validate(p,model);if(p.operation==='face')return generateFace(model,p);const origin=resolveOrigin(model.size,p),paral…` · I□ V□ F□ R□
- [ ] **OPR-11C7CB7CF524** · F5 · P0 · L[587](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L587) · `face` — CAM-face · fonte · `if(p.operation!=='face')yield comment('protrusions');` · I□ V□ F□ R□
- [ ] **OPR-A5112CB0A858-2** · F5 · P0 · L[601](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L601) · `face` — CAM-face · fonte · `if(p.operation==='face'){` · I□ V□ F□ R□
- [ ] **OPR-69222EEB120E** · F5 · P0 · L[602](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L602) · `face` — CAM-face · fonte · `yield comment('face',f(face.target-oz));` · I□ V□ F□ R□
- [ ] **OPR-B9F277138740** · F5 · P0 · L[1473](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1473) · `face` — CAM-face · fonte · `if(p.operation==='face')p={...p,faceZRef:'stock-top',faceZ:0,allowance:0};` · I□ V□ F□ R□
- [ ] **OPR-585D397060C3** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `face` — CAM-face · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□
- [ ] **OPR-A17CCB78868E** · F5 · P0 · L[1581](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1581) · `face` — CAM-face · fonte · `if(isSpecialMill(p)&&!isLateralForm(p)&&p.operation!=='face'&&Math.max(ceiling,p.top)-lowest›p.flute+.0005` · I□ V□ F□ R□

## [src/cam/local-links.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js)

- [ ] **OPR-58E0D0D6F6E1** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L26) · `face` — CAM-face · fonte · `const profile=cutterProfile(p),radius=profile.radius,[stockX,stockY]=stockMargins(p),expandedFace=p.operation==='face'&&(p.areaMode??'stock')==='stock',mx=stockX+(…` · I□ V□ F□ R□

## [src/desktop/mcp-app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js)

- [ ] **OPR-5EB80E380CFB** · F5 · P0 · L[77](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L77) · `face` — CAM-face · fonte · `allowance:['parallel','contours2d','profile2d','face'].includes(strategy)?0:.4,areaMode:['contours2d','profile2d'].includes(strategy)?'silhouette':'stock',areaFace…` · I□ V□ F□ R□
- [ ] **OPR-D3875FD413CD** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L96) · `face` — CAM-face · fonte · `if(strategy==='face')for(const key of ['cornerRadius','leadAngle','bodyDiameter','bodyLength']){` · I□ V□ F□ R□
- [ ] **OPR-BED43EC23EA4** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L103) · `face` — CAM-face · fonte · `if(strategy==='face'){` · I□ V□ F□ R□
- [ ] **OPR-B4E3D9A57B5E** · F5 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L140) · `face` — CAM-face · fonte · `if(strategy!=='face'){p=validateOperationParameters(p,s.model.triangles.length);validate(p,s.model);}` · I□ V□ F□ R□

## [src/desktop/mcp-schema.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js)

- [ ] **OPR-3F32C1C13A0D** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L19) · `face` — CAM-face · fonte · `export const MCP_STRATEGIES=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-16E71214BB10** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L28) · `face` — CAM-face · fonte · `face:nativeOperationDescriptor('face',1).parameters.properties,` · I□ V□ F□ R□

## [src/i18n/i18n-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/i18n/i18n-ui.js)

- [ ] **OPR-051927ECE103** · F5 · P0 · L[2789](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/i18n/i18n-ui.js#L2789) · `face` — CAM-face · fonte · `"en": "face boundary",` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-0F442FE73130** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `face` — CAM-face · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **OPR-7B68FB16F49E** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L48) · `face` — CAM-face · fonte · `const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];` · I□ V□ F□ R□

## [src/postprocessors/cps-api.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js)

- [ ] **OPR-FC06BB50287F** · F5 · P0 · L[247](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js#L247) · `face` — CAM-face · fonte · `7:'bullnose end mill',8:'chamfer mill',9:'face mill',10:'slot mill',11:'radius mill',12:'dovetail mill',` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-19EC8E7B5DA1** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `face` — CAM-face · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-8436DB278677** · F5 · P0 · L[508](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L508) · `face` — CAM-face · fonte · `!Array.from(ids).every(id=›scope.parts.has(id))¦¦out.operation==='face'&&ids.length!==scope.parts.size)` · I□ V□ F□ R□
- [ ] **OPR-3A417CD522DD** · F5 · P0 · L[511](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L511) · `face` — CAM-face · fonte · `}else if(budget.scope&&out.operation!=='face')throw Error('Seleção de peças da montagem inválida.');` · I□ V□ F□ R□
- [ ] **OPR-CCE1990F224C** · F5 · P0 · L[670](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L670) · `face` — CAM-face · fonte · `if(out.operation==='face'¦¦Object.hasOwn(input,'faceMultiPass'))out.faceMultiPass=Object.hasOwn(input,'faceMultiPass')?projectBool(input.faceMultiPass,'Múltiplas p…` · I□ V□ F□ R□
- [ ] **OPR-D8C9C06FEF77** · F5 · P0 · L[672](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L672) · `face` — CAM-face · fonte · `if(out.operation!=='face'&&!Object.hasOwn(input,key))continue;` · I□ V□ F□ R□
- [ ] **OPR-FC82A8E20B99** · F5 · P0 · L[944](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L944) · `face` — CAM-face · fonte · `if(needsAreaReview¦¦p.operation==='face')continue;` · I□ V□ F□ R□
- [ ] **OPR-B2570563B029** · F5 · P0 · L[1013](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1013) · `face` — CAM-face · fonte · `const p=item.parameters;if(p.operation!=='face')continue;` · I□ V□ F□ R□
- [ ] **OPR-96584AE9EEC9** · F5 · P0 · L[1758](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1758) · `face` — CAM-face · fonte · `if(data.version===1&&[state.draft,...(state.drafts??[]),...state.operations].some(item=›item.parameters.operation==='face'))state.faceTopMigration=true;` · I□ V□ F□ R□

## [src/simulation/table-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/table-ui.js)

- [ ] **OPR-4B63F431F6D5** · F5 · P0 · L[102](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/table-ui.js#L102) · `face` — CAM-face · fonte · `const rect=find('face');` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-7E73D77FB713** · F5 · P0 · L[153](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L153) · `face` — CAM-face · fonte · `if(kind==='face-mill')return operation==='face';` · I□ V□ F□ R□
- [ ] **OPR-834D3CE0F903** · F5 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L155) · `face` — CAM-face · fonte · `return ['face','trace','profile2d','contours2d','adaptive3d','parallel','rough'].includes(operation);` · I□ V□ F□ R□

## [src/tools/material-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js)

- [ ] **OPR-2F1A221E24B4** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L85) · `face` — CAM-face · fonte · `if(['face','contours2d','profile2d','adaptive3d'].includes(p.operation)&&p.tool!=='flat')return fail('Esta operação exige fresa de topo reto.');` · I□ V□ F□ R□
- [ ] **OPR-7DFF1AE86741** · F5 · P0 · L[91](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L91) · `face` — CAM-face · fonte · `if(['rough','adaptive3d','profile2d'].includes(p.operation)¦¦p.operation==='face'&&p.faceMultiPass===true){` · I□ V□ F□ R□

## [src/tools/preset-library-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js)

- [ ] **OPR-90BDEE51BF9E** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L24) · `face` — CAM-face · fonte · `let records=[],tools=[],original=null,draft=null,dirty=false,pending=null,importing=false,selectedOperation='face',seedOperation=null,seedPending=false,seedTargets…` · I□ V□ F□ R□
- [ ] **OPR-27EE0143D538** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L36) · `face` — CAM-face · fonte · `function currentOperation(){try{const parameters=getCurrent(),value=parameters?.operation;if(value==='screwSeat')return parameters.tool==='vbit'?'chamfer':'contour…` · I□ V□ F□ R□
- [ ] **OPR-564A3D115D3E** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L98) · `face` — CAM-face · fonte · `selectedOperation=Object.hasOwn(PRESET_OPERATION_NAMES,operation)?operation:'face';seedOperation=null;seedPending=false;seedTargets=new Set();` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-F9E53D644F9F** · F5 · P0 · L[301](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L301) · `face` — CAM-face · fonte · `if(['face','contours2d','profile2d','adaptive3d'].includes(profile)&¤t.tool!=='flat')return {compatible:false,reason:'Esta operação exige fresa de topo reto.'};` · I□ V□ F□ R□

## [src/ui/help-content.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js)

- [ ] **OPR-7960F181FEE7** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L23) · `face` — CAM-face · fonte · `face:{title:'Faceamento',text:'A primeira passagem percorre o topo do bloco sem reduzir a espessura. As margens X e Y ampliam a área. Ative Múltiplas passagens par…` · I□ V□ F□ R□
- [ ] **OPR-FEFF7443E227** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L114) · `face` — CAM-face · fonte · `faceZ:{title:'Plano do faceamento',text:'A primeira passagem fica no topo do bloco. Com Múltiplas passagens, as passagens extras descem conforme a Descida máxima p…` · I□ V□ F□ R□
- [ ] **OPR-89329592250F** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L119) · `face` — CAM-face · fonte · `faceExtension:{title:'Extensão do faceamento',text:'Acrescenta distância à entrada e à saída além da compensação do raio da fresa. É usada no faceamento do bloco i…` · I□ V□ F□ R□
- [ ] **OPR-C95FB715E4B8** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L120) · `face` — CAM-face · fonte · `facePattern:{title:'Padrão de faceamento',text:'Zigue-zague alterna o sentido entre linhas conectadas. Sentido único mantém a direção do corte e retrai a ferrament…` · I□ V□ F□ R□

## [src/ui/help.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js)

- [ ] **OPR-BC87234A7A29** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L50) · `face` — CAM-face · fonte · `if(info&&node.disabled&&['face','rough','adaptive3d','contours2d','parallel'].includes(node.dataset.op??node.dataset.camHelp))info={...info,text:info.text+' O tipo…` · I□ V□ F□ R□

## [src/ui/operation-state.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-state.js)

- [ ] **OPR-A2429A856CDB** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-state.js#L49) · `face` — CAM-face · fonte · `if(typeof assembly!=='undefined'&&assembly&&p.assemblyIds?.length&&p.operation!=='face'){` · I□ V□ F□ R□

## [src/ui/viewport-layers.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/viewport-layers.js)

- [ ] **OPR-FF4C52E2B047** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/viewport-layers.js#L64) · `face` — CAM-face · fonte · `:operation==='face'?num('diameter')/2+num('faceExtension')+.01:0;` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-A215CE79675C** · F5 · P0 · L[478](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L478) · `face` — CAM-face · fonte · `const indexedOperations=new Set(['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']);` · I□ V□ F□ R□
- [ ] **OPR-D25284840C45** · F5 · P0 · L[496](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L496) · `face` — CAM-face · fonte · `strategyButton(ops,'face','Faceamento','face');` · I□ V□ F□ R□

## [tests/auto/2d/area.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs)

- [ ] **OPR-961CA8CC6E4D** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs#L9) · `face` — CAM-face · testes · `for(const operation of ['parallel','rough','face'])for(const direction of ['x','y']){` · I□ V□ F□ R□
- [ ] **OPR-B653712CA9EC** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/area.test.mjs#L20) · `face` — CAM-face · testes · `const chosen=generate(faces,{...p,areaMode:'faces',areaFaces:top});for(const row of chosen.paths)for(const v of row){assert(v[0]›=11&&v[0]‹=29&&v[1]›=9&&v[1]‹=23,'…` · I□ V□ F□ R□

## [tests/auto/2d/drilling.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs)

- [ ] **OPR-40BE73D84E37** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs#L28) · `face` — CAM-face · testes · `assert.notEqual(defaultToolForOperation([{...tool,toolNumber:1}],'face').toolNumber,1,'milling fallback does not reuse an occupied drill number');` · I□ V□ F□ R□

## [tests/auto/2d/face-passes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-passes.test.mjs)

- [ ] **OPR-E9378EA9D185** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-passes.test.mjs#L8) · `face` — CAM-face · testes · `const base={operation:'face',diameter:4,step:2,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:10,depth:.5,flute:2,reach:40,allowance:.4,marginX:1,marginY:2,top:…` · I□ V□ F□ R□

## [tests/auto/2d/face-resolution.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-resolution.test.mjs)

- [ ] **OPR-717BED31DBDB** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-resolution.test.mjs#L8) · `face` — CAM-face · testes · `const p={operation:'face',meshMode:'adaptive',meshTolerance:.1,diameter:4,areaMode:'faces',areaFaces:frame.map((_,i)=›i)};` · I□ V□ F□ R□

## [tests/auto/2d/face-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs)

- [ ] **OPR-68C18F1A76D2** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs#L11) · `face` — CAM-face · testes · `const strategies=['parallel','rough','face','contours2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-C5DBC0D2BAED** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs#L13) · `face` — CAM-face · testes · `const base={operation:'face',libraryToolId:'tool-flat',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,feed:1800,plunge:300,rpm:15000,step:1,depth:.5,top:2.5,saf…` · I□ V□ F□ R□
- [ ] **OPR-D98EA2005A5C** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs#L14) · `face` — CAM-face · testes · `const c={$,model,operation:'face',projectDefaultParameters:base,projectIOBusy:false,selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],pickingProfileT…` · I□ V□ F□ R□

## [tests/auto/2d/face.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face.test.mjs)

- [ ] **OPR-4A045936F9E0** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face.test.mjs#L5) · `face` — CAM-face · testes · `const model={size:[20,12,8],triangles:[]},p={operation:'face',diameter:6,step:3.5,resolution:.4,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:5,allowance:.2,…` · I□ V□ F□ R□

## [tests/auto/2d/form-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs)

- [ ] **OPR-4E1FD87E881E** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs#L110) · `face` — CAM-face · testes · `for(const operation of ['face','contours2d','adaptive2d','adaptive3d','scallop','vcarve'])` · I□ V□ F□ R□

## [tests/auto/2d/profile-spoilboard.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs)

- [ ] **OPR-B18C22080AFB** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs#L82) · `face` — CAM-face · testes · `for(const operation of ['contours2d','adaptive3d','parallel','trace','face','drill'])assert.throws(()=›limits({operation}));` · I□ V□ F□ R□

## [tests/auto/2d/profile-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs)

- [ ] **OPR-F6136F7DE699** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L27) · `face` — CAM-face · testes · `const strategies=['parallel','rough','face','contours2d','adaptive2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/2d/special-mill-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs)

- [ ] **OPR-6A91E531B007** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs#L29) · `face` — CAM-face · testes · `const facing={...base,operation:'face',faceExtension:1,areaMode:'stock',facePattern:'zigzag',faceMultiPass:true,faceExtraPasses:2,depth:.5,step:1,top:1};` · I□ V□ F□ R□

## [tests/auto/3d/barrel-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs)

- [ ] **OPR-9555E24346FE** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L100) · `face` — CAM-face · testes · `for(const operation of ['rough','contours2d','profile2d','face','trace','scallop','adaptive3d','adaptive2d'])` · I□ V□ F□ R□

## [tests/auto/3d/cavity-openings.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs)

- [ ] **OPR-CAD0DCA1BBF5** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs#L57) · `face` — CAM-face · testes · `for(const operation of ['parallel','rough','face','contours2d','adaptive3d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/3d/cavity-selection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs)

- [ ] **OPR-6AF43C2B7D16** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs#L60) · `face` — CAM-face · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/3d/finishing-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs)

- [ ] **OPR-C81FACC31414** · F5 · P0 · L[156](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs#L156) · `face` — CAM-face · testes · `assert.throws(()=›run(model,{...base,operation:'face'},{[key]:true}),{message:leadErrors.unsupported});` · I□ V□ F□ R□

## [tests/auto/3d/multi-cavity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs)

- [ ] **OPR-337126F48DDA** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs#L71) · `face` — CAM-face · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/3d/parallel-angle-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs)

- [ ] **OPR-38346E5B7305** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L17) · `face` — CAM-face · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d',...extraStrategies].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-1E60A6EB0A10** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L39) · `face` — CAM-face · testes · `for(const b of strategies){b.click();assert.equal(c.$('parallel-angle-field').hidden,b.dataset.op!=='parallel');assert.equal(c.$('direction-field').hidden,!['face'…` · I□ V□ F□ R□
- [ ] **OPR-B3A25F7CB3E4** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L42) · `face` — CAM-face · testes · `c.operation='face';c.$('direction').value='y';assert.equal(c.readParameters().direction,'y');assert.equal(Object.hasOwn(c.readParameters(),'parallelAngle'),false,'…` · I□ V□ F□ R□
- [ ] **OPR-FA3786CB8B93** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L69) · `face` — CAM-face · testes · `assert.equal(operationOptimizationText({p:{operation:'face',parallelAngle:45}}),'');` · I□ V□ F□ R□

## [tests/auto/3d/parallel-grid-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs)

- [ ] **OPR-F838BBD3AC5F** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs#L24) · `face` — CAM-face · testes · `assert.equal(createParallelGrid(shape,{...base,operation:'face'},.5,envelope),null);` · I□ V□ F□ R□

## [tests/auto/3d/rest-machining-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs)

- [ ] **OPR-AC76E95AF5D8** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L21) · `face` — CAM-face · testes · `const nodes=new Map(),workers=[],messages=[],strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/3d/rest-machining.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining.test.mjs)

- [ ] **OPR-C14B15B29E7B** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining.test.mjs#L38) · `face` — CAM-face · testes · `const flat={size:[20,16,4],triangles:rectangle(0,0,20,16,-4)},face=generate(flat,{...base,operation:'face',faceExtension:2,facePattern:'zigzag',faceMultiPass:true,…` · I□ V□ F□ R□
- [ ] **OPR-5749217E9C63** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining.test.mjs#L39) · `face` — CAM-face · testes · `assert.throws(()=›generate(flat,{...small(base),restMachining:true},undefined,{previousOperations:[{id:'face',name:'Face até o piso',result:face}]}),/Nenhum materi…` · I□ V□ F□ R□

## [tests/auto/3d/special-mill-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/special-mill-contact.test.mjs)

- [ ] **OPR-33E04F013CCD** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/special-mill-contact.test.mjs#L35) · `face` — CAM-face · testes · `const inserts=source({operation:'face',tool:'face-mill',diameter:4,leadAngle:45,flute:2,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-cam.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-cam.test.mjs)

- [ ] **OPR-785C2E3DCBCF** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-cam.test.mjs#L41) · `face` — CAM-face · testes · `assert.deepEqual(updateAssemblyParameters({operation:'face'},c).param.assemblyIds,['i1','i2','i3']);` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs)

- [ ] **OPR-35F39D60D3A1** · F5 · P0 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs#L136) · `face` — CAM-face · testes · `const face={...setup,operation:'face',depth:1,faceMultiPass:true,faceExtraPasses:1,faceExtension:2};` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs)

- [ ] **OPR-6E0987504926** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L81) · `face` — CAM-face · testes · `{id:3,name:'Bloco',parameters:{operation:'face',tool:'flat',areaMode:'stock'},toolNumber:1}` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-targets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-targets.test.mjs)

- [ ] **OPR-495CAD990207** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-targets.test.mjs#L93) · `face` — CAM-face · testes · `view.onclick();operation='face';ui.sync();` · I□ V□ F□ R□

## [tests/auto/core/bottom-margin.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs)

- [ ] **OPR-C6E361162A17** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L22) · `face` — CAM-face · testes · `if(p.operation!=='face'){assert.equal(result.paths.length,lanes*levels,'all depth layers and raster lanes remain');for(const row of result.paths)near(Math.abs(row.…` · I□ V□ F□ R□
- [ ] **OPR-5C9078BF4DF5** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L37) · `face` — CAM-face · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face']){` · I□ V□ F□ R□
- [ ] **OPR-A5670AE72B26** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L38) · `face` — CAM-face · testes · `const p={...base,meshMode,operation,...(operation==='face'?{faceZ:base.faceZ+base.allowance-base.top}:{})},legacy=generate(model,p),zero=generate(model,{...p,botto…` · I□ V□ F□ R□

## [tests/auto/core/future-drill-plans.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs)

- [ ] **OPR-00952CD2246F** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L16) · `face` — CAM-face · testes · `test('face roughing uses explicit later plans without reading future results or export selection',()=›{` · I□ V□ F□ R□

## [tests/auto/core/heights.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs)

- [ ] **OPR-AEBBD5273E75** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L37) · `face` — CAM-face · testes · `if(result.p.operation==='face')near(sim.stock.removed,0,'face skim never removes material');else assert(sim.stock.removed›0,'fixture should remove material');` · I□ V□ F□ R□
- [ ] **OPR-67B1BE8EB7F1** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L84) · `face` — CAM-face · testes · `const face=generate(plane,{...custom,operation:'face',limitTopRef:'stock-top',limitTopOffset:0,faceZ:-5-custom.top,faceExtension:1,facePattern:'zigzag',step:.5});` · I□ V□ F□ R□
- [ ] **OPR-DCA37A041D87** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L85) · `face` — CAM-face · testes · `checkProgram(face);assert(face.face.target›=custom.top&&face.face.target‹custom.top+.001,'face stays at the rounded block top');` · I□ V□ F□ R□
- [ ] **OPR-419101887F4C** · F5 · P0 · L[86](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L86) · `face` — CAM-face · testes · `assert.equal(face.limits.assumesClearedAbove,false);assert(face.paths.every(row=›row[0][2]›=face.limits.stockTop),'face never enters the block');` · I□ V□ F□ R□
- [ ] **OPR-0C7736B7678B** · F5 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L87) · `face` — CAM-face · testes · `const positiveFace=generate(plane,{...base,operation:'face',faceZ:-base.top,faceExtension:1,facePattern:'oneway',limitTopRef:'stock-top',limitTopOffset:0,limitBott…` · I□ V□ F□ R□
- [ ] **OPR-A3F7FD10361E** · F5 · P0 · L[97](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/heights.test.mjs#L97) · `face` — CAM-face · testes · `assert.throws(()=›generate(plane,{...base,...band,operation:'face',faceZ:0,faceExtension:1,facePattern:'zigzag'}),'face target above upper limit must fail');` · I□ V□ F□ R□

## [tests/auto/core/help.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/help.test.mjs)

- [ ] **OPR-CB5746EE4CCD** · F5 · P0 · L[200](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/help.test.mjs#L200) · `face` — CAM-face · testes · `['face','face',/Múltiplas passagens.*pastilhas.*bloco inteiro.*por fora/],` · I□ V□ F□ R□

## [tests/auto/core/local-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/local-links.test.mjs)

- [ ] **OPR-408A61043B50** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/local-links.test.mjs#L27) · `face` — CAM-face · testes · `const face=result([[[0,0,0],[20,0,0]],[[20,2,0],[0,2,0]],[[0,4,0],[20,4,0]]],{operation:'face',originZValue:0});face.face={target:0};applyLocalLinks(model,face);co…` · I□ V□ F□ R□

## [tests/auto/core/operation-editing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs)

- [ ] **OPR-90252ECD7D2A** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L25) · `face` — CAM-face · testes · `const nodes=new Map(),messages=[],strategies=['face','rough','adaptive3d','contours2d','parallel','zContour','scallop'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-FB01A9F90977** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L177) · `face` — CAM-face · testes · `c.startNewOperation('face',()=›{});` · I□ V□ F□ R□
- [ ] **OPR-B09D1B85AAA9** · F5 · P0 · L[198](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L198) · `face` — CAM-face · testes · `for(const op of ['face','rough','adaptive3d','contours2d','parallel']){c.operation=op;const p=c.readParameters();assert.equal(p.pathControl,'continuous');assert.eq…` · I□ V□ F□ R□
- [ ] **OPR-1CAEE5AE3335** · F5 · P0 · L[210](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L210) · `face` — CAM-face · testes · `for(const op of ['face','adaptive3d','contours2d','parallel']){` · I□ V□ F□ R□
- [ ] **OPR-6941B4A7EB58** · F5 · P0 · L[215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L215) · `face` — CAM-face · testes · `assert.equal(c.readParameters().allowance,['parallel','contours2d','face'].includes(op)?0:.4,op+' starts with its own allowance default');` · I□ V□ F□ R□
- [ ] **OPR-5A9575E063F8** · F5 · P0 · L[218](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L218) · `face` — CAM-face · testes · `const next=op==='face'?'parallel':'face';c.startNewOperation(next,()=›opened++);` · I□ V□ F□ R□
- [ ] **OPR-4C9A5C11FE34** · F5 · P0 · L[231](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L231) · `face` — CAM-face · testes · `c.startNewOperation('face',resume);assert.equal(opened,2);assert.equal(c.editingId,null);assert.equal(c.operation,'face');assert.equal(c.result,null);assert.deepEq…` · I□ V□ F□ R□
- [ ] **OPR-01A5931522E7** · F5 · P0 · L[237](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L237) · `face` — CAM-face · testes · `c.worker={};c.startNewOperation('face',resume);assert.equal(opened,3);assert.equal(c.operation,'adaptive3d');` · I□ V□ F□ R□
- [ ] **OPR-4B9016CBA1EB** · F5 · P0 · L[243](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L243) · `face` — CAM-face · testes · `for(const next of ['parallel','face']){` · I□ V□ F□ R□
- [ ] **OPR-60ACF40F3AF6** · F5 · P0 · L[258](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L258) · `face` — CAM-face · testes · `assert.equal(opened,1);assert.equal(c.operation,'face');assert.equal(c.$.shelf.count,1);` · I□ V□ F□ R□
- [ ] **OPR-3CD03946E0CB** · F5 · P0 · L[283](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L283) · `face` — CAM-face · testes · `c.draftPending=false;c.startNewOperation('face',()=›{});` · I□ V□ F□ R□
- [ ] **OPR-918992542590** · F5 · P0 · L[285](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L285) · `face` — CAM-face · testes · `for(const op of ['face','adaptive3d','contours2d']){c.draftPending=false;c.startNewOperation(op,()=›{});assert.equal(c.$('operation-library-select').value,defaultL…` · I□ V□ F□ R□
- [ ] **OPR-F681DC8D1255** · F5 · P0 · L[288](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L288) · `face` — CAM-face · testes · `for(const op of ['parallel','face','parallel','adaptive3d','contours2d']){c.document.querySelector('[data-op="'+op+'"]').onclick({isTrusted:true});const expected=d…` · I□ V□ F□ R□
- [ ] **OPR-93353DFD6013** · F5 · P0 · L[297](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L297) · `face` — CAM-face · testes · `const {context:c}=harness();let opened=0;c.startNewOperation('face',()=›opened++);` · I□ V□ F□ R□
- [ ] **OPR-C4ABFF32F238** · F5 · P0 · L[298](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L298) · `face` — CAM-face · testes · `assert.equal(c.$.shelf.count,1);assert.equal(opened,1);assert.equal(c.operation,'face');assert.equal(c.entries.length,0);` · I□ V□ F□ R□
- [ ] **OPR-6654DF591FBE** · F5 · P0 · L[396](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L396) · `face` — CAM-face · testes · `c.startNewOperation('face',()=›assert.fail('worker owns this editor'));` · I□ V□ F□ R□
- [ ] **OPR-2460DCD9062C** · F5 · P0 · L[459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L459) · `face` — CAM-face · testes · `for(const op of ['face','adaptive3d','contours2d','parallel','zContour','scallop']){` · I□ V□ F□ R□

## [tests/auto/core/operation-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs)

- [ ] **OPR-0429E58B6DE2** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L163) · `face` — CAM-face · testes · `c.operation='face';const untouched=plain(c.readParameters()),entries=plain(c.entries);assert.throws(()=›c.applyLibraryTool(libraryTool),/topo reto/);assert.deepEqu…` · I□ V□ F□ R□
- [ ] **OPR-B380F1D1519E** · F5 · P0 · L[196](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L196) · `face` — CAM-face · testes · `c.operation='face';c.applyLibraryTool(face);` · I□ V□ F□ R□
- [ ] **OPR-0EEA31CD5FDB** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L317) · `face` — CAM-face · testes · `const profiles=Object.fromEntries(['face','rough','adaptive3d','contours2d','profile2d','parallel'].map(op=›[op,{...baseline}]));` · I□ V□ F□ R□

## [tests/auto/core/plugin-installation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-installation.test.mjs)

- [ ] **OPR-06A7EA79A643** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-installation.test.mjs#L68) · `face` — CAM-face · testes · `m=›{m.contributions.operations.push({id:'face',action:'inspect'});},` · I□ V□ F□ R□

## [tests/auto/core/plugin-setup-sheet.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-setup-sheet.test.mjs)

- [ ] **OPR-7A716F4A8722** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-setup-sheet.test.mjs#L23) · `face` — CAM-face · testes · `result:{paths:[{secret:'secretToolpath'}],p:{diameter:4,tool:'flat',reach:24,operation:'face'}}` · I□ V□ F□ R□

## [tests/auto/core/plugin-vectors.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs)

- [ ] **OPR-334F02FB53F5** · F5 · P0 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs#L136) · `face` — CAM-face · testes · `for(const patch of [{operation:'face'},{version:2},{selection:'outline'},{dxfProfileIds:[4]},{diameter:3},{calculate:true}])` · I□ V□ F□ R□

## [tests/auto/core/preset-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs)

- [ ] **OPR-960E00CBE52C** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L78) · `face` — CAM-face · testes · `for(const operation of ['face','contours2d','profile2d','adaptive3d'])assert.ok(presetProposal(cone,target(cone,operation),{tools}).blocked);` · I□ V□ F□ R□

## [tests/auto/core/program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/program.test.mjs)

- [ ] **OPR-208A5C6077D2** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/program.test.mjs#L7) · `face` — CAM-face · testes · `const model=demoFaces(),p={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:10,depth:2,flute:25,allowance:0,margin:1,top:1,tool:'…` · I□ V□ F□ R□

## [tests/auto/core/setup-update.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-update.test.mjs)

- [ ] **OPR-ACC49D12A48E** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-update.test.mjs#L9) · `face` — CAM-face · testes · `const snapshot=structuredClone(parameters),updated=updateSetupParameters(parameters,{...setup,feed:999,safe:999,areaFaces:[],operation:'face'});` · I□ V□ F□ R□

## [tests/auto/core/stock-margins.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs)

- [ ] **OPR-4BA3C7E4789F** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L9) · `face` — CAM-face · testes · `for(const operation of ['parallel','rough','face'])for(const direction of ['x','y'])for(const originAxis of ['x+','y+']){` · I□ V□ F□ R□
- [ ] **OPR-536DB1D83271** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L10) · `face` — CAM-face · testes · `const out=generate(model,{...p,operation,direction,originAxis,...(operation==='face'?{faceZ:-p.top}:{})}),xs=out.paths.flat().map(v=›v[0]),ys=out.paths.flat().map(…` · I□ V□ F□ R□
- [ ] **OPR-9763C7507622** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L12) · `face` — CAM-face · testes · `assert.ok(Math.abs(Math.min(...xs)-(-5-(operation==='face'&&alongX?extra:0)))‹1e-8);` · I□ V□ F□ R□
- [ ] **OPR-E2CD49D18DFC** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L13) · `face` — CAM-face · testes · `assert.ok(Math.abs(Math.max(...xs)-(17+(operation==='face'&&alongX?extra:0)))‹1e-8);` · I□ V□ F□ R□
- [ ] **OPR-3AF6E49F21F2** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L14) · `face` — CAM-face · testes · `assert.ok(Math.abs(Math.min(...ys)-(-2-(operation==='face'&&!alongX?extra:0)))‹1e-8);` · I□ V□ F□ R□
- [ ] **OPR-F23A10B38F83** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L15) · `face` — CAM-face · testes · `assert.ok(Math.abs(Math.max(...ys)-(12+(operation==='face'&&!alongX?extra:0)))‹1e-8);` · I□ V□ F□ R□
- [ ] **OPR-9190653E7C84** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L17) · `face` — CAM-face · testes · `if(operation==='face'){const sim=new Simulation(out);while(!sim.advance(sim.plan.duration,1000000,Infinity)){}assert.ok(sim.stock.heights.every(z=›Math.abs(z-p.top…` · I□ V□ F□ R□

## [tests/auto/core/tapered-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tapered-tool.test.mjs)

- [ ] **OPR-A9F51A75D2CC** · F5 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tapered-tool.test.mjs#L45) · `face` — CAM-face · testes · `assert.throws(()=›generate(ramp,{...p,operation:'face'}),/Faceamento/);` · I□ V□ F□ R□

## [tests/auto/core/tolerance-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs)

- [ ] **OPR-6795E47823C4** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L80) · `face` — CAM-face · testes · `while(!sim.advance(sim.plan.duration,200000,Infinity)){}if(result.p.operation==='face')assert.ok(Math.abs(sim.stock.removed)‹1e-8,'top-only facing must preserve th…` · I□ V□ F□ R□
- [ ] **OPR-DBA91AF67E65** · F5 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L87) · `face` — CAM-face · testes · `const frame=flatSelectedFrame(),faceP={...base,operation:'face',faceZ:-base.top,faceExtension:2,facePattern:'zigzag',allowance:0},contourP={...base,operation:'cont…` · I□ V□ F□ R□
- [ ] **OPR-0A299DC0DA3A** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L88) · `face` — CAM-face · testes · `const legacyFixtures=[['parallel',plane,base],['rough',plane,{...base,operation:'rough'}],['face',frame,faceP],['contours2d',demoContours2D(),contourP]];` · I□ V□ F□ R□
- [ ] **OPR-0038BCF5DFED** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L119) · `face` — CAM-face · testes · `}else if(name==='face')assert.ok(result.paths.every(row=›row.every(point=›point[2]›=p.top&&point[2]‹=p.top+.0011)),'face remains at nominal stock top');` · I□ V□ F□ R□

## [tests/auto/core/zero-axes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/zero-axes.test.mjs)

- [ ] **OPR-E4AD99A9A894** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/zero-axes.test.mjs#L20) · `face` — CAM-face · testes · `for(const operation of ['parallel','rough','face']){const r=generate(model,{...p,originAxis:axis,operation}),baseline=generate(model,{...p,operation,direction:axis…` · I□ V□ F□ R□

## [tests/auto/importers/stl-expanded.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-expanded.test.mjs)

- [ ] **OPR-58A19ED7FF35** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-expanded.test.mjs#L17) · `face` — CAM-face · testes · `const parameters={operation:'face',tool:'flat',diameter:4,flute:45,reach:60,shankDiameter:4,` · I□ V□ F□ R□

## [tests/auto/kernel/cam-comparison.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs)

- [ ] **OPR-121BBF4DAD8A** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L17) · `face` — CAM-face · testes · `const face=await referenceCase('face'),plate=await referenceCase('p01');` · I□ V□ F□ R□
- [ ] **OPR-988659362EA3** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L21) · `face` — CAM-face · testes · `const plane=run('face',face,facing),p01=run('p01',plate,program);` · I□ V□ F□ R□
- [ ] **OPR-D7C32DDD1716** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L22) · `face` — CAM-face · testes · `const checkFace=text=›compare('face',plane,run('face',face,text),policy);` · I□ V□ F□ R□
- [ ] **OPR-DF12ACB54F02** · F5 · P0 · L[102](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L102) · `face` — CAM-face · testes · `const changed=run('face',face,text);` · I□ V□ F□ R□
- [ ] **OPR-57DB1CA8677F** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L103) · `face` — CAM-face · testes · `const report=compare('face',changed,changed,rules);` · I□ V□ F□ R□
- [ ] **OPR-4650B1985382** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L120) · `face` — CAM-face · testes · `assert.equal(verdict(['p01','face'],[gain,loss]),'failed');` · I□ V□ F□ R□
- [ ] **OPR-FB2C8E179342** · F5 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L124) · `face` — CAM-face · testes · `const a=calculate('face',face,limits.cases.face,api);` · I□ V□ F□ R□
- [ ] **OPR-451CBDF9DD85** · F5 · P0 · L[125](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L125) · `face` — CAM-face · testes · `const b=calculate('face',face,limits.cases.face,api);` · I□ V□ F□ R□
- [ ] **OPR-AA3047BBA7DC** · F5 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L128) · `face` — CAM-face · testes · `const split=calculate('face',face,limits.cases.face,{...api,generate(...args){` · I□ V□ F□ R□
- [ ] **OPR-13223B2110A5** · F5 · P0 · L[133](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L133) · `face` — CAM-face · testes · `const report=compare('face',a,split,policy);` · I□ V□ F□ R□
- [ ] **OPR-25D431BA35A3** · F5 · P0 · L[173](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L173) · `face` — CAM-face · testes · `const worse=run('face',face,facing.replaceAll('Z-1.500','Z-1.480'));` · I□ V□ F□ R□
- [ ] **OPR-351EAB4281EE** · F5 · P0 · L[174](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L174) · `face` — CAM-face · testes · `assert.equal(row(compare('face',plane,worse,strict),'quality','height').limit,0);` · I□ V□ F□ R□
- [ ] **OPR-9F746C667185** · F5 · P0 · L[187](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L187) · `face` — CAM-face · testes · `calculate('face',face,limits.cases.face,{...api,generate});` · I□ V□ F□ R□
- [ ] **OPR-ED9B9E26C03C** · F5 · P0 · L[189](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L189) · `face` — CAM-face · testes · `report=failure('face',error);` · I□ V□ F□ R□
- [ ] **OPR-040420C165EA** · F5 · P0 · L[196](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L196) · `face` — CAM-face · testes · `assert.equal(verdict(['face','p01'],[compare('face',plane,plane,policy)]),'failed');` · I□ V□ F□ R□
- [ ] **OPR-B026F539E15A** · F5 · P0 · L[197](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L197) · `face` — CAM-face · testes · `assert.throws(()=›calculate('face',face,limits.cases.face,{...api,gcode:()=›facing.replace('F300.000','F301')}),/mismatch line/);` · I□ V□ F□ R□
- [ ] **OPR-38E885A75CCE** · F5 · P0 · L[198](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L198) · `face` — CAM-face · testes · `for(const mode of ['assembly','3+1','rotary'])assert.throws(()=›parametersFor('face',{...face,mode}),/XYZ only/);` · I□ V□ F□ R□
- [ ] **OPR-DDE6CD99D4E1** · F5 · P0 · L[258](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L258) · `face` — CAM-face · testes · `const result=compare('face',plane,changed('face',face,{step:1}),policy);` · I□ V□ F□ R□
- [ ] **OPR-6DC666361978** · F5 · P0 · L[315](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L315) · `face` — CAM-face · testes · `return {operations:[{operation:'face',metrics,locations:{},field,nx:7,x0:0,y0:0,load:new Float64Array(49)}]};` · I□ V□ F□ R□
- [ ] **OPR-D9CE9B99AE8C** · F5 · P0 · L[325](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L325) · `face` — CAM-face · testes · `const result=compare('face',a,b,rules);` · I□ V□ F□ R□
- [ ] **OPR-7BC8005F978D** · F5 · P0 · L[343](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L343) · `face` — CAM-face · testes · `const failed=compare('face',a,b,strictPolicy(proposed,base));` · I□ V□ F□ R□
- [ ] **OPR-A4DF8ECDD31F** · F5 · P0 · L[348](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L348) · `face` — CAM-face · testes · `const item=compare('face',a,b,approved);` · I□ V□ F□ R□
- [ ] **OPR-169DF5C931B1** · F5 · P0 · L[352](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-comparison.test.mjs#L352) · `face` — CAM-face · testes · `const above=compare('face',a,patchRun([[9,.051]]),approved);` · I□ V□ F□ R□

## [tests/auto/kernel/cam-reference.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-reference.test.mjs)

- [ ] **OPR-A20EA5112D01** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-reference.test.mjs#L19) · `face` — CAM-face · testes · `for(const id of ['face','p01'])test('CAM reference / '+id,async()=›{` · I□ V□ F□ R□
- [ ] **OPR-A70C4629D8A4** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-reference.test.mjs#L23) · `face` — CAM-face · testes · `if(id==='face'){` · I□ V□ F□ R□

## [tests/auto/kernel/link-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs)

- [ ] **OPR-FE21B936F7A4** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L65) · `face` — CAM-face · testes · `replay({...base,operation:'face',faceMarginX:2,faceMarginY:1});` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-app.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs)

- [ ] **OPR-BDC1BEA0F526** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L137) · `face` — CAM-face · testes · `assert.equal(entry.parameters.allowance,['parallel','contours2d','profile2d','face'].includes(strategy)?0:.4);` · I□ V□ F□ R□

## [tests/auto/mcp/native-facing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs)

- [ ] **OPR-3DBCA08129D9** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs#L22) · `face` — CAM-face · testes · `const resolve=(patch,host=workbench)=›resolveNativeOperation('face',1,host,patch);` · I□ V□ F□ R□
- [ ] **OPR-820A4A19D0C9** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs#L33) · `face` — CAM-face · testes · `const c={calculationJobs:createCalculationJobs(),$,model,operation:'face',selectedFaces:new Set(values.areaFaces),cavitySelections:values.areaCavities,` · I□ V□ F□ R□
- [ ] **OPR-4D767C04D609** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs#L53) · `face` — CAM-face · testes · `{projectId:state.id,expectedRevision:state.revision,...(state.entries.length?{operationId:1}:{operation:'face'}),...args},{allowChanges});` · I□ V□ F□ R□
- [ ] **OPR-642776861BCE** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs#L63) · `face` — CAM-face · testes · `const proposed=resolve(patch,{...workbench,snapshot:{...h.state.defaults,operation:'face'}});` · I□ V□ F□ R□
- [ ] **OPR-48E972D852BD** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs#L76) · `face` — CAM-face · testes · `const descriptor=nativeOperationDescriptor('face',1);` · I□ V□ F□ R□
- [ ] **OPR-6749A0DD0095** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs#L78) · `face` — CAM-face · testes · `for(const [id,version] of [['Faceamento',1],['face',2],['__proto__',1]])assert.throws(()=›nativeOperationDescriptor(id,version),{code:'UNSUPPORTED_OPERATION'});` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-coolant.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-coolant.test.mjs)

- [ ] **OPR-ED2A7BDA318E** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-coolant.test.mjs#L43) · `face` — CAM-face · testes · `const face=generate(demoFaces(),{operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-integration.test.mjs)

- [ ] **OPR-EA8C7EBC8706** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-integration.test.mjs#L22) · `face` — CAM-face · testes · `const parameters={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs)

- [ ] **OPR-5625564F5EE6** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L9) · `face` — CAM-face · testes · `const face={operation:'face',toolType:'face-mill',flute:5,flutes:3,shankDiameter:40,reach:50,bodyLength:20,` · I□ V□ F□ R□
- [ ] **OPR-1FFF30C903AB** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L28) · `face` — CAM-face · testes · `assert.deepEqual(record,[9,'face mill','1',1,50,0,0,0,0,3,5,40,20,50,5000,5000,1,1,1,'myToolDescription','myToolComment']);` · I□ V□ F□ R□
- [ ] **OPR-0BE04E235E38** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L39) · `face` — CAM-face · testes · `const result=generate(demoFaces(),{operation:'face',tool:'face-mill',diameter:50,flute:5,flutes:3,leadAngle:90,` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-library.test.mjs)

- [ ] **OPR-C7308D33E51F** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-library.test.mjs#L19) · `face` — CAM-face · testes · `const params={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs)

- [ ] **OPR-061F4885020F** · F5 · P0 · L[139](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L139) · `face` — CAM-face · testes · `const parameters=geo.parameters({...p,operation:'face',diameter:6,step:3,resolution:1,` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-units.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-units.test.mjs)

- [ ] **OPR-7EE8CA4EA151** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-units.test.mjs#L76) · `face` — CAM-face · testes · `draft:{parameters:{operation:'face'},toolNumber:1,name:'Top'},postProcessor:profile.id,units:{display:'mm',output:'in'}});` · I□ V□ F□ R□

## [tests/auto/postprocessors/local-output.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/local-output.test.mjs)

- [ ] **OPR-0F98CB2FD04E** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/local-output.test.mjs#L54) · `face` — CAM-face · testes · `s.entries[1].result.p.operation='face';s.entries[1].result.algorithmRevision=999;` · I□ V□ F□ R□

## [tests/auto/postprocessors/nc-language.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-language.test.mjs)

- [ ] **OPR-49517A13D636** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-language.test.mjs#L109) · `face` — CAM-face · testes · `const parameters=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,` · I□ V□ F□ R□

## [tests/auto/postprocessors/operation-coolant.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/operation-coolant.test.mjs)

- [ ] **OPR-57D04395E798** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/operation-coolant.test.mjs#L13) · `face` — CAM-face · testes · `const result=generate(demoFaces(),{operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,` · I□ V□ F□ R□

## [tests/auto/projects/face-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/face-project.test.mjs)

- [ ] **OPR-B08DA17BB6E7** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/face-project.test.mjs#L6) · `face` — CAM-face · testes · `const face={operation:'face',tool:'flat',diameter:4,flute:15,step:1.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:12,depth:1,allowance:.7,marginX:1,marginY:1,…` · I□ V□ F□ R□
- [ ] **OPR-F543194BC5BA** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/face-project.test.mjs#L65) · `face` — CAM-face · testes · `const noFace=oldFile();noFace.draft.parameters.operation='parallel';noFace.operations=noFace.operations.filter(item=›item.parameters.operation!=='face');` · I□ V□ F□ R□

## [tests/auto/projects/operation-drafts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/operation-drafts.test.mjs)

- [ ] **OPR-E540608F3F15** · F5 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/operation-drafts.test.mjs#L45) · `face` — CAM-face · testes · `[{...edit,parameters:{...edit.parameters,operation:'face'}}],[{...edit,parameters:{...edit.parameters,areaFaces:[500000]}}]]){` · I□ V□ F□ R□

## [tests/auto/projects/project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs)

- [ ] **OPR-A373A5DB56AD** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L176) · `face` — CAM-face · testes · `for(const version of [1,PROJECT_VERSION])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/projects/rest-machining-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs)

- [ ] **OPR-FD68337F1447** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs#L19) · `face` — CAM-face · testes · `for(const operation of ['face','rough','parallel','contours2d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/projects/roughing-3d-order.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs)

- [ ] **OPR-E8B915C12845** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L58) · `face` — CAM-face · testes · `for(const operation of ['adaptive2d','parallel','profile2d','face','rough']){` · I□ V□ F□ R□

## [tests/auto/projects/smoothing-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs)

- [ ] **OPR-4C4820034FBB** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs#L24) · `face` — CAM-face · testes · `for(const operation of ['face','rough','adaptive3d','contours2d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/rotary/controller-rotary.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/controller-rotary.test.mjs)

- [ ] **OPR-28310B3A7F24** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/controller-rotary.test.mjs#L63) · `face` — CAM-face · testes · `const face={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,` · I□ V□ F□ R□

## [tests/auto/rotary/fluidnc-rotary-m6.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/fluidnc-rotary-m6.test.mjs)

- [ ] **OPR-BC05033AF090** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/fluidnc-rotary-m6.test.mjs#L43) · `face` — CAM-face · testes · `const face={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:50,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-ab-output.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs)

- [ ] **OPR-EDAC10D5BB0F** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs#L28) · `face` — CAM-face · testes · `const parameters=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-collisions.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs)

- [ ] **OPR-A2C554D6A249** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs#L112) · `face` — CAM-face · testes · `const p=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-indexed-limits.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs)

- [ ] **OPR-41C398B9CC07** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs#L18) · `face` — CAM-face · testes · `const base=geo.parameters({operation:'face',rotaryAngle:angle,diameter:4,flute:45,reach:60,shankDiameter:4,` · I□ V□ F□ R□
- [ ] **OPR-BFC094D6919F** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs#L25) · `face` — CAM-face · testes · `for(const operation of ['face','contours2d','adaptive2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']){` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-nc.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-nc.test.mjs)

- [ ] **OPR-4D29CF6C02DA** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-nc.test.mjs#L17) · `face` — CAM-face · testes · `const parameters=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-volume.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-volume.test.mjs)

- [ ] **OPR-AEFB239973CC** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-volume.test.mjs#L11) · `face` — CAM-face · testes · `const p={...flat,operation:'face',marginX:0,marginY:m,resolution:.2,top:Math.max(0,oz),bottomMargin:Math.max(0,-oz)};` · I□ V□ F□ R□

## [tests/auto/safety/fixture-paths.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs)

- [ ] **OPR-34E442E064B4** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs#L8) · `face` — CAM-face · testes · `const p={operation:'face',tool:'flat',diameter:2,flute:5,reach:15,shankDiameter:2,holderDiameter:8,holderLength:10,feed:1200,plunge:300,rpm:15000,safe:4,depth:1,st…` · I□ V□ F□ R□

## [tests/auto/safety/fixtures-portable.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-portable.test.mjs)

- [ ] **OPR-70C861C3AF06** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-portable.test.mjs#L47) · `face` — CAM-face · testes · `const p={operation:'face',tool:'flat',diameter:4,flute:5,reach:15,shankDiameter:4,holderDiameter:12,holderLength:10,feed:1000,plunge:300,rpm:15000,safe:20,depth:1,…` · I□ V□ F□ R□

## [tests/auto/safety/machine-holder-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/machine-holder-integration.test.mjs)

- [ ] **OPR-590FD15BF29B** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/machine-holder-integration.test.mjs#L10) · `face` — CAM-face · testes · `const p={operation:'face',tool:'flat',diameter:2,flute:4,reach:10,shankDiameter:2,holderDiameter:99,holderLength:99,feed:1200,plunge:300,rpm:15000,safe:5,depth:1,s…` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets-operation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs)

- [ ] **OPR-329938DEEB3E** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L48) · `face` — CAM-face · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-329938DEEB3E-2** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L61) · `face` — CAM-face · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-08C1499311AD** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L73) · `face` — CAM-face · testes · `const h=harness('face'),c=h.c;c.$('faceMultiPass').checked=true;` · I□ V□ F□ R□
- [ ] **OPR-1839A321D07A** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L76) · `face` — CAM-face · testes · `assert.deepEqual(plain(c.entries),before,'face preset depth only changes the current draft');` · I□ V□ F□ R□
- [ ] **OPR-329938DEEB3E-3** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L80) · `face` — CAM-face · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-2F7CCA776354** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L103) · `face` — CAM-face · testes · `const tool=defaultLibraryTools()[0],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs)

- [ ] **OPR-3A4BFDF01364** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L5) · `face` — CAM-face · testes · `const materials=['softwood','plywood','hardwood','aluminum'],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-A7DC79E4D5D7** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L63) · `face` — CAM-face · testes · `for(const operation of ['face','contours2d','parallel']){const result=mapped(settings,{...base,operation});for(const key of ['depth','adaptiveFineStep','adaptiveLo…` · I□ V□ F□ R□
- [ ] **OPR-A960A50B3DC8** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L68) · `face` — CAM-face · testes · `const result=mapped(settings,{...base,operation:'face',faceMultiPass,faceExtraPasses:3,faceMarginX:2,faceMarginY:4});` · I□ V□ F□ R□
- [ ] **OPR-CD4E817AC570** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L73) · `face` — CAM-face · testes · `const p={...base,operation:'face',faceMultiPass:true,faceExtraPasses:3,faceMarginX:2,faceMarginY:4},before=structuredClone(p),result=getMaterialPreset(material,p);` · I□ V□ F□ R□
- [ ] **OPR-426427B5B878** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L79) · `face` — CAM-face · testes · `const shallowFace=mapped(settings,{...base,operation:'face',faceMultiPass:true,faceExtraPasses:3,flute:2});` · I□ V□ F□ R□

## [tests/auto/simulation/simulation-stock-clearance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-stock-clearance.test.mjs)

- [ ] **OPR-AA6007CF8FBE** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-stock-clearance.test.mjs#L10) · `face` — CAM-face · testes · `const stock=createStock({modelSize:[24,20,15],p:{...base,operation:'face',top:0,resolution:.25}},{quality:'standard'});` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-28142676F6A2** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L59) · `face` — CAM-face · testes · `for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-54747613048F** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `face` — CAM-face · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-A15DC3DEB8DD** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `face` — CAM-face · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/slot-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs)

- [ ] **OPR-A11454B114B5** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs#L59) · `face` — CAM-face · testes · `for(const op of ['trace','profile2d','face','parallel','scallop','drill','vcarve','contours2d']){` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-9EC331536B4A** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L51) · `face` — CAM-face · testes · `test('face mill: insert angle relative to XY and non-cutting body and shank',()=›{` · I□ V□ F□ R□
- [ ] **OPR-9BD068D9C76F** · F5 · P0 · L[101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L101) · `face` — CAM-face · testes · `for(const op of ['face','parallel','contours2d']){` · I□ V□ F□ R□
- [ ] **OPR-6B705F883D3B** · F5 · P0 · L[111](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L111) · `face` — CAM-face · testes · `assert.equal(isMillCompatible(tool,'face'),true);` · I□ V□ F□ R□

## [tests/auto/tools/thread-mill.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs)

- [ ] **OPR-A8DE7977114D** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L36) · `face` — CAM-face · testes · `for(const op of ['bore','profile2d','parallel','trace','face','zContour','drill','scallop'])assert.equal(isMillCompatible(saved,op),false);` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-EBBA0E95273E** · F5 · P0 · L[91](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L91) · `face` — CAM-face · testes · `assert.equal(defaultToolForOperation(imperial,'face').diameter,4,'reference cutters never replace a missing metric default');` · I□ V□ F□ R□
- [ ] **OPR-2C7824A5C4CF** · F5 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L124) · `face` — CAM-face · testes · `for(const op of ['face','rough','adaptive3d','contours2d'])assert.equal(defaultToolForOperation(presets,op).id,presets[0].id);` · I□ V□ F□ R□
- [ ] **OPR-24080BD7838E** · F5 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L128) · `face` — CAM-face · testes · `for(const op of ['face','rough','adaptive3d','contours2d'])assert.deepEqual(defaultToolForOperation([renumberedDefault,numberedFlat],op),numberedFlat,'T1 takes pre…` · I□ V□ F□ R□
- [ ] **OPR-D071EAB3CA39** · F5 · P0 · L[129](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L129) · `face` — CAM-face · testes · `assert.equal(Object.hasOwn(defaultToolForOperation([],'face'),'id'),false,'temporary defaults never select a nonexistent library record');` · I□ V□ F□ R□
- [ ] **OPR-0FC69506FA6C** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L317) · `face` — CAM-face · testes · `for(const op of ['profile2d','face','contours2d','adaptive3d'])assert.equal(defaultToolForOperation(next,op).toolNumber,1);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-E9F1D227B823** · F5 · P0 · L[294](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L294) · `face` — CAM-face · testes · `for(operation of ['vcarve','parallel','drill','face','scallop','contours2d','adaptive2d'])assert.equal(listed(),false,operation);` · I□ V□ F□ R□
- [ ] **OPR-476A44A73534** · F5 · P0 · L[328](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L328) · `face` — CAM-face · testes · `xyz=true;for(operation of ['drill','parallel','vcarve','contours2d','face','scallop','adaptive2d'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-FB6A82F2BBBF** · F5 · P0 · L[356](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L356) · `face` — CAM-face · testes · `let operation='face',allowed=true;` · I□ V□ F□ R□
- [ ] **OPR-E92D0FD13E12** · F5 · P0 · L[389](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L389) · `face` — CAM-face · testes · `for(const op of ['profile2d','trace','face','contours2d','adaptive3d','scallop']){operation=op;assert.equal(listed(),false);}` · I□ V□ F□ R□
- [ ] **OPR-5634EE98CEF9** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L443) · `face` — CAM-face · testes · `for(operation of ['bore','trace','profile2d','drill','face','parallel','scallop'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-12FE987B525D** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `face` — CAM-face · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-FAD020DF6E59** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L41) · `face` — CAM-face · testes · `const operationIds=['face','rough','adaptive3d','contours2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-04D3D7E99284** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L69) · `face` — CAM-face · testes · `h.submit();assert.equal(h.node('message').dataset.kind,'success');const saved=savedRecord(h,selected.id);assert.equal(profile(saved).feed,2222);assert.equal(profil…` · I□ V□ F□ R□
- [ ] **OPR-F48DFC583357** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L84) · `face` — CAM-face · testes · `h.ui.edit(custom.id);h.select('operation','face');h.edit('feed',1900);h.submit();const revised=savedRecord(h,custom.id);assert.equal(profile(revised,'face').feed,1…` · I□ V□ F□ R□
- [ ] **OPR-20D31F522536** · F5 · P0 · L[179](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L179) · `face` — CAM-face · testes · `for(const operation of ['face','rough','contours2d'])assert.deepEqual(profile(saved,operation),profile(record,operation));` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-95696ECD2741** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L26) · `face` — CAM-face · testes · `for(const op of ['vcarve','trace','thread','bore','face'])assert.deepEqual(regionModes(op,false,()=›true),[]);` · I□ V□ F□ R□

## [tests/auto/ui/smoothing-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs)

- [ ] **OPR-FAC6E10994F9** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L14) · `face` — CAM-face · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/ui/tablet-web.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs)

- [ ] **OPR-4094D0CBD80B** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L12) · `face` — CAM-face · testes · `const known=new Set(['contours2d','parallel','face','trace','rotary-trace']);` · I□ V□ F□ R□
- [ ] **OPR-9D0C864A9BB7** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L17) · `face` — CAM-face · testes · `assert.deepEqual(tabletShortcutIds(['face',null,'face','stale','rotary-trace','trace'],known),['face','rotary-trace','trace']);` · I□ V□ F□ R□
- [ ] **OPR-6D21D2470017** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L18) · `face` — CAM-face · testes · `const updated=moveTabletShortcut(defaults,'face',true,'parallel');` · I□ V□ F□ R□
- [ ] **OPR-CADB8BAAA80C** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L19) · `face` — CAM-face · testes · `assert.deepEqual(updated,['contours2d','face','parallel']);` · I□ V□ F□ R□
- [ ] **OPR-1F40B9965B06** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L20) · `face` — CAM-face · testes · `assert.deepEqual(moveTabletShortcut(updated,'parallel',true,'face'),['contours2d','parallel','face']);` · I□ V□ F□ R□
- [ ] **OPR-CB1F0D9A398C** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L21) · `face` — CAM-face · testes · `assert.deepEqual(moveTabletShortcut(updated,'face',true,'face'),updated);` · I□ V□ F□ R□
- [ ] **OPR-1CDA7EEA297A** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L22) · `face` — CAM-face · testes · `assert.deepEqual(moveTabletShortcut(updated,'face',false),defaults);` · I□ V□ F□ R□
- [ ] **OPR-7FC8B41DA2C9** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L23) · `face` — CAM-face · testes · `assert.deepEqual(moveTabletShortcut(['face'],'face',false),[]);` · I□ V□ F□ R□

## [tests/auto/ui/viewport-layers.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/viewport-layers.test.mjs)

- [ ] **OPR-B0D39B626DD6** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/viewport-layers.test.mjs#L27) · `face` — CAM-face · testes · `const form=readViewportInputs(key=›({value:values[key],checked:key==='showlimits'}),'face');` · I□ V□ F□ R□

## [tests/browser/controller-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/controller-browser.cjs)

- [ ] **OPR-E8BA475C6EE9** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/controller-browser.cjs#L11) · `face` — CAM-face · testes · `const face={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,` · I□ V□ F□ R□

## [tests/browser/cps-editor-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/cps-editor-browser.cjs)

- [ ] **OPR-2902D57A63E8** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/cps-editor-browser.cjs#L12) · `face` — CAM-face · testes · `const face={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,` · I□ V□ F□ R□

## [tests/browser/custom-post-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/custom-post-portable.cjs)

- [ ] **OPR-EE2ACD0E4FF5** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/custom-post-portable.cjs#L9) · `face` — CAM-face · testes · `const face={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,` · I□ V□ F□ R□
