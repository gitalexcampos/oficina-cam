# Aparência e interação · conferência obrigatória

[Início](README.md) · [Registro por plataforma](REGISTRO.md) · [Roteiros](ROTAS.md) · [Índice CSS, atalhos e eventos](MATRIZ.md)

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Fase 0 para capturar e reconciliar, F3 para a primeira réplica, F7 para a cena, F9 e F11 para integração e decisão. Cada caixa exige comparação da árvore visual, semântica, foco, ações, recusa e volta. O escopo de execução futura é o comportamento real de cada edição.

## Evidências visuais já examinadas

A [captura de Roseta DXF](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/docs/manual/screenshots/workspace-pt.jpg) disponível no próprio manual mostra v0.92.0, árvore antiga e a faixa com comandos indisponíveis. A [captura de escolha de região](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/docs/manual/screenshots/region-picker-pt.jpg) mostra v0.100.2, peça p01.step, grupo de configuração e inspetor na aba Geometria, com uma face CAD, dimensão XY de 44 × 24 mm e botão de adicionar operação indisponível. Cada imagem descreve um cenário de investigação. Elas não aprovam o desenho de fe9df17. O número do produto por si só não identifica a revisão do aplicativo que gerou a imagem.

## Páginas montadas pelo workspace

Executar no modo clássico, automático e tablet. Para cada página testar abertura a partir de todas as origens aplicáveis, alteração normal, tentativa recusada, cancelamento, fechamento, foco e persistência depois de reabrir. As páginas ausentes em determinado produto exigem prova do comportamento de referência.

- [ ] **PAG-project** · Preferências · Configurações → preferências. Conferir armazenamento, idioma e edição offline. [workspace.js L84](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L84)
- [ ] **PAG-plugins** · Plugins · Configurações → plugins. Navegar sem executar. Diferenciar suporte, permissões e catálogo indisponível. [workspace.js L89](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L89)
- [ ] **PAG-ai** · AI · Configurações → IA. Conferir condição Tauri e privacidade do canal. [workspace.js L101](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L101)
- [ ] **PAG-model** · Modelo · Abrir modelo pelo comando, diálogo e entrada suportada. Confirmar substituição ou recusar. [workspace.js L104](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L104)
- [ ] **PAG-reach** · Alcance · Acionar alcance pela ferramenta, selecionar e voltar à aba de origem. [workspace.js L157](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L157)
- [ ] **PAG-library** · Fresas · Abrir pela faixa e pela operação. Comparar vínculo, cortador, aviso e retorno. [workspace.js L158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L158)
- [ ] **PAG-presetlibrary** · Presets · Editar preset, sair com alterações, revisar, voltar e descartar. [workspace.js L158](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L158)
- [ ] **PAG-orientation** · Orientação · Configuração → orientação. Conferir redirecionamento para Bloco na montagem. [workspace.js L159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L159)
- [ ] **PAG-origin** · Zero G54 · Referência, centro, eixo e zero Z. Trocar corpo e confirmar remapeamento. [workspace.js L159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L159)
- [ ] **PAG-stock** · Bloco · Alterar bruto, excesso e configuração. Conferir invalidações e herança. [workspace.js L159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L159)
- [ ] **PAG-machine** · Máquina · Ver disponibilidade no clássico e mudança de grupo no tablet. Testar cursos e limites. [workspace.js L159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L159)
- [ ] **PAG-fixtures** · Fixadores · Adicionar, posicionar, remover, cancelar e validar conflito de fixador. [workspace.js L159](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L159)
- [ ] **PAG-strategy** · Passadas · Operação nova e edição. Confirmar seletor ou nome da estratégia e opções condicionais. [workspace.js L160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L160)
- [ ] **PAG-tool** · Ferramenta · Trocar tipo e número da ferramenta. Conferir avisos, presets e diâmetro real. [workspace.js L160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L160)
- [ ] **PAG-area** · Geometria · Alternar faces, ilhas, cavidades, silhueta, limites XY e voltar à cena. [workspace.js L160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L160)
- [ ] **PAG-heights** · Alturas · Referências superior e inferior, offsets e alterações do bruto. [workspace.js L160](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L160)
- [ ] **PAG-linking** · Ligações · Conferir aparição condicional, modos, entrada, saída e campos dependentes. [workspace.js L161](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L161)
- [ ] **PAG-output** · G-code · Escolher pós e variante, revisar, bloquear, exportar em ensaio e conferir arquivo final. [workspace.js L168](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L168)
- [ ] **PAG-simulation** · Simulação · Exibir, reproduzir, pausar, mover linha do tempo, trocar item e restaurar vista. [workspace.js L267](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L267)

