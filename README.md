# Oficina CAM — publicação

**Versão 0.73 · protótipo em desenvolvimento**

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Funcionalidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.73

O seletor **Velocidade** fica ao lado de **Reiniciar**, no painel flutuante da simulação. Escolha **1×, 10×, 50× ou 200×** no mesmo lugar dos controles de reprodução e progresso. O controle saiu do painel de informações à direita.

## Uso

Use **Salvar projeto** para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. O comando **Abrir projeto** da barra superior também restaura o trabalho sem procurar o STL original. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

Novas montagens usam **Referência XY** nos limites do bloco. Os comandos de escolha do zero mostram pontos no **topo e na base**; clicar também muda a referência Z. Novas operações de **Paralelo 3D** e **Contornos 2D** começam com sobremetal de **0 mm**; os desbastes, com **0,4 mm**. O Faceamento continua passando no topo do bloco. Projetos existentes conservam os valores programados.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. A simulação oferece aparências Padrão, Madeira, Grafite e Alumínio, além de progresso móvel com reprodução, reinício e velocidade. As bibliotecas de ferramentas e presets podem ser exportadas e importadas em JSON. Presets guardam parâmetros por fresa, material e operação, incluindo avanço por dente e Vc.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais e cópias de recuperação ficam neste navegador e endereço.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
