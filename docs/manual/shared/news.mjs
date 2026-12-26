// Keep only the current release here. Procedures live in the relevant task chapters.
export const newsChapters={
 tr:{
 id:"novidades",title:"Yenilikler",
 summary:"Oficina CAM 0.100.0 · G54 ve çevrimdışı kılavuzlar · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 ve çevrimdışı kılavuzlar</a></h2>
<p>Sıfır noktası seçicisinde vurgulanan dairesel kenara tıklayarak X ve Y sıfırını delik merkezine taşıyın. Değişmeyen Z değerini kontrol edin.</p>
<p>Masaüstü uygulaması İngilizce kılavuzu içerir. Başlangıçta, güncellemeden sonra ve dil değiştiğinde yerel kopyayı denetler, gerekirse seçilen dildeki kılavuzu indirir. Çevrimdışıyken uyumlu bir kopyayı veya İngilizceyi kullanır ve bağlantı geri geldiğinde yeniden dener.</p>
<p>Yetkili bir yapay zekâ istemcisi masaüstünde MCP v2 ile özel bir işlem taslağı hazırlayabilir. Takım yollarını CAM motoru hesaplar. Programı onaylamadan önce kurulumu ve simülasyonu denetleyin. Kurulabilir eklentilerin ayrı izinleri vardır.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">2B Pah Kırma</a></h2>
<p>Aynı Z yüksekliğindeki kenarları veya zincirleri seçin. Tek bir parçadaki bir kenarın kesme tarafını değiştirmek için oka tıklayın.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">A veya B döner ekseni</a></h2>
<p>X’e paralel A veya Y’ye paralel B eksenini seçin. İndeksli veya sürekli işlemeden önce çıkış harfini ve dönüş yönünü kontrol edin.</p>
<p>Türkçe arayüz ve kılavuzda Sabit Tepe Yüksekliği, Sabit Z Kontur, Parça yönü ve 3B görünüm adları güncellendi.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Projedeki tüm kurulumlar için tek bir birim seçin. Uzunluk alanına 1/4 in veya 6,35 mm yazın. G kodu çıkış birimini ayrıca seçin ve post işlemci ile tezgâhın bu birimi desteklediğini doğrulayın.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Sürekli rampa</a></h2>
<p>5 mm derinlik için tur başına 0,5 mm, en fazla 2° açı ve bir finiş turu ayarlayın. Rampa ilerlemesini takıma göre seçin. Telafi edilmiş çevre yeterliyse takım geri çekilmeden 10 turda iner ve 11. turu sabit Z seviyesinde tamamlar. Kısa profillerde açı sınırı daha fazla tur gerektirebilir. Derinlik eşit dağıtılır.</p>
<p><strong>Diğer özellikler</strong></p>
<h2 id="novidades-arquivos">Takım değişimlerinde ayrı programlar oluşturun</h2>
<p>Bir XYZ kurulumunda <a href="#gcode-por-ferramenta">takım başına bir dosya</a> seçiliyken <strong>T1 → T2 → T1</strong> sırası için 01, 02 ve 03 olarak numaralandırılmış üç ayrı program oluşturulur. Tarayıcı ve taşınabilir sürümde ZIP dosyasını çıkarın. Masaüstünde hedef klasörü seçin. Her dosyayı önizleyin ve numara sırasına uyun.</p>
<h2 id="novidades-turco">Türkçe arayüz ve kılavuz</h2>
<p>Başlangıç penceresinde veya üst çubukta <strong>Türkçe</strong> seçin. Tercihiniz kaydedilir. Bu kılavuzu <strong>Yardım → Kullanım kılavuzu</strong> ile açın. Türkçe arayüzde yerleşik post işlemcilerin <a href="#gcode-idioma">NC yorumları</a> İngilizce kalır.</p>
<h2 id="novidades-calculo">Tezgâhınız için .cps kullanın</h2>
<p>Güvenilir bir .cps dosyasını <a href="#pos-editor-cps">post işlemci kütüphanesine</a> aktarın. Düzenlenebilir profiller için .ofpost kullanın. İşin çıktısını almadan önce önizlemede bir doğruyu, bir yayı ve takım değişimini sınayın.</p>
<p>Estlcam, UCCNC, Mach3Mill ve GRBL için <a href="#pos-editor-cps-xyz">XYZ ayarlarını</a> inceleyin. Yalnızca desteklenen betik işlevleri çalışır. NC programını betik yazar. Oficina CAM çıktıyı değiştirmeden denetler.</p>
<p>Varsa <a href="#pos-editor-retracoes">güvenli yükseklik</a> seçeneğini kullanın. Kütük ve bağlama elemanları çevresinde takım tertibatı için yeterli boşluk olduğunu doğrulayın. <a href="#gcode-estlcam">Yerleşik Estlcam</a> için M6 biçimini ve isteğe bağlı çıkışları tezgâha göre ayarlayın.</p>
<h2 id="novidades-simulacao">Yaklaşmayı planlayın ve çıkışı inceleyin</h2>
<p><a href="#operacoes-ligacoes">Bağlantılar</a> sekmesinde giriş ve çıkışları belirleyin. Birbirinden uzak ceplerde 2B veya 3B kaba işleme sırasında her bölgeyi ayrı ayrı bitirin. Kesmeden önce aktarmaları simülasyonda kontrol edin.</p>
<p><a href="#furacao-escolher">Delik işlemleri</a> · <a href="#pos-operacoes">Yerleşik post işlemciler (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">3+1 için G54 Z0 ve A0 kontrolü</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Masaüstü sürümünü indirin · 0.100.0 ↗</a></p>`
},
 pl:{
 id:"novidades",title:"Nowości",
 summary:"Oficina CAM 0.100.0 · G54 i instrukcje offline · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 i instrukcje offline</a></h2>
<p>W trybie wyboru punktu zerowego kliknij podświetloną krawędź kołową, aby ustawić X i Y w środku otworu. Sprawdź Z, które zachowuje swoją wartość.</p>
<p>Wersja komputerowa zawiera angielską instrukcję. Przy uruchomieniu, po aktualizacji i po zmianie języka sprawdza kopię lokalną i w razie potrzeby pobiera właściwą wersję. Bez sieci korzysta ze zgodnej kopii lub z wersji angielskiej. Po odzyskaniu połączenia ponawia próbę.</p>
<p>Upoważniony klient AI może przygotować prywatny szkic operacji za pomocą MCP v2 na komputerze. Silnik CAM oblicza ścieżki narzędzia. Przed zatwierdzeniem programu sprawdź ustawienia i symulację. Instalowane wtyczki mają osobne uprawnienia.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">Fazowanie 2D</a></h2>
<p>Wybierz krawędzie lub łańcuchy na tej samej wysokości Z. Kliknij strzałkę, aby zmienić stronę skrawania jednej krawędzi w jednej części.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">Oś obrotowa A lub B</a></h2>
<p>Wybierz oś A równoległą do X lub oś B równoległą do Y. Przed obróbką indeksowaną lub ciągłą sprawdź literę wyjściową i kierunek obrotu.</p>
<p>W tureckim interfejsie i podręczniku zaktualizowano nazwy operacji wykańczających i orientacji części.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Wybierz jedną jednostkę dla wszystkich konfiguracji w projekcie. W polu długości wpisz 1/4 in lub 6,35 mm. Jednostkę wyjściową G-code wybierz osobno i sprawdź, czy postprocesor i maszyna ją obsługują.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Rampa ciągła</a></h2>
<p>Dla głębokości 5 mm ustaw 0,5 mm na obrót, kąt najwyżej 2° i jedno przejście wykańczające. Posuw na rampie dobierz do narzędzia. Jeśli skompensowany obwód jest wystarczający, narzędzie schodzi w 10 obiegach bez wycofywania i wykonuje 11. obieg na stałym poziomie Z. W krótkich profilach ograniczenie kąta może wymagać większej liczby obiegów. Głębokość jest rozkładana równomiernie.</p>
<p><strong>Inne funkcje</strong></p>
<h2 id="novidades-arquivos">Podziel program na pliki bez zmiany kolejności skrawania</h2>
<p>Gdy w konfiguracji XYZ wybrano <a href="#gcode-por-ferramenta">jeden plik na narzędzie</a>, dla sekwencji <strong>T1 → T2 → T1</strong> powstają trzy osobne programy ponumerowane 01, 02 i 03. W przeglądarce i w wersji przenośnej rozpakuj plik ZIP. W aplikacji na komputer wybierz folder docelowy. Obejrzyj podgląd każdego pliku i uruchamiaj pliki w kolejności numerów.</p>
<h2 id="novidades-turco">Turecki interfejs i podręcznik</h2>
<p>W oknie startowym lub na górnym pasku wybierz <strong>Türkçe</strong>. Wybór zostanie zapisany. Podręcznik turecki otwiera polecenie <strong>Yardım → Kullanım kılavuzu</strong> (Pomoc → Dokumentacja). Przy interfejsie tureckim <a href="#gcode-idioma">komentarze NC</a> wbudowanych postprocesorów pozostają po angielsku.</p>
<h2 id="novidades-calculo">Użyj pliku .cps dla swojej maszyny</h2>
<p>Zaimportuj zaufany plik .cps do <a href="#pos-editor-cps">biblioteki postprocesorów</a>. Dla profili edytowalnych używaj formatu .ofpost. Przed wygenerowaniem programu sprawdź w podglądzie odcinek prosty, łuk i wymianę narzędzia.</p>
<p>Przejrzyj <a href="#pos-editor-cps-xyz">ustawienia XYZ</a> dla Estlcam, UCCNC, Mach3Mill i GRBL. Działają tylko obsługiwane funkcje skryptu. Program NC zapisuje skrypt. Oficina CAM sprawdza wynik, nie zmieniając go.</p>
<p>Jeśli jest dostępna, użyj opcji <a href="#pos-editor-retracoes">wysokości bezpiecznej</a>. Sprawdź, czy wokół półfabrykatu i mocowań jest wystarczający prześwit dla narzędzia z oprawką. We <a href="#gcode-estlcam">wbudowanym postprocesorze Estlcam</a> dopasuj format M6 i wyjścia opcjonalne do maszyny.</p>
<h2 id="novidades-simulacao">Zaplanuj wejście i sprawdź wyjście</h2>
<p>Na karcie <a href="#operacoes-ligacoes">Połączenia</a> ustaw wejścia i wyjścia. Przy odległych od siebie kieszeniach w obróbce zgrubnej 2D lub 3D kończ każdy obszar osobno. Przed skrawaniem sprawdź przejazdy w symulacji.</p>
<p><a href="#furacao-escolher">Operacje na otworach</a> · <a href="#pos-operacoes">Wbudowane postprocesory (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Kontrola G54 Z0 i A0 dla 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Pobierz wersję na komputer · 0.100.0 ↗</a></p>`
},
 en:{
 id:"novidades",title:"What’s new",
 summary:"Oficina CAM 0.100.0 · G54 and offline manuals · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 and offline manuals</a></h2>
<p>In the origin picker, click the highlighted circular rim to set X and Y to the hole center. Check Z, which keeps its previous value.</p>
<p>The desktop app includes the English manual. At startup, after updates and on language changes it checks the local copy and downloads the matching edition when needed. Offline, it uses a compatible copy or English and retries when the connection returns.</p>
<p>An authorized AI client can use MCP v2 on desktop to prepare a private operation draft. The CAM engine calculates the toolpaths. Check the setup and simulation before releasing a program. Installable plugins have separate permissions.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">2D Chamfer</a></h2>
<p>Select edges or connected chains at the same Z height. Click an arrow to flip the cutting side for one edge on one part.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">Rotary A or B</a></h2>
<p>Choose A parallel to X or B parallel to Y. Check the output letter and rotation direction before indexed or continuous machining.</p>
<p>The Turkish interface and manual now use revised terms for finishing operations and part orientation.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Choose one unit for all setups in the project. Enter 1/4 in or 6.35 mm in a length field. Choose the NC output unit separately and check that the post and machine support it.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Continuous ramp</a></h2>
<p>For a 5 mm drop, set 0.5 mm per turn, a maximum angle of 2° and one finishing lap. Set the ramp feed for the tool. If the compensated perimeter allows it, the tool descends over 10 turns without retracting between them and completes lap 11 at constant Z. A short contour can require extra turns to respect the angle limit. The drop is distributed evenly.</p>
<p><strong>Other features</strong></p>
<h2 id="novidades-arquivos">Split files without changing the order of cuts</h2>
<p>In one XYZ setup, use <a href="#gcode-por-ferramenta">one file per tool</a>. The sequence <strong>T1 → T2 → T1</strong> produces three numbered programs. Extract the ZIP in the web or portable edition. In the desktop app, choose a folder. Preview each file and run them in numerical order.</p>
<h2 id="novidades-turco">Turkish interface and manual</h2>
<p>Select <strong>Türkçe</strong> at startup or in the top bar. The app saves your preference. Open <strong>Yardım → Kullanım kılavuzu</strong> (Help → Documentation) for the Turkish manual. With Turkish selected, the built-in posts keep <a href="#gcode-idioma">NC comments</a> in English.</p>
<h2 id="novidades-calculo">Use a .cps post with your machine</h2>
<p>Import a trusted .cps file in the <a href="#pos-editor-cps">post library</a>. Keep using .ofpost for editable profiles. Test a line, an arc and a tool change in the preview before exporting a job.</p>
<p>Check the <a href="#pos-editor-cps-xyz">XYZ settings</a> for Estlcam, UCCNC, Mach3Mill and GRBL. Only supported script functions can run. The script writes the NC program. Oficina CAM checks the output without rewriting it.</p>
<p>Choose <a href="#pos-editor-retracoes">Clearance Height</a> when available. Check the tool assembly against the stock and fixtures. In the <a href="#gcode-estlcam">native Estlcam post</a>, set the M6 format and optional outputs to match the machine.</p>
<h2 id="novidades-simulacao">Plan the approach and inspect the exit</h2>
<p>Use <a href="#operacoes-ligacoes">Linking</a> to place lead-ins and lead-outs. For distant pockets, finish one region at a time in 2D or 3D Roughing. Check the transfers in the simulation before cutting.</p>
<p><a href="#furacao-escolher">Hole operations</a> · <a href="#pos-operacoes">Native posts (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Check G54 Z0 and A0 for 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Desktop downloads · 0.100.0 ↗</a></p>
`
},
 pt:{
 id:"novidades",title:"Novidades",
 summary:"Oficina CAM 0.100.0 · G54 e manuais offline · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 e manuais offline</a></h2>
<p>No seletor da origem, clique na borda circular destacada para usar o centro do furo em X e Y. Confira o Z, que permanece como estava.</p>
<p>O desktop inclui o manual em inglês. Ao iniciar, atualizar ou trocar de idioma, o aplicativo verifica a cópia local e baixa a edição correspondente quando necessário. Sem conexão, usa uma cópia compatível ou o inglês e tenta novamente quando a rede volta.</p>
<p>Um cliente de IA autorizado via MCP v2 no desktop pode preparar um rascunho privado de operações. O motor CAM calcula os percursos. Confira a preparação e a simulação antes de liberar o programa. Os plugins instaláveis têm permissões próprias.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">Chanfro 2D</a></h2>
<p>Selecione arestas ou cadeias na mesma altura Z. Clique na seta para inverter o lado de corte de uma aresta em uma peça.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">Eixo rotativo A ou B</a></h2>
<p>Escolha A paralelo a X ou B paralelo a Y. Confira a letra de saída e o sentido de giro antes da usinagem indexada ou contínua.</p>
<p>A interface e o manual em turco receberam termos revisados para acabamento e orientação da peça.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Escolha uma unidade para todas as configurações do projeto. Digite 1/4 in ou 6,35 mm em um campo de comprimento. Na exportação, confira a unidade do G-code separadamente e verifique se o pós e a máquina a aceitam.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Rampa contínua</a></h2>
<p>Para descer 5 mm, defina 0,5 mm por volta, ângulo máximo de 2° e uma volta de acabamento. Ajuste o avanço da rampa à ferramenta. Se o perímetro compensado permitir, a fresa desce em 10 voltas sem retrair entre elas e completa a 11ª em Z constante. Em perfis curtos, o limite de ângulo pode exigir mais voltas. A descida é distribuída igualmente.</p>
<p><strong>Outros recursos</strong></p>
<h2 id="novidades-arquivos">Separe os arquivos sem alterar a ordem dos cortes</h2>
<p>Em uma configuração XYZ, escolha <a href="#gcode-por-ferramenta">um arquivo por ferramenta</a>. A sequência <strong>T1 → T2 → T1</strong> gera três programas numerados. Na web e na versão portátil, extraia os arquivos do ZIP. No desktop, escolha uma pasta. Confira cada prévia e execute na ordem numérica.</p>
<h2 id="novidades-turco">Interface e manual em turco</h2>
<p>Selecione <strong>Türkçe</strong> na janela inicial ou na barra superior. O aplicativo salva a preferência. No menu <strong>Yardım → Kullanım kılavuzu</strong> (Ajuda → Documentação), abra o manual em turco. Nessa interface, os <a href="#gcode-idioma">comentários NC</a> dos pós nativos ficam em inglês.</p>
<h2 id="novidades-calculo">Use um pós .cps na sua máquina</h2>
<p>Importe um arquivo .cps de procedência conhecida na <a href="#pos-editor-cps">biblioteca de pós</a>. Continue usando .ofpost para perfis editáveis. Teste uma reta, um arco e uma troca de ferramenta na prévia antes de exportar o trabalho.</p>
<p>Confira as <a href="#pos-editor-cps-xyz">opções XYZ</a> para Estlcam, UCCNC, Mach3Mill e GRBL. Só as funções compatíveis do script são executadas. O script escreve o programa NC e o Oficina CAM confere o resultado sem reescrevê-lo.</p>
<p>Escolha <a href="#pos-editor-retracoes">Altura de segurança</a> quando disponível. Confira a folga da ferramenta e da montagem em relação ao bloco e aos fixadores. No <a href="#gcode-estlcam">pós nativo do Estlcam</a>, ajuste o formato do M6 e as saídas opcionais conforme a máquina.</p>
<h2 id="novidades-simulacao">Planeje a entrada e confira a saída</h2>
<p>Use a aba <a href="#operacoes-ligacoes">Ligações</a> para posicionar entradas e saídas. Para cavidades distantes, termine uma região de cada vez no Desbaste 2D ou 3D. Confira os deslocamentos na simulação antes de usinar.</p>
<p><a href="#furacao-escolher">Operações de furos</a> · <a href="#pos-operacoes">Pós nativos (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Confira G54 Z0 e A0 em 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Downloads para desktop · 0.100.0 ↗</a></p>
`
},
 es:{
 id:"novidades",title:"Novedades",
 summary:"Oficina CAM 0.100.0 · G54 y manuales sin conexión · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 y manuales sin conexión</a></h2>
<p>En el selector de origen, pulse el borde circular resaltado para situar X e Y en el centro del agujero. Revise Z, que conserva su valor.</p>
<p>La aplicación de escritorio incluye el manual en inglés. Al iniciar, actualizar o cambiar de idioma comprueba la copia local y descarga la edición necesaria. Sin conexión usa una copia compatible o el inglés y vuelve a intentarlo al recuperar la red.</p>
<p>Un cliente de IA autorizado puede preparar un borrador privado de operaciones mediante MCP v2 en el escritorio. El motor CAM calcula las trayectorias. Compruebe la preparación y la simulación antes de autorizar el programa. Los complementos instalables tienen permisos propios.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">Chaflán 2D</a></h2>
<p>Seleccione aristas o cadenas a la misma altura Z. Pulse una flecha para invertir el lado de corte de una arista en una pieza.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">Eje rotativo A o B</a></h2>
<p>Elija A paralelo a X o B paralelo a Y. Compruebe la letra de salida y el sentido de giro antes del mecanizado indexado o continuo.</p>
<p>Se revisó la terminología del acabado y de la orientación de la pieza en la interfaz y el manual en turco.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Elige una unidad para todas las configuraciones del proyecto. Escribe 1/4 in o 6,35 mm en un campo de longitud. Elige por separado la unidad del código G y comprueba que el postprocesador y la máquina la admitan.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Rampa continua</a></h2>
<p>Para bajar 5 mm, define 0,5 mm por vuelta, un ángulo máximo de 2° y una vuelta de acabado. Ajusta el avance de rampa a la fresa. Si el perímetro compensado lo permite, la herramienta baja en 10 vueltas sin retraerse entre ellas y completa la undécima a Z constante. En contornos cortos el ángulo puede exigir más vueltas. El descenso se reparte por igual.</p>
<p><strong>Otras funciones</strong></p>
<h2 id="novidades-arquivos">Separa los archivos sin cambiar el orden de los cortes</h2>
<p>En una configuración XYZ, elige <a href="#gcode-por-ferramenta">un archivo por herramienta</a>. La secuencia <strong>T1 → T2 → T1</strong> genera tres programas numerados. En la web y la edición portátil, extrae los archivos del ZIP. En la aplicación de escritorio, elige una carpeta. Revisa cada vista previa y sigue el orden numérico.</p>
<h2 id="novidades-turco">Interfaz y manual en turco</h2>
<p>Selecciona <strong>Türkçe</strong> al iniciar o en la barra superior. La aplicación guarda la preferencia. Abre <strong>Yardım → Kullanım kılavuzu</strong> (Ayuda → Documentación) para consultar el manual en turco. Con esta interfaz, los <a href="#gcode-idioma">comentarios NC</a> de los posprocesadores nativos se mantienen en inglés.</p>
<h2 id="novidades-calculo">Usa un posprocesador .cps en tu máquina</h2>
<p>Importa un archivo .cps de confianza en la <a href="#pos-editor-cps">biblioteca de posprocesadores</a>. Conserva .ofpost para los perfiles editables. Prueba una recta, un arco y un cambio de herramienta en la vista previa antes de exportar.</p>
<p>Revisa los <a href="#pos-editor-cps-xyz">ajustes XYZ</a> de Estlcam, UCCNC, Mach3Mill y GRBL. Solo se ejecutan las funciones compatibles. El script escribe el programa NC y Oficina CAM lo comprueba sin modificarlo.</p>
<p>Elige la <a href="#pos-editor-retracoes">altura de seguridad</a> cuando esté disponible. Comprueba que el conjunto de la herramienta quede libre del material y las sujeciones. En el <a href="#gcode-estlcam">posprocesador nativo de Estlcam</a>, configura el formato de M6 y las salidas opcionales según la máquina.</p>
<h2 id="novidades-simulacao">Planifica la entrada y comprueba la salida</h2>
<p>Usa <a href="#operacoes-ligacoes">Enlaces</a> para ubicar entradas y salidas. En el desbaste 2D o 3D puedes terminar una cavidad antes de pasar a la siguiente. Comprueba los desplazamientos en la simulación.</p>
<p><a href="#furacao-escolher">Operaciones de agujeros</a> · <a href="#pos-operacoes">Posprocesadores nativos (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Comprueba G54 Z0 y A0 en 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Descargas de escritorio · 0.100.0 ↗</a></p>
`
},
 fr:{
 id:"novidades",title:"Nouveautés",
 summary:"Oficina CAM 0.100.0 · G54 et manuels hors ligne · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 et manuels hors ligne</a></h2>
<p>Dans le sélecteur d’origine, cliquez sur le bord circulaire en surbrillance pour placer X et Y au centre du trou. Vérifiez Z, qui conserve sa valeur.</p>
<p>L’application de bureau inclut le manuel anglais. Au démarrage, après une mise à jour et lors d’un changement de langue, elle vérifie la copie locale et télécharge si besoin l’édition correspondante. Hors ligne, elle utilise une copie compatible ou la version anglaise et réessaie au retour de la connexion.</p>
<p>Un client d’IA autorisé peut préparer un brouillon privé des opérations via MCP v2 sur ordinateur. Le moteur FAO calcule les trajectoires. Vérifiez le montage et la simulation avant de valider le programme. Les extensions installables ont des autorisations distinctes.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">Chanfrein 2D</a></h2>
<p>Sélectionnez des arêtes ou des chaînes à la même hauteur Z. Cliquez sur la flèche pour inverser le côté de coupe d’une arête sur une seule pièce.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">Axe rotatif A ou B</a></h2>
<p>Choisissez A parallèle à X ou B parallèle à Y. Vérifiez la lettre de sortie et le sens de rotation avant l’usinage indexé ou continu.</p>
<p>Les termes de finition et d’orientation de la pièce ont été révisés dans l’interface et le manuel en turc.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Choisissez une unité pour toutes les configurations du projet. Saisissez 1/4 in ou 6,35 mm dans un champ de longueur. Choisissez séparément l’unité du code G et vérifiez sa compatibilité avec le post-processeur et la machine.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Rampe continue</a></h2>
<p>Pour descendre de 5 mm, réglez 0,5 mm par tour, un angle maximal de 2° et un tour de finition. Adaptez l’avance en rampe à la fraise. Si le périmètre compensé le permet, la fraise descend en 10 tours sans retrait intermédiaire puis effectue le onzième à Z constant. Un profil court peut imposer davantage de tours pour respecter l’angle. La descente est répartie uniformément.</p>
<p><strong>Autres fonctions</strong></p>
<h2 id="novidades-arquivos">Répartir les fichiers sans changer l’ordre des coupes</h2>
<p>Dans un seul montage XYZ, choisissez <a href="#gcode-por-ferramenta">un fichier par outil</a>. La séquence <strong>T1 → T2 → T1</strong> produit trois programmes numérotés. Dans le navigateur ou la version portable, décompressez le ZIP. Dans l’application de bureau, choisissez un dossier. Consultez chaque aperçu et exécutez les fichiers dans l’ordre numérique.</p>
<h2 id="novidades-turco">Interface et manuel en turc</h2>
<p>Choisissez <strong>Türkçe</strong> au démarrage ou dans la barre supérieure. L’application mémorise ce choix. Ouvrez <strong>Yardım → Kullanım kılavuzu</strong> (Aide → Documentation) pour lire le manuel en turc. Avec cette interface, les <a href="#gcode-idioma">commentaires CN</a> des postprocesseurs intégrés restent en anglais.</p>
<h2 id="novidades-calculo">Utiliser un postprocesseur .cps sur votre machine</h2>
<p>Importez un fichier .cps de confiance dans la <a href="#pos-editor-cps">bibliothèque de postprocesseurs</a>. Gardez le format .ofpost pour les profils modifiables. Testez une droite, un arc et un changement d’outil dans l’aperçu avant l’exportation.</p>
<p>Vérifiez les <a href="#pos-editor-cps-xyz">réglages XYZ</a> pour Estlcam, UCCNC, Mach3Mill et GRBL. Seules les fonctions prises en charge peuvent s’exécuter. Le script écrit le programme CN et Oficina CAM vérifie le résultat sans le modifier.</p>
<p>Choisissez la <a href="#pos-editor-retracoes">hauteur de sécurité</a> si elle est disponible. Vérifiez le dégagement de l’outil et du porte-outil par rapport au brut et aux brides. Dans le <a href="#gcode-estlcam">postprocesseur natif Estlcam</a>, réglez le format M6 et les sorties selon la machine.</p>
<h2 id="novidades-simulacao">Préparer l’entrée et vérifier la sortie</h2>
<p>Placez les entrées et sorties dans <a href="#operacoes-ligacoes">Liaisons</a>. En ébauche 2D ou 3D, terminez une poche avant de passer à la suivante si elles sont éloignées. Vérifiez les déplacements dans la simulation.</p>
<p><a href="#furacao-escolher">Usinage des trous</a> · <a href="#pos-operacoes">Postprocesseurs natifs (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Vérifier G54 Z0 et A0 en 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Téléchargements pour ordinateur · 0.100.0 ↗</a></p>
`
},
 de:{
 id:"novidades",title:"Neuigkeiten",
 summary:"Oficina CAM 0.100.0 · G54 und Offline-Handbücher · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 und Offline-Handbücher</a></h2>
<p>Klicken Sie bei der Nullpunktauswahl auf den hervorgehobenen Kreisrand, um X und Y auf die Bohrungsmitte zu setzen. Prüfen Sie Z. Der bisherige Wert bleibt erhalten.</p>
<p>Die Desktop-App enthält das englische Handbuch. Beim Start, nach Updates und beim Sprachwechsel prüft sie die lokale Kopie und lädt bei Bedarf die passende Ausgabe herunter. Offline verwendet sie eine kompatible Kopie oder die englische Ausgabe. Sobald wieder eine Verbindung besteht, versucht sie es erneut.</p>
<p>Ein autorisierter KI-Client kann auf dem Desktop über MCP v2 einen privaten Arbeitsentwurf erstellen. Die CAM-Engine berechnet die Werkzeugwege. Prüfen Sie Einrichtung und Simulation vor der Programmfreigabe. Installierbare Plugins haben eigene Berechtigungen.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">2D-Fase</a></h2>
<p>Wählen Sie Kanten oder Ketten auf gleicher Z-Höhe. Klicken Sie auf den Pfeil, um die Schnittseite einer einzelnen Kante am Werkstück zu wechseln.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">Drehachse A oder B</a></h2>
<p>Wählen Sie A parallel zu X oder B parallel zu Y. Prüfen Sie vor der indexierten oder kontinuierlichen Bearbeitung den Achsbuchstaben und die Drehrichtung.</p>
<p>Die türkische Oberfläche und das Handbuch verwenden überarbeitete Begriffe für Schlichten und Werkstückausrichtung.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Eine Einheit gilt für alle Aufspannungen im Projekt. Geben Sie 1/4 in oder 6,35 mm in ein Längenfeld ein. Wählen Sie die Ausgabeeinheit des NC-Programms separat und prüfen Sie, ob Postprozessor und Maschine sie unterstützen.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Kontinuierliche Rampe</a></h2>
<p>Stellen Sie für 5 mm Tiefe maximal 0,5 mm pro Umlauf, 2° und einen Schlichtumlauf ein. Passen Sie den Rampenvorschub an. Bei ausreichender korrigierter Bahnlänge senkt sich der Fräser in 10 Umläufen ohne Rückzug ab und fährt den elften bei konstantem Z. Kurze Konturen können wegen der Winkelgrenze mehr Umläufe erfordern. Die Tiefe wird gleichmäßig aufgeteilt.</p>
<p><strong>Weitere Funktionen</strong></p>
<h2 id="novidades-arquivos">Dateien aufteilen und die Bearbeitungsreihenfolge beibehalten</h2>
<p>Verwenden Sie für eine XYZ-Aufspannung <a href="#gcode-por-ferramenta">eine Datei pro Werkzeug</a>. Aus <strong>T1 → T2 → T1</strong> entstehen drei nummerierte Programme. Entpacken Sie im Browser und in der portablen Ausgabe das ZIP-Archiv. Wählen Sie in der Desktop-App einen Ordner. Prüfen Sie jede Vorschau und führen Sie die Dateien in der nummerierten Reihenfolge aus.</p>
<h2 id="novidades-turco">Türkische Oberfläche und türkisches Handbuch</h2>
<p>Wählen Sie beim Start oder in der oberen Leiste <strong>Türkçe</strong>. Die App speichert Ihre Wahl. Unter <strong>Yardım → Kullanım kılavuzu</strong> (Hilfe → Dokumentation) öffnen Sie das türkische Handbuch. Die integrierten Postprozessoren geben die <a href="#gcode-idioma">NC-Kommentare</a> bei türkischer Oberfläche auf Englisch aus.</p>
<h2 id="novidades-calculo">Einen .cps-Postprozessor für Ihre Maschine verwenden</h2>
<p>Importieren Sie eine vertrauenswürdige .cps-Datei in die <a href="#pos-editor-cps">Postprozessorbibliothek</a>. Bearbeitbare Profile bleiben im Format .ofpost. Prüfen Sie vor dem Export eine Gerade, einen Bogen und einen Werkzeugwechsel in der Vorschau.</p>
<p>Prüfen Sie die <a href="#pos-editor-cps-xyz">XYZ-Einstellungen</a> für Estlcam, UCCNC, Mach3Mill und GRBL. Nur unterstützte Funktionen können ausgeführt werden. Das Skript schreibt das NC-Programm. Oficina CAM prüft die Ausgabe, ohne sie zu verändern.</p>
<p>Wählen Sie die <a href="#pos-editor-retracoes">Sicherheitshöhe</a>, sofern verfügbar. Prüfen Sie den Abstand von Werkzeug und Halter zum Rohteil und den Spannmitteln. Passen Sie im <a href="#gcode-estlcam">nativen Estlcam-Postprozessor</a> das M6-Format und die optionalen Ausgänge an Ihre Maschine an.</p>
<h2 id="novidades-simulacao">Anfahrt planen und Abfahrt prüfen</h2>
<p>Legen Sie unter <a href="#operacoes-ligacoes">Verbindungen</a> die Ein- und Austritte fest. Bei weit auseinanderliegenden Taschen können Sie beim 2D- und 3D-Schruppen jede Tasche einzeln fertigstellen. Prüfen Sie die Verfahrwege in der Simulation.</p>
<p><a href="#furacao-escolher">Bohrungsbearbeitung</a> · <a href="#pos-operacoes">Native Postprozessoren (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">G54 Z0 und A0 bei 3+1 prüfen</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Desktop-Downloads · 0.100.0 ↗</a></p>
`
},
 it:{
 id:"novidades",title:"Novità",
 summary:"Oficina CAM 0.100.0 · G54 e manuali offline · MCP v2",
 html:`<h2 id="novidades-origem"><a href="#bloco-origem-clique">G54 e manuali offline</a></h2>
<p>Nel selettore dell’origine, fai clic sul bordo circolare evidenziato per impostare X e Y al centro del foro. Controlla Z, che conserva il valore precedente.</p>
<p>L’app desktop include il manuale inglese. All’avvio, dopo un aggiornamento e al cambio di lingua controlla la copia locale e scarica la versione necessaria. Senza rete usa una copia compatibile o quella inglese e riprova al ripristino della connessione.</p>
<p>Un client di IA autorizzato può preparare una bozza privata di operazioni tramite MCP v2 sul desktop. Il motore CAM calcola i percorsi. Controlla il piazzamento e la simulazione prima di approvare il programma. I plugin installabili hanno permessi indipendenti.</p>
<p><strong>0.99.0</strong></p>
<h2 id="novidades-chanfro"><a href="#contorno-externo-chanfro-lados">Smusso 2D</a></h2>
<p>Selezionare bordi o catene alla stessa quota Z. Fare clic sulla freccia per invertire il lato di taglio di un bordo su un singolo pezzo.</p>
<h2 id="novidades-rotativo"><a href="#quatro-orientacao">Asse rotativo A o B</a></h2>
<p>Scegliere A parallelo a X o B parallelo a Y. Verificare la lettera in uscita e il senso di rotazione prima della lavorazione indicizzata o continua.</p>
<p>Sono stati aggiornati i termini relativi alla finitura e all’orientamento del pezzo nell’interfaccia e nel manuale in turco.</p>
<p><strong>0.98.0</strong></p>
<h2 id="novidades-unidades"><a href="#unidades">mm / in</a></h2>
<p>Scegli una sola unità per tutte le configurazioni del progetto. Inserisci 1/4 in o 6,35 mm in un campo di lunghezza. Scegli separatamente l’unità del codice G e verificane la compatibilità con il post-processore e la macchina.</p>
<h2 id="novidades-rampa"><a href="#contorno-externo-rampa">Rampa continua</a></h2>
<p>Per scendere di 5 mm imposta 0,5 mm per giro, angolo massimo di 2° e un giro di finitura. Adatta l’avanzamento in rampa alla fresa. Se il perimetro compensato lo consente, la fresa scende in 10 giri senza retrazioni intermedie e completa l’undicesimo a Z costante. Sui profili corti il limite angolare può richiedere più giri. La discesa è distribuita uniformemente.</p>
<p><strong>Altre funzioni</strong></p>
<h2 id="novidades-arquivos">Dividi i file mantenendo l’ordine dei tagli</h2>
<p>In un singolo piazzamento XYZ usa <a href="#gcode-por-ferramenta">un file per utensile</a>. La sequenza <strong>T1 → T2 → T1</strong> genera tre programmi numerati. Nel browser e nella versione portatile estrai i file dallo ZIP. Nell’app desktop scegli una cartella. Controlla ogni anteprima ed esegui i file in ordine numerico.</p>
<h2 id="novidades-turco">Interfaccia e manuale in turco</h2>
<p>Scegli <strong>Türkçe</strong> all’avvio o nella barra superiore. L’app salva la preferenza. Apri <strong>Yardım → Kullanım kılavuzu</strong> (Aiuto → Documentazione) per consultare il manuale in turco. I <a href="#gcode-idioma">commenti NC</a> dei post-processori integrati restano in inglese con l’interfaccia turca.</p>
<h2 id="novidades-calculo">Usare un postprocessor .cps sulla propria macchina</h2>
<p>Importa un file .cps attendibile nella <a href="#pos-editor-cps">libreria dei postprocessor</a>. Mantieni il formato .ofpost per i profili modificabili. Prima di esportare, verifica una retta, un arco e un cambio utensile nell’anteprima.</p>
<p>Controlla le <a href="#pos-editor-cps-xyz">opzioni XYZ</a> per Estlcam, UCCNC, Mach3Mill e GRBL. Sono eseguibili solo le funzioni supportate. Lo script scrive il programma NC e Oficina CAM verifica il risultato senza modificarlo.</p>
<p>Scegli l’<a href="#pos-editor-retracoes">altezza di sicurezza</a> quando disponibile. Controlla la distanza di utensile e portautensile da grezzo e staffe. Nel <a href="#gcode-estlcam">postprocessor nativo Estlcam</a>, imposta il formato M6 e le uscite opzionali in base alla macchina.</p>
<h2 id="novidades-simulacao">Pianificare l’ingresso e controllare l’uscita</h2>
<p>Usa <a href="#operacoes-ligacoes">Collegamenti</a> per posizionare ingressi e uscite. Nella sgrossatura 2D o 3D puoi finire una tasca prima di passare alla successiva se sono distanti. Verifica gli spostamenti nella simulazione.</p>
<p><a href="#furacao-escolher">Lavorazione dei fori</a> · <a href="#pos-operacoes">Postprocessor nativi (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Controlla G54 Z0 e A0 in 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0" target="_blank" rel="noopener noreferrer">Download per desktop · 0.100.0 ↗</a></p>
`
}
};
