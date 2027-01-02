# F5 · P17 · Reabertura com zero de furação após giro STEP

Versão `0f335f5996c5097b51e4c736d139ab15b3569b98`, [prova Windows e Edge](F5-ZERO-GIRO-DADOS.json).
Referência `fe9df17`. A peça importada mede 50 × 40 × 8 mm.
Ao girar a peça 90° em Z, o centro do furo passa de (27, 17) para
(23, 27) mm. A referência anterior exige nova escolha. Com o novo
zero já escolhido no arquivo, a operação pode ser recalculada no painel.

## Escopo

`matches_part` em `native/project/src/machining/editor/step/zero.rs`
mantém a conferência da peça original e verifica a peça derivada quando
há um giro absoluto em Z. Usa `oriented_part`, que reaproveita a conversão
de malha e `orient_mesh`. A peça atual deve coincidir em orientação,
dimensões, ordem e coordenadas de todos os triângulos, intervalos de faces
e tolerância de tesselação. O leitor de origem confere o corpo e os
vértices STEP contra o original. Depois confere as aberturas na peça
orientada, como `stepHolesForModel` e `reviewOrigin`. O zero salvo conserva
a posição e os parâmetros da referência. A orientação do bruto, a edição
das faces, o chanfro STEP e a autorização de saída permanecem inalterados.

## Testes

Os 20 roteiros de `step-turn` nos dez idiomas foram executados pelo painel
Windows e no Edge/WASM. A referência vem de `rotateModel`, `originPoints`,
`reviewOrigin`, `generate` e `assertOriginOutput` da aplicação congelada.
Usaram-se as duas peças da [prova inicial](F5-ZERO-STEP.md) e uma
operação entre três no setup, inclusive uma linha desmarcada.

- Dez reaberturas válidas, em 90°, −90°, 180°, 27°, −27°, 13,75°,
  45°, 135°, 0° e 270°. −90° e 270° representam a mesma orientação.
  Por alvo foram 50 cliques, 80 campos e 20 respostas com 40 pontos.
- Dez recusas. Zero antigo, troca de raio no mesmo centro, inclinação,
  deslocamento de vértice, falta da fonte, giro inconsistente, perda
  de triângulo, corpo incompatível, translação da fonte e troca de instância.
- O Windows descartou uma resposta de outra sessão válida. Quatro
  controles locais independentes do JS alteraram o tamanho, os intervalos
  de face, a tolerância ou uma coordenada em 0,0000001 mm. Todos ficaram
  sem resultado e sem possibilidade de salvar.
- Duas alterações na resposta de giro no Edge retornaram `INVALID_PATH`
  sem prévia ou gravação. Os 59 roteiros anteriores de zero mantiveram
  os resultados, os quatro controles de resposta adulterada e os hashes.
  As regressões não somam novos casos de paridade.

## Reprodução

Partir da mesma [extração isolada](F5-ZERO-MALHA.md#reprodução) no
commit acima. Manter o worker de cálculo anterior e gerar o novo painel.
Na execução registrada, `OFICINA_REGION_FIELDS` e `OFICINA_F5_PANEL`
apontaram para `panel19`. Usar um processo de compilação, conferir espaço
e evitar concorrência. Sem dependência ou licença adicional.

```powershell
cargo test @ui --test operation_editor -- turned_step_origin_ mesh_origin_ step_zero_ `
  xyz_step_matching xyz_step_holes g54_holes_change_the_whole_setup_without_moving_a_center --test-threads=1
node tests/parity/f5/panels.mjs step-turn step-zero step-mesh
node tests/parity/f5-zero-giro-check.mjs
```

Exigir código zero. Em `artifacts/131/setup-9e2fa0a5`, `native38` registra
os nove testes nativos, `operation19` a compilação do painel e `edge-23.log`
os três grupos. A opção `--local` também verifica os registros e hashes.
Nos dois processos monitorados, os menores espaços livres medidos foram
8.673.816.576 e 8.648.511.488 bytes.

Prova da reabertura no componente, sem gesto de escolha de zero ou
armazenamento no cliente. Seguem abertos os demais tipos de referência,
outras orientações, instâncias e a integração completa. F5 continua em
andamento, sem liberação de saída.
