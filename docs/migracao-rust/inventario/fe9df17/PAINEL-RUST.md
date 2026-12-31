# Painel Projeto · interação no egui

[Controle da main](PAINEL-F0.md) · [Salvar e enquadramento](SALVAR-RUST.md) · `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

## PAINEL-01 a 04

- [x] Abrir pelo botão vertical, recolher pelo botão “‹” em 279,100 com 44 × 44 pixels, aguardar e reabrir. O nome acessível é “Recolher painel”. Testado com ponteiro no Windows egui_kittest fora de tela e toque emulado no Edge com WebGPU e WebGL2. DPR 1, pt-BR e as duas orientações. O botão só faz parte desta bancada no estado calculado, adicionado e ainda sem arquivo. Não habilita um segundo salvamento.
- [x] Conferir área de desenho aberta e recolhida nas seis combinações e a projeção na reabertura. A imagem da candidata antes e depois de reabrir foi idêntica nas seis. O Windows verificou o documento da operação, mudança e retorno das guias. O Edge conferiu seleção, inclusão e transferência da prévia em cada uma das três posições. O hash de JSON de caminhos da main é de outra representação. A equivalência da transferência é verificada pela bancada de inclusão, sem confundir os dois hashes.
- [x] Os três casos Windows de Salvar com transporte em memória e os seis do navegador com download e recuperação foram repetidos por dependência direta de foco, painel e área de cena. A janela clássica não tem esse comando de recolher.
- [ ] As 18 imagens diferem da main. O botão de recolher apresentou 34 pixels divergentes, e a aba fechada teve 491 a 539. O ensaio do lote de 24 imagens de Salvar também continua reprovado. Eventuais diferenças temporais do realce de toque permanecem sem aceite. Não houve ensaio físico, validação com leitor de tela ou qualificação de outros estados.

## Reprodução local

Usar o ambiente e os comandos de [Salvar](SALVAR-RUST.md) numa cópia de ensaio limpa, com os arquivos da repetição da F0 e a saída de wasm-bindgen em `artifacts/131/save-dock`. A opção `--save` passa a verificar o ciclo antes de cancelar e confirmar o download. Conferir `node tests/parity/dock-check.cjs --measure`, seguido de `node tests/parity/dock-check.cjs` e `node tests/parity/save-diff.cjs` sem a opção de medição para o aceite estrito. Nenhuma mudança do cliente distribuído. Retorno à bancada anterior no commit local `c082575`.

| Evidência no diretório do lote | SHA-256 |
| --- | --- |
| report.json | `a013457f514f3623944280dc37af294b8c2776fd2a99d202d5040d11c50f749c` |
| cycle.json | `a8ca6eae5133e6f683609eb2bccc0e89a4c7173e2cd4ec2ea39646aad3f76452` |
| diff.json | `8f272727c43407e2aaec873dfb531394066cbeb8acea91a17f8939ffd779db66` |
