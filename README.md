# Oficina CAM — publicação

**Versão 0.64 · protótipo em desenvolvimento**

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação e capturas de tela](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável do GitHub Pages. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.64

- O cadastro de presets ficou compacto, com a escolha de **Operação** abaixo de **Nome do material** e cinco campos: **Passo lateral**, **Descida máxima**, **Avanço**, **Mergulho** e **Rotação**. Os dois primeiros continuam em porcentagem do diâmetro.
- Cada material possui conjuntos independentes para Faceamento, Desbaste em camadas, Desbaste Adaptativo 3D, Contornos 2D e Paralelo 3D. Os cadastros existentes começam com uma cópia dos valores atuais em cada operação.
- **Novo material** cria um cadastro para a fresa selecionada. O primeiro conjunto preenche as demais operações; depois, cada uma pode ser ajustada separadamente. Trocar a operação no formulário mantém as edições pendentes.
- **Aplicar nesta operação** usa o conjunto salvo para o tipo da operação em edição, inclusive ao aplicar pela biblioteca. Salvar o preset não altera operações do projeto. Campos que a estratégia não utiliza e limites físicos da ferramenta mantêm seu comportamento.
- O backup JSON inclui os conjuntos por operação e materiais personalizados. Backups antigos continuam compatíveis; observações antigas ficam preservadas nos dados, sem ocupar espaço no formulário.

## Uso atual

Em **Passadas**, **Escolher da biblioteca** de ferramentas fica acima de **Presets para esta operação**. Geometria, medidas e avanços permanecem em **Ferramenta**. **Voltar à operação**, nas bibliotecas abertas por esses controles, retorna a **Passadas**.

O progresso da simulação fica na parte inferior da vista 3D e pode ser arrastado. Em **Material do bloco**, escolha Padrão, Madeira, Grafite ou Alumínio. Essa escolha muda somente a aparência e acompanha o projeto; os controles de reprodução continuam no painel direito. Ao fechar a simulação, os percursos marcados voltam a aparecer.

Use **Salvar projeto** na barra superior para gravar o `.ofcam`, que inclui STL, montagem, operações, seleções e ferramentas. **Abrir projeto** restaura o trabalho em outro computador sem procurar o STL original; recalcule os percursos após abrir. No painel do modelo, **Exportar STL** baixa a malha incorporada e **Atualizar modelo** verifica o STL vinculado.

As caixas na árvore definem as operações exibidas, simuladas e exportadas, na ordem da árvore. O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais ficam no navegador; exporte os backups JSON para transferi-las.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
