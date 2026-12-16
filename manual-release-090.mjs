export const release090Chapters = {
  "pt": [
    {
      "id": "novidades-090",
      "title": "O que mudou na versão 0.90",
      "summary": "A barra agora agrupa Ferramentas, Presets e Máquinas. Os grupos Desbaste 2D, Entalhe em V e Simular dão acesso às ações relacionadas.",
      "html": "<p>No Windows, o instalador registra a extensão .ofcam. Ao abrir outro projeto pelo Explorer com o aplicativo em execução, ele abre em outra aba. O Windows pode pedir a escolha do aplicativo padrão.</p><p><a href=\"https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.90.0\">Ver as notas da versão</a></p>"
    },
    {
      "id": "contorno-3d-z",
      "title": "Contorno 3D em Z (experimental)",
      "summary": "Use para acabamento de paredes íngremes previamente desbastadas. A fresa esférica segue curvas de nível em alturas sucessivas.",
      "html": "<p>Em Geometria, selecione uma cavidade, delimite a região ou selecione faces STEP compatíveis. Ajuste a inclinação (0° para plano, 90° para parede vertical) e confira o destaque. Confirme o desbaste prévio, ajuste alturas, passo vertical, tolerância e sobremetal. Confira trechos abertos e regiões inacessíveis antes de exportar.</p>{{screenshot:z-contour}}"
    },
    {
      "id": "crista-constante",
      "title": "Crista Constante (experimental)",
      "summary": "Acabe superfícies suaves com uma fresa esférica. O espaçamento varia para aproximar a crista-alvo entre as passadas.",
      "html": "<p>Selecione a região, confira inclinação e alturas e confirme o desbaste prévio. Defina a altura de crista-alvo em milímetros. Compare o percentil 95 e o máximo estimados, a cobertura e as áreas omitidas. Revise a transição se combinar com Contorno em Z.</p>{{screenshot:scallop}}"
    },
    {
      "id": "entalhe-v",
      "title": "Entalhe em V",
      "summary": "Grave áreas vetoriais fechadas com profundidade variável em função da largura local e da geometria da fresa em V.",
      "html": "<p>Importe DXF, SVG ou vetores preparados de uma imagem. Selecione as regiões preenchidas e confira os vazados. Ajuste ângulo, diâmetro da ponta, corte útil e profundidade máxima. Simule os detalhes estreitos e o fundo das áreas mais largas.</p>{{screenshot:vcarve}}"
    },
    {
      "id": "gravacao-linha",
      "title": "Gravação em Linha",
      "summary": "Siga o centro de traços vetoriais com profundidade definida, inclusive em cadeias abertas.",
      "html": "<p>Abra a seta do Entalhe em V e escolha Gravação em Linha. Selecione cadeias inteiras ou segmentos em Geometria. Em junções, clique longe do vértice. Confira a profundidade a partir do topo do bloco e as retrações entre traços separados.</p>{{screenshot:trace}}"
    },
    {
      "id": "photo-vcarve",
      "title": "Photo V-Carve",
      "summary": "Use o brilho de PNG ou JPEG para modular a profundidade dos sulcos de uma fresa em V.",
      "html": `<p>Em <strong>Importar modelo</strong>, abra um PNG ou JPEG e escolha <strong>Photo V-Carve</strong>. Ajuste o recorte, a largura em milímetros e o ângulo das linhas. Selecione a fresa em V e confira o contraste e a inversão dos tons.</p>
<h2 id="photo-perfis">Escolher o perfil</h2>
<ul>
<li><strong>Clássico</strong> mantém o cálculo dos projetos antigos.</li>
<li><strong>P1 Equilibrado</strong> começa com passo de 0,90 mm entre linhas e profundidade máxima de 0,545 mm.</li>
<li><strong>P2 Detalhes</strong> aproxima as linhas para preservar detalhes finos. Começa com passo de 0,80 mm e profundidade máxima de 0,455 mm. Tende a exigir mais entradas da fresa.</li>
</ul>
<p>P1 e P2 corrigem os tons pela largura do sulco que a fresa produz. Experimente o filtro suave para reduzir ruído e confira se os detalhes continuam visíveis.</p>
<h2 id="photo-reserva">Manter material entre os sulcos</h2>
<p>A largura do sulco é <strong>W = diâmetro da ponta + 2 × Z × tan(ângulo total da fresa / 2)</strong>, com Z expresso como profundidade positiva. Para manter a reserva entre sulcos, trave o passo e limite Z ou trave Z e aumente o passo mínimo.</p>
<p>A reserva desejada começa em 0,10 mm. Ajuste as hipóteses de erro em Z (+0,04 mm), diâmetro adicional (+0,02 mm) e margem numérica (0,002 mm). No P1 inicial, com fresa de 60° e ponta plana de 0,10 mm, a reserva estimada nessas condições adversas é de <strong>0,103 mm</strong>. A medida real pode variar.</p>
<h2 id="photo-previa">Conferir e editar</h2>
<p>Compare lado a lado a foto colorida ou a grade de luminância com a prévia em madeira. Para ver a área coberta pela fresa, escolha a cobertura do envelope em tons de cinza. Amplie e arraste a prévia para inspecionar as bordas. O branco pode ser atingido por um sulco vizinho. Ative a proteção das transparências para preservar as células transparentes da grade.</p>
<p>Meça a fresa real, confira a montagem, <a href="#simulacao">simule o percurso</a> e faça um teste em um retalho do mesmo material. Para rever os ajustes, clique na operação na árvore.</p>
{{screenshot:photo}}`
    },
    {
      "id": "preparacao-imagens",
      "title": "Importação e preparação de imagens",
      "summary": "SVG mantém os vetores. PNG e JPEG podem virar vetores, sulcos Photo V-Carve ou um modelo de relevo.",
      "html": `<p>Em <strong>Importar modelo</strong>, abra um PNG ou JPEG e escolha <strong>Vetorizar desenho</strong>. Recorte a imagem e confira a largura em milímetros. A grade limita o lado maior em pixels. A largura define o tamanho da peça.</p>
<h2 id="vetor-desenho">Logos e desenhos</h2>
<p>Em <strong>Logo ou desenho</strong>, use a preparação <strong>Original</strong> para arte limpa. Em uma folha fotografada com sombras, experimente <strong>Papel adaptativo</strong> para separar a tinta do fundo em cada área. <strong>Limiar automático</strong> sugere um valor para a imagem inteira. Para ajustar o limiar à mão, volte a Original.</p>
<ul>
<li><strong>Bordas</strong> delimitam as áreas fechadas para <a href="#entalhe-v">Entalhe em V</a>. Comece com <strong>Original</strong> em imagens preto e branco. Compare <strong>Fiel</strong> nas curvas com tons intermediários ou <strong>Compacto</strong> para reduzir a quantidade de segmentos. Confira se as aberturas das letras continuam visíveis.</li>
<li><strong>Linha central</strong> segue o meio do traço de uma assinatura para <a href="#gravacao-linha">Gravação em Linha</a>. Compare a versão <strong>Original</strong> com a <strong>Ajustada</strong>, que tenta recentralizar o traço usando as duas bordas. Inspecione as junções e as pontas antes de remover ramificações curtas.</li>
</ul>
<h2 id="vetor-foto">Fotografias</h2>
<p>Escolha <strong>Foto: simplificar antes</strong> e selecione <strong>Misto</strong>. A opção <strong>Vetorizar tons claros</strong> vem marcada. Desmarque-a para vetorizar os tons escuros. Cada perfil mantém a última escolha.</p>
<p>Comece com a grade de 384 px, corte de resposta 6,5 e limpeza 10. Aumente o corte para descartar marcas fracas. A limpeza pode eliminar manchas e fechar pequenos vazios. Se o fundo competir com o assunto, clique em <strong>Definir foco</strong> e demarque o detalhe que quer preservar. Use <strong>Limpar foco</strong> para desfazer a seleção ou <strong>Restaurar Misto</strong> para voltar aos ajustes iniciais.</p>
<ul>
<li>Use <strong>Faixas finas</strong> para separar detalhes como as penas de uma ave. <strong>Contraste local (OpenCV)</strong> destaca marcas mais escuras que a vizinhança. Em <strong>Redução de tons</strong>, escolha a faixa que deseja entalhar. <strong>Quatro tons em camadas</strong> serve apenas para visualização.</li>
<li>Em <strong>Trace</strong>, compare os traços leves, equilibrados e detalhados. Eles seguem mudanças de brilho. Um traço largo pode produzir duas linhas. Para criar sombras com linhas paralelas, escolha <strong>Hachuras tonais</strong>. Confira o comprimento e a quantidade de entradas antes de diminuir o espaçamento.</li>
</ul>
<h2 id="vetor-conferencia">Conferir e editar a vetorização</h2>
<p>Veja o original e o resultado lado a lado. Use o zoom, a sobreposição e os vértices para conferir furos, ilhas e detalhes estreitos. Para desenhos complexos, use <strong>Comparar versão para Entalhe em V</strong>. A alternativa usa uma grade menor e pode perder detalhes. Ela só substitui o desenho ao clicar em <strong>Aplicar alternativa</strong>. A estimativa depende da fresa e dos parâmetros de inspeção e não garante que o percurso será gerado. Calcule e simule a operação para confirmar o percurso.</p>
<p>O arquivo .ofcam guarda a imagem original e os ajustes. Para revê-los, clique em <strong>Editar vetorização</strong> no painel <strong>Modelo</strong>. Se alterar os vetores, confira as seleções e recalcule as operações antes de simular ou exportar.</p>
<p>Em Relevo, configure escala e altura. O mapa de alturas usa o brilho e o alto-relevo estima profundidade localmente. Revise o resultado e programe o acabamento com Paralelo 3D.</p>`
    }
  ],
  "en": [
    {
      "id": "novidades-090",
      "title": "What’s new in 0.90",
      "summary": "The toolbar now groups Tools, Presets and Machines. The 2D Roughing, V-Carve and Simulate groups expose related actions.",
      "html": "<p>On Windows, the installer registers the .ofcam extension. Opening another project from Explorer while the app is running opens it in a separate tab. Windows may ask you to choose the default app.</p><p><a href=\"https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.90.0\">Read the release notes</a></p>"
    },
    {
      "id": "contorno-3d-z",
      "title": "Z-Level 3D Contour (experimental)",
      "summary": "Finish previously roughed steep walls with a ball nose following successive Z levels.",
      "html": "<p>In Geometry, select a cavity, bound the area, or select compatible STEP faces. Set the slope range (0° is flat, 90° is vertical) and check the highlight. Confirm prior roughing and set heights, maximum stepdown, tolerance and allowance. Inspect open chains and inaccessible surfaces before export.</p>{{screenshot:z-contour}}"
    },
    {
      "id": "crista-constante",
      "title": "Scallop (experimental)",
      "summary": "Finish gently curved surfaces with a ball nose. Pass spacing varies to approximate the target cusp height.",
      "html": "<p>Select the area, check slope and heights, and confirm prior roughing. Set the target cusp height in millimeters. Compare estimated P95 and maximum cusp height, coverage and omitted areas. Inspect the transition when combining with Z-Level Contour.</p>{{screenshot:scallop}}"
    },
    {
      "id": "entalhe-v",
      "title": "V-Carve",
      "summary": "Engrave closed vector regions at variable depths based on local width and the V-bit geometry.",
      "html": "<p>Import DXF, SVG or vectors prepared from an image. Select filled regions and check their holes. Set the bit angle, tip diameter, flute length and maximum depth. Simulate fine details and the bottoms of wider areas.</p>{{screenshot:vcarve}}"
    },
    {
      "id": "gravacao-linha",
      "title": "Line Engraving",
      "summary": "Follow vector centerlines at a set depth, including open chains.",
      "html": "<p>Open the V-Carve group and choose Line Engraving. Select whole chains or individual segments in Geometry. Click away from junctions. Check depth relative to stock top and retractions between separate strokes.</p>{{screenshot:trace}}"
    },
    {
      "id": "photo-vcarve",
      "title": "Photo V-Carve",
      "summary": "Use PNG or JPEG brightness to vary the depth of V-bit grooves.",
      "html": `<p>In <strong>Import model</strong>, open a PNG or JPEG and choose <strong>Photo V-Carve</strong>. Set the crop, width in millimeters and line angle. Select the V-bit and check the contrast and tone inversion settings.</p>
<h2 id="photo-perfis">Choose a profile</h2>
<ul>
<li><strong>Classic</strong> preserves the calculation used in older projects.</li>
<li><strong>P1 Balanced</strong> starts with 0.90 mm line spacing and a maximum depth of 0.545 mm.</li>
<li><strong>P2 Details</strong> places lines closer together to preserve fine detail. It starts with 0.80 mm spacing and a maximum depth of 0.455 mm. This usually requires more tool entries.</li>
</ul>
<p>P1 and P2 adjust tones based on the width of the groove the bit cuts. Try the optional smoothing filter to reduce noise and check that fine details remain visible.</p>
<h2 id="photo-reserva">Leave material between grooves</h2>
<p>Groove width is <strong>W = tip diameter + 2 × Z × tan(included bit angle / 2)</strong>, where Z is a positive depth. To leave the desired gap between grooves, lock the spacing and limit Z, or lock Z and increase the minimum spacing.</p>
<p>The target gap starts at 0.10 mm. Adjust the assumed Z error (+0.04 mm), extra diameter (+0.02 mm) and numerical margin (0.002 mm). With the initial P1 settings and a 60° bit with a 0.10 mm flat tip, the estimated gap under these adverse conditions is <strong>0.103 mm</strong>. The actual gap may vary.</p>
<h2 id="photo-previa">Review and edit</h2>
<p>Compare the color photo or luminance grid with the wood preview side by side. Switch to grayscale to see the area swept by the bit. Zoom in and drag the preview to inspect edges. A nearby groove can cut into a white area. Enable transparency protection to preserve transparent grid cells.</p>
<p>Measure the actual bit, check the setup, <a href="#simulacao">simulate the toolpath</a> and make a test cut on a scrap of the same material. To revisit the settings, click the operation in the tree.</p>
{{screenshot:photo}}`
    },
    {
      "id": "preparacao-imagens",
      "title": "Image import and preparation",
      "summary": "SVG keeps vector geometry. PNG and JPEG can become vectors, Photo V-Carve grooves or a relief model.",
      "html": `<p>Open a PNG or JPEG in <strong>Import model</strong> and choose <strong>Vectorize drawing</strong>. Crop the image and check its width in millimeters. The grid limits the longest side in pixels. The width sets the physical size of the workpiece.</p>
<h2 id="vetor-desenho">Logos and drawings</h2>
<p>Under <strong>Logo or drawing</strong>, choose <strong>Original</strong> for clean artwork. For a photograph of paper with uneven lighting, try <strong>Adaptive paper</strong> to separate ink from the background locally. <strong>Auto threshold</strong> finds one value for the whole image. Return to Original to set the threshold manually.</p>
<ul>
<li><strong>Edges</strong> define closed regions for <a href="#entalhe-v">V-Carve</a>. Start with <strong>Original</strong> for black and white artwork. Try <strong>Faithful</strong> for curves with intermediate tones or <strong>Compact</strong> to reduce the segment count. Check that openings in letters are still visible.</li>
<li><strong>Centerline</strong> follows the middle of a stroke, useful for engraving a signature with <a href="#gravacao-linha">Trace</a>. Compare <strong>Original</strong> with <strong>Adjusted</strong>, which uses both edges to refine the center. Inspect junctions and tips before pruning short branches.</li>
</ul>
<h2 id="vetor-foto">Photographs</h2>
<p>Choose <strong>Photo: simplify first</strong> and select <strong>Mixed</strong>. <strong>Trace light tones</strong> is selected by default. Clear it to trace dark tones. Each profile remembers your last choice.</p>
<p>Start with a 384 px grid, a response cutoff of 6.5 and cleanup at 10. Raise the cutoff to remove faint marks. Cleanup can remove specks and fill small holes. If background texture competes with the subject, set the manual focus area over the detail you want to keep. Clear the focus to remove the selection or use <strong>Reset Mixed</strong> to restore the initial settings.</p>
<ul>
<li>Use <strong>Fine bands</strong> to separate details such as feathers. <strong>Local contrast (OpenCV)</strong> highlights marks darker than their surroundings. With <strong>Tone reduction</strong>, select the band to carve. The four-tone layer preview is for viewing only.</li>
<li>In <strong>Trace</strong>, compare light, balanced and detailed strokes. These follow changes in brightness. A broad stroke may produce two lines. <strong>Tonal hatching</strong> creates shading with parallel lines. Review the total length and number of entries before reducing the spacing.</li>
</ul>
<h2 id="vetor-conferencia">Review and edit the vectorization</h2>
<p>Compare the original and the result side by side. Zoom in, overlay the image and show vertices to check holes, islands and narrow details. For complex drawings, compare the V-Carve version. The alternative uses a smaller grid and may lose details. It replaces your drawing only when you apply it. The estimate depends on the inspection tool and settings and cannot guarantee toolpath generation. Calculate and simulate the operation to confirm the toolpath.</p>
<p>The .ofcam file stores the original image and settings. To revisit them, click <strong>Edit vectorization</strong> in the <strong>Model</strong> panel. If you change the vectors, review your selections and recalculate the operations before simulating or exporting.</p>
<p>In Relief, set scale and height. Height maps use brightness, and high relief estimates depth locally. Inspect the result before planning a 3D Parallel finish.</p>`
    }
  ],
  "es": [
    {
      "id": "novidades-090",
      "title": "Novedades de la versión 0.90",
      "summary": "La barra agrupa Herramientas, Ajustes predefinidos y Máquinas. Los grupos Desbaste 2D, Tallado en V y Simular ofrecen acciones relacionadas.",
      "html": "<p>En Windows, el instalador registra la extensión .ofcam. Al abrir otro proyecto desde el Explorador mientras la aplicación está abierta, se abre en otra pestaña. Windows puede pedirte que elijas la aplicación predeterminada.</p><p><a href=\"https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.90.0\">Ver las notas de la versión</a></p>"
    },
    {
      "id": "contorno-3d-z",
      "title": "Contorno 3D en Z (experimental)",
      "summary": "Acaba paredes inclinadas previamente desbastadas con una fresa esférica que sigue niveles Z sucesivos.",
      "html": "<p>En Geometría, selecciona una cavidad, delimita el área o elige caras STEP compatibles. Ajusta la inclinación (0° es plano y 90° es vertical) y revisa el resaltado. Confirma el desbaste previo y ajusta alturas, paso vertical, tolerancia y sobrematerial. Revisa las cadenas abiertas y las superficies inaccesibles antes de exportar.</p>{{screenshot:z-contour}}"
    },
    {
      "id": "crista-constante",
      "title": "Cresta Constante (experimental)",
      "summary": "Acaba superficies suavemente curvas con una fresa esférica. El espaciado varía para aproximarse a la altura de cresta objetivo.",
      "html": "<p>Selecciona el área, revisa inclinación y alturas y confirma el desbaste previo. Define la altura objetivo en milímetros. Compara el percentil 95 y el máximo estimados, la cobertura y las áreas omitidas. Revisa la transición al combinar con Contorno en Z.</p>{{screenshot:scallop}}"
    },
    {
      "id": "entalhe-v",
      "title": "Tallado en V",
      "summary": "Graba regiones vectoriales cerradas con profundidad variable según el ancho local y la geometría de la fresa en V.",
      "html": "<p>Importa DXF, SVG o vectores preparados a partir de una imagen. Selecciona las regiones rellenas y revisa los huecos. Ajusta ángulo, diámetro de punta, longitud de corte y profundidad máxima. Simula los detalles estrechos y el fondo de las áreas anchas.</p>{{screenshot:vcarve}}"
    },
    {
      "id": "gravacao-linha",
      "title": "Grabado en Línea",
      "summary": "Sigue el centro de trazos vectoriales a una profundidad fija, incluidas cadenas abiertas.",
      "html": "<p>Abre el grupo de Tallado en V y elige Grabado en Línea. Selecciona cadenas completas o segmentos en Geometría. Haz clic lejos de las uniones. Revisa la profundidad desde la parte superior del material y las retracciones entre trazos separados.</p>{{screenshot:trace}}"
    },
    {
      "id": "photo-vcarve",
      "title": "Photo V-Carve",
      "summary": "Usa el brillo de un PNG o JPEG para variar la profundidad de los surcos de una fresa en V.",
      "html": `<p>En <strong>Importar modelo</strong>, abre un PNG o JPEG y elige <strong>Photo V-Carve</strong>. Ajusta el recorte, el ancho en milímetros y el ángulo de las líneas. Selecciona la fresa en V y revisa el contraste y la inversión de tonos.</p>
<h2 id="photo-perfis">Elegir el perfil</h2>
<ul>
<li><strong>Clásico</strong> conserva el cálculo de los proyectos antiguos.</li>
<li><strong>P1 Equilibrado</strong> parte de un paso de 0,90 mm entre líneas y una profundidad máxima de 0,545 mm.</li>
<li><strong>P2 Detalles</strong> acerca las líneas para conservar los detalles finos. Parte de un paso de 0,80 mm y una profundidad máxima de 0,455 mm. Suele requerir más entradas de la fresa.</li>
</ul>
<p>P1 y P2 corrigen los tonos según el ancho del surco que produce la fresa. Prueba el filtro suave para reducir el ruido y comprueba que los detalles sigan visibles.</p>
<h2 id="photo-reserva">Dejar material entre los surcos</h2>
<p>El ancho del surco es <strong>W = diámetro de la punta + 2 × Z × tan(ángulo total de la fresa / 2)</strong>, donde Z es la profundidad expresada como valor positivo. Para mantener la reserva entre surcos, fija el paso y limita Z o fija Z y aumenta el paso mínimo.</p>
<p>La reserva deseada inicial es de 0,10 mm. Ajusta los valores supuestos de error en Z (+0,04 mm), diámetro adicional (+0,02 mm) y margen numérico (0,002 mm). Con los ajustes iniciales de P1 y una fresa de 60° con punta plana de 0,10 mm, la reserva estimada en esas condiciones adversas es de <strong>0,103 mm</strong>. La medida real puede variar.</p>
<h2 id="photo-previa">Revisar y editar</h2>
<p>Compara la foto en color o la cuadrícula de luminancia con la vista previa en madera, una al lado de la otra. Para ver el área que cubre la fresa, elige la cobertura de la envolvente en escala de grises. Amplía y arrastra la vista previa para revisar los bordes. Un surco cercano puede invadir una zona blanca. Activa la protección de transparencias para preservar las celdas transparentes de la cuadrícula.</p>
<p>Mide la fresa real, comprueba el montaje, <a href="#simulacao">simula la trayectoria</a> y haz una prueba en un retal del mismo material. Para revisar los ajustes, haz clic en la operación en el árbol.</p>
{{screenshot:photo}}`
    },
    {
      "id": "preparacao-imagens",
      "title": "Importación y preparación de imágenes",
      "summary": "SVG conserva la geometría vectorial. PNG y JPEG pueden convertirse en vectores, surcos Photo V-Carve o un modelo de relieve.",
      "html": `<p>En <strong>Importar modelo</strong>, abre un PNG o JPEG y elige <strong>Vectorizar dibujo</strong>. Recorta la imagen y comprueba el ancho en milímetros. La cuadrícula limita el lado mayor en píxeles. El ancho determina el tamaño físico de la pieza.</p>
<h2 id="vetor-desenho">Logotipos y dibujos</h2>
<p>En <strong>Logotipo o dibujo</strong>, usa la preparación <strong>Original</strong> para un dibujo limpio. Para una foto de papel con sombras, prueba <strong>Papel adaptativo</strong> para separar la tinta del fondo en cada zona. <strong>Umbral automático</strong> calcula un valor para toda la imagen. Vuelve a Original para ajustar el umbral a mano.</p>
<ul>
<li>Los <strong>bordes</strong> delimitan las regiones cerradas para <a href="#entalhe-v">Tallado en V</a>. Empieza con <strong>Original</strong> en imágenes en blanco y negro. Prueba <strong>Fiel</strong> en curvas con tonos intermedios o <strong>Compacto</strong> para reducir el número de segmentos. Comprueba que se conserven los huecos de las letras.</li>
<li>La <strong>línea central</strong> sigue el centro de un trazo y permite grabar una firma con <a href="#gravacao-linha">Grabado en línea</a>. Compara la versión <strong>Original</strong> con la <strong>Ajustada</strong>, que usa ambos bordes para afinar la posición del trazo. Revisa uniones y extremos antes de eliminar ramas cortas.</li>
</ul>
<h2 id="vetor-foto">Fotografías</h2>
<p>Elige <strong>Foto: simplificar primero</strong> y selecciona <strong>Mixto</strong>. La opción <strong>Vectorizar tonos claros</strong> está marcada de forma predeterminada. Desmárcala para vectorizar los tonos oscuros. Cada perfil conserva tu última elección.</p>
<p>Empieza con una cuadrícula de 384 px, un corte de respuesta de 6,5 y una limpieza de 10. Aumenta el corte para eliminar marcas débiles. La limpieza puede quitar manchas y cerrar huecos pequeños. Si la textura del fondo distrae, delimita el enfoque manual sobre el detalle que quieres conservar. Borra el enfoque para quitar la selección o usa <strong>Restablecer Mixto</strong> para recuperar los ajustes iniciales.</p>
<ul>
<li>Prueba <strong>Bandas finas</strong> para separar detalles como las plumas de un ave. <strong>Contraste local (OpenCV)</strong> resalta las marcas más oscuras que su entorno. En <strong>Reducción de tonos</strong>, elige la franja que deseas tallar. La vista de cuatro tonos en capas sirve solo para visualizar el resultado.</li>
<li>En <strong>Trace</strong>, compara los trazos ligeros, equilibrados y detallados. Estos trazos siguen los cambios de brillo. Un trazo ancho puede producir dos líneas. El <strong>rayado tonal</strong> crea sombras con líneas paralelas. Revisa la longitud y la cantidad de entradas antes de reducir el espaciado.</li>
</ul>
<h2 id="vetor-conferencia">Revisar y editar la vectorización</h2>
<p>Compara el original y el resultado lado a lado. Amplía la vista, superpón la imagen y muestra los vértices para revisar huecos, islas y detalles estrechos. Si el dibujo es complejo, compara la versión para Tallado en V. La alternativa usa una cuadrícula menor y puede perder detalles. Solo sustituye el dibujo si la aplicas. La estimación depende de la herramienta y los ajustes de inspección y no garantiza que se pueda generar la trayectoria. Calcula y simula la operación para comprobar la trayectoria.</p>
<p>El archivo .ofcam guarda la imagen original y los ajustes. Para revisarlos, haz clic en <strong>Editar vectorización</strong> en el panel <strong>Modelo</strong>. Si cambias los vectores, revisa las selecciones y vuelve a calcular las operaciones antes de simular o exportar.</p>
<p>En Relieve, ajusta escala y altura. El mapa de alturas usa brillo y el alto relieve estima profundidad localmente. Revisa el resultado antes de programar un acabado con Paralelo 3D.</p>`
    }
  ]
};
export const adaptiveLinksHelp = {
  "pt": "Em Passadas, Otimizar ligações em áreas já usinadas (experimental) fica desligada por padrão. A opção tenta substituir apenas deslocamentos com folga comprovada no estoque já removido. Confira as ligações na simulação.",
  "en": "In Passes, Optimize links in cleared areas (experimental) defaults to off. It only attempts to replace links with verified clearance in already cut stock. Check the links in simulation.",
  "es": "En Pasadas, Optimizar enlaces en zonas ya mecanizadas (experimental) viene desactivado. Solo intenta sustituir enlaces con holgura comprobada en material ya cortado. Revisa los enlaces en la simulación."
};
