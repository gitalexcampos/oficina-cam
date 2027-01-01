# F5 · P31 · Conferência do pacote de testemunhas

Em 01/01/2027, no Windows, entrada limpa `74078b33f5dceb9fa9cda77f547a62c0d0d8f91e`.
[Teste próprio](../../../../../tests/parity/f5-p31-evidence-74078b33.mjs),
[medições](P31-CONFERENCIA-74078b33.json) e
[manifesto recebido](P31-CONFERENCIA-74078b33.sha256)
em `b63a7934bee8c0e5b38ad0defea8660173f9fb7b`.

**Conclusão para a [revisão 1](REVISAO-1.md).** As testemunhas reextraídas permitem
reproduzir a separação, a cobertura por faixa e o limite vertical de 0,5 mm sobre
o bruto nominal nas 876 ligações dos 12 pedidos JS. Em 66 delas há material
intacto a cerca de 0,5007 mm da ponta. A revisão precisa preservar as proteções
da grade e decidir se esta captura posterior é admissível. Nenhum caso Rust
qualificado. Continuam as 12 recusas P31 e as dez pendências P24.

## Origem e vínculo

O pacote externo final `teste-zip/P31-EVIDENCIAS-74078b33` foi preservado
integralmente em `artifacts/131/P31-EVIDENCIAS-74078b33/`. O relatório
é `P31-EVIDENCIAS-74078b33.md`, antes chamado `README.md` nos registros.
Os 38 arquivos do manifesto coincidem na origem e na cópia. Com o manifesto
são 39 arquivos e 1.979.679 bytes. SHA-256 do manifesto
`7287cfd1932bd0272b3adf6895e967986a8bb33921094fca40c9210157b6d623`.
Isso fixa a versão examinada. Não autentica o momento nem a autoria da coleta.
O autor informa que a bancada de origem contou os dados sem guardá-los.
Não tratamos a reextração como gravação da primeira rodada, nem repetimos o gerador.

A [referência anterior](P31-TESTEMUNHAS-9c409485.md) contém o vínculo das alturas
ao simulador JS e a identificação das 84 descidas. O teste próprio amarrou a
cada nome de arquivo um ID único, o pedido, os caminhos, as alturas efetivas
e a ordem das seis faces. Só os arquivos `separacao-*` trazem os quatro hashes
no campo `vinculo`. Os arquivos `bruto-*` trazem o ID. Foram associados pelo
manifesto, ID e índices consecutivos, conferidos contra o mesmo movimento.
As árvores de subdivisão só apontam para segmentos existentes de linhas anteriores.
Conferimos inteiros, dimensões, faces, limites baricêntricos, fim de cada intervalo
e o sinal das normais. Os sentidos opostos têm eixos e IDs próprios, com seis
conjuntos distintos de caminhos, alturas, faces e testemunhas. A chave `key`
no JSON identifica esse conteúdo, sem usar o ID como substituto de geometria.

## Conferências realizadas

Após leitura do código, reproduzimos em Node 24.21.0, com acesso de leitura
ao checkout, os três relatórios abaixo. Igualdade das linhas dos logs após
ordenação e remoção dos espaços finais. Conferimos também os resultados de
cada caso, pois os scripts podem imprimir falhas e terminar com código zero.

| Rotina do pacote | Resultado reproduzido |
|---|---|
| `confere-separacao.mjs` | 6.138 trechos, 36.828 normais de corte, 5.256 de ligação e 6.668 intervalos. Todos os 468 negativos recusados. |
| `confere-bruto.mjs` | 876 travessias e 876 posições de entrada. 72 verificações adicionais das 36 diferenças. Nenhuma recusa dos registros íntegros. Todos os 6.816 negativos recusados. |
| `fatores.mjs` | 888 duplas reproduzidas nas duas grades. A grade de transferência pede mais altura em 36 ligações, menos em 548 e a mesma altura em 292. |

- **Separação.** Usamos o resultado com o [π corrigido](DELTA-af404f31.md),
  conferido pelo SHA-256 da cópia local. O código compara o pior vértice da
  face com o pior extremo do segmento por projeção linear e limita o suporte
  da ferramenta. A margem de sobremetal mais 4 µm é vertical. A cobertura por
  intervalos usa uma mesma face e a convexidade entre extremos ou nível e base.
  O teste de ligação contra as faces cobre o segmento. A prova retangular
  abaixo diz respeito ao bruto. As condições de faixa e nível do verificador
  externo conservam seus próprios arredondamentos, sem adotá-los no produto.
