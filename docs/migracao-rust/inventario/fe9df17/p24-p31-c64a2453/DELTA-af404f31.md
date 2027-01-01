# F5 · Correção numérica do verificador e comparação dos tetos

Em 01/01/2027, Alex pediu corrigir diretamente a evidência de P31 e conferir
o limite de P24 sem modificar o produto. Partimos de
`af404f31d41c517c845fb214e8357366dcfba8ea`. A [medição completa](DELTA-af404f31.json)
identifica fontes, testes, hashes e resultados. Os 84 arquivos do
[manifesto anterior](recebido/HASHES.sha256) permanecem intactos.

## P31 · Correção aplicada na cópia

A cópia local `artifacts/131/af404f31-p31/segundo.mjs.txt` conserva todo o
texto de `p31/segundo.mjs` e tem uma única substituição na linha 8.
Em unidades de 2⁻⁹⁰ o valor anterior era `3889103337537244438117614092`.
O piso correto de π nessa escala é **`3889103333003610706726905384`**.
O [teste P31](../../../../../tests/parity/f5-cone-proof-check.mjs) calcula
esse inteiro, verifica o SHA-256 das duas versões e pode reconstruir a cópia
sem sobrescrever dados. O arquivo de referência não foi alterado.

Apenas as linhas 4–5, 7–13 e 19–21 da fonte identificada por hash foram
avaliadas após leitura. Elas contêm conversões, trigonometria, perfil e
o teste de inclusão de um ponto. Foram executadas isoladamente, em memória,
sem importar o pacote, seu gerador, o executável, o WASM ou o programa
principal. A extensão `.txt` guarda o restante como dados para auditoria.
A revisão estática independente conferiu as hipóteses e unidades da prova.

### Variação medida

| Medição em 1.999 perfis de `p31/cone.mjs` | Original | Com π corrigido |
|---|---:|---:|
| Intervalo do raio externo nominal contém todo o intervalo independente | 0 | 1.999 |
| Limite inferior acima do raio nominal demonstrado | 1.999 | 0 |
| Intervalos de seno, cosseno, tangência e junção contêm a referência independente, cada um | 0 | 1.999 |
| Maior diferença absoluta do limite superior nominal para o JS, em µm | 8,84046 × 10⁻⁵ | 1,44936 × 10⁻¹⁰ |
| Maior diferença com o aro de contato incluído, em µm | 8,94046 × 10⁻⁵ | 1,00015 × 10⁻⁶ |

A fórmula independente usa o raio da ponta R, o corte útil H e o semiângulo
θ. O raio externo é `(R + (H − R) sen θ) / cos θ`. Para as amostras,
`H > R` e `0 < θ < 45°`. Os valores binários de entrada são convertidos
exatamente. A identidade de Machin limita π em 2⁻¹⁶⁰. A série direta em
radianos propaga os intervalos para fora e inclui o resto alternado. A cópia
usa a série no ângulo reduzido e dez duplicações. Para os intervalos internos
de tangência e junção, o teste recompõe as extremidades complementares a partir
das expressões da fonte. O raio nominal é medido descontando do aro superior
a faixa de contato `floor(2⁷² / 999999) / 2⁷²` µm. A faixa não foi modificada.
O JS é uma segunda comparação numérica. O limite superior nominal menos o
raio JS foi positivo em todos os perfis.

Nas quatro entradas cônicas de 4,18° o limite inferior diminuiu cerca de
7,75729 × 10⁻⁷ µm. Em cada uma, um ponto sintético à altura do corte útil
entre os dois limites inferiores fica comprovadamente fora do cone. A
função de inclusão antiga o considerou dentro. A corrigida o recusou.
Os dois controles junto ao novo limite também conferiram. Os parâmetros
das oito ferramentas planas ou esféricas produziram perfis idênticos nas
duas versões. Essa prova pontual não demonstra falha em um percurso real.

**Limite da prova.** A cópia corrige o defeito específico da constante. Os
registros fornecidos trazem contagens, sem o conjunto completo das testemunhas
de face, de cobertura e de ligação usado pelo segundo verificador. Não
reconstruímos esses dados nem geramos candidatos. Não há nova comparação
integral dos 12 desbastes. A [revisão 1](REVISAO-1.md) continua necessária
para definir o contrato de geração dos intervalos e autorizar o ensaio de
alturas Rust em `x+flat`. Permanecem a verificação independente do bruto,
o restante dos controles e a validação no editor.

