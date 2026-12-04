# Oficina CAM — publicação

**Versão 0.76 · protótipo em desenvolvimento**

CAM no navegador para máquinas CNC de três eixos, com modelos STL, operações, simulação de remoção de material e exportação de G-code para Mach3.

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Funcionalidades, capturas de tela e instalação](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.76

O **Faceamento** tem margens externas independentes em X e Y, adicionadas dos dois lados para cobrir um bloco real um pouco maior. Elas ampliam o percurso em **Bloco inteiro**, sem alterar a montagem. Áreas selecionadas conservam seus limites.

A opção **Múltiplas passagens** permite remover material em camadas: além da passagem inicial no topo, escolha a quantidade de passagens extras e a **Descida máxima por camada**. Por exemplo, três extras de 0,5 mm dão quatro níveis e removem 1,5 mm. Desmarcada, a operação continua apenas sobre o topo, como antes. Os parâmetros ficam salvos por operação, e projetos anteriores abrem com essa opção desativada.

O cabeçalho agora mostra **Desenvolvido por Alex Campos** e um ícone com link do projeto no GitHub.

## Uso

Use **Salvar projeto** para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. **Abrir projeto** restaura o trabalho sem procurar o STL original; os percursos devem ser recalculados antes de simular ou exportar. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. A simulação oferece aparências Padrão, Madeira, Grafite e Alumínio. O painel de progresso pode ser movido e reúne reprodução, reinício e velocidade de 1× a 200×. As bibliotecas de ferramentas e presets podem ser exportadas e importadas em JSON.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais e cópias de recuperação ficam neste navegador e endereço. A simulação é uma prévia geométrica e não verifica fixações, haste ou porta-ferramenta.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
