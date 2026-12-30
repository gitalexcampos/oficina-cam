export const workflowChapters = [
 {
  id:'inicio', title:`Pierwsze kroki`,
  summary:`Zaimportuj model, rysunek lub obraz. Najpierw sprawdź ścieżki narzędzia. Projekt i program dla maszyny zapisuj osobno.`,
  html:`
<p>Oficina CAM wykonuje obliczenia na Twoim komputerze. Możesz pracować z modelami STL, STEP, IGES i OBJ, rysunkami DXF i SVG oraz obrazami PNG i JPEG. Możesz wybrać <a href="#gcode-pos-processador">jeden z dziesięciu wbudowanych postprocesorów</a> albo użyć <a href="#pos-processadores">własnego profilu</a>.</p>
<p>Przed importem wybierz tryb w lewym górnym rogu. Do obróbki XYZ lub <a href="#bloco-multimodelo">układu wielu części</a> użyj trzech osi. Dla osi obrotowej (A ∥ X lub B ∥ Y) przeczytaj rozdziały <a href="#quatro-eixos">cztery osie</a> i <a href="#zeramento-a">ustawianie zera</a>. Tryb <a href="#indexado">3+1</a> pracuje pod stałymi kątami, a przy <a href="#rotativo">obrocie ciągłym</a> półfabrykat obraca się podczas skrawania. Oba tryby są eksperymentalne.</p>
<p>Przy pierwszym uruchomieniu aplikacja używa języka przeglądarki lub systemu. Jeśli nie jest dostępny, wybiera angielski. Język polski możesz wybrać w oknie startowym, na liście obok przycisku Pomoc lub w ustawieniach aplikacji. Wybór zostaje zapamiętany. Jeśli okno startowe zostało ukryte, możesz włączyć je ponownie za pomocą ikony koła zębatego.</p>
{{screenshot:workspace}}
<h2 id="inicio-roseta">Wypróbuj rozetę ze zrzutu ekranu</h2>
<p><a download="Rosette.dxf" href="{{example:rosette}}">Pobierz przykładowy rysunek · Rosette.dxf</a></p>
<ol><li>Otwórz rysunek poleceniem Importuj model. Potwierdź milimetry, wymiary 88 × 88 mm i grubość 12 mm. Ustaw w X i Y margines 5 mm z każdej strony, aby otrzymać półfabrykat 98 × 98 mm.</li><li>Umieść zero G54 w środku górnej powierzchni. W operacji <a href="#entalhe-v">Grawerowanie V</a> wybierz pas między dwoma obrysami. Środek musi pozostać nienaruszony.</li><li>W tej symulacji użyj frezu V 60°, wierzchołka 0,2 mm, średnicy maksymalnej i długości części skrawającej 10 mm oraz limitu głębokości 5,5 mm. Obejrzyj pomarańczowe pozostałości.</li><li>Odtwórz <a href="#simulacao">symulację</a> do końca i obejrzyj na dębie końcówki płatków oraz otwór środkowy. Ten przykład nie jest zaleceniem dla rzeczywistego skrawania.</li></ol>
<h2 id="inicio-primeiro-trabalho">Pierwsza praca w trzech osiach</h2>
<ol><li>Aby zacząć od przykładu, wybierz rozpoczęcie bez zapisywania. Jeśli tworzysz i zapisujesz nowy projekt, podaj nazwę i wybierz miejsce dla pliku .ofcam.</li><li>Zaimportuj model. W aplikacji na komputer możesz wybrać plik lokalny albo bryłę z SolidCraft. Otwórz model z drzewa i potwierdź wymiary.</li><li>Obróć ścianę przeznaczoną do obróbki ku górze i zastosuj orientację części. Obracanie kamery nie zmienia orientacji części.</li><li>W konfiguracji określ półfabrykat i zero G54. Dodaj mocowania.</li><li>Wybierz operację. Na karcie Przejścia sprawdź narzędzie, preset i parametry skrawania. Określ geometrię i wysokości.</li><li>Oblicz ścieżkę i obejrzyj podgląd, a potem dodaj operację. Obliczenie nie zapisuje projektu.</li><li>Utwórz pozostałe operacje. W razie potrzeby zastosuj kolejność: planowanie, obróbka zgrubna, obróbka wykańczająca i na końcu kontur zewnętrzny.</li><li>Zaznacz wybrane wiersze i uruchom symulację. W oknie postprocesora zapisz G-code, a osobno także edytowalny projekt.</li></ol>
<h2 id="inicio-escolher-estrategia">Którą operację wybrać?</h2>
<table><thead><tr><th>Cel</th><th>Operacja</th></tr></thead><tbody>
<tr><td>Wyrównanie góry półfabrykatu</td><td><a href="#faceamento">Planowanie</a></td></tr>
<tr><td>Płaskie dno lub kieszeń</td><td><a href="#desbaste-2d">Obróbka zgrubna 2D</a> · <a href="#adaptativo-2d">Strategia adaptacyjna</a></td></tr>
<tr><td>Wycięcie profilu lub wykonanie fazy</td><td><a href="#contorno-externo">Kontur 2D</a> · <a href="#contorno-externo-chanfro">Fazowanie 2D</a></td></tr>
<tr><td>Usunięcie nadmiaru materiału z reliefu</td><td><a href="#adaptativo-3d">Obróbka zgrubna 3D</a></td></tr>
<tr><td>Obróbka wykańczająca powierzchni</td><td><a href="#paralelo-3d">Równoległa 3D</a> · <a href="#contorno-3d-z">Kontur 3D na stałym Z</a> · <a href="#crista-constante">Stała wysokość nierówności</a></td></tr>
<tr><td>Otwory okrągłe</td><td><a href="#furacao-simples">Wiercenie</a> · <a href="#furacao-fresamento">Frezowanie otworów</a> · <a href="#furacao-alojamentos">Gniazda śrub</a></td></tr>
<tr><td>Wykonanie gwintu</td><td><a href="#furacao-rosca">Frezowanie gwintów</a> · <a href="#furacao-macho">Gwintowanie gwintownikiem</a></td></tr>
<tr><td>Znakowanie i zdjęcia</td><td><a href="#gravacao-linha">Grawerowanie po linii</a> · <a href="#entalhe-v">Grawerowanie V</a> · <a href="#photo-vcarve">Fotograwerowanie V</a></td></tr>
</tbody></table>
<h2 id="inicio-tres-arquivos">Trzy osobne pliki</h2>
<p>Plik źródłowy określa kształt. Plik .ofcam służy do ponownej edycji modelu, konfiguracji i operacji. Plik NC zawiera polecenia dla maszyny wynikające z wybranych operacji. Oprócz nich przechowuj <a href="#projetos-configuracoes">kopię zapasową ustawień</a> z bibliotekami.</p>
`
 },
 {
  id:'interface', title:`Obszar roboczy`,
  summary:`Górny pasek zawiera polecenia, drzewo po lewej pokazuje zawartość projektu, a panel po prawej ustawienia bieżącego wyboru.`,
  html:`
<h2 id="interface-barra">Górny pasek</h2>
<p>Nowy projekt otwórz przyciskiem + obok kart. Przy półfabrykacie o stałych wymiarach import modelu może dodawać części do istniejącego układu. Strzałka obok narzędzi prowadzi do presetów i maszyn, a strzałka przy Grawerowaniu V do Grawerowania po linii. Strzałka symulacji zawiera polecenia analizy zasięgu i obliczania. Opcje operacji zależą od rodzaju danych wejściowych.</p>
<h2 id="interface-atualizacoes">Wersja i aktualizacje</h2>
<p>W przeglądarce przycisk wersji pokazuje bieżącą wersję. Zapisz projekt przed odświeżeniem strony. W aplikacji na komputer możesz sprawdzić stan aktualizacji i uruchomić instalację, jeśli dostępna jest odpowiednia wersja. Aby zaktualizować kopię przenośną, rozpakuj nowy pakiet.</p>
<h2 id="interface-arvore">Drzewo projektu</h2>
<p>Z drzewa możesz otworzyć ustawienia modelu, konfigurację, półfabrykat i operacje. Pole wyboru w wierszu operacji decyduje o jej udziale w obróbce. Wyświetlanie i edycja to dwie różne rzeczy. Aby zmienić ustawienia, użyj polecenia edycji w wierszu.</p>
<h2 id="interface-painel">Panel operacji</h2>
<table><thead><tr><th>Karta</th><th>Wartości do sprawdzenia</th></tr></thead><tbody>
<tr><td>Przejścia</td><td>Strategia, frez, dane skrawania, krok i tolerancja</td></tr>
<tr><td>Narzędzie</td><td>Geometria, chwyt i długość użytkowa</td></tr>
<tr><td>Geometria</td><td>Obszary do obróbki i obszary chronione</td></tr>
<tr><td>Wysokości</td><td>Górna i dolna granica skrawania, bezpieczne Z</td></tr>
</tbody></table>
<h2 id="interface-vista">Widok 3D</h2>
<p>Obracaj lewym przyciskiem myszy, przesuwaj prawym, powiększaj kółkiem. Porównaj widok z góry i widok z boku. Aby wrócić do widoku izometrycznego, kliknij przycisk <strong>3D</strong>. Polecenie Dopasuj ponownie pokazuje cały model. Na podstawie legendy kolorów odróżnij skrawanie od ruchów jałowych. Jeśli podgląd jest uproszczony, ostateczną kontrolę wykonaj w symulacji.</p>
<p>W widoku 3D obracaj jednym palcem, przesuwaj dwoma i zmieniaj powiększenie, rozsuwając lub zsuwając palce. Drugi palec anuluje przeciąganie lub ruch pędzla. Przed zaznaczeniem unieś oba palce.</p><p>W ustawieniach wybierz Tryb interfejsu. Tryb automatyczny włącza tryb tabletu przy sterowaniu głównie dotykiem lub gdy okno jest węższe niż 950 px albo niższe niż 560 px. Tryb klasyczny i Tryb tabletu zapamiętują wybór na urządzeniu. Gesty działają w obu trybach. Na tablecie karty pozostają u góry, Projekt zwija się w lewo, a czat AI jest ukryty. Po lewej stronie + Operacje domyślnie znajdują się Obróbka zgrubna 2D i Równoległa 3D. Dotknij ołówka lub wybierz Edytuj skróty operacji w ustawieniach. Przeciągnij ikonę na pasek albo do skrótów. Aby ją usunąć, przeciągnij z powrotem do + Operacje. Możesz również dotknąć pozycji. Wybierz Zakończ. Wybór jest zapisywany na urządzeniu. Widać tylko zgodne operacje. Przesuń pasek, aby zobaczyć więcej skrótów. Na tablecie otwórz … → Maszyny lub kartę Maszyna obok narzędzi i ustawień wstępnych. W trybie klasycznym karta pozostaje w konfiguracji.</p><p><strong>Wersja internetowa na tablecie</strong> · Projekt otwiera drzewo i pliki. Wybierz + Operacja, dotknij obszaru i zakończ zaznaczanie w widoku. Zwiń panel strzałką i otwórz boczną kartą bez utraty zmian i zatrzymywania symulacji. Dotknij •••, aby wyświetlić czynności. Przytrzymaj element, aby zobaczyć pomoc.</p><p>W Chrome na Androidzie lub Safari na iPadzie otwórz witrynę HTTPS i dodaj ją do ekranu początkowego z menu lub opcji Udostępnij. Otwórz aplikację online. Po wyświetleniu prośby zapisz projekt i ponownie otwórz aplikację. Sprawdź stan „Dostępne offline” w •••. Jeśli brakuje pliku, połącz się i otwórz ponownie. Po pobraniu aktualizacji numer wersji u góry zmieni kolor na zielony. Zapisz i zamknij projekty, poczekaj na zakończenie obliczeń i zamknij pozostałe okna Oficina CAM. Dotknij <strong>Aktualizuj teraz</strong> obok wersji, nawet w trybie offline. Jeśli tablet usunie dane witryny, ponownie otwórz aplikację z dostępem do internetu. Na iPadzie Safari i aplikacja mogą przechowywać dane osobno. Zapisz pliki .ofcam i wyeksportuj kopię ustawień z bibliotekami. W aplikacji otwórz pliki i zaimportuj kopię.</p>
`
 },
 {
  id:'projetos', title:`Zapisywanie i odzyskiwanie projektów`,
  summary:`Każdy projekt znajduje się na osobnej karcie. W jednym pliku .ofcam można przechowywać wiele niezależnych konfiguracji.`,
  html:`
<h2 id="projetos-abas">Karty projektów</h2>
<p>Otwarcie innego projektu, gdy karta jest zajęta, zachowuje bieżącą pracę. Przed zamknięciem karty sprawdź znacznik niezapisanych zmian i miejsce ostatniego zapisu. Aktywna karta określa obliczenia, widok i połączenia.</p>
<h2 id="projetos-montagens">Niezależne konfiguracje</h2>
<p>W tym samym pliku dodawaj konfiguracje dla różnych modeli, półfabrykatów, punktów zerowych, maszyn i operacji. Przy obróbce dwustronnej powiel pierwszą konfigurację, zmień orientację części zgodnie z fizycznym zamocowaniem i sprawdź drugi punkt zerowy. Powielenie nie sprawdza zamocowania ani rozmieszczenia kołków ustalających.</p>
<p>Importując konfiguracje z innego projektu, wybierz powiązane konfiguracje razem, aby zachować wspólne powiązania CAD. W zaimportowanych kopiach z SolidCraft automatyczna aktualizacja jest wstrzymana. Najpierw sprawdź źródło. Dla <a href="#gcode-montagens">wyjścia łączonego</a> sprawdź kolejność konfiguracji.</p>
<p><strong>Przykład.</strong> Jeśli trzy części na tej samej płycie mają być obrobione w jednym zamocowaniu, użyj jednej konfiguracji z półfabrykatem o stałych wymiarach i trzech modeli. Jeśli do obróbki drugiej strony odwrócisz płytę, utwórz drugą konfigurację w tym samym projekcie. Jeśli przechodzisz do osobnego zlecenia, otwórz nową kartę projektu przyciskiem +.</p>
<table><thead><tr><th>Sytuacja</th><th>Przed zapisaniem</th></tr></thead><tbody>
<tr><td>Kopia konfiguracji</td><td>Sprawdź nową nazwę, kierunek zamocowania, półfabrykat, zero Z, fizyczne numery narzędzi i stan zapisanych ścieżek.</td></tr>
<tr><td>Druga strona</td><td>Porównaj rzeczywiste położenie oporów, oś obrotu i <a href="#bloco-origem">kierunki XY</a>. Samo obrócenie widoku nie zmienia zamocowania części.</td></tr>
<tr><td>Materiał pozostały po poprzedniej konfiguracji</td><td>Sprawdź, czy źródłem jest właściwa konfiguracja. Jeśli poprzednie operacje uległy zmianie, przelicz ponownie operacje źródłowe, zamiast generować samą ścieżkę zależną.</td></tr>
</tbody></table>
<h2 id="projetos-inicio">Opcje startowe</h2>
<p>Otwórz projekt przykładowy, utwórz nowy plik, wczytaj istniejący projekt lub model, odzyskaj kopię lokalną albo zaimportuj ustawienia z innego komputera. Aby użyć SolidCraft, zamknij okno i zaimportuj model z paska narzędzi aplikacji na komputer.</p>
<h2 id="projetos-conteudo">Co przechowuje plik?</h2>
<p>Projekt zawiera osadzoną geometrię, odpowiednie źródło CAD, wybory operacji i parametry. Wybrana wersja własnego postprocesora jest zachowana w projekcie. Na innym komputerze może być potrzebne ponowne obliczenie. Biblioteki przenoś osobno. Plik nie ustawia punktów zerowych ani korekcji na maszynie.</p>
<h2 id="projetos-gravar">Zapisywanie i automatyczna ochrona</h2>
<p>Przy pierwszym zapisie wybierz nazwę projektu i miejsce docelowe. Jeśli przeglądarka może przyznać uprawnienie do zapisu i dostęp nadal obowiązuje, zapis automatyczny może aktualizować plik. W przeglądarce korzystającej z pobierania nie zakładaj, że plik aktualizuje się samoczynnie. Obserwuj wiersz stanu. Zapis automatyczny obejmuje wszystkie konfiguracje.</p>
<h2 id="projetos-recuperar">Odzyskiwanie kopii lokalnej</h2>
<p>Po nieoczekiwanym zamknięciu otwórz kopię lokalną z okna startowego lub z ustawień. Sprawdź datę, karty i kolejność operacji, a następnie zapisz pod inną nazwą. Nie ma gwarancji, że zmiany odrzucone świadomie zostaną przywrócone. Wyczyszczenie danych przeglądarki może usunąć kopię odzyskiwania.</p>
<h2 id="projetos-configuracoes">Przenoszenie ustawień</h2>
<p>Wyeksportuj ustawienia za pomocą ikony koła zębatego. Na drugim komputerze przed importem wykonaj własną kopię zapasową. Zmienić się mogą narzędzia, presety, maszyny, postprocesory i preferencje. Udostępnione ustawienia nie zastępują poszczególnych projektów.</p>
`
 },
 {
  id:'modelo', title:`Import modelu i orientacja części`,
  summary:`Przed pierwszym obliczeniem sprawdź jednostkę, wymiary, stronę do obróbki i powiązanie ze źródłem.`,
  html:`
<h2 id="modelo-importar">Pliki lokalne</h2>
<table><thead><tr><th>Format</th><th>Co sprawdzić</th></tr></thead><tbody>
<tr><td>STL</td><td>STL nie określa jednostki. Sprawdź jednostkę źródłową i jeden znany wymiar.</td></tr>
<tr><td>STEP, STP, STE, IGES, IGS</td><td>Sprawdź wymiary jednoczęściowego modelu CAD i utworzoną siatkę.</td></tr>
<tr><td>OBJ</td><td>Wybierz jednostkę źródłową i potwierdź wymiary fizyczne. Tekstury i materiały nie są przenoszone.</td></tr>
<tr><td>DXF, SVG</td><td>W rysunkach wektorowych sprawdź jednostkę, skalę fizyczną i profile zamknięte.</td></tr>
<tr><td>PNG, JPEG</td><td>Wybierz relief, wektoryzację lub fotograwerowanie.</td></tr>
</tbody></table>
<p>Lokalnie można wczytać plik STL o rozmiarze do 128 MiB i liczbie trójkątów do 500 000. Jeśli plik jest za duży, wyeksportuj go w binarnym formacie STL. Jeśli ma za dużo trójkątów, zwiększ tolerancję eksportu lub użyj formatu STEP. Limity dla STEP, IGES i OBJ wynoszą 25 MiB i 250 000 trójkątów.</p><p>Limit 64 MiB dla całego projektu obejmuje wszystkie części i ustawienia. Starsze wersje nie otworzą projektu, jeśli którykolwiek źródłowy plik STL przekracza 25 MiB lub zawiera ponad 250 000 trójkątów.</p>
<h2 id="modelo-cad">Oryginalne dane CAD</h2>
<p>Źródło STEP jest zachowywane razem z siatką. Odpowiednie krzywe zamknięte wykorzystaj w operacji <a href="#contorno-externo">Kontur 2D</a>, a płaskie dno i wyspy w operacji <a href="#desbaste-2d">Obróbka zgrubna 2D</a> lub w strategii <a href="#adaptativo-2d">adaptacyjnej</a>. Na obsługiwanych powierzchniach <a href="#paralelo-3d">Równoległa 3D</a> może ocenić styk narzędzia, a <a href="#furacao">operacje na otworach</a> cechy walcowe. Z siatki STL nie da się uzyskać rzeczywistego łuku CAD.</p>
<h2 id="modelo-vetores">Wektory</h2>
<p>Sprawdź odcinki proste, łuki, okręgi i obsługiwane polilinie w pliku ASCII DXF. Elipsy i krzywe SPLINE są zamieniane na odcinki proste z odchyłką do 0,002 mm, a bloki (INSERT) są rozbijane. Podaj brakującą jednostkę. Teksty SVG w razie potrzeby zamień na ścieżki. Linie otwarte można grawerować. Kieszeń i grawerowanie V wymagają prawidłowych obszarów zamkniętych. Przerwę w profilu popraw w rysunku źródłowym.</p>
<h2 id="modelo-orientacao">Orientacja części</h2>
<p>W drzewie projektu otwórz pozycję <strong>Półfabrykat i orientacja</strong>. Na karcie <strong>Orientacja części</strong> wpisz obroty X, Y i Z i kliknij przycisk <strong>Zastosuj orientację</strong>. Sprawdź dostęp z góry, spód części i granice półfabrykatu. Zmiana orientacji wymaga przejrzenia wcześniejszych wyborów i ścieżek.</p>
<h2 id="modelo-atualizar">Zmiana źródła</h2>
<p>Odśwież plik w ustawieniach modelu. Sprawdź zmienione wymiary, otwory i ściany. Wybory, które przestały pasować, wykonaj ponownie. O połączeniu w aplikacji na komputer przeczytaj w rozdziale <a href="#solidcraft-desktop">SolidCraft</a>.</p>
<h2 id="modelo-exportar">Eksport geometrii</h2>
<p>Eksport STL udostępnia siatkę. Jeśli dostępny jest oryginalny STEP, użyj tej opcji jako źródła CAD. Aby przenieść operacje i konfiguracje, zapisz także projekt.</p>
`
 },
 {
  id:'solidcraft-desktop', title:`Połączenie z SolidCraft`,
  summary:`W aplikacji na komputer wybierz jedną bryłę z otwartego dokumentu. Z zapisaną geometrią możesz pracować także przy zamkniętym SolidCraft.`,
  html:`
<h2 id="modelo-solidcraft">Od bryły CAD do projektu CAM</h2>
<svg viewBox="0 0 760 150" role="img" aria-labelledby="modelo-solidcraft-fluxo-title"><title id="modelo-solidcraft-fluxo-title">Od bryły CAD do projektu CAM</title><desc>Bryła z aktywnego dokumentu SolidCraft aktualizuje na karcie CAM siatkę i źródło STEP, jeśli jest dostępne. Po zmianie sprawdź operacje i przelicz je ponownie.</desc><g fill="#e9f2fa" stroke="#66869e" stroke-width="2"><rect x="10" y="20" width="218" height="90" rx="10"/><rect x="270" y="20" width="218" height="90" rx="10"/><rect x="530" y="20" width="218" height="90" rx="10"/></g><path d="M234 65h28m-8-7 8 7-8 7M494 65h28m-8-7 8 7-8 7" fill="none" stroke="#367bb0" stroke-width="3"/><g fill="#183347" text-anchor="middle" font-family="sans-serif" font-size="17"><text x="119" y="54">SolidCraft</text><text x="119" y="82">Aktywny dokument i bryła</text><text x="379" y="54">Siatka i dostępny STEP</text><text x="379" y="82">Aktywna karta CAM</text><text x="639" y="54">Operacje</text><text x="639" y="82">Sprawdź i przelicz</text></g></svg>
<h2 id="modelo-solidcraft-conectar">Nawiąż połączenie</h2>
<ol><li>Otwórz dokument SolidCraft i pozostaw go aktywnym. W razie potrzeby włącz ustawienie Preferences → Assistant → Agents through MCP → Let AI agents connect. <a href="https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md" target="_blank" rel="noopener noreferrer">Oficjalny protokół ↗</a></li><li>W aplikacji Oficina CAM na komputer wybierz Importuj model → Z SolidCraft. Sprawdź dokument, bryłę i wymiary, a następnie zaimportuj z powiązaniem. Wersja internetowa nie ma tego łącznika.</li><li>Otwórz bryłę z drzewa i sprawdź źródło, ostatnią aktualizację i stan automatycznego odświeżania.</li></ol>
<h2 id="modelo-solidcraft-sincronizar">Aktualizacja</h2>
<p>Na aktywnej karcie CAM odśwież ręcznie albo pozostaw włączone odświeżanie automatyczne. Po zmianie geometrii ustawienia operacji są zachowane, a odpowiednie ścieżki trzeba przeliczyć ponownie. Części powielone z tego samego źródła aktualizują się razem. Przechowywany jest odpowiedni STEP i pasująca do niego siatka. Jeśli transfer dostarczy tylko STL, stary STEP nie jest uznawany za źródło nowej siatki.</p>
<h2 id="modelo-solidcraft-reconectar">Ponowne łączenie</h2>
<p>Zapisz dokument CAD i projekt CAM. Otwórz ponownie oryginalny dokument. Jeśli źródło i bryła zostaną dopasowane jednoznacznie, powiązanie może zostać odnowione. Sama zgodność nazwy nie wystarcza. Sprawdź niejednoznaczne wybory, aby przez pomyłkę nie powiązać innej bryły.</p>
<h2 id="solidcraft-desktop-problemas">Problem z połączeniem</h2>
<p>Sprawdź, czy używasz wersji na komputer, a także ustawienie uprawnień, aktywną kartę, to, czy dokument jest otwarty i czy bryła nadal istnieje. Najpierw odśwież ręcznie. Jeśli zmiana nie zostanie wykryta, porównaj wymiary. Przed rozłączeniem wykonaj kopię zapasową pliku .ofcam.</p>
`
 },
 {
  id:'bloco-origem', title:`Półfabrykat i zero przedmiotu`,
  summary:`Wymiary półfabrykatu określają materiał, a zero przedmiotu jest odniesieniem dla współrzędnych NC.`,
  html:`
{{diagram:bloco-origem}}
<h2 id="bloco-origem-margens">Margines wokół modelu</h2>
<p>Przy marginesach symetrycznych wymiar X oblicza się, dodając do modelu dwa marginesy X. Ta sama zasada dotyczy osi Y. Marginesy górny i dolny są niezależne. Jeśli do modelu 80 × 40 × 10 mm dodasz 5 mm z każdego boku, 2 mm u góry i 1 mm u dołu, otrzymasz 90 × 50 × 13 mm.</p>
<h2 id="bloco-multimodelo">Wiele modeli na półfabrykacie o stałych wymiarach</h2>
<ol><li>Ustal stałe wymiary półfabrykatu. Dodaj części albo kliknij prawym przyciskiem w drzewie i powiel. W szyku prostokątnym wybierz liczbę wierszy, kolumn i odstęp.</li><li>Przesuwaj strzałkami albo wpisz odległości od ścian. Za pomocą obrotów X, Y i Z sprawdź wyśrodkowanie i wyrównanie.</li><li>Po automatycznym wypełnieniu lub rozmieszczeniu nieregularnym sprawdź prześwit między sąsiednimi częściami, narzędziem i mocowaniami. W operacji wybierz właściwe części.</li><li>Powiązane kopie CAD mają wspólne źródło. Ich położenia pozostają niezależne. Po aktualizacji przejrzyj wszystkie powiązane ścieżki.</li></ol>
<h2 id="bloco-origem-campos">Pola współrzędnych</h2>
<p>Wybierz odniesienie do modelu lub półfabrykatu, narożnik albo środek oraz górną lub dolną ścianę Z. Ustaw zero przedmiotu na maszynie w tym samym fizycznym punkcie. W obróbce obrotowej używany jest <a href="#zeramento-a">środek osi</a>.</p>
<h2 id="bloco-origem-clique">Wybór zera w widoku</h2>
<p>Otwórz polecenie ustawiania zera i kliknij oznaczony punkt. Na podstawie symbolu G54 sprawdź wartości górne i dolne. Dla cięcia na wylot zapoznaj się z <a href="#contorno-externo-placa">ustawieniem płyty ofiarnej</a>.</p>
<p><strong>Zero XY na geometrii.</strong> W trybie trójosiowym wybierz Ustaw zero. W złożeniu najpierw uaktywnij właściwą kopię. Wskaż wierzchołek STEP, koniec odcinka, środek krawędzi, łuku lub okręgu albo wyróżnioną krawędź górnego otworu. Sprawdź znacznik, typ punktu, XY w jednostkach projektu i strzałki osi. Kliknij, aby potwierdzić. Na ekranie dotykowym dotknij dwukrotnie tego samego punktu. Esc anuluje wybór. Powiększ lub obróć widok, aby rozdzielić punkty.</p><p>DXF i SVG udostępniają dokładne odcinki i łuki. Można też wybrać obiekty POINT z DXF. Wierzchołki siatki i odcinki przybliżające krzywe są pomijane. W starszym projekcie DXF ponownie zaimportuj rysunek, aby rozpoznać oryginalne proste, lub wpisz XY ręcznie. Jeśli nie można powiązać danych STEP z jedną bryłą części, wpisz XY ręcznie.</p><p>Zmienia się tylko XY aktywnego ustawienia. Z, kierunki osi, G54 do G59 i wejście narzędzia pozostają bez zmian. Projekt przechowuje XY w milimetrach. Jeśli po obrocie, przesunięciu, wymianie lub aktualizacji części punkt zmieni położenie albo nie można go potwierdzić, XY pozostaje stałe. Ponownie wybierz zero lub zmień XY i przelicz ścieżki przed eksportem, również zbiorczym.</p>
`
 },
 {
  id:'operacoes', title:`Tworzenie i porządkowanie operacji`,
  summary:`Obliczenie daje wynik tymczasowy. Dodanie do drzewa lub aktualizacja wiąże ustawienia operacji z projektem.`,
  html:`
<h2 id="operacoes-criar">Utwórz operację</h2><p>Bez zmian można przejść do innej operacji bez pytania. Zmiany parametrów, narzędzia, wyboru i nowe obliczenia są chronione.</p>
<p>Otwórz polecenie. Wybierz zgodne narzędzie i, jeśli trzeba, preset. Określ obszar skrawania, granice Z i połączenia. Oblicz ścieżkę. Przejrzyj ostrzeżenia, dodaj operację i zapisz projekt.</p><p>Po zmianie operacji szkic pozostaje w drzewie ustawienia. Otwórz go ponownie lub usuń przez ••• na tablecie. Nowe szkice wliczają się do limitu 20, lecz nie trafiają do programu. Dodatkowe szkice wymagają obsługi .ofcam w wersji 54.</p><p>Zaznaczona operacja ze zmianami blokuje symulację i eksport sekwencji. Przelicz ją i zaktualizuj lub odrzuć zmiany, aby zachować zapisaną operację. Edycja nie zajmuje dodatkowego miejsca. Po wymianie lub obrocie części sprawdź obszar i w razie potrzeby ponownie potwierdź obróbkę zgrubną.</p>
<h2 id="operacoes-editar">Edytuj</h2>
<p>Użyj polecenia edycji w wierszu operacji po lewej stronie. Zmień parametry i oblicz ponownie. Zaktualizuj istniejącą operację. Jeśli potrzebujesz drugiego egzemplarza, powiel ją i edytuj niezależnie.</p>
<h2 id="operacoes-controles">Lista i kolejność</h2><p>W sekcji Geometria wybierz obszar w rzędzie przycisków. W konturze Z i stałej wysokości grzbietu obszar XY może też ograniczać ściany lub kieszeń.</p>{{screenshot:region-picker}}
<p>Pola wyboru określają operacje biorące udział w symulacji i w pliku wyjściowym. Kolejność biegnie z góry na dół. Na przykład najpierw wykonuje się obróbkę zgrubną, potem obróbkę wykańczającą, a na końcu kontur uwalniający część. Przed usunięciem zbędnego kroku sprawdź zależności od pozostałego materiału.</p>
<h2 id="operacoes-recalculo">Ponowne obliczanie</h2>
<p>Zmiana geometrii narzędzia, przedmiotu, orientacji, punktu zerowego, mocowań lub poprzednich ścieżek może spowodować, że operacje staną się oczekujące. Usuń pierwszy błąd. Po otwarciu pliku <code>.ofcam</code> najpierw przelicz w kolejności drzewa oczekujące operacje, od których zależy obróbka zgrubna 2D. Podczas obliczania ścieżki dla wersji roboczej operacji lub wyszukiwania kieszeni polecenie <strong>Przelicz operacje ponownie</strong> jest niedostępne. Poczekaj na zakończenie zadania albo je anuluj. Jeśli wymagany jest materiał po poprzednich operacjach, nie eksportuj samej operacji zależnej.</p>
<h2 id="operacoes-tempo">Interpretacja czasu</h2>
<p>Czas obliczeń zależy od komputera, a szacowany czas cyklu od ścieżki, ruchów i profilu maszyny. Porównuj cykle przy takim samym posuwie, przyspieszeniu, tolerancji, zamocowaniu i półfabrykacie.</p>
<p>W przykładach połączeń zmierzone ścieżki narzędzia pokazano na angielskich zrzutach ekranu, na których wykonano porównanie. Opis każdej ilustracji jest w języku polskim.</p>
`
 },
 {
  id:'geometria', title:`Zarysy, ściany i kieszenie`,
  summary:`Geometria określa, gdzie odbywa się obróbka, a wysokości, w jakim zakresie Z.`,
  html:`
{{diagram:geometria}}
<h2 id="geometria-modos">Rodzaje wyboru</h2>
<table><thead><tr><th>Wybór</th><th>Zastosowanie</th></tr></thead><tbody>
<tr><td>Zarys całej części</td><td>Wnętrze lub zewnętrze rzutu z góry</td></tr>
<tr><td>Ściana</td><td>Widoczna ściana lub zgodny obszar CAD</td></tr>
<tr><td>Kieszeń</td><td>Obszar mieszczący się w granicach otwarcia</td></tr>
<tr><td>Wektor</td><td>Profil zamknięty, łańcuch lub, jeśli operacja na to pozwala, pojedyncza linia</td></tr>
</tbody></table>
<h2 id="geometria-faces">Wybierz ścianę</h2>
<p>Pochyl widok i kliknij wewnątrz wybranej ściany. Jeśli ściana STEP ma kilka zamkniętych granic, w konturze 2D wybierz właściwą pętlę. W obróbce zgrubnej 2D sprawdź prawidłowe płaskie dno i wyspy, a w wykańczającej 3D odpowiedni zakres nachylenia. Przy niejednoznacznym wyborze spróbuj ponownie dalej od krawędzi.</p>
<p>Dla jednej części w trybie XYZ wybierz opcję <strong>Zwykła obróbka zgrubna</strong> w 2D lub 3D i zaznacz płaskie dno zagłębienia w modelu CAD lub na siatce. Frez walcowo-czołowy może zejść poza półfabrykatem i wejść z boku, jeśli dno sięga krawędzi bez dodatkowego marginesu, a program potwierdzi otwarcie i swobodne przejście. Program zachowuje pierwotne wejście na poziomach bez potwierdzonego przejścia, przy własnym punkcie wejścia, obróbce resztek oraz kontroli obciążenia w 3D. Zasymuluj każdy poziom, w tym wejścia po spirali. Sprawdź mocowania i zakres ruchu poza częścią.</p>
<p>Aby później wywiercić otwory na płaskiej ścianie, po obróbce zgrubnej w tym samym zamocowaniu dodaj <strong>Wiercenie proste</strong> lub <strong>Wiercenie głębokie</strong> wiertłem krętym. Przelicz ponownie całą sekwencję. Frez może przejść nad środkiem otworu tylko wtedy, gdy model potwierdza pełny otwór walcowy o zgodnym położeniu środka, średnicy i poziomach Z. Naddatek na dnie i posuw obróbki zgrubnej pozostają bez zmian. Zmiana, usunięcie lub przesunięcie wiercenia w kolejności operacji może wymagać ponownego przeliczenia obróbki zgrubnej. Pominięcie wiercenia w eksporcie nie zmienia fizycznej kolejności operacji.</p>
<h2 id="geometria-cavidades">Kilka kieszeni</h2>
<p>W widoku z góry kliknij wewnątrz otwarcia. Sprawdź każdą wybraną granicę. Jeśli obszary są ze sobą połączone, może powstać wspólny obszar. Jeśli wewnątrz wyspy widać niepożądane skrawanie, popraw obszar przed dalszym obliczaniem.</p>
<h2 id="geometria-interpretar">Jak interpretować podświetlenie</h2>
<p>Wybór dotyczy tylko bieżącej operacji. Podświetlenie nie gwarantuje, że narzędzie dotrze do każdego punktu. Materiał może pozostać z powodu wąskiego obszaru, styku chwytu lub podcięcia. Skorzystaj z analizy zasięgu i symulacji.</p>
`
 },
 {
  id:'alturas', title:`Wysokości, naddatek i tolerancja`,
  summary:`Wszystkie wartości Z sprawdzaj względem wybranego odniesienia. Dolna granica i zero przedmiotu mogą się różnić.`,
  html:`
{{diagram:alturas}}
<h2 id="alturas-campos">Podstawowe pola</h2>
<table><thead><tr><th>Pole</th><th>Funkcja</th></tr></thead><tbody>
<tr><td>Bezpieczne Z</td><td>Wystarczający prześwit dla narzędzia nad mocowaniami i sąsiednimi częściami podczas przejazdów poziomych</td></tr>
<tr><td>Górna granica</td><td>Pierwszy obszar lub pierwsza warstwa do obróbki</td></tr>
<tr><td>Dolna granica</td><td>Najniższa dozwolona wysokość wierzchołka narzędzia</td></tr>
<tr><td>Naddatek</td><td>Materiał pozostawiony dla następnej operacji</td></tr>
</tbody></table>
<h2 id="alturas-exemplo">Przykład liczbowy</h2>
<p>Jeśli góra półfabrykatu to G54 Z0, a grubość wynosi 10 mm, spód znajduje się na Z−10 mm. Przy marginesie górnym 2 mm góra modelu leży na Z−2 mm. Aby w sposób kontrolowany wejść w płytę ofiarną, użyj ustawień operacji <a href="#contorno-externo-placa">Kontur 2D</a>.</p>
<h2 id="alturas-camadas">Warstwy</h2>
<p>Maksymalny krok pionowy ogranicza wysokość warstwy. Przy głębokości 10 mm i kroku 4 mm ostatnia warstwa może być niższa. Jeśli dostępne jest ustawienie równych kroków, rzeczywiste poziomy odczytaj z podglądu. Jeśli krok boczny jest zbyt mały, aby wyznaczyć przejścia obróbki zgrubnej 2D lub 3D, program zatrzymuje obliczenia bez zmiany ustawionej wartości.</p>
<h2 id="alturas-faixa">Prawidłowy zakres Z</h2>
<p>Górna granica musi leżeć wyżej niż dolna. Sprawdź kierunek przesunięć dodatnich i ujemnych. Jeśli zakres pozostaje pusty z powodu chronionego materiału lub długości narzędzia, nie zwiększaj głębokości na chybił trafił.</p>
<h2 id="alturas-tolerancia">Tolerancja</h2>
<p>Mniejsza tolerancja może poprawić odwzorowanie szczegółów, ale może też wydłużyć czas i zwiększyć rozmiar pliku NC. Tolerancja nie jest ilością zbieranego materiału, naddatkiem ani chropowatością powierzchni. W obróbce wykańczającej sprawdź także krok boczny i kształt frezu.</p>
`
 },
 {
  id:'mcp-desktop', title:`Asystenci AI przez MCP w aplikacji na komputer`,
  summary:`Lokalny serwer MCP umożliwia autoryzowanym przez Ciebie klientom dostęp do otwartych projektów. Wersja internetowa nie ma tego serwera.`,
  html:`
<svg viewBox="0 0 760 155" role="img" aria-labelledby="mcp-desktop-fluxo-title mcp-desktop-fluxo-desc" xmlns="http://www.w3.org/2000/svg"><title id="mcp-desktop-fluxo-title">Od asystenta do projektu CAM</title><desc id="mcp-desktop-fluxo-desc">Klient AI wysyła polecenia do serwera lokalnego z uwierzytelnieniem. Przed obliczeniem sprawdzane są projekt i zmiany.</desc><g fill="#eaf3fb" stroke="#6a879a" stroke-width="2"><rect x="8" y="30" width="165" height="80" rx="8"/><rect x="200" y="30" width="165" height="80" rx="8"/><rect x="392" y="30" width="165" height="80" rx="8"/><rect x="584" y="30" width="165" height="80" rx="8"/></g><g fill="#18384c" font-family="system-ui,sans-serif" font-size="14" text-anchor="middle"><text x="90" y="62">Klient AI</text><text x="90" y="89">Polecenia MCP</text><text x="282" y="62">Serwer lokalny</text><text x="282" y="89">Klucz i uprawnienia</text><text x="474" y="62">Projekt docelowy</text><text x="474" y="89">Kontrola rewizji</text><text x="666" y="62">Oficina CAM</text><text x="666" y="89">Dane i ścieżki</text></g><g stroke="#4381a6" stroke-width="3" fill="none"><path d="M177 70h17m-7-6 7 6-7 6 M369 70h17m-7-6 7 6-7 6 M561 70h17m-7-6 7 6-7 6"/></g></svg>
<h2 id="mcp-desktop-chat">Czat z AI</h2>
<p>Na górnym pasku aplikacji komputerowej otwórz <strong>Czat z AI</strong>. Zewnętrzny serwer MCP może pozostać wyłączony.
Przed pierwszą wiadomością wybierz zainstalowanego asystenta gotowego do pracy. Aby go później zmienić, wybierz
<strong>Nowa rozmowa</strong>.</p>
<p>Panel jest dostępny tylko w aplikacji komputerowej. Wyszukuje Codex i Claude Code. Przy Antigravity, OpenCode,
Mistral Vibe, Grok, GitHub Copilot, Qwen Code i Goose pojawia się ostrzeżenie, bo izolacja narzędzi nie została
sprawdzona.</p>
<p>W <strong>Dodaj lub zmień model…</strong> wybierz Ollama lub LM Studio uruchomione na tym komputerze albo usługę taką jak
OpenAI z własnym kluczem API. Wybierz lub wpisz nazwę modelu i zapisz. Klucz pozostaje w systemowym magazynie poświadczeń
nawet po usunięciu modelu. Aby go skasować, wybierz <strong>Usuń klucz</strong>.</p>
<p>Aby użyć własnego zgodnego programu, wybierz <strong>Dodaj lub edytuj asystenta…</strong>. Podaj program i po jednym
argumencie w wierszu. Nie wpisuj haseł. Używaj tylko zaufanych programów. Asystenci oznaczeni ostrzeżeniem mogą używać
własnych narzędzi poza kontrolą Oficina CAM.</p>
<p>Wiadomość zawiera nazwę, identyfikator i wersję projektu oraz zaznaczone operacje. Dostawca asystenta online otrzymuje
rozmowę i odczytane dane projektu, w tym żądane widoki. Program lokalny też może je przekazać dalej.</p>
<ul>
<li>Każda rozmowa zaczyna się w trybie <strong>Tylko odczyt</strong>. Asystent może przeglądać projekt.</li>
<li>W trybie <strong>Pytaj przed każdą zmianą</strong> sprawdź na karcie czynność, operację i wartości, np. średnicę i posuw.
Przed upływem czasu wybierz <strong>Zezwól</strong> lub <strong>Odmów</strong>. Jeśli brakuje istotnej wartości, odmów.</li>
<li><strong>Zmieniaj bez pytania, z możliwością cofnięcia</strong> dotyczy tylko tej rozmowy. Asystent może zmieniać projekt i
obliczać ścieżki. Szkice, przełączanie kart i symulacja nadal wymagają zgody.</li>
</ul>
<p>Podczas obliczeń <strong>Zatrzymaj</strong> przerywa odpowiedź i trwające obliczenia. Jeśli odpowiedź już się zakończyła,
anuluj obliczenia w oknie postępu.</p>
<p>Na pierwotnej karcie wybierz <strong>Cofnij zmiany</strong> obok wiadomości, zaczynając od najnowszej. Limit to 8
wiadomości ze zmianami łącznie dla wszystkich rozmów. Późniejsza zmiana projektu blokuje cofnięcie. Zapisane pliki pozostają
bez zmian. Ponownie oblicz ścieżki. Automatyczny zapis zostanie wznowiony po ręcznym zapisaniu projektu.</p>
<p>Asystent nie może eksportować kodu G-code ani sterować obrabiarką przez Oficina CAM. Przed zatwierdzeniem programu sprawdź
parametry i symulację.</p>
<h2 id="mcp-desktop-ativar">Łączenie</h2>
<ol>
<li>W aplikacji na komputerze kliknij koło zębate i otwórz <strong>MCP · Asystenci AI</strong>.</li>
<li>Zaznacz <strong>Włącz serwer MCP</strong> i kliknij <strong>Zastosuj</strong>.
Oficina CAM połączy się z wykrytymi asystentami.</li>
<li>Jeśli aplikacji brakuje, zainstaluj ją, uruchom i kliknij <strong>Odśwież stan</strong>. Obok nazwy wybierz
<strong>Połącz</strong>. Ten przycisk może też uruchomić serwer z zapisanymi uprawnieniami.</li>
<li>Stan <strong>Skonfigurowany</strong> oznacza, że asystent zapisał ustawienia. Nie potwierdza, że rozmowa trwa.</li>
<li>Pozostaw program Oficina CAM otwarty. Rozpocznij nową rozmowę z asystentem i poproś o listę projektów.</li>
</ol>
<p>Obsługiwane aplikacje to Codex, Claude Code, Claude Desktop, Cursor, VS Code, Windsurf,
Zed, OpenCode, Gemini CLI, GitHub Copilot CLI, Muse Code i AtomCode.
Niektóre aplikacje wymagają ponownego uruchomienia.</p>
<p>Pole <strong>Ostatnie wywołanie</strong> pokazuje ostatnie polecenie odebrane przez serwer.</p>
<p>Kliknij <strong>Rozłącz</strong>, aby usunąć wpis z ustawień asystenta. Stan serwera się nie zmieni.</p>
<p>Aby odciąć dostęp wszystkim aplikacjom zewnętrznym, usuń zaznaczenie <strong>Włącz serwer MCP</strong> i kliknij
<strong>Zastosuj</strong>. Ustawienia pozostaną zapisane. Przy ponownym włączeniu Oficina CAM próbuje połączyć wykryte
aplikacje, również wcześniej rozłączone.</p>
<p>Aby użyć innego klienta lokalnego, zaznacz <strong>Włącz serwer MCP</strong> i kliknij <strong>Zastosuj</strong>.
Otwórz sekcję <strong>Konfiguracja ręczna</strong> i wybierz <strong>Kopiuj konfigurację HTTP</strong>.
Wklej dane w kliencie. Użyj domyślnego portu <code>49731</code> lub wybranego przez siebie portu.</p>
<h2 id="mcp-desktop-controles">Kontrola dostępu</h2>
<p>Najpierw wypróbuj odczyt informacji o projekcie z uprawnieniem tylko do odczytu. Na zmiany zezwalaj dopiero po wykonaniu kopii zapasowej. Nie udostępniaj klucza. Jeśli nie zamierzasz korzystać z serwera, wyłącz go. Sprawdź osobno, jakie dane klient wysyła do usług zdalnych.</p>
<table><thead><tr><th>Ustawienie</th><th>Jak go używać?</th></tr></thead><tbody>
<tr><td>Serwer</td><td>Przy pierwszym uruchomieniu jest wyłączony. Po włączeniu pozostaw aplikację otwartą. Jeśli preferencja jest zapisana, serwer uruchamia się ponownie, gdy aplikacja jest gotowa.</td></tr>
<tr><td>Adres lokalny</td><td>Klient musi działać na tym samym komputerze. Dla usługi działającej na innym komputerze 127.0.0.1 oznacza jej własny komputer. Zachowaj końcówkę adresu <code>/mcp</code>.</td></tr>
<tr><td>Klucz dostępu</td><td>Jest wymagany także przy dostępie tylko do odczytu. Nie pokazuj go na zrzutach ekranu ani w wiadomościach do pomocy technicznej. Nowy klucz zastępuje poprzedni. Zaktualizuj tylko połączenia ręczne. Połączenia utworzone przyciskiem nadal działają.</td></tr>
<tr><td>Zezwalaj na zmiany w projekcie</td><td>Włącz je, jeśli klient ma otrzymywać zadania takie jak tworzenie projektu, zmiana operacji i uruchamianie obliczeń. Biblioteki współdzielone są dostępne tylko do odczytu. Po zakończeniu pracy przejrzyj uprawnienia.</td></tr>
</tbody></table>
<p>Choć serwer przyjmuje wyłącznie połączenia lokalne, wybrany klient AI może przekazywać otrzymane dane swojemu dostawcy. Przed pracą z poufną częścią sprawdź sposób działania klienta i jego zasady dotyczące danych.</p>
<h2 id="mcp-desktop-configuracao">Przykład dla klienta</h2>
<p>Zastąp poniższy symbol zastępczy YOUR_KEY kluczem lokalnym. Sprawdź, jakich pól oczekuje Twój klient.</p>
<pre><code>{
  "mcpServers": {
    "oficina-cam": {
      "type": "http",
      "url": "http://127.0.0.1:49731/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_KEY"
      }
    }
  }
}</code></pre>
<h2 id="mcp-desktop-projetos">Projekt i rewizja</h2>
<p>Cel wskaż za pomocą <code>projectId</code>, a oczekiwaną rewizję za pomocą <code>expectedRevision</code>. Jeśli w międzyczasie użytkownik wykonał inną czynność, odczytaj aktualny stan. Przed poleceniami działającymi na aktywnej karcie aktywuj właściwy projekt. Obliczenie śledź za pomocą identyfikatora <code>jobId</code>.</p>
<p><strong>Ćwiczenie praktyczne.</strong> Otwórz kopię projektu przykładowego i wykonaj poniższe kroki.</p>
<ol><li>Za pomocą <code>get_status</code> i <code>list_projects</code> odczytaj stan połączenia, uprawnienia i listę kart. Projekt docelowy potwierdź nie tylko po nazwie, ale i po identyfikatorze.</li>
<li>W razie potrzeby przejdź na właściwą kartę poleceniem <code>activate_project</code>. Zanotuj pole <code>revision</code> z odpowiedzi <code>get_project</code>. Przed wprowadzeniem zmian zakończ edycje oczekujące w interfejsie.</li>
<li>Poleceniem <code>get_operation_schema</code> pobierz jednostki i obsługiwane opcje. Dane bibliotek możesz odczytywać strona po stronie za pomocą <code>kind</code>, <code>offset</code> i <code>limit</code>. Przy wyborze narzędzia sprawdź średnicę, typ, numer i długość użytkową.</li>
<li>Jeśli zezwolono na zmiany, dodaj operację, wysyłając bieżącą rewizję. Po zmianie ponownie odczytaj nową rewizję. Jeśli rewizja zostanie odrzucona, najpierw sprawdź ostatnie zmiany wprowadzone przez użytkownika. Nie ponawiaj próby z przypadkowym numerem rewizji.</li>
<li>Pobierz identyfikator obliczenia i śledź stan poleceniem <code>get_job</code>. Stan <code>running</code> oznacza, że praca trwa. Dopiero po zakończeniu zadania ze stanem <code>completed</code> program stosuje wszystkie ścieżki razem. W razie błędu, zmiany projektu lub anulowania zadania wyniki tego zadania nie zmieniają projektu.</li>
<li>Otwórz symulację i sprawdź przejścia, pozostały materiał i prześwit przy mocowaniach. Klient nie uruchamia maszyny ani wrzeciona. Odpowiedzialność za sprawdzenie pliku NC spoczywa na użytkowniku.</li></ol>
<p>Przy wyborze ścian można używać identyfikatorów trójkątów. Wybór kieszeni musi już istnieć w projekcie. Asystent nie tworzy z geometrii dowolnego łańcucha kieszeni. Złożone wybory ścian i granic sprawdź w widoku 3D.</p>
<h2 id="mcp-desktop-recursos">Polecenia</h2>
<table><thead><tr><th>Polecenie</th><th>Funkcja</th></tr></thead><tbody>
<tr><td><code>get_status</code> / <code>list_projects</code></td><td>Stan, identyfikatory projektów i rewizje.</td></tr>
<tr><td><code>get_project</code></td><td>Informacje o modelu, konfiguracja, operacje i wyniki. Nie podaje prywatnych ścieżek plików.</td></tr>
<tr><td><code>get_libraries</code> / <code>get_operation_schema</code></td><td>Biblioteki, parametry, jednostki i wartości domyślne. Limit na stronę wynosi 100 rekordów na grupę.</td></tr>
<tr><td><code>create_project</code> / <code>activate_project</code></td><td>Tworzy niezależną kartę albo aktywuje kartę z kontrolą rewizji.</td></tr>
<tr><td><code>import_stl</code></td><td>Przyjmuje zawartość pliku. Zastąpienie modelu wymaga <code>replaceExisting: true</code>.</td></tr>
<tr><td><code>update_setup</code></td><td>Aktualizuje półfabrykat, orientację, maszynę, nazwę lub punkt zerowy.</td></tr>
<tr><td><code>add_operation</code> / <code>update_operation</code></td><td>Dodaje lub zmienia parametry. Obliczenie trzeba uruchomić osobno.</td></tr>
<tr><td><code>remove_operation</code></td><td>Usuwa operację i unieważnia wyniki zależne.</td></tr>
<tr><td><code>reorder_operations</code> / <code>select_operations</code></td><td>W kolejności każdy identyfikator występuje jeden raz. Wybór wpływa na symulację i plik wyjściowy.</td></tr>
<tr><td><code>calculate_operations</code></td><td>Uruchamia obliczenie jednej operacji lub całej sekwencji.</td></tr>
<tr><td><code>get_job</code> / <code>cancel_job</code></td><td>Za pomocą <code>jobId</code> można śledzić lub anulować zadanie tylko w sesji, w której je uruchomiono. Anulowanie wymaga prawa do zapisu. Poprzednie ścieżki pozostają bez zmian.</td></tr>
<tr><td><code>export_gcode</code></td><td>Zwraca błąd <code>NC_ACCESS_DENIED</code>.</td></tr>
<tr><td><code>export_project</code></td><td>Przed wydaniem każdej kopii sprawdź klienta MCP, projekt i rewizję. Zatwierdź żądanie w aplikacji przed upływem terminu. Kopia zawiera dane CAD i wszystkie konfiguracje. Zgoda na zmiany nie uprawnia do kopiowania. Zmiana lub zamknięcie projektu kończy dostęp. Projekty z własnym postprocesorem eksportuj bezpośrednio w aplikacji.</td></tr>
<tr><td><code>read_artifact</code></td><td>Odczytuje kolejno fragmenty zatwierdzonej kopii projektu.</td></tr>
<tr><td><code>capture_view</code> / <code>set_view</code></td><td>Pobiera widok jako PNG lub ustawia kamerę. Orientacja części się nie zmienia.</td></tr>
<tr><td><code>show_simulation</code> / <code>close_simulation</code></td><td>Otwiera lub zamyka symulację. Samo otwarcie nie jest weryfikacją.</td></tr>
</tbody></table>
<h2 id="mcp-desktop-arquivos">Przesyłanie plików</h2>
<p>Dane STL wyślij w polu <code>dataBase64</code>. Przyjmowane jest najwyżej 25 MiB przed zakodowaniem. Jeśli limit klienta zostanie przekroczony, wczytaj plik przez interfejs.</p>
<p>Korzystając z identyfikatora <code>artifactId</code> wyniku, zacznij od zera i przechodź przez <code>nextOffset</code> aż do wartości <code>eof</code>. Długości są podawane w bajtach UTF-8. Łącz po kolei fragmenty liczące najwyżej 65 536 bajtów na odczyt. Eksport projektu nie ustawia miejsca docelowego zapisu automatycznego.</p>
<p>Program NC sprawdź i wyeksportuj lokalnie w aplikacji. Klient MCP nie uzyska dostępu do NC po zezwoleniu na zmiany w projekcie ani po wybraniu postprocesora w polu <code>postProcessor</code> (np. <code>mach3</code>, <code>grbl</code> lub <code>linuxcnc</code>). Po zmianie ustawień MCP lub wygenerowaniu nowego klucza wcześniejsze identyfikatory wyników tracą ważność.</p>
<p>Wyniki są przechowywane w pamięci jako niezmienne kopie. Ich czas życia wynosi 30 minut. Pamięć podręczna mieści najwyżej cztery wyniki i 128 MiB. Jeśli starszy wpis zostanie usunięty wcześniej, wyeksportuj ponownie i zacznij od pierwszego bajtu z nowym identyfikatorem. Ponieważ znaki UTF-8 mogą zajmować kilka bajtów, zamiast ręcznie obliczać następną pozycję, użyj wartości z odpowiedzi. Zapisanie pliku na dysku należy do klienta.</p>
<h2 id="mcp-desktop-problemas">Błędy</h2>
<p>Po zmianie portu zaktualizuj adres tylko w połączeniach ręcznych.</p>
<p>Sprawdź adres, port, klucz Bearer i uprawnienia. Gdy aplikacja jest zajęta, poczekaj na zakończenie bieżącej czynności. Przy niezgodności rewizji odczytaj dane ponownie. <a href="#solidcraft-desktop">Połączenie z SolidCraft</a> jest niezależne od tego serwera.</p>
`
 },
 {
  id:'preparacao-imagens', title:`Przygotowanie obrazów`,
  summary:`Otwórz plik PNG lub JPEG. Wybierz mapę wysokości, wektory albo bezpośrednie fotograwerowanie.`,
  html:`
<h2 id="imagem-relevo">Relief 3D</h2>
<p>Ustaw kadr, szerokość, wysokość, podstawę, relief i rozdzielczość. W razie potrzeby odwróć obszary jasne i ciemne. Przełączaj między metodą odcieni szarości a zrównoważoną. Do miejscowego podnoszenia, opuszczania i wygładzania ustaw promień pędzla i intensywność. Obróć światło i sprawdź krawędzie. Z obrazu nie da się zmierzyć rzeczywistej głębokości obiektu.</p>
{{screenshot:relief}}
<p>Po utworzeniu reliefu możesz ponownie otworzyć model z drzewa. Przejrzyj wybory w powiązanych operacjach i przelicz je ponownie. Oprócz eksportu PNG lub STL zachowaj edytowalny projekt.</p>
<h2 id="vetor-desenho">Wektory z rysunku</h2>
<p>Dla obszarów zamkniętych wybierz krawędzie, a dla linii otwartych linię środkową. Zmieniając próg i szczegółowość, porównuj wynik nałożony na obraz oryginalny. Sprawdź, czy otwory zostały zachowane, cienkie linie nie są przerwane, a drobne elementy nie zostały usunięte.</p>
{{screenshot:vector}}
<h2 id="vetor-foto">Wektory ze zdjęcia</h2>
<p>Pracuj z kontrastem lokalnym lub redukcją tonów. Najpierw wydziel duże kształty. Odfiltruj nadmiar szczegółów i obejrzyj w powiększeniu oczy, napisy i wąskie odstępy. Jeśli chcesz odwzorować tony równoległymi rowkami, użyj operacji <a href="#photo-vcarve">Fotograwerowanie V</a>.</p>
<h2 id="vetor-conferencia">Kontrola końcowa</h2>
<p>Sprawdź wymiary fizyczne i minimalną szerokość możliwą do obrobienia. Obszary zamknięte wypróbuj w operacji <a href="#entalhe-v">Grawerowanie V</a>, a pojedyncze linie w operacji <a href="#gravacao-linha">Grawerowanie po linii</a>. Jeśli wrócisz do drzewa i zmienisz wektory, przelicz ponownie ścieżki, których to dotyczy.</p>
`
 },
];
