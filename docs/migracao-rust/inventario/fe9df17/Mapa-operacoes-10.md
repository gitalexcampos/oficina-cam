# Mapa operacoes · 2566 a 2850 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [tests/auto/tools/chamfer-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs)

- [ ] **OPR-A542F292D841** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L73) · `profile2d` — CAM-profile2d · testes · `for(const other of ['thread','trace','profile2d','vcarve'])assert.ok(presetProposal(saved,{...op,operation:other}).blocked);` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-A05BC5F6DA80** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L65) · `profile2d` — CAM-profile2d · testes · `for(const op of ['trace','profile2d'])assert.equal(isMillCompatible(mill,op),true);` · I□ V□ F□ R□

## [tests/auto/tools/profile-ramp-feed.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/profile-ramp-feed.test.mjs)

- [ ] **OPR-1737F00FDFE1** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/profile-ramp-feed.test.mjs#L7) · `profile2d` — CAM-profile2d · testes · `const base={operation:'profile2d',profilePassMode:'continuous',diameter:4,feed:1000,profileRampFeed:1000,plunge:300,rpm:15000,flutes:2};` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-D9C070187267** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L39) · `profile2d` — CAM-profile2d · testes · `for(const op of ['trace','profile2d'])assert.ok(isMillCompatible(point,op));` · I□ V□ F□ R□

## [tests/auto/tools/slot-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs)

- [ ] **OPR-7E183DB4219F** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs#L59) · `profile2d` — CAM-profile2d · testes · `for(const op of ['trace','profile2d','face','parallel','scallop','drill','vcarve','contours2d']){` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-2C462373CDBF** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L112) · `profile2d` — CAM-profile2d · testes · `for(const operation of ['profile2d','contours2d','trace','parallel','rough','adaptive3d'])` · I□ V□ F□ R□

## [tests/auto/tools/thread-mill.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs)

