# Engenharia e aceite do porte · #131

[Guia de desenvolvimento](../../../../GUIDE.md#run-the-source) · [Arquitetura vigente](../../../development/architecture.md) · [Contribuição](../../../../CONTRIBUTING.md) · [Execução](EXECUCAO.md) · [Dependências](DEPENDENCIAS.md) · [Cobertura observada](COBERTURA-F0.md) · [Provas](NATIVO.md)

O guia original continua descrevendo o produto distribuído. Este suplemento descreve apenas a worktree experimental baseada em fe9df17bdc9875d3366f924650b79fb10d4da0c5. Aplicar os critérios abaixo a cada entrega. A manutenção humana faz parte do aceite. Preservar o código e os testes da referência durante a transição.

## Mapa e dependências

| Para trabalhar em | Arquivo inicial, relativo a native | Limite da responsabilidade |
|---|---|---|
| Unidade e comprimento | src/length.rs | Parser e formatação sem ambiente de execução ou estado de foco |
| Faceamento plano | src/cam/face_validation.rs → src/cam/face.rs | Entrada resolvida, erros em ordem, níveis e passadas. O chamador deve validar contexto, modelo e autorização. Nenhum comando de máquina ou NC. |
| Parâmetros de corte | src/cam/cutting.rs | Sincronizar valores canônicos conforme o campo alterado. Sem decisão de validade do navegador |
| Estado e comandos locais da edição | src/editor/facing.rs e src/editor/diameter.rs | Um estado de edição. Texto, ação, valor interno e campos derivados distinguíveis. A interface envia ações e lê os dados. Sem acesso a GPU ou armazenamento |
| Estados da operação | src/editor/operation.rs | Precedência dos estados, com consulta explícita de aprovação do chamador. Não libera operação |
| Layout e gestos | src/editor/layout.rs e src/editor/gestures.rs | Regras comuns dos modos clássico e tablet. Coordenadas lógicas, limiares e âncora. Captura de eventos pertence ao host |
| Dados visuais 3D | src/render/display_mesh.rs | Geometria de apresentação, iluminação e flags de seleção. Nenhuma escrita de volta na geometria CAM |
| Widgets comuns | ui/src/lib.rs, ui/src/tool_row.rs e ui/src/spinner.rs | Composição, estilo, tradução recebida, foco por Tab e tradução de eventos para o editor. Uma só implementação em Rust |
| Entrada de teste desktop | ui/tests/tool.rs | egui_kittest, wgpu, leitura local de fonte, evento e recorte. Posição do pai fornecida pela prova. Não é aplicativo nativo completo |
| [Cliente F3](F3-CLIENTE.md) | project/src/face_host/client.rs, ui/examples/command_support/{client,navigation,xy}.rs | A operação usa Program, a vista tem revisão própria e os controles egui são comuns. O núcleo opcional rust-xy fornece seções e varredura. |
| Adaptadores da amostra | ui/examples/client_windows.rs, ui/examples/command_web.rs e tests/parity/f3 na raiz | Arquivos locais isolados ou pontes de navegador, desenho eframe e observações de teste. Sem serviço de máquina. |
| Entrada de teste web | ui/examples/tool_web.rs e tests/parity/web-editor.cjs na raiz | Adaptador eframe/Wasm, host local de ensaio, detecção do backend e teste de recuperação. A apresentação está no mesmo módulo egui do desktop |
| Provas | tests/ na crate, examples/ e tests/parity/ na raiz do repositório | Os exemplos são adaptadores de teste. Não exportam lógica de produção. Os comparadores da raiz executam JS congelado, Rust nativo e Wasm sobre a mesma entrada |

A crate oficina-parity independe de egui, wgpu, DOM e Tauri. O editor conhece cálculos puros e tipos de entrada. O CAM não depende de estado de interface. O renderizador recebe dados de apresentação derivados. A crate oficina-ui usa a primeira, sem dependência inversa. O navegador e o ambiente desktop pertencem aos adaptadores. Não criar uma abstração genérica antes de comprovar o segundo uso. Separar um serviço com ciclo de vida próprio quando necessário. Evitar diretórios espelhados de telas por alvo e evitar um controlador central que reúna todos os comandos.

## Regras de revisão por entrega

- [ ] Identificar operação, IDs da matriz, variantes, fonte no SHA e critérios observáveis. Escolher o menor módulo com uma responsabilidade clara. Usar nomes de domínio, tipos específicos e interface pública pequena. Atualizar este mapa se a navegação mudar.
- [ ] Manter o cálculo sem dependência de janela, idioma do SO, armazenamento ou rede. Não duplicar a fonte de verdade do projeto. O texto em curso pode diferir da representação canônica. Distinguir dados transitórios de persistência.
- [ ] Fazer a fronteira rejeitar explicitamente o que não foi qualificado. No Faceamento, Unsupported mantém a rota fora da candidata e Rejected conserva a primeira mensagem da referência. Nunca converter uma falha de autorização, origem, geometria, validação ou recurso indisponível em valor padrão seguro por suposição. Não confundir a aprovação de um subconjunto com autorização da máquina.
- [ ] Isolar plataforma e dependências. Registrar biblioteca anterior, nova versão exata, licença e obrigações, maturidade, risco numérico, suporte aos alvos, custos de memória, tamanho e manutenção, justificativa e diferencial. Consultar o lockfile por alvo. Não redistribuir fonte do SO. Aprovação de uma dependência de bancada não autoriza distribuição.
- [ ] Manter código legível, sem ciclos, módulos gigantes, caches globais de aplicação ou duplicação. Rodar rustfmt e testes do módulo e seus consumidores diretamente afetados. Registrar o que mudou e por que um ensaio mais amplo é necessário. Preservar o manual do usuário enquanto o produto atual não mudou.
- [ ] Revisar o diff restrito à experimental. Nenhum artefato privado, projeto do operador, binário externo, token ou perfil entra nos anexos. Regressão do porte bloqueia apenas a fatia afetada. Defeito de origem vai para [backlog](BACKLOG.md). Risco crítico exige registro, aviso e revisão antes de qualquer liberação.

## Migração dos testes é condição de aceite

1. Indexar a suíte da referência por caminho, linha, nome do caso e identificador estável. Registrar variante parametrizada, dependências e comportamento. Uma declaração dinâmica não mede o número de execuções. Manter casos sem correspondência em aberto e reconciliar remoções e inclusões quando a main avançar.
2. Reusar testes Rust aplicáveis de cam-core, Tauri e demais crates, preservando seus oráculos. Para lógica JS, estado e contratos, portar os casos para Rust com as mesmas entradas, falhas, tolerâncias, precedência e resultados. Conservar o diferencial de compatibilidade mesmo depois de criar o teste unitário. Não regravar expectativas para ajustar um desvio.
3. Levar cada fluxo HTML à entrada real em egui desktop e Wasm. Usar as mesmas fixtures, tamanhos, idiomas, modos, toque, caneta, foco e teclado. Registrar divergências visuais e semânticas. Uma prova sintética não substitui as verificações de hardware e integração. Preservar o teste legado como controle.
4. Confrontar projetos, imports e respectivas identidades, malha da captura, percurso em ordem, movimentos, colisões, simulação, pós e G-code determinístico com os mesmos artefatos. Não gerar um arquivo de referência com o código em avaliação. Em comparação não determinística isolar apenas o elemento identificado e exigir revisão específica.
5. Para cada ID vincular o teste antigo, novo nome e arquivo, aplicabilidade por alvo, build, logs, capturas e lacunas. Um teste compilado não conta como executado. Uma subopção não coberta mantém o pai aberto. Sem redução de casos não justificada e aprovada. Suítes completas apenas nos marcos importantes de integração e na validação final.

## Reproduzir o recorte atual

Usar a raiz da worktree, ambiente local com Node 24, Rust 1.101.0 e wasm32-unknown-unknown, Edge definido por CAM_BROWSER, Playwright Core e wasm-bindgen 0.2.131. O guia de referência descreve o build do portátil. Não reconstruir cam-core ou alterar suas saídas para os testes aqui descritos. Preparar as capturas F0 conforme [CAPTURAS-F0](CAPTURAS-F0.md), [VALIDADE-F0](VALIDADE-F0.md) e [COMANDO-F0](COMANDO-F0.md). Usar perfis e pastas de execução isolados. Os caminhos de evidências pressupõem os nomes de controle arquivados.

```powershell
cargo fmt --manifest-path native/Cargo.toml --check
cargo fmt --manifest-path native/ui/Cargo.toml --check
cargo test --locked --offline --manifest-path native/Cargo.toml --lib diameter
cargo test --locked --offline --manifest-path native/Cargo.toml --test editor
node --test --test-name-pattern="a calculated badge|tablet shortcuts keep order|automatic layout follows|finger jitter" tests/auto/ui/operation-state.test.mjs tests/auto/ui/tablet-web.test.mjs tests/auto/ui/touch-gestures.test.mjs
node tests/parity/face-validation.mjs --wasm
node tests/parity/display-mesh.mjs
$env:OFICINA_UI_EVIDENCE = Join-Path $PWD 'artifacts/131'
cargo test --locked --offline --manifest-path native/ui/Cargo.toml --test tool -- --nocapture
```

Executar apenas as linhas da unidade afetada. Para o build web e o teste de recuperação seguir [NATIVO](NATIVO.md) e [OFFLINE-WASM](OFFLINE-WASM.md). Os comandos com --offline pressupõem o cache já preenchido. O ensaio WEB-O01 original foi arquivado com o par de binários de 6fed859. O código de interface reorganizado gerou outro hash e repetiu os 12 casos de edição no Edge. A recuperação offline da nova compilação continua sem evidência equivalente até repetição dirigida.

## Resultados com a organização atual

- Windows e JS, quatro testes dirigidos originais e quatro novos em native/tests/editor.rs passaram. Estado da operação e tremor do toque cobrem as decisões puras. Os dois casos de tablet são parciais para conversão de preferências desconhecidas, objetos, nulos ou elementos não textuais. Os testes antigos continuam cobrindo as entradas dinâmicas.
- O remanejamento de caminhos atingiu os adaptadores de layout, estado, gestos, comprimento, editor e Faceamento. Repetidos os comparadores diretamente afetados e as bancadas de editor Windows e Edge, sem mudança nas diferenças de pixels do teste nativo. Sem suíte completa.
- Validação de Faceamento em Windows e Wasm/Node, 315 casos por alvo. Dos 250 diferenciais, 87 válidos e 163 recusados com 29 mensagens, incluindo 19 disputas de precedência. Outros 65 bloqueios de escopo testados separadamente. Nos seis pedidos reais do Worker, 876 pontos triplos idênticos bit a bit em ordem. A conferência começa com o pedido resolvido pelo host. Não valida máquina, porta-ferramenta, colisão, cancelamento ou saída.
- Malha de visualização em Windows e Wasm/Node, 32 casos por alvo. As três cópias da referência contêm exatamente 1.152 triângulos cada, sem divergência dos limites, posições, normais e indicadores de seleção verificados. Os bytes de triângulos têm SHA-256 3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5. Usar f64 original. A igualdade dos buffers não basta para aprovar a cena.

## Mapa da cena

- native/ui/src/render/model.rs e model.wgsl implementam a camada da malha. paths.rs e paths.wgsl recebem lotes de segmentos XYZ, sem computação em shader. Os módulos não decidem se uma operação é usinável.
- native/ui/examples/scene_support é o adaptador da bancada, compartilhado por scene (Windows) e scene_web (Wasm). Protocolo binário privado de teste, exclusivamente local com entrada confiável. Sem leitor de projeto novo.
- [Medições e execução](CENA-RUST.md) · [Catálogo de testes](TESTES-F0.md) · [Vínculo de Faceamento](TESTES-FACE.md).

## Projeção da prévia

native/src/render/face_preview.rs limita a conversão a uma família de parâmetros resolvidos. path_preview.rs recebe movimentos em coordenadas de modelo, corta apenas a representação visual e produz os bytes de desenho. Não usar a representação visual para gerar NC ou simular remoção. O adaptador local em native/ui/examples/scene_support/face.rs aceita somente as fixtures da bancada. [Comandos e cobertura dos testes](PREVIA-RUST.md).

## Integração do desenho

examples/command_support/canvas.rs liga as texturas da bancada ao mesmo egui-wgpu do editor. examples/scene_support/layers.rs lê o modelo e a projeção de teste para ambos os adaptadores. O renderizador em src/render recebe somente a geometria já calculada. [Limites e reprodução](INSPETOR-RUST.md).

## Operação, projeto e tempo da bancada

| Responsabilidade | Local | Fronteira |
|---|---|---|
| Movimento completo da operação XYZ admitida | native/src/render/face_preview.rs | Uma geração alimenta a prévia e a estimativa. O corte visual ocorre depois da separação das duas saídas. Não reutilizar uma amostra de tela para medir, simular ou exportar |
| Estimativa | native/src/cam/facing_time.rs e cam-core/src/timing.rs | `facing-time` depende do núcleo existente com `rust-timing` e reutiliza quatro entradas do planejador. Nenhuma função nova de ABI. Operação síncrona e exclusiva por thread do ensaio. Não intercalar dois planejamentos no mesmo estado local da thread |
| Documento e conversão de campos | native/project/src/fixture.rs, lib.rs e face_host.rs | Apenas a amostra v2 admitida. `host` habilita inclusão, `timing` acrescenta a estimativa do perfil admitido. Não é um leitor geral de projetos |
| Estado da tela de ensaio | native/ui/examples/command_support/operation.rs e mod.rs | Contém o rascunho, resultado retido e a transição de inclusão. Sem acesso a arquivos do usuário. Textos de ensaio somente em pt-BR |
| Botão e rodapé | native/ui/src/add_operation.rs e operation_status.rs | Mesmos componentes no Windows e navegador. A opção `inspector-project` exercita a inclusão, `inspector-time` acrescenta o tempo e a barra |
| Comparadores | tests/parity/add-check.cjs, add-report.cjs e status-check.cjs | As expectativas JS, exemplos e telas de controle ficam fora do código de produto |

O vínculo opcional reutiliza oficina-cam-core 0.1.0, MIT, do mesmo repositório. Não há substituição de biblioteca externa neste incremento. Os comandos, vínculos de testes, hashes e limites estão em [Adicionar](ADICIONAR-RUST.md) e [Estimativa](TEMPO-RUST.md). Conservar as suítes e os contratos de origem durante o porte. Sem habilitar essas opções os canais de produção continuam com a entrada e o ciclo de vida originais.
