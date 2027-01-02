# Princípios de interface, automação e autonomia do operador

- Priorize a simplicidade. Mantenha o menor número possível de campos, botões e configurações. Corrija a causa do problema na lógica interna e reutilize os controles existentes.
- Automatize decisões quando a geometria e o contexto da operação fornecerem evidência confiável. Se faltar um parâmetro indispensável para uma decisão segura, interrompa a operação e indique o que falta. Nunca invente esse valor.
- Respeite a escolha consciente do operador no contexto em que foi feita. Evite pop-ups, confirmações repetitivas a cada cálculo ou recálculo e avisos redundantes. Prefira orientações discretas junto ao controle relevante.
- Preserve as verificações objetivas de segurança e os bloqueios de combinações incompatíveis. Reavalie as condições que mudarem. Não presuma autorização para a IA ou para plugins. Ao registrar a escolha de uma ferramenta, vincule-a à operação correspondente. Mantenha a revisão humana prevista antes da liberação do programa de usinagem.
- Antes de propor um novo controle, demonstre por que a lógica interna e os controles atuais são insuficientes. Justifique sua necessidade e explique o impacto para o operador.
- Preserve a compatibilidade com projetos existentes, a fluidez e os fluxos das versões desktop e web. Atualize os manuais e execute os testes pertinentes às mudanças, incluindo percursos, simulação e G-code quando aplicável.

# Regras de código

- Rode `npm run lint`, `npm run typecheck` e `npm test` completo antes de cada commit que altere `src/cam`, `src/assembly`, `src/simulation` ou `src/postprocessors`. Se algo falhar, não faça o commit.
- Teste em peça única, montagem e 3+1 toda prova ou otimização nova aplicada ao resultado de `generate()`.
- Não adicione funções nem variáveis globais a `src/app/app.js`. Crie um módulo com dependências explícitas e teste-o por `import`. O lint limita o tamanho do arquivo. Reduza esse limite a cada extração.
- Não use `typeof nome!=='undefined'` para nomes declarados no mesmo módulo.
- Em código novo, escreva uma instrução por linha, com até 140 caracteres, e comece o arquivo com `// @ts-check` sempre que possível.
- Trabalhe em uma branch e abra um pull request. Integre somente com o CI aprovado.

## Regressão de usinagem

- Rode `npm run cam:quick -- ../base` em cada PR e `npm run cam:complete -- ../base` antes de integrar mudanças de cálculo.
- Confira cada peça e operação, inclusive os defeitos conhecidos, em [Comparação CAM](benchmarks/cam-comparison.md).
- Nunca altere referências ou limites só para passar. Uma perda deliberada exige PR prévio aprovado pelo mantenedor.
  Violações de segurança não admitem exceção.

## Migração experimental [#131](https://github.com/gitalexcampos/oficina-cam/issues/131)

Estas regras complementam as anteriores na `experiment/131-rust-paridade`. Aplicam-se também aos testes e às bancadas do porte.

### Diretriz essencial: interface fiel ao app antigo

Determinada por Alex em 02/01/2027. Prevalece sobre as demais regras visuais desta seção.

> Quero que a migração para Rust preserve fielmente a interface e a experiência de uso do OficinaCAM em JavaScript.
> Use a versão de referência congelada como padrão visual e funcional. Preserve a organização dos menus, painéis,
> ícones, botões, campos, atalhos, cores e fluxos de trabalho, inclusive em diferentes resoluções de tela.
> Faça comparações com capturas reais lado a lado no editor completo, não apenas em painéis isolados.
> Documente e corrija as divergências dentro do escopo da F9, sem redesenhar a interface. Não avance sobre arquivos
> que estejam sendo alterados pela outra frente. Melhorias de layout ficam para uma etapa posterior.
> A mudança para Rust não deve ser perceptível ao usuário na maneira de operar o programa.

