# Referência rotativa do G-code

Linha de base da [etapa 0 da #75](https://github.com/gitalexcampos/oficina-cam/issues/75), calculada em `94c2e71`.
O comparador XYZ continua separado. Para reproduzir, rode na raiz do projeto

```sh
node benchmarks/rotary/run.mjs
node --test tests/auto/rotary/rotary-reference.test.mjs
```

O segundo comando compara os resultados com `reference.json`. Ele inclui a impressão digital de cada sequência de
movimentos relidos, com os dois extremos, modo, avanço de corte e G93/G94. Não regenere essa referência
automaticamente ao testar uma alteração. Analise qualquer divergência antes de aceitar uma nova linha de base.

## Peças

As peças têm 48 mm úteis, seção de raio 10 mm com 48 faces e G54 no centro do cilindro bruto de 80 mm de comprimento.
A fresa é esférica de 6 mm, com 36 mm de corte e alcance de 42 mm. O desbaste deixa 0,5 mm de sobremetal.
Nos ensaios contínuos, o bruto tem Ø60 mm. O cilindro excêntrico tem deslocamento constante.
A perna é formada por 16 intervalos longitudinais. O centro de cada seção segue uma curva de cosseno entre as
pontas no eixo e o deslocamento máximo no meio. No 3+1, o bruto é Ø28 mm e as posições são 0°, 90°, 180° e 270°.

Cada coluna de operação usa um programa independente. O acabamento contínuo exige material previamente desbastado.
A sobra é uma medida geométrica do que o programa, sozinho, deixa dentro do bruto. Não use esses números
para concluir que é possível executar somente o acabamento sobre um bloco cheio.

| Peça | Z mínimo no desbaste (mm) | Sobra (mm³) | Z mínimo no acabamento (mm) | Sobra (mm³) |
|---|---:|---:|---:|---:|
| Cilindro centrado | 10,495 | 1.248 | 9,997 | 0 |
| Excêntrico de 4 mm | 6,509 | 960 | 6,005 | 0 |
| Perna de 5 mm | 5,518 | 1.432 | 5,013 | 16 |
| Perna de 9 mm | 1,540 | 1.496 | 1,034 | 16 |
| Perna de 14 mm | Recusado | — | Recusado | — |
| Cilindro 3+1 | 9,259 | 4.288 | 8,759 | 2.784 |

Falta superfície radial em parte do giro no caso de 14 mm. Não se cria NC nesse caso. O ensaio 3+1 usa a
silhueta com a fresa contida. Isso preserva material nas extremidades da faixa. Esta etapa mantém o limite de Z
atual e não habilita nenhuma operação nova.

## Como interpretar a medição

O leitor independente aceita o subconjunto de movimentos lineares absolutos métricos destes ensaios.
O G-code informa as posições. Na medição, o movimento é trazido para o referencial da peça e a envoltória
esférica de cada segmento é avaliada sobre centros de células de 2 × 1 × 1 mm. O teste distingue cortes,
rápidos e giros. A estimativa exclui os 16 mm de apoio de cada lado. Uma sobra de zero significa que
nenhum centro medido permaneceu na região, sem excluir saliências menores que a amostragem.

A distância assinada é amostrada a cada 0,25 mm contra seções circulares circunscritas ao modelo facetado.
No acabamento, os mínimos vão até −0,020 mm. A flecha do polígono de 48 lados é cerca de 0,021 mm
e a tolerância do exemplo é 0,05 mm. A medição volumétrica não detectou remoção dentro do alvo.
Ela não certifica ausência de invasão entre amostras. A conferência de colisões usa os limites desse
dispositivo, com placa e castanhas até X −35, contraponto a partir de X 40, haste e suporte acima do bruto,
e giro de reposicionamento na altura segura. Não generalize os limites para outras montagens.

O teste compara movimentos de acabamento de cilindros nos pós Mach3, Mach4, LinuxCNC, FluidNC, MASSO
e DDCS 3.1, mais DDCS 4.1 e Expert no indexado. Também testa orientação A/B, inversão do contínuo,
recusas e adulterações. Esta conferência não substitui a revisão do operador, da fixação ou do controlador físico.
