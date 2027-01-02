# #131 · Plano da tela integrada

Alex aprovou em 02/01/2027 montar a tela do cliente Rust em paralelo com a F5 e detalhou o aceite no mesmo dia.
A migração preserva a interface e a experiência do aplicativo congelado: menus, painéis, ícones, botões, campos,
atalhos, cores e fluxos, também nas diferentes resoluções. A troca para Rust não deve mudar a maneira de operar.
Nenhuma lógica muda. Melhoria de layout fica para depois. Simulação da sequência, exportação, pós e G-code continuam
bloqueados.

## Como a tela se organiza

- A referência é o aplicativo congelado, medido por
  `node tests/parity/tela/reference.cjs <Oficina-CAM.html> <saída> [largura] [altura] [idioma]`.
  Cada estado gera uma captura do editor inteiro e um texto com posição, fonte, cor e conteúdo de cada elemento visível.
- O clássico é conferido em 1920×1080, 1440×900, 1366×768 e 1280×800, com as mesmas reduções da versão antiga.
- Ícones saem dos caminhos SVG e cores saem do CSS antigo. Nada usa o tema padrão do egui nem aproximações.
- `native/ui/src/app` guarda o estado e os comandos do cliente. O Windows e a web usam o mesmo módulo.
  Os exemplos ficam só com a partida e a ponte da plataforma.
- `native/ui/src/shell` desenha o formato clássico. Recebe dados prontos e devolve a ação escolhida.
  Não lê projeto, não calcula e não abre arquivo.
- O tablet em paisagem usa o mesmo estado e os mesmos comandos do clássico. `app/tablet.rs` monta as colunas e
  `shell/tablet.rs`, `shell/tablet/menus.rs` e `shell/tree/touch.rs` desenham. O retrato continua no desenho de
  `app/panels.rs` até a etapa 2b.

## Áreas do formato clássico

**Feita**: pronta nesta frente. **Parcial**: há controle desabilitado no lugar.

| Área | Origem no JavaScript | Peça em Rust | Situação | Conclui em |
| --- | --- | --- | --- | --- |
| Cabeçalho | `index.html`, `app/web-version.js`, `ui/help-menu.js` | `shell/header.rs` | parcial | T1, T6 |
| Abas de projeto | `projects/project-tabs.js` | `shell/tabs.rs`, `app/files.rs` | feita | T1 |
| Faixa de comandos | `ui/workspace.js` | `shell/ribbon.rs`, `shell/icons.rs` | parcial | T1, T3, T6 |
| Seletor Manufatura | `ui/workspace.js` | `app/navigation/workbench.rs` | feita | T1 |
| Navegador | `ui/workspace.js`, `ui/configuration-tree.js` | `shell/tree.rs` | parcial | T1, T4 |
| Cartões de operação | `app/app.js`, `renderProgram` | `shell/tree.rs`, `app/navigation.rs` | feita | T1 |
| Título, dimensões e vistas | `index.html`, `ui/workspace.css` | `shell/scene.rs`, `view_buttons.rs` | feita | T1 |
| Cubo | `ui/view-cube.js` | `view_cube.rs` | feita | T1 |
| Definir zero | `index.html`, `app/app.js` | `placement.rs` | parcial | T4 |
| Legenda, percurso e limites | `index.html`, `app/app.js` | `legend.rs` | feita | T1 |
| Painel da operação | `index.html`, `ui/workspace.js` | `shell/inspector.rs`, `app/form.rs`, `tool_row.rs` | parcial | T1, T3 |
| Rodapé da operação | `ui/workspace.js`, `index.html` | `shell/inspector.rs` | parcial | T1, T3 |
| Barra de estado | `ui/workspace.js` | `operation_status.rs` | feita | T1 |

## Áreas do tablet (paisagem e retrato)

