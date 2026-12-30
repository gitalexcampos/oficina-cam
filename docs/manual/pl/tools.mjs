export const toolChapters = [
 {
  id:'fixadores', title:`Mocowania`,
  summary:`Przedstaw imadło, docisk lub ogranicznik jako prostopadłościan albo walec, który obejmuje jego rzeczywiste wymiary.`,
  html:`
<h2 id="fixadores-cadastro">Dodawanie</h2>
<p>W drzewie konfiguracji otwórz mocowania. Dodaj prostopadłościan lub walec i nadaj mu rozpoznawalną nazwę. Ustaw go w widoku z góry. Obejmij także części wystające poza obrys oraz łby śrub. W jednej konfiguracji można dodać do 64 mocowań.</p>
<h2 id="fixadores-campos">Wymiary</h2>
<p>Dla prostopadłościanu podaj wymiary w X i Y, dla walca średnicę. Poziom dolny i wysokość muszą dawać górną granicę rzeczywistego mocowania. W widoku z przodu i z boku porównaj je z półfabrykatem i oprawką narzędzia. Współrzędne X i Y określają środek, a Z podstawę mocowania. Prześwit to dodatkowa odległość od mocowania, niezależna od marginesu półfabrykatu.</p>
<h2 id="fixadores-percursos">Wpływ na ścieżkę narzędzia</h2>
<p>Obszar zastrzeżony zawęża miejsca, przez które mogą przechodzić skrawanie i połączenia. Niektóre ścieżki mogą zostać podzielone albo całkowicie zablokowane. Jeśli musisz przenieść mocowanie, najpierw zapewnij rzeczywiste trzymanie części. Potem zaktualizuj model i oblicz ponownie. Jeśli mocowanie blokuje rampę w operacji Kontur 2D, program może pominąć cały łańcuch lub zatrzymać obliczenia. Nie zastępuje rampy zagłębianiem pionowym.</p>
<h2 id="fixadores-verificacao">Kontrola kolizji</h2>
<p>Obserwuj frez, chwyt i zdefiniowaną oprawkę przy wejściu, przy powrocie i w ruchu szybkim. Aby usunąć ostrzeżenie, popraw położenie albo rzeczywisty zestaw narzędziowy. Elementu, który nie został zdefiniowany, nie da się sprawdzić.</p>
<p>W raporcie sprawdź zakres kontroli. Przy wyniku niepełnym lub częściowym ustal, których elementów lub ruchów nie sprawdzono. Brak wykrytej kolizji dotyczy wyłącznie sprawdzonych elementów. Eksport jest blokowany, gdy program wykryje kolizję, niewystarczający prześwit lub ścieżki nieaktualne po zmianie mocowań.</p>
<h2 id="fixadores-exemplo">Przykład</h2>
<p>Dodaj docisk zachodzący na krawędź. W widoku z góry sprawdź, czy linia skrawania odsuwa się od docisku, a w widoku z boku, czy oprawka przechodzi swobodnie podczas szybkiego przejazdu. Pas materiału pozostawiony z powodu ochrony obejrzyj osobno.</p>
<p>Jeśli zero Z jest na górze półfabrykatu o grubości 20 mm, a podpora o wysokości 15 mm zaczyna się od jego podstawy, wpisz Z = −20 mm i wysokość 15 mm. Góra podpory znajdzie się na Z = −5 mm. Wpisanie Z = 0 umieściłoby podstawę podpory na górze półfabrykatu.</p>
<h2 id="fixadores-limites">Ograniczenia</h2>
<p>Kontrola nie obejmuje dojazdu od rzeczywistej pozycji maszyny do pierwszego punktu, stołu, wrzeciona, ręcznych ruchów przy wymianie narzędzia ani wygładzania toru przez sterownik w trybie G64. Kontrola geometryczna nie dowodzi, że część jest dostatecznie zaciśnięta, ani nie potwierdza siły skrawania, ugięcia czy dokładności wymiarowej zamocowania. Fizyczny prześwit sprawdź osobno.</p>
`
 },
 {
  id:'maquinas', title:`Maszyny i szacowanie czasu`,
  summary:`Przypisz każdej maszynie rzeczywiste wartości prędkości, przyspieszenia, oprawki i obsługiwanych osi.`,
  html:`
<h2 id="maquinas-cadastro">Rejestracja maszyny</h2>
<p>Rozwiń strzałkę menu narzędzi i otwórz maszyny albo kartę maszyny w konfiguracji. Utwórz nowy profil, nadaj mu nazwę, zapisz go i zastosuj do aktywnego projektu. Po przejściu do innej konfiguracji sprawdź wybrany profil.</p>
<h2 id="maquinas-campos">Pola</h2>
<table><thead><tr><th>Wartość</th><th>Kontrola</th></tr></thead><tbody>
<tr><td>Prędkość maksymalna</td><td>Rzeczywista granica każdej osi, mm/min</td></tr>
<tr><td>Przyspieszenie</td><td>Rozpędzanie i hamowanie w mm/s²</td></tr>
<tr><td>Czas wymiany narzędzia</td><td>Czas doliczany do oszacowania</td></tr>
<tr><td>Oprawka</td><td>Rzeczywista średnica i długość</td></tr>
<tr><td>Oś obrotowa</td><td>A równoległa do X, stopnie, prędkość kątowa, przyspieszenie i układ zamocowania</td></tr>
</tbody></table>
<h2 id="maquinas-modelo">Obliczenia</h2>
<p>Przykładowa prędkość 3.000 mm/min i przyspieszenie 150 mm/s² nie pasują do każdej maszyny. Na krótkich odcinkach oś może nie osiągnąć prędkości docelowej. Porównując z zapisem rzeczywistej pracy, osobno oceń zamocowanie, wymiany ręczne i postoje.</p>
<h2 id="maquinas-limites">Ograniczenia</h2>
<p>Wyprzedzająca analiza ruchu w sterowniku, wygładzanie ścieżki i ingerencja operatora zmieniają wynik. Ustawienie prędkości nie podnosi posuwu narzędzia. Po zmianie oprawki oblicz ponownie. Gwintowanie gwintownikiem wymaga sprawdzonej synchronizacji i zapasu ruchu.</p>
`
 },
 {
  id:'ferramentas', title:`Narzędzia i parametry skrawania`,
  summary:`Dopasuj geometrię frezu, wysięg i numer T do rzeczywistego zamocowania narzędzia.`,
  html:`
{{diagram:ferramentas}}
<h2 id="ferramentas-cadastrar">Dodaj narzędzie</h2>
<p>Otwórz bibliotekę. Utwórz nowy rekord albo kopię. Wybierz nazwę, typ i nieużywany numer T. Zapisz wymiary. W operacji wybierz zgodne narzędzie i zastosuj je. Wartości w operacjach dodanych wcześniej sprawdź osobno.</p>
<p>W operacji <strong>Wiercenie</strong> wybierz narzędzie <strong>Frez walcowo-czołowy</strong>. W operacji <strong>Kontur 2D</strong> z takim frezem wybierz tryb <strong>Pionowe zagłębianie na każdej warstwie</strong>. W trakcie sesji obliczenia, ponowne przeliczanie, podgląd i eksport nie wymagają ponownego potwierdzenia wyboru. Wybór dotyczy tylko tej operacji i tego frezu, nawet jeśli inna operacja używa tego samego numeru T.</p>
<p>Po ponownym otwarciu pliku, skopiowaniu operacji lub otrzymaniu nowej propozycji od AI albo wtyczki ponownie wybierz frez w danej operacji. W sekcji <strong>Przejścia → Wybierz z biblioteki</strong> wskaż frez i kliknij <strong>Zastosuj narzędzie</strong>. Sprawdź posuw osiowy. Przed uruchomieniem programu operator musi upewnić się, że producent dopuszcza skrawanie w osi i pionowe zagłębianie frezu oraz że przedmiot jest dobrze zamocowany.</p>
<h2 id="ferramentas-campos">Geometria</h2>
<table><thead><tr><th>Wymiar</th><th>Znaczenie</th></tr></thead><tbody>
<tr><td>Średnica</td><td>Czynna średnica skrawania. Dla frezu kulowego średnica = 2 × R.</td></tr>
<tr><td>Długość części skrawającej</td><td>Długość ostrzy, które mogą skrawać.</td></tr>
<tr><td>Wysięg</td><td>Mierzony od wierzchołka do tulejki zaciskowej lub dolnej powierzchni oprawki.</td></tr>
<tr><td>Średnica chwytu</td><td>Granica kolizji trzonu nad częścią skrawającą.</td></tr>
<tr><td>Oprawka</td><td>Średnica i długość oprawki w profilu maszyny.</td></tr>
</tbody></table>
<h2 id="ferramentas-especiais">Narzędzia specjalne</h2>
<table><thead><tr><th>Narzędzie</th><th>Zastosowanie</th></tr></thead><tbody>
<tr><td>Walcowo-czołowy i torusowy</td><td>Płaszczyzny, kieszenie i odpowiednia obróbka zgrubna.</td></tr>
<tr><td>Kulowy, stożkowy kulowy, baryłkowy</td><td>Na zgodnych powierzchniach 3D sprawdź geometrię styku i zasięg.</td></tr>
<tr><td>Stożkowy płaski lub frez V</td><td>Sprawdź, czy kąt podano na stronę, czy jako kąt całkowity, oraz średnicę wierzchołka.</td></tr>
<tr><td>Głowica do planowania z płytkami</td><td>Cały półfabrykat i wejście z zewnątrz.</td></tr>
<tr><td>Jaskółczy ogon, rowek teowy i otwór kluczowy</td><td>Rowki wymagające wejścia z boku i sprawdzonego wyjścia.</td></tr>
<tr><td>Frez zaokrąglający</td><td>Odpowiednia górna krawędź i promień.</td></tr>
<tr><td>Profil niestandardowy</td><td>Zdefiniuj promień wzdłuż osi. Rozróżnij strefy części skrawającej, szyjki i łożyska. Łożysko nie skrawa.</td></tr>
<tr><td>Wiertła i narzędzia do gwintów</td><td>Wyłącznie zgodne operacje na otworach.</td></tr>
</tbody></table>
<h2 id="ferramentas-alcance">Analiza zasięgu</h2>
<p>W menu symulacji wybierz analizę zasięgu. Obejrzyj część w jej rzeczywistej orientacji. Czerwone obszary oznaczają miejsca nieosiągalne. Przy kolorze niejednoznacznym sprawdź rozdzielczość i brakujące wymiary narzędzia. To, czy osiągalna powierzchnia została rzeczywiście obrobiona, pokazuje symulacja.</p>
<h2 id="ferramentas-sincronizacao">Posuw i obroty</h2>
{{diagram:parametros-corte}}
<p>Posuw F = posuw na ząb × liczba ostrzy × obr/min. Prędkość skrawania Vc = π × średnica (mm) × obr/min ÷ 1.000. Na przykład 0,05 mm/ząb, dwa ostrza i 15.000 obr/min dają 1.500 mm/min. Dla Ø4 mm Vc wynosi około 188,5 m/min. Rzeczywiste wartości potwierdź u producenta narzędzia i sprawdź względem możliwości maszyny.</p>
<h2 id="ferramentas-iniciais">Biblioteka początkowa</h2>
<p><a href="#furacao-rosca">Frezy do gwintów</a> T19 i T20 oraz <a href="#furacao-macho">gwintowniki</a> T21 i T22 to rekordy przykładowe. Jeśli kolidują z istniejącymi numerami, sprawdź rzeczywiste przypisanie na liście. Przykładowe wymiary porównaj z fizycznym narzędziem.</p>
<h2 id="ferramentas-backup">Kopia zapasowa</h2>
<p><strong>Fusion 360</strong> · Przyciskiem importu biblioteki wybierz plik JSON z Fusion (do 10 MB). Archiwum ZIP .tools nie jest obsługiwane. Wymiary i posuwy w calach są przeliczane osobno dla każdego narzędzia na mm i mm/min. Sprawdź zmienione numery T. Przy konflikcie identyfikatorów zachowany zostaje lokalny wpis. Pozycja 4.2 oznacza drugie ustawienie czwartego narzędzia. Raport wskazuje niepełną geometrię, lewe narzędzia, niejednoznaczny profil oraz brak danych skrawania. Prawidłowe ustawienia trafiają do materiałów własnych. Limit 2500 obejmuje ustawienia fabryczne. Sprawdź osobno oprawkę i trzpień segmentowy.</p>
<p>Przenieś bibliotekę na inny komputer za pomocą kopii zapasowej ustawień. Projekt zachowuje własne dane operacji. Usunięcie rekordu nie aktualizuje wcześniej utworzonych plików NC.</p>
`
 },
 {
  id:'presets', title:`Presety według materiału`,
  summary:`Zapisuj często używane parametry skrawania razem z narzędziem, operacją i materiałem.`,
  html:`
<h2 id="presets-aplicar">Stosowanie</h2>
<p>Na karcie przejść wybierz najpierw narzędzie i strategię. Zastosuj zgodny preset materiału i sprawdź zmienione pola. Wartości używane w <a href="#furacao">operacjach na otworach</a> różnią się od wartości dla <a href="#contorno-externo-chanfro">fazowania</a>.</p>
<h2 id="presets-cadastro">Tworzenie rekordu</h2>
<p>Strzałką obok narzędzi otwórz presety. Wybierz materiał, narzędzie i operację. Wpisz sprawdzone wartości, nadaj nazwę i zapisz. Nie przenoś tego samego presetu bezpośrednio na inną średnicę narzędzia.</p>
<h2 id="presets-campos">Pola</h2>
<p>Posuw, zagłębianie, obroty i obsługiwane kroki są stosowane zależnie od operacji. Konfigurację, geometrię, punkt zerowy, bezpieczne Z i naddatek sprawdź osobno. Przy gwintowaniu gwintownikiem stosowane są tylko obroty.</p>
<h2 id="presets-padroes">Wartości początkowe</h2>
<p>Przykłady nie są gwarancją dla Twojej maszyny. Uwzględnij materiał, powłokę narzędzia, liczbę ostrzy, wysięg, chłodzenie i odprowadzanie wiórów.</p>
<h2 id="presets-backup">Przenoszenie</h2>
<p>Wyeksportuj presety i zaimportuj je na drugim komputerze. Sprawdź powiązanie z narzędziami i lokalne biblioteki. Otwórz operację ponownie, zastosuj zmieniony preset i oblicz.</p>
`
 },
 {
  id:'simulacao', title:`Symulacja i kontrola powierzchni`,
  summary:`Sprawdź, w jakiej kolejności zaznaczone operacje usuwają materiał, oraz obejrzyj przejazdy i pozostałe obszary.`,
  html:`
{{screenshot:simulation}}
{{diagram:simulacao}}
<h2 id="simulacao-iniciar">Uruchamianie</h2>
<p>Przelicz ponownie oczekujące operacje i zaznacz je w drzewie. Symuluj je po kolei. Jeśli zaczniesz od pojedynczej operacji wykańczającej, w symulacji może brakować rzeczywistej wcześniejszej obróbki zgrubnej.</p>
<h2 id="simulacao-controles">Odtwarzanie</h2>
<p>Odtwórz, wstrzymaj, przesuń się suwakiem albo przejdź na koniec. Prędkość wpływa tylko na wyświetlanie. Krytyczne przejścia, takie jak wymiana narzędzia i pierwsze zagłębienie, obserwuj przy niskiej prędkości odtwarzania.</p>
<h2 id="simulacao-acabamento">Powierzchnia</h2>
<p>Wybierz wygląd drewna, MDF, sklejki lub metalu. Materiał wizualny nie zmienia ścieżki narzędzia ani parametrów skrawania. Do kontroli z bliska powiększ dany obszar. Wygląd powierzchni nie mierzy wyrywania włókien ani drgań.</p>
<h2 id="simulacao-seguranca">Bezpieczeństwo</h2>
<p>Sprawdź frez, chwyt, oprawkę, mocowanie, pierwszy i ostatni ruch w Z oraz przejazdy. W pracy obrotowej obejrzyj także okolice szczęk i konika. Jeśli pojawia się ostrzeżenie, usuń fizyczną przyczynę i oblicz ponownie.</p>
<p>Dla wydłużonych półfabrykatów podgląd 3D rozkłada próbki na całej powierzchni. Dla małych otworów wybierz najwyższą jakość i porównaj średnicę z wyświetlanym odstępem. W szybkim podglądzie otwór może być kwadratowy lub zniknąć. Kolizje i objętość usuniętego materiału nadal korzystają z siatki odniesienia.</p>
<h2 id="simulacao-o-que-confere">Co można sprawdzić?</h2>
<p>Symulacja odtwarza obliczoną ścieżkę, a rzeczywisty sterownik wykonuje program NC. Rozdzielczość wpływa na drobne szczegóły. Makra, kompensacje, kierunek obrotów, luzy i rzeczywiste przyspieszenie trzeba sprawdzić osobno.</p>
<h2 id="simulacao-furos">Otwory i gwinty</h2>
<p>Cykle stałe MASSO G3 i ruchy jawne mogą używać tych samych zaplanowanych głębokości. W razie potrzeby sprawdź w wyniku G2/G3 albo, dla Estlcam, odcinki G1. Widoczny ślad gwintu nie potwierdza zgodności skoku, klasy wymiarowej ani synchronizacji.</p>
<h2 id="simulacao-spacemouse">Mysz i SpaceMouse</h2>
<p>Lewym przyciskiem obracaj, prawym przesuwaj, kółkiem przybliżaj. W ustawieniach systemu sprawdź stan SpaceMouse i połącz albo rozłącz urządzenie. Gdy działa 3DxWare, aplikacja próbuje połączyć się automatycznie. W razie potrzeby sprawdź uprawnienia przeglądarki. Ustaw fokus na widoku 3D. Otwarte okna dialogowe i tryby wyboru mogą wstrzymywać nawigację.</p>
`
 },
 {
  id:'gcode', title:`Program NC i eksport`,
  summary:`Wyeksportuj wybrane operacje we właściwej kolejności i w formacie zgodnym z Twoim sterownikiem.`,
  html:`
<h2 id="gcode-sequencia">Kolejność operacji</h2>
<p>Oblicz ścieżki i wykonaj symulację. Na ekranie postprocesora sprawdź nazwę pliku, punkt zerowy, narzędzia, pierwszy dojazd i końcowe wycofanie. Jeśli podgląd jest skrócony, obejrzyj także koniec pliku.</p>
<h2 id="gcode-por-ferramenta">Jedno narzędzie na plik</h2>
<p>W jednej konfiguracji XYZ kolejne operacje z tym samym T i tą samą geometrią są grupowane. Jedna grupa daje zwykły plik NC. Dla Mach3 i Mach4 domyślne jest M6. Aby uzyskać osobne pliki, wyłącz ręczną wymianę z M0, jeśli jest włączona, i wybierz jedno narzędzie na plik.</p>
<p><strong>T1 → T2 → T1</strong> daje trzy pliki. Dzięki temu po obróbce zgrubnej 3D i równoległej 3D kontur 2D pierwszym narzędziem jest wykonywany na samym końcu.</p>
<ol><li>W każdym programie sprawdź pierwszy dojazd, narzędzie i punkt zerowy.</li><li>Wyeksportuj wybrane. W przeglądarce i w wersji przenośnej rozpakuj zawartość archiwum ZIP. W aplikacji na komputer wybierz folder docelowy.</li><li>Uruchamiaj pliki w kolejności numerów. Nie wymieniaj narzędzia, zanim program się nie skończy, a wrzeciono nie zatrzyma. Przy każdym nowym narzędziu trzeba sprawdzić Z względem tego samego zera przedmiotu, zachowując X i Y.</li></ol>
<table><thead><tr><th>Kolejność</th><th>Narzędzie</th><th>Operacje pozostające w pliku</th><th>Przed uruchomieniem</th></tr></thead><tbody>
<tr><td>01</td><td>T1 · Ø6 walcowo-czołowy</td><td>Obróbka zgrubna 3D</td><td>Zmierz górę półfabrykatu i położenie ograniczników. Ustal wartość Z pierwszego narzędzia.</td></tr>
<tr><td>02</td><td>T2 · Ø4 kulowy</td><td>Równoległa 3D</td><td>Sprawdź, czy pierwszy program został ukończony, oraz wysokość wierzchołka frezu kulowego i prześwit chwytu.</td></tr>
<tr><td>03</td><td>T1 · Ø6 walcowo-czołowy</td><td>Kontur 2D</td><td>Pierwsze narzędzie zostało zamocowane ponownie, więc zmierz jego długość jeszcze raz. Sprawdź płytę ofiarną i mostki, które mają utrzymać część.</td></tr>
</tbody></table>
<p>Nie łącz pierwszej i ostatniej operacji tylko dlatego, że używają tego samego narzędzia. Część mogłaby zostać uwolniona przed obróbką wykańczającą. Dwie kolejne operacje T1 pozostają natomiast w tej samej grupie, jeśli geometria narzędzia jest taka sama. Jeśli ten sam numer T przypisano różnym średnicom, najpierw popraw numery w bibliotece i w operacjach. Nie wysyłaj archiwum bezpośrednio do sterownika. Rozpakuj pliki i sprawdź je po kolei.</p>
<h3 id="gcode-ddcs-lote">Próba z DDCS 4.1</h3>
<p>Aby uzyskać <strong>jedno narzędzie na plik</strong>, przy DDCS 4.1 pozostaw opcję M0 wyłączoną. Zanim klikniesz przycisk <strong>Eksportuj wybrane</strong>, sprawdź kolejność trzech plików. Profile niestandardowe ustawione na jedno narzędzie także dzielą operacje na grupy. Jeśli w obsługiwanym profilu wybierzesz wymianę narzędzia z M0 lub M6, powstanie jeden program. To grupowanie nie jest stosowane przy osi obrotowej ani w konfiguracjach połączonych.</p>
<h2 id="gcode-montagens">Wiele konfiguracji</h2>
<p>Wybierz co najmniej dwie konfiguracje używające tego samego postprocesora. Plik połączony zawiera najwyżej 20 operacji i dwa miliony punktów. Każdy punkt zerowy ustaw wcześniej. Podczas postojów M0 sprawdź zamocowanie, narzędzie, zero Z i prześwit przejazdu. Jeśli nie jest to bezpieczne, użyj osobnych plików. Estlcam eksportuje każdą konfigurację osobno.</p>
<p>Jeśli z G54 obrabiasz pierwszą stronę, a z G55 drugą, zmierz oba punkty zerowe względem rzeczywistego układu zamocowania. Umieszczenie wszystkiego w jednym pliku nie znosi konieczności odwrócenia części ani zmiany ogranicznika. Jeśli położenia możesz potwierdzić tylko przy udziale operatora, osobne pliki łatwiej skontrolować.</p>
<p>W konfiguracjach korzystających z wcześniejszego stanu półfabrykatu przejrzyj także ścieżki źródłowe. Jeśli na przykład dojazd w drugiej konfiguracji opiera się na wybraniu wykonanym w pierwszej, nie przechodź do drugiego programu, gdy pierwszy został przerwany. Najpierw porównaj rzeczywisty materiał z przewidywanym stanem pośrednim.</p>
<h2 id="gcode-pos-processador">Wybór postprocesora</h2>
<p>Każda konfiguracja zapamiętuje swój wybór. Po zmianie postprocesora mogą się zmienić zapis spirali, zgodność i czas. Porównaj <a href="#pos-codigos">polecenia</a> i <a href="#pos-operacoes">operacje</a>.</p>
<table><thead><tr><th>Profil</th><th>Plik</th><th>XYZ</th><th>3+1</th><th>Jednoczesna</th><th>Wymiana narzędzia</th></tr></thead><tbody>
<tr><td>Mach3</td><td><code>.tap</code></td><td>Tak</td><td>Tak</td><td>Tak</td><td>M6 / M0 / <a href="#gcode-por-ferramenta">Jedno narzędzie (XYZ)</a></td></tr>
<tr><td>Mach4</td><td><code>.tap</code></td><td>Tak</td><td>Tak</td><td>Tak</td><td>M6 + M0 / <a href="#gcode-por-ferramenta">Jedno narzędzie (XYZ)</a></td></tr>
<tr><td>FluidNC</td><td><code>.nc</code></td><td>Tak</td><td>Tak</td><td>Tak</td><td>Jedno narzędzie / M0 / M6</td></tr>
<tr><td>DDCS 3.1</td><td><code>.nc</code></td><td>Tak</td><td>Tak</td><td>Tak</td><td>Jedno narzędzie lub M0</td></tr>
<tr><td>DDCS 4.1</td><td><code>.nc</code></td><td>Tak</td><td>Tak</td><td>Nie</td><td>Jedno narzędzie lub M0</td></tr>
<tr><td>DDCS Expert</td><td><code>.nc</code></td><td>Tak</td><td>Tak</td><td>Nie</td><td>Jedno narzędzie lub M0</td></tr>
<tr><td>Estlcam</td><td><code>.nc</code></td><td>Tak</td><td>Nie</td><td>Nie</td><td>Jedno narzędzie / M6 + M00</td></tr>
<tr><td>MASSO G3</td><td><code>.nc</code></td><td>Tak</td><td>Tak</td><td>Tak</td><td>Jedno narzędzie / Tn M6 (XYZ, T1–T100)</td></tr>
<tr><td>GRBL 1.1</td><td><code>.nc</code></td><td>Tak</td><td>Nie</td><td>Nie</td><td>Jedno narzędzie</td></tr>
<tr><td>LinuxCNC</td><td><code>.ngc</code></td><td>Tak</td><td>Tak</td><td>Tak</td><td>Jedno narzędzie / M0 / M6 (XYZ)</td></tr>
</tbody></table>
<p>To samo rozszerzenie może być używane w sterownikach z różnymi zestawami poleceń. Na przykład pliki GRBL i DDCS mogą kończyć się na <code>.nc</code>, ale obsługa łuków, wymiany narzędzia i indeksowania nie jest taka sama. Zmiana nazwy pliku nie zmienia postprocesora. Wybierz w projekcie właściwy profil i wygeneruj wynik ponownie.</p>
<p>Przed utworzeniem nowego profilu zapoznaj się z <a href="#pos-fanuc">przykładem FANUC</a> i <a href="#pos-editor-cps">zgodnością .cps</a>. Makro lub ustawienie trwałe użyte w profilu niestandardowym może zachowywać się w sterowniku inaczej. Poprawny podgląd w edytorze nie oznacza, że fizyczna maszyna jest zgodna.</p>
<h2 id="gcode-idioma">Język komentarzy</h2>
<p>W polskim interfejsie komentarze NC są zapisywane po angielsku, w ASCII. Tłumaczenie nie wpływa na współrzędne, polecenia ani posuwy w pliku. Nie zmieniaj separatora dziesiętnego w programie dla maszyny.</p>
<h2 id="gcode-trocas-opcoes">Opcje wymiany narzędzia</h2>
<p>Użyj jednego narzędzia, zgodnego ręcznego postoju M0 albo procedury M6 sterownika. Zamocuj i zmierz pierwsze narzędzie. Na maszynie stosującej kompensację długości nie dodawaj pomiaru dwukrotnie. Zależnie od zachowanych ustawień możesz wybrać <a href="#gcode-por-ferramenta">osobne pliki</a>.</p>
<h2 id="gcode-interpretacao">Przeczytaj program</h2>
<p>Sprawdź jednostki, pozycjonowanie absolutne, płaszczyznę, zero przedmiotu, wartości S i F, kierunek obrotów wrzeciona i pierwszy ruch szybki. G0 to ruch szybki, G1 to odcinek prosty z posuwem, G2/G3 to łuk. Dokładne znaczenie poleceń sprawdź w instrukcji sterownika.</p>
<table><thead><tr><th>Odczytany wiersz lub grupa</th><th>Interpretacja</th><th>Sprawdzenie</th></tr></thead><tbody>
<tr><td>G20, G90</td><td>Cale i pozycjonowanie absolutne.</td><td>Sprawdź, czy posuw liniowy jest w in/min. Dla DDCS 3.1 F pozostaje w mm/min.</td></tr><tr><td>G21, G90</td><td>Milimetry i pozycjonowanie absolutne.</td><td>Porównaj wymiar zewnętrzny modelu z najmniejszymi i największymi współrzędnymi programu. Środek narzędzia może być oddalony od profilu o promień.</td></tr>
<tr><td>G17, G18, G19</td><td>Płaszczyzny łuków XY, XZ i YZ.</td><td>Przed nowym łukiem sprawdź obowiązującą płaszczyznę i zapis środka. Absolutne punkty docelowe mogą występować razem z przyrostowymi środkami łuków.</td></tr>
<tr><td>G54–G59</td><td>Wybór bazy przedmiotu.</td><td>Odczytaj rzeczywisty zapis przesunięcia w sterowniku. To, czy punkt zerowy leży na górnej powierzchni, na dolnej, czy na ograniczniku, zmienia głębokość skrawania.</td></tr>
<tr><td>G0 i Z</td><td>Pozycjonowanie ruchem szybkim.</td><td>Przed pierwszym ruchem poziomym sprawdź, czy wierzchołek jest dostatecznie wysoko i czy nie opuszcza się w materiał, zanim ruch się zakończy. Uwzględnij średnicę oprawki.</td></tr>
<tr><td>G1, G2, G3 i F</td><td>Ruchy z posuwem.</td><td>Sprawdź punkt początkowy, punkt końcowy i stosowany posuw. Jeśli w nowym wierszu nie ma F, sprawdź poprzednią wartość modalną.</td></tr>
<tr><td>G94 i G93</td><td>Długość na minutę i czas odwrotny.</td><td>W trybie G93 F jest odwrotnością czasu ruchu wyrażonego w minutach. Nie porównuj tej wartości bezpośrednio jako mm/min. Po wyjściu z fragmentu obrotowego sprawdź obowiązujący tryb.</td></tr>
<tr><td>M5 i koniec programu</td><td>Zatrzymanie wrzeciona i zakończenie programu.</td><td>Sprawdź, czy frez wycofuje się dopiero po całkowitym wyjściu z profilu, a także wybraną pozycję parkowania i końcowy stan wyjść pomocniczych.</td></tr>
</tbody></table>
<p>Ta tabela nie jest programem do uruchomienia. Wygenerowany plik nie musi zawierać każdego kodu. Na przykład przy łuku podzielonym na odcinki proste G2 ani G3 może się nie pojawić. Rzeczywiste ograniczenia właściwego profilu sprawdź w <a href="#pos-codigos">tabeli kodów G</a>.</p>
<h2 id="gcode-troca">Mach3</h2>
<p>Pierwsze Tn wybiera numer narzędzia. Fizyczne narzędzie i punkt zerowy trzeba sprawdzić wcześniej. Dla Tn M6 przy wymianie sprawdź ustawienie Config → General Config → Tool Change → Stop Spindle, Wait for Cycle Start. Sama zmiana posuwu lub obrotów nie jest wymianą narzędzia. W łukach G91.1 oznacza środki przyrostowe.</p>
<h2 id="gcode-ddcs-r">DDCS 4.1 i Expert</h2>
<p>Dla łuków XY poniżej 180° na stałym Z możesz użyć eksperymentalnej opcji R. Jeśli nie da się zachować tolerancji, następuje powrót do odcinków prostych. DDCS 3.1 zapisuje łuki za pomocą G1. Jednoczesny ruch w G93 wymaga wersji 2019-05-27-111 lub nowszej. Sprawdź ograniczenia <a href="#indexado-ddcs">konfiguracji indeksowanej</a>.</p>
<h2 id="gcode-estlcam">Estlcam</h2>
<p>Użyj jednej konfiguracji XYZ i pliku .nc. Na maszynie sprawdź jednostki wyjściowe (mm i mm/min albo in i in/min), aktywny punkt zerowy i postój na rozruch wrzeciona. Wybór G54 ani postój G4 nie są zapisywane. W łukach XY używane są przyrostowe I/J. Poza odpowiednimi częściowymi spiralami może być potrzebne G1.</p>
<p>Przy jaskółczym ogonie, rowku teowym, bocznym otworze kluczowym (Keyhole) lub niestandardowym profilu bocznym narzędzie musi najpierw całkowicie wyjść z rowka. Podczas M00 nie przesuwaj osi. Sprawdź, czy głowica frezu jest na zewnątrz. Rowek do zawieszania jest blokowany.</p>
<p>W eksperymentalnej wymianie dla Estlcam 12 wybiera się M6 Tn, a dla starszego formatu M6 (Tn). W drugim przypadku T jest komentarzem. Sprawdź wymianę po M5 i zatrzymanie M00. G43 nie jest stosowane. Opcjonalne pierwsze wyjście używa M8/M9, drugie M10/M11.</p>
<h2 id="gcode-masso">MASSO G3</h2>
<p>Przy wymianie narzędzia w XYZ sprawdź zakres T1–T100 oraz kolejność M5 i Tn M6. Sprawdź zmieniacz narzędzi w F1 i kompensacje długości w F4. Do chłodzenia używane są M7, M8 i M9. G81/G82 służą do wiercenia prostego i wiercenia z postojem w milisekundach. G98 wraca na wysokość początkową, G80 anuluje cykl. Wiercenie z odwiórowaniem używa ruchów jawnych. Oś obrotowa wymaga jednego narzędzia i G54.</p>
<h2 id="gcode-grbl">GRBL 1.1</h2>
<p>Używaj plików z jednym narzędziem po kolei. Wierzchołek nowego narzędzia zmierz względem tego samego odniesienia. Wygładzanie ruchu określa oprogramowanie układowe. <a href="https://github.com/gnea/grbl/blob/master/README.md">Dokumentacja GRBL ↗</a></p>
<h2 id="gcode-linuxcnc">LinuxCNC</h2>
<p>M0 pozostawia sterownik w trybie automatycznym. Dla M6 sprawdź w tabeli narzędzia i ich długości. G43 Hn stosuje kompensację długości. Anulowanie przez G49 zależy od metody wymiany. Dla G64 P… Q0 wartość P wynosi najwyżej 0,01 mm. <a href="https://linuxcnc.org/docs/html/gcode/m-code.html">Polecenia M</a> · <a href="https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64">G64</a></p>
<h2 id="gcode-ligacoes">Wycofanie i parkowanie</h2>
<p>Przed pierwszym ruchem XY sprawdź wysokość narzędzia. <a href="#pos-editor-retracoes">Wysokość bezpieczna, G53 i G28</a> opierają się na różnych odniesieniach. Przy powrocie do pozycji maszynowej sprawdź rzeczywiste granice przejazdu i zapisaną pozycję.</p>
<p>W rowku zwężonym u góry, takim jak jaskółczy ogon, głowica frezu może zostać uwięziona w materiale. Wyjście pionowe potwierdź dopiero wtedy, gdy głowica frezu dotrze do wolnej przestrzeni poza rowkiem. W rowku nieprzelotowym prześledź aż do ostatnich wierszy programu, czy powrót na głębokości skrawania trwa do otwartego wylotu. Przypadkowy wiersz Z dopisany po eksporcie może zaburzyć tę kolejność.</p>
<h2 id="gcode-tempo">Czas</h2>
<p>Czas całkowity to oszacowanie ruchów i zdefiniowanych wymian. Makra sterownika i postoje operatora mogą się różnić. Przed rozpoczęciem pracy wykonaj bezpieczny przebieg próbny na sucho zalecany przez producenta.</p>
`
 },
 {
  id:'solucao-problemas', title:`Rozwiązywanie problemów`,
  summary:`Przeczytaj pierwsze ostrzeżenie. Po sprawdzeniu źródła i konfiguracji odśwież operacje po kolei.`,
  html:`
<h2 id="solucao-problemas-calculo">Ścieżka nie jest obliczana</h2>
<p>Sprawdź obszar do obróbki, stronę, zakres Z i średnicę frezu. <a href="#contorno-externo-placa">Zagłębienie w płytę ofiarną</a> jest możliwe tylko w odpowiedniej konfiguracji. Jeśli geometria się zmieniła, wybierz zaznaczone ściany ponownie.</p>
<h2 id="solucao-problemas-ferramentas">Narzędzie nie jest widoczne</h2>
<p>Sprawdź typ narzędzia obsługiwany przez operację. Zapisz je w bibliotece i zastosuj w operacji. Nie omijaj ostrzeżenia o długości części skrawającej lub o oprawce, wpisując wymiar niezgodny z rzeczywistością.</p>
<h2 id="solucao-problemas-arquivos">Plik się nie otwiera</h2>
<p>Sprawdź format, jednostki, uprawnienia i wersję. Zachowaj plik oryginalny. Brakującą lub uszkodzoną geometrię popraw najpierw u źródła.</p>
<h2 id="solucao-problemas-vista">Widok</h2>
<p>Wypróbuj dopasowanie i widok z góry. Sprawdź oczekujące obliczenia, widoczność ścieżek i wybory. Zapisz projekt przed odświeżeniem przeglądarki.</p>
<table><thead><tr><th>Objaw</th><th>Najpierw sprawdź</th></tr></thead><tbody>
<tr><td>Nie można rozpocząć eksportu</td><td>Zaznacz wyłącznie operację z aktualnym obliczeniem. Sprawdź zgodność postprocesora, typu narzędzia i osi. Przy wielu narzędziach sprawdź <a href="#gcode-por-ferramenta">grupy plików</a>.</td></tr>
<tr><td>Aktualizowana jest niewłaściwa część</td><td>Sprawdź dokument SolidCraft, aktywną kartę projektu, konfigurację i powiązaną bryłę. Przed aktualizacją zrób kopię.</td></tr>
<tr><td>Skrawanie jest głębsze niż oczekiwano</td><td>Nie uruchamiaj programu. Sprawdź punkt zerowy na maszynie, odniesienie górne i dolne, przesunięcie Z, kompensację długości, jeśli jest używana, oraz wartość zagłębienia w płytę ofiarną.</td></tr>
<tr><td>Ścieżka pomija ścianę</td><td>Sprawdź wybór ścian, granicę nachylenia, naddatek i szerokość, do której narzędzie ma dostęp. W widoku z góry obejrzyj chronione wyspy i mocowania.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-relatar">Zgłoś problem</h2>
<p>Zgłoś problem z menu pomocy, podając wersję, platformę, kroki i pełny komunikat. Formularz Tally wymaga połączenia z internetem. Przed udostępnieniem sprawdź prywatne pliki, klucze i dane maszyny.</p>
`
 },
 {
  id:'instalacao', title:`Wersja internetowa, na komputer i przenośna`,
  summary:`Wybierz wersję, w której możesz zapisywać pliki i korzystać z potrzebnych połączeń.`,
  html:`
<h2 id="instalacao-online">Przeglądarka</h2>
<p><a href="https://app.oficinacam.com/">Otwórz aplikację internetową</a>. Pierwsze wczytanie wymaga połączenia. Obliczenia są wykonywane lokalnie. Uprawnienia do zapisu plików zależą od przeglądarki.</p>
<h2 id="instalacao-desktop">Aplikacja na komputer</h2>
<p>Pobierz <a href="https://www.oficinacam.com/">z oficjalnej strony</a> pakiet odpowiedni dla swojego systemu operacyjnego. Sprawdź skojarzenie plików .ofcam. Połączenia SolidCraft i MCP są dostępne tylko w aplikacji na komputer.</p>
<h2 id="instalacao-fonte">Kod źródłowy</h2>
<p>Stosuj się do aktualnych wymagań podanych <a href="https://github.com/gitalexcampos/oficina-cam">w repozytorium</a>. W katalogu projektu użyj <code>npm ci</code> i <code>npm start</code>. Otwórz adres podany przez serwer lokalny.</p>
<h2 id="instalacao-portatil">Wersja przenośna</h2>
<p>Polecenie <code>npm run portable</code> tworzy <code>portable-output/Oficina-CAM.html</code>. Gotowy plik HTML nie wymaga Node.js. Dla instrukcji użyj <code>npm run manual</code> i trzymaj pliki w tym samym folderze.</p>
<h2 id="instalacao-organizacao">Organizacja plików</h2>
<p>Przechowuj osobno pliki źródłowe, plik .ofcam, kopie zapasowe ustawień i sprawdzone pliki wynikowe NC. Aktualizacja pliku przenośnego nie przenosi projektów automatycznie.</p>
`
 },
 {
  id:'glossario', title:`Terminy i jednostki`,
  summary:`Porównaj terminy CAM z wartościami przekazywanymi do maszyny.`,
  html:`
<h2 id="glossario-termos">Terminy</h2>
<table><thead><tr><th>Termin</th><th>Znaczenie</th></tr></thead><tbody>
<tr><td>Półfabrykat</td><td>Materiał wyjściowy do obróbki.</td></tr>
<tr><td>Naddatek</td><td>Materiał celowo pozostawiony dla następnej operacji.</td></tr>
<tr><td>Krok boczny</td><td>Odstęp między dwiema sąsiednimi ścieżkami.</td></tr>
<tr><td>Krok pionowy</td><td>Maksymalne zagłębienie między kolejnymi warstwami.</td></tr>
<tr><td>Wysokość nierówności</td><td>Mierzona od powierzchni wysokość cienkiego grzbietu pozostającego między sąsiednimi przejściami.</td></tr>
<tr><td>G54</td><td>Jeden z układów współrzędnych przedmiotu.</td></tr>
<tr><td>.ofcam</td><td>Projekt z możliwością edycji.</td></tr>
<tr><td>.ofpost</td><td><a href="#pos-processadores">Profil postprocesora</a>.</td></tr>
<tr><td>.cps</td><td>Obsługiwany skrypt postprocesora Fusion.</td></tr>
</tbody></table>
<h2 id="glossario-unidades">Jednostki</h2>
<p>W projektach metrycznych wymiary są w mm, posuw liniowy w mm/min, przyspieszenie w mm/s², a prędkość skrawania w m/min. Po wybraniu cali używane są odpowiednio in, in/min, in/s² i ft/min. Obroty i kąty się nie zmieniają. W trybie G93 F jest odwrotnością czasu. Nie zmieniaj kropki dziesiętnej w pliku NC na zapis lokalny.</p>
`
 },
];
