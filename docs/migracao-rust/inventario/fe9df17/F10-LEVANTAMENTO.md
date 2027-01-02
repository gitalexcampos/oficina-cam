# F10 · Levantamento de plugins e integrações

Feito em 02/01/2027 sobre `19ac43ac`, só com leitura. Nada foi executado. Confira no código ao abrir cada etapa.
Registro geral em [EXECUCAO](EXECUCAO.md). Critérios em [FASES](FASES.md).

Caminhos a partir da raiz do repositório. "Prova" é teste presente nele. Números entre parênteses são linhas.

Em `native/` e `cam-core/` não achei leitor de plugins, catálogo, motor WASM, executor MCP, chat, IPC do SolidCraft,
ficha, impressão nem VM de CPS. `src-tauri/` tem Rust do app atual para parte disso, mas `mcp.rs:784` entrega as
chamadas à interface JS. Não conta como porte provado.

## 1. Pacotes e catálogo (P39, P54)
JS em `src/plugins`: `plugin-package.js:345` (379), `plugin-catalog.js:108` (401), `plugin-store.js:69` (105),
`plugin-directory.js:103` (154), `plugin-official.js` (21), `plugin-settings.js:64` (392). Auxiliar:
`src-tauri/src/plugin_catalog.rs`, `plugin_directory.rs`. Dependências: F1, F8. Catálogo de produção segue inativo.

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Nada no porte | Manifesto, assinatura, limites, instalação, revogação, retorno, índice, tela | Interrupção, offline, cota | Aceitar o que hoje é recusado | G |

## 2. Execução e SDK (P40)
JS: `plugin-runtime.js:227` (253), `plugin-worker.js:130` (202, QuickJS), `plugin-abi.js:11,138` (167),
`plugin-protocol.js:4` (limites), cortes (663), rotativo (382). SDK em `sdk/plugins`.

Rust: `Origin::Plugin` (`native/src/editor/commands.rs:88-145`) e a receita externa v48
(`native/project/src/configurations/external.rs:181`). Provas: `native/project/tests/program.rs:281`,
`tests/configurations.rs:99`.

O formato atual só aceita ação em JS ou WASM `planner/1` (`plugin-package.js:201`).

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Permissão de origem, dados v48 | Motor WASM, ABI, limites, cancelamento, interface declarativa, seis famílias, PCB | Isolamento por alvo | Interrupção e memória no navegador | G |

Os planejadores dependem de F5 e F6.

## 3. Conectores (P41)
JS: `plugin-connectors.js:73` (226), `plugin-transport.js:73,112` (157), `plugin-object-worker.js` (107),
`plugin-transfer-ui.js` (109). Auxiliar: `src-tauri/src/plugin_object.rs`. Dependências: F1, F4, F8.

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Nada no porte | Autorização, envio, diário, transformação de objetos | Reinício, CORS, popup | Envio duplicado | M |

## 4. Permissões (P38)
JS: `src/application/project-access.js:77` (129), `plugin-runtime.js:10-35`, `src/desktop/ai-agents.js:5`.

Rust: `commands.rs:67,102,126`; `program.rs:393`; `program/jobs.rs:161` (cálculo isolado); `document.rs:371` (remove
campos privados). Provas: `tests/parity/f1-program.mjs:16` com `native/project/tests/program/differential.rs:100`;
`program.rs:281`.

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Modo restrito, concessão por revisão, sessão e prazo | Concessões de resumo, cópia e abertura; emissão pelo hospedeiro | Troca de aba, documento e canal | Concessão antiga aceita | M |

## 5. Setup Sheet e impressão (P54, V-FICHA)
JS: `plugin-setup-report.js:35,95,163` (239), textos (386), `plugins/official/setup-sheet/main.js` (10),
`src/ui/workspace.css:445-462`.

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Nada no porte | Resumo, guest WASM, pacote assinado, 10 idiomas, ficha, impressão | Paginação, margens, foco, PDF por alvo | Impressão fora do navegador | G |

Dependências: estados (F5), tempos (F6), hospedeiros (F8/F9).

## 6. CPS (saída também em P36/F6)
JS em `src/postprocessors`: `cps-profile.js:157,185` (210), `cps-vm.js:13` (68), `cps-api.js:5` (560),
`cps-verify.js:79` (463), geometria e posição (288), editor (242).

Rust: só o perfil arquivado, sem autorizar saída (`native/project/src/document/profile.rs:4`), e a regra de unidades
(`native/src/editor/preferences/units.rs:73`, prova `native/tests/preferences.rs:180`).

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Dados preservados | VM, API, importação, verificação, editor | Texto completo por alvo | G-code divergente; nada a liberar | G |

