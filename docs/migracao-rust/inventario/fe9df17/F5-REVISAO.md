# F5 · Revisão local de origem, rampas e recusas

**Pausa a pedido de Alex para preservar a cota.** [Resultados das duas comparações](EXECUCAO.md)
em `6089ac29`, `63f74938` e `a742eeab`. Igualdade em bancada nas alturas
de 12 desbastes e nos campos de seis pares 2A. O teto bruto literal segue
excedido. Sem integração ou aceite no editor. Manter os 22 pendentes,
todos os bloqueios e os seis arquivos locais. Aguardar nova orientação.

**Revisão técnica especializada em `5f9f2562`.** [Decisões e escopo](F5-RESPOSTA-1be555f5.md).
Pareceres favoráveis apenas à proteção da prévia web e ao diagnóstico
de arestas em 2B. A revisão de geometria mostrou a necessidade de avaliar
o interior dos segmentos. Nenhuma reclassificação dos 22 casos.

**Pareceres e verificação em `8e72c9b2`.** [Prévia, folga, limites e evidências](F5-CONTROLES-74df0df9.md).
Veto nas duas propostas. O reforço de estado em `0500d8a7` impede conservar
a prévia de grade fixa com parâmetros adaptativos. A integridade da resposta
do trabalhador e os cálculos das revisões 1 e 5 continuam pendentes.
Preservar os seis arquivos locais, B20 e B22. Nenhum novo aceite dos 22.

**Adendo à revisão 1 em `b63a7934`.** [Conferência da nova captura P31](p24-p31-c64a2453/P31-CONFERENCIA-74078b33.md).
Os registros reextraídos cobrem o bruto nominal da referência nas 876 ligações.
A prova de 500 µm não reproduz as proteções da grade. Em 66 travessias há
material intacto a cerca de 500,7 µm da ponta plana. Sem parecer para a
integração ou para o teste de alturas Rust. Os registros abaixo são históricos.

**Adendo local à revisão 1 em `363d1957`.** [Testemunhas, alturas e
limites da prova](p24-p31-c64a2453/P31-TESTEMUNHAS-9c409485.md).
Há 4.194 pontos XYZ de contato e 888 duplas de alturas recuperados na
referência. Faltam as normais e subintervalos do certificado da bancada
e a prova independente do bruto. Examinar primeiro as 36 ligações que
exigem maior altura na outra grade. B22 e revisão 5 inalteradas.

**Verificação numérica posterior em `48b0614e`.** A [cópia corrigida e a
prova dos dois tetos](p24-p31-c64a2453/DELTA-af404f31.md) resolvem o erro
de π no cálculo isolado da ferramenta e delimitam a divergência da sobra
bruta de 2A. Não conferem autoridade de aprovação. B22 e as revisões 5 e 1
permanecem abertas.

**Segunda solicitação local, 01/01/2027, pacote de 19h31.**
[Verificação e testes](p24-p31-c64a2453/README.md) em `bf12d818`.
A [revisão 5](p24-p31-c64a2453/REVISAO-5.md) separa 2A, com decisão de
B22 sobre o limite bruto e a primeira comparação, de 2B, com três
possibilidades condicionais e uma impossibilidade sob as duas margens.
A [revisão 1](p24-p31-c64a2453/REVISAO-1.md) registra a nova evidência de
tangência e o erro da constante de π no segundo verificador. Sem parecer
de aprovação. Conservar as 22 recusas e o bloqueio de saída.

**Revisões dos 22 casos em 01/01/2027.** [Pacote conferido e prova independente](p24-p31-9d1e9125/README.md)
em `6db42216`. Pedidos locais para [2A, revisão 5](p24-p31-9d1e9125/REVISAO-5-2A.md)
e [P31, revisão 1](p24-p31-9d1e9125/REVISAO-1-P31.md). Aguardar decisões técnicas
antes de gerar candidatos. O lote 2B exige decisão de produto separada e não
pode reduzir a proteção. Nenhuma mudança de resultado ou autorização de saída.

