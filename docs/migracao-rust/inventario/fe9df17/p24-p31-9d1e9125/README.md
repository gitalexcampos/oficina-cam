# F5 · Propostas recebidas sobre os 22 casos

Em 01/01/2027, Alex pediu avaliar o pacote do Claude Code e prosseguir somente
nos lotes aprovados. Entrada limpa `9d1e9125d7ee4ef8eb0b088deb00d1122309611a`
na branch `experiment/131-rust-paridade`. O ZIP preservado em
`artifacts/131/p24-p31-9d1e9125/oficinacam-p24-p31-9d1e9125.zip`
fica fora do Git. Há caminhos locais absolutos nos scripts. A cópia local
mede 52.043 bytes. SHA-256 `7d38a2d033516c5d1d0d7f3a961953b9fb44d2b295959ad66f4a1d7d6e3d933a`.

Foram conferidos em memória os 31 nomes normalizados, sem duplicação ou
travessia de diretório, e os 30 hashes do [manifesto](HASHES.sha256), inclusive
as duas propostas. O próprio manifesto tem SHA-256
`5cfcdf656b0062455896be857bcea5d6d648d49d0a53c46fa5387a337ff5c8aa`.
A cópia foi verificada outra vez. Os dois relatórios e o manifesto estão
nesta pasta com os bytes originais. A verificação atesta consistência
interna do pacote. Nenhum código do ZIP foi executado ou incorporado ao produto.

## Situação por pedido

| Escopo | Parecer e decisão pendente |
|---|---|
| P24 2A, seis variantes sem ajuste | [Revisão 5 solicitada localmente](REVISAO-5-2A.md). Faltam a decisão técnica de B22 para as margens, a prova das ligações efetivas e o escopo autorizado para a primeira comparação Rust. |
| P24 2B, quatro com ajuste | [D2–D5 da proposta](P24-LOTE-2-PROPOSTA-FINAL.md). O texto propõe diminuir o piso da própria peça antes do arredondamento. Isso conflita com a preservação das margens. Não aplicar. D5 ampliaria o alcance a outros pares e não foi autorizada. Exige decisão de produto, B22 e revisão 5 separada. |
| P31, doze desbastes | [Revisão 1 solicitada localmente](REVISAO-1-P31.md). Faltam o contrato permitido, a prova da tangência, a cobertura independente e as ligações Rust, entre outros controles. |

A [proposta final de P24](P24-LOTE-2-PROPOSTA-FINAL.md) substitui a parte de lote 2
do parecer anterior. Permanecem o [diagnóstico aprovado do lote 1](../F5-DIAGNOSTICO-P24.md),
as duas hélices comprovadas só no editor, as 22 divergências, B20 e o bloqueio de
saída. Os pedidos documentam o que o revisor deve decidir. A revisão automática
de uma operação de arquivo não concede parecer de segurança CAM. Não houve PR,
publicação, envio externo, aprovação de manutenção ou nova recusa automática de
uma edição funcional.

## Prova independente das premissas

Na raiz do checkout, com Node 24.21.0 e `src/cam/engine.js` igual a `fe9df17b`,
executar `node tests/parity/f5-proposal-invariants.mjs`. O [teste](../../../../../tests/parity/f5-proposal-invariants.mjs)
só chama as funções de continuidade e alturas da referência e faz contas inteiras.
Não usa a bancada recebida, o planejador ou o emissor. SHA-256 do teste
`6fe732375368051c20028a7c11ed15f2ad6c63212b8ed1a303bea16ecce5c26f`.

- Quatro entradas com XY e alturas declaradas idênticas deram `true, false,
  true, false` em `pathContinues`. A marca de continuação e a diferença em Z
  que atravessa a fronteira de arredondamento mudam a decisão.
- O limite quadrático de arredondamento por dois eixos é 500.000 nm².
  A diferença quadrática entre os pisos de 3.000 e 2.293 nm é 499.849 nm².
  A estimativa arredondada sozinha não demonstra o piso proposto.
- Nove tangências horizontais e 18 controles adjacentes confirmaram que,
  quando a componente vertical da normal é zero, a variação da margem em Z
  não altera o resultado algébrico do teste de tangência.

Os três resultados tratam de suficiência de informação e prova matemática.
Nenhum deles qualifica, reprova ou recalcula uma das 22 operações.
