# Dados · 651 a 740 de 740

[Guia](README.md) · [Índice](MATRIZ.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · REGRA

Reproduzir condição, entrada válida e recusada, mensagens, bloqueios, efeitos, gravação, recuperação, percurso e NC aplicável.

A caixa fecha o item após evidência e revisão. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. Registrar aparelho, fixture, captura, teste, versão, diferença e aprovação no [registro](REGISTRO.md). O link numérico aponta ao início do trecho ou do esquema da ferramenta.


## [src/tools/tool-library.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js)

- [ ] **DAD-924ACA3C4B8A** · F1 · P0 · L[749](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L749) · `structuredClone(` — `function fill(tool=null){original=tool?structuredClone(tool):null;const values=tool??{name:'',toolNumber:Math.min(999,Array.from({length:999},(_,i)=›i+1).find(n=›!records.some` · I□ V□ F□ R□
- [ ] **DAD-9F3BFBA2E528** · F1 · P0 · L[779](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L779) · `structuredClone(` — `applyTool(structuredClone(tool),event);` · I□ V□ F□ R□

## [src/ui/configuration-machining.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-machining.js)

- [ ] **DAD-B857B9862D03** · F3 · P0 · L[209](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-machining.js#L209) · `JSON.stringify(` — `const signature=JSON.stringify([text.fresh,choices]);` · I□ V□ F□ R□

## [src/ui/configuration-tree.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js)

- [ ] **DAD-CC0FD21193B9** · F3 · P0 · L[176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L176) · `invoke(` — `async function invoke(action,id,name,...args){` · I□ V□ F□ R□
- [ ] **DAD-E68F9D1F1952** · F3 · P0 · L[260](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L260) · `invoke(` — `closeDialog(false);void invoke(action,null,null,{source,ids});return;` · I□ V□ F□ R□
- [ ] **DAD-19DDBE89E613** · F3 · P0 · L[269](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L269) · `invoke(` — `closeDialog(false);void invoke(action,id,name);` · I□ V□ F□ R□
- [ ] **DAD-7175F9C8A9B2** · F3 · P0 · L[305](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L305) · `invoke(` — `if(['activate','up','down'].includes(action))void invoke(action,id);` · I□ V□ F□ R□
- [ ] **DAD-E30FA81FA865** · F3 · P0 · L[337](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/configuration-tree.js#L337) · `invoke(` — `if(state.activeId!==id){void invoke('activate',id);return;}` · I□ V□ F□ R□

## [src/ui/dovetail-joint-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js)

- [ ] **DAD-FBA74C9FB055** · F3 · P0 · L[52](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L52) · `JSON.stringify(` — `const key=JSON.stringify([flat,selected]);` · I□ V□ F□ R□
- [ ] **DAD-D7837BB59E13** · F3 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L76) · `structuredClone(` — `p.jointRoughTool=structuredClone(selected);` · I□ V□ F□ R□
- [ ] **DAD-57D5502878C1** · F3 · P0 · L[121](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L121) · `structuredClone(` — `selected=p.jointRoughTool?structuredClone(p.jointRoughTool):null;` · I□ V□ F□ R□
- [ ] **DAD-2EBB47BBE10A** · F3 · P0 · L[129](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L129) · `structuredClone(` — `if(event.target===tools)selected=structuredClone(options.get(tools.value)??null);` · I□ V□ F□ R□

## [src/ui/draft-tree.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/draft-tree.js)

- [ ] **DAD-35078374DE12** · F3 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/draft-tree.js#L74) · `structuredClone(` — `snapshot:()=›drafts.length?{drafts:structuredClone(drafts)}:{},` · I□ V□ F□ R□
- [ ] **DAD-5A53F461A774** · F3 · P0 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/draft-tree.js#L75) · `structuredClone(` — `restore(items=[]){drafts=structuredClone(items);},` · I□ V□ F□ R□
- [ ] **DAD-C9AB9C9590C0** · F3 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/draft-tree.js#L82) · `structuredClone(` — `const p=remap(structuredClone(d.parameters));` · I□ V□ F□ R□

## [src/ui/form-3d-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-3d-ui.js)

- [ ] **DAD-6C082F4FE583** · F3 · P0 · L[23](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-3d-ui.js#L23) · `JSON.stringify(` — `const key=JSON.stringify([tools,selected]);` · I□ V□ F□ R□
- [ ] **DAD-B6EBB02C7EEE** · F3 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-3d-ui.js#L40) · `structuredClone(` — `selected=structuredClone(p.formRoughTool??null);` · I□ V□ F□ R□
- [ ] **DAD-B6B9CDA898CD** · F3 · P0 · L[45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-3d-ui.js#L45) · `structuredClone(` — `return enabled.checked?{formRoughTool:structuredClone(selected),formFinishNumber:$('tool-number').valueAsNumber,` · I□ V□ F□ R□
- [ ] **DAD-5F3B6F34B9A9** · F3 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-3d-ui.js#L48) · `structuredClone(` — `list.onchange=()=›{selected=list.value===''?null:structuredClone(options[Number(list.value)]);onChange();};` · I□ V□ F□ R□

## [src/ui/form-editor.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js)

- [ ] **DAD-2C566E3C1CD2** · F3 · P0 · L[107](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L107) · `structuredClone(` — `let state=structuredClone(formProfile¦¦(surface?surfaceSample():sample())),selected=0,model=null,drag,view,extents,pendingDXF;` · I□ V□ F□ R□
- [ ] **DAD-B852068C39CD** · F3 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L128) · `JSON.stringify(` — `if(JSON.stringify(state)===JSON.stringify(previous))return;` · I□ V□ F□ R□
- [ ] **DAD-B852068C39CD-2** · F3 · P0 · L[128](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L128) · `JSON.stringify(` — `if(JSON.stringify(state)===JSON.stringify(previous))return;` · I□ V□ F□ R□
- [ ] **DAD-5000EC3E8B6C** · F3 · P0 · L[132](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L132) · `structuredClone(` — `if(remember)pushAfter(value);else state=structuredClone(value);` · I□ V□ F□ R□
- [ ] **DAD-69DDEBBB31B1** · F3 · P0 · L[140](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L140) · `structuredClone(` — `function pushAfter(value){const old=state;state=structuredClone(value);push(old);}` · I□ V□ F□ R□
- [ ] **DAD-EC96DC7CC0B6** · F3 · P0 · L[142](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L142) · `structuredClone(` — `const before=structuredClone(state);` · I□ V□ F□ R□
- [ ] **DAD-2879D1AF8633** · F3 · P0 · L[177](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L177) · `structuredClone(` — `input.onfocus=()=›{selected=i;editStart=structuredClone(state);selectRow();controls();draw();};` · I□ V□ F□ R□
- [ ] **DAD-EEFB53105C79** · F3 · P0 · L[307](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/form-editor.js#L307) · `structuredClone(` — `mount.tab(false);selected=i;drag={index:i,before:structuredClone(state),id:e.pointerId};` · I□ V□ F□ R□

## [src/ui/lead-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js)

- [ ] **DAD-94E068C7B0CF** · F3 · P0 · L[236](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L236) · `JSON.stringify(` — `const key=JSON.stringify([originKey,active[role],points]);` · I□ V□ F□ R□
- [ ] **DAD-C6A2745782A3** · F3 · P0 · L[342](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/lead-ui.js#L342) · `JSON.stringify(` — `const key=JSON.stringify([latestOrigin?.position,latestOrigin?.axes]);` · I□ V□ F□ R□

## [src/ui/operation-draft-state.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js)

- [ ] **DAD-B2AD7ED2D6F6** · F3 · P0 · L[13](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-draft-state.js#L13) · `JSON.stringify(` — `return JSON.stringify([read(),fields],(_,v)=›typeof v==='number'&&!Number.isFinite(v)?String(v):v);` · I□ V□ F□ R□

## [src/ui/operation-needs.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js)

- [ ] **DAD-7FBECA4066F1** · F3 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/operation-needs.js#L33) · `JSON.stringify(` — `const signature=JSON.stringify([items,editing]);` · I□ V□ F□ R□

## [src/ui/origin-picker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/origin-picker.js)

- [ ] **DAD-C676BEDDCA17** · F3 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/origin-picker.js#L117) · `JSON.stringify(` — `const frame=JSON.stringify([[0,0,0],[1,0,0],[0,1,0],[0,0,1]].map(project).concat(fixtures));` · I□ V□ F□ R□

## [src/ui/path-preparation.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/path-preparation.js)

- [ ] **DAD-14C8A48ABFEF** · F3 · P0 · L[83](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/path-preparation.js#L83) · `postMessage(` — `worker.postMessage({task:'path-preview',input,preview:job.ticket});` · I□ V□ F□ R□

## [src/ui/preclear-region.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/preclear-region.js)

- [ ] **DAD-301E651C8362** · F3 · P0 · L[17](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/preclear-region.js#L17) · `JSON.stringify(` — `model,key:JSON.stringify(fixed),bounds:rectangle(p.zRegion),` · I□ V□ F□ R□
- [ ] **DAD-F0EC71409618** · F3 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/preclear-region.js#L19) · `JSON.stringify(` — `cavities:cavities.map(c=›JSON.stringify([c.planeZ,c.loops,c.clippedToModelBounds]))` · I□ V□ F□ R□

## [src/ui/profile-line-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js)

- [ ] **DAD-F08A146922F7** · F3 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/profile-line-ui.js#L43) · `structuredClone(` — `p.profileLines=structuredClone(lines);p.profileLineSide=p.slotMode==='hanger'?'center':$('profileLineSide').value;` · I□ V□ F□ R□

## [src/ui/slot-tool-ui.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/slot-tool-ui.js)

- [ ] **DAD-3E8255B6BED3** · F3 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/slot-tool-ui.js#L56) · `JSON.stringify(` — `const key=JSON.stringify([p.operation,p.tool,p.slotMode,p.neckCutting,p.slotWidth,p.diameter,p.flute,` · I□ V□ F□ R□

## [src/ui/spacemouse.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js)

- [ ] **DAD-96DA906D291E** · F3 · P0 · L[26](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L26) · `invoke(` — `function invoke(name,value){try{return navigation[name]?.(value);}catch{return undefined;}}` · I□ V□ F□ R□
- [ ] **DAD-33D1F4F320AF** · F3 · P0 · L[47](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L47) · `invoke(` — `const update=(name,validator,value)=›{if(!current()¦¦!permitted())return;const valid=validator(value);if(valid)invoke(name,valid);};` · I□ V□ F□ R□
- [ ] **DAD-DD8F04BE16B8** · F3 · P0 · L[68](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L68) · `invoke(` — `setLookAperture(value){if(current()&&permitted()&&Number.isFinite(value)&&value›=0&&value‹=1e9)invoke('setLookAperture',value);},` · I□ V□ F□ R□
- [ ] **DAD-CA9A10DD8511** · F3 · P0 · L[69](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L69) · `invoke(` — `setSelectionOnly(value){if(current()&&permitted()&&typeof value==='boolean')invoke('setSelectionOnly',value);},` · I□ V□ F□ R□
- [ ] **DAD-0846A757EE5C** · F3 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L71) · `invoke(` — `setPivotVisible(value){if(current()&&typeof value==='boolean')invoke('setPivotVisible',value&&permitted());},` · I□ V□ F□ R□
- [ ] **DAD-11BEEAD76BAA** · F3 · P0 · L[72](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L72) · `invoke(` — `onStartMotion(){if(current()&&permitted()){announce('connected','Movimento recebido do SpaceMouse. Velocidade e eixos seguem as configurações do driver.');moving=true;invoke('setMoving',true);}},` · I□ V□ F□ R□
- [ ] **DAD-53275CFC225A** · F3 · P0 · L[74](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L74) · `invoke(` — `setMoving(value){if(!current()¦¦typeof value!=='boolean')return;if(value&&permitted()){moving=true;invoke('setMoving',true);}else stopMoving();},` · I□ V□ F□ R□
- [ ] **DAD-CB655071CC16** · F3 · P0 · L[75](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L75) · `invoke(` — `setTransaction(value){if(current()&&permitted()&&Number.isSafeInteger(value)&&value›=0)invoke('setTransaction',value);},` · I□ V□ F□ R□
- [ ] **DAD-DC9B68907908** · F3 · P0 · L[76](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/spacemouse.js#L76) · `invoke(` — `fit(){if(current()&&permitted())invoke('fit');}` · I□ V□ F□ R□

## [src/ui/tablet-offline.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js)

- [ ] **DAD-1B9C75767509** · F3 · P0 · L[40](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L40) · `postMessage(` — `channel.port1.postMessage({confirmUntil});` · I□ V□ F□ R□
- [ ] **DAD-93EB465BAA33** · F3 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L43) · `postMessage(` — `try{job.postMessage(data,[channel.port2]);}catch{finish(null);}` · I□ V□ F□ R□
- [ ] **DAD-0F98CA800078** · F3 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-offline.js#L66) · `serviceWorker` — `const worker=win.navigator.serviceWorker;` · I□ V□ F□ R□

## [src/ui/tablet-shortcuts.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js)

- [ ] **DAD-5D38C1E66139** · F3 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js#L30) · `JSON.parse(` — `try{saved=JSON.parse(win.localStorage.getItem(storageKey)??'null');}catch{/* Use the initial pair. */}` · I□ V□ F□ R□
- [ ] **DAD-5D38C1E66139-2** · F3 · P0 · L[30](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js#L30) · `localStorage` — `try{saved=JSON.parse(win.localStorage.getItem(storageKey)??'null');}catch{/* Use the initial pair. */}` · I□ V□ F□ R□
- [ ] **DAD-DC45BD6E6E8A** · F3 · P0 · L[95](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js#L95) · `JSON.stringify(` — `const key=JSON.stringify(visible.map(([id,source])=›[id,nameOf(source),source.disabled]));` · I□ V□ F□ R□
- [ ] **DAD-6F606B82AAB1** · F3 · P0 · L[147](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js#L147) · `localStorage` — `try{win.localStorage.setItem(storageKey,JSON.stringify(ids));}catch{/* Keep the in-memory selection. */}` · I□ V□ F□ R□
- [ ] **DAD-6F606B82AAB1-2** · F3 · P0 · L[147](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js#L147) · `JSON.stringify(` — `try{win.localStorage.setItem(storageKey,JSON.stringify(ids));}catch{/* Keep the in-memory selection. */}` · I□ V□ F□ R□

## [src/ui/tablet.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js)

- [ ] **DAD-8F97551E0321** · F3 · P0 · L[43](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L43) · `localStorage` — `const saved=win.localStorage.getItem(layoutKey);` · I□ V□ F□ R□
- [ ] **DAD-BC2163DEEAC0** · F3 · P0 · L[56](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L56) · `localStorage` — `try{win.localStorage.setItem(layoutKey,choice.value);}catch{/* Keep this window usable. */}` · I□ V□ F□ R□
- [ ] **DAD-9C0AB7C78F37** · F3 · P0 · L[63](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L63) · `serviceWorker` — `if(web&&!dispose&&coarse.matches&&win.navigator.serviceWorker){` · I□ V□ F□ R□
- [ ] **DAD-35212D32677D** · F3 · P0 · L[64](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L64) · `serviceWorker` — `void win.navigator.serviceWorker.register('./oficina-sw.js',{updateViaCache:'none'}).catch(()=›{});` · I□ V□ F□ R□

## [src/ui/wall-preview.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/wall-preview.js)

- [ ] **DAD-944B322EED57** · F3 · P0 · L[48](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/wall-preview.js#L48) · `JSON.stringify(` — `const key=JSON.stringify([p.operation,p.zSlopeMin,p.zSlopeMax,p.tool,p.diameter,p.cornerRadius,p.tipDiameter,` · I□ V□ F□ R□

## [src/ui/workspace.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js)

- [ ] **DAD-880E5840BD5A** · F3 · P0 · L[131](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L131) · `JSON.stringify(` — `const source=getModelSource(),context=JSON.stringify([source.key??null,source.kind,!!source.desktop]);if(context!==modelSourceContext){modelSourceContext=context;modelChoice=null;}` · I□ V□ F□ R□

## [src/workers/assembly-pack-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/assembly-pack-worker.js)

- [ ] **DAD-4B639D5760B9** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/assembly-pack-worker.js#L7) · `postMessage(` — `try{self.postMessage({result:packAssembly(data.layout,data.options,data.fixtures)});}` · I□ V□ F□ R□
- [ ] **DAD-415289BAE3DB** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/assembly-pack-worker.js#L8) · `postMessage(` — `catch(error){self.postMessage({error:error.message});}` · I□ V□ F□ R□

## [src/workers/cad-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js)

- [ ] **DAD-2B7242BC78C9** · F5 · P0 · L[2](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js#L2) · `importScripts(` — `importScripts('occt-import-js.js');` · I□ V□ F□ R□
- [ ] **DAD-3E753B0945A1** · F5 · P0 · L[14](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js#L14) · `postMessage(` — `if(count›250000){postMessage({error:'Limite: 250 mil triângulos.'});return;}` · I□ V□ F□ R□
- [ ] **DAD-4BAEDA450DDD** · F5 · P0 · L[19](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js#L19) · `postMessage(` — `postMessage({mesh:{success:result.success,root:result.root,meshes,...stepMetadata}});` · I□ V□ F□ R□
- [ ] **DAD-801D8D432505** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cad-worker.js#L21) · `postMessage(` — `postMessage({error:'Arquivo CAD inválido ou leitor local indisponível.'});` · I□ V□ F□ R□

## [src/workers/cps-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cps-worker.js)

- [ ] **DAD-E479EFDEFF23** · F5 · P0 · L[10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cps-worker.js#L10) · `postMessage(` — `self.postMessage({result:runCpsVM(data)});` · I□ V□ F□ R□
- [ ] **DAD-2C8410C54DF6** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/cps-worker.js#L11) · `postMessage(` — `}catch(error){self.postMessage({error:String(error?.message??error).slice(0,400)});}` · I□ V□ F□ R□

## [src/workers/fixtures-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/fixtures-worker.js)

- [ ] **DAD-91A207FF5119** · F5 · P0 · L[7](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/fixtures-worker.js#L7) · `postMessage(` — `try{self.postMessage({report:analyzeFixtureCollisions(data.result,data.fixtures,{segments:simulationMotionSegments(data.result)})});}` · I□ V□ F□ R□
- [ ] **DAD-AA1B1DA69F6E** · F5 · P0 · L[8](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/fixtures-worker.js#L8) · `postMessage(` — `catch(error){self.postMessage({error:error.message});}` · I□ V□ F□ R□

## [src/workers/input-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/input-worker.js)

- [ ] **DAD-28DFCB136AA5** · F5 · P0 · L[6](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/input-worker.js#L6) · `postMessage(` — `return verifyLocalPlate(()=›input,(progress,completed)=›self.postMessage({progress,completed}));` · I□ V□ F□ R□
- [ ] **DAD-59B8E6E24A62** · F5 · P0 · L[33](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/input-worker.js#L33) · `postMessage(` — `self.postMessage({result});` · I□ V□ F□ R□
- [ ] **DAD-B5ABEA1C4441** · F5 · P0 · L[34](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/input-worker.js#L34) · `postMessage(` — `}catch(error){self.postMessage({code:error.code??'INVALID_GEOMETRY',field:error.field??'model'});}` · I□ V□ F□ R□

## [src/workers/photo-contrast-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/photo-contrast-worker.js)

- [ ] **DAD-9A984BCE4E3D** · F5 · P0 · L[3](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/photo-contrast-worker.js#L3) · `importScripts(` — `if (!self.cv) importScripts('vendor/opencv-4.10.0/opencv.js');` · I□ V□ F□ R□
- [ ] **DAD-B4433AD85BF9** · F5 · P0 · L[54](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/photo-contrast-worker.js#L54) · `postMessage(` — `self.postMessage({diff},[diff.buffer]);` · I□ V□ F□ R□
- [ ] **DAD-E7D97A798C8B** · F5 · P0 · L[55](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/photo-contrast-worker.js#L55) · `postMessage(` — `} catch { self.postMessage({error:true}); }` · I□ V□ F□ R□

## [src/workers/vector-worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/vector-worker.js)

- [ ] **DAD-C760005836D0** · F5 · P0 · L[11](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/vector-worker.js#L11) · `postMessage(` — `self.postMessage({id,result,ms:performance.now()-start});` · I□ V□ F□ R□
- [ ] **DAD-2868C25016EB** · F5 · P0 · L[12](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/vector-worker.js#L12) · `postMessage(` — `}catch(error){self.postMessage({id,error:error.message});}` · I□ V□ F□ R□

## [src/workers/worker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js)

- [ ] **DAD-CA98D7D9E165** · F5 · P0 · L[21](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L21) · `postMessage(` — `if(!preview){self.postMessage(reply);return;}` · I□ V□ F□ R□
- [ ] **DAD-F39A98529803** · F5 · P0 · L[24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L24) · `postMessage(` — `try{self.postMessage({...reply,preview},[coordinates.buffer,categories.buffer,motions.buffer]);}` · I□ V□ F□ R□
- [ ] **DAD-966D4D86D8A7** · F5 · P0 · L[25](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L25) · `postMessage(` — `catch{self.postMessage(reply);}` · I□ V□ F□ R□
- [ ] **DAD-8B4FF147F016** · F5 · P0 · L[36](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L36) · `postMessage(` — `self.postMessage({...stamp,progress:pending});` · I□ V□ F□ R□
- [ ] **DAD-6B9432B20952** · F5 · P0 · L[66](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L66) · `postMessage(` — `stockFrame??=playbackService((message,buffers)=›self.postMessage(message,buffers));` · I□ V□ F□ R□
- [ ] **DAD-642C279B0578** · F5 · P0 · L[70](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L70) · `postMessage(` — `const progress=updates?.report??(value=›self.postMessage({progress:value}));` · I□ V□ F□ R□
- [ ] **DAD-AACC3F99B1A8** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L71) · `postMessage(` — `if(data.task==='analyze-reach')self.postMessage({reachAnalysis:analyzeToolReach(data.model,data.tool,data.options,progress)});else if(data.task==='select-cavity')self.p` · I□ V□ F□ R□
- [ ] **DAD-99B77FA3A62B** · F5 · P0 · L[71](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L71) · `postMessage(` — `ta.model,data.tool,data.options,progress)});else if(data.task==='select-cavity')self.postMessage({cavity:detectCavity(data.model,data.seed,progress)});else{` · I□ V□ F□ R□
- [ ] **DAD-70EE6FBF6A47** · F5 · P0 · L[105](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L105) · `postMessage(` — `self.postMessage({plan,duration,short,shallow});` · I□ V□ F□ R□
- [ ] **DAD-D9F58B88ABD9** · F5 · P0 · L[110](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L110) · `postMessage(` — `else self.postMessage(kernel?{result,kernel,...stamp}:{result,...stamp});` · I□ V□ F□ R□
- [ ] **DAD-AE78C89B10ED** · F5 · P0 · L[116](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L116) · `postMessage(` — `if(inspection)self.postMessage({...message,inspection},inspection.blocks.map(block=›block.buffer));` · I□ V□ F□ R□
- [ ] **DAD-C28969D6A9D3** · F5 · P0 · L[117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/workers/worker.js#L117) · `postMessage(` — `else self.postMessage(message);` · I□ V□ F□ R□
