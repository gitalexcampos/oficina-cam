# F0 · Seis medidas de posicionamento na mesa

Base `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Anexo de [RESTANTES-F0](RESTANTES-F0.md) e [LIGACOES-LEGADAS-F0](LIGACOES-LEGADAS-F0.md). Dos 29 casos então sem evidência de condição, um ganhou interação no desbaste e seis ganharam caixa e centro na mesa. Restam 22 condições desse conjunto, além dos comportamentos por testar nos sete. Índice inicial preservado.

**F0 parcial, F3 pendente.** Os sufixos abaixo distinguem seis filhos do mesmo ID original. Valores iniciais observados em mm, limites nominais lidos no código para esta peça. As entradas são texto decimal, sem min/max HTML. Nenhuma edição ou calibração gravada.

| ID e controle | mm | Faixa nominal do exemplo | Centro nos três perfis | Edição e porte |
|---|---:|---|---|---|
| AUD-MAP-508AF78C7C7A/table-left | 93 | 0–186 | sim | pendentes |
| AUD-MAP-508AF78C7C7A/table-right | 93 | 0–186 | sim | pendentes |
| AUD-MAP-508AF78C7C7A/table-front | 84 | 0–168 | sim | pendentes |
| AUD-MAP-508AF78C7C7A/table-back | 84 | 0–168 | sim | pendentes |
| AUD-MAP-508AF78C7C7A/table-board | 0 | 0–1.000.000 | sim | pendentes |
| AUD-MAP-508AF78C7C7A/table-support | 0 | 0–1.000.000 | sim | pendentes |

## Reprodução e teste a migrar

1. [machine-system.test.mjs L16–35](../../../../tests/auto/machines/machine-system.test.mjs#L16) → [table-fields.cjs](../../../../tests/parity/table-fields.cjs) → F3 repetir no Windows egui e WASM. Manter os testes originais. Usar o GLB sintético original com revisão abc-123 e perfil controller. A variante ampliada tem outras medidas.
2. Executar `node tests/parity/table-fields.cjs` com as mesmas ferramentas de LIGACOES-LEGADAS-F0 em destino novo. Edge 159.0.4402.78 offline, pt-BR, DPR 1, portátil do SHA fixo. XYZ de exemplo sem operação. Clássico 1440 × 900 via Configuração, tablets emulados 1024 × 768 e 768 × 1024 via Mais e Biblioteca.
3. Aba Máquina, seção 3D, importar o pacote sintético pelo seletor mm-package e aplicar ao projeto descartável. Há gravação apenas na biblioteca temporária do contexto. Mensagem nos três casos “Máquina aplicada. Confira o quarto eixo e recalcule os percursos.” No tablet, abrir Configuração na árvore antes de Bloco. Expandir table-placement e observar a mesa 258 × 240 mm.
4. Três perfis aprovados para a observação, nove PNG com hashes reconferidos. Nenhum centro atingível na abertura e todos os seis nos dois enquadramentos da seção aberta por perfil. Sem aviso de posicionamento, operação, resultado, pedido HTTP, download ou erro de página. Relatório local `artifacts/131/table-fields/reference/report.json`, SHA-256 `3d710e7467e6c6ce7be9323fb5ab78c528c3642b62524567a93b849899af8157`.

[table-ui.js L73–166](../../../../src/simulation/table-ui.js#L73), [table-placement.js L6–60](../../../../src/simulation/table-placement.js#L6), [units.js L30–57](../../../../src/ui/units.js#L30) e [machine-library-ui.js L99–120](../../../../src/machines/machine-library-ui.js#L99) regem as dependências. Ainda validar as duplas complementares por eixo, folga, excesso, unidade, fração, vírgula, foco, Enter, Escape, reversão, arrasto, troca de revisão e recuperação em cada edição. A prova de caixa não autoriza simulação ou máquina.
