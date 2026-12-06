# Oficina CAM

O **Oficina CAM** é um aplicativo CAM para fresadoras CNC de **3 eixos XYZ**. Ele transforma modelos STL em percursos de usinagem, permite simular a remoção de material e exporta programas G-code para **Mach3**. A interface reúne os comandos na barra superior, as operações em uma árvore lateral e a peça em uma vista 3D.

**Versão web 0.83 · protótipo em desenvolvimento.** O cálculo acontece no próprio computador, sem enviar seu STL para um servidor. Há uma versão para navegador, um HTML portátil e instaladores desktop para Windows, macOS e Linux. A Release desktop publicada é a **0.79.0**; as mudanças 0.80 a 0.83 descritas aqui são da versão web.

A primeira edição desktop usa **Tauri** e compartilha o mesmo motor CAM da versão web. Ela acrescenta abertura e salvamento nativos, biblioteca local de fresas/presets, recuperação de projetos e documentação incluída no pacote. Os projetos `.ofcam` continuam portáteis e incluem o STL.

Desde a versão 0.80, **Acabamento Plano** e **Contorno 2D** permitem escolher o lado da silhueta inteira: **Interna**, dentro do limite, ou **Externa**, fora dele. Na versão web **0.81**, o Acabamento Plano cobre toda a área acessível em Z fixo, usa por padrão a altura da operação anterior e liga contornos sem subir quando comprova passagem livre. O Contorno 2D entra sempre em rampa e permite profundidades múltiplas, ampliação do canal e guias de fixação.

Na versão web **0.82**, o **Desbaste Adaptativo 3D** acrescenta microelevação de **0,3 mm** nas ligações rápidas comprovadamente livres e ajuste local de avanço nos cantos. Trechos livres consecutivos na mesma altura compartilham uma subida e um retorno. Pequenos arredondamentos são usados quando a geometria permite; o avanço nos cantos fica entre **60% e 100%** do valor programado.

Na versão web **0.83**, o **Paralelo 3D** aceita um ângulo livre para os passes em relação ao X de G54: **0°** segue X, **90°** segue Y e **45°** cria diagonais. Quando há espaço e a passagem da fresa inteira é certificada, conecta faixas por viradas suaves, mantendo a passagem completa. Curvas em XY com Z constante usam arcos; sem espaço, mantém a ligação de corte ou a retração necessária. Projetos antigos preservam a direção X/Y e cada operação guarda seu ângulo.

O botão **Documentação** abre um manual ilustrado em formato de wiki: **22 capítulos**, **12 diagramas**, capturas de tela, busca por assunto e uma referência de **mais de 180 campos e comandos**. O conteúdo explica o comportamento implementado de cada operação, com exemplos e solução de problemas.

## Acesse o aplicativo

