# Oficina CAM — publicação

**Versão 0.62 · protótipo em desenvolvimento**

[Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/) · [Documentação e capturas de tela](https://github.com/gitalexcampos/oficina-cam/blob/main/README.md) · [Manual detalhado](https://github.com/gitalexcampos/oficina-cam/blob/main/README.txt)

Esta branch `gh-pages` contém o aplicativo executável do GitHub Pages. O código-fonte modular, os testes e os scripts de construção ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

## Novidades da versão 0.62

- **Voltar à operação** nas bibliotecas de fresas e presets, preservando os parâmetros em edição.
- **Paralelo 3D** começa com uma fresa esférica Ø4 mm. Operações salvas conservam suas ferramentas.
- Ao editar uma operação salva, **Passadas** mostra somente o nome da estratégia. A explicação permanente da tolerância foi removida.
- A simulação começa com os percursos ocultos. Ao fechar, **Mostrar percurso** fica marcado e os percursos das operações selecionadas voltam a aparecer.
- **Grafite** é o quinto material dos presets. As sugestões para metal duro exigem revisão e **Salvar preset** antes de aplicar; fresas cônicas recebem velocidades para preenchimento manual. Consulte as referências e condições na documentação.

## Uso atual

Use **Salvar projeto** na barra superior para abrir o painel de gravação do `.ofcam`. O arquivo inclui o STL, a montagem, as operações, suas seleções e ferramentas. **Abrir projeto** restaura esse trabalho em outro computador sem procurar o STL original; recalcule os percursos após abrir.

No painel do modelo, **Exportar STL** baixa a malha incorporada. **Atualizar modelo** verifica o STL vinculado e só pede para localizá-lo quando não consegue acessá-lo. Se o conteúdo mudar, confira as seleções preservadas e recalcule as operações.

As caixas na árvore definem quais operações exibem percursos e entram na simulação e no G-code, sempre na ordem da árvore. Operações desmarcadas ficam fora desses resultados.

O cálculo é local no navegador. O GitHub não recebe os STL nem os projetos. Bibliotecas pessoais de fresas e presets ficam no navegador; exporte os respectivos backups JSON para transferi-las.

## Atualizar a publicação

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz de `gh-pages`, mantendo este resumo atualizado. O Pages publica `gh-pages`, pasta `/ (root)`; alterações em `main` não publicam automaticamente. O `index.html` também pode ser aberto diretamente no Chrome ou Edge.
