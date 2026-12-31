# REG-ZERO-23 · Projeto e Simulação durante a primeira pausa

[Execução](EXECUCAO.md) · [Contato e câmera](TOQUE-PAUSA-RUST.md) · [Salvar](PAINEL-RUST.md).
Referência portátil `fe9df17bdc9875d3366f924650b79fb10d4da0c5` no Edge 159.0.4402.78,
pt-BR, escala 1. Sem imagem de manual. Mesmo bloco da montagem Paralelo, uma instância,
velocidade 1×, End, primeira parada automática da haste. Sem sessão de máquina real.

## Fluxos e limites

- [x] 23a. `src/ui/tablet.js:125–135,192–220,274–304` e `src/ui/tablet.css:148–186,218–227,317–323`.
  Recolher Simulação, abrir Projeto, restaurar Simulação, iniciar escolha de G54,
  abrir e recolher Projeto, restaurar e recolher Simulação, Cancelar pelo rodapé.
  A troca da gaveta visível mantém aberto o inspetor lógico. Não chamar o comando
  de fechar do workspace nem restaurar prematuramente câmera ou limites.
- [x] 23b. `native/src/editor/tablet_dock.rs` decide transições e colunas sem acesso a dados
  de usinagem. `native/ui/src/tablet_dock.rs` desenha títulos, abas, recolhimento
  e alvos de toque. `project_save.rs` reutiliza a aba esquerda. A montagem usa
  `detail_support/timeline/dock.rs`, `origin/dock.rs` e o Player existente. A região
  e a qualidade continuam associadas à mesma publicação. Redimensionar recompõe a
  projeção sem buscar no tempo nem substituir o estoque. Nenhuma dependência nova.
- [x] 23c. A referência tem 21 estados com captura, um clássico (ausência das abas) e
  dez por orientação. Candidata em Windows DX12 fora da tela com eventos egui,
  Edge WASM WebGPU em paisagem e WebGL2 sem adaptador em retrato. 40 estados,
  6.120/6.120 números e 200/200 textos por igualdade estrita. Medidos foco, áreas
  da cena e gavetas, comandos, painel de tempo, 18 alças, projeções XYZ da ponta e
  origem, revisão, clock, índice, posição, estoque e contato sem reconhecimento.
  Na main também se verificam identidade do projeto, hash dos caminhos e rolagem.
  Essas três provas adicionais não são uma comparação integral do projeto Rust.
- [x] 23d. Durante os gestos, o hash das 82.944 alturas continua
  `f33b1f58c27e8e9cb8d9e5c43aef771a0547c61e4834df8fc3ea5d24e98816d8`.
  A revisão permanece 3 com 151,88275602121587 mm³ removidos e pausa em
  7,489671661366022 s. Regressão de foco/saída DX12 em retrato, 9 estados,
  828 valores. Regressão da câmera com alças em WebGPU paisagem, 24 estados,
  2.664 valores. Não repetir tudo a cada botão.
- [ ] 23v. Nenhum dos 40 pares RGBA da área de trabalho é idêntico. Ainda faltam
  conteúdo e comandos da árvore, controles do inspetor, rolagem integral, botão de fechar
  e destino real, tipografia, realce de toque e transparência. A área medida exclui
  a faixa superior e a barra de status. Falta a janela completa. Não extrapolar a
  outros idiomas, escalas, dispositivo, edição completa, modo estreito sobreposto,
  estado em reprodução, i1, máquina, caneta, PWA ou outro projeto.

| Perfil | Tela | Área de trabalho | Largura com inspetor / sem painel / com árvore |
|---|---|---|---|
| Paisagem | 1024×768 | 1024×638 | 708 / 1024 / 696 |
| Retrato | 768×1024 | 768×894 | 452 / 768 / 440 |

