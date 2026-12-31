# REG-ZERO-20 · seleção do bloco, navegação, painel e saída

Comparação da área de trabalho em pt-BR a 1×. [Inventário](README.md) e [sequência anterior](VISTAS-ORIGEM-RUST.md).
Referência real `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, ambiente portátil isolado.
Entrada pelo Simular da montagem Paralelo 3D, 1×, End, primeira pausa da haste, Definir zero.
Clássico 1440×900, paisagem 1024×768, retrato 768×1024. Preserve os relatórios e PNGs por execução.

## Matriz do lote

| ID | Origem e oráculo em tests/parity | Exercício Rust e aceite |
|---|---|---|
| 20a | `src/app/app.js:2612,2624–2631`, `src/ui/workspace.js:290–301,575`, `region-origin-dismiss.cjs` | `native/src/editor/simulation_exit.rs`. Antes de abrir, guardar câmera e limites. Sair de Lateral por Escape sem marcar edição nem confirmar G54. Focar primeiro o botão de origem. Pedido de fechar condicionado a propagação, diálogos, inspetor e autorização de navegação. Cobertura em `native/tests/simulation_exit.rs` e `stock_origin.rs`. |
| 20b | `region-origin-panel.cjs`, `region-commands-check.cjs` | `workspace/dimensions.rs` e `timeline/origin/surface.rs`. Dimensões e dica no clássico. Bloco no tablet, toque, Tab para fora, Shift+Tab de volta com anel, Espaço, Enter, Escape sem recolher, toque após sair. Reusar a mesma leitura no retorno. |
| 20c | `src/app/app.js:3095–3142,3165–3168,5526–5527`, `src/ui/touch-gestures.js:154–167`, `region-origin-motion.cjs` | `timeline/camera.rs`, `timeline/mouse_drag.rs`, `timeline/origin.rs`. Pressionar na área livre, mover 3×2 sem edição, cruzar limiar e girar, deslocar com o direito, ampliar com roda. Ignorar roda sobre alça, dimensões, botão e rodapé quando presentes. Contar movimentos por evento. Reprojetar 18 alças sem recalcular o material. |
| 20d | Mesmo prefixo de 28 movimentos e relógio supervisionado de REG-ZERO-18 | Exigir disponibilidade real de Continuar. Em todo estado ativo conferir pausa sem reconhecimento, identidade das alturas, tempo, volume e revisão. O gesto de continuar e a segunda pausa têm prova própria em 18. |

- [x] Saída e recusas 2/2, comandos de origem 7/7. Ao fechar, o hospedeiro recebe câmera, limites,
  caminhos habilitados, caminhos de simulação desligados e destino do foco. A sessão antiga sai da publicação.
  Não recriar o reprodutor num quadro seguinte. O acerto do destino é verificado como **pedido**.
- [x] Windows egui DX12 fora da tela, run-51. 21 estados de painel e 28 de movimento, 4.985/4.985 valores.
- [x] WebRunner egui WASM, Edge, run-52. WebGPU clássico (movimento), WebGL2 paisagem sem API (movimento)
  e WebGL2 retrato sem adaptador (painel). 27 estados, 2.808/2.808 valores. Nos dois alvos, validar também
  as descrições visíveis e o hash das 82.944 alturas antes da saída. A referência pós-saída mantém uma
  referência de observação ao estoque antigo. O Rust descarta a prévia e não tem segundo estoque.
- [x] Run-53. A rotina de mouse passou a atender duas cenas. Reutilizar o binário de 51 com
  `OFICINA_LIVE_DRAG=1`, sem seleção, preparar novo diretório e conferir
  `region-live-check.cjs --measure --preview`. Três amostras de pan nativas exatas, 248.832 alturas,
  incluiu ida e volta a i1 nos três layouts. Diferenças de imagem persistem.
- [ ] **0/31 capturas de área idênticas** (20 DX12 e 11 WASM). Diferenças de rasterização, espessura
  do texto, transparência, fundo e dica de alça. As abas laterais do tablet ainda não estão na bancada.
  No retrato, a própria referência sobrepõe o aviso às dimensões. Manter a referência. Ver [B15](BACKLOG.md).
- [ ] Validar a janela integrada, inclusive foco efetivo em Simular ou Definir zero, saída do foco para
  o navegador, supervisão de formulários pendentes, modelo e percursos após sair. Não há captura candidata
  de uma janela completa pós-Escape. Restam gesto multitoque, caneta, hardware, PWA e demais rotas.

## Reprodução

A partir da raiz experimental com Cargo, fontes, Edge e ferramentas locais descritos em [Vistas](VISTAS-ORIGEM-RUST.md).
Preservar a suíte e os pacotes de referência. Uma nova captura precisa de pasta própria. Em vez de sobrescrever
um oráculo selado, conferir SHA, produtor, script, versão do navegador, modo, fixture e divergências.
Os três novos scripts de referência passam por `assembly-reference.cjs`. Em cada diretório novo
`OFICINA_REGION_FIELDS=artifacts/131/region-live/run-N`, executar na ordem

1. `node tests/parity/region-live-check.cjs --prepare`
2. `node tests/parity/region-origin-surface-input.cjs`
3. `node tests/parity/region-origin-resume-check.cjs --prepare`
4. `cargo test --locked --offline --manifest-path native/Cargo.toml --test simulation_exit --test stock_origin`
5. Para Windows, compilar uma vez com `cargo test --locked --offline --manifest-path native/ui/Cargo.toml --features detail-scene --test live_assembly --no-run`.
   Rodar o binário impresso com `--nocapture`, uma vez por fluxo `OFICINA_LIVE_PICKER=surface` e `motion`.
   Sem filtro de layout. Não tentar religar no Windows enquanto o mesmo executável estiver ocupado.
6. Para WASM, seguir o build e wasm-bindgen 0.2.131 de 18. Executar `node tests/parity/region-live-web.cjs`
   com `OFICINA_LIVE_PICKER`, `OFICINA_ONLY`, `OFICINA_LIVE_BACKEND` nos trios
   `motion/classic/web`, `motion/landscape/gl` e `surface/portrait/absent`. O perfil é emulado.
7. Com as mesmas variáveis por fluxo, executar `node tests/parity/region-origin-surface-check.cjs --measure`,
   acrescentando `--web-samples` no navegador. O modo de medição mantém as asserções numéricas e informa
   pixels divergentes. Sem `--measure`, qualquer pixel divergente reprova. Destino exclusivo para cada saída.
   A dica usa coordenadas CSS, as dimensões começam no primeiro pixel físico e as alças são relativas à cena.
   Não realinhar imagens. A fita tem apenas entradas locais, sem coordenadas esperadas de saída.

## Divergências rastreadas e retorno

Run-48 reteve foco em Tab. A direção já lida pelo egui precisava ser cancelada junto com a tecla.
Run-49 repetiu os dois tablets após liberar o executável. Run-50 perdeu o foco após clique breve no WebGPU.
Restabelecer somente na soltura do botão que capturou a cena. Os três primeiros ensaios usaram o prefixo
curto que não permite oferecer Continuar. Os runs 51 e 52 substituem **esses resultados**, sem apagar
registros anteriores, utilizando o mesmo contrato de 18 sem flexibilizar a segurança.

Em caso de regressão, isolar os fluxos `surface` e `motion`, preservar as evidências, comparar ao checkpoint
`5662efc` e reverter o lote somente na experimental. Não tocar no legado ou aceitar diferenças por ajuste de expectativa.

| Artefato | SHA-256 |
|---|---|
| run-51 motion-all-native | `dd6426754c332536335099cced04c5cd1cf2def1ea08a754567874126e9a2b9a` |
| run-51 surface-all-native | `1185e7d11fb2ec0cc53643f13c7ea0c4e8c09bd6b1a161f0ae4a8415d6535e39` |
| run-52 motion-classic-web | `60d202d224e59b215cb47076be42100d7c8bc6b654c31532748d0d5bdf2534f4` |
| run-52 motion-landscape-gl | `381dbe7eee87db9eb76c6ce5e99766d523fee1df5873029103a9767e3c57188e` |
| run-52 surface-portrait-absent | `eef9b07664f2fb67120a7af91bfe4b57bf3f8a50187e19291623c9f463ab70f3` |
| run-52 detail_web_bg.wasm | `c8ee6a6c56c99958f5fdea71a474c168e76a1455105069c129d70e11b6afed5b` |

## Cadência observada

Entre 17h15 e 17h35 de 31/12 (UTC−3), referências da main (diretórios e relatórios), compilações,
execução e comparações com duração identificável ocuparam em conjunto **pelo menos cerca de 9 min**
de 20, contando processos simultâneos uma vez. As três referências ocuparam cerca de 3 min 35 s líquidos.
O intervalo inclui as correções, a vinculação recusada enquanto o executável estava em uso e a prova
da rotina compartilhada. O trecho final de 51/52 levou aproximadamente 84 s até encerrar a execução
dos dois alvos, com sobreposição. As comparações PNG continuaram em seguida. A janela curta concentra
validação. O total é um limite inferior pois faltam alguns horários de sondagens. Não inferir ganho
frente aos 37% da hora anterior. Leituras e edição durante a execução não são tempo ocioso.
