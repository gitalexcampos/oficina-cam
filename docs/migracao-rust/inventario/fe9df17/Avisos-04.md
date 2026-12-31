# Avisos · 976 a 1014 de 1014

[Guia](README.md) · [Índice](MATRIZ.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · REGRA

Reproduzir condição, entrada válida e recusada, mensagens, bloqueios, efeitos, gravação, recuperação, percurso e NC aplicável.

A caixa fecha o item após evidência e revisão. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. Registrar aparelho, fixture, captura, teste, versão, diferença e aprovação no [registro](REGISTRO.md). O link numérico aponta ao início do trecho ou do esquema da ferramenta.


## [src/ui/lead-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js)

- [ ] **MSG-9D114F90792D** · F3 · P1 · L[465](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L465) · `status(` — `status('Limite de pontos atingido. Remova uma posição para adicionar outra.','error');return;` · I□ V□ F□ R□
- [ ] **MSG-5DFADCD71946** · F3 · P1 · L[470](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L470) · `status(` — `if(picking)status(pickingTip);` · I□ V□ F□ R□

## [src/ui/model-renderer.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/model-renderer.js)

- [ ] **MSG-ED88129A376C** · F3 · P1 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/model-renderer.js#L81) · `reason='` — `canvas.addEventListener?.('webglcontextlost',event=›{event.preventDefault();lost=true;cache=null;program=null;failed=null;stats.gpuBytes=stats.triangles=stats.vertices=0;stats.reason='context-lost';});` · I□ V□ F□ R□

## [src/ui/path-renderer.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/path-renderer.js)

- [ ] **MSG-A85F0820B491** · F3 · P1 · L[221](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/path-renderer.js#L221) · `reason='` — `event.preventDefault();lost=true;info=null;clear();stats.reason='context-lost';onChange?.();` · I□ V□ F□ R□

## [src/ui/pocket-selection.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js)

- [ ] **MSG-0A6026880F67** · F3 · P1 · L[237](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L237) · `title='` — `button.title='Remover cavidade '+(index+1);` · I□ V□ F□ R□

## [src/ui/screw-seat-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js)

- [ ] **MSG-CAF035DCE45C** · F3 · P1 · L[132](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L132) · `message='` — `let message='',incompatible=false;` · I□ V□ F□ R□
- [ ] **MSG-DA6A4E786476** · F3 · P1 · L[135](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L135) · `message='` — `if(!(p.seatPilotDepth›=d.tipDepth+.01-1e-9))message='Confirme o pré-furo e sua profundidade livre até abaixo da ponta da ferramenta.';` · I□ V□ F□ R□
- [ ] **MSG-A1BCFF9892BC** · F3 · P1 · L[136](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L136) · `message='` — `else if(p.drillHoles.some(h=›h.radius&&Math.abs(h.radius*2-p.pilotDiameter)›.001))message='O círculo define o centro. Confira se o diâmetro do pré-furo está correto.';` · I□ V□ F□ R□

## [src/ui/spacemouse-auto.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse-auto.js)

- [ ] **MSG-DAF6E74CBD1C** · F3 · P1 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse-auto.js#L26) · `notify(` — `Timer(timer);timer=null;if(controller.getState().connecting)controller.disconnect();}notify();if(enabled)void automatic();}` · I□ V□ F□ R□
- [ ] **MSG-AD596AB07480** · F3 · P1 · L[32](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse-auto.js#L32) · `notify(` — `win?.addEventListener?.('focus',retry);win?.addEventListener?.('online',retry);notify();` · I□ V□ F□ R□

## [src/ui/tablet-offline.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js)

- [ ] **MSG-40F4E410ED91** · F3 · P1 · L[39](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L39) · `confirm(` — `const confirmUntil=confirm()?Math.min(deadline-1000,Date.now()+5000):0;` · I□ V□ F□ R□
- [ ] **MSG-4D97D40B900D** · F3 · P1 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L84) · `detail='` — `let detail='';` · I□ V□ F□ R□
- [ ] **MSG-9CE0737FBF04** · F3 · P1 · L[85](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L85) · `reason='` — `let reason='';` · I□ V□ F□ R□
- [ ] **MSG-07ADAF807934** · F3 · P1 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L95) · `detail:'` — `const text=translate(status)+(detail?' · '+detail:'');` · I□ V□ F□ R□
- [ ] **MSG-97A47421E4B4** · F3 · P1 · L[126](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L126) · `reason='` — `reason='';` · I□ V□ F□ R□
- [ ] **MSG-3700F1342B8D** · F3 · P1 · L[194](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L194) · `reason='` — `reason='Aplicando atualização…';` · I□ V□ F□ R□
- [ ] **MSG-D3F20B8A3C2C** · F3 · P1 · L[204](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L204) · `reason='` — `reason='Feche as outras janelas do Oficina CAM e tente novamente.';` · I□ V□ F□ R□
- [ ] **MSG-97A47421E4B4-2** · F3 · P1 · L[222](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L222) · `reason='` — `reason='';` · I□ V□ F□ R□
- [ ] **MSG-97A47421E4B4-3** · F3 · P1 · L[230](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L230) · `reason='` — `reason='';` · I□ V□ F□ R□

## [src/ui/unit-fields.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js)

- [ ] **MSG-2BC14D00EC49** · F3 · P1 · L[73](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L73) · `message='` — `let message='';` · I□ V□ F□ R□

## [src/ui/view-cube.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/view-cube.js)

- [ ] **MSG-D4E7FE93D178** · F3 · P1 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/view-cube.js#L10) · `title='` — `=document.createElement('button');home.className='cube-home';home.type='button';home.title='Vista isométrica';home.setAttribute('aria-label','Cubo: vista isométrica');home.innerHTML='‹svg viewBox="0 0 20 20" aria` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **MSG-21E6BC34FFFB** · F3 · P1 · L[125](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L125) · `title='` — `portar STL');modelExport.id='model-export-stl';modelExport.type='button';modelExport.title='Exporta a malha incorporada ao projeto, antes da orientação CAM, sem o bloco ou o zero G54.';modelExport.onclick=()=›{if` · I□ V□ F□ R□
- [ ] **MSG-BADD7054DA71** · F3 · P1 · L[218](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L218) · `error:'` — `$('recalc-dialog-title').textContent=({running:'Recalculando percursos',done:'Percursos atualizados',error:'Recálculo incompleto',cancelled:'Recálculo cancelado'})[recalcState]??'Recálculo de percursos';` · I□ V□ F□ R□
- [ ] **MSG-5B794A3000B4** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `const sets={reach:{title:'Alcance da ferramenta',pages:['reach']},project:{title:'Configurações do aplicativo',pages:['project',...(pages.ai?['ai'` · I□ V□ F□ R□
- [ ] **MSG-2BB1BFF37BBE** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `const sets={reach:{title:'Alcance da ferramenta',pages:['reach']},project:{title:'Configurações do aplicativo',pages:['project',...(pages.ai?['ai']:[]),...(pages.plugins?['plugins']:[])]},model:{title:'` · I□ V□ F□ R□
- [ ] **MSG-92BE087F1A1A** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `,pages:['project',...(pages.ai?['ai']:[]),...(pages.plugins?['plugins']:[])]},model:{title:'Importar modelo',pages:['model']},setup:{title:'Configuração da montagem',pages:['orientation','origin','stock',...(fixt` · I□ V□ F□ R□
- [ ] **MSG-81008101CA76** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `ges.plugins?['plugins']:[])]},model:{title:'Importar modelo',pages:['model']},setup:{title:'Configuração da montagem',pages:['orientation','origin','stock',...(fixtures?['fixtures']:[]),...(machineLibrary?['machi` · I□ V□ F□ R□
- [ ] **MSG-BF581ECDA58B** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `stock',...(fixtures?['fixtures']:[]),...(machineLibrary?['machine']:[])]},operation:{title:'Operação de usinagem',pages:['strategy','tool','area','heights']},simulation:{title:'Simulação de usinagem',pages:['simu` · I□ V□ F□ R□
- [ ] **MSG-293081936928** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `title:'Operação de usinagem',pages:['strategy','tool','area','heights']},simulation:{title:'Simulação de usinagem',pages:['simulation']},output:{title:'Programa NC',pages:['output']},library:{title:'Biblioteca de` · I□ V□ F□ R□
- [ ] **MSG-BF1771762F29** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `,'heights']},simulation:{title:'Simulação de usinagem',pages:['simulation']},output:{title:'Programa NC',pages:['output']},library:{title:'Biblioteca de ferramentas e presets',pages:presetLibrary?['library','pres` · I□ V□ F□ R□
- [ ] **MSG-3FD7CC7A64FC** · F3 · P1 · L[272](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272) · `title:'` — `inagem',pages:['simulation']},output:{title:'Programa NC',pages:['output']},library:{title:'Biblioteca de ferramentas e presets',pages:presetLibrary?['library','presetlibrary']:['library']}};` · I□ V□ F□ R□
- [ ] **MSG-CC255892EFAE** · F3 · P1 · L[275](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L275) · `reason:'` — `))return false;const tab=libraryReturnContext.activeTab;return open('operation',tab,{reason:'return-operation',afterOpen:()=›$('tab-'+tab).focus({preventScroll:true})});}` · I□ V□ F□ R□
- [ ] **MSG-20C08B38B711** · F3 · P1 · L[570](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L570) · `reason:'` — `.sourceText??$('status').textContent).startsWith('Operação salva'))close({force:true,reason:'saved'});});` · I□ V□ F□ R□
- [ ] **MSG-1035F247741C** · F3 · P1 · L[572](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L572) · `reason:'` — `if(id!=='pick-zero-from-panel'¦¦!document.body?.classList?.contains('tablet'))close({force:true,reason:'pick'});` · I□ V□ F□ R□
- [ ] **MSG-328A2B663DB1** · F3 · P1 · L[574](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L574) · `reason:'` — `$('pick-zero').addEventListener('click',()=›{if(window.innerWidth‹1000&&!document.body?.classList?.contains('tablet'))close({force:true,reason:'pick'});});` · I□ V□ F□ R□
- [ ] **MSG-815FB930AA11** · F3 · P1 · L[598](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L598) · `reason:'` — `if(!state?.panel¦¦!sets[state.panel])return close({force:true,reason:'project-tab'});` · I□ V□ F□ R□
- [ ] **MSG-851507DB65F7** · F3 · P1 · L[601](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L601) · `reason:'` — `return open(state.panel,tab,{force:true,reason:'project-tab'});` · I□ V□ F□ R□

## [src/workers/cad-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js)

- [ ] **MSG-3CDCE1AC3F5D** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js#L14) · `error:'` — `if(count›250000){postMessage({error:'Limite: 250 mil triângulos.'});return;}` · I□ V□ F□ R□
- [ ] **MSG-A546C481A01D** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js#L21) · `error:'` — `postMessage({error:'Arquivo CAD inválido ou leitor local indisponível.'});` · I□ V□ F□ R□
