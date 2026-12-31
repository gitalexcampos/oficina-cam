# F0 · Quatro controles sem ID no portátil

[Main de referência](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Coletor](../../../../tests/parity/selectors.cjs) · [Lacunas anteriores](EXTRA-F0.md)

**Os quatro controles foram encontrados pelo seletor contextual e acionados nos três formatos.** Todos tiveram foco e eventos de alteração confiáveis. No lote final, o centro do seletor de rolamento teve hit apenas no clássico. A evidência de teclado nos tablets não fecha a pendência de toque. A referência permanece sem aceite de paridade Rust.

## Identidade e alcance

C representa 1440 × 900 com mouse. H corresponde a 1024 × 768 e V a 768 × 1024 com toque emulado. Edge 159.0.4402.78, Node v24.21.0, locale pt-BR, DPR 1 e teclado automatizado nos três perfis. Cada coluna identifica os perfis com pelo menos uma observação, independentemente do estado em que ocorreu. O hit mede se o centro da caixa atinge o controle ou um descendente. Não comprova ativação.

| Referência | Seletor no diálogo | Papel e nome acessível | Montagem | Caixa | Hit | Papel e nome conferidos | Foco | change confiável | pointerdown confiável |
|---|---|---|---|---|---|---|---|---|---|
| `UI-9C2F12754420` | `#rotary-nc-preview input[name="reverse"]` | checkbox · Inverter rotação | CHV | CHV | CHV | CHV | CHV | CHV | CHV |
| `UI-624D3365A818` | `#rotary-nc-preview input[name="seek"]` | slider · Percurso | CHV | CHV | CHV | CHV | CHV | CHV | CHV |
| `UI-1B5D22A21A43` | `#rotary-nc-preview input[name="paths"]` | checkbox · Percurso | CHV | CHV | CHV | CHV | CHV | CHV | CHV |
| `UI-261C5386881D` | `dialog.form-editor select[data-f="bearing"]` | combobox · Rolamento | CHV | CHV | C | CHV | CHV | CHV | — |

As quatro entradas retornaram `id=""` e uma única correspondência por diálogo. Nos estados com caixa, o seletor contextual coincidiu com uma correspondência por papel e nome acessível exato na consulta de acessibilidade do Playwright. O rolamento oculto na aba de perfil não apareceu nessa consulta. Há 9 estados da prévia e 5 do editor em cada formato. Os arquivos ARIA registram a árvore por estado. Não houve teste com leitor de tela, teclado virtual, caneta ou hardware físico.

## Prévia rotativa somente leitura

