# Operações, parâmetros e alternativas

[Guia](README.md) · [Roteiros](ROTAS.md) · [Campos e testes](AUDITORIA.md) · [Contrato de aceite](REGISTRO.md)

Os 18 IDs vêm de [project.js L288-293](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L288-L293). As variantes de bancada, montagem, vetor e rotativo consomem as famílias existentes. Nome de uma propriedade não prova que o campo esteja disponível em toda operação. Os itens marcados “a localizar” exigem inspeção, inclusive em geradores, antes do fechamento da referência. A lista por operação contém associações dirigidas. O cruzamento com os catálogos completos deve acrescentar todo atributo ainda sem vínculo confirmado.

**Sequência aplicável a cada controle.** Registrar valor na marcação, ao abrir a edição limpa, ao escolher ferramenta ou material e ao reabrir a cópia. Confirmar tipo, sufixo, mínimo, máximo, incremento e obrigatoriedade por ramo. Variar um campo por vez abaixo, dentro e acima do limite, com vazio e inválido. Testar teclado, gesto, unidade alternativa, perda de foco, cancelamento, nova seleção, idas e voltas entre abas e configurações. Capturar valor solicitado, recebido, efetivo e persistido, estado da árvore, trajetória, alerta, simulação e bytes de NC quando se aplicarem. Um eco do parâmetro não comprova seu efeito.

**Aceite CAM.** F1 documenta a edição, F4 o arquivo, F5 o cálculo, F6 a simulação e o NC, F9 o fluxo integrado. Prioridade P0. A caixa do pai depende dos descendentes, das rotas positivas e negativas, das avaliações T1–T8 pertinentes e da revisão por operador. Guardar a mesma fixture GEO, VET, IMG ou ROT em ambos os lados. Não habilitar uma combinação nova para completar o inventário.

## Origem dos valores

