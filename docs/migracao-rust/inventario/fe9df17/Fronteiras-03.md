# Fronteiras · 651 a 665 de 665

[Guia](README.md) · [Índice](MATRIZ.md) · [Referência fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · REGRA

Reproduzir condição, entrada válida e recusada, mensagens, bloqueios, efeitos, gravação, recuperação, percurso e NC aplicável.

A caixa fecha o item após evidência e revisão. I, V, F e R indicam implementação, visual, função e retorno. Todos pendentes. Registrar aparelho, fixture, captura, teste, versão, diferença e aprovação no [registro](REGISTRO.md). O link numérico aponta ao início do trecho ou do esquema da ferramenta.


## [src-tauri/src/storage.rs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs)

- [ ] **RUS-B8B1F1CFC514-2** · F10 · P0 · L[155](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L155) · `return Err(` — `if bytes.len() › MAX_FILE_BYTES { return Err(error("DataError", "O arquivo excede 256 MB.")); }` · I□ V□ F□ R□
- [ ] **RUS-424E7FC7F3C6** · F10 · P0 · L[166](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L166) · `return Err(` — `return Err(error("NotAllowedError", "Área de armazenamento inválida."));` · I□ V□ F□ R□
- [ ] **RUS-89E547A683A6** · F10 · P0 · L[185](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L185) · `return Err(` — `if packet.len() ‹ 12 { return Err(invalid()); }` · I□ V□ F□ R□
- [ ] **RUS-799A94D4B14B** · F10 · P0 · L[194](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L194) · `return Err(` — `return Err(invalid());` · I□ V□ F□ R□
- [ ] **RUS-799A94D4B14B-2** · F10 · P0 · L[202](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L202) · `return Err(` — `return Err(invalid());` · I□ V□ F□ R□
- [ ] **RUS-FBC6D06AD6E5** · F10 · P0 · L[231](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L231) · `return Err(` — `if packet.first() != Some(&b'{') { return Err(invalid()); }` · I□ V□ F□ R□
- [ ] **RUS-799A94D4B14B-3** · F10 · P0 · L[236](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L236) · `return Err(` — `return Err(invalid());` · I□ V□ F□ R□
- [ ] **RUS-614A29BD54D3** · F10 · P0 · L[246](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/storage.rs#L246) · `return Err(` — `if bytes.len() › MAX_STATE_BYTES { return Err(error("DataError", "Os dados locais excedem 128 MB.")); }` · I□ V□ F□ R□

## [src-tauri/src/updater.rs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs)

- [ ] **RUS-258337DF3262** · F10 · P0 · L[82](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs#L82) · `#[tauri::command` — `#[tauri::command]` · I□ V□ F□ R□
- [ ] **RUS-258337DF3262-2** · F10 · P0 · L[87](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs#L87) · `#[tauri::command` — `#[tauri::command]` · I□ V□ F□ R□
- [ ] **RUS-1AD71BCF3B3B** · F10 · P0 · L[100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs#L100) · `return Err(` — `return Err("UPDATE_SOURCE: O instalador não pertence ao release oficial do Oficina CAM.".to_owned());` · I□ V□ F□ R□
- [ ] **RUS-258337DF3262-3** · F10 · P0 · L[113](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs#L113) · `#[tauri::command` — `#[tauri::command]` · I□ V□ F□ R□
- [ ] **RUS-4C7A52BB879F** · F10 · P0 · L[119](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs#L119) · `return Err(` — `return Err("UPDATE_STALE: Verifique novamente se há uma atualização.".to_owned());` · I□ V□ F□ R□
- [ ] **RUS-258337DF3262-4** · F10 · P0 · L[147](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs#L147) · `#[tauri::command` — `#[tauri::command]` · I□ V□ F□ R□
- [ ] **RUS-C663259F550B** · F10 · P0 · L[149](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src-tauri/src/updater.rs#L149) · `return Err(` — `if !state.installed.load(Ordering::SeqCst) { return Err("UPDATE_STATE: Nenhuma atualização foi instalada.".to_owned()); }` · I□ V□ F□ R□
