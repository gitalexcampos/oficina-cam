# F0 · Disponibilidade do vínculo de montagem no portátil

[Coletor](../../../../tests/parity/assembly-portable.cjs) · [Referência da montagem](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-ui.js#L125-L139) · [Controles pendentes](CONDICOES-208-F0.md)

A origem é a distribuição portátil do SHA fe9df17bdc9875d3366f924650b79fb10d4da0c5. O teste usa o mesmo arquivo de REGIAO-F0. Detectar o host como em src/desktop/desktop.js L11–15 e src/app/app.js L4970–4981. Conferir também a montagem em assembly-ui.js L24–41, 125–139 e 259–295.

- [x] Reexecutados os testes originais de persistência (ARQ-0ECE56FCA6D3, assembly-project.test.mjs) e controlador (ARQ-D0CE03F59E82, assembly-solidcraft.test.mjs) via Node, sem alterar expectativas. A prova de controlador em memória tem alcance distinto da integração desktop.
- [x] Projeto sintético Painel.ofcam criado por serializeProject e relido por parseProject. Contém bloco 20 × 10 × 4 mm, duas instâncias distintas de s1 e metadados de origem incorporados com atualização automática desmarcada. Sem chave real de documento, arquivo externo ou serviço CAD.
- [x] Entrar pelo botão inicial de abertura, via startup-file quando showOpenFilePicker está ausente. Conferir a montagem carregada, abrir configuração e bloco na árvore, conferir i1 e selecionar i2 pelo botão real. Capturar fontes, seleção, estado de montagem, visibilidade e alvo central dos controles a cada passo. Sem chamada desktop, cálculo, diálogo de erro ou download.
- [x] Edge 159.0.4402.78, pt-BR, DPR 1, offline, clássico 1440 × 900, toque emulado 1024 × 768 e 768 × 1024. Nos nove registros o botão asm-cad está ausente. asm-new-auto e asm-auto estão ocultos e sem alvo, respectivamente marcado e desmarcado. A mudança de instância preservou a restrição. Essas capturas são suplementares, fora das 208 anteriores.
- [ ] Ambos os controles continuam sem prova **positiva** de desktop. O início normal de src-tauri/src/lib.rs L283–305 usa instância única, diretório de dados e reparo de integração. Fazer a prova em perfil Windows isolado, sem documentos ou sessão reais. Exigir alvo, valores, vínculo, cancelamento e transições nas duas instâncias. Não simular Tauri na página e não substituir evidência física por emulação. Não declarar aceite de migração.

## Reprodução e integridade

No ambiente de REGIAO-F0, executar os dois testes com `node tests/auto/assembly/assembly-project.test.mjs` e `node tests/auto/assembly/assembly-solidcraft.test.mjs`. Executar `node tests/parity/assembly-portable.cjs --probe` sem gravar ou remover a opção só com destino novo. Preservar os relatórios anteriores. Em divergência suspender o aceite desta rota, revalidar o SHA do pacote e reproduzir em outro diretório de evidência.

SHA-256 do projeto em memória `947b4a3c78e4d51f889f109b46d91ed2f42a8fc6b1fd0821c2705cc131434aa9`. Relatório local `artifacts/131/assembly-portable/reference/report.json` com SHA-256 `6e47c9b20ee21d379d90a62569c050c3e1a85527926e29efeb34d5b3db89916d`, dimensões e hashes individuais dos PNG.
