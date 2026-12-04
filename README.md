# Oficina CAM — publicação

**Versão 0.77 · protótipo em desenvolvimento**

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação ilustrada](https://gitalexcampos.github.io/oficina-cam/manual.html) · [Funcionalidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md)

Esta branch `gh-pages` contém o aplicativo executável e o manual. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.77

O novo **manual ilustrado** reúne instruções para projetos, modelos, montagem, origem, seleções, ferramentas, presets, as seis operações, simulação e G-code. Ele oferece índice por capítulos, busca, exemplos geométricos, tabelas de parâmetros, ilustrações e referência dos campos do aplicativo.

O botão **Documentação** no cabeçalho abre o manual em outra aba. A página também pode ser salva e aberta localmente: textos, figuras e capturas estão incorporados no arquivo `manual.html`.

## Uso

Use **Salvar projeto** para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. **Abrir projeto** restaura o trabalho sem procurar o STL original; os percursos devem ser recalculados antes de simular ou exportar. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. A simulação oferece aparências Padrão, Madeira, Grafite e Alumínio. O painel de progresso pode ser movido e reúne reprodução, reinício e velocidade de 1× a 200×. As bibliotecas de ferramentas e presets podem ser exportadas e importadas em JSON.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais e cópias de recuperação ficam neste navegador e endereço. A simulação é uma prévia geométrica e não verifica fixações, haste ou porta-ferramenta.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o aplicativo e o manual gerados e copie `site/index.html`, `site/manual.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` e o `manual.html` também podem ser abertos diretamente no Chrome ou Edge.
