# Preparação independente de P15 · SpaceMouse

[Rotas](ROTAS.md) · [Câmera](VISTA.md) · [Dados e hashes](DISPOSITIVO-PAINEL-DADOS.json) · [Execução](EXECUCAO.md)

Em 01/01/2027, a F5 continua aberta. O lote porta a lógica independente de equipamento,
sem iniciar formalmente outra fase. A câmera altera apenas a vista. A bancada não abre
projeto nem libera cálculo, simulação ou saída de usinagem.

| Marco | Revisão |
|---|---|
| JavaScript congelado | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa em `experiment/131-rust-paridade` | `d6f203627073e862ee705fd1a22f4f8a3638c2dd` |
| Controlador, interface e provas | `bd265f73b9c3950734f50c9af44f01fc04e40142` |
| Mensagens e vista inválida | `895d9c576d305eb74ef8f3855864666b5dfe57d4` |

## Responsabilidades

- [Sessão](../../../../native/src/editor/space_mouse/session.rs) e
  [leituras](../../../../native/src/editor/space_mouse/data.rs) portam
  `src/ui/spacemouse.js` (ARQ-A3570755A5B9). O host fornece disponibilidade,
  limites atuais, foco e eventos. Uma identidade opaca acompanha cada conexão.
  Respostas antigas de criação fecham a instância antiga. Dados atrasados não
  movem a câmera. As leituras conservam a última cópia válida, mas uma nova conexão
  exige matriz e caixas válidas no instante da tentativa. A folga de ortogonalidade
  de 0,005 no controlador preserva a verificação separada de 0,001 na câmera.
- [Conexão automática](../../../../native/src/editor/space_mouse/automatic.rs) porta
  `src/ui/spacemouse-auto.js` (ARQ-B1ACDFE13534). A preferência usa a chave
  `oficina-cam.spacemouse-auto.v1`. Somente a cadeia `false` desliga a opção inicial.
  Desmarcar cancela uma tentativa em andamento e mantém uma sessão pronta.
  Desconectar desativa a opção e encerra a sessão. O host interpreta `Action`,
  agenda a nova tentativa de 1.000 ms quando solicitada e devolve o identificador
  correspondente. A consulta de permissão, o relógio, o armazenamento e o transporte
  permanecem externos ao controlador. Sem autorização prévia na web, o aviso solicita
  a ação explícita de conexão. Uma página encerrada descarta respostas pendentes.
- [Integração da câmera](../../../../native/ui/src/navigation/device.rs) reutiliza
  `Scene`, `Navigation` e `Focus`. A identidade da sessão e as condições da tela
  regulam o movimento e o pivô. O [painel egui](../../../../native/ui/src/space_mouse.rs)
  segue `initSpaceMouseControls` de `src/app/app.js`. Expõe as ações de conexão,
  desconexão, preferência, créditos e licença. Mensagens de estado e aviso manual usam
  anúncio discreto de acessibilidade. O host deve resolver a licença empacotada.
- O [adaptador de teste](../../../../native/ui/examples/device_support/mod.rs) interpreta
  as ações com objetos em memória. O executável e o módulo WASM recebem apenas entradas.
  O comparador consulta os resultados de referência separadamente. Não há SDK no Rust,
  chamadas ao serviço 3DxWare, gravação de preferências ou solicitação de acesso à rede.

## Provas dirigidas

| Referência | Prova do porte | Resultado |
|---|---|---|
| `tests/auto/ui/spacemouse.test.mjs` | [Dados](../../../../native/src/editor/space_mouse/data.rs), [sessão](../../../../native/src/editor/space_mouse/session_tests.rs) e [câmera](../../../../native/ui/src/navigation/device.rs) | Validação, cópias, foco, leitura atual, atraso e cancelamento |
| `tests/auto/ui/spacemouse-auto.test.mjs` | [Cenários](../../../../tests/parity/device/oracle.mjs) e [comparação](../../../../tests/parity/device/verify.mjs) | 25 cenários desktop e 14 web, repetidos em cada alvo |
| `src/app/app.js` e `translateText` | [Painel](../../../../tests/parity/device/panel.mjs) e [teste nativo](../../../../native/ui/tests/device.rs) | 70 cliques e 40 eventos por alvo em dez idiomas |
| `initSpaceMouse` com `createSpaceMouseCamera` | [Giro e retomada](../../../../tests/parity/device/resume.mjs) | Quatro voltas por alvo, 148 leituras, 96 quadros aplicados e 24 mensagens descartadas |

