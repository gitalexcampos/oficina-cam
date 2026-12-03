# Oficina CAM — publicação

**Versão 0.71 · protótipo em desenvolvimento**

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Funcionalidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.71

A **Referência XY** de uma montagem nova usa os **limites do bloco**. Na vista 3D, os comandos de escolha do zero mostram pontos no **topo e na base do bloco**; clicar em um deles também muda a referência Z para o plano escolhido. Projetos existentes mantêm sua montagem salva.

Novas operações de **Paralelo 3D** e **Contorno 2D** começam com **sobremetal de 0 mm**; Desbaste Adaptativo 3D e Desbaste em camadas começam com **0,4 mm**. O Faceamento continua passando exatamente no topo do bloco. Operações existentes conservam seus valores.

A aba **Passadas** tem mais espaço entre a tolerância e os campos abaixo. O README principal foi reorganizado com apresentação, acesso, capturas, funcionalidades e instalação.

## Uso

Use **Salvar projeto** para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. **Abrir projeto** restaura o trabalho sem procurar o STL original; recalcule os percursos após abrir. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. A simulação oferece aparências Padrão, Madeira, Grafite e Alumínio, além de progresso móvel com reprodução e reinício. A biblioteca de ferramentas mantém presets por material e operação, com avanço por dente e velocidade de corte sincronizados aos avanços e à rotação.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais ficam no navegador; exporte os backups JSON para transferi-las.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
