# #131 · Índice de migração dos testes da referência

[CSV por ID](TESTES-F0.csv) · [Engenharia](ENGENHARIA.md) · [Recorte de Faceamento](TESTES-FACE.md) · [Controle de cobertura](COBERTURA-F0.md) · [Revisão congelada](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5)

**Inventário estático, sem aceite geral.** O CSV contém 3907 linhas de natureza diferente. Módulos, declarações, blocos, entradas CLI, testes Rust, auxiliares e arquivos de dados se sobrepõem por construção. Não somar essas linhas como testes, funções ou cobertura. O gerador não executa suítes, comandos de CI ou código do produto. Os resultados registrados são de evidências dirigidas externas ao gerador.

## Como conferir

Na raiz da experimental com Node 24, Git local contendo o SHA e Acorn 8.19.2 já resolvido conforme package-lock da referência, executar apenas `node tests/parity/test-inventory.mjs`. A verificação compara os dois anexos. `node tests/parity/test-inventory.mjs --write` regenera somente esses anexos. O índice lê os blobs da main com git ls-tree e git cat-file --batch e verifica cada blob de código lido. Não depende de a cópia de trabalho estar na main. Preservar o índice histórico por SHA e reconciliar adições, remoções, renomes e desdobramentos por ID em cada revisão posterior.

CSV UTF-8 com BOM, vírgula e campos entre aspas. Importar como texto, em especial a coluna de IDs. SHA-256 dos bytes com BOM e LF `535c91cc02359ed20c6b3f89de395301c03f8902c8bf7b3e2b4355e6476774f1`. O blob Git por arquivo e a URL da linha no SHA congelado são a evidência de origem. A coluna de prova de destino só é preenchida quando há vínculo demonstrável. Linha final em Rust indica a assinatura, a primeira linha indica o atributo. Em fixtures a linha 1 é um marcador de arquivo e o link aponta ao blob inteiro.

## Reconciliação estática

- 575 arquivos de tests/auto incluídos no padrão de npm test. 262 contêm declarações de node:test e 313 são scripts sem test() nominal. Há ainda declarações fora de auto. O glob não executa toda a coleção de browser, desktop, segurança, qualificação, benchmarks ou Rust.
- 1464 chamadas de test() e t.test() em módulos que importam test de node:test, com 103 em laço externo e 102 nomes calculados. Os dois subconjuntos se sobrepõem. 8 declarações têm indícios de skip condicional. Um título da tabela pode ser uma expressão e não seu resultado em tempo de execução. Um laço dentro do teste pode conferir muitas entradas com uma única declaração.
- A reconciliação preservou os 1.555 IDs TST das declarações originais, 111 RUN dos scripts e 25.735 AST das asserções pré-indexadas, inclusive sufixos de colisão. 56 declarações adicionais receberam DEC. Restam 0 âncoras TST ou RUN sem correspondência. Isso verifica relação estática, sem inferir execução. AST é o prefixo do cadastro anterior de asserções.
- 147 funções Rust com #[test] em 47 arquivos. 42 em cam-core e 105 em src-tauri. 4 têm #[ignore]. Examinar cfg, SO, features, subprocessos e permissões de CI antes de atribuir execução. A busca em todos os .rs rastreados não localizou outros #[test] neste SHA. Preservar crates, testes e dependências originais enquanto as fronteiras forem aplicáveis. Reaproveitar a lógica já em Rust com prova do adaptador, sem transportar vínculos de Tauri para o navegador por inferência.
- 84 arquivos de browser incluem o orquestrador smoke e o auxiliar operation-ui-sample. Entre os 82 demais arquivos, apenas 11 são chamados pela lista de smoke deste SHA. O restante exige verificar fixture, argumentos e plataforma individualmente. Os scripts de CLI desktop dependem de CI isolada e binários específicos. Os cenários externos podem exigir dados indisponíveis e não autorizam procurá-los.
- 83 fixtures são referências de arquivo, sem ler dados binários nem verificar comportamento. Foram reconciliados 25 nomes de benchmarks/reference/limits.json com tests/fixtures/cam-reference.json. 14 deles têm quick. A descoberta dos nomes não valida implementação, parâmetros ou resultados. Não executar atualização de baseline para aceitar mudança.

| Natureza da linha | Linhas |
|---|---:|
| arquivo | 245 |
| #[test] | 147 |
| script sem test() | 331 |
| grupo | 1416 |
| módulo com declarações | 265 |
| test | 1460 |
| subteste | 4 |
| verificação PS | 14 |
| cenário CAM | 25 |

| Situação do vínculo | Linhas |
|---|---:|
| lacuna | 3602 |
| suporte | 141 |
| Rust existente | 147 |
| parcial | 9 |
| prova relacionada | 6 |
| regra pura | 2 |

## Leitura do CSV e limites

