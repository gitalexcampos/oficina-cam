// Keep only the current release here. Procedures live in the relevant task chapters.
export const newsChapters={
 en:{
 id:"novidades",title:"What’s new",
 summary:"Oficina CAM 0.93.0 · Choose your machining mode before importing a model.",
 html:`<h2 id="novidades-calculo">Indexed and continuous machining</h2><p>For indexed 3+1 machining, select several A positions in Geometry. Each cut runs with A locked. In Heights, check the safety plane and the stock reserved at both ends. Indexed cuts stop at the A centreline (G54 Z0) or a shallower limit.</p>
<p>For continuous rotation, wrap a drawing or height map around a cylinder. Rough a 3D model and finish the remaining stock with longitudinal, circular or spiral passes. Both four-axis modes use a single model and an A axis parallel to X.</p>
<p><a href="#desbaste-2d">2D Roughing</a> · <a href="#adaptativo-3d">3D Roughing</a> · <a href="#paralelo-3d">3D Parallel</a> · <a href="#preparacao-imagens">Image import and preparation</a></p>
<h2 id="novidades-simulacao">Simulation and output</h2><p>Follow the toolholder and stock through the rotations. A proximity alert draws attention to a tight gap. A possible collision pauses playback. Replace the example chuck, jaw and tailstock dimensions with your own before relying on the preview.</p>
<p>Alternative posts include Mach4, DDCS 3.1, DDCS 4.1, DDCS Expert and FluidNC. Check which motions your controller supports. Mach3 remains the default. Russian is now available in the app.</p>
<p><a href="#simulacao">Simulation and finish inspection</a> · <a href="#fixadores">Workholding fixtures</a> · <a href="#maquinas">Machines and machining time</a> · <a href="#gcode">Export and post-processors</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.93.0" target="_blank" rel="noopener noreferrer">Desktop downloads · 0.93.0 ↗</a></p>
`
},
 pt:{
 id:"novidades",title:"Novidades",
 summary:"Oficina CAM 0.93.0 · Escolha o modo de usinagem antes de importar o modelo.",
 html:`<h2 id="novidades-calculo">Usinagem indexada e rotativa</h2><p>Em 4 eixos indexado (3+1), selecione vários ângulos de A em Geometria. Cada corte ocorre com o eixo A parado. Em Alturas, confira o plano de segurança e as reservas nas pontas do bloco. A profundidade vai até o centro de A (G54 Z0) ou até um limite mais raso.</p>
<p>Em 4 eixos rotativo, aplique um desenho ou mapa de altura ao cilindro. Desbaste o modelo 3D e faça o acabamento do material restante em passadas longitudinais, circulares ou em espiral. Os dois modos de quatro eixos usam um único modelo e o eixo A paralelo a X.</p>
<p><a href="#desbaste-2d">Desbaste 2D</a> · <a href="#adaptativo-3d">Desbaste 3D</a> · <a href="#paralelo-3d">Paralelo 3D</a> · <a href="#preparacao-imagens">Importação e preparação de imagens</a></p>
<h2 id="novidades-simulacao">Simulação e saída</h2><p>Acompanhe o porta-ferramentas e a remoção acumulada durante os giros. Uma aproximação gera um aviso e uma possível colisão pausa a simulação. Substitua as medidas de exemplo da placa, das castanhas e do contraponto pelas reais antes de avaliar as folgas.</p>
<p>Há novos pós para Mach4, DDCS 3.1, DDCS 4.1, DDCS Expert e FluidNC. Confira quais movimentos seu controlador aceita. O Mach3 continua como padrão. O app também está disponível em russo.</p>
<p><a href="#simulacao">Simulação e inspeção do acabamento</a> · <a href="#fixadores">Suportes de fixação da peça</a> · <a href="#maquinas">Máquinas e tempo de usinagem</a> · <a href="#gcode">Exportação e pós-processadores</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.93.0" target="_blank" rel="noopener noreferrer">Downloads para desktop · 0.93.0 ↗</a></p>
`
},
 es:{
 id:"novidades",title:"Novedades",
 summary:"Oficina CAM 0.93.0 · Elija el modo de mecanizado antes de importar el modelo.",
 html:`<h2 id="novidades-calculo">Mecanizado indexado y rotativo</h2><p>En 3+1 indexado, seleccione varios ángulos de A en Geometría. Cada corte se realiza con A fijo. En Alturas, compruebe el plano de seguridad y las reservas en ambos extremos del bloque. El corte llega como máximo al centro de A (G54 Z0).</p>
<p>En rotación continua, aplique un dibujo o mapa de alturas a un cilindro. Desbaste el modelo 3D y acabe el material restante con pasadas longitudinales, circulares o en espiral. Ambos modos de cuatro ejes utilizan un solo modelo y el eje A paralelo a X.</p>
<p><a href="#desbaste-2d">Desbaste 2D</a> · <a href="#adaptativo-3d">Desbaste 3D</a> · <a href="#paralelo-3d">Paralelo 3D</a> · <a href="#preparacao-imagens">Importación y preparación de imágenes</a></p>
<h2 id="novidades-simulacao">Simulación y salida</h2><p>Observe el portaherramientas y la eliminación acumulada durante los giros. La proximidad genera un aviso y una posible colisión pausa la simulación. Sustituya las medidas de ejemplo del plato, las garras y el contrapunto por las reales.</p>
<p>Hay nuevos posprocesadores para Mach4, DDCS 3.1, DDCS 4.1, DDCS Expert y FluidNC. Compruebe los movimientos que admite su controlador. Mach3 sigue siendo la opción predeterminada. La aplicación también está disponible en ruso.</p>
<p><a href="#simulacao">Simulación e inspección del acabado</a> · <a href="#fixadores">Soportes de fijación de la pieza</a> · <a href="#maquinas">Máquinas y tiempo de mecanizado</a> · <a href="#gcode">Exportación y posprocesadores</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.93.0" target="_blank" rel="noopener noreferrer">Descargas de escritorio · 0.93.0 ↗</a></p>
`
},
 fr:{
 id:"novidades",title:"Nouveautés",
 summary:"Oficina CAM 0.93.0 · Choisissez le mode d’usinage avant d’importer le modèle.",
 html:`<h2 id="novidades-calculo">Usinage indexé et rotation continue</h2><p>En mode indexé 3+1, sélectionnez plusieurs angles A dans Géométrie. L’axe A reste fixe pendant chaque coupe. Dans Hauteurs, vérifiez le plan de sécurité et les réserves aux extrémités du brut. La coupe s’arrête au plus tard au centre de A (G54 Z0).</p>
<p>En rotation continue, appliquez un dessin ou une carte de hauteur sur un cylindre. Ébauchez le modèle 3D puis finissez la matière restante par passes longitudinales, circulaires ou en spirale. Les deux modes à quatre axes utilisent un seul modèle et un axe A parallèle à X.</p>
<p><a href="#desbaste-2d">Ébauche 2D</a> · <a href="#adaptativo-3d">Ébauche 3D</a> · <a href="#paralelo-3d">Parallèle 3D</a> · <a href="#preparacao-imagens">Importer et préparer les images</a></p>
<h2 id="novidades-simulacao">Simulation et sortie</h2><p>Suivez le porte-outil et l’enlèvement cumulé au fil des rotations. Un écart réduit déclenche une alerte et une collision possible suspend la simulation. Remplacez les dimensions indicatives du mandrin, des mors et de la contre-pointe par vos mesures.</p>
<p>De nouveaux post-processeurs sont proposés pour Mach4, DDCS 3.1, DDCS 4.1, DDCS Expert et FluidNC. Vérifiez les mouvements acceptés par votre commande. Mach3 reste le choix par défaut. L’application est aussi disponible en russe.</p>
<p><a href="#simulacao">Simulation et contrôle de la finition</a> · <a href="#fixadores">Dispositifs de bridage</a> · <a href="#maquinas">Machines et temps d’usinage</a> · <a href="#gcode">Exportation et postprocesseurs</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.93.0" target="_blank" rel="noopener noreferrer">Téléchargements pour ordinateur · 0.93.0 ↗</a></p>
`
},
 de:{
 id:"novidades",title:"Neuigkeiten",
 summary:"Oficina CAM 0.93.0 · Wählen Sie vor dem Modellimport den Bearbeitungsmodus.",
 html:`<h2 id="novidades-calculo">Indexierte und kontinuierliche Bearbeitung</h2><p>Wählen Sie bei 3+1 unter Geometrie mehrere Winkel für A. Beim Schnitt steht A still. Prüfen Sie unter Höhen die Sicherheitsebene und die Zugaben an beiden Enden. Der Schnitt endet spätestens auf der Drehachse (G54 Z0).</p>
<p>Bei kontinuierlicher Drehung lassen sich Zeichnungen und Höhenkarten auf einen Zylinder übertragen. Schruppen Sie das 3D-Modell und schlichten Sie das Restmaterial in Längs-, Kreis- oder Spiralbahnen. Beide Vierachsmodi verwenden ein Modell und eine zu X parallele A-Achse.</p>
<p><a href="#desbaste-2d">2D-Schruppen</a> · <a href="#adaptativo-3d">3D-Schruppen</a> · <a href="#paralelo-3d">3D-Parallelfräsen</a> · <a href="#preparacao-imagens">Bilder importieren und vorbereiten</a></p>
<h2 id="novidades-simulacao">Simulation und Ausgabe</h2><p>Beobachten Sie Werkzeughalter und kumulierten Abtrag bei der Drehung. Bei geringem Abstand erscheint ein Hinweis, bei möglicher Kollision hält die Simulation an. Ersetzen Sie die Beispielmaße von Futter, Backen und Reitstock durch die tatsächlichen Werte.</p>
<p>Neue Postprozessoren unterstützen Mach4, DDCS 3.1, DDCS 4.1, DDCS Expert und FluidNC. Prüfen Sie die unterstützten Bewegungen Ihrer Steuerung. Mach3 bleibt die Vorgabe. Russisch ist jetzt als Sprache verfügbar.</p>
<p><a href="#simulacao">Simulation und Oberflächenkontrolle</a> · <a href="#fixadores">Spannmittel</a> · <a href="#maquinas">Maschinen und Bearbeitungszeit</a> · <a href="#gcode">Export und Postprozessoren</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.93.0" target="_blank" rel="noopener noreferrer">Desktop-Downloads · 0.93.0 ↗</a></p>
`
},
 it:{
 id:"novidades",title:"Novità",
 summary:"Oficina CAM 0.93.0 · Scegli la modalità di lavorazione prima di importare il modello.",
 html:`<h2 id="novidades-calculo">Lavorazione indicizzata e rotazione continua</h2><p>In modalità indicizzata 3+1, seleziona più angoli di A in Geometria. Durante ogni taglio A resta fermo. In Altezze, controlla il piano di sicurezza e le riserve alle estremità del grezzo. La profondità massima è il centro di A (G54 Z0).</p>
<p>In rotazione continua, applica un disegno o una mappa di altezza a un cilindro. Sgrossa il modello 3D e rifinisci il materiale residuo con passate longitudinali, circolari o a spirale. Entrambe le modalità a quattro assi utilizzano un solo modello e un asse A parallelo a X.</p>
<p><a href="#desbaste-2d">Sgrossatura 2D</a> · <a href="#adaptativo-3d">Sgrossatura 3D</a> · <a href="#paralelo-3d">Parallelo 3D</a> · <a href="#preparacao-imagens">Importare e preparare le immagini</a></p>
<h2 id="novidades-simulacao">Simulazione e uscita</h2><p>Segui il portautensile e l’asportazione cumulativa durante le rotazioni. Un avviso segnala le distanze ridotte e una possibile collisione interrompe la simulazione. Sostituisci le dimensioni di esempio di mandrino, griffe e contropunta con le misure reali.</p>
<p>Sono disponibili nuovi post-processori per Mach4, DDCS 3.1, DDCS 4.1, DDCS Expert e FluidNC. Verifica i movimenti supportati dal controllo. Mach3 resta la scelta predefinita. L’app è disponibile anche in russo.</p>
<p><a href="#simulacao">Simulazione e controllo della finitura</a> · <a href="#fixadores">Dispositivi di fissaggio</a> · <a href="#maquinas">Macchine e tempi di lavorazione</a> · <a href="#gcode">Esportazione e post-processori</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.93.0" target="_blank" rel="noopener noreferrer">Download per desktop · 0.93.0 ↗</a></p>
`
}
};
