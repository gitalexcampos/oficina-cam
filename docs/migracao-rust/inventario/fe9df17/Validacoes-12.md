# Validacoes · 3576 a 3601 de 3601

[Guia](README.md) · [Índice](MATRIZ.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · REGRA

Reproduzir condição, entrada válida e recusada, mensagens, bloqueios, efeitos, gravação, recuperação, percurso e NC aplicável.

A caixa fecha o item após evidência e revisão. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. Registrar aparelho, fixture, captura, teste, versão, diferença e aprovação no [registro](REGISTRO.md). O link numérico aponta ao início do trecho ou do esquema da ferramenta.


## [src/ui/pocket-selection.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js)

- [ ] **VAL-4E720627BD03** · F3 · P0 · L[57](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L57) · `throw Error(` — `if(hits[1]?.distance‹1)throw Error('Os contornos se cruzam, se tocam ou são ambíguos.');` · I□ V□ F□ R□
- [ ] **VAL-0536CD944961** · F3 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L63) · `throw Error(` — `if(!xy)throw Error('Selecione uma região fechada do desenho.');` · I□ V□ F□ R□
- [ ] **VAL-B41C3955F325** · F3 · P0 · L[77](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L77) · `throw Error(` — `if(hits[1]&&hits[1].distance-hit.distance‹.5)throw Error('Há mais de um caminho neste ponto. Clique em um segmento exclusivo.');` · I□ V□ F□ R□
- [ ] **VAL-24EE5C3C806B** · F3 · P0 · L[79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L79) · `throw Error(` — `if(loopOnly&&kind==='open')throw Error('A cadeia está aberta. Escolha Cadeia para selecionar um trecho aberto.');` · I□ V□ F□ R□
- [ ] **VAL-BA9533B159DF** · F3 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L81) · `throw Error(` — `throw Error(kind==='open'?'O caminho está aberto. Use Trace para gravá-lo.':'O caminho está ramificado.');` · I□ V□ F□ R□
- [ ] **VAL-C24603660240** · F3 · P0 · L[94](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/pocket-selection.js#L94) · `throw Error(` — `throw Error('Há mais de um caminho neste ponto. Clique em um segmento exclusivo.');` · I□ V□ F□ R□

## [src/ui/profile-line-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js)

- [ ] **VAL-6C4A4B5EB3DD** · F3 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js#L15) · `throw Error(` — `if(!lines?.length)throw Error('Selecione uma ou mais linhas retas no modelo.');` · I□ V□ F□ R□
- [ ] **VAL-3DD73937CA16** · F3 · P0 · L[22](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js#L22) · `throw Error(` — `if(!matchesLineEndpoints(line,match,reversible)¦¦reversible&&(line.arc!==undefined¦¦line.points!==undefined))throw Error(stale);` · I□ V□ F□ R□
- [ ] **VAL-B3A8701BBA57** · F3 · P0 · L[38](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js#L38) · `throw Error(` — `if(!found)throw Error(options?.includeArcs?'Não foi possível identificar a aresta. Aproxime a vista e clique longe dos vértices.':'Nenhuma lin` · I□ V□ F□ R□

## [src/ui/spacemouse-camera.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse-camera.js)

- [ ] **VAL-D38F205CE1D6** · F3 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse-camera.js#L10) · `throw Error(` — `function frame(){const f=getFrame();if(!f¦¦!valid([f.scale,f.width,f.height,f.midX,f.midY],5)¦¦!valid(f.center,3)¦¦!(f.scale›0)¦¦!(f.width›0)¦¦!(f.height›0))throw Error('Vista 3D indisponível.');return f;}` · I□ V□ F□ R□
- [ ] **VAL-56B14428ED7D** · F3 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse-camera.js#L11) · `throw Error(` — `function radius(){const e=getModelExtents();if(!valid(e,6)¦¦e.slice(0,3).some((x,i)=›e[i+3]‹x))throw Error('Vista 3D indisponível.');return Math.max(1,Math.hypot(e[3]-e[0],e[4]-e[1],e[5]-e[2]));}` · I□ V□ F□ R□

## [src/ui/spacemouse.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js)

- [ ] **VAL-B1C7BF572AB1** · F3 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L30) · `fail(` — `function fail(message){serial++;ready=false;stopMoving();const old=driver;driver=null;settled(false);close(old);announce('error',message);}` · I□ V□ F□ R□
- [ ] **VAL-6903FB13394B** · F3 · P0 · L[49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L49) · `fail(` — `onConnect(){if(!current()){close(instance);return;}try{instance.create3dmouse(viewport,'Oficina CAM');}catch{fail('Não foi possível iniciar a navegação do 3DxWare. Atualize o driver e tente novamente.');}},` · I□ V□ F□ R□
- [ ] **VAL-8384F03130CB** · F3 · P0 · L[51](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L51) · `fail(` — `onDisconnect(){if(current())fail('A conexão com o 3DxWare foi encerrada. Clique em Conectar para tentar novamente.');},` · I□ V□ F□ R□
- [ ] **VAL-A46328F2CA20** · F3 · P0 · L[81](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L81) · `fail(` — `timer=setTimer(()=›{if(current())fail('Não foi possível conectar ao 3DxWare. Verifique se o driver 10.8.12 ou superior está em execução e se o navegador permi` · I□ V□ F□ R□
- [ ] **VAL-5A788701E335** · F3 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L82) · `fail(` — `if(instance.connect()===0)fail('O navegador não conseguiu iniciar a conexão local com o 3DxWare. Confira as permissões e tente novamente.');` · I□ V□ F□ R□
- [ ] **VAL-50E2EA537033** · F3 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L83) · `fail(` — `}catch{fail('Não foi possível conectar ao 3DxWare. Verifique o driver e a permissão de acesso à rede local.');}` · I□ V□ F□ R□