- [ ] **OPR-A0D5E0C6C56B** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L36) · `profile2d` — CAM-profile2d · testes · `for(const op of ['bore','profile2d','parallel','trace','face','zContour','drill','scallop'])assert.equal(isMillCompatible(saved,op),false);` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-54126C86B9DA** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L317) · `profile2d` — CAM-profile2d · testes · `for(const op of ['profile2d','face','contours2d','adaptive3d'])assert.equal(defaultToolForOperation(next,op).toolNumber,1);` · I□ V□ F□ R□
- [ ] **OPR-E47A19036F82** · F5 · P0 · L[354](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L354) · `profile2d` — CAM-profile2d · testes · `assert.deepEqual(defaultToolForOperation(presets,'profile2d'),presets[0]);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-34FBC35904A0** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L292) · `profile2d` — CAM-profile2d · testes · `operation='profile2d';assert.equal(listed(),false,'rotary 2D Contour');` · I□ V□ F□ R□
- [ ] **OPR-76CC7C0328F5** · F5 · P0 · L[327](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L327) · `profile2d` — CAM-profile2d · testes · `operation='profile2d';assert.ok(listed());xyz=false;assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-E21CFEFAE680** · F5 · P0 · L[389](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L389) · `profile2d` — CAM-profile2d · testes · `for(const op of ['profile2d','trace','face','contours2d','adaptive3d','scallop']){operation=op;assert.equal(listed(),false);}` · I□ V□ F□ R□
- [ ] **OPR-40332BF3CBEF** · F5 · P0 · L[397](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L397) · `profile2d` — CAM-profile2d · testes · `for(const op of ['profile2d','trace']){operation=op;assert.ok(listed());}` · I□ V□ F□ R□
- [ ] **OPR-B6F5C2E6378A** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L443) · `profile2d` — CAM-profile2d · testes · `for(operation of ['bore','trace','profile2d','drill','face','parallel','scallop'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-036106B161BD** · F5 · P0 · L[528](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L528) · `profile2d` — CAM-profile2d · testes · `operation='profile2d';h.ui.updatePlungeNotice();assert.ok(pick.hidden&&manager.hidden&&manual.hidden);` · I□ V□ F□ R□
- [ ] **OPR-816F8FAF68FC** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `profile2d` — CAM-profile2d · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/ui/dovetail-access.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-access.test.mjs)

- [ ] **OPR-C2628639DB5D** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-access.test.mjs#L14) · `profile2d` — CAM-profile2d · testes · `const contour={operation:'profile2d',areaMode:'model-lines',tool:'dovetail',diameter:12,allowance:0,` · I□ V□ F□ R□

## [tests/auto/ui/dovetail-joint-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-joint-ui.test.mjs)

- [ ] **OPR-B70FB72FE07B** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-joint-ui.test.mjs#L76) · `profile2d` — CAM-profile2d · testes · `for(const patch of [{operation:'profile2d'},{tool:'flat'},{cylinderTrace:true},{rotaryAngle:0}]){` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-565B27AAB563** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L69) · `profile2d` — CAM-profile2d · testes · `h.submit();assert.equal(h.node('message').dataset.kind,'success');const saved=savedRecord(h,selected.id);assert.equal(profile(saved).feed,2222);assert.equal(profil…` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-4FD20F909625** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L21) · `profile2d` — CAM-profile2d · testes · `for(const op of ['profile2d','chamfer']){` · I□ V□ F□ R□

## [tests/auto/ui/smoothing-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs)

- [ ] **OPR-0F7852B0081C** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/smoothing-ui.test.mjs#L14) · `profile2d` — CAM-profile2d · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/browser/dovetail-access-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/dovetail-access-browser.cjs)

- [ ] **OPR-892EE07BE8B0** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/dovetail-access-browser.cjs#L34) · `profile2d` — CAM-profile2d · testes · `for(const [op,blind,margin] of [['trace',false,0],['profile2d',true,0],['trace',false,3]]){` · I□ V□ F□ R□

## [tests/browser/dovetail-stock-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/dovetail-stock-browser.cjs)

- [ ] **OPR-7708DB6FFD01** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/dovetail-stock-browser.cjs#L21) · `profile2d` — CAM-profile2d · testes · `const parameters={...setup,...cut,operation:'profile2d',direction:'x',resolution:.1,safe:6,allowance:0,step:1,depth,` · I□ V□ F□ R□

## [tests/browser/leads-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/leads-browser.cjs)

- [ ] **OPR-203B25855361** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/leads-browser.cjs#L76) · `profile2d` — CAM-profile2d · testes · `await page.locator('#workbench-operations button[data-cam-help="profile2d"]').click();` · I□ V□ F□ R□

## [tests/browser/plugin-vectors-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs)

- [ ] **OPR-1C1CA94A4AF2** · F5 · P0 · L[105](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L105) · `profile2d` — CAM-profile2d · testes · `for(const [id,kind,diameter] of [['trace','trace'],['small','drill',1],['large','drill',2],['outline','profile2d']]){` · I□ V□ F□ R□
- [ ] **OPR-848E4061B799** · F5 · P0 · L[149](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L149) · `profile2d` — CAM-profile2d · testes · `if(kind==='profile2d')fields.silhouetteSide='outside';` · I□ V□ F□ R□
- [ ] **OPR-3346A9605B90** · F5 · P0 · L[175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L175) · `profile2d` — CAM-profile2d · testes · `await manual('trace',.1,1);await manual('drill',.8,2,1);await manual('drill',.8,3,2);await manual('profile2d',.8,4);` · I□ V□ F□ R□

## [tests/browser/rotary-guide-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs)

- [ ] **OPR-0E9D0775DE01** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L29) · `profile2d` — CAM-profile2d · testes · `const solid=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'];` · I□ V□ F□ R□
- [ ] **OPR-0A69C5DD260E** · F5 · P0 · L[236](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L236) · `profile2d` — CAM-profile2d · testes · `await checkMenu(labels[0],['trace','profile2d']);await checkActions(false);` · I□ V□ F□ R□
- [ ] **OPR-BE1718A3F0C3** · F5 · P0 · L[245](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L245) · `profile2d` — CAM-profile2d · testes · `await checkMenu(labels[0],['contours2d','vcarve','trace','profile2d']);` · I□ V□ F□ R□
- [ ] **OPR-2EB700488610** · F5 · P0 · L[248](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-guide-browser.cjs#L248) · `profile2d` — CAM-profile2d · testes · `await checkMenu(labels[0],['trace','profile2d']);` · I□ V□ F□ R□

## [tests/browser/tool-files-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tool-files-browser.cjs)

- [ ] **OPR-7E629B39F72C** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tool-files-browser.cjs#L33) · `profile2d` — CAM-profile2d · testes · `{toolNumber:1,name:'2D Contour',parameters:{...common,operation:'profile2d',areaMode:'silhouette',silhouetteSide:'outside',` · I□ V□ F□ R□

## [tests/browser/turkish-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/turkish-browser.cjs)

- [ ] **OPR-449CB99FF746** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/turkish-browser.cjs#L19) · `profile2d` — CAM-profile2d · testes · `const contour=page.locator('.ribbon button[data-cam-help="profile2d"]').first();` · I□ V□ F□ R□

## [tests/external/cps-references.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/cps-references.mjs)

- [ ] **OPR-C53E523FD330** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/external/cps-references.mjs#L40) · `profile2d` — CAM-profile2d · testes · `const contour=generate(model,{...base,operation:'profile2d',areaMode:'cad-profile',cadProfile:circle,` · I□ V□ F□ R□

## [tests/helpers/machine-program.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/machine-program.mjs)

- [ ] **OPR-30A6DBA962B6** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/helpers/machine-program.mjs#L36) · `profile2d` — CAM-profile2d · testes · `entry(2,{...small,operation:'profile2d'},[helix],[turns])` · I□ V□ F□ R□

## [tests/portable/verify-contour-unlimited-portable.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs)

- [ ] **OPR-0125381158DA** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/portable/verify-contour-unlimited-portable.mjs#L71) · `profile2d` — CAM-profile2d · testes · `profile2d:{...face.p,operation:'profile2d',areaMode:'silhouette',profilePassMode:'vertical',profileWidth:0,` · I□ V□ F□ R□

## [tests/qualification/plugin-machining.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/qualification/plugin-machining.mjs)

- [ ] **OPR-BD112FC40B2E** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/qualification/plugin-machining.mjs#L38) · `profile2d` — CAM-profile2d · testes · `draft:{parameters:xyz?{operation:'profile2d',areaMode:'dxf-profile'}:{operation:'parallel'},toolNumber:1},operations:[],tools:[]};` · I□ V□ F□ R□

## [sdk/plugins/example/editors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js)

- [ ] **OPR-A65C9E626A13** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js#L4) · `adaptive3d` — CAM-adaptive3d · fonte · `return {kind:'message',text:JSON.stringify(['face','contours2d','profile2d','adaptive3d','parallel',` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-8E43AAB431D7** · F5 · P0 · L[353](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L353) · `adaptive3d` — CAM-adaptive3d · fonte · `function readParameters(){const p={operation};if($('tool').value==='form')p.formProfile=structuredClone($('tool').formProfile);for(const id of ids)if((id!=='barrel…` · I□ V□ F□ R□
- [ ] **OPR-A5EFB2279B45** · F5 · P0 · L[361](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L361) · `adaptive3d` — CAM-adaptive3d · fonte · `}if(operation==='face'){p.faceMultiPass=$('faceMultiPass').checked;if(!p.faceMultiPass&&(!Number.isInteger(p.faceExtraPasses)¦¦p.faceExtraPasses‹1¦¦p.faceExtraPass…` · I□ V□ F□ R□
- [ ] **OPR-F4A8114DAE50** · F5 · P0 · L[427](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L427) · `adaptive3d` — CAM-adaptive3d · fonte · `if(operation==='contours2d'¦¦operation==='adaptive3d')p.contourOrder=$('contourOrder')?.value¦¦'cavity';` · I□ V□ F□ R□
- [ ] **OPR-303D5BF3FEFE** · F5 · P0 · L[560](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L560) · `adaptive3d` — CAM-adaptive3d · fonte · `const adaptive=operation==='adaptive3d'&&['engagement','trochoidal','auto'].includes(strategy);` · I□ V□ F□ R□
- [ ] **OPR-F4657EC7BF16** · F5 · P0 · L[609](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L609) · `adaptive3d` — CAM-adaptive3d · fonte · `$('demo-adaptive3d').onclick=()=›{if(entries.length){status('Limpe o programa antes de carregar outro modelo.','error');return;}setModel(demoAdaptive3D(),'Ilha 3D …` · I□ V□ F□ R□
- [ ] **OPR-FF5B5B75CB89** · F5 · P0 · L[687](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L687) · `adaptive3d` — CAM-adaptive3d · fonte · `if(operation==='adaptive3d'&&mode!==previous&&typeof leadUI!=='undefined'&&leadUI){` · I□ V□ F□ R□
- [ ] **OPR-D0E062066DCD** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `adaptive3d` — CAM-adaptive3d · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-CEC24D244FB6** · F5 · P0 · L[1090](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1090) · `adaptive3d` — CAM-adaptive3d · fonte · `const detail=(p.rotaryFinish?cylTrace.surface.tr(entry.result?.surfaceStats?.bands?'longitudinal':p.rotaryFinish.strategy):p.adaptive2dStrategy?adaptiveStrategyNam…` · I□ V□ F□ R□
- [ ] **OPR-236AE7BACBA9** · F5 · P0 · L[1328](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1328) · `adaptive3d` — CAM-adaptive3d · fonte · `if($('contourOrder'))$('contourOrder').value=['contours2d','adaptive3d'].includes(p.operation)?(p.contourOrder??'layer'):'cavity';` · I□ V□ F□ R□
- [ ] **OPR-5F1C6100AF19** · F5 · P0 · L[1378](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1378) · `adaptive3d` — CAM-adaptive3d · fonte · `const adaptive=p.operation==='adaptive3d'&&p.adaptiveEngagement===true;` · I□ V□ F□ R□
- [ ] **OPR-D5CE6A157DC9** · F5 · P0 · L[1386](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1386) · `adaptive3d` — CAM-adaptive3d · fonte · `$('faceMultiPass').checked=!!p.faceMultiPass;$('restMachining').checked=p.operation==='adaptive3d'&&p.restMachining===true;$('smoothPath').checked=p.operation==='p…` · I□ V□ F□ R□
- [ ] **OPR-61931494941A** · F5 · P0 · L[1406](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1406) · `adaptive3d` — CAM-adaptive3d · fonte · `selectedFaces=new Set(p.areaFaces??[]);cavitySelections=structuredClone(selectedCavities(p));profileTabPoints=structuredClone(p.profileTabPoints??[]);$('profileTab…` · I□ V□ F□ R□
- [ ] **OPR-A7802BE5D46E** · F5 · P0 · L[1629](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1629) · `adaptive3d` — CAM-adaptive3d · fonte · `if($('contour-order-field'))$('contour-order-field').hidden=!roughing&&operation!=='adaptive3d';` · I□ V□ F□ R□
- [ ] **OPR-CEA9E5298C66** · F5 · P0 · L[1792](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1792) · `adaptive3d` — CAM-adaptive3d · fonte · `const sharedCAD=faces&&['adaptive3d','parallel','zContour','scallop'].includes(operation)&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)&&model.cadFa…` · I□ V□ F□ R□
- [ ] **OPR-5E033C450B68** · F5 · P0 · L[1811](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1811) · `adaptive3d` — CAM-adaptive3d · fonte · `const xyLabel=['adaptive2d','adaptive3d'].includes(operation)?' mm (XY)':' mm em XY. A fresa fica dentro do contorno rosa.';` · I□ V□ F□ R□
- [ ] **OPR-F053F50F4885** · F5 · P0 · L[2071](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2071) · `adaptive3d` — CAM-adaptive3d · fonte · `if(op==='adaptive3d'&&['engagement','trochoidal','auto'].includes($('adaptiveStrategy').value))return false;` · I□ V□ F□ R□
- [ ] **OPR-CC5201F150B1** · F5 · P0 · L[2412](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2412) · `adaptive3d` — CAM-adaptive3d · fonte · `if(['parallel','adaptive3d','zContour','scallop'].includes(operation)&&step&&mapped&&!parallelCADSelection?.length){` · I□ V□ F□ R□
- [ ] **OPR-F75D514935D0** · F5 · P0 · L[2416](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2416) · `adaptive3d` — CAM-adaptive3d · fonte · `if(part?.step&&['adaptive3d','scallop','zContour'].includes(operation)){status(assemblyText('assembly.cadUnavailable'),'error');return;}` · I□ V□ F□ R□
- [ ] **OPR-81DDEE18EBFD** · F5 · P0 · L[2423](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2423) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!remove&&typeof operation!=='undefined'&&operation==='adaptive3d'&&outsideRoughingArea(model,id,operation))` · I□ V□ F□ R□
- [ ] **OPR-22EC3C67FC65** · F5 · P0 · L[2493](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2493) · `adaptive3d` — CAM-adaptive3d · fonte · `if(operation==='adaptive3d'&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)&&message==='A cavidade não tem um canal delimitado até a borda da peça nes…` · I□ V□ F□ R□
- [ ] **OPR-84560447F215** · F5 · P0 · L[2758](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2758) · `adaptive3d` — CAM-adaptive3d · fonte · `operation==='adaptive3d'&&displayMode==='stock'&&!model.assemblyParts&&camWorkspace?.getViewState?.().tab==='area'&&box);` · I□ V□ F□ R□
- [ ] **OPR-006D6EAF248C** · F5 · P0 · L[3234](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3234) · `adaptive3d` — CAM-adaptive3d · fonte · `if(['face','contours2d','adaptive3d','adaptive2d','profile2d'].includes(operation)&&tool.tool!=='flat'&&!isSpecialMill(tool)&&!(operation==='profile2d'&&['dovetail…` · I□ V□ F□ R□
- [ ] **OPR-2E850D796777** · F5 · P0 · L[3281](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3281) · `adaptive3d` — CAM-adaptive3d · fonte · `const spatial=operation==='adaptive3d';` · I□ V□ F□ R□
- [ ] **OPR-9865F21521EF** · F5 · P0 · L[3307](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3307) · `adaptive3d` — CAM-adaptive3d · fonte · `if(operation==='adaptive3d')return $('areaMode').value==='cavity'?pocketLeadLoops(cavitySelections,[],Number($('top').value)¦¦0):[];` · I□ V□ F□ R□
- [ ] **OPR-8511818BCDD5** · F5 · P0 · L[3335](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3335) · `adaptive3d` — CAM-adaptive3d · fonte · `geometryKey:()=›leadGeometryKey(operation==='adaptive3d'?{areaMode:$('areaMode').value,areaCavities:cavitySelections}:readParameters()),` · I□ V□ F□ R□
- [ ] **OPR-A3771FBD4238** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `adaptive3d` — CAM-adaptive3d · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-2C54A0AEE9D6** · F5 · P0 · L[3459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3459) · `adaptive3d` — CAM-adaptive3d · fonte · `return ['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'].filter(supportsRibbonOperation);` · I□ V□ F□ R□
- [ ] **OPR-56F10F096EF5** · F5 · P0 · L[3631](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3631) · `adaptive3d` — CAM-adaptive3d · fonte · `if(mode==='rough')applyNewOperationTool('adaptive3d');` · I□ V□ F□ R□

## [src/cam/2d/future-drill-caps.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/future-drill-caps.js)

- [ ] **OPR-41D7CF694A36** · F5 · P0 · L[146](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/future-drill-caps.js#L146) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!Array.isArray(drills)¦¦!drills.length¦¦!['contours2d','adaptive3d'].includes(p.operation)¦¦` · I□ V□ F□ R□

## [src/cam/3d/parallel-grid.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js)

- [ ] **OPR-9FBFF6A2B4DD** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js#L43) · `adaptive3d` — CAM-adaptive3d · fonte · `p.operation==='rough'¦¦p.operation==='adaptive3d'&&!p.adaptiveEngagement?'OFICINA_CONVENTIONAL_JS':null;` · I□ V□ F□ R□
- [ ] **OPR-DB7AE1B75FFF** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/parallel-grid.js#L55) · `adaptive3d` — CAM-adaptive3d · fonte · `const envelope=limits.assumesClearedAbove¦¦p.operation==='adaptive3d'¦¦p.operation==='contours2d',chunk=1024;` · I□ V□ F□ R□

## [src/cam/adaptive/adaptive-3d-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-3d-motion.js)

- [ ] **OPR-B4A2AAEE4795** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-3d-motion.js#L25) · `adaptive3d` — CAM-adaptive3d · fonte · `(p.operation!=='adaptive3d'¦¦p.adaptiveEngagement!==true))){` · I□ V□ F□ R□

## [src/cam/adaptive/adaptive-3d.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-3d.js)

- [ ] **OPR-A0CD64BAF92B** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-3d.js#L27) · `adaptive3d` — CAM-adaptive3d · fonte · `if(p.operation!=='adaptive3d')return;` · I□ V□ F□ R□

## [src/cam/adaptive/adaptive-geometry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-geometry.js)

- [ ] **OPR-3B96659AA5EB** · F5 · P0 · L[134](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-geometry.js#L134) · `adaptive3d` — CAM-adaptive3d · fonte · `const useRust=p.operation==='adaptive3d'&&!(typeof process!=='undefined'&&process.env?.OFICINA_GEOMETRY_JS==='1');` · I□ V□ F□ R□

## [src/cam/arc-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js)

- [ ] **OPR-A8AF92AFFAE8** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/arc-motion.js#L114) · `adaptive3d` — CAM-adaptive3d · fonte · `const feeds=result.p?.operation==='adaptive3d'?result.pathSegmentFeeds?.[index]:null,base=result.pathFeeds?.[index]??result.p?.feed;` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-BFBE9FC97296** · F5 · P0 · L[171](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L171) · `adaptive3d` — CAM-adaptive3d · fonte · `if(p.operation!=='adaptive3d'&&p.adaptiveEngagement)throw Error('Ativação do Adaptativo 3D inválida.');` · I□ V□ F□ R□
- [ ] **OPR-0C346DBB621C** · F5 · P0 · L[172](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L172) · `adaptive3d` — CAM-adaptive3d · fonte · `if(p.cadFaces!==undefined&&(!['adaptive3d','parallel','zContour','scallop'].includes(p.operation)¦¦p.areaMode!=='faces'¦¦p.areaFaces?.length¦¦p.cadParallelFaces!==…` · I□ V□ F□ R□
- [ ] **OPR-703A98E26DF0** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L217) · `adaptive3d` — CAM-adaptive3d · fonte · `}if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode===…` · I□ V□ F□ R□
- [ ] **OPR-AB1819A738A4** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L223) · `adaptive3d` — CAM-adaptive3d · fonte · `}if(p.safe‹=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','fac…` · I□ V□ F□ R□
- [ ] **OPR-959DE9B408FF** · F5 · P0 · L[400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L400) · `adaptive3d` — CAM-adaptive3d · fonte · `const nominal=result.pathFeeds?.[pathIndex]??result.p.feed,feeds=(result.p.operation==='contours2d'&&result.p.leads?.enabled¦¦['adaptive3d','adaptive2d','bore','th…` · I□ V□ F□ R□
- [ ] **OPR-1286363876DF** · F5 · P0 · L[416](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L416) · `adaptive3d` — CAM-adaptive3d · fonte · `const spatial=p.operation==='adaptive3d'&&p.adaptiveEngagement===true&&adaptive3DMotion(p)==='hybrid'&&result.adaptive3d?.strategy==='engagement';` · I□ V□ F□ R□
- [ ] **OPR-B9353EA22978** · F5 · P0 · L[473](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L473) · `adaptive3d` — CAM-adaptive3d · fonte · `if(result.p.operation!=='adaptive3d'¦¦result.p.tool!=='flat')return [];` · I□ V□ F□ R□
- [ ] **OPR-5A5C4F41789E** · F5 · P0 · L[524](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L524) · `adaptive3d` — CAM-adaptive3d · fonte · `yield comment('adaptive3d',f(p.adaptiveLoad));` · I□ V□ F□ R□
- [ ] **OPR-DB2A4FE373E4** · F5 · P0 · L[1472](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1472) · `adaptive3d` — CAM-adaptive3d · fonte · `if(p.restMachining&&p.operation!=='adaptive3d')throw Error('Usinagem de resíduos está disponível no Desbaste 3D.');` · I□ V□ F□ R□
- [ ] **OPR-C99DBD4E36AB** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `adaptive3d` — CAM-adaptive3d · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□

## [src/cam/face-side-entry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/face-side-entry.js)

- [ ] **OPR-0656578DE891** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/face-side-entry.js#L39) · `adaptive3d` — CAM-adaptive3d · fonte · `const spatial=p.operation==='adaptive3d',step=spatial?p.adaptiveLoad:p.step;` · I□ V□ F□ R□

## [src/cam/leads/lead-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js)

- [ ] **OPR-A99879FB3DC9** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js#L9) · `adaptive3d` — CAM-adaptive3d · fonte · `if(p.operation==='adaptive3d')validateSpatialLeadOptions({...p,leads});` · I□ V□ F□ R□
- [ ] **OPR-4C463277DF24** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js#L12) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!finishing&&!adaptive&&!['profile2d','trace','contours2d','adaptive3d'].includes(p.operation)¦¦p.cylinderTrace¦¦p.rotaryFinish¦¦p.rotaryAngle!==undefined¦¦p.ass…` · I□ V□ F□ R□
- [ ] **OPR-5A7441546EC7** · F5 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js#L140) · `adaptive3d` — CAM-adaptive3d · fonte · `...(p.operation==='adaptive3d'?[p.adaptiveEngagement,p.adaptiveStrategy,p.adaptiveLoad,p.adaptiveMotion,p.adaptiveHybrid,p.adaptiveFineStep,` · I□ V□ F□ R□

## [src/cam/leads/options.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js)

- [ ] **OPR-6467962286CE** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L17) · `adaptive3d` — CAM-adaptive3d · fonte · `const pocket=p.operation==='contours2d'¦¦p.operation==='adaptive2d',mode=p.areaMode??(finishing¦¦pocket¦¦p.operation==='adaptive3d'?'stock':'silhouette');` · I□ V□ F□ R□
- [ ] **OPR-075F4D5CCD70** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L29) · `adaptive3d` — CAM-adaptive3d · fonte · `mode==='faces'?(p.operation==='adaptive3d'&&p.cadFaces?.length?p.cadFaces:p.areaFaces):null;` · I□ V□ F□ R□
- [ ] **OPR-8E62D92A93CF** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L81) · `adaptive3d` — CAM-adaptive3d · fonte · `if(operation!==undefined&&!isFinishingLeadOperation(operation)&&!['contours2d','adaptive3d','adaptive2d'].includes(operation))throw Error(leadErrors.unsupported);` · I□ V□ F□ R□
- [ ] **OPR-1DC9786B57D4** · F5 · P0 · L[132](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L132) · `adaptive3d` — CAM-adaptive3d · fonte · `if(operation==='adaptive3d'&&(reverse¦¦[leads.entry,leads.exit].some(r=›r.mode==='required')¦¦` · I□ V□ F□ R□

## [src/cam/local-links.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js)

- [ ] **OPR-A5C1921202A7** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L23) · `adaptive3d` — CAM-adaptive3d · fonte · `if(p.operation==='adaptive3d'¦¦!transferReplay&&p.tool==='form'&&p.operation==='parallel'¦¦!paths?.length¦¦!origin)return result;` · I□ V□ F□ R□

## [src/cam/path-compaction.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/path-compaction.js)

- [ ] **OPR-6FD0A532E9D6** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/path-compaction.js#L5) · `adaptive3d` — CAM-adaptive3d · fonte · `if(result.p.operation==='adaptive3d'¦¦result.p.operation==='contours2d'¦¦result.pathArcs?.some(arcs=›arcs?.length))return result;` · I□ V□ F□ R□

## [src/desktop/mcp-schema.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js)

- [ ] **OPR-C8477A8400BD** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L19) · `adaptive3d` — CAM-adaptive3d · fonte · `export const MCP_STRATEGIES=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-F6AA3149C86C** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `adaptive3d` — CAM-adaptive3d · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **OPR-B909941FFD62** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L48) · `adaptive3d` — CAM-adaptive3d · fonte · `const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-0AAFD884E25C** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L24) · `adaptive3d` — CAM-adaptive3d · fonte · `export function usesPreviousStock(p){return p?.operation==='adaptive3d'&&p.restMachining===true;}` · I□ V□ F□ R□
- [ ] **OPR-F6CD210EE4C5** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L28) · `adaptive3d` — CAM-adaptive3d · fonte · `return p?.areaMode==='faces'&&['contours2d','adaptive3d'].includes(p.operation)&&singlePartXYZ(p);` · I□ V□ F□ R□
- [ ] **OPR-754E10C076D9** · F5 · P0 · L[226](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L226) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!['adaptive3d','parallel'].includes(r.p.operation))for(const row of r.paths)nonContourPoints+=row.length;` · I□ V□ F□ R□

## [src/postprocessors/setup-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/setup-program.js)

- [ ] **OPR-7C63247D6507** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/setup-program.js#L73) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!['adaptive3d','parallel'].includes(r.p.operation))for(const row of r.paths){` · I□ V□ F□ R□