**Atualização após o [lote 1 de P24](F5-DIAGNOSTICO-P24.md)** em `aabb2c4316a3ebfa745b8d658ec7d0114276df65`.
Das 33 divergências, nove recusas já têm diagnóstico comprovado nos dois alvos
e duas hélices foram validadas somente no editor. Restam dez pares de círculos
sem percurso Rust e doze desbastes pausados. A revisão automática permitiu a
ação restrita ao diagnóstico após recusa. B22 e a revisão 5 para o lote 2
continuam pendentes. Exportação bloqueada. O texto abaixo preserva o histórico.

[Execução](EXECUCAO.md) · [Fases](FASES.md) · [Evidências](F5-REVISAO-DADOS.json) ·
[Pendências anteriores](F5-PREPARACAO.md) · [Verificador](../../../../tests/parity/f5-review-check.mjs)

**F5 permanece aberta.** Revisão de 01/01/2027 na branch local `experiment/131-rust-paridade`.
As 33 diferenças foram reproduzidas em Windows e WASM e pelo painel. Nenhuma delas entrou
na contagem de paridade. O bloqueio de [B20](BACKLOG.md) permanece.

| Referência | Revisão |
|---|---|
| JS congelado | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa | `8f7ee2558e593aac633af0b00bec465d121bfd99` |
| Revisão e painel | `6c4481cdb851be69969f6cecc4239dfc09dd212c` |
| Acesso à rosca | `54882db8b1074860706170e5149e95f2123b5c1a` |

## Leitura dos casos

O [roteiro de inspeção](../../../../tests/parity/f5/inspect-blocks.mjs) confrontou entradas,
hashes e resultados com [os 14 casos de superfície](F5-PAINEIS-DADOS.json) e
[as 19 diferenças de perfil](F5-PREPARACAO-DADOS.json). Os 24 casos nos quais o JS entrega
percursos somam 968 trajetórias e 21.590 pontos. Nas outras nove entradas ambos recusam, com
mensagens diferentes. Os três controles de perfis afastados, interiores ou acima do limite
continuam coincidentes.

| Grupo | Casos | Trajetórias JS | Pontos JS | Resposta Rust |
|---|---:|---:|---:|---|
| P31 · `rough` reaberto | 12 | 888 | 7.026 | `UNSUPPORTED_OPERATION` |
| P31 · `adaptive3d` após editar o bruto ou o zero | 2 | 8 | 2.412 | `UNSUPPORTED_OPERATION` |
| P24 · dois círculos, JS aceita | 10 | 72 | 12.152 | `unsupported planar context` |
| P24 · dois círculos, JS recusa invasão | 9 | — | — | `unsupported planar context` |

1. **Desbaste.** As doze reaberturas combinam quatro orientações e três ferramentas.
   `program.rs` restaura resolução adaptativa e movimento contínuo. A grade fixa da entrada
   original não certifica uma trajetória adaptativa. O JS em `src/cam/3d/surface-resolution.js`
   precisa do contato que determinou a altura, de certificados por faixa e da segunda conferência
   após arredondamento. O leitor de varredura disponível em Rust só informa uma violação.
2. **Entrada helicoidal.** Em `stock-edit-adaptive3d-2`, Z personalizado de 0,1265 mm
   leva o topo de 0 a aproximadamente −0,0005 mm após quantização em G54 em
   `src/cam/engine.js`. Assim `assumesClearedAbove` fica ativo. Em `stock-edit-adaptive3d-5`
   as margens de 0,127 e 0,419 mm eliminam a extremidade aberta. Isso explica as guardas de
   `native/project/src/machining/surface/slot.rs`. O próximo ramo em
   `src/cam/adaptive/adaptive-3d.js` exige projeção por nível e verificação dos segmentos.
