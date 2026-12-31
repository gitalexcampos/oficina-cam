# Mapa operacoes · 3706 a 3947 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-A280440DD6C0** · F5 · P0 · L[970](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L970) · `screwSeat` — CAM-screwSeat · fonte · `const linearHelix=(result.p.operation==='bore'¦¦result.p.operation==='thread'¦¦result.p.operation==='screwSeat')&&!helixPostEnabled(post.id);` · I□ V□ F□ R□
- [ ] **OPR-EA5356CC8E96** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `screwSeat` — CAM-screwSeat · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-019011EAEA46** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `screwSeat` — CAM-screwSeat · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□

## [src/postprocessors/post-processors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js)

- [ ] **OPR-1FC33D5F4026** · F5 · P0 · L[192](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L192) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat')key=helixPostEnabled(post.id)&&!options.linearArcs?'helicalXY':'linearXYZ';` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-5CE259B7EAEB** · F5 · P0 · L[439](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L439) · `screwSeat` — CAM-screwSeat · fonte · `if(!program.operations.some(e=›e.result?.p?.pilotDiameter›0&&(needsDrillPilot(e.result.p)¦¦['bore','thread','screwSeat','tap'].includes(e.result.p.operation))))ret…` · I□ V□ F□ R□
- [ ] **OPR-405CA9BD40B5** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L443) · `screwSeat` — CAM-screwSeat · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(p.operation))continue;` · I□ V□ F□ R□
- [ ] **OPR-C402F356961D** · F5 · P0 · L[451](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L451) · `screwSeat` — CAM-screwSeat · fonte · `if(p.pilotDiameter›0&&earlier.length&&(needsDrillPilot(p)¦¦['bore','thread','screwSeat','tap'].includes(p.operation))&&!(p.operation==='thread'&&p.threadSide==='ex…` · I□ V□ F□ R□
- [ ] **OPR-45F49C9FB1AA** · F5 · P0 · L[452](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L452) · `screwSeat` — CAM-screwSeat · fonte · `const required=Math.max(stockFloor,p.operation==='tap'¦¦needsDrillPilot(p)?p.top-p.drillPilotDepth:p.operation==='screwSeat'?p.top-p.seatPilotDepth:limits.bottom+(…` · I□ V□ F□ R□

## [src/projects/configuration-cad-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js)

- [ ] **OPR-E3EE730B5307** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js#L94) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-BFBBD220BD5A** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `screwSeat` — CAM-screwSeat · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-2C4202175EAE** · F5 · P0 · L[597](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L597) · `screwSeat` — CAM-screwSeat · fonte · `if(out.operation==='screwSeat'){` · I□ V□ F□ R□
- [ ] **OPR-DFA07F93A9D8** · F5 · P0 · L[610](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L610) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(out.operation)){` · I□ V□ F□ R□
- [ ] **OPR-8BA5A4B5776B** · F5 · P0 · L[1523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1523) · `screwSeat` — CAM-screwSeat · fonte · `const version=operations.some(item=›item.parameters.photo?.finish)?projectPhotoFinishVersion:state.source?.vectorEditor?projectVectorEditorVersion:state.source?.re…` · I□ V□ F□ R□
- [ ] **OPR-BBB6DA3BC3C1** · F5 · P0 · L[1742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1742) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/setup-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js)

- [ ] **OPR-6F1ED58E3A35** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js#L108) · `screwSeat` — CAM-screwSeat · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(copy.operation)){` · I□ V□ F□ R□

## [src/simulation/simulation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js)

- [ ] **OPR-11C5188A464A** · F5 · P0 · L[371](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L371) · `screwSeat` — CAM-screwSeat · fonte · `if(!preparedDrill&&!['bore','thread','screwSeat'].includes(p.operation)¦¦!p.blankConfirmed¦¦!(p.pilotDiameter›0))return;` · I□ V□ F□ R□
- [ ] **OPR-F8240CE80CD9** · F5 · P0 · L[374](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L374) · `screwSeat` — CAM-screwSeat · fonte · `const bottom=Math.max(stock.bottom,preparedDrill?p.top-p.drillPilotDepth:p.operation==='screwSeat'?p.top-p.seatPilotDepth:limits.bottom-(p.operation==='thread'&&!e…` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-50BC55242995** · F5 · P0 · L[135](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L135) · `screwSeat` — CAM-screwSeat · fonte · `if(operation==='screwSeat')return tool?.seatType?kind===(tool.seatType==='countersink'?'vbit':'flat'):kind==='vbit'¦¦kind==='flat';` · I□ V□ F□ R□

## [src/tools/operation-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js)

- [ ] **OPR-F71D0103B857** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L16) · `screwSeat` — CAM-screwSeat · fonte · `if(operation==='screwSeat')return tool.tool===selected;` · I□ V□ F□ R□

## [src/tools/preset-library-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js)

- [ ] **OPR-A9DB779DAFDD** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L36) · `screwSeat` — CAM-screwSeat · fonte · `function currentOperation(){try{const parameters=getCurrent(),value=parameters?.operation;if(value==='screwSeat')return parameters.tool==='vbit'?'chamfer':'contour…` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-4CE9836569B6** · F5 · P0 · L[287](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L287) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='screwSeat')return p.tool==='vbit'?'chamfer':'contours2d';` · I□ V□ F□ R□
- [ ] **OPR-867A4636360C** · F5 · P0 · L[311](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L311) · `screwSeat` — CAM-screwSeat · fonte · `if(p.operation==='thread'¦¦p.operation==='bore'¦¦p.operation==='chamfer'¦¦p.operation==='screwSeat')return {label:record.name,changes:{feed:settings.feed,plunge:se…` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-9D697510122D** · F5 · P0 · L[375](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L375) · `screwSeat` — CAM-screwSeat · fonte · `if(operation==='screwSeat'&&subtype==='countersink'){` · I□ V□ F□ R□
- [ ] **OPR-716186C41749** · F5 · P0 · L[417](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L417) · `screwSeat` — CAM-screwSeat · fonte · `const occupied=tools;tools=tools.filter(tool=›operation==='bore'¦¦operation==='screwSeat'?tool.tool==='flat':['zContour','scallop'].includes(operation)?tool.tool==…` · I□ V□ F□ R□
- [ ] **OPR-2D1EFB72637B** · F5 · P0 · L[767](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L767) · `screwSeat` — CAM-screwSeat · fonte · `if(operation==='screwSeat')return isMillCompatible({...tool,seatType:getSeatType()},operation);` · I□ V□ F□ R□
- [ ] **OPR-B7DC5896408E** · F5 · P0 · L[776](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L776) · `screwSeat` — CAM-screwSeat · fonte · `if((isSpecialMill(tool)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦['tap','drill','bore','thread','chamfer','screwSeat'].includes(getOperat…` · I□ V□ F□ R□

## [src/ui/hole-milling-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js)

- [ ] **OPR-CF4AA48152BD** · F5 · P0 · L[90](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js#L90) · `screwSeat` — CAM-screwSeat · fonte · `if(op==='screwSeat'){delete values.radialCorrection;delete values.finishPasses;}` · I□ V□ F□ R□
- [ ] **OPR-684726459A58** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/hole-milling-ui.js#L109) · `screwSeat` — CAM-screwSeat · fonte · `const thread=op==='thread',bore=op==='bore',seat=op==='screwSeat',active=thread¦¦bore¦¦seat;` · I□ V□ F□ R□

## [src/ui/operation-draft-state.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js)

- [ ] **OPR-9E3969B49294** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js#L53) · `screwSeat` — CAM-screwSeat · fonte · `if(dxf&&!['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□

## [src/ui/screw-seat-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js)

- [ ] **OPR-BF9811B9018B** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L108) · `screwSeat` — CAM-screwSeat · fonte · `const panel=field('screw-seat-controls'),active=op==='screwSeat',pilot=field('pilotDiameter-field');` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-FFA7EEE9F16A** · F5 · P0 · L[479](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L479) · `screwSeat` — CAM-screwSeat · fonte · `const planarOperations=new Set([...indexedOperations,'trace','vcarve','bore','thread','chamfer','screwSeat','tap']);` · I□ V□ F□ R□
- [ ] **OPR-A6DDB991209D** · F5 · P0 · L[524](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L524) · `screwSeat` — CAM-screwSeat · fonte · `(menu,choose)=›[strategyButton(menu,'bore','Fresamento de furos','bore',choose),strategyButton(menu,'screwSeat','Alojamentos de parafusos','screwSeat',choose),stra…` · I□ V□ F□ R□
- [ ] **OPR-37EC87DE31D6** · F5 · P0 · L[527](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L527) · `screwSeat` — CAM-screwSeat · fonte · `holeGroup.hidden=!['drill','bore','thread','screwSeat','tap'].some(available);` · I□ V□ F□ R□
- [ ] **OPR-C115714E8D80** · F5 · P0 · L[528](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L528) · `screwSeat` — CAM-screwSeat · fonte · `holeGroup.querySelector('.ribbon-split-toggle').hidden=!available('bore')&&!available('thread')&&!available('screwSeat')&&!available('tap');` · I□ V□ F□ R□

## [tests/auto/2d/screw-seat-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat-project.test.mjs)

- [ ] **OPR-B87EBD34D14E** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat-project.test.mjs#L24) · `screwSeat` — CAM-screwSeat · testes · `const seat=seatType=›({...base,operation:'screwSeat',seatType,seatSize:'M6',seatTipOffset:.1,` · I□ V□ F□ R□

## [tests/auto/2d/screw-seat.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat.test.mjs)

- [ ] **OPR-DA5BBF84484B** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat.test.mjs#L12) · `screwSeat` — CAM-screwSeat · testes · `const cone={...defaultVBits()[2],operation:'screwSeat',seatType:'countersink',pilotDiameter:3.4,` · I□ V□ F□ R□
- [ ] **OPR-D95861F2905B** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat.test.mjs#L100) · `screwSeat` — CAM-screwSeat · testes · `assert.equal(r.p.operation,'screwSeat');` · I□ V□ F□ R□

## [tests/auto/manual/manual-posts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs)

- [ ] **OPR-4CDD9C7274EE** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs#L76) · `screwSeat` — CAM-screwSeat · testes · `for(const feature of ['bore','thread','screwSeat'])assert.equal(op(feature),'ok');` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-2C21B0656370** · F5 · P0 · L[635](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L635) · `screwSeat` — CAM-screwSeat · testes · `for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){` · I□ V□ F□ R□

## [tests/browser/screw-seat-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/screw-seat-browser.cjs)

- [ ] **OPR-3F65B14D46E1** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/screw-seat-browser.cjs#L18) · `screwSeat` — CAM-screwSeat · testes · `await page.locator('#ribbon-holes-menu [data-cam-help="screwSeat"]').click();` · I□ V□ F□ R□

## [src-tauri/src/lib.rs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/lib.rs)

- [ ] **OPR-E036C34F67C1** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/lib.rs#L85) · `tap` — CAM-tap · fonte · `"gcode" =› (["CNC program", "programa CNC", "programa CNC", "CNC-Programm", "programma CNC", "programme CNC", "программа ЧПУ", "CNC programı", "program CNC", "CNC …` · I□ V□ F□ R□
- [ ] **OPR-F1F70013415B** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/lib.rs#L93) · `tap` — CAM-tap · fonte · `"export" =› (["Oficina CAM file", "arquivo do Oficina CAM", "archivo de Oficina CAM", "Oficina CAM-Datei", "file di Oficina CAM", "fichier Oficina CAM", "файл Ofic…` · I□ V□ F□ R□

## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **OPR-80C09BF196E9** · F5 · P0 · L[411](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L411) · `tap` — CAM-tap · fonte · `if(operation==='tap')Object.assign(p,readTapping(),{areaMode:'stock',allowance:0,drillHoles:structuredClone(drillHoles)});` · I□ V□ F□ R□
- [ ] **OPR-F3B717529428** · F5 · P0 · L[434](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L434) · `tap` — CAM-tap · fonte · `if(stockBase)stockBase.hidden=stockBase.disabled=!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-0AA19F9A2D7C** · F5 · P0 · L[435](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L435) · `tap` — CAM-tap · fonte · `if((!model.dxf¦¦['drill','bore','thread','screwSeat','tap'].includes(operation))&&$('limitBottomRef').value==='stock-bottom')$('limitBottomRef').value='model-botto…` · I□ V□ F□ R□
- [ ] **OPR-975A35539412** · F5 · P0 · L[441](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L441) · `tap` — CAM-tap · fonte · `ref.value=model.dxf&&!['drill','bore','thread','screwSeat','tap'].includes(operation)?'stock-bottom':'model-bottom';` · I□ V□ F□ R□
- [ ] **OPR-67D378CA71A3** · F5 · P0 · L[485](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L485) · `tap` — CAM-tap · fonte · `if(operation!=='tap')syncCuttingParameters({feed:$('feed'),rpm:$('rpm'),flutes:$('flutes'),tooth:$('feedPerTooth'),diameter:$('diameter'),vc:$('cuttingSpeed'),oper…` · I□ V□ F□ R□
- [ ] **OPR-3CB38A324550** · F5 · P0 · L[494](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L494) · `tap` — CAM-tap · fonte · `if(flutesField)flutesField.hidden=operation==='tap'&&$('tapKind').value==='form';` · I□ V□ F□ R□
- [ ] **OPR-9F514C710C85** · F5 · P0 · L[520](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L520) · `tap` — CAM-tap · fonte · `$(key).required=p.tool==='tap'¦¦p.tool==='threadMill'¦¦undercut¦¦faceMill¦¦lateral¦¦p.tool==='form'&&['parallel','zContour'].includes(operation);` · I□ V□ F□ R□
- [ ] **OPR-92CAEEF09000** · F5 · P0 · L[528](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L528) · `tap` — CAM-tap · fonte · `$('tool-length-hint').hidden=$('tool-reach-geometry-hint').hidden=undercut¦¦lateral¦¦p.tool==='threadMill'¦¦p.tool==='tap';` · I□ V□ F□ R□
- [ ] **OPR-DC0698A67A29** · F5 · P0 · L[574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L574) · `tap` — CAM-tap · fonte · `$('pathControl').value='continuous';$('meshMode').value='adaptive';$('mesh-tolerance-field').hidden=operation==='trace';$('resolution-field').hidden=['face','threa…` · I□ V□ F□ R□
- [ ] **OPR-6A7182CD6BA4** · F5 · P0 · L[736](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L736) · `tap` — CAM-tap · fonte · `for(const b of document.querySelectorAll('[data-op]'))b.onclick=event=›{if(event?.isTrusted&&(editingDirty¦¦draftPending)&&b.dataset.op!==operation&&!(operation===…` · I□ V□ F□ R□
- [ ] **OPR-1525B3AAD073** · F5 · P0 · L[809](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L809) · `tap` — CAM-tap · fonte · `const context=p.rotaryFinish?surfaceContext(p,editingId):{...(typeof rotary!=='undefined'&&rotary?indexedContext(p,editingId):prepareMachiningContext(p,history?[..…` · I□ V□ F□ R□
- [ ] **OPR-E2CC34690056** · F5 · P0 · L[877](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L877) · `tap` — CAM-tap · fonte · `if(changed&&dirty&&typeof operation!=='undefined'&&operation==='tap')updateDrillingUI();` · I□ V□ F□ R□
- [ ] **OPR-DC757BE09742** · F5 · P0 · L[1175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1175) · `tap` — CAM-tap · fonte · `if(model.dxf&&!['vcarve','trace','profile2d','chamfer','contours2d','adaptive2d','drill','bore','thread','screwSeat','tap'].includes(op)){status('Escolha uma opera…` · I□ V□ F□ R□
- [ ] **OPR-C904D7C92C8D** · F5 · P0 · L[1212](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1212) · `tap` — CAM-tap · fonte · `if(op==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-98E595E7309C** · F5 · P0 · L[1233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1233) · `tap` — CAM-tap · fonte · `for(const id of ['tool','diameter','taperAngle','flute','flutes','feed','plunge','rpm'])$(id).value=String(tool[id]??(['drill','tap'].includes(op)&&['feed','rpm','…` · I□ V□ F□ R□
- [ ] **OPR-2409B1442B44** · F5 · P0 · L[1242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1242) · `tap` — CAM-tap · fonte · `$('allowance').value=['vcarve','trace','parallel','contours2d','profile2d','face','zContour','scallop','bore','thread','chamfer','screwSeat','tap'].includes(op)?'0…` · I□ V□ F□ R□
- [ ] **OPR-C67F0A001C5E** · F5 · P0 · L[1361](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1361) · `tap` — CAM-tap · fonte · `if(p.operation==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-77EC9E25AABC** · F5 · P0 · L[1431](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1431) · `tap` — CAM-tap · fonte · `if($('operation-coolant'))$('operation-coolant').value=entry.coolant??'';$('operation-name').value=entry.name;$('tool-number').value=entry.toolNumber??'';if(result…` · I□ V□ F□ R□
- [ ] **OPR-8A6D4E6ECE89** · F5 · P0 · L[1642](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1642) · `tap` — CAM-tap · fonte · `$('profile-fields').hidden=!active;$('profile-geometry').hidden=!active;$('common-area-fields').hidden=['drill','bore','thread','screwSeat','tap'].includes(operati…` · I□ V□ F□ R□
- [ ] **OPR-AC50DF6470E2** · F5 · P0 · L[1891](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1891) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&pickingArea&&typeof drillHoles!=='undefined')$('area-message').textContent='Clique na aresta de…` · I□ V□ F□ R□
- [ ] **OPR-EFEA23291AB0** · F5 · P0 · L[2081](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2081) · `tap` — CAM-tap · fonte · `const drill=operation==='drill',milling=operation==='tap'¦¦operation==='bore'¦¦operation==='thread'¦¦operation==='screwSeat';` · I□ V□ F□ R□
- [ ] **OPR-CEE204F756A2** · F5 · P0 · L[2095](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2095) · `tap` — CAM-tap · fonte · `if(typeof updateTappingUI==='function')updateTappingUI(operation==='tap',currentLimits,selectedMachine,selectedPostProcessor);` · I□ V□ F□ R□
- [ ] **OPR-04485AA6D563** · F5 · P0 · L[2096](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2096) · `tap` — CAM-tap · fonte · `for(const option of $('tool').options)option.hidden=option.disabled=vertical?option.value!=='flat':operation==='tap'?option.value!=='tap':option.value==='tap'?true…` · I□ V□ F□ R□
- [ ] **OPR-EA6A88B40E03** · F5 · P0 · L[2098](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2098) · `tap` — CAM-tap · fonte · `$('limit-bottom-title').textContent=operation==='tap'?'Z de inversão da ponta':operation==='screwSeat'?'Limite de segurança da ponta':drill&&!flatDrill?'Profundida…` · I□ V□ F□ R□
- [ ] **OPR-9D5818CC8CDC** · F5 · P0 · L[2101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2101) · `tap` — CAM-tap · fonte · `$('feed-label').textContent=operation==='tap'?'Avanço sincronizado · mm/min':drill?'Avanço de furação · mm/min':'Avanço · mm/min';` · I□ V□ F□ R□
- [ ] **OPR-F3BEE69B5519** · F5 · P0 · L[2123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2123) · `tap` — CAM-tap · fonte · `remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remover centro XY');remove.onclick=()=›{drillHoles.splice(index,1);$(operation==='tap…` · I□ V□ F□ R□
- [ ] **OPR-EBEAA3D2402F** · F5 · P0 · L[2137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2137) · `tap` — CAM-tap · fonte · `if(operation==='tap')$('tapConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-14C5157C63D4** · F5 · P0 · L[2158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2158) · `tap` — CAM-tap · fonte · `heights.hidden=operation==='tap'¦¦operation==='screwSeat'¦¦operation==='drill'&&drillKindForCycle($('drillCycle').value)!=='twist'¦¦details.hidden¦¦!drillHoles.som…` · I□ V□ F□ R□
- [ ] **OPR-8CDB062B897A** · F5 · P0 · L[2184](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2184) · `tap` — CAM-tap · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(operation)¦¦!(model.assemblyParts?hasAssemblySTEP():projectSource?.step))throw Error('Selecione somente fu…` · I□ V□ F□ R□
- [ ] **OPR-EBEAA3D2402F-2** · F5 · P0 · L[2210](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2210) · `tap` — CAM-tap · fonte · `if(operation==='tap')$('tapConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-849CE1782C51** · F5 · P0 · L[2225](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2225) · `tap` — CAM-tap · fonte · `$(operation==='tap'?'tapConfirmed':'blankConfirmed').checked=false;invalidate();` · I□ V□ F□ R□
- [ ] **OPR-BC35CBA5CE14** · F5 · P0 · L[2768](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2768) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(operation)&&!simActive&&!simulationPanelOpen&&!pickingZero)drawDrillHoles(project,line);` · I□ V□ F□ R□
- [ ] **OPR-EBEAA3D2402F-3** · F5 · P0 · L[2950](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2950) · `tap` — CAM-tap · fonte · `if(operation==='tap')$('tapConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-D81389AAA0C7** · F5 · P0 · L[2953](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2953) · `tap` — CAM-tap · fonte · `return p.operation==='tap'?{...e,parameters:{...p,blankConfirmed:false},result:null,staleReason:'A máquina mudou. Recalcule o rosqueamento com macho.'}:e;` · I□ V□ F□ R□
- [ ] **OPR-9303AA936C20** · F5 · P0 · L[2961](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2961) · `tap` — CAM-tap · fonte · `if(operation==='tap')updateDrillingUI();` · I□ V□ F□ R□
- [ ] **OPR-68A8B8E6BF85** · F5 · P0 · L[3163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3163) · `tap` — CAM-tap · fonte · `else if(select&&pickingArea){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(zRegionPicking)pickZRegionAt(x,y);else if(['drill','bor…` · I□ V□ F□ R□
- [ ] **OPR-47F691711271** · F5 · P0 · L[3223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3223) · `tap` — CAM-tap · fonte · `if((operation==='tap')!==(tool.tool==='tap'))throw Error('Use um macho em uma montagem de três eixos.');` · I□ V□ F□ R□
- [ ] **OPR-B5C4E5C82488** · F5 · P0 · L[3224](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3224) · `tap` — CAM-tap · fonte · `if(operation==='tap')fillTapping({...tool,drillRetract:$('tapRetract').valueAsNumber});` · I□ V□ F□ R□
- [ ] **OPR-2FC95AA13567** · F5 · P0 · L[3244](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3244) · `tap` — CAM-tap · fonte · `for(const id of ['tool','diameter','taperAngle','flute','flutes','feed','plunge','rpm'])$(id).value=String(tool[id]??(['drill','tap'].includes(operation)&&['feed',…` · I□ V□ F□ R□
- [ ] **OPR-13C3238E1ADB** · F5 · P0 · L[3269](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3269) · `tap` — CAM-tap · fonte · `getCurrent:()=›({...($('tool').value==='tap'?copyTapProfile(readTapping()):{}),...($('tool').value==='threadMill'?readThreadTool():{}),...($('tool').value==='form'…` · I□ V□ F□ R□
- [ ] **OPR-89CCB8DD19A7** · F5 · P0 · L[3358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3358) · `tap` — CAM-tap · fonte · `const allowed=operation==='tap'?['rpm']:['bore','thread','chamfer','screwSeat'].includes(operation)?['feed','rpm','plunge']:operation==='drill'?['feed','rpm',...([…` · I□ V□ F□ R□
- [ ] **OPR-EBEAA3D2402F-4** · F5 · P0 · L[3364](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3364) · `tap` — CAM-tap · fonte · `if(operation==='tap')$('tapConfirmed').checked=false;` · I□ V□ F□ R□
- [ ] **OPR-24B164A2A3F1** · F5 · P0 · L[3368](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3368) · `tap` — CAM-tap · fonte · `toolReachUI=initToolReachUI({getMachine:()=›selectedMachine,getModel:()=›model,getTools:()=›readToolLibrary(appStorage()).filter(tool=›!['tap','threadMill','vbit',…` · I□ V□ F□ R□
- [ ] **OPR-15E6D3E17856** · F5 · P0 · L[3385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L3385) · `tap` — CAM-tap · fonte · `if(['trace','drill','bore','thread','screwSeat','tap','chamfer'].includes(op))return true;` · I□ V□ F□ R□
- [ ] **OPR-F97ED14A047E** · F5 · P0 · L[4512](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4512) · `tap` — CAM-tap · fonte · `for(const draft of drafts){try{const p=draft.parameters,candidate={...(p.tool==='tap'?copyTapProfile(p):{}),...(p.tool==='threadMill'?Object.fromEntries(threadRefe…` · I□ V□ F□ R□
- [ ] **OPR-26D6311E7427** · F5 · P0 · L[4586](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L4586) · `tap` — CAM-tap · fonte · `const context=p.rotaryFinish?surfaceContext(p,run.currentId,!!run.control):{...(typeof rotary!=='undefined'&&rotary?indexedContext(p,run.currentId):prepareMachinin…` · I□ V□ F□ R□
- [ ] **OPR-6F4C59D33273** · F5 · P0 · L[5511](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5511) · `tap` — CAM-tap · fonte · `if(typeof initTappingUI==='function')initTappingUI({active:()=›operation==='tap',invalidate,useLinuxCNC:()=›{` · I□ V□ F□ R□
- [ ] **OPR-8523BF21294A** · F5 · P0 · L[5519](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5519) · `tap` — CAM-tap · fonte · `review.onclick=()=›{const reviewLeads=typeof leadUI!=='undefined'&&leadUI?.reviewMessage?.();if(reviewLeads){status(reviewLeads,'error');return;}const p=readParame…` · I□ V□ F□ R□

## [src/assembly/assembly-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js)

- [ ] **OPR-7782C08B689E** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L163) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□
- [ ] **OPR-931D6DAB46E6** · F5 · P0 · L[228](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L228) · `tap` — CAM-tap · fonte · `if(op==='chamfer'&&mode==='model-lines'¦¦mode==='cad-profile'¦¦mode==='cad-pocket'¦¦['drill','bore','thread','screwSeat','tap'].includes(op)¦¦op==='zContour'¦¦mode…` · I□ V□ F□ R□
- [ ] **OPR-CDBBB390FD28** · F5 · P0 · L[481](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-machining.js#L481) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation))result.assemblyDrillParts=selected.map(({id,min,max})=›({id,min:min.slice(),max:max.slice()}));` · I□ V□ F□ R□

## [src/assembly/assembly-targets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js)

- [ ] **OPR-DCB3822F8069** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L96) · `tap` — CAM-tap · fonte · `if(layout&&!whole&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation())){` · I□ V□ F□ R□
- [ ] **OPR-7C02F90909A1** · F5 · P0 · L[127](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-targets.js#L127) · `tap` — CAM-tap · fonte · `const useBounds=doc.getElementById('areaMode')?.value==='stock'&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation());` · I□ V□ F□ R□

## [src/cam/2d/tapping.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/tapping.js)

- [ ] **OPR-15162DCDB344** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/tapping.js#L14) · `tap` — CAM-tap · fonte · `if(p.operation!=='tap'¦¦p.tool!=='tap'¦¦(p.areaMode??'stock')!=='stock'¦¦p.rotaryAngle!==undefined¦¦p.rotaryFinish¦¦p.cylinderTrace¦¦p.threadStarts!==undefined&&p.…` · I□ V□ F□ R□

## [src/cam/3d/rest-stock.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js)

- [ ] **OPR-0A9477AA6A9F** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js#L22) · `tap` — CAM-tap · fonte · `const special=previousOperations.some(entry=›entry?.result?.p?.tool==='tap'¦¦hasSpecialDrillProfile(entry?.result?.p)¦¦entry?.result?.formProgram¦¦isSpecialMill(en…` · I□ V□ F□ R□
- [ ] **OPR-600763C84EA7** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js#L29) · `tap` — CAM-tap · fonte · `if((!isSpecialMill(tool)&&!(tool.tool==='tap'&&tool.operation==='tap')&&!['flat','ball','tapered-ball','drill','vbit'].includes(tool.tool))¦¦![tool.diameter,tool.f…` · I□ V□ F□ R□
- [ ] **OPR-16FCE07AB9E6** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/rest-stock.js#L80) · `tap` — CAM-tap · fonte · `const tap=result.p.tool==='tap';` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-1ADCD8FD098F** · F5 · P0 · L[196](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L196) · `tap` — CAM-tap · fonte · `if(p.operation==='tap'¦¦p.tool==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-F7C0102E901C** · F5 · P0 · L[275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L275) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation)&&requestedTop‹p.top-1e-9)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele…` · I□ V□ F□ R□
- [ ] **OPR-DDE6865EE7EC** · F5 · P0 · L[277](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L277) · `tap` — CAM-tap · fonte · `const top=oz+(['drill','bore','thread','screwSeat','tap'].includes(p.operation)¦¦isVerticalProfile(p)?Math.ceil((requestedTop-oz)*1000-1e-8):Math.floor((requestedT…` · I□ V□ F□ R□
- [ ] **OPR-6E336E84F409** · F5 · P0 · L[909](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L909) · `tap` — CAM-tap · fonte · `if(result.p.operation==='tap'¦¦result.p.tool==='tap'¦¦result.tapping)` · I□ V□ F□ R□
- [ ] **OPR-1FC9A2729FAE** · F5 · P0 · L[927](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L927) · `tap` — CAM-tap · fonte · `if(result.p.operation==='tap'¦¦result.p.tool==='tap'¦¦result.tapping){` · I□ V□ F□ R□
- [ ] **OPR-BEE591FB724A** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `tap` — CAM-tap · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□
- [ ] **OPR-529198F85339** · F5 · P0 · L[1531](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1531) · `tap` — CAM-tap · fonte · `let result=chamfer?generateChamfer(model,p,chamferContext,chamferEdges(model,p,chamferContext)):scallop?generateScallop(model,p,{origin:resolveOrigin(model.size,p)…` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-C232FA47CD7B** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `tap` — CAM-tap · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□
- [ ] **OPR-B9B83E1E5A63** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · `tap` — CAM-tap · fonte · `‹section›‹h2›‹b›05‹/b› Ferramenta e corte‹/h2›‹div id="material-presets"›‹/div›‹input id="libraryToolId" type="hidden" value=""›‹label›Geometria‹select id="tool" a…` · I□ V□ F□ R□

## [src/machines/machine-tool.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/machines/machine-tool.js)

- [ ] **OPR-55334865B847** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/machines/machine-tool.js#L13) · `tap` — CAM-tap · fonte · `if(result.p?.operation==='tap'&&(!result.tapping?.key¦¦result.tapping.key!==tappingMachineKey(machine)))return false;` · I□ V□ F□ R□

## [src/postprocessors/cps-api.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js)

- [ ] **OPR-E0F08641B6CC** · F5 · P0 · L[294](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js#L294) · `tap` — CAM-tap · fonte · `if(s.operation==='tap'¦¦s.toolType==='tap'¦¦s.tapping)unsupported('tapping cycle');` · I□ V□ F□ R□

## [src/postprocessors/custom-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js)

- [ ] **OPR-C9D0AC115793** · F5 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js#L115) · `tap` — CAM-tap · fonte · `if(q.operation==='tap'¦¦r.tapping¦¦q.tool==='tap')problem('G33.1');` · I□ V□ F□ R□

## [src/postprocessors/post-processors.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js)

- [ ] **OPR-6EFCF19F6285** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L14) · `tap` — CAM-tap · fonte · `Object.freeze({id:'mach3',name:'Mach3',manualPause:true,extension:'tap',supportsToolChanges:true,indexed:true,inverseTime:true}),` · I□ V□ F□ R□
- [ ] **OPR-09AE9983B42F** · F5 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L17) · `tap` — CAM-tap · fonte · `Object.freeze({id:'mach4',adaptMotion:true,name:'Mach4',extension:'tap',supportsToolChanges:true,indexed:true,inverseTime:true}),` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-E250414E4AD4** · F5 · P0 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L163) · `tap` — CAM-tap · fonte · `export function toolSignature(p){return [p.tool,p.diameter,p.flute,getToolReach(p),p.flutes??2,...(p.tool==='tap'?[p.tapKind,p.threadPitch,p.threadHand,p.tapLeadLe…` · I□ V□ F□ R□
- [ ] **OPR-1B302FD6FFCC** · F5 · P0 · L[313](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L313) · `tap` — CAM-tap · fonte · `if(entry.result.p.operation==='tap'¦¦entry.result.p.tool==='tap'¦¦entry.result.tapping){` · I□ V□ F□ R□
- [ ] **OPR-07FC28F0F0AA** · F5 · P0 · L[439](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L439) · `tap` — CAM-tap · fonte · `if(!program.operations.some(e=›e.result?.p?.pilotDiameter›0&&(needsDrillPilot(e.result.p)¦¦['bore','thread','screwSeat','tap'].includes(e.result.p.operation))))ret…` · I□ V□ F□ R□
- [ ] **OPR-B37486614038** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L443) · `tap` — CAM-tap · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(p.operation))continue;` · I□ V□ F□ R□
- [ ] **OPR-E5A3796FA255** · F5 · P0 · L[450](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L450) · `tap` — CAM-tap · fonte · `if(p.operation==='tap'&&earlier.some(cut=›cut.tapped))throw Error('Há centros de furação repetidos.');` · I□ V□ F□ R□
- [ ] **OPR-B569C6438000** · F5 · P0 · L[451](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L451) · `tap` — CAM-tap · fonte · `if(p.pilotDiameter›0&&earlier.length&&(needsDrillPilot(p)¦¦['bore','thread','screwSeat','tap'].includes(p.operation))&&!(p.operation==='thread'&&p.threadSide==='ex…` · I□ V□ F□ R□
- [ ] **OPR-07D3A2724909** · F5 · P0 · L[452](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L452) · `tap` — CAM-tap · fonte · `const required=Math.max(stockFloor,p.operation==='tap'¦¦needsDrillPilot(p)?p.top-p.drillPilotDepth:p.operation==='screwSeat'?p.top-p.seatPilotDepth:limits.bottom+(…` · I□ V□ F□ R□
- [ ] **OPR-6B36414E4858** · F5 · P0 · L[464](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L464) · `tap` — CAM-tap · fonte · `if(p.operation==='tap')earlier.push({tapped:true,diameter:p.diameter,bottom:limits.bottom});` · I□ V□ F□ R□
- [ ] **OPR-7F1D028A6945** · F5 · P0 · L[502](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L502) · `tap` — CAM-tap · fonte · `const taps=program.operations.filter(({result})=›result.p.operation==='tap'¦¦result.p.tool==='tap'¦¦result.tapping);` · I□ V□ F□ R□

## [src/postprocessors/safe-retract.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/safe-retract.js)

- [ ] **OPR-D831E6B40298** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/safe-retract.js#L23) · `tap` — CAM-tap · fonte · `!isUndercutTool(p)&&!isLateralForm(p)&&!p.cylinderTrace&&!p.rotaryFinish&&p.operation!=='tap'&&p.tool!=='tap';` · I□ V□ F□ R□

## [src/projects/configuration-cad-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js)

- [ ] **OPR-BE4C989F1B61** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js#L94) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-B50F7C9146C4** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `tap` — CAM-tap · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-FE389F821D79** · F5 · P0 · L[595](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L595) · `tap` — CAM-tap · fonte · `if((out.operation==='tap')!==(out.tool==='tap')¦¦out.operation==='tap'&&budget.rotary)throw Error('Use um macho em uma montagem de três eixos.');` · I□ V□ F□ R□
- [ ] **OPR-A34DD77E617A** · F5 · P0 · L[596](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L596) · `tap` — CAM-tap · fonte · `if(out.operation==='tap'&&!draft)validateTapGeometry(out);` · I□ V□ F□ R□
- [ ] **OPR-7C0F2ECF69B2** · F5 · P0 · L[610](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L610) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(out.operation)){` · I□ V□ F□ R□
- [ ] **OPR-0FD9ED972D38** · F5 · P0 · L[1523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1523) · `tap` — CAM-tap · fonte · `const version=operations.some(item=›item.parameters.photo?.finish)?projectPhotoFinishVersion:state.source?.vectorEditor?projectVectorEditorVersion:state.source?.re…` · I□ V□ F□ R□
- [ ] **OPR-6EB5E3EEF8C7** · F5 · P0 · L[1742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1742) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/setup-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js)

- [ ] **OPR-99F22C49B461** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js#L108) · `tap` — CAM-tap · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(copy.operation)){` · I□ V□ F□ R□

## [src/safety/fixtures.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixtures.js)

- [ ] **OPR-EBB8ECA7BC4F** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixtures.js#L84) · `tap` — CAM-tap · fonte · `if(!p¦¦(!isUndercutTool(p)&&!isSpecialMill(p)&&!['flat','ball','tapered-ball','drill','vbit','threadMill','tap'].includes(p.tool))¦¦!positive(p.diameter)¦¦!positiv…` · I□ V□ F□ R□
- [ ] **OPR-058A2625276A** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixtures.js#L89) · `tap` — CAM-tap · fonte · `if(p.tool==='tap')components[0].tap=true;` · I□ V□ F□ R□
- [ ] **OPR-F6D3AC5C72C8** · F5 · P0 · L[224](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixtures.js#L224) · `tap` — CAM-tap · fonte · `const kernel=hasSpecialDrillProfile(p)¦¦p.tool==='tap'¦¦p.tool==='threadMill'¦¦isUndercutTool(p)¦¦isSpecialMill(p)?null:createFixtureKernel(fixtures);` · I□ V□ F□ R□
- [ ] **OPR-85906C14AF12** · F5 · P0 · L[246](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixtures.js#L246) · `tap` — CAM-tap · fonte · `if(kernel&&!hasSpecialDrillProfile(p)&&p.tool!=='tap'&&p.tool!=='threadMill'&&!isUndercutTool(p)&&!isSpecialMill(p))geometry.handle=kernel.tool(p,geometry.componen…` · I□ V□ F□ R□

## [src/simulation/simulation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js)

- [ ] **OPR-5D77C919DBE4** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L79) · `tap` — CAM-tap · fonte · `const synchronizedFeed=p.operation==='tap'?tapFeed(p):null;` · I□ V□ F□ R□
- [ ] **OPR-B2E6ADBE4D06** · F5 · P0 · L[370](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L370) · `tap` — CAM-tap · fonte · `const preparedDrill=p.operation==='tap'¦¦p.operation==='drill'&&['ream','countersink'].includes(p.drillCycle);` · I□ V□ F□ R□
- [ ] **OPR-4E689EA38694** · F5 · P0 · L[523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L523) · `tap` — CAM-tap · fonte · `if(p.tool==='tap')return;` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-C700029151C4** · F5 · P0 · L[133](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L133) · `tap` — CAM-tap · fonte · `if(operation==='tap'¦¦kind==='tap')return operation==='tap'&&kind==='tap';` · I□ V□ F□ R□
- [ ] **OPR-62B87B8CBA43** · F5 · P0 · L[337](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L337) · `tap` — CAM-tap · fonte · `if(p.tool==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-4D96FDDC93C7** · F5 · P0 · L[366](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L366) · `tap` — CAM-tap · fonte · `if(p.tool==='tap')return validateTapGeometry(p);` · I□ V□ F□ R□
- [ ] **OPR-050D4C63FFB4** · F5 · P0 · L[410](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L410) · `tap` — CAM-tap · fonte · `export function cutterLabel(p){return p.tool==='tap'?(p.tapKind==='form'?'Macho de conformação':'Macho de corte'):p.tool==='threadMill'?'Fresa de rosca':p.tool==='…` · I□ V□ F□ R□
- [ ] **OPR-B1DF52E933CB** · F5 · P0 · L[422](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L422) · `tap` — CAM-tap · fonte · `if(p.tool==='tap')return '('+ncToolName(p.tool,language??'pt')+' D'+dim(p.diameter)+' / P'+dim(p.threadPitch)+' / '+(p.threadHand==='left'?'LH':'RH')+')';` · I□ V□ F□ R□

## [src/tools/operation-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js)

- [ ] **OPR-CADA8B71620C** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L14) · `tap` — CAM-tap · fonte · `if((operation==='tap')!==(tool.tool==='tap'))return false;` · I□ V□ F□ R□
- [ ] **OPR-BC42856FD53E** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L15) · `tap` — CAM-tap · fonte · `if(operation==='tap')return true;` · I□ V□ F□ R□

## [src/tools/preset-library-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js)

- [ ] **OPR-EE47CE1C4F5B** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L28) · `tap` — CAM-tap · fonte · `const isTap=()=›draft?.referenceCutter.tool==='tap';` · I□ V□ F□ R□
- [ ] **OPR-5CAAB5035FBC** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L93) · `tap` — CAM-tap · fonte · `(tool.tool==='tap'&&JSON.stringify(presetReferenceCutter(tool))!==JSON.stringify(draft.referenceCutter))¦¦` · I□ V□ F□ R□
- [ ] **OPR-069CF395CC2C** · F5 · P0 · L[144](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L144) · `tap` — CAM-tap · fonte · `const reference=tool.tool==='tap'?{rpm:null}:source?.operations[operation]?presetOperationSettings(source,operation):drill?{feed:tool.feed,rpm:tool.rpm,drillPeck:n…` · I□ V□ F□ R□
- [ ] **OPR-0333B5A17809** · F5 · P0 · L[145](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L145) · `tap` — CAM-tap · fonte · `const seed={...reference};for(const key of tool.tool==='tap'?[]:drill?['feed','rpm']:presetLibraryUIRates)if(!Number.isFinite(seed[key])¦¦seed[key]‹=0)seed[key]=to…` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-DC961FC84C9F** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L18) · `tap` — CAM-tap · fonte · `export function rateOnlyPresetTool(tool){return tool==='tap'¦¦tool==='threadMill'¦¦chamferPresetKind(tool);}` · I□ V□ F□ R□
- [ ] **OPR-F9D0E3B31D7C** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L20) · `tap` — CAM-tap · fonte · `if(tool==='tap')return ['tap'];` · I□ V□ F□ R□
- [ ] **OPR-8331EE557917** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L24) · `tap` — CAM-tap · fonte · `return Object.keys(PRESET_OPERATION_NAMES).filter(operation=›!['drill','thread','tap','chamfer'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-C0FE95431113** · F5 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L51) · `tap` — CAM-tap · fonte · `if(tool.tool==='tap')Object.assign(cutter,copyTapProfile(tool),{shankDiameter:tool.shankDiameter});` · I□ V□ F□ R□
- [ ] **OPR-B14E142FA69A** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L94) · `tap` — CAM-tap · fonte · `function presetLibraryComplete(record){return [record,...Object.values(record.operations)].every(settings=›(record.referenceCutter.tool==='tap'?['rpm']:record.refe…` · I□ V□ F□ R□
- [ ] **OPR-ED6F6932FF1C** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L98) · `tap` — CAM-tap · fonte · `if(!Object.hasOwn(['tap','drill'].includes(input.referenceCutter?.tool)?drillingPresetMaterials:presetLibraryMaterials,input.material)&&!(typeof input.material==='…` · I□ V□ F□ R□
- [ ] **OPR-F95F8E60771E** · F5 · P0 · L[102](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L102) · `tap` — CAM-tap · fonte · `const settingKeys=kind==='tap'?['rpm']:ratesOnly?['feed','plunge','rpm']:drill?['feed','rpm','drillPeck']:presetLibrarySettingKeys;` · I□ V□ F□ R□
- [ ] **OPR-A674BB3DEA6C** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L103) · `tap` — CAM-tap · fonte · `const readSettings=kind==='tap'?tapPresetSettings:ratesOnly?rateOnlyPresetSettings:drill?drillPresetSettings:presetLibrarySettings;` · I□ V□ F□ R□
- [ ] **OPR-4704F78FBBE6** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L117) · `tap` — CAM-tap · fonte · `const extraKeys=kind==='tap'?[...tapProfileKeys,'shankDiameter']:thread?threadReferenceKeys:drill?drillProfileKeys:kind==='vbit'?['shankDiameter','vAngle','tipDiam…` · I□ V□ F□ R□
- [ ] **OPR-B0DB799B4944** · F5 · P0 · L[122](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L122) · `tap` — CAM-tap · fonte · `if(kind==='tap')for(const {rpm} of [record,record.operations.tap])if(rpm!=null)tapFeed({...record.referenceCutter,rpm});` · I□ V□ F□ R□
- [ ] **OPR-1595189BBCCA** · F5 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L140) · `tap` — CAM-tap · fonte · `export function serializePresetLibrary(records){const presets=presetLibraryRecords(records);return JSON.stringify({format:presetLibraryFormat,version:presets.some(…` · I□ V□ F□ R□
- [ ] **OPR-299B9F67020D** · F5 · P0 · L[210](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L210) · `tap` — CAM-tap · fonte · `const materials=['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials;` · I□ V□ F□ R□
- [ ] **OPR-299B9F67020D-2** · F5 · P0 · L[215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L215) · `tap` — CAM-tap · fonte · `const materials=['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials;` · I□ V□ F□ R□
- [ ] **OPR-85A562231856** · F5 · P0 · L[221](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L221) · `tap` — CAM-tap · fonte · `if(tool.tool==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-19B19590BA49** · F5 · P0 · L[249](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L249) · `tap` — CAM-tap · fonte · `for(const material of Object.keys(['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials)){` · I□ V□ F□ R□
- [ ] **OPR-BD7FEF448EAE** · F5 · P0 · L[310](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L310) · `tap` — CAM-tap · fonte · `if(p.operation==='tap')return {label:record.name,changes:{rpm:settings.rpm}};` · I□ V□ F□ R□

## [src/tools/tap-tool.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tap-tool.js)

- [ ] **OPR-3B7D993D6549** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tap-tool.js#L5) · `tap` — CAM-tap · fonte · `tool:'tap',tapKind:'cut',threadHand:'right',diameter:6,threadPitch:1,pilotDiameter:5,` · I□ V□ F□ R□
- [ ] **OPR-8B2BB1A5371F** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tap-tool.js#L13) · `tap` — CAM-tap · fonte · `if(p.tool!=='tap'¦¦!['cut','form'].includes(p.tapKind)¦¦!['right','left'].includes(p.threadHand))` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-0C9BF653D911** · F5 · P0 · L[122](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L122) · `tap` — CAM-tap · fonte · `const metric={tool:'tap',threadHand:'right',diameter:6,threadPitch:1,tapLeadLength:2.5,flute:12,flutes:3,reach:25};` · I□ V□ F□ R□
- [ ] **OPR-6377AED485F5** · F5 · P0 · L[168](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L168) · `tap` — CAM-tap · fonte · `if(!isSpecialMill(input)&&!['flat','ball','tapered-ball','drill','vbit','dovetail','t-slot','keyhole','threadMill','tap'].includes(input.tool))throw Error('Ferrame…` · I□ V□ F□ R□
- [ ] **OPR-42513E6FC141** · F5 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L176) · `tap` — CAM-tap · fonte · `if(input.tool==='tap'&&(['feed','plunge'].includes(key)¦¦key==='rpm'&&empty))continue;` · I□ V□ F□ R□
- [ ] **OPR-F641050FEA48** · F5 · P0 · L[195](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L195) · `tap` — CAM-tap · fonte · `if(input.tool==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-0C0D33968642** · F5 · P0 · L[298](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L298) · `tap` — CAM-tap · fonte · `if(tool.tool==='tap')return ['shankDiameter',...tapProfileKeys].every(key=›tool[key]===preset[key]);` · I□ V□ F□ R□
- [ ] **OPR-A3B870AF544F** · F5 · P0 · L[334](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L334) · `tap` — CAM-tap · fonte · `const first=seedImperial&&(imperialToolIds.has(preset.id)¦¦lateGroup¦¦isSpecialMill(preset)¦¦preset.tool==='threadMill'¦¦preset.tool==='tap')?30:` · I□ V□ F□ R□
- [ ] **OPR-AD14C14EA814** · F5 · P0 · L[335](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L335) · `tap` — CAM-tap · fonte · `seedTaps&&(lateGroup¦¦isSpecialMill(preset)¦¦preset.tool==='threadMill'¦¦preset.tool==='tap')?23:` · I□ V□ F□ R□
- [ ] **OPR-B26DBD323E58** · F5 · P0 · L[367](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L367) · `tap` — CAM-tap · fonte · `if(imperialToolIds.has(tool.id)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦tool.tool==='vbit'¦¦isUndercutTool(tool)¦¦isSpecialMill(tool))re…` · I□ V□ F□ R□
- [ ] **OPR-134358B925CD** · F5 · P0 · L[382](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L382) · `tap` — CAM-tap · fonte · `if(operation==='thread'¦¦operation==='tap'){` · I□ V□ F□ R□
- [ ] **OPR-751DD9D689E0** · F5 · P0 · L[383](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L383) · `tap` — CAM-tap · fonte · `const example=operation==='tap'?tapToolDefaults:threadToolDefaults;` · I□ V□ F□ R□
- [ ] **OPR-5AB0CFE052DE** · F5 · P0 · L[385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L385) · `tap` — CAM-tap · fonte · `const preferred=operation==='tap'&&tools.find(tool=›tool.tool==='tap'&&!isBuiltInToolName(tool));` · I□ V□ F□ R□
- [ ] **OPR-D13217EABDAE** · F5 · P0 · L[417](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L417) · `tap` — CAM-tap · fonte · `const occupied=tools;tools=tools.filter(tool=›operation==='bore'¦¦operation==='screwSeat'?tool.tool==='flat':['zContour','scallop'].includes(operation)?tool.tool==…` · I□ V□ F□ R□
- [ ] **OPR-EE11E0AF43CD** · F5 · P0 · L[540](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L540) · `tap` — CAM-tap · fonte · `root.innerHTML=´‹h2›Biblioteca de ferramentas‹/h2›‹p class="hint"›Salva neste navegador, neste endereço. Exporte um backup para levar a outro computador ou recuper…` · I□ V□ F□ R□
- [ ] **OPR-15EE8E7867DE** · F5 · P0 · L[621](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L621) · `tap` — CAM-tap · fonte · `const thread=kind==='threadMill',tap=kind==='tap';` · I□ V□ F□ R□
- [ ] **OPR-503DA194799A** · F5 · P0 · L[756](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L756) · `tap` — CAM-tap · fonte · `function readForm(){const values={},drill=find('library-tool').value==='drill';for(const key of ['holderDiameter','holderLength'])if(original?.[key]!==undefined)va…` · I□ V□ F□ R□
- [ ] **OPR-D723A5D03E59** · F5 · P0 · L[765](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L765) · `tap` — CAM-tap · fonte · `if(operation==='tap'¦¦tool.tool==='tap')return isMillCompatible(tool,operation);` · I□ V□ F□ R□
- [ ] **OPR-B1D98BA29E46** · F5 · P0 · L[776](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L776) · `tap` — CAM-tap · fonte · `if((isSpecialMill(tool)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦['tap','drill','bore','thread','chamfer','screwSeat'].includes(getOperat…` · I□ V□ F□ R□
- [ ] **OPR-D3A7E3FFE88C** · F5 · P0 · L[800](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L800) · `tap` — CAM-tap · fonte · `if(tool.tool==='tap')useTapExample();` · I□ V□ F□ R□
- [ ] **OPR-1CEB2E591378** · F5 · P0 · L[815](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L815) · `tap` — CAM-tap · fonte · `if(find('library-tool').value==='tap'&&['diameter','threadPitch'].includes(field)){` · I□ V□ F□ R□
- [ ] **OPR-D72F247FE353** · F5 · P0 · L[818](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L818) · `tap` — CAM-tap · fonte · `if(find('library-tool').value!=='tap'&&['feed','rpm','flutes','feedPerTooth','diameter','cuttingSpeed'].includes(field)){` · I□ V□ F□ R□
- [ ] **OPR-AD21E3BA3BDA** · F5 · P0 · L[857](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L857) · `tap` — CAM-tap · fonte · `if(find('library-tool').value==='tap'){useTapExample();return;}` · I□ V□ F□ R□

## [src/ui/operation-draft-state.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js)

- [ ] **OPR-C3A99285568D** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js#L53) · `tap` — CAM-tap · fonte · `if(dxf&&!['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-6564A62C519B** · F5 · P0 · L[479](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L479) · `tap` — CAM-tap · fonte · `const planarOperations=new Set([...indexedOperations,'trace','vcarve','bore','thread','chamfer','screwSeat','tap']);` · I□ V□ F□ R□
- [ ] **OPR-053197522D6E** · F5 · P0 · L[524](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L524) · `tap` — CAM-tap · fonte · `(menu,choose)=›[strategyButton(menu,'bore','Fresamento de furos','bore',choose),strategyButton(menu,'screwSeat','Alojamentos de parafusos','screwSeat',choose),stra…` · I□ V□ F□ R□
- [ ] **OPR-C31FB31DD4C6** · F5 · P0 · L[527](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L527) · `tap` — CAM-tap · fonte · `holeGroup.hidden=!['drill','bore','thread','screwSeat','tap'].some(available);` · I□ V□ F□ R□
- [ ] **OPR-EB4F561B0EB2** · F5 · P0 · L[528](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L528) · `tap` — CAM-tap · fonte · `holeGroup.querySelector('.ribbon-split-toggle').hidden=!available('bore')&&!available('thread')&&!available('screwSeat')&&!available('tap');` · I□ V□ F□ R□

## [tests/auto/2d/future-drill-caps.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs)

- [ ] **OPR-A96233399EB9** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs#L63) · `tap` — CAM-tap · testes · `{operation:'tap'},{tool:'flat'},{drillCycle:'center'},{feed:0},{drillPeck:0},{diameter:6.01},{limitBottomOffset:3},` · I□ V□ F□ R□

## [tests/auto/2d/tapping.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/tapping.test.mjs)

- [ ] **OPR-E996C8D3A1DA** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/tapping.test.mjs#L23) · `tap` — CAM-tap · testes · `const params={...setup,...tapToolDefaults,operation:'tap',tapLeadLength:2,blankConfirmed:true,drillHoles:holes,` · I□ V□ F□ R□
- [ ] **OPR-865660024EAD** · F5 · P0 · L[109](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/tapping.test.mjs#L109) · `tap` — CAM-tap · testes · `test('tap parameters, DXF and manual centers, machine and LinuxCNC survive a project round trip',()=›{` · I□ V□ F□ R□

## [tests/auto/core/future-drill-plans.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs)

- [ ] **OPR-B4C8B94E635E** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L38) · `tap` — CAM-tap · testes · `for(const patch of [{tool:'flat'},{operation:'tap'},{drillKind:'center'},{drillCycle:'dwell'},{drillCycle:'peck',drillPeck:0},` · I□ V□ F□ R□

## [tests/auto/machines/machine-session.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs)

- [ ] **OPR-13F3AB31741C** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs#L54) · `tap` — CAM-tap · testes · `const tapped={...path,p:{...path.p,operation:'tap',tool:'tap',blankConfirmed:true},tapping:{machine}};` · I□ V□ F□ R□
- [ ] **OPR-2F4214596435** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/machine-session.test.mjs#L56) · `tap` — CAM-tap · testes · `c.selectedMachine=machine;c.operation='tap';c.$('tapConfirmed').checked=true;` · I□ V□ F□ R□

## [tests/auto/machines/tapping-machine.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/tapping-machine.test.mjs)

- [ ] **OPR-3CEFD0CF9759** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/tapping-machine.test.mjs#L13) · `tap` — CAM-tap · testes · `const operation={tool:'tap',operation:'tap',rpm:400,threadPitch:1.5};` · I□ V□ F□ R□
- [ ] **OPR-BA207CBD947B** · F5 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/machines/tapping-machine.test.mjs#L49) · `tap` — CAM-tap · testes · `assert.equal(translateText('Macho','en'),'Male tenon','tap translations must not replace the joinery term');` · I□ V□ F□ R□

## [tests/auto/manual/manual-localization.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs)

- [ ] **OPR-C2900E7CF22C** · F5 · P0 · L[29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L29) · `tap` — CAM-tap · testes · `const pendingPolish=new Set(['bore','thread','tap','screw-seat','chamfer','chamfer-sides','fanuc']);` · I□ V□ F□ R□
- [ ] **OPR-75576DDF1B48** · F5 · P0 · L[111](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-localization.test.mjs#L111) · `tap` — CAM-tap · testes · `['furacao-macho','Rosqueamento com macho','tap'],['contorno-externo-chanfro','Chanfro 2D','chamfer']` · I□ V□ F□ R□

## [tests/auto/manual/manual-posts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs)

- [ ] **OPR-09555902F96C** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs#L68) · `tap` — CAM-tap · testes · `assert.equal(op('tap'),p.id==='linuxcnc'?'maybe':'no');` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-app.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs)

- [ ] **OPR-3114BCCDC45A** · F5 · P0 · L[458](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L458) · `tap` — CAM-tap · testes · `['p1',undefined,'grbl','GRBL 1.1','nc'],['p1','mach3','mach3','Mach3','tap'],` · I□ V□ F□ R□
- [ ] **OPR-87DD291F1209** · F5 · P0 · L[461](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L461) · `tap` — CAM-tap · testes · `['p1','mach4','mach4','Mach4','tap'],['p1','fluidnc','fluidnc','FluidNC','nc'],` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-api.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs)

- [ ] **OPR-1F630CF7B82B** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs#L27) · `tap` — CAM-tap · testes · `extension="tap";vendor="Exemplo";` · I□ V□ F□ R□
- [ ] **OPR-B4881A69F70C** · F5 · P0 · L[61](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs#L61) · `tap` — CAM-tap · testes · `assert.equal(meta.extension,'tap');` · I□ V□ F□ R□
- [ ] **OPR-FC6EA7B8DAD6** · F5 · P0 · L[160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs#L160) · `tap` — CAM-tap · testes · `assert.throws(()=›script(src,[{...section,operation:'tap'}]),/tapping/);` · I□ V□ F□ R□
- [ ] **OPR-8DF7412F32E5** · F5 · P0 · L[161](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs#L161) · `tap` — CAM-tap · testes · `assert.throws(()=›script(src,[{...section,toolType:'tap'}]),/tapping/);` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs)

- [ ] **OPR-E9CBCCF1AC8C** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L80) · `tap` — CAM-tap · testes · `await assert.rejects(inspectTools([{...face,toolType:'tap'}],read),/tapping cycle/);` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs)

- [ ] **OPR-7D5D9B65FF65** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L36) · `tap` — CAM-tap · testes · `{paths:[[[2,4,-1],[Infinity,0,0]]]},{p:{...p,operation:'tap'}},` · I□ V□ F□ R□

## [tests/auto/postprocessors/mach4-program.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/mach4-program.test.mjs)

- [ ] **OPR-F5F9ECEA8DEF** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/mach4-program.test.mjs#L9) · `tap` — CAM-tap · testes · `assert.equal(post.extension,'tap');` · I□ V□ F□ R□

## [tests/auto/postprocessors/nc-units.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-units.test.mjs)

- [ ] **OPR-32CCE4FAE88D** · F5 · P0 · L[126](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-units.test.mjs#L126) · `tap` — CAM-tap · testes · `const r=generate(demo(),{...tapToolDefaults,operation:'tap',tapLeadLength:2,blankConfirmed:true,drillHoles:[{kind:'manual',xy:[20,20]}],` · I□ V□ F□ R□

## [tests/auto/postprocessors/post-processors.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-processors.test.mjs)

- [ ] **OPR-BD3DF62F9B37** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/post-processors.test.mjs#L16) · `tap` — CAM-tap · testes · `assert.deepEqual(postProcessors.map(post=›[post.id,post.extension]),[['mach3','tap'],['grbl','nc'],['linuxcnc','ngc'],['mach4','tap'],['fluidnc','nc'],['ddcs31','n…` · I□ V□ F□ R□

## [tests/auto/postprocessors/safe-retract.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/safe-retract.test.mjs)

- [ ] **OPR-9FB7EC9B614A** · F5 · P0 · L[215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/safe-retract.test.mjs#L215) · `tap` — CAM-tap · testes · `...['dovetail','t-slot','keyhole','tap'].map(tool=›({p:{...p,tool}}))]){` · I□ V□ F□ R□

## [tests/auto/projects/tap-roundtrip.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/tap-roundtrip.test.mjs)

- [ ] **OPR-70D77026D16B** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/tap-roundtrip.test.mjs#L33) · `tap` — CAM-tap · testes · `const parameters={...setup,...fields,operation:'tap',libraryToolId,areaMode:'stock',drillHoles,resolution:.4,` · I□ V□ F□ R□
- [ ] **OPR-6117CDAAF962** · F5 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/tap-roundtrip.test.mjs#L45) · `tap` — CAM-tap · testes · `test('tap operation, edited draft, machine and project tool survive reopen and regenerate identical LinuxCNC blocks',()=›{` · I□ V□ F□ R□

## [tests/auto/tools/operation-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs)

- [ ] **OPR-743FD2C235D6** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L15) · `tap` — CAM-tap · testes · `for(const operation of ['drill','tap','thread','chamfer'])assert.equal(resolvePresetTool(linked(operation),tools),null,operation);` · I□ V□ F□ R□

## [tests/auto/tools/tap-tool.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs)

- [ ] **OPR-8F23FD7D5BDE** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L13) · `tap` — CAM-tap · testes · `test('tap geometry, no implicit RPM, synchronized feed and tool backup',()=›{` · I□ V□ F□ R□
- [ ] **OPR-286CA005EF90** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L14) · `tap` — CAM-tap · testes · `const bare=defaultToolForOperation([],'tap');` · I□ V□ F□ R□
- [ ] **OPR-3A618AD162CA** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L21) · `tap` — CAM-tap · testes · `assert.deepEqual(defaultToolForOperation([saved],'tap'),saved);` · I□ V□ F□ R□
- [ ] **OPR-74F8EF321EC2** · F5 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L22) · `tap` — CAM-tap · testes · `assert.notEqual(defaultToolForOperation([saved],'parallel').tool,'tap');` · I□ V□ F□ R□
- [ ] **OPR-E2A10D8A017F** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L31) · `tap` — CAM-tap · testes · `test('tap presets never reuse a T3 feed and keep pitch, pilot, hand and process tied to the tool',()=›{` · I□ V□ F□ R□
- [ ] **OPR-066AD60B3B64** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L34) · `tap` — CAM-tap · testes · `const current={...tap,operation:'tap',libraryToolId:tap.id};` · I□ V□ F□ R□
- [ ] **OPR-D198F64FCC38** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L44) · `tap` — CAM-tap · testes · `test('tap collision envelope includes the full nominal diameter, shank and holder',()=›{` · I□ V□ F□ R□
- [ ] **OPR-DA0BB1A0904C** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L57) · `tap` — CAM-tap · testes · `test('tap simulation preserves the prepared pilot on entry and withdrawal and in rest stock',()=›{` · I□ V□ F□ R□
- [ ] **OPR-965BD8A0EFC2** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tap-tool.test.mjs#L59) · `tap` — CAM-tap · testes · `const p={...tap,operation:'tap',top:0,safe:5,originRef:'stock',blankConfirmed:true,drillPilotDepth:12,drillHoles:[{xy,kind:'manual'}],` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-A9842EE80C48** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L9) · `tap` — CAM-tap · testes · `assert.deepEqual(presets.map(t=›[t.tool,t.diameter,t.flute]),[['flat',4,15],['ball',4,12],['tapered-ball',1,20],['drill',5,52],['drill',3,33],['drill',6,57],['dril…` · I□ V□ F□ R□
- [ ] **OPR-A648349BFF46** · F5 · P0 · L[223](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L223) · `tap` — CAM-tap · testes · `assert.deepEqual(defaultToolForOperation(presets,'tap'),cut);` · I□ V□ F□ R□
- [ ] **OPR-B342CD8D61F1** · F5 · P0 · L[242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L242) · `tap` — CAM-tap · testes · `assert.deepEqual(seedDefaultTools(data).filter(t=›t.tool==='tap'),Object.keys(change).length?[mine,cut,form]:[mine,form]);` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-9F2990597ADC** · F5 · P0 · L[189](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L189) · `tap` — CAM-tap · testes · `const taps=initialPresets.filter(record=›record.referenceCutter.tool==='tap');` · I□ V□ F□ R□
- [ ] **OPR-13C22527624A** · F5 · P0 · L[607](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L607) · `tap` — CAM-tap · testes · `let operation='tap';` · I□ V□ F□ R□
- [ ] **OPR-4D0D34966DCB** · F5 · P0 · L[618](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L618) · `tap` — CAM-tap · testes · `const example=h.ui.getDefaultForOperation('tap');` · I□ V□ F□ R□
- [ ] **OPR-4EE15DA6663E** · F5 · P0 · L[620](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L620) · `tap` — CAM-tap · testes · `f('new').click();f('tool').value='tap';f('tool').onchange();` · I□ V□ F□ R□
- [ ] **OPR-4139575DA998** · F5 · P0 · L[634](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L634) · `tap` — CAM-tap · testes · `assert.deepEqual(h.ui.getDefaultForOperation('tap'),saved);` · I□ V□ F□ R□
- [ ] **OPR-2D1D61814E0C** · F5 · P0 · L[636](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L636) · `tap` — CAM-tap · testes · `assert.equal(visible().some(t=›t.tool==='tap'),false,operation);` · I□ V□ F□ R□

## [tests/auto/ui/preset-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs)

- [ ] **OPR-2F7E86768941** · F5 · P0 · L[274](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L274) · `tap` — CAM-tap · testes · `const tap=saveLibraryTool(h.storage,{name:'M6 test',toolNumber:32,tool:'tap',tapKind:'cut',threadHand:'right',threadPitch:.75,` · I□ V□ F□ R□
- [ ] **OPR-515F23DA4B4C** · F5 · P0 · L[276](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/ui/preset-library-ui.test.mjs#L276) · `tap` — CAM-tap · testes · `Object.assign(h.current,tap,{operation:'tap',libraryToolId:tap.id});` · I□ V□ F□ R□

## [tests/browser/manual-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-browser.cjs)

- [ ] **OPR-D7BE0C6DE821** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/manual-browser.cjs#L78) · `tap` — CAM-tap · testes · `const row=page.locator('#pos-operacoes tr[data-feature="tap"]');` · I□ V□ F□ R□

## [tests/browser/tablet-offline.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs)

- [ ] **OPR-9F856B68103B** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tablet-offline.cjs#L116) · `tap` — CAM-tap · testes · `const nativeClickAllowed=await gesture('tap');` · I□ V□ F□ R□

## [tests/browser/tapping-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tapping-browser.cjs)

- [ ] **OPR-0434D15A29BB** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tapping-browser.cjs#L26) · `tap` — CAM-tap · testes · `await page.locator('[data-cam-help="tap"]:visible').first().click();` · I□ V□ F□ R□