## [src/ui/tablet-offline.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js)

- [ ] **VAL-7C6C639D675A** · F3 · P0 · L[124](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L124) · `throw Error(` — `if(!info.revision¦¦!info.version)throw Error('metadata');` · I□ V□ F□ R□
- [ ] **VAL-850861B6BB8F** · F3 · P0 · L[207](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L207) · `throw Error(` — `if(result.state!=='accepted')throw Error('staged files');` · I□ V□ F□ R□

## [src/ui/ui-preferences.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/ui-preferences.js)

- [ ] **VAL-B382C446713D** · F3 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/ui-preferences.js#L7) · `throw Error(` — `if(!storage?.setItem)throw Error('Não foi possível salvar a preferência neste navegador.');` · I□ V□ F□ R□

## [src/ui/unit-fields.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js)

- [ ] **VAL-3E9D7D6512BB** · F3 · P0 · L[84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L84) · `setCustomValidity(` — `input.setCustomValidity(message);` · I□ V□ F□ R□
- [ ] **VAL-CBB74EA0E736** · F3 · P0 · L[133](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L133) · `setCustomValidity(` — `input.setCustomValidity('');` · I□ V□ F□ R□

## [src/ui/units.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/units.js)

- [ ] **VAL-5770F8751146** · F3 · P0 · L[15](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/units.js#L15) · `throw new RangeError(` — `if(unit!=='mm'&&unit!=='in')throw new RangeError('Invalid length unit');` · I□ V□ F□ R□
- [ ] **VAL-C50FADC60BF1** · F3 · P0 · L[62](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/units.js#L62) · `throw Error(` — `!['project','mm','in'].includes(value.output))throw Error('Formato ou versão de projeto não reconhecido.');` · I□ V□ F□ R□

## [src/workers/input-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/input-worker.js)

- [ ] **VAL-55CBB18984E3** · F5 · P0 · L[31](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/input-worker.js#L31) · `throw Error(` — `throw Error('Invalid input task');` · I□ V□ F□ R□

## [src/workers/worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js)

- [ ] **VAL-EB0496512B21** · F5 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L64) · `throw Error(` — `throw Error('Operação inválida.');` · I□ V□ F□ R□