3. **Pares de círculos.** No perfil exterior, a guarda de discos em
   `native/project/src/machining/planar/circle.rs` não consegue estabelecer independência.
   O JS em `src/cam/2d/profile-2d.js` testa cada segmento com folga estritamente menor que
   raio da ferramenta mais 0,0015 mm. A 10,0045 mm entre centros, o JS recusa a 45° e
   aceita a 17° e 90°. A recusa geral não demonstra invasão. Trocar a mensagem em todos os
   casos também seria incorreto. A verificação da descida vertical usa outro critério.

## B20 · duas entradas distintas

O recorte isolado em `src/cam/rotary/rotary-trace-plan.js` admite profundidade positiva
inferior ao raio. Com diâmetro 20,0008 mm, profundidade 0,0002 mm e reservas de 1 mm nos
dois lados, o arredondamento para cima leva 10,0002 a 10,001 mm, acima do raio 10,0004 mm.
A referência devolveu **dois pontos com seis coordenadas não finitas**. Esta é a contagem
correta para as menções a seis pontos nos relatos anteriores. A inspeção foi feita antes da
serialização. O Rust recusou o recorte nos dez idiomas, sem produzir uma trajetória.

A entrada de [traço DXF](../../../../tests/parity/f5/trace-review.mjs) chamou `generate()`
com fresa esférica de 4 mm, quatro vetores, dois topos e seis profundidades. Em cada topo,
o JS recusou 0,0002 e o valor binário imediatamente inferior a 0,001 mm, com e sem os dados
cilíndricos. A partir de 0,001 mm, os quatro valores testados por topo produziram os mesmos
caminhos XYZ antes do recorte. A verificação de `generateTrace` precede a chamada de
`limitRotaryTrace` em `src/cam/rotary/rotary.js`. Essa rota não reproduz a contaminação.

No painel Rust, passar de 0,001 para 0,0002 mm impediu salvar o traço XYZ e descartou a
prévia anterior. O caso com `cylinderTrace` é barrado antes pelo contexto planar não suportado.
A diferença de diagnóstico desse controle cilíndrico é adicional e está registrada em
`blocked.b20.cylinder`. Não foi contabilizada como paridade nem como parte dos 33 casos
históricos. Nem esse teste nem a guarda de profundidade qualificam outros consumidores do
recorte ou autorizam liberar B20.

## Blocos independentes

P17 e P24 já tinham cálculo e estado para estas escolhas. Faltava editar os valores no
componente compartilhado. O operador tinha de trazer o zero ou os dados da rampa já
resolvidos. Os controles reutilizam as alterações do programa, a invalidação da prévia,
os catálogos e a ferramenta selecionada. Não há autorização nova.

- [Origem G54](../../../../native/ui/src/operation_editor/origin.rs) em peça XYZ independente.
  O editor oferece as referências XY e Z, ponto, direção de X, inversão e valores personalizados
  em `face`, `parallel`, `rough`, `adaptive3d`, `zContour` e `scallop`. Uma origem ligada à
  geometria, montagem, indexado e rotativo ficam fora desse seletor. O
  [roteiro](../../../../tests/parity/f5/origins-panel.mjs) usou faceamento e paralelo, nove
  pontos, três referências XY, cinco referências Z e quatro eixos, com `updateSetupParameters`.
  As duas edições de bruto e zero que expõem a entrada helicoidal mantiveram a recusa.
- [Rampas](../../../../tests/parity/f5/ramps-panel.mjs) de um círculo DXF já selecionado.
  O ângulo pertence aos modos simples e contínuo. Passo, avanço e voltas de acabamento
  são editáveis no contínuo. O ensaio manteve a fresa plana, a seleção e o modo, incluiu
  interior, abas e hélice, conferiu campo vazio, limites inválidos e recuperação. Nenhuma
  edição de vizinhança ou da escolha de descida.
- [Desbaste adaptativo](../../../../tests/parity/f5/rough-limits.mjs) no bloco inteiro.
  `rough_refusal` em `native/project/src/machining/surface/raster.rs` só retorna o motivo da
  recusa antes da primeira amostra. As 12 bases de desbaste deram 24 recusas por orçamento
  acima de 175.000 pares faixa/camada e 36 por faixa, altura ou produto fora do intervalo
  inteiro seguro. No limite exato, 12 controles continuaram em `UNSUPPORTED_OPERATION`
  no Rust. Não se executou uma amostragem JS de 175.000 faixas.
