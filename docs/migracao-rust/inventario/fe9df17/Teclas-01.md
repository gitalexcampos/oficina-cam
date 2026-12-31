# Teclas · 1 a 191 de 191

[Guia](README.md) · [Índice](MATRIZ.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · TELA

Comparar posição, ícone, texto, estilo, área ativa, foco, teclado, gesto, estado normal e alternativo. Conferir o efeito real, o cancelamento e o retorno.

A caixa fecha o item após evidência e revisão. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. Registrar aparelho, fixture, captura, teste, versão, diferença e aprovação no [registro](REGISTRO.md). O link numérico aponta ao início do trecho ou do esquema da ferramenta.


## [src/app/app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js)

- [ ] **TEC-820442F0C621** · F1 · P1 · L[290](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L290) · `'focusin'` — `document.addEventListener('focusin',()=›spaceMouse.refreshFocus());` · I□ V□ F□ R□
- [ ] **TEC-443A4AE25D5C** · F1 · P1 · L[2508](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2508) · `'keydown'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&typeof leadUI!=='undefined'&&leadUI?.picking()){e.preventDefault();leadUI.stop();}else if(e.ke` · I□ V□ F□ R□
- [ ] **TEC-9F21595A9956** · F1 · P1 · L[2508](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2508) · `.key==='Escape'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&typeof leadUI!=='undefined'&&leadUI?.picking()){e.preventDefault();leadUI.stop();}else if(e.key==='Escape'&&pickingPro` · I□ V□ F□ R□
- [ ] **TEC-B8ED0AADE493** · F1 · P1 · L[2508](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2508) · `.key==='Escape'` — `leadUI!=='undefined'&&leadUI?.picking()){e.preventDefault();leadUI.stop();}else if(e.key==='Escape'&&pickingProfileTabs){e.preventDefault();setProfileTabPicking(false);}else if(e.key==='Escape'&&pickingArea){e.preventDe` · I□ V□ F□ R□
- [ ] **TEC-9EB466AC7DC7** · F1 · P1 · L[2508](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2508) · `.key==='Escape'` — `scape'&&pickingProfileTabs){e.preventDefault();setProfileTabPicking(false);}else if(e.key==='Escape'&&pickingArea){e.preventDefault();setAreaPicking(false);}});` · I□ V□ F□ R□
- [ ] **TEC-1897E899BFE2** · F1 · P1 · L[2612](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2612) · `'keydown'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&pickingZero){setZeroPicking(false);draw();$('pick-zero').focus({preventScroll:true});}});` · I□ V□ F□ R□
- [ ] **TEC-1897E899BFE2-2** · F1 · P1 · L[2612](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L2612) · `.key==='Escape'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&pickingZero){setZeroPicking(false);draw();$('pick-zero').focus({preventScroll:true});}});` · I□ V□ F□ R□
- [ ] **TEC-DC69284B60EB** · F1 · P1 · L[5024](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5024) · `'keydown'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&assemblyTargets.picking()){e.preventDefault();assemblyTargets.stop();}},true);` · I□ V□ F□ R□
- [ ] **TEC-DC69284B60EB-2** · F1 · P1 · L[5024](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5024) · `.key==='Escape'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&assemblyTargets.picking()){e.preventDefault();assemblyTargets.stop();}},true);` · I□ V□ F□ R□

## [src/app/startup.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js)

- [ ] **TEC-368159EFE96C** · F1 · P1 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js#L43) · `'keydown'` — `if(!opened)return;unbindLanguage();unsubscribeDate();opened=false;busy=false;lookupVersion++;doc.removeEventListener('keydown',keydown,true);` · I□ V□ F□ R□
- [ ] **TEC-490A73E8CD67** · F1 · P1 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js#L74) · `.key==='Escape'` — `if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(settingsUI?.hasPendingImport())settingsUI.cancel();else void act('continue');return;}` · I□ V□ F□ R□
- [ ] **TEC-A22055F95544** · F1 · P1 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js#L75) · `.key!=='Tab'` — `if(event.key!=='Tab')return;` · I□ V□ F□ R□
- [ ] **TEC-7026095A0B7F** · F1 · P1 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js#L78) · `.shiftKey` — `if(!focusable.includes(current)¦¦event.shiftKey&¤t===first¦¦!event.shiftKey&¤t===last){event.preventDefault();event.stopImmediatePropagation();(event.shiftKey?last:first).focus();}` · I□ V□ F□ R□
- [ ] **TEC-7026095A0B7F-2** · F1 · P1 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js#L78) · `.shiftKey` — `if(!focusable.includes(current)¦¦event.shiftKey&¤t===first¦¦!event.shiftKey&¤t===last){event.preventDefault();event.stopImmediatePropagation();(event.shiftKey?last:first).focus();}` · I□ V□ F□ R□
- [ ] **TEC-7026095A0B7F-3** · F1 · P1 · L[78](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js#L78) · `.shiftKey` — `if(!focusable.includes(current)¦¦event.shiftKey&¤t===first¦¦!event.shiftKey&¤t===last){event.preventDefault();event.stopImmediatePropagation();(event.shiftKey?last:first).focus();}` · I□ V□ F□ R□
- [ ] **TEC-18C97FDBF86F** · F1 · P1 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/startup.js#L83) · `'keydown'` — `root.addEventListener('cancel',event=›{event.preventDefault();if(settingsUI?.hasPendingImport())settingsUI.cancel();else void act('continue');});doc.addEventListener('keydown',keydown,true);` · I□ V□ F□ R□

## [src/application/input-jobs.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/input-jobs.js)

- [ ] **TEC-D3378D62DF68** · F1 · P1 · L[80](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/input-jobs.js#L80) · `.code==='REVISION_CONFLICT'` — `const state=failure.code==='REVISION_CONFLICT'?'stale':['UNSUPPORTED_BODY','UNSUPPORTED_TOPOLOGY','FILE_NOT_APPROVED',` · I□ V□ F□ R□

## [src/application/local-output.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/local-output.js)

- [ ] **TEC-ED9C6775CE94** · F1 · P1 · L[222](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/local-output.js#L222) · `.code==='TRAVEL_EXCEEDED'` — `record(error.code==='TRAVEL_EXCEEDED'?'travel':'plan','failed',error.code??error.message,{axis:error.axis,operationIndex:error.operationIndex});` · I□ V□ F□ R□
- [ ] **TEC-0BE4F8A92473** · F1 · P1 · L[356](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/local-output.js#L356) · `.code==='OUTPUT_INCOMPLETE'` — `if(error.code==='OUTPUT_INCOMPLETE'){error.outputReport=report;throw error;}` · I□ V□ F□ R□

## [src/application/plate-plan.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/plate-plan.js)

- [ ] **TEC-1CBB11E8F096** · F1 · P1 · L[163](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/application/plate-plan.js#L163) · `.code==='SIMULATION_LIMIT'` — `catch(error){requireInput(false,error?.code==='SIMULATION_LIMIT'?'SIMULATION_LIMIT':'SIMULATION_FAILED');}` · I□ V□ F□ R□

## [src/assembly/assembly-pack-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-pack-ui.js)

- [ ] **TEC-EC8091E3C302** · F1 · P1 · L[153](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-pack-ui.js#L153) · `.key==='Escape'` — `if(e.key==='Escape'){e.preventDefault();close();return;}` · I□ V□ F□ R□
- [ ] **TEC-A22A24C70D4B** · F1 · P1 · L[154](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-pack-ui.js#L154) · `.key==='Enter'` — `if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();calculate();}` · I□ V□ F□ R□

## [src/assembly/assembly-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js)

- [ ] **TEC-0C289E044250** · F1 · P1 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L119) · `.key==='ContextMenu'` — `n.onkeydown=e=›{if(e.key==='ContextMenu'¦¦e.shiftKey&&e.key==='F10')context(e,n,item.id);};` · I□ V□ F□ R□
- [ ] **TEC-0C289E044250-2** · F1 · P1 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L119) · `.shiftKey` — `n.onkeydown=e=›{if(e.key==='ContextMenu'¦¦e.shiftKey&&e.key==='F10')context(e,n,item.id);};` · I□ V□ F□ R□
- [ ] **TEC-0C289E044250-3** · F1 · P1 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L119) · `.key==='F10'` — `n.onkeydown=e=›{if(e.key==='ContextMenu'¦¦e.shiftKey&&e.key==='F10')context(e,n,item.id);};` · I□ V□ F□ R□
- [ ] **TEC-BC9F38A34FC2** · F1 · P1 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L186) · `'keydown'` — `if(!get()¦¦e.type==='keydown'&&e.key!=='ContextMenu'&&!(e.shiftKey&&e.key==='F10'))return;` · I□ V□ F□ R□
- [ ] **TEC-BC9F38A34FC2-2** · F1 · P1 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L186) · `.key!=='ContextMenu'` — `if(!get()¦¦e.type==='keydown'&&e.key!=='ContextMenu'&&!(e.shiftKey&&e.key==='F10'))return;` · I□ V□ F□ R□
- [ ] **TEC-BC9F38A34FC2-3** · F1 · P1 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L186) · `.shiftKey` — `if(!get()¦¦e.type==='keydown'&&e.key!=='ContextMenu'&&!(e.shiftKey&&e.key==='F10'))return;` · I□ V□ F□ R□
- [ ] **TEC-BC9F38A34FC2-4** · F1 · P1 · L[186](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L186) · `.key==='F10'` — `if(!get()¦¦e.type==='keydown'&&e.key!=='ContextMenu'&&!(e.shiftKey&&e.key==='F10'))return;` · I□ V□ F□ R□
- [ ] **TEC-4EEA5D970C83** · F1 · P1 · L[190](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L190) · `'keydown'` — `heading.addEventListener('keydown',groupContext,true);` · I□ V□ F□ R□
- [ ] **TEC-F7FB7D7ED703** · F1 · P1 · L[207](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L207) · `'keydown'` — `const r=anchor.getBoundingClientRect(),keyboard=e.type==='keydown';menu.hidden=false;` · I□ V□ F□ R□
- [ ] **TEC-545B6B208841** · F1 · P1 · L[212](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L212) · `.key==='Escape'` — `if(ev.key==='Escape'){ev.preventDefault();menu.hidden=true;anchor.focus();}` · I□ V□ F□ R□
- [ ] **TEC-6ABF4F50D114** · F1 · P1 · L[213](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L213) · `.key==='Tab'` — `if(ev.key==='Tab')menu.hidden=true;` · I□ V□ F□ R□
- [ ] **TEC-0CC2993F3183** · F1 · P1 · L[214](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L214) · `.key==='ArrowDown'` — `[...menu.querySelectorAll('button:enabled')];b[(b.indexOf(document.activeElement)+(ev.key==='ArrowDown'?1:-1)+b.length)%b.length].focus();}` · I□ V□ F□ R□

## [src/cam/3d/surface-arcs.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-arcs.js)

- [ ] **TEC-65033D2F48A3** · F5 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-arcs.js#L38) · `.code==='G17'` — `if(plane.code==='G17'¦¦Math.abs(a[1-axis]-b[1-axis])›1e-8)return false;` · I□ V□ F□ R□
- [ ] **TEC-2BD152671A59** · F5 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/3d/surface-arcs.js#L67) · `.code!=='SURFACE_GEOMETRY_LIMIT'` — `catch(error){if(error?.code!=='SURFACE_GEOMETRY_LIMIT')throw error;stats.budgetExhausted=true;}` · I□ V□ F□ R□

## [src/cam/adaptive/adaptive-helix-picks.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-helix-picks.js)

- [ ] **TEC-72CBF7116228** · F5 · P0 · L[59](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-helix-picks.js#L59) · `.code==='FIXTURE_COLLISION'` — `const fixture='code' in error&&error.code==='FIXTURE_COLLISION';` · I□ V□ F□ R□

## [src/cam/engine.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js)

- [ ] **TEC-ED4451316DF8** · F5 · P0 · L[687](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L687) · `.code==='G17'` — `return arcMode==='all'¦¦arcMode==='xy'&&mach3ArcPlane(arc).code==='G17'&&` · I□ V□ F□ R□
- [ ] **TEC-D09C2DA83E42** · F5 · P0 · L[696](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/engine.js#L696) · `.code==='G17'` — `if(arcMode==='radius'&&plane.code==='G17'){` · I□ V□ F□ R□

## [src/cam/leads/finishing-links.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/finishing-links.js)

- [ ] **TEC-259F41CC977E** · F5 · P0 · L[162](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/leads/finishing-links.js#L162) · `.code!=='SURFACE_GEOMETRY_LIMIT'` — `if(error?.code!=='SURFACE_GEOMETRY_LIMIT')throw error;` · I□ V□ F□ R□

## [src/cam/path-smoothing.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/path-smoothing.js)

- [ ] **TEC-325A4D0E02E4** · F5 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/path-smoothing.js#L63) · `.code!=='SURFACE_GEOMETRY_LIMIT'` — `catch(error){if(error?.code!=='SURFACE_GEOMETRY_LIMIT')throw error;stats.budgetExhausted=true;return false;}` · I□ V□ F□ R□

## [src/cam/rotary/rotary-regions.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-regions.js)

- [ ] **TEC-D27954C464CA** · F5 · P0 · L[399](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-regions.js#L399) · `'keydown'` — `document.addEventListener('keydown',e=›{` · I□ V□ F□ R□
- [ ] **TEC-EE1454B1DF9A** · F5 · P0 · L[400](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary-regions.js#L400) · `.key==='Escape'` — `if(e.key==='Escape'&&(pickMode¦¦drag)){` · I□ V□ F□ R□

## [src/cam/rotary/rotary.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js)

- [ ] **TEC-819B774D2211** · F5 · P0 · L[246](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L246) · `.code==='NO_ROTARY_EXCLUSION'` — `if(failure.code==='NO_ROTARY_EXCLUSION'&&error.inspection)failure.inspection=error.inspection;` · I□ V□ F□ R□
- [ ] **TEC-EF65717F88E2** · F5 · P0 · L[441](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L441) · `.key==='Enter'` — `get('extra-angle').onkeydown=e=›{if(e.key==='Enter'){e.preventDefault();get('add-angle').click();}};` · I□ V□ F□ R□
- [ ] **TEC-C254A7DAE22D** · F5 · P0 · L[489](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L489) · `.key==='Enter'` — `get('angle').onkeydown=e=›{if(e.key==='Enter'){e.preventDefault();get('angle-apply').click();}};` · I□ V□ F□ R□
- [ ] **TEC-43E4D3BE8315** · F5 · P0 · L[518](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/rotary/rotary.js#L518) · `.repeat` — `host.repeat(selected[0],copies);` · I□ V□ F□ R□

## [src/desktop/agent-chat.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/agent-chat.js)

- [ ] **TEC-B348B154C297** · F10 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/agent-chat.js#L65) · `.key!=='Enter'` — `if(event.key!=='Enter'¦¦event.shiftKey¦¦event.isComposing¦¦event.keyCode===229)return;` · I□ V□ F□ R□
- [ ] **TEC-B348B154C297-2** · F10 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/agent-chat.js#L65) · `.shiftKey` — `if(event.key!=='Enter'¦¦event.shiftKey¦¦event.isComposing¦¦event.keyCode===229)return;` · I□ V□ F□ R□
- [ ] **TEC-B348B154C297-3** · F10 · P0 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/agent-chat.js#L65) · `.isComposing` — `if(event.key!=='Enter'¦¦event.shiftKey¦¦event.isComposing¦¦event.keyCode===229)return;` · I□ V□ F□ R□
- [ ] **TEC-B0F3362394F7** · F10 · P0 · L[67](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/agent-chat.js#L67) · `.repeat` — `if(!event.repeat)send();` · I□ V□ F□ R□
- [ ] **TEC-EFBAFC7C788C** · F10 · P0 · L[437](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/agent-chat.js#L437) · `.key==='Escape'` — `if(event.key==='Escape'&&!event.isComposing&&event.target!==picker&&event.target!==access)hide();` · I□ V□ F□ R□
- [ ] **TEC-EFBAFC7C788C-2** · F10 · P0 · L[437](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/agent-chat.js#L437) · `.isComposing` — `if(event.key==='Escape'&&!event.isComposing&&event.target!==picker&&event.target!==access)hide();` · I□ V□ F□ R□

## [src/desktop/desktop-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/desktop-ui.js)

- [ ] **TEC-FEBEA10F48D8** · F10 · P0 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/desktop-ui.js#L130) · `'keydown'` — `inside.addEventListener('keydown',event=›{if(event.key==='Escape'&&!inside.querySelector('dialog[open]')){event.preventDefault();dialog.close();}});` · I□ V□ F□ R□
- [ ] **TEC-FEBEA10F48D8-2** · F10 · P0 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/desktop-ui.js#L130) · `.key==='Escape'` — `inside.addEventListener('keydown',event=›{if(event.key==='Escape'&&!inside.querySelector('dialog[open]')){event.preventDefault();dialog.close();}});` · I□ V□ F□ R□

## [src/desktop/desktop.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/desktop.js)

- [ ] **TEC-4E4796007A58** · F10 · P0 · L[115](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/desktop.js#L115) · `.code==='OUTPUT_CHANGED'` — `if(cause.code==='OUTPUT_CHANGED')throw cause;` · I□ V□ F□ R□

## [src/desktop/mcp-app.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js)

- [ ] **TEC-DDEE2030443C** · F10 · P0 · L[414](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L414) · `.code==='string'` — `const code=typeof error?.code==='string'&&Object.hasOwn(artifactErrors,error.code)?error.code:'INVALID_ARGUMENT';` · I□ V□ F□ R□

## [src/geometry/origin-geometry.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/geometry/origin-geometry.js)

- [ ] **TEC-4C16BE704BDF** · F5 · P0 · L[92](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/geometry/origin-geometry.js#L92) · `.key!=='string'` — `typeof ref.key!=='string'¦¦!/^(?:rim¦[#pd]\d{1,20})$/.test(ref.key)¦¦` · I□ V□ F□ R□

## [src/images/heightmap-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/heightmap-ui.js)

- [ ] **TEC-97A8C5529AA5** · F1 · P1 · L[169](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/heightmap-ui.js#L169) · `'keydown'` — `dialog.addEventListener('keydown',e=›e.stopPropagation());` · I□ V□ F□ R□

## [src/images/photo-view.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js)

- [ ] **TEC-28A5292326F7** · F1 · P1 · L[239](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L239) · `.key==='+'` — `if(e.key==='+'¦¦e.key==='=')magnify(1.4);` · I□ V□ F□ R□
- [ ] **TEC-28A5292326F7-2** · F1 · P1 · L[239](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L239) · `.key==='='` — `if(e.key==='+'¦¦e.key==='=')magnify(1.4);` · I□ V□ F□ R□
- [ ] **TEC-59D5F2FE234E** · F1 · P1 · L[240](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L240) · `.key==='-'` — `else if(e.key==='-')magnify(1/1.4);` · I□ V□ F□ R□
- [ ] **TEC-B0D4CC82D998** · F1 · P1 · L[241](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L241) · `.key==='Home'` — `else if(e.key==='Home'¦¦e.key==='0')magnify(0);` · I□ V□ F□ R□
- [ ] **TEC-B0D4CC82D998-2** · F1 · P1 · L[241](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L241) · `.key==='0'` — `else if(e.key==='Home'¦¦e.key==='0')magnify(0);` · I□ V□ F□ R□
- [ ] **TEC-764D76A5E2C6** · F1 · P1 · L[243](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L243) · `.key==='ArrowRight'` — `x=clamp(x+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.1/zoom);` · I□ V□ F□ R□
- [ ] **TEC-764D76A5E2C6-2** · F1 · P1 · L[243](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L243) · `.key==='ArrowLeft'` — `x=clamp(x+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.1/zoom);` · I□ V□ F□ R□
- [ ] **TEC-422B55FA88BF** · F1 · P1 · L[244](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L244) · `.key==='ArrowDown'` — `y=clamp(y+((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.1/zoom);paint();` · I□ V□ F□ R□
- [ ] **TEC-422B55FA88BF-2** · F1 · P1 · L[244](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-view.js#L244) · `.key==='ArrowUp'` — `y=clamp(y+((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.1/zoom);paint();` · I□ V□ F□ R□

## [src/images/relief-editor.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js)

- [ ] **TEC-F7FE7BE8D3BE** · F1 · P1 · L[311](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L311) · `'keydown'` — `dialog.addEventListener('keydown',event=›{` · I□ V□ F□ R□
- [ ] **TEC-730BEC5A7A8B** · F1 · P1 · L[312](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L312) · `.altKey` — `if(!active¦¦event.target.matches('input,select,textarea')¦¦event.altKey¦¦event.repeat)return;` · I□ V□ F□ R□
- [ ] **TEC-730BEC5A7A8B-2** · F1 · P1 · L[312](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L312) · `.repeat` — `if(!active¦¦event.target.matches('input,select,textarea')¦¦event.altKey¦¦event.repeat)return;` · I□ V□ F□ R□
- [ ] **TEC-DCD6DC1F76A3** · F1 · P1 · L[313](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L313) · `.ctrlKey` — `if(event.ctrlKey¦¦event.metaKey){` · I□ V□ F□ R□
- [ ] **TEC-DCD6DC1F76A3-2** · F1 · P1 · L[313](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L313) · `.metaKey` — `if(event.ctrlKey¦¦event.metaKey){` · I□ V□ F□ R□
- [ ] **TEC-196B49E3CBAB** · F1 · P1 · L[315](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L315) · `.shiftKey` — `event.preventDefault();edit(()=›event.shiftKey?session.redo():session.undo());` · I□ V□ F□ R□
- [ ] **TEC-02F551EF7AB5** · F1 · P1 · L[320](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L320) · `.key==='Escape'` — `else if(event.key==='Escape'&&compare){event.preventDefault();el('editor-compare').click();}` · I□ V□ F□ R□
- [ ] **TEC-4ABD49B29B34** · F1 · P1 · L[358](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/relief-editor.js#L358) · `.shiftKey` — `if(event.button===1¦¦event.button===2¦¦event.shiftKey)pan={x:event.clientX-offsetX,y:event.clientY-offsetY};` · I□ V□ F□ R□

## [src/images/vector-canvas.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js)

- [ ] **TEC-860670AD9299** · F1 · P1 · L[145](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L145) · `.key==='+'` — `if(e.key==='+'¦¦e.key==='=')magnify(1.4);` · I□ V□ F□ R□
- [ ] **TEC-860670AD9299-2** · F1 · P1 · L[145](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L145) · `.key==='='` — `if(e.key==='+'¦¦e.key==='=')magnify(1.4);` · I□ V□ F□ R□
- [ ] **TEC-C477F7F0E172** · F1 · P1 · L[146](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L146) · `.key==='-'` — `else if(e.key==='-')magnify(1/1.4);` · I□ V□ F□ R□
- [ ] **TEC-9E25835255E0** · F1 · P1 · L[147](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L147) · `.key==='Home'` — `else if(e.key==='Home')magnify(0);` · I□ V□ F□ R□
- [ ] **TEC-21570D9349D2** · F1 · P1 · L[149](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L149) · `.key==='ArrowRight'` — `x=clamp(x+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.1/zoom);` · I□ V□ F□ R□
- [ ] **TEC-21570D9349D2-2** · F1 · P1 · L[149](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L149) · `.key==='ArrowLeft'` — `x=clamp(x+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.1/zoom);` · I□ V□ F□ R□
- [ ] **TEC-5A5F749C9872** · F1 · P1 · L[150](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L150) · `.key==='ArrowDown'` — `y=clamp(y+((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.1/zoom);paint();` · I□ V□ F□ R□
- [ ] **TEC-5A5F749C9872-2** · F1 · P1 · L[150](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/vector-canvas.js#L150) · `.key==='ArrowUp'` — `y=clamp(y+((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.1/zoom);paint();` · I□ V□ F□ R□

## [src/importers/dxf-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/importers/dxf-ui.js)

- [ ] **TEC-4D9987DAA115** · F4 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/importers/dxf-ui.js#L24) · `'keydown'` — `dialog.addEventListener('keydown',event=›event.stopPropagation());` · I□ V□ F□ R□

## [src/importers/obj-import-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/importers/obj-import-ui.js)

- [ ] **TEC-6F33EBFE5D9A** · F4 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/importers/obj-import-ui.js#L25) · `'keydown'` — `dialog.addEventListener('keydown',event=›event.stopPropagation());` · I□ V□ F□ R□

## [src/machines/machine-canvas.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/machines/machine-canvas.js)

- [ ] **TEC-6469E2771C61** · F6 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/machines/machine-canvas.js#L113) · `.shiftKey` — `pointer={x:e.clientX,y:e.clientY,pan:e.button===2¦¦e.shiftKey,moved:false,yaw,pitch,dx,dy};` · I□ V□ F□ R□

## [src/machines/machine-editor.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/machines/machine-editor.js)

- [ ] **TEC-D400C8BD9A1C** · F6 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/machines/machine-editor.js#L72) · `'keydown'` — `dialog.addEventListener('keydown',e=›e.stopPropagation());` · I□ V□ F□ R□

## [src/plugins/plugin-action.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-action.js)

- [ ] **TEC-AEC0A2EF4292** · F10 · P0 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-action.js#L32) · `.key==='Escape'` — `if(event.key==='Escape'){event.preventDefault();close();}` · I□ V□ F□ R□

## [src/plugins/plugin-cuts-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-cuts-ui.js)

- [ ] **TEC-907F1ED7F908** · F10 · P0 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-cuts-ui.js#L75) · `.key==='Escape'` — `dialog.onkeydown=e=›{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}};` · I□ V□ F□ R□

## [src/plugins/plugin-rotary-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js)

- [ ] **TEC-23AFA5BD5206** · F10 · P0 · L[112](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/plugins/plugin-rotary-ui.js#L112) · `.key==='Escape'` — `dialog.onkeydown=e=›{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}};` · I□ V□ F□ R□

## [src/postprocessors/custom-editor.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-editor.js)

- [ ] **TEC-F2BF07FDE8C6** · F6 · P0 · L[563](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-editor.js#L563) · `'keydown'` — `dialog.addEventListener('keydown',event=›{` · I□ V□ F□ R□
- [ ] **TEC-5C44A496ABA2** · F6 · P0 · L[565](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-editor.js#L565) · `.ctrlKey` — `if((event.ctrlKey¦¦event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saveDraft();}` · I□ V□ F□ R□
- [ ] **TEC-5C44A496ABA2-2** · F6 · P0 · L[565](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-editor.js#L565) · `.metaKey` — `if((event.ctrlKey¦¦event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saveDraft();}` · I□ V□ F□ R□

## [src/postprocessors/custom-program.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js)

- [ ] **TEC-70F29FAB1BA7** · F6 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-program.js#L68) · `.repeat` — `if(!p.repeat&&!arc&&canOmit&&previous===key&&axes[a]===s&&a!=='a')return '';` · I□ V□ F□ R□

## [src/postprocessors/nc-kernel.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/nc-kernel.js)

- [ ] **TEC-61992D38A2FD** · F6 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/nc-kernel.js#L48) · `.code==='G17'` — `const n=append((plane.code==='G17'?5:plane.code==='G18'?7:9)+(arc.clockwise?0:1),x,y,z,feed);` · I□ V□ F□ R□
- [ ] **TEC-61992D38A2FD-2** · F6 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/nc-kernel.js#L48) · `.code==='G18'` — `const n=append((plane.code==='G17'?5:plane.code==='G18'?7:9)+(arc.clockwise?0:1),x,y,z,feed);` · I□ V□ F□ R□

## [src/projects/project-tabs.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-tabs.js)

- [ ] **TEC-F28A1C1B2404** · F4 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-tabs.js#L41) · `.key==='Home'` — `nst index=state.tabs.findIndex(item=›item.id===tab.id),n=state.tabs.length,next=event.key==='Home'?0:event.key==='End'?n-1:(index+(event.key==='ArrowRight'?1:-1)+n)%n;const target=state.tabs[next];if(target){nodes.get(` · I□ V□ F□ R□
- [ ] **TEC-2CE8AD25E2A2** · F4 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-tabs.js#L41) · `.key==='End'` — `findIndex(item=›item.id===tab.id),n=state.tabs.length,next=event.key==='Home'?0:event.key==='End'?n-1:(index+(event.key==='ArrowRight'?1:-1)+n)%n;const target=state.tabs[next];if(target){nodes.get(target.id)?.button.f` · I□ V□ F□ R□
- [ ] **TEC-F66DB778E5B4** · F4 · P0 · L[41](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project-tabs.js#L41) · `.key==='ArrowRight'` — `id),n=state.tabs.length,next=event.key==='Home'?0:event.key==='End'?n-1:(index+(event.key==='ArrowRight'?1:-1)+n)%n;const target=state.tabs[next];if(target){nodes.get(target.id)?.button.focus();invoke(onActivate,target.id);}` · I□ V□ F□ R□

## [src/projects/project.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js)

- [ ] **TEC-F14E351355EE** · F4 · P0 · L[846](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L846) · `.repeat` — `/[^a-zA-Z0-9+/]/.test(data.slice(0,data.length-padding))¦¦data.slice(data.length-padding)!=='='.repeat(padding))throw Error('Dados do STEP original inválidos.');` · I□ V□ F□ R□

## [src/simulation/simulation-timeline.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js)

- [ ] **TEC-A2D29A4F0B90** · F6 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L53) · `.altKey` — `if(disposed¦¦!visible¦¦event.altKey¦¦event.ctrlKey¦¦event.metaKey)return;` · I□ V□ F□ R□
- [ ] **TEC-A2D29A4F0B90-2** · F6 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L53) · `.ctrlKey` — `if(disposed¦¦!visible¦¦event.altKey¦¦event.ctrlKey¦¦event.metaKey)return;` · I□ V□ F□ R□
- [ ] **TEC-A2D29A4F0B90-3** · F6 · P0 · L[53](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L53) · `.metaKey` — `if(disposed¦¦!visible¦¦event.altKey¦¦event.ctrlKey¦¦event.metaKey)return;` · I□ V□ F□ R□
- [ ] **TEC-15585A859056** · F6 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L55) · `.key==='Home'` — `event.preventDefault();event.stopPropagation();stopDrag();if(event.key==='Home'){reset();return;}` · I□ V□ F□ R□
- [ ] **TEC-305808FB9FE8** · F6 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L56) · `.shiftKey` — `if(!dimensions())return;place();const step=event.shiftKey?40:10,dx=event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0,dy=event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0;` · I□ V□ F□ R□
- [ ] **TEC-305808FB9FE8-2** · F6 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L56) · `.key==='ArrowLeft'` — `if(!dimensions())return;place();const step=event.shiftKey?40:10,dx=event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0,dy=event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0;` · I□ V□ F□ R□
- [ ] **TEC-305808FB9FE8-3** · F6 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L56) · `.key==='ArrowRight'` — `if(!dimensions())return;place();const step=event.shiftKey?40:10,dx=event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0,dy=event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0;` · I□ V□ F□ R□
- [ ] **TEC-305808FB9FE8-4** · F6 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L56) · `.key==='ArrowUp'` — `if(!dimensions())return;place();const step=event.shiftKey?40:10,dx=event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0,dy=event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0;` · I□ V□ F□ R□
- [ ] **TEC-305808FB9FE8-5** · F6 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L56) · `.key==='ArrowDown'` — `if(!dimensions())return;place();const step=event.shiftKey?40:10,dx=event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0,dy=event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0;` · I□ V□ F□ R□
- [ ] **TEC-512AF65D1D2C** · F6 · P0 · L[60](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/simulation-timeline.js#L60) · `'keydown'` — `cleanup.push(listen(handle,'pointerdown',pointerDown),listen(handle,'keydown',keyDown),listen(handle,'lostpointercapture',pointerEnd));` · I□ V□ F□ R□

## [src/simulation/table-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/table-ui.js)

- [ ] **TEC-8536F10C5217** · F6 · P0 · L[157](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/table-ui.js#L157) · `.key==='Enter'` — `if(e.key==='Enter'){` · I□ V□ F□ R□
- [ ] **TEC-28A84EAF3074** · F6 · P0 · L[161](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/simulation/table-ui.js#L161) · `.key==='Escape'` — `if(e.key==='Escape'&&layout){` · I□ V□ F□ R□

## [src/ui/configuration-tree.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js)

- [ ] **TEC-A33D639ABEE5** · F3 · P1 · L[318](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L318) · `.key==='Tab'` — `if(event.key==='Tab'){closeMenu(true);return;}` · I□ V□ F□ R□
- [ ] **TEC-B3C1443DC5BD** · F3 · P1 · L[319](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L319) · `.key==='Escape'` — `if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeMenu(true);return;}` · I□ V□ F□ R□
- [ ] **TEC-E70BAE6BD0E0** · F3 · P1 · L[323](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L323) · `.key==='Home'` — `const index=event.key==='Home'?0:event.key==='End'?n-1:(buttons.indexOf(doc.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;` · I□ V□ F□ R□
- [ ] **TEC-E70BAE6BD0E0-2** · F3 · P1 · L[323](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L323) · `.key==='End'` — `const index=event.key==='Home'?0:event.key==='End'?n-1:(buttons.indexOf(doc.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;` · I□ V□ F□ R□
- [ ] **TEC-E70BAE6BD0E0-3** · F3 · P1 · L[323](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L323) · `.key==='ArrowDown'` — `const index=event.key==='Home'?0:event.key==='End'?n-1:(buttons.indexOf(doc.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;` · I□ V□ F□ R□
- [ ] **TEC-3A18F06AB8D4** · F3 · P1 · L[343](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L343) · `.shiftKey` — `if(key==='ContextMenu'¦¦key==='F10'&&event.shiftKey){event.stopPropagation();openMenu(id,event);return;}` · I□ V□ F□ R□

## [src/ui/form-editor.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js)

- [ ] **TEC-00074952BA76** · F3 · P1 · L[404](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L404) · `'keydown'` — `dialog.addEventListener('keydown',e=›e.stopPropagation());` · I□ V□ F□ R□

## [src/ui/help-menu.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js)

- [ ] **TEC-50F6B25307A8** · F3 · P1 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L30) · `'keydown'` — `toggle.addEventListener('keydown',event=›{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();expand();items[event.key==='ArrowUp'?items.length-1:0].focus();}});` · I□ V□ F□ R□
- [ ] **TEC-50F6B25307A8-2** · F3 · P1 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L30) · `.key==='ArrowUp'` — `toggle.addEventListener('keydown',event=›{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();expand();items[event.key==='ArrowUp'?items.length-1:0].focus();}});` · I□ V□ F□ R□
- [ ] **TEC-88F29255C468** · F3 · P1 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L31) · `'keydown'` — `menu.addEventListener('keydown',event=›{` · I□ V□ F□ R□
- [ ] **TEC-AAB7C3430BE2** · F3 · P1 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L32) · `.key==='Escape'` — `if(event.key==='Escape'){event.preventDefault();collapse(true);return;}` · I□ V□ F□ R□
- [ ] **TEC-5DA74B229B4B** · F3 · P1 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L34) · `.key==='Home'` — `Down','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}` · I□ V□ F□ R□
- [ ] **TEC-4AA3EFEFF6E5** · F3 · P1 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L34) · `.key==='End'` — `','End'].includes(event.key)){event.preventDefault();items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}` · I□ V□ F□ R□
- [ ] **TEC-A116B2842A4F** · F3 · P1 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L34) · `.key==='ArrowDown'` — `ntDefault();items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}` · I□ V□ F□ R□
- [ ] **TEC-1F1670676C36** · F3 · P1 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L36) · `'focusout'` — `root.addEventListener('focusout',event=›{if(!root.contains(event.relatedTarget))collapse();});` · I□ V□ F□ R□
- [ ] **TEC-998D46B343EB** · F3 · P1 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help-menu.js#L74) · `'keydown'` — `box.addEventListener('keydown',event=›event.stopPropagation());` · I□ V□ F□ R□

## [src/ui/help.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js)

- [ ] **TEC-691808C4398A** · F3 · P1 · L[91](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L91) · `'focusin'` — `listen(doc,'focusin',event=›{if(keyboard)enter(resolve(event.target),null);});` · I□ V□ F□ R□
- [ ] **TEC-7322064FFB09** · F3 · P1 · L[92](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L92) · `'focusout'` — `listen(doc,'focusout',event=›{if(keyboard&&resolve(event.relatedTarget)?.node!==anchor?.node){hide();anchor=null;}});` · I□ V□ F□ R□
- [ ] **TEC-C0B398827998** · F3 · P1 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L128) · `'keydown'` — `listen(doc,'keydown',event=›{` · I□ V□ F□ R□
- [ ] **TEC-857C3645EBA8** · F3 · P1 · L[129](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L129) · `.key==='Escape'` — `if(event.key==='Escape'){const wasOpen=!popup.hidden;dismissed=anchor?.node;hide();if(wasOpen){event.preventDefault();event.stopImmediatePropagation();}return;}` · I□ V□ F□ R□
- [ ] **TEC-5E88BE1C7633** · F3 · P1 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L130) · `.key==='Tab'` — `if(event.key==='Tab'){keyboard=true;hide();anchor=null;}else if(event.key!=='Shift'){dismissed=anchor?.node;hide();}` · I□ V□ F□ R□
- [ ] **TEC-5E88BE1C7633-2** · F3 · P1 · L[130](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/help.js#L130) · `.key!=='Shift'` — `if(event.key==='Tab'){keyboard=true;hide();anchor=null;}else if(event.key!=='Shift'){dismissed=anchor?.node;hide();}` · I□ V□ F□ R□

## [src/ui/recalculation-navigation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js)

- [ ] **TEC-1B07F771325A** · F3 · P1 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L31) · `'keydown'` — `if(event.type==='keydown'){` · I□ V□ F□ R□
- [ ] **TEC-5CB046D1AA52** · F3 · P1 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L32) · `.key==='Tab'` — `if(event.key==='Tab')return;` · I□ V□ F□ R□
- [ ] **TEC-4B9ABD2BFB9F** · F3 · P1 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L33) · `.key==='Escape'` — `if(event.key==='Escape'&&!inside)onEscape();` · I□ V□ F□ R□
- [ ] **TEC-0F4739C46FD7** · F3 · P1 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L34) · `.ctrlKey` — `else if((inside¦¦target.closest?.('#project-cancel'))&&!event.ctrlKey&&!event.metaKey&&!event.altKey)return;` · I□ V□ F□ R□
- [ ] **TEC-0F4739C46FD7-2** · F3 · P1 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L34) · `.metaKey` — `else if((inside¦¦target.closest?.('#project-cancel'))&&!event.ctrlKey&&!event.metaKey&&!event.altKey)return;` · I□ V□ F□ R□
- [ ] **TEC-0F4739C46FD7-3** · F3 · P1 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L34) · `.altKey` — `else if((inside¦¦target.closest?.('#project-cancel'))&&!event.ctrlKey&&!event.metaKey&&!event.altKey)return;` · I□ V□ F□ R□
- [ ] **TEC-E33267203CE9** · F3 · P1 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L36) · `'beforeinput'` — `else if(inside&&['beforeinput','input','change'].includes(event.type))return;` · I□ V□ F□ R□
- [ ] **TEC-97150110CAD0** · F3 · P1 · L[37](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L37) · `'keydown'` — `}else if(event.type==='keydown'){` · I□ V□ F□ R□
- [ ] **TEC-72D637ABD7B4** · F3 · P1 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L38) · `.key==='Escape'` — `if(event.key==='Escape')onEscape();` · I□ V□ F□ R□
- [ ] **TEC-32157169A733** · F3 · P1 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L39) · `.ctrlKey` — `else if(!event.ctrlKey&&!event.metaKey&&!event.altKey)return;` · I□ V□ F□ R□
- [ ] **TEC-32157169A733-2** · F3 · P1 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L39) · `.metaKey` — `else if(!event.ctrlKey&&!event.metaKey&&!event.altKey)return;` · I□ V□ F□ R□
- [ ] **TEC-32157169A733-3** · F3 · P1 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L39) · `.altKey` — `else if(!event.ctrlKey&&!event.metaKey&&!event.altKey)return;` · I□ V□ F□ R□
- [ ] **TEC-5CF1A0579000** · F3 · P1 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L43) · `'keydown'` — `for(const type of ['click','keydown','beforeinput','input','change','submit','dragover','drop']){` · I□ V□ F□ R□
- [ ] **TEC-5CF1A0579000-2** · F3 · P1 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/recalculation-navigation.js#L43) · `'beforeinput'` — `for(const type of ['click','keydown','beforeinput','input','change','submit','dragover','drop']){` · I□ V□ F□ R□

