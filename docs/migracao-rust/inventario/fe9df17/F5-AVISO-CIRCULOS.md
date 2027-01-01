# F5 · P24 · Explicação de três recusas no painel

**O painel agora exibe a mensagem localizada da referência em três recusas e mantém visível
o erro original do Rust.** O cálculo continua devolvendo `unsupported planar context`.
O operador recebe uma explicação da geometria selecionada mesmo quando a guarda do
planejador rejeita o contexto antes de verificar as cordas. A divergência de causa no
cálculo permanece. A [matriz de entrada](F5-TRANSFERENCIA.md) continua com duas hélices
comprovadas e 31 pendências, incluindo os 19 pares e os 12 desbastes.

| Revisão local de 01/01/2027 | SHA |
|---|---|
| Referência JS | `fe9df17bdc9875d3366f924650b79fb10d4da0c5` |
| Entrada limpa em `experiment/131-rust-paridade` | `52e4a6812079b80f614dc27ef89e4b9a237e8394` |
| Código e testes do painel | `29cf1c8523a948de76b0908f64732e399d7caaa9` |

## Por que estes três casos

Na [prova anterior](F5-HELICES-EDITOR.md#complemento-do-claude-máx-e-limites-dos-demais-pedidos),
a hipótese de distância menor que 1 mm entre fronteiras falhou inclusive na inclusão
concêntrica. Há um fato mais simples disponível nos três casos em que o JS devolve o
indicador −1. O ponto de início do contorno compensado já pertence estritamente ao interior
da vizinha selecionada. O ponto e a vizinha são os da primeira corda reprovada pelo JS.

| Caso | Contorno de origem / vizinha, a partir de zero | Corda | Ponto inicial em mm | Consultas anteriores |
|---|---|---:|---|---:|
| `profile-extra-crossing` | 0 / 1 | 0 | X 25,004 e Y 20 | 0 |
| `profile-extra-tangent` | 0 / 1 | 0 | X 25,004 e Y 20 | 0 |
| `profile-extra-nested` | 1 / 0 | 0 | X 25,004 e Y 20 | 234 |

A primeira amostra fica no eixo horizontal positivo do círculo. A discretização de
referência limita a flecha a 0,001 mm. O aviso só descreve inclusão estrita com
reserva de 0,01 mm no interior do disco. Para o par concêntrico, o contorno compensado
de maior raio antecede o menor. Todos os pontos de suas cordas ficam a pelo menos
11,003 mm do centro, e a primeira vizinha tem raio de 4 mm. O [teste independente](../../../../tests/parity/f5-profile-note-panel.mjs)
reexecuta as 234 consultas anteriores e confere a inclusão no polígono real por
produtos inteiros exatos para cada aresta. A reserva da explicação não muda o limiar
de aceitação, nem estabelece uma margem de segurança da máquina.

- O [editor](../../../../native/project/src/machining/editor/profile_note.rs) restringe
  a observação aos três pedidos inteiros. Verifica a ordem dos perfis, campos do
  estoque, dados DXF e os 31 parâmetros, inclusive 12.000 rpm. Não usa o ID do caso ou
  respostas guardadas. No círculo de raio 10 mm a ordenada final do DXF difere da
  inicial em uma unidade de representação. O teste de identidade usa o seno de uma
  volta do próprio importador, sem aceitar uma faixa de valores.
- O [painel](../../../../native/ui/src/operation_editor.rs) pede o texto só após
  `Editor::finish` consumir a resposta atual e registrar a falha. Preserva a recusa
  e o resultado bruto. A tradução vem do catálogo compartilhado com os dez idiomas.
  A edição invalida o aviso, uma resposta atrasada não o instala e o recálculo
  o apaga até a nova entrega. O aviso não participa de cálculo, validação, seleção
  de ferramenta, autorização de mergulho, gravação, elegibilidade ou exportação.
- Nos seis casos `below`, `diagonal-below`, `oblique-below`, `width`, `offset` e
  `allowance`, a primeira falha registrada é uma distância positiva em outra corda.
  A inclusão do primeiro ponto não a explica. Atribuir o mesmo aviso por semelhança
  com os três exemplos perderia a distinção nos controles de limite. A revisão 5
  condiciona a verificação de vizinhos. Os dez aceites JS também dependem da decisão
  de manutenção sobre [B22](BACKLOG.md). Não se fez nova tentativa de mudar a guarda
  ou expor `segment_gap`. Não houve alteração em `circle.rs`, `vertical.rs`, núcleo,
  referências, legado ou autorizações.

## Testes e reprodução

- [Comparação das respostas brutas](../../../../tests/parity/f5-profile-note-check.mjs)
  de 22 entradas intactas, pela chamada direta e pelo editor. As 44 respostas por alvo
  coincidiram com os binários anteriores de Windows e WASM. Os três controles válidos
  coincidiram com o JS. Os 19 casos mantiveram a recusa original. SHA-256
  `9d9c2a26c1e37b0b7304c727deb37328eb516d28cfbd7f84fb45753a5eb12f4e`.
- Painel egui nativo e Edge 159.0.4402.78 com canvas, teclado, ponteiro e worker
  local. 46 cenários por alvo. Foram 30 combinações de caso e idioma e os outros
  16 pares sem aviso. Três edições de avanço e restaurações em português verificaram
  a retirada da mensagem e seu retorno após recálculo. No Edge, 58 cliques, seis
  edições, três interrupções, 52 recusas, 33 avisos comparados e nenhuma saída.
  SHA-256 dos cenários `918d48c266299ab24acfcf9f3bde0a8641beaad6df06c56659c2113811a7aa45`.
  No primeiro ensaio de tela, o texto já estava disponível antes do quadro em que
  egui desenhou o aviso. O teste agora aguarda o elemento e verifica a posição visível.
- Passaram 13 testes internos de usinagem e 26 testes de integração de cliente,
  edição, entrega e hélices. Os 53 cenários anteriores permaneceram válidos nos dois
  painéis, incluindo as hélices e B20. No Edge houve 42 comparações integrais, 39
  recusas esperadas e duas interrupções. SHA-256 dos cenários preservados
  `cfdd0d986b43ea46232c63c0e11540872534afa46bb8b1971d5de657785fc396`.

Usar o [ambiente de compilação das hélices](F5-HELICES-EDITOR.md#reprodução), com as
mesmas versões e dependências. Os binários anteriores estão preservados em
`artifacts/131/profile-inclusion-01/machining.before.exe` e
`artifacts/131/floor-editor-01/machining_web_bg.wasm`. O verificador confere ambos os
hashes. O diretório 01 preserva a primeira tentativa. A prova final usa a compilação 02.

| Binário testado | SHA-256 |
|---|---|
| `machining.exe` | `8a23fadad05f9987316d2352b646b165258be938dc873ca407833dd54c02dd8e` |
| `profile-inclusion-02/machining_web_bg.wasm` | `21b774dbee26661c20a3637d9f44aaf8df3d06108ff33f4758edee578e2097fe` |
| `profile-inclusion-02/operation_web_bg.wasm` | `99caaec84626496cc4d3859aeca70cfd77adc843ed82358bd15f3f50462df734` |

Com os binários preservados, começar nos testes. Para recompilar, preservar as saídas
antes e usar os comandos de `machining`, `machining_web` e `operation_web` das hélices
com `$destination='artifacts/131/profile-inclusion-02'`. Não é necessário compilar
a bancada `geometry-review`.

```powershell
cargo test @project --lib -- machining:: --test-threads=1
cargo test @project --test floor_editor --test editor --test machining --test client -- --test-threads=1
cargo test @ui --test operation_editor -- centers::profile_refusal_notes centers::review_blocked --test-threads=1
node tests/parity/f5-profile-note-check.mjs
node tests/parity/f5-floor-edge.mjs --profile-note
node tests/parity/f5-floor-edge.mjs --profile-regression
```