## P24 2A · Dois limites distintos na mesma proposta

O [teste P24](../../../../../tests/parity/f5-circle-cap-check.mjs) vincula a
[tabela original](recebido/P24-2A.md) e os dois arquivos de cálculo recebidos
a seus hashes. A tabela declara **4,000 µm** para a sobra bruta. A ressalva de
0,001 nm explica a soma de 1 pm usada em `p24/prova/src/lib.rs:173` e
`p24/segundo.mjs:47`. Ambos aplicam **4,000001 µm**. O teste compara as duas
interpretações. Nenhum desses limites foi introduzido como critério do produto.

| Propriedade nos seis pedidos JS | Medição |
|---|---:|
| Posições brutas, contando repetições | 7.064 |
| Acima de 4,000 µm e dentro de 4,000001 µm | 2.327 |
| Posições XY distintas por perfil entre as que mudam de classificação | 179 |
| Acima de 4,000001 µm | 0 |
| Acima do teto final proposto de 4,707108 µm | 0 |

As distâncias quadráticas usam coordenadas inteiras exatas com escala
`2⁷² × 10⁹` por mm. A comparação inclui os limites e testa uma unidade
a cada lado. A raiz inteira fornece intervalos de largura 10⁻²¹ mm para
as medições de raio, sem participar das decisões. Na tabela JSON,
`excess21` mede o excesso sobre 5,004 mm, `maxGridStock21` mede a sobra
sobre 5 mm e `index` usa linha e ponto a partir de zero.

- O maior excesso bruto está em `continuous`, linha 2, ponto 11,
  no intervalo [3,365941 × 10⁻¹⁵, 3,365942 × 10⁻¹⁵) mm.
- A maior sobra na grade foi [4,664108650116827554,
  4,664108650116827555) µm, igual nas seis variantes. A transformação
  de trabalho do JS foi exata nos dois eixos dessas posições. Cada erro
  de grade ficou limitado a 0,5 µm por eixo.

Os dois tetos brutos, somados a √0,5 µm, ficam abaixo de 4,707108 µm.
A interpolação linear entre extremos respeita o limite de deslocamento por
convexidade da norma. Assim, o teto final não distingue as interpretações.
A diferença de classificação bruta existe nas seis variantes e não demonstra
colisão ou violação da margem mínima. Não houve proposta de tolerância.

**Parecer necessário.** A manutenção CAM deve definir em B22 se o teto de
sobra é uma exigência sobre o ponto binário armazenado ou sobre a construção
geométrica nominal, como prová-lo sem relaxar a proteção e como aplicar D1
e D2 antes e depois da quantização. Se valer o teto literal sobre os pontos
binários, manter os seis resultados JS bit a bit não o satisfaz. A
[revisão 5](REVISAO-5.md) ainda precisa delimitar e autorizar a primeira
comparação isolada de `multiple`. Nada aqui autoriza 2B ou modifica D3 e D5.

## Reprodução

Usar Node 24.21.0 na raiz do checkout, com o pacote original preservado em
`artifacts/131/p24-p31-c64a2453`. Sem dependências novas. As duas verificações
abaixo são somente de leitura.

```powershell
node --permission "--allow-fs-read=$PWD" tests/parity/f5-cone-proof-check.mjs
node --permission "--allow-fs-read=$PWD" tests/parity/f5-circle-cap-check.mjs
```

Para recriar o arquivo de comparação local, usar somente o destino indicado.
Se já existir, o teste exige conteúdo idêntico.

```powershell
$dest=Join-Path $PWD 'artifacts/131/af404f31-p31'
if (!(Test-Path -LiteralPath $dest)) { New-Item -ItemType Directory -Path $dest }
node --permission "--allow-fs-read=$PWD" "--allow-fs-write=$dest\segundo.mjs.txt" tests/parity/f5-cone-proof-check.mjs --save-copy
```

Nenhuma ação do editor foi modificada. Não foram repetidos os testes do
painel ou das recusas do [checkpoint anterior](README.md). Permanecem as
22 divergências, B20, as revisões pendentes e o bloqueio de exportação.
