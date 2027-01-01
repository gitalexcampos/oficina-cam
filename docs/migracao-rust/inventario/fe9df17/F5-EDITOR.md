# F5 · Editor de uma operação, montagem e posições indexadas

[Execução](EXECUCAO.md) · [Fases](FASES.md) · [Primeiro lote](F5-OPERACOES.md) · [Dados e hashes](F5-EDITOR-DADOS.json)

**F5 segue aberta.** Conferência local de 01/01/2027 em `experiment/131-rust-paridade`.
Entrada limpa `b430ba3754aabdc21a6f2315c1fa07dfde0b16ec`.
Código testado `ace597dc351c534ea4bc148522bb6ef1d4c6ddd4`.
Referência JavaScript `fe9df17bdc9875d3366f924650b79fb10d4da0c5`.
O registro F4 continua em `38a4f65878c13841f2737078ef2873fe2d8e01f4`.

## Cálculos e comandos de edição

Foram 2.985 comparações em cada alvo, das quais 827 reproduzem recusas. O primeiro lote
conservou os 1.959 casos e todos os hashes por grupo. As 1.026 comparações adicionais incluem
179 recusas. Esses totais misturam consultas, ações, edição, cálculos e entregas tardias.
A contagem de operações distintas continua sendo 18 no calculador e 17 na prova do painel.
A comparação usa o mesmo [comparador](../../../../tests/parity/f5/compare.mjs) e a mesma precisão.
O processo nativo e o módulo WASM recebem só os dados de entrada. O comparador exige igualdade de
números, ordem dos pontos, chaves e mensagens nos campos observados após a serialização JSON.

| Bloco e origem | Casos | Recusas | O que foi conferido |
|---|---:|---:|---|
| P21, FRT-16 · [editor](../../../../tests/parity/f5/editor.mjs) · calculation-jobs e plunge-review | 615 | 4 | Operação nova ou reaberta, número, identidade, percurso, limites, origem e rejeição da primeira entrega durante a tentativa seguinte. A prévia não habilita saída. |
| P17 · [stock-edit](../../../../tests/parity/f5/stock-edit.mjs) · setup-update, app.js e generate | 134 | 25 | Troca de eixo, zero, margens e altura em 17 famílias. Invalidação da prévia e da requisição anterior, com perda de confirmação de desbaste ao alterar o bloco. Duas diferenças adicionais estão abaixo. |
| P24 · [profile](../../../../tests/parity/f5/profile.mjs) · profile-vertical | 15 | 15 | Tentativas de conceder autorização por parâmetros, trabalho, reabertura e dados forjados. A escolha fica na sessão de edição. |
| P30 · [instances](../../../../tests/parity/f5/instances.mjs) · assembly, assembly-targets e assembly-cam | 76 | 21 | Criação, nome, alinhamento, posição, rotação, padrão, substituição, remoção e seleção. Reavaliação de alturas, índices de faces, linhas, furos, guias e marcação de revisão. |
| P33 · [poses](../../../../tests/parity/f5/poses.mjs) · mountRotary, rotary-indexed-limits, rotary-reference e generate | 186 | 114 | Eixos A/B, edição do bloco, reorientação, máquina, limites, G54, repetição e posições de furação. Comandos do JS original com controles mínimos em Node. As mensagens rotativas são comparadas pela chave da referência nos dez idiomas. |

O editor [Rust](../../../../native/project/src/machining/editor.rs) usa `Program`, `PlungeChoices`,
`setup_changed` e a identidade do executor que já existiam. Cada trabalho leva a escolha atual
do programa depois da validação. A escolha não se transfere por um campo do documento.
O evento de 90° apaga o mergulho e exige nova entrada. A troca de diâmetro invalida a prévia.
O número sozinho mantém a prévia no caso de furação plana, como em `app.js`.
Salvar após renumerar não transfere a autorização anterior para o próximo cálculo.
Uma tentativa de entrada vertical em montagem não apaga os campos antes da recusa.

