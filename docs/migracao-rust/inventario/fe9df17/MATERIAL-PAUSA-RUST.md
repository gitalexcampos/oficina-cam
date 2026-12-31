# REG-ZERO-28 · Material do bloco em pausa

Referência de aplicação e perfis de [27](ILUMINACAO-PAUSA-RUST.md).
`fe9df17bdc9875d3366f924650b79fb10d4da0c5`, `src/index.html:119`,
`src/simulation/stock-materials.js`, `stock-renderer.js`, `src/app/app.js:3071,5525`.
A aparência não seleciona parâmetros de corte.

- [x] 28a. Focar o rótulo do porta-ferramentas com toque, restaurar por Espaço
  e chegar ao material por Tab. Percorrer Padrão, Nogueira, Carvalho, Pinus,
  Ipê, Peroba, MDF, Compensado, Alumínio, Grafite e Aço. Recolher, restaurar e
  voltar por setas. O seletor reutiliza `region_fields::Picker`. A ordem da lista
  corresponde aos IDs de desenho 0, 1, 4, 5, 6, 7, 8, 9, 3, 2 e 10.
- [x] 28b. A escolha por seta gera input e change na referência, duas revisões
  por seleção. Revisão 4 → 48 contando 20 seleções e quatro mudanças de
  transparência por perfil. 116 estados × 240 campos e 6 textos, 27.840 campos
  e 696 textos coincidentes. Pausa, alerta, revisão física e câmera preservados.
- [x] 28c. `DetailPlayback` conserva o máximo inicial de `DetailSeed` para a
  faixa da textura. Mapas em `render/stock_gpu/maps.rs`, vínculo GPU em
  `material.rs` e programa de fragmento em `render/stock_material.wgsl`.
  Na primeira aplicação, 256² e 288² texels de quatro bytes (593.920 bytes),
  somados à geometria antes de verificar o teto de 112 MiB. Texturas reutilizadas
  nas trocas dentro da mesma camada. Padrão mantém o shader original.
  O estoque usa **f64**, com 663.552 bytes em cada perfil, SHA-256
  `f33b1f58c27e8e9cb8d9e5c43aef771a0547c61e4834df8fc3ea5d24e98816d8`.
  O verificador foi corrigido para exigir os oito bytes e buscar os textos
  de tempo e reprodução na captura vinculada do mesmo estado.
- [x] 28d. 20 pares de imagens reais. Nas 80 trocas, a região central da
  cena mudou de cor. Os relatórios contêm `entries[].rendered`. Associar
  `from` e `to` aos dois `hashes` por perfil. Verificados 11 hashes distintos
  por perfil, com o mesmo hash a cada retorno ao material. Não comparar
  hashes entre GPUs. O mesmo buffer de percursos de [25](INSPETOR-PAUSA-RUST.md)
  permaneceu ativo. Não se afirma exportação de NC por esta bancada.
- [x] 28e. Catálogo comum agora com as 13 chaves do material e 7 de iluminação.
  As 200 combinações e os índices Rust passaram. O controle usa a chave
  textual do material e o ID numérico é interno ao renderizador.
- [ ] 28v. Ainda verificar toque na lista aberta de 11 itens, idiomas renderizados,
  persistência de `view.simulationMaterial` e alias `wood`, reprodução contínua,
  invalidação parcial, rotação, simulação com máquina, falta de memória e
  caminho sem wgpu, além das pendências físicas. Sem aceite dessas rotas.

## Validação dirigida

1. `cargo test --offline --locked --manifest-path native/Cargo.toml --test region_seed`
   (5) e com `--features region-playback --test region_playback` (3). Sem a
   feature o segundo alvo executou zero casos, descontado do aceite.
2. `node tests/parity/region-stock-maps.mjs` e
   `node tests/parity/region-light-languages.mjs`. Em native/ui, Cargo com
   `--features detail-scene --lib -- render::stock_gpu::maps::tests localization::tests`
   (3). Conferidos bytes do ruído, quatro grades, entradas inválidas e índices.
3. Reproduzir [27](ILUMINACAO-PAUSA-RUST.md) substituindo light por material
   na coleta, comparador e variável de fluxo. Run-71 DX12, run-72 Edge WASM
   em WebGPU paisagem e WebGL2 retrato (adaptador WebGPU ausente).
4. Regressão do seletor compartilhado. Em pasta nova de `region-fields` com
   `OFICINA_REGION_POINTER=1`, rodar `region-fields.cjs --prepare` e o teste
   `region_fields` de native/ui com `detail-scene`. Run-71 passou. Conferidos
   os 48 estados nativos de abertura, teclado, fechamento e hashes de alturas
   pelo contrato de `region-pointer-check.cjs` em clássico e nos dois tablets.
5. Se houver regressão, isolar o lote e reproduzir o controle em `16ca3ba`.
   Sem novas dependências ou alteração no legado.

| Artefato | SHA-256 |
|---|---|
| region-tablet-material/reference/report.json | `e726c5377045a40d42900140d654128f2e09ea8f213fabfce82f9c2c094e0d58` |
| material-all-native.json | `1560ae1bbe6fcc9e7f9f7fc94b01d83b53dce90e1524b3d284359cac1ba7f836` |
| material-landscape-web.json | `bd10eadfb24b27da0b0c284235bb7f2b5a96ef98be6b4c626b2be5b98d0e4dc6` |
| material-portrait-absent.json | `54f390913f5dd65fea466eed1d74dabb286fcdee28a140bd368fb47d66b0fa9a` |
| detail_web_bg.wasm | `d8e16d0815575b8bfab6b1239408cf44c00ba435ffd256dda0df5fbe828c9f22` |

31/12 UTC−3. Entre 18h51min44 e 18h58min12 cerca de dois minutos dos
seis e meio coincidiram com compilação, execução ou comparação (cerca de um
terço). A conta inclui a regressão de seletor e exclui a coleta em paralelo.
A ordem dos testes pode variar. Não somar tempos dos dois alvos concorrentes.
