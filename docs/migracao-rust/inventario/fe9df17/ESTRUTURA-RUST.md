# #131 · Estrutura do inspetor XYZ e estabilidade do percurso

[Janela nativa a 125%](evidencia/Oficina-CAM-131-Janela-Estrutura.png) · [Clássico calculado](evidencia/Oficina-CAM-131-Faixa-D4-classic.png) · [Paisagem](evidencia/Oficina-CAM-131-Estrutura-D4-landscape.png) · [Retrato](evidencia/Oficina-CAM-131-Estrutura-D4-portrait.png)

**Quadros inteiros reprovados.** Portátil fe9df17bdc9875d3366f924650b79fb10d4da0c5 à esquerda, protótipo egui à direita, mesmo exemplo, estado do cálculo, tamanho e escala. A primeira imagem mostra a abertura de uma janela eframe real no Windows com Vulkan, 1440 × 900 lógicos, 1800 × 1125 físicos. As três seguintes mostram a prévia calculada a 1× no Windows fora da tela com egui_kittest, no Edge WebGPU 1024 × 768 e no Edge WebGL2 768 × 1024. Os dois últimos usaram toque emulado. Os pares de tablet do lote default-frame e do lote default-ribbon coincidiram byte a byte. No portátil há foco na aba Ferramenta ao abrir. Essa aba ainda não existe no protótipo.

## O que entrou

- **EST-01** · Obter nome do projeto e modelo, unidade e identificador de pós do exemplo autenticado pela bancada. Em native/project/src/lib.rs, Identification empresta apenas os campos necessários. O adaptador de operação restringe o domínio ao Mach3 em mm. O texto permanece limitado a pt-BR. O estado do comando alimenta os estados inicial, edição, cálculo e encerramento da interface, sem trocar dados entre páginas.
- **EST-02** · Em native/ui/src/workspace.rs, reproduzir fundos, linhas, marca vetorial do portátil, títulos e legendas de grupo sem ações. Dados medidos nos três formatos e em três estados. O título da cena expande 820 → 1180 no clássico. No tablet, a faixa superior de 44 + 56 e o inspetor de 316 substituem essas regiões conforme o CSS original. Não se inferem outros tamanhos, pontos de quebra ou escalas. Origens em src/app/brand.js, src/ui/workspace.js, workspace.css, tablet.css e src/index.html. Sem colocar fotos ou capturas na interface. Sem controles decorativos que pareçam executar funções.
- **EST-03** · Fonte Segoe UI Semibold da instalação Windows carregada no host de ensaio junto com as faces anteriores. Sem redistribuição das fontes. Recurso de contingência usa Segoe UI regular nos contextos de bancada que não enviam a face. O aspecto em outro sistema continua sem aceite.
- **EST-04** · Preservar seleção e trajetória quando a operação é incluída. Comparar separadamente a cena durante preparação e depois de estabilizar. Aguardar somente dois quadros é insuficiente. O critério inclui estado, percurso e estabilidade visual. Não introduzir temporizadores artificiais no produto.

## Ensaios e decisões

| Referência e comparador | Resultado verificável |
|---|---|
| frame-reference.cjs contra default-face.cjs | 9 pares de PNG e JSON medidos no portátil. 7 PNG idênticos. Duas diferenças no estado de inclusão dos tablets, inteiramente dentro da cena |
| path-visibility.cjs | Nos 6 casos Ø4 e Ø6,5, showPath ativo, OP1 selecionada com 146 pontos. No 2º quadro após Adicionar, preparação pending e renderizador ainda ausente. Aos 250–253 ms e em 1500 ms, demand/webgl com RGBA idêntico na cena. Valores medidos neste Edge, sem garantia temporal em outro aparelho |
| settled-check.cjs | 5 das 6 capturas antigas de inclusão correspondem ao transitório. Só clássico Ø4 coincide com o estado estável. Os 15 confrontos do lote de estrutura contra o estado estabilizado continuam divergentes. Manter ambos os estados e a prova do Worker. Não mudar a expectativa para admitir a candidata |
| frame-check.cjs | 174 amostras de estrutura por alvo. Primeiro lote com 477 de 522 exatas. Faltavam 5 divisórias do clássico, repetidas nos 3 estados e 3 alvos. Após incorporar as linhas e legendas de grupo, 522 de 522 exatas, 593826 pixels de amostra. As 18 leituras de texto da barra web coincidem. 438 das 441 caixas de texto divergem. As três restantes são recortes de 1 px que não comprovam igualdade de texto |
| Comparação sem máscaras com os 9 quadros de frame-reference | 0 de 27 iguais. As diferenças sobre 25819776 pixels passaram de 17014933 antes da estrutura para 10188469 no lote inicial e 10190080 após as legendas. A pequena piora na comparação com as letras exige calibração. Este conjunto não usa os mesmos dois momentos de captura da outra referência default-face |
| command.cjs --scene --status --save --frame --measure | Controle específico de regressão do Ø6,5 no lote default-frame. Seis execuções Edge com edição, Tab, cálculo, inclusão, cancelamento e confirmação, recuperação do download de 114182 bytes em nova aba. Nos tablets inclui fechar e reabrir Projeto. Adaptador IndexedDB da web atual |
| Janela Windows, windows-diff.cjs --workspace --measure | Cliente real 1800 × 1125, 748750 pixels diferentes em 2025000, anteriormente 1509009. Na vista 471463 diferenças persistem em 875350 pixels. Captura automática do próprio quadro de abertura. Sem clique ou edição na janela do processo |