- P26, P31 e FRT-16 somaram **73 comparações novas por alvo**. As 60 recusas de desbaste
  e os 13 casos de traço totalizaram 64 recusas, oito cálculos com 544 pontos e um descarte
  tardio. O módulo WASM também interrompeu os oito cálculos. Os controles no limite, as
  divergências, o recorte B20 e as observações exclusivas da referência não entram nos 73.

O painel egui no Windows e o canvas WASM no Edge executaram estes grupos em dez idiomas.
A prova de catálogo conferiu 136 entradas. O roteiro de bloqueios verifica se uma recusa
impede gravar o resultado e invalida a prévia. Os três cálculos nesse grupo são controles
válidos antes das edições.

| Painel em 1180 × 820 | Cenários | Edições numéricas | Cálculos aceitos | Recusas |
|---|---:|---:|---:|---:|
| [Bloqueios](../../../../tests/parity/f5/blocked-panel.mjs) | 35 | 10 | 3 | 39 |
| Origem | 10 | 6 | 70 | 0 |
| Rampas | 11 | 35 | 37 | 5 |

## P29 · acesso a Salvar no painel de rosca

A regressão em `controls.mjs` apareceu após os 30 casos protegidos. A ação de salvar a
rosca ficou fora da tela em 860 × 570. O centro do botão estava em Y = 512 no painel
`f5-worker-04` e Y = 608 em `f5-pitch` e `f5-review`. Os novos campos de passo já
tinham deslocado a ação antes deste lote. O painel agora permite rolar os parâmetros
de rosca, mantendo a área de cálculo e gravação acessível. A mudança é restrita à interface.

- O [roteiro compacto](../../../../tests/parity/f5/compact-panel.mjs) executou dez cenários
  no Windows e Edge. Calculou, conferiu acesso a Salvar, alterou o passo mínimo, conferiu
  a invalidação e a perda de confirmação do piloto, rolou, confirmou o piloto, recalculou,
  salvou e conferiu o acesso à edição. Foram 20 resultados nos dez idiomas.
- O [verificador](../../../../tests/parity/f5-access-check.mjs) comparou o relatório do
  Edge aos dados anteriores de 17 famílias e 30 casos protegidos, com 27 atualizações,
  três erros e uma recuperação. Conferiu os 31 cenários de passo e ferramenta em 1180 × 820,
  com 101 resultados e 35 recusas. O Windows repetiu os 31 pelo painel egui.
  [Contagens e hashes do novo painel](F5-ACESSO-DADOS.json).

## Cinco decisões de revisão pendentes