- TST e RUN vêm de Testes-*.md e Ensaios-*.md, pelo SHA, arquivo e linha. IDs ARQ usam 12 hexadecimais iniciais maiúsculos do SHA-256 do caminho POSIX. DEC, GRP e PSH usam o mesmo resumo sobre caminho, tipo quando aplicável, nome ou expressão normalizada e ordinal de repetição, separados por NUL. CAM identifica a chave da política de medição. IDs são estáveis na base congelada. Conferir alterações de expressão e colisões entre revisões. Uma célula com fase ou prioridade revisar requer classificação, sem herdar aprovação de um grupo.
- O analisador Acorn reconhece as chamadas diretas das formas importadas neste corte e separa subtestes. Não executa funções geradoras. Funções locais chamadas test em roughing-passage-parity, controller-browser e finishing-leads-browser não são declarações de node:test. Os GRP discriminam blocos, condicionais e laços de nível superior com assert direto em scripts sem declarações nominais. Verificações soltas ficam no pai. PASS é texto do código, sem afirmar que o script passou. PowerShell usa triagem de linhas, sem resolução de fluxo.
- assert_chamadas_js conta locais sintáticos de assert e métodos diretos, atribuídos ao teste, grupo ou arquivo, sem multiplicar iterações. A coluna assercoes_f0_id_linha usa AST-…@linha. Atribuição por intervalo de linhas, mantendo colisões de escopo no arquivo. Helpers, callbacks, macros, hooks, asserts indiretos, screenshots, subprocessos, erros esperados e validações por exit code exigem conferência manual. As colunas não são denominadores de cobertura.
- A varredura de arquivos inclui tests/ integral, .rs rastreados, benchmarks em .mjs, scripts/benchmark-*.mjs e os verificadores release/check-manuals e measure-installers. Workflows, guias manuais, verificações internas de produção e serviços externos não são expandidos como casos. Cruzar comandos e condições de .github/workflows e package.json antes de fechar cada grupo. Não executar scripts externos ou dependentes de credenciais por terem uma linha aqui.

## Vínculos iniciais e aceite

- [Editor](ENGENHARIA.md). Quatro casos JS filtrados e seus equivalentes em native/tests/editor.rs foram executados no Windows. Apenas estado e limiar de gesto têm correspondência da regra pura. Atalhos e layout continuam parciais por conversões de entradas na fronteira. Isso não valida widgets, interação física ou a PWA.
- [Faceamento](TESTES-FACE.md). Os onze casos Rust exercitam partes de quatro scripts sem test() nominal. Filtrar pelos IDs ARQ do anexo e seus filhos. Conferir separadamente validação completa, fixture, entrada via aplicativo, caminhos, movimentos, simulação e NC. Nenhum GRP herda sucesso do pai.
- [Prévia de trajetórias](PREVIA-RUST.md). Dois vínculos específicos nesta fatia. ARQ-3D7C49FC54F2 é parcial. Os cinco testes em native/tests/path_preview.rs usam movimentos arredondados e categorias fornecidas, com vetores de recorte, fronteiras e limites de amostragem. GRP-EB634D8CA613 tem prova relacionada em vetores isolados. Os 16 IDs AST citados indicam origem ou analogia. Não atestam equivalência de todas as asserções. GRP-E23675AEE053 (NC) e GRP-9E1E7D989DBF (rampa do adaptive3d) continuam como lacunas. As 30 comparações exatas de dados do Faceamento não aprovam o desenho. A comparação visual estrita continua bloqueada por 212 diferenças acumuladas.
- [Grade, bloco e câmera](GRADE-RUST.md). Os três testes Rust em native/tests/guides.rs passaram no Windows. Dois têm vínculos parciais. GRP-42F7F29CD106 cobre somente a orientação da câmera de L26, sem atribuir execução do script zero-axes nem equivalência de G54 ou G-code. Em TST-740364FA016C o caso JS filtrado por grid, stock passou. O recorte Rust compara L34–37 e as coordenadas da aresta de L42. Cor, identidade e invalidação do cache e limites da origem e de fixadores continuam pendentes. O teste de limites vazios ou não finitos é adicional. O comparador tests/parity/guides.cjs não amplia esses vínculos.
- [Projeto de Faceamento](PROJETO-F0.md). ARQ-EBEB0D233A69 permanece como lacuna. O oráculo JS usa outra amostra para conferir a versão 2 e a estabilidade de leitura e regravação relacionadas a L9–10 e L29. Não há novo teste Rust associado nem comprovação dos demais casos de face-project.test.mjs.
- [Unidades e parâmetros](NATIVO.md), [estado do diâmetro](VALIDADE-F0.md) e [falha de instalação](OFFLINE-WASM.md) têm provas relacionadas. A interrupção usou o worker de origem na bancada, com hashes do par JS/Wasm daquele corte. Nova compilação requer repetição. Esses vínculos não substituem os scripts originais.
- Para cada ID registrar o vetor real, pré-condições, entradas, saída esperada, fixture e variante de alvo. Na primeira execução elegível do recorte comparar nomes TAP e subtestes, Cargo por alvo e cfg, assertivas por script, chamadas CLI e skips com os casos registrados. Desdobrar combinações com ID filho e conservar o ID pai. Registrar indisponibilidade e motivo, sem contar o skip como sucesso. Manter evidências por SHA, versão do executável, SO, hardware e resultado de retorno.
- Preservar as suítes antigas. Validar só casos alterados e dependências diretamente afetadas por entrega. Reservar baterias completas para marcos de integração e aceite final. Não fechar um pai sem todos os filhos e variantes aplicáveis. Se houver perda de cobertura ou regressão, bloquear a entrega afetada e manter o caminho anterior. Defeitos históricos permanecem no [backlog separado](BACKLOG.md).
