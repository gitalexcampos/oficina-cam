# Mapa operacoes · 1141 a 1425 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [tests/auto/core/operation-editing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs)

- [ ] **OPR-9A8A6C23B9AD** · F5 · P0 · L[365](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L365) · `parallel` — CAM-parallel · testes · `assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.editingId,1);assert.equal(c.editingDirty,true);assert.match(h.messages.at(-1).message,/ti…` · I□ V□ F□ R□
- [ ] **OPR-FF16DECB5E38** · F5 · P0 · L[424](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L424) · `parallel` — CAM-parallel · testes · `c.startNewOperation('parallel',()=›{});assert.deepEqual([...c.selectedFaces],[]);assert.deepEqual(plain(c.cavitySelections),[]);` · I□ V□ F□ R□
- [ ] **OPR-800BBDAA402B** · F5 · P0 · L[451](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L451) · `parallel` — CAM-parallel · testes · `let opened=0;c.startNewOperation('parallel',()=›opened++);assert.equal(opened,1);assert.deepEqual(plain(c.captureProjectParameters()),before,'reopening the same li…` · I□ V□ F□ R□
- [ ] **OPR-F1E96B996F6E** · F5 · P0 · L[459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L459) · `parallel` — CAM-parallel · testes · `for(const op of ['face','adaptive3d','contours2d','parallel','zContour','scallop']){` · I□ V□ F□ R□

## [tests/auto/core/operation-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs)

- [ ] **OPR-4D1AB7088FF9** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L29) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,flutes:2,taperAngle:4.18,step:.5,resolution:1,feed:800,plunge:150,rpm:120…` · I□ V□ F□ R□
- [ ] **OPR-5A176C4FFF0A** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L39) · `parallel` — CAM-parallel · testes · `selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,simulationOutlines:new WeakMap(),operation:'parallel',yaw:0,pitch:.8,roll:0,zoom:1,…` · I□ V□ F□ R□
- [ ] **OPR-931521086307** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-tools.test.mjs#L317) · `parallel` — CAM-parallel · testes · `const profiles=Object.fromEntries(['face','rough','adaptive3d','contours2d','profile2d','parallel'].map(op=›[op,{...baseline}]));` · I□ V□ F□ R□

## [tests/auto/core/operation-visibility.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-visibility.test.mjs)

- [ ] **OPR-148B989AE31B** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-visibility.test.mjs#L34) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:10…` · I□ V□ F□ R□
- [ ] **OPR-3207DF9D4281** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-visibility.test.mjs#L44) · `parallel` — CAM-parallel · testes · `operation:'parallel',selectedFaces:new Set(),cadSelectedIds:[],cavitySelections:[],pickingArea:false,pickingZero:false,zeroPick:null,` · I□ V□ F□ R□

## [tests/auto/core/optional-features-legacy.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/optional-features-legacy.test.mjs)

- [ ] **OPR-637258704E75** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/optional-features-legacy.test.mjs#L18) · `parallel` — CAM-parallel · testes · `const p={...base,operation,...(operation==='parallel'?{tool:'ball',direction:'y',allowance:0}:{}),...(['profile2d','contours2d'].includes(operation)?{areaMode:'sil…` · I□ V□ F□ R□

## [tests/auto/core/origin.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/origin.test.mjs)

- [ ] **OPR-9BA09ED2F22E** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/origin.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',diameter:4,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:2,top:1,tool:'ball',direct…` · I□ V□ F□ R□

## [tests/auto/core/path-compaction.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/path-compaction.test.mjs)

- [ ] **OPR-92046A10F6F0** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/path-compaction.test.mjs#L6) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',safe:10,feed:1200,plunge:300,rpm:10000,diameter:4,flute:20,allowance:0,top:0,originRef:'custom',originX:.1234,originY:.5678,originZ:'…` · I□ V□ F□ R□

## [tests/auto/core/planar-context.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-context.test.mjs)

- [ ] **OPR-4535DC0BBC74** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-context.test.mjs#L23) · `parallel` — CAM-parallel · testes · `for(const p of [{...base,contourHeight:'surface'},{...base,contourHeight:'lower'},{...base,operation:'parallel'}])assert.equal(usesPreviousPlanarHeight(p),false);` · I□ V□ F□ R□
- [ ] **OPR-89FE3CC81EBF** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-context.test.mjs#L31) · `parallel` — CAM-parallel · testes · `const last=entry(3,{...base,operation:'parallel'},result([-7,-6]));` · I□ V□ F□ R□
- [ ] **OPR-01949A975F89** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/planar-context.test.mjs#L44) · `parallel` — CAM-parallel · testes · `const p={...base,operation:'parallel',originAxis:axis},o=resolveOrigin([40,40,20],p),axes=plane==='G18'?[2,0,1]:[1,2,0],bottom=plane==='G18'?Math.PI:1.5*Math.PI;` · I□ V□ F□ R□

## [tests/auto/core/plugin-connectors.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-connectors.test.mjs)

- [ ] **OPR-2ABE84C5EC76** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-connectors.test.mjs#L24) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel'},toolNumber:2},operations:[],tools:[]};` · I□ V□ F□ R□

## [tests/auto/core/plugin-rotary.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs)

- [ ] **OPR-E98389B14322** · F5 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L115) · `parallel` — CAM-parallel · testes · `setup:{},draft:{parameters:{operation:'parallel'},toolNumber:1},operations:[],tools:[]};` · I□ V□ F□ R□

## [tests/auto/core/preset-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs)

- [ ] **OPR-586ADCDE1FEA** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L25) · `parallel` — CAM-parallel · testes · `if(record.needsReview){if(reference.blocked){assert.equal(record.feed,null);assert.equal(record.rpm,null);assert.equal(record.plunge,null);}else assert.ok(record.f…` · I□ V□ F□ R□
- [ ] **OPR-AE92CAC0C37A** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L26) · `parallel` — CAM-parallel · testes · `else{assert.ok(record.feed‹=3000&&record.rpm‹=24000&&record.plunge‹=3000);assert.deepEqual(presetCompatible(record,target(record,'parallel'),{tools}),{compatible:t…` · I□ V□ F□ R□
- [ ] **OPR-D0052FD02544** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L59) · `parallel` — CAM-parallel · testes · `assert.equal(presetCompatible(manual,target(manual,'parallel'),{tools}).compatible,true,'explicit manufacturer/user rates can complete an unsupported automatic ref…` · I□ V□ F□ R□
- [ ] **OPR-658C36FDC290** · F5 · P0 · L[77](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L77) · `parallel` — CAM-parallel · testes · `const finishCone=presetProposal(cone,target(cone,'parallel'),{tools});assert.equal(finishCone.changes.step,.25,'cone stepover uses its 1mm tip');assert.equal(Objec…` · I□ V□ F□ R□
- [ ] **OPR-61F1E1704D7D** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L89) · `parallel` — CAM-parallel · testes · `assert.equal(presetCompatible(cone,{...target(cone,'parallel'),taperAngle:5},{tools}).compatible,false);` · I□ V□ F□ R□
- [ ] **OPR-2CFA91B8EF57** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L119) · `parallel` — CAM-parallel · testes · `for(const patch of [{id:'‹script›'},{toolId:''},{name:''},{name:'x'.repeat(121)},{notes:null},{material:'__proto__'},{operation:'parallel'},{changes:{feed:1}},{nee…` · I□ V□ F□ R□
- [ ] **OPR-02AA521A9894** · F5 · P0 · L[157](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L157) · `parallel` — CAM-parallel · testes · `assert.equal(presetProposal(graphiteManualReady,target(graphiteManualReady,'parallel'),{tools}).changes.step,.1,'manual confirmed cone recipe remains available');` · I□ V□ F□ R□
- [ ] **OPR-CDD59CE93FFC** · F5 · P0 · L[169](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L169) · `parallel` — CAM-parallel · testes · `if(unlocked)assert.equal(presetProposal(actual,target(actual,'parallel'),{tools}).blocked,undefined);` · I□ V□ F□ R□
- [ ] **OPR-4AA015BBDDB5** · F5 · P0 · L[188](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L188) · `parallel` — CAM-parallel · testes · `assert.ok(presetProposal(after,target(after,'parallel'),{tools:linked}).blocked);` · I□ V□ F□ R□
- [ ] **OPR-7F7B7B9299C1** · F5 · P0 · L[235](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L235) · `parallel` — CAM-parallel · testes · `for(const operation of presetOperationsForTool('flat').filter(value=›value!=='parallel'))assert.deepEqual(onlyParallel.operations[operation],customSaved.operations…` · I□ V□ F□ R□
- [ ] **OPR-0E0832666166** · F5 · P0 · L[284](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L284) · `parallel` — CAM-parallel · testes · `for(const operation of ['rough','parallel']){const proposed=presetProposal(actual,target(actual,operation),{tools});assert.equal(proposed.blocked,undefined);for(co…` · I□ V□ F□ R□
- [ ] **OPR-EDB026F11522** · F5 · P0 · L[303](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L303) · `parallel` — CAM-parallel · testes · `const pending=syncToolPresets(pendingStore,[changed]).find(item=›item.id===original.id);assert.equal(pending.feed,1800);assert.equal(pending.needsReview,true);asse…` · I□ V□ F□ R□
- [ ] **OPR-DE976F0D2567** · F5 · P0 · L[324](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L324) · `parallel` — CAM-parallel · testes · `assert.ok(presetProposal(saved,{...p,operation:'parallel'}).blocked);` · I□ V□ F□ R□

## [tests/auto/core/program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/program.test.mjs)

- [ ] **OPR-A641C741D092** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/program.test.mjs#L10) · `parallel` — CAM-parallel · testes · `{name:'Acabamento (teste)\nM30',toolNumber:2,result:generate(model,{...p,operation:'parallel',tool:'ball',diameter:4,step:1,safe:15,feed:1200,rpm:14000,areaMode:'s…` · I□ V□ F□ R□

## [tests/auto/core/rotation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/rotation.test.mjs)

- [ ] **OPR-3A7AE3DBD260** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/rotation.test.mjs#L21) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:10,depth:2,flute:60,allowance:0,margin:1,top:1,tool:'flat',directio…` · I□ V□ F□ R□

## [tests/auto/core/setup-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-session.test.mjs)