1. Passaram os dois arquivos Node de referência, 18 testes de câmera, dados e controle
   em Rust, dois de navegação e um teste agrupado do painel nativo. Nos 39 cenários,
   Windows e WASM no Edge receberam, cada um, 272 eventos. Os 13 campos de cada um
   dos 311 estados coincidiram exatamente com JavaScript, inclusive erros, temporizadores
   e efeitos de foco. O teste `early-focus` reproduz um erro do primeiro porte. Um evento
   de foco com documento inativo não basta para liberar movimento quando só o estado
   do documento é atualizado. O teste Rust falhou antes da correção e passou depois.
2. Em cada volta, a desconexão precede o quadro 13 e o diálogo precede o 19.
   As matrizes válidas entregues fora de hora mantiveram o estado completo inalterado.
   Depois da reconexão o cliente antigo não mudou a vista. Foram 24 edições e 72
   enquadramentos por volta. Limite numérico de 10⁻⁷ para matriz, vista, volume,
   pivô e projeção. Maior diferença para JS de 2,05 × 10⁻¹² no Windows e 4,55 × 10⁻¹³
   no Edge. Fechamento da volta em até 1,04 × 10⁻¹² e 9,67 × 10⁻¹³, respectivamente.
   As áreas foram 2300 × (1757 / 1,5), 860 × 570, 768 × 1024 e 1024 × 768.
3. O teste de interação usou egui_kittest no Windows e cliques sobre o canvas egui/wgpu
   no Edge com WebGL e renderização por software. O roteiro de 860 × 600 compara
   as 11 entradas de texto, estado traduzido, botões disponíveis, aviso manual,
   preferência e ação de licença. O catálogo compartilhado cobre as 10 chaves fixas
   traduzíveis e as 12 mensagens nos dez idiomas. A prova complementar conferiu 120
   anúncios renderizados por alvo e o aviso manual. Inclui a vista inválida, que
   impediu qualquer tentativa de conexão. A atribuição de 3Dconnexion permanece
   no original. A bancada nativa passou a carregar as fontes de teste do editor para
   o cirílico e Microsoft JhengHei para chinês tradicional. A comparação do atraso
   lê o número exato independentemente de o JSON trazer `15000` ou `15000.0`.

## Reprodução

Rust e Cargo 1.101.0, Node 24.21.0, egui e eframe 0.38.1, wasm-bindgen 0.2.131,
playwright-core 1.66.1 e Edge 159.0.4402.78. Sem dependências novas. Para a revisão
testada ou seu checkpoint documental, usar os artefatos preservados e executar da raiz.

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node --test --test-concurrency=2 tests/auto/ui/spacemouse.test.mjs tests/auto/ui/spacemouse-auto.test.mjs
node tests/parity/device-check.mjs
```

O [verificador](../../../../tests/parity/device-check.mjs) confere as revisões, o isolamento
e os hashes. `--record` criou cada JSON uma única vez, sem sobrescrita. A pasta inicial
`artifacts/131/device-01` foi preservada. A [prova inicial de 38 cenários](DISPOSITIVO-DADOS.json)
usou `artifacts/131/device-02`. A prova atual usa `artifacts/131/device-03` e o mesmo destino
Cargo para o executável nativo. O hash anterior do executável é histórico.
Para recompilar, usar o ambiente e as variáveis `$ui` e `$bind` de
[Reprodução do editor](F5-EDITOR.md#reprodução). Preservar os binários registrados
e definir uma nova pasta de saída para `$destino` em uma reconstrução separada.

```powershell
$core=@('--manifest-path','native/Cargo.toml','--target-dir','native/ui/target',
 '--config','profile.dev.debug=0','--config','profile.dev.incremental=false','--offline','--locked','-j','1')
cargo test @core --lib -- editor::space_mouse::
cargo test @ui --lib -- navigation:: space_mouse::
cargo test @ui --test device -- --test-threads=1
cargo build @ui --example device_probe
cargo build @ui --example device_web --target wasm32-unknown-unknown
& $bind --target web --no-typescript --out-dir $destino native/ui/target/wasm32-unknown-unknown/debug/examples/device_web.wasm
```

## Limites

P15 continua pendente no cliente completo. Falta conectar os adaptadores de plataforma
e verificar permissões, foco e temporização reais, armazenamento, abertura da licença,
SDK 3DconnexionJS 0.8.1 e distribuição com os créditos, driver, hardware, instalação,
tablet físico e retomada em uso real. A bancada apenas conta o pedido de abertura da
licença. Os testes Node de origem usam dublês de transporte. Não houve atuação física.

A prioridade volta às 33 divergências de F5, preservando as
[cinco decisões de revisão](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes).
P14 conserva uma frente independente de arrasto, zoom, redesenho e seleção.
