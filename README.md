# Oficina CAM

CAM no navegador para fresadoras CNC de **3 eixos XYZ**, com importação de STL, programação de operações, simulação de remoção de material e exportação de G-code para **Mach3**.

**Versão 0.37 · protótipo em desenvolvimento**

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Código-fonte](https://github.com/gitalexcampos/oficina-cam) · [Manual detalhado](README.txt)

O aplicativo processa os modelos no próprio navegador. Não precisa de servidor de cálculo nem de envio do STL para um serviço externo. Também pode ser usado como um único arquivo HTML portátil.

## Recursos

- Importação de STL binário e ASCII, orientação da peça e configuração do bloco com margens independentes em X, Y, topo e base.
- Ponto zero G54 selecionável nos cantos, meios das bordas ou centro do bloco, com ajuste da direção dos eixos.
- Faceamento, Desbaste em camadas, Desbaste Adaptativo 3D, Contornos 2D e Paralelo 3D.
- Resolução fixa ou refinamento por tolerância, conforme a operação.
- Limites superior e inferior em Z; restrição da região XY pela silhueta, faces ou abertura de uma ou mais cavidades.
- Fresas de topo reto, topo esférico e cônicas com ponta esférica; biblioteca de ferramentas com importação e exportação em JSON.
- Sequência de operações na árvore lateral, simulação acumulada e exportação de um programa `.tap` com pausas para troca manual de ferramenta.
- Simulação com níveis de qualidade, inspeção do acabamento e cores de percurso: vermelho para entradas, verde para cortes e amarelo para deslocamentos externos e rápidos.

O **Desbaste Adaptativo 3D** atual trabalha com contornos em camadas, entrada helicoidal em cavidades quando possível e passes intermediários de baixo para cima. O nome identifica essa estratégia do aplicativo: ela não implementa controle industrial de engajamento constante da fresa. O contato com o material pode aumentar em cantos e ligações.

## Usar o aplicativo

1. Abra a [versão publicada](https://gitalexcampos.github.io/oficina-cam/) em Chrome ou Edge.
2. Importe um STL em **milímetros** e ajuste a orientação da peça.
3. Configure bloco, zero G54 e ferramenta.
4. Escolha a operação, a área e as alturas de usinagem. Calcule o percurso.
5. Adicione as operações à sequência e use **Simular todas** para inspecionar o resultado acumulado.
6. Exporte o programa Mach3 `.tap`.

O STL não informa sua unidade: o aplicativo interpreta as medidas em milímetros. As três ferramentas iniciais são uma fresa reta de 4 mm com 15 mm de corte útil, uma esférica de 4 mm com 12 mm de corte útil e uma cônica de ponta R0,5 mm, 20 mm de corte útil e ângulo de 4,18° por lado. Confira os dados da ferramenta física antes de programar.

### Dados e biblioteca de ferramentas

A biblioteca fica salva no armazenamento local do navegador, por perfil e endereço do aplicativo. Use **Exportar biblioteca** para guardar um backup JSON e **Importar biblioteca** para transferi-la entre computadores ou endereços. Limpar os dados do navegador pode apagar os cadastros; no HTML portátil, o comportamento do armazenamento também depende do navegador e do caminho do arquivo.

O modelo e a sequência de operações ficam apenas na aba atual. Recarregar ou fechar a página perde esse trabalho. A biblioteca não salva o projeto, e o arquivo `.tap` não permite reabrir a programação CAM.

## Executar localmente

Tenha Git e Node.js instalados. O projeto usa módulos ES e APIs nativas do Node.js; não há dependências npm para instalar.

```sh
git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm start
```

Abra [http://127.0.0.1:4173](http://127.0.0.1:4173). O comando equivalente é `node serve.mjs`. O servidor local serve os arquivos de `dist/`; recarregue o navegador depois de editá-los. Encerre com `Ctrl+C`.

Apesar do nome, **`dist/` contém o código-fonte modular editável**. A versão de desenvolvimento deve ser aberta pelo servidor local, para carregar os módulos e o Worker corretamente.

## Gerar a versão portátil e o site

Para gerar a página pronta para publicação:

```sh
npm run build
```

O resultado fica em `site/index.html`, acompanhado de `site/.nojekyll`. O HTML reúne a interface, os estilos, os módulos e o código do Worker; pode ser aberto diretamente no navegador. A pasta `site/` é uma saída gerada e não deve ser usada para editar o aplicativo.

Para gerar o arquivo portátil com seu nome original em outra pasta:

```sh
node portable.mjs portable-output
```

Isso cria `portable-output/Oficina-CAM.html`. A versão portátil não exige Node.js para ser usada.

## Verificar alterações

Execute a suíte de testes antes de gerar uma publicação:

```sh
npm test
npm run build
node verify-multi-cavity-portable.mjs site/index.html
```

A suíte cobre geometria, ferramentas, limites de usinagem, origem G54, estratégias, simulação, sequência e exportação. O último comando verifica também a integração da seleção de múltiplas cavidades no HTML gerado. Outros arquivos `verify-*.mjs` oferecem verificações específicas da versão portátil; consulte os argumentos de cada script antes de executá-lo.

Alguns testes opcionais aceitam STL externo. O teste `coletor-adaptive.test.mjs`, por exemplo, exige o modelo de referência específico e recebe seu caminho como argumento. Esse STL pessoal não é distribuído e o teste não faz parte de `npm test`.

Além dos testes automatizados, abra o aplicativo, calcule uma operação representativa, confira a seleção, simule o resultado e inspecione o G-code quando alterar a geração de percursos ou a exportação.

## Organização do código

| Arquivo ou grupo | Responsabilidade |
| --- | --- |
| `dist/index.html`, `app.js`, `workspace.js`, `style.css`, `workspace.css` | Interface, painéis e integração das ações do usuário. |
| `dist/engine.js`, `worker.js` | Leitura do STL, coordenação do cálculo e processamento em Worker. |
| `dist/stock.js`, `cutter.js`, `area.js`, `cavity.js`, `selection-geometry.js` | Bloco, perfil da ferramenta, regiões e seleção geométrica. |
| `dist/adaptive-*.js`, `contours-2d.js`, `surface-resolution.js`, `face-resolution.js` | Estratégias por contornos e refinamento por tolerância. |
| `dist/simulation.js`, `stock-renderer.js`, `path-display.js`, `view-cube.js` | Remoção simulada, visualização do material, percursos e orientação da vista. |
| `dist/program.js` | Sequência de operações e programa combinado para Mach3. |
| `dist/tool-library.js` | Cadastro, persistência e intercâmbio da biblioteca de ferramentas. |
| `serve.mjs`, `portable.mjs`, `build-pages.mjs` | Servidor de desenvolvimento e geração do HTML portátil/site. |
| `*.test.mjs`, `tests.mjs`, `verify-*.mjs` | Testes do código modular e verificações do arquivo portátil. |
| `README.txt` | Manual de parâmetros, comportamento e limitações por operação. |

## Branches e publicação

- **`main`**: código-fonte, testes, scripts e documentação. Faça as alterações nesta branch.
- **`gh-pages`**: arquivos gerados que o GitHub Pages publica, incluindo `index.html` e `.nojekyll` na raiz.

A publicação é manual. Um commit em `main` **não atualiza automaticamente** o site. Para publicar uma nova versão, execute os testes e o build, confira o HTML gerado e copie o conteúdo de `site/` para a raiz de `gh-pages`, em um checkout separado dessa branch. Depois faça commit e push de `gh-pages`.

Não copie o código modular por cima da página publicada nem edite o HTML gerado para corrigir o aplicativo: altere a fonte em `main` e gere uma nova versão. Mantenha arquivos STL pessoais, vídeos de teste e outros dados privados fora do repositório.

## Limitações atuais

Este é um protótipo de CAM geométrico, ainda sem qualificação em máquina real. A simulação aproxima a remoção de material; ela não certifica o acabamento físico nem detecta colisões com haste, porta-ferramenta, fixações ou limites de curso da máquina. O cálculo XYZ usa o envelope superior do modelo e não resolve reentrâncias inacessíveis por cima.

Os percursos exportados usam segmentos lineares e modo de parada exata `G61`. O tempo exibido supõe avanços constantes e não inclui aceleração, desaceleração, pausas ou tempo do spindle. Nas trocas manuais, confira o novo zero da ponta: o programa cancela a compensação de comprimento com `G49`.

O faceamento remove material até o plano escolhido, inclusive saliências do STL acima desse plano. O acabamento pressupõe desbaste adequado. Confira montagem, alturas, ferramentas e G-code; valide em um simulador independente e faça teste no ar antes de usinar.

Há limites de entrada e de complexidade geométrica. O Desbaste Adaptativo 3D não tem teto fixo de alturas ou pontos, mas ainda depende da memória e do processamento disponíveis. Consulte o [manual detalhado](README.txt) para os limites e pressupostos de cada operação.

## Contribuir e manter

Relate problemas com a operação, os parâmetros, a versão do navegador e os passos para reproduzir. Compartilhe apenas modelos que você possa disponibilizar publicamente. Para uma correção, altere os módulos em `dist/`, acrescente uma regressão quando houver mudança de comportamento e execute as verificações correspondentes. Atualize este README ou o manual quando mudar parâmetros, comandos ou limitações.
