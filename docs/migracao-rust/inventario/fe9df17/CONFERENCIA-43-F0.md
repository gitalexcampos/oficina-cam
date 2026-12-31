# F0 · Conferência reproduzível dos 43 controles

Referência [fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5), portátil pt-BR, DPR 1. Este anexo preserva a fotografia histórica de [RESTANTES-F0](RESTANTES-F0.md) e o índice anterior, sem gravar neles. Congela a conferência até a coleta de 9631a5c. Mudanças futuras exigem evidência nova e separada.

## Reprodução e limites

Executar `node tests/parity/reconcile-conditions.cjs --rows` na raiz com os anexos locais de referência. O [verificador](../../../../tests/parity/reconcile-conditions.cjs) lê os 43 identificadores sem duplicatas. A chave é o ID do controle junto do ID de origem, pois um mesmo AUD-MAP pode gerar vários campos. Para cada linha imprime origem, ID, classe histórica, número de perfis com montagem, caixa e centro, além dos caminhos das primeiras imagens com centro atingido por perfil (clássico, paisagem, retrato), relativos a `artifacts/131/`. Um traço indica ausência de caixa nos registros. Requer os seis relatórios originais e seus coletores, os 129 PNG e o detalhamento JSON das 36 observações do primeiro lote. A ausência de um arquivo impede atestar o resultado. Não regenerar anexos sobre os originais.

O verificador compara os hashes dos relatórios, coletores, PNG e detalhes de campos externos, o SHA da referência, hash registrado do portátil, dimensões dos PNG e DPR. Perfis de 1440 × 900, 1024 × 768 e 768 × 1024. O nome tablet do primeiro lote equivale a paisagem apenas neste mapeamento. Uma caixa precisa de dimensão positiva e não pode ter rejeição de visibilidade registrada. O centro requer hit explícito. Resultado de um controle desabilitado não implica que aceite eventos. O estado de ação, a equivalência visual no Rust e a aceitação funcional continuam independentes.

| Anexo e coletor | Contextos | PNG | Novos IDs com caixa e centro nos 3 perfis |
|---|---:|---:|---:|
| [RESTANTES](RESTANTES-F0.md) · fields-tail | 27 | 36 | 13 |
| [Ligações](LIGACOES-LEGADAS-F0.md) · legacy-links | 9 | 21 | 1 |
| [Mesa](MESA-F0.md) · table-fields | 3 | 9 | 6 |
| [Exibição](EXIBICAO-F0.md) · exposure-xyz | 6 | 21 | 3 |
| [Condicionais](CONDICIONAIS-F0.md) · conditional-review | 12 | 27 | 4 |
| [Restante](RESTANTE-ROTATIVO-F0.md) · pending-rough | 3 | 15 | 3 |
| Total | 60 | 129 | 30 |

## Critérios ainda abertos

- [x] 30 com caixa e centro nos três perfis e 1 entrada de arquivo interna sem caixa, conforme a rota de importação. Não equivalem a 31 funcionalidades migradas.
- [ ] Desktop integrado · asm-new-auto e asm-auto. Exigir dados sintéticos e identificação da integração disponível.
- [ ] Prévia e sessão rotativas · finish-view, finish-preview, finish-lines, wrap-show, wrap-view e rotary-group. Não atribuir o resultado de um controle ao vizinho.
- [ ] sim-region · requer simulação construída e montagem com peças em [assembly-simulation.js](../../../../src/assembly/assembly-simulation.js#L17). O [teste com montagem XYZ](../../../../tests/auto/assembly/assembly-machining.test.mjs#L136) fornece o caso de Faceamento sem multipasse. Ainda falta a entrada real com essa montagem e o painel de simulação.
- [ ] post-retract-measure, post-retract-zero e post-retract-confirmed · não afirmar medida de máquina ou confirmar segurança para obter uma imagem.
- [ ] Manter abertas as ações, recusas, persistência e demais variações de cada ID. Vincular o teste de origem ao sucessor Rust e às entradas reais de Windows e web quando aplicáveis. A verificação de anexos é complementar e não substitui os testes dos coletores ou os originais.

Sem aceite de F0, de F3 ou de operação física. Em caso de conflito, conservar a evidência e o teste original, isolar o lote e rever o ID e a rota. O recuo deste anexo é deixar de usar o verificador sem alterar qualquer dado do aplicativo.