| Área | Origem no JavaScript | Peça em Rust | Situação | Conclui em |
| --- | --- | --- | --- | --- |
| Barra de abas de 44 px | `ui/tablet.css` | `shell/tabs.rs` | parcial | T2, T6 |
| Faixa: Manufatura, Configuração, atalhos, Operações, Simular, Pós e ••• | `ui/tablet.js` | `shell/tablet.rs` | parcial | T3, T6 |
| Menus de operações, simulação e mais opções | `ui/tablet.js` | `shell/tablet/menus.rs` | parcial | T3, T6, T9 |
| Edição de atalhos | `ui/tablet-shortcuts.js` | `shell/tablet/menus.rs` | feita | T2 |
| Gaveta do projeto e cartões | `ui/tablet.js`, `ui/tablet.css` | `shell/tree/touch.rs` | parcial | T4 |
| Cena, Bloco, Legenda, vistas e dica de gestos | `ui/tablet.js` | `shell/tablet.rs`, `app/classic.rs` | feita | T2 |
| Painel da operação, quatro abas e rodapé | `ui/tablet.css` | `shell/inspector.rs` | parcial | T3 |
| Abas laterais Projeto e Operação | `ui/tablet.js` | `tablet_dock.rs` | feita | T2 |
| Barra de estado | `ui/workspace.js` | `operation_status.rs` | feita | T2 |

## Tudo o que se vê no aplicativo

O pedido do mantenedor cobre o aplicativo inteiro, inclusive configurações, no computador e no tablet: igual ou
muito parecido com a versão em JavaScript. Cada linha vale para o clássico e para os dois sentidos do tablet, salvo
indicação. **Bancada** é uma peça Rust testada isolada, fora da tela integrada. **Núcleo** é só a regra, sem tela.

### Janela, partida e espera

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Título e ícone da janela e da aba | `index.html`, `desktop/desktop-bootstrap` | título e ícone provisórios | F8 | T5 |
| Tela de carregamento, demora e falha ao iniciar | `app/boot.js` | nada | F8 | T5 |
| Início: recomeçar, abrir e recuperar | `app/startup.js`, `ui/startup.css` | cliente, tela crua | F8 | T5 |
| Abrir arquivo arrastado e associado | `projects/project-files.js` | cliente, sem destaque visual | F8 | T5 |
| Espera de importação, salvamento e cálculo | `app/app.js`, `ui/workspace.css` | cliente, progresso cru | F8, F9 | T1, T5 |
| Aviso ao sair da página com alteração | `app/app.js` | nada | F8 | T5 |

### Editor e projeto

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Editor no clássico | `ui/workspace.js` | esta etapa | F9 | T1 |
| Editor no tablet, paisagem e retrato | `ui/tablet.js` | `shell/tablet.rs`, `app/tablet.rs` | F9 | T2 |
| Atalhos do tablet e escolha de atalhos | `ui/tablet-shortcuts.js` | `shell/tablet/menus.rs` | F9 | T2 |
| Abas e fechar aba alterada | `projects/project-tabs.js` | cliente, diálogo cru | F9 | T1, T5 |
| Salvar, salvar como, nome do arquivo e recuperar | `projects/project-files.js` | `save_flow.rs` | F8 | T5 |
| Projeto aberto só para consulta | `projects/project-tabs.js` | `app/files.rs`, tela crua | F8 | T5 |
| Criar, renomear, copiar, ordenar e remover configuração | `ui/configuration-tree.js` | núcleo | F9 | T5 |
| Importar configurações de outro projeto | `projects/configuration-import.js` | núcleo | F9 | T5 |
| Menus da árvore, do modelo e da operação | `ui/workspace.js` | `app/navigation.rs` | F9 | T1, T5 |
| Menus com seta da faixa | `ui/workspace.js` | nada | F9 | T3, T6 |
| Recálculo: progresso, concluído, cancelado e erro | `ui/workspace.js` | cliente, diálogo cru | F9 | T1 |
| Rascunhos estacionados na árvore | `ui/draft-tree.js` | núcleo | F5 | T3 |

