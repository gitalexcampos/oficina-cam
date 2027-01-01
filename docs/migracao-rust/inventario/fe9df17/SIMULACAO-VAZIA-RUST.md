# REG-ZERO-41 · Simulação sem percurso após novo G54

Código testado `f7c8d25fd3cef6e6ba97cb3a0fa0a897c45e646f`, referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`. Extensão de [39](REABRIR-SIMULACAO-RUST.md) e [40](LEGENDA-EDITOR-RUST.md), ainda em F0. O ramo é específico ao rascunho Paralelo 3D de uma peça, sem operações salvas. Não tratar falhas de construção de uma simulação válida como ausência de resultado.

## Comportamento e segurança

- [x] Reproduzir a primeira pausa por haste e acionar Lateral sem alterar as alturas. Fechar em X. A mensagem inicial vem das 68 linhas e 10.474 vértices do percurso completo, verificados pelo hash `af92c706f412c3376f20090a9b0d2c9ef49cacd6a6901eae8b2ec0bbec3e9b23`. A estimativa usa a duração do resultado. A contagem não vem da geometria compactada para desenho.
- [x] Definir zero e confirmar o centro da base. Mover G54 para [36, 36, −14.53082010059234] mm, manter a malha, descartar o resultado e a fonte de movimento, retirar a estimativa do rodapé, preservar as preferências de apresentação. Revisão 5 → 6 e versão de cálculo 7 → 8. Nenhum cálculo novo.
- [x] Abrir Simular pelo comando clássico ou menu tablet. Exibir inspetor, linha do tempo e rodapé com “Calcule uma operação ou adicione operações à sequência.” Sem criar sessão, estoque, cursor, avanço ou comando de NC. Conferir os estados de disponibilidade de 13 controles. A nota histórica do topo permanece na main e no candidato. Ver B18 em [BACKLOG.md](BACKLOG.md).
- [x] Fechar pelo X, reabrir e sair por Escape. A mensagem permanece. Restaurar pose e planos, foco no comando clássico com anel após Escape, corpo sem controle ativo no tablet. Sem alterar a revisão, a versão ou o G54. Cada etapa compara bytes do STL e percursos, estes vazios após a confirmação.
- [x] Dados de 50 estados ((7 + 9 + 9) × dois alvos), 128 campos e cinco textos por estado. Posição e tamanho do texto de status admitem 4, 4, 12, 4 px pela métrica tipográfica da estimativa à direita. Sem margem para texto, câmera, estado ou geometria. Referência com 31 capturas, incluindo a pausa e Lateral por layout. Usar os recortes [0,71,1440,829], [0,44,1024,724] e [0,44,768,980] sobre telas de 1440×900, 1024×768 e 768×1024, DPR 1, pt-BR. DX12 nos três, Edge WASM WebGPU em clássico e paisagem, WebGL2 sem adaptador WebGPU em retrato.
- [ ] Próximo, interagir com os controles acessíveis no painel vazio e conferir a recusa de entradas sobre os desabilitados. Restam recálculo, demais operações e sequências, aparelhos físicos, acessibilidade assistida, localização visual e PWA. Em regressão, desabilitar o recorte afetado, manter o resultado invalidado e voltar à prova de 40. Impedir uso ou exportação até haver recálculo qualificado.

## Repetição e inspeção

1. Coletor isolado da main `tests/parity/region-editor-empty.cjs`. Preparar os dados de 39 em pasta nova. Definir `OFICINA_LIVE_PICKER=editor-empty` e usar `node tests/parity/region-editor-empty-check.cjs --prepare`. O comparador valida a origem dos percursos e gera os dois totais reais.
2. Rodar como 39, com o executável `live_assembly` e o exemplo `detail_web`. Usar o novo comparador com `--probe`, depois `--measure`, mais `--web-samples` quando aplicável. Não reaproveitar diretórios de gravação. Conferir título, botão de recolher, mensagem, alvos e ordem de desenho. 108/109 ocultavam o título e a seta. 110/111 ainda desenhavam o cubo sobre a barra em retrato. A revisão visual rejeitou ambos mesmo com os números corretos.
3. `cargo test --offline --locked --manifest-path native/ui/Cargo.toml --features detail-scene --lib -- legend::tests:: empty_timeline operation_status::format_original_machining_hours localization::tests::resolves_each_generated_key_at_its_language_index` (5 passaram). `node tests/parity/region-editor-empty-languages.mjs` (150 textos e 50 composições com contagem localizada). Os testes com fontes Windows usam `src/test_fonts.rs`. Regressão em resultado válido, 13 estados de 39 em clássico DX12 e paisagem WebGPU nos ensaios 110/111. A correção seguinte atingiu apenas o empilhamento da barra vazia.

| Artefato em artifacts/131 | SHA-256 |
|---|---|
| region-editor-empty/reference/report.json | `5e83cfda85c75fcdb8a46acd5912c55b313e99d4414fdee8db2d4d56b9155e5e` |
| region-live/run-112/classic-editor-empty.native.json | `74136041252626ec220f4db62deb25627704ac710404ff5f92100206af300ffe` |
| region-live/run-112/landscape-editor-empty.native.json | `4e32f1b080226dee290655f161cdfbc096f07893c837fbec60669fec112835a9` |
| region-live/run-112/portrait-editor-empty.native.json | `53a779b8ad670a7cd7284e6dbf9e5089e63a58746119fa5d356a23da0692e521` |
| region-live/run-113/classic-editor-empty.web.json | `3da8d863692d937da5c98ff53a5052fac3fbd85711b161e19732f5e5823c1460` |
| region-live/run-113/landscape-editor-empty.web.json | `1fcb17801d4910fab053d4f1c34a67a6e0ff5930c223d0248612b7e6458c18ec` |
| region-live/run-113/portrait-editor-empty.absent.json | `d21d4dbe07934c528fce0cf06264d5ed1129f9bc4310ecdd076c7101d3e087e8` |
| region-live/run-113/detail_web_bg.wasm | `d90116727e272f806f0e520cc86f6bd940fe83aea9615250eed26f6dc24f701e` |

01/01 UTC−3. Builds finais 4,05 e 7,84 s em paralelo. Replays de 00h11min01 a 00h11min37, depois registro dos pares. Inspeção de empty clássico nativo, empty-reopen em paisagem WebGPU e empty em retrato WebGL2 sem adaptador WebGPU. Não somar períodos concorrentes.
