# #131 · WEB-O01 · Interrupção do Wasm durante a instalação e a atualização

[Alvos e limites](ALVOS.md) · [Componente](NATIVO.md) · [Versões da bancada](DEPENDENCIAS.md) · [Origem congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

**Resultado restrito à bancada.** O service worker da referência descartou a instalação incompleta e preservou integralmente a edição A após falha na obtenção de B. Foi possível reabrir A sem o servidor, em processo novo do navegador, e recuperar o Wasm e o JS reais. A PWA Rust integrada, o estado dos projetos, WEB-O02 e WEB-O03 continuam sem aceite por este ensaio.

## Como foi construída a referência

- Main `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. `scripts/build/build-pages.mjs` chama `writeOfflineApp` de `scripts/build/web-install.mjs`. O gerador cria o catálogo explícito de recursos, calcula o SHA-256 de cada arquivo, deriva a revisão do catálogo e do corpo do worker e escreve o preâmbulo de `oficina-sw.js`. O corpo de `scripts/build/offline-worker.js` foi usado intacto, SHA-256 `5778d92b0dafdd53696690173f1bbae11fb5fe06798ea3a3ab0fe937daeb4b0c`.
- `tests/parity/wasm-offline.mjs` verificou os 76 arquivos do catálogo já gerado em `site/`. Regenerou o worker em pasta de teste com os mesmos arquivos e exigiu igualdade byte a byte com o original. Revisão base `c87dbef6f8ab1c6be287ea62424f63a99c60df48003a2f3c3d504dfc5573756a`. O código de produto, `site/` e os serviços reais permaneceram intocados.
- Na cópia de ensaio, o único ajuste de HTML foi o metadado de versão para identificar A e B. O gerador recebeu pela lista explícita de ativos, após os plugins, o par real de `artifacts/131/web-editor`. Os dois arquivos são ativos da bancada e não são plugins instalados. Cada pacote ganhou um diretório lógico próprio, `A/` ou `B/`, com os mesmos bytes. Assim, o corte de B exigiu nova requisição e usou uma chave de cache diferente. Os outros 75 arquivos conservaram seus hashes e a política CSP ficou intacta. O HTML continua executando a aplicação de referência. O ensaio não integrou a UI Rust ao HTML.
- A lógica `checked` exige leitura integral e digest antes de `cache.put`. Em falha, `install` envia `oficina-missing` e remove o cache dessa revisão. `src/ui/tablet-offline.js` observa a falha e diferencia primeira instalação de atualização. O fluxo partiu de `tests/browser/tablet-offline.cjs`, com interrupção real da resposta HTTP, reinicializações de processo e conferência de todos os arquivos presentes.
- Edge 159.0.4402.78 headless, modo móvel emulado 1024 × 768, DPR 1, toque emulado, inglês como no teste de origem. Uma origem `http://127.0.0.1` com porta efêmera mantida entre etapas, perfil persistente novo exclusivo e sem uso do perfil pessoal. Somente arquivos do catálogo em GET e o worker foram servidos. As tentativas a frio ocorreram após fechar o contexto persistente, o servidor e suas conexões. O navegador seguinte abriu com `offline: true`. A cada abertura bem-sucedida foi acionado `#startup-continue`. A atualização foi iniciada pelo evento online no controlador original.

## Identidade dos arquivos e do corte

| Item | Medida | SHA-256 ou revisão |
|---|---|---|
| `tool_web_bg.wasm` | 49.002.241 bytes | `923decea03b5eb96fe72d426432afd66f412c79e63e5842ee736fc5a62c66101` |
| `tool_web.js` | 175.607 bytes | `88e079de3992d7de4d30642344dff5ec8ff49f7b2af948e8ac43491e99a7d079` |
| Prefixo autêntico do Wasm nas duas respostas cortadas | 2.097.152 bytes | `3b782d35e54eff479701617af2fa670dc695c4d89b00d8dd6d76f0c7c4453783` |
| Revisão A | 0.100.2-lab-A, 78 arquivos | `31245c4ae251c0711f8b64083c75e7178b409f1225477d45017790ec02704f08` |
| Revisão B | 0.100.2-lab-B, 78 arquivos | `c2db4ac75354034561c01e078d014a97fddca84bc3c8cab722628c9a3bb4b721` |

O servidor declarou o tamanho integral, enviou status 200, tipo `application/wasm`, `Cache-Control: no-store` e os primeiros 2 MiB do arquivo. Depois do callback de escrita, esperou 450 ms e interrompeu a conexão sem terminar o corpo. A medição de bytes é do lado do servidor. A quantidade exata entregue ao leitor interno do navegador não foi instrumentada. O cliente confirmou a falha pelo nome do recurso, pelo comportamento da interface e pelo descarte da revisão.

## Sequência observada

| ID | Ação e condição | Resultado |
|---|---|---|
| WEB-O01.1 | Instalação A em perfil limpo, corte na transferência do Wasm | `Missing for offline use · A/tool_web_bg.wasm`. Sem controlador, revisão ativa, espera, instalação pendente ou cache restante. |
| WEB-O01.2 | Novo processo, servidor desligado e navegador sem rede | `net::ERR_INTERNET_DISCONNECTED`. A aplicação não abriu. Não houve falso anúncio de instalação. |
| WEB-O01.3 | Reconectar, abrir novamente e completar A | 78/78 entradas com hashes iguais. Uma revisão ativa, sem controlador na primeira página. `Save your project and reopen the app for offline use.` |
| WEB-O01.4 | Encerrar e reabrir offline | Documento vindo do worker. A controlada e `Available offline`. 78/78 hashes e par JS/Wasm íntegro. |
| WEB-O01.5 | Retomar a rede com B disponível e cortar a transferência de B | `Update incomplete. The installed version is still available. · B/tool_web_bg.wasm`. Sem badge de atualização ou worker pendente. Somente o cache A, 78/78 hashes. |
| WEB-O01.6 | Novo processo offline após a falha de B | A novamente controlada e disponível. Documento vindo do worker. Apenas A, 78/78 hashes. O par de A permaneceu íntegro. |

Nos dois reinícios bem-sucedidos, `navigator.onLine` estava falso. Os dois recursos voltaram por `fetch` com `cache: no-store`, status 200, MIME, tamanho e digest esperados. `WebAssembly.validate` aprovou o binário recuperado. Não houve erros de página registrados. O teste não instancia o editor Wasm nem executa usinagem.

## Repetição e pendências

Requer a saída congelada de Pages e o par JS/Wasm com o relatório da bancada, Node e Playwright Core já disponíveis. Definir `NODE_PATH` para o diretório isolado de módulos e `CAM_BROWSER` para o Edge de teste. Na raiz da experimental, rodar apenas `node tests/parity/wasm-offline.mjs`. O coletor reserva espaço antes de abrir um perfil novo. Em caso de insuficiência, usar outro espaço de ensaio autorizado. Preservar perfis e relatórios existentes. Não anexar perfil, armazenamento, executáveis nem a cópia do site à issue.

Evidência local `artifacts/131/wasm-offline/report.json`, SHA-256 `e6a06f5ef09be4a3e1407fea16da7db89ce2bead5b021808437bc0c793f3dc93`. Coletor deste corte `1f1e0c05d769b85debdbb0f382bf2ecfb811d43bb9921ebd7c2282c9f6154221`. Após finalizar a escrita do relatório, a pasta totalizou 208.849.510 bytes, abaixo de 450 MiB. O processo Node terminou com código 0 e a verificação posterior encontrou zero processos Edge vinculados ao perfil de teste.

Antes de promover, repetir com o entry point Rust real, binários A/B distintos e shaders do pacote final. Verificar interrupção durante leitura e inicialização, atualização completa e retorno, múltiplas abas, espaço insuficiente, recuperação de projetos e rascunhos, permissões e mesma origem de teste persistente. Medir em Android e iPad físicos instalados e nas demais plataformas pertinentes. O perfil de loopback não qualifica origem publicada, TLS/CDN, dados anteriores, suspensão do aparelho, cache sob pressão nem continuidade de uma sessão real. Se o pacote parcial for ativado, se os dados se perderem ou se uma revisão misturar arquivos, bloquear a entrega afetada e manter a versão atual.
