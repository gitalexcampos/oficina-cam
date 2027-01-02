# F5 · P33 · Posições salvas no painel 3+1

Código `26de22059521ca833fd3b85ae91eac786920b57c`, [dados](F5-POSICOES-DADOS.json) e
[roteiros](../../../../tests/parity/f5/rotary-sequence-panel.mjs). Cada roteiro foi executado primeiro no
portátil congelado de `fe9df17`, que gravou o estado esperado após cada ação. Nenhum valor esperado vem do Rust.

## O que foi conferido

Foram 28 roteiros, nove em A, nove em B e dez de idioma, com 1.000 passos e 148 estados completos por alvo.
Cada estado compara montagem, pose, prévia, ordem, parâmetros, percursos, situação e motivo de cada linha.

* **Máquina e fixação.** Mudar eixo, curso, avanço, porta-ferramenta, placa, castanhas ou contraponto derruba a prévia
  e todos os percursos salvos e pede recálculo. Trocar só o nome conserva tudo. Uma máquina que não alcança um
  ângulo salvo, ou uma castanha que invade o bloco, é recusada e nada muda.
* **Bloco, zero e planos.** Com operação salva, bloco e orientação ficam travados. Sem operação, um bloco novo
  recomeça o rascunho. O zero e as margens da montagem indexada vêm da pose e não são editáveis.
* **Orientação.** Ângulo digitado e não aplicado derruba a prévia e impede o cálculo. Giro válido recomeça o
  rascunho. Giro inválido, ou que não cabe no bloco, conserva a montagem anterior.
* **Posição.** Girar com furos escolhidos limpa a escolha e exige nova seleção. Ângulo digitado e não aplicado
  impede calcular e adicionar.
* **Recálculo.** Cada linha é calculada no próprio ângulo e com os próprios parâmetros. Linha a revisar falha
  sozinha. O pós sem 3+1 e a montagem recusam também no recálculo.
* **Resposta atrasada.** No Edge, quatro cancelamentos reais com o cálculo preso, na primeira e na segunda linha. As
  linhas concluídas ficam, as demais seguem sem percurso e a máquina não muda durante o cálculo.

Passaram também os 80 cenários anteriores do painel 3+1 nos dois alvos, 192 comparações do cálculo no Windows e nove
testes da biblioteca. Uma revisão independente, só de leitura, não achou percurso antigo aproveitado nem resposta
entregue à linha errada. Apontou quatro defeitos do porte, corrigidos antes da conferência final.

## Diferenças e limites

* Em dez estados com giro fora de 90°, aceitamos até 10⁻¹² mm. Versões diferentes do V8 já divergem entre si no último bit
  do seno. Nos demais a igualdade é exata.
* Duas diferenças pequenas ficam para o encaixe no cliente. Um botão que no app antigo fica aceso e ignora o clique
  aparece desabilitado (B36). O motivo de uma linha acompanha a troca de idioma (B34).
* No Windows a prova calcula dentro do clique e não tem o que cancelar. Os dois roteiros de cancelamento
  terminam ali antes dessa etapa. O Edge e um teste da biblioteca cobrem o descarte.
* A janela de prova usa a fonte e o tema padrão. Lugares, nomes, campos e fluxo seguem o app antigo.
* Cálculo com placa, castanhas ou contraponto continua recusado até F6 e P19. Ordem e edição das linhas, tempo
  estimado, formulário da máquina e encaixe no cliente completo não fazem parte deste bloco.
* Só furação manual foi calculada nas posições. Achados B32 a B36 no [backlog](BACKLOG.md#achados-na-sequência-31).

Sem mudança em margens, simulação, pós ou saída NC.

## Reprodução

Com `NODE_PATH`, `CAM_BROWSER` e `OFICINA_REGION_FIELDS` como em [F5-MONTAGEM-COPIAS](F5-MONTAGEM-COPIAS.md#reprodução).
`OFICINA_REFERENCE` aponta o portátil congelado e só é necessário na primeira linha.

```powershell
node tests/parity/f5/rotary-sequence-reference.mjs
node tests/parity/f5/rotary-languages.mjs
cargo test --manifest-path native/ui/Cargo.toml --features client --test operation_editor rotary_
node tests/parity/f5/panels.mjs rotary-sequence rotary
node tests/parity/f5-posicoes-check.mjs
```