- [ ] **INI-01** · Carregamento e mudança de operação. Ver [app.js L1169-1243](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1169-L1243) e [app.js L5516](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L5516). Novo, retomado e já salvo têm origens diferentes.
- [ ] **INI-02** · Ferramenta, material e preset. [tool-library.js L374](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/tool-library.js#L374) [operation-presets.js L13-49](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/operation-presets.js#L13-L49) [material-presets.js L56-100](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/tools/material-presets.js#L56-L100). Confirmar o efeito nas medidas, passadas e avanços, incluindo campo vazio.
- [ ] **INI-03** · No Adaptativo 2D novo conferir engagement, hybrid, 4°, passo Ø/4 e tolerância min(0,24 mm, Ø/16). Verificar o ramo da região conforme DXF, STEP e demais entradas. Registrar helicoidal e reserva em branco, opções desmarcadas e estado prévio na troca de estratégia. [app.js L1236](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1236) [app.js L700-725](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L700-L725).
- [ ] **INI-04** · Em Z conferir área de cavidade, profundidade 0,4 e tolerância 0,15. Na crista conferir cavidade, tolerância 0,15, altura 0,05, inclinação 0–45 e refinamento desligado na inicialização correspondente. [app.js L1237-1238](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1237-L1238).
- [ ] **INI-05** · Restaurar parâmetros, referências, rascunhos, presets e confirmação de região na cópia salva. Conferir o conjunto efetivamente selecionado. [app.js L1317-1411](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1317-L1411) [operation-drafts.js L10-45](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/operation-drafts.js#L10-L45).
- [ ] **INI-06** · Editor, MCP e fluxo assistido são contratos independentes. Comparar a atribuição do MCP e o planejador sem alterar valores durante a auditoria. [mcp-app.js L83-108](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/desktop/mcp-app.js#L83-L108) [adaptive-2d-roughing.js L179-199](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/adaptive/adaptive-2d-roughing.js#L179-L199).
- [ ] **INI-07** · Dimensões de modelo. Conferir 0,001 e 3000 mm e os demais limites próprios de cada importador, sem aplicar os mesmos números indiscriminadamente. [model-dimensions.js L1-3](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/geometry/model-dimensions.js#L1-L3) [model-limits.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/importers/model-limits.js#L1).
- [ ] **INI-08** · A entrada de diâmetro em [index.html L79](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) declara 4, mínimo 0,1 e incremento 0,1. O editor substitui o valor pelo da ferramenta, conserva precisão e aplica a conversão conforme a rota. Executar 6,35, 6.35, 1/4 in, 0.25 em polegadas, 6, parcial, IME, erro, Escape e primeiro gesto na cena. Capturar também eventuais inconsistências da própria referência. [units.js L30-58](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/units.js#L30-L58) [unit-fields.js L71-152](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L71-L152).

## COMUM · Controles comuns em cada contexto aplicável

- [ ] **CAM-COMUM** · O conjunto habilitado depende da ferramenta, estratégia e contexto. Repetir por operação e edição, registrar obrigatoriedade, ocultação e impacto inclusive quando o valor é ignorado. Confrontar presets de máquina e material. [app.js L353-429](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L353-L429)

- [ ] **CAM-COMUM-tool** · `tool` · `select` · inicial na marcação `ball` · ver rótulo e regra · `aria-describedby=tool-plunge-note` · `Geometria` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · [UI-5DB3B1856352](Campos-01.md) · relações [MAP-AA05D94F7EA9](Mapa-campos-01.md) [ATR-9ACC2341C133](Atribuicoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-01** · `ball` · [OPT-189CA82E97CF](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-02** · `flat` · [OPT-01EEAE70E05D](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-03** · `vbit` · [OPT-08B6549ACA34](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-04** · `form` · [OPT-E5327670BDE1](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-05** · `barrel` · [OPT-F4FB4B62A0EF](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-06** · `roundover` · [OPT-94B30849ADC2](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-07** · `bull` · [OPT-61EE04D70D68](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-08** · `tapered-flat` · [OPT-BB02728FFE81](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-09** · `face-mill` · [OPT-055AC4007BE6](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-10** · `dovetail` · [OPT-80F0CDD94CBA](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-11** · `t-slot` · [OPT-112A6368945B](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-12** · `keyhole` · [OPT-7D093E5B095B](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-13** · `tapered-ball` · [OPT-9A9287702F8D](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-14** · `tap` · [OPT-3CFB34D5C91E](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-15** · `threadMill` · [OPT-5CC8DB3956B2](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-UI-16** · `drill` · [OPT-4B8A01A759FD](Opcoes-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-tap** · `tap` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-threadMill** · `threadMill` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-flat** · `flat` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-ball** · `ball` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-tapered-ball** · `tapered-ball` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-drill** · `drill` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-vbit** · `vbit` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-dovetail** · `dovetail` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-t-slot** · `t-slot` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-keyhole** · `keyhole` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-bull** · `bull` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-tapered-flat** · `tapered-flat` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-face-mill** · `face-mill` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-roundover** · `roundover` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-barrel** · `barrel` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-tool-ARQ-form** · `form` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-COMUM-tool-number** · `tool-number` · `number` · inicial na marcação `1` · ver rótulo e regra · `min=1 max=999 step=1` · `Ferramenta nº` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L94) · [UI-A9CCEA391479](Campos-01.md) · relações [MAP-E2AD135F5B4C](Mapa-campos-01.md) [ATR-EB3A0C32C696](Atribuicoes-01.md) [ATR-C2BE81EADFB9](Atribuicoes-02.md) [ATR-EB3A0C32C696-2](Atribuicoes-02.md) [ATR-975FAA5C8FBC](Atribuicoes-02.md)
- [ ] **CAM-COMUM-diameter** · `diameter` · `number` · inicial na marcação `4` · mm ↔ in · `min=0.1 step=0.1` · `Diâmetro · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · [UI-609C20AA0ED1](Campos-01.md) [PAR-40A0CAF0F73F](Projeto-01.md) [UNI-CC416985D16C](Medidas-01.md) · relações [MAP-7E2328E60391](Mapa-campos-01.md) [ATR-1136DAE04E10](Atribuicoes-01.md) [ATR-88197CAD665E](Atribuicoes-02.md) [ATR-3467A214929B](Atribuicoes-02.md)
- [ ] **CAM-COMUM-cornerRadius** · `cornerRadius` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0 max=2000 step=any disabled` · `Raio de canto · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · [UI-DFE285AA9D27](Campos-01.md) [PAR-7B7D25F6EBB8](Projeto-01.md) [UNI-D2ED49620F9A](Medidas-01.md) · relações [MAP-913BCCC179A4](Mapa-campos-01.md)
- [ ] **CAM-COMUM-flute** · `flute` · `number` · inicial na marcação `12` · mm ↔ in · `min=1 aria-describedby=tool-length-hint` · `Corte útil · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-778E9FE44CEB](Campos-01.md) [PAR-46FF093E0C0D](Projeto-01.md) [UNI-E981698F4B02](Medidas-01.md) · relações [MAP-01E2F3BE4411](Mapa-campos-01.md) [ATR-FB1D7F9C1634](Atribuicoes-02.md)
- [ ] **CAM-COMUM-flutes** · `flutes` · `number` · inicial na marcação `2` · ver rótulo e regra · `min=1 max=12 step=1` · `Número de cortes` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-911A273F65B0](Campos-01.md) · relações [MAP-28A0ADA67AAF](Mapa-campos-01.md)
- [ ] **CAM-COMUM-reach** · `reach` · `number` · inicial na marcação `40` · mm ↔ in · `min=0.001 max=2000 step=any placeholder=Não informado aria-describedby=tool-length-hint` · `Comprimento livre · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-95EABD32D9A7](Campos-01.md) [PAR-07E066B54635](Projeto-01.md) [UNI-713DDD0FA050](Medidas-01.md) · relações [MAP-4F683886D79B](Mapa-campos-01.md) [ATR-07D46DA40383](Atribuicoes-01.md) [ATR-40CCAC82BC47](Atribuicoes-02.md)
- [ ] **CAM-COMUM-shankDiameter** · `shankDiameter` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 max=2000 step=any placeholder=Não informado aria-describedby=tool-reach-geometry-hint` · `Ø haste · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-000759C359F3](Campos-01.md) [PAR-5F03F5D9A817](Projeto-01.md) [UNI-9B8EF4F88413](Medidas-01.md) · relações [MAP-FC52FFB1E7C1](Mapa-campos-01.md)
- [ ] **CAM-COMUM-taperAngle** · `taperAngle` · `number` · inicial na marcação `4.18` · ver rótulo e regra · `min=0.001 max=45 step=any` · `Ângulo por lado · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · [UI-A1BBF1D9521F](Campos-01.md) [PAR-D136B6790950](Projeto-01.md) · relações [MAP-2893719D02D4](Mapa-campos-01.md) [ATR-1CEB31C638C1](Atribuicoes-01.md)
- [ ] **CAM-COMUM-rpm** · `rpm` · `number` · inicial na marcação `15000` · rpm · `min=1 step=any` · `Rotação · rpm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-7B6274421541](Campos-01.md) [PAR-4A8C9271E83E](Projeto-01.md) · relações [MAP-744F10362EA7](Mapa-campos-01.md)
- [ ] **CAM-COMUM-feed** · `feed` · `number` · inicial na marcação `1800` · mm/min ↔ in/min · `min=1` · `Avanço · mm/min` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-423A03212831](Campos-01.md) [PAR-AFD66E9D46CA](Projeto-01.md) [UNI-B84D7A753837](Medidas-01.md) · relações [MAP-C8849E38F12A](Mapa-campos-01.md)
- [ ] **CAM-COMUM-plunge** · `plunge` · `number` · inicial na marcação `300` · mm/min ↔ in/min · `min=1` · `Mergulho · mm/min` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-692D9D32B274](Campos-01.md) [PAR-FA55744F90F8](Projeto-01.md) [UNI-DA368DAFCB96](Medidas-01.md) · relações [MAP-CA59CBD546D1](Mapa-campos-01.md) [ATR-09D84B5CD184](Atribuicoes-01.md) [ATR-3B4560FA1757](Atribuicoes-01.md) [ATR-8F1B51F7A724](Atribuicoes-02.md) [ATR-8D165E6CA0CE](Atribuicoes-02.md)
- [ ] **CAM-COMUM-feedPerTooth** · `feedPerTooth` · `number` · inicial na marcação `∅` · mm/dente ↔ in/dente · `min=0.000001 step=any` · `Avanço por dente · mm/dente` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-720136627392](Campos-01.md) [UNI-4DDBFCA81D8C](Medidas-01.md) · relações [MAP-A6466C1194A8](Mapa-campos-01.md) [ATR-8CDEEBBDFFBE](Atribuicoes-01.md)
- [ ] **CAM-COMUM-cuttingSpeed** · `cuttingSpeed` · `number` · inicial na marcação `∅` · m/min ↔ ft/min · `min=0 step=any` · `Velocidade de corte Vc · m/min` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-5DF67F858473](Campos-01.md) [UNI-FF6DB27223CA](Medidas-01.md) · relações [MAP-2D847B720E8F](Mapa-campos-01.md)
- [ ] **CAM-COMUM-step** · `step` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.01 step=any` · `Passo lateral · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-F71B0D6C256F](Campos-01.md) [PAR-BB5E0BE1BD23](Projeto-01.md) [UNI-1EFABC2DE064](Medidas-01.md) · relações [MAP-4FDFB3E27E9F](Mapa-campos-01.md) [ATR-24E242D6CCA7](Atribuicoes-01.md) [ATR-769767D08859](Atribuicoes-01.md) [ATR-C4D3619F6E8C](Atribuicoes-01.md) [ATR-52CC7559565C](Atribuicoes-01.md)
- [ ] **CAM-COMUM-depth** · `depth` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.1 step=0.1` · `Camada máxima · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-7E14DAEBC168](Campos-01.md) [PAR-CBAAD902B31A](Projeto-01.md) [UNI-D6EEDE80A992](Medidas-01.md) · relações [MAP-C4B9C4C8F47E](Mapa-campos-01.md) [ATR-D60AE736168C](Atribuicoes-01.md) [ATR-4DBFEF6C1F9D](Atribuicoes-02.md) [ATR-3F248B92FD8F](Atribuicoes-02.md) [ATR-220A90FE793B](Atribuicoes-02.md)
- [ ] **CAM-COMUM-allowance** · `allowance` · `number` · inicial na marcação `0` · mm ↔ in · `min=0 step=0.1` · `Sobremetal · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-35D25A0615F2](Campos-01.md) [PAR-90EE428C3E2B](Projeto-01.md) [UNI-72EA91850AE8](Medidas-01.md) · relações [MAP-B9DDE3FF5470](Mapa-campos-01.md) [ATR-6265D2E109EB](Atribuicoes-02.md) [ATR-633DD9DD3FCA](Atribuicoes-02.md) [ATR-633DD9DD3FCA-2](Atribuicoes-02.md) [ATR-945563C941BE](Atribuicoes-03.md)
- [ ] **CAM-COMUM-safe** · `safe` · `number` · inicial na marcação `10` · mm ↔ in · `min=0.001 step=any` · `Altura de segurança · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-4533E00DDE32](Campos-01.md) [PAR-72794DD98916](Projeto-01.md) [UNI-806391CB105C](Medidas-01.md) · relações [MAP-59CB7D283713](Mapa-campos-01.md) [ATR-D4D3D74AA283](Atribuicoes-03.md)
- [ ] **CAM-COMUM-resolution** · `resolution` · `number` · inicial na marcação `0.5` · mm ↔ in · `min=0.05 step=any` · `Resolução · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-C0528A65330F](Campos-01.md) [PAR-6935979D4F2B](Projeto-01.md) [UNI-28DD232CBB4B](Medidas-01.md) · relações [MAP-FC5A2EADCEE0](Mapa-campos-01.md)
- [ ] **CAM-COMUM-meshTolerance** · `meshTolerance` · `number` · inicial na marcação `0.1` · mm ↔ in · `min=0.005 max=5 step=any` · `Tolerância do percurso · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-220C645C7723](Campos-01.md) [PAR-1CE508DE2321](Projeto-01.md) [UNI-5957E5C70F82](Medidas-01.md) · relações [MAP-EC0D1657341C](Mapa-campos-01.md) [ATR-DEDB541C3A24](Atribuicoes-01.md) [ATR-DEDB541C3A24-2](Atribuicoes-01.md) [ATR-676E662CC94B](Atribuicoes-02.md) [ATR-C60E4AB031E4](Atribuicoes-02.md)
- [ ] **CAM-COMUM-areaMode** · `areaMode` · `select` · inicial na marcação `stock` · ver rótulo e regra · `sem limite literal` · `Limitar pela área` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-C8E36328E3BE](Campos-01.md) · relações [MAP-E5A472D3C566](Mapa-campos-01.md) [ATR-7608F8B6084B](Atribuicoes-01.md) [ATR-1028D6A2F99A](Atribuicoes-01.md) [ATR-1028D6A2F99A-2](Atribuicoes-01.md) [ATR-7608F8B6084B-2](Atribuicoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-01** · `model-lines` · [OPT-C133A4923526](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-02** · `stock` · [OPT-C9555E9DBE9D](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-03** · `silhouette` · [OPT-124EF37FD2D5](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-04** · `faces` · [OPT-3B2C546FB994](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-05** · `cavity` · [OPT-06E0E2E310FD](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-06** · `cad-profile` · [OPT-11F008C5C7C2](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-07** · `dxf-profile` · [OPT-01515E88F216](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-UI-08** · `cad-pocket` · [OPT-3605B48A97FF](Opcoes-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-stock** · `stock` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-silhouette** · `silhouette` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-faces** · `faces` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-cavity** · `cavity` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-cad-profile** · `cad-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-dxf-profile** · `dxf-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-cad-pocket** · `cad-pocket` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-areaMode-ARQ-model-lines** · `model-lines` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-COMUM-areaFaces** · `areaFaces` · Chave derivada ou controle a localizar e conferir · [app.js L353-429](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L353-L429)
- [ ] **CAM-COMUM-limitTopRef** · `limitTopRef` · `select` · inicial na marcação `stock-top` · ver rótulo e regra · `sem limite literal` · `Referência do limite superior` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-7A6F141631BE](Campos-01.md) · relações [MAP-573FAA32B9D1](Mapa-campos-01.md) [ATR-F81355011567](Atribuicoes-01.md) [ATR-496C18D5D4C2](Atribuicoes-01.md) [ATR-496C18D5D4C2-2](Atribuicoes-01.md) [ATR-496C18D5D4C2-3](Atribuicoes-02.md)
  - [ ] **CAM-COMUM-limitTopRef-UI-01** · `stock-top` · [OPT-FB6F8084B105](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitTopRef-UI-02** · `model-top` · [OPT-F3E508A0E021](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitTopRef-UI-03** · `model-bottom` · [OPT-0E39E7B24AD0](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitTopRef-UI-04** · `custom` · [OPT-EDF051FCF1D1](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitTopRef-ARQ-stock-top** · `stock-top` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitTopRef-ARQ-model-top** · `model-top` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitTopRef-ARQ-model-bottom** · `model-bottom` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitTopRef-ARQ-custom** · `custom` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-COMUM-limitTopOffset** · `limitTopOffset` · `number` · inicial na marcação `0` · mm ↔ in · `step=0.1` · `Deslocamento · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-11AD7F101D42](Campos-01.md) [PAR-3E4DE93A1EE4](Projeto-01.md) [UNI-A0753E0A74D9](Medidas-01.md) · relações [MAP-98B4F0F8D191](Mapa-campos-01.md) [ATR-F11E1EF20D5A](Atribuicoes-01.md) [ATR-F11E1EF20D5A-2](Atribuicoes-01.md) [ATR-F11E1EF20D5A-3](Atribuicoes-01.md) [ATR-F11E1EF20D5A-4](Atribuicoes-02.md)
- [ ] **CAM-COMUM-limitBottomRef** · `limitBottomRef` · `select` · inicial na marcação `model-bottom` · ver rótulo e regra · `sem limite literal` · `Referência do limite inferior` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-C09202F12980](Campos-01.md) · relações [MAP-FED4FF7E12BC](Mapa-campos-01.md) [ATR-C50B77F3639E](Atribuicoes-01.md) [ATR-C50B77F3639E-2](Atribuicoes-01.md) [ATR-5AB8D0412595](Atribuicoes-01.md) [ATR-1DA9465800FA](Atribuicoes-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-UI-01** · `stock-top` · [OPT-24F87079122E](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-UI-02** · `model-top` · [OPT-852672361005](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-UI-03** · `model-bottom` · [OPT-E76ADE8091D7](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-UI-04** · `stock-bottom` · [OPT-892BBF583923](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-UI-05** · `spoilboard` · [OPT-2B757EBCA13F](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-UI-06** · `custom` · [OPT-C2968F818C32](Opcoes-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-ARQ-stock-top** · `stock-top` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-ARQ-model-top** · `model-top` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-ARQ-model-bottom** · `model-bottom` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-ARQ-stock-bottom** · `stock-bottom` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-ARQ-custom** · `custom` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-COMUM-limitBottomRef-ARQ-spoilboard** · `spoilboard` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-COMUM-limitBottomOffset** · `limitBottomOffset` · `number` · inicial na marcação `0` · mm ↔ in · `step=0.1` · `Deslocamento · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-A0A6212126F6](Campos-01.md) [PAR-300C6BE98EBD](Projeto-01.md) [UNI-038A2C49E36A](Medidas-01.md) · relações [MAP-188B17327790](Mapa-campos-01.md) [ATR-B1D4CD96DD49](Atribuicoes-01.md) [ATR-9955E78BD661](Atribuicoes-01.md) [ATR-9955E78BD661-2](Atribuicoes-01.md) [ATR-9955E78BD661-3](Atribuicoes-01.md)
- [ ] **CAM-COMUM-operation-name** · `operation-name` · `text` · inicial na marcação `∅` · ver rótulo e regra · `maxlength=80 placeholder=Ex.: Acabamento final` · `Nome da operação` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L94) · [UI-E7F1E7969B62](Campos-01.md) · relações [MAP-FE152D28CC1D](Mapa-campos-01.md) [ATR-961AF15D8FBC](Atribuicoes-01.md) [ATR-8C13D74C3FBF](Atribuicoes-01.md) [ATR-9A059898CBF8](Atribuicoes-02.md) [ATR-4E689BEE2FEB](Atribuicoes-02.md)
- [ ] **CAM-COMUM-operation-coolant** · `operation-coolant` · `select` · inicial na marcação `(vazio)` · ver rótulo e regra · `autocomplete=off` · `Coolant` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L96) · [UI-981885789894](Campos-01.md) · relações [MAP-DCDF21A78E8A](Mapa-campos-01.md) [ATR-9CC176FE9EA0](Atribuicoes-01.md) [ATR-0228D5155A36](Atribuicoes-02.md) [ATR-7D52E99F6557](Atribuicoes-02.md) [ATR-9449BAA5E273](Atribuicoes-03.md)
  - [ ] **CAM-COMUM-operation-coolant-UI-01** · `(vazio)` · [OPT-1CA32DED113F](Opcoes-01.md)
  - [ ] **CAM-COMUM-operation-coolant-UI-02** · `off` · [OPT-DE4F5D6F7340](Opcoes-01.md)
  - [ ] **CAM-COMUM-operation-coolant-UI-03** · `flood` · [OPT-E51EE85D32CD](Opcoes-01.md)
  - [ ] **CAM-COMUM-operation-coolant-UI-04** · `mist` · [OPT-FD42993E9269](Opcoes-01.md)
  - [ ] **CAM-COMUM-operation-coolant-UI-05** · `air` · [OPT-4EDA2EF6EA00](Opcoes-01.md)

## face · Operações → Faceamento

- [ ] **CAM-face** · Um ou vários passes, zigue-zague e unidirecional, início, lado e extensões no bloco. Confirmar o que o painel zera ao trocar a receita. [face.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/face.test.mjs#L1)

- [ ] **CAM-face-faceMultiPass** · `faceMultiPass` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L53) · [UI-8DBB314EFBA3](Campos-01.md) · relações [MAP-9469F287DDCB](Mapa-campos-01.md) [ATR-CE4133482A9A](Atribuicoes-01.md) [ATR-3C62846783E5](Atribuicoes-02.md) [ATR-3C62846783E5-2](Atribuicoes-02.md)
- [ ] **CAM-face-faceMarginX** · `faceMarginX` · `number` · inicial na marcação `0` · mm ↔ in · `min=0 max=10000 step=0.5` · `Margem externa X · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L53) · [UI-8F1E8BFB6EAE](Campos-01.md) [PAR-E87763BA382D](Projeto-01.md) [UNI-5E375ECA65D7](Medidas-01.md) · relações [MAP-343DFFB90BAB](Mapa-campos-01.md) [ATR-6164BE3A645B](Atribuicoes-01.md)
- [ ] **CAM-face-faceMarginY** · `faceMarginY` · `number` · inicial na marcação `0` · mm ↔ in · `min=0 max=10000 step=0.5` · `Margem externa Y · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L53) · [UI-6CC52C4709F7](Campos-01.md) [PAR-C906CCDEC814](Projeto-01.md) [UNI-B450FC7CCFF7](Medidas-01.md) · relações [MAP-DE88999313D3](Mapa-campos-01.md)
- [ ] **CAM-face-faceExtension** · `faceExtension` · `number` · inicial na marcação `2` · mm ↔ in · `min=0 step=0.5` · `Extensão além da fresa · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L53) · [UI-44EF5FAEF556](Campos-01.md) [PAR-6CD3A46D3293](Projeto-01.md) [UNI-8666A6111CBC](Medidas-01.md) · relações [MAP-E1AEA7E24173](Mapa-campos-01.md)
- [ ] **CAM-face-faceExtraPasses** · `faceExtraPasses` · `number` · inicial na marcação `1` · ver rótulo e regra · `min=1 max=100000 step=1` · `Passagens extras abaixo do topo` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L53) · [UI-9C9C6A176126](Campos-01.md) [PAR-AEAD59FB5731](Projeto-01.md) · relações [MAP-B7BE198EC835](Mapa-campos-01.md)
- [ ] **CAM-face-facePattern** · `facePattern` · `select` · inicial na marcação `zigzag` · ver rótulo e regra · `sem limite literal` · `Padrão de faceamento` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L53) · [UI-AF17B9A2FBC2](Campos-01.md) · relações [MAP-0807DF2C4A82](Mapa-campos-01.md)
  - [ ] **CAM-face-facePattern-UI-01** · `zigzag` · [OPT-8E4B498FEC52](Opcoes-01.md)
  - [ ] **CAM-face-facePattern-UI-02** · `oneway` · [OPT-83560CA8E466](Opcoes-01.md)
  - [ ] **CAM-face-facePattern-ARQ-zigzag** · `zigzag` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-face-facePattern-ARQ-oneway** · `oneway` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-face-direction** · `direction` · `select` · inicial na marcação `x` · ver rótulo e regra · `sem limite literal` · `Direção` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-25EFC8A00DCA](Campos-01.md) · relações [MAP-42003E586C50](Mapa-campos-01.md) [ATR-8C0E252EEE23](Atribuicoes-03.md)
  - [ ] **CAM-face-direction-UI-01** · `x` · [OPT-09A11CFAD816](Opcoes-01.md)
  - [ ] **CAM-face-direction-UI-02** · `y` · [OPT-132B280BE955](Opcoes-01.md)
  - [ ] **CAM-face-direction-ARQ-x** · `x` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-face-direction-ARQ-y** · `y` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)

## contours2d · Desbaste 2D → Contornos

- [ ] **CAM-contours2d** · Comparar camada e cavidade, ordem, ilhas, bolsão aberto, múltiplos fundos e parede restante. [contours-2d.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/contours-2d.test.mjs#L1)

- [ ] **CAM-contours2d-contourMultiLayer** · `contourMultiLayer` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-BE1F65ACC9B3](Campos-01.md) · relações [MAP-11774E338FEE](Mapa-campos-01.md) [ATR-E26E1F28808A](Atribuicoes-01.md) [ATR-B0CD4C01F6FF](Atribuicoes-02.md)
- [ ] **CAM-contours2d-contourHeight** · `contourHeight` · `select` · inicial na marcação `previous` · ver rótulo e regra · `sem limite literal` · `Altura do corte` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-91D27C7BD510](Campos-01.md) · relações [MAP-2891069CA6C8](Mapa-campos-01.md) [ATR-30CEB597C792](Atribuicoes-02.md) [ATR-8B8D940877F9](Atribuicoes-03.md)
  - [ ] **CAM-contours2d-contourHeight-UI-01** · `previous` · [OPT-B4ECC871C186](Opcoes-01.md)
  - [ ] **CAM-contours2d-contourHeight-UI-02** · `surface` · [OPT-831E93173D77](Opcoes-01.md)
  - [ ] **CAM-contours2d-contourHeight-UI-03** · `lower` · [OPT-528B142AB91F](Opcoes-01.md)
  - [ ] **CAM-contours2d-contourHeight-ARQ-previous** · `previous` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-contourHeight-ARQ-surface** · `surface` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-contourHeight-ARQ-lower** · `lower` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-contours2d-contourDepthMode** · `contourDepthMode` · `select` · inicial na marcação `fixed` · ver rótulo e regra · `sem limite literal` · `Profundidade no desenho` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-7F6F3351D9D9](Campos-01.md) · relações [MAP-4A2CB4A217C8](Mapa-campos-01.md) [ATR-2E4A6840BED2](Atribuicoes-01.md) [ATR-381AAB75F9C3](Atribuicoes-02.md)
  - [ ] **CAM-contours2d-contourDepthMode-UI-01** · `fixed` · [OPT-4C90C0D661A4](Opcoes-01.md)
  - [ ] **CAM-contours2d-contourDepthMode-UI-02** · `model` · [OPT-71977F6BEBEC](Opcoes-01.md)
  - [ ] **CAM-contours2d-contourDepthMode-ARQ-fixed** · `fixed` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-contourDepthMode-ARQ-model** · `model` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-contours2d-contourDepth** · `contourDepth` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.001 step=any` · `Profundidade fixa · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-DD6126978D72](Campos-01.md) [PAR-D372B4FB01F8](Projeto-01.md) [UNI-03B244C8237E](Medidas-01.md) · relações [MAP-7D6D2A2023ED](Mapa-campos-01.md) [ATR-061344C40069](Atribuicoes-01.md) [ATR-6995FD14C108](Atribuicoes-02.md)
- [ ] **CAM-contours2d-contourOrder** · `contourOrder` · `select` · inicial na marcação `cavity` · ver rótulo e regra · `sem limite literal` · `Ordem de usinagem` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-1DC0DE1BC924](Campos-01.md) · relações [MAP-CD7FFEED5B07](Mapa-campos-01.md) [ATR-5EB656E18AA9](Atribuicoes-01.md) [ATR-E1C74359AF23](Atribuicoes-02.md)
  - [ ] **CAM-contours2d-contourOrder-UI-01** · `cavity` · [OPT-B70852FF891E](Opcoes-01.md)
  - [ ] **CAM-contours2d-contourOrder-UI-02** · `layer` · [OPT-1931BB1872EA](Opcoes-01.md)
  - [ ] **CAM-contours2d-contourOrder-ARQ-cavity** · `cavity` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-contourOrder-ARQ-layer** · `layer` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-contours2d-silhouetteSide** · `silhouetteSide` · `select` · inicial na marcação `inside` · ver rótulo e regra · `sem limite literal` · `Lado da silhueta` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-277BFDD810E7](Campos-01.md) · relações [MAP-E7F9448A0796](Mapa-campos-01.md) [ATR-2C83277F28EB](Atribuicoes-01.md) [ATR-2C83277F28EB-2](Atribuicoes-01.md) [ATR-8BC77182CB89](Atribuicoes-01.md) [ATR-C4D0AD396621](Atribuicoes-02.md)
  - [ ] **CAM-contours2d-silhouetteSide-UI-01** · `inside` · [OPT-99C92D929CC4](Opcoes-01.md)
  - [ ] **CAM-contours2d-silhouetteSide-UI-02** · `outside` · [OPT-F28105787CDE](Opcoes-01.md)
  - [ ] **CAM-contours2d-silhouetteSide-ARQ-inside** · `inside` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-silhouetteSide-ARQ-outside** · `outside` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-contours2d-areaMode** · `areaMode` · `select` · inicial na marcação `stock` · ver rótulo e regra · `sem limite literal` · `Limitar pela área` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-C8E36328E3BE](Campos-01.md) · relações [MAP-E5A472D3C566](Mapa-campos-01.md) [ATR-7608F8B6084B](Atribuicoes-01.md) [ATR-1028D6A2F99A](Atribuicoes-01.md) [ATR-1028D6A2F99A-2](Atribuicoes-01.md) [ATR-7608F8B6084B-2](Atribuicoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-01** · `model-lines` · [OPT-C133A4923526](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-02** · `stock` · [OPT-C9555E9DBE9D](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-03** · `silhouette` · [OPT-124EF37FD2D5](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-04** · `faces` · [OPT-3B2C546FB994](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-05** · `cavity` · [OPT-06E0E2E310FD](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-06** · `cad-profile` · [OPT-11F008C5C7C2](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-07** · `dxf-profile` · [OPT-01515E88F216](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-UI-08** · `cad-pocket` · [OPT-3605B48A97FF](Opcoes-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-stock** · `stock` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-silhouette** · `silhouette` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-faces** · `faces` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-cavity** · `cavity` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-cad-profile** · `cad-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-dxf-profile** · `dxf-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-cad-pocket** · `cad-pocket` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-contours2d-areaMode-ARQ-model-lines** · `model-lines` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)

## adaptive2d · Desbaste 2D → estratégia adaptativa

- [ ] **CAM-adaptive2d** · Abrir projeto antigo, criar pelo editor e repetir via MCP em separado. Carga radial, entrada, reserva e acabamento têm origem dependente da rota. [adaptive-2d-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-2d-integration.test.mjs#L1)

- [ ] **CAM-adaptive2d-roughing2dStrategy** · `roughing2dStrategy` · `select` · inicial na marcação `contour` · ver rótulo e regra · `sem limite literal` · `Estratégia de desbaste` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · [UI-D4DEB0BA501B](Campos-01.md) · relações [MAP-7FC48F9B25AE](Mapa-campos-01.md) [ATR-8861998ABBAE](Atribuicoes-01.md) [ATR-8861998ABBAE-2](Atribuicoes-01.md) [ATR-1676AAA01A43](Atribuicoes-01.md) [ATR-3B163842542D](Atribuicoes-02.md)
  - [ ] **CAM-adaptive2d-roughing2dStrategy-UI-01** · `contour` · [OPT-5E2726DAA4E1](Opcoes-01.md)
  - [ ] **CAM-adaptive2d-roughing2dStrategy-UI-02** · `engagement` · [OPT-30A266D98BAD](Opcoes-01.md)
  - [ ] **CAM-adaptive2d-roughing2dStrategy-UI-03** · `trochoidal` · [OPT-EBF23FC44E35](Opcoes-01.md)
  - [ ] **CAM-adaptive2d-roughing2dStrategy-UI-04** · `auto` · [OPT-4E39A2693CD6](Opcoes-01.md)
- [ ] **CAM-adaptive2d-adaptive2dStrategy** · `adaptive2dStrategy` · Chave derivada ou controle a localizar e conferir · [adaptive-2d-integration.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-2d-integration.test.mjs#L1)
- [ ] **CAM-adaptive2d-adaptive2dMotion** · `adaptive2dMotion` · `select` · inicial na marcação `hybrid` · ver rótulo e regra · `sem limite literal` · `Movimento no Mach3` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L13) · [UI-B558DBE39749](Campos-01.md) · relações [MAP-2CE477B7C325](Mapa-campos-01.md) [ATR-9E697D01B8C1](Atribuicoes-01.md) [ATR-9E697D01B8C1-2](Atribuicoes-01.md) [ATR-0CB3E81BACEE](Atribuicoes-02.md)
  - [ ] **CAM-adaptive2d-adaptive2dMotion-UI-01** · `hybrid` · [OPT-AB6ED0D9FD8F](Opcoes-01.md)
  - [ ] **CAM-adaptive2d-adaptive2dMotion-UI-02** · `exact` · [OPT-AD546D86F357](Opcoes-01.md)
  - [ ] **CAM-adaptive2d-adaptive2dMotion-UI-03** · `continuous` · [OPT-1B553FCB2C65](Opcoes-01.md)
- [ ] **CAM-adaptive2d-adaptive2dHelixDiameter** · `adaptive2dHelixDiameter` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any placeholder=Automático` · `Diâmetro da hélice · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-62B8C1EE46E5](Campos-01.md) [PAR-7A3A1A4AD337](Projeto-01.md) [UNI-BCCE37D613D5](Medidas-01.md) · relações [MAP-6DEF39574DD9](Mapa-campos-01.md) [ATR-CB117028BB46](Atribuicoes-01.md) [ATR-E0F790FE2DD5](Atribuicoes-01.md) [ATR-E0F790FE2DD5-2](Atribuicoes-01.md) [ATR-E08C4430C593](Atribuicoes-02.md)
- [ ] **CAM-adaptive2d-adaptive2dRampAngle** · `adaptive2dRampAngle` · `number` · inicial na marcação `4` · ver rótulo e regra · `min=0.001 max=10 step=any` · `Ângulo da hélice · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-47D11BC4A551](Campos-01.md) [PAR-E4159E2B0002](Projeto-01.md) · relações [MAP-F69AFCF7AB2D](Mapa-campos-01.md) [ATR-379CBE19FDD4](Atribuicoes-01.md) [ATR-379CBE19FDD4-2](Atribuicoes-02.md)
- [ ] **CAM-adaptive2d-adaptive2dFinish** · `adaptive2dFinish` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-948B91F4F820](Campos-01.md) · relações [MAP-6E033E033274](Mapa-campos-01.md) [ATR-AF34E16D1850](Atribuicoes-01.md) [ATR-AF34E16D1850-2](Atribuicoes-01.md) [ATR-1DA48314D7F0](Atribuicoes-02.md)
- [ ] **CAM-adaptive2d-adaptive2dReserve** · `adaptive2dReserve` · `number` · inicial na marcação `∅` · ver rótulo e regra · `min=0.001 step=any` · `Reserva para acabamento · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-BF462CD06D86](Campos-01.md) · relações [MAP-A658DDBDDFF5](Mapa-campos-01.md) [ATR-97ED2FB17573](Atribuicoes-01.md) [ATR-97ED2FB17573-2](Atribuicoes-01.md) [ATR-EC7A720814DC](Atribuicoes-02.md)
- [ ] **CAM-adaptive2d-optimizeAdaptiveLinks** · `optimizeAdaptiveLinks` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-BE4E13817AB5](Campos-01.md) · relações [MAP-CB41EBAED391](Mapa-campos-01.md) [ATR-37787B55FF36](Atribuicoes-01.md) [ATR-37787B55FF36-2](Atribuicoes-02.md) [ATR-E820A33F1549](Atribuicoes-02.md)
- [ ] **CAM-adaptive2d-step** · `step` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.01 step=any` · `Passo lateral · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-F71B0D6C256F](Campos-01.md) [PAR-BB5E0BE1BD23](Projeto-01.md) [UNI-1EFABC2DE064](Medidas-01.md) · relações [MAP-4FDFB3E27E9F](Mapa-campos-01.md) [ATR-24E242D6CCA7](Atribuicoes-01.md) [ATR-769767D08859](Atribuicoes-01.md) [ATR-C4D3619F6E8C](Atribuicoes-01.md) [ATR-52CC7559565C](Atribuicoes-01.md)
- [ ] **CAM-adaptive2d-meshTolerance** · `meshTolerance` · `number` · inicial na marcação `0.1` · mm ↔ in · `min=0.005 max=5 step=any` · `Tolerância do percurso · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-220C645C7723](Campos-01.md) [PAR-1CE508DE2321](Projeto-01.md) [UNI-5957E5C70F82](Medidas-01.md) · relações [MAP-EC0D1657341C](Mapa-campos-01.md) [ATR-DEDB541C3A24](Atribuicoes-01.md) [ATR-DEDB541C3A24-2](Atribuicoes-01.md) [ATR-676E662CC94B](Atribuicoes-02.md) [ATR-C60E4AB031E4](Atribuicoes-02.md)

## profile2d · Contornos → Contorno 2D

- [ ] **CAM-profile2d** · Comparar lado, linha aberta, ponte, posição, forma, avanço de rampa e descarte do ângulo na entrada vertical. Ver guias, compensação, ferramenta de forma e descarte de seleção. [profile-2d.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-2d.test.mjs#L1)

- [ ] **CAM-profile2d-profilePassMode** · `profilePassMode` · `select` · inicial na marcação `multiple` · ver rótulo e regra · `sem limite literal` · `Passagens em profundidade` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L20) · [UI-83FF41BE4B4A](Campos-01.md) · relações [MAP-238E8BF31454](Mapa-campos-01.md) [ATR-0EA28201EB95](Atribuicoes-02.md)
  - [ ] **CAM-profile2d-profilePassMode-UI-01** · `multiple` · [OPT-8F2913BEF168](Opcoes-01.md)
  - [ ] **CAM-profile2d-profilePassMode-UI-02** · `single` · [OPT-5928B53222F4](Opcoes-01.md)
  - [ ] **CAM-profile2d-profilePassMode-UI-03** · `continuous` · [OPT-5927DE796069](Opcoes-01.md)
  - [ ] **CAM-profile2d-profilePassMode-UI-04** · `vertical` · [OPT-8E06465F8E2B](Opcoes-01.md)
  - [ ] **CAM-profile2d-profilePassMode-ARQ-single** · `single` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profilePassMode-ARQ-multiple** · `multiple` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profilePassMode-ARQ-continuous** · `continuous` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profilePassMode-ARQ-vertical** · `vertical` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-profile2d-profileDirection** · `profileDirection` · `select` · inicial na marcação `auto` · ver rótulo e regra · `sem limite literal` · `Direção de corte` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L18) · [UI-85C4C38BD701](Campos-01.md) · relações [MAP-EA2EF2ABEA5E](Mapa-campos-01.md)
  - [ ] **CAM-profile2d-profileDirection-UI-01** · `auto` · [OPT-6EA6CD93B912](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileDirection-UI-02** · `climb` · [OPT-C516A4616175](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileDirection-UI-03** · `conventional` · [OPT-16EAC814CB18](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileDirection-UI-04** · `legacy` · [OPT-86B991BBA40A](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileDirection-ARQ-auto** · `auto` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profileDirection-ARQ-climb** · `climb` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profileDirection-ARQ-conventional** · `conventional` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-profile2d-profileWidth** · `profileWidth` · `number` · inicial na marcação `0` · mm ↔ in · `min=0 step=0.1 title=Amplia o canal no lado escolhido da silhueta. Zero faz um canal da largura da fresa; o passo lateral define o espaçamento entre contornos.` · `Largura adicional · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L20) · [UI-EA28F44E452E](Campos-01.md) [PAR-2C233A8C136C](Projeto-01.md) [UNI-826011753C16](Medidas-01.md) · relações [MAP-47B8DDAD43D9](Mapa-campos-01.md) [ATR-070F53961315](Atribuicoes-01.md) [ATR-070F53961315-2](Atribuicoes-02.md) [ATR-070F53961315-3](Atribuicoes-02.md) [ATR-97C4BA3A0ECD](Atribuicoes-04.md)
- [ ] **CAM-profile2d-profileOffset** · `profileOffset` · `number` · inicial na marcação `2` · mm ↔ in · `min=0.001 max=2000 step=any` · `Offset · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-7BAECAAA5CFD](Campos-01.md) [PAR-70BD26254171](Projeto-01.md) [UNI-A8F9A694F0BD](Medidas-01.md) · relações [MAP-A359969EC3EC](Mapa-campos-01.md) [ATR-0B428B8385C0](Atribuicoes-01.md) [ATR-FF76B112FB80](Atribuicoes-02.md)
- [ ] **CAM-profile2d-profileRampAngle** · `profileRampAngle` · `number` · inicial na marcação `2` · ver rótulo e regra · `min=0.1 max=10 step=0.1 title=Ângulo da entrada em rampa` · `Ângulo da rampa · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L20) · [UI-D6598B2F6DC5](Campos-01.md) [PAR-44899A6E9D46](Projeto-01.md) · relações [MAP-068780C63EDF](Mapa-campos-01.md)
- [ ] **CAM-profile2d-profileRampStep** · `profileRampStep` · `number` · inicial na marcação `0.5` · mm ↔ in · `min=0.001 max=10000 step=any` · `Descida máxima por volta · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L24) · [UI-1B9600A70862](Campos-01.md) [PAR-217181965352](Projeto-01.md) [UNI-9565F64E558C](Medidas-01.md) · relações [MAP-BFFEF03DE850](Mapa-campos-01.md)
- [ ] **CAM-profile2d-profileRampFeed** · `profileRampFeed` · `number` · inicial na marcação `∅` · mm/min ↔ in/min · `min=0.001 max=1000000 step=any` · `Avanço da rampa · mm/min` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L25) · [UI-540D1EA8E5C0](Campos-01.md) [PAR-EE05A6DCE203](Projeto-01.md) [UNI-291A12F27E60](Medidas-01.md) · relações [MAP-893BBBF34BF0](Mapa-campos-01.md) [ATR-22AAF60F6916](Atribuicoes-01.md)
- [ ] **CAM-profile2d-profileFinishTurns** · `profileFinishTurns` · `number` · inicial na marcação `1` · ver rótulo e regra · `min=1 max=10 step=1` · `Voltas de acabamento` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L26) · [UI-365105816CC4](Campos-01.md) [PAR-194A0C279F5E](Projeto-01.md) · relações [MAP-3551F5D7B7E7](Mapa-campos-01.md)
- [ ] **CAM-profile2d-profileTabShape** · `profileTabShape` · `select` · inicial na marcação `rectangular` · ver rótulo e regra · `sem limite literal` · `Forma da guia` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-5E6BF5D2E1EA](Campos-01.md) · relações [MAP-3D952830E33E](Mapa-campos-01.md)
  - [ ] **CAM-profile2d-profileTabShape-UI-01** · `rectangular` · [OPT-216C87574C7E](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileTabShape-UI-02** · `triangular` · [OPT-6376DDD46C34](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileTabShape-ARQ-rectangular** · `rectangular` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profileTabShape-ARQ-triangular** · `triangular` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-profile2d-profileTabPosition** · `profileTabPosition` · `select` · inicial na marcação `distance` · ver rótulo e regra · `sem limite literal` · `Posicionamento das guias` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-DC8366005A07](Campos-01.md) · relações [MAP-C1EC73290FD0](Mapa-campos-01.md) [ATR-B10F14270D1B](Atribuicoes-02.md)
  - [ ] **CAM-profile2d-profileTabPosition-UI-01** · `distance` · [OPT-FB72391F8ADD](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileTabPosition-UI-02** · `count` · [OPT-D7542DF5FA89](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileTabPosition-UI-03** · `manual` · [OPT-53EA764AAAD7](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileTabPosition-ARQ-distance** · `distance` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profileTabPosition-ARQ-count** · `count` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profileTabPosition-ARQ-manual** · `manual` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-profile2d-profileTabPoints** · `profileTabPoints` · Chave derivada ou controle a localizar e conferir · [profile-2d.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/profile-2d.test.mjs#L1)
- [ ] **CAM-profile2d-profileTabCount** · `profileTabCount` · `number` · inicial na marcação `4` · ver rótulo e regra · `min=1 max=1000 step=1` · `Quantidade por contorno` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-E08B4FA4FC36](Campos-01.md) [PAR-EF96158C826B](Projeto-01.md) · relações [MAP-325BA74E8BE4](Mapa-campos-01.md)
- [ ] **CAM-profile2d-profileTabHeight** · `profileTabHeight` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.1 step=0.1 title=Material preservado acima do limite inferior da operação.` · `Altura da guia · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-2FBFBAFF8420](Campos-01.md) [PAR-658BE857F07A](Projeto-01.md) [UNI-F01776CBF279](Medidas-01.md) · relações [MAP-BEC15CF166D1](Mapa-campos-01.md)
- [ ] **CAM-profile2d-profileTabWidth** · `profileTabWidth` · `number` · inicial na marcação `4` · mm ↔ in · `min=0.1 step=0.1` · `Largura da guia · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-B98ED4E93A8A](Campos-01.md) [PAR-0E245FA970F8](Projeto-01.md) [UNI-0029D1D76DB5](Medidas-01.md) · relações [MAP-2F80A9DDDAF2](Mapa-campos-01.md)
- [ ] **CAM-profile2d-profileTabSpacing** · `profileTabSpacing` · `number` · inicial na marcação `32` · mm ↔ in · `min=0.1 step=any` · `Distância entre guias · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-77B35ACE75BC](Campos-01.md) [PAR-062EA7C839AF](Projeto-01.md) [UNI-4EAA21397BAB](Medidas-01.md) · relações [MAP-275DEBE1DB41](Mapa-campos-01.md)
- [ ] **CAM-profile2d-profileLineSide** · `profileLineSide` · `select` · inicial na marcação `center` · ver rótulo e regra · `sem limite literal` · `Lado da linha` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-418599EAB1EF](Campos-01.md) · relações [MAP-03BA2A5498E8](Mapa-campos-01.md) [ATR-716DCA96DA3E](Atribuicoes-01.md) [ATR-DF271D634A63](Atribuicoes-02.md) [ATR-716DCA96DA3E-2](Atribuicoes-02.md) [ATR-FA711128CFB8](Atribuicoes-04.md)
  - [ ] **CAM-profile2d-profileLineSide-UI-01** · `center` · [OPT-CB9B5FC85D3C](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileLineSide-UI-02** · `left` · [OPT-4FDC2C216F8C](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileLineSide-UI-03** · `right` · [OPT-C52E8DBA4424](Opcoes-01.md)
  - [ ] **CAM-profile2d-profileLineSide-ARQ-center** · `center` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profileLineSide-ARQ-left** · `left` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-profile2d-profileLineSide-ARQ-right** · `right` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)

## trace · Gravação → Linha ou botão direto

- [ ] **CAM-trace** · Vetor aberto, linha sobre modelo, acesso lateral, rabo de andorinha, T, rasgo de suspensão e gravação cilíndrica. Alternar seleção e edição de encaixe. [trace.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/trace.test.mjs#L1)

- [ ] **CAM-trace-profileLines** · `profileLines` · Chave derivada ou controle a localizar e conferir · [trace.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/trace.test.mjs#L1)
- [ ] **CAM-trace-profileLineSide** · `profileLineSide` · `select` · inicial na marcação `center` · ver rótulo e regra · `sem limite literal` · `Lado da linha` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-418599EAB1EF](Campos-01.md) · relações [MAP-03BA2A5498E8](Mapa-campos-01.md) [ATR-716DCA96DA3E](Atribuicoes-01.md) [ATR-DF271D634A63](Atribuicoes-02.md) [ATR-716DCA96DA3E-2](Atribuicoes-02.md) [ATR-FA711128CFB8](Atribuicoes-04.md)
  - [ ] **CAM-trace-profileLineSide-UI-01** · `center` · [OPT-CB9B5FC85D3C](Opcoes-01.md)
  - [ ] **CAM-trace-profileLineSide-UI-02** · `left` · [OPT-4FDC2C216F8C](Opcoes-01.md)
  - [ ] **CAM-trace-profileLineSide-UI-03** · `right` · [OPT-C52E8DBA4424](Opcoes-01.md)
  - [ ] **CAM-trace-profileLineSide-ARQ-center** · `center` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-trace-profileLineSide-ARQ-left** · `left` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-trace-profileLineSide-ARQ-right** · `right` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-trace-dxfProfileIds** · `dxfProfileIds` · Chave derivada ou controle a localizar e conferir · [trace.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/2d/trace.test.mjs#L1)
- [ ] **CAM-trace-slotMode** · `slotMode` · `select` · inicial na marcação `side` · ver rótulo e regra · `sem limite literal` · `Uso da Keyhole` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/slot-tool-ui.js#L10) · [UI-F1C3BEBE5065](Campos-02.md) · relações [MAP-6790BBAC0F3B](Mapa-campos-02.md) [ATR-07378C38E180](Atribuicoes-04.md)
  - [ ] **CAM-trace-slotMode-UI-01** · `side` · [OPT-B73CA5F9AF5C](Opcoes-02.md)
  - [ ] **CAM-trace-slotMode-UI-02** · `hanger` · [OPT-E03830D8B147](Opcoes-02.md)
  - [ ] **CAM-trace-slotMode-ARQ-side** · `side` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-trace-slotMode-ARQ-hanger** · `hanger` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-trace-slotWidth** · `slotWidth` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Largura do pré-rasgo · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/slot-tool-ui.js#L12) · [UI-6DE3A18DB297](Campos-02.md) [PAR-1154E8870E3E](Projeto-01.md) [UNI-6ABD59B1D0F5](Medidas-01.md) · relações [MAP-E10792B24DCE](Mapa-campos-02.md) [ATR-873341125ECF](Atribuicoes-04.md)
- [ ] **CAM-trace-jointType** · `jointType` · `select` · inicial na marcação `female` · ver rótulo e regra · `sem limite literal` · `Tipo de encaixe` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L17) · [UI-9888B2D76555](Campos-02.md) · relações [MAP-C0E266C2E581](Mapa-campos-02.md)
  - [ ] **CAM-trace-jointType-UI-01** · `female` · [OPT-90AE72A893E6](Opcoes-01.md)
  - [ ] **CAM-trace-jointType-UI-02** · `male` · [OPT-86C3D0704DB0](Opcoes-01.md)
  - [ ] **CAM-trace-jointType-ARQ-male** · `male` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-trace-jointType-ARQ-female** · `female` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-trace-jointRoughing** · `jointRoughing` · `select` · inicial na marcação `none` · ver rótulo e regra · `sem limite literal` · `Desbaste do macho` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L22) · [UI-E1718293FF59](Campos-02.md) · relações [MAP-9AB57125AD8C](Mapa-campos-02.md)
  - [ ] **CAM-trace-jointRoughing-UI-01** · `none` · [OPT-022F5097CF5E](Opcoes-01.md)
  - [ ] **CAM-trace-jointRoughing-UI-02** · `full` · [OPT-F2E49D9A02FF](Opcoes-01.md)
  - [ ] **CAM-trace-jointRoughing-UI-03** · `limited` · [OPT-D1D9AC630E42](Opcoes-01.md)
  - [ ] **CAM-trace-jointRoughing-ARQ-full** · `full` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-trace-jointRoughing-ARQ-limited** · `limited` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-trace-jointRoughing-ARQ-none** · `none` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-trace-jointClearance** · `jointClearance` · `number` · inicial na marcação `0` · mm ↔ in · `min=0 step=any` · `Folga por lado · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L18) · [UI-B2D0E10F889A](Campos-02.md) [PAR-B535C53A5480](Projeto-01.md) [UNI-6168C83377C7](Medidas-01.md) · relações [MAP-BFA2BB6B2653](Mapa-campos-02.md) [ATR-F0C577C36A58](Atribuicoes-03.md)
- [ ] **CAM-trace-jointBand** · `jointBand` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Faixa por lado · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L23) · [UI-3C2EE4BF2F03](Campos-02.md) [PAR-F184D488BFB5](Projeto-01.md) [UNI-4030A69F7D7C](Medidas-01.md) · relações [MAP-309BEE4F4599](Mapa-campos-02.md) [ATR-2C5BC843A516](Atribuicoes-03.md)
- [ ] **CAM-trace-jointStepover** · `jointStepover` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Passo lateral · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L31) · [UI-A05CD287794E](Campos-02.md) [PAR-1CB3761822CA](Projeto-01.md) [UNI-18A25D1CDF80](Medidas-01.md) · relações [MAP-4E30B748D8E2](Mapa-campos-02.md)
- [ ] **CAM-trace-jointStepdown** · `jointStepdown` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Passo vertical · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/dovetail-joint-ui.js#L30) · [UI-8C692D9673FF](Campos-02.md) [PAR-2C129E1D36F7](Projeto-01.md) [UNI-CDF6B1ACDE73](Medidas-01.md) · relações [MAP-A39D1589BE6B](Mapa-campos-02.md)
- [ ] **CAM-trace-jointFinishNumber** · `jointFinishNumber` · número · ver rótulo e regra ·  · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L291) · [PAR-E7E6907B2235](Projeto-01.md)

## vcarve · Gravação → Entalhe em V

- [ ] **CAM-vcarve** · Desenho com curvas fechadas, ilhas, profundidade variável e limite de ferramenta. Tentar sem desenho compatível. [vector-vcarve.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/vector-vcarve.js#L1)

- [ ] **CAM-vcarve-dxfProfileIds** · `dxfProfileIds` · Chave derivada ou controle a localizar e conferir · [vector-vcarve.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/vector-vcarve.js#L1)
- [ ] **CAM-vcarve-vAngle** · `vAngle` · `number` · inicial na marcação `60` · ver rótulo e regra · `min=0 max=180 step=any` · `Ângulo total do V · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · [UI-39813D4F7110](Campos-01.md) [PAR-BF3181ADB955](Projeto-01.md) · relações [MAP-D580398C0F59](Mapa-campos-01.md)
- [ ] **CAM-vcarve-tipDiameter** · `tipDiameter` · `number` · inicial na marcação `0` · mm ↔ in · `min=0 step=any` · `Diâmetro da ponta · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L79) · [UI-275CEE9A10FB](Campos-01.md) [PAR-382C50C45002](Projeto-01.md) [UNI-51EED5099B4F](Medidas-01.md) · relações [MAP-044540C7ABF0](Mapa-campos-01.md) [ATR-BAA268050455](Atribuicoes-01.md) [ATR-BFDBFCE2CE6A](Atribuicoes-02.md)
- [ ] **CAM-vcarve-depth** · `depth` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.1 step=0.1` · `Camada máxima · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-7E14DAEBC168](Campos-01.md) [PAR-CBAAD902B31A](Projeto-01.md) [UNI-D6EEDE80A992](Medidas-01.md) · relações [MAP-C4B9C4C8F47E](Mapa-campos-01.md) [ATR-D60AE736168C](Atribuicoes-01.md) [ATR-4DBFEF6C1F9D](Atribuicoes-02.md) [ATR-3F248B92FD8F](Atribuicoes-02.md) [ATR-220A90FE793B](Atribuicoes-02.md)

## chamfer · Contornos → Chanfro 2D

- [ ] **CAM-chamfer** · Escolher cadeia e aresta separada, inverter lado e reabrir. Testar montagem, arredondamento e troca de geometria. [chamfer-step-browser.cjs L40-117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-step-browser.cjs#L40-L117)

- [ ] **CAM-chamfer-chamferMode** · `chamferMode` · `select` · inicial na marcação `sharp` · ver rótulo e regra · `sem limite literal` · `Tipo de aresta` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js#L10) · [UI-BCFAEF6CE533](Campos-02.md) · relações [MAP-E4402BE7C73D](Mapa-campos-02.md)
  - [ ] **CAM-chamfer-chamferMode-UI-01** · `sharp` · [OPT-BD16B4460B12](Opcoes-01.md)
  - [ ] **CAM-chamfer-chamferMode-UI-02** · `existing` · [OPT-98F4B4300436](Opcoes-01.md)
  - [ ] **CAM-chamfer-chamferMode-ARQ-sharp** · `sharp` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-chamfer-chamferMode-ARQ-existing** · `existing` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-chamfer-chamferDimension** · `chamferDimension` · `select` · inicial na marcação `width` · ver rótulo e regra · `sem limite literal` · `Definir por` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js#L11) · [UI-FEA9CC0DFDE1](Campos-02.md) · relações [MAP-37648F3D15C0](Mapa-campos-02.md)
  - [ ] **CAM-chamfer-chamferDimension-UI-01** · `width` · [OPT-A3ED60613CDD](Opcoes-01.md)
  - [ ] **CAM-chamfer-chamferDimension-UI-02** · `depth` · [OPT-AD281CA853A5](Opcoes-01.md)
  - [ ] **CAM-chamfer-chamferDimension-ARQ-width** · `width` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-chamfer-chamferDimension-ARQ-depth** · `depth` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-chamfer-chamferWidth** · `chamferWidth` · `number` · inicial na marcação `0.5` · mm ↔ in · `min=0.001 step=any` · `Largura do chanfro · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js#L12) · [UI-D8B93129A4D0](Campos-02.md) [PAR-0EDC78736CEE](Projeto-01.md) [UNI-12FDE5842CB7](Medidas-01.md) · relações [MAP-ED7EB30D8AFA](Mapa-campos-02.md)
- [ ] **CAM-chamfer-chamferDepth** · `chamferDepth` · `number` · inicial na marcação `0.5` · mm ↔ in · `min=0.001 step=any` · `Profundidade do chanfro · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js#L13) · [UI-C4D18E3E7206](Campos-02.md) [PAR-EA30DE0A115F](Projeto-01.md) [UNI-EB3F0E5EE918](Medidas-01.md) · relações [MAP-2B52834C8384](Mapa-campos-02.md)
- [ ] **CAM-chamfer-chamferTipOffset** · `chamferTipOffset` · `number` · inicial na marcação `0.2` · mm ↔ in · `min=0 step=any` · `Deslocamento da ponta · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js#L14) · [UI-A598D99F61A8](Campos-02.md) [PAR-C3BE09C465F9](Projeto-01.md) [UNI-0474858AB3D3](Medidas-01.md) · relações [MAP-B7A465D090CD](Mapa-campos-02.md)
- [ ] **CAM-chamfer-chamferPasses** · `chamferPasses` · `number` · inicial na marcação `1` · ver rótulo e regra · `min=1 max=100 step=1` · `Passadas` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/chamfer-ui.js#L15) · [UI-D440EF9F0F7B](Campos-02.md) [PAR-5B096486F0DB](Projeto-01.md) · relações [MAP-94968C5029CE](Mapa-campos-02.md)
- [ ] **CAM-chamfer-cadProfileSelections** · `cadProfileSelections` · Chave derivada ou controle a localizar e conferir · [chamfer-step-browser.cjs L40-117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-step-browser.cjs#L40-L117)
- [ ] **CAM-chamfer-profileLines** · `profileLines` · Chave derivada ou controle a localizar e conferir · [chamfer-step-browser.cjs L40-117](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/chamfer-step-browser.cjs#L40-L117)

## drill · Furação → Furação

- [ ] **CAM-drill** · Exercitar todos os ciclos, seleção de eixo, grupos e diâmetros STEP, pré-furo, folga, broca e autorização para fresa plana. [drill-cycles-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/drill-cycles-browser.cjs#L1)

- [ ] **CAM-drill-drillKind** · `drillKind` · Chave derivada ou controle a localizar e conferir · [drill-cycles-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/drill-cycles-browser.cjs#L1)
  - [ ] **CAM-drill-drillKind-ARQ-twist** · `twist` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillKind-ARQ-center** · `center` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillKind-ARQ-countersink** · `countersink` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillKind-ARQ-reamer** · `reamer` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-drill-drillCycle** · `drillCycle` · `select` · inicial na marcação `simple` · ver rótulo e regra · `sem limite literal` · `Ciclo de furação` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L43) · [UI-9E269526623A](Campos-01.md) · relações [MAP-34A91EAA51C3](Mapa-campos-01.md) [ATR-A117DBCCC08B](Atribuicoes-01.md)
  - [ ] **CAM-drill-drillCycle-UI-01** · `simple` · [OPT-546EEE775DF3](Opcoes-01.md)
  - [ ] **CAM-drill-drillCycle-UI-02** · `peck` · [OPT-99A1E01B3EF2](Opcoes-01.md)
  - [ ] **CAM-drill-drillCycle-UI-03** · `chipBreak` · [OPT-DB81ED5E425E](Opcoes-01.md)
  - [ ] **CAM-drill-drillCycle-UI-04** · `dwell` · [OPT-1BA46D2E3F6F](Opcoes-01.md)
  - [ ] **CAM-drill-drillCycle-UI-05** · `center` · [OPT-B32DB0B0B5D2](Opcoes-01.md)
  - [ ] **CAM-drill-drillCycle-UI-06** · `countersink` · [OPT-274DA18443EF](Opcoes-01.md)
  - [ ] **CAM-drill-drillCycle-UI-07** · `ream` · [OPT-89989A427565](Opcoes-01.md)
  - [ ] **CAM-drill-drillCycle-ARQ-simple** · `simple` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillCycle-ARQ-peck** · `peck` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillCycle-ARQ-chipBreak** · `chipBreak` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillCycle-ARQ-dwell** · `dwell` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillCycle-ARQ-center** · `center` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillCycle-ARQ-ream** · `ream` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillCycle-ARQ-countersink** · `countersink` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-drill-drillRetract** · `drillRetract` · `number` · inicial na marcação `2` · mm ↔ in · `min=0.001 step=any` · `Retração acima do furo · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-A2C5488CE193](Campos-01.md) [PAR-43B0C402D2EF](Projeto-01.md) [UNI-6C4031B2648F](Medidas-01.md) · relações [MAP-79766E1F2AD3](Mapa-campos-01.md) [ATR-F3EA748A6374](Atribuicoes-01.md)
- [ ] **CAM-drill-drillPeck** · `drillPeck` · `number` · inicial na marcação `4` · mm ↔ in · `min=0.001 step=any` · `Passo máximo de furação · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L43) · [UI-43A6FAF2CE2F](Campos-01.md) [PAR-55B294FCD575](Projeto-01.md) [UNI-9BFE2869B511](Medidas-01.md) · relações [MAP-E4BB30D2609B](Mapa-campos-01.md) [ATR-8450A650029A](Atribuicoes-01.md)
- [ ] **CAM-drill-drillChipLift** · `drillChipLift` · `number` · inicial na marcação `0.5` · mm ↔ in · `min=0.001 step=0.001` · `Retração curta · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L43) · [UI-40CC73C5EFD8](Campos-01.md) [PAR-4E607AB4DA89](Projeto-01.md) [UNI-70055674FA30](Medidas-01.md) · relações [MAP-CA42EF5DC05F](Mapa-campos-01.md)
- [ ] **CAM-drill-drillDwell** · `drillDwell` · `number` · inicial na marcação `0.5` · ver rótulo e regra · `min=0.001 max=60 step=0.001` · `Pausa por furo · s` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L46) · [UI-DEE116ED6098](Campos-01.md) [PAR-9CF1E928D87B](Projeto-01.md) · relações [MAP-CEF11A6D394A](Mapa-campos-01.md)
- [ ] **CAM-drill-drillDwellUnit** · `drillDwellUnit` · `select` · inicial na marcação `seconds` · ver rótulo e regra · `sem limite literal` · `Unidade de G4 no Mach3` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L47) · [UI-9C815035D8D0](Campos-01.md) · relações [MAP-03D6B87B01DE](Mapa-campos-01.md)
  - [ ] **CAM-drill-drillDwellUnit-UI-01** · `seconds` · [OPT-A7E6DE742133](Opcoes-01.md)
  - [ ] **CAM-drill-drillDwellUnit-UI-02** · `milliseconds` · [OPT-81E7E84391B6](Opcoes-01.md)
  - [ ] **CAM-drill-drillDwellUnit-ARQ-seconds** · `seconds` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-drill-drillDwellUnit-ARQ-milliseconds** · `milliseconds` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-drill-drillAngle** · `drillAngle` · `number` · inicial na marcação `118` · ver rótulo e regra · `min=0.1 max=180 step=any` · `Ângulo total da ponta · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L84) · [UI-690790FDAD77](Campos-01.md) [PAR-6BA98B07833D](Projeto-01.md) · relações [MAP-E1CA340E60DA](Mapa-campos-01.md) [ATR-08008823D65C](Atribuicoes-01.md) [ATR-475572623353](Atribuicoes-01.md) [ATR-947141A6EABA](Atribuicoes-02.md) [ATR-475572623353-2](Atribuicoes-02.md)
- [ ] **CAM-drill-drillTipDiameter** · `drillTipDiameter` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0 step=any` · `Diâmetro da ponta · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L85) · [UI-9BADE74E3822](Campos-01.md) [PAR-366D8F9B97EB](Projeto-01.md) [UNI-9603A7100623](Medidas-01.md) · relações [MAP-202CB495889D](Mapa-campos-01.md)
- [ ] **CAM-drill-drillPilotAngle** · `drillPilotAngle` · `number` · inicial na marcação `∅` · ver rótulo e regra · `min=0.1 max=180 step=any` · `Ângulo do piloto · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-6B3E6707F83C](Campos-01.md) [PAR-F333C714C028](Projeto-01.md) · relações [MAP-EF65140CCE57](Mapa-campos-01.md)
- [ ] **CAM-drill-drillPilotDepth** · `drillPilotDepth` · `number` · inicial na marcação `∅` · mm ↔ in · `step=any min=0.001` · `Profundidade útil do pré-furo · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L49) · [UI-B1501E35CDB1](Campos-01.md) [PAR-2198A00C924D](Projeto-01.md) [UNI-574684A6CDC7](Medidas-01.md) · relações [MAP-A951924BBD1F](Mapa-campos-01.md)
- [ ] **CAM-drill-drillPilotLength** · `drillPilotLength` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0 step=any` · `Comprimento do piloto · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L86) · [UI-3B0FE5520531](Campos-01.md) [PAR-DAADAAF131A3](Projeto-01.md) [UNI-DA491C1BED2F](Medidas-01.md) · relações [MAP-EF70F29288FF](Mapa-campos-01.md)
- [ ] **CAM-drill-centers** · `centers` · Chave derivada ou controle a localizar e conferir · [drill-cycles-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/drill-cycles-browser.cjs#L1)

## bore · Furação → Fresamento de furos

- [ ] **CAM-bore** · Entrada helicoidal e circular, passe de acabamento, correção de raio e ferramenta limite. Confrontar centro e profundidade. [hole-milling-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L1)

- [ ] **CAM-bore-boreMode** · `boreMode` · Chave derivada ou controle a localizar e conferir · [hole-milling-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L1)
  - [ ] **CAM-bore-boreMode-ARQ-helical** · `helical` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-bore-boreMode-ARQ-circular** · `circular` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-bore-boreDiameter** · `boreDiameter` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L9) · [GER-2FAA27AA0B18](Campos-gerados-01.md) [PAR-B298CC915981](Projeto-01.md) [UNI-EE73A6549C17](Medidas-01.md)
- [ ] **CAM-bore-pilotDiameter** · `pilotDiameter` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L25) · [GER-D560157BCDFC](Campos-gerados-01.md) [PAR-3DFBF8E18D28](Projeto-01.md) [UNI-948D7EE6AC9A](Medidas-01.md)
- [ ] **CAM-bore-finishPasses** · `finishPasses` · número · ver rótulo e regra ·  · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L291) · [PAR-740B499B7CEE](Projeto-01.md)
- [ ] **CAM-bore-axialAllowance** · `axialAllowance` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L9) · [GER-395A47EB8906](Campos-gerados-01.md) [PAR-6E82DE90EEBE](Projeto-01.md) [UNI-AF723819029D](Medidas-01.md)
- [ ] **CAM-bore-radialCorrection** · `radialCorrection` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L9) · [GER-015E45A80E20](Campos-gerados-01.md) [PAR-04B4E390AAE3](Projeto-01.md) [UNI-5C76177099A1](Medidas-01.md)
- [ ] **CAM-bore-millDirection** · `millDirection` · Chave derivada ou controle a localizar e conferir · [hole-milling-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/hole-milling-browser.cjs#L1)
  - [ ] **CAM-bore-millDirection-ARQ-climb** · `climb` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-bore-millDirection-ARQ-conventional** · `conventional` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)

## screwSeat · Furação → Alojamentos

- [ ] **CAM-screwSeat** · Escareamento, rebaixo e faceamento, dimensões livres e por norma. Testar furo incompatível e ponta. [screw-seat-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/screw-seat-browser.cjs#L1)

- [ ] **CAM-screwSeat-seatType** · `seatType` · `select` · inicial na marcação `counterbore` · ver rótulo e regra · `sem limite literal` · `Tipo de alojamento` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L25) · [UI-B29184B04A18](Campos-02.md) · relações [MAP-A384C2BD6558](Mapa-campos-02.md)
  - [ ] **CAM-screwSeat-seatType-UI-01** · `counterbore` · [OPT-BF3F3BAFDDCB](Opcoes-01.md)
  - [ ] **CAM-screwSeat-seatType-UI-02** · `countersink` · [OPT-3C250F91BD21](Opcoes-01.md)
  - [ ] **CAM-screwSeat-seatType-UI-03** · `spotface` · [OPT-DCB077841F13](Opcoes-01.md)
  - [ ] **CAM-screwSeat-seatType-ARQ-countersink** · `countersink` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-screwSeat-seatType-ARQ-counterbore** · `counterbore` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-screwSeat-seatType-ARQ-spotface** · `spotface` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-screwSeat-seatDiameter** · `seatDiameter` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Ø do alojamento · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L30) · [UI-28B3F9DF4343](Campos-02.md) [PAR-41111DF4BE15](Projeto-01.md) [UNI-86A1C95ADDC9](Medidas-01.md) · relações [MAP-9DAA1D5DBACE](Mapa-campos-02.md)
- [ ] **CAM-screwSeat-seatDepth** · `seatDepth` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Profundidade do alojamento · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L31) · [UI-860DEE75099B](Campos-02.md) [PAR-3B032E88DC6D](Projeto-01.md) [UNI-EA52FC381959](Medidas-01.md) · relações [MAP-C9F579F36146](Mapa-campos-02.md)
- [ ] **CAM-screwSeat-seatAngle** · `seatAngle` · `number` · inicial na marcação `∅` · ver rótulo e regra · `min=0.1 max=179.9 step=any` · `Ângulo total · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L32) · [UI-325337C168BD](Campos-02.md) [PAR-D2FD50EB812B](Projeto-01.md) · relações [MAP-7B3330E4EDA6](Mapa-campos-02.md)
- [ ] **CAM-screwSeat-seatPilotDepth** · `seatPilotDepth` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Profundidade livre do pré-furo · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L36) · [UI-888D02E6E804](Campos-02.md) [PAR-6D463B0E4A36](Projeto-01.md) [UNI-954AEE925BA9](Medidas-01.md) · relações [MAP-34BDB1AACE5B](Mapa-campos-02.md)
- [ ] **CAM-screwSeat-seatTipOffset** · `seatTipOffset` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0 step=any` · `Deslocamento da ponta · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/screw-seat-ui.js#L33) · [UI-6C0D5F75FC09](Campos-02.md) [PAR-1F7087D0E043](Projeto-01.md) [UNI-4F455343DB6E](Medidas-01.md) · relações [MAP-F1BFA028B3F7](Mapa-campos-02.md)
- [ ] **CAM-screwSeat-pilotDiameter** · `pilotDiameter` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L25) · [GER-D560157BCDFC](Campos-gerados-01.md) [PAR-3DFBF8E18D28](Projeto-01.md) [UNI-948D7EE6AC9A](Medidas-01.md)

## thread · Furação → Rosqueamento com fresa

- [ ] **CAM-thread** · Variar padrão, lado, sentido, inícios, pré-furo e compatibilidade de ferramenta. Confirmar entrada, saída e recusas. [thread-standards.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/thread-standards.js#L1)

- [ ] **CAM-thread-threadStandard** · `threadStandard` · Chave derivada ou controle a localizar e conferir · [thread-standards.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/thread-standards.js#L1)
  - [ ] **CAM-thread-threadStandard-ARQ-iso** · `iso` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-thread-threadStandard-ARQ-fine** · `fine` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-thread-threadStandard-ARQ-unc** · `unc` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-thread-threadStandard-ARQ-unf** · `unf` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-thread-threadStandard-ARQ-custom** · `custom` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-thread-threadSide** · `threadSide` · Chave derivada ou controle a localizar e conferir · [thread-standards.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/thread-standards.js#L1)
  - [ ] **CAM-thread-threadSide-ARQ-internal** · `internal` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-thread-threadSide-ARQ-external** · `external` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-thread-threadHand** · `threadHand` · Chave derivada ou controle a localizar e conferir · [thread-standards.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/cam/2d/thread-standards.js#L1)
  - [ ] **CAM-thread-threadHand-ARQ-right** · `right` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-thread-threadHand-ARQ-left** · `left` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-thread-threadPitch** · `threadPitch` · mm/volta ↔ in/volta · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L30) · [GER-5F48AC1FB2EF](Campos-gerados-01.md) [PAR-2BCF19F8B8BC](Projeto-01.md) [UNI-8A1FECC889E9](Medidas-01.md)
- [ ] **CAM-thread-threadDiameter** · `threadDiameter` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L9) · [GER-8BEE57591911](Campos-gerados-01.md) [PAR-CDA59A8B7DD8](Projeto-01.md) [UNI-5B9D699361F4](Medidas-01.md)
- [ ] **CAM-thread-threadMinorDiameter** · `threadMinorDiameter` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L9) · [GER-05E1E18E0ED5](Campos-gerados-01.md) [PAR-4CE27A96AD9A](Projeto-01.md) [UNI-307F23F962B8](Medidas-01.md)
- [ ] **CAM-thread-threadStarts** · `threadStarts` · número · ver rótulo e regra ·  · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L291) · [PAR-1CCB09410FFD](Projeto-01.md)
- [ ] **CAM-thread-threadPasses** · `threadPasses` · número · ver rótulo e regra ·  · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L291) · [PAR-28747FA5EAD6](Projeto-01.md)
- [ ] **CAM-thread-threadAngle** · `threadAngle` · número · ver rótulo e regra ·  · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L291) · [PAR-6CDC481CB3A2](Projeto-01.md)
- [ ] **CAM-thread-threadTeeth** · `threadTeeth` · número · ver rótulo e regra ·  · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/projects/project.js#L291) · [PAR-EDD02470293A](Projeto-01.md)
- [ ] **CAM-thread-threadPitchMin** · `threadPitchMin` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L25) · [GER-03EC07E89143](Campos-gerados-01.md) [PAR-2D8363121521](Projeto-01.md) [UNI-66DCF52E9045](Medidas-01.md)
- [ ] **CAM-thread-threadPitchMax** · `threadPitchMax` · mm ↔ in · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L25) · [GER-7002A09DEE49](Campos-gerados-01.md) [PAR-4C74F289687A](Projeto-01.md) [UNI-B4C7CB420253](Medidas-01.md)

