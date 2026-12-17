// Keep only the current release here. Procedures live in the relevant task chapters.
export const newsChapters={
 en:{
 id:"novidades",title:"What’s new",
 summary:"Oficina CAM 0.92.0 brings faster local calculations and clearer surface previews to the browser and desktop.",
 html:`<h2 id="novidades-calculo">Toolpaths and engraving</h2><p>A shared Rust kernel runs through WebAssembly on your computer. It handles key calculations for 2D and 3D roughing, parallel and constant-Z finishing, rest machining, offsets, links and retracts. V-Carve, Photo V-Carve and height maps also use this kernel.</p>
<p>In 3D Parallel, Multiple layers is easier to find in Passes. Switching operations now preserves the leading zero in decimal fields such as toolpath tolerance.</p>
<p><a href="#desbaste-2d">2D Roughing</a> · <a href="#adaptativo-3d">3D Roughing</a> · <a href="#paralelo-3d">3D Parallel</a> · <a href="#preparacao-imagens">Image import and preparation</a></p>
<h2 id="novidades-simulacao">Surface inspection and output</h2><p>Volumetric materials and contact shadows reveal grain and grooves in simulation, Photo V-Carve and the relief preview. Compare the same cut in walnut and the neutral material to distinguish grain from a tool mark.</p>
<p>The kernel also computes material removal, fixture and tool assembly clearances, machine time estimates and G-code motion blocks. The three posts retain their own checks and conventions.</p>
<p><a href="#simulacao">Simulation and finish inspection</a> · <a href="#fixadores">Workholding fixtures</a> · <a href="#maquinas">Machines and machining time</a> · <a href="#gcode">Export and post-processors</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.92.0" target="_blank" rel="noopener noreferrer">Desktop downloads · 0.92.0 ↗</a></p>
`
},
 pt:{
 id:"novidades",title:"Novidades",
 summary:"O Oficina CAM 0.92.0 acelera os cálculos locais e facilita a inspeção das superfícies no navegador e no desktop.",
 html:`<h2 id="novidades-calculo">Percursos e gravação</h2><p>Um núcleo compartilhado em Rust roda em seu computador via WebAssembly. Ele calcula etapas do desbaste 2D e 3D, acabamento paralelo e em Z constante, material restante, deslocamentos de contorno, ligações e retrações. Entalhe em V, Photo V-Carve e mapas de altura também usam esse núcleo.</p>
<p>No Paralelo 3D, ficou mais fácil localizar Múltiplas camadas em Passadas. Ao trocar de operação, campos decimais como Tolerância do percurso mantêm o zero antes da vírgula.</p>
<p><a href="#desbaste-2d">Desbaste 2D</a> · <a href="#adaptativo-3d">Desbaste 3D</a> · <a href="#paralelo-3d">Paralelo 3D</a> · <a href="#preparacao-imagens">Importação e preparação de imagens</a></p>
<h2 id="novidades-simulacao">Inspeção da superfície e exportação</h2><p>Materiais volumétricos e sombras de contato realçam veios e sulcos na simulação, no Photo V-Carve e na prévia do relevo. Compare o mesmo corte em nogueira e no material padrão para distinguir um veio de uma marca da fresa.</p>
<p>O núcleo também calcula remoção de material, folgas dos dispositivos e do conjunto da ferramenta, estimativas de tempo e blocos de movimento do G-code. Cada um dos três pós-processadores mantém suas verificações e convenções.</p>
<p><a href="#simulacao">Simulação e inspeção do acabamento</a> · <a href="#fixadores">Suportes de fixação da peça</a> · <a href="#maquinas">Máquinas e tempo de usinagem</a> · <a href="#gcode">Exportação e pós-processadores</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.92.0" target="_blank" rel="noopener noreferrer">Downloads para desktop · 0.92.0 ↗</a></p>
`
},
 es:{
 id:"novidades",title:"Novedades",
 summary:"Oficina CAM 0.92.0 agiliza los cálculos locales y mejora la vista previa de las superficies en el navegador y en el escritorio.",
 html:`<h2 id="novidades-calculo">Trayectorias y grabado</h2><p>Un núcleo común en Rust se ejecuta en el equipo mediante WebAssembly. Calcula etapas del desbaste 2D y 3D, acabado paralelo y a Z constante, material restante, equidistancias, enlaces y retracciones. El tallado en V, Photo V-Carve y los mapas de altura también utilizan este núcleo.</p>
<p>En Paralelo 3D es más fácil encontrar la opción <strong>Múltiples capas</strong> en la pestaña <strong>Pasadas</strong>. Al cambiar de operación se conserva el cero inicial en campos decimales como el de tolerancia de la trayectoria.</p>
<p><a href="#desbaste-2d">Desbaste 2D</a> · <a href="#adaptativo-3d">Desbaste 3D</a> · <a href="#paralelo-3d">Paralelo 3D</a> · <a href="#preparacao-imagens">Importación y preparación de imágenes</a></p>
<h2 id="novidades-simulacao">Inspección de la superficie y exportación</h2><p>Los materiales volumétricos y las sombras de contacto resaltan las vetas y los surcos en la simulación, Photo V-Carve y la vista previa del relieve. Compare el mismo corte en nogal y con el material predeterminado para distinguir la veta de una marca de la fresa.</p>
<p>El núcleo también calcula la eliminación de material, las holguras de sujeciones y del conjunto de herramienta, el tiempo y los bloques de movimiento del código G. Cada uno de los tres posprocesadores mantiene sus comprobaciones y convenciones.</p>
<p><a href="#simulacao">Simulación e inspección del acabado</a> · <a href="#fixadores">Soportes de fijación de la pieza</a> · <a href="#maquinas">Máquinas y tiempo de mecanizado</a> · <a href="#gcode">Exportación y posprocesadores</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.92.0" target="_blank" rel="noopener noreferrer">Descargas de escritorio · 0.92.0 ↗</a></p>
`
},
 fr:{
 id:"novidades",title:"Nouveautés",
 summary:"Oficina CAM 0.92.0 accélère les calculs locaux et améliore la lisibilité des surfaces dans le navigateur et sur ordinateur.",
 html:`<h2 id="novidades-calculo">Parcours et gravure</h2><p>Un noyau commun en Rust s’exécute sur votre ordinateur via WebAssembly. Il traite des étapes de l’ébauche 2D et 3D, de la finition parallèle et à Z constant, du calcul du brut restant, des décalages, des liaisons et des retraits. La gravure en V, Photo V-Carve et les cartes de hauteur l’utilisent également.</p>
<p>En finition parallèle 3D, l’option de couches multiples est plus visible dans Passes. Le zéro avant la virgule est conservé dans les champs décimaux comme la tolérance du parcours lors d’un changement d’opération.</p>
<p><a href="#desbaste-2d">Ébauche 2D</a> · <a href="#adaptativo-3d">Ébauche 3D</a> · <a href="#paralelo-3d">Parallèle 3D</a> · <a href="#preparacao-imagens">Importer et préparer les images</a></p>
<h2 id="novidades-simulacao">Inspection de la surface et exportation</h2><p>Les matériaux volumiques et les ombres de contact font ressortir les veines et les sillons en simulation, dans Photo V-Carve et dans l’aperçu du relief. Comparez la même coupe en noyer et avec le matériau par défaut pour distinguer le veinage des traces de fraise.</p>
<p>Le noyau calcule aussi l’enlèvement de matière, les dégagements du bridage et de l’outil assemblé, les durées et les blocs de mouvement du code G. Chacun des trois post-processeurs conserve ses contrôles et conventions.</p>
<p><a href="#simulacao">Simulation et contrôle de la finition</a> · <a href="#fixadores">Dispositifs de bridage</a> · <a href="#maquinas">Machines et temps d’usinage</a> · <a href="#gcode">Exportation et postprocesseurs</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.92.0" target="_blank" rel="noopener noreferrer">Téléchargements pour ordinateur · 0.92.0 ↗</a></p>
`
},
 de:{
 id:"novidades",title:"Neuigkeiten",
 summary:"Oficina CAM 0.92.0 beschleunigt lokale Berechnungen und macht die Oberflächen in der Vorschau im Browser und in der Desktop-App besser erkennbar.",
 html:`<h2 id="novidades-calculo">Werkzeugwege und Gravur</h2><p>Ein gemeinsamer Rust-Kern läuft über WebAssembly auf Ihrem Rechner. Er übernimmt Berechnungen für 2D- und 3D-Schruppen, paralleles und Z-konstantes Schlichten, Restmaterial, Versätze, Verbindungen und Rückzüge. Auch V-Gravur, Photo V-Carve und Höhenkarten nutzen den Kern.</p>
<p>Beim 3D-Parallelfräsen finden Sie die Option <strong>Mehrere Ebenen</strong> jetzt leichter im Reiter <strong>Durchgänge</strong>. Beim Wechsel der Operation bleibt die führende Null in Dezimalfeldern wie der Bahntoleranz erhalten.</p>
<p><a href="#desbaste-2d">2D-Schruppen</a> · <a href="#adaptativo-3d">3D-Schruppen</a> · <a href="#paralelo-3d">3D-Parallelfräsen</a> · <a href="#preparacao-imagens">Bilder importieren und vorbereiten</a></p>
<h2 id="novidades-simulacao">Oberflächenprüfung und Ausgabe</h2><p>Volumenmaterialien und Kontaktschatten verdeutlichen Maserung und Rillen in der Simulation sowie in der Foto- und Reliefvorschau. Vergleichen Sie denselben Schnitt in Nussbaum und im Standardmaterial, um Maserung von Frässpuren zu unterscheiden.</p>
<p>Der Kern berechnet auch Materialabtrag, Abstände zu Spannmitteln und Werkzeugbaugruppe, Bearbeitungszeit und G-Code-Bewegungssätze. Die drei Postprozessoren behalten ihre jeweiligen Prüfungen und Konventionen bei.</p>
<p><a href="#simulacao">Simulation und Oberflächenkontrolle</a> · <a href="#fixadores">Spannmittel</a> · <a href="#maquinas">Maschinen und Bearbeitungszeit</a> · <a href="#gcode">Export und Postprozessoren</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.92.0" target="_blank" rel="noopener noreferrer">Desktop-Downloads · 0.92.0 ↗</a></p>
`
},
 it:{
 id:"novidades",title:"Novità",
 summary:"Oficina CAM 0.92.0 velocizza i calcoli locali e rende più leggibili le superfici in anteprima nel browser e sul desktop.",
 html:`<h2 id="novidades-calculo">Percorsi e incisione</h2><p>Un nucleo condiviso in Rust viene eseguito sul computer tramite WebAssembly. Gestisce calcoli di sgrossatura 2D e 3D, finitura parallela e a Z costante, materiale residuo, offset, collegamenti e ritrazioni. Lo usano anche l’intaglio a V, Photo V-Carve e le mappe di altezza.</p>
<p>In Parallelo 3D l’opzione per più livelli è più visibile in Passate. Cambiando operazione si conserva lo zero iniziale nei campi decimali come la tolleranza del percorso.</p>
<p><a href="#desbaste-2d">Sgrossatura 2D</a> · <a href="#adaptativo-3d">Sgrossatura 3D</a> · <a href="#paralelo-3d">Parallelo 3D</a> · <a href="#preparacao-imagens">Importare e preparare le immagini</a></p>
<h2 id="novidades-simulacao">Ispezione della superficie ed esportazione</h2><p>I materiali volumetrici e le ombre di contatto evidenziano venature e solchi nella simulazione, in Photo V-Carve e nell’anteprima del rilievo. Confrontare lo stesso taglio in noce e con il materiale predefinito per distinguere le venature dai segni della fresa.</p>
<p>Il nucleo calcola anche l’asportazione, le distanze dai fissaggi e dal gruppo utensile, i tempi e i blocchi di movimento del codice G. I tre post-processori mantengono le rispettive verifiche e convenzioni.</p>
<p><a href="#simulacao">Simulazione e controllo della finitura</a> · <a href="#fixadores">Dispositivi di fissaggio</a> · <a href="#maquinas">Macchine e tempi di lavorazione</a> · <a href="#gcode">Esportazione e post-processori</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.92.0" target="_blank" rel="noopener noreferrer">Download per desktop · 0.92.0 ↗</a></p>
`
}
};
