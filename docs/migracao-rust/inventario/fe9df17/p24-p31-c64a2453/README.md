# F5 · Segunda resposta sobre P24 e P31

**Atualização em `48b0614e`.** A [correção e as medições independentes](DELTA-af404f31.md)
foram feitas depois desta análise. A cópia do segundo verificador de P31
tem π corrigido. A prova separada de 2A quantifica o efeito dos dois tetos
de sobra. O pacote recebido e os registros históricos abaixo não mudaram.

Em 01/01/2027, às 19h31 locais, o Claude Code preparou o
[pacote de resposta](recebido/README.md) aos [pedidos anteriores](../p24-p31-9d1e9125/README.md).
Entrada limpa na branch `experiment/131-rust-paridade`, revisão
`c64a245324870ebc534b739e995deed028da4f33`. Referência
`fe9df17bdc9875d3366f924650b79fb10d4da0c5`.

Alex pediu implementação dos lotes que obtiverem aprovação técnica. O pedido
do autor da bancada é de parecer. As verificações abaixo não concedem autorização
de manutenção. Nenhum candidato Rust novo foi calculado e nenhuma recusa mudou.

| Pedido local | Evidência nova | Decisão ainda necessária |
|---|---|---|
| [Revisão 5, P24 2A](REVISAO-5.md#2a--seis-pedidos-sem-ajuste) | A projeção agora inclui Z e continuidade. Conferidos 7.066 movimentos de referência por contagem e categoria. | B22, definição exata de D1 e D2 e autorização da prova isolada de `multiple`. |
| [Revisão 5, P24 2B](REVISAO-5.md#2b--quatro-pedidos-separados) | A redução da folga própria foi retirada. Três pares passam uma condição necessária. O quarto não tem espaço. | Após 2A, decisão de produto D5, decisão D3 para o limite e parecer separado. |
| [Revisão 1, P31](REVISAO-1.md) | Houve correção da tangência. As contagens das 876 ligações conferem. A constante de π do segundo verificador está incorreta. | Escopo de contato, alturas nativas e provas independentes do cone e do bruto. |

## Proveniência

A pasta local `artifacts/131/p24-p31-c64a2453/` contém a cópia integral,
fora do Git. Os scripts têm caminhos privados. A origem e a cópia foram
conferidas em separado. São 85 arquivos, 196.913 bytes, 84 hashes SHA-256
coincidentes e o [manifesto](recebido/HASHES.sha256) com SHA-256
`e56a1372337780ed612be35984e7a77d362dfa3c11c4371f7c552fa2440e39b3`.
A conferência comprova consistência interna. Os quatro documentos recebidos
e o manifesto preservam os bytes originais. Os [39 registros](recebido/registros.json)
foram armazenados como textos UTF-8 indexados pelo nome original. O teste confere
o hash de cada texto recuperado. O código recebido foi examinado em leitura.
Nenhum executável, compilação ou script recebido foi usado no teste.

## Reprodução da verificação independente

Executar na raiz, com Node 24.21.0 e os [artefatos preservados do lote 1](../F5-DIAGNOSTICO-P24.md#reprodução-e-artefatos).
A [prova local](../../../../../tests/parity/f5-evidence-c64a2453.mjs) usa as entradas
do projeto e confere o hash da matriz JS. Sem `--windows`, omite a execução do
adaptador nativo. Não entrega as respostas JS ao editor. A regressão Edge usa
o painel egui real em canvas com eventos e o worker WASM servido localmente.

```powershell
git diff --quiet fe9df17b -- src
git diff --quiet c64a2453 -- tests/parity/f5 native cam-core
node --check tests/parity/f5-evidence-c64a2453.mjs
node tests/parity/f5-evidence-c64a2453.mjs --windows
$env:NODE_PATH=Join-Path $PWD 'artifacts/test-tools/node_modules'
$env:CAM_BROWSER='C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tests/parity/f5-floor-edge.mjs --profile-regression
```

| Entrada testada | Observação |
|---|---|
| JS e registros | Seis variantes, dois controles, quatro pares de 2B. Conferidas as contagens por tipo. A assinatura local inclui também os extremos, avanços e índices das linhas dos seis pedidos. |
| Windows, adaptador do editor | 10 recusas `unsupported planar context`, 12 recusas `UNSUPPORTED_OPERATION`. Nenhum resultado retornado. |
| Edge 159.0.4402.78, painel WASM | 53 cenários nos dez idiomas, 186 cliques, 59 edições, 39 recusas, 42 comparações integrais e duas interrupções. Mesma assinatura da regressão anterior. Os resultados bem-sucedidos pertencem aos controles do roteiro. |

| Conteúdo | SHA-256 |
|---|---|
| Teste local | `ee318985ceb15ac292135d136e1ead08f98b5a4f8f524291e9d69e7c3accb4a6` |
| Resumo dos seis traços da referência | `d14981c6b397e34db30d5486575f38be04c507eeec8f695d1e99a53cf60c9eaa` |
| 22 respostas nativas, separadas por LF | `b05369e489974bdf4fc6de008fd56b4b83a8f0d4072dd5a050c941dafce6f231` |
| Cenários da regressão Edge | `2385e9daca74d01234420c6262e03beac0ca283a9b3a346e52d9fe8043c8a6b9` |

Não houve teste de novos percursos no editor, interação com a janela nativa,
recompilação, ensaio em máquina ou liberação de saída. O parecer CAM não está
disponível no checkout. Só houve o registro local dos pedidos, sem abrir PR
ou enviar dados. As autorizações de arquivo não alteram esse estado.

**Zero novas divergências encerradas.** Restam 22 da matriz de 33. Nove
diagnósticos e duas hélices já foram comprovados no editor. F5 segue aberta,
inclusive B20, demais integrações e validação da fase. Exportação bloqueada.