A escolha desconta 84 px apenas da altura da área de desenho. As abas continuam a
45% do contêiner. Com árvore, a cena começa em X=328. Em retrato a linha do tempo
na largura 440 passa a 416×207. Posição do scroll do inspetor no controle original
250 px em paisagem, zero em retrato. Não confundir a alocação de entrada do recorte
Rust com uma implementação completa de scroll. O teste unitário do corte em 599/600
não certifica a interação gráfica nessas larguras.

## Como reproduzir

1. Preservar `artifacts/131/region-tablet-dock/reference`. O produtor
   `node tests/parity/region-tablet-dock.cjs` usa o aplicativo em execução. O comparador
   verifica o produtor e o relatório. Não substituir um oráculo existente.
2. Mesmo ambiente de 22. Em cada nova pasta definida por `OFICINA_REGION_FIELDS`,
   preparar live e resume, depois `node tests/parity/region-tablet-dock-check.cjs --prepare`.
   Entram no host apenas nomes para log e centros dos toques locais ao main.
3. `cargo test --offline --locked --manifest-path native/Cargo.toml --test tablet_dock`
   passou 3/3. Compilar como em 22. Usar `OFICINA_LIVE_PICKER=dock` com
   `OFICINA_ONLY=landscape` e `portrait`. Rodar `live_assembly --nocapture`
   no Windows e `node tests/parity/region-live-web.cjs` na web, respectivamente
   `OFICINA_LIVE_BACKEND=web` e `absent`. Remover o filtro de modo ao comparar o
   conjunto Windows. Executar `node tests/parity/region-tablet-dock-check.cjs --measure`
   e acrescentar `--web-samples` por perfil do navegador. Sem a medição, qualquer
   pixel diferente reprova. Não sobrescrever arquivos existentes.
4. Para a regressão de Salvar, seguir [Salvar](SALVAR-RUST.md), com
   `OFICINA_GUIDES=1` e `OFICINA_OVERLAYS=1` para registrar Arial Bold no host,
   e `OFICINA_UI_EVIDENCE` em diretório novo com as entradas .box, .request, .view
   e .oracle copiadas de save-dock para a subpasta save-dock. Sem essas variáveis
   a primeira tentativa da retomada falhou em Viewport bold. Repetido somente
   `edit_tab_and_calculate` de command com inspector-save. Três layouts, cancelamento,
   transporte em memória e recibos de 114.182 bytes passaram. Os 12 PNGs de tablet
   diferem do ensaio histórico somente em Y 0–99 e no retângulo de Bloco em
   Y 110–153, componentes já presentes em `b6fdb6b`. A aba compartilhada não mudou
   nessas capturas. Não inferir igualdade integral com a main ou gravação em disco.
5. Retorno por isolamento ao checkpoint `b6fdb6b`. Manter a aplicação distribuída intacta.

| Arquivo local | SHA-256 |
|---|---|
| referência report.json | `d30a11cbfed8594d4fee7f887c2c90b291e646caddfa7cb5cc7c527a95d3bb3b` |
| 58 dock-all-native.json | `fe378c132d9e6980c5a351afb0ae3390cecc4c8ab70c473915b5ab6815ea7c50` |
| 59 dock-landscape-web.json | `94dff308a830532ea0da02d795ecda67f84ee024ea32ac9b3240ed39dfbbab95` |
| 59 dock-portrait-absent.json | `f74dbb988386ea44c28e6fa846c7527773e4075c4b66fd34a7a058f7a661b9ab` |
| 59 detail_web_bg.wasm | `c68bbafe46119bbbe500d5ce065be59bbe3a571b15a744de66d055b9ce364a82` |

Em 31/12, na janela de retomada 18h08–18h12 UTC−3, cerca de 1 min 45 s
de preparação, compilação, testes e comparações identificáveis (aproximadamente
44% dos quatro minutos, contando simultaneidade uma vez). A compilação nativa
inclui 7,63 s e 18,22 s informados por Cargo. O intervalo curto inclui o ensaio
de fonte e a regressão da aba compartilhada. A preparação anterior à desconexão,
o reinício e o período offline estão fora desta amostra.