### Preparação

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Importar modelo e escolha da origem | `ui/workspace.js`, `importers/model-import.js` | núcleo | F8 | T4 |
| Opções de DXF e SVG | `importers/dxf-ui.js` | núcleo | F8 | T4 |
| Opções de OBJ | `importers/obj-import-ui.js` | núcleo | F8 | T4 |
| Modelo: atualizar, exportar, relevo e vetorização | `ui/workspace.js` | nada | F8 | T4 |
| Orientação da peça | `index.html`, `app/app.js` | bancada `placement.rs` | F5 | T4 |
| Zero G54 e definir zero na cena | `ui/origin-picker.js` | bancada `placement.rs` | F5 | T4 |
| Bloco e estoque herdado | `index.html`, `projects/configuration-stock.js` | bancada `stock_picker.rs` | F5 | T4 |
| Fixadores | `app/app.js`, `simulation/plate-stock.js` | nada | F6 | T4 |
| Máquina e biblioteca de máquinas | `machines/machine-library-ui.js` | nada | F6 | T6 |
| Editor da máquina e modelo 3D | `machines/machine-editor.js`, `machines/machine-model-ui.js` | nada | F6 | T6 |
| Pós-processador do projeto e recuo seguro | `postprocessors/post-processor-ui.js`, `postprocessors/retract-ui.js` | núcleo | F6 | T6 |
| Editor de pós personalizado e CPS | `postprocessors/custom-editor.js`, `postprocessors/cps-editor.js` | nada | F6 | T6 |
| Montagem e adicionar modelos | `assembly/assembly-ui.js` | bancada do editor | F5 | T8 |
| Distribuir peças na chapa | `assembly/assembly-pack-ui.js` | nada | F5 | T8 |

### Operações

Todas usam as abas Passadas, Ferramenta, Geometria, Alturas e, quando há, Ligações.

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Faceamento | `index.html`, `app/app.js` | esta etapa, dois campos ligados | F5 | T1, T3 |
| Desbaste 2D e adaptativo | `index.html`, `app/app.js` | bancada do editor | F5 | T3 |
| Contorno 2D, entradas, saídas e abas | `index.html`, `ui/lead-ui.js` | bancada do editor | F5 | T3 |
| Chanfro 2D | `ui/chamfer-ui.js` | bancada do editor | F5 | T3 |
| Gravação em Linha | `ui/profile-line-ui.js` | bancada do editor | F5 | T3 |
| Entalhe em V | `index.html`, `app/app.js` | bancada do editor | F5 | T3 |
| Rasgos e encaixes | `ui/slot-tool-ui.js`, `ui/dovetail-joint-ui.js` | bancada do editor | F5 | T3 |
| Desbaste 3D | `index.html`, `app/app.js` | bancada do editor | F5 | T3 |
| Paralelo 3D e complementos | `ui/adaptive-finish-ui.js` | bancada do editor | F5 | T3 |
| Contorno 3D em Z | `app/app.js` | `app/xy.rs`, tela crua, e bancada | F5 | T3 |
| Crista Constante | `index.html`, `app/app.js` | bancada do editor | F5 | T3 |
| Furação e ciclos | `ui/drill-cycles-ui.js` | bancada do editor | F5 | T3 |
| Fresamento de furos | `ui/hole-milling-ui.js` | bancada do editor | F5 | T3 |
| Alojamentos de parafusos | `ui/screw-seat-ui.js` | bancada do editor | F5 | T3 |
| Rosca com fresa e com macho | `ui/thread-tool.js`, `ui/tapping-ui.js` | bancada do editor | F5 | T3 |
| Seleção de faces, arestas e regiões na cena | `ui/region-picker.js`, `ui/pocket-selection.js` | bancada do editor | F5 | T3 |
| 3+1 indexado | `app/app.js`, `cam/rotary/rotary-guards.js` | bancada do editor | F5 | T8 |
| Rotativo contínuo e acabamentos | `cam/rotary/rotary-surface-ui.js` | núcleo | F5 | T8 |
| Gravação no cilindro | `cam/rotary/rotary-trace.js` | núcleo | F5 | T8 |
| Visualizar NC rotativo | `cam/rotary/rotary-external-nc-view.js` | nada | F7 | T8 |