A revisão automática negou as cinco alterações descritas em
[F5-PREPARACAO](F5-PREPARACAO.md#p24--divergências-e-aprovações-pendentes). Nenhum
pedido foi repetido. Para retomar as frentes correspondentes, ainda é preciso avaliar
o escopo e a segurança em cada uma delas.

Em 02/01/2027 os doze desbastes e os dez pares foram [resolvidos no editor](F5-LIBERADOS.md)
sem tocar em `parallel.rs`, `parallel/grid.rs` e `vertical.rs`. Em `circle.rs` entrou a prova do par.
Os itens 1 e 5 valem agora só para o que ficou fora deles, como
o paralelo adaptativo de P32.

No mesmo dia, outro agente aprovou a [ponte](F5-PONTE.md#revisão-independente) em `46fd29e6`. Os itens 1, 2 e 3 ficam
encerrados quanto ao acesso, à exposição e ao compartilhamento. Nenhum percurso foi liberado por isso. Cada cálculo
ainda precisa da própria comparação e revisão. Os itens 4 e 5 continuam como estão.

1. Acesso a contatos e certificados em `cam-core/src/parallel.rs` e `parallel/grid.rs`.
   As doze reaberturas exigem confrontar a faixa inteira e a trajetória arredondada.
2. Escopo de `ProjectedRegion` em `cam-core/src/planar.rs`, `planar/intersections.rs`,
   `cam-core/src/lib.rs` e `native/src/lib.rs`, incluindo o módulo ausente. A hélice
   precisa de evidência de folga em cada nível nas duas edições.
3. Escopo de compartilhamento em `cam-core/src/vcarve.rs`, com prova de preservação do
   comportamento de entalhe em V. É uma pendência independente dos 33 casos.
4. Interrupção do cálculo web de furo com fresa plana e perfil vertical. A autorização
   `PlungeChoices` tem de continuar vinculada à sessão, à operação e à ferramenta.
   O cálculo protegido fica síncrono. Arquivo, parâmetros e mensagens do worker não
   conferem autorização. Também independe dos 33 casos.
5. Escopo dos arquivos `native/project/src/machining/planar/vertical.rs` e `circle.rs`
   e segurança da decisão entre círculos. Para os 19 pares é preciso conferir segmentos,
   folgas e mensagens nos dois lados do limite, preservando a guarda vertical e as recusas.

O próximo teste de F5, após a revisão aplicável, é confrontar o grupo correspondente com
as entradas preservadas, inclusive as recusas. A reprodução do erro de origem B20 requer
análise própria antes de qualquer liberação. Prosseguem as lacunas por família registradas
em [Fases](FASES.md). A referência, o núcleo, os limites de trajetória e as autorizações
foram preservados. Sem F6, simulação, NC, operação física, publicação ou atualização da issue.

## Reprodução

Ambiente e opções de compilação de [F5-EDITOR](F5-EDITOR.md#reprodução), com Node 24.21.0,
Cargo 1.101.0, wasm-bindgen 0.2.131 e Edge 159.0.4402.78. Sem dependência nova.
Os JSON foram criados uma vez com `--record`. Para conferir sem gravar, usar a raiz
e a **revisão de código correspondente** da tabela inicial com o JSON disponível.
O primeiro verificador rejeita fontes de painel posteriores. O segundo admite este
checkpoint documental. Ambos conferem os artefatos por hash.

```powershell
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/f5-review-check.mjs
# Na revisão de acesso à rosca
node tests/parity/f5-access-check.mjs
```

O executável de preparação foi preservado e conferido em `artifacts/131/f5-worker-04`.
O cálculo Windows usa `native/ui/target/debug/examples/machining.exe`. Os dois módulos
web com suas ligações ficam em `artifacts/131/f5-review`. Para a correção de acesso,
foi reconstruído somente o painel web `operation_web` em `artifacts/131/f5-access`,
sem alterar os cálculos ou sobrescrever os dados anteriores. Foi usado o mesmo destino
Cargo, sem limpeza. Havia cerca de 0,58 GiB livres em C ao final da verificação.

Testes dirigidos com as variáveis do roteiro de compilação citado. Os arquivos de origem
foram conferidos com Node. Os testes nativos usam o componente real com `egui_kittest`.
A verificação da web incluiu o canvas em navegador, sem instalação nem tablet físico.

```powershell
node --test --test-concurrency=2 tests/auto/2d/profile-2d.test.mjs tests/auto/2d/trace.test.mjs `
 tests/auto/core/origin.test.mjs tests/auto/core/setup-update.test.mjs
cargo test @ui --lib -- grid_and_hole_controls_use_the_shared_catalog
cargo test @ui --test operation_editor -- centers::review_ --test-threads=1
cargo test @ui --test operation_editor -- vertical_profile_with_cancel_and_stale_reply --test-threads=1
# Na revisão de acesso à rosca
cargo test @ui --test operation_editor -- centers::compact_thread_actions centers::thread_pitch_and_tool --test-threads=1
```

Os testes acima passaram, assim como `rustfmt --check` nos módulos alterados,
`node --check` nos roteiros e `git diff --check`. Continuam os avisos existentes sobre
`std::f64::INFINITY` do núcleo. Esta prova por componente não encerra a fase.
