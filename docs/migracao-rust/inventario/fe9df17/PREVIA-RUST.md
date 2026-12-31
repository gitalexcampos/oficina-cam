# Pedido real de Faceamento até o buffer de desenho

[main fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Comando](COMANDO-F0.md) · [Cena](CENA-RUST.md)

## Escopo e bloqueios

O modo --from-command envia ao Rust os 48 campos resolvidos do Worker, as dimensões e a identificação do recorte. Rust valida os parâmetros, gera faixas, projeta o movimento linear na precisão de três casas, divide a visualização na envoltória da matéria-prima e preserva os ordinais. Câmera, seleção, cores, larguras e estados da GPU vêm de F0. Os resultados e imagens esperados ficam só no comparador. Sem a opção, o modo anterior continua lendo segmentos capturados.

O subconjunto requer peça XYZ única, fresa plana, origem identidade no topo do modelo, sem margens laterais de bloco, zigue-zague em um só percurso e uma camada. A bancada confirma na referência entrada e retração em Z seguro, sem ligações especiais nem remoção de pontos. A integração futura terá de provar essas pré-condições por conta própria. Não há simulação de remoção, tempos, autorização de usinagem, G-code Rust, editor ligado à cena ou escrita de projeto.

## Comparações

- [ARQ-3D7C49FC54F2](TESTES-F0.csv), tests/auto/ui/path-display.test.mjs passou. Os cinco testes de native/tests/path_preview.rs passaram. IDs das asserções estão junto aos casos. Incluem cruzamento, entrada, tangência, fronteiras, amostragem e índices repetidos. A entrada já distingue avanço, entrada e deslocamento. Identificação de rampa, limites dinâmicos inválidos, outras operações, G54 não trivial e simulação completa continuam abertos.
- Em native/src/render/face_preview.rs passou o teste de arredondamento dirigido que inclui ±0,0625 e ±1,2345. Conservar as regras de Number(x.toFixed(3)), inclusive nos empates.
- Seis capturas, Ø 6,5 no rascunho e Ø 6,35 após edição em três formatos. Windows, WebGPU e três retornos para GL. **30 comparações exatas**. Por caso, 147 movimentos e 293 fragmentos com coordenadas f64, categorias, ordinais e bytes de vértices f32 idênticos. SHA-256 da transferência de teste incluindo cabeçalho para rascunho `92d4d6b314a9f4b1bbce4a537bcc9d334a4235fa8d05013f754628ad8b382418` e edição `83e2641af4f16ff68aa91947eb582c6b440ed7287f81d19fae5b81eb6415fbe4`.
- A imagem de rascunho Ø 6,5 foi renderizada de novo em cada formato. As 45 camadas reproduzem os hashes obtidos com os segmentos capturados. **O teste estrito falha** pelas mesmas 212 diferenças acumuladas diante da main. Os bytes da edição 6,35 foram comparados sem reivindicar imagem dessa edição.
- Duas execuções, uma estrita, relatório local artifacts/131/gpu-command/report.json SHA-256 `7200a9474315e0ce5e0a0f91b2bc961c4eb6ff399d4ff68436dace225c346bff`. Tablet emulado no Edge em Windows. Retorno ao modo anterior de diagnóstico sem troca do produto.

## Reprodução

Cumprir [CENA-RUST](CENA-RUST.md), incluindo o relatório da reprodução das camadas. Recompilar os exemplos conforme ali descrito. Não regravar oráculos.

```powershell
node tests/auto/ui/path-display.test.mjs
cargo test --manifest-path native/Cargo.toml --locked --offline --test path_preview
cargo test --manifest-path native/Cargo.toml --locked --offline --lib render::face_preview
wasm-bindgen --target web --out-dir artifacts/131/gpu-command --no-typescript native/ui/target/wasm32-unknown-unknown/debug/examples/scene_web.wasm
node tests/parity/gpu-layers.cjs --from-command
```

O último comando deve bloquear enquanto houver diferenças. --measure serve só para diagnóstico. Não há tolerância aprovada.
