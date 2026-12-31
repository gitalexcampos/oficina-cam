# #131 · WEB-O02 · Transição entre dois binários Wasm na mesma origem

[Condições por edição](ALVOS.md) · [Primeira instalação e falha controlada](OFFLINE-WASM.md) · [Provas do editor](ENGENHARIA.md) · [Coletor](../../../../tests/parity/offline-transition.cjs)

**Resultado de bancada.** O worker da referência preservou A quando o download de B foi interrompido. Após reconectar, preservou A durante a espera, recusou a troca com duas abas e aplicou B por solicitação da única janela aberta. B abriu novamente em outro processo offline. As duas compilações entregaram bytes Wasm distintos pela mesma URL. A prova é do mecanismo de distribuição local de ativos. A integração da interface Rust na PWA e o retorno de B já ativa para A continuam pendentes.

## Escopo e identidade

- Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. O coletor conferiu os scripts de distribuição e o controlador tablet contra o SHA e reproduziu byte a byte o worker de 76 arquivos com `writeOfflineApp` antes de preparar as duas cópias em área própria. Revisão base `c87dbef6f8ab1c6be287ea62424f63a99c60df48003a2f3c3d504dfc5573756a`. Corpo de `scripts/build/offline-worker.js` inalterado, SHA-256 `5778d92b0dafdd53696690173f1bbae11fb5fe06798ea3a3ab0fe937daeb4b0c`.
- Mesmo perfil de teste exclusivo e mesma origem HTTP de loopback com porta efêmera mantida entre etapas. Edge 159.0.4402.78 headless em Windows, Node 24, tablet emulado 1024 × 768, DPR 1, inglês conforme `tests/browser/tablet-offline.cjs`. Sem recompilar os artefatos. A primeira prova em [OFFLINE-WASM](OFFLINE-WASM.md) usava o mesmo binário em duas URLs e parava após o descarte da atualização falha.
- Cada cópia alterou somente o metadado de versão do HTML do controle e incluiu os ativos `tool_web.js` e `tool_web_bg.wasm` no catálogo explícito do gerador. O worker gerado recebe o preâmbulo com a revisão e os hashes correspondentes. Nenhum serviço publicado ou perfil de usuário participa. As etiquetas lab-A e lab-B identificam o ensaio e não representam releases.

| Dado verificado | A · arquivo do editor 6fed859 | B · arquivo do editor disponível no corte |
|---|---|---|
| Diretório dentro de artifacts/131 | `wasm-6fed859` | `web-editor` |
| SHA-256 do report.json de entrada | `6275a266fba6c7ad7c61fae08552d5ec90696d28c0d45c9802580963d244be02` | `c38fb2c1294c150fc3846355fc561f3abe20fe56d4fe42bb06a4e01bc0fd1e0a` |
| Versão exibida | v0.100.2-lab-A | v0.100.2-lab-B |
| Bytes Wasm | 49.002.241 | 49.002.447 |
| SHA-256 Wasm | `923decea03b5eb96fe72d426432afd66f412c79e63e5842ee736fc5a62c66101` | `bc5058fc407ab91ae002a677764b3d7f778cb543f4b42dc93abd3c03feb624e8` |
| Revisão no cache | `9178bbfbad035abcdc1fe117d00bb1ede0aa353a397101ba9fb031f6eb5d8eec` | `67ab57c0e9a55b225f5b4549d238be4c4bff59ce205358fc70839fb335fc6065` |
| SHA-256 do worker com preâmbulo | `c88b7d10d4bc70bb67504339f967827d65f3469cc70673f25f75ea1cb22d9d41` | `f1959fd84539a4940e527f11b599f2ef290b232161efbb299ebf395102c61bc7` |

A ponte JS é idêntica nos dois pacotes, com 175.607 bytes e SHA-256 `88e079de3992d7de4d30642344dff5ec8ff49f7b2af948e8ac43491e99a7d079`. A prova consegue distinguir o binário e o HTML ativos. A mistura de pontes JS incompatíveis ou de shaders distintos exige outro par de candidatos.

## Transferência e controle da troca

