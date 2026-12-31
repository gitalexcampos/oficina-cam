# Janela Windows · Faceamento inicial

[Par real de 3600 × 1125](evidencia/Oficina-CAM-131-Janela-Windows.png) · [Referência da main](DPI-F0.md) · [Comandos](CLIQUE-RUST.md) · [Tempo](TEMPO-RUST.md) · [Engenharia](ENGENHARIA.md)

## Evidência da abertura

O exemplo `native/ui/examples/command_windows.rs` abre uma janela Windows nativa do eframe, sem WebView, com o mesmo `CommandProbe` do WebAssembly. À esquerda do par está o HTML portátil da main `fe9df17bdc9875d3366f924650b79fb10d4da0c5` no Edge a DPR 1,25 emulado. À direita está a área cliente de uma janela Vulkan real a 125% nativos, registrada pelo callback de captura do próprio egui. Ambos têm 1440 × 900 pontos lógicos e 1800 × 1125 pixels. Sem imagem do manual, conteúdo da área de trabalho, redimensionamento ou máscara.

Condição medida antes de editar o diâmetro, exemplo XYZ, Faceamento, Ferramenta, 4 mm, 2 dentes, sem foco no campo. A aba original está focada no portátil. A bancada ainda não contém a aba. A geometria da peça, a projeção, o editor, dois comandos e o rodapé são renderizados. O restante continua vazio. A captura da janela prova a abertura. O controle do aplicativo por ferramenta de acessibilidade expirou antes da interação. Não há comprovação de digitação ou clique no processo Windows por essa via.

## Correções exclusivas do porte

- O primeiro executável local (`8d80255`) colocava os dois comandos na posição posterior à edição. Adicionar aparecia habilitado. A referência `03-tool` nos três perfis e a observação sem foco a 125% demonstram que os botões começam 34 px lógicos abaixo e Adicionar começa desabilitado, opacidade 0,35. `src/app/app.js` condiciona a habilitação a resultado, rascunho, edição ou inspeção de fixador, sem trabalhadores ou rotação pendentes. Só o recorte de nova operação XYZ sem concorrência foi transposto.
- O aviso de parâmetros alterados já está presente na referência antes da primeira alteração. A bancada agora conserva o aviso inicial. Em `native/ui/examples/command_support/{operation,mod}.rs` o estado sem edição impede a ativação do botão. O botão habilita depois de editar. A área da cena não mudou com essa correção.
- A régua visual permanece estrita. `tests/parity/windows-diff.cjs` compara os dois executáveis com a mesma captura da referência. Na janela corrigida, 1509009 de 2025000 pixels divergiram. Em Calcular, 917 de 8320, contra 8320 na primeira. Em Adicionar, 1576 de 8320, contra 8317. A vista teve 471463 divergências em ambas. Diâmetro e dentes tiveram 978 e 989 diferenças em 8756 pixels por campo. O teste sem `--measure` retornou 1. Nenhuma tolerância concedida. A textura da cena usa a resolução lógica da bancada e ainda não equivale ao buffer de dispositivo da main a 125%.
- O navegador e o egui_kittest a 100% exercitaram separadamente o clique em Adicionar antes de editar, a edição com Tab e a inclusão após calcular. Em cada tamanho, não apareceu documento ou inclusão quando o botão estava desabilitado. No lote dirigido de Windows em memória, passaram também os casos pendente e inválido. Nos seis casos Edge (WebGPU e WebGL2) passaram seleção, transferência e documento do caso pronto. O controle histórico a 1× de `03-tool` já tinha foco no diâmetro, distinguido no anexo DPI. Não misturar essa diferença com a prova inicial sem foco.
- Permanecem sem qualificação o cálculo direto sem editar, alvo desktop para Salvar, resto do inspetor, controles da cena, teclado real, leitor de tela, gestos, aparelhos físicos, arquivos arbitrários e saídas. Nenhum uso para usinagem.

## Construção e execução

Dependência Windows de desenvolvimento eframe 0.38.1 (MIT ou Apache-2.0), backend wgpu com recursos padrão do eframe desligados. Mesmo lock usado pelo exemplo WebAssembly. Reutiliza egui-winit 0.38.1 e winit 0.30.13. Build offline sem atualização de lock. Sem gravação da janela no perfil ou abertura por arrastar arquivos. O caminho `--initial` fecha a janela após a captura. Sem essa opção, ela permanece disponível até 240 segundos na bancada. Não executar com o recurso de Salvar do portátil. A construção de teste interativa trabalha somente com documentos sintéticos e saídas na pasta local de provas.

Usar em cópia experimental limpa com a preparação de [Tempo](TEMPO-RUST.md), as fontes locais do sistema e as entradas da F0, preservando os diretórios anteriores.

```powershell
cargo build --offline --locked --manifest-path native/ui/Cargo.toml --example command_windows --features inspector-time --jobs 2
& ./native/ui/target/debug/examples/command_windows.exe classic --initial
node tests/parity/windows-diff.cjs --measure
node tests/parity/windows-diff.cjs
```

Para o teste de transição a 1× usar a mesma configuração de [Tempo](TEMPO-RUST.md), com `OFICINA_INITIAL_CHECK=1`, `--initial` nos dois comandos de `tests/parity/command.cjs`, saída de wasm-bindgen em `artifacts/131/initial-check`. Não executar o comparador de 27 casos com este lote reduzido. O retorno é a bancada anterior e os clientes vigentes.

| Arquivo ou resultado local | SHA-256 |
| --- | --- |
| Primeiro quadro Windows inicial | `add41ca29dec48f67b8149e0939b63f2fa5dc95d1f6e9cade805eb156ba28d0f` |
| Janela após alinhar comandos | `abdd6d9b55eebaf3d720bf82cd958efa26752cafa82ed5811ddb1003eb6dabdf` |
| Executável da segunda abertura | `119671fa200d5c872b66709d55af45d5cb1e82924e9575c6bba6982528f1fba6` |
| windows-initial/classic/comparison.json | `29ee2645aa35098bfe656daf80a614546de3261ebc1d3db2c8d0bcf4dd6208a0` |
| initial-check/report.json | `61959835d0651533ec392b0650f4fe24e6f893ed97440b8f3b6f8e001f4d778e` |