O teste [editor.rs](../../../../native/project/tests/editor.rs) compara diretamente com o JS
uma furação plana e 59 perfis circulares DXF/SVG com escolha explícita, incluindo 32 recusas.
Verifica alcance, profundidade, guias, vizinhos, folga e quantização a 0,001 mm. Os 27 perfis
aceitos têm 204 percursos e 16.702 pontos. A edição de montagem comparou 537 operações e
320 sinalizações de revisão. As posições indexadas incluem 96 resultados de furação,
1.488 percursos e 2.976 pontos. Estes subtotais se sobrepõem às provas dos grupos.

## Entrada pelo painel

O [painel egui](../../../../native/ui/src/operation_editor.rs) recebe a operação e a geometria
resolvidas. Mostra os campos numéricos aplicáveis, aceita alterações em mm, calcula, cancela,
adiciona na memória, reabre e atualiza uma operação. O ensaio usa os catálogos compartilhados.

- No Windows, [egui_kittest](../../../../native/ui/tests/operation_editor.rs) usa teclado e ponteiro
  nos dez idiomas. Cancela, começa outra tentativa, entrega a resposta antiga e aceita a atual
  calculada em outra thread. Confere o efeito de campos em branco, margens, avanço e gravação.
  Esta é uma prova de eventos do componente. Não houve teste de uma nova janela instalada.
- No Edge 159.0.4402.78, [controls](../../../../tests/parity/f5/controls.mjs) opera o canvas de
  [operation_web](../../../../native/ui/examples/operation_web.rs) com teclado e mouse via Playwright.
  O eframe usa wgpu com backend GL. A página e os recursos são locais. Houve um cálculo e
  gravação em memória por família do painel e 30 casos de perfil, com três recusas iniciais.
  A prova verifica os 27 resultados aceitos antes e depois de editar o avanço e a margem X.
  Em um SVG, a margem de 0,125 mm impede a entrada, como na referência. A recuperação com
  4,125 mm permite novo cálculo e gravação. Uma colagem sintética de 90 não altera a escolha.
  Os dez idiomas foram distribuídos entre os casos, sem concluir a auditoria de todos os textos.
- No exemplo web, o cálculo ocorre no quadro seguinte e ainda é síncrono durante a execução.
  Separadamente, o teste [browser](../../../../tests/parity/f5/browser.mjs) interrompe o worker
  em execução nas 18 famílias. Falta integrar essa interrupção ao novo painel web completo.
  Montagem e 3+1 foram acionados por comandos. Os controles gráficos desses dois blocos,
  a edição de projetos completos e a apresentação geral da geometria continuam pendentes.
  O cliente de Faceamento do primeiro lote permanece restrito à amostra.

## Diferenças reproduzidas e continuidade

[editor-gaps](../../../../tests/parity/f5/editor-gaps.mjs) confere em ambos os alvos 14 diferenças
fora do total de paridade, com 9.438 pontos finitos gerados pelo JS. O Rust devolve
`UNSUPPORTED_OPERATION` sem entregar percurso. Os IDs e hashes estão em `pending` nos dados.

- Doze reaberturas de `rough` representam 7.026 pontos. Não existe comando novo para a família legada.
  A reabertura pede malha adaptativa. O cálculo isolado do primeiro lote cobre a malha fixa.
- `stock-edit-adaptive3d-2` e `stock-edit-adaptive3d-5` representam 2.412 pontos. Mudar o zero
  personalizado ou as margens leva o JS da ranhura aberta à entrada helicoidal. O cálculo
  atual de ranhura não cobre essa mudança de estratégia.