Não confundir pixels de fundo com equivalência de controles. Faltam comandos da faixa, abas, árvore, outros campos, ajuda, foco, idioma, mensagens e acessibilidade. O aviso inicial do projeto é parcial e depende de inspector-save. A janela de abertura usa inspector-time. Sem prova em Tauri ou equipamento físico móvel. A bancada não aceita projetos gerais e não produz saídas para máquinas.

## Reprodução dirigida e integridade

1. Ver [Ø4](DIAMETRO-INICIAL-RUST.md), [janela](JANELA-RUST.md), [engenharia](ENGENHARIA.md) e [recusa do primeiro Salvar](RECUSA-SALVAR-RUST.md). Manter os diretórios arquivados. Reproduzir em área nova com as entradas congeladas. Referências e comparadores em tests/parity, resultados em artifacts/131.
2. Em uma nova área gerar frame-reference e path-visibility a partir da main congelada. SHA-256 dos respectivos report.json arquivados, b14572cb41456defcd87415419516df1415706388ceb584e4a3ccdf59cfee4f0 e 6146ef796ca5456c9acc594be591af4626873be7a2e54c355aa86416d881babe. Relatórios incluem tempos por execução. Não substituir hashes por valores da candidata.
3. Compilar command_web com inspector-save em default-ribbon. Executar `node tests/parity/command.cjs --scene --status --default-face --frame --ribbon --measure`. Seis casos. Repetir o teste Windows de Ø4 com OFICINA_RIBBON=1, OFICINA_DEFAULT_FACE=1, OFICINA_GUIDES=1 e OFICINA_OVERLAYS=1. Os quatro testes dirigidos passaram.
4. Rodar `node tests/parity/default-diff.cjs --ribbon --frame --measure` e `node tests/parity/frame-check.cjs --ribbon --measure`. Para reproduzir o recorte temporal de 78f3acb, usar os lotes preservados default-frame e save-frame com `node tests/parity/settled-check.cjs --measure`. A comparação integral exige igualdade total. Sem --measure os comparadores reprovam a candidata.
5. Compilar o exemplo command_windows com inspector-time. Abrir `command_windows.exe classic --workspace` em sessão isolada e comparar com `node tests/parity/windows-diff.cjs --workspace --measure`. Não há acesso ao perfil do aplicativo. O retorno é retirar o incremento da branch experimental. Nenhum canal ativo depende desta bancada.

| Registro | SHA-256 |
|---|---|
| default-frame/frame-check.json | a7c12ba9a10883592ee1f78350ed95ee7d4e75d0b0418b9f28f093dafdf3aee3 |
| default-frame/settled.json | 41cf12f9d4bb2655963d1b636520045e07da61510434e058718b2af4cbbacd3d |
| default-ribbon/report.json | 68d7e258a92a366616a6d7f2704c14d5f62aa25a70943de4935eb5e0906938e9 |
| default-ribbon/visual.json | 8f1590cdcc9f9cdd6036bef3d504a8c3f9d11d2a4aa0488ef7fb023e3bf789fc |
| default-ribbon/frame-check.json | fe1c0a30907508fae135c9903a5cbf084b59ce3e03d29aa072ccda28d2d3122d |
| windows-workspace/classic/comparison.json | 435d4fcc5fdbab196638bf431eaaf323121a8628194e64a5b09384ea3f6aee24 |
| command_windows.exe | 4d10f74a69b927363abddd8b798b6d83af1c42502c0beba93f1b41505c75b00f |
