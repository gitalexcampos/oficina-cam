# F5 · P24 · Evidência dos 19 pares circulares

[Revisão dos 33 casos](F5-REVISAO.md) · [Dados dos pares](F5-PARES-DADOS.json) ·
[Verificador](../../../../tests/parity/profile-witness.mjs) · [Entradas originais](../../../../tests/parity/f5/profile-extra.mjs)

**Os 19 pares continuam bloqueados em Rust.** O ensaio distingue a causa das respostas
da referência. Não altera um único aceite, recusa, diagnóstico ou tolerância no aplicativo.

## Revisões e procedimento

- Referência JS `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, prova anterior
  [F5-PREPARACAO-DADOS](F5-PREPARACAO-DADOS.json) preservada.
- Entrada `fc43c2dc68a5cf13d8224871d7693cf6a4eb45be`. Roteiro testado em
  `84d1769c11007f045b48bba961bcd58ec56c0a22`, branch local `experiment/131-rust-paridade`.
- Com Node 24.21.0, executar `node tests/parity/profile-witness.mjs` na raiz para conferir
  o JSON. A gravação original usou `--record` com criação exclusiva.

Os hashes das 22 entradas e respostas, incluindo três controles, foram confrontados com a
prova anterior. O exame usa os 19 registros pendentes. A coluna Rust vem da revisão
já reproduzida e continua em `unsupported planar context`. O verificador confirma que
as fontes relevantes continuam intactas. Não foi necessário recompilar ou recalcular
trajetórias Rust para medir o comportamento do JavaScript.

A bancada avalia as funções privadas originais de `src/cam/2d/profile-2d.js` sem editar
a referência. Observa a primeira passagem radial dos dois círculos exteriores DXF com
fresa plana de 2 mm. Só o caso de largura teria outra passagem, e a primeira já falha.
O predicado original recebe o valor devolvido por `segmentClearance` sem transformação.
O relatório distingue as chamadas efetivas, a primeira falha e o menor valor observado
em uma leitura separada de todas as cordas nos dois sentidos entre os contornos.
O índice de aresta começa em zero. O valor −1 é o indicador da referência para uma ponta
do segmento do lado proibido da fronteira. Não representa uma distância física de −1 mm.

## O que separa os casos

O JS testa folga **estritamente inferior** a 1,0015 mm. A igualdade em `boundary` não
dispara a recusa. Em `below`, a folga é 1,0014999990000035 mm. A inversão da ordem
das 6.086 consultas completas preservou cada valor, incluindo as nove recusas.
A primeira falha não é necessariamente o mínimo. Em `width`, por exemplo, a primeira
falha mede aproximadamente 1,001227 mm e o mínimo é 0,902259 mm.

As três entradas abaixo têm separação nominal de 10,0045 mm. O círculo compensado tem
raio de 5,004 mm e 158 cordas. O vizinho tem raio de 4 mm e 141 cordas. Para os círculos
ideais a separação radial nominal seria 1,0005 mm. A amostragem das duas circunferências
inscreve polígonos com orientações relativas diferentes.

| Ângulo | Consultas do predicado | Menor folga entre as amostras em mm | JavaScript | Rust |
|---|---:|---:|---|---|
| 17° | 316 | 1,0016251688982212 | aceita | recusa |
| 45° | 20 | 1,001032952483483 | recusa por invasão | recusa genérica |
| 90° | 0 | 1,0017373562646341 | aceita | recusa |

A 90° a verificação por caixas já dispensa as consultas de segmento. A medição completa
confirma a decisão sobre as cordas. Para isolar o arredondamento da consulta, o teste
também verifica três desigualdades usando inteiros sobre os vértices binários da referência.
Multiplicar as coordenadas destas entradas por 2⁵² preserva seus valores. A comparação
usa quadrados e limites decimais racionais, sem raiz ou divisão em ponto flutuante.

- A 45° a distância entre os vértices 20 e 88 é inferior a 1,0012 mm.
- A 17° as normais das arestas 7 e 86 separam os dois pares de polígonos por mais de
  1,0016 mm. A 90° as arestas 39 e 118 demonstram o mesmo limite. A projeção linear
  de cada segmento está entre as projeções de suas duas pontas.

Esses limites refutam a explicação por mero arredondamento na consulta de 45° e 90°
para os vértices observados. Nada aqui valida o volume varrido, arcos ideais, colisões
ou uma mudança da guarda conservadora. Os dez aceites descrevem o JS. Nos outros nove
casos ambos recusam, mas a equivalência do motivo permanece sem demonstração em Rust.

## Parecer conceitual e decisão

Após a autorização pessoal do operador, o Claude Code respondeu a duas consultas sem
pasta de trabalho, código ou arquivos do projeto. A primeira destacou as lacunas de
contato e certificados por faixa nos 12 desbastes e de projeção e folga por nível nas
duas hélices. A segunda sugeriu separar ordem, discretização e precisão nos pares.
O teste acima verificou essas hipóteses com os valores do checkout. A soma de raios
sugerida como hipótese era 9,003 mm. As três entradas usam 9,004 mm. Os vereditos
da referência já eram conhecidos antes do exame, portanto a análise é retrospectiva.

O parecer orientou o diagnóstico e não constitui revisão de código ou autorização.
Continuam pendentes as [cinco decisões](F5-REVISAO.md#cinco-decisões-de-revisão-pendentes),
as 33 diferenças, o diagnóstico cilíndrico adicional e o bloqueio B20. Nenhuma das
propostas recusadas foi repetida. O próximo passo para P24 depende da revisão de escopo
e segurança de `vertical.rs` e `circle.rs`, com as nove recusas preservadas.
