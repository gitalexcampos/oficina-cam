# Oficina CAM — publicação

**Versão 0.65 · protótipo em desenvolvimento**

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação e capturas de tela](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável do GitHub Pages. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.65

Os botões **Simular/Pausar** e **Reiniciar** ficam no cabeçalho do painel flutuante de progresso da simulação. Pause para inspecionar o ponto atual ou reinicie para voltar ao começo e recompor o bloco. Arraste o painel pela alça. O botão de reposicionar apenas devolve o painel à parte inferior, sem reiniciar a simulação.

Velocidade, resultado final, qualidade, iluminação e aparência do material continuam no painel direito. Os controles usam a mesma reprodução e remoção de material já existentes.

## Uso atual

Em **Passadas**, **Escolher da biblioteca** de ferramentas fica acima de **Presets para esta operação**. Geometria, medidas e avanços permanecem em **Ferramenta**. Na biblioteca de presets, escolha material e operação para editar passo lateral, descida máxima, avanço, mergulho e rotação. **Novo material** replica o primeiro conjunto para as demais operações; aplicar usa os valores da operação atual.

O progresso da simulação pode ser arrastado dentro da vista 3D. Em **Material do bloco**, escolha Padrão, Madeira, Grafite ou Alumínio. Essa escolha muda somente a aparência e acompanha o projeto. Ao fechar a simulação, os percursos marcados voltam a aparecer.

Use **Salvar projeto** na barra superior para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. **Abrir projeto** restaura o trabalho em outro computador sem procurar o STL original; recalcule os percursos após abrir. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais ficam no navegador; exporte os backups JSON para transferi-las.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
