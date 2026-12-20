# Dois controladores XYZ na biblioteca de pós-processadores

Estes exemplos são cadastros editáveis para **testes em software**. Cada arquivo reúne os campos e modelos de comando do editor. O cadastro não instala código e funciona sem conexão. Nenhum dos dois foi validado em uma máquina física.

| Cadastro | Seleção de ferramenta | Arco XY | Origens aceitas | Arquivo |
| --- | --- | --- | --- | --- |
| [FANUC 0i-MF Plus](fanuc-0i-mf-plus.ofpost) | Número T e corretor H do mesmo número | G02/G03 com I e J relativos ao início | G54 a G59 | `.nc` |
| [Siemens SINUMERIK 828D](sinumerik-828d.ofpost) | Nome, M6 e aresta D1 | G2/G3 com raio positivo CR | G54 a G59 | `.mpf` |

## Abrir os projetos do pacote portátil

Extraia o ZIP, abra `Oficina-CAM.html` no navegador e use **Abrir projeto** para escolher `FANUC-0i-MF-Plus.ofcam` ou `SINUMERIK-828D.ofcam`. Os dois trazem a mesma peça STEP, um Contorno 2D com T1 e um Paralelo 3D com T2, em G54. Recalcule os percursos, simule e abra **Pós-processar**. Para conferir o programa completo, exporte para um arquivo de texto. A prévia do projeto pode ser abreviada.

Cada projeto carrega uma cópia da revisão usada. É possível abri-lo com a biblioteca vazia. Para testar uma alteração, duplique o cadastro na biblioteca, edite, salve e selecione a nova revisão no projeto. Salvar ou excluir um cadastro por si só preserva a revisão que já estava vinculada.

A duplicação de um pós nativo cria um ponto de partida XYZ editável. Ciclos exclusivos de firmware e macros específicas continuam no pós nativo. Esta versão experimental trabalha com posições XYZ absolutas em milímetros. A configuração dos centros IJK é independente. Os exemplos deste pacote servem apenas para XYZ. Nos cadastros rotativos, o eixo físico suportado gira em torno de X, com uma ferramenta e G54. O modo simultâneo requer avanço inverso G93. O rosqueamento rígido com macho está bloqueado nos pós personalizados.

## Roteiro de avaliação

1. Abra **Pós-processar → Biblioteca de pós-processadores** e escolha um dos dois exemplos já cadastrados. Eles podem ser modificados ou excluídos. Para recuperar um exemplo excluído, use **Importar** e escolha o arquivo `.ofpost` correspondente. Confira as abas de movimentos, ferramentas, coordenadas e sequências antes de salvar na biblioteca.
2. Em **Prévia e testes**, veja os exemplos de retas, arcos, ferramentas e origens. Compare o mesmo arco nos dois cadastros. No FANUC, I e J indicam a posição do centro relativa ao início do arco. No Siemens, CR indica o raio.
3. Duplique um cadastro, altere a numeração de linhas e compare a saída. Desative os arcos, mantendo a conversão em retas, para observar a mudança de interpolação. Uma alteração na formatação não deve deslocar o ponto final.
4. Em um projeto XYZ, escolha o pós personalizado na exportação e verifique o código da sequência. Comece por uma única operação e confira a origem e o primeiro Z seguro. Depois, teste duas ferramentas e duas origens. Para reproduzir os nomes Siemens, use T1 para a fresa reta de 4 mm e T2 para a esférica de 4 mm.
5. Como controle negativo, tente G59.1 no cadastro Siemens ou uma ferramenta cujo nome ainda não esteja definido. A geração deve ser bloqueada. Corrija o cadastro conforme a tabela real de ferramentas e origens. Alterar apenas a extensão do arquivo não converte um dialeto no outro.

Os dois exemplos usam coordenadas absolutas, milímetros, avanços em mm/min e trocas automáticas. Após cada M6, o cadastro restabelece a programação métrica absoluta antes de selecionar a origem e definir o Z seguro. Só há arcos no plano XY. Movimentos incompatíveis exigem conversão validada ou bloqueio. A compensação radial do percurso já foi calculada no CAM. Não acrescente G41/G42 a essas trajetórias.

## Particularidades a conferir