**[Abrir o Oficina CAM no navegador](https://gitalexcampos.github.io/oficina-cam/)**

**[Baixar os instaladores desktop nas Releases](https://github.com/gitalexcampos/oficina-cam/releases)** — Windows x64, macOS Apple Silicon/Intel e Linux x64. Consulte as instruções de instalação abaixo.

**[Ler a documentação completa e ilustrada](https://gitalexcampos.github.io/oficina-cam/manual.html)** — acesse também pelo botão **Documentação** no cabeçalho do aplicativo. Cada capítulo e seção tem um endereço direto para compartilhar. A busca aceita palavras com ou sem acentos, e **Imprimir / PDF** permite imprimir o manual completo ou salvar pelo navegador.

Endereço: [gitalexcampos.github.io/oficina-cam](https://gitalexcampos.github.io/oficina-cam/). Use Chrome ou Edge. A janela inicial permite começar sem salvar, criar e salvar um projeto, **abrir um projeto existente** ou recuperar a cópia local de um trabalho anterior.

## Capturas de tela

**Programação e visualização dos percursos**

![Área de trabalho do Oficina CAM com modelo de exemplo e árvore de operações](screenshot-oficina-cam-workspace.jpg)

**Simulação da remoção de material**

![Simulação de remoção de material no Oficina CAM com modelo de exemplo](screenshot-oficina-cam-simulation.jpg)

## Funcionalidades

### Modelo, bloco e origem

- Importe STL binário ou ASCII em milímetros e ajuste a orientação da peça nos eixos X, Y e Z.
- Configure margens independentes em X, Y, topo e base, inicialmente em zero. As dimensões do STL orientado e do bloco ficam no canto superior esquerdo da vista 3D.
- Defina o zero G54 nos cantos, meios das bordas ou centro do **topo ou da base do bloco**, clicando diretamente na vista. O clique atualiza a referência Z para o plano escolhido. A referência XY inicial usa os limites do bloco; também é possível usar os limites do modelo ou coordenadas personalizadas.
- Ajuste os sentidos dos eixos e altere a montagem mesmo depois de criar operações. Os percursos afetados ficam destacados para recálculo, mantendo seus parâmetros.
- Atualize o STL pelo painel do modelo ou pelo menu de contexto. Se o arquivo mudou, o aplicativo tenta reconhecer as seleções existentes e marca os percursos para recalcular; regiões não reconhecidas exigem revisão. Se não mudou, conserva os cálculos. O vínculo ao arquivo depende das permissões e dos recursos do navegador.

### Estratégias de usinagem

| Operação | Aplicação |
| --- | --- |
| **Faceamento** | Passagem no topo do bloco, margens externas X/Y e, opcionalmente, passagens extras com descida por camada para remover espessura. |
| **Desbaste em camadas** | Remoção por passadas e níveis sucessivos em Z. |
| **Desbaste Adaptativo 3D** | Contornos por camadas, entrada em hélice em cavidades quando possível e passes intermediários de baixo para cima junto às paredes. |
| **Acabamento Plano** | Cobertura da área acessível em XY, com altura da operação anterior por padrão e ligações livres entre contornos. Fresa de topo reto, dentro ou fora da silhueta. |
| **Contorno 2D** | Canal no lado interno ou externo da silhueta inteira, entrada sempre em rampa, uma ou várias profundidades, ampliação lateral e guias. |
| **Paralelo 3D** | Acabamento por linhas no ângulo escolhido em G54, acompanhando a superfície do STL e com viradas suaves onde a geometria permite. |

O **Desbaste Adaptativo 3D**, anteriormente chamado Contorno 3D, usa contornos em camadas. Nas ligações certificadas como livres pelo material removido nesta própria operação, sobe 0,3 mm em G0, desloca em XY em G0 e retorna à altura de corte em G1 com o avanço de **Mergulho**. A verificação considera a fresa inteira; não supõe que operações anteriores tenham aberto a passagem. Quando não há comprovação, mantém os movimentos de corte ou a retração necessária.

Nos cantos, a redução local de avanço usa a mudança de direção do percurso; nas retas, volta ao avanço nominal. Pequenos arredondamentos respeitam a tolerância e a proteção geométrica da peça. Esses ajustes **não implementam controle industrial de engajamento constante**: o contato com o material ainda pode aumentar em cantos e ligações. A estimativa e a simulação incluem os novos movimentos e avanços; o tempo real também depende da aceleração e das configurações do Mach3.

Novas operações de **Paralelo 3D**, **Acabamento Plano** e **Contorno 2D** começam com **sobremetal de 0 mm**; Desbaste em camadas e Desbaste Adaptativo 3D começam com **0,4 mm**. Operações salvas conservam o valor programado. O Faceamento não usa sobremetal.

No **Faceamento**, a margem externa X/Y acrescenta cobertura dos dois lados de cada eixo, além dos limites do bloco, sem alterar a montagem ou as outras operações. Vale para **Bloco inteiro**; áreas selecionadas continuam limitadas à sua geometria. As margens começam em zero. Com **Múltiplas passagens** desmarcado, a fresa passa apenas sobre o topo nominal, como antes. Quando marcado, programe quantas passagens extras deseja além dessa passagem e a **Descida máxima por camada**. Por exemplo, três extras de 0,5 mm produzem quatro níveis e removem 1,5 mm. A altura final deve respeitar o limite inferior e o alcance da ferramenta. O resumo mostra o total e a altura final; os valores ficam salvos nessa operação. A simulação representa o bloco nominal da montagem, não um tamanho real desconhecido maior que ele.

Todas as estratégias usam resolução adaptativa por tolerância. A **Tolerância do percurso** controla o refinamento geométrico; a **Malha de apoio** ajuda a localizar regiões e tratar os limites de seleção. O passo lateral continua independente. O cálculo mostra seu andamento e pode ser cancelado.

Nas operações de superfície, na aba **Geometria**, limite a usinagem pela silhueta, por **uma ou várias faces planas ou curvas**, ou pelas aberturas de **uma ou várias cavidades**. Cada operação guarda suas próprias seleções; adicionar ou descartar uma operação limpa a seleção do próximo rascunho. Na aba **Alturas**, ajuste os limites superior e inferior em Z.

No **Acabamento Plano**, use **Geometria → Usar silhueta inteira do STL** e escolha **Interna** ou **Externa**. O padrão é Interna; Externa utiliza o espaço entre a silhueta e o limite do bloco, exigindo margem para a fresa. Ajuste o **Passo lateral**: o cálculo cria os contornos necessários para cobrir toda a área acessível, sem definir uma quantidade de passadas. Ligações verificadas contra o STL e os limites podem manter a ferramenta na altura de corte. São movimentos G1 que podem remover pequeno residual, sem comprovar estoque vazio; caso a passagem geométrica não seja confirmada, o percurso conserva uma retração segura. Faces e cavidades continuam disponíveis para outras seleções. O campo de lado vale para a silhueta inteira e não altera o zero nem Z.

Em novas operações de Acabamento Plano, **Altura do acabamento → Operação anterior** usa o menor Z de corte efetivo da antecessora imediata na árvore, mesmo desmarcada. Soma o sobremetal e enquadra a altura entre os limites atuais. A antecessora precisa estar calculada; sem uma operação anterior, o aplicativo informa que usará a face, a abertura selecionada ou o topo do STL. As referências de superfície e Linha inferior continuam disponíveis. Isso escolhe um plano: não calcula o material residual nem garante que toda a área já foi desbastada. A geometria do STL e os limites continuam protegidos.

O **Contorno 2D** usa o contorno inteiro visto de cima. **Externa**, o padrão, abre o canal fora desse limite; **Interna** abre o canal dentro dele. Interna não significa usinar somente os furos. Em **Passadas**, escolha passagem única ou múltiplas descidas, ângulo da rampa, largura adicional do canal e passo lateral. A largura adicional cresce para o lado escolhido. Em **Geometria**, configure guias retangulares ou triangulares por distância, quantidade ou cliques. Elas atravessam o canal no lado escolhido e são preservadas também nas rampas e nos passes laterais. Confira na simulação o lado cortado e o material que liga os dois lados de cada guia.

As faces selecionadas delimitam a união de suas projeções XY. O STL contém triângulos, sem os nomes originais das faces CAD; o ângulo de seleção controla como superfícies conectadas são agrupadas. A seleção não cria acesso a reentrâncias ou superfícies inferiores inacessíveis por cima.

### Ferramentas e presets

Cadastre fresas de **topo reto**, **topo esférico** e **cônicas com ponta esférica**, incluindo diâmetro, número de cortes, corte útil, comprimento livre, avanços e rotação. A biblioteca inicial contém T1 reta Ø4, T2 esférica Ø4 e T3 cônica R0,5. Novas operações recebem a T1; o Paralelo 3D recebe a T2. Reabrir uma operação conserva a ferramenta e os parâmetros gravados no projeto, mesmo sem o cadastro naquele computador.

**Avanço por dente** e **Velocidade de corte Vc** ficam sincronizados com os demais campos, tanto nas ferramentas quanto nos presets:

- Alterar avanço por dente recalcula o avanço em mm/min; alterar o avanço recalcula o valor por dente.
- Alterar RPM ou número de cortes mantém o avanço por dente e recalcula o avanço.
- Alterar Vc recalcula RPM e avanço. Alterar o diâmetro atualiza Vc, mantendo RPM e avanço. A referência usa o diâmetro informado, inclusive o da ponta na cônica; o diâmetro efetivo de contato pode variar durante o corte.

A biblioteca de presets organiza valores por **fresa, material e operação**. Os materiais iniciais são alumínio, MDF/Pinus/madeira macia, compensado/madeira média, madeira dura e grafite. É possível editar os materiais ou criar outros, com passo lateral, descida máxima, avanço, avanço por dente, mergulho, RPM e Vc. O primeiro perfil de um novo material é replicado para as outras operações, que depois podem ser ajustadas separadamente.

Em **Passadas → Presets para esta operação**, **Aplicar nesta operação** usa o perfil correspondente e substitui os parâmetros da operação atual. Salvar um preset não o aplica automaticamente às operações. Os percentuais iniciais de 150% de descida e 25% de passo lateral são padrões configuráveis da biblioteca; não representam condições universais para toda ferramenta ou material. As referências e seus limites estão no [manual detalhado](README.txt).

As bibliotecas ficam no armazenamento local do navegador. Exporte e importe seus arquivos JSON para fazer backup ou transferi-las entre computadores.

### Operações, cálculo e programa Mach3

Crie uma sequência na árvore lateral, edite os parâmetros de cada operação e marque quais percursos deseja visualizar, simular ou exportar. O tipo de uma operação salva permanece fixo; uma nova estratégia é criada pelos ícones superiores. Ao sair de uma edição pendente, o aplicativo permite adicionar/atualizar, descartar ou continuar editando.

O botão **Recalcular operações** aparece quando há percursos pendentes e abre um painel com progresso. O menu de contexto também permite atualizar apenas uma operação. O **Calcular** da barra superior trabalha com as operações já adicionadas à árvore.

Exporte as operações marcadas em um único arquivo **`.tap`**, na ordem da árvore, com pausas para troca manual de ferramenta. O pós-processador usa milímetros, avanços em **mm/min**, G64 contínuo e comandos modais. Quando a geometria pode ser verificada, usa **G2/G3** em trechos circulares; as demais partes permanecem lineares. A ordenação por proximidade e as retrações locais reduzem deslocamentos quando a passagem livre pode ser comprovada. Início, fim e troca de operação mantêm o Z seguro.

A estimativa em **horas, minutos e segundos** aparece em cada operação e no canto inferior direito. Ela considera os movimentos e avanços programados, sem acelerações, pausas ou duração das trocas de ferramenta; o tempo na máquina pode ser diferente.

### Simulação e navegação 3D

Simule a remoção acumulada pelas operações selecionadas e escolha níveis de qualidade para inspecionar o resultado. A aparência do bloco pode ser **padrão, madeira, grafite ou alumínio**. O painel de progresso pode ser arrastado pela vista 3D e contém os controles de reprodução, pausa e reinício. O seletor de velocidade **1×, 10×, 50× ou 200×** fica ao lado de **Reiniciar**, no mesmo painel.

Os percursos começam ocultos na simulação; **Mostrar percursos** permite exibi-los. Ao fechar, a vista restaura o bloco e o STL originais e mostra novamente os percursos das operações marcadas. As cores distinguem **vermelho para entradas em hélice/rampa**, **verde para cortes** e **amarelo para deslocamentos**.

Use o botão esquerdo do mouse para girar, o direito para pan e a roda para zoom. O cubo de orientação oferece vistas principais. O aplicativo também integra **SpaceMouse** pelo SDK oficial **3DconnexionJS** e pelo serviço local do driver **3DxWare**; a conexão é iniciada pelo botão SpaceMouse. Ela depende do driver e das permissões do navegador e ainda não foi validada com um dispositivo físico. Os termos do SDK estão em [3dconnexion-LICENSE.txt](dist/3dconnexion-LICENSE.txt).

Ao manter o cursor sobre campos e comandos, aparecem explicações e, quando aplicável, pequenas ilustrações.

### Projetos portáteis e recuperação

O arquivo **`.ofcam` incorpora o STL**, a orientação, o bloco, a origem, as operações, as seleções e os parâmetros das fresas. Leve esse arquivo para outro computador e abra por **Abrir projeto existente** na janela inicial ou **Abrir projeto** na barra superior, sem precisar procurar o STL original. Cancelar a escolha ou selecionar um arquivo inválido mantém a janela inicial aberta, com a mensagem do resultado. O painel do modelo também permite exportar a malha incorporada como STL binário.

O projeto guarda os dados editáveis da usinagem, **mas não os percursos calculados nem a remoção simulada**. Por isso, as operações reabrem como pendentes: use **Recalcular operações** para gerar os caminhos com os parâmetros salvos. O recálculo não começa automaticamente. Esse é o formato atual do aplicativo; a programação e o STL permanecem no arquivo.

Depois da primeira gravação, o aplicativo agenda salvamentos das alterações. Quando o navegador permite escrita persistente, atualiza o arquivo autorizado; caso contrário, mantém uma cópia local de recuperação. Use **Salvar projeto** para conferir o estado e gravar um arquivo antes de transferir o trabalho. A recuperação pertence ao mesmo navegador, perfil e endereço; limpar seus dados pode apagá-la.

## Limites do projeto

O Oficina CAM é um protótipo de CAM geométrico. A simulação aproxima a remoção de material e não certifica o acabamento físico nem detecta colisões com haste, porta-ferramenta, fixações ou limites de curso. O cálculo XYZ trabalha com o envelope superior do STL; acabamento pressupõe desbaste adequado. Confira montagem, alturas e G-code e valide o programa antes de usinar.

A tolerância do CAM não configura a suavização G64 do controlador. O tempo e os movimentos reais dependem também das configurações da máquina. Consulte o [manual detalhado](README.txt) para os pressupostos, referências e limites de cada recurso.

## Código-fonte e contribuições

O código modular editável está em **`dist/`**. Os módulos da interface, geometria, estratégias, simulação, projetos e bibliotecas são separados; os testes ficam na raiz. `serve.mjs`, `portable.mjs` e `build-pages.mjs` cuidam da execução local e da geração do HTML.

- **`main`** contém fonte, testes, scripts, documentação e imagens. Os textos do manual ficam em `manual-workflow.mjs`, `manual-operations.mjs` e `manual-tools.mjs`; os diagramas SVG editáveis ficam em `manual-diagrams.mjs`, e a apresentação em `manual-ui.mjs`.
- **`gh-pages`** contém o aplicativo e o manual gerados, publicados pelo GitHub Pages.

A publicação do **site** é manual: alterações em `main` não atualizam automaticamente o GitHub Pages. Depois de testar e gerar a versão, publique o conteúdo de `site/` na raiz de `gh-pages`. Edite sempre os módulos de origem e gere novamente o HTML. Os **instaladores desktop** têm uma automação separada em `.github/workflows/release.yml`.

Para relatar um problema, informe operação, parâmetros, navegador e passos para reproduzir. Em contribuições, execute os testes e atualize a documentação quando mudar o comportamento. Compartilhe somente modelos e projetos que possam ser disponibilizados publicamente.

## Instalação e execução local

### Instalar no Windows, macOS ou Linux

Baixe o instalador correspondente na [página de Releases](https://github.com/gitalexcampos/oficina-cam/releases):

| Sistema | Arquivo |
| --- | --- |
| Windows 64 bits | `windows-x64.exe` (NSIS) ou `windows-x64.msi` |
| macOS Apple Silicon, M1 ou posterior | `macos-arm64.dmg` |
| macOS Intel | `macos-x64.dmg` |
| Linux 64 bits | `linux-x64.AppImage` ou `linux-x64.deb` |

O nome completo inclui `Oficina-CAM` e a versão. No Windows, execute um dos instaladores; o WebView2 pode precisar ser instalado na primeira instalação. No macOS, abra o DMG e copie o aplicativo para Aplicativos. No Linux, instale o DEB pelo gerenciador de pacotes ou habilite a execução do AppImage. O Linux usa WebKitGTK 4.1; o pacote DEB declara suas dependências.

O aplicativo instalado calcula percursos e abre o manual local sem internet. A instalação inicial de dependências e os links externos podem exigir conexão. Os dados locais ficam na pasta de dados do aplicativo, separada dos arquivos instalados. Para transferir o trabalho do navegador, salve o projeto `.ofcam` e exporte as bibliotecas de ferramentas e presets; importe esses arquivos no desktop. A instalação não lê automaticamente os dados privados do navegador.

Esta primeira edição usa assinatura **ad-hoc** no macOS, sem notarização Apple, e não possui certificado comercial de assinatura no Windows. A compilação automática não substitui a validação com o equipamento: especialmente o SpaceMouse depende do driver e da integração disponível no sistema. Os arquivos `SHA256SUMS.txt` da Release permitem conferir a integridade dos instaladores baixados.

### Compilar a edição desktop

Instale Node.js 24, Rust estável e os [pré-requisitos oficiais do Tauri para seu sistema](https://v2.tauri.app/start/prerequisites/). Depois:

```sh
npm ci
npm run desktop:dev
```

Para gerar instaladores localmente:

```sh
npm run desktop:build
```

`build-desktop.mjs` copia somente os recursos públicos de `dist/` e o manual gerado para `desktop-dist/`, substituindo o ponto de entrada pelo bootstrap desktop. O motor CAM permanece em JavaScript. `src-tauri/` contém a janela e a integração nativa; `desktop-dist/` e `src-tauri/target/` são saídas geradas e não devem ser editadas ou versionadas.

### Criar uma Release automática

Mantenha a mesma versão em `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml`. Publique também `package-lock.json` e `src-tauri/Cargo.lock`. Se o primeiro build ainda não tiver `Cargo.lock`, o job de verificação gera uma única cópia e a distribui aos quatro builds, que usam dependências travadas; baixe o artefato `rust-lockfile` para versioná-lo nas próximas alterações. Em **Actions → Release desktop → Run workflow**, informe a tag, por exemplo `v0.79.0`. A opção de rascunho começa ativada para permitir conferir os instaladores antes de tornar a Release pública. Outra opção é enviar uma tag `v*`, que publica após todos os testes e builds passarem.

A automação executa os testes do CAM, prepara os recursos locais e compila Windows x64, Linux x64 e as duas arquiteturas do macOS em máquinas correspondentes do GitHub. Os instaladores ficam primeiro como artefatos da execução; a Release recebe todos os seis instaladores e os hashes somente quando todas as compilações terminam com sucesso. Uma versão já publicada não é sobrescrita: correções devem receber nova versão. Os instaladores desta edição não têm atualização automática interna; baixe e instale uma Release nova para atualizar.

### Usar sem instalar

Acesse a [versão online](https://gitalexcampos.github.io/oficina-cam/). Para uso offline, gere o HTML portátil conforme as instruções abaixo; depois de gerado, ele pode ser aberto diretamente em Chrome ou Edge sem Node.js ou servidor. Recursos de acesso persistente a arquivos e SpaceMouse dependem do navegador e das permissões locais.

### Executar o código-fonte

Tenha **Git e Node.js** instalados. A versão web usa módulos ES e APIs nativas; os cálculos não dependem do Tauri. A versão é testada com Node.js 24. `npm ci` instala as ferramentas de desenvolvimento da edição desktop.

```sh
git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm start
```

Abra [http://127.0.0.1:4173](http://127.0.0.1:4173). O servidor usa os módulos de `dist/`; recarregue o navegador após editá-los. Encerre com `Ctrl+C`. Abra a versão modular pelo servidor local para carregar corretamente os módulos e o Worker.

### Gerar o aplicativo portátil

```sh
npm run build
```

O build cria **`site/index.html`**, **`site/manual.html`** e **`site/.nojekyll`**. O aplicativo reúne interface, estilos, módulos e Worker em um único HTML. O manual também é independente: incorpora estilos, busca, diagramas e capturas de tela, e pode ser aberto offline. `site/` é uma saída gerada, não o local de edição do código.

Para atualizar somente o manual, execute `node build-manual.mjs`. A referência de campos é gerada a partir da ajuda contextual do aplicativo; os capítulos e exemplos são mantidos nos módulos do manual.

Para gerar o arquivo com o nome `Oficina-CAM.html` em outra pasta:

```sh
node portable.mjs portable-output
```

Abra **`portable-output/Oficina-CAM.html`** no navegador. O computador que usa esse arquivo não precisa de Node.js.

### Verificar a instalação e as alterações

```sh
npm test
npm run build
node verify-multi-cavity-portable.mjs site/index.html
```

A suíte verifica geometria, origem, estratégias, ferramentas, simulação, projetos e exportação. O último comando confere a integração de múltiplas cavidades no HTML portátil. Os testes opcionais que exigem STL pessoal não fazem parte de `npm test`. Para conhecer os parâmetros e o comportamento de cada recurso, consulte o [manual detalhado](README.txt).