## tap · Furação → Rosqueamento com macho

- [ ] **CAM-tap** · Verificar macho, capacidade e sincronismo de máquina, sobrecurso, LinuxCNC e recusa em pós que não suporta o ciclo. [tapping-browser.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/tapping-browser.cjs#L1)

- [ ] **CAM-tap-tapKind** · `tapKind` · `select` · inicial na marcação `cut` · ver rótulo e regra · `sem limite literal` · `Tipo de macho` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L80) · [UI-86E8E77952D9](Campos-01.md) · relações [MAP-440760A19AF9](Mapa-campos-01.md)
  - [ ] **CAM-tap-tapKind-UI-01** · `cut` · [OPT-567EDED0E3EC](Opcoes-01.md)
  - [ ] **CAM-tap-tapKind-UI-02** · `form` · [OPT-8EB2769A66CF](Opcoes-01.md)
  - [ ] **CAM-tap-tapKind-ARQ-cut** · `cut` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-tap-tapKind-ARQ-form** · `form` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-tap-threadPitch** · `threadPitch` · mm/volta ↔ in/volta · Registro dimensional sem ID literal associado. Localizar criação, gatilho, limites e padrão efetivo. · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L30) · [GER-5F48AC1FB2EF](Campos-gerados-01.md) [PAR-2BCF19F8B8BC](Projeto-01.md) [UNI-8A1FECC889E9](Medidas-01.md)
