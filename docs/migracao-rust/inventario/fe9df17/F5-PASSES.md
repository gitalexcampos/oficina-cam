# F5 · P32 · Ângulo de passe no paralelo XYZ

Código `de788893ea7f80cd6833031e7787db607a1c343f`. [Evidência por revisão](F5-PASSES-DADOS.json).
A mudança cobre o controle de ângulo sobre o bloco inteiro. A referência é
`src/app/app.js`, `src/cam/3d/parallel-frame.js`, os testes de
`tests/auto/3d/parallel-angle*` e o domínio fixo de `tests/parity/f5/surface.mjs`.
O oráculo usa `generate` da revisão `fe9df17`. Os dois ambientes receberam
somente o pedido e as interações do operador. O grupo não chama os 22 adiados.

## Limite e risco encontrado

Ao editar uma operação salva, o aplicativo usa `meshMode=adaptive` e
`pathControl=continuous`. No porte, a restauração de um paralelo conservava
a prévia da malha fixa com os novos parâmetros. No Windows, o teste de
reabertura em `windows-22.log` reproduziu essa prévia antiga antes da correção.
A restauração em `program/edit.rs` agora descarta a prévia do paralelo ao mudar
a entrada efetiva. A condição já existente para `rough` foi conservada.
O editor exige um resultado atual para salvar. O Web Worker também tem
a resposta positiva recusada quando o paralelo depende de resolução adaptativa
ou da projeção por faces. O escopo da autorização de mergulho permanece o mesmo.

Em dez idiomas, a reabertura fornece quatro referências geométricas distintas,
repetidas conforme os eixos de G54. São dez respostas válidas no JavaScript,
com 390 pontos ao todo contando essas repetições. Continuam como divergência
de P32. Nenhuma das dez recebeu substituição por malha fixa ou homologação
no Rust. Preservar a resolução e os dados ao retomar. O aplicativo normalmente
lê parâmetros adaptativos. A prova de um pedido já resolvido com malha fixa
não qualifica esse fluxo de uso geral.

## Resultados

- No Windows egui e no Edge/WASM, por alvo, dez cenários em dez idiomas.
  Trinta resultados com malha fixa, 6.075 pontos XYZ. Conferidos os percursos
  inteiros e os campos de origem, limites, tamanho do modelo e otimização
  devolvidos pela referência. Testados sinais, volta completa, frações, quatro
  orientações, limites de ±100 milhões de graus e restauração em X e Y
  de parâmetros antigos sem ângulo. O valor vazio impede calcular e salvar.
- Houve dez recusas coincidentes além do limite e dez recusas de reabertura
  adaptativa no Rust. São duas categorias separadas. As últimas não contam
  como paridade. O registro mantém o hash de cada resposta adaptativa JS.
- No Edge, um novo pedido após a recusa recebeu, como primeira resposta,
  um sucesso indevido do substituto de teste do worker. O painel devolveu
  `INVALID_PATH`, sem prévia nem gravação. O mesmo controle foi exercitado
  na seleção de faces STEP. Regressões no Edge incluíram o bloco de
  faceamento e duas interrupções com recálculo do exemplo independente.
- O Windows também descartou a resposta anterior após mudar o ângulo e voltar
  ao inicial. O teste exige a ausência de `leads` se não informado e a perda da
  confirmação `precleared` quando presente. A mesma correção vale para o
  clique em uma face STEP.
- Passaram 12 testes do controlador de programa. A prova de descarte usa um
  resultado de estado sintético, separado dos percursos reais. A alteração
  do ângulo, o cancelamento e a entrega tardia não substituem o resultado da
  linha original. Após descartar a edição, a linha conserva os parâmetros
  fixos. Nova abertura em adaptativo continua sem prévia.
- Em `edge-14.log`, os quatro grupos emitiram seus registros. O processo do
  Node ficou retido depois do último. O lançador desse ensaio foi encerrado
  e a execução conjunta não recebeu aceite. Repetidos os grupos separadamente
  com os mesmos módulos, os quatro terminaram com saída zero. O verificador
  compara todas as linhas dos dois conjuntos. Houve demora para liberar os
  processos do navegador também na repetição. A causa não foi determinada.

## Reprodução por revisão

Seguir o [ambiente do painel](F5-PROGRAMA-T.md#reprodução) em extração limpa de
`de788893ea7f80cd6833031e7787db607a1c343f`. Não incluir as seis fontes P24 em análise.
Para as regressões, incluir os [auxiliares STEP](F5-XYZ.md#conferência-e-reprodução)
e as três amostras locais em `artifacts/131` de F1, a saber
`project-oracle/sample/classic-before.ofcam`, `ref-classic/demo.ofcam` e
`f1-selection/unchecked.ofcam`. Conferir espaço e destino de ambos os
manifestos e usar uma pasta de saída nova para os módulos web. As dependências
e as licenças não mudaram.

```powershell
cargo test @ui --test operation_editor -- pass_angle editing_a_saved_fixed_parallel `
  mapped_faces_are_bound whole_step_face_on_a_parallel_draft stock_face_passes_and_recovery --test-threads=1
cargo test @pr --test program -- --test-threads=1
foreach ($grupo in 'pass-angle','interrupt','step-faces','stock-face') {
    node tests/parity/f5/panels.mjs $grupo
    if ($LASTEXITCODE) { throw $grupo }
}
```

`node tests/parity/f5-passes-check.mjs --local` confere o registro, os roteiros JS,
as referências que faltam no Rust, os logs e módulos em
`artifacts/131/setup-9e2fa0a5`. Sem a opção local, verifica a parte versionada.
A verificação não substitui os painéis. Os registros de diagnóstico
`windows-20.log` a `windows-23.log` são anteriores à prova final e contêm falhas.
No primeiro, uma verificação de confirmação criava um campo nulo e bloqueava o
pedido. O segundo assumia que a malha fixa sobrevivia à edição. O terceiro
reproduziu o reaproveitamento indevido. O quarto expôs uma expectativa genérica
de operação salva ao final do teste. A prova de reabertura exige especificamente
o rascunho adaptativo sem prévia, sem gravação e com a recusa do cálculo.

Faltam a revisão do acesso aos dados de contato para o paralelo adaptativo,
a projeção geral, variantes de estratégia e o cliente completo. Preservar a
revisão obrigatória e o bloqueio de exportação. As reaberturas de paralelo
são independentes da [decisão sobre os 22](BACKLOG.md#f5-22).
Sem montagem, simulação, NC, equipamento ou homologação de sequência.
