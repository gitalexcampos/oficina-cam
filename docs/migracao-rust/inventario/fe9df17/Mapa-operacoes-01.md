# Mapa operacoes · 1 a 285 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-7B30F8D59657** · F5 · P0 · L[235](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L235) · `chamfer` — CAM-chamfer · fonte · `if(operation!=='chamfer')return;` · I□ V□ F□ R□
- [ ] **OPR-84DC05967039** · F5 · P0 · L[337](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L337) · `chamfer` — CAM-chamfer · fonte · `if(typeof chamferEditor!=='undefined'&&operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-6F251BC3A3B1** · F5 · P0 · L[353](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L353) · `chamfer` — CAM-chamfer · fonte · `function readParameters(){const p={operation};if($('tool').value==='form')p.formProfile=structuredClone($('tool').formProfile);for(const id of ids)if((id!=='barrel…` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582** · F5 · P0 · L[393](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L393) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-A60CA1B99BB8** · F5 · P0 · L[538](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L538) · `chamfer` — CAM-chamfer · fonte · `try{validateTaper(p);if(operation==='chamfer'¦¦operation==='screwSeat')$('taper-summary').hidden=true;else $('taper-summary').textContent='Largura do sulco: '+(2*c…` · I□ V□ F□ R□
- [ ] **OPR-EE305A8BFD3D** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `chamfer` — CAM-chamfer · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-7FA0BF98F208** · F5 · P0 · L[811](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L811) · `chamfer` — CAM-chamfer · fonte · `?{profileSpindle:getPostProcessor(selectedPostProcessor).profile?.spindle??'cw'}:{}),...(typeof parallelCADJob==='function'?{parallelCAD:parallelCADJob(p)}:{}),...…` · I□ V□ F□ R□
- [ ] **OPR-AF35C792DEC4** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `chamfer` — CAM-chamfer · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-65DAAD1241A3** · F5 · P0 · L[1202](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1202) · `chamfer` — CAM-chamfer · fonte · `if(op==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-D7A9A28CB77F** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `chamfer` — CAM-chamfer · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-CB76B36192C9** · F5 · P0 · L[1357](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1357) · `chamfer` — CAM-chamfer · fonte · `if(p.operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-6E144776F155** · F5 · P0 · L[1474](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1474) · `chamfer` — CAM-chamfer · fonte · `if(operation!=='chamfer'¦¦typeof chamferEditor==='undefined')return;` · I□ V□ F□ R□
- [ ] **OPR-76E562631B50** · F5 · P0 · L[1493](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1493) · `chamfer` — CAM-chamfer · fonte · `else view.profile=['profile2d','chamfer'].includes(operation)?resolveProfileGeometry(view.target,p):{loops:profileSilhouetteLoops(view.target)};` · I□ V□ F□ R□
- [ ] **OPR-92D04AF93428** · F5 · P0 · L[1507](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1507) · `chamfer` — CAM-chamfer · fonte · `if(operation==='trace'¦¦operation==='chamfer'&&model.dxf){` · I□ V□ F□ R□
- [ ] **OPR-76176898F427** · F5 · P0 · L[1515](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1515) · `chamfer` — CAM-chamfer · fonte · `if(['profile2d','chamfer'].includes(operation)&&(!['stock','silhouette'].includes($('areaMode').value)¦¦$('profileOffsetEnabled')?.checked)¦¦['contours2d','adaptiv…` · I□ V□ F□ R□
- [ ] **OPR-B7098B05E13E** · F5 · P0 · L[1532](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1532) · `chamfer` — CAM-chamfer · fonte · `if(['profile2d','chamfer'].includes(operation))return 'cad-profile';` · I□ V□ F□ R□
- [ ] **OPR-597819E9E7E8** · F5 · P0 · L[1541](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1541) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer')return;` · I□ V□ F□ R□
- [ ] **OPR-393495BB81B5** · F5 · P0 · L[1627](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1627) · `chamfer` — CAM-chamfer · fonte · `const chamfer=operation==='chamfer',active=operation==='profile2d',enabled=$('profileTabs').checked,position=$('profileTabPosition').value,inside=$('silhouetteSide…` · I□ V□ F□ R□
- [ ] **OPR-B48B64AB4A79** · F5 · P0 · L[1643](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1643) · `chamfer` — CAM-chamfer · fonte · `$('area-usage-hint').hidden=['vcarve','trace','chamfer'].includes(operation)¦¦active¦¦pocket;` · I□ V□ F□ R□
- [ ] **OPR-5BFD5680FE6A** · F5 · P0 · L[1704](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1704) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'&&typeof chamferEditor!=='undefined'&&chamferEditor.paint(ctx,project,line,model,lineSourceOptions(),pickingArea,cadFaceLoops,!!result?.cha…` · I□ V□ F□ R□
- [ ] **OPR-15D1FDDE5AFF** · F5 · P0 · L[1705](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1705) · `chamfer` — CAM-chamfer · fonte · `if(['profile2d','chamfer','trace'].includes(operation)&&$('areaMode').value==='model-lines'){` · I□ V□ F□ R□
- [ ] **OPR-F2E41F216831** · F5 · P0 · L[1706](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1706) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'&&result?.chamfer&&!pickingArea&&$('showpath').checked)return;` · I□ V□ F□ R□
- [ ] **OPR-81D4BFAD5A8E** · F5 · P0 · L[1711](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1711) · `chamfer` — CAM-chamfer · fonte · `const pickingCAD=['profile2d','chamfer'].includes(operation)&&pickingArea&&$('areaMode').value==='cad-profile';` · I□ V□ F□ R□
- [ ] **OPR-BE47E6700563** · F5 · P0 · L[1736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1736) · `chamfer` — CAM-chamfer · fonte · `const drawingZ=operation==='chamfer'?currentLimits()?.top??z:z;` · I□ V□ F□ R□
- [ ] **OPR-F324476708CC** · F5 · P0 · L[1738](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1738) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'&&model.dxf){` · I□ V□ F□ R□
- [ ] **OPR-4505061B5EE0** · F5 · P0 · L[1774](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1774) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){$('chamferPrepared').checked=false;profileLines=[];chamferEditor.reset();}` · I□ V□ F□ R□
- [ ] **OPR-F19C42022DA0** · F5 · P0 · L[1797](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1797) · `chamfer` — CAM-chamfer · fonte · `$('area-clear').hidden=false;$('area-clear').disabled=!cadCount&&!selectedFaces.size&&!cavitySelections.length&&!cavityWorker&&!(model.dxf&&dxfProfileIds.length)&&…` · I□ V□ F□ R□
- [ ] **OPR-8F9312751304** · F5 · P0 · L[1809](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1809) · `chamfer` — CAM-chamfer · fonte · `const activeCAD=['profile2d','chamfer'].includes(operation)&&mode==='cad-profile',summary=$('area-summary');` · I□ V□ F□ R□
- [ ] **OPR-77B3F1EC319F** · F5 · P0 · L[1846](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1846) · `chamfer` — CAM-chamfer · fonte · `$('area-message').textContent=operation==='vcarve'?'Clique dentro da região preenchida. Os furos ficam vazios.':['trace','chamfer'].includes(operation)?'Clique no …` · I□ V□ F□ R□
- [ ] **OPR-CAC18FAD8524** · F5 · P0 · L[1893](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1893) · `chamfer` — CAM-chamfer · fonte · `const available=operation==='profile2d'&&$('profilePassMode').value!=='vertical'&&allowsDovetailTool()¦¦(operation==='chamfer'¦¦operation==='trace'&&!model.assembl…` · I□ V□ F□ R□
- [ ] **OPR-E5547412F21C** · F5 · P0 · L[1895](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1895) · `chamfer` — CAM-chamfer · fonte · `syncProfileLineUI(available,mode==='model-lines',required,mode==='model-lines'&&pickingArea,profileLines,operation==='trace'&&!model.dxf,operation==='chamfer'&&$('…` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-2** · F5 · P0 · L[1896](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1896) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-3** · F5 · P0 · L[1919](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1919) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-8794C8C549C9** · F5 · P0 · L[1945](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1945) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'&&!(edgePicker(previousMode)&&edgePicker(next)))$('chamferPrepared').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-4** · F5 · P0 · L[2018](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2018) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-50F18482A3F1** · F5 · P0 · L[2034](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2034) · `chamfer` — CAM-chamfer · fonte · `if(cadFaceLoops.includes(choice)¦¦operation==='chamfer'&&$('areaMode').value==='model-lines')select(choice);` · I□ V□ F□ R□
- [ ] **OPR-8CFCC5109842** · F5 · P0 · L[2085](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2085) · `chamfer` — CAM-chamfer · fonte · `if($('material-presets'))$('material-presets').hidden=vertical¦¦flatDrill¦¦operation!=='chamfer'&&(['vcarve','trace'].includes(operation)¦¦['dovetail','t-slot','ke…` · I□ V□ F□ R□
- [ ] **OPR-5095F073360C** · F5 · P0 · L[2096](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2096) · `chamfer` — CAM-chamfer · fonte · `for(const option of $('tool').options)option.hidden=option.disabled=vertical?option.value!=='flat':operation==='tap'?option.value!=='tap':option.value==='tap'?true…` · I□ V□ F□ R□
- [ ] **OPR-4243B5BF415E** · F5 · P0 · L[2097](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2097) · `chamfer` — CAM-chamfer · fonte · `$('limit-top-title').textContent=operation==='chamfer'?'Altura da aresta':drill¦¦milling?'Topo do furo':'Linha superior';` · I□ V□ F□ R□
- [ ] **OPR-9C909878B929** · F5 · P0 · L[2098](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2098) · `chamfer` — CAM-chamfer · fonte · `$('limit-bottom-title').textContent=operation==='tap'?'Z de inversão da ponta':operation==='screwSeat'?'Limite de segurança da ponta':drill&&!flatDrill?'Profundida…` · I□ V□ F□ R□
- [ ] **OPR-E3548624AA7D** · F5 · P0 · L[2275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2275) · `chamfer` — CAM-chamfer · fonte · `if(op==='chamfer'&&model.assemblyParts&&assembly)return {layout:assembly,ids:ids??assemblyTargets.read(),includeArcs:true};` · I□ V□ F□ R□
- [ ] **OPR-849EED5BBD2A** · F5 · P0 · L[2276](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2276) · `chamfer` — CAM-chamfer · fonte · `return {source:projectSource,original:originalModel,operation:op,tool,includeArcs:op==='chamfer'};` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-5** · F5 · P0 · L[2305](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2305) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-7CF931FA5871** · F5 · P0 · L[2332](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2332) · `chamfer` — CAM-chamfer · fonte · `segments:$('trace-segments').checked,loopOnly:operation==='chamfer'&&chamferEditor.kind()==='loop',readParameters});` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-6** · F5 · P0 · L[2336](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2336) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-AADA080D2AC1** · F5 · P0 · L[2379](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2379) · `chamfer` — CAM-chamfer · fonte · `function clearAreaSelection(){if(operation==='chamfer'&&typeof chamferEditor!=='undefined')chamferEditor.reset();if(typeof profileLines!=='undefined')profileLines=…` · I□ V□ F□ R□
- [ ] **OPR-23376B875277** · F5 · P0 · L[2418](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2418) · `chamfer` — CAM-chamfer · fonte · `if(index‹0){status('Clique sobre a superfície da peça.');return;}try{const group=curvedFace(model,index,{angleDegrees:Number($('faceAngle').value)}),remove=group.e…` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-7** · F5 · P0 · L[2498](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2498) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-AEABB24C5199** · F5 · P0 · L[2505](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2505) · `chamfer` — CAM-chamfer · fonte · `if(['profile2d','chamfer'].includes(operation)){profileTabPoints=[];draftNeedsAreaReview=false;}const index=cavitySelections.findIndex(c=›sameCavitySelection(c,dat…` · I□ V□ F□ R□
- [ ] **OPR-B2E0F6DC8F22** · F5 · P0 · L[2761](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2761) · `chamfer` — CAM-chamfer · fonte · `if((['vcarve','trace','profile2d','chamfer'].includes(operation)¦¦['contours2d','adaptive2d'].includes(operation)&&['silhouette','dxf-profile'].includes($('areaMod…` · I□ V□ F□ R□
- [ ] **OPR-78FC845DD29E** · F5 · P0 · L[3148](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3148) · `chamfer` — CAM-chamfer · fonte · `if(select&&operation==='chamfer'&&!simActive&&!simulationPanelOpen&&!pickingZero&&!assemblyTargets?.picking()){` · I□ V□ F□ R□
- [ ] **OPR-FF11DD501E9A** · F5 · P0 · L[3214](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3214) · `chamfer` — CAM-chamfer · fonte · `if(tool.tool==='vbit'&&!['vcarve','trace','chamfer','screwSeat'].includes(operation))throw Error('Use a fresa em V na Gravação em Linha.');` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-8** · F5 · P0 · L[3219](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3219) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-3F7C48EEA102** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `chamfer` — CAM-chamfer · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-4A358F2C52C2** · F5 · P0 · L[3385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3385) · `chamfer` — CAM-chamfer · fonte · `if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;` · I□ V□ F□ R□
- [ ] **OPR-E31F68FB6FB4** · F5 · P0 · L[3571](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3571) · `chamfer` — CAM-chamfer · fonte · `onExternalNC:()=›loadRotary().then(kit=›kit.openExternalNC(kit,{bindTouchGestures,anchoredView,lang:getLanguage(),machine:selectedMachine,tools:readToolLibrary(app…` · I□ V□ F□ R□
- [ ] **OPR-BA07E5FAF99C** · F5 · P0 · L[3588](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3588) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer')chamferEditor.refresh();` · I□ V□ F□ R□
- [ ] **OPR-73FBD8620A68** · F5 · P0 · L[4588](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4588) · `chamfer` — CAM-chamfer · fonte · `?{profileSpindle:getPostProcessor(selectedPostProcessor).profile?.spindle??'cw'}:{}),...(typeof parallelCADJob==='function'?{parallelCAD:parallelCADJob(p,jobModel)…` · I□ V□ F□ R□
- [ ] **OPR-C8045880574F** · F5 · P0 · L[4822](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4822) · `chamfer` — CAM-chamfer · fonte · `if(p.operation!=='chamfer'¦¦!p.profileLines?.length&&!p.chamferSides?.length&&!p.cadProfile&&!p.cadProfiles?.length)return false;` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-9** · F5 · P0 · L[4846](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4846) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-10** · F5 · P0 · L[4906](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4906) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-506F136FD4F0** · F5 · P0 · L[4910](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4910) · `chamfer` — CAM-chamfer · fonte · `$('areaMode').value=['profile2d','chamfer'].includes(operation)?'silhouette':'stock';` · I□ V□ F□ R□
- [ ] **OPR-F59926022389** · F5 · P0 · L[4936](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4936) · `chamfer` — CAM-chamfer · fonte · `const before=changed&&operation==='chamfer'?readParameters():undefined;` · I□ V□ F□ R□
- [ ] **OPR-6FDA445D9582-11** · F5 · P0 · L[4986](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4986) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□

## [src/assembly/assembly-cam.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-cam.js)

- [ ] **OPR-D425434641E9** · F5 · P0 · L[231](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-cam.js#L231) · `chamfer` — CAM-chamfer · fonte · `if(p.operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-10D2393432D7** · F5 · P0 · L[246](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-cam.js#L246) · `chamfer` — CAM-chamfer · fonte · `param.areaMode=['profile2d','chamfer'].includes(p.operation)?'silhouette':'stock';` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-4015A29BC3CD** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L123) · `chamfer` — CAM-chamfer · fonte · `!['stock','silhouette','faces','cavity','cad-pocket','cad-profile'].includes(mode)&&!(op==='chamfer'&&mode==='model-lines'))fail('unsupportedArea');` · I□ V□ F□ R□
- [ ] **OPR-371DBD696627** · F5 · P0 · L[147](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L147) · `chamfer` — CAM-chamfer · fonte · `if(op==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-823537085336** · F5 · P0 · L[170](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L170) · `chamfer` — CAM-chamfer · fonte · `if(!['profile2d','chamfer'].includes(op)¦¦p.cadProfile&&p.cadProfiles)fail('unsupportedArea');` · I□ V□ F□ R□
- [ ] **OPR-A5C406E5AE32** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L228) · `chamfer` — CAM-chamfer · fonte · `if(op==='chamfer'&&mode==='model-lines'¦¦mode==='cad-profile'¦¦mode==='cad-pocket'¦¦['drill','bore','thread','screwSeat','tap'].includes(op)¦¦op==='zContour'¦¦mode…` · I□ V□ F□ R□
- [ ] **OPR-FFF28E2CFEAA** · F5 · P0 · L[230](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L230) · `chamfer` — CAM-chamfer · fonte · `if(['profile2d','chamfer'].includes(op))return {...p,areaMode:'silhouette'};` · I□ V□ F□ R□
- [ ] **OPR-CA6EE59FC545** · F5 · P0 · L[323](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L323) · `chamfer` — CAM-chamfer · fonte · `const chamfer=settings.operation==='chamfer';` · I□ V□ F□ R□
- [ ] **OPR-0375DFA12326** · F5 · P0 · L[368](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L368) · `chamfer` — CAM-chamfer · fonte · `if(p.operation!=='chamfer')fail('unsupportedArea');` · I□ V□ F□ R□
- [ ] **OPR-C01FE321044A** · F5 · P0 · L[404](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L404) · `chamfer` — CAM-chamfer · fonte · `if(settings.operation==='chamfer')return mergeChamferResults(children,settings,jobContext?.fixtures,{` · I□ V□ F□ R□
- [ ] **OPR-C77DFD06B6DE** · F5 · P0 · L[457](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L457) · `chamfer` — CAM-chamfer · fonte · `const profile=['profile2d','chamfer'].includes(p.operation);` · I□ V□ F□ R□
- [ ] **OPR-18E5837AA638** · F5 · P0 · L[460](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L460) · `chamfer` — CAM-chamfer · fonte · `const selection=p.operation==='chamfer'?{ids:assemblyIds,parts:selected.map(({id,min,max})=›({id,min:min.slice(),max:max.slice()}))}:null;` · I□ V□ F□ R□

## [src/cam/2d/chamfer.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/chamfer.js)

- [ ] **OPR-F2580B54C76B** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/chamfer.js#L53) · `chamfer` — CAM-chamfer · fonte · `if(p.operation!=='chamfer'¦¦!['climb','conventional'].includes(p.millDirection)¦¦` · I□ V□ F□ R□
- [ ] **OPR-194A5E4327DD** · F5 · P0 · L[357](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/chamfer.js#L357) · `chamfer` — CAM-chamfer · fonte · `if(!result.chamfer¦¦result.p.operation!=='chamfer')throw Error(staleError);` · I□ V□ F□ R□
- [ ] **OPR-6D9D85A2C309** · F5 · P0 · L[364](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/chamfer.js#L364) · `chamfer` — CAM-chamfer · fonte · `for(const key of ['origin','limits','chamfer',...motionKeys]){` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-309BE95878C0** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L177) · `chamfer` — CAM-chamfer · fonte · `if(p.tool==='vbit'&&!['vcarve','photo','trace','chamfer','screwSeat'].includes(p.operation))throw Error('Use a fresa em V na Gravação em Linha.');` · I□ V□ F□ R□
- [ ] **OPR-C1D8D55BB5A4** · F5 · P0 · L[187](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L187) · `chamfer` — CAM-chamfer · fonte · `if(p.operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-CA2C031679A3** · F5 · P0 · L[819](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L819) · `chamfer` — CAM-chamfer · fonte · `if(result.p.operation==='chamfer'¦¦result.chamfer){` · I□ V□ F□ R□
- [ ] **OPR-9FEA2A7DEB3C** · F5 · P0 · L[1494](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1494) · `chamfer` — CAM-chamfer · fonte · `const zContour=p.operation==='zContour',scallop=p.operation==='scallop',chamfer=p.operation==='chamfer';` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-2E4CCB4391D4** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `chamfer` — CAM-chamfer · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/postprocessors/cps-api.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js)

- [ ] **OPR-304843ECEAEC** · F5 · P0 · L[247](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js#L247) · `chamfer` — CAM-chamfer · fonte · `7:'bullnose end mill',8:'chamfer mill',9:'face mill',10:'slot mill',11:'radius mill',12:'dovetail mill',` · I□ V□ F□ R□

## [src/projects/configuration-cad-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js)

- [ ] **OPR-90458618ACAC** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js#L66) · `chamfer` — CAM-chamfer · fonte · `if(parameters.operation==='chamfer'&&['model-lines','cad-profile'].includes(parameters.areaMode))return remapChamfer(parameters,region);` · I□ V□ F□ R□

## [src/projects/project-regions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js)

- [ ] **OPR-928D5A6D212A** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L18) · `chamfer` — CAM-chamfer · fonte · `if(parameters.operation==='chamfer')parameters.blankConfirmed=false;` · I□ V□ F□ R□
- [ ] **OPR-913E0B2078FC** · F5 · P0 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L154) · `chamfer` — CAM-chamfer · fonte · `if(p.operation!=='chamfer'¦¦p.areaMode!=='cad-profile')continue;` · I□ V□ F□ R□
- [ ] **OPR-BFCC00F83455** · F5 · P0 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L186) · `chamfer` — CAM-chamfer · fonte · `if(p.operation!=='chamfer')return region;` · I□ V□ F□ R□
- [ ] **OPR-A4556D9AD475** · F5 · P0 · L[231](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L231) · `chamfer` — CAM-chamfer · fonte · `if(mode==='dxf-profile'&©.operation==='chamfer'&&(!previousModel.dxf¦¦!nextModel.dxf)){` · I□ V□ F□ R□
- [ ] **OPR-6F796033D1BD** · F5 · P0 · L[261](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L261) · `chamfer` — CAM-chamfer · fonte · `if(['profile2d','chamfer'].includes(copy.operation)&&mode==='silhouette'){` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-2F46B01DABC3** · F5 · P0 · L[133](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L133) · `chamfer` — CAM-chamfer · fonte · `return p?.operation==='chamfer'&&p.assemblyIds&&(p.chamferSides?.length¦¦p.areaMode==='model-lines'¦¦p.profileLines?.length);` · I□ V□ F□ R□
- [ ] **OPR-278EB58D66D4** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L137) · `chamfer` — CAM-chamfer · fonte · `return p?.operation==='chamfer'&&(p.chamferSides?.length¦¦p.areaMode==='cad-profile'&&p.profileLines?.length);` · I□ V□ F□ R□
- [ ] **OPR-DEE6764C7103** · F5 · P0 · L[142](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L142) · `chamfer` — CAM-chamfer · fonte · `return p?.operation==='chamfer'&&(p.chamferAutoSide¦¦p.chamferAutoChain¦¦` · I□ V□ F□ R□
- [ ] **OPR-902216269DB0** · F5 · P0 · L[290](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L290) · `chamfer` — CAM-chamfer · fonte · `const projectDXFProfileOperations=new Set(['vcarve','trace','chamfer','profile2d',...projectPocketOperations]);` · I□ V□ F□ R□
- [ ] **OPR-873F6B10FD7C** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `chamfer` — CAM-chamfer · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-FAC98CBE9BFB** · F5 · P0 · L[396](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L396) · `chamfer` — CAM-chamfer · fonte · `if(!['profile2d','chamfer','trace'].includes(input.operation)¦¦budget.rotary¦¦budget.scope&&input.operation!=='chamfer'¦¦input.operation==='trace'&&budget.lineSour…` · I□ V□ F□ R□
- [ ] **OPR-585CC4A9E7EF** · F5 · P0 · L[418](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L418) · `chamfer` — CAM-chamfer · fonte · `if(input.operation!=='chamfer'¦¦!local.startsWith('step-')¦¦!line.arc¦¦!Array.isArray(line.points)¦¦` · I□ V□ F□ R□
- [ ] **OPR-3521CACC7C93** · F5 · P0 · L[436](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L436) · `chamfer` — CAM-chamfer · fonte · `if(p.operation!=='chamfer'¦¦!Array.isArray(sides)¦¦sides.length›40000)throw Error(invalid);` · I□ V□ F□ R□
- [ ] **OPR-1A7EE2BFD7D2** · F5 · P0 · L[588](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L588) · `chamfer` — CAM-chamfer · fonte · `const mixed=out.operation==='chamfer'&&out.areaMode==='cad-profile'&&input.profileLines!==undefined;` · I□ V□ F□ R□
- [ ] **OPR-F28F36B29DE9** · F5 · P0 · L[601](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L601) · `chamfer` — CAM-chamfer · fonte · `if(out.operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-C6787018A0B8** · F5 · P0 · L[701](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L701) · `chamfer` — CAM-chamfer · fonte · `if(out.areaMode==='cad-profile'&&!['profile2d','chamfer'].includes(out.operation))throw Error('O perfil CAD é exclusivo do Contorno 2D.');` · I□ V□ F□ R□
- [ ] **OPR-EF906391F475** · F5 · P0 · L[714](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L714) · `chamfer` — CAM-chamfer · fonte · `if(scope&&out.operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-431C2D6C1E40** · F5 · P0 · L[728](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L728) · `chamfer` — CAM-chamfer · fonte · `out.dxfProfileIds=input.dxfProfileIds.map(id=›['trace','chamfer'].includes(out.operation)&&typeof id==='string'&&/^s(?:0¦[1-9]\d{0,4})$/.test(id)&&Number(id.slice(…` · I□ V□ F□ R□
- [ ] **OPR-76C29043C867** · F5 · P0 · L[992](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L992) · `chamfer` — CAM-chamfer · fonte · `if(rotary&&selectedCAD.some(p=›p.restMachining¦¦['trace','vcarve','photo','chamfer'].includes(p.operation)¦¦` · I□ V□ F□ R□
- [ ] **OPR-D8F525472034** · F5 · P0 · L[999](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L999) · `chamfer` — CAM-chamfer · fonte · `p.operation==='chamfer'&&!scope&&(p.chamferSides?.length¦¦p.profileLines?.length)))` · I□ V□ F□ R□
- [ ] **OPR-F847C9A6B92B** · F5 · P0 · L[1734](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1734) · `chamfer` — CAM-chamfer · fonte · `const drawingPaths=dxfPaths(model.dxf),traceIds=[state.draft,...(state.drafts??[]),...state.operations].some(item=›['trace','chamfer'].includes(item.parameters.ope…` · I□ V□ F□ R□
- [ ] **OPR-7773671AF599** · F5 · P0 · L[1751](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1751) · `chamfer` — CAM-chamfer · fonte · `if(!projectDXFProfileOperations.has(parameters.operation)¦¦parameters.areaMode!=='dxf-profile'¦¦(parameters.dxfProfileIds??[]).some(id=›!(['trace','chamfer'].inclu…` · I□ V□ F□ R□

## [src/projects/setup-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js)

- [ ] **OPR-CF2D767E5798** · F5 · P0 · L[151](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js#L151) · `chamfer` — CAM-chamfer · fonte · `if(['profile2d','chamfer'].includes(copy.operation)&&mode==='silhouette'){` · I□ V□ F□ R□

## [src/tools/chamfer-tool.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/chamfer-tool.js)

- [ ] **OPR-48A7FB06B347** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/chamfer-tool.js#L5) · `chamfer` — CAM-chamfer · fonte · `return isMillCompatible(p,'chamfer');` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-37C401C14CAE** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L137) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□

## [src/tools/fusion-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/fusion-library.js)

- [ ] **OPR-F8E67D59F235** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/fusion-library.js#L5) · `chamfer` — CAM-chamfer · fonte · `['chamfer mill','vbit'], ['drill','drill'], ['tapered mill','tapered']` · I□ V□ F□ R□

## [src/tools/operation-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js)

- [ ] **OPR-AC30C2C31CC7** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L17) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer')return isChamferTool(tool);` · I□ V□ F□ R□

## [src/tools/preset-library-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js)

- [ ] **OPR-956ECB873FD8** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L36) · `chamfer` — CAM-chamfer · fonte · `function currentOperation(){try{const parameters=getCurrent(),value=parameters?.operation;if(value==='screwSeat')return parameters.tool==='vbit'?'chamfer':'contour…` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-97414654B6C6** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L23) · `chamfer` — CAM-chamfer · fonte · `if(chamferPresetKind(tool))return ['chamfer'];` · I□ V□ F□ R□
- [ ] **OPR-FA8DEBB21F0C** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L24) · `chamfer` — CAM-chamfer · fonte · `return Object.keys(PRESET_OPERATION_NAMES).filter(operation=›!['drill','thread','tap','chamfer'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-0975A86C0E68** · F5 · P0 · L[287](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L287) · `chamfer` — CAM-chamfer · fonte · `if(p.operation==='screwSeat')return p.tool==='vbit'?'chamfer':'contours2d';` · I□ V□ F□ R□
- [ ] **OPR-22C601938A15** · F5 · P0 · L[311](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L311) · `chamfer` — CAM-chamfer · fonte · `if(p.operation==='thread'¦¦p.operation==='bore'¦¦p.operation==='chamfer'¦¦p.operation==='screwSeat')return {label:record.name,changes:{feed:settings.feed,plunge:se…` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-9E828DAFF1D6** · F5 · P0 · L[392](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L392) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer'){` · I□ V□ F□ R□
- [ ] **OPR-194D373ED645** · F5 · P0 · L[394](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L394) · `chamfer` — CAM-chamfer · fonte · `const compatible=tools.filter(t=›isMillCompatible(t,'chamfer'));` · I□ V□ F□ R□
- [ ] **OPR-F89C58C9480C** · F5 · P0 · L[768](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L768) · `chamfer` — CAM-chamfer · fonte · `if(operation==='chamfer')return isMillCompatible(tool,operation)&&(!isSpecialMill(tool)¦¦allowSpecialMill(tool,operation));` · I□ V□ F□ R□
- [ ] **OPR-64FBEC980920** · F5 · P0 · L[776](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L776) · `chamfer` — CAM-chamfer · fonte · `if((isSpecialMill(tool)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦['tap','drill','bore','thread','chamfer','screwSeat'].includes(getOperat…` · I□ V□ F□ R□

## [src/ui/chamfer-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js)

- [ ] **OPR-C5E5B561688B** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js#L50) · `chamfer` — CAM-chamfer · fonte · `const active=op==='chamfer';` · I□ V□ F□ R□

## [src/ui/geometry-feedback.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js)

- [ ] **OPR-50377E9D6D6B** · F5 · P0 · L[141](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L141) · `chamfer` — CAM-chamfer · fonte · `if(op!=='chamfer'&&op!=='profile2d'&&!canvas.dataset.lineArrow)return;` · I□ V□ F□ R□
- [ ] **OPR-EA02AA56BEB2** · F5 · P0 · L[144](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L144) · `chamfer` — CAM-chamfer · fonte · `if(active&&(op==='chamfer'?chamfer.hit(x,y):profileAt(x,y))){` · I□ V□ F□ R□

## [src/ui/pocket-selection.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js)

- [ ] **OPR-32A4CC9AEB19** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L68) · `chamfer` — CAM-chamfer · fonte · `const traces=operation==='trace'¦¦operation==='chamfer';` · I□ V□ F□ R□

## [src/ui/profile-line-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js)

- [ ] **OPR-2294FDA12A9E** · F5 · P0 · L[118](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js#L118) · `chamfer` — CAM-chamfer · fonte · `if(p.operation==='chamfer'&&p.chamferAutoChain){` · I□ V□ F□ R□
- [ ] **OPR-CE727EAEB660** · F5 · P0 · L[151](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js#L151) · `chamfer` — CAM-chamfer · fonte · `if(p.operation==='chamfer')continue; // The planner uses the contact radius, not the overall diameter.` · I□ V□ F□ R□

## [src/ui/region-picker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js)

- [ ] **OPR-4490500876F6** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L8) · `chamfer` — CAM-chamfer · fonte · `if(vector¦¦!['adaptive3d','zContour','scallop','parallel','profile2d','chamfer','contours2d','adaptive2d'].includes(op))return [];` · I□ V□ F□ R□
- [ ] **OPR-C7592CC457E4** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L11) · `chamfer` — CAM-chamfer · fonte · `if(id==='pick-stock')return !finish&&op!=='profile2d'&&op!=='chamfer';` · I□ V□ F□ R□
- [ ] **OPR-F679ABBD3937** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L12) · `chamfer` — CAM-chamfer · fonte · `if(id==='pick-model-lines'&&op!=='profile2d'&&op!=='chamfer')return false;` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-077481E3E178** · F5 · P0 · L[479](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L479) · `chamfer` — CAM-chamfer · fonte · `const planarOperations=new Set([...indexedOperations,'trace','vcarve','bore','thread','chamfer','screwSeat','tap']);` · I□ V□ F□ R□
- [ ] **OPR-FD5D0826D236** · F5 · P0 · L[515](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L515) · `chamfer` — CAM-chamfer · fonte · `(menu,choose)=›[strategyButton(menu,'chamfer','Chanfro 2D','chamfer',choose)]);` · I□ V□ F□ R□
- [ ] **OPR-EA3A5507B02A** · F5 · P0 · L[518](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L518) · `chamfer` — CAM-chamfer · fonte · `contourGroup.hidden=!available('profile2d')&&!available('chamfer');` · I□ V□ F□ R□
- [ ] **OPR-66F25FC6D555** · F5 · P0 · L[519](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L519) · `chamfer` — CAM-chamfer · fonte · `contourGroup.querySelector('.ribbon-split-toggle').hidden=!available('chamfer');` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-assembly-layout.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-assembly-layout.test.mjs)

- [ ] **OPR-35068B8B8890** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-assembly-layout.test.mjs#L23) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',areaMode:'silhouette',assemblyIds:targets,top:0,marginX:0,marginY:0,bottomMargin:0,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-assembly-machining.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-assembly-machining.test.mjs)

- [ ] **OPR-A99EB765E84F** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-assembly-machining.test.mjs#L16) · `chamfer` — CAM-chamfer · testes · `const p={...defaultVBits().find(t=›t.vAngle===90),operation:'chamfer',areaMode:'silhouette',` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-assembly-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-assembly-project.test.mjs)

- [ ] **OPR-E7862050D453** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-assembly-project.test.mjs#L21) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-automatic-acceptance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-automatic-acceptance.test.mjs)

- [ ] **OPR-C939B7D16F69** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-automatic-acceptance.test.mjs#L21) · `chamfer` — CAM-chamfer · testes · `const params={...shape,operation:'chamfer',areaMode:'model-lines',silhouetteSide:'outside',profileLineSide:'left',` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-geometry-extra.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-geometry-extra.test.mjs)

- [ ] **OPR-DBBC1D703EE4** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-geometry-extra.test.mjs#L20) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',chamferAutoSide:true,chamferAutoChain:true,tool:'vbit',vAngle:90,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-geometry.test.mjs)

- [ ] **OPR-19573A9A8A66** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-geometry.test.mjs#L16) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,feed:500,plunge:180,rpm:12000,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-override-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-override-project.test.mjs)

- [ ] **OPR-B88AB0D370F3** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-override-project.test.mjs#L25) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,feed:500,plunge:180,rpm:12000,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-overrides.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-overrides.test.mjs)

- [ ] **OPR-EFCEB1269492** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-overrides.test.mjs#L13) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',areaMode:'model-lines',chamferAutoSide:true,chamferAutoChain:true,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-persistence-update.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-persistence-update.test.mjs)

- [ ] **OPR-F5E538FBF4A5** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-persistence-update.test.mjs#L27) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',areaMode:'cad-profile',cadProfile:circle,tool:'vbit',diameter:6,tipDiameter:.2,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-plate.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-plate.test.mjs)

- [ ] **OPR-6ED0B0CC0EAC** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-plate.test.mjs#L54) · `chamfer` — CAM-chamfer · testes · `const parameters={...shape,...setup,operation:'chamfer',areaMode:'model-lines',profileLines,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-preview.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-preview.test.mjs)

- [ ] **OPR-A94B7DA4CD29** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-preview.test.mjs#L16) · `chamfer` — CAM-chamfer · testes · `const base={operation:'chamfer',tool:'vbit',vAngle:90,tipDiameter:.2,diameter:6,flute:4,reach:10,` · I□ V□ F□ R□

## [tests/auto/2d/chamfer-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-project.test.mjs)

- [ ] **OPR-1B2C1CCAA0D7** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer-project.test.mjs#L25) · `chamfer` — CAM-chamfer · testes · `const params={...shape,operation:'chamfer',areaMode:'silhouette',silhouetteSide:'outside',profileLineSide:'left',` · I□ V□ F□ R□

## [tests/auto/2d/chamfer.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer.test.mjs)

- [ ] **OPR-43AD98413733** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer.test.mjs#L9) · `chamfer` — CAM-chamfer · testes · `const p={operation:'chamfer',tool:'vbit',vAngle:90,tipDiameter:.2,diameter:6,flute:4,reach:20,feed:600,plunge:110,rpm:12000,` · I□ V□ F□ R□
- [ ] **OPR-DCBA4349FB74** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/chamfer.test.mjs#L110) · `chamfer` — CAM-chamfer · testes · `...[15,45].flatMap(x=›[0,'CIRCLE',10,x,20,15,40,4]),0,'ENDSEC',0,'EOF',''].join('\n')),{name:'chamfer.dxf',thickness:8,unit:'mm'}));` · I□ V□ F□ R□

## [tests/auto/2d/profile-line-arrows.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-line-arrows.test.mjs)

- [ ] **OPR-02C6D49C252A** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-line-arrows.test.mjs#L107) · `chamfer` — CAM-chamfer · testes · `for(const change of [{operation:'trace'},{operation:'chamfer'},...['form','roundover','dovetail','t-slot','keyhole'].map(tool=›({tool}))]){` · I□ V□ F□ R□

## [tests/auto/manual/manual-localization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs)

- [ ] **OPR-3FC88D59E3A8** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L29) · `chamfer` — CAM-chamfer · testes · `const pendingPolish=new Set(['bore','thread','tap','screw-seat','chamfer','chamfer-sides','fanuc']);` · I□ V□ F□ R□
- [ ] **OPR-BC62B20D7074** · F5 · P0 · L[111](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L111) · `chamfer` — CAM-chamfer · testes · `['furacao-macho','Rosqueamento com macho','tap'],['contorno-externo-chanfro','Chanfro 2D','chamfer']` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs)

- [ ] **OPR-9FFC066CDC48** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L52) · `chamfer` — CAM-chamfer · testes · `['vbit',{vAngle:60,tipDiameter:.1},8,'chamfer mill',0,30,.1],` · I□ V□ F□ R□