- [ ] **CAM-tap-tapLeadLength** · `tapLeadLength` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0.001 step=any` · `Entrada do macho · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L83) · [UI-E123B68F22C7](Campos-01.md) [PAR-30649EF64591](Projeto-01.md) [UNI-CD50CECF32EE](Medidas-01.md) · relações [MAP-7CCDA11E05F2](Mapa-campos-01.md)
- [ ] **CAM-tap-tapRetract** · `tapRetract` · `number` · inicial na marcação `3` · mm ↔ in · `min=0.001 step=any` · `Altura de partida · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L78) · [UI-26E67F990E70](Campos-01.md) [UNI-78944AEA6A94](Medidas-01.md) · relações [MAP-AC82D1C0C701](Mapa-campos-01.md)
- [ ] **CAM-tap-tapPilotDiameter** · `tapPilotDiameter` · `number` · inicial na marcação `∅` · mm ↔ in · `step=any min=0.001` · `Pré-furo · Ø mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L39) · [UI-852C50BBF13E](Campos-01.md) [UNI-399139878FFC](Medidas-01.md) · relações [MAP-7AC02DB7A14A](Mapa-campos-01.md)
- [ ] **CAM-tap-tapPilotDepth** · `tapPilotDepth` · `number` · inicial na marcação `∅` · mm ↔ in · `step=any min=0.001` · `Profundidade útil do pré-furo · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L40) · [UI-0F62F9D73491](Campos-01.md) [UNI-89023C584A80](Medidas-01.md) · relações [MAP-CEF072B7FB9C](Mapa-campos-01.md)
- [ ] **CAM-tap-rpm** · `rpm` · `number` · inicial na marcação `15000` · rpm · `min=1 step=any` · `Rotação · rpm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L87) · [UI-7B6274421541](Campos-01.md) [PAR-4A8C9271E83E](Projeto-01.md) · relações [MAP-744F10362EA7](Mapa-campos-01.md)

