# P24 · Corredor nominal certificado para os 19 pares de círculos

Parecer técnico independente, 01/01/2027. Checkpoint `258d0364`, branch `experiment/131-rust-paridade`.
Referência JS `fe9df17b` (`src` idêntica no checkpoint). Nenhum arquivo do repositório foi alterado.
Não há trajetória nem G-code gravado: as bancadas guardam só métricas e vereditos.

## Conclusão

**É viável.** A solução troca a pergunta. Em vez de decidir, antes do cálculo, se dois círculos ideais
estão longe o bastante, o programa calcula, ajusta no máximo dois pontos por caso e **prova o percurso
já arredondado contra o círculo nominal**. Sem prova, continua a recusa atual.

| Grupo | Resultado na bancada |
|---|---|
| 10 aceites do JS | 10 certificados com margem nominal de 1,5 µm após arredondar a 0,001 mm |
| 9 recusas do JS | 9 reproduzidas: mesmo contorno, mesma corda, mesma causa (inclusão ou distância) |
| Vereditos JS, Windows e WASM | 3.660 pedidos, zero divergência |

A bancada usou os percursos do JS como entrada. Os percursos do próprio Rust só existirão depois da
revisão 5. Esse é o primeiro teste do lote 2, e não foi feito.

## O que a medição revelou

O par tem uma folga total fixa: distância entre centros, menos os dois raios, menos o diâmetro da fresa.
Ela se divide entre a própria peça e a vizinha. Valores em µm, com distância exata de cada segmento ao
círculo nominal.

| Caso | Folga total | Vizinha, JS antes de arredondar | Vizinha, JS depois | Própria, JS depois |
|---|---:|---:|---:|---:|
| `boundary` | 5,5 | 1,500 | 1,500 (falta 1 bit) | 2,595 |
| `diagonal-above` | 5,0 | 1,495 | 1,597 | 2,558 |
| `oblique-above` | 4,5 | 1,477 | **1,322** | 2,495 |
| `y-axis` | 4,5 | 1,489 | **1,000** | 2,674 |
| seis variantes a 17° | 5,4 | 2,377 | 2,278 | 2,513 |

1. **Dois aceites do JS violam a margem nominal no programa arredondado.** Portar o JS literalmente
   reproduziria isso. Não é colisão: a folga segue positiva.
2. **O espaço existe.** A compensação própria é de 4 µm. Descontados 1 µm de flecha e 0,707 µm de
   arredondamento, o que ela garante hoje é 2,293 µm. Com 1,5 µm da vizinha, bastam 3,793 µm. O par mais
   apertado tem 4,5 µm.
3. **A guarda atual também não garante a margem depois de arredondar.** Em 3.000 pares sintéticos que ela
   aprovaria (folga total de 5,5 a 6,2 µm), 189 ficaram abaixo de 1,5 µm, com mínimo de 1,028 µm. Isso está
   fora dos 19 casos e vale para JS e Rust. Sugiro registrar em B22. Não faz parte desta proposta.

## Especificação

### 1. Diagnóstico de referência, que só pode recusar

Percorre a primeira passagem na ordem do JS, com a mesma dispensa por caixas, e compara cada corda com o
polígono vizinho em aritmética inteira. Ao encontrar a primeira inclusão ou distância estritamente
inferior a 1,0015 mm, devolve a mensagem do JS. **Não achar falha não autoriza nada.**

É necessário porque o nominal sozinho não reproduz as recusas. `below` tem folga total de 5,5 µm e é
recusado. `y-axis` tem 4,5 µm e é aceito.

### 2. Gerador do corredor, sem autoridade

Mantém o percurso atual. Só altera um ponto cujo arredondamento ultrapasse a reta que separa o contorno
da vizinha. Nesse caso escolhe, entre pontos da grade de 0,001 mm, o mais próximo que fique entre o piso
da própria peça e essa reta. Sem ponto válido, recusa. Z, avanços, ordem e quantidade de pontos não mudam.