Entrada pela faixa Simular → Visualizar NC rotativo → Abrir G-code. O seletor de arquivo do diálogo recebeu em memória a constante `basic` de [external-nc.test.mjs L14](../../../../tests/auto/rotary/external-nc.test.mjs#L14), sem gravar um arquivo NC. Diâmetro 20, comprimento 30, origem axial ao centro e Z na superfície. Ferramenta da biblioteca de exemplo `T1 · Ø4 mm · Topo reto Ø4 · corte 15 mm`. O botão Visualizar pertence ao [leitor local](../../../../src/cam/rotary/rotary-external-nc-view.js#L217) e apenas cria a simulação dessa entrada. Não foram solicitados pós-processamento, geração, comunicação de máquina ou exportação.

1. Na abertura, Inverter rotação está desmarcado e Percurso marcado. O controle de posição está desabilitado em 0, intervalo 0–10000, passo 1. Visualizar e Reproduzir estão desabilitados.
2. Depois da leitura e da prévia, Tab chega ao controle de posição. End move para 10000 e o estado informa 100%. Home volta a 0 e o estado informa 0%. O foco foi conferido antes de enviar as teclas.
3. Clique ou toque no centro do controle gera alteração de valor. As diferenças observadas abaixo são do ensaio de entrada por coordenadas. A indicação arredondada de 50% não substitui o valor exato.

| Formato | Valor do controle | Estado da simulação após o gesto |
|---|---:|---|
| C | 5000 | Linha 4 · G1 F200 °/min · 50% · 43.72 mm³ · Δ 0.125 mm |
| H | 5000 | Linha 4 · G1 F200 °/min · 50% · 43.72 mm³ · Δ 0.125 mm |
| V | 4999 | Linha 4 · G1 F200 °/min · 50% · 43.71 mm³ · Δ 0.125 mm |

4. Clique ou toque em Percurso desmarca a opção sem desabilitar o controle de posição. Espaço restaura a opção. Inverter rotação marcado limpa a prévia, esvazia a mensagem e desabilita reprodução e posição. Desmarcar com Espaço mantém a posição desabilitada. O botão de fechar remove o diálogo.

Referências no [código do visualizador](../../../../src/cam/rotary/rotary-external-nc-view.js#L89), em especial L101, L106–107, L140–149, L194–199 e L216–230.

## Perfil personalizado e rolamento

Entrada pela biblioteca de ferramentas → Nova → tipo `form` → editor de perfil → Montagem. O perfil é temporário. Ao final foi usado Cancelar, sem aplicar perfil ou salvar ferramenta. [Controles](../../../../src/ui/form-assembly.js#L13) e [sincronização](../../../../src/ui/form-assembly.js#L52).

| Estado | Valor e interação | Efeito conferido |
|---|---|---|
| edge | Seletor montado e oculto | Sem caixa e sem correspondência por papel e nome. |
| mount | `""` · Sem rolamento | Aba Montagem pressionada. Campos de dimensão ocultos e referência de rolamento desabilitada. |
| upper | `upper` · Superior, com seta para baixo | Dimensões exibidas, referência habilitada e aviso de dados ausentes. |
| lower | `lower` · Inferior, com seta para baixo | Dimensões exibidas, referência habilitada e mesmo aviso. |
| none | `""` · Sem rolamento, com Home | Dimensões ocultas e referência desabilitada. O aviso desaparece. |

Mensagem literal verificada nas duas posições sem dimensões preenchidas.

> Confira o diâmetro e a altura do rolamento e sua posição acima ou abaixo do corte.

### Achado preexistente para o backlog separado

**Sobreposição em Montagem · impacto alto para edição por toque no estado observado, sem efeito de usinagem demonstrado.** No tablet horizontal, a tentativa de tocar o centro da aba Montagem foi interceptada por `.fm-tools` na seção de desenho. Evidência exploratória em `artifacts/131/selectors/reference/tablet-bearing-failure.png`, SHA-256 `8f399c03f4d03b211258474ca6b648ed6ef679970ecdaeb2bf2fb3efb0748d5d`. Essa tentativa não integra as contagens finais.

No lote final, a aba horizontal tinha caixa x=513,984375, y=243,09375, largura 468,640625 e altura 44. O centro atingiu `.fm-tools`. No retrato, o centro inicial atingiu `label.fm-inline`. Os dois estados estão em `tablet-bearing-edge.json` e `portrait-bearing-edge.json`, campo `mountHit`. O teste usou Tab até a aba e Espaço nos dois tablets, sem alterar CSS, forçar clique ou atribuir foco diretamente. No clássico, o centro atingiu o botão e houve clique. Um ensaio exploratório anterior em retrato conseguiu abrir por toque. O resultado depende do estado e da rolagem. Permanecem pendentes a repetição física e o alcance em outras posições. Nenhuma correção foi feita.

## Evidências, integração e reprodução

Somente `artifacts/131/selectors/measured/` integra este lote. Seis contextos descartáveis, dois por perfil, 42 capturas e 126 hashes de PNG, JSON e ARIA verificados. Os contextos foram abertos offline com service workers bloqueados e downloads desabilitados. Nenhuma requisição HTTP(S) registrada pelo interceptador, nenhum erro de página, download ou diálogo inesperado de navegador. Não se usaram perfis nem arquivos de usuário.

- HTML portátil SHA-256 `39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49`
- Entrada sintética em memória SHA-256 `0ff89146964433252e210c075bcd08bdf2255dea5e1487cf83d64b45a6109199`
- Coletor UTF-8 sem BOM, LF e um único LF final, SHA-256 `e1f24a8c42d3933cc47c345b9518692e9e18b2f0f3bf3af2c89460f048a1c956`
- `report.json` SHA-256 `a44802255cea291c7a95316988b24107f2d76b94714f6e4417cfbca60a5c115c`

Executar na raiz, com `NODE_PATH` absoluto para `artifacts/test-tools/node_modules` e `CAM_BROWSER` para o Edge local, usando `node tests/parity/selectors.cjs repeticao01`. Escolher uma pasta nova a cada repetição. O coletor verifica a referência do código e o hash do portátil.

Para integrar, preservar cada chave `UI-…` e o seletor da matriz em um grupo de controles sem ID. Não usar a string vazia como chave nem transformar o atributo name ou o rótulo em ID. Em `runs[]`, conferir `mode`, `kind`, `status=observed`, `errors=[]` e `blocked=0`. Em `steps[]`, verificar `name` e `hashes.json/png/aria`. Associar `observed[].ref` aos eventos `events[].ref`, exigindo unicidade do seletor, diálogo correto e ação confiável observada. Preservar `box`, `rect`, `hit`, `focused`, `accessibleMatches`, `disabled`, `checked`, `options`, valores e limites sem inferir equivalência entre eles. `mountRoute` identifica como a aba foi aberta. `centerValue` identifica o resultado do gesto na barra.

As colunas a seguir mostram os primeiros 16 caracteres dos hashes PNG. O relatório contém o SHA-256 completo para cada artefato. O nome-base recebe o prefixo `classic-`, `tablet-` ou `portrait-` antes da chave e os sufixos `.png`, `.json` e `.aria.txt`.

| Chave | C | H | V |
|---|---|---|---|
| `viewer-initial` | `9300ad80b6bdafbe` | `769b2ec345853acf` | `1a5a8027ab037358` |
| `viewer-preview` | `6c0588d64ab0a0a6` | `961760966adcb827` | `79a29bbf9c4d1947` |
| `viewer-end` | `f3a111e0f9f3859d` | `7732cb62fd684ed2` | `aa7991d0ec444dca` |
| `viewer-home` | `4d24770d29ca0ee8` | `4fb6e195315a0684` | `51a5fe8eacfd5e2f` |
| `viewer-center` | `47273114590bb5f6` | `a35829793c1d7358` | `1e744a0c854eb099` |
| `viewer-paths-off` | `3a12ad7691480b1b` | `bed29f0a3c18e70c` | `706a45c918cdb4dc` |
| `viewer-paths-on` | `abe6b12e9981152d` | `b542efd025dae4c1` | `fa42852fd5024e1f` |
| `viewer-reverse` | `ab522b2fd765cffc` | `c0bbc5bbcc296e22` | `b960286b6a503728` |
| `viewer-reset` | `aba74c78213f6882` | `12707e8da137a8df` | `4bc8d860f55adcc3` |
| `bearing-edge` | `ac35c9d132a322a6` | `eeed8ffcf74c0a88` | `e43d61bff234c3b7` |
| `bearing-mount` | `f6c04d35d177e22d` | `53ab091831adee37` | `224a671adaad4446` |
| `bearing-upper` | `01bdf9e23ce32251` | `1acb8ff990f3cc24` | `54a62236ced3e46f` |
| `bearing-lower` | `62c787f5a0730828` | `70b8c31a0244a7e4` | `54a62236ced3e46f` |
| `bearing-none` | `0652a9527cde9e42` | `85bf9bd601f4fffb` | `f90eb1c7dcabd1cc` |

## Confirmações fora da execução

`rotary-output-ddcs-ack` e `rotary-output-ack` continuam pendentes. A [rota de saída](../../../../src/application/local-output.js#L303) consulta o [guardião rotativo](../../../../src/cam/rotary/rotary-guards.js#L157), que pode prosseguir sem diálogo quando não existem aviso e DDCS. As provas de navegador de saída envolvem preparo de modelo, máquina, operações e pós. Não há uma rota universal apenas de inspeção a partir do exemplo inicial. O coletor não abriu essa rota, não marcou aprovações e não contornou nenhum bloqueio. Nenhum dos três elementos de confirmação apareceu nas 42 capturas.
