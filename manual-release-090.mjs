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
      "html": "<p>Em Importar modelo, escolha uma imagem e abra Photo V-Carve. Ajuste recorte, largura, contraste, inversão, ângulo, espaçamento e profundidade máxima. Confira a prévia antes de aceitar. Para reabrir os parâmetros, use Editar na árvore de operações.</p>{{screenshot:photo}}"
    },
    {
      "id": "preparacao-imagens",
      "title": "Importação e preparação de imagens",
      "summary": "SVG mantém os vetores. PNG e JPEG podem virar vetores, sulcos Photo V-Carve ou um modelo de relevo.",
      "html": "<p>Em Vetorização, confira a unidade ou largura, preserve vazados e escolha bordas para áreas fechadas ou linhas centrais para gravação. Para fotos, teste tons ou contraste local e revise detalhes e ruído na prévia. Em Relevo, configure escala e altura. O mapa de alturas usa o brilho e o alto-relevo estima profundidade localmente. Revise o resultado e programe o acabamento com Paralelo 3D.</p>"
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
      "html": "<p>Choose an image in Import model, then open Photo V-Carve. Adjust crop, width, contrast, inversion, angle, spacing and maximum depth. Check the preview before accepting. Use Edit in the operation tree to revisit the settings.</p>{{screenshot:photo}}"
    },
    {
      "id": "preparacao-imagens",
      "title": "Image import and preparation",
      "summary": "SVG keeps vector geometry. PNG and JPEG can become vectors, Photo V-Carve grooves or a relief model.",
      "html": "<p>In Vectorization, check units or width, preserve holes, and choose outlines for closed regions or centerlines for engraving. For photos, try tonal bands or local contrast and review detail and noise in the preview. In Relief, set scale and height. Height maps use brightness, and high relief estimates depth locally. Inspect the result before planning a 3D Parallel finish.</p>"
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
      "html": "<p>Elige una imagen en Importar modelo y abre Photo V-Carve. Ajusta recorte, ancho, contraste, inversión, ángulo, espaciado y profundidad máxima. Revisa la vista previa antes de aceptar. Usa Editar en el árbol de operaciones para volver a los ajustes.</p>{{screenshot:photo}}"
    },
    {
      "id": "preparacao-imagens",
      "title": "Importación y preparación de imágenes",
      "summary": "SVG conserva la geometría vectorial. PNG y JPEG pueden convertirse en vectores, surcos Photo V-Carve o un modelo de relieve.",
      "html": "<p>En Vectorización, revisa la unidad o el ancho, conserva los huecos y elige contornos para áreas cerradas o líneas centrales para grabado. Para fotos, prueba tonos o contraste local y revisa el detalle y el ruido. En Relieve, ajusta escala y altura. El mapa de alturas usa brillo y el alto relieve estima profundidad localmente. Revisa el resultado antes de programar un acabado con Paralelo 3D.</p>"
    }
  ]
};
export const adaptiveLinksHelp = {
  "pt": "Em Passadas, Otimizar ligações em áreas já usinadas (experimental) fica desligada por padrão. A opção tenta substituir apenas deslocamentos com folga comprovada no estoque já removido. Confira as ligações na simulação.",
  "en": "In Passes, Optimize links in cleared areas (experimental) defaults to off. It only attempts to replace links with verified clearance in already cut stock. Check the links in simulation.",
  "es": "En Pasadas, Optimizar enlaces en zonas ya mecanizadas (experimental) viene desactivado. Solo intenta sustituir enlaces con holgura comprobada en material ya cortado. Revisa los enlaces en la simulación."
};
