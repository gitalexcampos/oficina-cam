# REG-ZERO-32 · Continuar depois de Inspecionar acabamento

Código testado `640036c6b55b2f761486f585414f1a67656fd516`. Main `fe9df17bdc9875d3366f924650b79fb10d4da0c5` confirmada novamente. Mesmo exemplo, recorte e perfis de [29](ACABAMENTO-PAUSA-RUST.md). Sem fechamento de F0 ou distribuição.

**Lacuna de porte de 29 e 31.** A preparação original recebia os avanços lineares da montagem só no primeiro cursor de 288². A reconstrução usava dois movimentos, com cobertura até 7,5366689552894925 s. Isso impedia oferecer 100 ms após o primeiro contato da grade 576². O critério de segurança foi mantido.

- [x] `native/ui/examples/detail_support/pause.rs`, `timeline/sampling.rs` e `timeline/assembly.rs`. Vincular os 28 avanços lineares da entrada verificada à própria montagem. Na reconstrução do bloco inteiro em Detalhada ou Acabamento, validar os intervalos novamente antes da busca. Não transferir estoque, reconhecimento, relógio ou alerta entre grades. Sem extensão automática para uma região de mesmo tamanho, outra origem, operação ou máquina.
- [x] O produtor confere os segmentos e perfis até o arco 31 e os movimentos 3 a 30, contínuos até 8,02057039958589 s. O arco fica fora. O driver recebe os avanços de entrada, posições reais de toque e tempos do host. Não recebe o ponto de parada ou estoque esperado.
- [x] Primeira parada a 7,4767566064376565 s. Um único toque em Continuar a 1× reconhece somente aquele contato. No primeiro quadro o cursor não avança. No seguinte há nova pausa de haste contra estoque, sem reconhecimento da nova colisão. A revisão de estoque muda de 3 para 4 e a remoção de 147,29899529558963 para 147,77237444292564 mm³. A versão de cálculo fica em 7.
- [x] DX12 nas duas orientações e WASM no Edge em WebGPU paisagem e WebGL2 retrato sem adaptador WebGPU. Dezesseis estados, 331.776 alturas por publicação, nove rótulos. Dos 27 campos por estado, quatro coordenadas do botão não foram coletadas no início da reprodução e no primeiro quadro. O relatório as indica em `unverified`. Nas duas paradas há medida completa e oito pares de capturas no total. Conferidas a localização e a legenda de Continuar após reconstruir e o novo alerta. O brilho do botão sob o ponteiro difere.
- [x] Regressão dirigida adicional em retrato WebGL2, mesmos binários. O caminho de [31](RESULTADO-FINAL-PAUSA-RUST.md) voltou a 288² e parou no contato correto em 7,489671661338473 s. Dez estados sem alteração dos critérios originais.
- [ ] O segundo contato ainda está no movimento 2. Esta prova não percorre os 28 avanços anexados nem autoriza extrapolar ou reconhecer nova parada na bancada. Faltam programa completo, demais velocidades, casos de suspensão do worker nesta grade e aparelhos reais. Próximo recorte em modo clássico.

| Orientação | Instantes do host em ms | Segunda parada em s | Fração local |
|---|---|---|---|
| Paisagem | 2227,83 e 2244,3 | 7,483559431148115 | 0,3504375625188203 |
| Retrato | 2227,266 e 2243,8 | 7,483559431157191 | 0,3487311474262853 |

## Testes e retorno

1. Passaram três testes de `cargo test --offline --locked --manifest-path native/Cargo.toml --features region-playback --test detail_seek -- explicit_resume_is_bounded_and_rewind_forgets_acknowledgment only_contiguous_straight_feeds_before_playback invalid_input_or_missing_contact_never_extrapolates`.
2. Preservar a referência gerada por `tests/parity/region-tablet-finish-resume.cjs`. Seguir preparação de [30](VISUALIZACAO-PAUSA-RUST.md), inclusive a malha e os arquivos de movimentos. Adicionar `node tests/parity/region-tablet-finish-resume-check.cjs --prepare`. Usar OFICINA_LIVE_PICKER=finish-resume com os mesmos alvos e driver. Comparar com `--measure` e incluir `--web-samples` no Edge. Não inferir quadros ausentes.
3. Em caso de falha, isolar a extensão de grade e usar `abfb7a2` como controle. A falta de dados suficientes deve manter a retomada indisponível. Sem alterar a segurança, o legado ou o perfil de produção.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-tablet-finish-resume/reference/report.json | `c5f9a4e8059e80904d6351b2f0614019e3c718d625934d4afe696a97fbcdfa38` |
| region-live/run-80/finish-resume-all-native.json | `93e8e24c5f64fb3a655b59825d38bd32a4ff84926b4178b33d33ecfe73b6b7e7` |
| region-live/run-81/finish-resume-landscape-web.json | `2ed2ec443a1bcf7d0eda35ae6fb2a0c4cd258da8244f329b10dd4c1951b41c66` |
| region-live/run-81/finish-resume-portrait-absent.json | `bc7e530df52096a4a45d845db0ae09df7e768164cb5e6c1c25e647aeea03ef6f` |
| region-live/run-81/detail_web_bg.wasm | `9c197facf1a36b1d64edaaef1860f52ac483c9aeed0f6d9c29882917fcea1b9a` |
| region-live/run-81/end-portrait-absent.json | `620c484eac7a8e8db982d8fa005dd869e808031223f2fa4fbdf833fde707119f` |

31/12 UTC−3. Cargo 2,36 s nativo e 3,75 s WASM. Replays principais de 22h37min01 a 22h37min45, cerca de 44 s com sobreposição. Regressão web e geração de pares em separado. Entre 22h16 e 22h39, as janelas registradas dos ensaios principais de 29–32 somam cerca de 3 min e 15 s depois de descontar a sobreposição. É um limite inferior, que exclui parte das coletas, compilações, medições e inspeção visual. Não inferir o tempo de edição por subtração.
