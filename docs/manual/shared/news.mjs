// Keep only the current release here. Procedures live in the relevant task chapters.
export const newsChapters={
 en:{
 id:"novidades",title:"What’s new",
 summary:"Oficina CAM 0.96.0 · Hole and thread milling, pocket order and custom post-processors.",
 html:`<h2 id="novidades-calculo">Holes, threads and pockets</h2>
<p>Use <a href="#furacao-fresamento">bore milling</a> to cut a helix or circular layers. For experimental <a href="#furacao-rosca">thread milling</a>, check the pitch and clearance inside the pilot hole or around the boss.</p>
<p>Use <a href="#contorno-externo-chanfro">2D Chamfer</a> to break the edge of a hole or the outer edge of a part.</p>
<p>Choose a <a href="#furacao-ciclos">drilling cycle</a> or machine a <a href="#furacao-alojamentos">screw seat</a>. <a href="#furacao-macho">Rigid tapping</a> requires LinuxCNC and verified spindle synchronization.</p>
<p>In <a href="#desbaste-2d-ordem">2D Roughing</a>, finish one pocket before moving to the next or cut all pockets at each depth.</p>
<p><a href="#furacao-escolher">Which operation do I need?</a> · <a href="#ferramentas-iniciais">T19–T22</a> · <a href="#simulacao-furos">Simulation</a></p>
<h2 id="novidades-simulacao">Post-processors and NC preview</h2>
<p>Use the <a href="#pos-processadores">editor</a> to create and share .ofpost profiles. Follow the <a href="#pos-fanuc">FANUC example</a> and check the NC preview before a dry run.</p>
<p>Review <a href="#gcode-masso">MASSO G3</a> drilling cycles and the <a href="#gcode-estlcam">Estlcam</a> pause before retracting a dovetail cutter. Compare <a href="#pos-operacoes">supported operations</a> on DDCS Expert and FluidNC. Before 3+1 indexing, <a href="#zeramento-a">check G54 Z0 and A0</a>.</p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.96.0" target="_blank" rel="noopener noreferrer">Desktop downloads · 0.96.0 ↗</a></p>
`
},
 pt:{
 id:"novidades",title:"Novidades",
 summary:"Oficina CAM 0.96.0 · Fresamento de furos e roscas, ordem das cavidades e pós-processadores personalizados.",
 html:`<h2 id="novidades-calculo">Furos, roscas e cavidades</h2>
<p>Use o <a href="#furacao-fresamento">fresamento de furos</a> em hélice ou em camadas circulares. No <a href="#furacao-rosca">rosqueamento com fresa</a>, ainda experimental, confira o passo e a folga no pré-furo ou ao redor do ressalto.</p>
<p>Para quebrar a quina de um furo ou do perímetro da peça, use <a href="#contorno-externo-chanfro">Chanfro 2D</a>.</p>
<p>Escolha um <a href="#furacao-ciclos">ciclo de furação</a> ou usine um <a href="#furacao-alojamentos">alojamento de parafuso</a>. O <a href="#furacao-macho">rosqueamento rígido com macho</a> exige LinuxCNC e sincronismo verificado do spindle.</p>
<p>No <a href="#desbaste-2d-ordem">Desbaste 2D</a>, conclua uma cavidade antes de passar à próxima ou usine todas a cada camada.</p>
<p><a href="#furacao-escolher">Qual operação devo usar?</a> · <a href="#ferramentas-iniciais">T19–T22</a> · <a href="#simulacao-furos">Simulação</a></p>
<h2 id="novidades-simulacao">Pós-processadores e prévia do código NC</h2>
<p>Use o <a href="#pos-processadores">editor</a> para criar e compartilhar perfis .ofpost. Siga o <a href="#pos-fanuc">exemplo FANUC</a> e confira a prévia do código NC antes do teste em vazio.</p>
<p>Consulte os ciclos de furação do <a href="#gcode-masso">MASSO G3</a> e a pausa do <a href="#gcode-estlcam">Estlcam</a> antes de retrair a fresa rabo de andorinha. Compare as <a href="#pos-operacoes">operações aceitas</a> pelo DDCS Expert e pelo FluidNC. Antes de indexar em 3+1, <a href="#zeramento-a">confira G54 Z0 e A0</a>.</p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.96.0" target="_blank" rel="noopener noreferrer">Downloads para desktop · 0.96.0 ↗</a></p>
`
},
 es:{
 id:"novidades",title:"Novedades",
 summary:"Oficina CAM 0.96.0 · Fresado de agujeros y roscas, orden de las cavidades y posprocesadores personalizados.",
 html:`<h2 id="novidades-calculo">Agujeros, roscas y cavidades</h2>
<p>Usa el <a href="#furacao-fresamento">fresado de agujeros</a> en hélice o en capas circulares. En el <a href="#furacao-rosca">fresado de roscas</a>, aún experimental, comprueba el paso y la holgura en el agujero previo o alrededor del resalte.</p>
<p>Usa <a href="#contorno-externo-chanfro">Chaflán 2D</a> para biselar el borde de un agujero o el perímetro de la pieza.</p>
<p>Elige un <a href="#furacao-ciclos">ciclo de taladrado</a> o mecaniza un <a href="#furacao-alojamentos">alojamiento para tornillo</a>. El <a href="#furacao-macho">roscado rígido con macho</a> requiere LinuxCNC y la sincronización verificada del husillo.</p>
<p>En <a href="#desbaste-2d-ordem">Desbaste 2D</a>, termina una cavidad antes de pasar a la siguiente o mecaniza todas en cada capa.</p>
<p><a href="#furacao-escolher">¿Qué operación necesito?</a> · <a href="#ferramentas-iniciais">T19–T22</a> · <a href="#simulacao-furos">Simulación</a></p>
<h2 id="novidades-simulacao">Posprocesadores y vista previa del código NC</h2>
<p>Usa el <a href="#pos-processadores">editor</a> para crear y compartir perfiles .ofpost. Sigue el <a href="#pos-fanuc">ejemplo de FANUC</a> y revisa la vista previa del código NC antes de la prueba en vacío.</p>
<p>Consulta los ciclos de taladrado de <a href="#gcode-masso">MASSO G3</a> y la pausa de <a href="#gcode-estlcam">Estlcam</a> antes de retirar la fresa de cola de milano. Compara las <a href="#pos-operacoes">operaciones admitidas</a> por DDCS Expert y FluidNC. Antes de indexar en 3+1, <a href="#zeramento-a">comprueba G54 Z0 y A0</a>.</p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.96.0" target="_blank" rel="noopener noreferrer">Descargas de escritorio · 0.96.0 ↗</a></p>
`
},
 fr:{
 id:"novidades",title:"Nouveautés",
 summary:"Oficina CAM 0.96.0 · Fraisage de trous et de filets, ordre des poches et postprocesseurs personnalisés.",
 html:`<h2 id="novidades-calculo">Trous, filetages et poches</h2>
<p>Le <a href="#furacao-fresamento">fraisage d’alésages</a> permet d’usiner en hélice ou par passes circulaires. Pour le <a href="#furacao-rosca">fraisage de filets</a>, encore expérimental, vérifiez le pas et le dégagement dans l’avant-trou ou autour du bossage.</p>
<p>Utilisez <a href="#contorno-externo-chanfro">Chanfrein 2D</a> pour chanfreiner le bord d’un trou ou le pourtour de la pièce.</p>
<p>Choisissez un <a href="#furacao-ciclos">cycle de perçage</a> ou usinez un <a href="#furacao-alojamentos">logement de vis</a>. Le <a href="#furacao-macho">taraudage rigide</a> exige LinuxCNC et une synchronisation vérifiée de la broche.</p>
<p>Dans <a href="#desbaste-2d-ordem">Ébauche 2D</a>, terminez une poche avant de passer à la suivante ou usinez toutes les poches à chaque profondeur.</p>
<p><a href="#furacao-escolher">Quelle opération choisir ?</a> · <a href="#ferramentas-iniciais">T19–T22</a> · <a href="#simulacao-furos">Simulation</a></p>
<h2 id="novidades-simulacao">Postprocesseurs et aperçu du code CN</h2>
<p>Utilisez l’<a href="#pos-processadores">éditeur</a> pour créer et partager des profils .ofpost. Suivez l’<a href="#pos-fanuc">exemple FANUC</a> et vérifiez l’aperçu du code CN avant un essai à vide.</p>
<p>Consultez les cycles de perçage de <a href="#gcode-masso">MASSO G3</a> et la pause d’<a href="#gcode-estlcam">Estlcam</a> avant le retrait de la fraise à queue d’aronde. Comparez les <a href="#pos-operacoes">opérations prises en charge</a> par DDCS Expert et FluidNC. Avant l’indexation 3+1, <a href="#zeramento-a">vérifiez G54 Z0 et A0</a>.</p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.96.0" target="_blank" rel="noopener noreferrer">Téléchargements pour ordinateur · 0.96.0 ↗</a></p>
`
},
 de:{
 id:"novidades",title:"Neuigkeiten",
 summary:"Oficina CAM 0.96.0 · Bohrungs- und Gewindefräsen, Taschenreihenfolge und eigene Postprozessoren.",
 html:`<h2 id="novidades-calculo">Bohrungen, Gewinde und Taschen</h2>
<p>Beim <a href="#furacao-fresamento">Bohrfräsen</a> können Sie eine Helix oder kreisförmige Zustellungen wählen. Prüfen Sie beim experimentellen <a href="#furacao-rosca">Gewindefräsen</a> die Steigung und den Freiraum in der Vorbohrung oder um den Zapfen.</p>
<p>Mit <a href="#contorno-externo-chanfro">2D-Fase</a> brechen Sie die Kante einer Bohrung oder die Außenkante des Werkstücks.</p>
<p>Wählen Sie einen <a href="#furacao-ciclos">Bohrzyklus</a> oder fertigen Sie eine <a href="#furacao-alojamentos">Schraubensenkung</a>. <a href="#furacao-macho">Synchrones Gewindebohren</a> setzt LinuxCNC und eine geprüfte Spindelsynchronisation voraus.</p>
<p>Beim <a href="#desbaste-2d-ordem">2D-Schruppen</a> können Sie jede Tasche vollständig ausräumen oder alle Taschen auf jeder Tiefenstufe bearbeiten.</p>
<p><a href="#furacao-escolher">Welche Operation passt?</a> · <a href="#ferramentas-iniciais">T19–T22</a> · <a href="#simulacao-furos">Simulation</a></p>
<h2 id="novidades-simulacao">Postprozessoren und NC-Vorschau</h2>
<p>Im <a href="#pos-processadores">Editor</a> können Sie eigene .ofpost-Profile erstellen und weitergeben. Folgen Sie dem <a href="#pos-fanuc">FANUC-Beispiel</a> und prüfen Sie die NC-Vorschau vor dem Probelauf ohne Werkstück.</p>
<p>Lesen Sie die Hinweise zu den Bohrzyklen von <a href="#gcode-masso">MASSO G3</a> und zum Halt in <a href="#gcode-estlcam">Estlcam</a> vor dem Rückzug des Schwalbenschwanzfräsers. Vergleichen Sie die <a href="#pos-operacoes">unterstützten Operationen</a> für DDCS Expert und FluidNC. Prüfen Sie vor der 3+1-Indexierung <a href="#zeramento-a">G54 Z0 und A0</a>.</p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.96.0" target="_blank" rel="noopener noreferrer">Desktop-Downloads · 0.96.0 ↗</a></p>
`
},
 it:{
 id:"novidades",title:"Novità",
 summary:"Oficina CAM 0.96.0 · Fresatura di fori e filetti, ordine delle tasche e postprocessor personalizzati.",
 html:`<h2 id="novidades-calculo">Fori, filetti e tasche</h2>
<p>Usa <a href="#furacao-fresamento">Fresatura fori</a> per lavorare a elica o con passate circolari. Per la <a href="#furacao-rosca">fresatura di filetti</a>, ancora sperimentale, controlla il passo e lo spazio libero nel preforo o attorno al risalto.</p>
<p>Usa <a href="#contorno-externo-chanfro">Smusso 2D</a> per smussare il bordo di un foro o il perimetro del pezzo.</p>
<p>Scegli un <a href="#furacao-ciclos">ciclo di foratura</a> o lavora una <a href="#furacao-alojamentos">sede per vite</a>. La <a href="#furacao-macho">maschiatura rigida</a> richiede LinuxCNC e la sincronizzazione verificata del mandrino.</p>
<p>In <a href="#desbaste-2d-ordem">Sgrossatura 2D</a>, completa una tasca prima di passare alla successiva oppure lavora tutte le tasche a ogni livello.</p>
<p><a href="#furacao-escolher">Quale operazione scegliere?</a> · <a href="#ferramentas-iniciais">T19–T22</a> · <a href="#simulacao-furos">Simulazione</a></p>
<h2 id="novidades-simulacao">Postprocessor e anteprima del codice NC</h2>
<p>Usa l’<a href="#pos-processadores">editor</a> per creare e condividere profili .ofpost. Segui l’<a href="#pos-fanuc">esempio FANUC</a> e controlla l’anteprima del codice NC prima della prova a vuoto.</p>
<p>Consulta i cicli di foratura di <a href="#gcode-masso">MASSO G3</a> e la pausa di <a href="#gcode-estlcam">Estlcam</a> prima della retrazione della fresa a coda di rondine. Confronta le <a href="#pos-operacoes">operazioni supportate</a> da DDCS Expert e FluidNC. Prima dell’indicizzazione 3+1, <a href="#zeramento-a">verifica G54 Z0 e A0</a>.</p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.96.0" target="_blank" rel="noopener noreferrer">Download per desktop · 0.96.0 ↗</a></p>
`
}
};
