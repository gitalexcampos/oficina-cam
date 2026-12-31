# #131 · Evidência nativa e web por componente

[Execução](EXECUCAO.md) · [Alvos e condições de liberação](ALVOS.md) · [F0 do editor](VALIDADE-F0.md) · [Main congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

Trabalho isolado. A produção permanece inalterada. A primeira fatia vai da edição do diâmetro ao recálculo de uma cópia. A aprovação de um intermediário não autoriza usinagem, simulação, exportação, persistência ou substituição do aplicativo. IDs estáveis [UI-609C20AA0ED1, MAP-7E2328E60391, CAM-COMUM-diameter](VALIDADE-F0.md).

## Decisões e operações comparadas ao JS congelado

F1 parcial no commit local 18cda91. Reproduzir na raiz da worktree com os dois alvos Rust 1.101.0, Node 24.21 e o ambiente isolado de [capturas](CAPTURAS-F0.md). A compilação da biblioteca pura não contém testes unitários internos neste marco. Os comparadores abaixo executam as verificações.

| Módulo | Comando | Casos por alvo e critério | Limite |
|---|---|---|---|
| layout, operation | `node tests/parity/native.mjs --captures --web` | 3.782 comparações, 3.474 entradas distintas. Estado, ordem, bloqueios e chamadas de aprovação equivalentes | Windows e Wasm no Edge. Não exercita diálogos nativos. |
| length | `node tests/parity/length.mjs --wasm --captures` | 10.550, mesmo texto e número, inválido por NaN | Windows e Wasm no Node. Ainda requer editor. |
| gestures | `node tests/parity/gestures.mjs` | 18.636, incluindo 13.356 de limiar de toque, 960 de arrasto e 4.320 de âncora | Windows e Wasm no Node. Sem caneta, sensor ou gesto físico. |
| cutting | `node tests/parity/cutting.mjs --captures` | 3.838, incluindo 30 estados principais e 96 da validade. Seis campos canônicos e retorno iguais | Windows e Wasm no Node. Em 6,5 mm, 15.000 rpm e dois cortes, Vc 306.305283725, avanço 1800 e 0,06 por dente. |
| face | `node tests/parity/face.mjs --wasm --captures` | 80, com seis referências, 14 recusas, 1.138 seções e 6.036 pontos ordenados. Sem divergências nos valores XYZ, níveis, metadados e erros confrontados | Windows e Wasm no Node. Fresa de topo reto, bloco inteiro e três eixos, após resolução dos parâmetros. Sem comando, contexto de máquina ou NC. |

## Primeira comparação real do editor

![Recortes de referência e Rust](evidencia/Oficina-CAM-131-diametro-egui.png)

- Origem em execução no Edge 159.0.4402.78, perfil limpo offline. F0 ref-{classic,landscape,portrait}/05-tab-3.png. O modelo é a superfície de exemplo, idioma pt-BR, escala e DPR 1, Segoe UI de Windows lida localmente. Sem imagens do manual. No teste Rust o retângulo pai foi fornecido pelo ensaio de acordo com a grade medida. A organização da tela ao redor dele continua pendente.
- Candidato local com egui 0.38.1, egui_kittest, wgpu 30.0.2, renderização nativa fora da tela e eventos injetados. Clique em diâmetro 4, Ctrl+A, 6,5, Tab e foco em Número de cortes com 2 selecionado. Desativado apenas o cursor sintético de mouse do coletor, como na captura web. Os dois editores são reais. Nenhuma tela completa ou outra ação foi simulada.
- Reproduzir com OFICINA_UI_EVIDENCE apontando para artifacts/131, `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --test tool -- --nocapture` e `tests/parity/comparison.ps1` em PowerShell. A folha usa DrawImageUnscaled. SHA-256 642065afcae9cbd07ea31cb2a562e5f0c1362cde3ab77b2eec30adef1cf49ee2.
- Conferir separadamente cada retângulo do controle com diferença máxima geométrica de 0,5 pixel lógico em cada extremidade, pelo arredondamento CSS à grade física em DPR 1. Isso não aprova diferença visual. A contagem de pixels com diferença acima de 16 em algum canal RGB é apenas diagnóstico. Não descartar pixels nem tolerar área deslocada. Aceite visual segue aberto até reproduzir ou obter aprovação expressa de exceção documentada.

| Referência | Recorte x,y e tamanho | Pixels diferentes | Acima de 16 | Resultado |
|---|---|---:|---:|---|
| Clássico 1440 × 900 | 1090,346 · 341 × 70 | 1467 / 23870 | 958 | edição, Tab e caixas passaram |
| Tablet paisagem 1024 × 768 | 715,307 · 303 × 78 | 1541 / 23634 | 988 | edição, Tab e caixas passaram |
| Tablet retrato 768 × 1024 | 459,307 · 303 × 78 | 1541 / 23634 | 988 | edição, Tab e caixas passaram |

Diferenças abertas na tipografia e rasterização, realce, cursor de texto, setas e contornos. Não fechar os estados de hover, foco por teclado, hit targets, texto selecionado, tradução ou acessibilidade pelo resultado de duas caixas. O viewport tablet foi emulado, sem aparelho físico. O WASM compilou a biblioteca. Isso não prova renderização no browser.

## Critério para conectar ao comando

O contrato precisa cobrir snapshot do editor e autorização atuais, resolução de operação e contexto, cancelamento e rejeição de resposta obsoleta. Testar máquina, porta-ferramenta, origem, margens, limites, fixadores, alcance, ligações, retrações e colisões antes de aceitar os caminhos, inclusive os bloqueios atuais. Zero caminhos não habilita prévia. Preservar o salvamento pendente válido e o recálculo obrigatório depois de reabrir. Exigir equivalência da sequência, da seleção e do NC antes de disponibilizar saída. Se houver divergência, isolar o módulo da experimental e repetir a evidência contra a referência sem mudar o produto original.

## Integração ao editor e primeira renderização em Wasm

![Comparação no navegador](evidencia/Oficina-CAM-131-editor-WASM.png)

- A linha compartilhada usa DiameterState para o valor canônico em mm, representação pt-BR e validade. O comparador `node tests/parity/diameter-state.mjs` conferiu 21 contextos, 96 estados e 69 eventos de entrada, além de cinco testes unitários. A sincronização de avanço, dentes e Vc usa o módulo cutting. No ensaio nativo também foram verificados substituir o número de cortes selecionado, avanço 2700 com três cortes, seta para baixo, Shift+Tab, 1/0, 1/4 in, setas, zero e 6.5. Estados incompletos de digitação e validação dos demais campos continuam abertos.
- Rodar `cargo build --locked --manifest-path native/ui/Cargo.toml --example tool_web --target wasm32-unknown-unknown`, depois `wasm-bindgen --target web --out-dir artifacts/131/web-editor --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/tool_web.wasm`. Usar wasm-bindgen 0.2.131. Conferir `cargo tree --locked --manifest-path native/ui/Cargo.toml --target wasm32-unknown-unknown -e features -i wgpu`. Confirmadas webgpu e webgl em wgpu 30.0.2. Trata-se de dependências de bancada, com a mesma ToolRow. Não se trata do pacote da PWA.
- `node tests/parity/web-editor.cjs` intercepta apenas os recursos locais do ensaio, com canvas e fonte do Windows em memória, navegador descartável sem origem de produção. No Edge 159.0.4402.78 a entrada foi clique ou toque emulado, Ctrl+A, digitação de 6,5, Tab, Shift+Tab, Ctrl+A, digitação de 1/4 in e Tab. Conferidos foco, valor, aviso de passo e parâmetros sincronizados. Cadastro de eventos, IME, acessibilidade, corte visual e hit targets exigem provas adicionais. A captura web dos tablets não apresenta as setas de hover do primeiro campo vistas no portátil. Não suprimir a diferença. A folha mostra a primeira rodada automática com WebGPU, guardada antes de acrescentar o retorno em GL.
- 9/12 na primeira rodada. API ausente e adaptador nulo caíram em GL, mas a recusa induzida em requestDevice falhou nos três tamanhos. initial-report.json registra esse artefato Wasm, SHA-256 f29e444c636564da6b5ac12033f4f2c1b7714e4c2a06166bc3045885583a9225. A bancada agora encerra a tentativa de inicialização, troca o canvas já vinculado e inicia o mesmo componente uma vez com backend GL. A decisão ainda não cobre perda de dispositivo com estado em uso.
- 12/12 na segunda rodada, report.json e 12 hashes de PNG conferidos. Binário Wasm de depuração com 49.002.241 bytes, SHA-256 923decea03b5eb96fe72d426432afd66f412c79e63e5842ee736fc5a62c66101. Não usar este tamanho como medida de distribuição. Os limites pedidos ao dispositivo foram dimensão 3D 2048 em BrowserWebGpu e 256 em Gl. No segundo caso foram zero o tamanho X de grupo de compute e os buffers de armazenamento por estágio. Valores de hardware dependem da máquina.

| Cenário | Backend observado | Clássico | Paisagem | Retrato |
|---|---|---|---|---|
| Automático no Edge | BrowserWebGpu | passou | passou | passou |
| API ausente induzida | Gl | passou | passou | passou |
| Adaptador nulo induzido | Gl | passou | passou | passou |
| requestDevice recusado com nova inicialização | Gl | passou | passou | passou |

**Escopo do aceite parcial**. A lógica e a renderização do editor foram exercitadas. Faltam o comando da [referência](COMANDO-F0.md), cena 3D, trajetórias, perda de contexto, fallback sem GL2, instalação, interrupção real de atualização do WASM, arranque offline e qualificação por aparelho e origem. Os critérios WEB-G01 a WEB-O03 de [ALVOS](ALVOS.md) continuam abertos. Não mudar o canal de produção. As cifras acima não cobrem desempenho ou autorização de usinagem.
