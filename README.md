# Oficina CAM — publicação

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação ilustrada](https://gitalexcampos.github.io/oficina-cam/manual.html) · [Código-fonte, novidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md)

Esta branch `gh-pages` contém o aplicativo executável e o manual. O código-fonte modular, os testes e os scripts de construção ficam na branch `main`. Consulte o aplicativo e o README de `main` para a versão atual.

## Atualização web 0.81

O Acabamento Plano cobre automaticamente toda a área acessível à fresa, sem o campo Passadas XY. Ligações verificadas contra o STL e os limites selecionados seguem em G1 no mesmo Z; quando a geometria exige, a retração é mantida. Essas ligações podem remover material residual e não são deslocamentos rápidos em estoque comprovadamente vazio.

A altura padrão é a menor altura de corte da operação imediatamente anterior na árvore, com o sobremetal e os limites atuais. Sem antecessora, utiliza a superfície selecionada. Alterar a operação anterior ou a ordem da árvore marca os acabamentos dependentes para recálculo.

## Uso

O arquivo `.ofcam` inclui STL, montagem, operações, seleções e ferramentas. Ao abrir um projeto, recalcule os percursos antes de simular ou exportar. O cálculo é local no navegador: o GitHub não recebe os modelos nem os projetos. A simulação é uma prévia geométrica e não verifica fixações, haste ou porta-ferramenta.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira os arquivos gerados e copie `site/index.html`, `site/manual.html` e `site/.nojekyll` para a raiz de `gh-pages`. O Pages publica essa branch, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O aplicativo e o manual também podem ser abertos diretamente no Chrome ou Edge.
