// Stable anchors are shared by all six editions.
export const rotaryChapters=[
{
 id:'quatro-eixos',title:'Scegli la modalità e imposta il grezzo',
 summary:'Un solo pezzo e un asse rotativo (A ∥ X o B ∥ Y). Scegli se ruotare il pezzo tra una lavorazione e la successiva o mentre la fresa è in presa.',
 html:`
<p>In un progetto vuoto, apri il selettore della modalità di lavorazione in alto a sinistra, accanto ad <strong>Apri progetto</strong>. Scegli la modalità <strong>prima di importare</strong>. Prova prima il manico di esempio. Quando importi il tuo pezzo, questo sostituisce l’esempio. Dopo aver importato la geometria, apri una nuova scheda di progetto per cambiare modalità.</p>
<table><thead><tr><th>Modalità</th><th>Movimento</th><th>Esempio</th></tr></thead><tbody>
<tr><td><a href="#indexado">4 assi indicizzati</a> · 3+1</td><td>A ruota tra una posizione e l’altra. Durante la lavorazione in XYZ, A rimane fermo.</td><td>Fresare piani o praticare fori su più lati di un unico modello 3D.</td></tr>
<tr><td><a href="#rotativo">4 assi rotativi</a></td><td>X e A si muovono in modo coordinato. Z segue la superficie quando necessario. Durante il taglio Y rimane sull’asse di rotazione.</td><td>Avvolgere una scritta, incidere una mappa delle altezze o sgrossare e rifinire un manico.</td></tr>
</tbody></table>
<p>La barra degli strumenti si adatta ai dati importati. In modalità rotativa, un disegno vettoriale rende disponibile Traccia cilindrica e una mappa delle altezze apre Rilievo cilindrico. Un modello 3D consente di scegliere fra sgrossatura e finitura. Per disporre più modelli sullo stesso grezzo scegli tre assi.</p>
<p>I nuovi comandi <a href="#furacao-fresamento">Fresatura fori</a>, Sedi per viti, Fresatura di filetti, Maschiatura e <a href="#contorno-externo-chanfro">Smusso 2D</a> richiedono un piazzamento XYZ. La foratura resta disponibile nella modalità indicizzata. Scegliere un controllo a quattro assi non aggiunge le operazioni esclusive di XYZ alla barra rotativa.</p>
<p>Per <a href="#gcode-masso">MASSO G3</a>, usa G54 e un solo utensile tra T1 e T100 per file rotativo. Controlla la ritrazione di sicurezza prima di ogni indicizzazione. Il taglio simultaneo richiede G93 e un avanzamento in ogni blocco interpolato. Il cambio gestito dal controllo e G81/G82 sono disponibili solo in XYZ.</p>
<h2 id="quatro-maquina">Controlla la macchina e lo staffaggio</h2>
<ol><li>In <a href="#maquinas">Macchine</a> scegli A parallelo a X per questo esempio. Le misure della macchina predefinita sono di esempio. Controlla corsa angolare, avanzamento massimo e accelerazione. Abilita la rotazione continua su più giri solo se la macchina la supporta.</li>
<li>Imposta lato, diametro e lunghezza del mandrino portapezzo in base al montaggio reale. Verifica l’apertura delle griffe, il numero, la larghezza, l’altezza radiale, la presa assiale e l’angolo della prima griffa ad A0. Controlla il corpo e il cono della contropunta. La scelta del lato del mandrino non inverte X.</li>
<li>Inserisci diametro e lunghezza del portautensile, sporgenza dell’utensile e diametro del gambo. Controlla il margine di sicurezza e l’opzione <strong>Limita la lavorazione vicino allo staffaggio</strong>. Esamina le zone escluse in arancione e i fori omessi. Il programma può verificare solo i componenti configurati. Applica la macchina al progetto.</li></ol>
<h2 id="quatro-bloco">Orienta il pezzo e definisci il grezzo</h2>
<p>In <strong>Configurazione → Orientamento</strong> allinea la lunghezza a X. Verifica quale faccia è rivolta verso l’alto ad A0 e applica l’orientamento. Ruotando la vista cambi solo il punto di osservazione.</p>
{{screenshot:rotary-setup}}
<p>Per la lavorazione indicizzata apri <strong>Grezzo</strong>. Inserisci la lunghezza totale in X e il diametro del cilindro oppure, per un grezzo rettangolare, la larghezza Y e l’altezza Z. <strong>Centro Y</strong> e <strong>Centro Z</strong> indicano la posizione dell’asse di rotazione rispetto al centro del parallelepipedo che racchiude il modello orientato. Per un pezzo centrato lascia entrambi a zero. Verifica il raggio di staffaggio, la distanza radiale di sicurezza e l’avanzamento di A in gradi al minuto. Applica il grezzo prima di aggiungere operazioni.</p>
<p>Per la rotazione continua usa un cilindro. Verifica le dimensioni in <strong>Passate</strong> per la traccia o in <strong>Geometria → Staffaggio e grezzo</strong> per le superfici. Centro X e fase angolare posizionano il disegno. Asse ΔY e Asse ΔZ individuano l’asse di rotazione nel modello 3D. Questi parametri lasciano invariato lo zero pezzo sulla macchina.</p>
<aside class="warning">La lavorazione a quattro assi è sperimentale. Misura lo staffaggio reale. Un grezzo quadrato di 36 × 36 mm descrive durante la rotazione un raggio di circa 25,46 mm, anche se ad A0 la faccia superiore si trova solo 18 mm sopra l’asse. Tieni conto delle griffe sporgenti, della distanza di sicurezza e della corsa disponibile in Z.</aside>
<p>Prima di controllare il programma, <a href="#zeramento-a">imposta G54 e definisci A0</a>.</p>`
},
{
 id:'zeramento-a',title:'Imposta G54 e A0',
 summary:'In entrambe le modalità a quattro assi lo zero si trova a metà della lunghezza del grezzo, sull’asse di rotazione. Imposta l’origine pezzo sul controllo numerico. Oficina CAM calcola le coordinate. L’azzeramento sulla macchina spetta all’operatore.',
 html:`
<h2 id="zero-referencia">Individua l’origine senza asportare materiale</h2>
<p>Considera la lunghezza totale del grezzo, compresi i margini alle due estremità. Il manico di esempio è lungo 80 mm e il grezzo 124 mm. Le estremità del grezzo sono a X−62 e X+62, quelle del modello a X−40 e X+40. Y0 e Z0 coincidono con l’asse fisico di rotazione.</p>
{{rotary-zero}}
<h2 id="zero-procedimento">Esempio con un cilindro Ø36 × 124 mm</h2>
<ol>
<li><strong>Preparazione.</strong> Esegui la procedura di ricerca degli zeri macchina indicata dal costruttore. Seleziona l’origine pezzo G54 prevista e verifica che l’unità sia il millimetro. Blocca il grezzo, arresta il mandrino e mantieni la fresa a distanza. Controlla il diametro effettivo e l’eccentricità su una superficie regolare e concentrica. Se il grezzo è irregolare, usa una barra di riferimento calibrata.</li>
<li><strong>X0 · a metà tra le facce di estremità.</strong> Individua le due facce con un tastatore adatto o un riferimento noto dell’attrezzatura. Compensa il raggio del tastatore. Il punto medio è X0. All’estremità destra la coordinata pezzo è +62 mm, anche se parte dell’estremità opposta è dentro il mandrino.</li>
<li><strong>Y0 · sopra l’asse.</strong> Rileva i due lati opposti di un cilindro concentrico alla stessa altezza. Calcola la media delle letture corrette. Ripeti la misura in una seconda posizione X per rilevare eventuali disallineamenti. Se il centro si sposta, correggi il montaggio.</li>
<li><strong>Z0 · all’altezza dell’asse.</strong> A Y0 la sommità del cilindro si trova un raggio sopra l’asse. Prendendo come riferimento la punta effettiva dell’utensile, al contatto con la sommità devi leggere <strong>Z+18 mm</strong> in G54. Al contatto con un blocchetto da 2 mm appoggiato sulla sommità devi leggere <strong>Z+20 mm</strong>. Applica la compensazione del blocchetto o del tastatore una sola volta. Queste sono le letture da ottenere. Il valore da inserire per l’offset dipende dal controllo.</li>
<li><strong>A0 · riferimento angolare.</strong> Allinea un segno o una faccia di riferimento con la parte superiore mostrata nel CAM ad A0. Definisci questa posizione come zero pezzo A0 secondo il manuale del controllo. Prima di qualsiasi rotazione, ritrai l’utensile oltre l’intero ingombro di rotazione. Nel senso standard, +90° porta il lato +Y verso l’alto. Confronta il verso reale con l’anteprima. Se differiscono, controlla <strong>Inverti il senso di rotazione dell’asse A</strong> e ricalcola.</li>
</ol>
<aside class="warning">Non portare mai l’utensile a Z0 per verificare il centro. Si trova all’interno del grezzo. Impostando Z0 sulla sommità di questo cilindro sposteresti il programma di 18 mm. Se il grezzo è rettangolare o eccentrico, misura l’asse effettivo rispetto a un riferimento noto anziché usare metà dell’altezza.</aside>
<h2 id="zero-conferir">Verifica le letture e i primi movimenti</h2>
<p>Su questo grezzo una Traccia cilindrica profonda 0,5 mm deve tagliare a <strong>Z+17,5 mm</strong> con Y0. Questa verifica vale per una linea a profondità costante. In finitura il percorso compensato varia con la superficie e la fresa. Le quote di contatto sopra indicate non sono quote di retrazione sicure.</p>
<p>Rimuovi il blocchetto e il tastatore. Nell’anteprima NC verifica la prima retrazione, il posizionamento X/Y, il verso di A e i limiti di corsa. Controlla gli spazi liberi con la procedura di prova a vuoto prevista dal controllo. Mantieni gli stessi G54 e A0 per tutte le facce. Dopo ogni cambio utensile verifica la nuova punta rispetto allo stesso riferimento dell’asse e segui la <a href="#gcode">procedura di cambio utensile del post-processore</a>.</p>`
},
{
 id:'indexado',title:'Lavorazione indicizzata · 3+1',
 summary:'Lavora il manico di esempio a 0°, 90°, 180° e 270°. A ogni angolo corrisponde un’operazione modificabile separatamente.',
 html:`
<h2 id="indexado-escolher">Scegli un’operazione ad angolo fisso</h2>
<p>Parti da <a href="#quatro-eixos">4 assi indicizzati</a> e verifica <a href="#zeramento-a">G54 e A0</a>. Puoi usare <a href="#faceamento">Spianatura</a>, <a href="#desbaste-2d">Sgrossatura 2D</a>, <a href="#contorno-externo">Contorno 2D</a>, <a href="#adaptativo-3d">Sgrossatura 3D</a>, <a href="#paralelo-3d">Parallelo 3D</a>, <a href="#contorno-3d-z">Contorno 3D a livelli Z</a>, <a href="#crista-constante">Cresta costante</a> o <a href="#furacao">Foratura</a>. Una singola operazione Parallelo 3D ad A0 lavora solo il lato esposto.</p>
<h2 id="indexado-lote">Calcola insieme quattro posizioni</h2>
<ol><li>Scegli A0, apri <strong>Sgrossatura 3D</strong> e controlla fresa e passate. In <strong>Geometria</strong> usa il grezzo o la sagoma. Seleziona l’angolo prima di scegliere la geometria.</li>
<li>Attiva <strong>Calcola più posizioni di A</strong>. L’angolo corrente viene per primo. Seleziona 90°, 180° e 270° nell’ordine di lavorazione. Conferma un angolo digitato con <strong>+ Aggiungi</strong>.</li>
<li>In <strong>Altezze</strong> verifica l’altezza di sicurezza e i due margini misurati dalle estremità del grezzo verso l’interno. Nell’esempio da 124 mm rimangono almeno 22 mm per lato intorno al modello da 80 mm. Anche il bordo della fresa deve rimanere entro i limiti di lavorazione. Aumenta i margini se lo staffaggio richiede più sostegno.</li>
<li>Calcola, verifica i risultati e scegli <strong>+ Aggiungi 4 operazioni</strong>. Per la finitura ripeti i passaggi con Parallelo 3D e la fresa adatta. Controlla le otto operazioni nell’albero prima di simulare.</li></ol>
{{screenshot:rotary-index}}
<p>Per ripetere un’operazione esistente seleziona solo quella voce e usa <strong>Ripeti su A</strong>. Quattro posizioni con un incremento di 90° comprendono l’originale. Ricalcola le copie. Il programma contiene fino a 20 operazioni. Per il calcolo di più posizioni usa il grezzo, le sagome senza ponticelli o i fori manuali. Seleziona singole facce, tasche e altre regioni locali separatamente a ogni angolo.</p>
<h2 id="indexado-limites">Controlla il sostegno e l’indicizzazione</h2>
<p>Per impostazione predefinita il taglio si ferma a G54 Z0. Solo le nuove operazioni 3+1 accettano un limite inferiore personalizzato negativo. Definire autocentrante, griffe, gambo e portautensile reali e verificare la lunghezza di taglio. La continuità del materiale simulato non prova la resistenza meccanica. La penetrazione nel piano sacrificale non è disponibile. Per raggiungere le zone più profonde programma la lavorazione dal lato opposto. In 3+1 non sono disponibili l’altezza dell’operazione precedente e la lavorazione del residuo. La simulazione accumula l’asportazione tra le posizioni selezionate, anche se i singoli percorsi vengono calcolati per orientamenti fissi.</p>
<p>Avvia <strong>Simula selezione</strong>. Usa il gruppo di lavorazione per controllare la retrazione, la rotazione e l’ingresso successivo. Le operazioni consecutive allo stesso angolo condividono la posizione. Verifica gli angoli assoluti nell’ordine dell’albero e la quota Z di sicurezza comune. Controlla il materiale rimasto vicino alle griffe, alla contropunta e al centro. Risolvi tutti gli avvisi di collisione prima dell’esportazione.</p>
<h2 id="indexado-ddcs">DDCS 4.1 ed Expert · preparare l’indicizzazione</h2>
<p>In <strong>Macchina → Quarto asse rotativo · A / B → DDCS 4.1 / Expert · 3+1</strong>, scegli la lettera A o B configurata sul controllo. La lettera cambia solo l’indirizzo nel file. Scegli a parte il montaggio fisico. Questi due post-processor indicizzano tra una passata e l’altra e tengono fermo l’asse rotativo durante il taglio XYZ. I tagli XYZ tra le rotazioni indicizzate supportano gli <a href="#gcode-ddcs-r">archi XY con R</a>. Il taglio simultaneo con G93 non è disponibile per questi profili.</p>
<p>Verifica la macchina reale e la versione del firmware prima di confermare le impostazioni per l’anteprima o l’esportazione.</p>
<ul><li>Verifica che l’asse sia indipendente, in gradi e non assegnato a un azionamento slave o al mandrino. Controlla il riferimento fisico di lavoro a 0° e confronta il senso di rotazione con l’anteprima. Usa angoli assoluti cumulativi senza azzeramento ciclico.</li>
<li>Controlla che una rotazione isolata con G1 rispetti l’avanzamento F del programma in °/min. Verifica i limiti di velocità, il G0 interpolato e l’assenza di ritorno automatico con M30.</li></ul>
<table><thead><tr><th>DDCS</th><th>Verifiche sul controllo</th></tr></thead><tbody>
<tr><td>4.1</td><td>Verifica la mappatura #033–035, la modalità ciclica #036 disattivata e la lettera #039. Controlla il canale del servomandrino in #188–189. Verifica #101 su G-code, la protezione #117 e l’interpolazione in #120.</td></tr>
<tr><td>Expert</td><td>Controlla la lettera #443 e il tipo rotativo #449 del quarto asse, la calibrazione #9 e la mappatura #488–492 se disponibile. Controlla il mandrino in #79–80, #60 su G Code, Ignore F disattivato, #72 su interpolazione, il limite #222 e #230 su No Action.</td></tr>
</tbody></table>
<aside class="warning">L’attesa aggiuntiva dopo M5 prima della rotazione è inizialmente di 0 ms. La stabilizzazione dopo la rotazione è di 1 ms. Regola ogni attesa fino a 60 000 ms secondo il montaggio. I timer non rilevano l’arresto del mandrino né il bloccaggio dell’asse. Verifica l’arresto, il serraggio e lo spazio libero prima di lavorare.</aside>`
},
{
 id:'rotativo',title:'Operazioni a rotazione continua',
 summary:'Scegli l’operazione in base al tipo di dati importati. Il controllo deve supportare il movimento coordinato con A o B in gradi e l’avanzamento a tempo inverso G93.',
 html:`
<h2 id="rotativo-trace">Traccia cilindrica · disegni e testi</h2>
<p>In <strong>4 assi rotativi</strong> apri un DXF o SVG oppure usa il testo a tratto singolo in <strong>Traccia cilindrica</strong>. Converti gli altri caratteri in tracciati prima dell’importazione. Controlla il cilindro in Passate e seleziona i tratti in Geometria. X segue l’asse longitudinale. La coordinata Y del disegno si avvolge intorno al cilindro mantenendo la scala originale. Un disegno alto un quarto della circonferenza copre 90°.</p>
<p>Usa Centro X e Centro A per posizionare il disegno. L’altezza selezionata deve rientrare in un giro (π × diametro). Controlla la profondità, la larghezza effettiva del solco e i margini alle estremità. Verifica l’avvolgimento nell’anteprima, compresi i movimenti tra tratti indipendenti. Usa un progetto separato per questa operazione.</p>
<h2 id="rotativo-relevo">Rilievo cilindrico · PNG o JPG</h2>
<p>Apri una mappa delle altezze in <strong>Rilievo 3D</strong>. Verifica ritaglio e scala, crea il rilievo e scegli <strong>Rilievo cilindrico</strong>. Mantieni la mappa piana, senza inclinarla. La larghezza segue X e l’altezza copre un giro completo. Il punto più alto rimane sul raggio esterno. L’altezza radiale determina quanto arretra il punto più basso. La base piana viene ignorata.</p>
<p>Imposta la fase angolare per posizionare il centro dell’immagine. I bordi superiore e inferiore si incontrano sul lato opposto. Se l’app adatta bordi diversi, controlla la giunzione. Un motivo ripetibile con bordi coincidenti offre una transizione più uniforme.</p>
<h2 id="rotativo-desbaste">Sgrossatura rotativa 3D e materiale residuo</h2>
<ol><li>Importa un solo modello 3D, allinea la lunghezza a X e verifica il cilindro e l’asse. In <strong>Sgrossatura rotativa 3D</strong> seleziona una fresa piana o sferica. Imposta passo radiale, passo massimo e sovrametallo. Calcola e aggiungi l’operazione.</li>
<li>Per una fresa più piccola, aggiungi un’altra sgrossatura e seleziona <strong>Usa materiale residuo cumulato</strong>. Vengono saltati solo i passaggi a vuoto verificati. Mantieni selezionate tutte le sgrossature precedenti nell’ordine originale. Se modifichi una lavorazione precedente, ricalcola le operazioni che dipendono da essa.</li>
<li>Apri <strong>Finitura rotativa continua</strong>. Controlla il residuo massimo prima della finitura. Se la stima è troppo alta, sgrossa di nuovo o attiva <strong>Rimuovi eccesso prima della finitura</strong> per eseguire passate preliminari con la stessa fresa di finitura. Verifica che possa eseguire l’ingresso previsto. La finitura esegue comunque tutte le passate.</li></ol>
<h2 id="rotativo-acabamento">Rifinisci il manico o il rilievo</h2>
<p>Usa una fresa sferica o conica a punta sferica come T3. Controlla il diametro della punta, l’angolo di conicità per lato, la lunghezza utile di taglio e lo spazio libero per il portautensile. Se mancano sgrossature precedenti, conferma <strong>Pezzo pronto per la finitura</strong> solo dopo aver verificato il sovrametallo reale. La finitura a strato singolo presuppone un pezzo già preparato. La simulazione parte da un cilindro pieno.</p>
<table><thead><tr><th>Strategia</th><th>Movimento dell’utensile</th></tr></thead><tbody>
<tr><td>Longitudinale</td><td>Segui X, poi avanza in A per la passata successiva.</td></tr>
<tr><td>Circolare</td><td>Segui la circonferenza o l’arco selezionato, poi avanza lungo X.</td></tr>
<tr><td>Spirale continua</td><td>Avanza in X mentre A ruota. Richiede fasce a 360° e giri cumulativi senza azzerare l’angolo a ogni giro.</td></tr></tbody></table>
<p>Controlla il passo massimo, la cresta obiettivo e la tolleranza. La cresta determina la distanza nominale tra le passate alla punta sferica. Pendenza e accessibilità influiscono sulla finitura. Se manca una superficie radiale, controlla la mesh e l’asse. Esamina le estremità omesse. Nei sottosquadri può rimanere materiale.</p>
{{screenshot:rotary-cut}}
<h2 id="rotativo-regioes">Delimita l’area di lavorazione</h2>
<p>In <strong>Geometria → Regioni rotative</strong> scegli una fascia a 360° o un settore angolare. Inserisci i limiti X, l’angolo A iniziale e l’ampiezza angolare oppure seleziona due punti sul pezzo. Inizialmente viene scelto l’arco più breve. Usa <strong>Altro arco</strong> per passare all’altro lato. Controlla la mappa del cilindro sviluppato. Mantieni le regioni separate e più larghe della fresa. L’intera larghezza della fresa resta all’interno dei limiti e può quindi rimanere materiale sui bordi. Per un settore scegli passate circolari o longitudinali.</p>
<h2 id="rotativo-saida">Simula e genera il programma NC</h2>
<p>Ricontrolla <a href="#zeramento-a">G54 e A0</a>, lo spazio libero, i margini alle estremità e il percorso con il portautensile visibile. Verifica la corsa su più giri e lo spazio per i cavi. Controlla le retrazioni, la giunzione, il materiale residuo e le eventuali pause. Scegli un <a href="#gcode">post-processore che supporti G93</a>. Nei blocchi di taglio a tempo inverso F indica il reciproco della durata del movimento espressa in minuti. Interpretare questo valore in mm/min cambia il movimento.</p>`
}
];