## [src/projects/project-regions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js)

- [ ] **OPR-5820B2C317C8** · F5 · P0 · L[290](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L290) · `adaptive3d` — CAM-adaptive3d · fonte · `if(copy.operation==='adaptive3d'&©.leads?.enabled&&previousModel!==nextModel){` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-429109ABCAE3** · F5 · P0 · L[148](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L148) · `adaptive3d` — CAM-adaptive3d · fonte · `if(has(item=›usesLeads(item)&&projectInputs(item).operation==='adaptive3d'))return projectRoughing3DLeadVersion;` · I□ V□ F□ R□
- [ ] **OPR-B9D152770E4F** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `adaptive3d` — CAM-adaptive3d · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-05EF7D44A3B3** · F5 · P0 · L[559](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L559) · `adaptive3d` — CAM-adaptive3d · fonte · `['profile2d','trace','contours2d','adaptive3d'].includes(out.operation);` · I□ V□ F□ R□
- [ ] **OPR-240917663588** · F5 · P0 · L[638](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L638) · `adaptive3d` — CAM-adaptive3d · fonte · `if(out.contourOrder!==undefined&&!['contours2d','adaptive3d'].includes(out.operation))throw Error('Ordem de usinagem inválida.');` · I□ V□ F□ R□
- [ ] **OPR-D6870B38FDDE** · F5 · P0 · L[647](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L647) · `adaptive3d` — CAM-adaptive3d · fonte · `if(Object.hasOwn(input,'restMachining')){out.restMachining=projectBool(input.restMachining,'Usar estoque das operações anteriores');if(out.restMachining&&out.opera…` · I□ V□ F□ R□
- [ ] **OPR-0C0A725CBF21** · F5 · P0 · L[649](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L649) · `adaptive3d` — CAM-adaptive3d · fonte · `if(typeof input.adaptiveEngagement!=='boolean'¦¦input.adaptiveEngagement&&out.operation!=='adaptive3d')throw Error('Ativação do Adaptativo 3D inválida.');` · I□ V□ F□ R□
- [ ] **OPR-A7E7A39CE057** · F5 · P0 · L[742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L742) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!['adaptive3d','parallel','zContour','scallop'].includes(out.operation)¦¦out.areaMode!=='faces'¦¦out.areaFaces?.length¦¦input.cadParallelFaces!==undefined¦¦!Arr…` · I□ V□ F□ R□
- [ ] **OPR-B061850EF9A5** · F5 · P0 · L[774](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L774) · `adaptive3d` — CAM-adaptive3d · fonte · `if(out.operation==='adaptive3d'&&out.leads)validateSpatialLeadOptions(out);` · I□ V□ F□ R□
- [ ] **OPR-E7068849DA93** · F5 · P0 · L[968](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L968) · `adaptive3d` — CAM-adaptive3d · fonte · `if(assembly&&selectedCAD.some(p=›p.leads&&(p.operation==='adaptive3d'¦¦isFinishingLeadOperation(p.operation))))throw Error(leadErrors.unsupported);` · I□ V□ F□ R□

## [src/safety/fixture-paths.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixture-paths.js)

- [ ] **OPR-6ACDD003A084** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixture-paths.js#L65) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!obstacles¦¦!result.paths?.length¦¦result.p.operation==='adaptive3d')return result;` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-E71E88FB6964** · F5 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L155) · `adaptive3d` — CAM-adaptive3d · fonte · `return ['face','trace','profile2d','contours2d','adaptive3d','parallel','rough'].includes(operation);` · I□ V□ F□ R□