### 3. Certificado sobre o movimento arredondado, a única autoridade

Recebe as coordenadas inteiras da grade e os círculos nominais. Não conhece o gerador nem o caso.
`C` é o centro, `R` o raio do alvo, `ρ` o raio da fresa, `i` o contorno e `j` a vizinha.

| Prova | Condição | Por que cobre o movimento inteiro |
|---|---|---|
| Vizinha | Todo vértice `v` satisfaz `(Cj − v)·(Cj − Ci) ≥ (Rj + ρ + 0,0015)·‖Cj − Ci‖` | O semiplano é convexo. Se os vértices estão nele, cada segmento, rampa ou ligação reta entre eles também está. |
| Própria | Distância de `Ci` a cada segmento ≥ `Ri + ρ + sobremetal + 0,002293` | É a distância exata ao segmento inteiro, não a amostras. |
| Altura | Espessura total ≤ corte útil | Abaixo do topo só existe o cilindro cortante. A prova XY vale para todo Z, inclusive entradas e retrações verticais. |
| Ligações | Deslocamento entre contornos acima do topo | Não há material nominal nessa altura. |
| Forma | Sem arcos, origem XYZ sem rotação, grade métrica de 0,001 mm | Fora disso a prova não se aplica e recusa. |

A aritmética é inteira e exata. Valor fora da faixa representável ou estouro resulta em recusa.

### Ligação com o planejador

A guarda de discos continua sendo o primeiro teste. Quem passa por ela hoje segue o mesmo caminho, sem
mudança de bits. Só onde hoje sai `unsupported planar context` entram diagnóstico, gerador e certificado,
nessa ordem. Falha do certificado mantém `unsupported planar context`.

## Por que não repete a proposta recusada

| | Revisão 5 recusou | Esta proposta |
|---|---|---|
| Quem autoriza | A distância entre cordas e polígono | O certificado nominal após arredondar |
| `vertical.rs` e `segment_gap` | Expostos | Intactos, sem uso |
| Papel do teste de cordas | Substituir a guarda | Só acrescentar recusa e mensagem |
| Validação final | Ausente | É a própria condição de aceite |

`circle.rs` precisa mudar na guarda de vizinhos. **A revisão 5 continua obrigatória e esta proposta não a dispensa.**

## Impactos

- **Arquivos.** Novos `planar/neighbor_diagnosis.rs`, `planar/corridor.rs` e `planar/corridor_proof.rs`.
  Em `circle.rs`, a guarda de vizinhos e a montagem das linhas. Sem mudança em `vertical.rs`, `cam-core`,
  JS ou dependências. O lote 1 também retira o aviso provisório de `profile_note.rs`, que fica inalcançável.
- **Percurso.** Seis aceites ficam iguais ao JS. Nos outros quatro mudam uma ou duas posições XY por caso
  (repetidas nas voltas), em até 1,414 µm. O maior ângulo de rampa passa de 2,891° a 2,896° em
  `oblique-above`, com limite de 5°, e não muda nos demais.
- **Peça.** Ambos os círculos nominais ficam intactos. A sobra máxima nos vértices é de 4,664 µm, a mesma
  do JS. O critério proposto é não inferioridade: preservar o nominal e não deixar mais sobra que a
  referência. Ele dispensa inventar uma tolerância dimensional.
- **Mais recusas que o JS, nunca menos proteção.** Em 212 pares aleatórios aceitos pelo JS, 189 foram
  certificados e 23 recusados, todos com folga total abaixo de 5,5 µm.

## Evidência de bancada

| Ensaio | Resultado |
|---|---|
| Certificados conferidos por oráculo independente de amostragem densa | 0 reprovados em 189 |
| Percursos adulterados em até 3 µm por eixo | 1.134, dos quais 142 violavam a margem. Todos os 142 barrados |
| Controles negativos de ligação baixa, corte útil curto e arco | Barrados nos 12 percursos testados |
| Menor folga da vizinha nos certificados aleatórios | 1,557 µm |
| Vereditos JS, executável Windows e WASM em Node | Iguais em 3.660 pedidos |

