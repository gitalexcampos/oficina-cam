# Revisão 1 · Segunda solicitação para P31

**Adendo em 02/01/2027.** Os doze desbastes foram integrados no editor com revisão independente favorável
com correções, já aplicadas. [Decisões, regras, provas e limites](../F5-LIBERADOS.md). A grade fixa, `parallel.rs`
e `parallel/grid.rs` não mudaram. Exportação bloqueada. O texto abaixo é histórico.

**Adendo em 01/01/2027, evidência `b63a7934`.** A
[conferência local](P31-CONFERENCIA-74078b33.md) reproduziu os certificados
reextraídos para os 12 pedidos, com seis conjuntos distintos. O bruto nominal
está demonstrado a 500 µm para as alturas JS. Nas 36 diferenças, o menor
limite inferior é 517 µm. Em 66 travessias com ponta plana a folga sobre
um ponto intacto é de cerca de 500,7 µm. Manter a reserva nas operações da
grade. Não tomar a prova do bruto como qualificação do cálculo Rust.

**Decisões ainda necessárias da manutenção CAM**

1. Determinar se a reextração posterior vinculada à referência é admissível
   e definir as responsabilidades separadas pela proposta e pela conferência
   de contatos, intervalos e testemunhas após arredondamento.
2. Delimitar os arquivos e o escopo permitido da comparação em teste de
   `link.rs` com as 88 duplas de `x+flat`. Interromper na primeira diferença.
   Os negativos novos são de certificados. Falta demonstrar a equivalência
   das decisões sobre o bruto nos controles Rust e preservar as guardas.

A autorização de produto não decide esses pontos. Não há parecer ou canal
habilitado para encaminhamento externo. O teste permanece pendente. Preservar
as negativas e os requisitos de integração abaixo.

**Adendo de evidência da referência, em `363d1957`.**
[Índice das testemunhas, pares de altura, divergências entre grades e
material faltante](P31-TESTEMUNHAS-9c409485.md). A conferência identifica os
dados de entrada para a revisão. Não houve implementação funcional
ou autorização para integrar. Mantido o pedido original abaixo.

**Situação em 01/01/2027.** Pedido local sobre `c64a2453`, sem autorização
funcional. [Relatório recebido](recebido/P31.md) e [prova independente](README.md).
Escopo restrito aos doze desbastes. Preservar a grade fixa, `rough_refusal`,
as recusas sem prova, o legado e o bloqueio de saída. Sem alteração de
`parallel.rs`, `parallel/grid.rs` ou acesso equivalente por outra interface.

## Decisão de escopo

A manutenção CAM deve decidir quem pode fornecer os intervalos de contato e
suas testemunhas, sem autoridade para aprovar, e quem responde pela conferência
independente por faixa e após quantização. O autor sugere separar
`rough_path.rs` de `rough_proof.rs`. É preciso delimitar o contrato e os
arquivos autorizados antes de implementar. A primeira prova pedida vincularia
`link.rs` a `x+flat` somente em teste e compararia os valores de entrada e
retração dos 88 percursos, que têm 87 ligações entre si. Só prosseguir aos
outros onze se o parecer cobrir esse alcance e houver identidade. Parar na
primeira diferença. O teste ainda não está autorizado.

## Evidência que mudou

- **Tangência.** Com as regras ligadas, `p31/prova/src/lib.rs:53–69` exige
  componente vertical positiva depois da quantização da normal.
  `tool.rs:3–12,25` inclui o aro de contato. Os registros da bancada mostram
  18 violações da regra antiga e zero da nova em 252 posições. O ensaio em
  `tangencia.mjs:5–13` isola a verificação no Windows e contabiliza
  violações acima de 2 × 10⁻⁷ mm. A demonstração é limitada ao ensaio.