### Configurações do aplicativo, por aba e seção

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Preferências: idioma, unidade padrão e perguntar a unidade do STL | `ui/workspace.js`, `ui/unit-controls.js` | núcleo | F9 | T6 |
| Preferências: janela inicial | `app/startup.js` | núcleo | F9 | T6 |
| Preferências: transferir, importar e confirmar a troca | `app/app-settings-ui.js` | núcleo | F9 | T6 |
| Preferências: modelo atual | `ui/workspace.js` | nada | F8 | T6 |
| Preferências: projeto, nome, resumo, salvar como e recuperação | `ui/workspace.js` | cliente, só salvar e recuperar | F8 | T6 |
| Preferências no tablet: formato do editor e atalhos | `ui/tablet.js` | `app/navigation.rs` | F9 | T2, T6 |
| AI: agentes por MCP, respostas compactas e permissões | `desktop/ai-settings.js` | nada | F10 | T10 |
| AI: agentes do chat, sessões, histórico e avançadas | `desktop/ai-settings.js` | nada | F10 | T10 |
| Plugins: instalados, catálogo, permissões e atualização | `plugins/plugin-settings.js` | nada | F10 | T10 |
| SpaceMouse: dispositivo, velocidade e eixos | `ui/spacemouse.js` | bancada `space_mouse.rs` | F7 | T6 |

### Bibliotecas e ajuda

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Fresas: lista, edição e Fusion | `tools/tool-library.js`, `tools/fusion-library.js` | núcleo | F9 | T6 |
| Ferramenta de perfil desenhado | `ui/form-editor.js` | núcleo | F9 | T6 |
| Presets e materiais | `tools/preset-library.js` | núcleo | F9 | T6 |
| Troca de unidade do projeto | `ui/unit-controls.js` | núcleo | F9 | T6 |
| Menu Ajuda e formulários | `ui/help-menu.js` | nada | F9 | T6 |
| Ajuda contextual | `ui/help.js`, `ui/help-content.js` | nada | F9 | T6 |
| Versão web, offline e atualização | `app/web-version.js`, `ui/tablet-offline.js` | nada | F8 | T6 |
| Atualização do desktop | `desktop/desktop-updater-ui.js` | nada | F8 | T6 |

### Imagens, simulação, saída e serviços

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Imagem para relevo e estúdio de foto | `images/heightmap-ui.js`, `images/photo-studio.js` | nada | F9 | T7 |
| Editor de relevo | `images/relief-editor.js` | nada | F9 | T7 |
| Vetorizar imagem | `images/vector-import-ui.js` | nada | F9 | T7 |
| Simulação, resultado e linha do tempo | `simulation/simulation.js` | bancada `timeline.rs`, `simulation_inspector.rs` | F6, F7 | T9 |
| Máquina na simulação e inspeção | `simulation/machine-view.js` | bancada parcial | F7 | T9 |
| Alcance da ferramenta | `ui/workspace.js` | nada | F7 | T9 |
| Programa NC, revisão e exportação | `index.html` | nada, bloqueado | F6 | T9 |
| Janelas e recursos dos plugins | `plugins/plugin-action.js`, `plugins/plugin-cuts-ui.js`, `plugins/plugin-vector-ui.js` | nada | F10 | T10 |
| Ficha de preparação e impressão | `plugins/plugin-setup-report.js` | nada | F10 | T10 |
| Assistente e conversa | `desktop/agent-chat.js` | nada | F10 | T10 |
| Aprovações do plano e da liberação | `desktop/mcp-plan-review.js`, `desktop/mcp-release-review.js` | nada | F10 | T10 |
| SolidCraft | `desktop/solidcraft-desktop.js` | nada | F10 | T10 |

