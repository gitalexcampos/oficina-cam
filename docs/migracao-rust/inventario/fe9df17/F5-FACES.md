# F5 · Seleção de faces CAD de uma peça STEP

Código `28529be424d21cbb24fa6c17e413cdc342a9c4af`, [dados](F5-FACES-DADOS.json).
P16 parcial, com um rascunho XYZ de paralelo por faces. Uma peça, malha e
mapa originais, sem montagem, rotação, seleção de triângulos avulsos ou
`cadParallelFaces`. O host entrega os dois retratos e a fonte da peça.
A igualdade dos retratos e da tolerância é uma condição de uso do painel.
A ligação à importação real pelo cliente ainda precisa de prova.

## Comportamento conferido

- A tela recebe o ponteiro e determina o triângulo visível, incluindo o
  desempate pela primeira face. Usa a mesma função da montagem. A ordem dos
  IDs e os intervalos inclusivos de triângulos vêm do modelo OCCT.
  O clique seguinte em outro triângulo da mesma face retira a face inteira.
- O controle usa o mapa na sessão do editor. O quadro inclui câmera, área e
  revisão. O painel aplica os índices à máscara de destaque. A prova compara
  os dados selecionados e as legendas. Não há comparação de pixels.
- O JS de `fe9df17` fornece `visibleMeshHitAt`, `cadFaceIdAt` e
  `cadFaceSelection`. O teste importa no OCCT o exemplo de furo passante,
  a derivação cega e a edição do perfil. Exercita vazio, fundo, parede
  vertical, seleção desligada e ID ambíguo. Falhas conservam a seleção.
  Nenhum resultado de referência entra no processo de cálculo do painel.
- Em cada alvo houve 14 cenários, dez idiomas, 83 conferências de IDs e
  conjuntos de triângulos e 83 de texto. Quatro entradas sem mapa íntegro
  ou com divergência entre fonte, malha e tolerância desativaram os controles.
  Das 16 recusas explícitas, seis são cliques no vazio, uma é ambiguidade e
  nove são tentativas de cálculo recusadas pelo motor Rust. Essas últimas
  nove representam uma limitação do porte. Não há aceite de trajetória.
- Ao testar no Windows, uma sessão reaberta e uma edição de margem invalidaram
  o clique anterior. Editar a seleção removeu `leads.precleared`. Passaram
  dois testes de visibilidade e sete do painel, inclusive furos, seleção,
  correspondências e montagem. No Edge, além do worker normal, um controle
  negativo separado devolveu uma resposta positiva indevida. O painel recusou
  com `INVALID_PATH`, sem resultado e sem salvar. Passaram também 10 cenários
  de clique em furos, 12 de seleção na montagem, 10 de alturas STEP e dois
  cancelamentos seguidos de recálculo no exemplo de interrupção.
  As 93 leituras da montagem conferem os dados de seleção.

## Reprodução

Seguir a [extração e geração dos módulos](F5-PROGRAMA-T.md#reprodução)
na revisão de código indicada, com os auxiliares e arquivos STEP descritos
em [F5-XYZ](F5-XYZ.md#conferência-e-reprodução). Sem nova dependência.
Conferir os destinos, espaço e cota antes de compilar. Os seis arquivos
pendentes de P24 não participam da extração. Em uma pasta de saída nova,
apontar `OFICINA_F5_PANEL` e `OFICINA_REGION_FIELDS` para os módulos gerados.

```powershell
cargo test @ui --lib -- placement::assembly::step::parts --test-threads=1
cargo test @ui --test operation_editor -- mapped_faces_are_bound whole_step_face_on_a_parallel_draft `
  xyz_step_canvas xyz_step_holes xyz_step_matching assembly_pick assembly_canvas --test-threads=1
node tests/parity/f5/panels.mjs step-faces step-canvas assembly-pick step-holes interrupt
```

O verificador `node tests/parity/f5-faces-check.mjs` compara roteiro,
referência e dados arquivados. Com `--local` confere também os registros e
os dois módulos em `artifacts/131/setup-9e2fa0a5/panel12`.
A verificação dos registros não executa o editor.

Ainda faltam a projeção XY geral com ilhas e furos, os fluxos sem mapa
ou de malha transformada, os critérios próprios de desbaste e paredes,
a revisão de região e o vínculo ao cliente. Nenhum contorno aproximado,
cálculo por face, exportação, simulação ou usinagem foi habilitado.
Mantidos B20, B22, as revisões pendentes e os [22 casos adiados](BACKLOG.md#f5-22).
