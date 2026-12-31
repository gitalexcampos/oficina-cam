# #131 · Primeira recuperação abortada no navegador

[Referência e defeito B13](RECUSA-SALVAR-F0.md) · [Comparador](../../../../tests/parity/abort-check.cjs) · [Cenário normal](../../../../tests/parity/save-check.cjs)

**Escopo** · Portátil fe9df17bdc9875d3366f924650b79fb10d4da0c5 contra o inspetor egui/WASM com o adaptador original. Edge 159.0.4402.78, clássico 1440 × 900, escala 1, WebGPU, pt-BR. Exemplo XYZ, Ø6,5, Calcular, Adicionar, cancelar o primeiro prompt e aceitar o seguinte sem acesso a arquivo local. Origem isolada, IndexedDB descartável. Apenas o ensaio de aborto passa a offline após o cancelamento e antes da gravação. O comparador de referência roda offline desde o começo.

| ID | Ação e origem | Observado | Estado |
|---|---|---|---|
| B13-W1 | recovery-abort.cjs, primeiro put do slot correto, abortar no evento de sucesso | transação abortada, zero confirmações, AbortError, 1 download Controle131.ofcam com 114182 bytes iguais aos do controle | passou |
| B13-W2 | Conferir após 4250 ms | sem recibo, sem slot, índice vazio, sem título novo, hash anterior 6cfad79e…, dirty, sem foco no botão, ocupado falso e comando habilitado. Aviso “Salvando projeto…” e texto da operação preservados | passou no recorte |
| B13-W3 | Controle com o mesmo binário e sem injeção | 1 download, sessão limpa, nome Controle131, OP1 e mesmos bytes recuperados em nova aba | passou |
| B13-V1 | Comando e rodapé após aborto, comparação RGBA sem máscara | 701 de 3186 pixels do botão e 536 de 12173 do rodapé diferentes. Quadro completo 859674 de 1296000 | reprovado |

O comparador só admite a mensagem remanescente na transição de aborto. Os erros de quota e permissão continuam sem equivalência comprovada. O aviso é o defeito legado B13, preservado. A bancada não implementa o temporizador de salvamento automático, histórico de revisões da sessão real ou segunda tentativa qualificada. A disponibilidade foi lida na máquina de estados que alimenta o botão. Não se clicou novamente. Não há aceite para Tauri, Windows real, dispositivos físicos, origem de produção ou arquivo durável.

## Repetir sem destruir os registros arquivados

Usar área descartável e preparar o mesmo exemplo e oráculos. Compilar command_web com inspector-save e wasm-bindgen 0.2.131, duplicar apenas os dois artefatos de saída em save-abort e save-control. Rodar `node tests/parity/command.cjs --scene --status --save --measure --abort-save` e trocar o último argumento por `--save-control`. Sem --measure a divergência visual reprova o teste de aborto. Manter os originais intactos, inclusive o teste da referência.

SHA-256 dos registros em artifacts/131, fora do Git

- recovery-abort/reference/report.json · 4ec1fb49c77fba3f96e198eb792d709f006f01a2c6f2282aa3514395ba3ca500
- save-abort/report.json · da5429632ea3895a29fc1005a222396d4f2dd81c82a7d84df9d6c927d6e27ce6
- save-control/report.json · a4b961a85b51d97e880400792a8bd44f5c04b7b29973da89c365cd331377fd36
- command_web_bg.wasm em ambos · 7152dd13fb2dfd54c879c69f357cd21087f0eb43637c6272fd5e6f51342102aa
- save-abort/after.png · 6ebe2eaac4d43505b61077965ac62c25b35ed6406126f7fe8c9622b45f7a9366

Retorno local por exclusão deste incremento da bancada experimental. Nenhuma migração de armazenamento efetuada.
