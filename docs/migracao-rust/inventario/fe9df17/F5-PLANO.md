# F5 · Plano para portar o cálculo que falta · 02/01/2027

Base: três levantamentos só de leitura, reunidos no [mapa](F5-MAPA.md), sobre a revisão `d8b0028a`. Complementa
[Pendências](F5-PENDENCIAS.md) e [Fases](FASES.md). Nenhum resultado aqui conta como teste.

## Situação

O Rust calcula casos restritos de várias operações. Faltam os algoritmos gerais, perto de 15 mil linhas de JavaScript.
Furação, roscas, gravação de foto e entalhe em V não têm lacuna de cálculo conhecida em peça única.

O cálculo mais pesado do aplicativo antigo já está em Rust, em `cam-core`. O JavaScript o comanda por funções
`extern "C"`, com uma instância por cálculo. Nesse núcleo só `vcarve.rs` usa uma função do sistema (`hypot`), então
as demais contas têm os mesmos bits no Windows e no WASM.

## Decisões da coordenação

Não mudam lógica, visual nem segurança.

1. **Porte direto.** Transcrever o JavaScript que comanda o cálculo, com todas as verificações, recusas e mensagens.
   O aceite é a paridade com a referência. Não criar certificado que o JavaScript não tem. Ficam as provas já feitas
   para os 22 pedidos, os círculos e as duas hélices.
2. **Mesmo núcleo.** O porte chama `cam-core` na mesma ordem do JavaScript, sem alterar contas nem o WASM do aplicativo
   antigo. Cada cálculo tem o próprio estado, como as instâncias separadas do JavaScript. As
   [revisões 1, 2 e 3](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes) fecham quando outro agente aprovar essa ponte.
   A revisão 4, `PlungeChoices` e B20 continuam como estão.
3. **Um caminho por cálculo.** O caminho geral substitui o restrito quando passar nos mesmos casos e recusas.
4. **Saída bloqueada.** Exportação, simulação da sequência, pós e G-code continuam bloqueados até a F6.
5. **Subagentes.** Cada um recebe arquivos exclusivos. A sessão da etapa compila, testa, integra e faz os commits.

## Ordem

Cada linha é uma etapa. A coordenação pode juntar na mesma sessão etapas de arquivos separados.

| Etapa | Entrega | Depende de | Sessões |
|---|---|---|---:|
| A | Concluída. [Ponte para `cam-core`](F5-PONTE.md), comparada com o WASM do aplicativo antigo. Alturas do faceamento e do 2D (B38), `leads` desligado | — | 1 |
| B | Concluída. [2D curtos](F5-REGIOES.md): ferramentas em linha, macho em dois programas, lateral de forma | A | 1 |
| C | Concluída. [Regiões](F5-REGIOES.md): área, cavidade, silhueta e faces, com o faceamento por área | A | 1 |
| D | Concluída. [Perfil fechado](F5-PERFIL-FECHADO.md) não circular, silhueta, perfil CAD e rampas | A, C | 1 |
| E | Concluída. [Entradas e saídas](F5-ENTRADAS-SAIDAS.md) nas famílias que o porte já calcula. Superfícies, Adaptativo 3D e 2D com estratégia seguem com G, H, I e L | B, D | 1 |
| F | `contours2d` geral: polígonos, arcos, ilhas, camadas, paredes e pontas abertas | C | 2 |
| G | Paralelo adaptativo, arcos, multicamada e suavização | A | 2 |
| H | Curvas de nível e crista em malha geral, com reforço | C | 2 |
| I | `adaptive2d` geral: domínios, onda, estratégias, ligações e acabamento | F | 3 |
| J | Desbaste convencional por malha, com hélices e ordem por cavidade | A, C | 2 |
| K | Resíduo entre operações | J | 1 |
| L | Engajamento 3D, espirais, trocoidal e híbrido | I, J | 2 |
| M | Fresas especiais | G, H, J | 1 |
| N | Chanfro por CAD, linhas e malha, e faces por instância | D | 2 |
| O | Montagem: folgas, adaptador, remapeamento e encaixe | D, N | 3 |
| P | 3+1: ordem e edição das linhas, face, macho e superfícies em A e B, com B34 e B36 | B, G | 2 |
| Q | Zero por instância, vistas oblíquas e cancelamentos intercalados | O | 1 |
| R | Traçado no cilindro e texto | B | 1 |
| S | Rotativo contínuo | A | 3 |
| T | Telas que faltam nas operações 2D e integração dos furos | B a F | 2 |
| U | Fechamento: matriz das 18 operações e variantes | todas | 1 |

Placa, castanhas, contraponto e fixadores fecham na F6, com P19. A troca de documento no cliente fecha em F8 e F9.

## Cuidados

- No JavaScript, o traçado no cilindro e o rotativo só aceitam o resultado depois de montar o programa. Portar só o
  cálculo aceitaria o que o JavaScript recusa. Manter a recusa nesses pontos até a F6.
- `contourHeight` e `contourPreviousZ` não têm efeito em desenho DXF, único caso de `contours2d` hoje no Rust. A escolha
  de altura está portada em `pockets/height.rs`. Ligar às seleções por malha na etapa F.
- A crista não devolve o bloco `scallop`, e o comparador não lê `parallelOptimization`, `links` e `mesh`.
  Ampliar o comparador junto com o porte.
- O JavaScript abandona o núcleo e usa a própria conta quando a grade passa do limite. Portar também essa decisão.
