import {translateText} from '../../../src/i18n/i18n.js';

// Bracketed labels use the same dictionary as the Geometry panel.
const guides={
 pt:{
  title:'Chanfro 2D · Selecionar arestas e inverter o lado por peça',
  version:'Os modos de seleção e as setas deste exemplo foram adicionados após a versão 0.98.0. Se você usa essa versão, siga as instruções de [Chanfro 2D] acima.',
  intro:'Na aba [Geometria], escolha as peças da operação. Selecione bordas horizontais na mesma altura Z. Para alturas diferentes, crie operações separadas. A prévia aparece antes de calcular o percurso.',
  columns:['Modo','Quando usar'],
  modes:['Clique no meio de um único trecho. No STEP, você também pode escolher um arco ou um círculo.','Clique em um trecho para seguir as arestas conectadas sem ramificações. Use este modo também para uma cadeia aberta.','Clique no perímetro ou na borda de um furo. Uma abertura no desenho impede a seleção como contorno fechado.'],
  join:'[Unir arestas conectadas] agrupa os trechos que você já selecionou e que compartilham uma extremidade. Não preenche lacunas. Compare o número de arestas com o de cadeias. Se três trechos se encontram no mesmo ponto, selecione apenas o caminho desejado.',
  detect:'Em um sólido, use [Detectar lado automaticamente] e confira se a fresa está no espaço livre. Em DXF ou SVG, defina o lado manualmente. Em linhas abertas, leia esquerda e direita no sentido do pequeno marcador branco. Em um perfil fechado, use [Dentro] para a borda de um furo já aberto e [Fora] para o perímetro externo.',
  example:'Exemplo com duas placas',
  steps:['Marque as duas placas e escolha [Usar silhueta inteira]. O rosa indica a borda selecionada e o verde mostra a trajetória compensada da fresa.','Para corrigir só a segunda placa, clique na seta dentro do círculo dessa placa. A seta fica amarela. A primeira placa mantém seu lado, mesmo que as duas sejam cópias do mesmo modelo.','Se as setas se sobrepuserem, escolha a peça e o número em [Seleção]. Ajuste [Lado de corte] ou clique em [Inverter lado]. Para desfazer só essa correção, escolha a primeira opção da lista de lados. [Repor lados] remove todas as correções individuais da operação.'],
  review:'Se uma borda ficar vermelha, confira o número e a peça no aviso. Verifique se os trechos unidos têm lados coerentes, se a compensação cabe e se a ponta passa livre entre as peças. Depois de corrigir, confirme novamente a preparação e a folga, recalcule e simule. As escolhas manuais ficam salvas na operação. Se o modelo mudar e a referência se perder, selecione a borda novamente.'
 },
 en:{
  title:'2D Chamfer · Select edges and flip the cutting side per part',
  version:'These selection modes and arrows were added after version 0.98.0. If you use that version, follow the [Chanfro 2D] instructions above.',
  intro:'In [Geometria], choose the parts for this operation. Pick horizontal edges at the same Z height. Use separate operations for different heights. The preview appears before you calculate the toolpath.',
  columns:['Mode','When to use it'],
  modes:['Click near the middle of one segment. On a STEP model you can also pick an arc or a circle.','Click a segment to follow connected edges without branches. This also works for an open chain.','Click the perimeter or the rim of a hole. A gap prevents selection as a closed contour.'],
  join:'[Unir arestas conectadas] groups selected segments that share an endpoint. It leaves gaps open. Compare the edge and chain counts. If three segments meet, select only the path you want.',
  detect:'On a solid, use [Detectar lado automaticamente] and check that the tool is on the free side. For DXF or SVG, set the side manually. On open lines, read left and right in the direction of the small white marker. For a closed profile, choose [Dentro] for the rim of an existing hole and [Fora] for the outer perimeter.',
  example:'Example with two plates',
  steps:['Select both plates and choose [Usar silhueta inteira]. Pink marks the selected edge. Green shows the compensated tool path.','To correct only the second plate, click its circled arrow. It turns yellow. The first plate keeps its setting even if the two are copies of the same model.','If arrows overlap, find the part and item number under [Seleção]. Set [Lado de corte] or click [Inverter lado]. To clear just this override, choose the first option in the side list. [Repor lados] clears all overrides for this operation.'],
  review:'If an edge turns red, check the part and number in the warning. Check that joined segments have consistent sides, the offset fits and the tip clears nearby parts. After a correction, confirm preparation and clearance again, recalculate and simulate. The operation stores your manual choices. If a model change breaks the reference, select the edge again.'
 },
 es:{
  title:'Chaflán 2D · Seleccionar aristas e invertir el lado por pieza',
  version:'Estos modos de selección y las flechas se incorporaron después de la versión 0.98.0. Si usa esa versión, siga las instrucciones de [Chanfro 2D] del apartado anterior.',
  intro:'En [Geometria], elija las piezas de la operación. Seleccione aristas horizontales a la misma altura Z. Para alturas distintas, cree operaciones separadas. La vista previa aparece antes de calcular la trayectoria.',
  columns:['Modo','Cuándo usarlo'],
  modes:['Haga clic en la parte central de un tramo. En un modelo STEP también puede elegir un arco o un círculo.','Haga clic en un tramo para seguir las aristas conectadas sin ramificaciones. También admite cadenas abiertas.','Haga clic en el perímetro o en el borde de un agujero. Si hay un hueco en el dibujo, el contorno no se puede seleccionar como cerrado.'],
  join:'[Unir arestas conectadas] agrupa los tramos seleccionados que comparten un extremo. Los huecos quedan abiertos. Compare el número de aristas y de cadenas. Si coinciden tres tramos, seleccione solo el recorrido deseado.',
  detect:'En un sólido, use [Detectar lado automaticamente] y compruebe que la herramienta esté del lado libre. En DXF o SVG, defina el lado manualmente. En líneas abiertas, interprete izquierda y derecha en el sentido del marcador blanco. En un perfil cerrado, use [Dentro] para el borde de un agujero ya abierto y [Fora] para el perímetro exterior.',
  example:'Ejemplo con dos placas',
  steps:['Marque las dos placas y elija [Usar silhueta inteira]. El rosa indica la arista seleccionada y el verde muestra la trayectoria compensada.','Para corregir solo la segunda placa, haga clic en su flecha circular. La flecha se vuelve amarilla. La primera conserva su ajuste aunque ambas sean copias del mismo modelo.','Si se superponen las flechas, busque la pieza y el número en [Seleção]. Ajuste [Lado de corte] o pulse [Inverter lado]. Para quitar solo esta corrección, elija la primera opción de la lista de lados. [Repor lados] elimina todas las correcciones individuales de la operación.'],
  review:'Si una arista aparece en rojo, revise la pieza y el número del aviso. Compruebe la coherencia de los lados en cada cadena, la compensación y la holgura de la punta entre piezas. Tras corregir, vuelva a confirmar la preparación y la holgura, recalcule y simule. La operación guarda los ajustes manuales. Si al cambiar el modelo se pierde una referencia, vuelva a seleccionar la arista.'
 },
 de:{
  title:'2D-Fase · Kanten auswählen und Schnittseite je Werkstück wechseln',
  version:'Diese Auswahlmodi und Pfeile kamen nach Version 0.98.0 hinzu. Für diese Version gilt die vorherige Anleitung zu [Chanfro 2D].',
  intro:'Wählen Sie unter [Geometria] die Werkstücke für die Operation aus. Alle waagerechten Kanten müssen auf derselben Z-Höhe liegen. Legen Sie für andere Höhen eigene Operationen an. Die Vorschau erscheint bereits vor der Bahnberechnung.',
  columns:['Modus','Anwendung'],
  modes:['Klicken Sie in die Mitte eines einzelnen Abschnitts. Bei STEP-Modellen lassen sich auch Kreisbögen und Kreise auswählen.','Klicken Sie auf einen Abschnitt, um verbundene Kanten ohne Verzweigungen zu verfolgen. Das funktioniert auch bei offenen Ketten.','Klicken Sie auf den Umfang oder den Rand einer Bohrung. Eine Kontur mit einer Lücke lässt sich nicht als geschlossen auswählen.'],
  join:'[Unir arestas conectadas] fasst ausgewählte Abschnitte mit gemeinsamen Endpunkten zusammen. Lücken bleiben offen. Vergleichen Sie die Anzahl der Kanten und Ketten. Treffen drei Abschnitte aufeinander, wählen Sie nur den gewünschten Verlauf aus.',
  detect:'Nutzen Sie bei Volumenkörpern [Detectar lado automaticamente] und prüfen Sie, ob das Werkzeug auf der freien Seite liegt. Bei DXF und SVG legen Sie die Seite von Hand fest. Bei offenen Linien gelten links und rechts in Richtung der kleinen weißen Markierung. Wählen Sie bei geschlossenen Profilen [Dentro] für den Rand einer vorhandenen Bohrung und [Fora] für die Außenkontur.',
  example:'Beispiel mit zwei Platten',
  steps:['Markieren Sie beide Platten und wählen Sie [Usar silhueta inteira]. Rosa kennzeichnet die gewählte Kante, Grün die korrigierte Werkzeugbahn.','Klicken Sie auf den eingekreisten Pfeil der zweiten Platte. Er wird gelb. Die Einstellung der ersten Platte bleibt erhalten, auch wenn beide Kopien desselben Modells sind.','Überdecken sich die Pfeile, suchen Sie unter [Seleção] das Werkstück und die Nummer. Ändern Sie [Lado de corte] oder klicken Sie auf [Inverter lado]. Der erste Eintrag der Seitenliste löscht nur diese Korrektur. [Repor lados] entfernt alle individuellen Seitenvorgaben der Operation.'],
  review:'Bei einer roten Kante prüfen Sie Werkstück und Nummer im Hinweis. Prüfen Sie die Seiten der verketteten Abschnitte, den Platz für die Korrektur und den Freiraum der Spitze zwischen den Teilen. Bestätigen Sie nach der Änderung erneut Vorbereitung und Freiraum. Berechnen und simulieren Sie die Bahn neu. Die Operation speichert die manuellen Vorgaben. Geht der Bezug nach einer Modelländerung verloren, wählen Sie die Kante erneut aus.'
 },
 it:{
  title:'Smusso 2D · Selezionare i bordi e invertire il lato per ogni pezzo',
  version:'Queste modalità di selezione e le frecce sono state aggiunte dopo la versione 0.98.0. Per quella versione seguire le istruzioni precedenti per [Chanfro 2D].',
  intro:'In [Geometria] selezionare i pezzi da lavorare. Scegliere bordi orizzontali alla stessa quota Z. Per quote diverse creare operazioni separate. L’anteprima appare prima del calcolo del percorso.',
  columns:['Modalità','Quando usarla'],
  modes:['Fare clic al centro di un singolo tratto. Nei modelli STEP si possono scegliere anche archi e cerchi.','Fare clic su un tratto per seguire i bordi collegati senza diramazioni. Funziona anche per le catene aperte.','Fare clic sul perimetro o sul bordo di un foro. Un’interruzione impedisce la selezione come contorno chiuso.'],
  join:'[Unir arestas conectadas] raggruppa i tratti selezionati che condividono un estremo. Le interruzioni restano aperte. Confrontare il numero di bordi e di catene. Se tre tratti si incontrano, selezionare solo il percorso desiderato.',
  detect:'Su un solido usare [Detectar lado automaticamente] e verificare che l’utensile sia sul lato libero. Per DXF o SVG impostare il lato manualmente. Sulle linee aperte, sinistra e destra seguono il verso del piccolo indicatore bianco. Per un profilo chiuso scegliere [Dentro] sul bordo di un foro già aperto e [Fora] sul perimetro esterno.',
  example:'Esempio con due piastre',
  steps:['Selezionare entrambe le piastre e scegliere [Usar silhueta inteira]. Il rosa indica il bordo selezionato e il verde il percorso compensato.','Per correggere solo la seconda piastra, fare clic sulla sua freccia cerchiata. La freccia diventa gialla. La prima piastra mantiene la propria impostazione anche se le due piastre sono copie dello stesso modello.','Se le frecce si sovrappongono, cercare il pezzo e il numero in [Seleção]. Impostare [Lado de corte] o fare clic su [Inverter lado]. La prima voce dell’elenco dei lati annulla solo questa correzione. [Repor lados] elimina tutte le correzioni individuali dell’operazione.'],
  review:'Se un bordo appare in rosso, verificare il pezzo e il numero indicati nell’avviso. Controllare la coerenza dei lati lungo la catena, lo spazio per la compensazione e il passaggio della punta tra i pezzi. Dopo la correzione, confermare di nuovo preparazione e spazio libero, ricalcolare e simulare. L’operazione conserva le scelte manuali. Se una modifica al modello interrompe il riferimento, selezionare di nuovo il bordo.'
 },
 fr:{
  title:'Chanfrein 2D · Sélectionner les arêtes et inverser le côté par pièce',
  version:'Ces modes de sélection et les flèches ont été ajoutés après la version 0.98.0. Pour cette version, suivez les instructions de la section [Chanfro 2D] ci-dessus.',
  intro:'Dans [Geometria], choisissez les pièces à usiner. Sélectionnez des arêtes horizontales à la même cote Z. Pour des hauteurs différentes, créez des opérations distinctes. L’aperçu apparaît avant le calcul de la trajectoire.',
  columns:['Mode','Utilisation'],
  modes:['Cliquez au milieu d’un seul segment. Sur un modèle STEP, vous pouvez aussi choisir un arc ou un cercle.','Cliquez sur un segment pour suivre les arêtes reliées sans embranchement. Ce mode accepte aussi les chaînes ouvertes.','Cliquez sur le pourtour ou sur le bord d’un trou. Une discontinuité empêche de sélectionner le contour comme fermé.'],
  join:'[Unir arestas conectadas] regroupe les segments sélectionnés qui partagent une extrémité. Les espaces restent ouverts. Comparez le nombre d’arêtes et de chaînes. Si trois segments se rejoignent, sélectionnez uniquement le trajet voulu.',
  detect:'Sur un solide, utilisez [Detectar lado automaticamente] et vérifiez que l’outil se trouve du côté libre. Pour un DXF ou un SVG, définissez le côté manuellement. Sur une ligne ouverte, repérez la gauche et la droite dans le sens du petit repère blanc. Pour un profil fermé, choisissez [Dentro] au bord d’un trou déjà percé et [Fora] sur le périmètre extérieur.',
  example:'Exemple avec deux plaques',
  steps:['Cochez les deux plaques et choisissez [Usar silhueta inteira]. Le rose indique le bord sélectionné et le vert la trajectoire compensée.','Pour corriger uniquement la deuxième plaque, cliquez sur sa flèche entourée d’un cercle. Elle devient jaune. La première conserve son réglage, même si les deux plaques sont des copies du même modèle.','Si les flèches se chevauchent, repérez la pièce et son numéro dans [Seleção]. Réglez [Lado de corte] ou cliquez sur [Inverter lado]. La première option de la liste des côtés annule cette seule correction. [Repor lados] supprime toutes les corrections individuelles de l’opération.'],
  review:'Si une arête apparaît en rouge, vérifiez la pièce et le numéro indiqués dans l’avertissement. Contrôlez la cohérence des côtés sur la chaîne, la place pour la compensation et le dégagement de la pointe entre les pièces. Après correction, confirmez à nouveau la préparation et le dégagement, recalculez et simulez. L’opération conserve les choix manuels. Si une modification du modèle rompt la référence, sélectionnez de nouveau l’arête.'
 },
 tr:{
  title:'2B Pah Kırma · Kenar seçimi ve her parça için kesme tarafını değiştirme',
  version:'Bu seçim modları ve oklar 0.98.0 sürümünden sonra eklendi. Bu sürümü kullanıyorsanız yukarıdaki [Chanfro 2D] bölümünü izleyin.',
  intro:'[Geometria] sekmesinde işlenecek parçaları seçin. Aynı Z yüksekliğindeki yatay kenarları işaretleyin. Farklı yükseklikler için ayrı işlemler oluşturun. Takım yolunu hesaplamadan önce önizlemeyi görebilirsiniz.',
  columns:['Mod','Ne zaman kullanılır?'],
  modes:['Tek bir bölümün ortasına tıklayın. STEP modellerinde yay veya daire de seçebilirsiniz.','Dallanmadan birbirine bağlanan kenarları izlemek için bir bölüme tıklayın. Açık zincirlerde de bu modu kullanabilirsiniz.','Parçanın dış sınırına veya deliğin ağzına tıklayın. Arada boşluk varsa yol kapalı kontur olarak seçilemez.'],
  join:'[Unir arestas conectadas] ortak uç noktası olan seçili bölümleri birleştirir. Boşlukları kapatmaz. Kenar ve zincir sayılarını karşılaştırın. Üç bölüm aynı noktada buluşuyorsa yalnızca izlemek istediğiniz yolu seçin.',
  detect:'Katı modelde [Detectar lado automaticamente] seçeneğini kullanın ve takımın boş tarafta olduğunu kontrol edin. DXF veya SVG çiziminde tarafı elle belirleyin. Açık çizgilerde sol ve sağ, küçük beyaz işaretin yönüne göredir. Kapalı profilde önceden açılmış bir deliğin ağzı için [Dentro], parçanın dış çevresi için [Fora] seçin.',
  example:'İki plakalı örnek',
  steps:['Her iki plakayı işaretleyin ve [Usar silhueta inteira] seçeneğine tıklayın. Pembe çizgi seçilen kenarı, yeşil çizgi ise telafi edilmiş takım yolunu gösterir.','Yalnızca ikinci plakayı düzeltmek için daire içindeki okuna tıklayın. Ok sarıya döner. İki plaka aynı modelin kopyası olsa bile ilk plakanın ayarı değişmez.','Oklar üst üste gelirse [Seleção] listesinden parçayı ve numarayı bulun. [Lado de corte] ayarını yapın veya [Inverter lado] düğmesine tıklayın. Yalnızca bu düzeltmeyi kaldırmak için taraf listesindeki ilk seçeneği seçin. [Repor lados] işlemin tüm özel taraf ayarlarını kaldırır.'],
  review:'Kırmızı bir kenar görürseniz uyarıdaki parçayı ve numarayı kontrol edin. Zincirdeki kesme taraflarının tutarlı olduğundan, telafi için yer bulunduğundan ve takım ucunun parçalar arasından serbestçe geçtiğinden emin olun. Düzeltmeden sonra hazırlığı ve boşluğu tekrar onaylayın, takım yolunu yeniden hesaplayın ve simülasyonu çalıştırın. Elle yapılan seçimler işlemle kaydedilir. Model değiştiğinde bağlantı kaybolursa kenarı yeniden seçin.'
 },
 pl:{
  title:'Fazowanie 2D · Wybór krawędzi i zmiana strony skrawania dla każdej części',
  version:'Te tryby wyboru i strzałki dodano po wersji 0.98.0. Jeśli używasz tej wersji, postępuj według sekcji [Chanfro 2D] powyżej.',
  intro:'Na karcie [Geometria] wybierz części do obróbki. Zaznacz poziome krawędzie na tej samej wysokości Z. Dla różnych wysokości utwórz osobne operacje. Podgląd jest widoczny jeszcze przed obliczeniem ścieżki narzędzia.',
  columns:['Tryb','Kiedy stosować?'],
  modes:['Kliknij w środku pojedynczego odcinka. W modelach STEP można też wybrać łuk lub okrąg.','Kliknij odcinek, aby podążać wzdłuż połączonych krawędzi bez rozgałęzień. Tego trybu można używać także dla łańcuchów otwartych.','Kliknij zewnętrzny obrys części lub krawędź otworu. Jeśli w rysunku jest przerwa, ścieżki nie da się wybrać jako konturu zamkniętego.'],
  join:'[Unir arestas conectadas] łączy wybrane odcinki, które mają wspólny punkt końcowy. Nie zamyka przerw. Porównaj liczbę krawędzi z liczbą łańcuchów. Jeśli trzy odcinki spotykają się w jednym punkcie, wybierz tylko tę drogę, którą chcesz podążać.',
  detect:'W modelu bryłowym użyj opcji [Detectar lado automaticamente] i sprawdź, czy narzędzie znajduje się po wolnej stronie. W rysunku DXF lub SVG ustaw stronę ręcznie. Na liniach otwartych lewą i prawą stronę określa kierunek małego białego znacznika. W profilu zamkniętym wybierz [Dentro] dla krawędzi wcześniej wykonanego otworu, a [Fora] dla zewnętrznego obwodu części.',
  example:'Przykład z dwiema płytami',
  steps:['Zaznacz obie płyty i kliknij opcję [Usar silhueta inteira]. Różowa linia pokazuje wybraną krawędź, a zielona skompensowaną ścieżkę narzędzia.','Aby poprawić tylko drugą płytę, kliknij jej strzałkę w okręgu. Strzałka zmieni kolor na żółty. Ustawienie pierwszej płyty nie zmienia się, nawet jeśli obie płyty są kopiami tego samego modelu.','Jeśli strzałki nakładają się na siebie, znajdź część i numer na liście [Seleção]. Ustaw [Lado de corte] lub kliknij przycisk [Inverter lado]. Aby usunąć tylko tę poprawkę, wybierz pierwszą pozycję z listy stron. [Repor lados] usuwa wszystkie indywidualne ustawienia stron w operacji.'],
  review:'Jeśli zobaczysz czerwoną krawędź, sprawdź część i numer podane w ostrzeżeniu. Upewnij się, że strony skrawania w łańcuchu są spójne, że jest miejsce na kompensację i że wierzchołek narzędzia swobodnie przechodzi między częściami. Po poprawce ponownie potwierdź przygotowanie i prześwit, przelicz ścieżkę narzędzia i uruchom symulację. Wybory wprowadzone ręcznie są zapisywane razem z operacją. Jeśli po zmianie modelu powiązanie zostanie utracone, wybierz krawędź ponownie.'
 }
};

export function chamferGuide(language){
 const g=guides[language];
 const modes=['Aresta','Cadeia','Contorno fechado'];
 const html=`<h2 id="contorno-externo-chanfro-lados">${g.title}</h2>
<p class="note">${g.version.replace('[Chanfro 2D]','<a href="#contorno-externo-chanfro">[Chanfro 2D]</a>')}</p>
<p>${g.intro}</p>
<table><thead><tr>${g.columns.map(title=>`<th scope="col">${title}</th>`).join('')}</tr></thead>
<tbody>${g.modes.map((text,i)=>`<tr><th scope="row">[${modes[i]}]</th><td>${text}</td></tr>`).join('')}</tbody></table>
<p>${g.join}</p>
<p>${g.detect}</p>
<h3>${g.example}</h3>
{{screenshot:chamfer-sides}}
<ol>${g.steps.map(text=>`<li>${text}</li>`).join('')}</ol>
<p class="note">${g.review}</p>`;
 return html.replace(/\[([^\]]+)\]/g,(_,label)=>'<strong>'+translateText(label,language)+'</strong>');
}
