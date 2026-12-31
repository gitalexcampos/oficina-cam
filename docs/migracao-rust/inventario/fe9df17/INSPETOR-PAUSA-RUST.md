# REG-ZERO-25 · Inspetor de simulação, percursos e ferramenta

Referência `fe9df17bdc9875d3366f924650b79fb10d4da0c5`, Edge executando o portátil.
Paralelo 3D, primeira parada automática por haste, material inteiro, qualidade Detalhada.
Mesma área útil e perfis de [REG-ZERO-24](ARVORE-PAUSA-RUST.md). Medição local.
A entrada pela UI reproduz a sequência no recorte egui. Não equivale ao aplicativo completo.

## Resultado do lote

- [x] 25a. Em duas orientações, comparar Mostrar percursos por toque e Espaço, rolagem, Luz e
  visualização, ocultar e restaurar a ferramenta, recolher e reabrir o inspetor. 21 estados
  no DX12 e 21 no WASM (WebGPU em paisagem, adaptador ausente e WebGL2 em retrato).
  8.400 campos e 252 textos exatos. Os quatro inputs levam a revisão de 4 a 8.
  Reabrir conserva o grupo aberto e scroll de 577/321 px. A rolagem não comanda o zoom.
- [x] 25b. Oculte a ferramenta e confira a nova projeção sem o envelope do porta-ferramentas,
  o aviso na cena e o retorno do enquadramento. Em paisagem a escala muda de
  3,37327173735294 para 6,2245113009251165. Posição, tempo, evento de haste e hash
  das 82.944 alturas permanecem. Não há reconhecimento automático da colisão.
- [x] 25c. Os 68 caminhos de `sim.result` com 10.474 pontos coincidem com os de `job`.
  O produtor lê movimentos antes de dividir no envelope. Rust usa
  `render::path_preview::{sample, pack}` e `render::simulation_paths` pinta
  sobre o material e antes da ferramenta. 8.935 movimentos, 8.969 segmentos sem
  simplificação (104 rápidos, 8.831 cortes, 34 entradas). Os 215.288 bytes do
  buffer empacotado coincidem nos quatro perfis com os do renderizador JS.
  O resultado completo é de exibição. A bancada de avanço ainda usa o prefixo
  numérico qualificado. Não atribuir aqui o cálculo CAM inteiro ao Rust.
- [x] 25d. Cinco testes de `path_preview` e um de `safety_message` passaram.
  Regressão direta de sim-region em paisagem no mesmo DX12, `run-64`, no
  perfil anterior de pausa, peça i1 (576²), bloco inteiro (288²) e reinício.
  Estados e alturas nas quatro transições iguais aos oito arquivos .txt e .bin
  de `run-19`. Um primeiro nome de pasta fora do padrão foi recusado antes de executar.
- [ ] 25v. Vinte pares preservados. A inspeção das vistas de percursos e de ferramenta
  oculta confirma posição de painel, cena, banner, controles e linha do tempo.
  O acabamento de texto, sombras e bordas varia. A tela ainda tem lacunas concretas
  nas áreas de visualização, máquina, transparência, material, inspeção de acabamento,
  iluminação e fechamento. A transparência neste lote só tem o estado lógico de
  disponibilidade. Descrições de resolução e iluminação pertencem à montagem fixa.
  Não aprovar o inspetor inteiro, outros níveis de detalhe, persistência ou dispositivos.
  Usar a linguagem visual do Oficina CAM, com acabamento consistente, moderno e legível,
  reutilizando componentes. Não refazer telas só por estética.

## Limite dos dados e reprodução

Node e Edge diferiram em 632 coordenadas de arcos do fluxo não recortado, com
máximo observado de 1,14 × 10⁻¹³ mm. Diagnóstico de ambiente. A entrada selada
vem do Edge com verificação do fluxo integral e da amostra do portátil.
Não ajustar expectativas para acomodar um motor diferente.

1. Preservar as referências de gavetas, `region-tablet-inspector` e
   `region-tablet-path-input` em `artifacts/131`. Os produtores em `tests/parity`
   registram, respectivamente, estados no app, metadados com `--capture` e
   movimentos com `--probe landscape --stream`. A coleta original dos metadados
   antecede a extensão do gerador e seu hash específico está fixado no teste.
   Não substituir dados existentes com nova captura.
2. Ambiente de 24, duas pastas novas de nome `run-N` indicadas por
   `OFICINA_REGION_FIELDS`. Preparar live e origin-resume como no lote anterior.
   Em seguida, executar em cada pasta de evidência a partir da raiz da worktree

   ```powershell
   node -e "const p=require('./tests/parity/region-tablet-path-input.cjs');Promise.all(['landscape','portrait'].map(m=>p(process.env.OFICINA_REGION_FIELDS,m))).catch(e=>{console.error(e);process.exitCode=1})"
   node tests/parity/region-tablet-inspector-check.cjs --prepare
   ```

3. `OFICINA_LIVE_PICKER=inspector`. Compilar e executar os dois perfis de
   `live_assembly` e de `region-live-web.cjs` como em 24. A bancada recebe
   envelope e movimentos XYZ Float64LE completos, mais a fita de entradas.
   Verificar com `node tests/parity/region-tablet-inspector-check.cjs --measure`
   e acrescentar `--web-samples` por perfil na web. O teste verifica a câmera também
   no estado oculto, os rótulos, hashes, flags reais e a origem de cada medição.
   `--probe` omite a montagem dos pares. `--exact-pixels` é diagnóstico opcional.
4. Em regressão, isolar a bancada no checkpoint `28c2d52`. Sem alteração de produção,
   dependências, legado ou tolerância numérica.

| Evidência | SHA-256 |
|---|---|
| Inspetor do portátil | `a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b` |
| Movimentos não recortados .bin | `521cdc3c46faceb55c71ff64a5d01beb261477fd4e546f44db1faaa7a34dba26` |
| Passes empacotados | `dc0fedfaa191f73f4d68ec23240a0f70ad50300202ec82c2a17d094077050542` |
| 62 inspector-all-native.json | `be816eb5379e444d6535a635003e8231c2f750422ccf0b10c57d2634f68062f6` |
| 63 inspector-landscape-web.json | `72ec2b05dbe34d7e1be7cfaeb8cc2354a636e252f4fa894f05bcbbe35ea36ab9` |
| 63 inspector-portrait-absent.json | `a58eb307def322666bfa8ac4bbb5b02950b2dc21f928042c4f82ce4de88369ec` |
| 63 detail_web_bg.wasm | `1a0f3a36944bb3ed428b509ba3caf75e72930bbe3a7bfb8626b4d5e0fca8569a` |

31/12 UTC−3, 18h28min17–18h35min12. Cerca de 102 s de compilação, execução e
comparação em primeiro plano (25% da janela de 415 s), descontando sobreposição
dos dois alvos e dos testes dirigidos. Cargo informou 24,20 s no teste DX12 e
8,20 s no WASM. Conta o intervalo 18h32min51–18h34min21 e os 13 s de sim-region.
Excluídas coletas independentes em paralelo. Não extrapolar para a sessão toda.
