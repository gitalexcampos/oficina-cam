# Faceamento · correspondência dos testes da main

Referência [fe9df17bdc9875d3366f924650b79fb10d4da0c5](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5). [Testes Rust](../../../../native/tests/face.rs) independentes do Node, do navegador, de capturas locais e de arquivos de usuário. Recorte de [COMANDO-F0](COMANDO-F0.md) para fresa plana, bloco inteiro, peça única XYZ sem fixadores.

**Resultado da execução dirigida no Windows** · 11 aprovados, 0 falhas, 0 ignorados, 0 filtrados. Os quatro scripts JS têm **cobertura parcial**. Cada lacuna continua aberta, mesmo se o alvo Rust estiver verde.

```text
cargo test --locked --offline --manifest-path native/Cargo.toml --test face
```

## Identidade das provas

Os originais executam asserções no corpo do arquivo. O identificador combina o caminho POSIX com a mensagem literal da prova, sem a saída JSON variável. O código ARQ usa os primeiros 12 dígitos hexadecimais em maiúsculas do SHA-256 do caminho. As linhas identificam os blocos nesse SHA da main.

- **ARQ-36787B1264B7** — `tests/auto/2d/face.test.mjs::PASS: single stock-top skim in both modes/directions/patterns, no simulated removal, ignored legacy descent/allowance, full edge coverage, upward G54 quantization and incompatible-height rejection.` [L34](../../../../tests/auto/2d/face.test.mjs#L34)
- **ARQ-7DFDE8BF80DF** — `tests/auto/2d/face-passes.test.mjs::PASS: independent facing XY margins, stock-top plus extra layers, legacy opt-in, downward step quantization, tool reach/height checks, strict selections, enlarged-stock rapid safety and exact NC/simulation parity.` [L76](../../../../tests/auto/2d/face-passes.test.mjs#L76)
- **ARQ-52058F739A06** — `tests/auto/core/heights.test.mjs::PASS: upper/lower Z bounds, inward G54 rounding, all three operations, split protected intervals, prepared-stock simulation/reset and invalid ranges.` [L98](../../../../tests/auto/core/heights.test.mjs#L98)
- **ARQ-BA78A0A62DCD** — `tests/auto/core/tolerance-operations.test.mjs::PASS: all-operation tolerance, genuine surface/contour detail, flat/ball/tapered cutter protection, off-midpoint spikes, variable spacing, fixed-mode coverage and NC replay, selected-hole facing, roughing heights and combined simulation.` [L201](../../../../tests/auto/core/tolerance-operations.test.mjs#L201). As outras mensagens do arquivo não integram este recorte.

## Casos pareados

As linhas Rust apontam para a declaração de cada teste. Preservou-se a ordem dos valores e das combinações dentro de cada bloco. O executor Cargo pode agendar testes independentes em outra ordem.

| Origem JS | Teste Rust | Asserções e limites |
|---|---|---|
| ARQ-36787B1264B7 L6–11 | [face_stock_top_coverage](../../../../native/tests/face.rs#L129) | 2 modos × 2 direções × 2 padrões. Plano 2,5, uma camada, contagem de linhas, offset, cobertura das duas bordas, conexão externa e passo ≤ 3,5 + 1e-9. Em L9 somente o offset é observável no resultado da varredura. |
| ARQ-36787B1264B7 L15 | [face_rejections](../../../../native/tests/face.rs#L180) | 4 de 5 recusas. Extensão −1 e NaN, padrão `invalid`, Z seguro 2,5. Requer `Rejected`, nunca considera `Unsupported` uma recusa equivalente. |
| ARQ-36787B1264B7 L23–25 | [face_g54_rounding](../../../../native/tests/face.rs#L193) | 18 combinações de topo 0, 2,5 e 5, zero 0, 0,4567 e −3,1234, com e sem limites. Elevação ≥ −1e-12 e < 0,001. Sem limites, o teste injeta o piso −8 da resolução legada diretamente na varredura. |
| ARQ-36787B1264B7 L31–33 | [face_height_bounds](../../../../native/tests/face.rs#L231) | Limite superior −0,1, inferior +0,1 sobre o topo, mensagens originais e faixa de altura zero com uma camada. |
| ARQ-7DFDE8BF80DF L15–26 | [passes_external_margins](../../../../native/tests/face.rs#L248) | 16 combinações de direção, eixo G54 e padrão. Margens totais [4, 2,75], quatro níveis [1,5 / 1 / 0,5 / 0], extensão e folga 0,002, contagem e extremos. Comparação de origem restrita ao eixo sem sinal e à altura disponíveis. |
| ARQ-7DFDE8BF80DF L38–42 | [passes_disabled](../../../../native/tests/face.rs#L311) | 5 de 6 valores inativos. NaN, −10, 0, infinito e 1e12 mantêm percurso ordenado, topo e uma camada. A referência legada está explícita como passagens desativadas. |
| ARQ-7DFDE8BF80DF L46–51 | [passes_quantization](../../../../native/tests/face.rs#L331) | Nove combinações de zeros [0,45678 / −3,1234 / 20,00049] e profundidades [0,3333 / 0,9999 / 1,00001]. Cinco níveis, descida limitada por profundidade e corte útil + 1e-10, Z de trabalho em milésimos com erro < 1e-8, plano final e base −8. |
| ARQ-7DFDE8BF80DF L54 | [passes_rejections](../../../../native/tests/face.rs#L370) | 12 de 16 recusas. Margens −1, NaN e 10001, texto `true`, quantidades 0, 1,5 e NaN, profundidades 0, 0,0009 e 3, quantidades 20 e 100001. |
| ARQ-7DFDE8BF80DF L55–56 | [passes_bottom_and_budget](../../../../native/tests/face.rs#L392) | Duas passagens com piso −0,5 relativo ao topo. Em seguida bloco 20 × 12 × 2000, 90000 passagens de 0,001 e limite de 350 mil pontos. Mensagens verificadas pelos trechos originais. |
| ARQ-52058F739A06 L84–88,97 | [heights_face_limits](../../../../native/tests/face.rs#L419) | Bloco 12 × 12 × 6, G54 personalizado, topo de 1,5 até menos de 1,501, início de cada linha, limite inferior positivo e recusa do limite superior abaixo do topo de Faceamento. |
| ARQ-BA78A0A62DCD L90–96,119,135,196 | [tolerance_face_modes](../../../../native/tests/face.rs#L472) | Bloco 32 × 20 × 8. Percurso fixo com tolerância 0,00001 e adaptativo com 0,08 confrontados com o fixo explícito. Z em [1 / 1,0011]. Recusa de modo inválido e tolerância adaptativa zero pelos trechos originais. A comparação com projeto sem campo de modo permanece pendente. |

## Fronteira e lacunas obrigatórias

Os testes usam os valores geométricos e de usinagem das respectivas provas sobre a estrutura **já resolvida** de 48 chaves observada em F0. Para chaves ausentes nos originais, o suporte explicita os parâmetros da captura ou os padrões legados conhecidos. O parâmetro simétrico de margem é expandido em X/Y. A entrada da varredura já contém `faceZ=0` e `allowance=0`, como após `generate` na main. Os recortes verificam dimensões e passadas. Não exercitam importação, geometria das malhas ou a adaptação dos projetos originais. O código Rust de teste não chama o JS para determinar a saída esperada.

- [ ] **ARQ-36787B1264B7** L9,12–13,15–21,26–29. Referência textual do plano, normalização de parâmetros e imutabilidade do chamador, fresa `ball`, matriz legada de `faceZ` [−100, 0, 100, NaN], profundidade [NaN, 0,000001, 5] e sobremetal 500. Ausência dos campos de limites, metadados, simulação, movimentos e NC. O valor seguro 2,5 é recusado no contexto de limites explícitos. Ainda falta a rota legada sem limites.
- [ ] **ARQ-7DFDE8BF80DF** L18–19,27–33,38–42,52–54,58–75. Objeto integral imutável, origem completa, malha, movimento, simulação, NC, pré-condição de alcance montado com 8 passagens de 1 e corte útil 1 para alcances 40 e 4. `null` inativo em quantidade e profundidade e as quatro recusas de `null` em ativação, margem X, margem Y e quantidade ativa. O tipo Rust não representa esse valor. Permanecem a seleção por silhueta ou faces e a reprodução independente dos rápidos sobre estoque expandido.
- [ ] **ARQ-52058F739A06** L84–88. Metadados `assumesClearedAbove`, `checkProgram`, simulação, NC e demais operações do arquivo.
- [ ] **ARQ-BA78A0A62DCD** L90–102,110,196–200. Modo legado omitido versus fixo explícito, contrato da malha, seleção, proteção do furo, NC, simulação, programa combinado e demais estratégias. Comparações da varredura com modo explícito não encerram essas asserções.
- [ ] **Outras dependências**. O recorte não encerra `face-resolution.test.mjs`, `face-ui.test.mjs`, `face-project.test.mjs`, `native-facing.test.mjs` ou os ensaios de ferramentas especiais, fixação, montagens e rotativo. A prova de comando JS e o diferencial JS/Rust têm resultados próprios e não entram na contagem dos 11 testes.

Uma aprovação neste alvo jamais libera geração de NC ou uso na máquina. Para fechar cada linha, repetir a prova original no nível ainda ausente e registrar o vínculo exato com o respectivo teste Rust.