## [src/ui/tablet.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js)

- [ ] **TEC-705DC746205F** · F3 · P1 · L[287](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L287) · `'keydown'` — `on(doc,'keydown',e=›{` · I□ V□ F□ R□
- [ ] **TEC-6185848BC8AC** · F3 · P1 · L[288](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L288) · `.key==='Escape'` — `if(e.key==='Escape'&&menus.some(group=›group.classList.contains('touch-expanded'))){` · I□ V□ F□ R□

## [src/ui/unit-controls.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-controls.js)

- [ ] **TEC-B26935FB630C** · F3 · P1 · L[151](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-controls.js#L151) · `'keydown'` — `dialog.addEventListener('keydown',event=›event.stopPropagation());` · I□ V□ F□ R□

## [src/ui/unit-fields.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js)

- [ ] **TEC-DC58346211BF** · F3 · P1 · L[169](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L169) · `.ctrlKey` — `if(event.defaultPrevented¦¦event.ctrlKey¦¦event.altKey¦¦event.metaKey¦¦input.disabled¦¦input.readOnly)return;` · I□ V□ F□ R□
- [ ] **TEC-DC58346211BF-2** · F3 · P1 · L[169](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L169) · `.altKey` — `if(event.defaultPrevented¦¦event.ctrlKey¦¦event.altKey¦¦event.metaKey¦¦input.disabled¦¦input.readOnly)return;` · I□ V□ F□ R□
- [ ] **TEC-DC58346211BF-3** · F3 · P1 · L[169](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L169) · `.metaKey` — `if(event.defaultPrevented¦¦event.ctrlKey¦¦event.altKey¦¦event.metaKey¦¦input.disabled¦¦input.readOnly)return;` · I□ V□ F□ R□
- [ ] **TEC-FFF4E84E83E9** · F3 · P1 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L176) · `.key==='ArrowUp'` — `const step=Number(input.step)¦¦1,sign=event.key==='ArrowUp'?1:-1;` · I□ V□ F□ R□
- [ ] **TEC-2B6A3953CC72** · F3 · P1 · L[187](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L187) · `'focusin'` — `doc.addEventListener('focusin',e=›{if(e.target.matches?.(selector))adapt(e.target);},true);` · I□ V□ F□ R□
- [ ] **TEC-33AB827F61CE** · F3 · P1 · L[188](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L188) · `'keydown'` — `doc.addEventListener('keydown',keydown,true);` · I□ V□ F□ R□

