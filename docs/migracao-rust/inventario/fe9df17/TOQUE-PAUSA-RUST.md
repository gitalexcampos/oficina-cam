# REG-ZERO-22 · gestos durante a pausa no bloco inteiro

[Execução](EXECUCAO.md) · [Toque no seletor](TOQUE-ORIGEM-RUST.md). Sem alteração no cálculo ou na publicação.
Revisão `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, portátil em Edge isolado 159.0.4402.78, pt-BR a 1×.
Entrada pela montagem Paralelo 3D, Simular, velocidade 1×, End, primeiro contato da haste.
Tablet paisagem 1024×768, cena 708×638 e retrato 768×1024, cena 452×894. Origem CSS (0, 100).
O perfil clássico da referência não tem toque.

## Responsabilidades, riscos e aceite

- [x] 22a. `src/app/app.js:2708,3095–3167,5526–5527` e `src/ui/touch-gestures.js`.
  A câmera do bloco sem máquina usa deslocamento vertical **0**. O valor −55 só vale
  com cena de máquina. O seletor usa −10. Rotação no limiar inclusivo de 9 px, pan com
  dois dedos, zona morta, armar, ampliar, levantar um dedo, mover o remanescente,
  soltar, novo arrasto e cancelamento. Entrada do portátil por PointerEvent de toque
  confiável via CDP. `tests/parity/region-paused-touch.cjs` confere identidade e
  inatividade do relógio, dados de projeto, qualidade e região a cada ação.
- [x] 22b. Um leitor `detail_support/timeline/touch.rs` por Player. O WebRunner alimenta
  o mesmo leitor antes e durante a escolha. `camera.rs` exclui comandos e demais áreas
  cobertas, reprojeta a câmera sem mover o cursor e repassa as edições ao rascunho.
  `origin.rs` observa os resultados. A assinatura de entrada é compartilhada entre
  `region-touch-input.cjs`, `live_assembly/origin/touch.rs` e `region-origin-touch-web.cjs`.
  Nenhuma saída esperada é oferecida ao programa. Sem nova dependência.
- [x] 22c. Windows DX12 fora da tela (56) e Edge WASM (57, WebGL2 sem adaptador
  em paisagem, WebGPU em retrato). 18 estados por combinação, 72 no total.
  2.160 valores de referência iguais, inclusive projeções XYZ de ponta e origem,
  coordenadas, índice, volume, tempo, fração de contato, folga, pausa, reconhecimento,
  foco da vista e revisão 4→9. Mais 72 verificações da disponibilidade de continuar
  com o prefixo já qualificado em 18. Quatro textos conferidos por estado, 288 no total.
  Nenhum reconhecimento de colisão. Estoque 288×288, revisão 3, volume removido
  151,88275602121587 mm³, parado em 7,489671661366022 s. Hash SHA-256 das alturas
  `f33b1f58c27e8e9cb8d9e5c43aef771a0547c61e4834df8fc3ea5d24e98816d8`.
  Regressão de troca para o seletor no mesmo código, em paisagem DX12 e retrato WebGL2,
  48 estados, 5.328/5.328 valores. O relatório de retrato mantém o hash de 55.
- [ ] 22v. 0/16 recortes idênticos na pausa e 0/8 na regressão. A main mantém
  `:focus-visible` da vista após End e toque (auto 1 px, rgb 16/16/16), distinto
  do seletor já aberto por toque. Teste numérico de posse do foco não comprova esse
  contorno. Conferir bordas, abas/gavetas, transparência, fontes, painel inteiro e
  interações sobrepostas. Sem aceite de janela completa, máquina, i1, dispositivo
  físico, PWA ou outra operação por este teste. Sem qualificação de hardware por emulação.

## Reprodução e retorno

Reusar ambiente, prefixo e builds de [21](TOQUE-ORIGEM-RUST.md) em pastas exclusivas.
O produtor original deste lote é `node tests/parity/region-paused-touch.cjs`.
Preservar as capturas em `artifacts/131/region-paused-touch/reference`.
Após os preparos de live e resume, usar `node tests/parity/region-paused-touch-check.cjs --prepare`.
Rodar com `OFICINA_LIVE_PICKER=paused-touch`, cada `OFICINA_ONLY` acima, binário
`live_assembly --nocapture` e `node tests/parity/region-live-web.cjs` com backend
`absent` ou `web`. Comparar via `node tests/parity/region-paused-touch-check.cjs --measure`,
sem filtro de modo no Windows e com `--web-samples` por modo no navegador.
A medição de pixels não concede aceite visual. Sem essa opção qualquer pixel diferente reprova.
Retorno por isolamento a `ebd141c`. Descartar a execução candidata com divergência,
preservar os relatórios e manter o canal atual.

| SHA-256 | Arquivo |
|---|---|
| `f80c54888f8e6ac1db49e2461e1d12585a1ef55fcb2ce4065d0177b58d7c4bd1` | referência report.json |
| `564fa223664d20d770b2b69082356a0b41f21da62d599b18f143913e255dc9ac` | 56 paused-touch-all-native.json |
| `d4a373bc2dde3986f2fe55545693e055b7c254df8a321bbc0108c3fef73fa802` | 57 paused-touch-landscape-absent.json |
| `3aeecc64554039aa7c7d3d7d9cb56a295d36c1a92e1cafa86ddd60495928b711` | 57 paused-touch-portrait-web.json |
| `42ee742d6979245be68788196f509c5366490fd464466958e97c89b3eebda311` | 57 detail_web_bg.wasm |

31/12, 17h46–17h52 UTC−3. Pelos trechos com horário, pelo menos 27 s de compilação
e preparação e cerca de 50 s de testes e comparações sem sobreposição, cerca de 21%
da janela de seis minutos como mínimo. Exclui o primeiro build web sem duração completa
(visibilidade interna do método corrigida só para WASM) e o tempo da produção independente
de referência em paralelo. Não extrapolar para a sessão.
