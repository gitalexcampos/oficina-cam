# Oficina CAM — publicação

**Versão 0.67 · protótipo em desenvolvimento**

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação e capturas de tela](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável do GitHub Pages. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.67

Ao editar uma operação adicionada, **Escolher da biblioteca** mantém o cadastro da fresa selecionado quando disponível. Os parâmetros salvos na operação são preservados, mesmo se a biblioteca tiver outros valores; sem o cadastro local, o seletor fica vazio.

**Recalcular operações** abre um popup com a operação atual, a contagem processada, a barra de progresso e a etapa do cálculo. **Cancelar recálculo** mantém os percursos já concluídos. O resultado ou os erros permanecem visíveis até clicar em **Fechar**.

## Uso atual

Em **Passadas**, **Escolher da biblioteca** fica acima de **Presets para esta operação**. Geometria, medidas e avanços permanecem em **Ferramenta**. Na biblioteca de presets, escolha material e operação para editar passo lateral, descida máxima, avanço, mergulho e rotação. **Novo material** replica o primeiro conjunto para as demais operações.

O progresso da simulação pode ser arrastado dentro da vista 3D. Seu cabeçalho oferece **Simular/Pausar** e **Reiniciar**. Em **Material do bloco**, escolha Padrão, Madeira, Grafite ou Alumínio; essa escolha muda somente a aparência. Ao fechar a simulação, os percursos marcados voltam a aparecer.

Use **Salvar projeto** para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. **Abrir projeto** restaura o trabalho sem procurar o STL original; recalcule os percursos após abrir. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais ficam no navegador; exporte os backups JSON para transferi-las.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
