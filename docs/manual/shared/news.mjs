// Keep only the current release here. Procedures live in the relevant task chapters.
export const newsChapters={
 en:{
 id:"novidades",title:"What’s new",
 summary:"Oficina CAM 0.94.0 · G-code in your language, rotary cutters and through cuts.",
 html:`<h2 id="novidades-calculo">Tool choice and cut depth</h2><p>For <strong>continuous rotary finishing</strong> and <strong>cylindrical relief</strong>, you can now use a tapered ball end mill such as T3. Check the tip diameter, taper per side and flute length. Inspect the shank and holder in simulation.</p>
<p>In three-axis <a href="#contorno-externo">2D Contour</a>, open Heights and choose Spoilboard as the bottom reference. Enter a positive penetration, such as 0.2 mm, to cut that far below the stock. The bottom margin stays unchanged. The option does not apply to indexed 3+1 cuts, which stop at or above G54 Z0.</p>

<h2 id="novidades-simulacao">Preview and export</h2><p>All eight post-processors, including DDCS Expert and FluidNC, translate generated G-code comments into the interface language. Select <strong>Comments in English</strong> to use English in the preview and file. The Russian interface always exports English comments. Machine commands and coordinates stay unchanged.</p>
<p>The help and project submission forms now open in English in every language.</p>
<p><a href="#quatro-eixos">Four-axis setup</a> · <a href="#zeramento-a">Set G54 and A0</a> · <a href="#rotativo">Rotary operations</a></p>
<p><a href="#simulacao">Simulation and finish inspection</a> · <a href="#fixadores">Workholding fixtures</a> · <a href="#maquinas">Machines and machining time</a> · <a href="#gcode">Export and post-processors</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.94.0" target="_blank" rel="noopener noreferrer">Desktop downloads · 0.94.0 ↗</a></p>
`
},
 pt:{
 id:"novidades",title:"Novidades",
 summary:"Oficina CAM 0.94.0 · Comentários do G-code, fresas para o rotativo e corte passante.",
 html:`<h2 id="novidades-calculo">Escolha da fresa e profundidade</h2><p>O <strong>Acabamento rotativo contínuo</strong> e o <strong>Relevo cilíndrico</strong> agora aceitam fresas cônicas esféricas como a T3. Confira o diâmetro da ponta, o ângulo por lado e o comprimento útil. Observe a haste e o porta-ferramentas na simulação.</p>
<p>Em <a href="#contorno-externo">Contorno 2D</a> de três eixos, abra Alturas e escolha Placa de sacrifício como referência inferior. Informe uma penetração positiva, por exemplo 0,2 mm, para cortar essa distância abaixo do bloco. A margem inferior permanece igual. A opção não se aplica ao modo indexado 3+1, que limita o corte a G54 Z0 ou acima.</p>

<h2 id="novidades-simulacao">Prévia e exportação</h2><p>Os oito pós-processadores, incluindo DDCS Expert e FluidNC, geram os comentários do G-code no idioma da interface. Marque <strong>Comentários em inglês</strong> para usar inglês na prévia e no arquivo. A interface em russo sempre gera comentários em inglês. Os comandos e as coordenadas permanecem iguais.</p>
<p>Os formulários de ajuda e envio de projetos agora abrem em inglês em todos os idiomas.</p>
<p><a href="#quatro-eixos">Configuração de quatro eixos</a> · <a href="#zeramento-a">Zeramento do G54 e do eixo A</a> · <a href="#rotativo">Operações rotativas</a></p>
<p><a href="#simulacao">Simulação e inspeção do acabamento</a> · <a href="#fixadores">Suportes de fixação da peça</a> · <a href="#maquinas">Máquinas e tempo de usinagem</a> · <a href="#gcode">Exportação e pós-processadores</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.94.0" target="_blank" rel="noopener noreferrer">Downloads para desktop · 0.94.0 ↗</a></p>
`
},
 es:{
 id:"novidades",title:"Novedades",
 summary:"Oficina CAM 0.94.0 · Comentarios del código G, fresas rotativas y cortes pasantes.",
 html:`<h2 id="novidades-calculo">Elección de la fresa y profundidad</h2><p>El <strong>acabado rotativo continuo</strong> y el <strong>relieve cilíndrico</strong> ahora admiten fresas cónicas de punta esférica como la T3. Compruebe el diámetro de la punta, el ángulo por lado y la longitud de corte. Revise el mango y el portaherramientas en la simulación.</p>
<p>En <a href="#contorno-externo">Contorno 2D</a> de tres ejes, abra Alturas y elija la placa de sacrificio como referencia inferior. Indique una penetración positiva, por ejemplo 0,2 mm, para cortar esa distancia por debajo del bruto. El margen inferior no cambia. El modo indexado 3+1 mantiene el límite en G54 Z0 o por encima.</p>

<h2 id="novidades-simulacao">Vista previa y exportación</h2><p>Los ocho postprocesadores, incluidos DDCS Expert y FluidNC, generan comentarios de código G en el idioma de la interfaz. Active <strong>Comentarios en inglés</strong> para usar inglés en la vista previa y en el archivo. La interfaz rusa siempre usa inglés para los comentarios. Los comandos y las coordenadas se mantienen.</p>
<p>Los formularios de ayuda y envío de proyectos se abren en inglés en todos los idiomas.</p>
<p><a href="#quatro-eixos">Configuración de cuatro ejes</a> · <a href="#zeramento-a">Ajuste de G54 y A0</a> · <a href="#rotativo">Operaciones rotativas</a></p>
<p><a href="#simulacao">Simulación e inspección del acabado</a> · <a href="#fixadores">Soportes de fijación de la pieza</a> · <a href="#maquinas">Máquinas y tiempo de mecanizado</a> · <a href="#gcode">Exportación y posprocesadores</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.94.0" target="_blank" rel="noopener noreferrer">Descargas de escritorio · 0.94.0 ↗</a></p>
`
},
 fr:{
 id:"novidades",title:"Nouveautés",
 summary:"Oficina CAM 0.94.0 · Commentaires du code G, fraises coniques et découpe traversante.",
 html:`<h2 id="novidades-calculo">Choix de la fraise et profondeur</h2><p>La <strong>finition rotative continue</strong> et le <strong>relief cylindrique</strong> acceptent désormais les fraises coniques à bout sphérique comme la T3. Vérifiez le diamètre de la pointe, le demi-angle et la longueur de coupe. Contrôlez la queue et le porte-outil en simulation.</p>
<p>Dans <a href="#contorno-externo">Contour 2D</a> à trois axes, ouvrez Hauteurs et choisissez le plateau martyr comme référence inférieure. Saisissez une pénétration positive, par exemple 0,2 mm, pour descendre de cette valeur sous le brut. La marge inférieure reste inchangée. En mode indexé 3+1, la coupe s’arrête toujours à G54 Z0 ou au-dessus.</p>

<h2 id="novidades-simulacao">Aperçu et exportation</h2><p>Les huit post-processeurs, dont DDCS Expert et FluidNC, génèrent les commentaires du code G dans la langue de l’interface. Cochez <strong>Commentaires en anglais</strong> pour les afficher en anglais dans l’aperçu et le fichier. Avec l’interface russe, les commentaires sont toujours en anglais. Les commandes et les coordonnées restent identiques.</p>
<p>Les formulaires d’aide et d’envoi de projets s’ouvrent en anglais dans toutes les langues.</p>
<p><a href="#quatro-eixos">Configuration des quatre axes</a> · <a href="#zeramento-a">Réglage de G54 et de A0</a> · <a href="#rotativo">Opérations rotatives</a></p>
<p><a href="#simulacao">Simulation et contrôle de la finition</a> · <a href="#fixadores">Dispositifs de bridage</a> · <a href="#maquinas">Machines et temps d’usinage</a> · <a href="#gcode">Exportation et postprocesseurs</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.94.0" target="_blank" rel="noopener noreferrer">Téléchargements pour ordinateur · 0.94.0 ↗</a></p>
`
},
 de:{
 id:"novidades",title:"Neuigkeiten",
 summary:"Oficina CAM 0.94.0 · G-Code-Kommentare, konische Kugelfräser und Durchfräsen.",
 html:`<h2 id="novidades-calculo">Werkzeugwahl und Schnitttiefe</h2><p>Beim <strong>kontinuierlichen Rotationsschlichten</strong> und beim <strong>Zylinderrelief</strong> können Sie jetzt konische Kugelfräser wie T3 einsetzen. Prüfen Sie Spitzendurchmesser, Winkel je Seite und Schneidenlänge. Achten Sie in der Simulation auf Schaft und Halter.</p>
<p>Wählen Sie bei der dreiachsigen <a href="#contorno-externo">2D-Kontur</a> unter Höhen die Opferplatte als unteren Bezug. Eine positive Eintauchtiefe von beispielsweise 0,2 mm führt den Schnitt so weit unter die Rohteilunterseite. Die untere Zugabe bleibt gleich. Im indexierten Betrieb 3+1 endet der Schnitt weiterhin bei G54 Z0 oder darüber.</p>

<h2 id="novidades-simulacao">Vorschau und Export</h2><p>Alle acht Postprozessoren, darunter DDCS Expert und FluidNC, erzeugen G-Code-Kommentare in der Sprache der Oberfläche. Aktivieren Sie <strong>Kommentare auf Englisch</strong> für englische Kommentare in Vorschau und Datei. Die russische Oberfläche gibt Kommentare immer auf Englisch aus. Befehle und Koordinaten bleiben unverändert.</p>
<p>Die Formulare für Hilfe und Projektübermittlung öffnen sich in allen Sprachen auf Englisch.</p>
<p><a href="#quatro-eixos">Vier Achsen einrichten</a> · <a href="#zeramento-a">G54 und A0 einrichten</a> · <a href="#rotativo">Rotationsbearbeitung</a></p>
<p><a href="#simulacao">Simulation und Oberflächenkontrolle</a> · <a href="#fixadores">Spannmittel</a> · <a href="#maquinas">Maschinen und Bearbeitungszeit</a> · <a href="#gcode">Export und Postprozessoren</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.94.0" target="_blank" rel="noopener noreferrer">Desktop-Downloads · 0.94.0 ↗</a></p>
`
},
 it:{
 id:"novidades",title:"Novità",
 summary:"Oficina CAM 0.94.0 · Commenti del codice G, frese coniche e tagli passanti.",
 html:`<h2 id="novidades-calculo">Scelta della fresa e profondità</h2><p>La <strong>finitura rotativa continua</strong> e il <strong>rilievo cilindrico</strong> ora accettano frese coniche a punta sferica come la T3. Verifica il diametro della punta, l’angolo per lato e la lunghezza di taglio. Controlla il gambo e il portautensile nella simulazione.</p>
<p>In <a href="#contorno-externo">Contorno 2D</a> a tre assi, apri Altezze e scegli il piano sacrificale come riferimento inferiore. Inserisci una penetrazione positiva, per esempio 0,2 mm, per scendere di tale distanza sotto il grezzo. Il margine inferiore rimane invariato. In modalità indicizzata 3+1 il taglio si arresta sempre a G54 Z0 o più in alto.</p>

<h2 id="novidades-simulacao">Anteprima ed esportazione</h2><p>Tutti gli otto postprocessor, compresi DDCS Expert e FluidNC, generano i commenti del codice G nella lingua dell’interfaccia. Seleziona <strong>Commenti in inglese</strong> per usare l’inglese nell’anteprima e nel file. Con l’interfaccia russa i commenti sono sempre in inglese. I comandi e le coordinate restano invariati.</p>
<p>I moduli di assistenza e invio progetti si aprono in inglese in tutte le lingue.</p>
<p><a href="#quatro-eixos">Configurazione a quattro assi</a> · <a href="#zeramento-a">Azzeramento di G54 e A0</a> · <a href="#rotativo">Operazioni rotative</a></p>
<p><a href="#simulacao">Simulazione e controllo della finitura</a> · <a href="#fixadores">Dispositivi di fissaggio</a> · <a href="#maquinas">Macchine e tempi di lavorazione</a> · <a href="#gcode">Esportazione e post-processori</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.94.0" target="_blank" rel="noopener noreferrer">Download per desktop · 0.94.0 ↗</a></p>
`
}
};
