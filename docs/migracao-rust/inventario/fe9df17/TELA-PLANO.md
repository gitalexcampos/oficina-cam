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
- Os dois formatos de tablet continuam no desenho atual de `app/panels.rs` até a etapa deles.

## Áreas do formato clássico

**Feita**: pronta nesta frente. **Parcial**: há controle desabilitado no lugar. **Depois**: a etapa é outra.

| Área | Origem no JavaScript | Peça em Rust | Situação | Conclui em |
| --- | --- | --- | --- | --- |
| Cabeçalho | `index.html`, `web-version.js`, `help-menu.js` | `shell/header.rs` | a fazer | T1, T5 |
| Abas de projeto | `projects/project-tabs.js` | `shell/header.rs`, `app/files.rs` | a fazer | T1 |
| Faixa de comandos | `ui/workspace.js` | `shell/ribbon.rs`, `shell/icons.rs` | a fazer | T1, T3, T5 |
| Seletor Manufatura | `ui/workspace.js` | `app/navigation/workbench.rs` | a fazer | T1 |
| Navegador | `ui/workspace.js`, `ui/configuration-tree.js` | `shell/tree.rs` | a fazer | T1, T4 |
| Cartões de operação | `app/app.js`, `renderProgram` | `shell/tree.rs`, `app/navigation.rs` | a fazer | T1 |
| Título, dimensões e vistas | `index.html`, `ui/workspace.css` | `shell/scene.rs`, `view_buttons.rs` | a fazer | T1 |
| Cubo | `ui/view-cube.js` | `view_cube.rs` | a fazer | T1 |
| Definir zero | `index.html`, `app/app.js` | `placement.rs` | a fazer | T4 |
| Legenda, percurso e limites | `index.html`, `app/app.js` | `legend.rs` | a fazer | T1 |
| Painel da operação | `index.html`, `ui/workspace.js` | `shell/inspector.rs`, `tool_row.rs` | a fazer | T1, T3 |
| Rodapé da operação | `ui/workspace.js`, `index.html` | `generate.rs`, `add_operation.rs` | a fazer | T1, T3 |
| Barra de estado | `ui/workspace.js` | `operation_status.rs` | a fazer | T1 |
| Tela inicial e recuperação | `app/startup.js` | `app/panels.rs` | depois | T5 |
| Projeto em consulta | `projects/project-tabs.js`, `ui/configuration-tree.js` | `app/files.rs` | depois | T5 |
| Área do contorno em Z | `app/app.js` | `app/xy.rs` | depois | T3 |
| Linha do tempo e simulação | `src/simulation` | `timeline.rs`, `simulation_inspector.rs` | depois | T6 |

## Etapas da frente

Uma sessão dura de 1 a 2 horas. A ordem segue o que o operador encontra primeiro.

| Etapa | Entrega | Sessões | Depende de |
| --- | --- | --- | --- |
| T1 | Clássico com o Faceamento: moldura, navegador, cena e painel nas quatro resoluções | 1 a 2 | cliente da F3 |
| T2 | Tablet em paisagem e em retrato com o mesmo estado e os mesmos comandos | 2 | T1 |
| T3 | Painéis das outras operações, demais campos e seleção de geometria na tela integrada | 4 a 6 | editor da F5 |
| T4 | Configurações, modelo, bloco, orientação, origem e fixadores na árvore e no painel | 3 | F5 |
| T5 | Janelas e menus: início, arquivos, biblioteca, máquinas, ajuda e preferências | 3 | F8 e F9 |
| T6 | Linha do tempo, simulação e relatório | 2 a 3 | F6 e F7 |

## Controles no lugar e ainda desabilitados

Aparecem com o texto e o ícone antigos e não executam nada. O campo mostra o valor lido do projeto ou fica vazio.

| Controle | Motivo | Fase que liga |
| --- | --- | --- |
| Versão, E-book, baixar versão desktop, Ajuda e GitHub | falta a ponte para janela ou página externa | F8 |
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
| Clássico inteiro | cliente da F3 mostra uma bancada, sem a organização antiga | pendente | T1 |
| Tablets | cliente da F3 mostra uma bancada, sem a organização antiga | pendente | T2 |