## Comandos e variantes de contexto

- [ ] **VIS-FAIXA** · Árvore vazia → XYZ, 3+1 e contínuo. Repetir após importação, com montagem, vetor, modelo e relevo. Conferir seleção e impedimentos. [workspace.js L431-484](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L431-L484)
- [ ] **VIS-GRUPOS** · Comandos principais e submenus de gravação, contorno, furos e simulação. Testar apresentação de Linha diretamente quando indisponível a gravação em V. [workspace.js L496-545](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L496-L545)
- [ ] **VIS-ABA** · Preservar os oito grupos de páginas, mudança de etapa, retorno de Biblioteca/Alcance, fechamento com preset pendente e posição do inspetor. [workspace.js L272-365](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.js#L272-L365)
- [ ] **VIS-SELECAO** · Selecionar e desselecionar área, concluir ou pressionar Escape, mudar estratégia, revisar a região e voltar. Conferir ícones, avisos e coordenadas. [region-picker.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/region-picker.js#L1)
- [ ] **VIS-RAS** · Mostrar linha ativa e linhas estacionadas, nomes longos, botão de descarte e foco após reconstrução. Conferir alvos de rascunho de 44 × 44 no tablet. [draft-tree.js L29-86](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/draft-tree.js#L29-L86)
- [ ] **VIS-ALERTAS** · Símbolo, cor, texto, foco, seleção, gesto e bloqueios nos oito estados. Conferir precedência, animação de progresso e falhas. [workspace.css L753-771](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.css#L753-L771)
- [ ] **VIS-IMPRIMIR** · Prévia da ficha clara na interface escura. Conferir quebra de página, cabeçalho repetido, margem de 12 mm, idioma e ausência de cortes. Usar impressora apenas em ensaio autorizado. [workspace.css L433-461](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.css#L433-L461)
- [ ] **VIS-FOCO** · Tab, Shift+Tab, Enter, Escape, menus, composições IME, teclado virtual, lupa e retorno à cena. Respeitar o proprietário atual de cada tecla. [unit-fields.js L71-152](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/unit-fields.js#L71-L152)
- [ ] **VIS-TOQUE** · Deslocamento de 8, 9 e 10 px no toque e 4, 5 e 6 nos demais ponteiros. Cruzar o limiar e voltar à origem ainda é arraste. Ver cancelamento, gesto múltiplo, palma e ponta da caneta. [touch-gestures.js L153-162](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/touch-gestures.js#L153-L162)
- [ ] **VIS-OCULTOS** · Preferência forçada e automática. Conferir recorte e rolagem, inclinação de tela e sobreposição ao alternar teclado, salvar e trocar aba. [tablet.js L274-323](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L274-L323)
- [ ] **VIS-PERFIL** · Testar restauração das preferências, pinagem de atalhos e reordenação. O atalho chama a ação existente, inclusive suas recusas. [tablet-shortcuts.js L1-24](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet-shortcuts.js#L1-L24)
- [ ] **VIS-CENA** · Mesma câmera, peça, qualidade, grade, cores, destaque, sobreposições e segmento selecionado. Perder contexto, suspender e retomar sem recalcular por mudança de detalhe. [path-renderer.js](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/path-renderer.js#L1)

## Matriz por host

- [ ] **HOST-WIN-T** · Windows · Tauri empacotado · WebView2, NVDA, mouse, IME, teclado e SpaceMouse real. Comparar com janela nativa do mesmo sistema.
- [ ] **HOST-WIN-E** · Windows · Edge e PWA pelo ícone. Separar da WebView e verificar caches.
- [ ] **HOST-WIN-C** · Windows · Chrome, instalação e PWA sem rede.
- [ ] **HOST-MAC-T** · macOS · Tauri WKWebView, VoiceOver, Intel e Apple Silicon conforme suporte.
- [ ] **HOST-MAC-W** · macOS · Safari e seus caminhos vigentes de arquivo e offline.
- [ ] **HOST-LIN-T** · Linux · Tauri WebKitGTK, X11 e Wayland, leitor de tela, instalação e restauração.
- [ ] **HOST-LIN-W** · Linux · Chromium e Firefox, cada engine e modo aplicável.
- [ ] **HOST-AND-P** · Android · Chrome, PWA instalada e modo avião, teclado externo e virtual, toque, caneta, TalkBack e suspensão.
- [ ] **HOST-IPAD-P** · iPad · Safari e tela de início sem rede, teclado, Pencil, palma, VoiceOver e multitarefa.
- [ ] **HOST-FILE** · Portátil · arquivo avulso sem servidor nos navegadores suportados. Confirmar indisponibilidade de funcionalidades exclusivas de outros hosts.
- [ ] **HOST-NC** · Janelas do SO · escolher arquivo, cancelar, sobrescrever em cópia autorizada, perder permissão, diálogo de impressão simulado e real quando autorizado.

Não criar uma edição móvel nativa para satisfazer estes casos. Android System WebView e WKWebView embutida só entram se já houver uma rota abrangida. Emulação, testes de navegador automatizados e inspeção de código permanecem identificados à parte.

## Comparação por região e ação

1. Congelar edição, arquivo e SHA, zoom, DPI, fontes realmente resolvidas, idioma, teclado, ambiente gráfico, escala, modo de ponteiro, rolagem, expansão da árvore, câmera, ferramenta, operação e estado. Conferir estilo computado. O CSS geral e o workspace sobrescrevem famílias e variáveis. [style.css L2](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/style.css#L2) [workspace.css L1-29](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/workspace.css#L1-L29).
2. Capturar ao menos 1440×900, 1440×860, 1024×768 e 768×1024. Examinar cada limite CSS e JS em −1, valor exato e +1. Priorizar larguras 600, 940, 950 e 1200 e alturas 530 e 560. Em 950 px a sobreposição CSS já atua e a regra automática por largura usa menor que 950. Conferir preferência e ponteiro. [tablet.js L4-10](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/ui/tablet.js#L4-L10).
3. Verificar árvore de 260 e inspetor de 360 px no clássico amplo e 225 e 330 em até 1200 conforme outras regras. Abaixo e no limite de 950 verificar árvore de 210 e sobreposição. Repetir a 100%, 125% e 150%. Não redimensionar a captura para disfarçar proporções diferentes.
4. Capturar controle contra ele mesmo, em pelo menos três repetições. Medir variação regional natural. Registrar geometria em pixels lógicos e físicos, hit targets em bordas e cantos, ícone SVG, alinhamento, ordem, texto, quebra, recorte, overflow, z-order e transparência. Sobrescrever uma referência requer nova decisão. Fontes do sistema exigem verificar permissão de distribuição antes de qualquer incorporação.
5. Emparelhar pixels da referência e candidata na mesma plataforma. Exigir cores e recursos iguais onde determinísticos. Uma borda com variação de 1 pixel lógico é limiar para inspeção, sem tolerância previamente concedida. Documentar diferenças inevitáveis de glifos, compositor ou diálogo do SO e colher decisão específica. Sem aceite global por percentual de pixels.
6. Comparar nome acessível, papel, valor, estado e ordem de leitura, inclusive de controles próprios. Conferir o primeiro gesto deliberado após o painel fechar e os controles à volta. Nenhuma mudança de aparência, ação, área ou aviso é aceita implicitamente.
7. Uma demonstração com dados imutáveis deve ficar isolada e identificada, sem controlar projeto ou produzir NC. O aceite do piloto requer edição → cálculo real → visualização → salvar cópia pelo serviço qualificado → reabrir → recalcular. Separar mérito gráfico do motor. Manter HTML se a fidelidade não for demonstrada e submeter a decisão ao mantenedor antes de expandir.
