# #131 · F1 · P05, idiomas e medidas do editor

[Execução](EXECUCAO.md) · [Fases](FASES.md) · [Índice de testes](TESTES-F0.csv) · [FRT-09](FACE-ROTAS-F0.md)

## Contrato verificado em 01/01/2027

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, candidato local `7f0adc6c206b8c582d6a6bc1e16662e5c8b900f8`. O [editor](../../../../native/src/editor/preferences.rs) resolve a escolha salva, idioma da plataforma e inglês de reserva. Mantém o idioma salvo quando o arquivo ainda não chegou, descarta a ativação atrasada e informa falhas de download. A troca de idioma continua ativa se a escrita falhar. O erro ao salvar unidade restaura os padrões lidos. As chaves da preferência, unidade para novos projetos e pergunta de STL continuam as de origem.

- [Catálogos](../../../../native/src/editor/preferences/catalog.mjs). Cargo executa Node 24 durante a compilação via [build.rs](../../../../native/build.rs) para extrair os textos existentes, constantes de unidade e classificações de campos para `OUT_DIR`. Nenhum script de tradução no cliente Rust. Nenhuma dependência externa nova. O [adaptador egui](../../../../native/ui/src/localization.rs) mantém as tabelas específicas de F0 e consulta o catálogo comum por chave literal. Uma chave desconhecida conserva a fonte. Os nomes do operador, arquivos e NC ficam fora da tradução. As formas dos contadores de seleção usam a mesma ordem dos dez idiomas, inclusive plural de russo e polonês.
- [Medidas](../../../../native/src/editor/preferences/measure.rs). O editor separa texto apresentado, expressão inválida, vazio e decimal canônico. Converte a entrada antes do único arredondamento de 15 algarismos de `units.js`, reaproveitando [length.rs](../../../../native/src/length.rs). Nunca converte de volta o valor arredondado só porque mudou a unidade. As setas durante uma expressão usam o incremento métrico e os limites atuais. A grade de um campo numérico nativo permanece com o editor numérico.
- [Unidades](../../../../native/src/editor/preferences/units.rs). A apresentação do projeto, a saída e a origem de importação são independentes. Ausência de `units` em projeto antigo implica mm e saída do projeto. O leitor deve recusar objetos inválidos antes de fornecer os campos. Só o novo projeto segue o padrão salvo. A confirmação Estlcam é transitória e perde validade com a mudança de unidade, retorno de projeto ou ocultação. Validar uma unidade não libera NC.

## Evidência e predecessores

Windows x64, Rust 1.101.0, Node 24.21.0, Edge 159.0.4402.78, Playwright Core 1.66.1. Portátil `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49` em perfis descartáveis, clássico 1440 × 900, escala 1, offline. [Comparador](../../../../tests/parity/f1-preferences.mjs) e [adaptador dos dois alvos](../../../../tests/parity/f1-preferences-probe.rs). A prova executa a referência no navegador e os mesmos eventos em Rust nativo e WASM no Edge. As respostas são comparadas com as funções JS e observações do cliente, sem gerar resultados esperados a partir do Rust.

| Origem | Sucessor e resultado |
|---|---|
| ARQ-A3A091EE15A0, ARQ-23B387D60601, RUN-7A29E72A3CE9 | `preferred` e `profile`, 234 decisões e dez reaberturas. Abertura, seletor de idioma, padrão mm/in e opção STL no portátil, recarga, apresentação do novo projeto e saída. Em Rust, reinício com armazenamento em memória. Falha, troca tardia e recusa de escrita em [preferences.rs](../../../../native/tests/preferences.rs). |
| ARQ-AF3C5B82384C, GRP-E3C31C0BB155, GRP-1C8C2EF61872, FRT-09 | `catalog`, `count` e `summary`, 4.190 chaves, 64 contagens inclusive 1 de 1 e dois resumos, pendência e retração, nos dez idiomas. Quatro testes egui de localização, incluindo presença de glifos e composição de 14 textos por idioma em 320 pontos com Segoe UI, Segoe UI Symbol e Microsoft JhengHei do Windows. As fontes não são redistribuídas. |
| TST-E8171779D016, TST-D6B3CC45792C, TST-1EBE498DC51B, RUN-97445CDA9136, UI-609C20AA0ED1 | `measure`, `field`, `fields`, `edit`. 1.008 combinações de oito grandezas em mm/in, número e apresentação binários exatos, texto e unidade. 89 campos HTML, 233 IDs dimensionais registrados. 25 estados do Faceamento pela aba Ferramenta, incluindo 1/4, setas, precisão, alternância de idioma, 1/0 e 6,35 mm. |
| TST-40335F1DE037, TST-630A943F33E8, RUN-D4F4104F2B4B, ARQ-0EA8F992987B | `project` e `post`. 20 combinações de apresentação e saída válidas e inválidas. 96 escolhas de pós, modo e confirmação × dez idiomas, incluindo dez integrados, perfil e CPS. As cinco provas Rust incluem edição, vinte ciclos de conversão, restauração, recusas e confirmação. |
| ARQ-11D854AE8CFB, ARQ-CF7295A584D0, ARQ-AE0A5CB997AE, ARQ-51C98E327289, RUN-3A57C8E1A8A8 | Regressão na referência. 72 casos Node no conjunto dirigido e os roteiros de campo, idiomas e equivalência no Edge. Oito combinações web/portátil × apresentação × saída, 111 movimentos, 217,420027932031 s e 5.020,724819555691 mm³ removidos em cada caso. Comparados dados após reabrir, NC de prévia e download e movimentos com o pós da referência. |

