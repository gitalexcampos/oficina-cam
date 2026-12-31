# REG-ZERO-24 · Árvore do projeto durante a pausa

Referência portátil em execução no Edge, `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
Paralelo 3D, rascunho T2, G54, única instância i1, primeira parada de haste no material.
DPR 1, pt-BR. Área entre faixa e rodapé em y=100, 1024×638 e 768×894.
O fluxo da gaveta não se aplica ao clássico. Não confundir a área medida com a janela inteira.

## Escopo e aceite

- [x] 24a. Executar a sequência real de 13 entradas em paisagem e 12 em retrato. Abrir
  Projeto, recolher e expandir raiz, configuração ativa, modelos e operações.
  Verificar Enter em Configuração e Espaço em Modelos, inclusive foco visível.
  Em paisagem a roda atua no painel e mantém a projeção da peça.
- [x] 24b. Operações recolhida e expandida ajusta o fim da lista de 219 para 130 e
  de volta para 219 px. Fechar Modelos, recolher e reabrir o painel preserva 119 px
  e Modelos fechado. Em retrato a lista cabe, sem deslocamento.
- [x] 24c. Uma execução por perfil. DX12 nos dois tablets, WASM no Edge com WebGPU
  em paisagem e com WebGL2 na ausência simulada de adaptador em retrato.
  Em cada alvo, 27 estados com 182 valores e 5 textos cada. Nenhuma divergência
  nestes campos. O comparador verifica as referências da árvore e de
  [gavetas](GAVETAS-PAUSA-RUST.md), inclusive identidade de cena antes de usar
  dados não coletados de novo. Nenhum reconhecimento de colisão, revisão 4,
  pausa em 7,489671661366022 s e hash das 82.944 alturas preservados.
- [ ] 24v. **0/54** pares idênticos em RGBA. Por par, 279.419 a 424.105 pixels
  diferentes incluindo fundo, texto, antialiasing e composição do painel.
  Identidade dos números não dá aceite visual. Pendentes ícones, tipografia,
  contornos, foco completo, controle por caneta, rolagem física, outras larguras,
  idiomas e integração com os comandos de projeto no produto. Não afrouxar o teste.

`native/ui/src/tablet_tree.rs` organiza e aciona as seções. `tablet_tree/paint.rs`
desenha os dados da montagem. `panel_scroll.rs` mantém o deslocamento fora do projeto.
A bancada `detail_support/timeline/origin/dock.rs` fornece os metadados da montagem fixa,
sem carregar um arquivo de usuário. Nome do modelo, unidade, pós e rascunho são leituras.
Os demais comandos ainda sem efeito real não são exibidos como controles operacionais.
Faltam arquivos, menus, seleção e edição, comandos de configuração, bloco, fixadores,
unidade, modelo e rascunho. Não houve alteração de cálculo, persistência, pós ou NC.

## Reprodução

Seguir o ambiente de [REG-ZERO-23](GAVETAS-PAUSA-RUST.md), mantendo a referência intacta.
O produtor `node tests/parity/region-tablet-tree.cjs` requer a referência 23 e grava
somente em diretório novo. Preparar live e resume e executar
`node tests/parity/region-tablet-tree-check.cjs --prepare` em cada pasta nova
de `OFICINA_REGION_FIELDS`. Somente as posições, ações de entrada e nomes de
registro entram na fita. Usar `OFICINA_LIVE_PICKER=tree`, demais variáveis como em 23.
Rodar `live_assembly --nocapture` em cada orientação no Windows e
`node tests/parity/region-live-web.cjs` por perfil no navegador.
Comparar com `node tests/parity/region-tablet-tree-check.cjs --measure`
e adicionar `--web-samples` no navegador. O modo `--measure` preserva a prova funcional e fornece os pares para revisão.
O modo histórico de pixels exatos é apenas diagnóstico. Ver [decisão atual](EXECUCAO.md). Manter os logs e comparar os PNGs já capturados em vez de
reexecutar para cada relatório. Se o lote falhar, isolar no checkpoint local
`e6ae15d` e manter os oráculos originais.

| Evidência local | SHA-256 |
|---|---|
| region-tablet-tree/reference/report.json | `f564ff95013799df7e85fc54d354bb7bd5e48343b73b1ac97ebb01a0db547245` |
| run-60/tree-all-native.json | `c560f14ea39f29bc08497d565616bad0598b2fd3947d0445d010321f2d039a29` |
| run-61/tree-portrait-absent.json | `65e44b14650059a5179a3d4d711309847216163085160d26e73bf734fb56ef2a` |
| run-61/tree-landscape-web.json | `e0cf6fed445219f8174aa4816d99a161feaef202ffbb3a95d8c0273288161268` |
| run-61/detail_web_bg.wasm | `51f0f1870f242f630ccad576f979329c76315074a049fb0d9a627c21fc21ef92` |

Em 31/12 (UTC−3), 18h15min47–18h23min41, os comandos de compilação e
verificação dos dois alvos ocuparam a janela contínua 18h20min13–18h23min41,
cerca de 3min28 de 7min54 (44%). Inclui espera pelo navegador e medidas RGBA.
Cargo informou 12,04 s no Windows e 11,55 s em WASM, estes últimos em paralelo
com o DX12. Os ensaios DX12 somaram 98 s. Não somar tempos de processos
simultâneos. Os demais minutos incluem análise e edição, também realizadas em
paralelo com os ensaios. Esta janela não mede a captura prévia da referência
nem o lote seguinte do inspetor.