- Alcance, nas palavras dele: "Todas as telas do app, não só a inicial". "E configurações também. Absolutamente tudo
  que der para ser visto no app deve ser migrado para ficar igual ou muito parecido com a versão em js".
  Inclui o editor, o painel de cada operação, janelas, menus, bibliotecas, configurações, montagem, rotativo,
  simulação, ajuda, avisos, dicas, estados vazios e de espera, impressão e as telas de tablet.
- Medida, nas palavras dele: "não precisa ser igual pixel a pixel, mas tem que ficar bem parecido".
- Tire ícones, cores, medidas e pontos de quebra do SVG, do CSS e do JavaScript da revisão congelada,
  nunca de aproximação nem do tema padrão do egui.
- Registre cada divergência com a área, o que difere, a situação e a etapa que a resolve.

### Escopo e aceite

- Prioridade da #131 em 01/01/2027. Porte o JavaScript restante em blocos funcionais e reutilize o Rust existente.
  F0 termina com inventário rastreável, referência congelada e provas representativas da arquitetura.
  Siga os [critérios por fase](docs/migracao-rust/inventario/fe9df17/FASES.md). Cada módulo responde por suas
  opções, comandos, recusas e testes. F11 exige reconciliação e validação integrais antes de qualquer liberação.
  Deixe o acabamento para depois. Não repita testes por cosmética, pixel, foco ou gesto incidental.
  Verifique já qualquer alteração que afete acesso, comportamento, dados ou segurança.

- Por decisão de Alex em 02/01/2027, o objetivo atual é somente portar o JavaScript para Rust. Se algo parecer errado
  ou puder ser melhorado, não pare para implementar. Porte como está no JavaScript e registre o achado no
  [backlog](docs/migracao-rust/inventario/fe9df17/BACKLOG.md) para uma revisão posterior.

- Antes de se afastar do porte direto, apresente a Alex a proposta, o motivo e o impacto esperado e aguarde
  aprovação explícita e específica. Só os 33 casos de [F5-REVISAO](docs/migracao-rust/inventario/fe9df17/F5-REVISAO.md)
  já têm autorização de estratégia se o porte direto for inviável. Conserve as revisões obrigatórias, negativas e proteções.

- Converta o aplicativo com paridade funcional estrita e organização visual familiar à de
  [fe9df17](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5).
  Preserve as operações, campos, valores iniciais, validações, estados condicionais, traduções, atalhos, gestos e restrições de cada edição.
  Sem reorganizar o aplicativo do zero, acrescentar funções, otimizar por iniciativa própria ou corrigir defeitos preexistentes.
  Registre defeitos da referência no [backlog](docs/migracao-rust/inventario/fe9df17/BACKLOG.md) com evidência e gravidade.
  Corrija no porte apenas regressões que ele introduziu. Escale riscos críticos e bloqueie a entrega afetada até revisão.
- Mantenha uma interface Rust/egui/wgpu compartilhada, compilada para WebAssembly no navegador e nativa nos demais alvos.
  Limite HTML/JS à inicialização e às adaptações necessárias da plataforma.
  Preserve a web/PWA atual, o funcionamento offline, a instalação e os dados do operador durante a transição.
  Siga as [fronteiras por alvo](docs/migracao-rust/inventario/fe9df17/ALVOS.md).
- Preserve os dez idiomas de `src/i18n` em uma camada de localização única do Rust/egui para desktop, WASM e tablet.
  Reutilize os catálogos e chaves atuais, mensagens, parâmetros, unidades, formatos, seleção e persistência.
  Evite texto fixo novo. Registre explicitamente qualquer lacuna por bloco. Confira chaves, glifos e leitura nos dez idiomas
  por lote funcional, sem repetir a suíte por botão.
- Mantenha a linguagem visual do Oficina CAM, consistente e legível. Reutilize componentes.
- Preserve a área e posição de cada ferramenta no clássico e nos dois formatos de tablet, com os mesmos nomes,
  opções e interações. Aceite só diferença pequena de renderização, como contorno de letra, sombra ou poucos pixels,
  e não refaça trabalho por ela. Use as capturas para avaliar organização, ícones, cores, leitura e acesso.
  Bloqueie omissões, sobreposição, perda de função ou piora de usabilidade.
  Essa tolerância não muda nenhum critério funcional, de precisão, responsividade ou segurança.
