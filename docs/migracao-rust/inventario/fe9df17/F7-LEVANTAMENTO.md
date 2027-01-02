# F7 · Levantamento da cena 3D

Feito em 02/01/2027 sobre `19ac43ac`, só com leitura. Nada foi executado. Confira no código ao abrir cada etapa.
Registro geral em [EXECUCAO](EXECUCAO.md). Critérios em [FASES](FASES.md).

Caminhos a partir da raiz do repositório. As provas citadas vêm dos documentos e testes e não foram repetidas.

**Achado principal:** não há uma cena única no porte. As peças estão em três hospedeiros de exemplo:
- **Cliente** (`native/ui/examples/command_support/client/scene.rs`): XYZ, modelo e percursos.
- **Bancada do player** (`native/ui/examples/detail_support/`): estoque, ferramenta, máquina, cubo e zero no bloco.
- **Editor** (`native/ui/src/operation_editor/canvas.rs`): seleção STEP.

## Por assunto

JS em `src/`; tamanhos em linhas.

**A. Câmera, gestos, cubo (P14)**
- JS: `app/app.js:3096-3170` (75); `ui/touch-gestures.js:6-167` (167); `ui/view-cube.js:7` (42); `ui/camera-redraw.js`
  (52).
- Rust: `native/src/editor/{view_preset,gestures,touch_navigation,redraw}.rs`;
  `native/ui/src/{navigation,view_cube,view_buttons}.rs`.
- Provas: `tests/parity/{gestures.mjs,view-check.mjs,cube-check.cjs,camera-check.cjs}`.
- Ausente: não achei o botão `view-limits` (`app.js:3168`). Arrasto e roda estão repetidos em cada hospedeiro.

**B. SpaceMouse (P15, P51)**
- JS: `ui/spacemouse{,-camera,-auto}.js` (173); `app.js:274-290`.
- Rust: `native/src/editor/space_mouse.rs`, `native/ui/src/space_mouse.rs`. Prova: `tests/parity/device-check.mjs`.
- Ausente: SDK 3Dconnexion, permissões, foco real e licença (`DISPOSITIVO.md`).

**C. Seleção na cena**
- JS: `app.js:3129-3163`, `:2382-2480`; `ui/{chamfer-selection,lead-ui,pocket-selection,geometry-feedback}.js` (cerca
  de 1.300); arraste de fixadores e montagem.
- Rust: faces, arestas e aros STEP (`operation_editor/{canvas,mapped,edges}.rs`); zero no bloco (`stock_picker.rs`).
- Ausente: não achei raio em malha STL, setas de perfil, pontes, chanfro, entradas, regiões nem arraste de fixadores.

**D. Modelo, malha, arestas, planos, bloco, origem**
- JS: `ui/model-renderer.js` (123); `ui/viewport-layers.js` (147); `app.js:2633-2905` (270).
- Rust: `native/src/render/{display_mesh,guides,stock_handles}.rs`;
  `native/ui/src/render/{model,simulation_model,guides,annotations,planes}.rs`.
- Provas: `tests/parity/{display-mesh.mjs,guides.cjs,annotations.cjs}`; `CENA-RUST.md` (212 pixels diferentes em 45
  camadas).
- Limite: planos e cotas só provados no Faceamento XYZ. Não achei desenho de fixadores.

**E. Percursos**
- JS: `ui/path-renderer.js` (386), `path-display.js` (74), `path-preparation.js` (90).
- Rust: `native/src/render/path_preview.rs`; `native/ui/src/render/{paths,simulation_paths}.rs`. Prova:
  `native/tests/path_preview.rs`.
- Ausente: corte cilíndrico (`paths.wgsl`); não achei o teto de 32 MiB nem o detalhe reduzido em movimento
  (`path-renderer.js:271,315`).

**F. Estoque, qualidade e detalhe**
- JS: `simulation/stock-renderer.js` (399), `stock-materials.js` (406); `app.js:2906`.
- Rust: `native/src/render/{stock_mesh,stock_surface}.rs`; `native/ui/src/render/{detail,stock_gpu}`.
- Provas: `stock-tiles.mjs`; `CENA-INTEGRADA-REGIAO-RUST.md` (dados iguais em 39 estados; imagem reprovada).
- Limite: atrás da feature `detail-scene`, só com o exemplo de região.

**G. Ferramenta e máquina**
- JS: `simulation/simulation-tool-view.js` (344); `machine-view.js`, `machine-scene.js`, `machine-shapes.js`,
  `machine-mount.js` (690).
- Rust: `render/sim_tool.rs` só plana ou esférica; `native/src/render/machine_{shape,pose}.rs` só o router XYZ
  ilustrativo.
- Ausente: demais perfis, GLB, máquina rotativa e mesa.

**H. Rotativo (P47, P52)**
- JS: `cam/rotary/rotary-renderer.js` (326), `rotary-hardware.js` (182), `rotary.js:218,589`, `rotary-trace.js:359`.
- Rust: não achei nada de desenho.

