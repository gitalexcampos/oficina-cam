# Oficina CAM — publicação

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação ilustrada](https://gitalexcampos.github.io/oficina-cam/manual.html) · [Código-fonte, novidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md)

Esta branch `gh-pages` contém o aplicativo executável e o manual. O código-fonte modular, os testes e os scripts de construção ficam na branch `main`. Consulte o aplicativo e o README de `main` para a versão atual.

## Atualização web 0.82

O Desbaste Adaptativo 3D passou a elevar a ferramenta em 0,3 mm nas ligações horizontais certificadas sobre material já removido pela própria operação. Sobe em G0, desloca em XY e retorna ao corte em G1 com o avanço de Mergulho. Ligações livres consecutivas compartilham uma única subida e um retorno.

Cantos fechados recebem pequenos arredondamentos tangenciais quando a verificação geométrica permite. O avanço é reduzido localmente entre 90% e 60% e restaurado nas retas. Sem folga, a geometria original é preservada. A redução usa a mudança de direção como referência; não é um cálculo de engajamento constante nem uma garantia de tempo real.

O G-code, a visualização e a simulação incluem esses movimentos e avanços. A atualização é somente web, sem nova publicação de instaladores desktop.

## Uso

O arquivo `.ofcam` inclui STL, montagem, operações, seleções e ferramentas. Recalcule os percursos para aplicar as melhorias antes de simular ou exportar. O cálculo é local no navegador: o GitHub não recebe os modelos nem os projetos. A simulação é uma prévia geométrica e não verifica fixações, haste ou porta-ferramenta.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira os arquivos gerados e copie `site/index.html`, `site/manual.html` e `site/.nojekyll` para a raiz de `gh-pages`. O Pages publica essa branch, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O aplicativo e o manual também podem ser abertos diretamente no Chrome ou Edge.