## adaptive3d · Desbaste 3D

- [ ] **CAM-adaptive3d** · Variar região, engajamento, camada fina, estratégia e estoque herdado. Trocar área após confirmação e validar seleção e invalidação. [adaptive-3d.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/adaptive/adaptive-3d.test.mjs#L1)

- [ ] **CAM-adaptive3d-adaptiveStrategy** · `adaptiveStrategy` · `select` · inicial na marcação `contour` · ver rótulo e regra · `sem limite literal` · `Estratégia de desbaste` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L36) · [UI-75B1FD1846E4](Campos-01.md) · relações [MAP-32088F6D1E70](Mapa-campos-01.md) [ATR-D89D5F3FC3E0](Atribuicoes-01.md) [ATR-35A49CEF5C11](Atribuicoes-01.md) [ATR-EBC4F99B3E12](Atribuicoes-02.md)
  - [ ] **CAM-adaptive3d-adaptiveStrategy-UI-01** · `contour` · [OPT-4A89CBD59A8C](Opcoes-01.md)
  - [ ] **CAM-adaptive3d-adaptiveStrategy-UI-02** · `engagement` · [OPT-33DFB85B0981](Opcoes-01.md)
  - [ ] **CAM-adaptive3d-adaptiveStrategy-UI-03** · `trochoidal` · [OPT-BBC7267DA8B0](Opcoes-01.md)
  - [ ] **CAM-adaptive3d-adaptiveStrategy-UI-04** · `auto` · [OPT-1DF71067682F](Opcoes-01.md)
