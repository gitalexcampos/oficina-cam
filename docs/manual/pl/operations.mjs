import {translateText} from '../../../src/i18n/i18n.js';
const ui=key=>translateText(key,'pl');

export const operationChapters = [
 {
  id:'faceamento', title:`Planowanie`,
  summary:`Obrób górną powierzchnię półfabrykatu. W razie potrzeby zdefiniuj margines zewnętrzny z każdej strony i dodatkowe przejścia.`,
  html:`
{{diagram:faceamento}}
<h2 id="faceamento-comportamento">Powierzchnia początkowa</h2>
<p>Płaszczyzną początkową jest góra półfabrykatu razem z górnym marginesem. Domyślne pojedyncze przejście obejmuje powierzchnię nominalną. Aby zebrać warstwę materiału od góry, włącz wiele przejść. Ta operacja nie dodaje osobnego naddatku na obróbkę wykańczającą.</p>
<h2 id="faceamento-campos">Przejścia</h2>
<table><thead><tr><th>Ustawienie</th><th>Działanie</th></tr></thead><tbody>
<tr><td>Krok boczny</td><td>Odległość między sąsiednimi ścieżkami. Dobierz ją do płaskiej części skrawającej narzędzia.</td></tr>
<tr><td>Margines zewnętrzny X i Y</td><td>Poszerza tylko ścieżkę narzędzia. G54 i symulowany półfabrykat się nie zmieniają.</td></tr>
<tr><td>Dodatkowe przejścia</td><td>Każde dodatkowe przejście schodzi niżej o zaprogramowaną wartość.</td></tr>
</tbody></table>
<h2 id="faceamento-programar">Programowanie</h2>
<ol><li>Wybierz cały półfabrykat albo odpowiedni ograniczony obszar. Głowica frezarska z płytkami wymaga całego półfabrykatu i wejścia spoza materiału.</li><li>Sprawdź płaskie czoło narzędzia, długość części skrawającej i limit obrotów. Dla frezu torusowego lub stożkowego płaskiego ogranicz krok do średnicy płaskiej części czoła.</li><li>Sprawdź pierwsze wejście, płaszczyznę końcową i wyjście poza krawędzie, a następnie oblicz ścieżkę.</li></ol>
<h2 id="faceamento-exemplo">Przykład</h2>
<p>Jeśli zero G54 leży na górze, przejście początkowe przebiega na Z0. Trzy dodatkowe przejścia po 0,5 mm obrabiają kolejno poziomy −0,5, −1 i −1,5 mm.</p>
<h2 id="faceamento-conferir">Kontrola w symulacji</h2>
<p>Ograniczony obszar może wymagać wejścia pionowego. Sprawdź, czy narzędzie może się zagłębiać pionowo. Przy wyjściu poza półfabrykat zwróć uwagę na mocowania, oprawkę i zakresy osi. Jeśli rzeczywisty półfabrykat jest większy od zdefiniowanego, nadmiaru nie widać w symulacji.</p>
`
 },
 {
  id:'desbaste-camadas', title:`Obróbka zgrubna warstwami (starsze projekty)`,
  summary:`Odczytaj równoległe ścieżki obróbki zgrubnej ze starszych projektów. W nowym projekcie rozważ aktualną obróbkę zgrubną 3D.`,
  html:`
{{diagram:desbaste-camadas}}
<h2 id="desbaste-camadas-comportamento">Zasada działania</h2>
<p>Na każdej warstwie Z narzędzie prowadzi równoległe linie. Podnosi się tam, gdzie trzeba chronić model. Odstęp warstw, odstęp linii i dokładność próbkowania powierzchni są od siebie niezależne.</p>
<h2 id="desbaste-camadas-campos">Pola</h2>
<p>Kierunek wyznacza oś, wzdłuż której biegną linie. Krok boczny to odległość między dwiema sąsiednimi liniami. Krok pionowy to górna granica odstępu między warstwami. Naddatek zostawia materiał na późniejszą obróbkę wykańczającą.</p>
<h2 id="desbaste-camadas-programar">Otwieranie starszego projektu</h2>
<p>Najpierw zapisz projekt pod inną nazwą. Sprawdź, czy bieżąca maszyna i narzędzie odpowiadają zapisanym wartościom. Przejrzyj wysokości i obszar. Jeśli stara ścieżka jest nieaktualna, przelicz ją ponownie razem z pozostałymi operacjami.</p>
<h2 id="desbaste-camadas-exemplo">Przykład</h2>
<p>W widoku z boku prześledź ruch w Z linii przechodzącej nad wyspą. Na górnych warstwach cały obszar może wyglądać na otwarty. Niżej narzędzie powinno się podnieść przy zbliżaniu się do wyspy i opuścić dopiero po zejściu z części.</p>
<h2 id="desbaste-camadas-limites">Ograniczenia</h2>
<p>Wąskie obszary mogą pozostać nieobrobione ze względu na średnicę narzędzia. Ten sposób prowadzenia linii nie zapewnia stałego obciążenia promieniowego. Porównując z operacją <a href="#adaptativo-3d">Obróbka zgrubna 3D</a>, użyj tego samego półfabrykatu, narzędzia i naddatku.</p>
`
 },
 {
  id:'adaptativo-3d', title:`Obróbka zgrubna 3D`,
  summary:`Usuń warstwami nadmiar materiału wokół reliefów i części bryłowych. Zostaw naddatek na obróbkę wykańczającą.`,
  html:`
{{diagram:adaptativo-3d}}
<h2 id="adaptativo-3d-comportamento">Warstwy i ścianki</h2>
<p>Na każdym poziomie skrawania narzędzie prowadzi kontury wokół części i wysp. Aby zmniejszyć stopnie na pochyłych ściankach, można dodać przejścia pośrednie wykonywane od dołu do góry. Nie obrabiają one ponownie całej kieszeni. Na <a href="#geometria-faces">otwartej ścianie</a> narzędzie może wejść od krawędzi półfabrykatu.</p>
<h2 id="adaptativo-3d-estrategias">Wybór strategii</h2>
<table><thead><tr><th>Strategia</th><th>Kiedy ją wybrać?</th></tr></thead><tbody>
<tr><td>Zwykła</td><td>Do pracy po konturach z krokiem bocznym. Sam krok nie gwarantuje stałego obciążenia.</td></tr>
<tr><td>Adaptacyjna</td><td>Aby zmieniać przejście zależnie od pozostałego materiału i ograniczać obciążenie promieniowe.</td></tr>
<tr><td>Trochoidalna</td><td>Aby w wąskich obszarach posuwać się kolejnymi łukami.</td></tr>
<tr><td>Automatyczna</td><td>Aby zależnie od geometrii rozważyć ścieżki adaptacyjne i trochoidalne. Cały obszar może pozostać w jednej strategii.</td></tr>
</tbody></table>
{{screenshot:roughing3d}}
<h2 id="adaptativo-3d-campos">Ustawienia skrawania</h2>
<p>Krok pionowy i krok podnoszenia przy ściankach ustaw osobno. W strategii adaptacyjnej krok boczny zastępuje obciążenie promieniowe. Użyj zakresu 1,1–50% średnicy narzędzia i chwytu nie grubszego niż część skrawająca. Spirala jest sprawdzana osobno. Docelowa wartość promieniowa nie mierzy rzeczywistej siły skrawania.</p>
<h2 id="adaptativo-3d-programar">Programowanie</h2>
<ol><li>Wybierz ścianę, zarys lub kieszeń. Sprawdź obszar do obróbki i wyspy, które mają być chronione.</li><li>Zdefiniuj właściwe narzędzie, obroty i posuwy. Sprawdź, czy jest miejsce na spiralę i czy narzędzie może wejść w materiał.</li><li>Wybierz zakres Z i naddatek na obróbkę wykańczającą. Oblicz, przejrzyj warstwy i dodaj operację do drzewa.</li></ol>
<h2 id="adaptativo-3d-exemplo">Przykład</h2>
<p>Od góry do głębokości 8 mm przy maksymalnym kroku 2 mm należy oczekiwać czterech głównych odstępów. Na pochyłych ściankach mogą się pojawić dodatkowe poziomy pośrednie. Kieruj się rzeczywistymi poziomami w wyniku i pozostałym materiałem.</p>
<h2 id="adaptativo-3d-ligacoes">Połączenia w obrębie warstwy</h2>
<p>Jeśli przejście przez już otwarty obszar na tym samym poziomie zostanie potwierdzone, połączenie można wykonać z niewielkim uniesieniem w Z. Gdy brakuje odpowiedniego prześwitu, potrzebne jest zwykłe wycofanie. Sprawdź, czy połączenie nie przechodzi przez wyspę ani przez nieobrobiony materiał.</p>
<h2 id="adaptativo-3d-cantos">Obciążenie w narożach i ruch</h2>
<p>W ostrych narożach, jeśli jest na to miejsce, można zastosować małe przejście styczne i zmniejszony posuw. Dla Mach3 początkowym trybem w 3D jest G64. Zaokrąglanie naroży może zwiększyć obciążenie. Aby uzyskać dokładne zatrzymanie w ruchach krytycznych, rozważ zgodny tryb hybrydowy albo G61.</p>
<h2 id="adaptativo-3d-conferir">Kontrola końcowa</h2>
<p>Sprawdź prześwit chwytu i oprawki, zwłaszcza przy pierwszym wejściu, przy sąsiedniej ściance, wyspie i materiale pozostałym u góry. Przy niewystarczającym zasięgu nie wpisuj długości narzędzia większej od rzeczywistej.</p>
<h2 id="adaptativo-estoque-restante">Materiał pozostały po poprzednich operacjach</h2>
<p>Oblicz wcześniejsze ścieżki w tej samej konfiguracji. W operacji z mniejszym narzędziem użyj pozostałego materiału. Naroża, do których poprzedni frez nie dotarł, i pasy pozostawione poza wybranym obszarem mogą zostać ocenione ponownie. Jeśli zmieni się poprzednie narzędzie, geometria, kolejność lub Z, odśwież operacje zależne. Założenie obróbki trójosiowej z góry nie weryfikuje wszystkich podcięć.</p>
`
 },
 {
  id:'desbaste-2d', title:`Obróbka zgrubna 2D`,
  summary:`Wybierz materiał z kieszeni o płaskim dnie lub ze zdefiniowanych obszarów, na jednym poziomie albo na kilku.`,
  html:`
{{diagram:desbaste-2d}}
<h2 id="desbaste-2d-comportamento">Obszar skrawania</h2>
<p>Operacja nie prowadzi narzędzia tylko po obwodzie konturu, lecz obejmuje cały dostępny obszar. Po stronie wewnętrznej obrabia wybrany obszar, po zewnętrznej część sięgającą do granicy półfabrykatu. Dla dna z pliku STEP sprawdź rzeczywistą granicę i pętle wewnętrzne, a w plikach DXF i SVG profile zamknięte.</p>
<h2 id="desbaste-2d-ordem">Która kieszeń najpierw?</h2>
<p>W nowych operacjach kolejność Według kieszeni kończy każdą kieszeń na wszystkich jej głębokościach. Ogranicza to długie przejazdy na każdej warstwie, zwłaszcza między dwiema odległymi kieszeniami. Kolejność Według warstwy obrabia wszystkie kieszenie na tym samym poziomie. Starsze operacje bez zapisanej kolejności mogą zachować kolejność według warstwy. Wspólne otwarcia są najpierw obrabiane razem.</p>
<h2 id="desbaste-2d-campos">Przejścia i strategia</h2>
<table><thead><tr><th>Opcja</th><th>Co sprawdzić</th></tr></thead><tbody>
<tr><td>Zwykła</td><td>Krok boczny, krok pionowy i kierunek obróbki</td></tr>
<tr><td>Adaptacyjna</td><td><a href="#adaptativo-2d">Obciążenie promieniowe i spirala</a></td></tr>
<tr><td>Trochoidalna</td><td>Prześwit między frezem a rowkiem, wejście i wyjście</td></tr>
<tr><td>Automatyczna</td><td>Przejścia zależne od obszaru i rzeczywisty limit obciążenia</td></tr>
</tbody></table>
{{screenshot:roughing2d}}
<h2 id="desbaste-2d-altura-anterior">Wysokość poprzedniej operacji</h2>
<p>Przy jednej płaszczyźnie najniższa wysokość skrawania poprzedniej operacji jest oceniana z uwzględnieniem bieżącej dolnej i górnej granicy oraz naddatku. Poprzednia ścieżka musi być aktualna. Aby uzyskać dokładnie żądaną głębokość, wybierz wprost odniesienie wysokości i limit wielu przejść.</p>
<h2 id="desbaste-2d-paredes">Naddatek na ściankach</h2>
<p>Jeśli poprzednia operacja zostawiła naddatek na ściankach, nie dopuść, aby przy krótkiej części skrawającej chwyt ocierał o ściankę. CAM może odsunąć przejścia, aby zachować wymaganą odległość. Sprawdź ostrzeżenie i pas pozostawiony przy krawędzi.</p>
<h2 id="desbaste-2d-programar">Programowanie</h2>
<ol><li>Wybierz narzędzie z płaskim czołem i odpowiednią strategię. W geometrii zaznacz <a href="#geometria-faces">ściany</a> lub kieszenie.</li><li>Sprawdź stronę wewnętrzną lub zewnętrzną, krok boczny i naddatek. Przy pracy warstwami zdefiniuj głębokość do modelu albo, dla rysunku, stałą głębokość.</li><li>Sprawdź krok pionowy oraz <a href="#operacoes-ligacoes">wejście i wyjście</a>. Oblicz i zasymuluj każdy poziom.</li></ol>
<h2 id="desbaste-2d-exemplo">Przykład</h2>
<p>Przy głębokości 10 mm i maksymalnym zagłębieniu 4 mm sprawdź głębokości 4, 8 i 10 mm. Przy kolejności według kieszeni pierwsza kieszeń musi zostać ukończona przed pierwszym przejściem w drugiej. W kieszeniach z siatką adaptacyjną program sprawdza pokrycie przy ścianach i wyspach. W wąskich przejściach sprawdź w symulacji, czy jest miejsce na średnicę frezu, naddatek i prześwit po obu stronach.</p>
<p>Dla jednej części w trybie XYZ wybierz płaskie dno prostokątnego rowka równoległego do osi X lub Y, zaznaczając ścianę lub dno kieszeni STEP. Użyj frezu walcowo-czołowego, który mieści się w rowku i ma ostrza wystarczająco długie na całą głębokość. W <strong>obróbce zgrubnej 2D</strong> zwykłej, adaptacyjnej, trochoidalnej lub automatycznej oraz w <strong>obróbce zgrubnej 3D</strong> zwykłej lub z kontrolą obciążenia promieniowego ścieżka może automatycznie wykroczyć poza jeden lub oba końce rowka, aby oczyścić naroża.</p>
<p>Program sprawdza, czy dno i zewnętrzna ściana mają wspólną krawędź na całej szerokości wylotu i czy w tym kierunku nie ma dodatkowego marginesu półfabrykatu. Zamknięte końce pozostają chronione. W strategiach eksperymentalnych 2D i obróbce zgrubnej 3D wymagany jest także wolny przejazd bez zarejestrowanych mocowań i bez jawnie określonych ruchów wejścia lub wyjścia. W symulacji sprawdź materiał pozostały w narożach i odległość, na jaką frez wyjeżdża poza półfabrykat. Zweryfikuj rzeczywisty półfabrykat, zamocowanie i dostępny zakres ruchu maszyny.</p>
<h2 id="desbaste-2d-problemas">Jeśli obszar wygląda na pusty</h2>
<p>Sprawdź wybraną stronę, obowiązujący zakres Z i szerokość w świetle między wyspą a ścianką. Jeśli spirala się nie mieści, użyj mniejszego narzędzia lub odpowiedniego wejścia. Nie ignoruj ostrzeżenia o mocowaniu.</p>
`
 },
 {
  id:'contorno-externo', title:`Kontur 2D`,
  summary:`Określ profil i stronę narzędzia, aby wyciąć część, obrobić otwór wewnętrzny lub obsługiwane linie.`,
  html:`
{{diagram:contorno-externo}}
<h2 id="contorno-externo-comportamento">Wybierz granicę</h2>
<p>Użyj całego zarysu, kieszeni, ściany lub profilu wektorowego. Jeśli ściana STEP ma więcej niż jedną pętlę, wybierz osobno tę, która ma być wycinana. Odróżnij otwór wewnętrzny od obwodu zewnętrznego. Ścieżka narzędzia jest kompensowana względem środka frezu.</p>
<p>Przy każdym nowym wejściu ruch szybki kończy się 2 mm nad półfabrykatem lub na bezpiecznej wysokości Z, jeśli jest niższa. Jeśli wejście boczne zaczyna się wyżej, ruch szybki kończy się na tej wysokości. Dalszy zjazd odbywa się z posuwem zagłębiania. Frezy kształtowe z wejściem bocznym oraz wejścia boczne na liniach otwartych nadal zjeżdżają z posuwem od bezpiecznej wysokości Z.</p>
<h2 id="contorno-externo-rampa">Rampa ciągła</h2>
<p>Dla zamkniętego profilu wewnętrznego lub zewnętrznego użyj na karcie Przejścia opcji Rampa ciągła. Wybierz frez walcowo-czołowy, torusowy lub stożkowy płaski, który może pracować na rampie i ma część skrawającą wystarczającą na całą głębokość.</p>
<p>Wybierz frezowanie współbieżne lub przeciwbieżne. Kierunek ruchu zależy od strony konturu i obrotów wrzeciona. Po zmianie obrotów przelicz ścieżkę. Na okręgach STEP lub DXF bez mostków rampa ciągła może użyć G2/G3 z osią Z. Gdy nie można zweryfikować helisy, zejście używa G1. Opcja Pierwotny (G1) zachowuje rampę starszych projektów.</p>
<p>Dla głębokości 5 mm ustaw 0,5 mm na obrót, kąt najwyżej 2° i jedno przejście wykańczające. Posuw na rampie dobierz do narzędzia. Jeśli skompensowany obwód jest wystarczający, narzędzie schodzi w 10 obiegach bez wycofania i kończy 11. obieg na stałym poziomie Z. Na krótkich profilach limit kąta może wymagać większej liczby obiegów. Głębokość jest rozkładana równomiernie.</p>
<p>Po obliczeniu sprawdź rzeczywiste zagłębienie na obieg, liczbę obiegów i szacowany czas. Zasymuluj uniesienia nad mostkami i przejazdy między profilami. Możesz wybrać od 1 do 10 przejść wykańczających. Tego trybu nie można użyć dla pojedynczo wybranych linii.</p>
<p>Zmiana obrotów, liczby ostrzy, posuwu na ząb lub prędkości skrawania (Vc) zmienia posuw na rampie proporcjonalnie do posuwu skrawania. Bezpośrednia zmiana posuwu skrawania zachowuje posuw na rampie. Aby ustalić nową proporcję, zmień posuw na rampie. Posuw zagłębiania pozostaje bez zmian.</p>
<h2 id="contorno-externo-passadas">Strona, odsunięcie i przejścia</h2>
<p>Dodatkowe odsunięcie jest początkowo wyłączone. Dla granicy Ø20 mm odsunięcie 2 mm do wewnątrz daje cel Ø16 mm, a na zewnątrz Ø24 mm. Następnie uwzględniany jest promień narzędzia. Jeśli odsunięcie likwiduje granicę, użyj mniejszej wartości.</p>
<p>Na zamkniętym profilu przy wielu przejściach do 10° zachowane są pełne okrążenia. Od 10,1° do 89,9° rampa może zakończyć się wcześniej. Wpisz 90° dla zagłębiania pionowego, jeśli jest dostępne. Rampa ciągła uwzględnia limit 45° oraz zejście na obrót. Jedno przejście ma limit 10°.</p>
<p>W operacji <strong>${ui('Contorno 2D')}</strong> wybierz <strong>${ui('Passadas')} → ${ui('Passagens em profundidade')} → Wiele przejść → Kąt rampy 90°</strong>. Użyj zamkniętego profilu na jednej części w trybie XYZ. Zacznij od góry półfabrykatu, ustaw maksymalne zagłębienie na warstwę, pozostaw zerową dodatkową szerokość i wyłącz boczne wejścia i wyjścia. Na każdej warstwie frez zagłębia się w tym samym punkcie XY i raz obiega profil bez dodatkowego przejścia wyrównującego. Starsze projekty zachowują zapisany tryb.</p>
<p>Użyj frezu walcowo-czołowego skrawającego w osi, dopuszczonego przez producenta do pionowego zagłębiania. Po wybraniu trybu wpisz posuw osiowy w polu <strong>${ui('Ferramenta')} → ${ui('Mergulho')}</strong> lub <a href="#ferramentas-cadastrar">ponownie zastosuj frez z biblioteki</a> i sprawdź wartość. Sprawdź zasięg do dna. Przy mostkach mocujących wymagane jest potwierdzone wolne miejsce na zagłębienie. Zadbaj o to, by przedmiot i wycinany środek pozostały zamocowane do końca cięcia. Luźny środek nadal stanowi zagrożenie.</p>
<h2 id="contorno-externo-linhas">Linie i narzędzia skrawające bokiem</h2>
<p>W operacji <strong>${ui('Contorno 2D')}</strong> wybierz <strong>${ui('Geometria')} → ${ui('Selecionar linhas')}</strong>. Przy frezie walcowo-czołowym, torusowym lub stożkowym płaskim wybierz opcję <strong>${ui('Esquerda da seta')}</strong> albo <strong>${ui('Direita da seta')}</strong>. Kliknij białą strzałkę na zaznaczonym odcinku, aby zmienić stronę tylko dla tego odcinka. Kierunek wejścia po rampie pozostaje bez zmian. Ponowne kliknięcie strzałki przywraca poprzednią stronę. Aby usunąć odcinek z zaznaczenia, kliknij go poza strzałką. Żółta linia pokazuje przesunięty tor środka frezu.</p>
<p>Na linii otwartej sprawdź kierunek i końce. Przy jaskółczym ogonie, rowku teowym, otworze kluczowym lub profilu specjalnym skrawającym bokiem główka narzędzia musi się zmieścić przy wejściu i wyjściu. W rowku nieprzelotowym wróć na głębokości skrawania. Nie wolno podnosić Z, gdy główka jest w materiale. Do zaokrąglania krawędzi użyj końcówki skrawającej bez łożyska i głębokości nie większej niż promień naroża.</p>
<h2 id="contorno-externo-placa">Kontrolowane wejście w płytę ofiarną</h2>
<p>W trybie XYZ otwórz <strong>${ui('Contorno 2D')} → ${ui('Alturas')}</strong>. W polu <strong>${ui('Referência do limite inferior')}</strong> wybierz <strong>${ui('Placa de sacrifício')}</strong>. W polu <strong>${ui('Penetração · mm')}</strong> wpisz co najmniej 0,001 mm. Przy materiale 10 mm z górą na G54 Z0 dodatkowe wcięcie <strong>0,2</strong> mm prowadzi wierzchołek narzędzia do pozycji G54 Z−10,200 mm. Sprawdź fizycznie grubość płyty ofiarnej, mostki i sposób zamocowania.</p>
<h2 id="contorno-externo-guias">Mostki mocujące</h2>
<p>Mostki prostokątne lub trójkątne utrzymują część na miejscu po zakończeniu cięcia. Szerokość i wysokość dobierz do części, narzędzia i zamocowania. Wysokość mierzy się od dolnej linii cięcia. Jeśli wejście w płytę ofiarną jest włączone, sprawdź osobno rzeczywistą grubość mostka w obrębie części.</p>
<h2 id="contorno-externo-programar">Programowanie</h2>
<ol><li>Otwory wewnętrzne zaplanuj przed obwodem zewnętrznym. Wybierz odpowiedni profil i stronę.</li><li>Wybierz sposób zagłębiania, krok, głębokość końcową i w razie potrzeby mostki. Jeśli używasz rampy, sprawdź jej kąt i dostępną długość.</li><li>Zasymuluj każde wejście i końcowe wycofanie. Upewnij się, że część nie przesunie się po uwolnieniu.</li></ol>
<h2 id="contorno-externo-exemplo">Przykład toru środka</h2>
<p>Przy celu zewnętrznym Ø20 mm i frezie walcowo-czołowym Ø4 mm bez dodatkowego naddatku środek narzędzia obiega obwód Ø24 mm. Przy cięciu wewnętrznym średnica toru środka wynosi Ø16 mm. Nie są to średnice gotowej części.</p>
<h2 id="contorno-externo-limites">Ograniczenia</h2>
<p>Nie używaj łańcucha otwartego ani rozgałęzionego jako profilu zamkniętego. Jeśli brakuje drogi na rampę, nie wymuszaj pionowego zagłębiania. Nie eksportuj programu, dopóki nie usuniesz kolizji narzędzia lub mocowania.</p>
<h2 id="contorno-externo-chanfro">${ui('Chanfro 2D')}</h2>
<p>Wybierz górną krawędź. Dla frezu V podaj kąt całkowity, dla frezu stożkowego płaskiego kąt na stronę. Użyj 1–100 przejść i co najmniej 0,001 mm efektywnej głębokości na przejście. Stożek skrawający musi objąć przesunięcie wierzchołka i głębokość po uwzględnieniu naddatku. Dla wylotu otworu wybierz tylko odpowiednią pętlę wewnętrzną.</p>
{{screenshot:chamfer}}
`
 },
 {
  id:'paralelo-3d', title:`Równoległa 3D`,
  summary:`Wykończ powierzchnię równoległymi przejściami. Wartość Z zmienia się zależnie od styku narzędzia z powierzchnią.`,
  html:`
{{diagram:paralelo-3d}}
<h2 id="paralelo-3d-comportamento">Przejścia i nawroty</h2>
<p>Na każdej linii narzędzie podąża za otaczającym reliefem z uwzględnieniem geometrii frezu. Bliskie pełne linie mogą się łączyć nawrotem stycznym, jeśli jest na to miejsce. Między oddzielnymi wyspami potrzebny jest bezpieczny przejazd.</p>
<h2 id="paralelo-3d-campos">Ustawienia podstawowe</h2>
<table><thead><tr><th>Pole</th><th>Co sprawdzić</th></tr></thead><tbody>
<tr><td>Kąt</td><td>0° wzdłuż X układu G54, 90° wzdłuż Y, 45° po przekątnej. Patrząc z góry, kierunek dodatni jest przeciwny do ruchu wskazówek zegara.</td></tr>
<tr><td>Krok boczny</td><td>Odległość prostopadła do linii. Im mniejsza, tym gęstsze przejścia.</td></tr>
<tr><td>Tolerancja</td><td>Próbkowanie i dopuszczalna odchyłka geometryczna.</td></tr>
<tr><td>Wiele warstw</td><td>Jeśli jest materiał do usunięcia, narzędzie schodzi ustawionym krokiem pionowym.</td></tr>
</tbody></table>
<h2 id="paralelo-3d-programar">Programowanie</h2>
<p>Wybierz frez kulowy i odpowiedni zasięg. W geometrii wybierz ścianę lub kieszeń. Dla ścian STEP sprawdź obsługiwany styk CAD, a dla STL jakość siatki. Sprawdź zakres skrawania i materiał pozostały po wcześniejszej obróbce zgrubnej.</p>
<h2 id="paralelo-3d-exemplo">Porównanie kątów</h2>
<p>Wypróbuj 0°, 45° i 90° z tym samym narzędziem i krokiem. Długie odcinki proste i liczba nawrotów wpływają na czas, a strome zbocza na wysokość nierówności pozostających między przejściami. Najpierw porównaj jakość powierzchni, potem cały cykl.</p>
<h2 id="paralelo-3d-suavizacao">Wygładzanie ścieżki</h2>
<p>Filtr zmniejsza liczbę zbędnych punktów w zgodnych ruchach skrawających. Nie można ścinać drogi ponad reliefem. Jeśli geometria i postprocesor na to pozwalają, mogą powstać ruchy G2/G3. Gdy zmiana Z na łuku jest nieodpowiednia, pozostają odcinki liniowe. Podgląd, symulacja i materiał pozostały dla kolejnych operacji korzystają z tej samej przefiltrowanej ścieżki.</p>
<h2 id="paralelo-3d-ferramentas">Wybór narzędzia</h2>
<p>Mały frez kulowy dociera do szczegółów, ale chwyt lub oprawka mogą uderzyć w ściankę. We frezie stożkowym kulowym R oznacza promień wierzchołka. Sprawdź kąt stożka, wysięg i wysokie powierzchnie z boku.</p>
<h2 id="paralelo-3d-pre-desbaste">Przygotowanie przed obróbką wykańczającą</h2>
<p>Nie zaczynaj jednowarstwowej obróbki wykańczającej bezpośrednio w półfabrykacie. Najpierw zasymuluj obróbkę zgrubną, a następnie zależnie od pozostałej grubości wybierz wstępną obróbkę zgrubną lub wiele warstw. Potwierdzenie przygotowanego materiału nie zastępuje rzeczywistego skrawania.</p>
<h2 id="paralelo-3d-conferir">Wynik</h2>
<p>Sprawdź materiał pozostały na grzbietach, w zagłębieniach i na końcach linii. <a href="#operacoes-entre-passadas">Połączenia między przejściami</a> mogą skrócić czas. Zachowanie Mach3 w narożach w trybie G64 może się różnić od symulacji.</p>
`
 },
 {
  id:'furacao', title:`Wiercenie`,
  summary:`Wyznacz środki, wybierz odpowiedni cykl i narzędzie. Odróżniaj dno otworu od głębokości wierzchołka narzędzia.`,
  html:`
<h2 id="furacao-escolher">Wybór operacji</h2>
<table><thead><tr><th>Cel</th><th>Operacja</th></tr></thead><tbody>
<tr><td>Wiercenie wiertłem lub frezem walcowo-czołowym</td><td><a href="#furacao-simples">${ui('Furação')}</a></td></tr>
<tr><td>Powiększenie otworu frezem</td><td><a href="#furacao-fresamento">${ui('Fresamento de furos')}</a></td></tr>
<tr><td>Gniazdo pod łeb śruby</td><td><a href="#furacao-alojamentos">${ui('Alojamentos de parafusos')}</a></td></tr>
<tr><td>Gwint wykonywany frezem</td><td><a href="#furacao-rosca">${ui('Rosqueamento com fresa')}</a></td></tr>
<tr><td>Gwint wykonywany gwintownikiem</td><td><a href="#furacao-macho">${ui('Rosqueamento com macho')}</a></td></tr>
<tr><td>Załamanie krawędzi</td><td><a href="#contorno-externo-chanfro">${ui('Chanfro 2D')}</a></td></tr>
</tbody></table>
<h2 id="furacao-simples">Wiercenie proste i głębokie</h2>
<p>Wybierz otwór STEP albo kołowy profil DXF lub SVG bądź wpisz środek XY. Sprawdź automatycznie wykrytą średnicę oraz wlot i dno otworu. Grupuj środki o wspólnym narzędziu i głębokości. Różne głębokości rozdziel.</p>
<p>Przy obróbce jednej części w trybie XYZ, bez złożenia i osi obrotowej, wybierz <strong>${ui('Furação simples')}</strong> lub <strong>${ui('Furação profunda')}</strong>. Aby użyć tego samego frezu walcowo-czołowego co w operacji <strong>${ui('Contorno 2D')}</strong>, zastosuj ten sam wpis z biblioteki. Upewnij się, że w obu operacjach używasz fizycznie tego samego frezu i tego samego numeru T. Średnica otworu musi być równa średnicy frezu. Końcowa współrzędna Z określa płaskie dno bez stożka wierzchołkowego.</p>
<p>Sprawdź w dokumentacji producenta, czy frez skrawa w osi i czy można go zagłębiać pionowo z wybranym posuwem Z. Sama nazwa, np. „corn teeth”, tego nie potwierdza. Użyj posuwu z pola <strong>${ui('Mergulho')}</strong> w bibliotece lub wpisz wartość w polu <strong>${ui('Avanço de furação · mm/min')}</strong>. Sprawdź długość części skrawającej, zasięg, prześwit przy dnie, mocowania i odprowadzanie wiórów.</p>
<p>Zamocuj przedmiot. Po otwarciu zapisanego pliku <a href="#ferramentas-cadastrar">ponownie zastosuj frez w operacji</a> i sprawdź posuw w osi Z.</p>
<h2 id="furacao-ciclos">Cykle</h2>
<table><thead><tr><th>Rodzaj</th><th>Zachowanie</th></tr></thead><tbody>
<tr><td>Proste</td><td>Jedno zejście posuwem do celu.</td></tr>
<tr><td>Głębokie</td><td>Pełne wycofanie ponad wlot po każdym stopniu. Dla głębokości 10 mm i stopnia 4 mm: 4, 8 i 10 mm.</td></tr>
<tr><td>Łamanie wióra</td><td>Krótkie cofnięcie, co najmniej 0,001 mm i mniejsze od stopnia. Jeśli potrzebne jest pełne usuwanie wiórów, wybierz wiercenie głębokie.</td></tr>
<tr><td>Postój na dnie</td><td>Sprawdź czas postoju na dnie i ustawienie sekund lub milisekund w postprocesorze.</td></tr>
<tr><td>Nawiercanie, pogłębianie stożkowe i rozwiercanie</td><td>Jedno zejście na otwór. Przy pogłębianiu stożkowym i rozwiercaniu potwierdź średnicę otworu wstępnego i dostępną głębokość.</td></tr>
</tbody></table>
<h2 id="furacao-ponta">Głębokość wierzchołka</h2>
<p>W wiertle Ø6 mm o kącie 118° stożkowy wierzchołek ma około 1,80 mm. Gdy wierzchołek zejdzie na 10 mm, pełna średnica sięga około 8,20 mm. Sprawdź prześwit pod spodem, długość części skrawającej i bezpieczny poziom Z między otworami. Nie zakładaj automatycznego przejścia na wylot.</p>
<h2 id="furacao-fresamento">${ui('Fresamento de furos')}</h2>
<p>Wybierz otwór większy od średnicy narzędzia. Sprawdź środki, średnicę nominalną, zagłębienie spirali i naddatek promieniowy. Upewnij się, że narzędzie może usuwać materiał aż do środka albo że otwór wstępny jest wystarczający. Zależnie od postprocesora spirala jest zapisywana odpowiednimi łukami lub zweryfikowanymi odcinkami prostymi.</p>
{{screenshot:bore}}
<h2 id="furacao-rosca">${ui('Rosqueamento com fresa')}</h2>
<p>W XYZ wybierz gwint metryczny ISO, metryczny drobnozwojny, UNC, UNF lub wymiar niestandardowy. Profil wymienionych standardów ma 60°. T19 to przykład frezu jednorzędowego dla skoku 1–1,25 mm, a T20 frezu trzyrzędowego dla skoku 1,25 mm. Sprawdź szyjkę i wysięg.</p>
<p>Dla zwojności 2–4 potrzebny jest frez jednorzędowy. Posuw osiowy na obrót to skok × zwojność. Gwint dwuzwojny o skoku 1 mm wymaga 2 mm/obrót. Zostaw wysokość na co najmniej jeden pełny obrót. Liczba przejść promieniowych wynosi 1–20, a powtórzeń wykańczających 0–5.</p>
{{screenshot:thread}}
<h2 id="furacao-macho">${ui('Rosqueamento com macho')}</h2>
<p>Jednozwojny gwint wewnętrzny wymaga gotowego otworu wstępnego i cyklu G33.1 w LinuxCNC. Włącz tę funkcję dla maszyny tylko po sprawdzeniu sprzężenia zwrotnego położenia i indeksu wrzeciona, sygnału osiągnięcia obrotów, synchronizacji i obrotu w obu kierunkach. Wpisz zmierzony wybieg przy nawrocie i wiarygodny zakres obrotów.</p>
<p>Przykłady M6 × 1, gwintownik skrawający T21 i wygniatający T22, wymagają różnych otworów wstępnych. Preset zmienia tylko obroty. CAM oblicza posuw. Zostaw na obu końcach wystarczający prześwit na przyspieszenie osi Z i nawrót.</p>
{{screenshot:tap}}
<h2 id="furacao-alojamentos">${ui('Alojamentos de parafusos')}</h2>
<p>Zależnie od łba śruby wybierz pogłębienie stożkowe albo gniazdo walcowe z płaskim dnem. Zmierz średnicę i głębokość otworu wstępnego. Sprawdź w każdym środku geometrię narzędzia, średnicę łba i wysokość dna. Symulacja nie dowodzi rzeczywistego dopasowania śruby.</p>
{{screenshot:screw-seat}}
`
 },
 {
  id:'adaptativo-2d', title:`Adaptacyjna 2D (eksperymentalna)`,
  summary:`Celem jest kontrola szerokości skrawania na otwartym obszarze i w ciasnych narożach. Wartość docelowa nie jest pomiarem fizycznej siły skrawania.`,
  html:`
<p><strong>Wybór jednej kieszeni w zakładce Geometria.</strong> Dla STEP lub powiązanej bryły z danymi STEP użyj
opcji <strong>Ogranicz według ścian</strong> i kliknij widoczne płaskie dno. Dla siatki użyj opcji <strong>Ogranicz
według kieszeni</strong> i kliknij wewnątrz otworu w widoku z góry. Dla DXF lub SVG użyj opcji <strong>Wybierz
profile wektorowe</strong> i kliknij wewnątrz zamkniętego profilu. Nowy wybór adaptacyjny zachowuje bezpośrednio
zawarte kontury jako wyspy. Starsze projekty zachowują pierwotny wybór.</p>
<p>Niebieski oznacza dostępne kontury, żółty kieszeń pod kursorem, różowy zaznaczony obszar, a zielona linia
przerywana wyspy. Sprawdź liczbę kieszeni i Z dna, jeśli jest znane. Na siatce i rysunku kliknij kolejną kieszeń,
aby ją dodać, lub kliknij ponownie, aby ją usunąć. W razie wątpliwości powiększ widok i kliknij z dala od ścian i
wysp. Przed obliczeniem popraw przecinające się lub stykające się kontury.</p>
<p>Na siatce niebieski kolor wskazuje zamknięte otwory na wysokości wyboru. Kliknięcie może też wykryć kieszeń na
innym poziomie lub z otwartym bokiem. Aby wybrać obrys zawierający inne profile na rysunku, kliknij jego
krawędź.</p>
<h2 id="adaptativo-2d-programar">Programowanie</h2>
<p>W operacji Obróbka zgrubna 2D wybierz strategię adaptacyjną i frez walcowo-czołowy. Użyj dna STEP, kieszeni STL lub profilu DXF. Obciążenie promieniowe ustaw w zakresie 1,1–50% średnicy. Pierwsza propozycja to 25%. Na przykład dla frezu Ø4 mm wartość 1,2 mm to 30%. Krok pionowy, naddatek i granice sprawdź osobno. W modelach CAD i siatkach naddatek chroni dno kieszeni, a narzędzie nie schodzi poniżej dolnej granicy Z. W przypadku profilu DXF o stałej głębokości naddatek osiowy nie zmienia zaprogramowanej głębokości.</p>
<p>Limit siatki obliczeniowej zależy od geometrii i tolerancji. Nie ma stałego wymiaru, przy którym trzeba zmienić strategię. Po przekroczeniu limitu zmniejsz zaznaczony obszar lub zwiększ tolerancję, jeśli pozwala na to wymagana dokładność. Program odrzuca ścieżki, które nie pokrywają całego dostępnego obszaru.</p>
<p>Jeśli w narożach pozostanie materiał, przed odrzuceniem ścieżki program może spróbować krótkich przejść między
ściankami. Sprawdź w symulacji pozostałości wzdłuż ścianek. Okrągły frez nie dotrze do wierzchołka ostrego
naroża.</p>
<p><strong>Przejście wykańczające.</strong> W zakładce przejść włącz opcję i podaj zapas w mm, również w projekcie w calach. Pole jest początkowo puste. Tymczasowy zapas od 0,001 mm do wartości zaangażowania promieniowego dotyczy tylko ścian i wysp. Sprawdź obie wartości przed obliczeniem. Przy zapasie 0,2 mm i naddatku końcowym 0,5 mm na ścianie pozostaje 0,7 mm po obróbce zgrubnej i 0,5 mm po wykończeniu. Obróbka zgrubna osiąga końcową głębokość Z dna z podanym naddatkiem. Dla DXF/SVG obowiązuje głębokość rysunku. Dno nie jest wykańczane. Po obróbce zgrubnej każdej kieszeni ten sam frez płaski wykańcza ściany poziomami do końcowego Z. Użyj pojedynczej części XYZ z płaskim dnem i trybu hybrydowego lub dokładnego. Dla otwartych rowków zalecane jest automatyczne wejście. Jeżeli nie można potwierdzić prześwitu, zasięgu, obciążenia lub pokrycia, sprawdź narzędzie i zapas. Zapas nigdy nie zmniejsza się automatycznie.</p><h2 id="adaptativo-2d-entrada">Wejście spiralne</h2><p>W Połączeniach włącz własne wejście i wyjście. Wskaż wejście lub wpisz XY względem zera detalu. Punkt określa środek, linia przerywana pokazuje orbitę, a większy okrąg uwzględnia frez. Przy preferowanym wejściu sprawdź użyty środek lub wejście przez otwartą krawędź. Wskaż tylko jeden wymagany punkt na kieszeń. Jeśli helisa się nie mieści, obliczenia zostaną zatrzymane. Wybierz Wymagana helisa z automatycznym środkiem, aby wymusić helisę bez wskazywania punktu. Sprawdź wysięg i luzy. Przy mocowaniach podaj wymiary chwytu i oprawki. Zero pozostaje bez zmian.</p>
<p>Aby wybór był automatyczny, zostaw średnicę spirali pustą albo wpisz dodatnią średnicę toru środka nie większą niż 80% średnicy narzędzia. Początkowy kąt to 4°. Zakres: powyżej 0° i najwyżej 10°. Jeśli spirala się nie mieści, sprawdź średnicę narzędzia, naddatek i szerokość kieszeni. W starszych operacjach, które na to pozwalają, optymalizacja połączeń w otwartym obszarze jest początkowo wyłączona.</p>
<h2 id="adaptativo-2d-mach3">Ruch w Mach3</h2><p>W trybie hybrydowym lub dokładnym obróbka adaptacyjna 2D porównuje także dłuższe połączenia na tej samej głębokości. Frez pozostaje na dole tylko wtedy, gdy cała droga jest wolna i cykl jest krótszy. Między kieszeniami albo przy niepewnym prześwicie frez się wycofuje.</p>
<p>Tryb hybrydowy używa G64 na zweryfikowanych odcinkach i G61 w punktach krytycznych. G64 jest płynniejszy, ale może zwiększać obciążenie w narożach. Sprawdź ustawienia CV w Mach3. G61 żąda dokładnego zatrzymania w każdym ruchu, dlatego zwykle jest wolniejszy.</p>
`
 },
 {
  id:'contorno-3d-z', title:`Kontur 3D na stałym Z (eksperymentalna)`,
  summary:`Wykończ strome ścianki frezem kulowym na kolejnych stałych poziomach Z.`,
  html:`
<h2 id="contorno-3d-z-selecao">Obszar i nachylenie</h2><p>Niebieski oznacza pasujące powierzchnie, różowy wybór. Podgląd nie sprawdza dostępu ani prześwitu.</p><p>Potwierdź obróbkę zgrubną tylko dla sprawdzonego obszaru. Sprawdź ponownie po zmianie obszaru, nachylenia, głębokości lub narzędzia. Przy optymalizacji przejść potwierdź też po zmniejszeniu obszaru.</p>
<p>Wybierz kieszeń lub odpowiednie ściany STEP. W obszarze z otwartą krawędzią ogranicz obszar XY dwoma przeciwległymi narożnikami. Nie zaczynaj obróbki wykańczającej bez sprawdzenia wstępnej obróbki zgrubnej. Nachylenie mierzy się względem poziomu. W zakresie 1°–90° wybierz na przykład 45°–90° i sprawdź podświetlone ścianki.</p>
{{screenshot:z-contour}}
<h2 id="contorno-3d-z-passadas">Poziomy</h2>
<p>Krok pionowy musi wynosić co najmniej 0,001 mm, a tolerancja 0,01–1 mm. Na ściance 4 mm krok 0,4 mm daje dziesięć odstępów nominalnych. Aby chronić sąsiednie powierzchnie, odcinki mogą zostać podzielone lub pominięte. Mały krok nie umożliwia dotarcia do podcięcia.</p>
`
 },
 {
  id:'crista-constante', title:`Stała wysokość nierówności (eksperymentalna)`,
  summary:`Na łagodnych zboczach kontroluj wysokość grzbietu pozostającego między sąsiednimi przejściami.`,
  html:`
<h2 id="crista-constante-selecao">Wybór</h2><p>Niebieski oznacza pasujące powierzchnie, różowy wybór. Podgląd nie sprawdza dostępu ani prześwitu.</p><p>Potwierdź obróbkę zgrubną tylko dla sprawdzonego obszaru. Sprawdź ponownie po zmianie obszaru, nachylenia, głębokości lub narzędzia. Przy optymalizacji przejść potwierdź też po zmniejszeniu obszaru.</p>
<p>Wybierz frez kulowy oraz kieszeń, obszar XY lub zgodne ściany STEP. Nachylenie może wynosić 0°–85°. Na początek wypróbuj 0°–45°. Sprawdź wysokości i podświetlony obszar. Obróbka zgrubna musi być zakończona.</p>
{{screenshot:scallop}}
<h2 id="crista-constante-passadas">Docelowa wysokość nierówności</h2>
<p>Najmniejsza wartość docelowa to 0,003 mm, a górną granicą jest mniejsza z wartości: 1 mm lub jedna czwarta średnicy narzędzia. Dla frezu Ø2 mm górna granica wynosi 0,5 mm. Tolerancję ścieżki wybiera się osobno w zakresie 0,005–1 mm. W obszarach oznaczonych na pomarańczowo jako pozostały materiał sprawdź zasięg i granice Z.</p>
`
 },
 {
  id:'entalhe-v', title:`Grawerowanie V`,
  summary:`Zmieniaj głębokość frezu V zależnie od szerokości zamkniętego kształtu. Chroń otwory i wyspy wewnętrzne.`,
  html:`
<h2 id="entalhe-v-regioes">Obszary zamknięte</h2>
<p>W pliku DXF, SVG lub w zwektoryzowanym obrazie sprawdź wymiar fizyczny i grubość materiału. W literze O kliknij pas między dwoma okręgami. Otwór wewnętrzny musi pozostać chroniony. Zakończ wybór. Sprawdź kąt całkowity frezu V, średnicę wierzchołka, średnicę maksymalną i długość części skrawającej. Przy ostrym wierzchołku średnica wierzchołka wynosi zero.</p>
{{screenshot:vcarve}}
<h2 id="entalhe-v-sobras">Pozostały materiał</h2>
<p>Na karcie Przejścia sprawdź głębokość maksymalną, a na karcie Wysokości dolną granicę i bezpieczny poziom Z. Powiększ obszary oznaczone na pomarańczowo jako pozostały materiał. Szerokość wierzchołka lub limit głębokości mogą uniemożliwić obróbkę drobnych szczegółów. Po zmianie narzędzia przelicz ponownie. Jako przykład <a href="#inicio-roseta">otwórz rozetę</a>.</p>
`
 },
 {
  id:'gravacao-linha', title:`Grawerowanie po linii`,
  summary:`Prowadź narzędzie na stałej głębokości po środku linii lub połączonego łańcucha.`,
  html:`
<h2 id="gravacao-linha-selecao">Wybierz łańcuch lub pojedynczą linię</h2>
<p>Otwórz plik DXF, SVG lub wektorowe linie środkowe. Wybierz cały łańcuch albo tylko potrzebny odcinek. Sprawdź początek i koniec. Aby zacząć z przeciwnej strony, odwróć kierunek.</p>
{{screenshot:trace}}
<h2 id="gravacao-linha-canais">Rowki z wejściem z boku</h2>
<p>Dla jaskółczego ogona, rowka teowego i otworu kluczowego z wejściem z boku wybierz otwartą linię prostą sięgającą rzeczywistej krawędzi. Wybierz gniazdo lub czop. Czop wymaga jednej linii środkowej w X lub Y od krawędzi do krawędzi oraz luzu bocznego. Pełna obróbka zgrubna oczyszcza obie strony, ograniczona tylko wskazany pas. Bez obróbki zgrubnej odsadzenia muszą być przygotowane wcześniej. Frezowi walcowo-czołowemu do obróbki zgrubnej nadaj inny numer T.</p>
<p>Główka frezu do rowków teowych i do otworów kluczowych musi pozostać pod powierzchnią, chwyt nad powierzchnią, a wierzchołek powyżej spodu półfabrykatu. Jeśli szyjka nie skrawa, potrzebny jest rowek wstępny szerszy od szyjki i węższy od główki. W rowku do zawieszania narzędzie wraca do otworu wejściowego. Używaj wyłącznie narzędzia przystosowanego do zagłębiania pionowego i skrawania szyjką.</p>
<aside class="warning">Nie podnoś osi Z, gdy główka jest uwięziona w rowku. Z rowka nieprzelotowego wróć do wejścia na poziomie skrawania. Sprawdź wyjście i prześwit oprawki.</aside>
<h2 id="gravacao-linha-profundidade">Głębokość</h2>
<p>Jeśli G54 Z0 leży na górnej powierzchni, głębokość grawerowania 0,5 mm daje Z−0,5 mm. Sprawdź szerokość skrawania, długość wierzchołka, kierunek skrawania i to, czy przedłużenia nie zostawiają śladów.</p>
`
 },
 {
  id:'photo-vcarve', title:`Fotograwerowanie V`,
  summary:`Odwzoruj tony fotografii równoległymi rowkami o zmiennej głębokości.`,
  html:`
<p>Otwórz plik PNG lub JPEG. Ustaw kadrowanie, szerokość, kąt i kontrast. Domyślnie ciemne obszary są skrawane głębiej. W razie potrzeby odwróć tony. Dłuższy bok siatki próbkowania ma najwyżej 512 pikseli.</p>
<h2 id="photo-perfis">Wybierz profil</h2>
<table><thead><tr><th>Profil</th><th>Odstęp początkowy</th><th>Limit głębokości</th></tr></thead><tbody>
<tr><td>P1 · Zrównoważony</td><td>0,90 mm</td><td>0,545 mm</td></tr>
<tr><td>P2 · Szczegóły</td><td>0,80 mm</td><td>0,455 mm</td></tr>
<tr><td>Klasyczny</td><td>0,90 mm</td><td>0,60 mm</td></tr>
</tbody></table>
<p>P1 i P2 odwzorowują tony szerokością rowka. P2 używa gęstszych linii. Profil Klasyczny przelicza tony bezpośrednio na głębokość. Sprawdź grubość, minimalne skrawanie i wygładzanie.</p>
<h2 id="photo-reserva">Materiał między rowkami</h2>
<p><strong>W = d + 2 × Z × tan(α / 2)</strong>. W to szerokość rowka, d średnica wierzchołka, Z dodatnia głębokość, α kąt całkowity. Odstęp między rowkami otrzymuje się, odejmując W od odstępu linii. Jeśli zablokujesz odstęp linii, dostosowuje się głębokość, a jeśli zablokujesz głębokość, dostosowuje się odstęp linii.</p>
<p>Początkowa wartość docelowa to 0,10 mm. Dla P1, kąta 60° i wierzchołka 0,10 mm szerokość nominalna wynosi około 0,729 mm. Po uwzględnieniu +0,04 mm w Z, +0,02 mm na wierzchołku i 0,002 mm na zaokrąglenie pozostaje około 0,103 mm. Użyj rzeczywistych wartości swojej maszyny.</p>
<h2 id="photo-previa">Podgląd i edycja</h2>
<p>Porównaj oryginalną fotografię z siatką tonów oraz z widokami drewna i pokrycia. W P1 i P2 zostaw włączoną ochronę obszarów przezroczystych. W profilu Klasycznym przerywana jest tylko linia środkowa. Jeśli zostanie przekroczone 5.000 linii lub 200.000 punktów, przytnij obszar albo zwiększ odstęp.</p>
{{screenshot:photo}}
<p>Utwórz operację i zasymuluj ją. Kliknij ją w drzewie i edytuj zapisaną fotografię. Zaktualizuj operację po sprawdzeniu, że nowy obszar mieści się w półfabrykacie.</p>
`
 },
];