## [src/tools/material-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js)

- [ ] **OPR-2838A862EF89** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L85) · `adaptive3d` — CAM-adaptive3d · fonte · `if(['face','contours2d','profile2d','adaptive3d'].includes(p.operation)&&p.tool!=='flat')return fail('Esta operação exige fresa de topo reto.');` · I□ V□ F□ R□
- [ ] **OPR-C49A1F568D29** · F5 · P0 · L[90](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L90) · `adaptive3d` — CAM-adaptive3d · fonte · `changes[p.operation==='adaptive3d'?'adaptiveLoad':'step']=lateral;` · I□ V□ F□ R□
- [ ] **OPR-34D981BF6DF3** · F5 · P0 · L[91](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L91) · `adaptive3d` — CAM-adaptive3d · fonte · `if(['rough','adaptive3d','profile2d'].includes(p.operation)¦¦p.operation==='face'&&p.faceMultiPass===true){` · I□ V□ F□ R□
- [ ] **OPR-41F1C4CE3C9B** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L95) · `adaptive3d` — CAM-adaptive3d · fonte · `if(p.operation==='adaptive3d'&&(!Number.isFinite(p.adaptiveFineStep)¦¦p.adaptiveFineStep‹0¦¦p.adaptiveFineStep›depth)){changes.adaptiveFineStep=presetRound(Math.mi…` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-6CC8FE90910A** · F5 · P0 · L[301](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L301) · `adaptive3d` — CAM-adaptive3d · fonte · `if(['face','contours2d','profile2d','adaptive3d'].includes(profile)&¤t.tool!=='flat')return {compatible:false,reason:'Esta operação exige fresa de topo reto.'};` · I□ V□ F□ R□

## [src/ui/geometry-feedback.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js)

- [ ] **OPR-C1C6BCAACE79** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L35) · `adaptive3d` — CAM-adaptive3d · fonte · `if(operation!=='adaptive3d'¦¦!roughWall(model,id))return '';` · I□ V□ F□ R□
- [ ] **OPR-BE553878EB91** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L57) · `adaptive3d` — CAM-adaptive3d · fonte · `if(!['adaptive3d','zContour','scallop','parallel'].includes(operation))return;` · I□ V□ F□ R□
- [ ] **OPR-8371B8F888A0** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L80) · `adaptive3d` — CAM-adaptive3d · fonte · `if(id&&mode==='faces'&&operation==='adaptive3d')rejected=roughWall(model,id);` · I□ V□ F□ R□

## [src/ui/help-content.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js)

- [ ] **OPR-772FB7B4F7A6** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-content.js#L25) · `adaptive3d` — CAM-adaptive3d · fonte · `adaptive3d:{title:'Desbaste 3D',text:'O modo padrão desbasta por contornos em camadas e sobe em passos menores junto às paredes. Nas ligações comprovadamente livre…` · I□ V□ F□ R□

## [src/ui/help.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js)

- [ ] **OPR-737CF9F01113** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L50) · `adaptive3d` — CAM-adaptive3d · fonte · `if(info&&node.disabled&&['face','rough','adaptive3d','contours2d','parallel'].includes(node.dataset.op??node.dataset.camHelp))info={...info,text:info.text+' O tipo…` · I□ V□ F□ R□
- [ ] **OPR-30B0519BFD15** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L69) · `adaptive3d` — CAM-adaptive3d · fonte · `if(camHelpDrawings[item.info.diagram]){const drawing=doc.createElement('div');drawing.className='cam-help-diagram';drawing.setAttribute('aria-hidden','true');drawi…` · I□ V□ F□ R□

## [src/ui/lead-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js)

- [ ] **OPR-FA26D46533DD** · F5 · P0 · L[180](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L180) · `adaptive3d` — CAM-adaptive3d · fonte · `const multiple=({operation,cavityCount,finishing}=context())=›finishing¦¦operation==='adaptive2d'¦¦operation==='contours2d'¦¦operation==='adaptive3d'&&cavityCount›…` · I□ V□ F□ R□
- [ ] **OPR-9D6B046E1F22** · F5 · P0 · L[181](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L181) · `adaptive3d` — CAM-adaptive3d · fonte · `const freeXY=({operation,finishing}=context())=›finishing¦¦['contours2d','adaptive3d','adaptive2d'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-B1AFDBED09B1** · F5 · P0 · L[193](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L193) · `adaptive3d` — CAM-adaptive3d · fonte · `const adaptive=state.operation==='adaptive2d',spatial=state.operation==='adaptive3d';` · I□ V□ F□ R□
- [ ] **OPR-078480CEBF4E** · F5 · P0 · L[222](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L222) · `adaptive3d` — CAM-adaptive3d · fonte · `field(role,'mode').value='auto';field(role,'kind').value=finishing¦¦['adaptive3d','adaptive2d'].includes(operation)?'point':endpoints?'vertex':'edge';` · I□ V□ F□ R□
- [ ] **OPR-B07B90060D2E** · F5 · P0 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L272) · `adaptive3d` — CAM-adaptive3d · fonte · `const adaptive=operation==='adaptive2d',spatial=operation==='adaptive3d',pointOnly=spatial¦¦finishing;` · I□ V□ F□ R□
- [ ] **OPR-90CCE26C1115** · F5 · P0 · L[407](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L407) · `adaptive3d` — CAM-adaptive3d · fonte · `status(multiple()?pickingTip:context().operation==='adaptive3d'?'Clique dentro da cavidade. Esc cancela a seleção.':'Clique na referência destacada. Esc cancela a …` · I□ V□ F□ R□

## [src/ui/region-picker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js)

- [ ] **OPR-3FBDD5107567** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L8) · `adaptive3d` — CAM-adaptive3d · fonte · `if(vector¦¦!['adaptive3d','zContour','scallop','parallel','profile2d','chamfer','contours2d','adaptive2d'].includes(op))return [];` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-5C14B4A8F123** · F5 · P0 · L[437](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L437) · `adaptive3d` — CAM-adaptive3d · fonte · `['rough',{source:'model',icon:'adaptive3d'}],['model',{source:'model',icon:'parallel'}],` · I□ V□ F□ R□
- [ ] **OPR-C6DCEA4C9AC1** · F5 · P0 · L[478](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L478) · `adaptive3d` — CAM-adaptive3d · fonte · `const indexedOperations=new Set(['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']);` · I□ V□ F□ R□
- [ ] **OPR-2A9454CF51E5** · F5 · P0 · L[521](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L521) · `adaptive3d` — CAM-adaptive3d · fonte · `for(const [op,label,image] of [['adaptive3d','Desbaste 3D','adaptive3d'],['parallel','Paralelo 3D','parallel'],['zContour','Contorno 3D em Z','zContour'],['scallop…` · I□ V□ F□ R□

## [tests/auto/2d/contour-unlimited.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/contour-unlimited.test.mjs)

- [ ] **OPR-2B4A9F7AA369** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/contour-unlimited.test.mjs#L27) · `adaptive3d` — CAM-adaptive3d · testes · `const parameters={operation:'adaptive3d',tool:'flat',diameter:2,flute:20,step:.5,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:5,depth:8,allowance:0,marginX:0,…` · I□ V□ F□ R□

## [tests/auto/2d/face-side-entry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-side-entry.test.mjs)

- [ ] **OPR-DD017497E401** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-side-entry.test.mjs#L29) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['adaptive3d','contours2d']){` · I□ V□ F□ R□
- [ ] **OPR-BA60FA16682B** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-side-entry.test.mjs#L31) · `adaptive3d` — CAM-adaptive3d · testes · `const p={...params,operation,areaFaces,...(operation==='adaptive3d'` · I□ V□ F□ R□
- [ ] **OPR-D30B07123EC0** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-side-entry.test.mjs#L64) · `adaptive3d` — CAM-adaptive3d · testes · `if(operation==='adaptive3d')assert.ok(r.pathRampEnds[0]›0);` · I□ V□ F□ R□
- [ ] **OPR-6CADDC2C55AB** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-side-entry.test.mjs#L73) · `adaptive3d` — CAM-adaptive3d · testes · `if(operation==='adaptive3d')test('CAD floor uses the selected triangle ranges and keeps the raised island',()=›{` · I□ V□ F□ R□
- [ ] **OPR-CCA2A0D7DCCF** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-side-entry.test.mjs#L88) · `adaptive3d` — CAM-adaptive3d · testes · `assert.equal(plan({operation:'adaptive3d',adaptiveLoad:.00099}),null);` · I□ V□ F□ R□

## [tests/auto/2d/face-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs)

- [ ] **OPR-5AE28C37489D** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face-ui.test.mjs#L11) · `adaptive3d` — CAM-adaptive3d · testes · `const strategies=['parallel','rough','face','contours2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/2d/form-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs)

- [ ] **OPR-184F7F42ABE3** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs#L110) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['face','contours2d','adaptive2d','adaptive3d','scallop','vcarve'])` · I□ V□ F□ R□

## [tests/auto/2d/future-drill-caps.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs)