Limites: o gerador foi testado só em JS. O diagnóstico foi depois comparado em Windows e WASM no pedido do lote 1.
A grade de 2⁻⁵² mm do certificado é grossa demais para coordenadas abaixo de 1 mm e deve passar a 2⁻⁷² mm no lote 2. Não houve teste no editor, no Edge, em tablet
ou em máquina. A margem de 1,5 µm é numérica. Não cobre batimento, folga mecânica ou flexão.

## Decisões que faltam

1. **B22, manutenção CAM.** Ratificar 1,5 µm contra o nominal depois de arredondar, piso próprio de
   2,293 µm (o que a compensação atual já garante) e igualdade aceita em comparação exata.
   **A igualdade só decide `y-axis`**: na grade de 0,001 mm o único ponto possível fica na margem, com
   excesso de 1,7 × 10⁻¹⁶ mm. Se a igualdade for recusada, `y-axis` continua bloqueado e os outros 18 seguem.
2. **Revisão 5.** Aprovar a mudança em `circle.rs` e os três módulos novos.
3. **Escopo, Alex.** A autorização atual cobre só os 19 pedidos. Recomendo começar restrito a eles, como já
   faz `profile_note.rs`, e decidir depois a extensão a outros pares.

## Plano e critérios de aceite

**Lote 1 · diagnóstico. Não libera nenhum percurso.**

- As nove recusas devolvem a mensagem do JS, com contorno, corda e causa iguais a `F5-PARES-DADOS.json`.
- Os dez aceites continuam em `unsupported planar context`. Os três controles não mudam.

**Lote 2 · corredor e certificado. Só após B22 e a aprovação do lote 1.**

- Percurso do Rust antes do ajuste idêntico ao JS nos dez casos. Se divergir, parar.
- Depois do ajuste: seis casos iguais ao JS. Quatro com até duas posições XY distintas e até 1,42 µm.
  Z, avanços, ordem, rampas, guias, sentido e rotação iguais.
- Certificado favorável nos dez, refeito sobre o resultado entregue pelo editor.
- Arredondar de novo a saída não altera nenhuma coordenada.
- Adulterar um ponto, a seleção, a fresa, a origem ou o corte útil invalida o certificado.

**Nos dois lotes, em Windows e WASM no Edge.**

- 22 pedidos por chamada direta e pelo editor, com respostas idênticas entre alvos.
- Comparador `f5-profile-note-check.mjs` atualizado para os novos resultados, sem alterar os dados
  congelados.
- Guarda vertical, B20 e as duas hélices sem mudança. Dez idiomas, cancelamento, resposta tardia, edição,
  recálculo e reabertura.
- Ensaio aleatório com oráculo independente: nenhum certificado reprovado.
- Exportação bloqueada e resultado inelegível. Na F6, o certificado deve ser refeito sobre as palavras XY
  emitidas. Saída em polegadas usa outra grade e fica recusada até prova própria.

## Reprodução

Na pasta deste documento, com Node 24.21.0. O protótipo Rust fica em `proto`, sem dependências.

| Arquivo | Conteúdo |
|---|---|
| `base.mjs` | Folgas nominais do JS antes e depois de arredondar |
| `run19.mjs`, `corridor.mjs`, `exact.mjs` | Gerador, certificado e aritmética exata |
| `diagnose.mjs` | Primeira falha dos 19 casos contra `F5-PARES-DADOS.json` |
| `fuzz.mjs 600` | Pares aleatórios, oráculo e percursos adulterados |
| `cross.mjs` | Vereditos em JS, Windows e WASM |
| `extra.mjs` | Rampa, Z, junções e guarda atual após arredondar |
