# Oficina CAM — publicação

**Versão 0.74 · protótipo em desenvolvimento**

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Funcionalidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.74

A nova operação **Contorno externo 2D** acompanha a silhueta inteira do STL por fora, com compensação do raio da fresa de topo reto. Escolha passagem única ou múltiplas passagens em profundidade. A entrada em cada camada ocorre em rampa; a largura adicional e o passo lateral permitem ampliar o canal externo. Furos internos não são incluídos neste contorno.

Na aba **Geometria**, as **Guias** podem ser retangulares ou triangulares, com largura e altura próprias. Distribua por distância, por quantidade ou por seleção manual na vista 3D. As guias são preservadas em todas as alturas e passagens laterais e acompanham cada operação no arquivo de projeto. Confira se existe material de apoio fora do corte; o aplicativo informa quando as posições não têm bloco externo suficiente. O ângulo de rampa controla a entrada, não as transições curtas das guias retangulares.

A operação participa da árvore, da simulação e da exportação conjunta. Começa com a fresa T1, sobremetal zero e presets próprios. Bibliotecas de presets anteriores são migradas preservando os ajustes existentes. A operação **Contornos 2D** anterior continua disponível.

## Uso

Use **Salvar projeto** para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. **Abrir projeto** restaura o trabalho sem procurar o STL original; os percursos devem ser recalculados antes de simular ou exportar. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. A simulação oferece aparências Padrão, Madeira, Grafite e Alumínio. O painel de progresso pode ser movido e reúne reprodução, reinício e velocidade de 1× a 200×. As bibliotecas de ferramentas e presets podem ser exportadas e importadas em JSON.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais e cópias de recuperação ficam neste navegador e endereço. A simulação é uma prévia geométrica e não verifica fixações, haste ou porta-ferramenta.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
