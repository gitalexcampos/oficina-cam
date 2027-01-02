# F5 · Zero geométrico na reabertura de furação XYZ

Código `7b98a195a76c64c0da16b689029f9b714cf0c608` em Windows. Referência `fe9df17`.
O caso da malha sem fonte STEP descrito a seguir foi resolvido no
[painel de furação em peça única](F5-ZERO-MALHA.md) em `ca8cc0f8`.
A prova histórica de `6704cac1` permanece disponível.
Comparação em `tests/parity/f5/step-zero-panel.mjs` a partir das
peças `through` e `edited` de [furos STEP](F5-FUROS-STEP.md).

## Risco e recorte

O raio da abertura de referência muda de 10 para 11 mm. O centro
continua em (27, 17, 0) mm. Na reabertura de uma operação salva, a
referência JS exige revisão. O painel inicial não mostrou o erro
esperado em `step-zero-radius-pt`. Ver `windows-30.log`.

O painel agora confere a referência de `setup.originGeometry` ao abrir a
sessão. O leitor do projeto valida a estrutura do campo. O leitor STEP
confere um corpo, suas faces, o conjunto de vértices e a fonte presente.
A correspondência de vértices usa a mesma chave de 0,0001 mm de
`stepVerticesMatch`. A referência `hole/rim` exige uma única abertura
superior com o mesmo centro, Z e raio, segundo `reviewOrigin` do JS
(tolerância de 0,000001 mm nesses dados). São critérios de identidade
da seleção. As margens de usinagem continuam intactas.

A operação e as demais linhas do setup devem manter XY personalizado
compatível. O painel conserva a referência local à sessão. A conferência
ocorre no editor antes do pedido e ao receber posição e parâmetros do
resultado. Sem origem confirmada, a operação fica sem prévia e sem salvar.
Não transportar o vínculo no pedido ao worker como autorização.

## Evidências nativas

- `windows-31.log` cobre a primeira versão com 21 cenários.
  `windows-32.log` é a bateria ampliada de 24 cenários. Não somar as duas.
- Em dez roteiros, uma operação entre três linhas de programa, em duas
  ordens e com uma linha desmarcada, foi calculada, salva na sessão, editada
  e calculada de novo. Foram 20 comparações de resultado nos dez idiomas,
  incluindo o centro em G54, com quatro direções do eixo X.
- Treze entradas com referência inválida exigiram revisão na reabertura
  e ao acionar o cálculo. Foram verificados raio, marca de revisão, suporte,
  Z, chave, instância, fonte STEP ausente, XY do setup, tipo, translação,
  centro, corpo e vértice. As mensagens exibidas foram comparadas ao JS.
- A 24ª entrada tem malha sem fonte STEP declarada. O JS conseguiu confirmar
  o furo na malha. Rust recusou com `UNSUPPORTED_OPERATION`. **Diferença
  aberta de P17**, separada dos [22 casos adiados](BACKLOG.md#f5-22).
- O teste de troca de sessão, edição XY e linha desmarcada recusou a
  resposta tardia e a referência divergente. Passou também a regressão
  de seleção de furos STEP. O filtro de `windows-32.log` executou só
  esses três testes. Os nomes precisos dos dois testes de programa
  anteriores constam de [F5-XYZ](F5-XYZ-DADOS.json).

## Reprodução

Usar a [árvore isolada](F5-PROGRAMA-T.md#reprodução) no código indicado
com os [arquivos de XYZ](F5-XYZ.md#conferência-e-reprodução).
As seis fontes pendentes de P24 ficam fora da compilação. Conferir espaço,
memória, cota e destino efetivo. Sem mudança de dependências ou licenças.

```powershell
cargo test @ui --test operation_editor -- step_zero_ xyz_step_holes --test-threads=1
node tests/parity/f5/panels.mjs step-zero step-holes setup-centers setup-clearance
```

Os registros ficam em `artifacts/131/setup-9e2fa0a5`.
A primeira compilação WASM `operation16.log` foi interrompida por falta de
espaço em C. Não gerou `panel16` ou prova no navegador. O disco chegou a
zero bytes livres em 02/01/2027 às 02h56 BRT e voltou a ter espaço sem
limpeza manual. Não repetir em paralelo com outras compilações.

SHA-256 dos registros de 02/01/2027, na ordem das tentativas.

```text
C8AC018ADE6C9A136C3F19B0F96065730E04A3FD20058AE2C0B50A758139EA5F  windows-30.log
FABA970C71732C0FA037F180CEBE64237640257AB9F85D6CD91D2C75D94A3DB2  windows-31.log
F0468659C65F73F7C358EBE6EC498CFCF43138D35EC9009B46620732A844D337  windows-32.log
A8E800F13F9C790A0803F5C60D7AAA2B010FBCC5C13D5BF741606B5EB9E7A085  operation16.log
```

## Complemento em Edge/WASM

[Verificação conjunta dos dois grupos](F5-ZERO-LADOS-DADOS.json), painel
de `6704cac10de2fd4fcb802e5ea254f01ad48639ab`. O componente em `panel17` usou o cálculo já
compilado em `panel14`. Os 24 cenários de P17 no navegador conferiram
20 respostas com 40 pontos e 14 recusas. Treze eram esperadas pelo JS.
O caso de malha sem fonte STEP continua pendente. Dois controles
negativos adicionais alteraram a posição X ou o parâmetro Y na resposta
do worker real em 0,001 mm. Ambos resultaram em `INVALID_PATH`, sem prévia
ou gravação.

As duas provas de referência de `tests/auto/geometry/origin-holes.test.mjs`
passaram em `zero-js-reference.log`. A primeira confere o furo STEP
posicionado. A segunda exige borda circular, paredes fechadas e interior
livre na malha. No JS, `originHoles` usa `verifiedMeshBores` apenas para
a peça sem fonte STEP ou a instância sem STEP. Uma fonte STEP inválida não
permite recorrer à triangulação. Preservar essa distinção ao portar o caso
aberto. A bateria de referência não comprova a implementação em Rust.

Executar `node tests/parity/f5-zero-lados-check.mjs` com as referências
de `fe9df17`. A opção `--local` confere os hashes originais e os registros
das execuções nos dois alvos em `artifacts/131/setup-9e2fa0a5`.

## Limites

A prova não cobre a restauração no cliente completo, o gesto de escolher
outro zero, a validação de todos os tipos de referência, rotações,
montagens, estoque, simulação ou saída NC. O recorte cobre furação XYZ
em uma peça STEP original. Continua obrigatória a revisão quando o
vínculo não for confirmado. F5 permanece aberta.
