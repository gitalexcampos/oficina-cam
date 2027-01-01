# Resposta às revisões 5 e 1 · P24 e P31

Base: checkpoint `c64a2453`, referência JS `fe9df17b`. Data: 01/01/2027. Trabalho em leitura. Nenhum arquivo do
projeto foi alterado, nenhum candidato Rust do P24 foi gerado no projeto e nenhum G-code foi gravado.
**Este pacote pede parecer. Ele não aprova nem libera nada.** Os 22 bloqueios continuam.

| Bloco | Situação em bancada | O que ainda impede a liberação |
|---|---|---|
| [P24-2A](P24-2A.md), 6 casos | Movimento completo provado nos 6, sem mover ponto | Parecer 5, registro de D1 e D2, primeira comparação Rust com JS |
| [P24-2B](P24-2B.md), 3 de 4 casos | Existe percurso com as margens integrais (3,0 e 1,5 µm) | Tudo de 2A, mais autorização de Alex para percurso diferente do JS (D5) |
| [P24-2B](P24-2B.md), `oblique-above` | **Impossível** com as duas margens integrais | Mudar margem, entrada ou representação. Não proponho nenhuma delas |
| [P31](P31.md), 12 casos | Tangência corrigida. Cobertura e 876 ligações provadas | Parecer 1, ligações calculadas em Rust e segunda prova exata do bruto restante |

Ordem sugerida: 2A primeiro. Não depende de decisão de produto nova.

## Duas correções ao meu pacote anterior

- **A objeção da tangência estava certa.** A regra antiga aceitava contato lateral sem a margem em Z. Em 252
  posições junto a uma parede, 18 passavam com violação de até 2,104 mm pelo oráculo do JS. Não ocorreu nos 12 casos.
- **O piso de 2,293 µm em 2B foi retirado.** O recorte novo mantém 3,0 µm antes de arredondar.

## Como reproduzir

Requer Node e a cadeia Rust de `artifacts/` do projeto. `OFICINA` aponta para outro checkout, se necessário.
Os ensaios param se `src/` diferir de `fe9df17b`. Compile os três crates na pasta do pacote, em Git Bash:

    for c in p24/prova p31/prova p31/gerador; do bash build.sh "$PWD/$c"; done

| Ensaio | Comando |
|---|---|
| 2A: seis casos e controles | `node p24/seis.mjs` |
| 2A: negativos e retirada de cada condição | `node p24/negativos.mjs 7 240 1` e `node p24/nraw.mjs 5` |
| 2A: limites, estouro e dados truncados | `node p24/limites.mjs` |
| 2A: par igual a dois círculos isolados | `node p24/partes.mjs` |
| 2B: quatro casos e a impossibilidade | `node p24/quatro.mjs` e `node p24/impossivel.mjs` |
| 2A e 2B: pares aleatórios | `node p24/pares.mjs 7 90` |
| P31: doze casos e segunda implementação | `node p31/doze.mjs` e `node p31/segundo.mjs` |
| P31: tangência e cone | `node p31/tangencia.mjs` e `node p31/cone.mjs` |
| P31: negativos por caso | `node p31/negativos.mjs x+ball 1` |
| P31: cancelamento, extremos e controle simétrico | `node p31/cancela.mjs` e `node p31/simetrico.mjs` |
| P31: folga das ligações e malhas aleatórias | `node p31/bruto.mjs x+ball` e `node p31/malhas.mjs 11 70` |

As saídas desta rodada, feita a partir desta cópia, estão em `evidencias/`. `HASHES.sha256` cobre todos os arquivos.
Os limites de tempo de `pares.mjs` e `malhas.mjs` fazem a contagem variar com a carga da máquina.
"WASM" significa WebAssembly executado em Node. Nada aqui foi testado no editor Windows ou no Edge.