## [src/ui/view-cube.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/view-cube.js)

- [ ] **TEC-3C6405EF10B8** · F3 · P1 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/view-cube.js#L24) · `'keydown'` — `const choose=()=›onSelect({yaw:face.yaw,pitch:face.pitch});g.addEventListener('click',choose);g.addEventListener('keydown',e=›{if(e.key==='Enter'¦¦e.key===' '){e.preventDefault();choose();}});` · I□ V□ F□ R□
- [ ] **TEC-3C6405EF10B8-2** · F3 · P1 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/view-cube.js#L24) · `.key==='Enter'` — `const choose=()=›onSelect({yaw:face.yaw,pitch:face.pitch});g.addEventListener('click',choose);g.addEventListener('keydown',e=›{if(e.key==='Enter'¦¦e.key===' '){e.preventDefault();choose();}});` · I□ V□ F□ R□
- [ ] **TEC-3C6405EF10B8-3** · F3 · P1 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/view-cube.js#L24) · `.key===' '` — `const choose=()=›onSelect({yaw:face.yaw,pitch:face.pitch});g.addEventListener('click',choose);g.addEventListener('keydown',e=›{if(e.key==='Enter'¦¦e.key===' '){e.preventDefault();choose();}});` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **TEC-85F25BBDEFAA** · F3 · P1 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L64) · `.key==='Escape'` — `if(e.key==='Escape'&&!options.hidden){e.preventDefault();e.stopPropagation();showOptions(false);switcher.focus();}` · I□ V□ F□ R□
- [ ] **TEC-228FF85CD36E** · F3 · P1 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L65) · `.key==='ArrowDown'` — `if(e.key==='ArrowDown'¦¦e.key==='ArrowUp'){` · I□ V□ F□ R□
- [ ] **TEC-228FF85CD36E-2** · F3 · P1 · L[65](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L65) · `.key==='ArrowUp'` — `if(e.key==='ArrowDown'¦¦e.key==='ArrowUp'){` · I□ V□ F□ R□
- [ ] **TEC-BB4BA80111F1** · F3 · P1 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L69) · `.key==='ArrowDown'` — `choices[(i+n+(e.key==='ArrowDown'?1:-1))%n].focus();` · I□ V□ F□ R□
- [ ] **TEC-86180A2249FE** · F3 · P1 · L[239](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L239) · `'keydown'` — `recalcDialog.addEventListener('keydown',event=›{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeRecalculationProgress();}});` · I□ V□ F□ R□
- [ ] **TEC-86180A2249FE-2** · F3 · P1 · L[239](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L239) · `.key==='Escape'` — `recalcDialog.addEventListener('keydown',event=›{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeRecalculationProgress();}});` · I□ V□ F□ R□
- [ ] **TEC-E545B0BD666A** · F3 · P1 · L[253](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L253) · `'keydown'` — `const bounds=anchor.getBoundingClientRect(),keyboard=event.type==='keydown',x=keyboard?bounds.left:event.clientX,y=keyboard?bounds.bottom:event.clientY,menuBounds=treeMenu.getBoundingClientRect()` · I□ V□ F□ R□
- [ ] **TEC-7E480BA8162B** · F3 · P1 · L[256](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L256) · `'keydown'` — `function operationContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;const row=event.target.closest('[data-operation` · I□ V□ F□ R□
- [ ] **TEC-1F83D2A53701** · F3 · P1 · L[256](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L256) · `.key!=='ContextMenu'` — `function operationContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;const row=event.target.closest('[data-operation-id]');if(!row)return;const` · I□ V□ F□ R□
- [ ] **TEC-E1EEA1E58DAA** · F3 · P1 · L[256](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L256) · `.shiftKey` — `ationContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;const row=event.target.closest('[data-operation-id]');if(!row)return;const id=Number(row.dat` · I□ V□ F□ R□
- [ ] **TEC-DDD38325791E** · F3 · P1 · L[256](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L256) · `.key==='F10'` — `(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;const row=event.target.closest('[data-operation-id]');if(!row)return;const id=Number(row.dataset.operationId);i` · I□ V□ F□ R□
- [ ] **TEC-DA2D1DA702E3** · F3 · P1 · L[257](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L257) · `'keydown'` — `function modelContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;showContextMenu(event,event.currentTarget,'model');}` · I□ V□ F□ R□
- [ ] **TEC-DA2D1DA702E3-2** · F3 · P1 · L[257](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L257) · `.key!=='ContextMenu'` — `function modelContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;showContextMenu(event,event.currentTarget,'model');}` · I□ V□ F□ R□
- [ ] **TEC-DA2D1DA702E3-3** · F3 · P1 · L[257](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L257) · `.shiftKey` — `function modelContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;showContextMenu(event,event.currentTarget,'model');}` · I□ V□ F□ R□
- [ ] **TEC-DA2D1DA702E3-4** · F3 · P1 · L[257](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L257) · `.key==='F10'` — `function modelContextMenu(event){if(event.type==='keydown'&&event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;showContextMenu(event,event.currentTarget,'model');}` · I□ V□ F□ R□
- [ ] **TEC-1013ED13879F** · F3 · P1 · L[258](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L258) · `'keydown'` — `$('program-list').addEventListener('contextmenu',operationContextMenu);$('program-list').addEventListener('keydown',operationContextMenu);` · I□ V□ F□ R□
- [ ] **TEC-F57C08DF7E5E** · F3 · P1 · L[259](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L259) · `'keydown'` — `for(const id of ['tree-model','tree-models-heading']){$(id).addEventListener('contextmenu',modelContextMenu);$(id).addEventListener('keydown',modelContextMenu);}` · I□ V□ F□ R□
- [ ] **TEC-28CAD0871BAB** · F3 · P1 · L[260](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L260) · `'keydown'` — `treeMenu.addEventListener('keydown',event=›{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeContextMenu(true);}else if(event.k` · I□ V□ F□ R□
- [ ] **TEC-0DED1FA534B5** · F3 · P1 · L[260](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L260) · `.key==='Escape'` — `treeMenu.addEventListener('keydown',event=›{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeContextMenu(true);}else if(event.key==='Tab')closeContextMenu();el` · I□ V□ F□ R□
- [ ] **TEC-FF3D6AA3FD1A** · F3 · P1 · L[260](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L260) · `.key==='Tab'` — `{event.preventDefault();event.stopPropagation();closeContextMenu(true);}else if(event.key==='Tab')closeContextMenu();else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const choic` · I□ V□ F□ R□
- [ ] **TEC-DF9B9A7AEC3F** · F3 · P1 · L[261](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L261) · `.key==='Home'` — `const index=event.key==='Home'?0:event.key==='End'?n-1:(choices.indexOf(document.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;` · I□ V□ F□ R□
- [ ] **TEC-DF9B9A7AEC3F-2** · F3 · P1 · L[261](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L261) · `.key==='End'` — `const index=event.key==='Home'?0:event.key==='End'?n-1:(choices.indexOf(document.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;` · I□ V□ F□ R□
- [ ] **TEC-DF9B9A7AEC3F-3** · F3 · P1 · L[261](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L261) · `.key==='ArrowDown'` — `const index=event.key==='Home'?0:event.key==='End'?n-1:(choices.indexOf(document.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;` · I□ V□ F□ R□
- [ ] **TEC-CF6BCC3726B5** · F3 · P1 · L[328](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L328) · `.key==='ArrowRight'` — `const next=(set.pages.indexOf(id)+(e.key==='ArrowRight'?1:-1)+count)%count;` · I□ V□ F□ R□
- [ ] **TEC-7ABB678BA0DD** · F3 · P1 · L[329](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L329) · `.key==='Home'` — `const index=e.key==='Home'?0:e.key==='End'?count-1:next;` · I□ V□ F□ R□
- [ ] **TEC-7ABB678BA0DD-2** · F3 · P1 · L[329](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L329) · `.key==='End'` — `const index=e.key==='Home'?0:e.key==='End'?count-1:next;` · I□ V□ F□ R□
- [ ] **TEC-99B9D956557B** · F3 · P1 · L[398](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L398) · `.key==='Escape'` — `if(e.key==='Escape'&&!menu.hidden){e.preventDefault();show(false);toggle.focus();}` · I□ V□ F□ R□
- [ ] **TEC-21DFB5AB220C** · F3 · P1 · L[399](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L399) · `.key==='ArrowDown'` — `if(e.key==='ArrowDown'&&(e.target===toggle¦¦e.target===primary)){` · I□ V□ F□ R□
- [ ] **TEC-C8C857AD9D78** · F3 · P1 · L[575](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L575) · `'keydown'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&!e.defaultPrevented&&!$('modal').open&&!$('asm-pack-dialog')?.open&&!inspector.hidden)close();});` · I□ V□ F□ R□
- [ ] **TEC-C8C857AD9D78-2** · F3 · P1 · L[575](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L575) · `.key==='Escape'` — `document.addEventListener('keydown',e=›{if(e.key==='Escape'&&!e.defaultPrevented&&!$('modal').open&&!$('asm-pack-dialog')?.open&&!inspector.hidden)close();});` · I□ V□ F□ R□