**I. Perda de superfície e falha de WebGPU**
- JS: perda e restauração em `model-renderer.js:77-90`, `stock-renderer.js:269`, `path-renderer.js:220-232`. Retornos
  em 2D: `paintFallback` (`app.js`), `stock-renderer.js:389`, `path-renderer.js:10`, `rotary-renderer.js:232`.
- Rust: escolha GL apenas nos exemplos; `project_default` projeta o bloco sem GPU.
- Ausente: **não achei tratamento de perda de dispositivo ou superfície** em `native/src` nem em `native/ui/src`.

**Dependências:** C, E com operações gerais e H dependem das saídas da F5. Estoque de sequência e colisões vêm da F6.
A instalação das plataformas pertence à F8. PRs 122 e 123 ficam fora da meta.

## Quadro

| Assunto | Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|---|
| A | decisões, cubo | limites, unificar entrada | DPI, roda, toque real | médio | M |
| B | lógica | SDK e plataforma | driver e aparelho | alto | M |
| C | STEP, zero no bloco | maioria dos cliques | oclusão, toque | alto | G |
| D | XYZ básico | fixadores, outros modos | modelo real | médio | M |
| E | XYZ | cilindro, orçamento | várias operações | médio | M |
| F | exemplo | casos gerais, recuo | desempenho | alto | G |
| G | duas fresas, router | perfis, GLB, mesa | poses | alto | G |
| H | nada | tudo | tudo | alto | G |
| I | quase nada | perda, restauração, recuo | cada falha | alto | M |

## Obrigatório e acabamento

**Obrigatório:** mesmos botões, lugares e fluxos; órbita 0,006 rad/px, roda `exp(0,001)`, zoom 0,25 a 20, toque 5/9
px; seleção correta com oclusão; câmera salva no projeto e restaurada ao fechar a simulação; cores que indicam
categoria, alerta e colisão; visibilidade de percursos e limites; detalhe declarado; cena utilizável após falha
gráfica, sem perder a edição.

**Acabamento:** antialias, diferenças de rasterização, gradiente, textura de material, sombreamento e alinhamento de 1
px. Não deveriam bloquear, embora `CENA-RUST.md` ainda exija pixel idêntico.

## Casos de comparação

**Testes antigos** (`tests/auto/`):
- `ui/touch-gestures`: pinça, toque, retorno do arrasto.
- `ui/camera-redraw`: fusão de quadros.
- `ui/spacemouse*`: sessão e matrizes.
- `ui/path-renderer`: camadas, perda de contexto, rotativo.
- `ui/viewport-layers`: invalidação e ordem.
- `ui/path-display` (1e-8) e `path-preparation`.
- `core/model-renderer` (1e-6).
- `simulation/stock-renderer` (1e-5 e 1e-6), `simulation-tool-view` (1e-7), `machine-view`.
- `rotary/rotary-renderer`: retorno por CPU.
- Navegador: `tests/browser/{path-renderer-scales.mjs,rotary-surface-browser.cjs}`.

**A gravar no app congelado:**

| Entrada | Estado a comparar | Tolerância |
|---|---|---|
| botões, cubo, limites, com eixo de trabalho girado | ângulos, zoom, deslocamento | 1e-7 (`VISTA.md`) |
| clique em STL e STEP sobrepostos | id atingido | exata |
| cada fresa em três inclinações | contornos | 1e-7 |
| fixadores: arrastar e cancelar | posição, foco | exata nos estados; numérica não levantada |
| rotativo A e B, reverso, vários ângulos | segmentos projetados, cortes | não achei no teste |
| GLB e mesa durante reprodução | pose, recusas | não levantada |
| perda e restauração durante edição | edição, câmera, retorno | exata |
| cálculo grande em movimento | segmentos, bytes, detalhe | contagens exatas |

## Etapas (recortes de 1 a 2 h, sem medição que garanta a duração)

Podem começar antes do fim da F5:
1. Componente único de câmera e entrada, usado pelos três hospedeiros.
2. Botão de limites e eixo de trabalho no cubo, com gravações.
3. Perda e restauração de dispositivo nas camadas.
4. Recuo sem GPU (depende de 3).
5. Levar cubo e botões ao cliente (depende de 1).
6. Perfis de ferramenta, em lotes.
7. Desenho e arraste de fixadores.
8. Picking por raio em STL, só o mecanismo.
9. Orçamento de percursos.
10. Leitor e desenho de GLB; depois mesa.
11. Renderizador rotativo com entradas sintéticas, em várias etapas.

Depois da F5 (ou F6):

12. Ligar cliques de cada operação à seleção.
13. Percursos e estoque de sequências reais.
14. Rotativo integrado e máquina com pivôs.
15. SpaceMouse com SDK, aparelho e licença (a lógica pode vir antes).
16. Matriz WEB-G01 a G05, DPI e tablets físicos.

## Três maiores incertezas

1. Quem monta a cena final: os hospedeiros são exemplos, e não achei o aplicativo que os una.
2. Qual retorno é exigido sem GPU: o antigo desenha em 2D; no porte há WebGL2 e uma projeção parcial, sem prova de
   perda real.
3. Quanto do rotativo e do GLB o núcleo Rust já entrega como dados: só procurei o desenho.
