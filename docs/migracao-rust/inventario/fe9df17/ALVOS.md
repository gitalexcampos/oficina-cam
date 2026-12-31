# Decisão de arquitetura · uma interface compartilhada

[Atualização na #131](https://github.com/gitalexcampos/oficina-cam/issues/131#issuecomment-8241158377) · [Execução](EXECUCAO.md) · [Controle visual da main](CAPTURAS-F0.md) · [Backlog](BACKLOG.md)

A interface de destino é uma implementação Rust/egui compilada para desktop e para WebAssembly. Compartilhar componentes, ativos, hierarquia visual, layouts clássico e tablet, dimensões, estados, comandos, verificações e núcleo de cálculo. A adaptação de wgpu precisa ser comprovada por navegador e GPU. O HTML e o JavaScript ficam limitados à inicialização e serviços específicos do navegador. Manter o cliente atual durante toda a transição. Não inverter o padrão de distribuição enquanto faltar uma função exigida, um aparelho aplicável, aprovação de diferença ou prova de retorno.

## Matriz obrigatória por variante

Para cada ID e subopção da [matriz](MATRIZ.md), conservar o ID pai e adicionar o sufixo de alvo e de modo. Exemplo `UI-609C20AA0ED1.web.tablet.portrait.pt.mm`. Confirmar a aplicabilidade pelo mesmo SHA em cada edição. A web tem de reproduzir inclusive as limitações que já existem. Falta de backend ou permissão no novo host não autoriza marcar o item como inaplicável. Uma restrição nova é regressão até decisão específica.

| Alvo | Serviço que precisa de prova | Prova que ainda falta |
|---|---|---|
| Desktop Rust | Janela, eventos, fontes do SO, diálogos, acessibilidade, GPU, persistência, permissões e serviços desktop | Comparar com Tauri em Windows, macOS e Linux, com WebView2, WKWebView e WebKitGTK |
| Web em navegador | Inicialização, canvas, adaptador wgpu, acessibilidade, IME, downloads, upload, workers e cancelamento | Repetir no navegador e GPU reais, com e sem as APIs opcionais, documentar indisponibilidade |
| PWA Android e iPad | Manifesto, instalação, service worker, integridade dos recursos, persistência por origem, recuperação e reinício | Testar instalação e reabertura offline, restrições de memória, suspensão, toque e caneta físicos, teclado virtual e rotação |
| Portátil | Abertura sem servidor e sem rede, ativos locais e permissões de origem de arquivo | Qualificar separadamente o mecanismo de carga da versão compartilhada e a reversão por edição |

Registrar por combinação os estados referência capturada, contrato testado, compilado, executado, interação validada, comparação visual, retorno, revisão e bloqueio. Manter a origem dos dados, a evidência, o conjunto de IDs e a data. Cada etapa pode falhar separadamente. O cálculo em WebAssembly isolado não demonstra acesso ao DOM, persistência, PWA ou renderização. Page headless e toque emulado não substituem aparelho físico. Não redistribuir fontes do sistema sem licença.

## Dependências de execução que atualizam o histórico

| Fase | Entrega mínima e condição para continuar |
|---|---|
| F0 | Selecionar uma referência por edição real. Comparar os dois layouts e suas transições com o app em execução, nunca com o manual. Congelar fonte, região, resolução, DPR, zoom, input, idioma, estado, peça, câmera, tema, backend e permissões. Abrir os IDs novos observados. |
| F1 | Um estado de domínio e comandos com revisão, seleção e permissões. Compilar a mesma lógica para Windows e wasm32. Recusar divergência do contrato e manter os limites próprios de cada edição. |
| F2 | Controlar mesma peça, detalhe, estado e carga. Separar tempo de interface, tempo de cálculo, percentis de quadro e memória de cada host. Nunca combinar dados das #122 e #123. Sem otimização no porte. |
| F3 | Réplica por fluxo em egui. Mesmos componentes, dois alvos e ambos os layouts. Primeiro diâmetro → cálculo → cena → salvar cópia → reabrir e recalcular. Não certificar uma bancada de componente como aplicativo. Sem botões fictícios. |
| F4 | Separar acesso a arquivos, cache, armazenamento e recuperação do contrato .ofcam. Recusar perda de dados, gravação incompatível, mudança silenciosa de unidade ou sobrescrita. Exercitar interrupção e voltar à cópia compatível. |
| F5–F6 | Uma família de cada vez, cada operação isolada. Confirmar identidades, formas, movimentos, simulação, pós, recusas e NC determinístico nos dois alvos. Manter bloqueios de origem. |
| F7 | Mesma cena e seleção em wgpu. Qualificar limites por hardware e browser, recriação após perda da superfície, foco, toque, caneta e acessibilidade. Sem alteração de detalhe visível. |
| F8–F9 | Isolar perfis, abertura somente leitura em domínios incompletos e nenhum fluxo final sem equivalência integral. Só simular após recálculo e F6 da sequência toda. A interface antiga é referência e retorno enquanto houver lacuna. |
| F10 | Respeitar disponibilidade de plugins, permissões, integrações, pós, MCP e canais locais por edição. Preservar catálogo inativo. Sem ampliar acesso do navegador nem criar integração com OficinaCAD. |
| F11–F12 | Encerrar matriz por edição com todas as provas físicas e revisão. Validar interrupção de atualização e cache, iniciar offline, recuperar dados e retornar. Decisões separadas sobre distribuição e retirada de clientes. |

**Regra de comparação.** Cada componente migrado exige uma captura nova do executável ou navegador, sem colar pixels do controle na candidata. Comparar estado e região correspondentes no mesmo tamanho e escala, além de caixas, ícones, estilo, campos, leituras acessíveis, foco, atalhos, gestos e retorno. Diferenças não aprovadas bloqueiam o item. Um recorte legítimo deve ser identificado como tal. Não fabricar o restante da tela.

## F1 · Primeira execução nos dois alvos

A biblioteca isolada `native/` contém decisões de `src/ui/tablet.js:6–10`, `tablet-shortcuts.js:5–19` e `operation-state.js:7–17`. O último só exibe o estado. A autorização e a seleção das entradas continuam externas e variam entre `app.js:1087–1088` e `plugin-setup-report.js:53–55`. Ao integrar o teclado, separar altura da janela e altura visível após o teclado em `tablet.js:306–324`.

`node tests/parity/native.mjs --captures --web` passou nos dois alvos com Rust 1.101.0 x86_64-pc-windows-msvc e wasm32-unknown-unknown no Edge 159.0.4402.78. Por alvo foram 1.002 comparações de layout, 12 de leitura de atalhos, 720 de movimentação e 2.048 de estados e chamadas à aprovação. Há 3.782 comparações e 3.474 entradas distintas. Conferidos 15 tamanhos por tipo de ponteiro e a presença de todos os arquivos esperados. Os adaptadores em examples são exclusivos de teste. Nenhuma autorização de máquina, instalação no cliente ou alteração do pacote atual.

- [x] Decisões puras nos dois alvos e confronto com classes de layout capturadas.
- [ ] Persistência de atalhos, transições, teclado e composição em ambos os alvos.
- [ ] egui, wgpu, renderização final, árvore acessível, gesto, equivalência da interação e fluxo de F3 completo.
- [ ] Validação física e fechamento de F0, F1 e demais fases. Voltar ao cliente de referência diante de falha, sem modificar seus dados.

## F3 web · prova obrigatória já no primeiro fluxo com cena e trajetórias

A pinagem inicial em native/ui/Cargo.lock identifica egui/egui-wgpu 0.38.1 e wgpu/wgpu-types 30.0.2. O primeiro ensaio usa egui_kittest com wgpu somente no alvo nativo de teste. Compilar a biblioteca egui para wasm32 não demonstra a ligação do renderizador web. Auditar as features do binário wasm32 efetivo com cargo tree -e features. No manifesto wgpu, webgpu e webgl são features distintas. Registrar HTTPS ou localhost, navegador, GPU, driver, backend solicitado e selecionado, limites do adaptador e do dispositivo, falha concreta, imagem e motivo de retorno. No setup padrão de egui-wgpu verificar em particular o pedido de dimensão 2D 8192. A detecção de navigator.gpu ou de um adaptador não prova que o dispositivo e o passe de desenho funcionaram.

| ID | Execução dirigida e evidência | Critério de bloqueio |
|---|---|---|
| WEB-G01 | Mesma peça de exemplo e mesma peça rotativa, câmera, tamanho do buffer, DPR, detalhe, seleção, unidades, vista, iluminação, profundidade, contornos, trajetórias, sobreposições e estado de simulação com WebGPU disponível. Capturar cena e métricas em movimento e repouso, intervalos e memória separadamente da CPU de desenho. | Quadro vazio, oclusão, seleção, densidade ou caminho divergente. A abertura da UI não basta. |
| WEB-G02 | Repetir sem API, adaptador nulo ou recusado, falha em requestDevice, limite insuficiente, perda e restauração do dispositivo com edição em curso. Exercitar de fato GL2 quando suportado e registrar o backend escolhido. | Depender da descoberta de GPU sem testar dispositivo ou derrubar a sessão. |
| WEB-G03 | Forçar WebGL2 sem compute, storage buffers ou storage textures. Testar vertex/fragment com buffers de vértices e índices, instâncias, uniforms e texturas amostradas. Verificar capacidade de profundidade, stencil e MSAA do alvo efetivo. | A via rápida da referência exige stencil e pelo menos duas amostras. O passe web padrão de egui com uma amostra e sem stencil não a demonstra. Qualificar passe próprio e composição, ou o retorno equivalente da origem. |
| WEB-G04 | Sem WebGPU e sem GL2, testar a disponibilidade real de GL1 e os retornos que a main já oferece. Incluir textura 3D R8 com células 0/1, texelFetch, interpolação só na iluminação, escrita de profundidade, atualização parcial e estouro de dimensão. | wgpu WebGL2 não é WebGL1. Não reduzir a malha nem o volume para caber. Perda de caminho hoje disponível mantém a PWA atual e bloqueia a promoção. |
| WEB-G05 | Android e iPad físicos em PWA instalada, clássico e tablet, retrato, paisagem, suspensão, restauração, foco, teclado virtual, seleção e gestos. Repetir G01–G04 conforme hardware registrando por que uma combinação é impossível. | Emulação e lógica em Node não validam o aparelho. |
| WEB-O01 | Perfil isolado com projeto de exemplo e rascunho. Na primeira instalação interromper de fato a resposta do .wasm no meio, conferir bytes parciais e ausência de falso sucesso. Repetir durante atualização de A íntegra para B. Encerrar, retirar rede e reiniciar sem cache de processo. | Não ativar conjunto parcial ou misturar HTML, JS, shaders e WASM de versões distintas. A deve reabrir coerente mantendo dados. Na instalação limpa sem versão completa não prometer abertura offline. |
| WEB-O02 | Restaurar rede, completar B, conferir hashes, controle pelo service worker, duas abas, atualização interrompida após download e antes da ativação, recuperação, reinício sem rede e reversão para A. | Divergência de projeto, rascunho, permissões, cache ativo ou versão impede entrega. |
| WEB-O03 | Em origem de teste persistente, preparar A e atualizar a B no mesmo esquema, host, porta e perfil. Registrar escopo, bancos, chaves, migração e retorno sem conteúdo pessoal. | Outra origem só demonstra prévia. A prova em produção exige autorização e plano separado, sem tocar nos perfis reais neste ensaio. |

Fontes da main congelada em src/app/app.js L2510–2512, 2669–2681 e 2730–2751, src/ui/model-renderer.js L80–84, src/ui/path-renderer.js L231–236 e 352–361, src/ui/viewport-layers.js L128–146, src/simulation/stock-renderer.js L185–331, src/cam/rotary/rotary-renderer.js L89–189 e 229–325. Conferir também montagem, relevo e máquina que admitem GL1. O perfil downlevel_webgl2_defaults de wgpu-types L579–665 define dimensão 3D 256 e zero para computação e armazenamento por shader. São limites requisitados, não uma medição dos dispositivos. Ver egui-wgpu/src/setup.rs L103–131 e 240–276, wgpu/src/util/init.rs L79–126 e eframe/src/web/web_painter_wgpu.rs L65–97 das versões fixadas. Todos os itens WEB acima seguem pendentes até ensaio real.

### Provas parciais posteriores

[WEB-G01–03](CENA-RUST.md) já têm leitura de pixels e conferência de backend para duas camadas XYZ. [WEB-O01](OFFLINE-WASM.md) tem corte real do download em origem local. Nenhuma dessas linhas está encerrada.

[WEB-O01 e WEB-O02](TRANSICAO-WASM.md) ganharam evidência de atualização A a B com binários diferentes. A repetição da bancada de GPU [a partir dos pedidos do Worker](PREVIA-RUST.md) preservou a geometria. Permanecem abertos a imagem, o uso completo da PWA, a recuperação de dados e a qualificação por aparelho.
