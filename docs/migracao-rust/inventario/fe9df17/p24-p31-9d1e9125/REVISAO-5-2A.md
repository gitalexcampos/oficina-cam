# P24 · Solicitação à revisão 5 do lote 2A

**Parecer solicitado, sem decisão funcional registrada.** Base limpa
`9d1e9125d7ee4ef8eb0b088deb00d1122309611a`, em 01/01/2027. [Proposta recebida](P24-LOTE-2-PROPOSTA-FINAL.md).
Este pedido exclui 2B e P31. A autorização para registrar o pedido e testar
as hipóteses de entrada não autoriza gerar candidatos ou mudar uma recusa.

## Alcance solicitado

Avaliar se é admissível instruir uma prova **sem deslocar qualquer ponto**, com
as seis variantes a 17° (`multiple`, `single`, `steep`, `directed`, `continuous`,
`tabs`). Exigir os mesmos dados do JS em todos os campos e a prova nominal
antes e depois do arredondamento. Os outros quatro aceites continuam recusados.
O teste de domínio precisa ser justificado para toda entrada que possa atender a
essas condições. A seleção por nome de caso ou por resultado esperado é vedada.

A proposta incide sobre `native/project/src/machining/planar/`. Seu efeito
pretendido em `circle.rs` é permitir a continuação interna de pedidos hoje
recusados e condicionar o retorno à prova final. Em `neighbor_diagnosis.rs`,
o pedido separa falha, ausência de testemunha e inconclusão. Prevê aritmética
comum privada em `exact.rs` e certificado em `neighbor_proof.rs`. O lote 1 só
foi permitido dentro de um retorno obrigatório de erro. A mudança proposta
ultrapassa esse escopo e precisa de decisão própria antes de qualquer edição.

Manter `vertical.rs`, `segment_gap`, `PlungeChoices`, B20, legado, núcleo,
autorizações e exportação inalterados. Preservar as nove mensagens do lote 1,
as recusas inconclusivas, os controles e os sucessos anteriores. Nenhuma
ausência de testemunha, erro numérico, orçamento esgotado ou cancelamento
autoriza resultado. A revisão deve cobrir também o risco de uma prévia, estado
ou resposta intermediária escapar antes da validação completa.

## Questões que impedem a integração

1. **Movimento efetivo.** `lote2/js.mjs:19–20` remove os Z dos pontos e
   `pathContinuations`. `lote2/proto/src/lib.rs:20–36` compara o XY arredondado
   das extremidades e uma altura por ligação. O JS congelado exige a marca de
   continuação **e** a coincidência em XYZ no sistema de trabalho arredondado
   ([engine.js](../../../../../src/cam/engine.js#L364-L393), linhas 364–393 e 734–741).
   Duas entradas indistinguíveis pela projeção podem produzir decisões opostas
   de retração. Falta vincular a prova às ligações que o cliente de fato usa,
   inclusive entrada, saída e altura arredondada. O domínio de arcos merece
   controle explícito. Para dois perfis externos, a condição de hélice em
   `circle.rs` já conduz à rampa linearizada.
2. **Cobertura.** Em `lib.rs:65` a volta é conferida apenas para linhas marcadas
   como corte. Verificar que não falta perfil, camada ou volta, e que os Z,
   guias e transições correspondem ao pedido. O formato atual do protótipo
   não contém o Z de cada ponto. Nada aqui demonstra que um dos seis pedidos
   tenha colisão ou que o JS tenha produzido uma peça incorreta.
3. **Decisão da manutenção CAM em B22.** A direção de produto de Alex inclui
   o nominal e o movimento completo. Registrar formalmente os critérios D1 e
   D2 aplicáveis a 2A, a representação e a comparação nos limites. Não adotar
   2,293 µm como uma garantia automática da discretização. A dedução por
   arredondamento máximo em dois eixos perde precisão ao usar 707 nm.
   Em nm², `(3000 − 2293)² = 499849 < 2 × 500² = 500000`. Isso não impede medir
   uma folga maior em um caso concreto. Não se propõe reduzir o piso. D3 e
   D4 não podem ser presumidas em outro domínio por causa da identidade
   exigida em 2A.
4. **Primeira prova.** A proposta exige que os dez percursos Rust sem ajuste
   coincidam integralmente com o JS antes de prosseguir. O relatório usou
   saídas JS e WASM em Node. Não há aprovação registrada para gerar os dez
   candidatos Rust, inclusive os quatro de 2B. Delimitar essa prova no parecer.
   Se a comparação autorizada divergir, parar na primeira divergência.

## Evidência a exigir se houver decisão favorável

Confrontar o resultado final com a referência congelada nos dois alvos, com
certificado antes e depois da quantização. Exigir negativos de ligação baixa,
alcance, arcos, volta aberta ou dupla, dados ausentes, excesso de material,
não finitos, estouro e limite de trabalho. Retirar cada hipótese em teste deve
expor uma falha. Revalidar pelo editor Windows e Edge, com interrupção,
resposta tardia, edição, recálculo, reabertura, gravação recusada, dez idiomas,
guarda vertical e os 6.025 pares do lote 1. Conferir os 1.189 sucessos
byte a byte e confrontar cada eventual novo sucesso com JS e prova completa.
Preservar os testes e os arquivos históricos.

Registrar revisor competente, data, SHA, escopo e condições ao decidir.
Enquanto pendente, conservar os dez bloqueios P24.