- **Bruto.** Para cada quadro da partição o verificador compara o perfil
  mais baixo possível no rápido com o material ainda presente. Quando precisa
  de retirada anterior, exige que uma posição do corte cubra o quadro inteiro,
  usando o canto mais distante. No cone, o cálculo usa os limites de seno
  e cosseno, a reta tangente e o ramo esférico. Os quatro pedidos cônicos
  têm ângulo de 4,18°, raio de 1 mm e corte útil inteiro de 10 mm.
  A verificação cobre o retângulo XY entre extremos com Z constante e a
  descida vertical no destino pelo ponto mais baixo. Só 84 entradas
  têm descida rápida separada. A subida começa no corte e o mergulho é avanço.
  Não se demonstrou interpolação simultânea de Z com XY ou sobrecurso.
- **Diferenças das grades.** Nos 30 movimentos paralelos a um eixo, mudar só a
  célula reproduz o aumento. Nas seis diagonais de esférica em y±, linhas
  15, 30 e 45, o retângulo aumenta a retração em 26 µm isoladamente e a
  célula a reduz em 15 µm isoladamente. Em conjunto a retração sobe 8 µm e
  a entrada baixa 23 µm. Os efeitos não são aditivos. O menor dos 72 limites
  inferiores para essas 36 ligações foi 517 µm. Nenhuma altura foi alterada.

## O que significam os 4 µm

No [JS congelado](../../../../../src/cam/local-links.js#L89-L122) a folga
é de 0,5 mm. A reserva de 4 µm reduz a distância usada no rápido, amplia
a distância exigida da posição de corte anterior e eleva a estimativa do
material que ela deixa. O topo inicial intacto já tem altura própria.
A prova externa de 500 µm não reproduz todas essas operações da grade.
Tampouco há garantia uniforme de 504 µm.

**Teste independente do topo.** Nas 66 travessias que passam sobre o topo
mais a folga, com fresa plana, o teste próprio localizou um ponto do bloco
sob o disco da ferramenta no fim do rápido. Em todas as linhas anteriores,
as duas pontas de cada segmento estão a mais de um raio para o mesmo lado
desse ponto na direção transversal. A interpolação preserva essa separação.
Os rápidos anteriores ficam acima do topo. A superfície nesse ponto permanece
intacta. A diferença vertical está estritamente entre 500,699 e 500,701 µm
usando as coordenadas binárias da referência e os movimentos arredondados.

Exemplo em `x+flat`, ligação 1. Centro XY no modelo aproximadamente
(−0,5146, 8,8005) mm. O ponto (−0,0146, 8,5505) mm fica dentro do bloco e
a menos de 1 mm do centro. O corte anterior, em X ≈ −1,1996 mm, não o atinge.
Em Z, 544 µm de trabalho mais a origem 0,4567 mm e menos o topo 0,5 mm dão
aproximadamente 0,5007 mm. O JSON guarda em `points` o índice da ligação,
X e Y nos eixos do modelo relativos à origem e Z do rápido, em µm.
Esta medição não justifica reduzir a reserva nem indica colisão.

## Limites e próxima decisão

O autor das bancadas também escreveu os verificadores. Reproduzir esses
resultados e verificar os vínculos localmente não substitui o parecer CAM.
Os negativos desta captura adulteram certificados. Não demonstram identidade
das decisões de estoque com o conjunto original de negativos Rust nem
justificam os arredondamentos de `stock.rs`. Faltam o contrato de contato,
as alturas geradas em Rust, a validação do sentido e do material entre faixas,
a interrupção e os testes de integração. Haste e suporte não estão declarados.
Fixação, material fora do bloco, deflexão, desgaste e outras peças ficam fora.

A decisão cabe à manutenção CAM na revisão 1. Não foi localizado canal de
parecer habilitado. O fluxo disponível de revisão de PR exige publicação
e não concede essa autoridade. Apenas o adendo local foi registrado.
Sem avaliação favorável e escopo definido, não executar a comparação
de `link.rs` nem integrar. Mantidos os bloqueios anteriores, B20, B22,
revisão 5, legado e exportação. Sem execução de candidatos Rust ou editor.

## Reprodução local

Com as cópias locais indicadas e a referência de `9c409485`, a partir da raiz
do checkout, este teste só lê dados. Não carrega módulos do pacote.

```powershell
$test = 'tests/parity/f5-p31-evidence-74078b33.mjs'
node --check $test
node --permission "--allow-fs-read=$PWD" $test
```

Para reproduzir as conferências externas, revisar antes os arquivos fixados no
manifesto, a cópia corrigida e os imports da referência. Usamos o mesmo modo
de leitura de Node, `OFICINA` igual à raiz com barras normais e os doze
sufixos de `registros/separacao-*.json`. A partir da raiz, o primeiro script
recebe `bancada-c64a2453` e `registros` do pacote, seguidos dos sufixos.
O segundo recebe `registros` e um sufixo por execução. O terceiro não recebe
argumentos. A primeira tentativa com lista de arquivos individuais parou no
`chdir` para a própria raiz. A execução registrada manteve a leitura restrita
ao checkout, sem permissões de escrita ou de processos filhos.