- **Movimento.** As contagens dos doze registros individuais conferem com
  [a matriz do editor](../F5-PAINEIS-DADOS.json). Há 888 percursos e 7.026
  pontos. As 876 ligações correspondem a 5.256 pares com seis faces. A
  prova acompanha os dados de altura da referência. Em `p31/comum.mjs:21–33`
  origem, eixos, limites, entradas e retrações ainda dependem da saída JS.
  Não há prova dessas alturas produzidas pelo Rust na operação.
- **Independência.** A verificação foi separada do gerador. O verificador
  reconstrói o perfil a partir das dimensões. A condição de faixa unitária,
  os limites de trabalho e os ensaios de interrupção avançaram. A comparação
  de posições em `doze.mjs` usa JSON. Isso não garante identidade bit a bit
  de todos os campos, por exemplo no sinal do zero.

## Verificação nova do cone

O log `p31-cone.log` informa intervalo de 1,00 × 10⁻⁶ µm e diferença máxima
absoluta de 8,94 × 10⁻⁵ µm para a referência. `p31/cone.mjs:2–4` compara o
segundo verificador em BigInt ao perfil JS. Não mede o Rust diretamente.
A [prova local](../../../../../tests/parity/f5-evidence-c64a2453.mjs)
calculou os pisos de π por `16 atan(1/5) − 4 atan(1/239)`, com 48 termos
por série, escala 2¹⁶⁰, limite dos truncamentos e do primeiro termo omitido.
As duas extremidades do intervalo dão o mesmo inteiro em cada escala.

| Escala | Inteiro no pacote | Piso independente de π vezes a escala |
|---|---:|---:|
| 2⁶⁰, `p31/prova/src/tool.rs` | 3622009729038561421 | 3622009729038561421 |
| 2⁹⁰, `p31/segundo.mjs:8` | 3889103337537244438117614092 | 3889103333003610706726905384 |

Nos quatro pedidos de ponta esférica cônica, o ângulo é 4,18°. A constante
do segundo verificador introduz sozinha mais de 8 × 10⁻¹¹ rad de diferença
na conversão para radianos. Nessa faixa o cosseno é maior que 1/2. A
diferença entre os senos dos ângulos excede 4 × 10⁻¹¹, enquanto a
semilargura declarada em `segundo.mjs:10` é 2⁻⁵⁰, inferior a 9 × 10⁻¹⁶.
O intervalo anunciado não justifica o erro da constante. Não se pode usar
a coincidência dos códigos como segunda prova exata do cone. A observação
não implica colisão ou erro da mesma constante no Rust. Exigir segunda
conferência com limites demonstráveis de ambos os lados da junção, incluindo
o sinal conservador das aproximações. O pacote original permanece intacto.

## Provas em falta

1. Verificar independentemente o bruto restante. Em `stock.rs:19–24,40–55`,
   justificar os arredondamentos do perfil e o fator `999999/1000000`
   também perto da junção cônica. A amostra de 0,08 mm em `bruto.mjs`
   não cobre o contínuo. Em `negativos.mjs:53–56` o retorno 7, relativo
   ao bruto, fica fora da comparação com o segundo verificador.
2. Verificar a sequência de movimentos realmente usada, inclusive a ordem
   dos eixos nos rápidos, o suporte, as descidas, as alturas após projeção,
   o sentido das faixas e o material entre faixas. Excluir representações
   sem prova. O modelo de bloco nominal não prova fixações ou deflexão.
3. Limitar o trabalho da busca em cortes anteriores dentro de cada célula.
   Justificar os limites das testemunhas antes da soma baricêntrica em
   `lib.rs:73–76` e a recusa em erro, esgotamento ou interrupção.
4. Só após decisão favorável, confrontar os doze pedidos e os controles
   do relatório, inclusive as três ferramentas, 5.582 contatos, 1.130
   intervalos, 222 faixas, 21.108 varreduras, as ligações e o controle
   simétrico. Validar no editor Windows e Edge com entradas intactas,
   alteração de camada, saída incompleta, resposta tardia e recálculo.
   Nenhuma prévia gravável pode escapar sem a verificação completa.

Registrar revisor competente, data, SHA, arquivos e condições de cada decisão.
