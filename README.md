# Oficina CAM — publicação

**Versão 0.72 · protótipo em desenvolvimento**

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Funcionalidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.72

A janela inicial inclui **Abrir projeto existente**. Escolha um `.ofcam` para restaurar o STL incorporado, a montagem, as operações e os parâmetros de ferramentas. A janela fecha somente após a abertura concluída; cancelar ou selecionar um arquivo inválido mantém as opções disponíveis e mostra a mensagem ali.

O projeto guarda a programação, mas não os percursos calculados nem a remoção simulada. Por isso, as operações reabrem pendentes: use **Recalcular operações** antes de simular ou exportar. O recálculo não começa automaticamente.

## Uso

Use **Salvar projeto** para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. O comando **Abrir projeto** da barra superior também restaura o trabalho sem procurar o STL original. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

Novas montagens usam **Referência XY** nos limites do bloco. Os comandos de escolha do zero mostram pontos no **topo e na base**; clicar também muda a referência Z. Novas operações de **Paralelo 3D** e **Contornos 2D** começam com sobremetal de **0 mm**; os desbastes, com **0,4 mm**. O Faceamento continua passando no topo do bloco. Projetos existentes conservam os valores programados.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. A simulação oferece aparências Padrão, Madeira, Grafite e Alumínio, além de progresso móvel com reprodução e reinício. As bibliotecas de ferramentas e presets podem ser exportadas e importadas em JSON. Presets guardam parâmetros por fresa, material e operação, incluindo avanço por dente e Vc.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais e cópias de recuperação ficam neste navegador e endereço.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
