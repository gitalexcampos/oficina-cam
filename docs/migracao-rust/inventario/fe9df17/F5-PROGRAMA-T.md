# F5 · Programa ativo, número T e trocas automáticas

Windows e Edge, 02/01/2027 BRT. Base `9e2fa0a5`, referência JS `fe9df17`.
Continuação de [F5-FERRAMENTAS](F5-FERRAMENTAS.md). Os [22 adiados](BACKLOG.md#f5-22)
continuam sem aceite no Rust. A bateria deste lote não os executa.

## O que o editor recebe

`Editor::open` aceita em `editorSetup` o retrato do programa inteiro do setup ativo.
O host fornece separadamente um `Target` com projeto, setup e revisão. Os três precisam
coincidir. As linhas nomeadas em `rows` passam por `Program::open`. A entrada de edição
precisa coincidir em ID, parâmetros, número T e revisão de área. O adaptador rejeita
dependência externa ou de estoque sem resolução. Não importa prévia, resultado ou
autorização. Sem esse contexto o editor isolado conserva as opções anteriores.

O retrato sai da requisição antes de criar o trabalho de cálculo. A cópia é local
à sessão. Ao trocar de projeto, setup ou versão o host precisa abrir outra sessão.
O salvamento em memória passa pela validação de `Program::save`, exige prévia,
mantém a ordem e troca uma linha ou acrescenta o próximo ID livre após o maior.
O editor e o programa conferem as identidades. A escrita de arquivo do cliente
completo e o controle de concorrência entre hosts não foram exercitados.

`setup_tools.rs` compara os campos de `toolSignature` de
`src/postprocessors/program.js`. Inclui os defaults de alcance, cortes e perfil,
sem usar a assinatura para autorizar movimento. O aviso lista, na ordem,
todas as outras linhas com T igual, mesmo desmarcadas. O pós em `post` e
`manualPause` determinam o complemento em caso de geometria diferente.

`switch.rs` aplica a troca de `src/ui/drill-cycles-ui.js`, `selectSeatTool` e
`exampleToolNumber` de `src/app/app.js`. A biblioteca do seletor é consultada
a cada troca. O número temporário evita os T da biblioteca e de toda a lista,
inclusive a linha editada. Trocas limpam medições incompatíveis e confirmação
do pré-furo. A sede consulta o mesmo validador geométrico já usado no cálculo
para mostrar o exemplo de 90°. A ferramenta temporária de Ø16 mm permanece
sem vínculo. Nenhuma sugestão dispara o evento Aplicar. As escolhas de mergulho
continuam privadas e o bloqueio de exportação permanece.

## Provas

- `tests/parity/f5/setup-tools-panel.mjs` abre no portátil um projeto sintético de cinco linhas,
  com T30, T31 desmarcada, T33, T10 e T4. Nos dez idiomas, T32 nos exemplos,
  T4 na volta à broca e T10 na fresa V cadastrada. O gerador compara as entradas,
  campos e textos capturados com `native/project/tests/editor/setup_tools.json`.
- Windows egui, 110 trocas em 20 cenários. Todos os parâmetros, inclusive números por bits,
  as linhas anteriores, os avisos, os vínculos, a visibilidade do exemplo e a ausência
  de prévia coincidiram com a captura.
- Edge 159.0.4402.78, egui/WASM com o trabalhador real. As mesmas 110 trocas,
  210 cliques e 590 campos conferidos. Foram verificados os textos nos dez idiomas.
- `setup-paths-panel.mjs` acrescenta centros manuais e medições sintéticas aos dados da
  captura. Os dois painéis calcularam 35 resultados com 19.655 pontos, confrontados
  com `generate` do JS. Uma recusa antes de usar o exemplo de 90° confirmou o limite
  geométrico da fresa menor. O teste inclui gravar na lista e voltar ao botão Editar.
  Edge fez 151 cliques e 60 edições. A primeira execução nativa dos percursos detectou que faltava
  clicar em Adicionar no roteiro. Incluímos o clique e verificamos a pós-condição.
- Projeto nativo, seis testes em `setup_tools` e cinco em `tool_numbers`.
  Incluem 198 comparações com a função JS de assinatura, pós Mach3 com e sem pausa,
  outro pós, edição e criação, ID fora da faixa, dados alheios, cancelamento,
  resposta vencida, aprovação perdida e recusa de metadados indevidos.

- Regressão dirigida no Windows, 12 testes de painel aprovados no conjunto, incluindo as duas
  provas anteriores, ferramenta removida, escolha alheia, ciclos, pré-furo e fresa plana.
  No Edge, 30 cenários anteriores, 40 saídas e 30 recusas esperadas. Duas interrupções
  na consulta 80 com recálculo bem-sucedido. Logs `windows-5.log`, `project-4.log`,
  `edge-4.log` e `edge-5.log`.

## Alcance da evidência

As entradas são o componente compartilhado `OperationPanel` em egui no Windows
e `BrowserOperation` no Edge. O portátil de referência foi aberto por arquivo.
O painel Rust recebeu o retrato de um projeto sintético, sem abrir o cliente
completo do operador. Não há prova de instalação, edição manual de T no painel
deste lote, troca de pós pela interface, dados pessoais, tablet físico, comunicação
com máquina, estoque em sequência ou saída NC. A biblioteca de fábrica foi usada
nas duas provas visuais. Os demais cadastros e a biblioteca vinculada ao host
exigem prova própria.

## Reprodução

Usar uma árvore extraída do commit indicado em [EXECUCAO](EXECUCAO.md) para
`cam-core`, `native`, `src`, `package.json` e `tests/parity`. Não compilar os seis arquivos
locais de P24. Incluir o portátil congelado em `portable-output/Oficina-CAM.html`
e a referência `artifacts/131/default-face/reference/classic-draft.json`.
Usar o ambiente Cargo e Playwright de [F5-FERRAMENTAS](F5-FERRAMENTAS.md),
com as fontes Segoe e Microsoft JhengHei. Rust 1.101.0, Node 24.21.0,
wasm-bindgen 0.2.131. Sem novas dependências ou licenças.

Na raiz da extração, escolher uma pasta nova em `$dir`, conferir espaço livre
e destino de `cargo metadata` para ambos os manifestos antes de compilar.

```powershell
$out=Join-Path $dir 'target'
$common=@('--offline','--locked','-j','2','--target-dir',$out)
$pr=@('--manifest-path','native/project/Cargo.toml','--features','timing,oficina-parity/region-playback',
    '--config','profile.dev.debug=0','--config','profile.dev.incremental=false')+$common
$ui=@('--manifest-path','native/ui/Cargo.toml','--features','client')+$common
$env:OFICINA_SETUP_CAPTURE=Join-Path $dir 'setup.json'
$env:OFICINA_REGION_FIELDS=Join-Path $dir 'panel4'
$env:OFICINA_F5_PANEL=$env:OFICINA_REGION_FIELDS
node tests/parity/f5/setup-tools-panel.mjs
cargo test @pr --test setup_tools --test tool_numbers -- --test-threads=1
cargo test @ui --test operation_editor -- setup_tools:: calculate_after_automatic_changes tools:: `
  centers::xyz_tools centers::xyz_cycles centers::same_cutter_variants centers::pilot_after_tool_change centers::flat_cycles --test-threads=1
cargo build @pr --example machining_web --target wasm32-unknown-unknown
cargo build @ui --example operation_web --target wasm32-unknown-unknown
foreach($name in 'operation_web','machining_web'){
  & $bind "$out/wasm32-unknown-unknown/debug/examples/$name.wasm" --target web --out-dir $env:OFICINA_F5_PANEL --no-typescript
  if($LASTEXITCODE){throw 'wasm-bindgen'}
}
node tests/parity/f5/panels.mjs setup-tools setup-paths
node tests/parity/f5/panels.mjs interrupt flat-cycles tool-pilot tool-entry
```

Exigir código zero em cada etapa. Evidências locais em `artifacts/131/setup-9e2fa0a5`.
Os binários em `panel4` contêm a revisão de ambos os módulos.
Os hashes dos artefatos dependem do ambiente de compilação.

| Arquivo | SHA-256 |
|---|---|
| setup.json | `4792540e8e502149e080b984d4fe49bfa5e1f72b4873eaa1703944472cbad648` |
| operation_web_bg.wasm | `b8364ceb6dede70bbff06c62312cacc7413b226dd84b383fcf74cdfb01ca8ad5` |
| machining_web_bg.wasm | `7062d6f88239fb5f53e08287b137427fed4b387da890e9917eae23ad1b7e40d6` |