- [ ] **OPR-2EFF01619535** · F5 · P0 · L[46](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs#L46) · `adaptive3d` — CAM-adaptive3d · testes · `const adaptive={...rough,operation:'adaptive3d',adaptiveLoad:1,adaptiveHelixDiameter:1.5,adaptiveRampAngle:3,adaptiveFineStep:0};` · I□ V□ F□ R□

## [tests/auto/2d/profile-spoilboard.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs)

- [ ] **OPR-96EC5CB446C4** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs#L82) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['contours2d','adaptive3d','parallel','trace','face','drill'])assert.throws(()=›limits({operation}));` · I□ V□ F□ R□

## [tests/auto/2d/profile-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs)

- [ ] **OPR-2867BE80F8EA** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L27) · `adaptive3d` — CAM-adaptive3d · testes · `const strategies=['parallel','rough','face','contours2d','adaptive2d','adaptive3d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-2B2EAFEBDC5F** · F5 · P0 · L[171](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L171) · `adaptive3d` — CAM-adaptive3d · testes · `const legacy={...base,operation:'adaptive3d',areaMode:'stock',adaptiveEngagement:strategy!=='contour',adaptiveStrategy:strategy};` · I□ V□ F□ R□
- [ ] **OPR-23DA7C45042E** · F5 · P0 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L186) · `adaptive3d` — CAM-adaptive3d · testes · `c.applyParameterInputs({...base,operation:'adaptive3d',areaMode:'cavity',restMachining:true,contourOrder:'cavity'});` · I□ V□ F□ R□
- [ ] **OPR-1FE2BDA63322** · F5 · P0 · L[203](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L203) · `adaptive3d` — CAM-adaptive3d · testes · `assert.equal($('contour-order-field').hidden,!['contours2d','adaptive3d'].includes(op),op);` · I□ V□ F□ R□
- [ ] **OPR-3F1A307129BE** · F5 · P0 · L[212](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L212) · `adaptive3d` — CAM-adaptive3d · testes · `for(const [operation,step,mode] of [['profile2d',true,'cad-profile'],['contours2d',true,'cad-pocket'],['adaptive2d',true,'cad-pocket'],['adaptive3d',true,'faces'],…` · I□ V□ F□ R□

## [tests/auto/3d/barrel-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs)

- [ ] **OPR-5899888072E5** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L100) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['rough','contours2d','profile2d','face','trace','scallop','adaptive3d','adaptive2d'])` · I□ V□ F□ R□

## [tests/auto/3d/cavity-openings.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs)

- [ ] **OPR-9ED33225ECA4** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-openings.test.mjs#L57) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['parallel','rough','face','contours2d','adaptive3d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/3d/cavity-selection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs)

- [ ] **OPR-E0707AFD9305** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/cavity-selection.test.mjs#L60) · `adaptive3d` — CAM-adaptive3d · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/3d/multi-cavity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs)

- [ ] **OPR-76594A0AADD7** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/multi-cavity.test.mjs#L71) · `adaptive3d` — CAM-adaptive3d · testes · `for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/3d/parallel-angle-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs)

- [ ] **OPR-8B00741936AA** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle-ui.test.mjs#L17) · `adaptive3d` — CAM-adaptive3d · testes · `const nodes=new Map(),strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d',...extraStrategies].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□

## [tests/auto/3d/parallel-grid-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs)

- [ ] **OPR-88BBB4530886** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs#L18) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['rough','adaptive3d','contours2d']){` · I□ V□ F□ R□
- [ ] **OPR-3C3AC6DBD420** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-grid-parity.test.mjs#L23) · `adaptive3d` — CAM-adaptive3d · testes · `assert.equal(createParallelGrid(shape,{...base,operation:'adaptive3d',adaptiveEngagement:true},.5,envelope),null);` · I□ V□ F□ R□

## [tests/auto/3d/rest-composite.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-composite.test.mjs)

- [ ] **OPR-40C655CD6E83** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-composite.test.mjs#L18) · `adaptive3d` — CAM-adaptive3d · testes · `const largeP={operation:'adaptive3d',tool:'flat',diameter:6,flute:20,reach:40,step:1,resolution:.25,feed:1800,plunge:300,rpm:15000,safe:8,depth:2,allowance:0,margi…` · I□ V□ F□ R□

## [tests/auto/3d/rest-dependencies.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-dependencies.test.mjs)

- [ ] **OPR-E5831B5CB8E1** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-dependencies.test.mjs#L5) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:2,flute:12,reach:40,top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-to…` · I□ V□ F□ R□

## [tests/auto/3d/rest-machining-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs)

- [ ] **OPR-4E14171C50DC** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L16) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',restMachining:false,direction:'x',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,depth:2,step:1,feed:1800,plunge:300,rpm:1500…` · I□ V□ F□ R□
- [ ] **OPR-DEE4B405DFE1** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L21) · `adaptive3d` — CAM-adaptive3d · testes · `const nodes=new Map(),workers=[],messages=[],strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-57DFCB0E2937** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L22) · `adaptive3d` — CAM-adaptive3d · testes · `const c={calculationJobs:createCalculationJobs(),fixtureManager:null,...program,operation:'adaptive3d',editingId:null,editingDirty:false,draftPending:false,project…` · I□ V□ F□ R□
- [ ] **OPR-CAA6945F1B5C** · F5 · P0 · L[46](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining-ui.test.mjs#L46) · `adaptive3d` — CAM-adaptive3d · testes · `for(const b of strategies){b.click();assert.equal(c.$('adaptive3d-fields').hidden,b.dataset.op!=='adaptive3d');assert.equal(Object.hasOwn(c.readParameters(),'restM…` · I□ V□ F□ R□

## [tests/auto/3d/rest-machining.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining.test.mjs)

- [ ] **OPR-28184D59FB7E** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-machining.test.mjs#L7) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:6,flute:20,reach:40,step:1,resolution:.25,feed:1000,plunge:300,rpm:15000,safe:8,depth:2,allowance:.2,margin…` · I□ V□ F□ R□

## [tests/auto/3d/rest-stock-audit.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-stock-audit.test.mjs)

- [ ] **OPR-312D1BD13934** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-stock-audit.test.mjs#L8) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',restMachining:true,tool:'flat',diameter:2,flute:5,reach:40,taperAngle:4.18,step:.5,resolution:.2,feed:1800,plunge:300,rpm:15000,…` · I□ V□ F□ R□

## [tests/auto/3d/rest-worker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-worker.test.mjs)

- [ ] **OPR-61CBCCCCEB90** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/rest-worker.test.mjs#L56) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:6,flute:20,reach:40,step:1,resolution:.25,feed:1000,plunge:300,rpm:15000,safe:8,depth:2,allowance:.2,marginX:0…` · I□ V□ F□ R□

## [tests/auto/3d/roughing-step-progress.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-step-progress.test.mjs)

- [ ] **OPR-7B9C65AAB454** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/roughing-step-progress.test.mjs#L41) · `adaptive3d` — CAM-adaptive3d · testes · `const three={...base,operation:'adaptive3d',adaptiveLoad:.55,adaptiveFineStep:0,adaptiveHelixDiameter:.6,adaptiveRampAngle:3};` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-3d-load-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load-ui.test.mjs)

- [ ] **OPR-69479BB77686** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load-ui.test.mjs#L37) · `adaptive3d` — CAM-adaptive3d · testes · `$:field,document:{querySelector:()=›field('strategy')},operation:'adaptive3d',ids:['adaptiveLoad','diameter'],` · I□ V□ F□ R□
- [ ] **OPR-D46EB8E07E3B** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load-ui.test.mjs#L55) · `adaptive3d` — CAM-adaptive3d · testes · `const legacy={operation:'adaptive3d',diameter:4,adaptiveLoad:.8};` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-3d-load.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load.test.mjs)

- [ ] **OPR-40863023038C** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-load.test.mjs#L14) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',diameter:4,flute:18,step:1,` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-3d-modes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-modes.test.mjs)

- [ ] **OPR-F35404FBD733** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-modes.test.mjs#L9) · `adaptive3d` — CAM-adaptive3d · testes · `const params={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',` · I□ V□ F□ R□
- [ ] **OPR-F73A5FB1560B** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d-modes.test.mjs#L78) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['adaptive3d','parallel']){` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-3d.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d.test.mjs)

- [ ] **OPR-6C2BE24AF284** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d.test.mjs#L22) · `adaptive3d` — CAM-adaptive3d · testes · `const model=pyramid(),p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.3,feed:800,plunge:120,rpm:12000,safe:10,depth:3,allowance:.2,mar…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-calculation-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-calculation-parity.test.mjs)

- [ ] **OPR-6EFF5A4758AE** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-calculation-parity.test.mjs#L74) · `adaptive3d` — CAM-adaptive3d · testes · `const params={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-capacity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-capacity.test.mjs)

- [ ] **OPR-C7380EE60195** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-capacity.test.mjs#L17) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:16,flute:80,step:4,resolution:.001,feed:800,plunge:120,rpm:12000,safe:40,depth:12,allowance:.8,marginX:8,margi…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-corners.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-corners.test.mjs)

- [ ] **OPR-884240A6758A** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-corners.test.mjs#L5) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,adaptiveLoad:1.6,meshMode:'adaptive',meshTolerance:.1,feed:1800,originRef:'custom',originX:.1234,originY:-.2…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-efficiency.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-efficiency.test.mjs)

- [ ] **OPR-4996FC77FD8B** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-efficiency.test.mjs#L23) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:.2,marginX:0,marg…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-entry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-entry.test.mjs)

- [ ] **OPR-6D9FFDFF960C** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-entry.test.mjs#L7) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:5,allowance:0,marginX:0,marginY:0,top:0,…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-fine-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-fine-geometry.test.mjs)

- [ ] **OPR-899AAE91D491** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-fine-geometry.test.mjs#L8) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.4,feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,marginX:0,marginY:…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-fixture.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-fixture.test.mjs)

- [ ] **OPR-EAE004A56C4A** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-fixture.test.mjs#L7) · `adaptive3d` — CAM-adaptive3d · testes · `const model=demoAdaptive3D(),p={operation:'adaptive3d',tool:'flat',diameter:2,flute:8,reach:20,shankDiameter:2,holderDiameter:8,holderLength:10,step:.5,resolution:…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-hybrid-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-hybrid-motion.test.mjs)

- [ ] **OPR-8A9E1C04446A** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-hybrid-motion.test.mjs#L11) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',adaptiveEngagement:true,adaptiveHybrid:true,pathControl:'exact',` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-hybrid.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-hybrid.test.mjs)

- [ ] **OPR-CEB604DEEFDE** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-hybrid.test.mjs#L58) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',adaptiveEngagement:true,adaptiveHybrid:true,tool:'flat',` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-index.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-index.test.mjs)

- [ ] **OPR-8D683E661374** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-index.test.mjs#L11) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.25,feed:800,plunge:120,rpm:12000,safe:10,depth:1,allowance:.2,marginX:0,marginY:…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-micro-lift.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-micro-lift.test.mjs)

- [ ] **OPR-491D1A8A3538** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-micro-lift.test.mjs#L9) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,reach:40,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,margin…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-motion.test.mjs)

- [ ] **OPR-0B3A56BA994E** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-motion.test.mjs#L25) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:40,feed:1800,plunge:300,rpm:15000,safe:8,top:0,allowance:.4,marginX:0,marginY:0,bottomMarg…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-order-retract.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-order-retract.test.mjs)

- [ ] **OPR-75A6B268E74E** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-order-retract.test.mjs#L15) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,marginX:0,margi…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-rapid-safety.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-rapid-safety.test.mjs)

- [ ] **OPR-5A0DA328231B** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-rapid-safety.test.mjs#L83) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:60,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:10,allowance:.2,marginX:0,marg…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-resolution.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-resolution.test.mjs)

- [ ] **OPR-C3DCAF1F54BB** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-resolution.test.mjs#L33) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:1,feed:1000,plunge:333,rpm:12000,safe:10,depth:3,allowance:.2,marginX:0,margin…` · I□ V□ F□ R□

## [tests/auto/adaptive/adaptive-trochoidal.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-trochoidal.test.mjs)

- [ ] **OPR-27E4EBBF9D77** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-trochoidal.test.mjs#L7) · `adaptive3d` — CAM-adaptive3d · testes · `const params={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',` · I□ V□ F□ R□

## [tests/auto/adaptive/pocket-order-3d.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-order-3d.test.mjs)

- [ ] **OPR-A4B431BA2EBB** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/pocket-order-3d.test.mjs#L8) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,` · I□ V□ F□ R□

## [tests/auto/adaptive/roughing-3d-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/roughing-3d-leads.test.mjs)

- [ ] **OPR-A6AAAFCC22D6** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/roughing-3d-leads.test.mjs#L12) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.5,` · I□ V□ F□ R□

## [tests/auto/adaptive/special-mill-roughing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/special-mill-roughing.test.mjs)

- [ ] **OPR-6854505D64A4** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/special-mill-roughing.test.mjs#L21) · `adaptive3d` — CAM-adaptive3d · testes · `const model=pocket(),base={operation:'adaptive3d',flute:8,reach:20,step:.8,resolution:.3,feed:800,plunge:120,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining-cad.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs)

- [ ] **OPR-466486B15955** · F5 · P0 · L[104](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs#L104) · `adaptive3d` — CAM-adaptive3d · testes · `const rough={...selection,operation:'adaptive3d',tool:'flat',adaptiveLoad:1.2,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs)

- [ ] **OPR-DCE02F5666E3** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs#L12) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:40,shankDiameter:4,step:1,resolution:.4,feed:1800,plunge:300,rpm:15000,safe:5,depth:6,allo…` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-targets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-targets.test.mjs)

- [ ] **OPR-C2B4B67133FA** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-targets.test.mjs#L29) · `adaptive3d` — CAM-adaptive3d · testes · `let a=null,operation='adaptive3d';` · I□ V□ F□ R□

## [tests/auto/core/arc-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/arc-motion.test.mjs)

- [ ] **OPR-83994A60F928** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/arc-motion.test.mjs#L23) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:333,rpm:12000,safe:12,depth:4,allowance:0,marginX:0,marginY:0,top…` · I□ V□ F□ R□

## [tests/auto/core/bottom-margin.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs)

- [ ] **OPR-A5E2569E4DB2** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/bottom-margin.test.mjs#L80) · `adaptive3d` — CAM-adaptive3d · testes · `const island=demoAdaptive3D(),q={...base,meshMode,originZ:'model-top',operation:'adaptive3d',diameter:4,depth:2,adaptiveLoad:.8,adaptiveFineStep:1,adaptiveHelixDia…` · I□ V□ F□ R□

## [tests/auto/core/calculation-timeout.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs)

- [ ] **OPR-67838C82A816** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs#L109) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['adaptive3d','adaptive2d']){` · I□ V□ F□ R□
- [ ] **OPR-3EF2D877F020** · F5 · P0 · L[182](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/calculation-timeout.test.mjs#L182) · `adaptive3d` — CAM-adaptive3d · testes · `entries:[{id:1,name:'Bore milling',result:null}],operation:'adaptive3d',` · I□ V□ F□ R□

## [tests/auto/core/curved-silhouette.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/curved-silhouette.test.mjs)

- [ ] **OPR-1805ABD2E209** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/curved-silhouette.test.mjs#L70) · `adaptive3d` — CAM-adaptive3d · testes · `for(const p of [contourParams,{...contourParams,operation:'adaptive3d',diameter:4,depth:.7,limitBottomRef:'model-bottom',adaptiveLoad:1.6,adaptiveFineStep:0,adapti…` · I□ V□ F□ R□

## [tests/auto/core/future-drill-plans.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs)

- [ ] **OPR-93D4DB75E3E7** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L8) · `adaptive3d` — CAM-adaptive3d · testes · `const rough={...setup,operation:'adaptive3d',areaMode:'faces',areaFaces:[0],tool:'flat',diameter:6,flute:20};` · I□ V□ F□ R□
- [ ] **OPR-5736B68021F1** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L18) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/core/help.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/help.test.mjs)

- [ ] **OPR-795E505E1C4D** · F5 · P0 · L[218](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/help.test.mjs#L218) · `adaptive3d` — CAM-adaptive3d · testes · `const h=harness(),field=h.control('','button');field.dataset.camHelp='adaptive3d';` · I□ V□ F□ R□
- [ ] **OPR-EAA7D1B2E85F** · F5 · P0 · L[222](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/help.test.mjs#L222) · `adaptive3d` — CAM-adaptive3d · testes · `assert.ok(h.popup.children.some(node=›node.dataset.diagram==='adaptive3d'),'Adaptive operation retains its own layers/helix illustration');` · I□ V□ F□ R□

## [tests/auto/core/operation-editing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs)

- [ ] **OPR-48388E25D407** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L25) · `adaptive3d` — CAM-adaptive3d · testes · `const nodes=new Map(),messages=[],strategies=['face','rough','adaptive3d','contours2d','parallel','zContour','scallop'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-C25C08604975** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L89) · `adaptive3d` — CAM-adaptive3d · testes · `c.startNewOperation('adaptive3d',()=›{});` · I□ V□ F□ R□
- [ ] **OPR-0460FB1774F1** · F5 · P0 · L[142](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L142) · `adaptive3d` — CAM-adaptive3d · testes · `c.applyParameterInputs({...base,operation:'adaptive3d',tool:'flat',restMachining:true,adaptiveLoad:1,adaptiveFineStep:.5,adaptiveHelixDiameter:2,adaptiveRampAngle:…` · I□ V□ F□ R□
- [ ] **OPR-A2320F9D09D2** · F5 · P0 · L[144](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L144) · `adaptive3d` — CAM-adaptive3d · testes · `c.applyParameterInputs({...base,operation:'adaptive3d',tool:'flat',adaptiveLoad:1,adaptiveFineStep:.5,adaptiveHelixDiameter:2,adaptiveRampAngle:2});c.$('operation-…` · I□ V□ F□ R□
- [ ] **OPR-9CA24675B5F0** · F5 · P0 · L[198](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L198) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['face','rough','adaptive3d','contours2d','parallel']){c.operation=op;const p=c.readParameters();assert.equal(p.pathControl,'continuous');assert.eq…` · I□ V□ F□ R□
- [ ] **OPR-45C35C3438F6** · F5 · P0 · L[210](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L210) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['face','adaptive3d','contours2d','parallel']){` · I□ V□ F□ R□
- [ ] **OPR-151F52F57D74** · F5 · P0 · L[233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L233) · `adaptive3d` — CAM-adaptive3d · testes · `c.startNewOperation('adaptive3d',resume);assert.equal(opened,3);assert.equal(c.operation,'adaptive3d');` · I□ V□ F□ R□
- [ ] **OPR-D1CB3E876D9C** · F5 · P0 · L[237](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L237) · `adaptive3d` — CAM-adaptive3d · testes · `c.worker={};c.startNewOperation('face',resume);assert.equal(opened,3);assert.equal(c.operation,'adaptive3d');` · I□ V□ F□ R□
- [ ] **OPR-F6F4994B0354** · F5 · P0 · L[261](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L261) · `adaptive3d` — CAM-adaptive3d · testes · `dirty=true;c.worker={};c.startNewOperation('adaptive3d',()=›opened++);c.worker=null;c.startNewOperation('rough',()=›opened++);c.startNewOperation('unknown',()=›ope…` · I□ V□ F□ R□
- [ ] **OPR-1D45F8309700** · F5 · P0 · L[285](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L285) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['face','adaptive3d','contours2d']){c.draftPending=false;c.startNewOperation(op,()=›{});assert.equal(c.$('operation-library-select').value,defaultL…` · I□ V□ F□ R□
- [ ] **OPR-686BABC999CF** · F5 · P0 · L[288](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L288) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['parallel','face','parallel','adaptive3d','contours2d']){c.document.querySelector('[data-op="'+op+'"]').onclick({isTrusted:true});const expected=d…` · I□ V□ F□ R□
- [ ] **OPR-00814B512025** · F5 · P0 · L[366](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L366) · `adaptive3d` — CAM-adaptive3d · testes · `c.editingId=null;c.editingDirty=false;h.strategies.find(button=›button.dataset.op==='adaptive3d').onclick();assert.equal(c.operation,'adaptive3d');assert.equal(c.r…` · I□ V□ F□ R□
- [ ] **OPR-E7F2D67C280E** · F5 · P0 · L[459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L459) · `adaptive3d` — CAM-adaptive3d · testes · `for(const op of ['face','adaptive3d','contours2d','parallel','zContour','scallop']){` · I□ V□ F□ R□

## [tests/auto/core/operation-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs)

- [ ] **OPR-F7F3277C506C** · F5 · P0 · L[200](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L200) · `adaptive3d` — CAM-adaptive3d · testes · `c.operation='adaptive3d';c.$('adaptiveStrategy').value='auto';` · I□ V□ F□ R□
- [ ] **OPR-35170C626EE5** · F5 · P0 · L[238](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L238) · `adaptive3d` — CAM-adaptive3d · testes · `c.operation='adaptive3d';const before=c.captureProjectParameters(),openCalls=h.calls.length;assert.throws(()=›c.applyLibraryTool(libraryTool),/topo reto/);assert.d…` · I□ V□ F□ R□
- [ ] **OPR-3D6953D03D4D** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L317) · `adaptive3d` — CAM-adaptive3d · testes · `const profiles=Object.fromEntries(['face','rough','adaptive3d','contours2d','profile2d','parallel'].map(op=›[op,{...baseline}]));` · I□ V□ F□ R□

## [tests/auto/core/planar-context.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-context.test.mjs)

- [ ] **OPR-EAAE75818944** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-context.test.mjs#L15) · `adaptive3d` — CAM-adaptive3d · testes · `const source=entry(1,{...base,operation:'adaptive3d'}),finish=entry(2);` · I□ V□ F□ R□

## [tests/auto/core/preset-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs)

- [ ] **OPR-092921051F48** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L12) · `adaptive3d` — CAM-adaptive3d · testes · `const target=(record,operation='adaptive3d')=›({...record.referenceCutter,libraryToolId:record.toolId,operation,feed:321,rpm:12345,plunge:99,step:.123,depth:1,adap…` · I□ V□ F□ R□
- [ ] **OPR-F90986339520** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L69) · `adaptive3d` — CAM-adaptive3d · testes · `assert.equal(proposal.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],1);` · I□ V□ F□ R□
- [ ] **OPR-B2187AA2829A** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L70) · `adaptive3d` — CAM-adaptive3d · testes · `if(['rough','adaptive3d','profile2d'].includes(operation))assert.equal(proposal.changes.depth,6);else assert.equal(Object.hasOwn(proposal.changes,'depth'),false);` · I□ V□ F□ R□
- [ ] **OPR-0F9378DE5D2B** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L78) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['face','contours2d','profile2d','adaptive3d'])assert.ok(presetProposal(cone,target(cone,operation),{tools}).blocked);` · I□ V□ F□ R□
- [ ] **OPR-CA844CD87F5D** · F5 · P0 · L[227](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L227) · `adaptive3d` — CAM-adaptive3d · testes · `assert.equal(proposal.changes[operation==='adaptive3d'?'adaptiveLoad':'step'],Math.round(settings.stepPercent*.04*1e4)/1e4);` · I□ V□ F□ R□
- [ ] **OPR-A8EF162D0D3B** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L228) · `adaptive3d` — CAM-adaptive3d · testes · `if(['rough','adaptive3d','profile2d'].includes(operation))assert.equal(proposal.changes.depth,Math.round(settings.depthPercent*.04*1e4)/1e4);else assert.equal(Obje…` · I□ V□ F□ R□

## [tests/auto/core/setup-update.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-update.test.mjs)

- [ ] **OPR-0A1421D4D5E3** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-update.test.mjs#L42) · `adaptive3d` — CAM-adaptive3d · testes · `const cavityModel=setupPockets(),left=detectCavity(cavityModel,{x:3,y:3}),right=detectCavity(cavityModel,{x:13,y:3}),cavityParams={operation:'adaptive3d',areaMode:…` · I□ V□ F□ R□

## [tests/auto/core/smoothing-audit.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing-audit.test.mjs)

- [ ] **OPR-AAA704FDE466** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing-audit.test.mjs#L35) · `adaptive3d` — CAM-adaptive3d · testes · `assert.throws(()=›applyPathSmoothing(plane,fresh(plane,dense,{operation:'adaptive3d'})),/Paralelo/,'this stage cannot invalidate the adaptive planner’s existing st…` · I□ V□ F□ R□

## [tests/auto/core/smoothing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing.test.mjs)

- [ ] **OPR-3C8CA2FBE9C0** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing.test.mjs#L52) · `adaptive3d` — CAM-adaptive3d · testes · `assert.throws(()=›generate(plane,{...base,operation:'adaptive3d'}),/Paralelo 3D/);` · I□ V□ F□ R□

## [tests/auto/geometry/roughing-geometry-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/roughing-geometry-parity.test.mjs)

- [ ] **OPR-0BB235DF03F4** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/roughing-geometry-parity.test.mjs#L4) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',adaptiveEngagement:true,meshMode:'adaptive',meshTolerance:.1,allowance:.2};` · I□ V□ F□ R□

## [tests/auto/images/relief-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/relief-session.test.mjs)

- [ ] **OPR-7ED6555B89EE** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/relief-session.test.mjs#L58) · `adaptive3d` — CAM-adaptive3d · testes · `const rough={...p,operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',diameter:4};` · I□ V□ F□ R□

## [tests/auto/importers/cad-face-selection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs)

- [ ] **OPR-A4C2373F330D** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs#L61) · `adaptive3d` — CAM-adaptive3d · testes · `if(operation==='adaptive3d'){` · I□ V□ F□ R□
- [ ] **OPR-23E853942EF0** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs#L74) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['parallel','adaptive3d'])checkViewPicking(model,source,operation);` · I□ V□ F□ R□
- [ ] **OPR-30A813E5473F** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs#L84) · `adaptive3d` — CAM-adaptive3d · testes · `const adaptive={...base,operation:'adaptive3d',cadFaces,...(realModel?{}:{top:1.8,limitBottomOffset:-1.2})};` · I□ V□ F□ R□

## [tests/auto/kernel/cam-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-kernel-parity.test.mjs)

- [ ] **OPR-6CBD32ECAC8A** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/cam-kernel-parity.test.mjs#L24) · `adaptive3d` — CAM-adaptive3d · testes · `const spatial={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',diameter:4,flute:18,step:1,` · I□ V□ F□ R□

## [tests/auto/kernel/conventional-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/conventional-kernel-parity.test.mjs)

- [ ] **OPR-2F9CB36C36F7** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/conventional-kernel-parity.test.mjs#L7) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.35,` · I□ V□ F□ R□
- [ ] **OPR-5A43EEA516BA** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/conventional-kernel-parity.test.mjs#L43) · `adaptive3d` — CAM-adaptive3d · testes · `if(p.operation==='adaptive3d'){` · I□ V□ F□ R□

## [tests/auto/kernel/link-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs)

- [ ] **OPR-B51FC0CB5816** · F5 · P0 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L75) · `adaptive3d` — CAM-adaptive3d · testes · `const p={...base,operation:'adaptive3d',adaptiveEngagement:true,adaptiveMotion:'hybrid',adaptiveLoad:.8,adaptiveFineStep:0,` · I□ V□ F□ R□

## [tests/auto/kernel/nc-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/nc-kernel-parity.test.mjs)

- [ ] **OPR-9E158D904607** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/nc-kernel-parity.test.mjs#L25) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500.0625,plunge:500.03125,rpm:12000,safe:10,` · I□ V□ F□ R□

## [tests/auto/kernel/rest-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/rest-kernel-parity.test.mjs)

- [ ] **OPR-B6E2115CDDFE** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/rest-kernel-parity.test.mjs#L6) · `adaptive3d` — CAM-adaptive3d · testes · `const base={operation:'adaptive3d',tool:'flat',diameter:2,flute:7,feed:1400,plunge:260,safe:5,` · I□ V□ F□ R□

## [tests/auto/kernel/roughing-measurement.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/roughing-measurement.test.mjs)

- [ ] **OPR-32EBC2E95CB4** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/roughing-measurement.test.mjs#L89) · `adaptive3d` — CAM-adaptive3d · testes · `assert.deepEqual(planesFor({...p,operation:'adaptive3d',allowance:.2},-5),[-2,-4,-4.798]);` · I□ V□ F□ R□

## [tests/auto/machines/machine-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs)

- [ ] **OPR-BB3774DED622** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs#L39) · `adaptive3d` — CAM-adaptive3d · testes · `c.allowGeometryChange=true;c.selectedMachine=defaultMachineProfile();c.entries=[{...entry,result:path},{id:2,parameters:{operation:'adaptive3d',restMachining:true,…` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs)

- [ ] **OPR-010F8091E9BD** · F5 · P0 · L[227](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L227) · `adaptive3d` — CAM-adaptive3d · testes · `const rejected=await api.call('update_operation',{projectId:'active',expectedRevision:5,operationId:1,parameters:{operation:'adaptive3d'}},context);` · I□ V□ F□ R□
- [ ] **OPR-518C58CC4966** · F5 · P0 · L[452](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L452) · `adaptive3d` — CAM-adaptive3d · testes · `const rest={id:2,name:'Rest',toolNumber:1,parameters:{...base,operation:'adaptive3d',restMachining:true},result:{paths:[[[0,0,-1],[1,0,-1]]]},selected:true};` · I□ V□ F□ R□

## [tests/auto/postprocessors/local-output.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/local-output.test.mjs)

- [ ] **OPR-462226E79E3C** · F5 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/local-output.test.mjs#L128) · `adaptive3d` — CAM-adaptive3d · testes · `Object.assign(r.p,{operation:'adaptive3d',restMachining:true});` · I□ V□ F□ R□

## [tests/auto/postprocessors/mach3-post.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/mach3-post.test.mjs)

- [ ] **OPR-AB195C31192E** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/mach3-post.test.mjs#L36) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:10,depth:5,allowance:0,marginX:0,marginY:0,top:0,…` · I□ V□ F□ R□

## [tests/auto/postprocessors/nc-language.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-language.test.mjs)

- [ ] **OPR-9845B1BA2FB1** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-language.test.mjs#L98) · `adaptive3d` — CAM-adaptive3d · testes · `const hybrid={...result,p:{...p,operation:'adaptive3d',adaptiveEngagement:true,adaptiveHybrid:true,` · I□ V□ F□ R□

## [tests/auto/postprocessors/post-processors.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-processors.test.mjs)

- [ ] **OPR-482FAF8A64C8** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-processors.test.mjs#L9) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:10,depth:5,allowance:0,marginX:0,marginY:0,top:0,…` · I□ V□ F□ R□

## [tests/auto/projects/configuration-stock.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-stock.test.mjs)

- [ ] **OPR-E6532B5C6E16** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-stock.test.mjs#L57) · `adaptive3d` — CAM-adaptive3d · testes · `const context=prepareMachiningContext({...result.p,operation:'adaptive3d',restMachining:true},[...list,...c.entries],1);` · I□ V□ F□ R□
- [ ] **OPR-62C73598301C** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-stock.test.mjs#L72) · `adaptive3d` — CAM-adaptive3d · testes · `const p={...b.entries[0].result.p,operation:'adaptive3d',restMachining:true,diameter:2,step:.5,depth:2,allowance:0,` · I□ V□ F□ R□
- [ ] **OPR-F7B152B2AC54** · F5 · P0 · L[231](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-stock.test.mjs#L231) · `adaptive3d` — CAM-adaptive3d · testes · `const second={...first,id:2,result:{...first.result,p:{...first.result.p,operation:'adaptive3d',restMachining:true},` · I□ V□ F□ R□
- [ ] **OPR-F8428AE10970** · F5 · P0 · L[254](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-stock.test.mjs#L254) · `adaptive3d` — CAM-adaptive3d · testes · `const p={...b.entries[0].parameters,operation:'adaptive3d',restMachining:true,diameter:2,step:.5,depth:2,` · I□ V□ F□ R□

## [tests/auto/projects/finishing-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs)

- [ ] **OPR-9A1DC82E8CFA** · F5 · P0 · L[105](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L105) · `adaptive3d` — CAM-adaptive3d · testes · `const roughing=project({operation:'adaptive3d',tool:'flat',areaMode:'cavity',areaCavities,` · I□ V□ F□ R□
- [ ] **OPR-ECAC7CD13CE7** · F5 · P0 · L[106](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L106) · `adaptive3d` — CAM-adaptive3d · testes · `adaptiveEngagement:true,adaptiveStrategy:'auto',leads:normalizeLeads(shape,'adaptive3d')});` · I□ V□ F□ R□
- [ ] **OPR-E0D801DD7573** · F5 · P0 · L[152](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L152) · `adaptive3d` — CAM-adaptive3d · testes · `const incompatible=project({operation:'adaptive3d',tool:'flat',areaMode:'cavity',areaCavities,` · I□ V□ F□ R□
- [ ] **OPR-672B0EFE11F6** · F5 · P0 · L[243](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L243) · `adaptive3d` — CAM-adaptive3d · testes · `mixed.operations.push({id:2,name:'3D',toolNumber:1,parameters:{operation:'adaptive3d',tool:'flat',areaMode:'cavity',areaCavities,` · I□ V□ F□ R□
- [ ] **OPR-87B624F2E745** · F5 · P0 · L[244](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L244) · `adaptive3d` — CAM-adaptive3d · testes · `adaptiveEngagement:true,adaptiveStrategy:'auto',leads:normalizeLeads(shape,'adaptive3d')}});` · I□ V□ F□ R□

## [tests/auto/projects/project-draft.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-draft.test.mjs)

- [ ] **OPR-78E117BEB40A** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-draft.test.mjs#L21) · `adaptive3d` — CAM-adaptive3d · testes · `const edit={...prior[1],result:null,parameters:{operation:'adaptive3d',restMachining:true,areaFaces:[50]}};` · I□ V□ F□ R□
- [ ] **OPR-9B0D7200AAE2** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-draft.test.mjs#L80) · `adaptive3d` — CAM-adaptive3d · testes · `const rest={...consumer,result:null,parameters:{operation:'adaptive3d',restMachining:true}};` · I□ V□ F□ R□
- [ ] **OPR-5E193E3188AE** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-draft.test.mjs#L119) · `adaptive3d` — CAM-adaptive3d · testes · `const rest={...prior[1],result:null,parameters:{operation:'adaptive3d',restMachining:true}};` · I□ V□ F□ R□

## [tests/auto/projects/project-regions.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-regions.test.mjs)

- [ ] **OPR-ABFA8B875384** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-regions.test.mjs#L63) · `adaptive3d` — CAM-adaptive3d · testes · `const model=pockets(),left=detectCavity(model,{x:3,y:3}),right=detectCavity(model,{x:13,y:3}),p={operation:'adaptive3d',areaMode:'cavity',areaCavities:[left,right]…` · I□ V□ F□ R□

## [tests/auto/projects/project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs)

- [ ] **OPR-471EB5BA4E90** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L176) · `adaptive3d` — CAM-adaptive3d · testes · `for(const version of [1,PROJECT_VERSION])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/projects/rest-machining-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs)

- [ ] **OPR-2D4138760782** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs#L5) · `adaptive3d` — CAM-adaptive3d · testes · `const state={name:'Desbaste do restante',modelName:'Exemplo.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:{operation:'adaptive3d',restMachin…` · I□ V□ F□ R□

## [tests/auto/projects/roughing-3d-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-leads.test.mjs)

- [ ] **OPR-220BD3B59BEE** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-leads.test.mjs#L38) · `adaptive3d` — CAM-adaptive3d · testes · `const common={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:40,libraryToolId:flat.id,` · I□ V□ F□ R□
- [ ] **OPR-1B6BC3BBD9F6** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-leads.test.mjs#L43) · `adaptive3d` — CAM-adaptive3d · testes · `out:{length:.4,radius:.3,angle:120,vertical:.2,side:'right'}},'adaptive3d');` · I□ V□ F□ R□

## [tests/auto/projects/roughing-3d-order.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs)

- [ ] **OPR-0223F9A53383** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L18) · `adaptive3d` — CAM-adaptive3d · testes · `const p={operation:'adaptive3d',areaMode:'cavity',areaCavities:[opening(34),opening(2)],contourOrder:'cavity',depth:4,...options};` · I□ V□ F□ R□
- [ ] **OPR-0598573A64A6** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L34) · `adaptive3d` — CAM-adaptive3d · testes · `const plain=makeJob({operation:'adaptive3d',areaMode:'stock'});` · I□ V□ F□ R□
- [ ] **OPR-13305394C40F** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L43) · `adaptive3d` — CAM-adaptive3d · testes · `state:makeJob({operation:'adaptive3d',areaMode:'faces',areaFaces:[0,1],contourOrder})` · I□ V□ F□ R□
- [ ] **OPR-0030FF62FAAC** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L51) · `adaptive3d` — CAM-adaptive3d · testes · `const state=makeJob({operation:'adaptive3d',contourOrder:'cavity'});` · I□ V□ F□ R□
- [ ] **OPR-2C8FB2838716** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L56) · `adaptive3d` — CAM-adaptive3d · testes · `assert.throws(()=›serializeProject(makeJob({operation:'adaptive3d',contourOrder:value})),/contourOrder/);` · I□ V□ F□ R□

## [tests/auto/projects/smoothing-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs)

- [ ] **OPR-F3952E05C159** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs#L24) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['face','rough','adaptive3d','contours2d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-indexed-limits.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs)

- [ ] **OPR-5A80A344A899** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs#L25) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['face','contours2d','adaptive2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']){` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-project.test.mjs)

- [ ] **OPR-7201851EBF5C** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-project.test.mjs#L79) · `adaptive3d` — CAM-adaptive3d · testes · `Object.assign(adaptive.operations[1].parameters,{operation:'adaptive3d',tool:'flat',adaptiveEngagement:true,adaptiveStrategy:'auto',adaptiveMotion:'hybrid',rotaryA…` · I□ V□ F□ R□
- [ ] **OPR-C1469DCEB62A** · F5 · P0 · L[145](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-project.test.mjs#L145) · `adaptive3d` — CAM-adaptive3d · testes · `{operation:'adaptive3d',restMachining:true},{operation:'contours2d',contourHeight:'previous'},` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-stock-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs)

- [ ] **OPR-ED8932F45945** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs#L51) · `adaptive3d` — CAM-adaptive3d · testes · `const operation='adaptive3d',angle=45;` · I□ V□ F□ R□

## [tests/auto/safety/collision-inspection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/collision-inspection.test.mjs)

- [ ] **OPR-6B0155578873** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/collision-inspection.test.mjs#L84) · `adaptive3d` — CAM-adaptive3d · testes · `assert.throws(()=›prepareMachiningContext({operation:'adaptive3d',restMachining:true},[row]));` · I□ V□ F□ R□

## [tests/auto/safety/fixtures-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-session.test.mjs)

- [ ] **OPR-595043D4EE1C** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-session.test.mjs#L123) · `adaptive3d` — CAM-adaptive3d · testes · `c.result=calculated;c.entries=[{id:1,name:'A',selected:false,parameters:{...parameters},result:calculated},{id:2,name:'Rest',selected:true,parameters:{...parameter…` · I□ V□ F□ R□

## [tests/auto/safety/machine-holder-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/machine-holder-integration.test.mjs)

- [ ] **OPR-94728B368676** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/machine-holder-integration.test.mjs#L25) · `adaptive3d` — CAM-adaptive3d · testes · `const adaptive={...p,operation:'adaptive3d',diameter:2,flute:10,reach:20,adaptiveLoad:.5,adaptiveFineStep:0,adaptiveHelixDiameter:1,adaptiveRampAngle:3,restMachini…` · I□ V□ F□ R□
- [ ] **OPR-3AC10A077324** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/machine-holder-integration.test.mjs#L26) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['adaptive3d','contours2d'])assert.throws(()=›generate(model,{...adaptive,operation,restMachining:operation==='adaptive3d'},undefined,{machi…` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets-operation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs)

- [ ] **OPR-E00D3B915E67** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L48) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-1D18AC4B931F** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L50) · `adaptive3d` — CAM-adaptive3d · testes · `const forbidden=['operation','tool','libraryToolId','diameter','flute','flutes','reach','taperAngle','safe','top','originX','areaFaces','allowance','faceZ','limitB…` · I□ V□ F□ R□
- [ ] **OPR-775D8A9D29D5** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L54) · `adaptive3d` — CAM-adaptive3d · testes · `for(const [key,value] of [['feed',3000.001],['plunge',3000.001],['rpm',24000.001],[operation==='adaptive3d'?'adaptiveLoad':'step',3.201],...(['rough','adaptive3d',…` · I□ V□ F□ R□
- [ ] **OPR-A514118F0725** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L57) · `adaptive3d` — CAM-adaptive3d · testes · `if(operation==='adaptive3d'){` · I□ V□ F□ R□
- [ ] **OPR-E00D3B915E67-2** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L61) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-23A8E7F888C4** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L62) · `adaptive3d` — CAM-adaptive3d · testes · `const h=harness(operation),changes={feed:3000,plunge:3000,rpm:24000,[operation==='adaptive3d'?'adaptiveLoad':'step']:3.2,...(['rough','adaptive3d','profile2d'].inc…` · I□ V□ F□ R□
- [ ] **OPR-E00D3B915E67-3** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L80) · `adaptive3d` — CAM-adaptive3d · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
