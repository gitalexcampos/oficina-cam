# Preparação independente · P14, P15 e P51

[Rotas](ROTAS.md) · [Dados e hashes](VISTA-DADOS.json) · [Execução](EXECUCAO.md) · [Fases](FASES.md)

Em 01/01/2027, com a F5 aberta, a navegação foi isolada dos cálculos CAM. O componente
recebe a vista, os limites visíveis e os eventos de câmera. Não precisa de trajetórias,
documentos, habilitação de saída ou acesso ao serviço local. Este lote não abre outra fase.

| Marco | SHA |
|---|---|
| JS congelado | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa em `experiment/131-rust-paridade` | `ae689797ada11347989d2beee5f5cfc15a2d5367` |
| Código, painel e comparação | `fc43c2dc68a5cf13d8224871d7693cf6a4eb45be` |
| Roteiro complementar de giro, com os mesmos binários | `c2b614c9e3c6cf547b0a32181436c18a4a71940c` |

## Componentes compartilhados

- [Câmera](../../../../native/src/editor/space_mouse.rs) porta `src/ui/spacemouse-camera.js`
  (ARQ-4B395ACB8CB3). Reutiliza `Camera`, `Preset::Fit`, a base de `Rotation` com Y da tela
  invertido e o mesmo `Frame` usado para projetar as guias. Preserva o pivô, a profundidade,
  os polos, o giro livre, a escala ao girar e o zoom entre 0,25 e 20. Matrizes em colunas
  e volumes ortográficos em mm. Dados inválidos não emitem edição de câmera.
- [Navegação](../../../../native/ui/src/navigation.rs) aplica as condições de foco de
  `src/ui/spacemouse.js` e `src/app/app.js`. O host ainda precisa identificar o cliente atual,
  sua prontidão e os estados ativos. Uma atualização aceita, mesmo idêntica, notifica uma vez.
  Ajustes intermediários de `frameOnly` não são apresentações. Os controles de topo, lateral,
  isométrica e ajuste usam as chaves e o catálogo do cliente. O Ajustar da barra conserva
  o pivô do dispositivo. O comando Fit do dispositivo limpa o pivô e a profundidade.
- [Redesenho](../../../../native/src/editor/redraw.rs) porta `src/ui/camera-redraw.js`
  (ARQ-C0F1E7F44EF7). Desenha o primeiro estado de uma série e conserva o último até o
  quadro pendente. Seleção pode antecipar esse desenho. Uma apresentação intermediária
  consome a pendência. A identidade do pedido evita que uma chamada cancelada consuma
  um quadro novo. O progresso conserva o último texto e o maior valor finito, inclusive
  durante suspensão. O host continua responsável pelo relógio e por limpar as camadas
  ao cancelar, mesmo sem quadro pendente. Eventos do dispositivo usam o fluxo de
  enquadramento e notificação acima, independente do agendamento de arrasto.

## Prova dirigida

[Oráculo da câmera](../../../../tests/parity/view/camera-oracle.mjs) ·
[Barra](../../../../tests/parity/view/screen-oracle.mjs) ·
[Comparação](../../../../tests/parity/view/verify.mjs) ·
[Teste nativo](../../../../native/ui/tests/camera.rs).

1. Windows e WASM no Edge 159.0.4402.78 receberam só as entradas de 232 cenários.
   Foram 341 eventos por alvo, com 21 recusas. Conferidos retornos, enquadramentos e edições,
   ângulos, deslocamento, zoom, matriz, volume da vista, pivô e projeção de um ponto.
   Inclui 208 orientações, órbitas, seis enquadramentos, limites e entradas inválidas.
   Erro absoluto máximo observado de 9,10 × 10⁻¹² ou inferior nos dois alvos com limite
   de 10⁻⁷ da referência de câmera. As contagens e as recusas são exatas.
