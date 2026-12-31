# Clique no comando de Faceamento · F1/F3 parcial

[Antes do clique, 1:1](evidencia/Oficina-CAM-131-Calcular.png) · [Controle da main](GERAR-F0.md) · [Comparador do Worker](PREVIA-RUST.md) · [Validação de entrada](VALIDADE-F0.md)

## Resultado dirigido

Na referência fe9df17bdc9875d3366f924650b79fb10d4da0c5, o texto pt-BR é um nó único com seta. Usar a Segoe UI Bold local de 12 px conforme o navegador. O componente egui expõe a função de botão e usa o retângulo medido. A tela reduzida de ensaio só contém a linha e o botão. O adaptador recebe o restante do pedido resolvido, com o diâmetro anterior de 4 mm. A entrada do usuário substitui o diâmetro. Os bytes esperados ficam fora do editor. Os idiomas, o restante do painel, o estado transitório durante o cálculo e a cadeia integral de foco não estão qualificados.

- Windows nativo fora da tela, egui_kittest e wgpu, nove casos independentes em três formatos. Deslocamento do ponteiro, clique, Ctrl+A, entrada, Tab e clique em Calcular. A simulação do evento de texto não é teste de teclado físico.
- Edge 159, eframe com WebGPU e com a API ausente usando GL, três formatos e três casos por sessão, 18 verificações. No clássico o ensaio usa mouse, nos tablets toque emulado. Cada nova digitação invalida a prévia anterior. O comparador verificou saída vazia antes do próximo clique.
- Ø 6,5 e 1/4 in geraram as transferências de 22.605 bytes bit a bit iguais às do comparador de referência, incluindo 293 fragmentos. O rascunho de 6,35 usa o resultado de edição como oráculo numérico. Os dois pedidos de referência só diferem no diâmetro. A transição entre operação salva e edição continua pendente.
- 1/0 recusado pelo comando com a mensagem de Faceamento da main e zero bytes. A mensagem foi verificada no estado, sua apresentação visual permanece aberta. Nenhuma saída de máquina, simulação ou salvamento foi acionado.

## Controle visual estrito

Recortes da tela real antes do clique, em pt-BR, DPR 1, foco em Número de cortes. As regiões são separadas e preservam sua escala. A bancada usa o posicionamento de três tamanhos medidos. Nenhuma inferência sobre os demais breakpoints. Cada célula informa a contagem de pixels RGBA diferentes no editor e no botão. Mesmo texto, fonte e tamanho declarados não asseguram rasterização idêntica.

| Janela | Windows | WebGPU | GL |
|---|---:|---:|---:|
| Clássico 1440 × 900 | 1467 / 517 | 1467 / 529 | 1467 / 529 |
| Paisagem 1024 × 768 | 1541 / 517 | 1715 / 529 | 1715 / 529 |
| Retrato 768 × 1024 | 1541 / 517 | 1713 / 530 | 1715 / 530 |

**Teste visual reprovado.** Tratar especialmente glifos, espessura, setas, foco, cursor e bordas. A variação do retrato observada na própria referência ocorre depois do clique e não autoriza desconto de pixels aqui. Nenhum candidato aprovado. Voltar ao canal atual em qualquer divergência.

SHA-256 em artifacts/131/command.

- report.json · `6afc14e02231deba7cb642eca94dc7ed3b6424de3c657f5e67cbee73c25e6fe5`
- pixels.json · `f3bb1e84358556d56954e6432b6d10b938d2ee80d4f31e12b1a05095743dca21`
- Oficina-CAM-131-Calcular.png · `25b8998970d57a57ee7764d8abc26829c04e52f9120d8d6c599613f04f2024db`

## Módulos e reprodução

native/ui/src/generate.rs expõe somente a ação egui. examples/command_support mantém o editor de teste e consome a mesma projeção de Faceamento que a bancada de GPU. examples/command_web e tests/command adaptam a entrada por alvo. Não há novo serviço de projeto ou NC. Manter as fontes no host de teste. Não distribuí-las com o aplicativo.

Com o ambiente de [ENGENHARIA](ENGENHARIA.md), os arquivos do [controle](GERAR-F0.md) e do [Worker](COMANDO-F0.md) presentes, executar na raiz.

```powershell
node tests/parity/command.cjs --prepare
cargo test --locked --offline --manifest-path native/ui/Cargo.toml --test command
cargo build --locked --offline --manifest-path native/ui/Cargo.toml --example command_web --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir artifacts/131/command --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/command_web.wasm
node tests/parity/command.cjs
& ./tests/parity/comparison-command.ps1
```

A última etapa falha por qualquer pixel divergente. Manter o código de saída e os ativos originais. A cena, os comandos, o projeto e a segurança da sequência ainda exigem validação integrada.