- [ ] **OPR-BA9BB446DF88** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-session.test.mjs#L29) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:12…` · I□ V□ F□ R□
- [ ] **OPR-8FD711C36B70** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-session.test.mjs#L40) · `parallel` — CAM-parallel · testes · `operation:'parallel',yaw:0,pitch:.8,roll:0,zoom:1,panX:0,panY:0,sim:null,simPlaying:false,simTarget:0,simFrame:0,simActive:false,simulationPanelOpen:false,` · I□ V□ F□ R□

## [tests/auto/core/setup-update.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-update.test.mjs)

- [ ] **OPR-D4C1FD4D2424** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-update.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',feed:1500,safe:15,depth:2,step:.1,tool:'tapered',limitTopRef:'model',limitTop:0,areaMode:'faces',areaFaces:[8,9],toolSnapsho…` · I□ V□ F□ R□
- [ ] **OPR-6056F4E87AFB** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/setup-update.test.mjs#L16) · `parallel` — CAM-parallel · testes · `const faceModel=demoFaces(),faceParams={operation:'parallel',areaMode:'faces',areaFaces:[8,9],areaCavities:[{stale:true}],feed:1500},z90=rotateModel(faceModel,[0,0…` · I□ V□ F□ R□

## [tests/auto/core/smoothing-audit.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing-audit.test.mjs)

- [ ] **OPR-628B2B976575** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing-audit.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:2,flute:6,reach:40,taperAngle:4.18,step:.5,resolution:.25,feed:1800,plunge:300,rpm:18000,safe:5,depth:2,allow…` · I□ V□ F□ R□

## [tests/auto/core/smoothing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing.test.mjs)

- [ ] **OPR-EEE47BDFAF15** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/smoothing.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:1,flute:12,reach:40,step:.5,resolution:.5,feed:1000,plunge:300,rpm:15000,safe:8,depth:2,allowance:0,marginX:0…` · I□ V□ F□ R□

## [tests/auto/core/stock-margins.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs)

- [ ] **OPR-930595176D43** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L6) · `parallel` — CAM-parallel · testes · `const model=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]),p={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1,resolution:.5,feed:800,plunge…` · I□ V□ F□ R□
- [ ] **OPR-45E85FDF440B** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/stock-margins.test.mjs#L9) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough','face'])for(const direction of ['x','y'])for(const originAxis of ['x+','y+']){` · I□ V□ F□ R□

## [tests/auto/core/surface-performance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/surface-performance.test.mjs)

