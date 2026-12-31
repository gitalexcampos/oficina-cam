# #131 · Dimensões no visor XYZ · F0

[Referência fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). Fatia única de Faceamento, sem programação ou cálculo. Portátil de referência SHA-256 39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49, Edge 159.0.4402.78, pt-BR, zoom e DPR 1. [Roteiro](../../../../tests/parity/size-xyz.cjs) em contextos novos, rede bloqueada. Executar `node tests/parity/size-xyz.cjs` com o mesmo ambiente de [RETORNO-DIAMETRO](RETORNO-DIAMETRO.md), em área inédita. A opção `--probe` não grava evidências.

## Capturas e aceite local

Arquivo local `artifacts/131/size-xyz/reference/report.json`, SHA-256 02da46383afc649e86719c8062d2a94e57c0ff04148e63bd7919de8502d8ad9e. Nome de PNG por modo e estado. Cada um dos 14 registros contém o hash do quadro completo, DOM, dimensões, foco, eventos da interface, estado e identidade da referência. Não usar imagens do manual. Entrar pelo exemplo inicial, abrir Faceamento e a aba Ferramenta.

| ID | Estado | Controle e condição esperados |
|---|---|---|
| DIM-00 | start | Apenas tablet. Quadro inicialmente oculto, botão Bloco em [9,110,44,44] sem aria-expanded |
| DIM-01 | open | Clássico sempre visível, sem botão. Tablet toca Bloco e foca o botão com aria-expanded=true |
| DIM-02 | group | Clique ou toque no centro do quadro transfere foco ao grupo. Quadro continua aberto e sem anel de teclado |
| DIM-03 | closed | Tablet toca Bloco novamente. Foco no botão, aria-expanded=false |
| DIM-04 | space | Tablet com teclado, Espaço reabre, mantém foco e mostra contorno de teclado |
| DIM-05 | enter | Enter fecha sem perder o foco nem o contorno |

No clássico (1440 × 900) o quadro mede [275,200.296875,175.359375,68.5]. Tablet paisagem (1024 × 768) e retrato (768 × 1024), ambos emulados, exibem uma linha em [9,160,394.703125,32.5]. O grupo tem nome “Dimensões em milímetros, na ordem X, Y e Z” e tabIndex 0. Nos três ambientes, “X × Y × Z · mm”, STL e Bloco com “72.00 × 72.00 × 14.53”. Clique e toque preservam a revisão zero e o estado limpo, sem pendência, resultado, worker, simulação ou operação adicionada. A referência é [workspace.js L74 e L134](../../../../src/ui/workspace.js#L74), [app.js L300–306](../../../../src/app/app.js#L300), [tablet.js L144 e L155](../../../../src/ui/tablet.js#L144), [workspace.css L95–96](../../../../src/ui/workspace.css#L95) e [tablet.css L244–249 e L461](../../../../src/ui/tablet.css#L244).

## Testes de origem preservados

| ID em TESTES-F0 | Prova e resultado na main congelada | Limite para F3 |
|---|---|---|
| ARQ-F76007792339 | `node tests/auto/ui/workspace-navigation.test.mjs` passou. L240–247 monta o grupo, rótulos, ajuda e foco | Comparar no egui o grupo, nomes, foco e campos. A única declaração test() do módulo pertence ao chat e não mede estas asserções |
| ARQ-2A5D9CFB9F8B | `node tests/auto/core/setup-session.test.mjs` passou. GRP-697AA5A02A2C L270–275, GRP-8DAEAB862D03 L243–255 e GRP-986CFB82D81B L365–370 | Modelo 12/10/4 e margens 3/4/1/2 → bloco 18/18/7. Após rotação no outro caso, 10/12/4 e 12/16/4. Separar leitura de medidas de toda a transição, edição, invalidação e seleção |
| RUN-D4F4104F2B4B | tests/browser/project-units.cjs L139–144. Não executado nesta entrega | Importação e leitura em polegadas não se aplicam à prova em mm. Pendente sem redução de cobertura |

Não encerrar nenhum desses IDs por este recorte. Comparação com o porte requer o mesmo projeto, dimensões, ações, foco e capturas integrais. Pendentes ajuda, acessibilidade assistiva, outros idiomas, unidades, zoom, modos de origem, edição de configuração, giro, montagens, rotativo, retração da área útil a 400 px ou menos e dispositivos físicos. Nenhum acesso a arquivo de usuário ou máquina.
