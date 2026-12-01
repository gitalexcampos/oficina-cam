# Oficina CAM — publicação

Versão 0.39 · [Abrir o aplicativo](https://gitalexcampos.github.io/oficina-cam/)

Esta branch `gh-pages` contém a versão executável gerada para o GitHub Pages. Os fontes modulares, testes, scripts e a documentação completa ficam na [branch main](https://github.com/gitalexcampos/oficina-cam/tree/main).

O Pages está configurado para publicar `gh-pages`, pasta `/ (root)`. O arquivo `index.html` também pode ser aberto diretamente no Chrome ou Edge.

## Dicas de uso

Deixe o mouse parado sobre um campo ou comando por cerca de 1,5 segundo para ver sua explicação. Bloco, origem, orientação, ferramentas e estratégias incluem desenhos quando úteis. O foco pelo teclado também abre a dica; Esc fecha o popup sem fechar o painel. As ilustrações são locais e funcionam também no HTML portátil.

## Projetos portáteis

Use **Projeto → Salvar projeto** para baixar um arquivo `.ofcam` com o STL incorporado, orientação, bloco, zero, operações, parâmetros, seleções e fresas do projeto. **Abrir projeto** restaura o trabalho em outro computador, sem depender do caminho original do STL. Recalcule as operações para gerar os percursos.

**Atualizar STL** tenta reler o arquivo vinculado neste navegador, quando houver acesso. **Escolher outro STL…** permite localizar uma nova cópia. O aplicativo tenta preservar as faces e cavidades ainda reconhecidas; regiões alteradas ou incertas exigem revisão. Atualizar o modelo invalida todos os percursos: use **Recalcular operações** antes de simular ou exportar.

## Atualizar o aplicativo

Na branch `main`, execute `npm test` e `npm run build`. Confira o HTML gerado e copie `site/index.html` e `site/.nojekyll` para a raiz desta branch. Faça commit e push para atualizar o site. Alterações em `main` não publicam automaticamente uma nova versão.

O aplicativo processa STL localmente no navegador. Projetos não são enviados nem salvos pelo GitHub. A biblioteca pessoal de ferramentas pertence ao navegador e endereço em uso; exporte um backup JSON para transferi-la por completo. As fresas usadas no projeto acompanham o arquivo `.ofcam` sem substituir a biblioteca pessoal.