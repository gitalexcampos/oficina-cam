# Mapa operacoes · 571 a 855 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-90522547013D** · F5 · P0 · L[1708](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1708) · `photo` — CAM-photo · fonte · `const hasFinish=items.some(e=›e?.parameters?.operation==='photo'&&e.parameters.photo?.finish!==undefined);` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-8DF21776D8F2** · F5 · P0 · L[401](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L401) · `photo` — CAM-photo · fonte · `if(['vcarve','trace','photo'].includes(operation)){` · I□ V□ F□ R□

## [tests/auto/2d/special-mill-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs)

- [ ] **OPR-FE357B9FB178** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs#L80) · `photo` — CAM-photo · testes · `for(const operation of ['adaptive2d','drill','photo','scallop','zContour','vcarve']){` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs)

- [ ] **OPR-951888B3A21B** · F5 · P0 · L[302](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L302) · `photo` — CAM-photo · testes · `const photo={operation:'photo',tool:'vbit',diameter:6,vAngle:60,tipDiameter:0,flute:4,depth:1,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly.test.mjs)

- [ ] **OPR-814B3EA16602** · F5 · P0 · L[129](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly.test.mjs#L129) · `photo` — CAM-photo · testes · `fails(()=›addAssemblyModel(a,{model,source:{format:'photo'}}),'unsupported');` · I□ V□ F□ R□

## [tests/auto/images/photo-finish.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/photo-finish.test.mjs)

- [ ] **OPR-2A269DFB5A65** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/photo-finish.test.mjs#L18) · `photo` — CAM-photo · testes · `const p={tool:'vbit',diameter:6,vAngle:60,tipDiameter:.1,flute:4,flutes:2,operation:'photo',areaMode:'stock',` · I□ V□ F□ R□
- [ ] **OPR-802576A9DD8A** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/photo-finish.test.mjs#L63) · `photo` — CAM-photo · testes · `const item={name:'photo',parameters,toolNumber:8};` · I□ V□ F□ R□

## [tests/auto/images/photo-vcarve.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/photo-vcarve.test.mjs)

- [ ] **OPR-7F17B7A505BD** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/photo-vcarve.test.mjs#L9) · `photo` — CAM-photo · testes · `const base={tool:'vbit',diameter:6,vAngle:60,tipDiameter:0,flute:4,flutes:2,operation:'photo',areaMode:'stock',` · I□ V□ F□ R□

## [tests/auto/kernel/image-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/image-kernel-parity.test.mjs)

- [ ] **OPR-3373BE7E793A** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/image-kernel-parity.test.mjs#L47) · `photo` — CAM-photo · testes · `const params={tool:'vbit',diameter:6,vAngle:60,tipDiameter:.1,flute:4,flutes:2,operation:'photo',areaMode:'stock',` · I□ V□ F□ R□
- [ ] **OPR-C50A4DFA3791** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/image-kernel-parity.test.mjs#L56) · `photo` — CAM-photo · testes · `compare('photo '+i,['image_photo_mask','image_photo_depth','image_photo_paths'],()=›{` · I□ V□ F□ R□
- [ ] **OPR-F37171526A04** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/image-kernel-parity.test.mjs#L63) · `photo` — CAM-photo · testes · `compare('photo NC',['image_photo_paths'],()=›{` · I□ V□ F□ R□

## [tests/auto/manual/manual-localization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs)

- [ ] **OPR-2BFEEB4DA400** · F5 · P0 · L[160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L160) · `photo` — CAM-photo · testes · `for(const id of ['region-picker','workspace','simulation','photo','vcarve','trace','scallop','z-contour','roughing2d','roughing3d','vector','relief','rotary-setup'…` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-geometry.test.mjs)

- [ ] **OPR-CC67AF92A562** · F5 · P0 · L[106](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-geometry.test.mjs#L106) · `photo` — CAM-photo · testes · `for(const p of [{assemblyIds:['i1']},{operation:'trace'},{operation:'vcarve'},{operation:'photo'},` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-25BD258096FB** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `photo` — CAM-photo · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-EA3590975291** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `photo` — CAM-photo · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-73593D0F9236** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L114) · `photo` — CAM-photo · testes · `for(const operation of ['adaptive2d','zContour','scallop','drill','vcarve','photo',null,'unknown'])` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-0F25467033F4** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L176) · `photo` — CAM-photo · testes · `for(const operation of ['photo','trace','vcarve'])assert.deepEqual(defaultToolForOperation(presets,operation),bits[0]);` · I□ V□ F□ R□
- [ ] **OPR-A5648FC4B76E** · F5 · P0 · L[190](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L190) · `photo` — CAM-photo · testes · `assert.equal(defaultToolForOperation(migrated,'photo').id,custom.id);` · I□ V□ F□ R□

## [tests/browser/boot-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/boot-browser.cjs)

- [ ] **OPR-F44EF3097265** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/boot-browser.cjs#L83) · `photo` — CAM-photo · testes · `await by('vector-mode').selectOption('photo');` · I□ V□ F□ R□

## [tests/browser/image-layout-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/image-layout-portable.cjs)

- [ ] **OPR-47A5909BE640** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/image-layout-portable.cjs#L57) · `photo` — CAM-photo · testes · `await by('vector-mode').selectOption('photo');` · I□ V□ F□ R□

## [tests/browser/language-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/language-browser.cjs)

- [ ] **OPR-11C8E5164154** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/language-browser.cjs#L63) · `photo` — CAM-photo · testes · `for(const tab of ['relief','photo','vector']){` · I□ V□ F□ R□

## [tests/browser/manual-screenshots.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs)

- [ ] **OPR-4A1C0AAE4570** · F5 · P0 · L[121](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L121) · `photo` — CAM-photo · testes · `if(['relief','vector','photo'].includes(op)){` · I□ V□ F□ R□
- [ ] **OPR-6EDDD5992767** · F5 · P0 · L[122](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L122) · `photo` — CAM-photo · testes · `const source=op==='relief'?await heightmap():fixturePath(op==='photo'?'retrato.jpg':'preparacao/Logo.png');` · I□ V□ F□ R□
- [ ] **OPR-1837A8DB48AB** · F5 · P0 · L[126](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L126) · `photo` — CAM-photo · testes · `if(op==='photo'){` · I□ V□ F□ R□
- [ ] **OPR-2784F0CFCADC** · F5 · P0 · L[183](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L183) · `photo` — CAM-photo · testes · `for(const lang of langs)for(const op of [...Object.keys(operations),'relief','photo','vector'])await capture(browser,url,output,lang,op);` · I□ V□ F□ R□

## [tests/browser/opencv-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/opencv-portable.cjs)

- [ ] **OPR-572464780582** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/opencv-portable.cjs#L15) · `photo` — CAM-photo · testes · `await open('ribbon-model',photo);await $('vector-tab').click();await $('relief-width').fill(String(width));await $('vector-mode').selectOption('photo');` · I□ V□ F□ R□

## [tests/browser/photo-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/photo-portable.cjs)

- [ ] **OPR-BD1A41D1543E** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/photo-portable.cjs#L42) · `photo` — CAM-photo · testes · `assert.deepEqual(await page.evaluate(()=›[model.triangles.length,projectSource,entries[0].parameters.operation]),[12,null,'photo']);` · I□ V□ F□ R□
- [ ] **OPR-3225B37D7EF5** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/photo-portable.cjs#L47) · `photo` — CAM-photo · testes · `await page.waitForFunction(()=›entries[0]?.parameters?.operation==='photo'&&!projectIOBusy);` · I□ V□ F□ R□

## [tests/browser/photo-studio-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/photo-studio-portable.cjs)

- [ ] **OPR-1C1FC90497E0** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/photo-studio-portable.cjs#L84) · `photo` — CAM-photo · testes · `await page.reload();await open('startup-open',file);await page.waitForFunction(()=›entries[0]?.parameters?.operation==='photo'&&!projectIOBusy);` · I□ V□ F□ R□

## [tests/browser/preparation-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs)

- [ ] **OPR-9FCE8F909DDC** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L22) · `photo` — CAM-photo · testes · `await $('vector-mode').selectOption('photo');await $('vector-method').selectOption('tones');assert.equal(await $('vector-levels').inputValue(),'2');assert.ok(await…` · I□ V□ F□ R□
- [ ] **OPR-044888543B63** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L48) · `photo` — CAM-photo · testes · `await open('ribbon-model',image('Logo'));await $('vector-tab').click();await $('vector-mode').selectOption('photo');await $('vector-method').selectOption('tones');` · I□ V□ F□ R□
- [ ] **OPR-4E23EC260D39** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L60) · `photo` — CAM-photo · testes · `await open('ribbon-model',portrait);await $('vector-tab').click();await $('vector-mode').selectOption('photo');await $('vector-method').selectOption('tones');await…` · I□ V□ F□ R□
- [ ] **OPR-5C9100F7E303** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L63) · `photo` — CAM-photo · testes · `await $('vector-levels').selectOption('4');await $('vector-band').selectOption('2');await $('vector-mode').selectOption('logo');await $('vector-mode').selectOption…` · I□ V□ F□ R□

## [tests/browser/vector-photo-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-photo-portable.cjs)

- [ ] **OPR-D6ED94FA6912** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-photo-portable.cjs#L40) · `photo` — CAM-photo · testes · `await open(photo);await by('vector-mode').selectOption('photo');await ready();` · I□ V□ F□ R□

## [tests/browser/vector-reedit-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-reedit-portable.cjs)

- [ ] **OPR-714970072EC5** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-reedit-portable.cjs#L31) · `photo` — CAM-photo · testes · `assert.equal(await by('vector-mode').inputValue(),'photo');` · I□ V□ F□ R□
- [ ] **OPR-74D8D76E7747** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-reedit-portable.cjs#L107) · `photo` — CAM-photo · testes · `await click('vector-tab');await by('vector-mode').selectOption('photo');await by('vector-method').selectOption('hatch');` · I□ V□ F□ R□

## [tests/browser/vector-studio-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-studio-portable.cjs)

- [ ] **OPR-EBDFDDDC3F2F** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/vector-studio-portable.cjs#L58) · `photo` — CAM-photo · testes · `await open(photo);await choose('mode','photo');` · I□ V□ F□ R□

## [sdk/plugins/example.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example.mjs)

- [ ] **OPR-ACA3BCF7D4C5** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example.mjs#L15) · `trace` — CAM-trace · fonte · `const modules=[mod('board','helper/1',[fn('distances','measurements','measurements'),fn('trace')]),` · I□ V□ F□ R□
- [ ] **OPR-2ECC1900DF16** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example.mjs#L28) · `trace` — CAM-trace · fonte · `add('js');add('planner');add('hybrid','trace');add('inspect','distances',true);` · I□ V□ F□ R□

## [sdk/plugins/example/editors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js)

- [ ] **OPR-4487B14E467E** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js#L5) · `trace` — CAM-trace · fonte · `'zContour','scallop','drill','rough','model','relief','trace'])};` · I□ V□ F□ R□

## [sdk/plugins/pcb-example.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/pcb-example.mjs)

- [ ] **OPR-5C6251938702** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/pcb-example.mjs#L9) · `trace` — CAM-trace · fonte · `['trace','Trace paths','Traçar trilhas'],` · I□ V□ F□ R□
- [ ] **OPR-6235BF59716C** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/pcb-example.mjs#L17) · `trace` — CAM-trace · fonte · `['trace',"function run(){return {kind:\"message\",text:JSON.stringify({\"operation\":\"trace\",\"version\":1,\"selection\":\"open\"})};}\n"],` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-91F26F88BC33** · F5 · P0 · L[373](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L373) · `trace` — CAM-trace · fonte · `if(operation==='trace'&&!model.dxf){` · I□ V□ F□ R□
- [ ] **OPR-620FC47BDE9A** · F5 · P0 · L[375](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L375) · `trace` — CAM-trace · fonte · `}else if(['vcarve','trace'].includes(operation)){p.areaMode='dxf-profile';p.dxfProfileIds=[...dxfProfileIds];p.allowance=0;}` · I□ V□ F□ R□
- [ ] **OPR-282DB1769D37** · F5 · P0 · L[377](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L377) · `trace` — CAM-trace · fonte · `if(operation==='trace'&&['dovetail','t-slot','keyhole'].includes(p.tool)&&p.slotMode!=='hanger'&&typeof dovetailJointUI!=='undefined'){` · I□ V□ F□ R□
- [ ] **OPR-1F02E7AEB314** · F5 · P0 · L[392](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L392) · `trace` — CAM-trace · fonte · `if(operation==='trace'&&model.dxf&&typeof cylTrace!=='undefined'&&cylTrace){const c=cylTrace.read();if(c)p.cylinderTrace=c;}` · I□ V□ F□ R□
- [ ] **OPR-5A5152BB7605** · F5 · P0 · L[525](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L525) · `trace` — CAM-trace · fonte · `$('dovetail-strategy-hint').hidden=$('dovetail-trace-hint').hidden=!(operation==='trace'&&dovetail);` · I□ V□ F□ R□
- [ ] **OPR-2ACD6E902B0F** · F5 · P0 · L[574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L574) · `trace` — CAM-trace · fonte · `$('pathControl').value='continuous';$('meshMode').value='adaptive';$('mesh-tolerance-field').hidden=operation==='trace';$('resolution-field').hidden=['face','threa…` · I□ V□ F□ R□
- [ ] **OPR-C5C52F010551** · F5 · P0 · L[873](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L873) · `trace` — CAM-trace · fonte · `if(typeof cylTrace!=='undefined'&&cylTrace&&!post.inverseTime&&!projectRestoring&&(entries.some(isWrapped)¦¦operation==='trace'&&cylTrace.read()¦¦operation==='para…` · I□ V□ F□ R□
- [ ] **OPR-AEDA02A7101C** · F5 · P0 · L[1061](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1061) · `trace` — CAM-trace · fonte · `document.querySelectorAll('[data-op]').forEach(button=›{button.disabled=['zContour','scallop'].includes(button.dataset.op)&&!!model.dxf¦¦button.dataset.op==='vcarv…` · I□ V□ F□ R□
- [ ] **OPR-C4170736B63B** · F5 · P0 · L[1173](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1173) · `trace` — CAM-trace · fonte · `if(op==='trace'&&!model.dxf&&(model.assemblyParts¦¦typeof rotary!=='undefined'&&rotary)){status('Área de usinagem inválida.','error');return;}` · I□ V□ F□ R□
- [ ] **OPR-5D20BB33C7A7** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `trace` — CAM-trace · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-3C531431ABBA** · F5 · P0 · L[1241](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1241) · `trace` — CAM-trace · fonte · `if(['vcarve','trace'].includes(op)){$('depth').value=op==='vcarve'?'2':'0.5';$('areaMode').value=model.dxf?'dxf-profile':'model-lines';}` · I□ V□ F□ R□
- [ ] **OPR-595FC1049510** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `trace` — CAM-trace · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-365AFD05C660** · F5 · P0 · L[1507](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1507) · `trace` — CAM-trace · fonte · `if(operation==='trace'¦¦operation==='chamfer'&&model.dxf){` · I□ V□ F□ R□
- [ ] **OPR-6B9D95FB616F** · F5 · P0 · L[1566](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1566) · `trace` — CAM-trace · fonte · `formProfile:$('tool').formProfile,tools:readToolLibrary(appStorage()),trace:operation==='trace'¦¦$('areaMode').value==='model-lines'&&$('profileLineSide').value===…` · I□ V□ F□ R□
- [ ] **OPR-537703382A58** · F5 · P0 · L[1567](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1567) · `trace` — CAM-trace · fonte · `previewDepth:operation==='trace'?$('depth').valueAsNumber:$('limitBottomRef').value==='stock-top'?-$('limitBottomOffset').valueAsNumber:null,` · I□ V□ F□ R□
- [ ] **OPR-3BBF0E160223** · F5 · P0 · L[1587](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1587) · `trace` — CAM-trace · fonte · `}else if(operation==='trace'){` · I□ V□ F□ R□
- [ ] **OPR-0002ABA1F84A** · F5 · P0 · L[1595](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1595) · `trace` — CAM-trace · fonte · `const rounding=['trace','profile2d'].includes(operation)&&$('tool')?.value==='roundover';` · I□ V□ F□ R□
- [ ] **OPR-7122812CFE22** · F5 · P0 · L[1596](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1596) · `trace` — CAM-trace · fonte · `const custom=$('tool')?.value==='form'&&['trace','profile2d','parallel','zContour'].includes(operation),lateral=custom&&selectedLateralForm(),surface=custom&&['par…` · I□ V□ F□ R□
- [ ] **OPR-289C32288C6C** · F5 · P0 · L[1600](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1600) · `trace` — CAM-trace · fonte · `$('form-mill-guide').textContent=surface?'Use um perfil convexo sem rolamento. Ative o pré-desbaste ou confirme em Geometria que a região já foi desbastada.':later…` · I□ V□ F□ R□
- [ ] **OPR-5940A99A6138** · F5 · P0 · L[1605](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1605) · `trace` — CAM-trace · fonte · `if(profile.bearing&&(operation==='trace'¦¦$('profileLineSide').value==='center')){` · I□ V□ F□ R□
- [ ] **OPR-9C04EEF65622** · F5 · P0 · L[1624](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1624) · `trace` — CAM-trace · fonte · `$('roundover-guidance').textContent=radius›thickness+1e-9?'O raio da fresa excede a espessura disponível. Use uma profundidade menor ou uma fresa menor.':operation…` · I□ V□ F□ R□
- [ ] **OPR-890661B57E6B** · F5 · P0 · L[1638](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1638) · `trace` — CAM-trace · fonte · `if(['vcarve','trace'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-3D265F54F370** · F5 · P0 · L[1643](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1643) · `trace` — CAM-trace · fonte · `$('area-usage-hint').hidden=['vcarve','trace','chamfer'].includes(operation)¦¦active¦¦pocket;` · I□ V□ F□ R□
- [ ] **OPR-F1C6C120CE26** · F5 · P0 · L[1646](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1646) · `trace` — CAM-trace · fonte · `if(operation==='trace'&&!vector)area.value='model-lines';` · I□ V□ F□ R□
- [ ] **OPR-E3DE6EDF8C37** · F5 · P0 · L[1648](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1648) · `trace` — CAM-trace · fonte · `if(vector&&(chamfer¦¦active&&area.value!=='model-lines'¦¦pocket¦¦['vcarve','trace'].includes(operation)))area.value='dxf-profile';` · I□ V□ F□ R□
- [ ] **OPR-A4AC2B910C7F** · F5 · P0 · L[1653](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1653) · `trace` — CAM-trace · fonte · `if($('trace-segments-field'))$('trace-segments-field').hidden=!vector¦¦operation!=='trace'&&!chamfer;` · I□ V□ F□ R□
- [ ] **OPR-23F9D0857061** · F5 · P0 · L[1654](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1654) · `trace` — CAM-trace · fonte · `$('pick-dxf-profile').textContent=operation==='vcarve'?(pickingArea?'Concluir seleção':'Selecionar regiões fechadas'):operation==='trace'¦¦chamfer?(pickingArea?'Co…` · I□ V□ F□ R□
- [ ] **OPR-8E9B68C555CA** · F5 · P0 · L[1705](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1705) · `trace` — CAM-trace · fonte · `if(['profile2d','chamfer','trace'].includes(operation)&&$('areaMode').value==='model-lines'){` · I□ V□ F□ R□
- [ ] **OPR-7186972B48E8** · F5 · P0 · L[1745](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1745) · `trace` — CAM-trace · fonte · `if(operation==='trace'&&model.dxf&&$('tool').value==='keyhole'&&$('slotMode').value==='hanger')` · I□ V□ F□ R□
- [ ] **OPR-476A5A193F6D** · F5 · P0 · L[1747](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1747) · `trace` — CAM-trace · fonte · `if(operation==='trace'&&model.dxf&&$('tool').value==='form'&&$('tool').formProfile?.bearing){` · I□ V□ F□ R□
- [ ] **OPR-DE29C3C2A84A** · F5 · P0 · L[1846](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1846) · `trace` — CAM-trace · fonte · `$('area-message').textContent=operation==='vcarve'?'Clique dentro da região preenchida. Os furos ficam vazios.':['trace','chamfer'].includes(operation)?'Clique no …` · I□ V□ F□ R□
- [ ] **OPR-F7442A2C1499** · F5 · P0 · L[1893](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1893) · `trace` — CAM-trace · fonte · `const available=operation==='profile2d'&&$('profilePassMode').value!=='vertical'&&allowsDovetailTool()¦¦(operation==='chamfer'¦¦operation==='trace'&&!model.assembl…` · I□ V□ F□ R□
- [ ] **OPR-761481F487CA** · F5 · P0 · L[1895](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1895) · `trace` — CAM-trace · fonte · `syncProfileLineUI(available,mode==='model-lines',required,mode==='model-lines'&&pickingArea,profileLines,operation==='trace'&&!model.dxf,operation==='chamfer'&&$('…` · I□ V□ F□ R□
- [ ] **OPR-9A29FD1032C1** · F5 · P0 · L[1961](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1961) · `trace` — CAM-trace · fonte · `$('tool-number').addEventListener('input',()=›{if($('tool').value==='form'&&$('form-auto-rough')?.checked)invalidate();else if(operation==='trace'&&isUndercutTool(…` · I□ V□ F□ R□
- [ ] **OPR-390B9F625A16** · F5 · P0 · L[2072](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2072) · `trace` — CAM-trace · fonte · `return !(model.assemblyParts&&(op==='trace'¦¦op==='profile2d'&&$('areaMode').value==='model-lines'));` · I□ V□ F□ R□
- [ ] **OPR-1CEAFD7662F4** · F5 · P0 · L[2075](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2075) · `trace` — CAM-trace · fonte · `return ['trace','profile2d'].includes(operation)&&!model.assemblyParts&&camWorkspace?.currentWorkbench?.()==='xyz'&&!document.body.classList.contains('has-cylinder…` · I□ V□ F□ R□
- [ ] **OPR-46BE8CEB1735** · F5 · P0 · L[2085](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2085) · `trace` — CAM-trace · fonte · `if($('material-presets'))$('material-presets').hidden=vertical¦¦flatDrill¦¦operation!=='chamfer'&&(['vcarve','trace'].includes(operation)¦¦['dovetail','t-slot','ke…` · I□ V□ F□ R□
- [ ] **OPR-1E8DCF6053E1** · F5 · P0 · L[2096](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2096) · `trace` — CAM-trace · fonte · `for(const option of $('tool').options)option.hidden=option.disabled=vertical?option.value!=='flat':operation==='tap'?option.value!=='tap':option.value==='tap'?true…` · I□ V□ F□ R□
- [ ] **OPR-20148FEBB940** · F5 · P0 · L[2761](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2761) · `trace` — CAM-trace · fonte · `if((['vcarve','trace','profile2d','chamfer'].includes(operation)¦¦['contours2d','adaptive2d'].includes(operation)&&['silhouette','dxf-profile'].includes($('areaMod…` · I□ V□ F□ R□
- [ ] **OPR-566E003A8E3B** · F5 · P0 · L[2920](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2920) · `trace` — CAM-trace · fonte · `if(typeof cylTrace!=='undefined'&&cylTrace&&(entries.some(isWrapped)¦¦operation==='trace'&&cylTrace.read()¦¦operation==='parallel'&&cylTrace.surface.current())){` · I□ V□ F□ R□
- [ ] **OPR-1F352FEB0671** · F5 · P0 · L[3214](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3214) · `trace` — CAM-trace · fonte · `if(tool.tool==='vbit'&&!['vcarve','trace','chamfer','screwSeat'].includes(operation))throw Error('Use a fresa em V na Gravação em Linha.');` · I□ V□ F□ R□
- [ ] **OPR-FFBAF3ABBD53** · F5 · P0 · L[3286](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3286) · `trace` — CAM-trace · fonte · `const available=!(operation==='profile2d'&&$('profilePassMode').value==='vertical')&&(adaptive¦¦roughing3d¦¦finishTool¦¦['trace','profile2d','contours2d'].includes…` · I□ V□ F□ R□
- [ ] **OPR-D72C63B17659** · F5 · P0 · L[3345](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3345) · `trace` — CAM-trace · fonte · `dovetailJointUI=initDovetailJointUI({getTools:()=›readToolLibrary(appStorage()),onChange:()=›invalidate(),isTrace:()=›operation==='trace'&&allowsDovetailTool()});` · I□ V□ F□ R□
- [ ] **OPR-72C4ACF64731** · F5 · P0 · L[3384](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3384) · `trace` — CAM-trace · fonte · `if(!drawing)return op!=='vcarve'&&(op!=='trace'¦¦!model.assemblyParts);` · I□ V□ F□ R□
- [ ] **OPR-525CFD3DF24B** · F5 · P0 · L[3385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3385) · `trace` — CAM-trace · fonte · `if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;` · I□ V□ F□ R□
- [ ] **OPR-E8C58351B2B2** · F5 · P0 · L[3461](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3461) · `trace` — CAM-trace · fonte · `return mode==='continuous'&&post.inverseTime?['rough','model','relief','trace'].filter(camWorkspace.rotaryActionAllowed):[];` · I□ V□ F□ R□
- [ ] **OPR-0E449392EDD9** · F5 · P0 · L[3470](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3470) · `trace` — CAM-trace · fonte · `}else if(id==='trace')cylTrace.open();` · I□ V□ F□ R□
- [ ] **OPR-B338CB523E2D** · F5 · P0 · L[3658](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3658) · `trace` — CAM-trace · fonte · `if(file¦¦drawing)return cylTrace.surface.reviewStock('trace');` · I□ V□ F□ R□
- [ ] **OPR-B4AE589A4B98** · F5 · P0 · L[3659](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3659) · `trace` — CAM-trace · fonte · `startNewOperation('trace',()=›{` · I□ V□ F□ R□
- [ ] **OPR-97AE6606BA0B** · F5 · P0 · L[5042](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5042) · `trace` — CAM-trace · fonte · `if(!tools.length&&!saved)tools.push({...defaultToolForOperation(records,'trace'),name:'V de referência do Trace',authoredName:true});` · I□ V□ F□ R□

## [src/application/operation-registry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-registry.js)

- [ ] **OPR-81EE0882482E** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/operation-registry.js#L51) · `trace` — CAM-trace · fonte · `['trace',['open']],['drill',['smaller','larger']],['profile2d',['outline']],['contours2d',['outline']]` · I□ V□ F□ R□

## [src/application/selection-service.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js)

- [ ] **OPR-0AF9CD25A67E** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js#L19) · `trace` — CAM-trace · fonte · `const depth=Math.floor(Math.min(operation==='trace'?0.1:1,thickness/2)*1000)/1000;` · I□ V□ F□ R□
- [ ] **OPR-7D6BCDCB7E30** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/selection-service.js#L21) · `trace` — CAM-trace · fonte · `if(operation==='trace')defaults.depth=depth;` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-E63EC0B102EB** · F5 · P0 · L[121](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L121) · `trace` — CAM-trace · fonte · `if(model.dxf¦¦['trace','vcarve','photo'].includes(op)¦¦` · I□ V□ F□ R□

## [src/cam/2d/dovetail-trace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/dovetail-trace.js)

- [ ] **OPR-FDFE239ED4C5** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/dovetail-trace.js#L20) · `trace` — CAM-trace · fonte · `if(!isUndercutTool(p)¦¦!contour&&(p.operation!=='trace'¦¦!['dxf-profile','model-lines'].includes(p.areaMode))¦¦p.rotaryAngle!==undefined¦¦p.cylinderTrace¦¦p.rotary…` · I□ V□ F□ R□
- [ ] **OPR-7E2DA6D4684A** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/dovetail-trace.js#L116) · `trace` — CAM-trace · fonte · `if(result.jointStage!=='rough'¦¦p.tool!=='flat'¦¦p.operation!=='trace'¦¦p.pathControl!=='exact'¦¦` · I□ V□ F□ R□

## [src/cam/2d/form-lateral.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/form-lateral.js)

- [ ] **OPR-6C6AE33A4665** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/form-lateral.js#L18) · `trace` — CAM-trace · fonte · `const trace=p.operation==='trace'&&['dxf-profile','model-lines'].includes(p.areaMode);` · I□ V□ F□ R□

## [src/cam/2d/profile-lines.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/profile-lines.js)

- [ ] **OPR-7FA16525773D** · F5 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/profile-lines.js#L115) · `trace` — CAM-trace · fonte · `const slope=Math.tan((p.operation==='trace'?2:p.profileRampAngle??2)*Math.PI/180);` · I□ V□ F□ R□
- [ ] **OPR-5FA575147A4A** · F5 · P0 · L[120](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/profile-lines.js#L120) · `trace` — CAM-trace · fonte · `const [dx,dy]=p.operation==='trace'?[0,0]:lineDisplacement(p.profileLines[i],p,levels.at(-1));` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-08C5EC3F2483** · F5 · P0 · L[161](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L161) · `trace` — CAM-trace · fonte · `if(p.tool==='roundover'&&p.operation==='trace'&&!(p.depth›=.001&&p.depth‹=p.cornerRadius+1e-9))` · I□ V□ F□ R□
- [ ] **OPR-A723D6259FFD** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L177) · `trace` — CAM-trace · fonte · `if(p.tool==='vbit'&&!['vcarve','photo','trace','chamfer','screwSeat'].includes(p.operation))throw Error('Use a fresa em V na Gravação em Linha.');` · I□ V□ F□ R□
- [ ] **OPR-CC5A6154138E** · F5 · P0 · L[182](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L182) · `trace` — CAM-trace · fonte · `if(p.operation==='trace'&&p.areaMode==='model-lines'){` · I□ V□ F□ R□
- [ ] **OPR-34D56916F990** · F5 · P0 · L[185](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L185) · `trace` — CAM-trace · fonte · `}else if(p.operation==='trace'&&(!m.dxf¦¦p.areaMode!=='dxf-profile'))throw Error('Importe um desenho DXF e selecione seus traços.');` · I□ V□ F□ R□
- [ ] **OPR-38D6D055BEF4** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L217) · `trace` — CAM-trace · fonte · `}if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode===…` · I□ V□ F□ R□
- [ ] **OPR-710CC6BFEA83** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L223) · `trace` — CAM-trace · fonte · `}if(p.safe‹=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','fac…` · I□ V□ F□ R□
- [ ] **OPR-4C690351E553** · F5 · P0 · L[544](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L544) · `trace` — CAM-trace · fonte · `if(p.operation==='trace')yield comment('trace',f(p.depth));` · I□ V□ F□ R□
- [ ] **OPR-4910AB3E7636** · F5 · P0 · L[801](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L801) · `trace` — CAM-trace · fonte · `validate(p,{size:modelSize,dxf:p.operation==='trace'&&p.areaMode==='dxf-profile'});` · I□ V□ F□ R□
- [ ] **OPR-2FBF69BC5B11** · F5 · P0 · L[807](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L807) · `trace` — CAM-trace · fonte · `prove(result,p.operation==='trace'?traceCutHeight(p,origin):limits.bottom,limits,point=›fromWork(toWork(point,origin).map(v=›Number(v.toFixed(3))),origin));` · I□ V□ F□ R□
- [ ] **OPR-CAD7FD236F16** · F5 · P0 · L[1517](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1517) · `trace` — CAM-trace · fonte · `const area=outsideSelection?.area??(zContour¦¦scallop¦¦chamfer¦¦drilling¦¦['vcarve','photo','trace'].includes(p.operation)¦¦faceTolerance¦¦profile¦¦p.operation==='…` · I□ V□ F□ R□
- [ ] **OPR-EE873ACCBF9F** · F5 · P0 · L[1531](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1531) · `trace` — CAM-trace · fonte · `let result=chamfer?generateChamfer(model,p,chamferContext,chamferEdges(model,p,chamferContext)):scallop?generateScallop(model,p,{origin:resolveOrigin(model.size,p)…` · I□ V□ F□ R□
- [ ] **OPR-6E185717F286** · F5 · P0 · L[1540](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1540) · `trace` — CAM-trace · fonte · `if(!zContour&&!scallop&&!chamfer&&!drilling&&!adaptive&&!profile&&!['vcarve','photo','trace','adaptive2d'].includes(p.operation)){compactLinearPaths(result);if(p.s…` · I□ V□ F□ R□
- [ ] **OPR-8E691BA42C93** · F5 · P0 · L[1549](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1549) · `trace` — CAM-trace · fonte · `if(fixtureObstacles&&!isVerticalProfile(p)&&!p.leads&&!chamfer&&p.tool!=='barrel'&&p.tool!=='roundover'&&p.tool!=='form'&&p.tool!=='face-mill'&&p.areaMode!=='model…` · I□ V□ F□ R□

## [src/cam/leads/lead-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js)

- [ ] **OPR-38C9F40AC21B** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/lead-motion.js#L12) · `trace` — CAM-trace · fonte · `if(!finishing&&!adaptive&&!['profile2d','trace','contours2d','adaptive3d'].includes(p.operation)¦¦p.cylinderTrace¦¦p.rotaryFinish¦¦p.rotaryAngle!==undefined¦¦p.ass…` · I□ V□ F□ R□

## [src/cam/rotary/rotary-geometry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-geometry.js)

- [ ] **OPR-DDF566AB56E4** · F5 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-geometry.js#L113) · `trace` — CAM-trace · fonte · `['photo','trace','vcarve'].includes(p.operation)¦¦p.operation==='contours2d'&&!p.contourMultiLayer&&p.areaMode!=='cad-pocket'&&(p.contourHeight??'previous')==='pre…` · I□ V□ F□ R□

## [src/cam/rotary/rotary-nc.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-nc.js)

- [ ] **OPR-D44A9A5694FE** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-nc.js#L41) · `trace` — CAM-trace · fonte · `p.restMachining¦¦['trace','vcarve','photo'].includes(p.operation)¦¦p.areaMode==='dxf-profile'¦¦` · I□ V□ F□ R□

## [src/cam/rotary/rotary-surface-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js)

- [ ] **OPR-D64DC77CF248** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L108) · `trace` — CAM-trace · fonte · `if(key==='trace'¦¦key==='relief')host.openStock();` · I□ V□ F□ R□
- [ ] **OPR-BF8BFAA45914** · F5 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L119) · `trace` — CAM-trace · fonte · `if(key)next.textContent=(key==='trace'?api.t('title'):tr(key))+' →';` · I□ V□ F□ R□
- [ ] **OPR-F9C158FE78AC** · F5 · P0 · L[138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L138) · `trace` — CAM-trace · fonte · `try{if(key==='trace')await host.accept({});else await host.startSurface(key);}` · I□ V□ F□ R□

## [src/cam/rotary/rotary-trace-plan.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js)

- [ ] **OPR-673F1FB42481** · F5 · P0 · L[319](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js#L319) · `trace` — CAM-trace · fonte · `const operation=finish?'parallel':'trace',key=finish?'rotaryFinish':'cylinderTrace',other=finish?'cylinderTrace':'rotaryFinish';` · I□ V□ F□ R□

## [src/cam/rotary/rotary-trace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js)

- [ ] **OPR-77B35B9D896F** · F5 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js#L115) · `trace` — CAM-trace · fonte · `if(!host.rotaryActionAllowed('trace'))throw Error(t('mixed'));` · I□ V□ F□ R□
- [ ] **OPR-16C687944900** · F5 · P0 · L[167](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js#L167) · `trace` — CAM-trace · fonte · `box.hidden=operation!=='trace'¦¦!model.dxf¦¦!wrap('on').checked;` · I□ V□ F□ R□
- [ ] **OPR-17C45C02A442** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace.js#L176) · `trace` — CAM-trace · fonte · `host.setRotaryMode(body.contains('has-rotary')?'indexed':stock?(stock.mode??'trace'):null);` · I□ V□ F□ R□

## [src/images/raster-vector-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/raster-vector-ui.js)

- [ ] **OPR-90ED09438A49** · F5 · P0 · L[102](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/raster-vector-ui.js#L102) · `trace` — CAM-trace · fonte · `const output=logo?val('output'):trace?'trace':'edges',view=logo?val('view'):output;` · I□ V□ F□ R□

## [src/images/vector-job.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-job.js)

- [ ] **OPR-0CDCC04AFD5D** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-job.js#L56) · `trace` — CAM-trace · fonte · `const trace=output==='trace';` · I□ V□ F□ R□
- [ ] **OPR-1A2A1689418C** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-job.js#L82) · `trace` — CAM-trace · fonte · `case 'trace':visible={trace:get('trace')};break;` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-02E3DD6BFCC9** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `trace` — CAM-trace · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **OPR-4BD6CE0E8238** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L48) · `trace` — CAM-trace · fonte · `const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];` · I□ V□ F□ R□

## [src/plugins/plugin-rotary.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary.js)

- [ ] **OPR-6A70D6B15EB8** · F5 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary.js#L113) · `trace` — CAM-trace · fonte · `originZ:'custom',originZValue:-r,originAxis:'x+'}:{...p,operation:'trace',` · I□ V□ F□ R□

## [src/postprocessors/custom-motion.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-motion.js)

- [ ] **OPR-4384B17AD117** · F5 · P0 · L[405](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-motion.js#L405) · `trace` — CAM-trace · fonte · `p.operation='trace';p.cylinderTrace={diameter:20,length:40,clearance:6};` · I□ V□ F□ R□

## [src/postprocessors/post-processors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js)

- [ ] **OPR-AADA8A4630FF** · F5 · P0 · L[324](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L324) · `trace` — CAM-trace · fonte · `const rough=lateralProof?.rough&&p.tool==='flat'&&p.operation==='trace';` · I□ V□ F□ R□
- [ ] **OPR-EF65C370B6DC** · F5 · P0 · L[325](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L325) · `trace` — CAM-trace · fonte · `const guard=(lateral¦¦rough)&&['trace','profile2d'].includes(p.operation)&&p.pathControl==='exact'&&lateralProof` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-E8D3F171836C** · F5 · P0 · L[173](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L173) · `trace` — CAM-trace · fonte · `if(input.operation!=='trace'¦¦input.areaMode!=='dxf-profile'¦¦!c¦¦typeof c.reverse!=='boolean'¦¦` · I□ V□ F□ R□
- [ ] **OPR-F3A0B55DBBB4** · F5 · P0 · L[290](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L290) · `trace` — CAM-trace · fonte · `const projectDXFProfileOperations=new Set(['vcarve','trace','chamfer','profile2d',...projectPocketOperations]);` · I□ V□ F□ R□
- [ ] **OPR-E62BC7F50538** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `trace` — CAM-trace · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-87F383A26C7F** · F5 · P0 · L[396](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L396) · `trace` — CAM-trace · fonte · `if(!['profile2d','chamfer','trace'].includes(input.operation)¦¦budget.rotary¦¦budget.scope&&input.operation!=='chamfer'¦¦input.operation==='trace'&&budget.lineSour…` · I□ V□ F□ R□
- [ ] **OPR-C5A5972ACC78** · F5 · P0 · L[559](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L559) · `trace` — CAM-trace · fonte · `['profile2d','trace','contours2d','adaptive3d'].includes(out.operation);` · I□ V□ F□ R□
- [ ] **OPR-B924CE5C5C6C** · F5 · P0 · L[728](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L728) · `trace` — CAM-trace · fonte · `out.dxfProfileIds=input.dxfProfileIds.map(id=›['trace','chamfer'].includes(out.operation)&&typeof id==='string'&&/^s(?:0¦[1-9]\d{0,4})$/.test(id)&&Number(id.slice(…` · I□ V□ F□ R□
- [ ] **OPR-8491607F06E3** · F5 · P0 · L[992](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L992) · `trace` — CAM-trace · fonte · `if(rotary&&selectedCAD.some(p=›p.restMachining¦¦['trace','vcarve','photo','chamfer'].includes(p.operation)¦¦` · I□ V□ F□ R□
- [ ] **OPR-DEE5FED0B7D8** · F5 · P0 · L[998](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L998) · `trace` — CAM-trace · fonte · `if(assembly&&selectedCAD.some(p=›isFlatDrill(p)¦¦isVerticalProfile(p)¦¦['photo','vcarve','trace'].includes(p.operation)¦¦p.areaMode==='dxf-profile'¦¦p.drillHoles?.…` · I□ V□ F□ R□
- [ ] **OPR-4E2346E2A638** · F5 · P0 · L[1520](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1520) · `trace` — CAM-trace · fonte · `const hasTrace=operations.some(item=›item.parameters.operation==='trace')¦¦state.tools.some(tool=›tool.tool==='vbit'¦¦isUndercutTool(tool));` · I□ V□ F□ R□
- [ ] **OPR-BFFD92F2E68C** · F5 · P0 · L[1734](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1734) · `trace` — CAM-trace · fonte · `const drawingPaths=dxfPaths(model.dxf),traceIds=[state.draft,...(state.drafts??[]),...state.operations].some(item=›['trace','chamfer'].includes(item.parameters.ope…` · I□ V□ F□ R□
- [ ] **OPR-C18B02BED445** · F5 · P0 · L[1751](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1751) · `trace` — CAM-trace · fonte · `if(!projectDXFProfileOperations.has(parameters.operation)¦¦parameters.areaMode!=='dxf-profile'¦¦(parameters.dxfProfileIds??[]).some(id=›!(['trace','chamfer'].inclu…` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-F05D1F338B9D** · F5 · P0 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L154) · `trace` — CAM-trace · fonte · `if(kind==='roundover'¦¦kind==='form')return operation==='profile2d'¦¦operation==='trace';` · I□ V□ F□ R□
- [ ] **OPR-63D4B3DA99F4** · F5 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L155) · `trace` — CAM-trace · fonte · `return ['face','trace','profile2d','contours2d','adaptive3d','parallel','rough'].includes(operation);` · I□ V□ F□ R□

## [src/tools/operation-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js)

- [ ] **OPR-DB9724688C5A** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L44) · `trace` — CAM-trace · fonte · `if(['vcarve','trace'].includes(parameters.operation))return [];` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-02868497AE18** · F5 · P0 · L[401](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L401) · `trace` — CAM-trace · fonte · `if(['vcarve','trace','photo'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-7E9A35D73EA3** · F5 · P0 · L[771](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L771) · `trace` — CAM-trace · fonte · `if(isUndercutTool(tool))return ['trace','profile2d'].includes(operation)&&allowDovetail();` · I□ V□ F□ R□
- [ ] **OPR-00B9EFA9E760** · F5 · P0 · L[773](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L773) · `trace` — CAM-trace · fonte · `return (tool.tool==='drill')===(operation==='drill')&&(operation==='vcarve'?tool.tool==='vbit':tool.tool!=='vbit'¦¦operation==='trace');` · I□ V□ F□ R□

## [src/ui/dovetail-access.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-access.js)

- [ ] **OPR-0D59177E44FA** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-access.js#L16) · `trace` — CAM-trace · fonte · `if(p?.tool!=='dovetail'¦¦!['trace','profile2d'].includes(p.operation)¦¦model.assemblyParts)return null;` · I□ V□ F□ R□

## [src/ui/dovetail-joint-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js)

- [ ] **OPR-0C24D321271E** · F5 · P0 · L[101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L101) · `trace` — CAM-trace · fonte · `const active=p.operation==='trace'&&isUndercutTool(p)&&p.slotMode!=='hanger'&&!p.cylinderTrace&&p.rotaryAngle===undefined&&isTrace();` · I□ V□ F□ R□

## [src/ui/form-editor.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js)

- [ ] **OPR-04169BC5ABCD** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L88) · `trace` — CAM-trace · fonte · `‹div class="fm-tools"›‹h3 data-f="caption"›Prévia do corte‹/h3›‹span class="fm-grow"›‹/span›‹select data-f="mode" aria-label="Prévia do corte"›‹option value="edge"…` · I□ V□ F□ R□
- [ ] **OPR-D1D13C39894C** · F5 · P0 · L[165](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L165) · `trace` — CAM-trace · fonte · `$('guide').textContent=surface?'Use um perfil convexo sem rolamento. Ative o pré-desbaste ou confirme em Geometria que a região já foi desbastada.':state.bearing?.…` · I□ V□ F□ R□
- [ ] **OPR-22A133143170** · F5 · P0 · L[276](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L276) · `trace` — CAM-trace · fonte · `const warning=drawFormStock($('stock'),depth‹=model?.cutHigh?model:null,$('material').value,depth,$('mode').value==='trace');` · I□ V□ F□ R□
- [ ] **OPR-A208A1D3DE44** · F5 · P0 · L[330](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L330) · `trace` — CAM-trace · fonte · `$('mode').value=kind==='groove'?'trace':'edge';` · I□ V□ F□ R□
- [ ] **OPR-D166845B006D** · F5 · P0 · L[357](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L357) · `trace` — CAM-trace · fonte · `$('mode').value=trace?'trace':'edge';` · I□ V□ F□ R□

## [src/ui/lead-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js)

- [ ] **OPR-95E9AE028BA7** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L317) · `trace` — CAM-trace · fonte · `get('trace').hidden=operation!=='trace';get('ramp').hidden=operation!=='profile2d';` · I□ V□ F□ R□

## [src/ui/pocket-selection.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js)

- [ ] **OPR-502C12373A81** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L68) · `trace` — CAM-trace · fonte · `const traces=operation==='trace'¦¦operation==='chamfer';` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-B1647F7096E0** · F5 · P0 · L[438](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L438) · `trace` — CAM-trace · fonte · `['relief',{source:'relief',icon:'scallop'}],['trace',{source:'trace',icon:'trace'}]` · I□ V□ F□ R□
- [ ] **OPR-943A4B4CF6F7** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L443) · `trace` — CAM-trace · fonte · `const kind=rotaryMode¦¦(source.kind==='none'?null:source.vector?'trace':source.format==='image'¦¦source.internalRelief?'relief':'model');` · I□ V□ F□ R□
- [ ] **OPR-D80115D1DE3C** · F5 · P0 · L[479](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L479) · `trace` — CAM-trace · fonte · `const planarOperations=new Set([...indexedOperations,'trace','vcarve','bore','thread','chamfer','screwSeat','tap']);` · I□ V□ F□ R□
- [ ] **OPR-10696DF1B33C** · F5 · P0 · L[502](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L502) · `trace` — CAM-trace · fonte · `traceCommand=strategyButton(menu,'trace','Gravação em Linha','trace',choose);` · I□ V□ F□ R□
- [ ] **OPR-0B842534164B** · F5 · P0 · L[509](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L509) · `trace` — CAM-trace · fonte · `const traceOnly=engraving.hidden&&available('trace');` · I□ V□ F□ R□
- [ ] **OPR-F5A1EC7F0901** · F5 · P0 · L[533](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L533) · `trace` — CAM-trace · fonte · `if(mode==='trace')onCylinderTrace();else onRotaryFinish(mode);` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-override-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-override-project.test.mjs)

- [ ] **OPR-31D195A6792B** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-override-project.test.mjs#L67) · `trace` — CAM-trace · testes · `{operation:'profile2d',tool:'flat'},{operation:'trace',tool:'flat'}])` · I□ V□ F□ R□

## [tests/auto/2d/dovetail-male-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/dovetail-male-geometry.test.mjs)

- [ ] **OPR-F9DA5D93D1A0** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/dovetail-male-geometry.test.mjs#L5) · `trace` — CAM-trace · testes · `const p={operation:'trace',tool:'dovetail',jointType:'male',jointClearance:.05,jointFinishNumber:42,` · I□ V□ F□ R□

## [tests/auto/2d/dovetail.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/dovetail.test.mjs)

- [ ] **OPR-F9B31B2C1AE0** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/dovetail.test.mjs#L19) · `trace` — CAM-trace · testes · `const p={...setup,...tool,operation:'trace',dxfProfileIds:[0,1],areaMode:'dxf-profile',direction:'x',` · I□ V□ F□ R□

## [tests/auto/2d/form-lateral.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-lateral.test.mjs)

- [ ] **OPR-A785D0190555** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-lateral.test.mjs#L26) · `trace` — CAM-trace · testes · `const trace={...tool,...setup,operation:'trace',dxfProfileIds:[1,2],areaMode:'dxf-profile',direction:'x',` · I□ V□ F□ R□

## [tests/auto/2d/form-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs)

- [ ] **OPR-9C41A96253ED** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs#L31) · `trace` — CAM-trace · testes · `const trace={...base,operation:'trace',depth:3,dxfProfileIds:[0],limitBottomRef:'stock-bottom',limitBottomOffset:0};` · I□ V□ F□ R□

## [tests/auto/2d/joint-program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/joint-program.test.mjs)

- [ ] **OPR-ABDE31C51760** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/joint-program.test.mjs#L24) · `trace` — CAM-trace · testes · `const p={...setup,...tool,operation:'trace',dxfProfileIds:[dxfPaths(model.dxf).find(l=›l.chains[0][0][1]===30).id],areaMode:'dxf-profile',direction:'x',` · I□ V□ F□ R□
- [ ] **OPR-ABEAD8E6FCAA** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/joint-program.test.mjs#L36) · `trace` — CAM-trace · testes · `const female=reopen({...setup,...tool,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:p.dxfProfileIds,jointType:'female',` · I□ V□ F□ R□

## [tests/auto/2d/lateral-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lateral-leads.test.mjs)

- [ ] **OPR-4DCB5C6BA71E** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lateral-leads.test.mjs#L21) · `trace` — CAM-trace · testes · `operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[byY(30)],direction:'x',resolution:.2,depth:6,safe:6,` · I□ V□ F□ R□

## [tests/auto/2d/lead-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lead-motion.test.mjs)

- [ ] **OPR-82A8EA38FAC1** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lead-motion.test.mjs#L16) · `trace` — CAM-trace · testes · `const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□
- [ ] **OPR-BDA33A2DAB7C** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/lead-motion.test.mjs#L20) · `trace` — CAM-trace · testes · `const trace={...setup,...tool,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[ids[0]],direction:'x',resolution:.2,depth:.5,safe:6,` · I□ V□ F□ R□

## [tests/auto/2d/model-lines.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/model-lines.test.mjs)

- [ ] **OPR-608C64F1D7D7** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/model-lines.test.mjs#L108) · `trace` — CAM-trace · testes · `const trace={operation:'trace',areaMode:'model-lines',profileLineSide:'center',tool:'flat',` · I□ V□ F□ R□
- [ ] **OPR-DD9392237D36** · F5 · P0 · L[159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/model-lines.test.mjs#L159) · `trace` — CAM-trace · testes · `const male={operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0],tool:'dovetail',jointType:'male',jointClearance:.05,jointFinishNumber:42,` · I□ V□ F□ R□

## [tests/auto/2d/pocket-lead-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/pocket-lead-project.test.mjs)

- [ ] **OPR-D4B9D07A05AB** · F5 · P0 · L[214](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/pocket-lead-project.test.mjs#L214) · `trace` — CAM-trace · testes · `for(const operation of ['profile2d','trace']){` · I□ V□ F□ R□

## [tests/auto/2d/profile-approach.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-approach.test.mjs)

- [ ] **OPR-4B54BD31823F** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-approach.test.mjs#L88) · `trace` — CAM-trace · testes · `const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□

## [tests/auto/2d/profile-line-arrows.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-line-arrows.test.mjs)

- [ ] **OPR-0895A15C5F37** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-line-arrows.test.mjs#L107) · `trace` — CAM-trace · testes · `for(const change of [{operation:'trace'},{operation:'chamfer'},...['form','roundover','dovetail','t-slot','keyhole'].map(tool=›({tool}))]){` · I□ V□ F□ R□

## [tests/auto/2d/profile-spoilboard.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs)

- [ ] **OPR-B037A1B34859** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs#L82) · `trace` — CAM-trace · testes · `for(const operation of ['contours2d','adaptive3d','parallel','trace','face','drill'])assert.throws(()=›limits({operation}));` · I□ V□ F□ R□

## [tests/auto/2d/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/roundover.test.mjs)

- [ ] **OPR-5A368E836886** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/roundover.test.mjs#L26) · `trace` — CAM-trace · testes · `const trace={...base,operation:'trace',depth:tool.cornerRadius,dxfProfileIds:[0],limitBottomRef:'stock-bottom',limitBottomOffset:0};` · I□ V□ F□ R□
- [ ] **OPR-29DEFEE89F86** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/roundover.test.mjs#L63) · `trace` — CAM-trace · testes · `const t=verify(trace,'trace');` · I□ V□ F□ R□

## [tests/auto/2d/slot-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/slot-operations.test.mjs)

- [ ] **OPR-182B0A2DBFBB** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/slot-operations.test.mjs#L25) · `trace` — CAM-trace · testes · `const trace={...base,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[byY(30)],depth:6};` · I□ V□ F□ R□

## [tests/auto/2d/special-mill-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs)

- [ ] **OPR-49B3A0A99428** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs#L64) · `trace` — CAM-trace · testes · `roundTrip(plate,{...base,...t,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0]},t);` · I□ V□ F□ R□

## [tests/auto/2d/trace.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/trace.test.mjs)

- [ ] **OPR-F120D532B5E4** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/trace.test.mjs#L13) · `trace` — CAM-trace · testes · `const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□
- [ ] **OPR-C3D95B527D54** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/trace.test.mjs#L20) · `trace` — CAM-trace · testes · `const p={...setup,...tool,operation:'trace',dxfProfileIds:ids,areaMode:'dxf-profile',direction:'x',resolution:.2,depth:.5,safe:6,allowance:0,step:1,limitTopRef:'st…` · I□ V□ F□ R□
- [ ] **OPR-D6F91F463383** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/trace.test.mjs#L62) · `trace` — CAM-trace · testes · `const state={name:'Ensaio Trace',modelName:'trace.dxf',originalModel:model,rotation:[0,0,0],setup,draft:{parameters:p,toolNumber:21},operations:[{id:1,name:'Gravaç…` · I□ V□ F□ R□

## [tests/auto/3d/barrel-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs)

- [ ] **OPR-D4A08F2513F7** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L100) · `trace` — CAM-trace · testes · `for(const operation of ['rough','contours2d','profile2d','face','trace','scallop','adaptive3d','adaptive2d'])` · I□ V□ F□ R□

## [tests/auto/3d/form-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-contact.test.mjs)

- [ ] **OPR-009023601D8A** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/form-contact.test.mjs#L34) · `trace` — CAM-trace · testes · `assert.equal(isMillCompatible(p,'trace'),true);` · I□ V□ F□ R□

## [tests/auto/core/plugin-rotary.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs)

- [ ] **OPR-FD9E53466C53** · F5 · P0 · L[233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L233) · `trace` — CAM-trace · testes · `for(const item of [['trace','trace'],['rough','external'],['M30'],{id:'drill'}])` · I□ V□ F□ R□
- [ ] **OPR-89896B7B0083** · F5 · P0 · L[234](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L234) · `trace` — CAM-trace · testes · `assert.throws(()=›proposedEditors({kind:'message',text:JSON.stringify(item)},['trace','rough','drill']));` · I□ V□ F□ R□
- [ ] **OPR-32094C42F1DD** · F5 · P0 · L[283](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L283) · `trace` — CAM-trace · testes · `const p={operation:'trace',tool:'flat',diameter:4,flute:8,reach:20,shankDiameter:4,feed:500,plunge:100,` · I□ V□ F□ R□

## [tests/auto/core/plugin-sdk.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-sdk.test.mjs)

- [ ] **OPR-19CA8DB42FC6** · F5 · P0 · L[143](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-sdk.test.mjs#L143) · `trace` — CAM-trace · testes · `m.contributions.operations.push({id:'trace',name:'Trace',action:'inspect',schema:1,algorithm:'1.0.0',` · I□ V□ F□ R□

## [tests/auto/core/plugin-vectors.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs)

- [ ] **OPR-2178155210CB** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs#L27) · `trace` — CAM-trace · testes · `{...heights,operation:'trace',areaMode:'dxf-profile',depth:.1,limitBottomOffset:-.1,dxfProfileIds:[4,7]},` · I□ V□ F□ R□
- [ ] **OPR-BC60C5A75CCE** · F5 · P0 · L[132](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs#L132) · `trace` — CAM-trace · testes · `for(const command of ['trace','small','large','outline','pocket'])requests.push(JSON.parse(await run(command)));` · I□ V□ F□ R□
- [ ] **OPR-D86F513F1C7E** · F5 · P0 · L[153](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs#L153) · `trace` — CAM-trace · testes · `const accepted=await api.lease(token,report.id,'trace');` · I□ V□ F□ R□
- [ ] **OPR-B4D651788D1D** · F5 · P0 · L[156](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs#L156) · `trace` — CAM-trace · testes · `await assert.rejects(run('trace'));assert.equal(live,0);` · I□ V□ F□ R□

## [tests/auto/core/vector-job.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/vector-job.test.mjs)

- [ ] **OPR-D29FD2A5BF57** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/vector-job.test.mjs#L25) · `trace` — CAM-trace · testes · `const output=['fine','mixed'].includes(method)?'edges':'trace';` · I□ V□ F□ R□

## [tests/auto/geometry/origin-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-geometry.test.mjs)

- [ ] **OPR-64C47D9F7FD0** · F5 · P0 · L[88](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-geometry.test.mjs#L88) · `trace` — CAM-trace · testes · `draft:{toolNumber:1,parameters:{operation:'trace',tool:'flat',areaMode:'dxf-profile'}}};` · I□ V□ F□ R□

## [tests/auto/images/raster-preparation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/raster-preparation.test.mjs)

- [ ] **OPR-798881573EBE** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/raster-preparation.test.mjs#L32) · `trace` — CAM-trace · testes · `const tool={tool:'vbit',diameter:6,flute:6,vAngle:60,tipDiameter:0,feed:600,plunge:120,rpm:12000,step:1,top:0,depth:.4,safe:5,allowance:0,direction:'x',areaMode:'d…` · I□ V□ F□ R□

## [tests/auto/images/vector-photo-trace.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/vector-photo-trace.test.mjs)

- [ ] **OPR-D080D658EE6C** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/vector-photo-trace.test.mjs#L14) · `trace` — CAM-trace · testes · `const drawing=parsed=›prepareDXFDrawing(parsed,{unit:'mm',name:'trace.png',thickness:4});` · I□ V□ F□ R□
- [ ] **OPR-D2C4A9154BD6** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/images/vector-photo-trace.test.mjs#L17) · `trace` — CAM-trace · testes · `const tool={tool:'vbit',diameter:6,flute:6,vAngle:60,tipDiameter:0,feed:600,plunge:120,rpm:12000,step:1,top:0,depth:.4,safe:5,allowance:0,direction:'x',areaMode:'d…` · I□ V□ F□ R□

## [tests/auto/kernel/link-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs)

- [ ] **OPR-176DBFAD26A8** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L67) · `trace` — CAM-trace · testes · `replay({...base,tool:'vbit',operation:'trace',tipDiameter:.4,vAngle:60});` · I□ V□ F□ R□

## [tests/auto/manual/manual-localization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs)

- [ ] **OPR-B9856D48EE5F** · F5 · P0 · L[160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L160) · `trace` — CAM-trace · testes · `for(const id of ['region-picker','workspace','simulation','photo','vcarve','trace','scallop','z-contour','roughing2d','roughing3d','vector','relief','rotary-setup'…` · I□ V□ F□ R□

## [tests/auto/manual/manual-rotary.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-rotary.test.mjs)

- [ ] **OPR-504D777351DB** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-rotary.test.mjs#L34) · `trace` — CAM-trace · testes · `const model=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□
- [ ] **OPR-F99FE78622EA** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-rotary.test.mjs#L36) · `trace` — CAM-trace · testes · `operation:'trace',areaMode:'dxf-profile',dxfProfileIds:dxfPaths(model.dxf).map(path=›path.id),` · I□ V□ F□ R□
- [ ] **OPR-47E1546214F1** · F5 · P0 · L[77](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-rotary.test.mjs#L77) · `trace` — CAM-trace · testes · `for(const key of ['trace','relevo','desbaste','acabamento','regioes','saida'])assert.ok(article('rotativo').includes('id="rotativo-'+key+'"'));` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-api.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs)

- [ ] **OPR-CB00F64B3ED7** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs#L12) · `trace` — CAM-trace · testes · `const section={operation:'trace',toolType:'flat',values,events:steps};` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs)

- [ ] **OPR-19254161E62B** · F5 · P0 · L[152](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L152) · `trace` — CAM-trace · testes · `const drawing=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□
- [ ] **OPR-B1CF4594622F** · F5 · P0 · L[153](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L153) · `trace` — CAM-trace · testes · `const trace=generate(drawing,{...p,operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,diameter:6,` · I□ V□ F□ R□

## [tests/auto/projects/vector-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/vector-project.test.mjs)

- [ ] **OPR-07E6A9AAD350** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/vector-project.test.mjs#L79) · `trace` — CAM-trace · testes · `for(const operation of ['profile2d','contours2d','adaptive2d','vcarve','trace']){` · I□ V□ F□ R□

## [tests/auto/rotary/controller-rotary.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/controller-rotary.test.mjs)

- [ ] **OPR-3299C8BFD932** · F5 · P0 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/controller-rotary.test.mjs#L136) · `trace` — CAM-trace · testes · `{name:'trace.dxf',unit:'mm',thickness:3});` · I□ V□ F□ R□
- [ ] **OPR-CBE4CD931020** · F5 · P0 · L[139](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/controller-rotary.test.mjs#L139) · `trace` — CAM-trace · testes · `const parameters={...setup,operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,tipDiameter:0,diameter:6,` · I□ V□ F□ R□

## [tests/auto/rotary/fluidnc-rotary-m6.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/fluidnc-rotary-m6.test.mjs)

- [ ] **OPR-24650F30C882** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/fluidnc-rotary-m6.test.mjs#L27) · `trace` — CAM-trace · testes · `{name:'trace.dxf',unit:'mm',thickness:3});` · I□ V□ F□ R□
- [ ] **OPR-5FCDA6263D38** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/fluidnc-rotary-m6.test.mjs#L29) · `trace` — CAM-trace · testes · `operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,tipDiameter:0,diameter:6,flute:6,reach:12,shankDiameter:6,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-ab-equivalence.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-equivalence.test.mjs)

- [ ] **OPR-171BF3D93ED2** · F5 · P0 · L[127](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-equivalence.test.mjs#L127) · `trace` — CAM-trace · testes · `const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□
- [ ] **OPR-49B3258EE9B8** · F5 · P0 · L[129](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-equivalence.test.mjs#L129) · `trace` — CAM-trace · testes · `const p={operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,diameter:6,tipDiameter:0,flute:6,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-ab-output.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs)

- [ ] **OPR-BAA9AE41414E** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs#L100) · `trace` — CAM-trace · testes · `const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□
- [ ] **OPR-99EB93CA8EB4** · F5 · P0 · L[102](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-output.test.mjs#L102) · `trace` — CAM-trace · testes · `const parameters={operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,tipDiameter:0,diameter:6,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-avoidance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-avoidance.test.mjs)

- [ ] **OPR-C86D5F08349B** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-avoidance.test.mjs#L18) · `trace` — CAM-trace · testes · `const base={operation:'trace',tool:'flat',diameter:4,feed:800,plunge:180,rpm:12000,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-finish-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-plan.test.mjs)

- [ ] **OPR-AC232A1C3A5F** · F5 · P0 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-plan.test.mjs#L136) · `trace` — CAM-trace · testes · `{cylinderTrace:{...setup}},{operation:'trace'},{rotaryAngle:0}])assert.throws(()=›build([op(paths,{},p)]));` · I□ V□ F□ R□
- [ ] **OPR-06336E37E266** · F5 · P0 · L[144](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-plan.test.mjs#L144) · `trace` — CAM-trace · testes · `assert.throws(()=›build([op(),{result:{p:{operation:'trace',cylinderTrace:setup}}}]),/same part/);` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-geometry.test.mjs)

- [ ] **OPR-F4B902BE7FAB** · F5 · P0 · L[106](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-geometry.test.mjs#L106) · `trace` — CAM-trace · testes · `for(const p of [{assemblyIds:['i1']},{operation:'trace'},{operation:'vcarve'},{operation:'photo'},` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-project.test.mjs)

- [ ] **OPR-01234EE28262** · F5 · P0 · L[146](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-project.test.mjs#L146) · `trace` — CAM-trace · testes · `{operation:'contours2d'},{operation:'trace'},{operation:'vcarve'},{areaMode:'dxf-profile'}` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-rough-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough-simulation.test.mjs)

- [ ] **OPR-D58916058F54** · F5 · P0 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-rough-simulation.test.mjs#L186) · `trace` — CAM-trace · testes · `const v={operation:'trace',tool:'vbit',vAngle:90,diameter:5,tipDiameter:.2,flute:7,cylinderTrace:{diameter:12,length:24}};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-text.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-text.test.mjs)

- [ ] **OPR-CDA311177013** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-text.test.mjs#L52) · `trace` — CAM-trace · testes · `operation:'trace',dxfProfileIds:ids,areaMode:'dxf-profile',direction:'x',resolution:.2,depth:.5,safe:6,allowance:0,step:1,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-trace-collisions.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-collisions.test.mjs)

- [ ] **OPR-EB6388FEA248** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-collisions.test.mjs#L11) · `trace` — CAM-trace · testes · `const tool={operation:'trace',tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4};` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-trace-plan.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-plan.test.mjs)

- [ ] **OPR-98EF2AEFBE42** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-plan.test.mjs#L21) · `trace` — CAM-trace · testes · `const p={operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,diameter:6,tipDiameter:0,flute:6,reach:12,` · I□ V□ F□ R□
- [ ] **OPR-271DB7D0DB75** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-plan.test.mjs#L26) · `trace` — CAM-trace · testes · `const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-trace-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-project.test.mjs)

- [ ] **OPR-2D197E06F9E8** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-project.test.mjs#L19) · `trace` — CAM-trace · testes · `{name:'trace.dxf',unit:'mm',thickness:3});` · I□ V□ F□ R□
- [ ] **OPR-DB66EBB2E319** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-project.test.mjs#L29) · `trace` — CAM-trace · testes · `const p={...setup,...tool,operation:'trace',areaMode:'dxf-profile',direction:'x',resolution:.2,depth:.5,safe:6,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-trace-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-simulation.test.mjs)

- [ ] **OPR-A642D911BBF5** · F5 · P0 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-trace-simulation.test.mjs#L154) · `trace` — CAM-trace · testes · `const p={...v,operation:'trace',feed:500,plunge:100,rpm:10000,depth:1,safe:8,top:0,` · I□ V□ F□ R□

## [tests/auto/simulation/dovetail-male.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/dovetail-male.test.mjs)

- [ ] **OPR-089055F56B9F** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/dovetail-male.test.mjs#L8) · `trace` — CAM-trace · testes · `dovetailAngle:14,top:0,depth:6,resolution:.1,operation:'trace',jointFinishNumber:42,jointType:'male',` · I□ V□ F□ R□

## [tests/auto/simulation/dovetail-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/dovetail-simulation.test.mjs)

- [ ] **OPR-975C79A4EAED** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/dovetail-simulation.test.mjs#L9) · `trace` — CAM-trace · testes · `const p={operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0,1],` · I□ V□ F□ R□

## [tests/auto/simulation/form-stage2.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/form-stage2.test.mjs)

- [ ] **OPR-B05BD3AFF2E8** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/form-stage2.test.mjs#L65) · `trace` — CAM-trace · testes · `const result=generate(model,{...p,operation:'trace',top:0,depth,resolution:.1,marginX:0,marginY:0,bottomMargin:0,` · I□ V□ F□ R□

## [tests/auto/simulation/form.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/form.test.mjs)

- [ ] **OPR-56D1E6117B17** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/form.test.mjs#L64) · `trace` — CAM-trace · testes · `const p={...tool,operation:'trace',top:0,safe:4,depth:5.5,marginX:0,marginY:0,feed:900,plunge:160,rpm:12000,resolution:.2,step:.5,direction:'x'};` · I□ V□ F□ R□

## [tests/auto/simulation/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/roundover.test.mjs)

- [ ] **OPR-6E119A07F070** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/roundover.test.mjs#L43) · `trace` — CAM-trace · testes · `const tool={...p,operation:'trace',direction:'x',marginX:0,marginY:0,top:0,feed:900,plunge:180,depth:3,step:.8,resolution:.5,rpm:12000};` · I□ V□ F□ R□

## [tests/auto/simulation/slot-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/slot-simulation.test.mjs)

- [ ] **OPR-AEE46614F115** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/slot-simulation.test.mjs#L13) · `trace` — CAM-trace · testes · `jointType:'female',slotMode:'side',operation:'trace',top:0,depth:8,resolution:.1,marginX:0,marginY:0,bottomMargin:0};` · I□ V□ F□ R□

## [tests/auto/simulation/stock-frames.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/stock-frames.test.mjs)

- [ ] **OPR-15C59C0DFA57** · F5 · P0 · L[138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/stock-frames.test.mjs#L138) · `trace` — CAM-trace · testes · `const job=generate(model,{operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0,1],` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-629F61F21556** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L59) · `trace` — CAM-trace · testes · `for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){` · I□ V□ F□ R□

## [tests/auto/tools/chamfer-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs)

- [ ] **OPR-F8C76028B91F** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L73) · `trace` — CAM-trace · testes · `for(const other of ['thread','trace','profile2d','vcarve'])assert.ok(presetProposal(saved,{...op,operation:other}).blocked);` · I□ V□ F□ R□

## [tests/auto/tools/form-persistence.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-persistence.test.mjs)

- [ ] **OPR-5F9452E85EEC** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-persistence.test.mjs#L49) · `trace` — CAM-trace · testes · `const parameters={...setup,...tool,operation:'trace',libraryToolId:tool.id,depth:4,safe:6,direction:'x',resolution:.25,` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-926785F05E1D** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L65) · `trace` — CAM-trace · testes · `for(const op of ['trace','profile2d'])assert.equal(isMillCompatible(mill,op),true);` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-7EE452D9B05E** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L39) · `trace` — CAM-trace · testes · `for(const op of ['trace','profile2d'])assert.ok(isMillCompatible(point,op));` · I□ V□ F□ R□

## [tests/auto/tools/slot-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs)

- [ ] **OPR-24050377795D** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs#L59) · `trace` — CAM-trace · testes · `for(const op of ['trace','profile2d','face','parallel','scallop','drill','vcarve','contours2d']){` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-6BF783F43739** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L112) · `trace` — CAM-trace · testes · `for(const operation of ['profile2d','contours2d','trace','parallel','rough','adaptive3d'])` · I□ V□ F□ R□

## [tests/auto/tools/thread-mill.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs)

- [ ] **OPR-8261461C800D** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L36) · `trace` — CAM-trace · testes · `for(const op of ['bore','profile2d','parallel','trace','face','zContour','drill','scallop'])assert.equal(isMillCompatible(saved,op),false);` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-AA870002CEDD** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L176) · `trace` — CAM-trace · testes · `for(const operation of ['photo','trace','vcarve'])assert.deepEqual(defaultToolForOperation(presets,operation),bits[0]);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-8B3D622E95D4** · F5 · P0 · L[263](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L263) · `trace` — CAM-trace · testes · `let operation='trace',xyz=true;` · I□ V□ F□ R□
- [ ] **OPR-8B3D622E95D4-2** · F5 · P0 · L[304](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L304) · `trace` — CAM-trace · testes · `let operation='trace',xyz=true;` · I□ V□ F□ R□
- [ ] **OPR-15B22871C94B** · F5 · P0 · L[389](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L389) · `trace` — CAM-trace · testes · `for(const op of ['profile2d','trace','face','contours2d','adaptive3d','scallop']){operation=op;assert.equal(listed(),false);}` · I□ V□ F□ R□
- [ ] **OPR-543A568F2128** · F5 · P0 · L[397](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L397) · `trace` — CAM-trace · testes · `for(const op of ['profile2d','trace']){operation=op;assert.ok(listed());}` · I□ V□ F□ R□
- [ ] **OPR-DF86108DEF89** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L443) · `trace` — CAM-trace · testes · `for(operation of ['bore','trace','profile2d','drill','face','parallel','scallop'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-75F06678EECA** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `trace` — CAM-trace · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/ui/dovetail-access.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-access.test.mjs)

- [ ] **OPR-9993C6147DB3** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-access.test.mjs#L13) · `trace` — CAM-trace · testes · `const trace={operation:'trace',areaMode:'dxf-profile',tool:'dovetail',diameter:12,dxfProfileIds:[byY(30)]};` · I□ V□ F□ R□

## [tests/auto/ui/dovetail-joint-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-joint-ui.test.mjs)

- [ ] **OPR-D75A58BE7529** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/dovetail-joint-ui.test.mjs#L28) · `trace` — CAM-trace · testes · `const trace={operation:'trace',tool:'dovetail',diameter:12,flute:8,reach:25,shankDiameter:8,` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-69E4851C8FC9** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L26) · `trace` — CAM-trace · testes · `for(const op of ['vcarve','trace','thread','bore','face'])assert.deepEqual(regionModes(op,false,()=›true),[]);` · I□ V□ F□ R□

## [tests/auto/ui/tablet-web.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs)

- [ ] **OPR-03D906A8BFB5** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L12) · `trace` — CAM-trace · testes · `const known=new Set(['contours2d','parallel','face','trace','rotary-trace']);` · I□ V□ F□ R□
- [ ] **OPR-58B0C3F41331** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/tablet-web.test.mjs#L17) · `trace` — CAM-trace · testes · `assert.deepEqual(tabletShortcutIds(['face',null,'face','stale','rotary-trace','trace'],known),['face','rotary-trace','trace']);` · I□ V□ F□ R□

## [tests/auto/ui/workspace-navigation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs)

- [ ] **OPR-F123B3F40E55** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L117) · `trace` — CAM-trace · testes · `assert.deepEqual(ribbon.children.filter(item=›item.dataset.rotaryAction).map(item=›item.dataset.rotaryAction),['rough','model','relief','trace']);` · I□ V□ F□ R□
- [ ] **OPR-24D289A0FAAD** · F5 · P0 · L[121](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L121) · `trace` — CAM-trace · testes · `assert.deepEqual(engraveMenu.children.map(item=›[item.label,item.image]),[['Gravação em Linha','trace']]);` · I□ V□ F□ R□
- [ ] **OPR-164B37F36642** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L123) · `trace` — CAM-trace · testes · `engraveArrow.onclick();engraveMenu.children[0].onclick();assert.equal(newOperations.pop(),'trace');openedOperations.pop();` · I□ V□ F□ R□
- [ ] **OPR-B27BE82BAB08** · F5 · P0 · L[143](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L143) · `trace` — CAM-trace · testes · `assert.deepEqual(menu.children.map(item=›item.dataset.camHelp),['trace']);` · I□ V□ F□ R□
- [ ] **OPR-0959FB734F8C** · F5 · P0 · L[156](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/workspace-navigation.test.mjs#L156) · `trace` — CAM-trace · testes · `arrow.onclick();menu.children[0].onclick();assert.equal(newOperations.pop(),'trace');openedOperations.pop();` · I□ V□ F□ R□

## [tests/browser/dovetail-access-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/dovetail-access-browser.cjs)

- [ ] **OPR-C58855263128** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/dovetail-access-browser.cjs#L19) · `trace` — CAM-trace · testes · `if(operation==='trace')Object.assign(parameters,{areaMode:'dxf-profile',dxfProfileIds:[dxfPaths(originalModel.dxf)[0].id]});` · I□ V□ F□ R□
- [ ] **OPR-E456A7DEF444** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/dovetail-access-browser.cjs#L34) · `trace` — CAM-trace · testes · `for(const [op,blind,margin] of [['trace',false,0],['profile2d',true,0],['trace',false,3]]){` · I□ V□ F□ R□

## [tests/browser/language-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/language-browser.cjs)

- [ ] **OPR-730A9B01501E** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/language-browser.cjs#L93) · `trace` — CAM-trace · testes · `for(const op of ['vcarve','trace']){` · I□ V□ F□ R□

## [tests/browser/leads-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/leads-browser.cjs)

- [ ] **OPR-BDBD71B5B6A0** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/leads-browser.cjs#L25) · `trace` — CAM-trace · testes · `await page.waitForFunction(()=›!document.querySelector('button[data-cam-help="trace"]').disabled);` · I□ V□ F□ R□
- [ ] **OPR-496E701D6573** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/leads-browser.cjs#L27) · `trace` — CAM-trace · testes · `await page.locator('#ribbon-engraving-menu [data-cam-help="trace"]').click();` · I□ V□ F□ R□

## [tests/browser/manual-screenshots.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs)

- [ ] **OPR-D7C0B9F8F84B** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L52) · `trace` — CAM-trace · testes · `const index=languages.indexOf(lang),vector=id==='vcarve'¦¦id==='trace';` · I□ V□ F□ R□
- [ ] **OPR-48F74114E1A7** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L62) · `trace` — CAM-trace · testes · `const raw=flower?fs.readFileSync(path.join(__dirname,'../../docs/manual/examples/Rosette.dxf'),'utf8'):fs.readFileSync(fixturePath('trace.dxf'),'utf8');` · I□ V□ F□ R□
- [ ] **OPR-42DC5990BE59** · F5 · P0 · L[159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L159) · `trace` — CAM-trace · testes · `if(op==='trace')await click('topview');` · I□ V□ F□ R□
- [ ] **OPR-EF8A8DB7E996** · F5 · P0 · L[164](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-screenshots.cjs#L164) · `trace` — CAM-trace · testes · `if(!['trace','vcarve'].includes(op)){` · I□ V□ F□ R□

## [tests/browser/path-renderer-scales.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/path-renderer-scales.mjs)

- [ ] **OPR-4CC865DA65BD** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/path-renderer-scales.mjs#L63) · `trace` — CAM-trace · testes · `compare('cylinder-'+(finish?'finish':'trace')+'-'+reverse,used?'webgl':'canvas2d');` · I□ V□ F□ R□

## [tests/browser/plugin-vectors-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs)

- [ ] **OPR-5E463AEC1918** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L95) · `trace` — CAM-trace · testes · `await by('plugin-accept').click();await command('trace').waitFor();` · I□ V□ F□ R□
- [ ] **OPR-CB2A5A35B716** · F5 · P0 · L[105](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L105) · `trace` — CAM-trace · testes · `for(const [id,kind,diameter] of [['trace','trace'],['small','drill',1],['large','drill',2],['outline','profile2d']]){` · I□ V□ F□ R□
- [ ] **OPR-D9EDCF816B13** · F5 · P0 · L[148](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L148) · `trace` — CAM-trace · testes · `if(kind==='trace')fields.depth=depth;` · I□ V□ F□ R□
- [ ] **OPR-B32AD511611B** · F5 · P0 · L[158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L158) · `trace` — CAM-trace · testes · `else if(kind==='trace'){select(16,12);select(16,22);}` · I□ V□ F□ R□
- [ ] **OPR-368AD12AF9E2** · F5 · P0 · L[175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/plugin-vectors-browser.cjs#L175) · `trace` — CAM-trace · testes · `await manual('trace',.1,1);await manual('drill',.8,2,1);await manual('drill',.8,3,2);await manual('profile2d',.8,4);` · I□ V□ F□ R□

## [tests/browser/preparation-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs)

- [ ] **OPR-73C3641B2F94** · F5 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L32) · `trace` — CAM-trace · testes · `const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'trace',dxfProfileIds:dxfPaths(model.dxf).map(q=›q.id),areaMode:'dxf-profile',depth:.4,safe…` · I□ V□ F□ R□
- [ ] **OPR-87D7E8280566** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L36) · `trace` — CAM-trace · testes · `await page.locator('#workbench-operations › [data-cam-help="trace"]').click();await $('tab-area').click();await $('pick-dxf-profile').click();` · I□ V□ F□ R□
- [ ] **OPR-7B4F9E59D6D5** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L43) · `trace` — CAM-trace · testes · `await $('generate').click();await page.waitForFunction(()=›result?.p.operation==='trace'&&result.paths.length===2);` · I□ V□ F□ R□
- [ ] **OPR-563ACC3B1488** · F5 · P0 · L[46](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/preparation-portable.cjs#L46) · `trace` — CAM-trace · testes · `await page.reload();await open('startup-open',signature);await page.waitForFunction(()=›entries[0]?.parameters.operation==='trace'&&!projectIOBusy);` · I□ V□ F□ R□

## [tests/browser/rotary-default-machine-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-default-machine-browser.cjs)

- [ ] **OPR-C585FA76419B** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/rotary-default-machine-browser.cjs#L54) · `trace` — CAM-trace · testes · `await shot('trace');` · I□ V□ F□ R□