### Confirmações, avisos e sinais visuais

Cada etapa traz os itens desta tabela que pertencem às suas telas. A etapa indicada é a da primeira entrega.

| Tela | Origem no JavaScript | Em Rust | Fase | Etapa |
| --- | --- | --- | --- | --- |
| Mensagens da barra e aviso geral | `index.html`, `app/app.js` | `operation_status.rs` | F9 | T1 |
| Recusas de campo e de cálculo | `app/app.js`, `ui/operation-needs.js` | cliente, só texto | F5 | T1, T3 |
| Sair da operação sem salvar | `app/app.js`, `ui/operation-draft-state.js` | núcleo | F5 | T3 |
| Confirmar furação em STEP | `index.html` | nada | F5 | T3 |
| Avisos de parede, limites e fixadores | `index.html`, `ui/wall-preview.js` | bancada do editor | F5, F6 | T3 |
| Guardas do rotativo | `cam/rotary/rotary-guards.js` | nada | F6 | T8 |
| Aviso de segurança da simulação | `simulation/simulation.js` | bancada `safety_message.rs` | F7 | T9 |
| Estados vazios: árvore, bibliotecas, catálogo, simulação | `index.html`, `ui/workspace.js` | cliente, sem texto | F9 | T1, T6, T9 |
| Dicas dos botões e nomes acessíveis | `title` e `aria-label` de cada controle | parcial | F9 | T1 |
| Cursores: girar, arrastar, mira, redimensionar, espera e proibido | `ui/workspace.css`, `ui/style.css` | parcial | F9 | T1, T3 |
| Foco, realce, pressionado e desabilitado | `ui/workspace.css` | parcial | F9 | T1 |

## Etapas da frente

Uma sessão dura de 1 a 2 horas. A ordem segue o que o operador encontra primeiro. Cada etapa após T2 entrega
o clássico e os dois sentidos do tablet.

| Etapa | Entrega | Sessões | Depende de |
| --- | --- | --- | --- |
| T1 | Clássico com o Faceamento: moldura, navegador, cena e painel nas quatro resoluções | 1 a 2 | cliente da F3 |
| T2 | Tablet em paisagem e em retrato com o mesmo estado e os mesmos comandos | 2 | T1 |
| T3 | Painéis das outras operações, demais campos, seleção de geometria e avisos | 4 a 6 | F5 |
| T4 | Modelo, importação, bloco, orientação, origem e fixadores | 3 | F5, F8 |
| T5 | Carregamento, início, arquivos, configurações do projeto, menus e diálogos | 2 a 3 | F8, F9 |
| T6 | Bibliotecas, máquinas, pós do projeto, preferências, ajuda e versão | 4 | F6, F8, F9 |
| T7 | Imagens, relevo e vetorização | 3 | F9 |
| T8 | Montagem, 3+1 e rotativo | 3 a 4 | F5, F6 |
| T9 | Simulação, linha do tempo, alcance, máquina e programa NC | 3 a 4 | F6, F7 |
| T10 | Plugins, ficha de preparação e impressão, assistente, aprovações e SolidCraft | 4 | F10 |

## Controles no lugar e ainda desabilitados

Aparecem com o texto e o ícone antigos e não executam nada. O campo mostra o valor lido do projeto ou fica vazio.