## [tests/auto/projects/stl-configuration-budget.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/stl-configuration-budget.test.mjs)

- [ ] **OPR-5BCF800FB2EF** · F5 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/stl-configuration-budget.test.mjs#L115) · `chamfer` — CAM-chamfer · testes · `const parameters={operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,` · I□ V□ F□ R□

## [tests/auto/tools/chamfer-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs)

- [ ] **OPR-8EDF4B06CDB7** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L13) · `chamfer` — CAM-chamfer · testes · `test('chamfer cutter follows the actual V or taper up to its straight cutting limit',()=›{` · I□ V□ F□ R□
- [ ] **OPR-469BC11F13B7** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L34) · `chamfer` — CAM-chamfer · testes · `test('chamfer rejects curved shapes, changing slopes, shoulders, attachments, undercuts and bad dimensions',()=›{` · I□ V□ F□ R□
- [ ] **OPR-9CCE297F5408** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L47) · `chamfer` — CAM-chamfer · testes · `assert.throws(()=›chamferTool(t));assert.equal(isMillCompatible(t,'chamfer'),false);` · I□ V□ F□ R□
- [ ] **OPR-05C451A727AC** · F5 · P0 · L[50](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L50) · `chamfer` — CAM-chamfer · testes · `test('chamfer selects a 90° V reference or a compatible stored tool without altering other defaults',()=›{` · I□ V□ F□ R□
- [ ] **OPR-E4E91900F937** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L52) · `chamfer` — CAM-chamfer · testes · `assert.deepEqual(defaultToolForOperation(library,'chamfer'),v);` · I□ V□ F□ R□
- [ ] **OPR-97933DC3B5EB** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L54) · `chamfer` — CAM-chamfer · testes · `assert.deepEqual(defaultToolForOperation([form],'chamfer'),form);` · I□ V□ F□ R□
- [ ] **OPR-320D87777D04** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L55) · `chamfer` — CAM-chamfer · testes · `assert.deepEqual(defaultToolForOperation([tapered],'chamfer'),tapered);` · I□ V□ F□ R□
- [ ] **OPR-A96FF4998AA5** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L58) · `chamfer` — CAM-chamfer · testes · `const fallback=defaultToolForOperation(library.slice(0,7),'chamfer');` · I□ V□ F□ R□
- [ ] **OPR-AC1C2553805C** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L62) · `chamfer` — CAM-chamfer · testes · `test('chamfer presets require review, apply rates only, and track exact angle, tip, form and setup',()=›{` · I□ V□ F□ R□
- [ ] **OPR-1C5D8104132B** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L68) · `chamfer` — CAM-chamfer · testes · `const op={...t,operation:'chamfer',libraryToolId:t.id,chamferWidth:.4,allowance:.1};` · I□ V□ F□ R□
- [ ] **OPR-CC7F689A5BC7** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/chamfer-tool.test.mjs#L69) · `chamfer` — CAM-chamfer · testes · `assert.deepEqual(presetOperationsForTool(t.tool),['chamfer']);` · I□ V□ F□ R□