- [ ] **CAM-adaptive3d-adaptiveMotion** · `adaptiveMotion` · `select` · inicial na marcação `continuous` · ver rótulo e regra · `sem limite literal` · `Movimento no Mach3` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L36) · [UI-D0317BB2C1E7](Campos-01.md) · relações [MAP-A104DEA61442](Mapa-campos-01.md) [ATR-D04EA71ECCDB](Atribuicoes-01.md) [ATR-B3B798713405](Atribuicoes-02.md)
  - [ ] **CAM-adaptive3d-adaptiveMotion-UI-01** · `continuous` · [OPT-FC1F26886962](Opcoes-01.md)
  - [ ] **CAM-adaptive3d-adaptiveMotion-UI-02** · `hybrid` · [OPT-44B524879EAC](Opcoes-01.md)
  - [ ] **CAM-adaptive3d-adaptiveMotion-UI-03** · `exact` · [OPT-6BB10297F55A](Opcoes-01.md)
- [ ] **CAM-adaptive3d-adaptiveLoad** · `adaptiveLoad` · `number` · inicial na marcação `1.2` · mm ↔ in · `min=0.01 step=any` · `Passo lateral XY · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L36) · [UI-26C24C6CEB02](Campos-01.md) [PAR-307938DA0050](Projeto-01.md) [UNI-B79C17FBAA5A](Medidas-01.md) · relações [MAP-DCB6283424F7](Mapa-campos-01.md)
- [ ] **CAM-adaptive3d-adaptiveFineStep** · `adaptiveFineStep` · `number` · inicial na marcação `0.5` · mm ↔ in · `min=0 step=0.1` · `Subida nas paredes · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L36) · [UI-4AD6CA047475](Campos-01.md) [PAR-84A93AC133BC](Projeto-01.md) [UNI-ED4BAE159AEC](Medidas-01.md) · relações [MAP-E87FA0206497](Mapa-campos-01.md)
- [ ] **CAM-adaptive3d-adaptiveHelixDiameter** · `adaptiveHelixDiameter` · `number` · inicial na marcação `3` · mm ↔ in · `min=0.1 step=0.1` · `Diâmetro da hélice · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L36) · [UI-9C030CD59998](Campos-01.md) [PAR-978A81B599EF](Projeto-01.md) [UNI-F28628BB77E6](Medidas-01.md) · relações [MAP-3533767BE76F](Mapa-campos-01.md)
- [ ] **CAM-adaptive3d-adaptiveRampAngle** · `adaptiveRampAngle` · `number` · inicial na marcação `2` · ver rótulo e regra · `min=0.1 max=10 step=0.1` · `Ângulo da rampa · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L36) · [UI-EDEBBF77FD43](Campos-01.md) [PAR-F057328765BC](Projeto-01.md) · relações [MAP-4A8F36A088D7](Mapa-campos-01.md)
- [ ] **CAM-adaptive3d-restMachining** · `restMachining` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L36) · [UI-87EFBFD9C0A2](Campos-01.md) · relações [MAP-3F2B819BD571](Mapa-campos-01.md) [ATR-E696FCDEED2A](Atribuicoes-01.md) [ATR-42860FD14A92](Atribuicoes-01.md) [ATR-2E6A3EF778A4](Atribuicoes-02.md) [ATR-2E6A3EF778A4-2](Atribuicoes-02.md)