| Controle | Motivo | Fase que liga |
| --- | --- | --- |
| Versão e Ajuda | as janelas ainda não existem em Rust | F8 e F9 |
| Importar modelo | importação ainda não chega ao cliente | F8 |
| Configuração, bloco e orientação, origem, fixadores e definir zero | painéis de preparação fora do cliente | F5 e F9 |
| Ferramentas, presets e gerenciar biblioteca | biblioteca fora do cliente | F5 e F9 |
| Unidades do projeto | troca de unidade fora do cliente | F9 |
| Importar, criar e editar configurações, adicionar modelos | o cliente aceita uma configuração e um modelo | F5 e F9 |
| Demais operações da faixa e da lista de estratégias | operação sem qualificação na tela integrada | F5 |
| Simular, analisar alcance e visualizar NC rotativo | sequência bloqueada | F6 e F7 |
| Pós-processar | pós e G-code bloqueados | F6 |
| Campos do Faceamento, exceto diâmetro e número de cortes | o comando do cliente só aceita esses dois | F5 |
| Nome, número da ferramenta e refrigeração | o comando do cliente não altera esses campos | F5 |
| Seleções da aba Geometria e referências da aba Alturas | seleção ligada só no editor de operações | F5 |
| Fechar o painel (×) com a operação aberta | o cliente ainda não guarda rascunho estacionado | F5 |

## Divergências em relação à versão antiga

| Área | O que difere | Situação | Etapa |
| --- | --- | --- | --- |
| Campos do Faceamento | só diâmetro e número de cortes mudam; os outros mostram o valor do projeto, desabilitados | pendente | T3 |
| Estratégia, biblioteca, presets e áreas | no lugar, desabilitados, porque o cliente só edita Faceamento no bloco inteiro | pendente | T3, T6 |
| Nome, número da ferramenta e refrigeração | desabilitados; com duas ou mais operações, o nome da que se edita fica vazio | pendente | T3 |
| Fechar o painel e Esc | com alteração pendente ficam sem efeito, porque o cliente não guarda o rascunho; use Descartar edição | pendente | T3 |
| Ver linhas na vista lateral | mostra os limites e a vista, mas mantém o painel aberto, pelo mesmo motivo | pendente | T3 |
| Resolução por tolerância | a linha do resultado falta no rodapé: o cliente não informa a tolerância usada no cálculo | pendente | T3 |
| Atualizar operação | só habilita depois de uma alteração, como o cliente decide; na versão antiga já abre habilitado | pendente | T3 |
| Campos durante o cálculo | diâmetro, cortes, adicionar e descartar ficam desabilitados até concluir ou cancelar | pendente | T3 |
| Recalcular operações | fica visível também com tudo calculado, porque os testes da F3 usam o botão nesse estado | pendente | T3 |
| Cartão recém-adicionado | a árvore rola até ele quando não cabe; na versão antiga, o operador rola | a confirmar | T1 |
| Cartão calculado sem destaque | sem estimativa nem número de passes próprios, que o cliente não informa por linha | pendente | T3 |
| Faixa com operação aberta | comandos desabilitados, porque o cliente ainda não guarda rascunho estacionado | pendente | T3 |
| Clique no modelo da árvore | ajusta a vista em vez de abrir o painel do modelo | pendente | T4 |
| Salvamento no desktop | o rodapé da árvore fica vazio com projeto nomeado: falta o salvamento automático no arquivo | pendente | T5 |
| Salvar | desabilitado enquanto o projeto não tem uma operação calculada | pendente | T5 |
| Configurações | só o formato do editor e a recuperação, no lugar do painel | pendente | T6 |
| Total da sequência | com duas ou mais operações calculadas, o total não aparece | pendente | T3 |
| Faixa em 1280×800 | Desbaste 3D cabe em uma linha, sem mudar a altura da faixa | aceita | T1 |
| Paisagem: menu de operações e atalhos | o que o cliente não executa aparece desabilitado; a antiga esconde o desabilitado no menu | pendente | T3 |
| Paisagem: árvore | Modelos mostra a seta de recolher, que a antiga não mostra | a confirmar | T4 |
| Paisagem: aviso do rodapé | com o painel recolhido o aviso não flutua sobre a cena | pendente | T3 |
| Tablet em tela baixa com campo focado | o teclado virtual não recolhe o cabeçalho do painel nem as vistas | pendente | T3 |
| Tablet em tela baixa: calculada | não capturada; os campos do painel ficam abaixo da dobra, como na antiga | a confirmar | T3 |
| Tablet abaixo de 600 px de largura | faltam o espaçamento da faixa e as regras de 391 e 355 px; sem captura | baixa prioridade | T6 |
| Tablet em retrato | conferido só por abertura, cálculo e F3; ajustes de medidas dispensados pelo mantenedor | baixa prioridade | T6 |
| Navegador: ícone do projeto | o `▣` sai com outro desenho da fonte | baixa prioridade | T4 |
| Editor de atalhos antigo | sem uso no aplicativo desde a retirada da bancada, mantido com o teste dele | pendente | T3 |
| Número decimal digitado | o campo mantém a vírgula digitada; a antiga passa a mostrar ponto | pendente | T3 |

