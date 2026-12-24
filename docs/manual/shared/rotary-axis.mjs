// A is the reference mounting in the existing lessons and diagrams.
const copy={
 pt:{
  title:'Quarto eixo · montagem A ou B e letra no G-code',
  since:'A escolha da montagem física chegou após a versão 0.98.0. Projetos anteriores mantêm A paralelo a X, mesmo que o DDCS já usasse a letra B.',
  choose:'Em <strong>Máquinas → Quarto eixo rotativo → Orientação física</strong>, escolha a direção do eixo que une a placa ao contraponto. Confira o lado da placa e aplique a máquina ao projeto.',
  cols:['Montagem','Comprimento','Linha de centro','Giro positivo de 90°','Corte radial'],
  output:'Deixe <strong>Letra no programa CNC</strong> em <strong>Automático</strong> para seguir a montagem nos pós nativos. Escolha outra letra só se o controlador estiver mapeado assim. A letra não reposiciona a peça. Em DDCS 4.1 e Expert, confira também a letra do modo 3+1 quando a opção geral estiver em Automático.',
  preview:'No modelo de origem, alinhe o comprimento com X. Na montagem B, o CAM leva esse comprimento para Y e a direção transversal +Y para −X. Confira na prévia o sentido do giro e o texto em uma gravação assimétrica. No corte radial, o eixo transversal permanece centralizado. No modo indexado com B, informe o deslocamento do centro em X com o sinal da máquina. Um valor positivo desloca o centro para +X.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC e MASSO G3 aceitam saída A ou B nos modos habilitados. DDCS 4.1 e Expert permitem apenas indexação. No DDCS 3.1 com a montagem B, selecione a letra A somente se a máquina estiver configurada para isso. A letra B não está habilitada nesse pós.',
  custom:'O <code>.ofpost</code> deve usar a letra escolhida. Em Automático, a montagem A preserva a letra do cadastro personalizado e a montagem B exige B. Os scripts <code>.cps</code> ficam restritos a XYZ.',
  example:'As instruções e imagens a seguir usam A paralelo a X. Para B, confira a montagem e as coordenadas na tabela.',
  datum:'Na montagem B, o meio do comprimento é Y0. No bruto de 124 mm, as pontas ficam em Y−62 e Y+62. O centro de giro fica em X0 Z0. Confira B0, as folgas e o giro em simulação antes de exportar.',
  link:'Montagem A/B e letra de saída'
 },
 en:{
  title:'Fourth axis · A or B mounting and NC letter',
  since:'Physical mounting selection was added after version 0.98.0. Older projects retain A parallel to X, even when DDCS already used the letter B.',
  choose:'Under <strong>Machines → Rotary fourth axis → Physical orientation</strong>, choose the direction of the axis joining the chuck and tailstock. Check the chuck end and apply the machine to the project.',
  cols:['Mounting','Length','Centreline','Positive 90° turn','Radial cutting'],
  output:'Leave <strong>NC axis letter</strong> on <strong>Automatic</strong> to follow the mounting in native posts. Only override it if the controller is mapped that way. The letter does not reposition the part. For DDCS 4.1 and Expert, also check the 3+1 letter when the main setting is Automatic.',
  preview:'Align the source model length with X. For mounting B, CAM maps this length to Y and the transverse +Y direction to −X. Check the rotation direction and the lettering of an asymmetric engraving in the preview. The transverse axis stays centred during radial cutting. For indexed B, enter the centre offset along machine X. A positive value moves the centre toward +X.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC and MASSO G3 accept A or B output in supported modes. DDCS 4.1 and Expert allow indexing only. With DDCS 3.1 and a B mounting, select A only if that matches the machine mapping. The B address is unavailable in this post.',
  custom:'The <code>.ofpost</code> letter must match an explicit selection. In Automatic, mounting A keeps the custom profile’s letter and mounting B requires B. The <code>.cps</code> scripts are limited to XYZ.',
  example:'The following instructions and illustrations use A parallel to X. For B, check the mounting and coordinates in the table.',
  datum:'On a B mounting, Y0 is the midpoint along the blank. A 124 mm blank ends at Y−62 and Y+62. The rotation axis lies at X0 Z0. Check B0, clearance and rotation in simulation before exporting.',
  link:'A/B mounting and output letter'
 },
 es:{
  title:'Cuarto eje · montaje A o B y letra en el código G',
  since:'La orientación física se añadió después de la versión 0.98.0. Los proyectos anteriores conservan A paralelo a X aunque DDCS ya utilizara la letra B.',
  choose:'En <strong>Máquinas → Cuarto eje rotativo → Orientación física</strong>, elija la dirección del eje que une el plato y el contrapunto. Compruebe el lado del plato y aplique la máquina al proyecto.',
  cols:['Montaje','Longitud','Línea central','Giro positivo de 90°','Corte radial'],
  output:'Deje <strong>Letra en el programa CNC</strong> en <strong>Automático</strong> para seguir el montaje en los posprocesadores nativos. Elija otra letra solo si el controlador está configurado así. La letra no cambia la posición de la pieza. En DDCS 4.1 y Expert, revise también la letra de 3+1 si la selección general está en Automático.',
  preview:'Alinee la longitud del modelo de origen con X. Con el montaje B, el CAM lleva esa longitud a Y y la dirección transversal +Y a −X. En la vista previa, compruebe el giro y las letras de un grabado asimétrico. En el corte radial, el eje transversal permanece centrado. Para B indexado, introduzca el desplazamiento del centro según el eje X de la máquina. Un valor positivo desplaza el centro hacia +X.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC y MASSO G3 admiten la salida A o B en los modos compatibles. DDCS 4.1 y Expert solo permiten indexar. En DDCS 3.1 con montaje B, elija A solo si la máquina tiene esa asignación. Este posprocesador no admite la letra B.',
  custom:'La letra del <code>.ofpost</code> debe coincidir con la elegida. En Automático, el montaje A conserva la letra del perfil personalizado y el montaje B exige B. Los scripts <code>.cps</code> se limitan a XYZ.',
  example:'Las instrucciones e imágenes siguientes usan A paralelo a X. Para B, consulte el montaje y las coordenadas en la tabla.',
  datum:'En el montaje B, Y0 es el punto medio de la longitud. Los extremos del bloque de 124 mm quedan en Y−62 e Y+62. El centro de giro está en X0 Z0. Compruebe B0, la holgura y el giro en la simulación antes de exportar.',
  link:'Montaje A/B y letra de salida'
 },
 de:{
  title:'Vierte Achse · Einbaulage A oder B und NC-Buchstabe',
  since:'Die physische Ausrichtung ist seit einer Änderung nach Version 0.98.0 wählbar. Ältere Projekte behalten A parallel zu X bei, auch wenn DDCS bereits den Buchstaben B verwendete.',
  choose:'Wählen Sie unter <strong>Maschinen → Vierte Drehachse → Physische Ausrichtung</strong> die Richtung der Achse zwischen Futter und Reitstock. Prüfen Sie die Futterseite und übernehmen Sie die Maschine ins Projekt.',
  cols:['Einbaulage','Länge','Mittellinie','Positive Drehung um 90°','Radialschnitt'],
  output:'Mit <strong>Achsbuchstabe im NC-Programm → Automatisch</strong> folgen die nativen Postprozessoren der Einbaulage. Wählen Sie nur bei entsprechender Steuerungszuordnung einen anderen Buchstaben. Er ändert die Lage des Werkstücks nicht. Prüfen Sie bei DDCS 4.1 und Expert im Automatikmodus auch den Buchstaben für 3+1.',
  preview:'Richten Sie die Länge des Ausgangsmodells entlang X aus. Bei B wird diese Länge auf Y und die Querrichtung +Y auf −X abgebildet. Prüfen Sie in der Vorschau die Drehrichtung und die Schrift einer asymmetrischen Gravur. Beim Radialschnitt bleibt die Querachse mittig. Beim Indexieren mit B gilt der Versatz des Drehzentrums entlang der Maschinenachse X. Positive Werte verschieben das Zentrum in Richtung +X.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC und MASSO G3 erlauben die Ausgabe A oder B in den unterstützten Betriebsarten. DDCS 4.1 und Expert erlauben nur das Indexieren. Wählen Sie bei DDCS 3.1 mit B-Einbaulage die Adresse A nur bei entsprechender Maschinenzuordnung. Die Adresse B ist in diesem Postprozessor gesperrt.',
  custom:'Der Buchstabe im <code>.ofpost</code> muss zur manuellen Auswahl passen. Im Automatikmodus behält A den Buchstaben des eigenen Profils bei, B erfordert B. Die <code>.cps</code>-Skripte unterstützen nur XYZ.',
  example:'Die folgenden Anleitungen und Abbildungen zeigen A parallel zu X. Für B prüfen Sie die Einbaulage und Koordinaten in der Tabelle.',
  datum:'Bei B liegt Y0 in der Mitte der Länge. Das 124 mm lange Rohteil endet bei Y−62 und Y+62. Die Drehachse liegt bei X0 Z0. Prüfen Sie B0, Freiraum und Drehrichtung vor dem Export in der Simulation.',
  link:'Einbaulage A/B und NC-Buchstabe'
 },
 it:{
  title:'Quarto asse · montaggio A o B e lettera nel programma CNC',
  since:'La scelta dell’orientamento fisico è stata aggiunta dopo la versione 0.98.0. I progetti precedenti mantengono A parallelo a X anche se DDCS usava già la lettera B.',
  choose:'In <strong>Macchine → Quarto asse rotativo → Orientamento fisico</strong> scegli la direzione dell’asse che unisce mandrino e contropunta. Controlla il lato del mandrino e applica la macchina al progetto.',
  cols:['Montaggio','Lunghezza','Asse centrale','Rotazione positiva di 90°','Taglio radiale'],
  output:'Lascia <strong>Lettera asse nel programma CNC</strong> su <strong>Automatico</strong> per seguire il montaggio nei post nativi. Scegli un’altra lettera solo se il controllo è configurato così. La lettera non sposta il pezzo. Con DDCS 4.1 ed Expert verifica anche la lettera per 3+1 se l’impostazione generale è su Automatico.',
  preview:'Allinea la lunghezza del modello di origine con X. Con il montaggio B, il CAM porta la lunghezza su Y e la direzione trasversale +Y su −X. Controlla nell’anteprima il verso di rotazione e il testo di un’incisione asimmetrica. Durante il taglio radiale l’asse trasversale rimane centrato. In modalità indicizzata con B, inserisci lo spostamento del centro lungo X macchina. Un valore positivo sposta il centro verso +X.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC e MASSO G3 accettano A o B nelle modalità supportate. DDCS 4.1 ed Expert consentono solo l’indicizzazione. Con DDCS 3.1 e montaggio B scegli A solo se corrisponde alla mappatura della macchina. Questo post non abilita la lettera B.',
  custom:'La lettera del file <code>.ofpost</code> deve corrispondere alla scelta esplicita. In Automatico il montaggio A mantiene la lettera del profilo personalizzato e il montaggio B richiede B. Gli script <code>.cps</code> sono limitati a XYZ.',
  example:'Le istruzioni e le immagini seguenti usano A parallelo a X. Per B verifica il montaggio e le coordinate nella tabella.',
  datum:'Con il montaggio B, Y0 è a metà della lunghezza. Le estremità del grezzo di 124 mm sono a Y−62 e Y+62. Il centro di rotazione si trova in X0 Z0. Verifica B0, spazio libero e rotazione in simulazione prima di esportare.',
  link:'Montaggio A/B e lettera di uscita'
 },
 fr:{
  title:'Quatrième axe · montage A ou B et lettre dans le programme CN',
  since:'Le choix de l’orientation physique a été ajouté après la version 0.98.0. Les anciens projets conservent A parallèle à X même si le DDCS utilisait déjà la lettre B.',
  choose:'Dans <strong>Machines → Quatrième axe rotatif → Orientation physique</strong>, choisissez la direction de l’axe qui relie le mandrin à la contre-pointe. Vérifiez le côté du mandrin et appliquez la machine au projet.',
  cols:['Montage','Longueur','Ligne médiane','Rotation positive de 90°','Coupe radiale'],
  output:'Laissez <strong>Lettre de l’axe dans le programme CN</strong> sur <strong>Automatique</strong> pour suivre le montage avec les post-processeurs natifs. Ne changez de lettre que si la commande est configurée ainsi. La lettre ne déplace pas la pièce. Avec DDCS 4.1 et Expert, vérifiez aussi la lettre du mode 3+1 quand le réglage général est automatique.',
  preview:'Alignez la longueur du modèle source sur X. Avec le montage B, la FAO reporte cette longueur sur Y et la direction transversale +Y sur −X. Vérifiez dans l’aperçu le sens de rotation et le texte d’une gravure asymétrique. En coupe radiale, l’axe transversal reste centré. En mode indexé avec B, saisissez le décalage du centre suivant le X de la machine. Une valeur positive déplace le centre vers +X.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC et MASSO G3 acceptent A ou B dans les modes disponibles. DDCS 4.1 et Expert permettent seulement l’indexage. Avec DDCS 3.1 et le montage B, choisissez A uniquement si la machine est configurée ainsi. Ce post-processeur ne permet pas la lettre B.',
  custom:'La lettre du fichier <code>.ofpost</code> doit correspondre au choix explicite. En mode automatique, le montage A conserve la lettre du profil personnalisé et le montage B exige B. Les scripts <code>.cps</code> sont limités à XYZ.',
  example:'Les instructions et illustrations qui suivent utilisent A parallèle à X. Pour B, vérifiez le montage et les coordonnées dans le tableau.',
  datum:'Avec le montage B, Y0 est à mi-longueur. Les extrémités du brut de 124 mm se situent à Y−62 et Y+62. Le centre de rotation est en X0 Z0. Vérifiez B0, les dégagements et la rotation en simulation avant l’export.',
  link:'Montage A/B et lettre de sortie'
 },
 tr:{
  title:'Dördüncü eksen · A veya B bağlama yönü ve NC harfi',
  since:'Fiziksel yön seçimi 0.98.0 sürümünden sonra eklendi. Önceki projeler DDCS için B harfini kullansa bile X eksenine paralel A düzenini korur.',
  choose:'<strong>Tezgâhlar → Dördüncü döner eksen → Fiziksel yönelim</strong> altında ayna ile gezer puntayı birleştiren eksenin yönünü seçin. Ayna tarafını kontrol edin ve tezgâhı projeye uygulayın.',
  cols:['Bağlama','Boy','Merkez çizgisi','Pozitif 90° dönüş','Radyal kesim'],
  output:'Yerleşik son işlemcilerde bağlama yönünü izlemek için <strong>NC eksen harfi</strong> ayarını <strong>Otomatik</strong> bırakın. Yalnızca kontrol ünitesindeki eşleme gerektiriyorsa farklı bir harf seçin. Harf parçanın konumunu değiştirmez. DDCS 4.1 ve Expert için genel ayar otomatikken 3+1 harfini de kontrol edin.',
  preview:'Kaynak modelin boyunu X eksenine hizalayın. B düzeninde CAM bu uzunluğu Y yönüne, enine +Y yönünü ise −X yönüne taşır. Önizlemede dönüş yönünü ve asimetrik bir gravürün yazısını kontrol edin. Radyal kesimde enine eksen merkezde kalır. B ile indekslemede merkez kaymasını tezgâhın X eksenine göre girin. Pozitif değer merkezi +X yönünde kaydırır.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC ve MASSO G3 desteklenen modlarda A veya B çıkışını kabul eder. DDCS 4.1 ve Expert yalnızca indeksleme yapar. DDCS 3.1 ile B düzeninde sadece tezgâh eşlemesi uygunsa A harfini seçin. Bu son işlemcide B harfi etkin değildir.',
  custom:'<code>.ofpost</code> harfi elle seçilen harfle eşleşmelidir. Otomatik modda A düzeni özel profilin harfini korur, B düzeni B harfini gerektirir. <code>.cps</code> betikleri yalnızca XYZ için kullanılabilir.',
  example:'Aşağıdaki adımlar ve görseller X eksenine paralel A düzenini gösterir. B için tablodaki bağlama yönünü ve koordinatları kontrol edin.',
  datum:'B düzeninde Y0 boyun orta noktasıdır. 124 mm ham parçanın uçları Y−62 ve Y+62 konumundadır. Dönme merkezi X0 Z0 üzerindedir. Dışa aktarmadan önce simülasyonda B0 konumunu, boşlukları ve dönüşü kontrol edin.',
  link:'A/B bağlama yönü ve çıkış harfi'
 },
 pl:{
  title:'Czwarta oś · zamocowanie A lub B i litera w programie NC',
  since:'Wybór orientacji fizycznej dodano po wersji 0.98.0. Wcześniejsze projekty zachowują układ A równoległy do osi X, nawet jeśli dla DDCS używały litery B.',
  choose:'W <strong>Maszyny → Czwarta oś obrotowa → Orientacja fizyczna</strong> wybierz kierunek osi łączącej uchwyt z konikiem. Sprawdź stronę uchwytu i zastosuj maszynę do projektu.',
  cols:['Zamocowanie','Długość','Linia środkowa','Dodatni obrót o 90°','Skrawanie promieniowe'],
  output:'Aby we wbudowanych postprocesorach litera wynikała z zamocowania, pozostaw ustawienie <strong>Litera w programie CNC</strong> na <strong>Automatycznie</strong>. Inną literę wybierz tylko wtedy, gdy wymaga tego mapowanie osi w sterowniku. Litera nie zmienia położenia części. Dla DDCS 4.1 i Expert, gdy ustawienie ogólne jest automatyczne, sprawdź także literę trybu 3+1.',
  preview:'Wyrównaj długość modelu źródłowego do osi X. W układzie B program CAM przenosi tę długość na kierunek Y, a poprzeczny kierunek +Y na −X. Sprawdź w podglądzie kierunek obrotu i napis asymetrycznego grawerunku. Przy skrawaniu promieniowym oś poprzeczna pozostaje w środku. Przy indeksowaniu z B podaj przesunięcie środka względem osi X maszyny. Wartość dodatnia przesuwa środek w kierunku +X.',
  posts:'Mach3, Mach4, LinuxCNC, FluidNC i MASSO G3 przyjmują wyjście A lub B w obsługiwanych trybach. DDCS 4.1 i Expert umożliwiają wyłącznie indeksowanie. Dla DDCS 3.1 w układzie B wybierz literę A tylko wtedy, gdy odpowiada to mapowaniu osi maszyny. W tym postprocesorze litera B nie jest dostępna.',
  custom:'Litera w pliku <code>.ofpost</code> musi być zgodna z literą wybraną ręcznie. W trybie automatycznym układ A zachowuje literę profilu niestandardowego, a układ B wymaga litery B. Skrypty <code>.cps</code> można stosować wyłącznie dla XYZ.',
  example:'Poniższe kroki i ilustracje pokazują układ A równoległy do osi X. Dla B sprawdź zamocowanie i współrzędne w tabeli.',
  datum:'W układzie B Y0 leży w połowie długości. Końce półfabrykatu 124 mm znajdują się w Y−62 i Y+62. Środek obrotu leży w X0 Z0. Przed eksportem sprawdź w symulacji położenie B0, prześwity i obrót.',
  link:'Zamocowanie A/B i litera wyjściowa'
 }
};

export function rotaryMounting(lang){
 const guide=copy[lang];
 return `<h2 id="quatro-orientacao">${guide.title}</h2>
<p class="note">${guide.since}</p>
<p>${guide.choose}</p>
<table><thead><tr>${guide.cols.map(text=>`<th scope="col">${text}</th>`).join('')}</tr></thead>
<tbody>
<tr><th scope="row">A ∥ X</th><td>X</td><td>Y0 Z0</td><td>+Y → +Z</td><td>X / Z / A</td></tr>
<tr><th scope="row">B ∥ Y</th><td>Y</td><td>X0 Z0</td><td>−X → +Z</td><td>Y / Z / B</td></tr>
</tbody></table>
<p>${guide.preview}</p>
<p>${guide.output}</p>
<p>${guide.posts}</p>
<p>${guide.custom}</p>
<p class="note">${guide.example}</p>`;
}

export function rotaryMountingNote(lang,id){
 const guide=copy[lang];
 const link=`<a href="#quatro-orientacao">${guide.link} →</a>`;
 if(['maquinas','gcode','pos-processadores'].includes(id))return `<p>${link}</p>`;
 const example=id==='zeramento-a'?guide.datum:guide.example;
 return `<p class="note">${example} ${link}</p>`;
}