## 7. MCP e assistente (P42, V-IA)
JS em `src/desktop`: `mcp-app.js:56` (428), `mcp-tools.json` (47 ferramentas), `mcp-desktop.js:151` (464),
`mcp-clients.js:322` (536), `agent-chat-session.js:66` (490), `agent-chat-undo.js:31` (161). Auxiliar: `src-tauri`
(`mcp.rs` 1202, `mcp_bridge.rs` 551, `mcp_clients.rs` 1171, `agent_chat`).

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Base do item 4 | Ferramentas, rascunhos, artefatos, revisão, chat, desfazer | Transportes, clientes, consentimento | Escrita não isolada | G |

Dependências: F5 (edição), F6 (simular, exportar), F8.

## 8. SolidCraft (P43, V-CAD)
JS: `src/desktop/solidcraft-desktop.js:153` (310), `src/assembly/assembly-solidcraft.js` (18),
`src/projects/configuration-cad.js:104`, `configuration-cad-update.js:180` (191).

Rust: valida os dados (`native/project/src/document/geometry.rs:251`) e vínculos entre configurações
(`configurations.rs:155-230`; prova `tests/configurations.rs:283-288`). Auxiliar: `src-tauri/src/solidcraft.rs` (685).

| Coberto | Falta portar | Falta provar | Risco | Tam. |
|---|---|---|---|---|
| Persistência e vínculos | Controlador, revisão, reconexão, atualização da geometria | IPC real | Trocar corpo pelo nome | M |

Dependências: F3, F4, F5, F8. Não é integração com OficinaCAD.

## Casos de comparação
Referências existentes:
- `tests/auto/core/plugin-{installation,lifecycle,publisher-trust,directory,community,market}`: catálogo.
- `plugin-{runtime,sdk,cuts,rotary,vectors,ui,cam-isolation}`: execução; `plugin-connectors`: envio.
- `plugin-setup-sheet.test.mjs` e `tests/browser/plugin-setup-sheet.cjs`: ficha. O PDF só confere tamanho (linhas
  101-102), não margens.
- `tests/auto/postprocessors/cps-*`; `tests/auto/mcp/*`; `tests/auto/desktop/{agent-chat*,solidcraft-desktop}`.
- `tests/auto/projects/plugin-recovery.test.mjs`; `tests/parity/plugins.cjs` com `PLUGINS-F0.md`.

A gravar no app congelado:

| Entrada | Comparar | Tolerância |
|---|---|---|
| 1.0.0, 1.0.1, retorno, remoção, gravação interrompida | Gerações e recusas | Exata |
| `.ofcam` com 10 e 30 operações | Resumo, ordem, tempos, PDF A4 | Dados exatos; tempo exibido em segundos; imagem: não achei |
| Troca de aba ou revisão durante pedido | Código e estado intacto | Exata |
| PUT incerto e reinício | Diário e quantidade de envios | Exata |
| Cada ferramenta MCP e suas recusas, com UUID e relógio injetados | Resposta e revisão | Exata |
| Revisão 7→8 e corpo removido | Chamadas e vínculo | Exata |
| `examples/postprocessors/cps/*.cps` | Programa inteiro | Texto exato; replay em polegadas 1e-9 |
| Planejadores | Percursos, duração, volume | Exata (`tests/qualification/plugin-machining.mjs:66-67`) |

Manuais por hospedeiro: W1–W7 em `docs/development/plugin-qualification.md:52-58`.

## Etapas de 1–2 h
Nos itens G, cobrem só a primeira fatia.

Podem começar antes do fim da F5:
1. Gravar vetores de aceite e recusa.
2. Verificar manifesto e assinatura (após 1).
3. Estados do catálogo (após 2).
4. Concessões de projeto.
5. Esquemas MCP.
6. Estados do vínculo SolidCraft.
7. Diário de conectores.
8. Decidir a ABI do relatório e ensaiar motor WASM nativo e web (após 2).

Depois:

9. Resumo de preparação (F5/F6).
10. Ficha WASM (8, 9); depois impressão (F8/F9).
11. MCP: leitura (F8), escrita (F5), exportação (F6).
12. IPC do SolidCraft (F8).
13. CPS (F6, decisão) e planejadores (F5/F6).

## Três maiores incertezas
1. **CPS:** os `.cps` são JavaScript executado em QuickJS. A decisão "só WebAssembly, sem runtime JS próprio" trata de
   plugins; não achei decisão para CPS.
2. **Ficha e legados:** o relatório em WASM exige mudar formato ou SDK, e o oficial é fixado por hash
   (`plugin-official.js`). Falta definir quem assina e o destino dos plugins JS.
3. **Hospedeiros:** motor WASM por alvo e quanto de `src-tauri` será reaproveitado sem a interface JS.
