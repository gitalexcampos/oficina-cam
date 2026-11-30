# Oficina CAM

Aplicativo CAM para STL, com percursos para Mach3 e simulação no navegador. Versão 0.37.

## Publicar no GitHub Pages

1. Crie um repositório público na sua conta do GitHub.
2. Envie os três arquivos deste pacote para a raiz do repositório: `index.html`, `.nojekyll` e `README.md`. Descompacte o ZIP antes de enviar.
3. Confirme o envio na branch `main`.
4. No repositório, abra **Settings → Pages**.
5. Em **Build and deployment**, escolha **Deploy from a branch**. Selecione **main** e **/ (root)** e clique em **Save**.
6. Aguarde a publicação e abra o endereço informado pelo GitHub Pages.

O pacote não precisa de instalação, servidor próprio ou etapa de compilação. O arquivo `index.html` também pode ser aberto diretamente no Chrome ou Edge.

## Arquivos e ferramentas

Os STL são lidos e processados no navegador; o app não os envia para um servidor. A biblioteca de ferramentas é salva no armazenamento local do navegador, vinculada ao endereço em que o app foi aberto. Ela não é sincronizada pela conta do GitHub.

Antes de trocar de computador, navegador ou endereço do app, exporte uma cópia da biblioteca de ferramentas e importe essa cópia no novo local. As operações da sessão ficam na aba: exporte o programa antes de fechá-la ou recarregá-la.

## Atualizações

Substitua `index.html` na mesma branch `main` pela versão nova. O GitHub Pages publica novamente o conteúdo.

O app é um protótipo. Confira os parâmetros e a simulação antes de gerar e usar o programa de usinagem.