Relatório local em `artifacts/131/f1-preferences-02/report.json`, SHA-256 `ce6a468269b10c44f2db983302b977c2a2baa97f59e151213455356c4891f6f7`. Foram 5.739 entradas por alvo. Mesmo SHA-256 das respostas `e8d1e22300c7f74c7d58a7a94173df060d65cb43373194a55fe2122eebb0221b`. A rodada 01 antecedeu a adição da reabertura. Regressão independente de comprimento em `artifacts/131/f1-preferences-length-01/report.json`, 10.550 casos, sem diferenças em Rust Windows e WASM Node, SHA-256 das respostas `3be3a0a115eb39b4d3aae419ccf9994e626c0161a39518fc70717cea54bf1761`.

**Limite do roteiro de origem.** `tests/browser/project-units.cjs` procura Face Milling em inglês. Com o perfil padrão local faltou esse seletor. Em en-US o clique imediato em Adicionar ocorreu com a grade STL ainda em preparação. A volta à configuração 1 mostrou zero operações e um rascunho. A espera da linha 117 expirou. O original continua inconclusivo. A [prova complementar](../../../../tests/parity/f1-preferences-project.cjs) usa en-US e aguarda o resultado ou o erro do cálculo como em F0, preservando as asserções. Passaram as condições de saída, download, configuração, abas, gravação e reabertura, STL e legado. Nenhuma alteração no teste de origem ou no produto.

## Reprodução

Na raiz, com `artifacts/cargo`, `artifacts/rustup`, ambos os alvos Rust, `NODE_PATH` para os módulos isolados e `CAM_BROWSER` para Edge como em [F0](NATIVO.md). Usar rótulos novos e preservar as pastas seladas. Os comandos abaixo são independentes.

```powershell
cargo test --offline --locked --manifest-path native/Cargo.toml --test preferences -j 2
cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features inspector-reopen --lib localization:: -j 2
node tests/parity/f1-preferences.mjs 03
node tests/parity/face-reopen-languages.mjs
node --test tests/auto/ui/browser-language.test.mjs tests/auto/ui/language-files.test.mjs tests/auto/ui/i18n.test.mjs `
 tests/auto/ui/project-units.test.mjs tests/auto/ui/unit-fields.test.mjs tests/auto/ui/unit-display.test.mjs `
 tests/auto/postprocessors/nc-units.test.mjs tests/auto/postprocessors/unit-arcs-replay.test.mjs `
 tests/auto/postprocessors/unit-project-replay.test.mjs tests/auto/rotary/unit-equivalence.test.mjs
node tests/browser/unit-fields.cjs
node tests/browser/language-browser.cjs portable-output
node tests/browser/project-units.cjs portable-output
node tests/parity/f1-preferences-project.cjs portable-output
node tests/browser/unit-equivalence.cjs
# Para manter artifacts/131/length intacto, redirecionar apenas a pasta de saída em memória.
$OutputEncoding = [Text.Encoding]::UTF8
Push-Location tests/parity
$source = Get-Content length.mjs -Raw -Encoding utf8
$source.Replace('artifacts/131/length','artifacts/131/f1-preferences-length-02') | node --input-type=module - --captures --wasm
Pop-Location
```

O ensaio do contrato usa memória em Rust e armazenamento do portátil no controle. F3 liga os seletores e os editores no fluxo integrado. F4 verifica perfis reais, importação, diário de recuperação, compatibilidade e armazenamento durável. F5 e F6 respondem por escala de importação, geometria, sequência, colisões, estoque e pós do porte. A composição das demais mensagens variáveis, glifos por aparelho, leiaute integral, IME e acessibilidade seguem os consumidores em F9/F11. Não houve envio a equipamento. Em divergência, preservar o projeto e usar o cliente atual com uma cópia.
