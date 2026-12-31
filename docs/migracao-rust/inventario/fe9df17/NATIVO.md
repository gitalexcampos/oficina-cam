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
