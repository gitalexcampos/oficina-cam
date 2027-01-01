# #131 · F1 · Autoridade das tarefas de cálculo

[Execução](EXECUCAO.md) · [Critérios](FASES.md) · [IDs de origem](TESTES-F0.csv) · [FRT-16](FACE-ROTAS-F0.md)

## Alcance em 01/01/2027

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5` em [calculation-jobs.js](../../../../src/application/calculation-jobs.js). Candidato `2587faa7c560e0df20c0f30870c283c1d794a282`. O [módulo Rust](../../../../native/src/editor/calculation.rs) implementa as decisões de ESTADO-calculating, P20 e do contrato de permissão que F10 deve consumir. Sem servidor, transporte, runtime de extensões ou cálculo de trajetória. Reutiliza [Ticket](../../../../native/src/editor/commands.rs). Mantém o tempo e os efeitos de plataforma externos ao estado.

1. O host informa contexto, identidade da sessão e proprietário por referência opaca, geração, expiração, autorização e relógio. Sem proprietário separado, vale a sessão. O host deriva a necessidade de confirmação de mergulho dos parâmetros das operações. `start` rejeita a intenção automatizada nesse caso mesmo com acesso de edição. Só uma operação ou lote ativo, sem fila.
2. A reserva de entrada e o lote aguardando confirmação de recebimento ocupam a mesma vaga. O lançamento ocorre só na primeira resposta positiva ainda válida a `acknowledge`. Resposta negativa remove o registro. Um cálculo manual pode cancelar antes da resposta. Cancelamento comum preserva o recibo. Revogação remove o acesso.
3. `bind` confere projeto, configuração, revisão esperada e identidade do rascunho uma vez. O trabalhador recebe uma geração e uma identidade privada. Antes de encaminhar progresso ou redesenho atrasado, o host deve consultar `current`. `result` também verifica a identidade. Parar um trabalhador anterior não interrompe o corrente. A linha conserva a última fração válida entre 0 e 1. A barra conserva o máximo, permanece indeterminada enquanto não há contagem e reinicia no fim.
4. O limite padrão de 512 MiB considera 72 bytes por triângulo, 24 por ponto e resultados numéricos já reservados. A consulta de insumos não reserva uma segunda cópia. Contagens fora da faixa segura são recusadas. Esse limite não mede o consumo total do processo. O temporizador do host chama `tick` com o mesmo identificador no primeiro vencimento entre a sessão e a tarefa, com duração padrão de 30 minutos. O histórico guarda até 30 registros por padrão e remove os encerrados há 30 minutos. O histórico recebe cópias de dados escalares e códigos conhecidos, sem malhas ou programas.
5. `publish` exige tentativa ativa, recebimento confirmado, permissão atual, prazo aberto, mesmas identidades e revisão do projeto, avanço de exatamente uma revisão do rascunho e todos os alvos preparados e calculados. O host deve verificar atomicamente aba ativa, documento, identidade do modelo, estoque, conjunto de operações e revisão no callback, como em `mcpCalculate`. Só o retorno desse callback confirma o recibo. Erro posterior de atualização ou salvamento automático preserva o resultado já aceito e registra o aviso. Cancelar ou falhar descarta os resultados preparados.

## Prova

Windows x64, Rust 1.101.0, Node 24.21.0, Edge 159.0.4402.78 offline. [Comparador](../../../../tests/parity/f1-calculation.mjs), [adaptador](../../../../tests/parity/f1-calculation-probe.rs) e [testes de domínio](../../../../native/tests/calculation.rs). O comparador executa o módulo JS da referência, o binário Rust e o mesmo código compilado para WebAssembly, sem imports do host. Usa relógio e respostas controlados, incluindo callbacks que negam publicação. Foram 280 cenários por alvo, 240 de orçamento e 40 de estados, autorização, publicação e progresso. Sete testes Rust e 44 testes JS originais passaram.

| Origem | Prova de F1 | Verificação posterior |
|---|---|---|
| ARQ-F99ACDB77532, TST-E7EC5533D65E, TST-E663A99960AA | Histórico, cópia defensiva, ACK pendente ou negado, proprietário, sessão, geração, trabalhador obsoleto, preempção e recusa após revogação | F10 liga autoridade, identificadores externos, transporte e controles de host. |
| TST-AFA211EE5A55, TST-BDD2F4175607 | Orçamento de insumos e resultados, prazo exato, temporizador de tentativa anterior e recusa de publicação tardia | F5 mede os dados de cada família no executor real. |
| ARQ-E937EFD23030, ARQ-C54403B67C02 | Barra sem regressão, último progresso bruto da linha, parada, falha e descarte | F3 liga os comandos e F5 verifica trabalhadores, agrupamento de avisos e reutilização opcional da referência. |
| ARQ-EAE54A4F6B6E, ARQ-B0AFBAF9DA3E | Reserva de entrada, isolamento e mudanças entre preparação e publicação. Testes JS do aplicativo de origem incluídos. | F4 e F10 validam armazenamento, projetos, alertas localizados e integração de serviços. |

Evidências locais em `artifacts/131/f1-calculation-5Va4gc/`. Entrada `cases.txt` com SHA-256 `336dbf245a3d16def9694680b6b557b4fbffea791f8ee614dae8dee1ccd6a12b`. Arquivos `reference.txt`, `native.txt` e `web.txt` idênticos, SHA-256 `3e134e636c066e8df406f6950dd48e7d71aa20bc7a2e3e316c64088ea27b51d5`. Relatório `report.json` com SHA-256 `c57fc9fa4dd03d461364fd2989dca03545007c83f66b2f8d4da45c590e2397ca`.

Rodar da raiz com Cargo e Rustup isolados, alvo `wasm32-unknown-unknown`, Node, `NODE_PATH` e `CAM_BROWSER` como em [F0](NATIVO.md). A bancada cria uma pasta nova por execução.

```powershell
cargo test --locked --offline --manifest-path native/Cargo.toml --test calculation -j 2
node tests/parity/f1-calculation.mjs
node --test tests/auto/core/calculation-jobs.test.mjs tests/auto/core/calculation-timeout.test.mjs `
 tests/auto/core/calculation-workers.test.mjs tests/auto/mcp/input-draft.test.mjs tests/auto/mcp/mcp-session.test.mjs
```

Esta prova encerra a decisão do contrato. Não mede execução física, distribuição do trabalho, GPU, transporte, retirada de permissões no processo externo, memória total ou segurança de máquina. Em divergência interromper a tarefa, descartar a cópia em preparação e preservar o projeto do operador e as referências. Nenhuma habilitação de simulação ou emissão NC decorre deste ensaio.