## Conferência da etapa T1

Editor inteiro, antigo e novo no mesmo estado, em 1280×800, 1366×768, 1440×900 e 1920×1080, em português.
Estados: exemplo aberto, as quatro abas, calculada e adicionada. Calculando, editando e recusa foram vistos em 1440×900.
Os outros nove idiomas foram vistos uma vez em 1280×800, sem corte nem sobreposição nos textos do painel.
Amostras: [Passadas](evidencia/Oficina-CAM-131-Tela1-Passadas.png) e
[calculada](evidencia/Oficina-CAM-131-Tela1-Calculada.png).

## Conferência da etapa T2a: tablet em paisagem

Editor inteiro, antigo e novo no mesmo estado, em 1024×768 e 1280×800 com toque, em português.
Estados: exemplo, árvore, menus de operações, simulação e mais opções, edição de atalhos, as quatro abas,
calculada e adicionada.
Testes do cliente (`client::`) e de idiomas aprovados. Em duas rodadas com os testes em paralelo o executável caiu
com `0xC0000005`; com um teste por vez os quatro passaram.
`tests/parity/tela/f3.cjs` roda o roteiro web da F3 na paisagem: abre a árvore, o painel ••• e o menu de operações
quando o controle está recolhido, sem mudar nenhuma verificação. Aprovado na paisagem; o roteiro original aprovado
no clássico e no retrato.
Não conferidos: os outros nove idiomas nas telas do tablet, larguras até 940 px, tela baixa, arrastar atalhos,
aparelho físico e a janela do Windows aberta à mão.

## Conferência da etapa T2b: retrato e acabamento da paisagem

O tablet passou a usar uma só montagem nos dois sentidos, como o CSS antigo. A bancada crua saiu.
Corrigido também: a cena reserva o raio da fresa só com o Faceamento escolhido, como `readViewportInputs`, o que
igualou o enquadramento com a gaveta fechada ou aberta; os menus de opções ganharam os desenhos do E-book, do GitHub e da engrenagem; `≋` passou a ser desenhado.
Um arrasto nos atalhos girava a cena por trás do painel; agora o gesto que começa sobre o painel não chega à cena.
Pontos de quebra vistos ao lado da versão antiga: 900×500 (até 940 px e tela baixa) e 640×960 (até 700 px).
Arrastar atalhos conferido por toque emulado: do catálogo para a faixa, reordenar, faixa para Operações,
catálogo para o painel e toque para remover.
Recalcular operações continua visível com tudo calculado: o roteiro web da F3 recalcula nesse estado.
O mantenedor considerou o retrato não prioritário.
Os outros nove idiomas foram vistos uma vez em paisagem 1024×768, sem corte nem sobreposição.
O retrato não foi visto nos outros idiomas. O botão Bloco passou a acompanhar o nome, que estourava em polonês e russo.
No código final passaram a F3 da web nos três formatos, os testes do cliente e dos idiomas e `cargo check --tests --examples`.
Passaram também os testes de unidade da vista, legenda, navegação e enquadramento, e os de arrasto da vista.
Não foram repetidos a F3 do Windows nem as bancadas. `tests/dimensions.rs` não rodou por faltar a evidência que ele lê.
Depois desses testes só mudou o desenho da engrenagem, conferido pela F3 e pelas capturas do tablet.