- [ ] **OPR-C500811BEFD1** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/surface-performance.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const model={size:[w,d,zsize],triangles},base={operation:'parallel',diameter:4,flute:30,taperAngle:4.18,step:1.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:1…` · I□ V□ F□ R□

## [tests/auto/core/surface-resolution.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/surface-resolution.test.mjs)

- [ ] **OPR-DC7DB1D1053E** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/surface-resolution.test.mjs#L4) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:4,flute:30,taperAngle:7,step:1.6,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.2,margi…` · I□ V□ F□ R□
- [ ] **OPR-F4F66522F6E1** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/surface-resolution.test.mjs#L24) · `parallel` — CAM-parallel · testes · `for(const variant of [{tool:'flat'},{tool:'ball'},{tool:'tapered-ball'},{operation:'rough',tool:'flat'}]){const r=generate(ridge,{...p,diameter:2,flute:20,taperAng…` · I□ V□ F□ R□

## [tests/auto/core/tapered-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tapered-tool.test.mjs)

- [ ] **OPR-2F6EA92B9C7C** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tapered-tool.test.mjs#L7) · `parallel` — CAM-parallel · testes · `const p={tool:'tapered-ball',diameter:2,taperAngle:12,flute:12,operation:'parallel',step:.7,resolution:.3,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.…` · I□ V□ F□ R□

## [tests/auto/core/time-estimate.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/time-estimate.test.mjs)

- [ ] **OPR-E30CC3B727A9** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/time-estimate.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:4,flute:20,reach:40,resolution:1,feed:60,plunge:30,rpm:15000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top…` · I□ V□ F□ R□

## [tests/auto/core/tolerance-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs)

- [ ] **OPR-4486150F3AF8** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1.4,resolution:1,feed:900,plunge:180,rpm:12000,safe:10,depth:2,allowance:.1,marginX:0,marginY…` · I□ V□ F□ R□
- [ ] **OPR-7BDE619363A7** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L88) · `parallel` — CAM-parallel · testes · `const legacyFixtures=[['parallel',plane,base],['rough',plane,{...base,operation:'rough'}],['face',frame,faceP],['contours2d',demoContours2D(),contourP]];` · I□ V□ F□ R□
- [ ] **OPR-95E71F5B0725** · F5 · P0 · L[97](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L97) · `parallel` — CAM-parallel · testes · `if(name==='parallel'){` · I□ V□ F□ R□
- [ ] **OPR-F64F16550E34** · F5 · P0 · L[111](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L111) · `parallel` — CAM-parallel · testes · `if(name==='parallel'¦¦name==='rough'){` · I□ V□ F□ R□
- [ ] **OPR-0FA9CD64CBAF** · F5 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L140) · `parallel` — CAM-parallel · testes · `const ridgeBase={operation:'parallel',tool:'flat',diameter:2,flute:20,taperAngle:5,step:1,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.1…` · I□ V□ F□ R□
- [ ] **OPR-7F8BFE971249** · F5 · P0 · L[141](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/tolerance-operations.test.mjs#L141) · `parallel` — CAM-parallel · testes · `for(const [operation,tool,budget] of [['parallel','flat',2000],['parallel','ball',2000],['rough','flat',5000]]){` · I□ V□ F□ R□

## [tests/auto/core/zero-axes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/zero-axes.test.mjs)

- [ ] **OPR-C5450B5DFAE0** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/zero-axes.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const model=demoFaces(),p={operation:'parallel',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:10,depth:3,flute:25,allowance:.2,margin:1,top:1,t…` · I□ V□ F□ R□
- [ ] **OPR-2AC065D1A339** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/zero-axes.test.mjs#L20) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough','face']){const r=generate(model,{...p,originAxis:axis,operation}),baseline=generate(model,{...p,operation,direction:axis…` · I□ V□ F□ R□

## [tests/auto/geometry/origin-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-geometry.test.mjs)

- [ ] **OPR-7FB629F8A7A1** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-geometry.test.mjs#L33) · `parallel` — CAM-parallel · testes · `draft:{toolNumber:1,parameters:{operation:'parallel',tool:'ball',areaMode:'stock'}},operations:[],tools:[]});` · I□ V□ F□ R□

## [tests/auto/images/image-relief.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/image-relief.test.mjs)

- [ ] **OPR-EDE929B79F5B** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/image-relief.test.mjs#L47) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',meshMode:'adaptive',meshTolerance:.05,tool:'ball',diameter:2,flute:10,step:.8,depth:1,resolution:.3,feed:600,plunge:120,rpm:12000,saf…` · I□ V□ F□ R□

## [tests/auto/images/relief-recovery.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/relief-recovery.test.mjs)

- [ ] **OPR-FED443782438** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/relief-recovery.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const draft={parameters:{operation:'parallel',tool:'ball',diameter:2,flute:10,step:.5,depth:1,resolution:.3,feed:600,plunge:120,rpm:12000,safe:6,allowance:0,top:0,…` · I□ V□ F□ R□

## [tests/auto/images/relief-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/relief-session.test.mjs)

- [ ] **OPR-BBE3FD9D07D0** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/relief-session.test.mjs#L41) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',meshMode:'adaptive',meshTolerance:.05,tool:'ball',diameter:2,flute:10,step:.8,depth:1,resolution:.3,feed:600,plunge:120,rpm:12000,saf…` · I□ V□ F□ R□

## [tests/auto/importers/cad-face-selection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs)

- [ ] **OPR-FB52C2779B97** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs#L74) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','adaptive3d'])checkViewPicking(model,source,operation);` · I□ V□ F□ R□
- [ ] **OPR-37BB6B5F1188** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs#L83) · `parallel` — CAM-parallel · testes · `const parallel={...base,operation:'parallel',tool:'ball',cadFaces,limitBottomRef:'model-bottom',limitBottomOffset:0};` · I□ V□ F□ R□
- [ ] **OPR-79D3380DAF1D** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/cad-face-selection.test.mjs#L98) · `parallel` — CAM-parallel · testes · `const job=parameters.operation==='parallel'?{parallelCAD:stepParallelJob(source,model,reloaded.originalModel)}:{};` · I□ V□ F□ R□

## [tests/auto/importers/dxf-import.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/dxf-import.test.mjs)

- [ ] **OPR-8093C110F480** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/dxf-import.test.mjs#L53) · `parallel` — CAM-parallel · testes · `assert.throws(()=›generate(model,{...p,operation:'parallel'}),/Contorno 2D/);` · I□ V□ F□ R□

## [tests/auto/importers/model-import.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/model-import.test.mjs)

- [ ] **OPR-570F2A5BCB98** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/model-import.test.mjs#L93) · `parallel` — CAM-parallel · testes · `const params={operation:'parallel',tool:'ball',diameter:4,flute:12,reach:40,step:2,resolution:1,feed:1000,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,top:1,mar…` · I□ V□ F□ R□

## [tests/auto/importers/parallel-cad.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/parallel-cad.test.mjs)

- [ ] **OPR-4D54B1CFBCDB** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/parallel-cad.test.mjs#L53) · `parallel` — CAM-parallel · testes · `const params={operation:'parallel',tool:'ball',diameter:2,flute:15,reach:40,step:.6,resolution:.18,meshMode:'adaptive',meshTolerance:.04,feed:1800,plunge:300,rpm:1…` · I□ V□ F□ R□
- [ ] **OPR-21115C545881** · F5 · P0 · L[172](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/parallel-cad.test.mjs#L172) · `parallel` — CAM-parallel · testes · `const feedback=[],editor={model:cap.model,originalModel:cap.model,projectSource:cap.source,operation:'parallel',faceProjection:true,selectedFaces:new Set(),paralle…` · I□ V□ F□ R□

## [tests/auto/importers/solidcraft-step-link.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/solidcraft-step-link.test.mjs)

- [ ] **OPR-698B0706BD61** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/solidcraft-step-link.test.mjs#L43) · `parallel` — CAM-parallel · testes · `captureProjectDraft:()=›({parameters:{operation:'parallel'}}),operationParameters:entry=›entry.parameters,` · I□ V□ F□ R□
- [ ] **OPR-45CEA7264851** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/solidcraft-step-link.test.mjs#L68) · `parallel` — CAM-parallel · testes · `const params={operation:'parallel',tool:'ball',diameter:4,step:1,resolution:.4,feed:1000,plunge:300,flute:12,safe:5,depth:1,rpm:15000,top:0,marginX:2,marginY:3,all…` · I□ V□ F□ R□

## [tests/auto/importers/stl-capacity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-capacity.test.mjs)

- [ ] **OPR-8154A6E65A16** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-capacity.test.mjs#L82) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel',diameter:4},toolNumber:1},operations:[],tools:[]};` · I□ V□ F□ R□

## [tests/auto/importers/stl-expanded.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-expanded.test.mjs)

- [ ] **OPR-3D2DE69F1DD5** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-expanded.test.mjs#L23) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel',tool:'ball',areaMode:'faces',areaFaces},toolNumber:1},operations:[],tools:[]};` · I□ V□ F□ R□
- [ ] **OPR-4E3B83F25CD7** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-expanded.test.mjs#L65) · `parallel` — CAM-parallel · testes · `const schema=mcpOperationSchema('parallel');` · I□ V□ F□ R□
- [ ] **OPR-50E91649F252** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-expanded.test.mjs#L67) · `parallel` — CAM-parallel · testes · `validateOperationParameters({operation:'parallel',...selection},limit);` · I□ V□ F□ R□
- [ ] **OPR-92C3EC0AC4F7** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/importers/stl-expanded.test.mjs#L69) · `parallel` — CAM-parallel · testes · `assert.throws(()=›validateOperationParameters({operation:'parallel',...selection},limit-1));` · I□ V□ F□ R□

## [tests/auto/kernel/link-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs)

- [ ] **OPR-CA1E245F40BC** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:4,flute:20,step:.5,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,` · I□ V□ F□ R□

## [tests/auto/kernel/simulation-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/simulation-kernel-parity.test.mjs)

- [ ] **OPR-A2506E5106ED** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/simulation-kernel-parity.test.mjs#L4) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:3,flute:8,step:.6,depth:1.1,resolution:.5,` · I□ V□ F□ R□

## [tests/auto/kernel/timing-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/timing-kernel-parity.test.mjs)

- [ ] **OPR-3F8C11343C2E** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/timing-kernel-parity.test.mjs#L60) · `parallel` — CAM-parallel · testes · `p:{operation:'parallel',pathControl,feed:800,plunge:200,safe:5}},machine));` · I□ V□ F□ R□

## [tests/auto/machines/ddcs-index.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/ddcs-index.test.mjs)

- [ ] **OPR-159BFE5EE099** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/ddcs-index.test.mjs#L32) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};` · I□ V□ F□ R□

## [tests/auto/machines/machine-motion-audit.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-motion-audit.test.mjs)

- [ ] **OPR-52D0CFFFF7B9** · F5 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-motion-audit.test.mjs#L45) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'flat',diameter:2,flutes:2,flute:12,reach:20,taperAngle:4.18,feed:6000,plunge:600,rpm:15000,safe:5,depth:1,allowance:0,step:.…` · I□ V□ F□ R□

## [tests/auto/machines/machine-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-motion.test.mjs)

- [ ] **OPR-E5B20D7AC09E** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-motion.test.mjs#L36) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:2,flute:12,reach:40,resolution:.5,feed:3000,plunge:300,rpm:15000,safe:5,depth:2,allowance:0,marginX:0,marginY:0,…` · I□ V□ F□ R□

## [tests/auto/machines/machine-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-project.test.mjs)

- [ ] **OPR-3591580BBDF5** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-project.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const model={size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1…` · I□ V□ F□ R□

## [tests/auto/machines/machine-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs)

- [ ] **OPR-AD51E75EBE75** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const nodes=new Map(),constructed=[],events=[],path={p:{feed:1800,tool:'flat',diameter:4,flute:10,safe:5},paths:[[[0,0,0],[10,0,0]]]},entry={id:1,result:path,param…` · I□ V□ F□ R□
- [ ] **OPR-9DA641563317** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const c={operation:'parallel',worker:null,recalculationRun:null,updateDrillingUI:()=›events.push('drilling'),fixtureManager:null,monitorSimulation,selectedPostProc…` · I□ V□ F□ R□
- [ ] **OPR-24F89BDFE2B7** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs#L33) · `parallel` — CAM-parallel · testes · `const model=normalize([[0,0,0,8,0,0,8,6,-2],[0,0,0,8,6,-2,0,6,-2]]),p={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:2,flute:10,reach:20,step:…` · I□ V□ F□ R□
- [ ] **OPR-1BE245133AD1** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs#L69) · `parallel` — CAM-parallel · testes · `c.entries=[entry,tapEntry];c.operation='parallel';c.result=path;` · I□ V□ F□ R□

## [tests/auto/machines/retract-reference.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/retract-reference.test.mjs)

- [ ] **OPR-C21671A352B6** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/retract-reference.test.mjs#L40) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};` · I□ V□ F□ R□

## [tests/auto/machines/rotary-orientation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/rotary-orientation.test.mjs)

- [ ] **OPR-93141A6E5D2B** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/rotary-orientation.test.mjs#L29) · `parallel` — CAM-parallel · testes · `parameters:{operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01}}};` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-app.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs)

- [ ] **OPR-0E3F6DB070EF** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L20) · `parallel` — CAM-parallel · testes · `for(const bad of [{diameter:NaN},{diameter:Infinity},{flutes:1.5},{diameter:'4'},{step:-1},{feed:0},{areaFaces:[0,0]},JSON.parse('{"__proto__":{}}')])assert.throws…` · I□ V□ F□ R□
- [ ] **OPR-C44251A90FA2** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L21) · `parallel` — CAM-parallel · testes · `assert.throws(()=›validateMCPInput(Object.create({feed:100}),mcpOperationSchema('parallel')),/plain object/);` · I□ V□ F□ R□
- [ ] **OPR-041D8A096B87** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L25) · `parallel` — CAM-parallel · testes · `const defaults={...setup,operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,step:1,resolution:1,feed:1800,plunge:300,r…` · I□ V□ F□ R□
- [ ] **OPR-D54D34EF880B** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L70) · `parallel` — CAM-parallel · testes · `assert.equal((await query('get_operation_schema',{operation:'parallel'})).operation,'parallel');` · I□ V□ F□ R□
- [ ] **OPR-343F06B11489** · F5 · P0 · L[102](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L102) · `parallel` — CAM-parallel · testes · `async function add(h,operation='parallel',extra={}){return success(await h.call('add_operation',{...h.target(),operation,...extra}));}` · I□ V□ F□ R□
- [ ] **OPR-84569C3A0227** · F5 · P0 · L[111](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L111) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel'},readContext),'READ_ONLY');` · I□ V□ F□ R□
- [ ] **OPR-0F7C64FF3AEE** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L112) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),expectedRevision:99,operation:'parallel'}),'REVISION_CONFLICT');` · I□ V□ F□ R□
- [ ] **OPR-8672865C87DF** · F5 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L113) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{projectId:'p2',expectedRevision:0,operation:'parallel'}),'PROJECT_NOT_ACTIVE');` · I□ V□ F□ R□
- [ ] **OPR-21DA295B39B0** · F5 · P0 · L[118](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L118) · `parallel` — CAM-parallel · testes · `h.setBusy('Manual calculation in progress');error(await h.call('add_operation',{...h.target(),operation:'parallel'}),'APP_BUSY');h.setBusy(null);` · I□ V□ F□ R□
- [ ] **OPR-C0430AA693F7** · F5 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L128) · `parallel` — CAM-parallel · testes · `const expected=strategy==='parallel'?h.tools[1]:h.tools[0];assert.equal(schema.defaultToolNumber,expected.toolNumber);assert.equal(schema.defaultToolId,expected.id…` · I□ V□ F□ R□
- [ ] **OPR-415909389493** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L137) · `parallel` — CAM-parallel · testes · `assert.equal(entry.parameters.allowance,['parallel','contours2d','profile2d','face'].includes(strategy)?0:.4);` · I□ V□ F□ R□
- [ ] **OPR-7A265672E359** · F5 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L140) · `parallel` — CAM-parallel · testes · `const created=await add(h,'parallel',{toolId:t3.id,presetMaterial:'softwood',parameters:{feed:1400}}),entry=h.current().entries.find(item=›item.id===created.operat…` · I□ V□ F□ R□
- [ ] **OPR-82130D345DE6** · F5 · P0 · L[141](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L141) · `parallel` — CAM-parallel · testes · `const expected=presetProposal(preset,{...defaults,operation:'parallel',...t3,libraryToolId:t3.id},{tools:h.tools}).changes;` · I□ V□ F□ R□
- [ ] **OPR-F306863C7AD6** · F5 · P0 · L[149](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L149) · `parallel` — CAM-parallel · testes · `error(await h.call('update_operation',{...h.target(),operationId:prior.id,operation:'parallel'}),'INVALID_ARGUMENT');` · I□ V□ F□ R□
- [ ] **OPR-38632A2FB578** · F5 · P0 · L[150](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L150) · `parallel` — CAM-parallel · testes · `error(await h.call('update_operation',{...h.target(),operationId:prior.id,parameters:{operation:'parallel'}}),'INVALID_ARGUMENT');` · I□ V□ F□ R□
- [ ] **OPR-96C2209CFC83** · F5 · P0 · L[152](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L152) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel',toolId:'absent'}),'TOOL_NOT_FOUND');` · I□ V□ F□ R□
- [ ] **OPR-B192367BF82C** · F5 · P0 · L[153](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L153) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel',presetMaterial:'custom-missing'}),'PRESET_NOT_FOUND');` · I□ V□ F□ R□
- [ ] **OPR-F5786C18C935** · F5 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L155) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{step:99}}),'INVALID_ARGUMENT');` · I□ V□ F□ R□
- [ ] **OPR-03ADD96EB793** · F5 · P0 · L[156](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L156) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{feed:100,feedPerTooth:.1}}),'INVALID_ARGUMENT');` · I□ V□ F□ R□
- [ ] **OPR-BEC619550B68** · F5 · P0 · L[157](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L157) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{rpm:1000,cuttingSpeed:100}}),'INVALID_ARGUMENT');` · I□ V□ F□ R□
- [ ] **OPR-6E214F0F8537** · F5 · P0 · L[158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L158) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel',parameters:{areaMode:'faces',areaFaces:[]}}),'GEOMETRY_REQUIRED');` · I□ V□ F□ R□
- [ ] **OPR-208AF0362476** · F5 · P0 · L[203](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L203) · `parallel` — CAM-parallel · testes · `const h=harness();error(await h.call('add_operation',{...h.target(),operation:'parallel'},{allowChanges:true,isCurrent:()=›false}),'REQUEST_EXPIRED');assert.equal(…` · I□ V□ F□ R□
- [ ] **OPR-C3FB5AA55DDE** · F5 · P0 · L[204](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L204) · `parallel` — CAM-parallel · testes · `let checks=0;error(await h.call('add_operation',{...h.target(),operation:'parallel'},{allowChanges:true,isCurrent:()=›++checks‹3}),'REQUEST_EXPIRED');assert.equal(…` · I□ V□ F□ R□
- [ ] **OPR-5C66A444AC1A** · F5 · P0 · L[206](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L206) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel'}),'APP_BUSY');assert.equal(success(await h.call('get_status',{},readContext)).ready,true,'re…` · I□ V□ F□ R□
- [ ] **OPR-2DDF19E659C7** · F5 · P0 · L[215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L215) · `parallel` — CAM-parallel · testes · `error(await h.call('add_operation',{...h.target(),operation:'parallel'},{allowChanges:true,isCurrent:()=›current}),'REQUEST_EXPIRED');` · I□ V□ F□ R□
- [ ] **OPR-7F42A959D58E** · F5 · P0 · L[400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L400) · `parallel` — CAM-parallel · testes · `await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});` · I□ V□ F□ R□
- [ ] **OPR-D8D0A7435A43** · F5 · P0 · L[419](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L419) · `parallel` — CAM-parallel · testes · `const h=harness();await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});await add(h,'parallel',{parameters:{step:2,resolutio…` · I□ V□ F□ R□
- [ ] **OPR-EAA32A4561A4** · F5 · P0 · L[453](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L453) · `parallel` — CAM-parallel · testes · `const h=harness();await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});` · I□ V□ F□ R□
- [ ] **OPR-7F42A959D58E-2** · F5 · P0 · L[544](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L544) · `parallel` — CAM-parallel · testes · `await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});` · I□ V□ F□ R□
- [ ] **OPR-7F42A959D58E-3** · F5 · P0 · L[559](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L559) · `parallel` — CAM-parallel · testes · `await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1}});` · I□ V□ F□ R□
- [ ] **OPR-365038FD6E7C** · F5 · P0 · L[583](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L583) · `parallel` — CAM-parallel · testes · `assert.equal(live.entries[0].parameters.operation,'parallel');` · I□ V□ F□ R□
- [ ] **OPR-9DC870ADF0D0** · F5 · P0 · L[598](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L598) · `parallel` — CAM-parallel · testes · `assert.equal(reopened.operations[0].parameters.operation,'parallel');` · I□ V□ F□ R□
- [ ] **OPR-059080054CD9** · F5 · P0 · L[630](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L630) · `parallel` — CAM-parallel · testes · `await add(h,'parallel',{parameters:{step:2,resolution:1,meshTolerance:.1,limitTopOffset:1,reach:40,shankDiameter:4}});` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs)

- [ ] **OPR-4AAC0DD0F35E** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L40) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:5,depth:2,allowance:0,…` · I□ V□ F□ R□
- [ ] **OPR-D47EF0733D8B** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L223) · `parallel` — CAM-parallel · testes · `const first=await api.call('add_operation',{projectId:'active',expectedRevision:3,operation:'parallel'},context);` · I□ V□ F□ R□
- [ ] **OPR-007A0D5E49E6** · F5 · P0 · L[224](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L224) · `parallel` — CAM-parallel · testes · `assert.equal(first.isError,undefined,first.content?.[0]?.text);assert.equal(c.entries.length,1);assert.equal(c.entries[0].parameters.operation,'parallel');assert.e…` · I□ V□ F□ R□
- [ ] **OPR-807BAF3E1CE2** · F5 · P0 · L[226](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L226) · `parallel` — CAM-parallel · testes · `assert.equal(second.isError,undefined,second.content?.[0]?.text);assert.equal(c.entries[0].parameters.feed,2100);assert.equal(c.operation,'parallel');assert.equal(…` · I□ V□ F□ R□
- [ ] **OPR-8A4A90874085** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L228) · `parallel` — CAM-parallel · testes · `assert.equal(rejected.isError,true);assert.equal(count(h,'dirty'),2);assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(JSON.stringify(h.tools…` · I□ V□ F□ R□
- [ ] **OPR-5BE3BE7D99F9** · F5 · P0 · L[501](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L501) · `parallel` — CAM-parallel · testes · `await change('add_operation',{operation:'parallel'});` · I□ V□ F□ R□
- [ ] **OPR-5BE3BE7D99F9-2** · F5 · P0 · L[515](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-session.test.mjs#L515) · `parallel` — CAM-parallel · testes · `await change('add_operation',{operation:'parallel'});` · I□ V□ F□ R□

## [tests/auto/mcp/native-facing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs)

- [ ] **OPR-8B327567B8B3** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/native-facing.test.mjs#L49) · `parallel` — CAM-parallel · testes · `defaults:{...snapshot,operation:'parallel',faceMultiPass:false,faceExtraPasses:1,step:1,depth:1},entries:[],nextOperationId:1};` · I□ V□ F□ R□

## [tests/auto/postprocessors/controller-planar.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/controller-planar.test.mjs)

- [ ] **OPR-0BE5D1B3C9BE** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/controller-planar.test.mjs#L9) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:6,flute:30,feed:1450,plunge:456,rpm:14900,safe:24,depth:3,top:0,` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-geometry.test.mjs)

- [ ] **OPR-437BC93F7ECF** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-geometry.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:4,flute:12,step:1,safe:5,top:0,feed:600,plunge:150,rpm:10000,meshTolerance:.1};` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-inch.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-inch.test.mjs)

- [ ] **OPR-EE11BCB272B0** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-inch.test.mjs#L36) · `parallel` — CAM-parallel · testes · `const section={toolType:'ball',operation:'parallel',flute:25.4,flutes:4,feed:1270,toleranceMM:.0254,` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-dialects.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-dialects.test.mjs)

- [ ] **OPR-202F29C95CB1** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-dialects.test.mjs#L22) · `parallel` — CAM-parallel · testes · `const finish=generate(model,{...base,operation:'parallel',tool:'ball',direction:'y',areaMode:'stock'});` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs)

- [ ] **OPR-0812383B162C** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L24) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',rpm:9000,feed:600,plunge:150,safe:5,top:0,diameter:4,step:1};` · I□ V□ F□ R□

## [tests/auto/postprocessors/estlcam.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/estlcam.test.mjs)

- [ ] **OPR-E5DD7C848C66** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/estlcam.test.mjs#L15) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',direction:'x',tool:'flat',diameter:4,flute:15,feed:1100,plunge:230,` · I□ V□ F□ R□

## [tests/auto/postprocessors/local-output.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/local-output.test.mjs)

- [ ] **OPR-1A5ABB9C678A** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/local-output.test.mjs#L14) · `parallel` — CAM-parallel · testes · `const modelSize=[32,24,8],p={operation:'parallel',tool:'flat',diameter:6,flute:20,feed:1450,plunge:456,` · I□ V□ F□ R□

## [tests/auto/postprocessors/mach4-program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/mach4-program.test.mjs)

- [ ] **OPR-A2E82463C6D1** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/mach4-program.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:6,depth:5,allowance:0,marginX:0,marginY:0,top:0,dir…` · I□ V□ F□ R□

## [tests/auto/postprocessors/masso-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-tools.test.mjs)

- [ ] **OPR-9940491B74C5** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-tools.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const params={operation:'parallel',tool:'ball',diameter:4,flute:18,feed:750,plunge:240,rpm:12000,safe:6,` · I□ V□ F□ R□

## [tests/auto/postprocessors/masso.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso.test.mjs)

- [ ] **OPR-0BB393312B84** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso.test.mjs#L14) · `parallel` — CAM-parallel · testes · `const params={operation:'parallel',tool:'ball',diameter:4,flute:18,feed:975,plunge:200,rpm:14200,safe:6,` · I□ V□ F□ R□

## [tests/auto/postprocessors/nc-language.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-language.test.mjs)

- [ ] **OPR-7074E15BB8B5** · F5 · P0 · L[92](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-language.test.mjs#L92) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool,diameter,flute,taperAngle,feed,plunge,rpm,reach,top:0,safe:6,depth:1,` · I□ V□ F□ R□

## [tests/auto/postprocessors/nc-units.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-units.test.mjs)

- [ ] **OPR-D14BC22320F0** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-units.test.mjs#L16) · `parallel` — CAM-parallel · testes · `const modelSize=[60,60,25],p={operation:'parallel',tool:'flat',diameter:6.35,flute:20,resolution:.5,` · I□ V□ F□ R□

## [tests/auto/postprocessors/post-processors.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-processors.test.mjs)

- [ ] **OPR-5CA7B1F6C625** · F5 · P0 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-processors.test.mjs#L75) · `parallel` — CAM-parallel · testes · `const params={...p,operation:'parallel',safe:40,originAxis:axis},origin=resolveOrigin([60,60,30],params),paths=[],pathArcs=[];` · I□ V□ F□ R□

## [tests/auto/postprocessors/post-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-project.test.mjs)

- [ ] **OPR-1FF9D54ED23E** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-project.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const model={size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1…` · I□ V□ F□ R□

## [tests/auto/postprocessors/safe-retract.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/safe-retract.test.mjs)

- [ ] **OPR-E21C3EAB4248** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/safe-retract.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,` · I□ V□ F□ R□

## [tests/auto/postprocessors/setup-program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/setup-program.test.mjs)

- [ ] **OPR-475C3518897F** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/setup-program.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:6,depth:5,allowance:0,marginX:0,marginY:0,top:0,dir…` · I□ V□ F□ R□

## [tests/auto/postprocessors/tool-files.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/tool-files.test.mjs)

- [ ] **OPR-7FA9A0866D98** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/tool-files.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:6,flute:30,feed:1450,plunge:456,rpm:14900,safe:id+4,depth:3,top:0,` · I□ V□ F□ R□

## [tests/auto/projects/configuration-cad-update.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-cad-update.test.mjs)

- [ ] **OPR-F7F20630814E** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-cad-update.test.mjs#L69) · `parallel` — CAM-parallel · testes · `state.operations.push({id:2,name:'Finish',toolNumber:3,parameters:{operation:'parallel',tool:'ball',` · I□ V□ F□ R□
- [ ] **OPR-8AA27DC39CB3** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-cad-update.test.mjs#L71) · `parallel` — CAM-parallel · testes · `{id:3,name:'Review',toolNumber:3,needsAreaReview:true,parameters:{operation:'parallel',tool:'ball',areaMode:'stock'}});` · I□ V□ F□ R□
- [ ] **OPR-4618C8277662** · F5 · P0 · L[105](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-cad-update.test.mjs#L105) · `parallel` — CAM-parallel · testes · `state.operations[0].parameters={operation:'parallel',tool:'ball',areaMode:'faces',areaFaces:[0],assemblyIds:['i1','i2'],feed:700};` · I□ V□ F□ R□

## [tests/auto/projects/configuration-import.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-import.test.mjs)

- [ ] **OPR-5408B1113442** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-import.test.mjs#L13) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel',parallelAngle:90},name:'Rascunho',toolNumber:2,pending:true,editingId:1},` · I□ V□ F□ R□
- [ ] **OPR-86C4B665712E** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-import.test.mjs#L14) · `parallel` — CAM-parallel · testes · `operations:[{id:1,name:'Acabamento',toolNumber:2,parameters:{operation:'parallel',tool:'ball',diameter:4,feed:965},` · I□ V□ F□ R□

## [tests/auto/projects/configuration-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-links.test.mjs)

- [ ] **OPR-29F2619B4EDB** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-links.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',feed:1120};` · I□ V□ F□ R□

## [tests/auto/projects/configuration-offsets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-offsets.test.mjs)

- [ ] **OPR-5EE162266BD3** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-offsets.test.mjs#L17) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel'},toolNumber:2},` · I□ V□ F□ R□
- [ ] **OPR-824E81DE57BB** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-offsets.test.mjs#L18) · `parallel` — CAM-parallel · testes · `operations:[{id:1,name:'Finish',toolNumber:2,parameters:{operation:'parallel',tool:'ball',diameter:4,feed:900}}],tools:[]};` · I□ V□ F□ R□

## [tests/auto/projects/configuration-package.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-package.test.mjs)

- [ ] **OPR-B7BE27AE828A** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-package.test.mjs#L16) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel'},toolNumber:2,pending:false},` · I□ V□ F□ R□
- [ ] **OPR-EC15F89500BF** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-package.test.mjs#L17) · `parallel` — CAM-parallel · testes · `operations:[{id:1,name:'Acabamento',parameters:{operation:'parallel',tool:'ball',diameter:4,feed:1100},toolNumber:2}],tools:[]};` · I□ V□ F□ R□

## [tests/auto/projects/configuration-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-session.test.mjs)

- [ ] **OPR-F1076663A581** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-session.test.mjs#L14) · `parallel` — CAM-parallel · testes · `draft:{toolNumber:2,parameters:{operation:'parallel'},pending:true,editingDirty:true,editingId:1,name:'Pendente'},` · I□ V□ F□ R□
- [ ] **OPR-5B7438161A66** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-session.test.mjs#L15) · `parallel` — CAM-parallel · testes · `operations:[{id:1,name:'Acabamento',toolNumber:2,parameters:{operation:'parallel',feed:1200}}],tools:[]` · I□ V□ F□ R□

## [tests/auto/projects/configuration-stock.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-stock.test.mjs)

- [ ] **OPR-4769CA3E5351** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-stock.test.mjs#L23) · `parallel` — CAM-parallel · testes · `const p={...block,operation:'parallel',areaMode:'stock',tool:'flat',diameter:3,flute:8,reach:20,feed:1000,plunge:300,safe:5,rpm:15000,step:1,resolution:.2,directio…` · I□ V□ F□ R□

## [tests/auto/projects/face-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/face-project.test.mjs)

- [ ] **OPR-5901F6E7EFD1** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/face-project.test.mjs#L7) · `parallel` — CAM-parallel · testes · `const state={name:'Faceamento portátil',modelName:'Peça de teste',originalModel:model,rotation:[0,0,0],setup:{top:3,marginX:1,marginY:1},draft:{name:'Faceamento at…` · I□ V□ F□ R□
- [ ] **OPR-A58ADDD938DF** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/face-project.test.mjs#L65) · `parallel` — CAM-parallel · testes · `const noFace=oldFile();noFace.draft.parameters.operation='parallel';noFace.operations=noFace.operations.filter(item=›item.parameters.operation!=='face');` · I□ V□ F□ R□

## [tests/auto/projects/finishing-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs)

- [ ] **OPR-46937EE0BA5F** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L16) · `parallel` — CAM-parallel · testes · `const model=plate(),ops=['parallel','zContour','scallop'];` · I□ V□ F□ R□
- [ ] **OPR-DC1ADDFB6669** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L22) · `parallel` — CAM-parallel · testes · `areaMode:'cavity',areaCavities,...(operation==='parallel'?{parallelAngle:35}:{zPrecleared:true}),...patch};` · I□ V□ F□ R□
- [ ] **OPR-2CBCA9BE0D9F** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L60) · `parallel` — CAM-parallel · testes · `...(operation==='parallel'?{parallelAngle:0}:operation==='scallop'?{scallopHeight:.06,zSlopeMax:45}:{})});` · I□ V□ F□ R□
- [ ] **OPR-355D3E3E8F98** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L61) · `parallel` — CAM-parallel · testes · `if(operation==='parallel')p.leads.precleared=true;` · I□ V□ F□ R□
- [ ] **OPR-5511AA6A3349** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L79) · `parallel` — CAM-parallel · testes · `const p=parameters('parallel',{marginX:2,marginY:3,top:1,bottomMargin:.25});` · I□ V□ F□ R□
- [ ] **OPR-740FD4740643** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L88) · `parallel` — CAM-parallel · testes · `for(const params of [edit,{...edit,leads:normalizeLeads({...shape,precleared:true},'parallel')}]){` · I□ V□ F□ R□
- [ ] **OPR-659CC2BEF35D** · F5 · P0 · L[181](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L181) · `parallel` — CAM-parallel · testes · `parameters('parallel',{scallopRefine:true}),parameters('zContour',{scallopRefine:true}))){` · I□ V□ F□ R□
- [ ] **OPR-C84006F8A6A1** · F5 · P0 · L[207](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L207) · `parallel` — CAM-parallel · testes · `for(const [operation,tool] of [['zContour','ball'],['scallop','ball'],['parallel','barrel'],['parallel','form']]){` · I□ V□ F□ R□
- [ ] **OPR-9BFA6EFFAB2B** · F5 · P0 · L[242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L242) · `parallel` — CAM-parallel · testes · `const legacy=project(parameters('parallel')),mixed=structuredClone(legacy);` · I□ V□ F□ R□
- [ ] **OPR-355D3E3E8F98-2** · F5 · P0 · L[278](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L278) · `parallel` — CAM-parallel · testes · `if(operation==='parallel')p.leads.precleared=true;` · I□ V□ F□ R□
- [ ] **OPR-F1D9B2AE25C2** · F5 · P0 · L[290](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L290) · `parallel` — CAM-parallel · testes · `if(operation!=='parallel')assert.equal(changed.zPrecleared,false);` · I□ V□ F□ R□
- [ ] **OPR-10C59D914198** · F5 · P0 · L[298](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L298) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','zContour']){` · I□ V□ F□ R□
- [ ] **OPR-249666DAF1C5** · F5 · P0 · L[309](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L309) · `parallel` — CAM-parallel · testes · `if(operation==='parallel')assert.throws(()=›validateOperationParameters({...p,tool:'drill'},model.triangles.length),` · I□ V□ F□ R□
- [ ] **OPR-AC86E969F42C** · F5 · P0 · L[348](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L348) · `parallel` — CAM-parallel · testes · `if(operation!=='parallel'){` · I□ V□ F□ R□