- Compare com o aplicativo real em execução no mesmo estado, peça, escala, resolução e idioma. Registre as fontes.
  Use capturas da revisão congelada, nunca fotos do manual. Confira o clássico e o tablet em retrato e paisagem,
  inclusive pontos de quebra, seleção, foco, teclado, toque, caneta, menus, sobreposições e áreas clicáveis.
  Distinga componente, fluxo integrado, emulação e dispositivo físico. Uma medição parcial não encerra a paridade.
- Preserve o formato e a recuperação dos projetos, a identidade das importações, cálculos, geometria, percursos, simulação,
  pós-processadores e G-code. Valide cada operação e suas dependências por alvo, inclusive recusas e limites de segurança.
  Conserve a suíte original e os oráculos. Relacione cada teste de origem ao correspondente Rust ou egui e explicite as lacunas.

### Testes por incremento e por marco

- Agrupe controles e estados de baixo risco em lotes funcionais substanciais, mesmo com dezenas de controles.
  Sem cota fixa, prefira conjuntos coesos que economizem trabalho e permitam isolar regressões.
  Reutilize a referência congelada e compile e compare o conjunto uma vez por alvo pertinente.
  Confira a interface quando afetada e nas integrações, sem exigir todas as variantes de tela a cada bloco.
  Reteste apenas o bloco afetado pela correção e reduza o lote se a falha for estrutural.
- Teste no próprio bloco, antes do commit, riscos de geometria, percursos, colisões, estoque, simulação numérica,
  persistência, G-code ou segurança.
  Preserve a cobertura e os critérios funcionais e numéricos do escopo de cada lote e fase.
- Por decisão de Alex em 02/01/2027, cada etapa testa apenas o que alterou, com uma conferência única na integração.
  Sem bateria geral a cada alteração nem rodadas extras depois de um resultado bom. Registre o que não foi repetido.
  No mesmo dia ele pediu testes por bloco de alterações, e não a cada alteração, "pois é apenas uma troca de javascript
  para rust". Porte o bloco inteiro, compare uma vez por alvo e repita só os grupos que uma correção afetar.
  A regra trata da quantidade de testes. Não reduz margens, recusas nem o bloqueio de saída.
- Para cada incremento do porte, execute testes dirigidos à funcionalidade implementada ou alterada,
  às dependências e aos riscos diretamente afetados. Inclua a entrada real do fluxo e os testes de segurança pertinentes.
  Não repita a suíte completa nem todas as combinações de plataformas a cada alteração pequena.
- No fechamento de cada fase execute a bateria do seu escopo. F0 audita índices, hashes e provas da bancada.
  Execute a bateria integral do produto e as comparações abrangentes nos marcos de integração pertinentes,
  antes de aceitar a candidata e antes de liberar uma versão. Amplie a cobertura também quando uma mudança transversal
  ou evidência de regressão exigir. Documente o motivo. Preserve tolerâncias, critérios de paridade e segurança de usinagem.
  Nunca marque um teste não executado como aprovado.
- Para alterações do legado em `src/cam`, `src/assembly`, `src/simulation` ou `src/postprocessors`,
  continuam obrigatórios lint, typecheck e a suíte completa antes de cada commit, conforme as regras de código acima.
  Isso também vale para um lote misto que altere esses diretórios. Mantenha os requisitos de regressão de usinagem de PR e integração.

### Manutenção e continuidade

- Separe núcleo CAM, estado e comandos, componentes compartilhados, renderização e adaptadores de plataforma.
  Use módulos pequenos, interfaces explícitas e dependências sem ciclos. Localize e teste cada operação isoladamente.
  Parta do [manual de arquitetura](docs/development/architecture.md) e do [inventário](docs/migracao-rust/inventario/fe9df17/README.md).
  Atualize a documentação pertinente sem duplicá-la. Registre responsabilidades, limites, comandos reproduzíveis de compilação e teste,
  dependências, versões, licenças, motivação e evidência de equivalência. Outro desenvolvedor deve conseguir manter o porte sem IA.
