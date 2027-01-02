# F5 · Grade fixa, arredondamento e funções · 02/01/2027

Fecha B24, B25 e B26 do [backlog](BACKLOG.md#achados-ao-resolver-os-22). Referência `fe9df17`.

## Alturas e ligações (B26), `078bf150`

| Operação | Campos devolvidos, como no JavaScript |
|---|---|
| Paralelo na grade fixa | Entrada, recuo, ligações diretas e curvas |
| Desbaste na grade fixa | Entrada e recuo |
| Crista | Entrada e recuo, só com mais de um percurso e tempo estimado menor |
| Rasgo aberto do adaptativo | Recuo, que faltava |
| Nível Z e foto | Nenhum |

- No paralelo os quatro campos andam juntos. A altura conta com o corte da ligação, e usar uma sem a outra é inseguro.
- Ligação só existe com a prova do cortador completo. Curva recusada volta à reta já provada.
- Passado o limite de trabalho, as alturas saem do bloco inteiro, igual ao JavaScript.
- `meshTolerance` que não seja número é recusada no paralelo. O JavaScript converteria o texto.
- `tests/parity/f5/surface.mjs` compara os campos em todos os casos, inclusive a ausência.

## Malha da crista (B37), `d8b0028a`

Achado na varredura aleatória, anterior a esta etapa. Quatro de 90 pedidos moviam pontos em 0,001 mm.
Após a correção, 270 pedidos iguais.

## Empates (B24), `3e98343e`

Os valores errados eram 0,0195 com três casas, 0,000155 com cinco, 5e-7 e 0,0000775 com seis. Em dois milhões de
empates por número de casas, a regra nova não erra nenhum. As cinco cópias têm teste.

## Funções (B25), `28304686`

Diferenças de bits contra o Node 24.21 (V8 13.6), em 40.000 argumentos por local, salvo indicação.

| Local | Sistema no Windows | Portada, Windows e WASM | Edge 159 contra Node |
|---|---:|---:|---:|
| `indexed.rs` e `session.rs`, `tan`, 99 valores | 1 | 0 | 3 |
| `floor_corners.rs`, `tan` | 2.270 | 0 | 2.019 |
| `floor_plan.rs`, `tan`, 450 valores | 22 | 0 | 24 |
| `photo.rs`, `tan`, 1.781 valores | 79 | 0 | 66 |
| `floor_corners.rs`, `acos` da flecha e do produto | 2 e 275 | 0 | 2 e 1.613 |
| `floor_plan.rs`, `acos` | 47 | 0 | 77 |
| `contact.rs`, `acos` e `atan2` | 658 e 6.985 | 0 | 1.787 e 6.990 |
| `carve.rs` e `chamfer.rs`, `acos` | 2 e 21 | 0 | 2 e 33 |
| `carve.rs` e `chamfer.rs`, `atan2` | 7.449 | 0 | 7.458 |
| `finish.rs`, `atan2` | 9.319 | 0 | 9.305 |
| `pockets/helix.rs`, `acos` | 497 | 0 | 2.281 |
| `planar/pocket.rs`, `acos`, não trocada | 0 | 0 | 0 |
| `tones.rs`, `exp`, não trocada | 3.414 | sem porte | 3.524 |
| Distâncias com `hypot`, não trocadas | 15.367 | 0 | 0 |

- O Node e o Edge atual diferem entre si, sempre no último bit. É limite da referência, não defeito. Em `atan2` e
  `exp` o sistema do Windows ficava mais perto do Edge. Foi escolhido o Node, que roda os oráculos e já dava os
  mesmos bits do WASM.
- No uso simulado de cada local, a diferença só aparece onde o número sai sem arredondar, no diâmetro de aperto,
  na inclinação da foto e no ângulo informado da hélice. Nenhuma contagem de passos ou limite mudou.

## Conferência no código final

| Grupo | Casos por alvo, Windows e WASM |
|---|---:|
| `surface` | 225 |
| `planar` | 215 |
| `pockets` | 73 |
| `indexed` | 192 |
| `holes` | 370 |
| `step` | 10 |
| `setup` | 486 |

São 1.571 por alvo, sem diferença. Houve duas revisões independentes, só de leitura. A primeira levou à recusa de
`meshTolerance` em texto, a uma ordenação que nunca interrompe o cálculo e a seis casos novos. A segunda não achou
defeito que impedisse a entrega.

Não foram repetidos `selection`, `assembly` e `rotary`, os roteiros de painel nem o editor completo. Dos 119 testes
da biblioteca, os 104 de cálculo passaram antes dos últimos ajustes. Depois deles passaram só os dirigidos aos
módulos alterados, e as provas longas de círculos e do bruto não foram refeitas. O Edge foi usado na medição das
funções. A comparação do cálculo em WASM rodou no Node. Nenhum caso reduz o recuo do rasgo aberto por corte
anterior nem chega ao limite de facetas das ligações.