As 217 verificações separadas continuam a exigir o bloqueio dos seis valores não finitos de
[B20](BACKLOG.md). O legado, o núcleo compartilhado e os arquivos de dependências travadas
permaneceram intactos. As três negativas da revisão automática, os arquivos e os motivos
estão em [F5-OPERACOES](F5-OPERACOES.md#conferência-e-continuidade). Nenhuma edição negada foi
repetida. Abertura da API de projeção, auxiliares do paralelo e compartilhamento do entalhe em V
continuam dependendo de revisão explícita de escopo.

Próximos testes independentes em F5 incluem a edição gráfica de montagem e posições A/B sobre
os comandos validados, o remapeamento de arestas STEP no chanfro e a interrupção do painel web.
Também faltam perfis não circulares, entradas e saídas, cavidades, ilhas, superfícies,
posicionamento automático, outras variantes e os critérios restantes do primeiro lote.
Nenhuma sequência, simulação, pós, NC ou máquina foi habilitada. F6 permanece fechada.
A atualização pública da #131 segue pendente de autorização. Nenhum envio ou mudança da main.

## Reprodução

Antes de recompilar, preservar os binários e conferir o relatório na raiz do checkout.
Usado o ambiente da bancada com Node 24.21.0, Cargo 1.101.0 e wasm-bindgen 0.2.131.
O verificador requer a revisão de código indicada acima ou um descendente sem mudança nas fontes
verificadas. Roda os comparadores e os testes de Edge, sem sobrescrever o relatório.
O modo de gravação inicial foi `--record`, com criação exclusiva de arquivo.

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/f5-editor-check.mjs
```

As provas locais ficam em `artifacts/131/f5-worker-01` e `f5-worker-02`. O verificador histórico
`f5-check.mjs` passou na entrada limpa, antes de escrever. Ele exige a árvore e o executável
do primeiro lote. A cópia desse executável no diretório 01 preserva o hash anterior.
O verificador novo confere também esses arquivos e repete os dez grupos antigos com o executável
atual de `native/ui/target/debug/examples`. O diretório 02 contém apenas os dois pares JS/WASM.
O destino Cargo foi reutilizado, sem limpeza. Havia cerca de 0,47 GiB livres após os testes.

Para recompilar em um destino autorizado com espaço, usar as opções abaixo.
A execução local conferiu 29 testes Rust, incluindo nove auxiliares do painel.

```powershell
$env:CARGO_HOME=Join-Path $PWD 'artifacts/cargo'
$env:RUSTUP_HOME=Join-Path $PWD 'artifacts/rustup'
$env:Path=(Join-Path $env:CARGO_HOME 'bin')+';'+$env:Path
$project=@('--manifest-path','native/project/Cargo.toml','--target-dir','native/ui/target',
 '--features','timing,oficina-parity/region-playback','--config','profile.dev.debug=0',
 '--config','profile.dev.incremental=false','--offline','--locked','-j','1')
$ui=@('--manifest-path','native/ui/Cargo.toml','--features','client','--offline','--locked','-j','1')
cargo test @project --test machining --test client --test editor -- --test-threads=1
cargo test @project --lib -- machining::
cargo test @ui --test operation_editor
cargo build @project --example machining
cargo build @project --example machining_web --target wasm32-unknown-unknown
cargo build @ui --example operation_web --target wasm32-unknown-unknown
$bind='artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe'
foreach ($name in @('machining_web','operation_web')) {
 & $bind --target web --no-typescript --out-dir $destino "native/ui/target/wasm32-unknown-unknown/debug/examples/$name.wasm"
}
```

`$destino` é uma pasta de saída nova para preservar evidências. O verificador de hashes usa
a pasta original 02. O núcleo ainda emite avisos de depreciação de `std::f64::INFINITY`.
Também passaram os 44 testes de origem com `node --test --test-concurrency=2` nos módulos
de `tests/auto` abaixo, todos com sufixo `.test.mjs`.

- `2d/flat-drilling`, `2d/profile-vertical`, `safety/flat-drill-consent`
- `assembly/assembly`, `assembly/assembly-targets`
- `rotary/rotary-indexed-limits`, `rotary/rotary-reference`
- `core/setup-update`, `geometry/origin-geometry`, `ui/preclear-region`
