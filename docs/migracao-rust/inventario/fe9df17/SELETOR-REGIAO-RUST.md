# F3 / F6 · Estado do seletor de detalhe

[Entrada observada](REGIAO-F0.md) · [Cálculo XY](REGIAO-RUST.md) · [Fonte](https://github.com/gitalexcampos/oficina-cam/blob/fe9df17bdc9875d3366f924650b79fb10d4da0c5/src/assembly/assembly-simulation.js#L17-L35) · [Comparação](../../../../tests/parity/region-compare.mjs).

[editor/assembly_region.rs](../../../../native/src/editor/assembly_region.rs) deriva uma atualização de apresentação a partir da simulação, peças e três textos já traduzidos. A seleção pertence à simulação. O módulo não armazena uma cópia dela e não resolve geometrias ou aciona o renderizador. Usa Region do núcleo para o detalhe. Campo inexistente não recebe atualização. Sem peças ou simulação a atualização manda ocultar sem reconstruir o conteúdo anterior. A presença de uma região controla a ocultação de qualidade, independentemente de a peça ainda estar listada. Quando há peças e simulação, listar primeiro o bloco inteiro, preservar a ordem e o nome de cada peça e selecionar o ID corrente. O painel do inspetor pode estar fechado mesmo com as opções preparadas.

## Correspondência

O ID ARQ-994DED7016D0 identifica o arquivo em ARQUIVOS-F0. No [índice de testes](TESTES-F0.csv), o mesmo arquivo usa ARQ-FAB521FA2229. São identificadores de catálogos distintos. Conservar ambos e vincular pelos caminhos e SHA, sem somar seus totais.

- [x] O grupo GRP-0E66DBBEBA3D de [assembly-simulation.test.mjs L87–95](../../../../tests/auto/assembly/assembly-simulation.test.mjs#L87-L95) cobre oito idiomas. A prova adicional compara a chamada real syncAssemblySimulation com o retorno Rust em seis estados por idioma, incluindo pl e zh-TW do mesmo catálogo. Verifica a ausência de atualização, títulos, explicação, distinção do texto de erro, conteúdo, ordem, visibilidade e seleção. Inclui o campo oculto de AST-3F35155E3891 e o aspecto de visibilidade de AST-B67BBE511212. A qualidade numérica não está portada.
- [x] Os 18 registros verificados por hash de REGIAO-F0 fornecem presença da simulação, lista de peças e região. Conferir as saídas JS com as observações de opções, valor, qualidade e explicação quando aplicáveis. Comparar a mesma entrada com o Rust. A etapa calculated tem duas opções prontas e painel fechado. O adaptador não força a abertura do painel.
- [x] Os 11 casos de limites incluem as cinco asserções diretas da origem em REGIAO-RUST e seis complementares. O teste resolve perfis com cutterProfile da referência, inclusive cônicos e em V. O Rust recebe raios resolvidos. Não dar por convertido o cálculo do perfil nem o catálogo de idiomas.
- [ ] Pendente camada egui, integração das traduções, gesto, foco, restauração da câmera pelo motor, grade, remoção, tempo, saída NC e demais condições dos [testes de origem](../../../../tests/auto/assembly/assembly-simulation.test.mjs). Não há validação física ou aceite global. Se a integração não puder respeitar a seleção ou o estado omitido, manter o módulo isolado.

## Reprodução

A partir da raiz da experimental, com Rust, Playwright Core e Edge do ambiente de REGIAO-F0, executar `node tests/parity/region-compare.mjs --web`. O [adaptador compartilhado](../../../../native/examples/support/assembly.rs) acrescenta apenas region e selector aos exemplos compare e web_compare. Seu protocolo tabulado é exclusivo de fixtures controladas. Não carregar entradas de usuários. O teste faz build offline e locked dos dois exemplos. Somente o módulo WASM sem imports é instanciado no Edge isolado. O teste não exercita a aplicação WASM inteira.

Em Windows e Edge 159.0.4402.78, 89/89 comparações passaram em cada alvo. São 74 entradas distintas por alvo. SHA-256 dos casos completos incluindo as expectativas da main `375fc9d5494bdf047f405c6fcf4319ab87993ab1c759e7458296835204c15fe2`. Nenhuma expectativa ou caso original substituído.