### FANUC 0i-MF Plus

O exemplo pressupõe um centro de usinagem configurado para aceitar `T{tool} M06`, compensação positiva de comprimento com `G00 G43 H{lengthOffset} Z{safeZ}` e cancelamento por G49. Confira o efeito desses blocos na máquina, inclusive qualquer movimento provocado pela troca ou pelo cancelamento. O número inicial de programa é O1001. Verifique se está disponível.

A espera usa `G04 P{dwell}` com P inteiro em milissegundos no sistema de incrementos **IS-B** e avanço por minuto. A unidade de P muda em IS-A e IS-C. Consulte as tabelas do controlador antes de adaptar esse parâmetro. Em coordenadas métricas, o ponto decimal explícito evita ambiguidade de escala.

A [ficha da FANUC para o 0i-MF Plus](https://www.fanucamerica.com/products/cnc/0i-mf-plus) identifica o modelo. A [introdução da FANUC aos comandos de usinagem](https://www.fanuc.co.jp/ja/product/robomachine/article/np202605-09.html) descreve movimentos e origens. O [manual FANUC B-64694EN/01, na cópia disponibilizada pela Fryer](https://www.fryermachine.com/pdf/support/programming/fanuc0i/Fanuc%20Series%200i%20MODEL%20F%20Plus%20Operators%20Manual_B-64694EN_01.pdf#page=75) detalha a interpolação circular na seção 4.4 e os tempos de espera na seção 5.6. O suplemento de centro de usinagem FANUC **B-64694EN-2/01**, seções 2, 5.1.15 e 6, traz a tabela de funções preparatórias e exemplos de T, M6, G43, H e G49.

### SINUMERIK 828D

Use o dialeto nativo Siemens para fresamento. O G710 define a unidade métrica para dimensões e avanços. A pré-seleção pelo nome e a carga com M6 ocupam blocos separados, seguidos da escolha da aresta D1. Verifique os nomes de exemplo `END_MILL_4` e `BALL_4` e a compensação armazenada para cada aresta. O D0 desativa a compensação.

No [manual de programação do SINUMERIK 828D, seção 9.1, página 149](https://support.industry.siemens.com/cs/attachments/109748380/840Dsl_828D_fundamentals_progr_man_0517_en-US.pdf#page=149), G58 e G59 selecionam a quinta e a sexta origens. G505 e G506 estão indisponíveis neste modelo. O cadastro usa G54 a G59. O raio positivo com CR admite até 180°. Este exemplo limita o arco a 120° para evitar a sensibilidade numérica perto de um semicírculo. A parada exata usa G60 G601.

O [manual Siemens 828D, 6FC5398-1BP40-0BA0](https://support.industry.siemens.com/cs/attachments/48013055/PG_0710_en_en-US.pdf) cobre a troca por nome na seção 3.4.3, as origens e unidades nas seções 8.1 e 8.3, os modos de trajetória no capítulo 11 e os deslocamentos axiais na seção 12.3.2. O [manual de programação Siemens A5E40869423, página 196](https://support.industry.siemens.com/cs/attachments/109748380/840Dsl_828D_fundamentals_progr_man_0517_en-US.pdf#page=196) mostra o sinal do raio CR em fresamento.

## Limites dos testes

Para reproduzir a comparação no repositório, execute `node --test tests/auto/postprocessors/custom-dialects.test.mjs`. O teste abre `closed-profile-hole.step`, calcula um Contorno 2D interno e um Paralelo 3D e exporta a sequência em G55. Verifica os 16 quartos de círculo do contorno contra a geometria compensada do CAM, as duas trocas, a retração antes da segunda troca e o encerramento único. Também confere o modo de parada exata solicitado e a rejeição de recursos incompatíveis.

A validação do cadastro verifica a estrutura, as variáveis e os recursos declarados. O percurso vem do motor CAM. A simulação não reproduz a lógica do fabricante para M6, o deslocamento da troca, a medição da ferramenta, a atuação das saídas, a temporização do spindle ou os parâmetros do controlador. A espera de um segundo é ilustrativa. A posição inicial, as folgas reais, os zeros e as transições entre montagens precisam de verificação própria antes de qualquer uso na máquina.
