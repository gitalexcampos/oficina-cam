# F5 · Arestas STEP no painel de Chanfro 2D

V-IMP e P25, parciais. Código `58056191d8c1c6b7ad2b6254a4a02d03666665e2` e
[dados da verificação](F5-ARESTAS-DADOS.json). Este lote cobre a seleção
no rascunho XYZ de uma peça original, com modelo e fonte fornecidos pelo
host. O cálculo dessa combinação continua indisponível.

## O que foi comparado

O teste importa `chamfer-plate.step` e `chamfer-rounded-pocket.step` no
OCCT. A referência de `fe9df17` usa `chamferPickTargets`, `pickChamferGeometry`
e `toggleChamferLines`. Para o lado manual, exercita o módulo original
`createChamferEditor` com os elementos mínimos do menu em memória.
As entradas interativas entregam ao painel a fonte STEP, a malha, o
modelo original e parâmetros sem aresta selecionada. A lista esperada
do JS fica no comparador.

O verificador usa ainda `pickLineAt`, `lineSourceOptions` e
`setChamferEdgeHeight` originais, com os campos mínimos do aplicativo.
Na placa e no bolso, o JS preserva a referência da aresta marcada ao
ampliar para a cadeia e retira essa referência ao remover a cadeia.
A [comparação adicional](#vínculo-do-lado-e-conflito-de-altura) tem
resultados próprios, separados dos 21 roteiros do primeiro lote.

O leitor STEP em `assembly/targets` percorre as curvas das faces na ordem
da fonte. O editor associa cada segmento horizontal e arco aberto à sessão,
confere os IDs e a geometria restaurada e aplica a altura inicial em relação
ao topo do bruto. O painel desenha as linhas e usa a mesma projeção da cena
para resolver o clique. Uma alteração retira a confirmação do bruto e a
indicação anterior de região desimpedida.

## Resultados em 02/01/2027

O painel egui recebeu cliques pelo teste nativo do Windows e pelo navegador
Edge 159.0.4402.78 com WASM. Por alvo, 21 cenários e 151 conferências dos
dados da seleção, incluindo as ordens dos candidatos e das arestas marcadas.

- Dez roteiros de interação, um por idioma. A placa tem oito segmentos.
  A outra peça tem 40 arestas, incluindo 16 arcos. Clicar na cadeia superior
  marca quatro ou oito elementos, respectivamente. Um novo clique os retira.
  Também foram conferidos o lado manual de uma aresta, a inversão, a reposição,
  o clique com seleção desligada e o zoom entre pressionar e soltar o ponteiro.
- Onze reaberturas de rascunho em português. Uma recuperou o arco e o lado
  manual. Dez desabilitaram a seleção por ID ausente, extremos invertidos,
  sentido do arco, duplicação, tolerância, lado inválido ou sem aresta,
  fonte ausente ou ilegível e amostra do arco modificada.
- Das 20 recusas explícitas, dez preservaram a seleção ao clicar num vértice
  ambíguo. As demais foram tentativas de calcular pelo painel. O Rust ainda
  só calcula o ramo vetorial do chanfro. Nenhuma trajetória foi aceita.
  No Edge, o teste adicional de uma resposta positiva indevida do worker
  retornou `INVALID_PATH` e zero resultados.
- Passaram os quatro testes nativos, incluindo a rejeição de alterações
  de outra sessão ou revisão. Em ambos os alvos foram repetidos os 14
  cenários de [faces STEP](F5-FACES.md) e 12 de seleção em montagem.
  As 93 leituras da montagem são dados da seleção. No Edge foram comparados
  os dois registros com a execução anterior, inclusive a negativa de P16.

## Reprodução

Usar a [extração limpa e geração dos módulos](F5-PROGRAMA-T.md#reprodução)
no commit indicado acima, com os [auxiliares de XYZ](F5-XYZ.md#conferência-e-reprodução)
e os dois arquivos de `tests/fixtures` citados no início. Excluir da árvore
de compilação as seis alterações locais de P24 que aguardam revisão. Conferir
espaço, cota e destino dos dois manifestos. Usar uma nova pasta de saída e
apontar `OFICINA_REGION_FIELDS` e `OFICINA_F5_PANEL` para ela. Mantidas as
dependências e licenças anteriores. Exigir saída zero de cada comando.

```powershell
cargo test @ui --test operation_editor -- chamfer_edges_and_chains chamfer_side_is_bound `
  whole_step_face_on_a_parallel_draft assembly_pick --test-threads=1
node tests/parity/f5/panels.mjs step-edges step-faces assembly-pick
node tests/parity/f5-arestas-check.mjs
```

A última linha regenera a expectativa e compara os dados registrados.
Na árvore com as evidências originais, acrescentar `--local` para verificar
também os hashes dos módulos de `panel14` e dos registros `windows-27.log`,
`worker14.log`, `operation14.log` e `edge-16.log` sob
`artifacts/131/setup-9e2fa0a5`. A regressão compara ainda `edge-13.log`.
Esta checagem de arquivos não executa o painel.

## Vínculo do lado e conflito de altura

Complemento em `d7bb182ef0316aff16506d11d1128470c88cfcf1`, [dados](F5-VINCULOS-DADOS.json).
A partir de um rascunho com um lado direito explícito, o teste reproduz
`pickLineAt` do aplicativo e os eventos do módulo `createChamferEditor`.
O painel recebe os mesmos parâmetros iniciais e cliques. A seleção vem
da fonte original. A comparação usa a ordem e a geometria de cada ID.

Por alvo, dez roteiros nos dez idiomas, 90 conferências de seleção e
dez conferências da mensagem visível. Na vista superior, a ampliação
preserva o lado da aresta escolhida. Em cinco roteiros a retirada da
cadeia da placa remove o vínculo. Nos outros cinco, retirar apenas o arco
do bolso remove o lado dele. Voltar a selecionar a cadeia ou o arco não
reintroduz a escolha anterior. Não se editam vários lados nesse teste.

Na vista lateral, o painel selecionou a aresta frontal inferior `step-61`
em vez da traseira sobreposta. A tentativa de juntar a superior à inferior
foi recusada nos dez roteiros. A inferior e a altura ficaram intactas.
Retirar a inferior permitiu escolher a superior frontal `step-70`. O topo
voltou a ser calculado em relação ao bruto. Sem prévia ou gravação.

`windows-28.log` registra a primeira falha. O teste comparava a causa
interna com a legenda em inglês. O painel já traduzia o texto no desenho.
Agora o mesmo método fornece o texto para a legenda e para a conferência,
sem mudança do catálogo, da seleção ou do cálculo. A prova verifica a
causa original, a presença da legenda na tela e a tradução do JS.
`windows-29.log` passou, assim como `edge-17.log`, com o painel de
`operation15.log` e os arquivos do cálculo idênticos aos de `panel14`.
Ambos os módulos estão em `panel15`. Para reproduzir, preparar a nova
revisão como acima e executar em diretórios próprios.

```powershell
cargo test @ui --test operation_editor -- chamfer_edge_links_and_height_conflicts --test-threads=1
node tests/parity/f5/panels.mjs step-edge-links
node tests/parity/f5-arestas-check.mjs
```

## Limites

Continuam pendentes a seleção de perfis circulares fechados, a determinação
automática do lado, os lados de várias arestas, as transformações e montagens,
a integração do cliente e o cálculo de chanfro STEP. Não tratar um círculo
completo como aresta aberta. A prova do componente não abrange desenho
em dispositivo físico, persistência no cliente, simulação ou saída NC.
Preservados os [22 adiados](BACKLOG.md#f5-22), as revisões e os bloqueios.