O servidor respondeu com status 200, MIME `application/wasm`, tamanho anunciado de 49.002.447 bytes e `Cache-Control: no-store`. Enviou os primeiros 2.097.152 bytes reais de B, diferentes do prefixo de A, com SHA-256 `c11cd55bfeb92589edce3192cced46a962b22b7835d4738eb4aba786ce65ea2b`. O coletor esperou a conclusão da escrita e o mesmo total no evento `Network.dataReceived` da requisição do worker de teste via CDP. Só então interrompeu a conexão. O navegador relatou `net::ERR_CONTENT_LENGTH_MISMATCH`. O hash do prefixo foi calculado no servidor. O evento no navegador comprova o tamanho recebido pela camada de rede.

| Etapa | Verificação observada |
|---|---|
| complete-A | A instalada, uma revisão com 78/78 hashes. A página inicial ainda não estava controlada. |
| cold-A | Processo novo offline, servidor desligado. Documento vindo do worker. A disponível, 78/78 e binário A. |
| cut-B | Ao reconectar, o controlador iniciou a atualização. Após o corte, a UI informou “Update incomplete. The installed version is still available.” e indicou o arquivo. Apenas A permaneceu, 78/78. Sem revisão esperando, instalação em andamento ou botão de atualização. |
| cold-after-cut | Novo processo offline sem servidor. A abriu controlada, 78/78, com o binário A original. |
| staged-B | Rede retomada, B completa em espera. A e B coexistiram, 78/78 hashes em cada revisão. A página ainda exibia A e a mesma URL do Wasm ainda devolvia A. |
| Duas abas | O toque em `#web-version[data-update]` abriu o aviso “Close other Oficina CAM windows and try again.”. A permaneceu na página. O coletor fechou o diálogo e a segunda aba. |
| apply-B | Com o navegador offline e o servidor desligado novamente, outro toque no mesmo controle aplicou B. A página recarregou com B e após `#startup-continue` exibiu “Available offline”. Somente B no cache, 78/78 e binário B. |
| cold-B | Novo processo sem rede nem servidor. Documento vindo do worker. B permaneceu controlada, disponível e íntegra, 78/78. |

Em cada estado controlado o coletor conferiu o catálogo completo com digest do corpo de cada entrada, buscou os dois recursos com `cache: no-store` e comparou status, MIME, tamanho e SHA-256. O navegador aprovou `WebAssembly.validate` para cada Wasm completo servido. As reaberturas usaram perfil persistente exclusivo depois de encerrar o processo anterior, com `offline: true`, `navigator.onLine` falso e o servidor de teste fechado. O ensaio simula perda de rede e encerramento normal do processo entre etapas. Não testa desligamento abrupto durante escrita.

## Repetição, evidência e lacunas

Executar apenas `node tests/parity/offline-transition.cjs` na raiz da experimental com `NODE_PATH` apontando para a instalação isolada existente de Playwright Core e `CAM_BROWSER` para o Edge de teste. Requer o site congelado e os dois pares previamente gerados com os respectivos relatórios. A rotina recusa binários iguais e prefixos iguais de 2 MiB. Cada execução usa um diretório novo em `artifacts/131/offline-transition`. Conferir os hashes de entrada antes de comparar resultados entre execuções.

- SHA-256 do coletor deste corte `7330dd4892f50397f062b7213341e4f9c0c26e7c7b33318677b684454f16ebd5`.
- Evidência local `run-Gxal7P/report.json` com SHA-256 `b6938d529391146ee652b0ebfc8881351e6b05430801abca6ba5f7e80b3c6b96`. Saída 0, sem erros de página registrados. Total de 208.990.792 bytes na pasta da transição e zero processos Edge do perfil verificados após o teste. Guardar o perfil apenas na área local isolada.
- O HTML da referência usa o fluxo de atualização do produto. Os ativos extras são carregados pelo cache e validados separadamente, sem inicializar o editor Rust nessa página. Falta testar o bootstrap e o fluxo completo da PWA com arquivos e APIs que realmente mudem entre versões, inclusive shaders. Falta repetir com cotas e falhas de disco, interrupção do processo, retorno depois de ativar B, abertura e recuperação de projetos e rascunhos, permissões, origem de distribuição, Android e iPad instalados e hardware físico. Nenhum resultado desta prova libera WEB-O03 ou autoriza mudança em produção.
