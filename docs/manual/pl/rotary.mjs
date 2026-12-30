export const rotaryChapters=[
  {
    "id": "quatro-eixos",
    "title": "Wybierz tryb i półfabrykat",
    "summary": "Wybierz jedną część i jedną oś obrotową (A ∥ X lub B ∥ Y). Zdecyduj, czy część ma się obracać między przejściami skrawającymi, czy w trakcie skrawania.",
    "html": `
<p>W pustym projekcie otwórz selektor obróbki u góry po lewej, obok przycisku <strong>Otwórz projekt</strong>. Tryb wybierz <strong>przed importem</strong>. Możesz poćwiczyć na przykładowej rękojeści. Import własnej części zastępuje przykład. Po wczytaniu geometrii otwórz nową kartę projektu, aby użyć innego trybu.</p>
<table><thead><tr><th>Tryb</th><th>Ruch</th><th>Przykładowa praca</th></tr></thead><tbody>
<tr><td><a href="#indexado">4 osie, indeksowana</a> · 3+1</td><td>A obraca się między pozycjami. Podczas skrawania w XYZ oś A stoi.</td><td>Obróbka płaszczyzn lub wiercenie otworów na różnych stronach jednego modelu.</td></tr>
<tr><td><a href="#rotativo">4 osie, obrotowa</a></td><td>Poruszają się X i A. W razie potrzeby Z podąża za powierzchnią. Podczas skrawania Y pozostaje na linii środkowej.</td><td>Nawinięcie napisu na walec, wykonanie reliefu lub obróbka rękojeści.</td></tr>
</tbody></table>
<p>Pasek narzędzi zależy od danych wejściowych. W trybie obrotowym rysunek udostępnia grawerowanie po linii na walcu, mapa wysokości – relief na walcu, a model 3D – obróbkę zgrubną i wykańczającą. Dla kilku modeli użyj trzech osi.</p>
<p><a href="#furacao-fresamento">Frezowanie otworów</a>, gniazda śrub, frezowanie gwintów, gwintowanie gwintownikiem i <a href="#contorno-externo-chanfro">Fazowanie 2D</a> wymagają konfiguracji XYZ. Tryb indeksowany pozwala na wiercenie. Wybór sterownika obsługującego cztery osie nie rozszerza listy operacji.</p>
<p>W przypadku <a href="#gcode-masso">MASSO G3</a> użyj G54 i jednego narzędzia z zakresu T1–T100 w każdym pliku obrotowym. Przed każdym indeksowaniem sprawdź bezpieczne wycofanie. Skrawanie symultaniczne wymaga G93 i posuwu w każdym bloku interpolacji. Opcje wymiany narzędzia przez sterownik oraz G81/G82 dotyczą tylko XYZ.</p>
<h2 id="quatro-maquina">Sprawdź maszynę i mocowanie</h2>
<ol><li>W sekcji <a href="#maquinas">Maszyny</a> wybierz dla tego przykładu oś A równoległą do X. Zastąp wymiary przykładowe rzeczywistymi. Sprawdź limity kątowe, posuw maksymalny i przyspieszenie. Ciągłe obroty włączaj tylko na maszynie, która je obsługuje.</li>
<li>Określ stronę, średnicę i długość uchwytu. Zmierz rozwarcie, liczbę, szerokość, wysokość promieniową i osiowe zachodzenie szczęk. W pozycji A0 sprawdź kąt pierwszej szczęki oraz korpus i stożek konika. Strona uchwytu nie zmienia kierunku X.</li>
<li>Wprowadź średnicę i długość oprawki, wysięg narzędzia i średnicę chwytu. Sprawdź margines bezpieczeństwa i opcję <strong>Ogranicz obróbkę w pobliżu mocowania</strong>. Przejrzyj pomarańczowe wykluczenia i pominięte otwory. Elementów, których nie wprowadzono, nie da się sprawdzić. Zastosuj maszynę w projekcie.</li></ol>
<h2 id="quatro-bloco">Zorientuj model i zdefiniuj półfabrykat</h2>
<p>W sekcji <strong>Konfiguracja → Orientacja</strong> ustaw długość wzdłuż X. Sprawdź ścianę skierowaną do góry w pozycji A0 i zastosuj orientację. Obracanie widoku myszą zmienia tylko kamerę.</p>
{{screenshot:rotary-setup}}
<p>Dla indeksowania wprowadź w sekcji <strong>Półfabrykat</strong> całkowitą długość X oraz średnicę walca albo szerokość Y i wysokość Z prostopadłościanu. <strong>Środek Y</strong> i <strong>Środek Z</strong> wyznaczają środek obrotu względem środka prostopadłościanu ograniczającego zorientowany model. Dla wyśrodkowanego modelu oba mają wartość zero. Sprawdź promień mocowania, prześwit promieniowy i posuw A (°/min), a następnie zastosuj półfabrykat.</p>
<p>Przy obrocie ciągłym użyj walca. Wymiary sprawdź w sekcji <strong>Przejścia</strong> dla grawerowania, a dla powierzchni w <strong>Geometria → Ustawienie i wałek</strong>. Środek X i faza kątowa pozycjonują wzór. ΔY i ΔZ pozycjonują oś obrotu w modelu. Zero przedmiotu na maszynie się nie zmienia.</p>
<aside class="warning">Obróbka w czterech osiach jest eksperymentalna. Zmierz rzeczywiste zamocowanie. Góra przekroju kwadratowego 36 × 36 mm leży w pozycji A0 tylko 18 mm od osi, ale podczas obrotu przekrój zakreśla promień około 25,46 mm. Uwzględnij szczęki, prześwit bezpieczeństwa i dostępny przejazd Z.</aside>
<p>Przed sprawdzeniem programu <a href="#zeramento-a">ustaw G54 i A0</a>.</p>`
  },
  {
    "id": "zeramento-a",
    "title": "Ustawienie G54 i A0",
    "summary": "Oba tryby przyjmują punkt zerowy na osi obrotu, w połowie długości półfabrykatu. Oficina CAM oblicza współrzędne. Zero zdefiniuj na maszynie.",
    "html": `
<h2 id="zero-referencia">Znajdź zero bez skrawania</h2>
<p>Użyj całej długości, łącznie z rezerwami na obu końcach. Przykładowa rękojeść ma 80 mm, a półfabrykat 124 mm. Końce półfabrykatu leżą w X−62 i X+62, końce modelu w X−40 i X+40. Y0 i Z0 przechodzą przez fizyczną oś obrotu.</p>
{{rotary-zero}}
<h2 id="zero-procedimento">Przykład pomiaru na walcu Ø36 × 124 mm</h2>
<ol>
<li><strong>Przygotowanie.</strong> Postępuj zgodnie z procedurą bazowania producenta. Sprawdź G54 i milimetry. Zamocuj półfabrykat, zatrzymaj wrzeciono i trzymaj narzędzie z dala. Potwierdź średnicę i bicie na równej, współosiowej powierzchni. Przy nieregularnej powierzchni użyj skalibrowanego wałka wzorcowego.</li>
<li><strong>X0 · środek między dwiema powierzchniami czołowymi.</strong> Znajdź obie powierzchnie odpowiednią sondą lub znanym odniesieniem mocowania. Skoryguj promień sondy. Punkt w połowie odległości między nimi to X0. Współrzędna prawego końca wynosi +62 mm, nawet jeśli przeciwny koniec jest schowany w uchwycie.</li>
<li><strong>Y0 · nad osią.</strong> Zmierz przeciwległe boki współosiowego walca na tej samej wysokości. Weź średnią ze skorygowanych odczytów. Sprawdź w drugiej pozycji X. Jeśli linia środkowa się przesuwa, popraw zamocowanie.</li>
<li><strong>Z0 · wysokość osi.</strong> W pozycji Y0 górna powierzchnia leży o jeden promień powyżej osi. Gdy rzeczywisty wierzchołek narzędzia dotyka górnej powierzchni, odczyt w G54 musi wynosić <strong>Z+18 mm</strong>, a gdy dotyka leżącego na górze wzorca 2 mm – <strong>Z+20 mm</strong>. Korekcję sondy lub wzorca uwzględnij tylko raz. To odczyty docelowe, a nie przesunięcia do bezpośredniego wpisania.</li>
<li><strong>A0 · odniesienie kątowe.</strong> Ustaw zaznaczoną linię lub ścianę odniesienia zgodnie z górą pokazaną w CAM. Ustaw tę pozycję jako A0 zgodnie z instrukcją sterownika. Przed obrotem wyjedź poza całą zakreślaną objętość. Przy kierunku standardowym +90° przenosi stronę +Y na górę. Jeśli kierunek nie zgadza się z podglądem, sprawdź ustawienie <strong>Odwróć fizyczny kierunek A</strong> i przelicz ponownie.</li>
</ol>
<aside class="warning">Nigdy nie dojeżdżaj narzędziem do Z0, aby sprawdzić środek. Ten punkt leży wewnątrz materiału. Ustawienie Z0 na górze walca przesuwa program o 18 mm. Przy części prostokątnej lub mimośrodowej zmierz położenie osi bezpośrednio od odniesienia.</aside>
<h2 id="zero-conferir">Sprawdź odczyty i pierwsze ruchy</h2>
<p>Na tym walcu grawerowanie po linii o stałej głębokości 0,5 mm powinno przebiegać na <strong>Z+17,5 mm</strong> przy Y0. W obróbce wykańczającej Z zmienia się zależnie od narzędzia i powierzchni. Wysokości pomiarowe nie są wysokościami bezpiecznego wycofania.</p>
<p>Zdejmij wzorzec i sondę. W podglądzie NC sprawdź pierwsze wycofanie, pozycję X/Y, kierunek A i limity przejazdu. Postępuj zgodnie z procedurą bezpiecznego przebiegu próbnego producenta. G54 i A0 muszą pozostać takie same dla wszystkich stron. Po wymianie narzędzia zmierz nowy wierzchołek względem tej samej osi i postępuj zgodnie z <a href="#gcode">procedurą postprocesora</a>.</p>`
  },
  {
    "id": "indexado",
    "title": "Obróbka indeksowana · 3+1",
    "summary": "Obrób przykładową rękojeść pod kątami 0°, 90°, 180° i 270°. Każdy kąt tworzy osobną operację, którą można edytować.",
    "html": `
<h2 id="indexado-escolher">Wybierz operację pod stałym kątem</h2>
<p>W <a href="#quatro-eixos">trybie indeksowanym</a> sprawdź ustawienia <a href="#zeramento-a">G54 i A0</a>. Wybierz operację: <a href="#faceamento">Planowanie</a>, <a href="#desbaste-2d">Obróbka zgrubna 2D</a>, <a href="#contorno-externo">Kontur 2D</a>, <a href="#adaptativo-3d">Obróbka zgrubna 3D</a>, <a href="#paralelo-3d">Równoległa 3D</a>, <a href="#contorno-3d-z">Kontur 3D na stałym Z</a>, <a href="#crista-constante">Stała wysokość nierówności</a> lub <a href="#furacao">Wiercenie</a>. Pojedyncza operacja w pozycji A0 obrabia tylko widoczną stronę.</p>
<h2 id="indexado-lote">Oblicz cztery pozycje razem</h2>
<ol><li>Wybierz A0 i otwórz operację <strong>Obróbka zgrubna 3D</strong>. Sprawdź narzędzie i przejścia. W sekcji <strong>Geometria</strong> użyj półfabrykatu lub zarysu. Najpierw wybierz kąt, potem geometrię.</li>
<li>Włącz opcję <strong>Oblicz kilka pozycji A</strong>. Bieżący kąt jest pierwszy. Wybierz pozycje 90°, 180° i 270° w kolejności obróbki. Wpisany kąt zatwierdź przyciskiem <strong>+ Dodaj</strong>.</li>
<li>W sekcji <strong>Wysokości</strong> sprawdź wysokość bezpieczną i rezerwy mierzone od końców do wewnątrz. W przykładzie przy półfabrykacie 124 mm i modelu 80 mm zostaje co najmniej 22 mm na każdym końcu. Krawędź narzędzia nie może przekroczyć tych granic. Jeśli potrzebne jest podparcie, zwiększ rezerwy.</li>
<li>Oblicz, sprawdź wyniki i wybierz <strong>+ Dodaj 4 operacji</strong>. Do obróbki wykańczającej powtórz to samo z operacją Równoległa 3D i odpowiednim narzędziem. Przed symulacją sprawdź osiem pozycji w drzewie.</li></ol>
{{screenshot:rotary-index}}
<p>Dla istniejącej operacji zaznacz tylko jej wiersz i wybierz <strong>Powtórz w A</strong>. Cztery pozycje z przyrostem 90° obejmują także operację oryginalną. Przelicz kopie ponownie. Można użyć najwyżej 20 operacji. W obliczeniach zbiorczych używaj półfabrykatu, zarysu bez mostków lub ręcznie wskazanych otworów. Lokalne ściany i kieszenie wybieraj osobno dla każdego kąta.</p>
<h2 id="indexado-limites">Sprawdź podparcie i indeksowanie</h2>
<p>Jeżeli przy jednoczesnej obróbce obrotowej brakuje powierzchni na pełny obrót, obliczenia lokalne mogą użyć pasm wzdłużnych z obrotem tylko na bezpiecznej wysokości Z. Użyj jednej operacji o pełnym zakresie kątowym i sprawdź niedostępne miejsca. Obróbka resztek jest niedostępna. Przed wykańczaniem potwierdź, że zgrubna obróbka zachowała podpory. Kontrola zakłada nominalny walec i wymaga długości ostrza do najgłębszego punktu.</p>
<p>Domyślnie skrawanie kończy się na G54 Z0. Tylko nowe operacje 3+1 dopuszczają ujemny własny limit dolny. Wprowadź rzeczywiste wymiary uchwytu, szczęk, chwytu i oprawki oraz sprawdź długość ostrza. Ciągłość materiału w symulacji nie potwierdza wytrzymałości. Wejście w płytę ofiarną nie jest możliwe. Przeciwną stronę zaprogramuj osobno. Wysokość poprzedniej operacji i pozostały materiał nie są dostępne w trybie 3+1. Choć każdy kąt jest obliczany osobno, symulacja sumuje usunięty materiał.</p>
<p>Poleceniem <strong>Symuluj wybrane</strong> sprawdź wycofanie, obrót i ponowne wejście. Kolejne operacje pod tym samym kątem współdzielą pozycję. Sprawdź kąty bezwzględne, kolejność i wspólną bezpieczną wartość Z. Obejrzyj materiał przy szczękach, koniku i środku. Usuń ostrzeżenia o kolizjach przed eksportem.</p>
<h2 id="indexado-ddcs">Indeksowanie z DDCS 4.1 i Expert</h2>
<p>W sekcji <strong>Maszyna → Czwarta oś obrotowa · A / B → DDCS 4.1 / Expert · 3+1</strong> wybierz adres A lub B. Fizyczny kierunek montażu wybierz osobno. Te dwa postprocesory obracają oś tylko między przejściami skrawającymi. W skrawaniu XYZ można używać <a href="#gcode-ddcs-r">łuków XY z R</a>. Symultaniczne skrawanie G93 nie jest dostępne.</p>
<p>Przed zatwierdzeniem wyjścia sprawdź maszynę i wersję oprogramowania.</p>
<ul><li>Oś obrotowa musi być niezależna, pracować w stopniach i nie może być przypisana do wrzeciona ani do napędu podrzędnego. Porównaj rzeczywistą pozycję 0° i kierunek z podglądem. Przy wyłączonym zawijaniu kąta używaj narastających kątów bezwzględnych.</li>
<li>Potwierdź, że przy pojedynczym obrocie G1 wartość F jest stosowana w °/min. Sprawdź limity prędkości, interpolację G0 i brak automatycznego powrotu po M30.</li></ul>
<table><thead><tr><th>DDCS</th><th>Sprawdź w sterowniku</th></tr></thead><tbody>
<tr><td>4.1</td><td>Mapowanie osi #033–035, wyłączone kodowanie cykliczne #036, litera osi #039, kanał wrzeciona serwo #188–189, wybór G-code #101, ochrona prędkości #117 i interpolacja #120.</td></tr>
<tr><td>Expert</td><td>Litera czwartej osi #443, typ obrotowy #449, kalibracja #9, mapowanie #488–492 (jeśli dostępne), wrzeciono #79–80, G Code #60, Ignore F wyłączone, interpolacja #72, limit prędkości #222 i No Action #230.</td></tr>
</tbody></table>
<aside class="warning">Dodatkowe opóźnienie po M5 i przed indeksowaniem wynosi domyślnie 0 ms, a po indeksowaniu 1 ms. Każde z nich można ustawić do 60.000 ms, zależnie od sprzętu. Licznik czasu nie wykrywa zatrzymania wrzeciona ani zablokowania osi. Zatrzymanie, zamocowanie i prześwit sprawdź osobno.</aside>`
  },
  {
    "id": "rotativo",
    "title": "Operacje z ciągłą osią obrotową",
    "summary": "Wybierz operację według danych wejściowych. Sterownik musi umieć poruszać osią A lub B symultanicznie, w stopniach, i obsługiwać posuw w czasie odwrotnym G93.",
    "html": `
<h2 id="rotativo-trace">Grawerowanie po linii na walcu · rysunek i tekst</h2>
<p>W trybie <strong>4 osie, obrotowa</strong> użyj pliku DXF lub SVG albo tekstu jednokreskowego w operacji <strong>Grawerowanie po linii na walcu</strong>. Inne czcionki najpierw zamień na ścieżki. W sekcji Przejścia sprawdź walec, a w sekcji Geometria wybierz linie. X biegnie wzdłuż osi. Wymiar Y rysunku jest nawijany w oryginalnej skali. Ćwierć obwodu odpowiada 90°.</p>
<p>Pozycjonuj rysunek za pomocą środka X i środka A. Wysokość nie może przekraczać jednego obrotu (π × średnica). Sprawdź głębokość, rzeczywistą szerokość rowka i rezerwy na końcach. Sprawdź też ruchy między niezależnymi liniami. Użyj osobnego projektu.</p>
<h2 id="rotativo-relevo">Relief na walcu · PNG lub JPG</h2>
<p>Otwórz mapę wysokości poleceniem <strong>Relief 3D</strong>. Sprawdź kadrowanie i skalę, utwórz model i wybierz <strong>Relief na walcu</strong>. Mapa nie może być pochylona. Szerokość biegnie wzdłuż X. Wysokość obejmuje pełny obrót. Najwyższy punkt leży na promieniu zewnętrznym. Wysokość promieniowa wyznacza punkt najniższy. Płaska podstawa jest pomijana.</p>
<p>Faza kątowa wyznacza położenie środka obrazu. Górna i dolna krawędź spotykają się po przeciwnej stronie. Jeśli krawędzie zostały wyrównane, obejrzyj złączenie. Obraz o pasujących do siebie krawędziach daje lepszy wynik.</p>
<h2 id="rotativo-desbaste">Obrotowa obróbka zgrubna i pozostały materiał</h2>
<ol><li>Ustaw jeden model 3D wzdłuż X. Sprawdź walec i oś. W operacji <strong>Obrotowa obróbka zgrubna 3D</strong> wybierz frez walcowo-czołowy lub kulowy. Ustaw krok promieniowy, krok maksymalny i naddatek, a następnie oblicz i dodaj operację.</li>
<li>Dla mniejszego narzędzia dodaj nową obróbkę zgrubną i włącz opcję <strong>Użyj skumulowanego pozostałego materiału</strong>. Pomijane są tylko zweryfikowane przejścia w powietrzu. Poprzednie operacje pozostaw zaznaczone w oryginalnej kolejności. Jeśli poprzednie operacje się zmienią, przelicz ponownie zależne wyniki.</li>
<li>W operacji <strong>Ciągła obrotowa obróbka wykańczająca</strong> sprawdź maksymalny pozostały materiał. Jeśli jest go za dużo, wykonaj ponownie obróbkę zgrubną albo użyj opcji <strong>Usuń nadmiar przed wykańczaniem</strong>, aby tym samym narzędziem wykonać przejścia wstępne. Sprawdź, czy narzędzie może się tak zagłębiać. Wszystkie przejścia wykańczające są zachowane.</li></ol>
<h2 id="rotativo-acabamento">Obróbka wykańczająca rękojeści lub reliefu</h2>
<p>Użyj frezu kulowego lub stożkowego kulowego, na przykład T3. Sprawdź średnicę wierzchołka, kąt na stronę, długość części skrawającej i prześwit oprawki. Jeśli nie było wcześniejszej obróbki zgrubnej, opcję <strong>Część przygotowana do obróbki wykańczającej</strong> potwierdź dopiero po sprawdzeniu rzeczywistego naddatku. Pojedyncza warstwa wykańczająca zakłada przygotowany półfabrykat. Symulacja zaczyna od pełnego walca.</p>
<table><thead><tr><th>Strategia</th><th>Ruch narzędzia</th></tr></thead><tbody>
<tr><td>Wzdłużna</td><td>Podąża wzdłuż X. Do następnego przejścia przesuwa się w A.</td></tr>
<tr><td>Obwodowa</td><td>Podąża po obwodzie lub wybranym łuku, a potem wykonuje krok wzdłuż X.</td></tr>
<tr><td>Spirala ciągła</td><td>X przesuwa się, gdy A się obraca. Wymaga pasa 360° i kątów narastających bez zawijania.</td></tr></tbody></table>
<p>Sprawdź krok maksymalny, docelową wysokość nierówności i tolerancję. Wartość docelowa wyznacza nominalny odstęp dla wierzchołka kulistego. Nachylenie i dostępność wpływają na wykończenie. Jeśli brakuje powierzchni promieniowej, sprawdź siatkę i oś. Na pominiętych końcach i w podcięciach może pozostać materiał.</p>
{{screenshot:rotary-cut}}
<h2 id="rotativo-regioes">Ogranicz obszar skrawania</h2>
<p>W sekcji <strong>Geometria → Obszary obrotowe</strong> wybierz pas 360° lub wycinek kątowy. Wprowadź granice X, A początkowe i zakres kątowy albo wskaż dwa punkty. Najpierw wybierany jest krótszy łuk. Stronę zmienisz przyciskiem <strong>Drugi łuk</strong>. Obejrzyj rozwinięcie walca. Obszary muszą być rozdzielne i szersze od narzędzia. Całe narzędzie pozostaje wewnątrz obszaru, więc na krawędzi może zostać materiał. W wycinku użyj przejść wzdłużnych lub obwodowych.</p>
<h2 id="rotativo-saida">Symulacja i wyjście</h2>
<p>Sprawdź ustawienia <a href="#zeramento-a">G54 i A0</a>, prześwity, rezerwy na końcach i oprawkę. Skontroluj limity wielu obrotów, przewody, wycofania, złączenie, pozostałości i postoje. Wybierz <a href="#gcode">postprocesor obsługujący G93</a>. F jest odwrotnością czasu ruchu wyrażonego w minutach. Interpretowanie go jako mm/min zmienia ruch.</p>`
  }
];
