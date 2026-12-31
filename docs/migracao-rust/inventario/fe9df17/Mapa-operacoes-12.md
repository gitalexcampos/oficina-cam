# Mapa operacoes · 3136 a 3420 de 3947

[Guia](README.md) · [Cruzamentos](AUDITORIA.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Os vínculos por literal são pistas para conferência. Confirmar significado e contexto antes de atribuir cobertura. Mesmo nome não prova mesmo campo. A caixa fecha após vincular a rota e revisar a evidência ou justificar a inaplicabilidade. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. [Ficha e critérios](REGISTRO.md).


## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **OPR-BCE3E43DA4C4** · F5 · P0 · L[262](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L262) · `drill` — CAM-drill · fonte · `if(!Number.isFinite(requestedTop)¦¦!Number.isFinite(requestedBottom)¦¦!spoilboard&&p.operation!=='drill'&&requestedBottom‹(dxf¦¦p.operation==='profile2d'?bottomOfS…` · I□ V□ F□ R□
- [ ] **OPR-E9FE8B2014FC** · F5 · P0 · L[275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L275) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(p.operation)&&requestedTop‹p.top-1e-9)throw Error('O topo do furo deve ficar no topo do bloco ou acima dele…` · I□ V□ F□ R□
- [ ] **OPR-7797A1DBB690** · F5 · P0 · L[277](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L277) · `drill` — CAM-drill · fonte · `const top=oz+(['drill','bore','thread','screwSeat','tap'].includes(p.operation)¦¦isVerticalProfile(p)?Math.ceil((requestedTop-oz)*1000-1e-8):Math.floor((requestedT…` · I□ V□ F□ R□
- [ ] **OPR-4E752F976722** · F5 · P0 · L[392](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L392) · `drill` — CAM-drill · fonte · `return index›0&&a&&b&&(result.p.operation!=='drill'¦¦a[0]===b[0]&&a[1]===b[1])&&Number.isFinite(value)&&value›=Math.max(a[2],b[2],entry)&&value‹=result.p.safe?valu…` · I□ V□ F□ R□
- [ ] **OPR-7E29C9468CB9** · F5 · P0 · L[707](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L707) · `drill` — CAM-drill · fonte · `const {paths,p}=result,drill=p.operation==='drill';` · I□ V□ F□ R□
- [ ] **OPR-9219F3ACA1FF** · F5 · P0 · L[838](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L838) · `drill` — CAM-drill · fonte · `if(result.p.tool==='drill'¦¦result.p.operation==='drill'¦¦result.drilling){` · I□ V□ F□ R□
- [ ] **OPR-C2B7B2F3B146** · F5 · P0 · L[845](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L845) · `drill` — CAM-drill · fonte · `if(p.operation!=='drill')throw Error('Percurso de furação alterado. Recalcule a operação.');` · I□ V□ F□ R□
- [ ] **OPR-50BF2E9156F7** · F5 · P0 · L[951](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L951) · `drill` — CAM-drill · fonte · `const nativeDrill=post.id==='masso'&&options.massoCycles===true&&result.p.operation==='drill'&&result.p.tool==='drill'&&!options.indexed;` · I□ V□ F□ R□
- [ ] **OPR-93511916DD7B** · F5 · P0 · L[1495](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L1495) · `drill` — CAM-drill · fonte · `const millingHoles=p.operation==='bore'¦¦p.operation==='thread'¦¦p.operation==='screwSeat',drilling=p.operation==='drill'¦¦p.operation==='tap'¦¦millingHoles,profil…` · I□ V□ F□ R□

## [src/cam/rotary/rotary-avoidance.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-avoidance.js)

- [ ] **OPR-F3CA4538498B** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-avoidance.js#L116) · `drill` — CAM-drill · fonte · `if(p.operation==='drill')return {result:omitHoles(result,verifyHole,block)};` · I□ V□ F□ R□

## [src/cam/rotary/rotary-collisions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-collisions.js)

- [ ] **OPR-DC7D53FFF3AF** · F5 · P0 · L[89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-collisions.js#L89) · `drill` — CAM-drill · fonte · `if(tool==='drill'){` · I□ V□ F□ R□

## [src/cam/rotary/rotary-guards.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-guards.js)

- [ ] **OPR-6146D60006B6** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-guards.js#L96) · `drill` — CAM-drill · fonte · `drill:['broca','drill','broca','Bohrer','punta','foret',"сверло","matkap","wiertło",'鑽頭'],` · I□ V□ F□ R□
- [ ] **OPR-C60CAFF2E314** · F5 · P0 · L[210](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-guards.js#L210) · `drill` — CAM-drill · fonte · `const part=hit.jaw?t('jaw')+' '+hit.jaw:t(hit.part),tool=t(hit.tool==='cutter'&&hit.drill?'drill':hit.tool);` · I□ V□ F□ R□
- [ ] **OPR-9F7B7D69872C** · F5 · P0 · L[281](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-guards.js#L281) · `drill` — CAM-drill · fonte · `hit.drill=sequence.groups.flatMap(g=›g.program.operations?.map(e=›e.result)??[g.program])[hit.index-1]?.p.tool==='drill';` · I□ V□ F□ R□

## [src/cam/rotary/rotary.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js)

- [ ] **OPR-28E1DEE459BA** · F5 · P0 · L[385](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L385) · `drill` — CAM-drill · fonte · `if(/^default-(wood¦hss)-drill-/.test(tool.id)&&tool.tool==='drill')tool.reach??=tool.flute+10;` · I□ V□ F□ R□
- [ ] **OPR-88965961A9A9** · F5 · P0 · L[444](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L444) · `drill` — CAM-drill · fonte · `(p.operation!=='drill'¦¦p.drillHoles.every(h=›h.kind==='manual'));` · I□ V□ F□ R□
- [ ] **OPR-578255846172** · F5 · P0 · L[448](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L448) · `drill` — CAM-drill · fonte · `if(p.operation==='drill')for(const h of q.drillHoles){` · I□ V□ F□ R□

## [src/desktop/mcp-app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js)

- [ ] **OPR-DEAFE2F1A3CE** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L82) · `drill` — CAM-drill · fonte · `if(strategy==='drill')Object.assign(p,{drillAngle:t.drillAngle,drillCycle:'simple',drillPeck:2,drillRetract:1,allowance:0});` · I□ V□ F□ R□
- [ ] **OPR-C75DD72187F0** · F5 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L95) · `drill` — CAM-drill · fonte · `if(strategy==='drill')p.drillAngle=t.drillAngle;` · I□ V□ F□ R□
- [ ] **OPR-243227AEF63E** · F5 · P0 · L[122](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L122) · `drill` — CAM-drill · fonte · `if(strategy==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-A0D621AF4CB4** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L123) · `drill` — CAM-drill · fonte · `const drill=libraries.tools.find(t=›t.id===p.libraryToolId&&t.tool==='drill');` · I□ V□ F□ R□
- [ ] **OPR-20B1B85182A3** · F5 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L124) · `drill` — CAM-drill · fonte · `mcpAssert(drill&&p.tool==='drill'&&drill.diameter===p.diameter&&drill.flute===p.flute&&drill.drillAngle===p.drillAngle,` · I□ V□ F□ R□
- [ ] **OPR-F20BE67E3A09** · F5 · P0 · L[216](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L216) · `drill` — CAM-drill · fonte · `if(args.operation==='drill')delete supportedDefaults.tool;` · I□ V□ F□ R□

## [src/desktop/mcp-schema.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js)

- [ ] **OPR-E3C505F4A568** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L24) · `drill` — CAM-drill · fonte · `export const liveStrategies=[...MCP_STRATEGIES,'adaptive2d','drill'];` · I□ V□ F□ R□
- [ ] **OPR-8987F82CF33E** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-schema.js#L177) · `drill` — CAM-drill · fonte · `const pilotOperation=choice('contours2d','drill'),planId=id,baseRevision=expectedRevision;` · I□ V□ F□ R□

## [src/index.html](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html)

- [ ] **OPR-BC0F31D31376** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · `drill` — CAM-drill · fonte · `‹section›‹h2›‹b›03‹/b› Estratégia‹/h2›‹div class="operation-picker"›‹button data-op="face"›‹strong›▰ Faceamento‹/strong›‹small›Passagem no topo do bloco‹/small›‹/b…` · I□ V□ F□ R□
- [ ] **OPR-FDFFDFE9CC6E** · F5 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · `drill` — CAM-drill · fonte · `‹section›‹h2›‹b›05‹/b› Ferramenta e corte‹/h2›‹div id="material-presets"›‹/div›‹input id="libraryToolId" type="hidden" value=""›‹label›Geometria‹select id="tool" a…` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **OPR-693E79DB9276** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L48) · `drill` — CAM-drill · fonte · `const commands=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill','rough','model','relief','trace'];` · I□ V□ F□ R□

## [src/postprocessors/cps-api.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js)

- [ ] **OPR-AFC7B1414ABA** · F5 · P0 · L[246](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js#L246) · `drill` — CAM-drill · fonte · `0:'unknown tool type',1:'drill',2:'center drill',3:'spot drill',4:'block drill',5:'flat end mill',6:'ball end mill',` · I□ V□ F□ R□
- [ ] **OPR-B15A0AEAEDA1** · F5 · P0 · L[264](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js#L264) · `drill` — CAM-drill · fonte · `const v=s.values,kind=s.toolType,map=kind==='drill'?drills:types,key=kind==='drill'?(s.drillKind??'twist'):kind;` · I□ V□ F□ R□
- [ ] **OPR-D3177A682823** · F5 · P0 · L[273](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-api.js#L273) · `drill` — CAM-drill · fonte · `const tipDiameter=kind==='drill'?s.drillTipDiameter:kind==='barrel'¦¦kind==='vbit'?s.tipDiameter:0;` · I□ V□ F□ R□

## [src/postprocessors/custom-editor.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-editor.js)

- [ ] **OPR-0F501B41DC5C** · F5 · P0 · L[189](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-editor.js#L189) · `drill` — CAM-drill · fonte · `if(cps)choice(test,'drill',cpsText('drill'));` · I□ V□ F□ R□

## [src/postprocessors/custom-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js)

- [ ] **OPR-20CEECDEA09A** · F5 · P0 · L[314](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js#L314) · `drill` — CAM-drill · fonte · `if(p.cps&&kind==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-311D5329AC61** · F5 · P0 · L[315](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js#L315) · `drill` — CAM-drill · fonte · `const result=generate(demo(),{operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:15,drillCycle:'peck',` · I□ V□ F□ R□

## [src/postprocessors/masso-cycles.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/masso-cycles.js)

- [ ] **OPR-90549CE9C809** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/masso-cycles.js#L14) · `drill` — CAM-drill · fonte · `if(p.operation!=='drill'¦¦!['simple','dwell'].includes(p.drillCycle)){yield* lines;return;}` · I□ V□ F□ R□
- [ ] **OPR-215F29D09F1A** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/masso-cycles.js#L16) · `drill` — CAM-drill · fonte · `if(p.tool!=='drill'¦¦!paths.length¦¦paths.length!==drilling?.holes¦¦paths.length!==p.drillHoles.length)invalid();` · I□ V□ F□ R□

## [src/postprocessors/plate-mach3.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/plate-mach3.js)

- [ ] **OPR-DF6B27A497B6** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/plate-mach3.js#L24) · `drill` — CAM-drill · fonte · `p.operation!==(i?'drill':'contours2d')¦¦p.tool!==(i?'drill':'flat')¦¦p.diameter!==(i?5:6)¦¦` · I□ V□ F□ R□

## [src/postprocessors/program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js)

- [ ] **OPR-C1335EC85318** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L48) · `drill` — CAM-drill · fonte · `if(entry.needsAreaReview¦¦entry.disabled¦¦entry.hidden¦¦entry.excluded¦¦entry.enabled===false¦¦!d¦¦d.operation!=='drill'¦¦d.tool!=='drill'¦¦` · I□ V□ F□ R□
- [ ] **OPR-C51E9F1ABBA4** · F5 · P0 · L[166](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L166) · `drill` — CAM-drill · fonte · `p.formProfile.neck?.diameter,p.formProfile.neck?.height,p.formProfile.bearing?.position,p.formProfile.bearing?.diameter,p.formProfile.bearing?.height]:p.tool==='ba…` · I□ V□ F□ R□
- [ ] **OPR-39A170905D2D** · F5 · P0 · L[416](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L416) · `drill` — CAM-drill · fonte · `yield* comment(tr('tool')+' T'+entry.toolNumber+' / '+ncToolName(p.tool==='drill'&&p.drillKind&&p.drillKind!=='twist'?p.drillKind:p.tool,language)+' / D'+format.de…` · I□ V□ F□ R□
- [ ] **OPR-3B28F12B92DF** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L443) · `drill` — CAM-drill · fonte · `if(!['drill','bore','thread','screwSeat','tap'].includes(p.operation))continue;` · I□ V□ F□ R□
- [ ] **OPR-BBB590E1576A** · F5 · P0 · L[457](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L457) · `drill` — CAM-drill · fonte · `if(p.operation==='drill'&&!['center','countersink'].includes(p.drillCycle)){` · I□ V□ F□ R□
- [ ] **OPR-2094BC6E8863** · F5 · P0 · L[470](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L470) · `drill` — CAM-drill · fonte · `const units=new Set(operations.filter(e=›e.result?.p?.operation==='drill'&&e.result.p.drillCycle==='dwell').map(e=›e.result.p.drillDwellUnit));` · I□ V□ F□ R□
- [ ] **OPR-9F5D87D01F2A** · F5 · P0 · L[540](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L540) · `drill` — CAM-drill · fonte · `const drill=p.tool==='drill'&&(mach4¦¦language);` · I□ V□ F□ R□
- [ ] **OPR-0658BE9EF2C1** · F5 · P0 · L[548](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/program.js#L548) · `drill` — CAM-drill · fonte · `else if(p.tool==='drill'&&p.drillKind&&p.drillKind!=='twist')type=ncToolName(p.drillKind,language¦¦'pt')+' / '+tr('angle')+' '+p.drillAngle;` · I□ V□ F□ R□

## [src/projects/configuration-cad-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js)

- [ ] **OPR-8F3783FECE9A** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-cad-update.js#L94) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/configuration-stock.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-stock.js)

- [ ] **OPR-BAF8C6E72663** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/configuration-stock.js#L80) · `drill` — CAM-drill · fonte · `isUndercutTool(p)¦¦isLateralForm(p)¦¦!isSpecialMill(p)&&!['flat','ball','tapered-ball','drill','vbit'].includes(p.tool))throw stockError('stockUnsupported',source,…` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **OPR-5BDAAB2F00AB** · F5 · P0 · L[292](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L292) · `drill` — CAM-drill · fonte · `const projectParameterEnums={profileDirection:['auto','climb','conventional'],seatType:['countersink','counterbore','spotface'],chamferMode:['sharp','existing'],ch…` · I□ V□ F□ R□
- [ ] **OPR-B8853DC0BE15** · F5 · P0 · L[593](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L593) · `drill` — CAM-drill · fonte · `if(!isFlatDrill(out)&&(out.operation==='drill')!==(out.tool==='drill'))throw Error('Escolha uma ferramenta compatível com o ciclo de furação.');` · I□ V□ F□ R□
- [ ] **OPR-6CE4465B1B4A** · F5 · P0 · L[610](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L610) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(out.operation)){` · I□ V□ F□ R□
- [ ] **OPR-558420DA4243** · F5 · P0 · L[611](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L611) · `drill` — CAM-drill · fonte · `if(out.operation==='drill'&&!draft){` · I□ V□ F□ R□
- [ ] **OPR-706DE705536D** · F5 · P0 · L[615](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L615) · `drill` — CAM-drill · fonte · `if(out.operation!=='drill'¦¦needsDrillPilot(out))out.blankConfirmed=projectBool(input.blankConfirmed??false,'Preparação');` · I□ V□ F□ R□
- [ ] **OPR-A3D57B6141DC** · F5 · P0 · L[616](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L616) · `drill` — CAM-drill · fonte · `if(out.areaMode!=='stock'¦¦out.operation==='drill'&&!projectParameterEnums.drillCycle.includes(out.drillCycle)¦¦!Array.isArray(input.drillHoles)¦¦input.drillHoles.…` · I□ V□ F□ R□
- [ ] **OPR-A801024113E1** · F5 · P0 · L[1523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1523) · `drill` — CAM-drill · fonte · `const version=operations.some(item=›item.parameters.photo?.finish)?projectPhotoFinishVersion:state.source?.vectorEditor?projectVectorEditorVersion:state.source?.re…` · I□ V□ F□ R□
- [ ] **OPR-A8825A45D989** · F5 · P0 · L[1742](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L1742) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){` · I□ V□ F□ R□

## [src/projects/setup-update.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js)

- [ ] **OPR-3B866E9BE6A4** · F5 · P0 · L[108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/setup-update.js#L108) · `drill` — CAM-drill · fonte · `if(['drill','bore','thread','screwSeat','tap'].includes(copy.operation)){` · I□ V□ F□ R□

## [src/safety/fixtures.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixtures.js)

- [ ] **OPR-03917EA5F052** · F5 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/safety/fixtures.js#L84) · `drill` — CAM-drill · fonte · `if(!p¦¦(!isUndercutTool(p)&&!isSpecialMill(p)&&!['flat','ball','tapered-ball','drill','vbit','threadMill','tap'].includes(p.tool))¦¦!positive(p.diameter)¦¦!positiv…` · I□ V□ F□ R□

## [src/simulation/plate-report.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/plate-report.js)

- [ ] **OPR-79CD76C506B9** · F5 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/plate-report.js#L52) · `drill` — CAM-drill · fonte · `else if(p.operation==='drill'&&to[2]‹stock.bottom)row.breakthroughFeedMm+=length/n;` · I□ V□ F□ R□
- [ ] **OPR-5272C13B9672** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/plate-report.js#L70) · `drill` — CAM-drill · fonte · `requireMotion(id===i+1&&p?.operation===(i?'drill':'contours2d')&&p.tool===(i?'drill':'flat')&&` · I□ V□ F□ R□

## [src/simulation/simulation-kernel.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-kernel.js)

- [ ] **OPR-C0B303024296** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-kernel.js#L7) · `drill` — CAM-drill · fonte · `const tools=['flat','ball','tapered-ball','drill','vbit'];` · I□ V□ F□ R□

## [src/simulation/simulation-tool-view.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-tool-view.js)

- [ ] **OPR-D70B030CB6A1** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-tool-view.js#L26) · `drill` — CAM-drill · fonte · `if(isSpecialMill(p)¦¦profile.threadMill¦¦p.tool==='drill')heights.push(...profile.sectionHeights);` · I□ V□ F□ R□

## [src/simulation/simulation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js)

- [ ] **OPR-3BF4B400661E** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L123) · `drill` — CAM-drill · fonte · `if(p.operation==='drill'&&p.drillCycle==='dwell'){` · I□ V□ F□ R□
- [ ] **OPR-6901D24AF0F0** · F5 · P0 · L[125](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L125) · `drill` — CAM-drill · fonte · `yield {a:pos.slice(),b:pos.slice(),kind:'dwell',pauseReason:'drill',pauseSeconds:seconds,feed:0,pathIndex,start:time,end:time+seconds};` · I□ V□ F□ R□
- [ ] **OPR-7B7C81696CD1** · F5 · P0 · L[370](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L370) · `drill` — CAM-drill · fonte · `const preparedDrill=p.operation==='tap'¦¦p.operation==='drill'&&['ream','countersink'].includes(p.drillCycle);` · I□ V□ F□ R□
- [ ] **OPR-51E719519D29** · F5 · P0 · L[556](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation.js#L556) · `drill` — CAM-drill · fonte · `const useProfile=special¦¦p.tool==='tapered-ball'¦¦p.tool==='drill'¦¦p.tool==='vbit';` · I□ V□ F□ R□

## [src/tools/cutter.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js)

- [ ] **OPR-7F5670FA2162** · F5 · P0 · L[357](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L357) · `drill` — CAM-drill · fonte · `if(p.tool==='drill')return drillCuttingProfile(p);` · I□ V□ F□ R□
- [ ] **OPR-5EF72EB8CDC3** · F5 · P0 · L[410](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/cutter.js#L410) · `drill` — CAM-drill · fonte · `export function cutterLabel(p){return p.tool==='tap'?(p.tapKind==='form'?'Macho de conformação':'Macho de corte'):p.tool==='threadMill'?'Fresa de rosca':p.tool==='…` · I□ V□ F□ R□

## [src/tools/drill-profile.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/drill-profile.js)

- [ ] **OPR-34FEA0C3ABD5** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/drill-profile.js#L21) · `drill` — CAM-drill · fonte · `return p?.tool==='drill'&&(p.drillKind??'twist')!=='twist';` · I□ V□ F□ R□

## [src/tools/fusion-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/fusion-library.js)

- [ ] **OPR-74F930A5780E** · F5 · P0 · L[5](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/fusion-library.js#L5) · `drill` — CAM-drill · fonte · `['chamfer mill','vbit'], ['drill','drill'], ['tapered mill','tapered']` · I□ V□ F□ R□
- [ ] **OPR-D04AD8540961** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/fusion-library.js#L37) · `drill` — CAM-drill · fonte · `const rates = settings.map(p =› cuttingRates(p,scale,kind === 'drill'));` · I□ V□ F□ R□
- [ ] **OPR-2A1958544433** · F5 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/fusion-library.js#L62) · `drill` — CAM-drill · fonte · `case 'drill':` · I□ V□ F□ R□
- [ ] **OPR-E8992F3B2137** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/fusion-library.js#L78) · `drill` — CAM-drill · fonte · `const drill = tool.tool === 'drill';` · I□ V□ F□ R□

## [src/tools/operation-presets.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js)

- [ ] **OPR-F60EA0F95CAF** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L20) · `drill` — CAM-drill · fonte · `return !specialCutters.has(tool.tool)&&(tool.tool==='drill')===(operation==='drill');` · I□ V□ F□ R□
- [ ] **OPR-A3521A0343D7** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L26) · `drill` — CAM-drill · fonte · `(parameters.operation!=='drill'¦¦(tool.drillKind??'twist')===(parameters.drillKind??'twist')));` · I□ V□ F□ R□

## [src/tools/preset-library-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js)

- [ ] **OPR-3EF379E5AAAA** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L27) · `drill` — CAM-drill · fonte · `const isDrill=()=›draft?.referenceCutter.tool==='drill';` · I□ V□ F□ R□
- [ ] **OPR-A4E536067A51** · F5 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L113) · `drill` — CAM-drill · fonte · `const selected=find('tool').value;tools=readTools().filter(tool=›tool.tool!=='drill'¦¦tool.drillKind!=='boring');records=sync?syncToolPresets(store(),tools):readPr…` · I□ V□ F□ R□
- [ ] **OPR-C12125243525** · F5 · P0 · L[143](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library-ui.js#L143) · `drill` — CAM-drill · fonte · `const source=original?latestSelected():null,drill=tool.tool==='drill';` · I□ V□ F□ R□

## [src/tools/preset-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js)

- [ ] **OPR-124DEEB031E6** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L21) · `drill` — CAM-drill · fonte · `if(tool==='drill')return ['drill'];` · I□ V□ F□ R□
- [ ] **OPR-875E0EA69A57** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L24) · `drill` — CAM-drill · fonte · `return Object.keys(PRESET_OPERATION_NAMES).filter(operation=›!['drill','thread','tap','chamfer'].includes(operation));` · I□ V□ F□ R□
- [ ] **OPR-A018BC13C391** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L53) · `drill` — CAM-drill · fonte · `if(tool.tool==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-0BFDD9F271DF** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L94) · `drill` — CAM-drill · fonte · `function presetLibraryComplete(record){return [record,...Object.values(record.operations)].every(settings=›(record.referenceCutter.tool==='tap'?['rpm']:record.refe…` · I□ V□ F□ R□
- [ ] **OPR-61DA9E5E78FF** · F5 · P0 · L[98](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L98) · `drill` — CAM-drill · fonte · `if(!Object.hasOwn(['tap','drill'].includes(input.referenceCutter?.tool)?drillingPresetMaterials:presetLibraryMaterials,input.material)&&!(typeof input.material==='…` · I□ V□ F□ R□
- [ ] **OPR-90C93B466C26** · F5 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L100) · `drill` — CAM-drill · fonte · `const drill=input.referenceCutter?.tool==='drill',thread=input.referenceCutter?.tool==='threadMill',operations=presetOperationsForTool(input.referenceCutter?.tool);` · I□ V□ F□ R□
- [ ] **OPR-E5CA8377A8C2** · F5 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L140) · `drill` — CAM-drill · fonte · `export function serializePresetLibrary(records){const presets=presetLibraryRecords(records);return JSON.stringify({format:presetLibraryFormat,version:presets.some(…` · I□ V□ F□ R□
- [ ] **OPR-D4E29EA7AAA6** · F5 · P0 · L[210](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L210) · `drill` — CAM-drill · fonte · `const materials=['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials;` · I□ V□ F□ R□
- [ ] **OPR-D4E29EA7AAA6-2** · F5 · P0 · L[215](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L215) · `drill` — CAM-drill · fonte · `const materials=['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials;` · I□ V□ F□ R□
- [ ] **OPR-A018BC13C391-2** · F5 · P0 · L[217](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L217) · `drill` — CAM-drill · fonte · `if(tool.tool==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-8724D85A0E06** · F5 · P0 · L[245](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L245) · `drill` — CAM-drill · fonte · `if((tool.tool==='drill'&&tool.drillKind==='boring')¦¦isUndercutTool(tool)¦¦((tool.tool==='vbit'¦¦isSpecialMill(tool))&&!isChamferTool(tool)))continue;` · I□ V□ F□ R□
- [ ] **OPR-86AE9A16EB0B** · F5 · P0 · L[247](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L247) · `drill` — CAM-drill · fonte · `const migrateT3=!rateOnlyPresetTool(tool.tool)&&tool.tool!=='drill'&&tool.toolNumber===3&&!tool.id?.startsWith('fusion-');` · I□ V□ F□ R□
- [ ] **OPR-D700E378817A** · F5 · P0 · L[249](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L249) · `drill` — CAM-drill · fonte · `for(const material of Object.keys(['drill','tap'].includes(tool.tool)?drillingPresetMaterials:presetLibraryMaterials)){` · I□ V□ F□ R□
- [ ] **OPR-82F1289399AD** · F5 · P0 · L[252](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L252) · `drill` — CAM-drill · fonte · `else if(tool.tool==='drill'&&existing.id==='reference-'+toolId+'-'+material&&existing.referenceCutter.tool==='drill'&&existing.needsReview&&existing.reviewReason==…` · I□ V□ F□ R□
- [ ] **OPR-262F71FF2377** · F5 · P0 · L[262](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L262) · `drill` — CAM-drill · fonte · `if(migrateT3&&!rateOnlyPresetTool(existing.referenceCutter.tool)&&existing.referenceCutter.tool!=='drill'&&!migratedIds.has(toolId)){` · I□ V□ F□ R□
- [ ] **OPR-6B8B3B77D213** · F5 · P0 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L272) · `drill` — CAM-drill · fonte · `else if(!rateOnlyPresetTool(tool.tool)&&tool.tool!=='drill'&&existing.material==='graphite'&&existing.id==='reference-'+toolId+'-graphite'&&existing.needsReview&&e…` · I□ V□ F□ R□
- [ ] **OPR-78583855C35A** · F5 · P0 · L[312](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/preset-library.js#L312) · `drill` — CAM-drill · fonte · `if(p.operation==='drill'){` · I□ V□ F□ R□

## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **OPR-0FCFF4452194** · F5 · P0 · L[132](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L132) · `drill` — CAM-drill · fonte · `const geometry={tool:'drill',drillAngle:118,flutes:2};` · I□ V□ F□ R□
- [ ] **OPR-44330A5305D4** · F5 · P0 · L[168](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L168) · `drill` — CAM-drill · fonte · `if(!isSpecialMill(input)&&!['flat','ball','tapered-ball','drill','vbit','dovetail','t-slot','keyhole','threadMill','tap'].includes(input.tool))throw Error('Ferrame…` · I□ V□ F□ R□
- [ ] **OPR-0D9BEC21493E** · F5 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L177) · `drill` — CAM-drill · fonte · `if(input.tool==='drill'&&(key==='plunge'¦¦['feed','rpm'].includes(key)&&empty))continue;` · I□ V□ F□ R□
- [ ] **OPR-37FFCC3C5A5D** · F5 · P0 · L[216](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L216) · `drill` — CAM-drill · fonte · `if(input.tool==='drill'){Object.assign(tool,copyDrillProfile(input));validateDrillGeometry(tool);}` · I□ V□ F□ R□
- [ ] **OPR-4CDA2FD1C469** · F5 · P0 · L[300](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L300) · `drill` — CAM-drill · fonte · `if(tool.tool==='drill')return (tool.drillKind??'twist')===(preset.drillKind??'twist')&&tool.drillAngle===preset.drillAngle;` · I□ V□ F□ R□
- [ ] **OPR-D649886F9C7B** · F5 · P0 · L[367](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L367) · `drill` — CAM-drill · fonte · `if(imperialToolIds.has(tool.id)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦tool.tool==='vbit'¦¦isUndercutTool(tool)¦¦isSpecialMill(tool))re…` · I□ V□ F□ R□
- [ ] **OPR-0E2E579AEC9D** · F5 · P0 · L[408](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L408) · `drill` — CAM-drill · fonte · `if(operation==='drill'){` · I□ V□ F□ R□
- [ ] **OPR-BBEDA6AD51DC** · F5 · P0 · L[411](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L411) · `drill` — CAM-drill · fonte · `const drill=tools.find(tool=›tool.tool==='drill'&&(tool.drillKind??'twist')===kind);` · I□ V□ F□ R□
- [ ] **OPR-C6F01EA5909D** · F5 · P0 · L[415](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L415) · `drill` — CAM-drill · fonte · `return {tool:'drill',toolNumber,...drillExample(kind)};` · I□ V□ F□ R□
- [ ] **OPR-6DAC465A6F21** · F5 · P0 · L[417](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L417) · `drill` — CAM-drill · fonte · `const occupied=tools;tools=tools.filter(tool=›operation==='bore'¦¦operation==='screwSeat'?tool.tool==='flat':['zContour','scallop'].includes(operation)?tool.tool==…` · I□ V□ F□ R□
- [ ] **OPR-430C65D8B80E** · F5 · P0 · L[540](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L540) · `drill` — CAM-drill · fonte · `root.innerHTML=´‹h2›Biblioteca de ferramentas‹/h2›‹p class="hint"›Salva neste navegador, neste endereço. Exporte um backup para levar a outro computador ou recuper…` · I□ V□ F□ R□
- [ ] **OPR-85C3AE9D75EC** · F5 · P0 · L[559](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L559) · `drill` — CAM-drill · fonte · `const drill=operation==='drill'&&allowFlatDrilling(),active=$('tool').value==='flat';` · I□ V□ F□ R□
- [ ] **OPR-A593B4073DE3** · F5 · P0 · L[561](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L561) · `drill` — CAM-drill · fonte · `const mode=vertical?'vertical':drill?'drill':'';` · I□ V□ F□ R□
- [ ] **OPR-057B8BB6EB49** · F5 · P0 · L[719](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L719) · `drill` — CAM-drill · fonte · `const drill=find('library-tool').value==='drill',drillType=find('library-drillKind').value;` · I□ V□ F□ R□
- [ ] **OPR-F896BD9C85D6** · F5 · P0 · L[756](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L756) · `drill` — CAM-drill · fonte · `function readForm(){const values={},drill=find('library-tool').value==='drill';for(const key of ['holderDiameter','holderLength'])if(original?.[key]!==undefined)va…` · I□ V□ F□ R□
- [ ] **OPR-648AE0700811** · F5 · P0 · L[766](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L766) · `drill` — CAM-drill · fonte · `if(operation==='drill')return tool.tool==='flat'?allowFlatDrilling():tool.tool==='drill'&&tool.drillKind!=='boring'&&(tool.drillKind??'twist')===(getDrillKind()??'…` · I□ V□ F□ R□
- [ ] **OPR-7E21E55C1D54** · F5 · P0 · L[773](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L773) · `drill` — CAM-drill · fonte · `return (tool.tool==='drill')===(operation==='drill')&&(operation==='vcarve'?tool.tool==='vbit':tool.tool!=='vbit'¦¦operation==='trace');` · I□ V□ F□ R□
- [ ] **OPR-B77744195F8A** · F5 · P0 · L[776](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L776) · `drill` — CAM-drill · fonte · `if((isSpecialMill(tool)¦¦tool.tool==='tap'¦¦tool.tool==='threadMill'¦¦tool.tool==='drill'¦¦['tap','drill','bore','thread','chamfer','screwSeat'].includes(getOperat…` · I□ V□ F□ R□
- [ ] **OPR-C926BD604D86** · F5 · P0 · L[801](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L801) · `drill` — CAM-drill · fonte · `if(tool.tool==='drill')useDrillExample(tool.drillKind??'twist');` · I□ V□ F□ R□
- [ ] **OPR-F6E1659A779D** · F5 · P0 · L[806](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L806) · `drill` — CAM-drill · fonte · `if(getOperation()==='drill')find('library-feed').value='';` · I□ V□ F□ R□
- [ ] **OPR-735EB46B8487** · F5 · P0 · L[822](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L822) · `drill` — CAM-drill · fonte · `const firstSpeed=(isUndercutTool(find('library-tool').value)¦¦isSpecialMill(find('library-tool').value)¦¦find('library-tool').value==='drill')&&['rpm','flutes'].in…` · I□ V□ F□ R□
- [ ] **OPR-6CE8282EB7FE** · F5 · P0 · L[858](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L858) · `drill` — CAM-drill · fonte · `if(find('library-tool').value==='drill'){` · I□ V□ F□ R□

## [src/ui/operation-draft-state.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js)

- [ ] **OPR-74313D657814** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js#L53) · `drill` — CAM-drill · fonte · `if(dxf&&!['drill','bore','thread','screwSeat','tap'].includes(op)){` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **OPR-5D19DC12D5D6** · F5 · P0 · L[478](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L478) · `drill` — CAM-drill · fonte · `const indexedOperations=new Set(['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']);` · I□ V□ F□ R□
- [ ] **OPR-D479C7B7FF91** · F5 · P0 · L[523](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L523) · `drill` — CAM-drill · fonte · `(parent,closeGrouping)=›strategyButton(parent,'drill','Furação','tool',closeGrouping),` · I□ V□ F□ R□
- [ ] **OPR-6E2BD4D40702** · F5 · P0 · L[527](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L527) · `drill` — CAM-drill · fonte · `holeGroup.hidden=!['drill','bore','thread','screwSeat','tap'].some(available);` · I□ V□ F□ R□

## [tests/auto/2d/drilling-cycles.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-cycles.test.mjs)

- [ ] **OPR-2B4166282284** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-cycles.test.mjs#L10) · `drill` — CAM-drill · testes · `const base={operation:'drill',drillPeck:4,drillRetract:2,top:0,safe:10,areaMode:'stock',originRef:'stock',` · I□ V□ F□ R□
- [ ] **OPR-D85D533A9666** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-cycles.test.mjs#L20) · `drill` — CAM-drill · testes · `return {...base,...defaultToolForOperation([],'drill',kind),drillCycle:cycle,...cycles[cycle],...overrides};` · I□ V□ F□ R□
- [ ] **OPR-56A66A63666D** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-cycles.test.mjs#L81) · `drill` — CAM-drill · testes · `assert.deepEqual(s.b,s.a);assert.equal(s.pauseReason,'drill');assert.equal(s.pauseSeconds,.125);` · I□ V□ F□ R□

## [tests/auto/2d/drilling-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-project.test.mjs)

- [ ] **OPR-54E31E1D2721** · F5 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-project.test.mjs#L26) · `drill` — CAM-drill · testes · `const cycle=(drillCycle,more={})=›({...setup,...defaultToolForOperation([],'drill',drillKindForCycle(drillCycle)),` · I□ V□ F□ R□
- [ ] **OPR-1129348D478C** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-project.test.mjs#L27) · `drill` — CAM-drill · testes · `operation:'drill',areaMode:'stock',drillHoles,drillCycle,drillPeck:4,drillRetract:1.5,` · I□ V□ F□ R□
- [ ] **OPR-4430B4490F00** · F5 · P0 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling-project.test.mjs#L39) · `drill` — CAM-drill · testes · `for(const key of Object.keys(p).filter(k=›k.startsWith('drill')¦¦['pilotDiameter','blankConfirmed'].includes(k)))` · I□ V□ F□ R□

## [tests/auto/2d/drilling.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs)

- [ ] **OPR-8D3937A717CE** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs#L23) · `drill` — CAM-drill · testes · `const tool={id:'a-drill',name:'Ø4 drill',toolNumber:4,tool:'drill',diameter:4,drillAngle:118,flute:15};` · I□ V□ F□ R□
- [ ] **OPR-E28316F315A5** · F5 · P0 · L[27](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs#L27) · `drill` — CAM-drill · testes · `assert.equal(defaultToolForOperation(parsedTools,'drill').id,tool.id);` · I□ V□ F□ R□
- [ ] **OPR-EEFE089934C4** · F5 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/drilling.test.mjs#L30) · `drill` — CAM-drill · testes · `const params={operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:15,drillCycle:'peck',drillPeck:4,drillRetract:2,` · I□ V□ F□ R□

## [tests/auto/2d/flat-drilling.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/flat-drilling.test.mjs)

- [ ] **OPR-5A0F58D7F1D9** · F5 · P0 · L[16](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/flat-drilling.test.mjs#L16) · `drill` — CAM-drill · testes · `const drill={...base,operation:'drill',areaMode:'stock',feed:127,drillCycle:'simple',drillAngle:180,` · I□ V□ F□ R□
- [ ] **OPR-9B1D81366C15** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/flat-drilling.test.mjs#L54) · `drill` — CAM-drill · testes · `for(const change of [{tool:'drill'},{diameter:3},{flute:10},{flutes:1},{reach:25},{shankDiameter:6},{holderDiameter:15}]){` · I□ V□ F□ R□
- [ ] **OPR-904B859E0FAC** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/flat-drilling.test.mjs#L107) · `drill` — CAM-drill · testes · `assert.doesNotThrow(()=›generate(model,{...drill,tool:'drill',drillAngle:118,limitBottomRef:undefined,limitTopRef:undefined}));` · I□ V□ F□ R□
- [ ] **OPR-55463193A2C8** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/flat-drilling.test.mjs#L114) · `drill` — CAM-drill · testes · `r=›r.p.tool='drill',r=›r.limits.bottom=-3` · I□ V□ F□ R□

## [tests/auto/2d/future-drill-caps.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs)

- [ ] **OPR-86001BE05168** · F5 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/future-drill-caps.test.mjs#L41) · `drill` — CAM-drill · testes · `const drill={...setup,operation:'drill',areaMode:'stock',tool:'drill',diameter:6,drillCycle:'peck',drillPeck:2,drillRetract:1,` · I□ V□ F□ R□

## [tests/auto/2d/profile-spoilboard.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs)

- [ ] **OPR-A814A485D6C5** · F5 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-spoilboard.test.mjs#L82) · `drill` — CAM-drill · testes · `for(const operation of ['contours2d','adaptive3d','parallel','trace','face','drill'])assert.throws(()=›limits({operation}));` · I□ V□ F□ R□

## [tests/auto/2d/profile-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs)

- [ ] **OPR-1B9415437669** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L68) · `drill` — CAM-drill · testes · `for(const [op,bench] of [['profile2d','indexed'],['profile2d','continuous'],['parallel','xyz'],['drill','xyz']]){` · I□ V□ F□ R□
- [ ] **OPR-CAE717D505BF** · F5 · P0 · L[270](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L270) · `drill` — CAM-drill · testes · `const drillOptions=['flat','ball','tapered-ball','drill'].map(value=›({value}));` · I□ V□ F□ R□
- [ ] **OPR-AEFDAEDDA9DB** · F5 · P0 · L[278](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L278) · `drill` — CAM-drill · testes · `strategies.push({...element(),dataset:{op:'drill'},onclick(){c.operation='drill';c.updateProfileUI();}});` · I□ V□ F□ R□
- [ ] **OPR-8F3221D33128** · F5 · P0 · L[279](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L279) · `drill` — CAM-drill · testes · `const drill={...base,operation:'drill',tool:'drill',areaMode:'stock',libraryToolId:'drill-4',drillCycle:'peck',drillPeck:4,drillRetract:2,drillAngle:118,safe:10};` · I□ V□ F□ R□
- [ ] **OPR-8C553592BDE2** · F5 · P0 · L[284](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L284) · `drill` — CAM-drill · testes · `assert.deepEqual(visibleTools(),['flat','drill']);assert.equal($('tool').value,'drill');` · I□ V□ F□ R□
- [ ] **OPR-59F84318A1E2** · F5 · P0 · L[334](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L334) · `drill` — CAM-drill · testes · `assert.throws(()=›c.applyLibraryTool(defaultToolForOperation([],'drill')),/incompatível/);` · I□ V□ F□ R□
- [ ] **OPR-6579E3AEAC22** · F5 · P0 · L[342](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L342) · `drill` — CAM-drill · testes · `c.toolLibrary={refreshPicker(){refreshes++;},getDefaultForOperation:()=›({...defaultToolForOperation([],'drill'),id:'test-drill'})};` · I□ V□ F□ R□
- [ ] **OPR-7FE2A0BD28F1** · F5 · P0 · L[345](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L345) · `drill` — CAM-drill · testes · `c.updateDrillingUI();assert.deepEqual(visibleTools(),['drill']);assert.throws(()=›c.applyLibraryTool(mill),/incompatível/);` · I□ V□ F□ R□
- [ ] **OPR-9AF85261521C** · F5 · P0 · L[375](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L375) · `drill` — CAM-drill · testes · `assert.deepEqual(visibleTools(),['drill']);assert.equal($('tool').value,'drill');assert.equal($('feed').value,'');` · I□ V□ F□ R□
- [ ] **OPR-3A54EC3877A2** · F5 · P0 · L[377](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-ui.test.mjs#L377) · `drill` — CAM-drill · testes · `$('drillCycle').value='peck';$('drillCycle').oninput();assert.deepEqual(visibleTools(),['flat','drill']);c.applyLibraryTool(mill);` · I□ V□ F□ R□

## [tests/auto/2d/screw-seat-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat-project.test.mjs)

- [ ] **OPR-73971D4F592F** · F5 · P0 · L[20](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/screw-seat-project.test.mjs#L20) · `drill` — CAM-drill · testes · `const drill={...base,operation:'drill',tool:'drill',drillAngle:118,drillCycle:'simple',drillRetract:1,` · I□ V□ F□ R□

## [tests/auto/2d/special-mill-operations.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs)

- [ ] **OPR-4301D60A08FA** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/special-mill-operations.test.mjs#L80) · `drill` — CAM-drill · testes · `for(const operation of ['adaptive2d','drill','photo','scallop','zContour','vcarve']){` · I□ V□ F□ R□

## [tests/auto/2d/tapping.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/tapping.test.mjs)

- [ ] **OPR-7616790BC448** · F5 · P0 · L[139](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/tapping.test.mjs#L139) · `drill` — CAM-drill · testes · `{threadStarts:2},{threadStarts:0},{threadSide:'external'},{threadHand:'unknown'},{tapKind:'mill'},{tool:'drill'},{operation:'drill'},{rotaryAngle:0},` · I□ V□ F□ R□
- [ ] **OPR-1E052BA95A19** · F5 · P0 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/tapping.test.mjs#L186) · `drill` — CAM-drill · testes · `const drill=(diameter,limitBottomOffset)=›generate(model,{...setup,operation:'drill',tool:'drill',drillAngle:118,` · I□ V□ F□ R□

## [tests/auto/3d/finishing-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-leads.test.mjs)

- [ ] **OPR-1BAFAC35FB1D** · F5 · P0 · L[344](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-leads.test.mjs#L344) · `drill` — CAM-drill · testes · `for(const [p,tool] of [[parallel,'drill'],[wall,'flat'],[scallop,'barrel']])` · I□ V□ F□ R□

## [tests/auto/3d/finishing-links.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs)

- [ ] **OPR-BF3DE8931388** · F5 · P0 · L[242](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/finishing-links.test.mjs#L242) · `drill` — CAM-drill · testes · `for(const [op,tool] of [[parallel,'drill'],[zLevel,'flat'],[scallop,'barrel']]){` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-cam.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-cam.test.mjs)

- [ ] **OPR-DF02B316662B** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-cam.test.mjs#L35) · `drill` — CAM-drill · testes · `{areaMode:'cad-pocket',cadPocket:{}},{operation:'drill',drillHoles:[{xy:[10,10]}]},{zRegion:[[1,1],[2,2]]}]){` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-clearance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-clearance.test.mjs)

- [ ] **OPR-BC3E643BB5E4** · F5 · P0 · L[90](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-clearance.test.mjs#L90) · `drill` — CAM-drill · testes · `const drill={...p,operation:'drill',areaMode:'stock',tool:'drill',drillAngle:118,drillCycle:'peck',` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining-cad.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs)

- [ ] **OPR-C0E2DBE1290D** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining-cad.test.mjs#L58) · `drill` — CAM-drill · testes · `const drill={...base,operation:'drill',tool:'drill',areaMode:'stock',drillHoles,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-machining.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs)

- [ ] **OPR-4D5B30C9BA7B** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-machining.test.mjs#L74) · `drill` — CAM-drill · testes · `const drill={...setup,operation:'drill',tool:'drill',drillAngle:118,drillCycle:'peck',drillPeck:4,drillRetract:2,` · I□ V□ F□ R□

## [tests/auto/assembly/assembly-project.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs)

- [ ] **OPR-76838542C0C1** · F5 · P0 · L[175](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/assembly/assembly-project.test.mjs#L175) · `drill` — CAM-drill · testes · `{operation:'drill',tool:'drill',areaMode:'stock',drillCycle:'simple',assemblyIds:['i3'],` · I□ V□ F□ R□

## [tests/auto/core/future-drill-plans.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs)

- [ ] **OPR-7EEF555E8509** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/future-drill-plans.test.mjs#L9) · `drill` — CAM-drill · testes · `const drill={...setup,operation:'drill',areaMode:'stock',tool:'drill',diameter:4,flute:15,drillAngle:118,` · I□ V□ F□ R□

## [tests/auto/core/plugin-rotary.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs)

- [ ] **OPR-3FD60257D7B1** · F5 · P0 · L[233](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L233) · `drill` — CAM-drill · testes · `for(const item of [['trace','trace'],['rough','external'],['M30'],{id:'drill'}])` · I□ V□ F□ R□
- [ ] **OPR-32BF88BBD2DF** · F5 · P0 · L[234](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-rotary.test.mjs#L234) · `drill` — CAM-drill · testes · `assert.throws(()=›proposedEditors({kind:'message',text:JSON.stringify(item)},['trace','rough','drill']));` · I□ V□ F□ R□

## [tests/auto/core/plugin-vectors.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs)

- [ ] **OPR-39DAB222CF66** · F5 · P0 · L[28](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs#L28) · `drill` — CAM-drill · testes · `...[1,2].map((diameter,i)=›({...heights,operation:'drill',areaMode:'stock',diameter,` · I□ V□ F□ R□
- [ ] **OPR-FF3F99E5F7BD** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/plugin-vectors.test.mjs#L35) · `drill` — CAM-drill · testes · `...[1,2].map(()=›({tool:'drill',flute:5,feed:60,plunge:60,rpm:3000,drillCycle:'simple',drillRetract:2,drillKind:'twist',drillAngle:118,drillPeck:4})),` · I□ V□ F□ R□

## [tests/auto/core/preset-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs)

- [ ] **OPR-94EAB3BC34AF** · F5 · P0 · L[314](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L314) · `drill` — CAM-drill · testes · `const storage=memory(),tool={id:'wood-bit',toolNumber:3,tool:'drill',diameter:5,drillAngle:118,flute:52,flutes:2};` · I□ V□ F□ R□
- [ ] **OPR-B7D53484CE54** · F5 · P0 · L[316](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L316) · `drill` — CAM-drill · testes · `assert.equal(records.length,6);assert.equal(preset.needsReview,true);assert.deepEqual(Object.keys(preset.operations),['drill']);` · I□ V□ F□ R□
- [ ] **OPR-637359881ABE** · F5 · P0 · L[317](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L317) · `drill` — CAM-drill · testes · `const p={...tool,operation:'drill',drillCycle:'peck',libraryToolId:tool.id,limitBottomOffset:-13,drillRetract:2};` · I□ V□ F□ R□
- [ ] **OPR-62A79D84EE43** · F5 · P0 · L[348](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/core/preset-library.test.mjs#L348) · `drill` — CAM-drill · testes · `const record=getPresetForTool(synced,tool.id,material),proposal=presetProposal(record,{...tool,operation:'drill',drillCycle:'peck'});` · I□ V□ F□ R□

## [tests/auto/geometry/closed-profiles.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/closed-profiles.test.mjs)

- [ ] **OPR-455D112D8760** · F5 · P0 · L[93](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/closed-profiles.test.mjs#L93) · `drill` — CAM-drill · testes · `const remappedDrill=rotateOperationRegions(model,model90,{operation:'drill',areaMode:'stock',drillHoles:[drillBefore]});` · I□ V□ F□ R□
- [ ] **OPR-5097DAAA70AD** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/closed-profiles.test.mjs#L96) · `drill` — CAM-drill · testes · `assert.equal(rotateOperationRegions(model,rotateModel(model,[15,0,0]),{operation:'drill',drillHoles:[drillBefore]}).needsAreaReview,true);` · I□ V□ F□ R□
- [ ] **OPR-1277EFDFAA6F** · F5 · P0 · L[239](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/closed-profiles.test.mjs#L239) · `drill` — CAM-drill · testes · `const drillParameters={...base,operation:'drill',tool:'drill',diameter:5,drillAngle:118,areaMode:'stock',drillCycle:'simple',drillRetract:2,` · I□ V□ F□ R□

## [tests/auto/geometry/origin-geometry.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-geometry.test.mjs)

- [ ] **OPR-D709B5F0D7A1** · F5 · P0 · L[145](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-geometry.test.mjs#L145) · `drill` — CAM-drill · testes · `const p={...setup,marginX:0,marginY:0,top:0,bottomMargin:0,operation:'drill',tool:'drill',areaMode:'stock',drillCycle:'simple',diameter:4,drillRetract:1,drillAngle…` · I□ V□ F□ R□

## [tests/auto/geometry/origin-holes.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-holes.test.mjs)

- [ ] **OPR-B2AAC89061A0** · F5 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/geometry/origin-holes.test.mjs#L87) · `drill` — CAM-drill · testes · `const p={...setup,operation:'drill',tool:'drill',areaMode:'stock',drillCycle:'simple',diameter:4,drillRetract:1,drillAngle:118,` · I□ V□ F□ R□

## [tests/auto/kernel/fixture-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/fixture-kernel-parity.test.mjs)

- [ ] **OPR-AE758C3D8E46** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/fixture-kernel-parity.test.mjs#L8) · `drill` — CAM-drill · testes · `{...flat,tool:'drill',drillAngle:118},{...flat,tool:'drill',drillAngle:180},` · I□ V□ F□ R□

## [tests/auto/kernel/link-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs)

- [ ] **OPR-59C89D8E6CFA** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/link-kernel-parity.test.mjs#L68) · `drill` — CAM-drill · testes · `replay({...base,tool:'drill',operation:'drill',drillAngle:118});` · I□ V□ F□ R□

## [tests/auto/kernel/rest-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/rest-kernel-parity.test.mjs)

- [ ] **OPR-D4FD3EFAE5B5** · F5 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/rest-kernel-parity.test.mjs#L23) · `drill` — CAM-drill · testes · `{tool:'drill',drillAngle:118},{tool:'drill',drillAngle:180},` · I□ V□ F□ R□

## [tests/auto/kernel/simulation-kernel-parity.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/simulation-kernel-parity.test.mjs)

- [ ] **OPR-84D4F3C0F01F** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/kernel/simulation-kernel-parity.test.mjs#L8) · `drill` — CAM-drill · testes · `{tool:'drill',drillAngle:118},{tool:'drill',drillAngle:180},` · I□ V□ F□ R□

## [tests/auto/manual/manual-posts.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs)

- [ ] **OPR-FE49EADEE46B** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/manual/manual-posts.test.mjs#L78) · `drill` — CAM-drill · testes · `assert.equal(code('drill'),p.id==='masso'?'maybe':'no');` · I□ V□ F□ R□

## [tests/auto/mcp/input-draft.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/input-draft.test.mjs)

- [ ] **OPR-49AF5172F3B7** · F5 · P0 · L[569](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/input-draft.test.mjs#L569) · `drill` — CAM-drill · testes · `assert.deepEqual(calls.map(p=›p.operation),['contours2d','drill','contours2d','drill']);` · I□ V□ F□ R□
- [ ] **OPR-C6BECFE22C5F** · F5 · P0 · L[699](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/input-draft.test.mjs#L699) · `drill` — CAM-drill · testes · `assert.equal(schema.selectionCount,operation==='drill'?4:1);` · I□ V□ F□ R□

## [tests/auto/mcp/mcp-app.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs)

- [ ] **OPR-879058899D88** · F5 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L87) · `drill` — CAM-drill · testes · `await query('add_operation',{operation:'drill',toolId:'default-hss-drill-6-57',` · I□ V□ F□ R□
- [ ] **OPR-A033C9577857** · F5 · P0 · L[513](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/mcp-app.test.mjs#L513) · `drill` — CAM-drill · testes · `for(const strategy of [{operation:'profile2d',profilePassMode:'vertical',tool:'flat'},{operation:'drill',drillCycle:'simple',tool:'flat'}]){` · I□ V□ F□ R□

## [tests/auto/mcp/xyz-candidate.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/xyz-candidate.test.mjs)

- [ ] **OPR-9B3035A46E72** · F5 · P0 · L[157](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/mcp/xyz-candidate.test.mjs#L157) · `drill` — CAM-drill · testes · `{parameters:{depth:2,pitch:4}},{selectionRef:'forged'},{operation:'drill'},{operation:'org.other.test:raster'}])` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-api.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs)

- [ ] **OPR-586A59AAF0A4** · F5 · P0 · L[92](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-api.test.mjs#L92) · `drill` — CAM-drill · testes · `const code=script(src,[{...section,operation:'drill',events}]);` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-integration.test.mjs)

- [ ] **OPR-701DD3A597E4** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-integration.test.mjs#L53) · `drill` — CAM-drill · testes · `for(const sample of ['linear','arcs','drill','origins']){` · I□ V□ F□ R□
- [ ] **OPR-9A6A879E2F37** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-integration.test.mjs#L137) · `drill` — CAM-drill · testes · `assert.match(await previewCustom(p,'drill'),/Z-4 F300\nG0 Z2\nG1 Z-8 F300\nG0 Z2\nG1 Z-10 F300/);` · I□ V□ F□ R□

## [tests/auto/postprocessors/cps-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs)

- [ ] **OPR-EC4B53F9CCC4** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L55) · `drill` — CAM-drill · testes · `['drill',{},1,'drill',0],['drill',{drillKind:'center',drillTipDiameter:2},2,'center drill',0,0,2],` · I□ V□ F□ R□
- [ ] **OPR-F2C49EF6DC86** · F5 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L56) · `drill` — CAM-drill · testes · `['drill',{drillKind:'reamer'},17,'reamer',0],['drill',{drillKind:'boring'},18,'boring bar',0],` · I□ V□ F□ R□
- [ ] **OPR-7FB329F39E04** · F5 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L57) · `drill` — CAM-drill · testes · `['drill',{drillKind:'countersink'},20,'countersink',0],['unmapped',{},0,'unknown tool type',null],` · I□ V□ F□ R□
- [ ] **OPR-5032DACFD02E** · F5 · P0 · L[58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/cps-tools.test.mjs#L58) · `drill` — CAM-drill · testes · `['constructor',{},0,'unknown tool type',null],['drill',{drillKind:'__proto__'},0,'unknown tool type',null]` · I□ V□ F□ R□

## [tests/auto/postprocessors/custom-motion.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs)

- [ ] **OPR-B13857D3A11F** · F5 · P0 · L[101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L101) · `drill` — CAM-drill · testes · `const options={operation:'drill',drillPeck:4,drillRetract:2,top:0,safe:10,areaMode:'stock',originRef:'stock',` · I□ V□ F□ R□
- [ ] **OPR-76164FD32008** · F5 · P0 · L[103](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/custom-motion.test.mjs#L103) · `drill` — CAM-drill · testes · `drillHoles:[[10,10],[30,20]].map(xy=›({kind:'manual',xy})),...defaultToolForOperation([],'drill','twist')};` · I□ V□ F□ R□

## [tests/auto/postprocessors/drill-dwell.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/drill-dwell.test.mjs)

- [ ] **OPR-E958D93E3484** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/drill-dwell.test.mjs#L6) · `drill` — CAM-drill · testes · `const emit=(postId,lines)=›[...postProcessLines(lines,getPostProcessor(postId),{tool:'drill'},'en')];` · I□ V□ F□ R□

## [tests/auto/postprocessors/masso-cycles.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-cycles.test.mjs)

- [ ] **OPR-9E1747F14DC1** · F5 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-cycles.test.mjs#L13) · `drill` — CAM-drill · testes · `...defaultToolForOperation([],'drill','twist'),operation:'drill',drillCycle,drillHoles:holes,` · I□ V□ F□ R□
- [ ] **OPR-16A2E176DFAA** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-cycles.test.mjs#L70) · `drill` — CAM-drill · testes · `['center',{...defaultToolForOperation([],'drill','center'),limitBottomOffset:-4}],` · I□ V□ F□ R□
- [ ] **OPR-C34BB0948D6E** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-cycles.test.mjs#L71) · `drill` — CAM-drill · testes · `['ream',{...defaultToolForOperation([],'drill','reamer'),blankConfirmed:true,pilotDiameter:5.8,drillPilotDepth:12}],` · I□ V□ F□ R□
- [ ] **OPR-7C746C5A74DC** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-cycles.test.mjs#L72) · `drill` — CAM-drill · testes · `['countersink',{...defaultToolForOperation([],'drill','countersink'),blankConfirmed:true,pilotDiameter:5,drillPilotDepth:12,limitBottomOffset:-3}]` · I□ V□ F□ R□

## [tests/auto/postprocessors/masso-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-tools.test.mjs)

- [ ] **OPR-6605E4A10E37** · F5 · P0 · L[99](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-tools.test.mjs#L99) · `drill` — CAM-drill · testes · `const p={operation:'drill',drillPeck:4,drillRetract:2,top:0,safe,areaMode:'stock',originRef:'stock',` · I□ V□ F□ R□
- [ ] **OPR-DFA3921C9267** · F5 · P0 · L[101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/masso-tools.test.mjs#L101) · `drill` — CAM-drill · testes · `...defaultToolForOperation([],'drill','twist'),drillCycle};` · I□ V□ F□ R□

## [tests/auto/postprocessors/nc-units.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-units.test.mjs)

- [ ] **OPR-0BE73FF89E7F** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/nc-units.test.mjs#L116) · `drill` — CAM-drill · testes · `const r=generate(demo(),{...defaultToolForOperation([],'drill','twist'),operation:'drill',drillCycle:'dwell',` · I□ V□ F□ R□

## [tests/auto/postprocessors/tool-files.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/tool-files.test.mjs)

- [ ] **OPR-5416D7ED4954** · F5 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/postprocessors/tool-files.test.mjs#L87) · `drill` — CAM-drill · testes · `const drilling={operation:'drill',tool:'drill',diameter:5,drillHoles:[{xy:[5,5]}]};` · I□ V□ F□ R□

## [tests/auto/projects/configuration-cad-update.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-cad-update.test.mjs)

- [ ] **OPR-246BB3508452** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/configuration-cad-update.test.mjs#L83) · `drill` — CAM-drill · testes · `state.operations[0].parameters={operation:'drill',areaMode:'stock',tool:'drill',diameter:4,` · I□ V□ F□ R□

## [tests/auto/projects/finishing-leads.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs)

- [ ] **OPR-5A0D422D93B8** · F5 · P0 · L[309](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/finishing-leads.test.mjs#L309) · `drill` — CAM-drill · testes · `if(operation==='parallel')assert.throws(()=›validateOperationParameters({...p,tool:'drill'},model.triangles.length),` · I□ V□ F□ R□

## [tests/auto/projects/native-selections.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs)

- [ ] **OPR-0EE943A9A8DC** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L21) · `drill` — CAM-drill · testes · `{id:'T2',measured:true,toolNumber:2,tool:'drill',diameter:5,drillAngle:118,flute:20,reach:30,flutes:2}],` · I□ V□ F□ R□
- [ ] **OPR-E40739BD65D2** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L24) · `drill` — CAM-drill · testes · `{id:'D5',approved:true,toolId:'T2',material,operation:'drill',parameters:{...common,` · I□ V□ F□ R□
- [ ] **OPR-0677B6E12203** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L33) · `drill` — CAM-drill · testes · `const request=(api,id='drill')=›({selectionRefs:api.list(id,1).map(row=›row.selectionRef),` · I□ V□ F□ R□
- [ ] **OPR-EC2EABE01FAD** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L34) · `drill` — CAM-drill · testes · `...(id==='drill'?{toolId:'T2',presetId:'D5'}:{toolId:'T1',presetId:'R6'})});` · I□ V□ F□ R□
- [ ] **OPR-F8D99E3B1866** · F5 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L48) · `drill` — CAM-drill · testes · `const holes=api.list('drill',1),floors=api.list('contours2d',1);` · I□ V□ F□ R□
- [ ] **OPR-38D4504B25DE** · F5 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L53) · `drill` — CAM-drill · testes · `{id:2,name:'Through holes',...api.resolve('drill',1,request(api))}];` · I□ V□ F□ R□
- [ ] **OPR-6D50786272EB** · F5 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L69) · `drill` — CAM-drill · testes · `assert.throws(()=›nativeOperationDescriptor('drill',1).parameters.properties.selectionRefs.maxItems=1001,TypeError);` · I□ V□ F□ R□
- [ ] **OPR-4769B67E9CD9** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L71) · `drill` — CAM-drill · testes · `assert.throws(()=›service(options).list('drill',1),{code:'OPERATION_DENIED'});` · I□ V□ F□ R□
- [ ] **OPR-F0FE305F1B1B** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L73) · `drill` — CAM-drill · testes · `assert.throws(()=›api.list('drill',2),{code:'UNSUPPORTED_OPERATION'});` · I□ V□ F□ R□
- [ ] **OPR-DBA27E740FA3** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L74) · `drill` — CAM-drill · testes · `assert.throws(()=›service().resolve('drill',1,input),{code:'INVALID_SELECTION'});` · I□ V□ F□ R□
- [ ] **OPR-6A48B5680007** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L78) · `drill` — CAM-drill · testes · `assert.throws(()=›api.resolve('drill',1,{...input,...extra}));` · I□ V□ F□ R□
- [ ] **OPR-C9531E36A79A** · F5 · P0 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L80) · `drill` — CAM-drill · testes · `api.resolve('drill',1,input).parameters.drillHoles[0].xy[0]=999;` · I□ V□ F□ R□
- [ ] **OPR-32F089E2507B** · F5 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L81) · `drill` — CAM-drill · testes · `assert.deepEqual(api.resolve('drill',1,input).parameters.drillHoles[0].xy,[10,10]);` · I□ V□ F□ R□
- [ ] **OPR-95343BB6A61D** · F5 · P0 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L85) · `drill` — CAM-drill · testes · `assert.throws(()=›api.resolve('drill',1,input));Object.assign(s,saved);` · I□ V□ F□ R□
- [ ] **OPR-30E9946A882B** · F5 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L94) · `drill` — CAM-drill · testes · `assert.equal(service().list('drill',1).length,3);` · I□ V□ F□ R□
- [ ] **OPR-6BE794C4279D** · F5 · P0 · L[99](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L99) · `drill` — CAM-drill · testes · `assert.throws(()=›service().list('drill',1),{code:'UNSUPPORTED_BODY'});` · I□ V□ F□ R□
- [ ] **OPR-A8C50EA6DD91** · F5 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L115) · `drill` — CAM-drill · testes · `assert.throws(()=›api.resolve('drill',1,request(api)),{code});` · I□ V□ F□ R□
- [ ] **OPR-DC156B2828E1** · F5 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L124) · `drill` — CAM-drill · testes · `const ticket=proposal.propose(proposal.ticket,[{id:1,name:'D5',...api.resolve('drill',1,input)}]);` · I□ V□ F□ R□
- [ ] **OPR-520A27EC5545** · F5 · P0 · L[126](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L126) · `drill` — CAM-drill · testes · `assert.throws(()=›api.resolve('drill',1,input),{code:'REVISION_CONFLICT'});` · I□ V□ F□ R□
- [ ] **OPR-E6A6ED70E21D** · F5 · P0 · L[137](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L137) · `drill` — CAM-drill · testes · `assert.deepEqual(api.list('drill',1)[0].entry,[-15,30,0]);` · I□ V□ F□ R□
- [ ] **OPR-BBC9C0FA383D** · F5 · P0 · L[138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/native-selections.test.mjs#L138) · `drill` — CAM-drill · testes · `const row=api.resolve('drill',1,request(api));` · I□ V□ F□ R□

## [tests/auto/projects/tap-roundtrip.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/tap-roundtrip.test.mjs)

- [ ] **OPR-B8F57F71B191** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/projects/tap-roundtrip.test.mjs#L76) · `drill` — CAM-drill · testes · `for(const patch of [{tapKind:'mill'},{tool:'drill'},{threadPitch:0},{tapLeadLength:15},{pilotDiameter:6}]){` · I□ V□ F□ R□

## [tests/auto/rotary/ddcs-index.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/ddcs-index.test.mjs)

- [ ] **OPR-57EEE68DB833** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/ddcs-index.test.mjs#L40) · `drill` — CAM-drill · testes · `const parameters=geometry.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-ab-equivalence.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-equivalence.test.mjs)

- [ ] **OPR-B7C4E6D10DB9** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-equivalence.test.mjs#L64) · `drill` — CAM-drill · testes · `const p=geo.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-ab-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-simulation.test.mjs)

- [ ] **OPR-5BCA3E3417B9** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-ab-simulation.test.mjs#L43) · `drill` — CAM-drill · testes · `const parameters=geometry.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-avoidance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-avoidance.test.mjs)

- [ ] **OPR-464DC44555CF** · F5 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-avoidance.test.mjs#L83) · `drill` — CAM-drill · testes · `const drill={p:{...base,operation:'drill',tool:'drill',drillAngle:118,rotaryAngle:0},` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-collisions.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs)

- [ ] **OPR-CDAC201C5833** · F5 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs#L47) · `drill` — CAM-drill · testes · `for(const tool of ['ball','tapered-ball','drill','vbit']){` · I□ V□ F□ R□
- [ ] **OPR-0D109C42D607** · F5 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs#L74) · `drill` — CAM-drill · testes · `assert.equal(point([0,0,0],{p:{tool:'drill',drillAngle:1}}).kind,'invalid');` · I□ V□ F□ R□
- [ ] **OPR-423683FBC44C** · F5 · P0 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-collisions.test.mjs#L130) · `drill` — CAM-drill · testes · `const tool=['flat','ball','tapered-ball','drill','vbit'][i%5],h=rand()*base.flute;` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-guards.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-guards.test.mjs)

- [ ] **OPR-BBE65D52FA6E** · F5 · P0 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-guards.test.mjs#L73) · `drill` — CAM-drill · testes · `const parameters=geometry.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-indexed-limits.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs)

- [ ] **OPR-328F179A9D56** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-indexed-limits.test.mjs#L25) · `drill` — CAM-drill · testes · `for(const operation of ['face','contours2d','adaptive2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']){` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-nc.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-nc.test.mjs)

- [ ] **OPR-E74FF7A49542** · F5 · P0 · L[90](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-nc.test.mjs#L90) · `drill` — CAM-drill · testes · `return operation(angle,box,{operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:38,` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-simulation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-simulation.test.mjs)

- [ ] **OPR-602E6FD8D413** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-simulation.test.mjs#L21) · `drill` — CAM-drill · testes · `const parameters=geo.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',` · I□ V□ F□ R□

## [tests/auto/rotary/rotary-stock-contact.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs)

- [ ] **OPR-34009E73A0CF** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs#L24) · `drill` — CAM-drill · testes · `const p={tool,diameter:2,drillAngle:118,flute:4,reach:7,shankDiameter:2,operation:tool==='drill'?'drill':'parallel',top:0,resolution:.3,safe:6,step:.5,feed:600,plu…` · I□ V□ F□ R□
- [ ] **OPR-39DAFEDEAE3A** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs#L40) · `drill` — CAM-drill · testes · `for(const tool of ['flat','drill'])for(const angle of [0,45,90]){` · I□ V□ F□ R□
- [ ] **OPR-A6E17E5B179E** · F5 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs#L43) · `drill` — CAM-drill · testes · `run('drill',90,'detail',-3.4);` · I□ V□ F□ R□
- [ ] **OPR-2D95740153F9** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/rotary-stock-contact.test.mjs#L44) · `drill` — CAM-drill · testes · `run('drill',90,'detail',-2,.25);` · I□ V□ F□ R□

## [tests/auto/rotary/unit-equivalence.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/unit-equivalence.test.mjs)

- [ ] **OPR-516DE151CE93** · F5 · P0 · L[42](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/rotary/unit-equivalence.test.mjs#L42) · `drill` — CAM-drill · testes · `return operation(i+1,'Bore '+angle,{operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',` · I□ V□ F□ R□

## [tests/auto/safety/collision-inspection.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/collision-inspection.test.mjs)

- [ ] **OPR-E3D3F2697352** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/collision-inspection.test.mjs#L15) · `drill` — CAM-drill · testes · `const p={operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:15,drillCycle:'simple',drillRetract:2,` · I□ V□ F□ R□

## [tests/auto/safety/flat-drill-consent.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/flat-drill-consent.test.mjs)

- [ ] **OPR-A971EC1D8233** · F5 · P0 · L[18](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/flat-drill-consent.test.mjs#L18) · `drill` — CAM-drill · testes · `const parameters={operation:'drill',tool,diameter:4,flute:15,drillAngle:tool==='flat'?180:118,drillCycle:'simple',drillRetract:2,` · I□ V□ F□ R□
- [ ] **OPR-E654E1574CFF** · F5 · P0 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/flat-drill-consent.test.mjs#L37) · `drill` — CAM-drill · testes · `const c={...project(entries),operationNames,operation:'drill',model,selectedMachine:defaultMachineProfile(),validate,` · I□ V□ F□ R□
- [ ] **OPR-06C80A261E15** · F5 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/flat-drill-consent.test.mjs#L76) · `drill` — CAM-drill · testes · `c.selectPlungeTool(new OperatorEvent('input',c.operation==='drill'?'tool':'profilePassMode'));` · I□ V□ F□ R□
- [ ] **OPR-83FCCBE887FC** · F5 · P0 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/safety/flat-drill-consent.test.mjs#L78) · `drill` — CAM-drill · testes · `c.p.plunge=92;if(c.operation==='drill')c.p.feed=92;` · I□ V□ F□ R□

## [tests/auto/simulation/elongated-stock.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/elongated-stock.test.mjs)

- [ ] **OPR-4F123BC163EB** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/elongated-stock.test.mjs#L9) · `drill` — CAM-drill · testes · `const p={operation:'drill',tool:'drill',diameter,drillCycle:'simple',drillAngle:180,resolution:.2,` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets-operation.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs)

- [ ] **OPR-ABB96667696E** · F5 · P0 · L[125](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets-operation.test.mjs#L125) · `drill` — CAM-drill · testes · `const h=harness('drill'),c=h.c;c.drillHoles=[{kind:'manual',xy:[4,5]}];c.$('tool').value='drill';` · I□ V□ F□ R□

## [tests/auto/simulation/material-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs)

- [ ] **OPR-7E6B953FE9E8** · F5 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/material-presets.test.mjs#L107) · `drill` — CAM-drill · testes · `for(const tool of ['',undefined,'drill','constructor','__proto__']){defaultBlocked('softwood',{...base,tool});mappingBlocked(manual,{...base,tool});}` · I□ V□ F□ R□

## [tests/auto/simulation/simulation-stock-clearance.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-stock-clearance.test.mjs)

- [ ] **OPR-2F9074B0660F** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-stock-clearance.test.mjs#L55) · `drill` — CAM-drill · testes · `[tool({tool:'drill',drillAngle:90}),.8],[tool({tool:'tapered-ball',taperAngle:4}),.4]]){` · I□ V□ F□ R□

## [tests/auto/simulation/simulation-tool-view.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-tool-view.test.mjs)

- [ ] **OPR-B431289CAFE8** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-tool-view.test.mjs#L33) · `drill` — CAM-drill · testes · `{...base,tool:'drill',drillAngle:118},{...base,tool:'drill',drillAngle:180},` · I□ V□ F□ R□
- [ ] **OPR-DCFA3755B0BF** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-tool-view.test.mjs#L34) · `drill` — CAM-drill · testes · `{...base,tool:'drill',drillAngle:90,drillKind:'center',drillTipDiameter:2,drillPilotLength:3,drillPilotAngle:118},` · I□ V□ F□ R□
- [ ] **OPR-B4F4E18A0B62** · F5 · P0 · L[35](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-tool-view.test.mjs#L35) · `drill` — CAM-drill · testes · `{...base,tool:'drill',drillAngle:90,drillKind:'countersink',drillTipDiameter:2},` · I□ V□ F□ R□
- [ ] **OPR-A7BBEE65E665** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/simulation-tool-view.test.mjs#L36) · `drill` — CAM-drill · testes · `{...base,tool:'drill',drillAngle:90,drillKind:'reamer',drillTipDiameter:5.5},` · I□ V□ F□ R□

## [tests/auto/simulation/stock-frames.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/stock-frames.test.mjs)

- [ ] **OPR-1E7283C12270** · F5 · P0 · L[172](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/simulation/stock-frames.test.mjs#L172) · `drill` — CAM-drill · testes · `p:{...result.p,operation:'drill',tool:'drill',diameter:5,drillAngle:118,depth:2,drillCycle:'simple'}};` · I□ V□ F□ R□

## [tests/auto/tools/barrel.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs)

- [ ] **OPR-B3D4A2A7B00B** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/barrel.test.mjs#L59) · `drill` — CAM-drill · testes · `for(const op of ['profile2d','trace','adaptive3d','contours2d','vcarve','drill','scallop','face','rough','adaptive2d',null]){` · I□ V□ F□ R□

## [tests/auto/tools/drill-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/drill-profile.test.mjs)

- [ ] **OPR-3A10364147D3** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/drill-profile.test.mjs#L12) · `drill` — CAM-drill · testes · `const drill={tool:'drill',diameter:8,flute:12,drillAngle:90};` · I□ V□ F□ R□
- [ ] **OPR-30489F1DECA9** · F5 · P0 · L[44](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/drill-profile.test.mjs#L44) · `drill` — CAM-drill · testes · `const boring={tool:'drill',diameter:8,flute:12,drillKind:'boring'};` · I□ V□ F□ R□

## [tests/auto/tools/form-profile.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs)

- [ ] **OPR-CE4D48A7DC14** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L66) · `drill` — CAM-drill · testes · `for(const op of ['face','rough','parallel','zContour','adaptive2d','adaptive3d','scallop','drill','contours2d','vcarve','photo',null])` · I□ V□ F□ R□
- [ ] **OPR-FEC516D37CFB** · F5 · P0 · L[96](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/form-profile.test.mjs#L96) · `drill` — CAM-drill · testes · `for(const tool of ['barrel','dovetail','t-slot','keyhole','face-mill','drill'])assert.equal(formProfileFromTool({tool}),null);` · I□ V□ F□ R□

## [tests/auto/tools/fusion-library.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/fusion-library.test.mjs)

- [ ] **OPR-45720D393783** · F5 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/fusion-library.test.mjs#L68) · `drill` — CAM-drill · testes · `const drill = tool(7,'drill',25.4);` · I□ V□ F□ R□
- [ ] **OPR-DD1BCE00D71E** · F5 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/fusion-library.test.mjs#L72) · `drill` — CAM-drill · testes · `assert.deepEqual(r.tools.map(t=›t.tool),['flat','ball','bull','vbit','tapered-ball','tapered-flat','drill']);` · I□ V□ F□ R□
- [ ] **OPR-6425CFF9DB23** · F5 · P0 · L[138](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/fusion-library.test.mjs#L138) · `drill` — CAM-drill · testes · `{...tool(),geometry:{...geometry,DC:2100}},tool(5,'drill'),tool(6,'bull nose end mill'),tool(7,'chamfer mill'));` · I□ V□ F□ R□

## [tests/auto/tools/operation-presets.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs)

- [ ] **OPR-6DFBB5FD3CE7** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L7) · `drill` — CAM-drill · testes · `const tools=defaultLibraryTools(),flat=tools.find(tool=›tool.tool==='flat'),drill=tools.find(tool=›tool.tool==='drill');` · I□ V□ F□ R□
- [ ] **OPR-AC49DA735E37** · F5 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/operation-presets.test.mjs#L15) · `drill` — CAM-drill · testes · `for(const operation of ['drill','tap','thread','chamfer'])assert.equal(resolvePresetTool(linked(operation),tools),null,operation);` · I□ V□ F□ R□

## [tests/auto/tools/roundover.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs)

- [ ] **OPR-EA5A0167132C** · F5 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/roundover.test.mjs#L40) · `drill` — CAM-drill · testes · `for(const op of ['parallel','adaptive2d','adaptive3d','vcarve','photo','contours2d','face','rough','drill','scallop','zContour',null])` · I□ V□ F□ R□

## [tests/auto/tools/slot-tools.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs)

- [ ] **OPR-09129A62FFCF** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/slot-tools.test.mjs#L59) · `drill` — CAM-drill · testes · `for(const op of ['trace','profile2d','face','parallel','scallop','drill','vcarve','contours2d']){` · I□ V□ F□ R□

## [tests/auto/tools/special-mills.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs)

- [ ] **OPR-2EB6D5065824** · F5 · P0 · L[114](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/special-mills.test.mjs#L114) · `drill` — CAM-drill · testes · `for(const operation of ['adaptive2d','zContour','scallop','drill','vcarve','photo',null,'unknown'])` · I□ V□ F□ R□

## [tests/auto/tools/thread-mill.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs)

- [ ] **OPR-0A47765B6F62** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/thread-mill.test.mjs#L36) · `drill` — CAM-drill · testes · `for(const op of ['bore','profile2d','parallel','trace','face','zContour','drill','scallop'])assert.equal(isMillCompatible(saved,op),false);` · I□ V□ F□ R□

## [tests/auto/tools/tool-defaults.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs)

- [ ] **OPR-F5609685EE39** · F5 · P0 · L[9](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L9) · `drill` — CAM-drill · testes · `assert.deepEqual(presets.map(t=›[t.tool,t.diameter,t.flute]),[['flat',4,15],['ball',4,12],['tapered-ball',1,20],['drill',5,52],['drill',3,33],['drill',6,57],['dril…` · I□ V□ F□ R□
- [ ] **OPR-920A14454296** · F5 · P0 · L[149](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-defaults.test.mjs#L149) · `drill` — CAM-drill · testes · `const seeded=seedDefaultTools(storage),drill=defaultToolForOperation(seeded,'drill');` · I□ V□ F□ R□

## [tests/auto/tools/tool-library-ui.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs)

- [ ] **OPR-83096EE4574E** · F5 · P0 · L[123](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L123) · `drill` — CAM-drill · testes · `const ball=h.ui.getDefaultForOperation('parallel');assert.equal(ball.id,'ball');assert.equal(ball.tool,'ball');assert.equal(ball.diameter,4);assert.equal(ball.flut…` · I□ V□ F□ R□
- [ ] **OPR-78344E3BB38A** · F5 · P0 · L[196](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L196) · `drill` — CAM-drill · testes · `assert.equal(initialPresets.filter(record=›record.referenceCutter.tool==='drill'&&!record.needsReview).length,24);assert.equal(managerRefreshes,1);assert.equal(ope…` · I□ V□ F□ R□
- [ ] **OPR-C81865F5FA75** · F5 · P0 · L[294](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L294) · `drill` — CAM-drill · testes · `for(operation of ['vcarve','parallel','drill','face','scallop','contours2d','adaptive2d'])assert.equal(listed(),false,operation);` · I□ V□ F□ R□
- [ ] **OPR-8FE953BDDB18** · F5 · P0 · L[328](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L328) · `drill` — CAM-drill · testes · `xyz=true;for(operation of ['drill','parallel','vcarve','contours2d','face','scallop','adaptive2d'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-B25F1182B880** · F5 · P0 · L[443](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L443) · `drill` — CAM-drill · testes · `for(operation of ['bore','trace','profile2d','drill','face','parallel','scallop'])assert.equal(listed(),false);` · I□ V□ F□ R□
- [ ] **OPR-7C70D7D76610** · F5 · P0 · L[469](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L469) · `drill` — CAM-drill · testes · `const h=harness({getOperation:()=› 'drill',allowFlatDrilling:()=›allow});` · I□ V□ F□ R□
- [ ] **OPR-4ED859584674** · F5 · P0 · L[471](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L471) · `drill` — CAM-drill · testes · `const drill=h.ui.getDefaultForOperation('drill');` · I□ V□ F□ R□
- [ ] **OPR-61552B145804** · F5 · P0 · L[476](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L476) · `drill` — CAM-drill · testes · `assert.equal(h.ui.getDefaultForOperation('drill').tool,'drill');` · I□ V□ F□ R□
- [ ] **OPR-8D4A31BD6D7C** · F5 · P0 · L[494](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L494) · `drill` — CAM-drill · testes · `let operation='drill',allowed=true;` · I□ V□ F□ R□
- [ ] **OPR-277C65FDAC66** · F5 · P0 · L[501](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L501) · `drill` — CAM-drill · testes · `tool.value='drill';h.ui.refresh();` · I□ V□ F□ R□
- [ ] **OPR-E237A00EA531** · F5 · P0 · L[541](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L541) · `drill` — CAM-drill · testes · `const h=harness({getOperation:()=› 'drill',getDrillKind:()=›kind});` · I□ V□ F□ R□
- [ ] **OPR-699985E026B1** · F5 · P0 · L[546](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L546) · `drill` — CAM-drill · testes · `const legacy=readToolLibrary(h.storage).filter(tool=›tool.tool==='drill'),saved=[];` · I□ V□ F□ R□
- [ ] **OPR-28BC214DFAD2** · F5 · P0 · L[550](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L550) · `drill` — CAM-drill · testes · `if(kind==='boring')assert.throws(()=›h.ui.getDefaultForOperation('drill',kind),/Mandrilamento/);` · I□ V□ F□ R□
- [ ] **OPR-C644944CF75E** · F5 · P0 · L[552](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L552) · `drill` — CAM-drill · testes · `const example=h.ui.getDefaultForOperation('drill',kind);` · I□ V□ F□ R□
- [ ] **OPR-920F47A355C1** · F5 · P0 · L[556](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L556) · `drill` — CAM-drill · testes · `field('new').click();field('name').value='T '+kind;field('tool').value='drill';field('tool').onchange();` · I□ V□ F□ R□
- [ ] **OPR-90016494C579** · F5 · P0 · L[580](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L580) · `drill` — CAM-drill · testes · `assert.deepEqual(visible(),[tool]);assert.deepEqual(h.ui.getDefaultForOperation('drill',kind),tool);` · I□ V□ F□ R□
- [ ] **OPR-2D0749CB444D** · F5 · P0 · L[598](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/tools/tool-library-ui.test.mjs#L598) · `drill` — CAM-drill · testes · `const params={...center,operation:'drill',drillCycle:'center'};` · I□ V□ F□ R□