## [tests/auto/projects/operation-drafts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/operation-drafts.test.mjs)

- [ ] **OPR-FC844F58BC7C** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/operation-drafts.test.mjs#L10) · `parallel` — CAM-parallel · testes · `shelf.restore(['zContour','scallop','parallel'].map(operation=›({parameters:{operation,zPrecleared:true,leads:{precleared:true}}})));` · I□ V□ F□ R□
- [ ] **OPR-9FD4A4A17CEF** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/operation-drafts.test.mjs#L18) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',diameter:4,feed:900,areaMode:'faces',areaFaces:[1,2]};` · I□ V□ F□ R□

## [tests/auto/projects/parallel-angle-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/parallel-angle-project.test.mjs)

- [ ] **OPR-E3267E3B4396** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/parallel-angle-project.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const state={name:'Passadas oblíquas',modelName:'Exemplo.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:{operation:'parallel',parallelAngle:n…` · I□ V□ F□ R□
- [ ] **OPR-7F8BB911BAA4** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/parallel-angle-project.test.mjs#L11) · `parallel` — CAM-parallel · testes · `const legacy=structuredClone(state);legacy.draft.parameters={operation:'parallel',direction};legacy.operations[0].parameters={operation:'parallel',direction};` · I□ V□ F□ R□

## [tests/auto/projects/plugin-recovery.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/plugin-recovery.test.mjs)

- [ ] **OPR-1BBC9D963D18** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/plugin-recovery.test.mjs#L47) · `parallel` — CAM-parallel · testes · `draft:{parameters:model.dxf?{operation:'profile2d',areaMode:'dxf-profile',dxfProfileIds:[]}:{operation:'parallel'},name:'',editingId:null,toolNumber:1},operations:…` · I□ V□ F□ R□
- [ ] **OPR-805D9B286135** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/plugin-recovery.test.mjs#L72) · `parallel` — CAM-parallel · testes · `current.operations=[{id:1,name:'Finish',toolNumber:1,parameters:{operation:'parallel',tool:'ball',diameter:4}}];` · I□ V□ F□ R□

## [tests/auto/projects/project-access.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-access.test.mjs)

- [ ] **OPR-10422D95B283** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-access.test.mjs#L13) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel'},toolNumber:2},operations:[],tools:[]};` · I□ V□ F□ R□

## [tests/auto/projects/project-configurations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-configurations.test.mjs)

- [ ] **OPR-D9A0B2AB58F1** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-configurations.test.mjs#L11) · `parallel` — CAM-parallel · testes · `draft:{parameters:{operation:'parallel',parallelAngle:null},name:'Rascunho',toolNumber:2,pending:true,editingId:1},` · I□ V□ F□ R□
- [ ] **OPR-59EB63EB3FC3** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-configurations.test.mjs#L12) · `parallel` — CAM-parallel · testes · `operations:[{id:1,name:'Acabamento',toolNumber:2,parameters:{operation:'parallel',tool:'ball',diameter:4,feed:965},` · I□ V□ F□ R□
- [ ] **OPR-EF8AB7F0DA75** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-configurations.test.mjs#L40) · `parallel` — CAM-parallel · testes · `const empty={...job(),operations:[],draft:{toolNumber:1,parameters:{operation:'parallel'}}};` · I□ V□ F□ R□

## [tests/auto/projects/project-draft.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-draft.test.mjs)

- [ ] **OPR-F0729D174217** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-draft.test.mjs#L9) · `parallel` — CAM-parallel · testes · `entries:[1,2,3].map(id=›({id,name:'Secret '+id,toolNumber:id,parameters:{operation:'parallel',areaFaces:[id]},result:path()}))};` · I□ V□ F□ R□

## [tests/auto/projects/project-regions.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-regions.test.mjs)

- [ ] **OPR-D9E3DDA4050B** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-regions.test.mjs#L23) · `parallel` — CAM-parallel · testes · `const faceModel=demoFaces(),indices=[0,1,2,3,8,9],faceParameters={operation:'parallel',areaMode:'faces',areaFaces:indices,feed:900};` · I□ V□ F□ R□
- [ ] **OPR-00ACF3CC29AE** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-regions.test.mjs#L51) · `parallel` — CAM-parallel · testes · `const curveModel={size:[14,4,4],triangles:curveTriangles},curveIndices=curveTriangles.map((_,i)=›i),curveParameters={operation:'parallel',areaMode:'faces',areaFace…` · I□ V□ F□ R□

## [tests/auto/projects/project-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-session.test.mjs)

- [ ] **OPR-C7FFB35EAACB** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-session.test.mjs#L42) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,step:1,resolution:1,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowan…` · I□ V□ F□ R□
- [ ] **OPR-4AA9D451DB10** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-session.test.mjs#L54) · `parallel` — CAM-parallel · testes · `operation:'parallel',yaw:-.65,pitch:.8,roll:0,zoom:1,panX:0,panY:0,sim:null,simPlaying:false,simTarget:0,simFrame:0,simActive:false,` · I□ V□ F□ R□
- [ ] **OPR-F58033317B7E** · F5 · P0 · L[145](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-session.test.mjs#L145) · `parallel` — CAM-parallel · testes · `const partial={...restored,operations:legacyOperations,setup:{},draft:{...restored.draft,parameters:{operation:'parallel',diameter:6},editingId:null,editingDirty:f…` · I□ V□ F□ R□

## [tests/auto/projects/project-tabs-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-tabs-session.test.mjs)

- [ ] **OPR-39FDDFCA55A9** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project-tabs-session.test.mjs#L31) · `parallel` — CAM-parallel · testes · `roughing2dDraft:{},roughing3dDraft:{},originalModel:models.demo,model:models.demo,operation:'parallel',sim:null,simTarget:0,simPlaying:false,simFrame:0,simLast:0,s…` · I□ V□ F□ R□

## [tests/auto/projects/project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs)

- [ ] **OPR-90C8EDBE7C81** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,step:1,resolution:.5,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowa…` · I□ V□ F□ R□
- [ ] **OPR-51D5E5D55695** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L176) · `parallel` — CAM-parallel · testes · `for(const version of [1,PROJECT_VERSION])for(const operation of ['parallel','rough','face','contours2d','adaptive3d']){` · I□ V□ F□ R□
- [ ] **OPR-6CEF26A6BB9F** · F5 · P0 · L[302](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/project.test.mjs#L302) · `parallel` — CAM-parallel · testes · `assert.throws(()=›serializeProject(adaptiveProject({...cadParameters,operation:'parallel'},{source})),/Fundo CAD/);` · I□ V□ F□ R□

## [tests/auto/projects/rest-machining-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs)

- [ ] **OPR-7AEA8C918829** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/rest-machining-project.test.mjs#L19) · `parallel` — CAM-parallel · testes · `for(const operation of ['face','rough','parallel','contours2d','profile2d']){` · I□ V□ F□ R□

## [tests/auto/projects/roughing-3d-order.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs)

- [ ] **OPR-CC64634D780A** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/roughing-3d-order.test.mjs#L58) · `parallel` — CAM-parallel · testes · `for(const operation of ['adaptive2d','parallel','profile2d','face','rough']){` · I□ V□ F□ R□

## [tests/auto/projects/smoothing-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs)

- [ ] **OPR-22879A6E4132** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/smoothing-project.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const state={name:'Suavização opcional',modelName:'Exemplo.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:{operation:'parallel',smoothPath:tr…` · I□ V□ F□ R□

## [tests/auto/projects/startup-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/startup-project.test.mjs)

- [ ] **OPR-CB3EF278B991** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/startup-project.test.mjs#L34) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',libraryToolId:'',pathControl:'continuous',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,taperAngle:4.18,step:.5,resolution:.5,…` · I□ V□ F□ R□
- [ ] **OPR-8B2ACD953CDE** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/startup-project.test.mjs#L64) · `parallel` — CAM-parallel · testes · `entries:[],operation:'parallel',editingId:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,selectedOperationId:null,nextOperationId:1,result:n…` · I□ V□ F□ R□

## [tests/auto/projects/stl-configuration-budget.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/stl-configuration-budget.test.mjs)

- [ ] **OPR-96073B2685ED** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/stl-configuration-budget.test.mjs#L13) · `parallel` — CAM-parallel · testes · `setup:{marginX:1},draft:{parameters:{operation:'parallel'},toolNumber:1},operations:[],tools:[]};` · I□ V□ F□ R□
- [ ] **OPR-E1DE1E5487B4** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/stl-configuration-budget.test.mjs#L71) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',assemblyIds:['i1'],areaMode:'faces',areaFaces:[11]};` · I□ V□ F□ R□
- [ ] **OPR-E06CD4B49336** · F5 · P0 · L[90](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/stl-configuration-budget.test.mjs#L90) · `parallel` — CAM-parallel · testes · `const draftRegion={parameters:{operation:'parallel',feed:450},needsAreaReview:false};` · I□ V□ F□ R□
- [ ] **OPR-7AC593B23221** · F5 · P0 · L[131](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/stl-configuration-budget.test.mjs#L131) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',areaMode:'faces',areaFaces};` · I□ V□ F□ R□

## [tests/auto/rotary/indexed-below-axis.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/indexed-below-axis.test.mjs)

- [ ] **OPR-752143382DCB** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/indexed-below-axis.test.mjs#L32) · `parallel` — CAM-parallel · testes · `const p=geo.parameters({operation:'parallel',rotaryAngle:angle,step:1,depth:3,resolution:.2,allowance:0,direction:'x',` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-ab-equivalence.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-equivalence.test.mjs)

- [ ] **OPR-B637AD3974FB** · F5 · P0 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-equivalence.test.mjs#L154) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',diameter:4,flute:15,reach:18,shankDiameter:4,feed:880,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-ab-output.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs)

- [ ] **OPR-DF025E3AEE78** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs#L34) · `parallel` — CAM-parallel · testes · `const p={tool:'ball',diameter:2,operation:'parallel',flute:10,reach:14,shankDiameter:2,` · I□ V□ F□ R□
- [ ] **OPR-D402E8272478** · F5 · P0 · L[134](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs#L134) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',rpm:9000,feed:600,plunge:150,safe:5,top:0,diameter:4,step:1,rotaryAngle:90};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-avoidance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-avoidance.test.mjs)

- [ ] **OPR-116A52B46B80** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-avoidance.test.mjs#L66) · `parallel` — CAM-parallel · testes · `const radial={p:{...base,tool:'ball',operation:'parallel',rotaryFinish:{...stock,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-bands.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-bands.test.mjs)

- [ ] **OPR-11D83035A48C** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-bands.test.mjs#L26) · `parallel` — CAM-parallel · testes · `return {operation:'parallel',tool,diameter:6,flute:58,reach:64,shankDiameter:6,feed:800,plunge:160,rpm:12000,safe:7,top:0,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-collisions.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs)

- [ ] **OPR-CE7E2E6EBEF7** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs#L19) · `parallel` — CAM-parallel · testes · `operation:'parallel',feed:600,plunge:100,rpm:8000,resolution:1,marginX:0,marginY:0,top:0};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-demo.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-demo.test.mjs)

- [ ] **OPR-843AEA24D22C** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-demo.test.mjs#L70) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:roughing?'flat':'ball',diameter:4,flute:roughing?15:12,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-finish-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-plan.test.mjs)

- [ ] **OPR-6E55ABB9FC60** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-plan.test.mjs#L18) · `parallel` — CAM-parallel · testes · `const parameter={tool:'ball',diameter:2,operation:'parallel',flute:10,reach:14,shankDiameter:2,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-finish-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-project.test.mjs)

- [ ] **OPR-A6AAAF9BCB76** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-project.test.mjs#L29) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',areaMode:'stock',tool:'ball',diameter:2,flute:12,reach:16,shankDiameter:2,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-finish-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-simulation.test.mjs)

- [ ] **OPR-B87177DF9845** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-simulation.test.mjs#L21) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',diameter:2*r,flute:8,rotaryFinish:{mode,strategy,diameter:10,length:16,reverse}};` · I□ V□ F□ R□
- [ ] **OPR-C61FBC96DB3F** · F5 · P0 · L[159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-simulation.test.mjs#L159) · `parallel` — CAM-parallel · testes · `const p={tool:'ball',diameter:2*r,operation:'parallel',flute:6,reach:14,shankDiameter:2*r,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-geometry.test.mjs)

- [ ] **OPR-1BECFFBD3580** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-geometry.test.mjs#L54) · `parallel` — CAM-parallel · testes · `const params=geo.parameters({operation:'parallel',rotaryAngle:angle,safe:1});` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-indexed-limits.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs)

- [ ] **OPR-F389CE3055BA** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs#L25) · `parallel` — CAM-parallel · testes · `for(const operation of ['face','contours2d','adaptive2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']){` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-machine.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-machine.test.mjs)

- [ ] **OPR-12B1005E3F7D** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-machine.test.mjs#L47) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-nc.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-nc.test.mjs)

- [ ] **OPR-94B37D6EB1D8** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-nc.test.mjs#L98) · `parallel` — CAM-parallel · testes · `const genuine=build([operation(0),operation(90,box,{operation:'parallel',tool:'ball',diameter:4,step:1,areaMode:'silhouette'},2)]);` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-project.test.mjs)

- [ ] **OPR-A50DD6522306** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-project.test.mjs#L9) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',diameter:4,flute:18,step:.75,resolution:.5,feed:800,plunge:150,rpm:12000,safe:12,depth:1,allowance:0,marginX:0,marginY:0,…` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-region-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-region-plan.test.mjs)

- [ ] **OPR-2BF49AD31A55** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-region-plan.test.mjs#L23) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:rough?'flat':'ball',diameter:2,flute:14,reach:18,shankDiameter:2,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-regions.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-regions.test.mjs)

- [ ] **OPR-701F9FDEDE1E** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-regions.test.mjs#L24) · `parallel` — CAM-parallel · testes · `return {tool:'ball',diameter:2.5,flute:12,operation:'parallel',rotaryFinish:{...setup,...options},...overrides};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-rest.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rest.test.mjs)

- [ ] **OPR-E0E793AA73FC** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rest.test.mjs#L11) · `parallel` — CAM-parallel · testes · `return {paths,stats,p:{operation:'parallel',tool,diameter,flute:14,rotaryFinish}};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-rough-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough-plan.test.mjs)

- [ ] **OPR-80410CFAB4CE** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough-plan.test.mjs#L36) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:roughing?'flat':'ball',diameter,flute:6,reach:10,shankDiameter:diameter,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-rough-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough-simulation.test.mjs)

- [ ] **OPR-D87016764357** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough-simulation.test.mjs#L14) · `parallel` — CAM-parallel · testes · `return {result:{p:{operation:'parallel',tool,diameter,flute:7,rotaryFinish},paths}};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-rough.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough.test.mjs)

- [ ] **OPR-86CF0A6F7E68** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough.test.mjs#L9) · `parallel` — CAM-parallel · testes · `const params=(tool,options={},cutter={})=›({operation:'parallel',tool,diameter:2,flute:10,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-stock-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs)

- [ ] **OPR-D15D84132303** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs#L24) · `parallel` — CAM-parallel · testes · `const p={tool,diameter:2,drillAngle:118,flute:4,reach:7,shankDiameter:2,operation:tool==='drill'?'drill':'parallel',top:0,resolution:.3,safe:6,step:.5,feed:600,plu…` · I□ V□ F□ R□
- [ ] **OPR-1E7E197F4CF1** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs#L53) · `parallel` — CAM-parallel · testes · `const parameters=geo.parameters({operation,rotaryAngle:angle,areaMode:operation==='contours2d'?'silhouette':'stock',tool:operation==='parallel'?'ball':'flat',diame…` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-surface.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-surface.test.mjs)

- [ ] **OPR-593B8FDFD1C1** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-surface.test.mjs#L22) · `parallel` — CAM-parallel · testes · `return {operation:'parallel',tool:'ball',diameter:3,flute:12,rotaryFinish:{...setup,...fields},...tool};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-taper-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-plan.test.mjs)

- [ ] **OPR-7B1C5881D2C2** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-plan.test.mjs#L25) · `parallel` — CAM-parallel · testes · `operation:'parallel',areaMode:'stock',top:0,safe:5,direction:'x',step:.4,resolution:.2,depth:1,allowance:0};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-taper-rest.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-rest.test.mjs)

- [ ] **OPR-91F0B7C0D162** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-rest.test.mjs#L13) · `parallel` — CAM-parallel · testes · `return {paths:[line],stats:{},p:{operation:'parallel',...tool,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-taper-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-simulation.test.mjs)

- [ ] **OPR-E2CF4B39737B** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-simulation.test.mjs#L28) · `parallel` — CAM-parallel · testes · `const config={...setup,reverse},p={...tool,operation:'parallel',rotaryFinish:{mode,strategy}};` · I□ V□ F□ R□
- [ ] **OPR-552B9A03B33B** · F5 · P0 · L[143](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-simulation.test.mjs#L143) · `parallel` — CAM-parallel · testes · `const p={...T3,operation:'parallel',shankDiameter:6,top:6,safe:11,rotaryFinish:f};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-taper-surface.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-surface.test.mjs)

- [ ] **OPR-DEB16B804D61** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-surface.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const run=(config={},params={})=›rotarySurfacePaths(part,{...tool,operation:'parallel',rotaryFinish:{...settings,...config},...params});` · I□ V□ F□ R□
- [ ] **OPR-1CFC168481D3** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-taper-surface.test.mjs#L69) · `parallel` — CAM-parallel · testes · `const out=rotarySurfacePaths(relief,{...tool,operation:'parallel',rotaryFinish:f});` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-trace-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-plan.test.mjs)

- [ ] **OPR-09C1D6B8E943** · F5 · P0 · L[172](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-plan.test.mjs#L172) · `parallel` — CAM-parallel · testes · `assert.throws(()=›build([entry([[0,0],[0,2]],{},{operation:'parallel'})]),/setup/);` · I□ V□ F□ R□

## [tests/auto/rotary/unit-equivalence.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/unit-equivalence.test.mjs)

- [ ] **OPR-1FB18A1EC726** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/unit-equivalence.test.mjs#L49) · `parallel` — CAM-parallel · testes · `project.operations=[operation(1,'Spiral',{operation:'parallel',areaMode:'stock',tool:'ball',diameter:2,flute:12,` · I□ V□ F□ R□

## [tests/auto/safety/collision-inspection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/collision-inspection.test.mjs)

- [ ] **OPR-8680FC934A21** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/collision-inspection.test.mjs#L110) · `parallel` — CAM-parallel · testes · `const program={p:{operation:'parallel',tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4,safe:20,rotaryAngle:90},` · I□ V□ F□ R□

## [tests/auto/safety/fixture-paths.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs)

- [ ] **OPR-873CEA7808C4** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs#L20) · `parallel` — CAM-parallel · testes · `function manual(paths,parameters={},metadata={}){const tool={...p,operation:'parallel',...parameters};return {paths,p:tool,origin:resolveOrigin(model.size,tool),mo…` · I□ V□ F□ R□
- [ ] **OPR-6678816410CD** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs#L35) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','contours2d']){` · I□ V□ F□ R□
- [ ] **OPR-93741F5CB32E** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixture-paths.test.mjs#L39) · `parallel` — CAM-parallel · testes · `const far=validateFixtures([{...fixtures[0],x:100}]),farBase=generate(plane,{...p,operation:'parallel',meshMode:'adaptive',meshTolerance:.05,areaMode:'stock'}),far…` · I□ V□ F□ R□

## [tests/auto/safety/fixtures-mcp.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-mcp.test.mjs)

- [ ] **OPR-BF6C97CE2166** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-mcp.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const p={...setup,operation:'parallel',tool:'flat',diameter:4,flute:10,reach:20,shankDiameter:4,holderDiameter:20,holderLength:20,flutes:2,step:1,resolution:1,feed…` · I□ V□ F□ R□

## [tests/auto/safety/fixtures-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-project.test.mjs)

- [ ] **OPR-C6EFE13175BA** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-project.test.mjs#L6) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};` · I□ V□ F□ R□

## [tests/auto/safety/fixtures-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-session.test.mjs)

- [ ] **OPR-95B26870BEA1** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures-session.test.mjs#L40) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:5,depth:2,allowa…` · I□ V□ F□ R□

## [tests/auto/safety/fixtures.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures.test.mjs)

- [ ] **OPR-B678C0476DF3** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/fixtures.test.mjs#L7) · `parallel` — CAM-parallel · testes · `const flat={operation:'parallel',tool:'flat',diameter:2,flute:5,reach:15,shankDiameter:2,holderDiameter:10,holderLength:10,feed:1200,plunge:300,rpm:15000,safe:30,d…` · I□ V□ F□ R□

## [tests/auto/safety/machine-holder.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/machine-holder.test.mjs)

- [ ] **OPR-E914796A3ED9** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/machine-holder.test.mjs#L34) · `parallel` — CAM-parallel · testes · `const state={name:'Holder machine',modelName:'Synthetic.stl',originalModel:{size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},rotation:[0,0,0],setup:{top:0,marginX:0,…` · I□ V□ F□ R□

## [tests/auto/safety/parallel-fixture-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/parallel-fixture-links.test.mjs)

- [ ] **OPR-C6A4C6FACFB8** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/parallel-fixture-links.test.mjs#L8) · `parallel` — CAM-parallel · testes · `const base={operation:'parallel',tool:'ball',diameter:2,flute:10,reach:25,shankDiameter:2,holderDiameter:10,holderLength:10,step:.5,resolution:.5,feed:1800,plunge:…` · I□ V□ F□ R□

## [tests/auto/safety/reach-analysis.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/reach-analysis.test.mjs)

- [ ] **OPR-6367CD83BCC2** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/reach-analysis.test.mjs#L13) · `parallel` — CAM-parallel · testes · `const oracle=createSurfaceOracle({...model,size:[...model.size.slice(0,2),1000]},{...tool,allowance:-.004,operation:'parallel'});let checked=0;` · I□ V□ F□ R□

## [tests/auto/safety/simulation-safety.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/simulation-safety.test.mjs)

- [ ] **OPR-6B990965C01F** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/simulation-safety.test.mjs#L18) · `parallel` — CAM-parallel · testes · `const p={tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4,step:1,safe:5,operation:'parallel',resolution:.5,` · I□ V□ F□ R□

## [tests/auto/safety/tapered-wall-safety.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/tapered-wall-safety.test.mjs)

- [ ] **OPR-67ED5A4041C7** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/tapered-wall-safety.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const tool={tool:'tapered-ball',diameter:1,flute:20,reach:40,taperAngle:4.18,allowance:0,operation:'parallel'};` · I□ V□ F□ R□

## [tests/auto/safety/tool-reach-fields.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/tool-reach-fields.test.mjs)

- [ ] **OPR-7FA16690A7B1** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/tool-reach-fields.test.mjs#L29) · `parallel` — CAM-parallel · testes · `const parameters={operation:'parallel',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,step:1,resolution:1,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowan…` · I□ V□ F□ R□

## [tests/auto/simulation/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/barrel.test.mjs)

- [ ] **OPR-033CE3C6BEF0** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/barrel.test.mjs#L14) · `parallel` — CAM-parallel · testes · `operation:'parallel',direction:'x',feed:600,plunge:120,step:.4,resolution:.2,rpm:9000};` · I□ V□ F□ R□

## [tests/auto/simulation/elongated-stock.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/elongated-stock.test.mjs)

- [ ] **OPR-5D3A8E7B7D13** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/elongated-stock.test.mjs#L74) · `parallel` — CAM-parallel · testes · `const flat={...part.p,operation:'parallel',tool:'flat',diameter:8,step:1};` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets-operation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs)

- [ ] **OPR-41B84134B1BB** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L20) · `parallel` — CAM-parallel · testes · `const base={parallelAngle:0,profilePassMode:'multiple',profileWidth:0,profileRampAngle:2,profileTabs:false,profileTabShape:'rectangular',profileTabWidth:4,profileT…` · I□ V□ F□ R□
- [ ] **OPR-2739272B7319** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L22) · `parallel` — CAM-parallel · testes · `function harness(operation='parallel',{editing=true}={}){` · I□ V□ F□ R□
- [ ] **OPR-84AEE86D124D** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L48) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-84AEE86D124D-2** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L61) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-84AEE86D124D-3** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L80) · `parallel` — CAM-parallel · testes · `for(const operation of ['parallel','rough','adaptive3d','contours2d','face']){` · I□ V□ F□ R□
- [ ] **OPR-6270ED98BFB4** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L96) · `parallel` — CAM-parallel · testes · `const h=harness('parallel',{editing:false}),c=h.c,entries=plain(c.entries);c.applyMaterialPreset({feed:1800,rpm:15000,plunge:300,step:.1});` · I□ V□ F□ R□
- [ ] **OPR-DE4D069DC67B** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L103) · `parallel` — CAM-parallel · testes · `const tool=defaultLibraryTools()[0],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-ui.test.mjs)

- [ ] **OPR-D5C17BE78976** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-ui.test.mjs#L10) · `parallel` — CAM-parallel · testes · `const current={operation:'parallel',tool:'tapered-ball',diameter:1,flute:20,flutes:2,reach:40,taperAngle:4.18,feed:1800,plunge:300,rpm:18000,step:.1,depth:2,safe:1…` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs)

- [ ] **OPR-A120CE957251** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const materials=['softwood','plywood','hardwood','aluminum'],operations=['face','rough','adaptive3d','contours2d','profile2d','parallel'];` · I□ V□ F□ R□
- [ ] **OPR-466651AABD96** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L32) · `parallel` — CAM-parallel · testes · `const finish=mapped(result,{...p,operation:'parallel'});close(finish.changes.step,.25,'tip diameter sets 25% lateral step');assert.ok(!Object.hasOwn(finish.changes…` · I□ V□ F□ R□
- [ ] **OPR-7AA172E6A050** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L52) · `parallel` — CAM-parallel · testes · `const valid=!(tool==='tapered-ball'&&material==='aluminum')&&(tool==='flat'¦¦['rough','parallel'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-4E92655585AF** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L63) · `parallel` — CAM-parallel · testes · `for(const operation of ['face','contours2d','parallel']){const result=mapped(settings,{...base,operation});for(const key of ['depth','adaptiveFineStep','adaptiveLo…` · I□ V□ F□ R□
- [ ] **OPR-9122BE0B4476** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L94) · `parallel` — CAM-parallel · testes · `assert.equal(mapped(manual,{...base,operation:'parallel',tool:'tapered-ball',diameter:1,flute:20,taperAngle:12}).changes.step,.25);` · I□ V□ F□ R□
- [ ] **OPR-40736C0C2057** · F5 · P0 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L130) · `parallel` — CAM-parallel · testes · `const proposal=getMaterialPreset('graphite',{...p,operation}),valid=!!operation&&(tool==='flat'¦¦['rough','parallel'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-8B8EB9B64E08** · F5 · P0 · L[133](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L133) · `parallel` — CAM-parallel · testes · `mappingBlocked({...result,needsReview:true,reviewReason:'A ferramenta mudou.'},{...p,operation:'parallel'});` · I□ V□ F□ R□
- [ ] **OPR-F8FC667F267F** · F5 · P0 · L[135](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L135) · `parallel` — CAM-parallel · testes · `for(const operation of tool==='flat'?operations:['rough','parallel']){` · I□ V□ F□ R□

## [tests/auto/simulation/simulation-capacity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-capacity.test.mjs)

- [ ] **OPR-C98881EED2BF** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-capacity.test.mjs#L5) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'flat',diameter:2,flute:12,feed:780,plunge:140,rpm:12000,safe:5,resolution:.25,marginX:0,marginY:0,top:0,depth:1,allowance:0,ori…` · I□ V□ F□ R□

## [tests/auto/simulation/simulation-quality.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-quality.test.mjs)

- [ ] **OPR-37AD0205B50C** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-quality.test.mjs#L6) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',tool:'ball',diameter:2,step:1,resolution:2,feed:1000,plunge:333,rpm:12000,safe:5,depth:1,flute:4,allowance:0,marginX:0,marginY:0,top:…` · I□ V□ F□ R□

## [tests/auto/simulation/simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation.test.mjs)

- [ ] **OPR-DBEC4253588C** · F5 · P0 · L[4](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation.test.mjs#L4) · `parallel` — CAM-parallel · testes · `const p={operation:'parallel',diameter:4,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:1,top:1,tool:'ball',direct…` · I□ V□ F□ R□

## [tests/auto/simulation/stock-frames.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/stock-frames.test.mjs)

- [ ] **OPR-44A6EE19E376** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/stock-frames.test.mjs#L12) · `parallel` — CAM-parallel · testes · `const p={tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4,step:1,safe:5,operation:'parallel',resolution:.5,` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-FFE581D2D8DF** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L58) · `parallel` — CAM-parallel · testes · `for(const op of ['parallel','zContour'])assert.ok(isMillCompatible(tool,op));` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-A87BACC3EE95** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `parallel` — CAM-parallel · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□

## [tests/auto/tools/operation-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs)

- [ ] **OPR-6C682866454E** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L14) · `parallel` — CAM-parallel · testes · `assert.equal(resolvePresetTool(linked('parallel'),tools)?.id,flat.id);` · I□ V□ F□ R□
- [ ] **OPR-91BAB84856EC** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L16) · `parallel` — CAM-parallel · testes · `assert.equal(resolvePresetTool({...flat,operation:'parallel',libraryToolId:'removed'},tools),null);` · I□ V□ F□ R□
- [ ] **OPR-C835CAFA9EAF** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L19) · `parallel` — CAM-parallel · testes · `const cutter={...flat,operation:'parallel',libraryToolId:undefined};` · I□ V□ F□ R□
- [ ] **OPR-EE8D4A6ABE56** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L25) · `parallel` — CAM-parallel · testes · `const missing={...drill,operation:'parallel',libraryToolId:'removed'};` · I□ V□ F□ R□
- [ ] **OPR-979EB2EC35D3** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L29) · `parallel` — CAM-parallel · testes · `const materials=getOperationPresetMaterials({...flat,operation:'parallel',libraryToolId:flat.id},storage);` · I□ V□ F□ R□

## [tests/auto/tools/profile-ramp-feed.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/profile-ramp-feed.test.mjs)

- [ ] **OPR-EF1F31D6781D** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/profile-ramp-feed.test.mjs#L80) · `parallel` — CAM-parallel · testes · `for(const patch of [{operation:'parallel'},{profilePassMode:'multiple'}]){` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-8A90C83A5636** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `parallel` — CAM-parallel · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/slot-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs)

- [ ] **OPR-87D0E21F1806** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs#L59) · `parallel` — CAM-parallel · testes · `for(const op of ['trace','profile2d','face','parallel','scallop','drill','vcarve','contours2d']){` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-ABFFC33FC1E5** · F5 · P0 · L[101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L101) · `parallel` — CAM-parallel · testes · `for(const op of ['face','parallel','contours2d']){` · I□ V□ F□ R□
- [ ] **OPR-04D67A601163** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L112) · `parallel` — CAM-parallel · testes · `for(const operation of ['profile2d','contours2d','trace','parallel','rough','adaptive3d'])` · I□ V□ F□ R□

## [tests/auto/tools/tap-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs)

- [ ] **OPR-9FEA1ABA42E7** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L22) · `parallel` — CAM-parallel · testes · `assert.notEqual(defaultToolForOperation([saved],'parallel').tool,'tap');` · I□ V□ F□ R□

## [tests/auto/tools/thread-mill.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs)

- [ ] **OPR-1211A5E60984** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L36) · `parallel` — CAM-parallel · testes · `for(const op of ['bore','profile2d','parallel','trace','face','zContour','drill','scallop'])assert.equal(isMillCompatible(saved,op),false);` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-CC933099A7F1** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L108) · `parallel` — CAM-parallel · testes · `const chosen=defaultToolForOperation(readToolLibrary(storage),'parallel');assert.equal(chosen.id,edited.id);assert.equal(chosen.toolNumber,13);assert.equal(chosen.…` · I□ V□ F□ R□