2. No Windows com egui_kittest e no canvas WASM com egui/wgpu no Edge, os dez idiomas
   passaram por 40 cliques e 70 eventos por alvo, incluindo dez matrizes recusadas.
   O teste alternou 860 × 570, 768 × 1024 e 1024 × 768 conforme o idioma. Os estados de
   referência vieram dos quatro manipuladores reais de `app.js` em peça XYZ, X+, sem
   fixações. Nomes e dicas partiram de `index.html` e `translateText`. O teste nativo confere
   vista, pivô, ponto, edição e redesenho. O Edge também compara matriz e volume após
   cada ação. A prova nativa inicialmente detectou uma moldura de 8 pontos do executor
   de testes e ausência de fonte cirílica. A bancada agora confirma o tamanho útil exato
   e usa as fontes do cliente, com complemento para chinês tradicional.
3. [Giro](../../../../tests/parity/view-motion.mjs) reproduziu a sequência de entradas
   angulares de [P51](../../../../tests/parity/f2/rotary.mjs) com quatro vistas XYZ, sem
   executar a bancada rotativa. Foram quatro voltas de 24 quadros por alvo, com uma
   edição e três enquadramentos por quadro. Erros máximos contra JS de 2,05 × 10⁻¹²
   no Windows e 4,55 × 10⁻¹³ no WASM carregado no Node. Ao retornar à vista inicial,
   desvios máximos de 1,04 × 10⁻¹² e 9,67 × 10⁻¹³. Hash SHA-256 das entradas e respostas
   JS `a941301fd44b0f8a1cfcba3d4e053c182019430cf243d794a549acdc9e4df944`.
4. Os dois testes de câmera e sete de redesenho em Rust passaram. O teste de foco
   verificou as doze condições de exclusão e o caso permitido. O teste da barra passou
   pelos dez idiomas. Os três arquivos JS de origem somaram dez testes aprovados pelo Node.

## Reprodução local

Node 24.21.0, Cargo 1.101.0, wasm-bindgen 0.2.131, Edge local, fontes do Windows.
Sem dependência nova. Usar a raiz do checkout e os artefatos conferidos por hash.
O modo `--record` foi usado uma vez na revisão de código, com criação exclusiva do JSON.

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/view-check.mjs
node tests/parity/view-motion.mjs
node --test --test-concurrency=2 tests/auto/ui/spacemouse-camera.test.mjs tests/auto/ui/camera-redraw.test.mjs
node --test tests/auto/core/calculation-timeout.test.mjs
```

Usar `$ui`, `$bind`, `CARGO_HOME`, `RUSTUP_HOME` e `Path` do [roteiro existente](F5-EDITOR.md#reprodução).
A compilação reutilizou o destino local. A pasta de ligações foi `artifacts/131/view-01`.
Para uma reconstrução, preservar os binários e usar uma nova pasta em `$destino`.

```powershell
$core=@('--manifest-path','native/Cargo.toml','--target-dir','native/ui/target',
 '--config','profile.dev.debug=0','--config','profile.dev.incremental=false','--offline','--locked','-j','1')
cargo test @core --lib -- editor::space_mouse:: editor::redraw::
cargo test @ui --lib -- --exact navigation::tests::current_visible_view_without_editors_or_selection
cargo test @ui --test camera -- --test-threads=1
cargo build @ui --example camera_probe
cargo build @ui --example camera_web --target wasm32-unknown-unknown
& $bind --target web --no-typescript --out-dir $destino native/ui/target/wasm32-unknown-unknown/debug/examples/camera_web.wasm
```

## Integração pendente

O ensaio usou dados sintéticos, guias e a barra real em um componente isolado. Faltam a
integração do agendador com o relógio e o progresso do cliente completo, captura e invalidação
das camadas, DPI físico, outros modos, modelo real, seleção e persistência da câmera.
O painel integrado, a instalação e o tablet físico não foram testados. Os itens de
`spacemouse.js` e `spacemouse-auto.js` relativos ao SDK, sessão, estados de conexão,
permissões, foco real, desconexão em giro e retomada exigem prova separada.
Nenhum SDK ou driver foi executado. A licença de 3DconnexionJS e a atribuição continuam
pendentes de verificação na distribuição. Não houve conexão, pedido de acesso à rede
local, simulação, geração de programa nem teste com equipamento.
