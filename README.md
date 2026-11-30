# Oficina CAM — publicação

Versão 0.37 · [Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/)

Esta branch `gh-pages` contém a versão executável gerada para o GitHub Pages. Os fontes modulares, testes, scripts e a documentação completa ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

O Pages está configurado para publicar `gh-pages`, pasta `/ (root)`. O arquivo `index.html` também pode ser aberto diretamente no Chrome ou Edge.

## Atualizar

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz desta branch. Faça commit e push para atualizar o site. Alterações em `main` não publicam automaticamente uma nova versão.

O aplicativo processa STL localmente no navegador. A biblioteca de ferramentas pertence ao navegador e endereço em uso; exporte um backup JSON para transferi-la. O modelo e as operações da sessão não são salvos pelo GitHub.
