# #131 · UI-7D2980227142 · primeiro contato linear haste / estoque

F6, base `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Recorte experimental sem ligação a máquina ou emissão de NC.

- [x] `src/safety/simulation-stock-clearance.js:11–54,63–83,148–221` → `native/src/cam/shank_contact.rs`. Consulta somente a haste cilíndrica resolvida, com altura 2,5D atual, avanço linear ou mergulho de fresa plana ou esférica. Verificação antes da remoção, tolerância de penetração de 1e-7 mm e margem do chamador. A consulta não muda o estoque. Ausência de contato nessa consulta nunca equivale à liberação da máquina.
- [x] `src/machines/machine-motion.js:55–63` e `src/simulation/simulation.js:645–685` → `native/src/cam/segment_clock.rs`. Fração por tempo do segmento já planejado, preservação da extremidade exata pelo chamador e busca do primeiro instante por até 40 iterações ou intervalo de 1e-10 s. Sem novo planejador.
- [x] Três testes originais dirigidos, preservados. Seis novos testes de contato e seis do relógio, incluindo tangência, aviso, coluna estreita, mergulho, aceleração, parada parcial, limite de iterações e recusas. Relacionado também a ARQ-7B4B8F575032, linhas 20–23 do teste de auditoria de movimento.
- [x] A posição X de 69,48176896239167 mm da montagem D4 é conferida geometricamente com duas amostras simétricas intactas depois do mergulho. A integração com as entradas do app e a GPU exige uma prova separada.
- [ ] Fora do recorte continuam rápidos, fixações, porta, cavidades, operações especiais e rotativas, decisão entre obstáculos, reconhecimento, retorno, worker, reprodução completa e exportação. Não usar este módulo como monitor geral. Em divergência bloquear a integração do caso e preservar o movimento inteiro e a primeira amostra diferente.

```powershell
node tests/auto/machines/machine-motion.test.mjs
node tests/auto/simulation/simulation-stock-clearance.test.mjs
node tests/auto/safety/simulation-safety.test.mjs
cargo test --offline --locked --manifest-path native/Cargo.toml --features region-playback --test shank_contact --test segment_clock
```
