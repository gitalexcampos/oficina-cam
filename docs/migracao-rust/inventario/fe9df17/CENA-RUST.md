# F1 · Modelo e trajetórias XYZ com wgpu

**Aceite visual bloqueado.** [CENA-F0](CENA-F0.md) é o oráculo da main fe9df17bdc9875d3366f924650b79fb10d4da0c5. Mesmo exemplo sintético, câmera, escala 1, pt-BR, faceamento Ø 6,5 mm. Primeiro corte reproduz os parâmetros da câmera e as transferências do navegador em uma superfície fora da tela. A geometria sai dos triângulos f64 do projeto de referência e a seleção é a capturada. Os 293 segmentos da prévia vêm do registro da main. A candidata não lê as imagens esperadas. Não há aqui janela completa, teste de velocidade, cálculo de ligações, simulação de remoção ou saída para máquina.

## Imagens sem redimensionamento

As quatro posições mostram a referência Edge, Windows Vulkan, WebGPU e WebGL2 sem API WebGPU. Sobreposição de duas camadas transparentes num fundo uniforme de inspeção. O teste compara as camadas isoladas antes dessa montagem. Os tamanhos na legenda são do canvas e da janela de referência. Tablet emulado no Windows.

- [Clássico 1440 × 900](evidencia/Oficina-CAM-131-3D-classic.png) · SHA-256 `329027eecf142a55496d8f3c1b333079da5efcfa4d7ca0f78472f0cd166bb26d`
- [Paisagem 1024 × 768](evidencia/Oficina-CAM-131-3D-landscape.png) · SHA-256 `193bc75ad6e4c72645423933d3fc57932920190c45bd976a6874a759cccb689b`
- [Retrato 768 × 1024](evidencia/Oficina-CAM-131-3D-portrait.png) · SHA-256 `a895e36759c5fde2ea14739a0466a505145ee1cbc51e15e8e2ba63d3995f8253`

## Verificação direta

1. Preparar as referências de [CENA-F0](CENA-F0.md) e [COMANDO-F0](COMANDO-F0.md), os caminhos de [ENGENHARIA](ENGENHARIA.md) e a CLI wasm-bindgen 0.2.131. Manter os dois targets e a pasta de evidências fora da distribuição.
2. Na raiz, criar artifacts/131/gpu-layers e usar os manifests travados.

```powershell
cargo build --locked --offline --manifest-path native/ui/Cargo.toml --example scene --features scene
cargo build --locked --offline --manifest-path native/ui/Cargo.toml --example scene_web --features scene --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir artifacts/131/gpu-layers --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/scene_web.wasm
node tests/parity/gpu-layers.cjs
```

3. O código de saída é 1 se qualquer pixel divergir. A opção --measure só coleta diagnóstico. Usar tests/parity/comparison-3d.ps1 com OFICINA_UI_EVIDENCE apontando para artifacts/131 para gerar as pranchas. Não atualizar referência ou aceitar mudanças no escuro.
4. Resultado reproduzido em duas execuções, uma estrita, com SHA-256 de report.json `91d4baefbf80b7cebe0bfaf780f3889b37562fe24515da7f814861e9b69a5a7d`. Valores por célula em pixels diferentes de modelo inicial, modelo com prévia e trajetória. Comparação por pixel RGBA pré-multiplicado. Qualquer canal diferente conta. As duas últimas colunas contam pixels com cobertura que desapareceu ou surgiu nas nove comparações de cada rota.

| Rota observada | Clássico | Paisagem | Retrato | Faltam | Extras |
|---|---|---|---|---:|---:|
| Windows Vulkan | 8 / 2 / 5 | 2 / 3 / 3 | 7 / 0 / 8 | 3 | 0 |
| Edge WebGPU | 22 / 18 / 7 | 16 / 9 / 12 | 27 / 4 / 11 | 8 | 2 |
| Edge GL sem navigator.gpu | 0 / 0 / 5 | 0 / 0 / 3 | 0 / 0 / 8 | 3 | 0 |
| Edge GL adaptador nulo | 0 / 0 / 5 | 0 / 0 / 3 | 0 / 0 / 8 | 3 | 0 |
| Edge GL requestDevice recusado | 0 / 0 / 5 | 0 / 0 / 3 | 0 / 0 / 8 | 3 | 0 |

45 camadas não vazias. Soma de 212 diferenças, incluindo as rotas repetidas. Edge 159.0.4402.78, WebGPU disponível de fato. As indisponibilidades foram injetadas na bancada. Nos três retornos GL, limites compute-x=0 e storage=0. Os passes usam vértices, instâncias, profundidade ou stencil e MSAA 4×. Na recusa do dispositivo, o adaptador de teste descarta o canvas e tenta de novo com GL. A leitura em GL aguarda o fence com poll em quadros posteriores.

A primeira trajetória clássica em Vulkan teve 40.468 diferenças. Reproduzir a origem inferior do framebuffer WebGL antes de inverter as linhas de leitura reduziu para cinco. A referência permanece inalterada. No GL sem API, os 16 pixels de trajetórias diferem por 60 em alfa, valor compatível com uma amostra de quatro no passe de corte. A causa exata segue em investigação. Não há tolerância aprovada.

## Pendências

- WEB-G01 a WEB-G03 parciais. Faltam composição com egui e sobreposições, câmera controlável, seleção, temas, rotativo, volume, movimento e medições. WEB-G04 e WEB-G05 abertos. Queda de dispositivo no meio da edição, navegadores sem GL2, Android e iPad reais não são cobertos.
- Verificar a ordem dos fragmentos e sua origem a partir da operação em Rust, independentemente da GPU. Bloquear promoção se houver diferença, perda da edição ou necessidade de reduzir o detalhe. Manter a PWA e o produto atual.
- Para reverter, não carregar a feature experimental scene. Fontes e suítes anteriores ficam intactas.
