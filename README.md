# Oficina CAM — publicação

**Versão 0.63 · protótipo em desenvolvimento**

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação e capturas de tela](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável do GitHub Pages. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.63

- Em **Passadas**, **Escolher da biblioteca** de ferramentas fica imediatamente acima de **Presets para esta operação**. Os quadros ficam compactos, sem explicações fixas ou prévia textual. Consulte os detalhes na biblioteca. Geometria, medidas e avanços permanecem em **Ferramenta**; **Voltar à operação**, nas bibliotecas abertas por esses controles, retorna a **Passadas**.
- O **progresso da simulação** fica na parte inferior da vista 3D. Arraste a alça para reposicioná-lo; use as setas pelo teclado, com Shift para passos maiores. Home ou o botão de reposicionar restaura a posição inferior central. A posição escolhida fica neste navegador e se ajusta ao espaço disponível.
- Em **Material do bloco**, escolha **Padrão**, **Madeira**, **Grafite** ou **Alumínio**. A escolha altera somente a aparência do bloco simulado e acompanha o arquivo de projeto. A opção padrão conserva a aparência anterior.
- As aparências são geradas localmente. A madeira possui veios presos à peça, o grafite é escuro e fosco, e o alumínio tem reflexo metálico. O modo de compatibilidade usa cores simplificadas. Geometria, remoção, percursos, avanços e G-code permanecem iguais.
- Os controles de reprodução e as demais configurações continuam no painel direito. A simulação inicia com percursos ocultos e, ao fechar, os percursos das operações marcadas voltam a aparecer.
- Os presets de **Grafite** com velocidades e demais parâmetros válidos podem ser aplicados diretamente na operação. As observações da referência são informativas. A atualização dos cadastros gerados na 0.62 remove a antiga trava quando a ferramenta e a referência ainda correspondem, sem sobrescrever edições. Mudanças reais na geometria continuam exigindo revisão; cônicas e ferramentas fora da faixa pesquisada precisam das velocidades manuais preenchidas e salvas.

## Uso atual

Use **Salvar projeto** na barra superior para abrir o painel de gravação do `.ofcam`. O arquivo inclui o STL, a montagem, as operações, suas seleções e ferramentas. **Abrir projeto** restaura esse trabalho em outro computador sem procurar o STL original; recalcule os percursos após abrir.

No painel do modelo, **Exportar STL** baixa a malha incorporada. **Atualizar modelo** verifica o STL vinculado e só pede para localizá-lo quando não consegue acessá-lo. Se o conteúdo mudar, confira as seleções preservadas e recalcule as operações.

As caixas na árvore definem quais operações exibem percursos e entram na simulação e no G-code, sempre na ordem da árvore. Operações desmarcadas ficam fora desses resultados.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais de fresas e presets ficam no navegador; exporte os respectivos backups JSON para transferi-las.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