## parallel · Paralelo 3D

- [ ] **CAM-parallel** · Ajustar direção, altura, limite e suavização, testar varredura, camadas e variantes de superfície. Separar receita rotativa. [parallel-angle.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle.test.mjs#L1)

- [ ] **CAM-parallel-parallelAngle** · `parallelAngle` · `number` · inicial na marcação `0` · ver rótulo e regra · `step=any` · `Ângulo dos passes · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-3E009720B270](Campos-01.md) [PAR-40458C10668E](Projeto-01.md) · relações [MAP-899EE36A524D](Mapa-campos-01.md)
- [ ] **CAM-parallel-parallelMultiLayer** · `parallelMultiLayer` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-60CA047DAAE2](Campos-01.md) · relações [MAP-57BE3AA9752B](Mapa-campos-01.md) [ATR-F2D1800AFF0D](Atribuicoes-01.md) [ATR-F2D1800AFF0D-2](Atribuicoes-01.md) [ATR-FF5642173C61](Atribuicoes-02.md) [ATR-A89E59A5A814](Atribuicoes-02.md)
- [ ] **CAM-parallel-smoothPath** · `smoothPath` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-57CDA9DF5BFC](Campos-01.md) · relações [MAP-9202DF783C7B](Mapa-campos-01.md) [ATR-E9A21DAD7967](Atribuicoes-01.md) [ATR-B79B878B1A5F](Atribuicoes-02.md) [ATR-B79B878B1A5F-2](Atribuicoes-02.md)
- [ ] **CAM-parallel-smoothingTolerance** · `smoothingTolerance` · `number` · inicial na marcação `0.01` · mm ↔ in · `min=0 step=any` · `Tolerância da suavização · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-00D454C55F46](Campos-01.md) [PAR-25D7173EA735](Projeto-01.md) [UNI-4A92DAE52EF8](Medidas-01.md) · relações [MAP-C9FE2DE54C10](Mapa-campos-01.md)
- [ ] **CAM-parallel-rotaryFinish** · `rotaryFinish` · Chave derivada ou controle a localizar e conferir · [parallel-angle.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/parallel-angle.test.mjs#L1)

## zContour · Contorno 3D em Z

- [ ] **CAM-zContour** · Dois cantos XY, revisão da região, paredes, cavidades e interferências. Repetir com caneta e toque nas duas orientações. [operation-ui-benchmark-geometry.cjs L225-262](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-ui-benchmark-geometry.cjs#L225-L262)

- [ ] **CAM-zContour-zSlopeMin** · `zSlopeMin` · `number` · inicial na marcação `45` · ver rótulo e regra · `min=1 max=90` · `Inclinação mínima · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-6F3781E29A0A](Campos-01.md) [PAR-BD4F22DD78FC](Projeto-01.md) · relações [MAP-E97F589CD4F1](Mapa-campos-01.md) [ATR-2B2512DF127E](Atribuicoes-01.md) [ATR-F5C0ADD82FFF](Atribuicoes-02.md) [ATR-52204C061E16](Atribuicoes-02.md) [ATR-5F9BBB562B84](Atribuicoes-04.md)
- [ ] **CAM-zContour-zSlopeMax** · `zSlopeMax` · `number` · inicial na marcação `90` · ver rótulo e regra · `min=1 max=90` · `Inclinação máxima · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-EBAD410F06A9](Campos-01.md) [PAR-8B5346A44529](Projeto-01.md) · relações [MAP-84550A49B5A6](Mapa-campos-01.md) [ATR-49B616385535](Atribuicoes-01.md) [ATR-2FE4F7C98D6E](Atribuicoes-02.md) [ATR-19A7B18228CB](Atribuicoes-02.md) [ATR-BD35EFA2F663](Atribuicoes-04.md)
- [ ] **CAM-zContour-zRegion** · `zRegion` · Chave derivada ou controle a localizar e conferir · [operation-ui-benchmark-geometry.cjs L225-262](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/operation-ui-benchmark-geometry.cjs#L225-L262)
- [ ] **CAM-zContour-zPrecleared** · `zPrecleared` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `sem limite literal` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-66C0E27E53A8](Campos-01.md) · relações [MAP-B0DA806FE7D2](Mapa-campos-01.md) [ATR-7B38F873BDE1](Atribuicoes-01.md) [ATR-A235178C5B0B](Atribuicoes-01.md) [ATR-A235178C5B0B-2](Atribuicoes-01.md) [ATR-B03FA5CAEC9A](Atribuicoes-02.md)
- [ ] **CAM-zContour-depth** · `depth` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.1 step=0.1` · `Camada máxima · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-7E14DAEBC168](Campos-01.md) [PAR-CBAAD902B31A](Projeto-01.md) [UNI-D6EEDE80A992](Medidas-01.md) · relações [MAP-C4B9C4C8F47E](Mapa-campos-01.md) [ATR-D60AE736168C](Atribuicoes-01.md) [ATR-4DBFEF6C1F9D](Atribuicoes-02.md) [ATR-3F248B92FD8F](Atribuicoes-02.md) [ATR-220A90FE793B](Atribuicoes-02.md)
- [ ] **CAM-zContour-areaMode** · `areaMode` · `select` · inicial na marcação `stock` · ver rótulo e regra · `sem limite literal` · `Limitar pela área` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-C8E36328E3BE](Campos-01.md) · relações [MAP-E5A472D3C566](Mapa-campos-01.md) [ATR-7608F8B6084B](Atribuicoes-01.md) [ATR-1028D6A2F99A](Atribuicoes-01.md) [ATR-1028D6A2F99A-2](Atribuicoes-01.md) [ATR-7608F8B6084B-2](Atribuicoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-01** · `model-lines` · [OPT-C133A4923526](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-02** · `stock` · [OPT-C9555E9DBE9D](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-03** · `silhouette` · [OPT-124EF37FD2D5](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-04** · `faces` · [OPT-3B2C546FB994](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-05** · `cavity` · [OPT-06E0E2E310FD](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-06** · `cad-profile` · [OPT-11F008C5C7C2](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-07** · `dxf-profile` · [OPT-01515E88F216](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-UI-08** · `cad-pocket` · [OPT-3605B48A97FF](Opcoes-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-stock** · `stock` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-silhouette** · `silhouette` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-faces** · `faces` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-cavity** · `cavity` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-cad-profile** · `cad-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-dxf-profile** · `dxf-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-cad-pocket** · `cad-pocket` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-zContour-areaMode-ARQ-model-lines** · `model-lines` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-zContour-meshTolerance** · `meshTolerance` · `number` · inicial na marcação `0.1` · mm ↔ in · `min=0.005 max=5 step=any` · `Tolerância do percurso · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-220C645C7723](Campos-01.md) [PAR-1CE508DE2321](Projeto-01.md) [UNI-5957E5C70F82](Medidas-01.md) · relações [MAP-EC0D1657341C](Mapa-campos-01.md) [ATR-DEDB541C3A24](Atribuicoes-01.md) [ATR-DEDB541C3A24-2](Atribuicoes-01.md) [ATR-676E662CC94B](Atribuicoes-02.md) [ATR-C60E4AB031E4](Atribuicoes-02.md)

## scallop · Crista constante

- [ ] **CAM-scallop** · Variar altura, refinamento, inclinação, múltiplas regiões e trajetórias restando. Preservar avisos experimentais. [scallop.test.mjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/auto/3d/scallop.test.mjs#L1)

- [ ] **CAM-scallop-scallopHeight** · `scallopHeight` · `number` · inicial na marcação `0.05` · mm ↔ in · `min=0.003 max=1 step=0.001` · `Altura de crista-alvo · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L14) · [UI-BE422E6E13B1](Campos-01.md) [PAR-3CED7803ED0B](Projeto-01.md) [UNI-EFB7F68025CE](Medidas-01.md) · relações [MAP-314BA2694809](Mapa-campos-01.md) [ATR-73397A79420D](Atribuicoes-02.md) [ATR-813EB842656E](Atribuicoes-02.md)
- [ ] **CAM-scallop-scallopRefine** · `scallopRefine` · `checkbox` · inicial na marcação `desmarcado` · ver rótulo e regra · `aria-describedby=scallop-refine-hint` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L15) · [UI-93E73576F3CD](Campos-01.md) · relações [MAP-1B54C9A10DDA](Mapa-campos-01.md) [ATR-D3F8B543CEFE](Atribuicoes-02.md) [ATR-995CD78FE4AB](Atribuicoes-02.md)
- [ ] **CAM-scallop-zSlopeMin** · `zSlopeMin` · `number` · inicial na marcação `45` · ver rótulo e regra · `min=1 max=90` · `Inclinação mínima · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-6F3781E29A0A](Campos-01.md) [PAR-BD4F22DD78FC](Projeto-01.md) · relações [MAP-E97F589CD4F1](Mapa-campos-01.md) [ATR-2B2512DF127E](Atribuicoes-01.md) [ATR-F5C0ADD82FFF](Atribuicoes-02.md) [ATR-52204C061E16](Atribuicoes-02.md) [ATR-5F9BBB562B84](Atribuicoes-04.md)
- [ ] **CAM-scallop-zSlopeMax** · `zSlopeMax` · `number` · inicial na marcação `90` · ver rótulo e regra · `min=1 max=90` · `Inclinação máxima · °` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-EBAD410F06A9](Campos-01.md) [PAR-8B5346A44529](Projeto-01.md) · relações [MAP-84550A49B5A6](Mapa-campos-01.md) [ATR-49B616385535](Atribuicoes-01.md) [ATR-2FE4F7C98D6E](Atribuicoes-02.md) [ATR-19A7B18228CB](Atribuicoes-02.md) [ATR-BD35EFA2F663](Atribuicoes-04.md)
- [ ] **CAM-scallop-areaMode** · `areaMode` · `select` · inicial na marcação `stock` · ver rótulo e regra · `sem limite literal` · `Limitar pela área` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L62) · [UI-C8E36328E3BE](Campos-01.md) · relações [MAP-E5A472D3C566](Mapa-campos-01.md) [ATR-7608F8B6084B](Atribuicoes-01.md) [ATR-1028D6A2F99A](Atribuicoes-01.md) [ATR-1028D6A2F99A-2](Atribuicoes-01.md) [ATR-7608F8B6084B-2](Atribuicoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-01** · `model-lines` · [OPT-C133A4923526](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-02** · `stock` · [OPT-C9555E9DBE9D](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-03** · `silhouette` · [OPT-124EF37FD2D5](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-04** · `faces` · [OPT-3B2C546FB994](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-05** · `cavity` · [OPT-06E0E2E310FD](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-06** · `cad-profile` · [OPT-11F008C5C7C2](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-07** · `dxf-profile` · [OPT-01515E88F216](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-UI-08** · `cad-pocket` · [OPT-3605B48A97FF](Opcoes-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-stock** · `stock` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-silhouette** · `silhouette` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-faces** · `faces` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-cavity** · `cavity` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-cad-profile** · `cad-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-dxf-profile** · `dxf-profile` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-cad-pocket** · `cad-pocket` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-scallop-areaMode-ARQ-model-lines** · `model-lines` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-scallop-meshTolerance** · `meshTolerance` · `number` · inicial na marcação `0.1` · mm ↔ in · `min=0.005 max=5 step=any` · `Tolerância do percurso · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-220C645C7723](Campos-01.md) [PAR-1CE508DE2321](Projeto-01.md) [UNI-5957E5C70F82](Medidas-01.md) · relações [MAP-EC0D1657341C](Mapa-campos-01.md) [ATR-DEDB541C3A24](Atribuicoes-01.md) [ATR-DEDB541C3A24-2](Atribuicoes-01.md) [ATR-676E662CC94B](Atribuicoes-02.md) [ATR-C60E4AB031E4](Atribuicoes-02.md)

## rough · Projeto legado e canal que o suporte

- [ ] **CAM-rough** · Reabrir dados legados e conferir aceitações por canal. Não exibir novo botão em XYZ. Ver bloqueio de criação direta no editor. [app.js L1169-1176](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/app/app.js#L1169-L1176)

- [ ] **CAM-rough-direction** · `direction` · `select` · inicial na marcação `x` · ver rótulo e regra · `sem limite literal` · `Direção` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-25EFC8A00DCA](Campos-01.md) · relações [MAP-42003E586C50](Mapa-campos-01.md) [ATR-8C0E252EEE23](Atribuicoes-03.md)
  - [ ] **CAM-rough-direction-UI-01** · `x` · [OPT-09A11CFAD816](Opcoes-01.md)
  - [ ] **CAM-rough-direction-UI-02** · `y` · [OPT-132B280BE955](Opcoes-01.md)
  - [ ] **CAM-rough-direction-ARQ-x** · `x` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
  - [ ] **CAM-rough-direction-ARQ-y** · `y` · Confirmar leitura e escrita e combinações recusadas. [Esquema](Projeto-01.md)
- [ ] **CAM-rough-step** · `step` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.01 step=any` · `Passo lateral · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-F71B0D6C256F](Campos-01.md) [PAR-BB5E0BE1BD23](Projeto-01.md) [UNI-1EFABC2DE064](Medidas-01.md) · relações [MAP-4FDFB3E27E9F](Mapa-campos-01.md) [ATR-24E242D6CCA7](Atribuicoes-01.md) [ATR-769767D08859](Atribuicoes-01.md) [ATR-C4D3619F6E8C](Atribuicoes-01.md) [ATR-52CC7559565C](Atribuicoes-01.md)
- [ ] **CAM-rough-depth** · `depth` · `number` · inicial na marcação `1` · mm ↔ in · `min=0.1 step=0.1` · `Camada máxima · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-7E14DAEBC168](Campos-01.md) [PAR-CBAAD902B31A](Projeto-01.md) [UNI-D6EEDE80A992](Medidas-01.md) · relações [MAP-C4B9C4C8F47E](Mapa-campos-01.md) [ATR-D60AE736168C](Atribuicoes-01.md) [ATR-4DBFEF6C1F9D](Atribuicoes-02.md) [ATR-3F248B92FD8F](Atribuicoes-02.md) [ATR-220A90FE793B](Atribuicoes-02.md)
- [ ] **CAM-rough-resolution** · `resolution` · `number` · inicial na marcação `0.5` · mm ↔ in · `min=0.05 step=any` · `Resolução · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/index.html#L17) · [UI-C0528A65330F](Campos-01.md) [PAR-6935979D4F2B](Projeto-01.md) [UNI-28DD232CBB4B](Medidas-01.md) · relações [MAP-FC5A2EADCEE0](Mapa-campos-01.md)

## photo · Imagem → estúdio de fotografia

- [ ] **CAM-photo** · Processar imagem, máscara, contraste, profundidade, dimensões, reedição e saída. Exercitar imagem com transparência. [photo-studio-portable.cjs](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/tests/browser/photo-studio-portable.cjs#L1)

- [ ] **CAM-photo-photo-spacing** · `photo-spacing` · `number` · inicial na marcação `∅` · mm ↔ in · `min=.01 max=2000 step=any required` · `Espaçamento · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-studio.js#L12) · [UI-65D514CEFE35](Campos-01.md) [UNI-DA1740B648EA](Medidas-01.md) · relações [MAP-A403B115801A](Mapa-campos-01.md)
- [ ] **CAM-photo-photo-depth** · `photo-depth` · `number` · inicial na marcação `∅` · mm ↔ in · `min=.001 max=2000 step=any required` · `Profundidade máxima · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-studio.js#L13) · [UI-F226E7C88A67](Campos-01.md) [UNI-3088B814A0CF](Medidas-01.md) · relações [MAP-70C5A2F6EEFE](Mapa-campos-01.md)
- [ ] **CAM-photo-photo-reserve** · `photo-reserve` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0 max=2000 step=any required` · `Reserva entre sulcos · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-studio.js#L21) · [UI-A56FD7043599](Campos-01.md) [UNI-73F096981867](Medidas-01.md) · relações [MAP-1859425AFE4A](Mapa-campos-01.md)
- [ ] **CAM-photo-photo-min-depth** · `photo-min-depth` · `number` · inicial na marcação `∅` · mm ↔ in · `min=.001 max=2000 step=any required` · `Corte mínimo · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-studio.js#L22) · [UI-614A9F380825](Campos-01.md) [UNI-D321CC006AEE](Medidas-01.md) · relações [MAP-C4FCDAACBC45](Mapa-campos-01.md)
- [ ] **CAM-photo-photo-stock** · `photo-stock` · `number` · inicial na marcação `∅` · mm ↔ in · `min=.001 max=2000 step=any required` · `Espessura do bloco · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-studio.js#L23) · [UI-7731D4D92426](Campos-01.md) [UNI-F962AEA510D4](Medidas-01.md) · relações [MAP-4134C5013DB4](Mapa-campos-01.md)
- [ ] **CAM-photo-photo-z-error** · `photo-z-error` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0 max=2000 step=any required` · `Erro em Z · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-studio.js#L29) · [UI-A053D8AC3748](Campos-01.md) [UNI-3E2CC37A6B77](Medidas-01.md) · relações [MAP-92718C1F55E1](Mapa-campos-01.md)
- [ ] **CAM-photo-photo-tip-error** · `photo-tip-error` · `number` · inicial na marcação `∅` · mm ↔ in · `min=0 max=2000 step=any required` · `Acréscimo na ponta · mm` · [origem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/images/photo-studio.js#L30) · [UI-6FF2A681E550](Campos-01.md) [UNI-F09ACA6C91CF](Medidas-01.md) · relações [MAP-DBC34DD35395](Mapa-campos-01.md)

## Fichas individuais de saída

Validar matriz operação × pós × unidade × batelada ou arquivo individual × host. Em combinações não autorizadas pela referência, a resposta esperada é a mesma recusa. Os dados do programa incluem o último bloco, controles modais, plano, arcos, retrações, origem, ferramenta, refrigeração, rotações, movimentos de ligação e encerramento. Preservar a seleção, os nomes e os bytes.

### mach3

- [ ] **NC-mach3** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-mach3-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach3-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### grbl

- [ ] **NC-grbl** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-grbl-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-grbl-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### linuxcnc

- [ ] **NC-linuxcnc** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-linuxcnc-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-linuxcnc-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### mach4

- [ ] **NC-mach4** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-mach4-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-mach4-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### fluidnc

- [ ] **NC-fluidnc** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-fluidnc-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-fluidnc-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### ddcs31

- [ ] **NC-ddcs31** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-ddcs31-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs31-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### ddcs41

- [ ] **NC-ddcs41** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-ddcs41-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcs41-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### ddcsexpert

- [ ] **NC-ddcsexpert** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-ddcsexpert-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ddcsexpert-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### estlcam

- [ ] **NC-estlcam** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-estlcam-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-estlcam-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### masso

- [ ] **NC-masso** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/post-processors.js#L13-L23)

- [ ] **NC-masso-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-masso-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### ofpost

- [ ] **NC-ofpost** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/custom-editor.js)

- [ ] **NC-ofpost-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-ofpost-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.

### CPS

- [ ] **NC-CPS** · F6 · P0 · [Configuração e recusas](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/postprocessors/cps-editor.js)

- [ ] **NC-CPS-chamfer** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-scallop** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-zContour** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-vcarve** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-photo** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-trace** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-parallel** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-rough** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-face** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-contours2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-profile2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-adaptive3d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-adaptive2d** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-drill** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-bore** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-thread** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-screwSeat** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
- [ ] **NC-CPS-tap** · F6 · P0 · Confirmar aplicabilidade, prévia, recusa ou bytes e semântica do programa na edição de referência e na candidata.