## [tests/auto/tools/fusion-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/fusion-library.test.mjs)

- [ ] **OPR-AF9379D8D56F** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/fusion-library.test.mjs#L62) · `chamfer` — CAM-chamfer · testes · `const v = tool(4,'chamfer mill',25.4);` · I□ V□ F□ R□
- [ ] **OPR-D6F08835F9D2** · F5 · P0 · L[138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/fusion-library.test.mjs#L138) · `chamfer` — CAM-chamfer · testes · `{...tool(),geometry:{...geometry,DC:2100}},tool(5,'drill'),tool(6,'bull nose end mill'),tool(7,'chamfer mill'));` · I□ V□ F□ R□

## [tests/auto/tools/operation-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs)

- [ ] **OPR-B473ADB90F14** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L15) · `chamfer` — CAM-chamfer · testes · `for(const operation of ['drill','tap','thread','chamfer'])assert.equal(resolvePresetTool(linked(operation),tools),null,operation);` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-4D957BBFCD38** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L100) · `chamfer` — CAM-chamfer · testes · `for(const p of presets)assert.deepEqual(Object.keys(p.operations),['chamfer']);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-B6BEA0B16AA3** · F5 · P0 · L[450](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L450) · `chamfer` — CAM-chamfer · testes · `let mounted=true,operation='chamfer';` · I□ V□ F□ R□
- [ ] **OPR-7C05419B1FC5** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `chamfer` — CAM-chamfer · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-6BECD1830C5A** · F5 · P0 · L[227](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L227) · `chamfer` — CAM-chamfer · testes · `Object.assign(h.current,v,{operation:'chamfer',libraryToolId:v.id,reach:null,shankDiameter:v.shankDiameter??null,chamferWidth:.7});` · I□ V□ F□ R□
- [ ] **OPR-D1166EB77110** · F5 · P0 · L[230](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L230) · `chamfer` — CAM-chamfer · testes · `assert.deepEqual(h.node('operation').children.map(option=›option.value),['chamfer']);` · I□ V□ F□ R□

## [tests/auto/ui/region-picker.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs)

- [ ] **OPR-C9A56B3AD861** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/region-picker.test.mjs#L21) · `chamfer` — CAM-chamfer · testes · `for(const op of ['profile2d','chamfer']){` · I□ V□ F□ R□

## [tests/browser/chamfer-assembly-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-assembly-browser.cjs)

- [ ] **OPR-694A3071492C** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-assembly-browser.cjs#L29) · `chamfer` — CAM-chamfer · testes · `await page.locator('#ribbon-contours-menu [data-cam-help="chamfer"]').click();` · I□ V□ F□ R□

## [tests/browser/chamfer-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-browser.cjs)

- [ ] **OPR-56A6BB4F8C09** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-browser.cjs#L26) · `chamfer` — CAM-chamfer · testes · `await page.locator('#ribbon-contours-menu [data-cam-help="chamfer"]').click();` · I□ V□ F□ R□
- [ ] **OPR-6C8563CB7BE4** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-browser.cjs#L56) · `chamfer` — CAM-chamfer · testes · `await page.waitForFunction(()=›result?.p.operation==='chamfer'&&result.chamfer?.levels.length===2);` · I□ V□ F□ R□
- [ ] **OPR-950074930035** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-browser.cjs#L58) · `chamfer` — CAM-chamfer · testes · `await page.waitForFunction(()=›entries.at(-1)?.result?.p.operation==='chamfer');` · I□ V□ F□ R□

## [tests/browser/chamfer-step-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-step-browser.cjs)

- [ ] **OPR-8DE62F60B428** · F5 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-step-browser.cjs#L45) · `chamfer` — CAM-chamfer · testes · `await page.locator('#ribbon-contours-menu [data-cam-help="chamfer"]').click();` · I□ V□ F□ R□

## [sdk/plugins/example/editors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js)

- [ ] **OPR-E0CF7E5FA13B** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/sdk/plugins/example/editors.js#L5) · `scallop` — CAM-scallop · fonte · `'zContour','scallop','drill','rough','model','relief','trace'])};` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-901D1C85FEC2** · F5 · P0 · L[361](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L361) · `scallop` — CAM-scallop · fonte · `}if(operation==='face'){p.faceMultiPass=$('faceMultiPass').checked;if(!p.faceMultiPass&&(!Number.isInteger(p.faceExtraPasses)¦¦p.faceExtraPasses‹1¦¦p.faceExtraPass…` · I□ V□ F□ R□
- [ ] **OPR-FA556ED3B0C4** · F5 · P0 · L[412](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L412) · `scallop` — CAM-scallop · fonte · `if(operation==='drill'){p.areaMode='stock';p.drillHoles=structuredClone(drillHoles);p.drillCycle=$('drillCycle').value;if(!['simple','peck'].includes(p.drillCycle)…` · I□ V□ F□ R□
- [ ] **OPR-21DA200DBDDE** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `scallop` — CAM-scallop · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-7A845F48EC59** · F5 · P0 · L[779](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L779) · `scallop` — CAM-scallop · fonte · `if((['zContour','scallop'].includes(p.operation)¦¦p.tool==='barrel'¦¦p.operation==='parallel'&&p.tool==='form')&&!p.zPrecleared&&!Object.hasOwn(p,'formRoughTool')){` · I□ V□ F□ R□
- [ ] **OPR-E527F860618D** · F5 · P0 · L[1018](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1018) · `scallop` — CAM-scallop · fonte · `const materialPresets=$('material-presets');if(materialPresets)materialPresets.hidden=operation==='drill'&&$('tool').value==='flat'¦¦operation==='profile2d'&&$('pr…` · I□ V□ F□ R□
- [ ] **OPR-9989A084BEAC** · F5 · P0 · L[1061](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1061) · `scallop` — CAM-scallop · fonte · `document.querySelectorAll('[data-op]').forEach(button=›{button.disabled=['zContour','scallop'].includes(button.dataset.op)&&!!model.dxf¦¦button.dataset.op==='vcarv…` · I□ V□ F□ R□
- [ ] **OPR-1AE4A923EC0D** · F5 · P0 · L[1238](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1238) · `scallop` — CAM-scallop · fonte · `if(op==='scallop'){$('areaMode').value='cavity';$('meshTolerance').value='0.15';$('scallopHeight').value='0.05';$('scallopRefine').checked=false;$('zSlopeMin').val…` · I□ V□ F□ R□
- [ ] **OPR-2FE8420911B0** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `scallop` — CAM-scallop · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-09CCBCC8AA28** · F5 · P0 · L[1399](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1399) · `scallop` — CAM-scallop · fonte · `zRegion=['zContour','scallop'].includes(p.operation)?structuredClone(p.zRegion??null):null;zRegionFirst=null;zRegionPicking=false;` · I□ V□ F□ R□
- [ ] **OPR-6359D97093CA** · F5 · P0 · L[1400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1400) · `scallop` — CAM-scallop · fonte · `$('zSlopeMin').value=p.zSlopeMin??(p.operation==='scallop'?0:45);$('zSlopeMax').value=p.zSlopeMax??(p.operation==='scallop'?45:90);if($('scallopHeight'))$('scallop…` · I□ V□ F□ R□
- [ ] **OPR-63BF7A30EF23** · F5 · P0 · L[1401](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1401) · `scallop` — CAM-scallop · fonte · `$('scallopRefine').checked=p.operation==='scallop'&&p.scallopRefine===true;$('zPrecleared').checked=p.zPrecleared===true;` · I□ V□ F□ R□
- [ ] **OPR-FC38AFD19D73** · F5 · P0 · L[1657](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1657) · `scallop` — CAM-scallop · fonte · `silhouette.hidden=vector¦¦['zContour','scallop'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-0164EFE48EE9** · F5 · P0 · L[1662](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1662) · `scallop` — CAM-scallop · fonte · `const stock=area.querySelector?.('option[value="stock"]');if(stock)stock.hidden=active¦¦chamfer¦¦['zContour','scallop'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-E6C24109EEDF** · F5 · P0 · L[1663](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1663) · `scallop` — CAM-scallop · fonte · `const silhouetteOption=area.querySelector?.('option[value="silhouette"]');if(silhouetteOption)silhouetteOption.hidden=['zContour','scallop'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-D9BC0E661DB6** · F5 · P0 · L[1792](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1792) · `scallop` — CAM-scallop · fonte · `const sharedCAD=faces&&['adaptive3d','parallel','zContour','scallop'].includes(operation)&&(model.assemblyParts?hasAssemblySTEP():projectSource?.step)&&model.cadFa…` · I□ V□ F□ R□
- [ ] **OPR-AE570F35B0F7** · F5 · P0 · L[1799](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1799) · `scallop` — CAM-scallop · fonte · `$('area-clear').disabled&&=!(['zContour','scallop'].includes(operation)&&zRegion);` · I□ V□ F□ R□
- [ ] **OPR-73F26FE19D62** · F5 · P0 · L[1912](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1912) · `scallop` — CAM-scallop · fonte · `if(['zContour','scallop'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-EBAD58D77929** · F5 · P0 · L[1926](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1926) · `scallop` — CAM-scallop · fonte · `const zFields=$('z-contour-geometry');if(zFields)zFields.hidden=!['zContour','scallop'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-7CFC28422C0C** · F5 · P0 · L[1929](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1929) · `scallop` — CAM-scallop · fonte · `!['zContour','scallop'].includes(operation)&&!(operation==='parallel'&&['barrel','form'].includes($('tool').value));` · I□ V□ F□ R□
- [ ] **OPR-E056C101FCFE** · F5 · P0 · L[2396](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2396) · `scallop` — CAM-scallop · fonte · `($('areaMode').value==='faces'&&!cadSelectedIds.length&&(operation!=='scallop'¦¦!selectedFaces.size)))$('areaMode').value='stock';` · I□ V□ F□ R□
- [ ] **OPR-7CBD7EA6F954** · F5 · P0 · L[2412](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2412) · `scallop` — CAM-scallop · fonte · `if(['parallel','adaptive3d','zContour','scallop'].includes(operation)&&step&&mapped&&!parallelCADSelection?.length){` · I□ V□ F□ R□
- [ ] **OPR-C1F31782C394** · F5 · P0 · L[2416](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2416) · `scallop` — CAM-scallop · fonte · `if(part?.step&&['adaptive3d','scallop','zContour'].includes(operation)){status(assemblyText('assembly.cadUnavailable'),'error');return;}` · I□ V□ F□ R□
- [ ] **OPR-0D2E584A2229** · F5 · P0 · L[2425](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2425) · `scallop` — CAM-scallop · fonte · `const candidate=!remove&&typeof operation!=='undefined'&&['zContour','scallop'].includes(operation)?wallCandidate(model,readParameters(),currentLimits(),id):null;` · I□ V□ F□ R□
- [ ] **OPR-3646F5355884** · F5 · P0 · L[2429](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2429) · `scallop` — CAM-scallop · fonte · `if(typeof operation!=='undefined'&&['zContour','scallop'].includes(operation)){status(remove?'Face CAD retirada.':candidate.message,'success');return;}` · I□ V□ F□ R□
- [ ] **OPR-F53F547B67A5** · F5 · P0 · L[2719](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2719) · `scallop` — CAM-scallop · fonte · `if(!reachDisplay&&!simActive&&['zContour','scallop'].includes(operation)){` · I□ V□ F□ R□
- [ ] **OPR-F542EF42E2D2** · F5 · P0 · L[3278](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3278) · `scallop` — CAM-scallop · fonte · `const tool=$('tool').value,finishing=['parallel','zContour','scallop'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-A39ECF863B19** · F5 · P0 · L[3294](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3294) · `scallop` — CAM-scallop · fonte · `strategy:adaptive?$('roughing2dStrategy').value:null,refiningScallop:operation==='scallop'&&$('scallopRefine').checked,` · I□ V□ F□ R□
- [ ] **OPR-B989E61E95C1** · F5 · P0 · L[3459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3459) · `scallop` — CAM-scallop · fonte · `return ['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'].filter(supportsRibbonOperation);` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-A7DF9EDEED21** · F5 · P0 · L[214](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L214) · `scallop` — CAM-scallop · fonte · `if(mode==='cavity'¦¦mode==='faces'&&['scallop','zContour'].includes(op)){` · I□ V□ F□ R□
- [ ] **OPR-BF0A9B013B7E** · F5 · P0 · L[220](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L220) · `scallop` — CAM-scallop · fonte · `if(p.zRegion&&['scallop','zContour'].includes(op))` · I□ V□ F□ R□
- [ ] **OPR-6F9B686D24B1** · F5 · P0 · L[229](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L229) · `scallop` — CAM-scallop · fonte · `p.zRegion&&op==='scallop')return p;` · I□ V□ F□ R□

## [src/cam/3d/scallop.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/scallop.js)

- [ ] **OPR-E54A4AFE16F3** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/scallop.js#L13) · `scallop` — CAM-scallop · fonte · `if(p.scallopRefine!==undefined&&(p.operation!=='scallop'¦¦typeof p.scallopRefine!=='boolean'))` · I□ V□ F□ R□
- [ ] **OPR-590B5A55A3A5** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/scallop.js#L15) · `scallop` — CAM-scallop · fonte · `if(p.operation!=='scallop')return;` · I□ V□ F□ R□

## [src/cam/3d/z-contour.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/z-contour.js)

- [ ] **OPR-22549892022A** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/z-contour.js#L40) · `scallop` — CAM-scallop · fonte · `const scallop=p.operation==='scallop';` · I□ V□ F□ R□
- [ ] **OPR-22549892022A-2** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/z-contour.js#L84) · `scallop` — CAM-scallop · fonte · `const scallop=p.operation==='scallop';` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-E423B891401A** · F5 · P0 · L[172](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L172) · `scallop` — CAM-scallop · fonte · `if(p.cadFaces!==undefined&&(!['adaptive3d','parallel','zContour','scallop'].includes(p.operation)¦¦p.areaMode!=='faces'¦¦p.areaFaces?.length¦¦p.cadParallelFaces!==…` · I□ V□ F□ R□
- [ ] **OPR-3FA19612A2C4** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L217) · `scallop` — CAM-scallop · fonte · `}if(m.dxf&&(!['vcarve','trace','profile2d','contours2d','adaptive2d'].includes(p.operation)¦¦p.areaMode!=='dxf-profile'&&!(p.operation==='profile2d'&&p.areaMode===…` · I□ V□ F□ R□
- [ ] **OPR-D409C9934B69** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L223) · `scallop` — CAM-scallop · fonte · `}if(p.safe‹=Math.max(p.top,allowance+.002))throw Error('Z seguro deve ficar acima do bloco e do sobremetal.');if(!['vcarve','photo','trace','parallel','rough','fac…` · I□ V□ F□ R□
- [ ] **OPR-87D44E74FC21** · F5 · P0 · L[740](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L740) · `scallop` — CAM-scallop · fonte · `if(entry‹p.safe&&(entry!==retract¦¦!drill&&p.operation!=='scallop'))writer.rapidZ(entry,true);` · I□ V□ F□ R□
- [ ] **OPR-48CBAF67573B** · F5 · P0 · L[1493](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1493) · `scallop` — CAM-scallop · fonte · `progress?.({message:p.operation==='scallop'?'Preparando a região e procurando o contato da fresa esférica…':model.dxf?'Preparando os perfis vetoriais do DXF…':p.ar…` · I□ V□ F□ R□
- [ ] **OPR-FA55A037F4CC** · F5 · P0 · L[1494](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1494) · `scallop` — CAM-scallop · fonte · `const zContour=p.operation==='zContour',scallop=p.operation==='scallop',chamfer=p.operation==='chamfer';` · I□ V□ F□ R□

## [src/cam/leads/options.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js)

- [ ] **OPR-F202A8841041** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/options.js#L13) · `scallop` — CAM-scallop · fonte · `return ['parallel','zContour','scallop'].includes(operation);` · I□ V□ F□ R□

## [src/cam/link-kernel.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/link-kernel.js)

- [ ] **OPR-A55FDFA55107** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/link-kernel.js#L14) · `scallop` — CAM-scallop · fonte · `p.operation==='scallop',shank,holder,p.flute,reach,...cutterKernelParameters(p,profile));` · I□ V□ F□ R□

## [src/cam/local-links.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js)

- [ ] **OPR-7B1ECF293B83** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/local-links.js#L29) · `scallop` — CAM-scallop · fonte · `const scallop=transferReplay¦¦p.operation==='scallop',shank=scallop?(p.shankDiameter??0)/2:0,holder=scallop?(p.holderDiameter??0)/2:0;` · I□ V□ F□ R□

## [src/cam/rotary/rotary-surface-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js)

- [ ] **OPR-A2EF7A94E98B** · F5 · P0 · L[150](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L150) · `scallop` — CAM-scallop · fonte · `grid(['step','scallop','tolerance','depth','stepDown','allowance'])+checkbox('useRest')+number('restLimit')+checkbox('prepasses')+` · I□ V□ F□ R□
- [ ] **OPR-D442750CCDB0** · F5 · P0 · L[166](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L166) · `scallop` — CAM-scallop · fonte · `const controls=['step','scallop','tolerance','depth','diameter','length','offsetX','angle','offsetY','offsetZ','clearance'];` · I□ V□ F□ R□
- [ ] **OPR-77D0B36F1DAA** · F5 · P0 · L[265](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L265) · `scallop` — CAM-scallop · fonte · `field('scallop',!rough);field('stepDown',rough);field('allowance',rough);` · I□ V□ F□ R□
- [ ] **OPR-A8AAB3EB5277** · F5 · P0 · L[316](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-surface-ui.js#L316) · `scallop` — CAM-scallop · fonte · `if(k!=='prepared'&&!['step','tolerance','scallop','strategy'].includes(k))get('prepared').checked=false;` · I□ V□ F□ R□

## [src/cam/rotary/rotary-trace-plan.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js)

- [ ] **OPR-B9A5EBACA6D6** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-trace-plan.js#L70) · `scallop` — CAM-scallop · fonte · `const finishKeys=[...finishSetupKeys,'strategy','step','scallop','tolerance','prepared','roughing','stepDown','allowance','useRest','restLimit','prepasses'];` · I□ V□ F□ R□

## [src/cam/rotary/rotary.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js)

- [ ] **OPR-A0B5EDE5B5B7** · F5 · P0 · L[394](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L394) · `scallop` — CAM-scallop · fonte · `get('multiple').parentElement.hidden=s.editing¦¦['zContour','scallop'].includes(s.operation);` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-0BB6D8DEEC04** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `scallop` — CAM-scallop · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **OPR-49AB25396D01** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L48) · `scallop` — CAM-scallop · fonte · `const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];` · I□ V□ F□ R□

## [src/projects/configuration-cad-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js)

- [ ] **OPR-2CC9A88A5D60** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js#L81) · `scallop` — CAM-scallop · fonte · `return {...region,parameters:updated,needsAreaReview:lostCount›0¦¦!!reviewLeads¦¦(['zContour','scallop'].includes(parameters.operation)&&!!(parameters.zRegion¦¦par…` · I□ V□ F□ R□

## [src/projects/project-regions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js)

- [ ] **OPR-132593C0C920** · F5 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-regions.js#L30) · `scallop` — CAM-scallop · fonte · `if(!['zContour','scallop'].includes(copy.operation))return null;` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-E11F6F786DFD** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `scallop` — CAM-scallop · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-0A004446B294** · F5 · P0 · L[742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L742) · `scallop` — CAM-scallop · fonte · `if(!['adaptive3d','parallel','zContour','scallop'].includes(out.operation)¦¦out.areaMode!=='faces'¦¦out.areaFaces?.length¦¦input.cadParallelFaces!==undefined¦¦!Arr…` · I□ V□ F□ R□
- [ ] **OPR-A03AF7FF8750** · F5 · P0 · L[746](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L746) · `scallop` — CAM-scallop · fonte · `if(out.operation!=='scallop'¦¦typeof input.scallopRefine!=='boolean')` · I□ V□ F□ R□
- [ ] **OPR-CE334407A14D** · F5 · P0 · L[750](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L750) · `scallop` — CAM-scallop · fonte · `if(['zContour','scallop'].includes(out.operation)){` · I□ V□ F□ R□
- [ ] **OPR-696947325D4D** · F5 · P0 · L[1523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1523) · `scallop` — CAM-scallop · fonte · `const version=operations.some(item=›item.parameters.photo?.finish)?projectPhotoFinishVersion:state.source?.vectorEditor?projectVectorEditorVersion:state.source?.re…` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-97AB5FA17D3B** · F5 · P0 · L[417](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L417) · `scallop` — CAM-scallop · fonte · `const occupied=tools;tools=tools.filter(tool=›operation==='bore'¦¦operation==='screwSeat'?tool.tool==='flat':['zContour','scallop'].includes(operation)?tool.tool==…` · I□ V□ F□ R□
- [ ] **OPR-9B777F58BA5B** · F5 · P0 · L[418](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L418) · `scallop` — CAM-scallop · fonte · `const parallel=['parallel','zContour','scallop'].includes(operation),preset=defaultLibraryTools()[parallel?1:0];` · I□ V□ F□ R□
- [ ] **OPR-CAA36C818057** · F5 · P0 · L[772](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L772) · `scallop` — CAM-scallop · fonte · `if(['zContour','scallop'].includes(operation))return tool.tool==='ball';` · I□ V□ F□ R□

## [src/ui/geometry-feedback.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js)

- [ ] **OPR-17AA3742E918** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L57) · `scallop` — CAM-scallop · fonte · `if(!['adaptive3d','zContour','scallop','parallel'].includes(operation))return;` · I□ V□ F□ R□
- [ ] **OPR-9BEAE0BA52F4** · F5 · P0 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/geometry-feedback.js#L75) · `scallop` — CAM-scallop · fonte · `if(id&&mode==='faces'&&['zContour','scallop'].includes(operation)){` · I□ V□ F□ R□

## [src/ui/lead-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js)

- [ ] **OPR-DEB75B19C548** · F5 · P0 · L[284](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L284) · `scallop` — CAM-scallop · fonte · `get('finish-scallop').hidden=operation!=='scallop';` · I□ V□ F□ R□

## [src/ui/operation-needs.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js)

- [ ] **OPR-0E022C7B725A** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js#L5) · `scallop` — CAM-scallop · fonte · `const z=p.operation==='zContour',scallop=p.operation==='scallop';` · I□ V□ F□ R□
- [ ] **OPR-FEC9E5A89C68** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js#L63) · `scallop` — CAM-scallop · fonte · `get('zSlopeMin').min=p.operation==='scallop'?'0':'1';` · I□ V□ F□ R□
- [ ] **OPR-75BC8B470578** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js#L64) · `scallop` — CAM-scallop · fonte · `get('zSlopeMax').max=p.operation==='scallop'?'85':'90';` · I□ V□ F□ R□
- [ ] **OPR-89DCC46A39EF** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js#L73) · `scallop` — CAM-scallop · fonte · `p.operation==='scallop'?'Escolha uma cavidade, faces ou uma região XY.':'Escolha uma cavidade, faces STEP ou uma região XY.';` · I□ V□ F□ R□

## [src/ui/region-picker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js)

- [ ] **OPR-7F71FB154CE7** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L8) · `scallop` — CAM-scallop · fonte · `if(vector¦¦!['adaptive3d','zContour','scallop','parallel','profile2d','chamfer','contours2d','adaptive2d'].includes(op))return [];` · I□ V□ F□ R□
- [ ] **OPR-98BA9386918C** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L9) · `scallop` — CAM-scallop · fonte · `const finish=op==='zContour'¦¦op==='scallop';` · I□ V□ F□ R□

## [src/ui/wall-preview.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/wall-preview.js)

- [ ] **OPR-4F7265D9A073** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/wall-preview.js#L5) · `scallop` — CAM-scallop · fonte · `const finishing=p=›p.operation==='zContour'¦¦p.operation==='scallop';` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-253A1FA34DCC** · F5 · P0 · L[438](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L438) · `scallop` — CAM-scallop · fonte · `['relief',{source:'relief',icon:'scallop'}],['trace',{source:'trace',icon:'trace'}]` · I□ V□ F□ R□
- [ ] **OPR-5E1C15574A38** · F5 · P0 · L[478](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L478) · `scallop` — CAM-scallop · fonte · `const indexedOperations=new Set(['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']);` · I□ V□ F□ R□
- [ ] **OPR-2C1FE7CDECE6** · F5 · P0 · L[521](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L521) · `scallop` — CAM-scallop · fonte · `for(const [op,label,image] of [['adaptive3d','Desbaste 3D','adaptive3d'],['parallel','Paralelo 3D','parallel'],['zContour','Contorno 3D em Z','zContour'],['scallop…` · I□ V□ F□ R□

## [tests/auto/2d/form-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs)

- [ ] **OPR-DC00A7705B57** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/form-operations.test.mjs#L110) · `scallop` — CAM-scallop · testes · `for(const operation of ['face','contours2d','adaptive2d','adaptive3d','scallop','vcarve'])` · I□ V□ F□ R□

## [tests/auto/2d/special-mill-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs)

- [ ] **OPR-BC972F234CCA** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs#L80) · `scallop` — CAM-scallop · testes · `for(const operation of ['adaptive2d','drill','photo','scallop','zContour','vcarve']){` · I□ V□ F□ R□

## [tests/auto/3d/barrel-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs)

- [ ] **OPR-6A2D5AB5AE64** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/barrel-operations.test.mjs#L100) · `scallop` — CAM-scallop · testes · `for(const operation of ['rough','contours2d','profile2d','face','trace','scallop','adaptive3d','adaptive2d'])` · I□ V□ F□ R□

## [tests/auto/3d/finishing-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-leads.test.mjs)

- [ ] **OPR-FD9B2FD84474** · F5 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-leads.test.mjs#L45) · `scallop` — CAM-scallop · testes · `const scallop={...base,operation:'scallop',top:.15,zPrecleared:true,zRegion:[[0,0],[16,12]],scallopHeight:.06,zSlopeMax:45};` · I□ V□ F□ R□

## [tests/auto/3d/finishing-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs)

- [ ] **OPR-8685CC777BD9** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs#L24) · `scallop` — CAM-scallop · testes · `const scallop={...base,operation:'scallop',zPrecleared:true,scallopHeight:.06,zSlopeMax:45};` · I□ V□ F□ R□

## [tests/auto/3d/scallop-refinement.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/scallop-refinement.test.mjs)

- [ ] **OPR-893341AE004A** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/scallop-refinement.test.mjs#L20) · `scallop` — CAM-scallop · testes · `const p={operation:'scallop',tool:'ball',diameter:2,flute:12,reach:26,step:.5,depth:.5,feed:800,plunge:150,rpm:15000,` · I□ V□ F□ R□

## [tests/auto/3d/scallop.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/scallop.test.mjs)

- [ ] **OPR-5D316A69D57F** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/scallop.test.mjs#L24) · `scallop` — CAM-scallop · testes · `const p={operation:'scallop',tool:'ball',diameter:2,flute:12,reach:26,step:.5,depth:.5,feed:800,plunge:150,rpm:15000,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining-cad.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs)

- [ ] **OPR-444B082E972C** · F5 · P0 · L[132](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs#L132) · `scallop` — CAM-scallop · testes · `const scallop=generate(pocketModel,{...selection,operation:'scallop',scallopHeight:.09,zSlopeMin:0,zSlopeMax:45,zPrecleared:true});` · I□ V□ F□ R□

## [tests/auto/core/operation-editing.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs)

- [ ] **OPR-3698DC4C24A6** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L25) · `scallop` — CAM-scallop · testes · `const nodes=new Map(),messages=[],strategies=['face','rough','adaptive3d','contours2d','parallel','zContour','scallop'].map(op=›({...element(),dataset:{op}}));` · I□ V□ F□ R□
- [ ] **OPR-A5E46DE33676** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L95) · `scallop` — CAM-scallop · testes · `c.startNewOperation('scallop',()=›{});c.$('discard-edit').click();` · I□ V□ F□ R□
- [ ] **OPR-BD33698CB161** · F5 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L112) · `scallop` — CAM-scallop · testes · `c.applyParameterInputs({...base,operation:'scallop',scallopHeight:.037,scallopRefine:true,zPrecleared:true,zSlopeMin:3,zSlopeMax:48,zRegion:[[1,1],[9,8]]});` · I□ V□ F□ R□
- [ ] **OPR-1D928AEF98E8** · F5 · P0 · L[459](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/operation-editing.test.mjs#L459) · `scallop` — CAM-scallop · testes · `for(const op of ['face','adaptive3d','contours2d','parallel','zContour','scallop']){` · I□ V□ F□ R□

## [tests/auto/kernel/link-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs)

- [ ] **OPR-4DF3B73925A0** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L66) · `scallop` — CAM-scallop · testes · `replay({...base,tool:'ball',operation:'scallop',shankDiameter:6,holderDiameter:19,reach:18,flute:6});` · I□ V□ F□ R□

## [tests/auto/manual/manual-localization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs)

- [ ] **OPR-884A6DAFD439** · F5 · P0 · L[160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L160) · `scallop` — CAM-scallop · testes · `for(const id of ['region-picker','workspace','simulation','photo','vcarve','trace','scallop','z-contour','roughing2d','roughing3d','vector','relief','rotary-setup'…` · I□ V□ F□ R□

## [tests/auto/projects/finishing-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs)

- [ ] **OPR-AF0B0F7F2001** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L16) · `scallop` — CAM-scallop · testes · `const model=plate(),ops=['parallel','zContour','scallop'];` · I□ V□ F□ R□
- [ ] **OPR-6A92E2AF26D9** · F5 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L60) · `scallop` — CAM-scallop · testes · `...(operation==='parallel'?{parallelAngle:0}:operation==='scallop'?{scallopHeight:.06,zSlopeMax:45}:{})});` · I□ V□ F□ R□
- [ ] **OPR-26F8D676FCBC** · F5 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L65) · `scallop` — CAM-scallop · testes · `if(operation==='scallop')for(const leads of [undefined,optimized])cases.push({...p,leads,scallopRefine:true});` · I□ V□ F□ R□
- [ ] **OPR-9FE5A216D8BB** · F5 · P0 · L[97](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L97) · `scallop` — CAM-scallop · testes · `for(const operation of ['zContour','scallop']){` · I□ V□ F□ R□
- [ ] **OPR-FDB50B60317F** · F5 · P0 · L[160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L160) · `scallop` — CAM-scallop · testes · `const p=parameters('scallop');` · I□ V□ F□ R□
- [ ] **OPR-9FE5A216D8BB-2** · F5 · P0 · L[189](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L189) · `scallop` — CAM-scallop · testes · `for(const operation of ['zContour','scallop']){` · I□ V□ F□ R□
- [ ] **OPR-2AB41CAE75ED** · F5 · P0 · L[207](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L207) · `scallop` — CAM-scallop · testes · `for(const [operation,tool] of [['zContour','ball'],['scallop','ball'],['parallel','barrel'],['parallel','form']]){` · I□ V□ F□ R□
- [ ] **OPR-B3F1861CE196** · F5 · P0 · L[226](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L226) · `scallop` — CAM-scallop · testes · `const p=parameters('scallop',{scallopRefine:true,top:1,marginX:2,marginY:2});` · I□ V□ F□ R□
- [ ] **OPR-9D73B37D9D98** · F5 · P0 · L[245](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L245) · `scallop` — CAM-scallop · testes · `const optimized=parameters('scallop');` · I□ V□ F□ R□

## [tests/auto/projects/operation-drafts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/operation-drafts.test.mjs)

- [ ] **OPR-C980999A6063** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/operation-drafts.test.mjs#L10) · `scallop` — CAM-scallop · testes · `shelf.restore(['zContour','scallop','parallel'].map(operation=›({parameters:{operation,zPrecleared:true,leads:{precleared:true}}})));` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-finish-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-project.test.mjs)

- [ ] **OPR-E91E4178512E** · F5 · P0 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-finish-project.test.mjs#L136) · `scallop` — CAM-scallop · testes · `for(const [key,value] of [['strategy','diagonal'],['prepared',1],['reverse','false'],['step',0],['scallop',null],` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-indexed-limits.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs)

- [ ] **OPR-F3CD6426E4D8** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs#L25) · `scallop` — CAM-scallop · testes · `for(const operation of ['face','contours2d','adaptive2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']){` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-4A2A21FE61E6** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L59) · `scallop` — CAM-scallop · testes · `for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-C18FD12D5FF7** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `scallop` — CAM-scallop · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-76A34AE53B1A** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `scallop` — CAM-scallop · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/slot-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs)

- [ ] **OPR-327134C86597** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs#L59) · `scallop` — CAM-scallop · testes · `for(const op of ['trace','profile2d','face','parallel','scallop','drill','vcarve','contours2d']){` · I□ V□ F□ R□