- Faça checkpoints locais pequenos e verificáveis. Mantenha o [registro de execução](docs/migracao-rust/inventario/fe9df17/EXECUCAO.md)
  e a #131 atualizados com revisão, IDs, escopo, resultados, diferenças, bloqueios e próximo teste. Remova dados privados das evidências.
  Ao retomar, confira branch, HEAD, alterações e processos ou resultados pendentes antes de repetir uma ação.
- Prossiga autonomamente no trabalho autorizado. Resolva bloqueios recuperáveis e investigue testes inconclusivos antes de repetir.
  Se faltar hardware, acesso ou decisão, registre o limite e avance nos itens independentes com referência validada.
  Não reduza critérios, pule testes necessários, contorne aprovações nem retome após interrupção intencional sem nova autorização.
  Preserve a main e os demais trabalhos. Não faça push, PR de integração, merge, publicação ou release sem autorização específica.

### Plugins e passagem de fase da #131

- Só na F10, adote WebAssembly como único formato executável de plugin, inspirado no SolidCraft, sem runtime
  JavaScript próprio. Preserve SDK, catálogo, instalação e recursos. Consulte o [registro](docs/migracao-rust/inventario/fe9df17/EXECUCAO.md#decisões-de-continuidade-e-plugins)
  para contrato, migração dos legados, Setup Sheet, isolamento e provas em desktop, web e tablet.
- Prossiga pelos lotes até fechar formalmente uma fase. Registre bloqueios obrigatórios e avance em trabalho
  independente autorizado. Verifique os critérios, testes e checkout antes da passagem. Registre em EXECUCAO.md
  os itens, SHA do código testado, artefatos, resultados, limitações, decisões, pendências, próxima fase e comandos.
  Não referencie o próprio commit documental nem recompile só por documentação. Faça o checkpoint local e atualize a #131.
- Somente após o fechamento verificado, termine com `FASE_CONCLUIDA: [ID]; COMMIT: [HEAD final]; PROXIMA_FASE: [ID]`
  (ou FINAL). O coordenador verifica e abre a sucessora, conforme a seção seguinte.

### Coordenação e troca de contexto

- Por decisão de Alex em 02/01/2027, o Claude Code coordena a migração e responde por arquitetura, integração,
  revisão e registro. O parecer do Codex deixou de ser obrigatório. Antes de integrar geometria, percursos, colisões,
  simulação ou G-code, obtenha a revisão independente de outro agente, com os mesmos critérios de paridade e segurança.
- Ao concluir uma etapa, registre-a em EXECUCAO.md, faça o checkpoint local e abra a próxima em uma sessão nova
  do Claude Code, com contexto limpo, na mesma pasta e branch, usando Opus 5.6 com esforço alto, ou um nível menor
  quando a dificuldade permitir, conforme a delegação por complexidade. Etapa é uma fase
  ou um bloco com entrega e checkpoint próprios. No pedido, informe HEAD, objetivo, critérios de aceite, pendências,
  comandos e restrições em vigor. Encerre as escritas da sessão anterior antes de abrir a nova.
- Por decisão de Alex em 02/01/2027, "sempre abra um novo contexto em cada etapa quando possível". Uma etapa por agente,
  sem juntar duas no mesmo contexto, também nos subagentes e no Codex. Cada uma termina com o repasse para a seguinte.
- Comente na #131 a cada etapa concluída e verificada, sem caminhos locais nem dados pessoais. Alex autorizou em
  02/01/2027. Sem `gh` neste computador, use o navegador do aplicativo, onde a conta do mantenedor já entrou.
- Alex autorizou em 02/01/2027 seguir todas as fases planejadas até o final, com autonomia e documentação contínua.
  O trabalho é somente a migração de JavaScript para Rust. Não altere lógica. Registre no backlog o que puder melhorar.
  No mesmo dia delegou ao coordenador as decisões do projeto que não mudem a lógica, o visual nem a segurança.
  O que mudar um desses três, e também merge, publicação, release ou outro push, continua pedindo autorização específica dele.
- A sessão de coordenação confere cada etapa, comenta na #131 e abre a seguinte. A sessão da etapa termina com os commits,
  o registro, o texto do comentário e o que a próxima precisa saber. Ela não comenta na issue nem abre outra sessão.
- Por decisão de Alex em 02/01/2027, a tela tem frente própria em paralelo com a F5, em cópia separada e na branch
  local `experiment/131-tela`. Cada frente altera só os seus arquivos. Uma compilação por vez na máquina.
  Entre etapas, a coordenação confere e junta a tela na `experiment/131-rust-paridade`.
- No mesmo dia Alex passou o começo da F6 ao Codex, com `gpt-6.3-astra` e esforço alto, em uma terceira cópia e na
  branch local `experiment/131-f6`. O G-code continua bloqueado. A coordenação confere, faz os commits e junta.
- Alex autorizou em 02/01/2027 uma cópia de segurança no GitHub. Ao fim de cada etapa conferida, a coordenação envia
  somente esta branch ao repositório oficial, sem forçar e sem tags. Antes, procura dados privados nos commits novos.

### Delegação por complexidade

- Alex autorizou em 02/01/2027 o uso de subagentes, com modelo e esforço conforme a dificuldade, na coordenação e
  nas sessões de etapa. Cada um recebe arquivos exclusivos. Só a sessão da etapa compila, testa, integra e faz commits.
- Se uma dificuldade técnica complexa persistir após tentativas razoáveis, consulte outro modelo ou agente,
  quando disponível, como segunda opinião independente. Prefira perguntas conceituais e limite a leitura ao
  estritamente necessário. Não permita escrita concorrente, gastos extras ou contornos de aprovações ou proteções.
  O coordenador decide, implementa e testa. Não interrompa blocos em progresso nem repita consultas sem nova evidência.
- Antes de integrar, o coordenador revisa e valida cada entrega delegada com os mesmos critérios de paridade e segurança.
- Quando a ferramenta permitir, use modelos mais econômicos com raciocínio médio para tarefas simples e independentes,
  como porte mecânico de controles, telas especificadas, documentação e testes rotineiros.
  Reserve modelos de maior capacidade com raciocínio alto ou Ultra para geometria, trajetórias, colisões, simulação,
  G-code, decisões arquiteturais complexas e situações com falha ou ambiguidade relevante.
- Por decisão de Alex em 02/01/2027, controle o nível de cada agente para diminuir o consumo. O maior gasto medido foi
  reler contexto grande a cada passo.
  - Geometria, percursos, colisões, simulação, G-code e a revisão deles: Opus 5.6, esforço alto.
  - Coordenação: Opus 5.6, esforço alto. Níveis acima disso, só a pedido de Alex.
  - Telas já especificadas, casos de teste, ligação de controles e registros: Sonnet 5.6, esforço médio.
  - Capturas, buscas e textos curtos: Haiku 5.5 ou Sonnet 5.6, esforço baixo.
  - Codex: `gpt-6.3-astra`, esforço alto em colisões, simulação e G-code e médio no restante. Na dúvida, alto.
  - Uma revisão independente por bloco, lendo as alterações e só o contexto necessário.
  - O fim de cada agente avisa a coordenação. A verificação automática do andamento roda só de hora em hora.
  - Leia trechos, agrupe comandos e encerre a etapa antes que o contexto fique grande. Se o nível menor falhar duas
    vezes na mesma tarefa, suba um degrau.
- Defina escopo e arquivos exclusivos por responsável. Evite escritas concorrentes e execute diretamente uma tarefa pequena
  quando o custo de delegar for maior. Se não houver a combinação solicitada de modelo e esforço, use os recursos disponíveis
  e informe apenas a configuração efetiva. Esta regra não autoriza ampliar o escopo.
