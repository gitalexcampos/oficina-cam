import {unitVariableNote} from './units.mjs';
import {customEditorText} from '../../../src/postprocessors/custom-editor-i18n.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {postCpsLinks,postCpsSections} from './post-cps.mjs';

// Keep the names of tabs, controls and sample paths in sync with the editor.
const tabs=['general','moves','axes','tools','power','coordinates','format','sequences','preview'];
const tokens=[
 '{x} {y} {z}', '{a} {feed}', '{i} {j} {k} {radius}', '{tool} {toolName} {diameter}', '{nextTool} {nextToolName}',
 '{lengthOffset} {cuttingEdge}', '{rpm} {dwell}', '{workOffset} {safeZ}', '{programName} {programNumber} {operationName}'
];
export function postEditorChapter(lang){
 const t=customEditorText(lang),d=copy[lang];
 const label=k=>k==='post'?translateText('Pós-processar',lang):k==='controller'?translateText('Controlador',lang):t(k);
 const rich=s=>s.replace(/%([a-zA-Z]+)/g,(_,k)=>'<strong>'+label(k)+'</strong>');
 const steps=items=>'<ol>'+items.map(s=>'<li>'+rich(s)+'</li>').join('')+'</ol>';
 const section=(id,n)=>'<h2 id="pos-editor-'+id+'">'+d.head[n]+'</h2>';
 const table=(heads,names,rows)=>{
  if(rows.length!==names.length)throw Error('Manual post editor rows · '+lang);
  return '<table><thead><tr>'+heads.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map((s,i)=>'<tr><th scope="row">'+names[i]+'</th><td>'+rich(s)+'</td></tr>').join('')+'</tbody></table>';
 };
 return {
  id:'pos-processadores',title:t('title'),summary:d.summary,
  html:`<p>${rich(d.intro)}</p>
   <p><a href="#pos-fanuc">${d.tutorial}</a> · <a href="#pos-codigos">${d.links[0]}</a> · <a href="#pos-operacoes">${d.links[1]}</a> · <a href="#gcode">${d.links[2]}</a></p>
   ${postCpsLinks(lang)}
   ${section('inicio',0)}${steps(d.start)}
   <p class="note">${rich(d.native)}</p>
   ${section('abas',1)}${table(d.tabHead,tabs.map(t),d.tabs)}
   <p>${rich(d.bounds)}</p>
   ${section('modelos',2)}<p>${rich(d.syntax)}</p>
   <pre><code>G1 X{x} Y{y} Z{z} F{feed}
G1 X5.000 Y4.000 Z-1.000 F600.000</code></pre>
   <p>${rich(d.words)}</p>
   <p>${rich(d.guard)}</p>
   <p>${unitVariableNote(lang)} <a href="#unidades-pos">.ofpost · {unit} →</a></p>
   ${table(d.varHead,tokens.map(s=>s.split(' ').map(v=>'<code>'+v+'</code>').join(' ')),d.vars)}
   ${section('teste',3)}${steps(d.test)}
   <p>${rich(d.preview)}</p>
   <p class="warning">${rich(d.warning)}</p>
   ${section('arquivos',4)}
   <p>${rich(d.revision)}</p><p>${rich(d.project)}</p>
   <p>${rich(d.files)}</p><p class="note">${rich(d.backup)}</p>
   <p>${d.examples}</p>
   <ul><li><a download="fanuc-0i-mf-plus.ofpost" href="{{example:fanuc}}">FANUC 0i-MF Plus · XYZ (.ofpost)</a> — ${d.fanuc}</li>
   <li><a download="sinumerik-828d.ofpost" href="{{example:siemens}}">Siemens SINUMERIK 828D · XYZ (.ofpost)</a> — ${d.siemens}</li></ul>
   <p>${rich(d.check)}</p>
   ${postCpsSections(lang)}
   ${section('erros',5)}${table(d.faultHead,d.faults,d.fixes)}`
 };
}

const copy={
 tr:{
  tutorial:'Adım adım FANUC',
  summary:'Özel bir post işlemci oluşturun, önizlemede komutları karşılaştırın ve her projede kullanılan sürümü saklayın.',
  intro:'%post → %title yolunu izleyin. CAM takım yolunu hesaplar. Post işlemci, hareketlerden, takım değişimlerinden ve tezgâh durumlarından kontrol ünitesinin biçiminde bir program üretir. Simülasyon hesaplanan yolu gösterir. Çıktı dosyasını ayrıca kontrol edin.',
  links:['Yerleşik komutlar','Kontrol ünitesine göre işlemler','Programı dışa aktar'],
  head:['Çalışma kopyası oluşturun','Sekmelerdeki ayarlar','Komut şablonu yazın','Karşılaştırın ve projede kullanın','Sürümler, yedekleme ve örnekler','Çıktı engellenirse'],
  start:[
   'Tezgâh kılavuzundan modeli, yüklü seçenekleri, bekleme birimini, sıfırları ve değişim yordamını doğrulayın.',
   '%library listesinden FANUC 0i-MF Plus veya SINUMERIK 828D seçip %duplicate komutunu kullanın. Genel XYZ şablonuyla başlamak için %new kullanın.',
   '%general sekmesinde tezgâhı belirten bir ad ve sürüm girin. Yalnızca doğruladığınız özellikleri açın. Uzantıyı değiştirmek komutları değiştirmez.'
  ],
  native:'%builtIn listesi düzenlenebilir bir XYZ şablonu üretir. Yerleşik post işlemcinin özel çevrimleri ve korumaları farklı olabilir. Özgün kayıt korunur. Yeni projeler Mach3 ile başlar.',
  tabHead:['Sekme','Kararlar ve kontroller'],
  tabs:[
   'Üretici, model, açıklama, sürüm, uzantı ve özellikleri belirtin.',
   'Hızlı ve doğrusal hareketleri, rampaları, geri çekilmeyi, beklemeyi, eşzamanlamayı ve tam duruşu ayarlayın. XY, XZ, YZ düzlemlerini, en büyük açıyı, tam daireleri ve helisleri doğrulayın. Uygunsa uyumsuz yayları doğrulanmış doğru parçalarına dönüştürün.',
   'Eksen harflerini ve hassasiyeti seçin. X çevresinde dönen dördüncü eksen uyumlu tezgâh, G54, tek takım ve tam duruş gerektirir. İndeksleme güvenli Z seviyesinde yapılır. Eş zamanlı kesim G93 kullanır ve G94 moduna döner.',
   'Dosya başına tek takım, elle değişim veya otomatik değişim seçin. Ön seçimi, telafileri ve iptali kontrol edin. Adla seçim için her T numarasını gerçek adıyla ayrı satıra yazın. Örnek <code>1=END_MILL_4</code>.',
   'Yönü, devri, duruşu ve başlatma beklemesini ayarlayın. Saniye veya milisaniye birimini doğrulayın. Yalnızca seçilen soğutma modu komut üretir.',
   'XYZ için çıktı biriminde mutlak konumlar kullanılır. G54–G59.3 aralığında mevcut sıfırları seçin. Kurulum ve düzlem geçişlerini kontrol edin. Yay merkezleri ayrı ayarlanır.',
   'Program numarası veya adı, satır numaraları, ayraçlar, yorumlar, satır sınırı ve hassasiyeti ayarlayın. XYZ için 3–6 ondalık basamak seçilebilir. Basamak eklemek geometriyi iyileştirmez.',
   'Program ve işlem başlangıç ve bitişini, takım değişimini ve indekslemeyi sıralayın. Diğer sekmelerde yinelenen alanlar aynı komutu düzenler. Etkinse ilk takımda veya takım değiştiğinde değişim yapılır.',
   'Örnek seçip %before ve %after bölümlerini karşılaştırın. Önizleme ve dışa aktarma aynı motoru farklı verilerle çalıştırır.'
  ],
  syntax:'Bir komuta tıklayıp %variables bölümünden olayı seçin. Değişkene tıklayarak etkin alana ekleyin. Her hareketi ayrı satıra yazın. Hazırlık ve takım değişimi birden çok satır içerebilir. Aşağıda şablon ve örnek çıktı gösterilir.',
  words:'Süslü parantezleri olduğu gibi kullanın. Değişken adlarını çevirmeyin. Bildirim temelli profil JavaScript çalıştırmaz. Hareket X veya Y içermiyorsa ilgili kelime atlanır. Değeri olmayan zorunlu değişken çıktıyı engeller.',
  varHead:['Değişkenler','Olaydaki kullanım'],
  vars:[
   'Hedef konumu (mm). Geri çekilmede yalnızca Z kullanın.',
   'A derece cinsindendir. XYZ doğrusal kesimde mm/dk, eş zamanlı G93 kesiminde 1/dk.',
   'Etkin düzlemde artımlı veya mutlak yay merkezi. En çok 180° olan yaylarda alternatif olarak mm cinsinden pozitif yarıçap.',
   'Geçerli takımın numarası, adı ve mm cinsinden çapı.',
   'Bir sonraki farklı takım. Sonraki değişim yoksa atlanan ön seçim bloğunu tercih edin.',
   'Boy ve kesici kenar telafileri. 0 değeri T numarasını kullanır.',
   'Hız için dev/dk, bekleme için s veya ms.',
   'Durum bloklarında proje sıfırı ve mm cinsinden güvenli Z. Geri çekilmeyi CAM hesaplar.',
   'Ad ve numara programı tanımlar. İşlem adı yalnızca işlem bağlamında mevcuttur.'
  ],
  test:[
   '%preview altında %arcs ve ardından %freeze seçin. %format altında %lineNumbers ayarını değiştirin. Yalnızca numaralandırmanın değiştiğini doğrulayın.',
   '%linear, %toolMode ve %origins örneklerini sınayın. T2 öncesinde geri çekilmeyi ve G54–G55 geçişini inceleyin. Döner modları yalnızca etkinleştirildiğinde sınayın.',
   '%save ile kaydedin. Pencereyi kapatıp %post → %controller listesinde doğru sürümü seçin. Bekleyen işlemleri yeniden hesaplayıp sıralamayı simüle edin. Çıktıda ilk Z hareketini, takım değişimlerini, ilerlemeleri ve son duruşu kontrol edin.'
  ],
  warning:'Başarılı önizleme yalnızca seçilen örneği doğrular. Simülasyon tezgâhtaki takım değiştirme mantığını, giriş ve çıkışları ve telafileri çalıştırmaz. Dosyayı kontrol ünitesinde doğrulayın ve üreticinin deneme yöntemini uygulayın.',
  bounds:'Kurulumları tek XYZ dosyasında birleştirmek için aynı sürümü kullanın, her sıfırı etkinleştirin ve %setupChange alanını doldurun. Toplam sınır 20 işlemdir. T1–T999 kullanın. Adla seçimde her T için benzersiz bir ad verin. Ön seçim otomatik değişim gerektirir.',
  guard:'%origin alanında sabit sıfır yerine <code>{workOffset}</code> kullanın. CAM takım merkezi yolunu hesaplamıştır. G41/G42, sabit koordinatlar, ifadeler ve G81–G84 gibi çevrimler reddedilir. Yorumlar için %format → %comments kullanın.',
  preview:'%single seçiliyken %toolMode sınaması T2 girişini reddetmelidir. %origins sınaması G54, G55 ve %setupChange gerektirir. Proje önizlemesi en çok 180.000 karakter gösterir. Sonu kontrol etmek için NC dosyasını dışa aktarın.',
  revision:'Yerel kütüphane çevrimdışı çalışır. Örnekler dâhil 100 kayıt tutar. %save yeni bir sürüm üretip listedeki öncekinin yerini alır. Her iki sürümü de tutmak için önce %duplicate seçin ve adı veya sürümü değiştirin.',
  project:'.ofcam seçili sürümü saklar. Kütüphaneden silinse veya başka bilgisayara geçseniz de %project komutları korur. Projeyi açmak profili yüklemez. Başka bir sürümü kullanmak için %controller altında seçip projeyi yeniden kaydedin.',
  files:'Kütüphanede %export kullanın. Bildirim temelli .ofpost dosyası geçerli taslağı JSON biçiminde içerir. %import en çok 128 KiB boyutunda .ofpost dosyasını bağımsız taslak olarak açar. Komutları gözden geçirin, deneyin ve %save ile listeye ekleyin.',
  backup:'Post işlemci kütüphanesi içeren <a href="#projetos-configuracoes">ayar yedeği</a> geri yüklenirse gelen liste boş olsa bile yerel listenin yerini alır. Bu bölümü içermeyen eski yedekler yerel post işlemcileri korur.',
  examples:'Simülasyon için sağlanan XYZ örnekleri bir kez yüklenir. Silinen örneği geri getirmek için aşağıdan indirip içe aktarın. İkisi de G54–G59 kullanır.',
  fanuc:'XY için artımlı I/J, sayısal T, M06 ve T ile aynı H değerini kullanan .nc dosyası. IS-B örneğinde 1 s için <code>G04 P1000</code> üretilir.',
  siemens:'Yerel modda G710, pozitif CR ile en çok 120° XY yayı ve saniye cinsinden bekleme içeren .mpf dosyası. Takım tablosunda <code>1=END_MILL_4</code> ve <code>2=BALL_4</code> değerlerini doğrulayın. Adla seçim ve M6 ayrı satırlardadır. D1 kenarı seçer, D0 telafiyi iptal eder.',
  check:'Engellemeyi sınamak için SINUMERIK kopyasında %tools altından T2 satırını silip %toolMode seçin. Önizleme eksik <code>{toolName}</code> uyarısı vermelidir. Satırı geri ekleyin. M6 öncesinde <code>T="BALL_4"</code> olmalıdır.',
  faultHead:['Belirti','Kontrol'],faults:['Dosya reddedildi','Tam daire veya A ekseni reddedildi','Değişken yok','Yay uyumsuz','Değişim veya sıfır reddedildi','Tam duruş gerekli'],
  fixes:['Düzenleyicinin ürettiği <code>oficina-cam-post</code> biçiminde sürüm 1 (şablon) veya 2 (CPS) .ofpost kullanın. NC dosyası veya yedek yeniden adlandırılarak profile dönüştürülemez.','Tam daire için IJK merkezi ve 360° açı gerekir. A ekseni için ilerlemede en az 3, eş zamanlı kesimde açıda en az 5 ondalık basamak ayarlayın.','Doğru olayda %variables açın. Büyük ve küçük harfleri, adları ve sonraki takımı kontrol edin.','Düzlemi, merkez modunu, açı sınırını ve tolerans içinde doğrusallaştırmayı kontrol edin.','Kurulum sıfırını, değişim modunu, takım adlarını ve ayrı telafileri doğrulayın.','Uyumlu bir post işlemci seçin. Özel profillerde rijit kılavuz çekme kapalıdır.']
 },
 pl:{
  tutorial:'FANUC krok po kroku',
  summary:'Utwórz własny postprocesor, porównaj polecenia w podglądzie i zachowaj wersję użytą w każdym projekcie.',
  intro:'Przejdź ścieżką %post → %title. CAM oblicza ścieżkę narzędzia. Postprocesor tworzy z ruchów, wymian narzędzia i stanów maszyny program w formacie sterownika. Symulacja pokazuje obliczoną ścieżkę. Plik wyjściowy sprawdź osobno.',
  links:['Polecenia wbudowanych postprocesorów','Operacje według sterownika','Eksport programu'],
  head:['Utwórz kopię roboczą','Ustawienia na kartach','Napisz szablon polecenia','Porównaj i użyj w projekcie','Wersje, kopia zapasowa i przykłady','Gdy wyjście jest zablokowane'],
  start:[
   'Sprawdź w instrukcji maszyny model, zainstalowane opcje, jednostkę postoju, bazy i procedurę wymiany narzędzia.',
   'Na liście %library wybierz FANUC 0i-MF Plus lub SINUMERIK 828D i użyj polecenia %duplicate. Aby zacząć od ogólnego szablonu XYZ, użyj %new.',
   'Na karcie %general wpisz nazwę wskazującą maszynę oraz wersję. Włącz tylko te funkcje, które zostały sprawdzone. Zmiana rozszerzenia nie zmienia poleceń.'
  ],
  native:'Lista %builtIn tworzy edytowalny szablon XYZ. Specjalne cykle i zabezpieczenia wbudowanego postprocesora mogą być inne. Oryginalny wpis zostaje zachowany. Nowe projekty zaczynają od Mach3.',
  tabHead:['Karta','Decyzje i kontrole'],
  tabs:[
   'Podaj producenta, model, opis, wersję, rozszerzenie i możliwości.',
   'Ustaw ruchy szybkie i liniowe, rampy, wycofanie, postój, synchronizację i zatrzymanie dokładne. Sprawdź płaszczyzny XY, XZ, YZ, maksymalny kąt, pełne okręgi i spirale. W razie potrzeby zamień niezgodne łuki na zweryfikowane odcinki proste.',
   'Wybierz litery osi i dokładność. Czwarta oś obracająca się wokół X wymaga zgodnej maszyny, G54, jednego narzędzia i zatrzymania dokładnego. Indeksowanie odbywa się na bezpiecznym poziomie Z. Skrawanie symultaniczne używa G93 i wraca do trybu G94.',
   'Wybierz jedno narzędzie na plik, wymianę ręczną lub wymianę automatyczną. Sprawdź wybór wstępny, korekcje i anulowanie. Przy wyborze według nazwy wpisz każdy numer T z rzeczywistą nazwą w osobnym wierszu. Przykład: <code>1=END_MILL_4</code>.',
   'Ustaw kierunek, obroty, zatrzymanie i postój przy rozruchu. Sprawdź jednostkę: sekundy lub milisekundy. Polecenia generuje tylko wybrany tryb chłodzenia.',
   'Dla XYZ używane są pozycje absolutne w jednostce wyjściowej. Wybierz dostępne bazy z zakresu G54–G59.3. Sprawdź zmiany konfiguracji i płaszczyzny. Środki łuków ustawia się osobno.',
   'Ustaw numer lub nazwę programu, numery wierszy, separatory, komentarze, limit długości wiersza i dokładność. Dla XYZ można wybrać 3–6 miejsc dziesiętnych. Dodatkowe cyfry nie poprawiają geometrii.',
   'Ułóż kolejność początku i końca programu oraz operacji, wymiany narzędzia i indeksowania. Pola powtórzone na innych kartach edytują to samo polecenie. Jeśli wymiana jest włączona, odbywa się przy pierwszym narzędziu lub przy zmianie narzędzia.',
   'Wybierz przykład i porównaj sekcje %before i %after. Podgląd i eksport uruchamiają ten sam silnik z różnymi danymi.'
  ],
  syntax:'Kliknij polecenie i wybierz zdarzenie w sekcji %variables. Kliknij zmienną, aby wstawić ją do aktywnego pola. Każdy ruch zapisz w osobnym wierszu. Przygotowanie i wymiana narzędzia mogą zawierać wiele wierszy. Poniżej pokazano szablon i przykładowe wyjście.',
  words:'Używaj nawiasów klamrowych bez zmian. Nie tłumacz nazw zmiennych. Profil deklaratywny nie uruchamia JavaScriptu. Jeśli ruch nie zawiera X lub Y, odpowiednie słowo jest pomijane. Wymagana zmienna bez wartości blokuje wyjście.',
  varHead:['Zmienne','Użycie w zdarzeniu'],
  vars:[
   'Pozycja docelowa (mm). Przy wycofaniu używaj tylko Z.',
   'A jest w stopniach. Posuw w mm/min dla liniowego skrawania XYZ, w 1/min dla skrawania symultanicznego G93.',
   'Przyrostowy lub absolutny środek łuku w aktywnej płaszczyźnie. Dla łuków do 180° alternatywnie dodatni promień w mm.',
   'Numer, nazwa i średnica w mm bieżącego narzędzia.',
   'Następne inne narzędzie. Najlepiej użyj bloku wyboru wstępnego, który jest pomijany, gdy nie ma kolejnej wymiany.',
   'Korekcje długości i krawędzi skrawającej. Wartość 0 używa numeru T.',
   'Obroty w obr./min, postój w s lub ms.',
   'Baza projektu i bezpieczne Z w mm w blokach stanu. Wycofanie oblicza CAM.',
   'Nazwa i numer identyfikują program. Nazwa operacji jest dostępna tylko w kontekście operacji.'
  ],
  test:[
   'W %preview wybierz %arcs, a następnie %freeze. W %format zmień ustawienie %lineNumbers. Sprawdź, czy zmieniła się tylko numeracja.',
   'Przetestuj przykłady %linear, %toolMode i %origins. Sprawdź wycofanie przed T2 i przejście G54–G55. Tryby obrotowe testuj tylko wtedy, gdy są włączone.',
   'Zapisz przyciskiem %save. Zamknij okno i wybierz właściwą wersję na liście %post → %controller. Przelicz ponownie oczekujące operacje i zasymuluj sekwencję. W wyjściu sprawdź pierwszy ruch Z, wymiany narzędzia, posuwy i końcowe zatrzymanie.'
  ],
  warning:'Udany podgląd weryfikuje tylko wybrany przykład. Symulacja nie wykonuje logiki wymiany narzędzia na maszynie, wejść i wyjść ani kompensacji. Sprawdź plik na sterowniku i zastosuj procedurę próbną producenta.',
  bounds:'Aby połączyć konfiguracje w jednym pliku XYZ, użyj tej samej wersji, włącz każdą bazę i wypełnij pole %setupChange. Łączny limit to 20 operacji. Używaj T1–T999. Przy wyborze według nazwy nadaj każdemu T unikalną nazwę. Wybór wstępny wymaga wymiany automatycznej.',
  guard:'W polu %origin zamiast stałej bazy użyj <code>{workOffset}</code>. CAM obliczył już ścieżkę środka narzędzia. G41/G42, stałe współrzędne, wyrażenia i cykle takie jak G81–G84 są odrzucane. Do komentarzy użyj %format → %comments.',
  preview:'Gdy wybrano %single, test %toolMode powinien odrzucić wejście T2. Test %origins wymaga G54, G55 i %setupChange. Podgląd projektu pokazuje najwyżej 180.000 znaków. Aby sprawdzić koniec, wyeksportuj plik NC.',
  revision:'Biblioteka lokalna działa offline. Mieści 100 wpisów łącznie z przykładami. %save tworzy nową wersję i zastępuje poprzednią na liście. Aby zachować obie wersje, najpierw wybierz %duplicate i zmień nazwę lub wersję.',
  project:'Plik .ofcam przechowuje wybraną wersję. Nawet jeśli zostanie ona usunięta z biblioteki lub przejdziesz na inny komputer, %project zachowuje polecenia. Otwarcie projektu nie instaluje profilu. Aby użyć innej wersji, wybierz ją w %controller i ponownie zapisz projekt.',
  files:'W bibliotece użyj %export. Deklaratywny plik .ofpost zawiera bieżącą wersję roboczą w formacie JSON. %import otwiera plik .ofpost o rozmiarze najwyżej 128 KiB jako osobną wersję roboczą. Przejrzyj polecenia, przetestuj je i dodaj do listy przyciskiem %save.',
  backup:'Przywrócenie <a href="#projetos-configuracoes">kopii zapasowej ustawień</a> zawierającej bibliotekę postprocesorów zastępuje listę lokalną, nawet jeśli przywracana lista jest pusta. Starsze kopie bez tej sekcji zachowują lokalne postprocesory.',
  examples:'Przykłady XYZ przeznaczone do symulacji są instalowane jeden raz. Aby przywrócić usunięty przykład, pobierz go poniżej i zaimportuj. Oba używają G54–G59.',
  fanuc:'Plik .nc z przyrostowymi I/J dla XY, numerycznym T, M06 i wartością H taką samą jak T. W przykładzie IS-B 1 s daje <code>G04 P1000</code>.',
  siemens:'Plik .mpf w trybie natywnym z G710, łukami XY do 120° z dodatnim CR i postojem w sekundach. Sprawdź w tabeli narzędzi wartości <code>1=END_MILL_4</code> i <code>2=BALL_4</code>. Wybór według nazwy i M6 są w osobnych wierszach. D1 wybiera krawędź, D0 anuluje kompensację.',
  check:'Aby przetestować blokadę, w kopii SINUMERIK usuń w %tools wiersz T2 i wybierz %toolMode. Podgląd powinien zgłosić brak <code>{toolName}</code>. Przywróć wiersz. Przed M6 powinno być <code>T="BALL_4"</code>.',
  faultHead:['Objaw','Kontrola'],faults:['Plik odrzucony','Pełny okrąg lub oś A odrzucone','Brak zmiennej','Niezgodny łuk','Wymiana lub baza odrzucone','Wymagane zatrzymanie dokładne'],
  fixes:['Użyj pliku .ofpost w formacie <code>oficina-cam-post</code> utworzonego przez edytor, w wersji 1 (szablon) lub 2 (CPS). Pliku NC ani kopii zapasowej nie da się zamienić w profil przez zmianę nazwy.','Pełny okrąg wymaga środka IJK i kąta 360°. Dla osi A ustaw co najmniej 3 miejsca dziesiętne posuwu, a przy skrawaniu symultanicznym co najmniej 5 miejsc dziesiętnych kąta.','Otwórz %variables we właściwym zdarzeniu. Sprawdź wielkie i małe litery, nazwy i następne narzędzie.','Sprawdź płaszczyznę, tryb środka, limit kąta i linearyzację w granicach tolerancji.','Sprawdź bazę konfiguracji, tryb wymiany, nazwy narzędzi i osobne korekcje.','Wybierz zgodny postprocesor. W profilach niestandardowych gwintowanie sztywne jest wyłączone.']
 },
 pt:{
  tutorial:'FANUC passo a passo',
  summary:'Crie um pós personalizado, compare os comandos na prévia e guarde a revisão usada em cada projeto.',
  intro:'Abra %post → %title. O CAM calcula o percurso. O pós recebe os movimentos, as trocas e os estados da máquina e escreve um programa no formato do controlador. A simulação mostra o percurso calculado. Confira também o arquivo exportado.',
  links:['Códigos dos pós nativos','Operações por controlador','Exportar um programa'],
  head:['Criar uma cópia de trabalho','O que configurar em cada aba','Escrever um modelo de comando','Comparar e usar no projeto','Revisões, backup e exemplos','Quando a saída é bloqueada'],
  start:[
   'Consulte o manual da máquina e confirme o modelo, as opções instaladas, a unidade de espera, as origens e a rotina de troca.',
   'Em %library, escolha FANUC 0i-MF Plus ou SINUMERIK 828D e clique em %duplicate. Para começar com o modelo XYZ genérico, use %new.',
   'Em %general, dê à cópia um nome que identifique a máquina e registre a versão. Habilite apenas recursos conferidos. Mudar a extensão do arquivo não altera os comandos.'
  ],
  native:'A lista %builtIn cria um modelo XYZ editável. Os ciclos e as proteções específicos do pós nativo podem diferir. O original permanece disponível e o Mach3 continua como padrão dos novos projetos.',
  tabHead:['Aba','Decisões e verificações'],
  tabs:[
   'Preencha fabricante, modelo, descrição, versão, extensão e capacidades.',
   'Defina rápidos, retas, rampas, retrações, esperas, sincronização e parada exata. Confira os planos XY, XZ e YZ, o ângulo máximo, os círculos completos e as hélices. Se habilitada e validada, a conversão em retas atende aos arcos incompatíveis.',
   'Configure letras e precisão. O quarto eixo físico gira em torno de X e exige máquina compatível, G54, uma ferramenta e parada exata disponível. A indexação ocorre em Z seguro. O corte simultâneo usa G93 e retorna a G94.',
   'Escolha uma ferramenta por arquivo, troca manual ou automática. Confira pré-seleção, corretores e cancelamento. Para selecionar por nome, associe cada T ao nome real, uma linha por ferramenta, como <code>1=END_MILL_4</code>.',
   'Defina sentido, rotação, parada e espera de partida. Confira segundos ou milissegundos. Só o modo de refrigeração selecionado emite comandos.',
   'XYZ usa posições absolutas na unidade de saída. Libere as origens realmente disponíveis entre G54 e G59.3. Confira mudança de montagem e plano. A convenção dos centros de arco é independente.',
   'Ajuste número ou nome do programa, numeração, separadores, comentários, limite da linha e precisão. XYZ aceita de 3 a 6 casas. Mais casas não refinam o percurso.',
   'Ordene os blocos de início e fim do programa e da operação, troca e indexação. Campos repetidos em outras abas editam o mesmo comando. Uma troca ocorre na primeira seleção ou quando muda a ferramenta, se habilitada.',
   'Escolha um exemplo e compare %before e %after. A prévia e a exportação usam o mesmo motor, com dados diferentes.'
  ],
  syntax:'Clique em um comando, abra %variables e selecione o evento. Clique na variável para inseri-la no campo ativo. Escreva um movimento por linha. Eventos de preparação e troca aceitam várias linhas. O exemplo mostra o modelo e, abaixo, uma possível saída.',
  words:'Use as chaves literalmente e não traduza os identificadores. O perfil declarativo usa modelos de texto, sem JavaScript. Se um movimento não tiver X ou Y, o motor omite essas palavras. Uma variável obrigatória sem valor bloqueia a saída.',
  varHead:['Variáveis','Uso no evento'],
  vars:[
   'Destino em mm. Na retração, use apenas Z.',
   'A em graus. Avanço em mm/min no corte linear XYZ ou em 1/min no corte simultâneo G93.',
   'Arcos. Centros incrementais a partir do início ou absolutos no plano ativo. Como alternativa, raio positivo em mm para arcos de até 180°.',
   'Número, nome e diâmetro em mm da ferramenta atual nos eventos de estado da operação.',
   'Próxima ferramenta diferente. Prefira o bloco de pré-seleção, omitido quando não houver próxima troca.',
   'Corretor de comprimento e aresta. Corretor configurado como 0 usa o número T.',
   'Rotação em rpm no comando de velocidade. Duração em s ou ms no comando de espera.',
   'Origem do projeto e Z seguro em mm nos blocos de estado. O CAM calcula as retrações.',
   'Nome e número identificam o programa. O nome da operação só existe no contexto da operação.'
  ],
  test:[
   'Em %preview, selecione %arcs e clique em %freeze. Em %format, alterne %lineNumbers. Volte à comparação e confira que só a numeração mudou.',
   'Teste %linear, %toolMode e %origins. Confira a retração antes de T2 e a passagem de G54 para G55. Teste os modos rotativos apenas se habilitados.',
   'Use %save. Feche a janela e, em %post → %controller, selecione explicitamente a revisão. Recalcule as operações pendentes, simule a sequência e confira no programa completo o primeiro Z, as trocas, os avanços e a parada final.'
  ],
  warning:'A aprovação da prévia verifica o cadastro com aquele exemplo. A simulação não executa a lógica de troca, as entradas e saídas ou as compensações da máquina. Valide o arquivo no controlador e siga o procedimento de teste do fabricante antes de usinar.',
  bounds:'Para reunir configurações em um arquivo XYZ, use a mesma revisão, habilite cada origem e preencha %setupChange. O limite é de 20 operações no total. Use T1 a T999 e atribua um nome exclusivo a cada T na seleção por nome. A pré-seleção exige troca automática.',
  guard:'Em %origin, use <code>{workOffset}</code> no lugar de uma origem fixa. O CAM já calculou a trajetória do centro da fresa. O editor recusa G41/G42, coordenadas fixas, expressões e ciclos como G81–G84. Para comentários, use %format → %comments.',
  preview:'Com %single, o teste %toolMode deve recusar T2. O teste %origins exige G54, G55 e %setupChange. Esses bloqueios ajudam a conferir os limites do cadastro. A prévia do projeto mostra até 180 mil caracteres. Exporte o arquivo NC para conferir o final.',
  revision:'A biblioteca local funciona offline e aceita até 100 cadastros, incluindo os exemplos. %save gera uma nova revisão e substitui a anterior na lista. Para manter as duas na lista, use %duplicate antes de salvar e altere o nome ou a versão.',
  project:'O .ofcam guarda a revisão selecionada. Se ela sair da biblioteca, %project mantém os comandos mesmo em outro computador com a biblioteca vazia. Abrir o projeto não instala o pós. Para adotar uma revisão nova, selecione-a em %controller e salve o projeto outra vez.',
  files:'Para transferir um perfil declarativo, use %export na biblioteca. O arquivo .ofpost contém o rascunho atual em JSON. %import abre um .ofpost de até 128 KiB como rascunho independente. Revise os comandos, teste e use %save para adicioná-lo à lista.',
  backup:'Ao restaurar um <a href="#projetos-configuracoes">backup das configurações</a> com a biblioteca de pós, você substitui a lista local inteira, mesmo que a lista importada esteja vazia. Backups antigos sem essa seção preservam os pós locais.',
  examples:'Os exemplos XYZ são instalados uma vez e servem para simulação. Para recuperar um exemplo excluído, baixe o arquivo abaixo e importe-o. Ambos usam G54 a G59.',
  fanuc:'arquivo .nc com I/J incrementais em XY, T numérico, M06 e H igual a T. No exemplo IS-B, 1 s gera <code>G04 P1000</code>.',
  siemens:'arquivo .mpf no modo nativo com G710, arcos XY de até 120° com CR positivo e espera em segundos. Confira <code>1=END_MILL_4</code> e <code>2=BALL_4</code> na tabela da máquina. A seleção pelo nome e M6 ficam em linhas distintas. D1 seleciona a aresta e D0 cancela a compensação.',
  check:'Para testar o bloqueio, duplique o SINUMERIK, apague a linha de T2 em %tools e selecione a amostra %toolMode. A prévia deve indicar a falta de <code>{toolName}</code>. Restaure a linha e confira <code>T="BALL_4"</code> antes de M6.',
  faultHead:['Sintoma','O que conferir'],faults:['Arquivo recusado','Círculo completo ou eixo A recusado','Variável indisponível','Arco incompatível','Troca ou origem recusada','Parada exata obrigatória'],
  fixes:['Use o .ofpost exportado pelo editor, no formato <code>oficina-cam-post</code>, versão 1 (modelos) ou 2 (CPS). Renomear um arquivo NC ou o backup geral não o converte em perfil.','Para círculos completos, use centros IJK e ângulo máximo de 360°. Para o eixo A, use ao menos 3 casas no avanço e, no corte simultâneo, ao menos 5 no ângulo.','Abra %variables no evento certo. Confira maiúsculas, nomes e presença da próxima ferramenta.','Confira plano, modo do centro, limite angular e conversão em retas dentro da tolerância.','Verifique a origem da montagem, o modo de troca, os nomes e os corretores distintos.','Escolha um pós que atenda à exigência. O rosqueamento rígido com macho está bloqueado nos pós personalizados.']
 },
 en:{
  tutorial:'FANUC step by step',
  summary:'Create a custom post, compare commands in the preview and keep the exact revision used by each project.',
  intro:'Open %post → %title. CAM calculates the toolpath. The post receives motion, tool changes and machine states and writes a program for the controller. Simulation shows the planned path. Inspect the exported file as well.',
  links:['Built-in post codes','Operations by controller','Export a program'],
  head:['Make a working copy','Settings by tab','Write a command template','Compare and apply to a project','Revisions, backup and examples','When output is blocked'],
  start:[
   'Check the machine manual for the controller model, installed options, dwell units, work offsets and tool change routine.',
   'Under %library, select FANUC 0i-MF Plus or SINUMERIK 828D and click %duplicate. To start from a generic XYZ template, use %new.',
   'In %general, name the copy after your machine and assign a version. Enable only verified features. Changing the file extension leaves the commands unchanged.'
  ],
  native:'Selecting a post under %builtIn creates an editable XYZ template. Specific cycles and safeguards may differ from those in the built-in post. The original stays available and Mach3 remains the default for new projects.',
  tabHead:['Tab','Choices and checks'],
  tabs:[
   'Enter manufacturer, model, description, version, extension and capabilities.',
   'Define rapids, lines, ramps, retracts, dwells, synchronization and exact stop. Check XY, XZ and YZ planes, maximum sweep, full circles and helices. Unsupported arcs can use line segments when conversion is enabled and validated.',
   'Set letters and precision. The physical fourth axis rotates about X and requires a compatible machine, G54, one tool and exact stop support. Indexing takes place at safe Z. Simultaneous cutting uses G93 and returns to G94.',
   'Choose one tool per file, manual change or automatic change. Check preselection, offsets and cancellation. For selection by name, map each T number to the actual name, one per line, such as <code>1=END_MILL_4</code>.',
   'Set direction, speed, stop and spin-up delay. Check seconds or milliseconds. Only the selected coolant mode generates commands.',
   'XYZ positions are absolute in the output unit. Enable only available work offsets from G54 through G59.3. Check setup and plane changes. Arc center mode is independent.',
   'Set program number or name, line numbering, separators, comments, line length and precision. XYZ accepts 3 to 6 decimal places. Extra digits do not refine the path.',
   'Arrange blocks for program and operation start and end, tool changes and indexing. Fields repeated in other tabs edit the same command. If enabled, tool change runs on initial selection and whenever the tool changes.',
   'Choose a sample and compare %before and %after. Preview and export use the same engine with different input data.'
  ],
  syntax:'Click a command, open %variables and select the event. Click a variable to insert it in the active field. Use one motion per line. Preparation and tool change events accept several lines. The template below is followed by one possible output.',
  words:'Keep the braces and the original spelling. Declarative profiles use text templates without JavaScript. If a move has no X or Y component, the engine omits those words. A missing required value blocks output.',
  varHead:['Variables','Event usage'],
  vars:[
   'Destination in mm. Use only Z for a retract.',
   'A in degrees. Feed in mm/min for linear XYZ cutting or in 1/min for simultaneous G93 cutting.',
   'Arcs. Incremental centers relative to the start or absolute centers in the active plane. Alternatively use a positive radius in mm for sweeps up to 180°.',
   'Current tool number, name and diameter in mm in operation state events.',
   'Next different tool. Prefer the preselection block, which is skipped when there is no further change.',
   'Length offset and cutting edge. Setting the length offset to 0 uses the T number.',
   'Spindle speed in rpm in the speed command. Duration in s or ms in the dwell command.',
   'Project work offset and safe Z in mm in state blocks. CAM calculates the retracts.',
   'Name and number identify the program. The operation name requires an operation context.'
  ],
  test:[
   'In %preview, select %arcs and click %freeze. In %format, toggle %lineNumbers. Return to the comparison and verify that only line numbering changed.',
   'Test %linear, %toolMode and %origins. Check the retract before T2 and the change from G54 to G55. Test rotary modes only if enabled.',
   'Click %save. Close the editor and explicitly select the revision under %post → %controller. Recalculate pending operations, simulate the sequence and check initial Z, tool changes, feeds and final stop in the full program.'
  ],
  warning:'A successful preview checks the profile against that sample. Simulation does not execute the machine’s tool change logic, I/O or compensation. Verify the file on the controller and follow the manufacturer’s test procedure before cutting.',
  bounds:'To combine setups in one XYZ file, use the same revision, enable each work offset and fill in %setupChange. The limit is 20 operations in total. Use T1 through T999 and assign a unique name to each T when selecting by name. Preselection requires automatic changes.',
  guard:'In %origin, use <code>{workOffset}</code> in place of a fixed work offset. CAM has already calculated the tool center path. The editor rejects G41/G42, literal coordinates, expressions and cycles such as G81–G84. Set comments under %format → %comments.',
  preview:'With %single, the %toolMode sample should reject T2. The %origins sample needs G54, G55 and %setupChange. These checks help confirm the limits of your profile. The project preview shows up to 180,000 characters. Export the NC file to inspect the ending.',
  revision:'The local library works offline and holds up to 100 profiles, including the examples. %save creates a new revision and replaces the previous one in the list. To keep both in the list, use %duplicate before saving and change the name or version.',
  project:'The .ofcam file embeds the selected revision. If it leaves the library, %project retains the commands even on another computer with an empty library. Opening the project does not install the post. To switch revisions, choose the new one under %controller and save the project again.',
  files:'To transfer a declarative profile, use %export in the library. The .ofpost file contains the current draft in JSON. %import opens an .ofpost file of up to 128 KiB as a separate draft. Review the commands, run the tests and click %save to add it to the list.',
  backup:'Restoring a <a href="#projetos-configuracoes">settings backup</a> that includes a post library replaces the entire local list, even if the imported list is empty. Older backups without this section preserve your local posts.',
  examples:'The XYZ examples are installed once and are intended for simulation. To recover a deleted example, download its file below and import it. Both use G54 through G59.',
  fanuc:'.nc file with incremental I/J in XY, numeric T, M06 and H matching T. In the IS-B example, 1 s gives <code>G04 P1000</code>.',
  siemens:'.mpf file in native mode with G710, XY arcs up to 120° with positive CR and dwell in seconds. Check <code>1=END_MILL_4</code> and <code>2=BALL_4</code> against the machine table. Name selection and M6 appear on separate lines. D1 selects the edge and D0 cancels compensation.',
  check:'To test a missing name, duplicate the SINUMERIK profile, delete the T2 row under %tools and select the %toolMode sample. The preview should report a missing <code>{toolName}</code>. Restore the row and check for <code>T="BALL_4"</code> before M6.',
  faultHead:['Symptom','What to check'],faults:['File rejected','Full circle or A axis rejected','Unavailable variable','Incompatible arc','Rejected tool change or work offset','Exact stop required'],
  fixes:['Use an .ofpost file exported by the editor in <code>oficina-cam-post</code> format, version 1 (templates) or 2 (CPS). Renaming an NC file or settings backup cannot convert it into a profile.','Full circles require IJK centers and a maximum sweep of 360°. For the A axis, use at least 3 feed decimal places and, for simultaneous cutting, at least 5 angle decimal places.','Open %variables for the correct event. Check capitalization, names and whether there is a next tool.','Check plane, center mode, sweep limit and conversion to lines within tolerance.','Check the setup work offset, tool change mode, names and distinct tool offsets.','Select a post that meets the requirement. Custom posts block rigid tapping.']
 },
 es:{
  tutorial:'FANUC paso a paso',
  summary:'Cree un posprocesador personalizado, compare los comandos en la vista previa y conserve la revisión utilizada en cada proyecto.',
  intro:'Abra %post → %title. El CAM calcula la trayectoria. El posprocesador recibe los movimientos, los cambios de herramienta y los estados de la máquina y escribe el programa para el controlador. La simulación muestra la trayectoria calculada. Revise también el archivo exportado.',
  links:['Códigos de los posprocesadores nativos','Operaciones por controlador','Exportar un programa'],
  head:['Crear una copia de trabajo','Ajustes por pestaña','Escribir una plantilla de comando','Comparar y aplicar al proyecto','Revisiones, copia de seguridad y ejemplos','Si se bloquea la salida'],
  start:[
   'Consulte el manual de la máquina para confirmar modelo, opciones instaladas, unidad de espera, orígenes y rutina de cambio de herramienta.',
   'En %library, elija FANUC 0i-MF Plus o SINUMERIK 828D y pulse %duplicate. Para empezar con la plantilla XYZ genérica, use %new.',
   'En %general, asigne a la copia un nombre que identifique la máquina y una versión. Active solo funciones verificadas. Cambiar la extensión del archivo no modifica los comandos.'
  ],
  native:'La lista %builtIn crea una plantilla XYZ editable. Los ciclos y las protecciones específicos pueden diferir del posprocesador nativo. El original sigue disponible y Mach3 se mantiene como predeterminado en proyectos nuevos.',
  tabHead:['Pestaña','Decisiones y comprobaciones'],
  tabs:[
   'Indique fabricante, modelo, descripción, versión, extensión y capacidades.',
   'Defina rápidos, rectas, rampas, retracciones, esperas, sincronización y parada exacta. Revise los planos XY, XZ e YZ, el ángulo máximo, los círculos completos y las hélices. Los arcos incompatibles se pueden convertir en rectas si se habilita y valida la conversión.',
   'Configure letras y precisión. El cuarto eje físico gira alrededor de X y requiere una máquina compatible, G54, una herramienta y parada exacta disponible. El indexado ocurre en Z segura. El corte simultáneo usa G93 y vuelve a G94.',
   'Elija una herramienta por archivo, cambio manual o automático. Revise preselección, correctores y cancelación. Para seleccionar por nombre, asocie cada T a su nombre real, uno por línea, como <code>1=END_MILL_4</code>.',
   'Defina sentido, velocidad, parada y espera de arranque. Revise segundos o milisegundos. Solo el modo de refrigeración seleccionado emite comandos.',
   'XYZ usa posiciones absolutas en la unidad de salida. Habilite solo los orígenes disponibles entre G54 y G59.3. Revise los cambios de montaje y de plano. El modo de los centros de arco es independiente.',
   'Ajuste número o nombre del programa, numeración, separadores, comentarios, longitud de línea y precisión. XYZ acepta entre 3 y 6 decimales. Más cifras no refinan la trayectoria.',
   'Ordene los bloques de inicio y fin del programa y de cada operación, los cambios y el indexado. Los campos repetidos en otras pestañas editan el mismo comando. Si se habilita el cambio, se ejecuta al seleccionar la primera herramienta y al cambiarla.',
   'Elija un ejemplo y compare %before y %after. La vista previa y la exportación usan el mismo motor con datos distintos.'
  ],
  syntax:'Pulse un comando, abra %variables y elija el evento. Pulse la variable para insertarla en el campo activo. Escriba un movimiento por línea. Los eventos de preparación y cambio admiten varias líneas. Debajo de la plantilla aparece una salida posible.',
  words:'Conserve las llaves y la grafía original. Los perfiles declarativos emplean plantillas de texto sin JavaScript. Si un movimiento carece de X o Y, el motor omite esas palabras. La falta de un valor obligatorio bloquea la salida.',
  varHead:['Variables','Uso en el evento'],
  vars:[
   'Destino en mm. En una retracción, use solo Z.',
   'A en grados. Avance en mm/min para el corte lineal XYZ o en 1/min para el corte simultáneo G93.',
   'Arcos. Centros incrementales respecto al inicio o absolutos en el plano activo. También se admite radio positivo en mm para arcos de hasta 180°.',
   'Número, nombre y diámetro en mm de la herramienta actual en eventos de estado de la operación.',
   'Próxima herramienta distinta. Use el bloque de preselección, que se omite si no hay otro cambio.',
   'Corrector de longitud y filo. El valor 0 del corrector usa el número T.',
   'Velocidad en rpm en el comando de giro. Duración en s o ms en el comando de espera.',
   'Origen del proyecto y Z segura en mm en los bloques de estado. El CAM calcula las retracciones.',
   'El nombre y número identifican el programa. El nombre de la operación requiere el contexto de la operación.'
  ],
  test:[
   'En %preview, elija %arcs y pulse %freeze. En %format, cambie %lineNumbers. Vuelva a la comparación y compruebe que solo cambió la numeración.',
   'Pruebe %linear, %toolMode y %origins. Revise la retracción antes de T2 y el paso de G54 a G55. Pruebe los modos rotativos solo si están habilitados.',
   'Pulse %save. Cierre el editor y seleccione expresamente la revisión en %post → %controller. Recalcule las operaciones pendientes, simule la secuencia y compruebe la Z inicial, los cambios, los avances y la parada final en el programa completo.'
  ],
  warning:'La vista previa comprueba el perfil con ese ejemplo. La simulación no ejecuta la lógica de cambio, las entradas y salidas ni las compensaciones de la máquina. Verifique el archivo en el controlador y siga el procedimiento de prueba del fabricante antes de mecanizar.',
  bounds:'Para combinar configuraciones en un archivo XYZ, use la misma revisión, active cada origen y rellene %setupChange. El límite es de 20 operaciones en total. Use T1 a T999 y asigne un nombre único a cada T si selecciona por nombre. La preselección exige cambio automático.',
  guard:'En %origin, use <code>{workOffset}</code> en lugar de un origen fijo. El CAM ya ha calculado la trayectoria del centro de la fresa. El editor rechaza G41/G42, coordenadas fijas, expresiones y ciclos como G81–G84. Configure los comentarios en %format → %comments.',
  preview:'Con %single, la prueba %toolMode debe rechazar T2. La prueba %origins exige G54, G55 y %setupChange. Estos bloqueos permiten comprobar los límites del perfil. La vista previa del proyecto muestra hasta 180 000 caracteres. Exporte el archivo NC para revisar el final.',
  revision:'La biblioteca local funciona sin conexión y admite hasta 100 perfiles, incluidos los ejemplos. %save crea una nueva revisión y sustituye la anterior en la lista. Para conservar ambas en la lista, use %duplicate antes de guardar y cambie el nombre o la versión.',
  project:'El .ofcam incluye la revisión elegida. Si se elimina de la biblioteca, %project conserva los comandos incluso en otro equipo con la biblioteca vacía. Abrir el proyecto no instala el perfil. Para adoptar otra revisión, elíjala en %controller y vuelva a guardar el proyecto.',
  files:'Para transferir un perfil declarativo, use %export en la biblioteca. El archivo .ofpost contiene el borrador actual en JSON. %import abre un .ofpost de hasta 128 KiB como borrador independiente. Revise los comandos, haga las pruebas y pulse %save para añadirlo a la lista.',
  backup:'Al restaurar una <a href="#projetos-configuracoes">copia de seguridad de la configuración</a> que incluya la biblioteca de posprocesadores, se sustituye toda la lista local, aunque la lista importada esté vacía. Las copias antiguas sin esta sección conservan los perfiles locales.',
  examples:'Los ejemplos XYZ se instalan una vez y sirven para simulación. Para recuperar uno eliminado, descargue el archivo correspondiente e impórtelo. Ambos usan G54 a G59.',
  fanuc:'archivo .nc con I/J incrementales en XY, T numérico, M06 y H igual a T. En el ejemplo IS-B, 1 s genera <code>G04 P1000</code>.',
  siemens:'archivo .mpf en modo nativo con G710, arcos XY de hasta 120° con CR positivo y espera en segundos. Compruebe <code>1=END_MILL_4</code> y <code>2=BALL_4</code> en la tabla de la máquina. La selección por nombre y M6 van en líneas separadas. D1 selecciona el filo y D0 cancela la compensación.',
  check:'Para probar el bloqueo, duplique el perfil SINUMERIK, elimine la línea de T2 en %tools y elija la muestra %toolMode. La vista previa debe indicar que falta <code>{toolName}</code>. Restablezca la línea y compruebe que <code>T="BALL_4"</code> aparezca antes de M6.',
  faultHead:['Síntoma','Qué comprobar'],faults:['Archivo rechazado','Círculo completo o eje A rechazado','Variable no disponible','Arco incompatible','Cambio u origen rechazado','Parada exacta obligatoria'],
  fixes:['Use el .ofpost exportado por el editor en formato <code>oficina-cam-post</code>, versión 1 (plantillas) o 2 (CPS). Cambiar el nombre de un archivo NC o de la copia general no lo convierte en perfil.','Para círculos completos use centros IJK y un ángulo máximo de 360°. Para el eje A, use al menos 3 decimales de avance y, en corte simultáneo, al menos 5 de ángulo.','Abra %variables en el evento correcto. Revise mayúsculas, nombres y la existencia de una herramienta siguiente.','Revise plano, modo del centro, límite angular y conversión en rectas dentro de la tolerancia.','Revise el origen del montaje, el modo de cambio, los nombres y los correctores distintos.','Elija un posprocesador que cumpla el requisito. Los personalizados bloquean el roscado rígido con macho.']
 },
 de:{
  tutorial:'FANUC Schritt für Schritt',
  summary:'Erstellen Sie einen eigenen Postprozessor, vergleichen Sie die Befehle in der Vorschau und sichern Sie den verwendeten Stand im Projekt.',
  intro:'Öffnen Sie %post → %title. Das CAM berechnet die Werkzeugbahn. Der Postprozessor erhält Bewegungen, Werkzeugwechsel und Maschinenzustände und schreibt daraus das Programm für die Steuerung. Die Simulation zeigt die berechnete Bahn. Prüfen Sie auch die exportierte Datei.',
  links:['Codes der integrierten Postprozessoren','Operationen je Steuerung','Programm exportieren'],
  head:['Arbeitskopie anlegen','Einstellungen nach Registerkarte','Befehlsvorlage schreiben','Vergleichen und im Projekt einsetzen','Versionen, Sicherung und Beispiele','Wenn die Ausgabe gesperrt ist'],
  start:[
   'Prüfen Sie im Maschinenhandbuch Modell, installierte Optionen, Einheit der Verweilzeit, Nullpunkte und Werkzeugwechselablauf.',
   'Wählen Sie unter %library FANUC 0i-MF Plus oder SINUMERIK 828D und klicken Sie auf %duplicate. Mit %new beginnen Sie mit einer allgemeinen XYZ-Vorlage.',
   'Geben Sie der Kopie unter %general einen zur Maschine passenden Namen und eine Version. Aktivieren Sie nur geprüfte Funktionen. Eine andere Dateiendung ändert die Befehle nicht.'
  ],
  native:'Unter %builtIn entsteht eine bearbeitbare XYZ-Vorlage. Spezielle Zyklen und Schutzfunktionen können vom integrierten Postprozessor abweichen. Das Original bleibt verfügbar. Mach3 bleibt die Vorgabe für neue Projekte.',
  tabHead:['Registerkarte','Einstellungen und Prüfungen'],
  tabs:[
   'Hersteller, Modell, Beschreibung, Version, Dateiendung und Funktionen eintragen.',
   'Eilgänge, Geraden, Rampen, Rückzüge, Verweilzeiten, Synchronisation und Genauhalt festlegen. Ebenen XY, XZ und YZ, maximalen Bogenwinkel, Vollkreise und Schraubenlinien prüfen. Ungeeignete Bögen lassen sich bei aktivierter und geprüfter Umwandlung durch Geraden ersetzen.',
   'Buchstaben und Genauigkeit einstellen. Die vierte Achse dreht um X und setzt eine geeignete Maschine, G54, ein Werkzeug und Genauhalt voraus. Indexieren erfolgt auf sicherer Z-Höhe. Beim Simultanschnitt gilt G93, danach wieder G94.',
   'Ein Werkzeug pro Datei, manuellen oder automatischen Wechsel wählen. Vorwahl, Korrekturen und Abwahl prüfen. Bei Namenswahl jede T-Nummer zeilenweise dem tatsächlichen Namen zuordnen, etwa <code>1=END_MILL_4</code>.',
   'Drehrichtung, Drehzahl, Stopp und Anlaufzeit festlegen. Sekunden oder Millisekunden prüfen. Nur die gewählte Kühlungsart erzeugt Befehle.',
   'Absolute XYZ-Positionen in der Ausgabeeinheit. Nur verfügbare Nullpunkte von G54 bis G59.3 freigeben. Aufspannungs- und Ebenenwechsel prüfen. Der Modus für Kreismittelpunkte ist davon unabhängig.',
   'Programmnummer oder Name, Satznummern, Trennzeichen, Kommentare, Zeilenlänge und Genauigkeit einstellen. XYZ erlaubt 3 bis 6 Nachkommastellen. Mehr Stellen verfeinern die Bahn nicht.',
   'Sätze für Programm- und Operationsanfang und -ende, Werkzeugwechsel und Indexieren anordnen. Gleichnamige Felder auf mehreren Seiten bearbeiten denselben Befehl. Ein aktivierter Wechsel erfolgt bei der ersten Auswahl und bei jedem Werkzeugwechsel.',
   'Ein Beispiel wählen und %before mit %after vergleichen. Vorschau und Export verwenden denselben Programmgenerator mit unterschiedlichen Eingabedaten.'
  ],
  syntax:'Klicken Sie auf einen Befehl, öffnen Sie %variables und wählen Sie das Ereignis. Ein Klick fügt die Variable ins aktive Feld ein. Schreiben Sie eine Bewegung je Zeile. Vorbereitung und Wechsel erlauben mehrere Zeilen. Unter der Vorlage steht eine mögliche Ausgabe.',
  words:'Behalten Sie geschweifte Klammern und Schreibweise bei. Deklarative Profile nutzen Textvorlagen ohne JavaScript. Fehlt X oder Y bei einer Bewegung, entfällt das betreffende Wort. Fehlt ein Pflichtwert, wird die Ausgabe gesperrt.',
  varHead:['Variablen','Verwendung im Ereignis'],
  vars:[
   'Ziel in mm. Beim Rückzug nur Z verwenden.',
   'A in Grad. Vorschub in mm/min beim linearen XYZ-Schnitt oder in 1/min beim Simultanschnitt mit G93.',
   'Bögen. Mittelpunkt relativ zum Startpunkt oder absolut in der aktiven Ebene. Alternativ positiver Radius in mm für Bögen bis 180°.',
   'Nummer, Name und Durchmesser in mm des aktuellen Werkzeugs in den Zustandsblöcken der Operation.',
   'Nächstes abweichendes Werkzeug. Den Vorwahlblock verwenden, der ohne weiteren Wechsel entfällt.',
   'Längenkorrektur und Schneide. Bei Längenkorrektur 0 gilt die T-Nummer.',
   'Drehzahl in U/min im Drehzahlbefehl. Dauer in s oder ms im Verweilbefehl.',
   'Projektnullpunkt und sichere Z-Höhe in mm in Zustandsblöcken. Das CAM berechnet Rückzüge.',
   'Name und Nummer kennzeichnen das Programm. Der Operationsname ist nur im Kontext einer Operation verfügbar.'
  ],
  test:[
   'Wählen Sie unter %preview die Option %arcs und klicken Sie auf %freeze. Schalten Sie unter %format die Option %lineNumbers um. Prüfen Sie im Vergleich, ob sich nur die Nummerierung geändert hat.',
   'Testen Sie %linear, %toolMode und %origins. Prüfen Sie den Rückzug vor T2 und den Wechsel von G54 auf G55. Testen Sie Drehachsmodi nur bei entsprechender Freigabe.',
   'Klicken Sie auf %save. Schließen Sie den Editor und wählen Sie unter %post → %controller ausdrücklich die neue Version. Berechnen Sie ausstehende Operationen, simulieren Sie die Folge und prüfen Sie im vollständigen Programm die erste Z-Position, Wechsel, Vorschübe und den abschließenden Stopp.'
  ],
  warning:'Die Vorschau prüft das Profil am gewählten Beispiel. Die Simulation führt weder die Wechselroutine noch die Ein- und Ausgänge oder Korrekturen der Maschine aus. Prüfen Sie die Datei an der Steuerung und befolgen Sie vor der Bearbeitung das Testverfahren des Herstellers.',
  bounds:'Verwenden Sie für mehrere Aufspannungen in einer XYZ-Datei dieselbe Revision, aktivieren Sie jeden Nullpunkt und füllen Sie %setupChange aus. Insgesamt sind 20 Bearbeitungen möglich. Verwenden Sie T1 bis T999 und vergeben Sie bei Namenswahl je T einen eindeutigen Namen. Die Vorwahl erfordert automatischen Werkzeugwechsel.',
  guard:'Tragen Sie unter %origin <code>{workOffset}</code> anstelle eines festen Nullpunkts ein. Das CAM hat die Fräsermittelbahn bereits berechnet. Der Editor weist G41/G42, feste Koordinaten, Ausdrücke und Zyklen wie G81–G84 zurück. Legen Sie Kommentare unter %format → %comments fest.',
  preview:'Bei %single muss das Beispiel %toolMode T2 zurückweisen. Das Beispiel %origins erfordert G54, G55 und %setupChange. So prüfen Sie die Grenzen des Profils. Die Projektvorschau zeigt bis zu 180 000 Zeichen. Prüfen Sie das Ende in der exportierten NC-Datei.',
  revision:'Die lokale Bibliothek funktioniert offline und fasst bis zu 100 Profile einschließlich der Beispiele. %save erzeugt eine neue Revision und ersetzt die bisherige in der Liste. Um beide zu behalten, wählen Sie vor dem Speichern %duplicate und ändern Sie den Namen oder die Version.',
  project:'Die .ofcam-Datei enthält die gewählte Revision. Fehlt diese in der Bibliothek, bleiben die Befehle unter %project selbst auf einem anderen Rechner mit leerer Bibliothek erhalten. Das Öffnen des Projekts installiert das Profil nicht. Wählen Sie eine neue Revision unter %controller und speichern Sie das Projekt erneut, um sie zu übernehmen.',
  files:'Um ein deklaratives Profil zu übertragen, wählen Sie in der Bibliothek %export. Die .ofpost-Datei enthält den aktuellen Entwurf im JSON-Format. %import öffnet eine .ofpost-Datei bis 128 KiB als eigenen Entwurf. Prüfen und testen Sie die Befehle und klicken Sie auf %save, um das Profil hinzuzufügen.',
  backup:'Beim Wiederherstellen einer <a href="#projetos-configuracoes">Einstellungssicherung</a> mit Postprozessorbibliothek wird die gesamte lokale Liste ersetzt, auch wenn die importierte Liste leer ist. Bei älteren Sicherungen ohne diesen Abschnitt bleiben die lokalen Profile erhalten.',
  examples:'Die XYZ-Beispiele werden einmal installiert und dienen der Simulation. Um ein gelöschtes Beispiel wiederherzustellen, laden Sie die entsprechende Datei unten herunter und importieren Sie sie. Beide verwenden G54 bis G59.',
  fanuc:'.nc-Datei mit inkrementellem I/J in XY, numerischem T, M06 und H gleich T. Im IS-B-Beispiel ergibt 1 s den Befehl <code>G04 P1000</code>.',
  siemens:'.mpf-Datei im nativen Modus mit G710, XY-Bögen bis 120° mit positivem CR und Verweilzeiten in Sekunden. Prüfen Sie <code>1=END_MILL_4</code> und <code>2=BALL_4</code> in der Werkzeugtabelle. Namenswahl und M6 stehen in getrennten Sätzen. D1 wählt die Schneide, D0 hebt die Korrektur auf.',
  check:'Duplizieren Sie zum Test das SINUMERIK-Profil, löschen Sie unter %tools die Zeile für T2 und wählen Sie das Beispiel %toolMode. Die Vorschau sollte das fehlende <code>{toolName}</code> melden. Stellen Sie die Zeile wieder her und prüfen Sie, ob <code>T="BALL_4"</code> vor M6 steht.',
  faultHead:['Meldung','Prüfung'],faults:['Datei abgelehnt','Vollkreis oder A-Achse abgelehnt','Variable nicht verfügbar','Bogen inkompatibel','Wechsel oder Nullpunkt abgelehnt','Genauhalt erforderlich'],
  fixes:['Verwenden Sie die vom Editor exportierte .ofpost-Datei im Format <code>oficina-cam-post</code>, Version 1 (Vorlagen) oder 2 (CPS). Das Umbenennen einer NC-Datei oder einer Einstellungssicherung erzeugt kein Profil.','Vollkreise erfordern IJK-Mittelpunkte und einen Maximalwinkel von 360°. Verwenden Sie bei der A-Achse mindestens 3 Nachkommastellen für den Vorschub und beim Simultanfräsen mindestens 5 für den Winkel.','%variables für das richtige Ereignis öffnen. Großschreibung, Namen und Folgewerkzeug prüfen.','Ebene, Mittelpunktmodus, Winkelgrenze und Umwandlung in Geraden innerhalb der Toleranz prüfen.','Nullpunkt der Aufspannung, Wechselmodus, Namen und getrennte Werkzeugkorrekturen prüfen.','Passenden Postprozessor wählen. Starres Gewindebohren ist bei eigenen Postprozessoren gesperrt.']
 },
 it:{
  tutorial:'FANUC passo per passo',
  summary:'Crea un post-processore personalizzato, confronta i comandi in anteprima e conserva la revisione usata nel progetto.',
  intro:'Apri %post → %title. Il CAM calcola il percorso. Il post-processore riceve i movimenti, i cambi utensile e gli stati macchina e scrive un programma per il controllo. La simulazione mostra il percorso calcolato. Verifica anche il file esportato.',
  links:['Codici dei post-processori integrati','Operazioni per controllo','Esportare un programma'],
  head:['Creare una copia di lavoro','Impostazioni delle schede','Scrivere un modello di comando','Confrontare e applicare al progetto','Revisioni, backup ed esempi','Quando la generazione è bloccata'],
  start:[
   'Consulta il manuale della macchina per confermare modello, opzioni installate, unità della sosta, origini e procedura di cambio utensile.',
   'In %library scegli FANUC 0i-MF Plus o SINUMERIK 828D e fai clic su %duplicate. Per partire dal modello XYZ generico usa %new.',
   'In %general assegna alla copia un nome che identifichi la macchina e una versione. Attiva solo le funzioni verificate. Cambiare estensione non modifica i comandi.'
  ],
  native:'La lista %builtIn crea un modello XYZ modificabile. Cicli e protezioni specifici possono differire dal post-processore integrato. L’originale rimane disponibile e Mach3 resta predefinito per i nuovi progetti.',
  tabHead:['Scheda','Scelte e verifiche'],
  tabs:[
   'Indica produttore, modello, descrizione, versione, estensione e funzioni.',
   'Definisci rapidi, rette, rampe, ritrazioni, soste, sincronizzazione e arresto esatto. Verifica piani XY, XZ e YZ, angolo massimo, cerchi completi ed eliche. Gli archi incompatibili possono diventare segmenti lineari se la conversione è abilitata e verificata.',
   'Imposta lettere e precisione. Il quarto asse fisico ruota attorno a X e richiede una macchina compatibile, G54, un utensile e arresto esatto disponibile. L’indicizzazione avviene a Z sicura. Il taglio simultaneo usa G93 e torna a G94.',
   'Scegli un utensile per file, cambio manuale o automatico. Controlla preselezione, correttori e annullamento. Per la scelta per nome, associa ogni T al nome reale, uno per riga, come <code>1=END_MILL_4</code>.',
   'Definisci senso di rotazione, velocità, arresto e attesa di avvio. Verifica secondi o millisecondi. Solo la modalità di refrigerazione scelta genera comandi.',
   'XYZ usa posizioni assolute nell’unità di uscita. Attiva solo le origini disponibili fra G54 e G59.3. Controlla cambio di piazzamento e piano. Il modo dei centri degli archi è indipendente.',
   'Imposta numero o nome del programma, numerazione, separatori, commenti, lunghezza della riga e precisione. XYZ accetta da 3 a 6 decimali. Più cifre non affinano il percorso.',
   'Ordina i blocchi di inizio e fine del programma e delle operazioni, cambio e indicizzazione. I campi ripetuti nelle altre schede modificano lo stesso comando. Se attivo, il cambio avviene alla prima selezione e a ogni variazione di utensile.',
   'Scegli un esempio e confronta %before e %after. Anteprima ed esportazione usano lo stesso motore con dati diversi.'
  ],
  syntax:'Fai clic su un comando, apri %variables e scegli l’evento. Fai clic sulla variabile per inserirla nel campo attivo. Scrivi un movimento per riga. Preparazione e cambio accettano più righe. Sotto il modello compare un possibile risultato.',
  words:'Mantieni le parentesi graffe e i nomi originali. I profili dichiarativi usano modelli di testo senza JavaScript. Se il movimento non include X o Y, il motore omette le parole corrispondenti. Un valore obbligatorio mancante blocca la generazione.',
  varHead:['Variabili','Uso nell’evento'],
  vars:[
   'Destinazione in mm. Per la ritrazione usa solo Z.',
   'A in gradi. Avanzamento in mm/min per il taglio lineare XYZ o in 1/min per il taglio simultaneo G93.',
   'Archi. Centri incrementali rispetto all’inizio o assoluti nel piano attivo. In alternativa, raggio positivo in mm per archi fino a 180°.',
   'Numero, nome e diametro in mm dell’utensile attuale negli eventi di stato dell’operazione.',
   'Utensile successivo diverso. Preferisci il blocco di preselezione, omesso in assenza di altri cambi.',
   'Correttore di lunghezza e tagliente. Il correttore impostato a 0 usa il numero T.',
   'Velocità in giri/min nel comando di velocità. Durata in s o ms nel comando di sosta.',
   'Origine del progetto e Z sicura in mm nei blocchi di stato. Il CAM calcola le ritrazioni.',
   'Nome e numero identificano il programma. Il nome dell’operazione richiede il contesto di un’operazione.'
  ],
  test:[
   'In %preview seleziona %arcs e fai clic su %freeze. In %format cambia %lineNumbers. Torna al confronto e verifica che sia cambiata solo la numerazione.',
   'Prova %linear, %toolMode e %origins. Verifica la ritrazione prima di T2 e il passaggio da G54 a G55. Prova le modalità rotative solo se abilitate.',
   'Fai clic su %save. Chiudi l’editor e seleziona esplicitamente la revisione in %post → %controller. Ricalcola le operazioni in sospeso, simula la sequenza e verifica nel programma completo la Z iniziale, i cambi, gli avanzamenti e l’arresto finale.'
  ],
  warning:'L’anteprima verifica il profilo con l’esempio scelto. La simulazione non esegue la logica di cambio, gli ingressi e le uscite o le compensazioni della macchina. Verifica il file sul controllo e segui la procedura di prova del costruttore prima di lavorare.',
  bounds:'Per riunire più piazzamenti in un file XYZ, usa la stessa revisione, abilita ogni origine e compila %setupChange. Il limite è di 20 operazioni in totale. Usa da T1 a T999 e assegna a ogni T un nome univoco per la selezione per nome. La preselezione richiede il cambio automatico.',
  guard:'In %origin usa <code>{workOffset}</code> al posto di un’origine fissa. Il CAM ha già calcolato il percorso del centro fresa. L’editor rifiuta G41/G42, coordinate fisse, espressioni e cicli come G81–G84. Imposta i commenti in %format → %comments.',
  preview:'Con %single, la prova %toolMode deve rifiutare T2. La prova %origins richiede G54, G55 e %setupChange. Questi blocchi consentono di verificare i limiti del profilo. L’anteprima del progetto mostra fino a 180 000 caratteri. Esporta il file NC per controllarne la fine.',
  revision:'La libreria locale funziona offline e contiene fino a 100 profili, inclusi gli esempi. %save crea una nuova revisione e sostituisce la precedente nell’elenco. Per conservare entrambe le revisioni nell’elenco, usa %duplicate prima di salvare e cambia il nome o la versione.',
  project:'Il file .ofcam contiene la revisione selezionata. Se viene rimossa dalla libreria, %project conserva i comandi anche su un altro computer con la libreria vuota. L’apertura del progetto non installa il profilo. Per adottare una nuova revisione, selezionala in %controller e salva di nuovo il progetto.',
  files:'Per trasferire un profilo dichiarativo, usa %export nella libreria. Il file .ofpost contiene la bozza corrente in JSON. %import apre un file .ofpost fino a 128 KiB come bozza indipendente. Controlla i comandi, esegui le prove e fai clic su %save per aggiungere il profilo all’elenco.',
  backup:'Il ripristino di un <a href="#projetos-configuracoes">backup delle impostazioni</a> che include la libreria dei post-processori sostituisce l’intero elenco locale, anche se quello importato è vuoto. I backup precedenti privi di questa sezione conservano i profili locali.',
  examples:'Gli esempi XYZ vengono installati una volta e servono per la simulazione. Per recuperare un esempio eliminato, scarica il relativo file qui sotto e importalo. Entrambi usano da G54 a G59.',
  fanuc:'file .nc con I/J incrementali in XY, T numerico, M06 e H uguale a T. Nell’esempio IS-B, 1 s produce <code>G04 P1000</code>.',
  siemens:'file .mpf in modalità nativa con G710, archi XY fino a 120° con CR positivo e sosta in secondi. Controlla <code>1=END_MILL_4</code> e <code>2=BALL_4</code> nella tabella della macchina. La selezione per nome e M6 occupano righe distinte. D1 seleziona il tagliente e D0 annulla la compensazione.',
  check:'Per provare il blocco, duplica il profilo SINUMERIK, elimina la riga di T2 in %tools e seleziona l’esempio %toolMode. L’anteprima deve segnalare che manca <code>{toolName}</code>. Ripristina la riga e verifica la presenza di <code>T="BALL_4"</code> prima di M6.',
  faultHead:['Problema','Cosa controllare'],faults:['File rifiutato','Cerchio completo o asse A rifiutato','Variabile non disponibile','Arco incompatibile','Cambio o origine rifiutati','Arresto esatto obbligatorio'],
  fixes:['Usa il file .ofpost esportato dall’editor nel formato <code>oficina-cam-post</code>, versione 1 (modelli) o 2 (CPS). Rinominare un file NC o il backup generale non lo converte in un profilo.','Per i cerchi completi usa centri IJK e un angolo massimo di 360°. Per l’asse A usa almeno 3 decimali per l’avanzamento e, nel taglio simultaneo, almeno 5 per l’angolo.','Apri %variables per l’evento corretto. Controlla maiuscole, nomi e presenza dell’utensile successivo.','Controlla piano, modalità del centro, limite angolare e conversione in rette entro la tolleranza.','Controlla origine del piazzamento, modalità di cambio, nomi e correttori distinti.','Scegli un post-processore compatibile. La maschiatura rigida è bloccata nei profili personalizzati.']
 },
 fr:{
  tutorial:'FANUC pas à pas',
  summary:'Créez un post-processeur personnalisé, comparez les commandes dans l’aperçu et conservez la révision utilisée dans chaque projet.',
  intro:'Ouvrez %post → %title. La FAO calcule le parcours. Le post-processeur reçoit les mouvements, les changements d’outil et les états de la machine et rédige le programme pour la commande numérique. La simulation montre le parcours calculé. Vérifiez aussi le fichier exporté.',
  links:['Codes des post-processeurs intégrés','Opérations par commande numérique','Exporter un programme'],
  head:['Créer une copie de travail','Réglages par onglet','Écrire un modèle de commande','Comparer et appliquer au projet','Révisions, sauvegarde et exemples','Si la génération est bloquée'],
  start:[
   'Consultez le manuel de la machine pour confirmer le modèle, les options installées, l’unité de temporisation, les origines et la procédure de changement d’outil.',
   'Dans %library, choisissez FANUC 0i-MF Plus ou SINUMERIK 828D et cliquez sur %duplicate. Pour partir du modèle XYZ générique, utilisez %new.',
   'Dans %general, donnez à la copie un nom identifiant la machine et une version. Activez seulement les fonctions vérifiées. Modifier l’extension du fichier ne change pas les commandes.'
  ],
  native:'La liste %builtIn crée un modèle XYZ modifiable. Les cycles et protections spécifiques peuvent différer de ceux du post-processeur intégré. L’original reste disponible et Mach3 demeure le choix par défaut des nouveaux projets.',
  tabHead:['Onglet','Choix et vérifications'],
  tabs:[
   'Indiquez le fabricant, le modèle, la description, la version, l’extension et les fonctions.',
   'Réglez les rapides, droites, rampes, retraits, temporisations, synchronisation et arrêt exact. Vérifiez les plans XY, XZ et YZ, l’angle maximal, les cercles complets et les hélices. Les arcs incompatibles peuvent devenir des segments de droite si la conversion est activée et validée.',
   'Réglez les lettres et la précision. Le quatrième axe physique tourne autour de X et exige une machine compatible, G54, un outil et la prise en charge de l’arrêt exact. L’indexation a lieu à Z de sécurité. La coupe simultanée utilise G93 puis revient à G94.',
   'Choisissez un outil par fichier, un changement manuel ou automatique. Vérifiez la présélection, les correcteurs et leur annulation. Pour la sélection par nom, associez chaque T à son nom réel, un par ligne, comme <code>1=END_MILL_4</code>.',
   'Indiquez le sens, la vitesse, l’arrêt et le délai de démarrage. Vérifiez les secondes ou millisecondes. Seul le mode d’arrosage choisi émet des commandes.',
   'XYZ utilise des positions absolues dans l’unité de sortie. Autorisez uniquement les origines disponibles de G54 à G59.3. Vérifiez les changements de montage et de plan. Le mode des centres d’arc est indépendant.',
   'Réglez le numéro ou nom du programme, la numérotation, les séparateurs, les commentaires, la longueur de ligne et la précision. XYZ accepte de 3 à 6 décimales. Des chiffres en plus n’affinent pas le parcours.',
   'Organisez les blocs de début et de fin du programme et des opérations, les changements et les indexations. Les champs répétés dans plusieurs onglets modifient la même commande. Si activé, le changement a lieu à la première sélection et à chaque nouvel outil.',
   'Choisissez un exemple et comparez %before et %after. L’aperçu et l’export utilisent le même moteur avec des données différentes.'
  ],
  syntax:'Cliquez sur une commande, ouvrez %variables et sélectionnez l’événement. Cliquez sur la variable pour l’insérer dans le champ actif. Écrivez un mouvement par ligne. Les événements de préparation et de changement acceptent plusieurs lignes. Un exemple de résultat figure sous le modèle.',
  words:'Conservez les accolades et l’orthographe d’origine. Les profils déclaratifs utilisent des modèles de texte sans JavaScript. Si un mouvement ne comporte pas X ou Y, le moteur omet les mots correspondants. L’absence d’une valeur obligatoire bloque la génération.',
  varHead:['Variables','Utilisation dans l’événement'],
  vars:[
   'Destination en mm. Pour le retrait, utilisez uniquement Z.',
   'A en degrés. Avance en mm/min en coupe linéaire XYZ ou en 1/min en coupe simultanée G93.',
   'Arcs. Centres relatifs au point de départ ou absolus dans le plan actif. Autre possibilité, rayon positif en mm pour des arcs jusqu’à 180°.',
   'Numéro, nom et diamètre en mm de l’outil courant dans les événements d’état de l’opération.',
   'Prochain outil différent. Préférez le bloc de présélection, omis en l’absence de changement ultérieur.',
   'Correcteur de longueur et arête. La valeur 0 du correcteur reprend le numéro T.',
   'Vitesse en tr/min dans la commande de vitesse. Durée en s ou ms dans la commande de temporisation.',
   'Origine du projet et Z de sécurité en mm dans les blocs d’état. La FAO calcule les retraits.',
   'Le nom et le numéro identifient le programme. Le nom de l’opération demande le contexte d’une opération.'
  ],
  test:[
   'Dans %preview, choisissez %arcs et cliquez sur %freeze. Dans %format, modifiez %lineNumbers. Revenez à la comparaison et vérifiez que seule la numérotation a changé.',
   'Testez %linear, %toolMode et %origins. Vérifiez le retrait avant T2 et le passage de G54 à G55. Testez uniquement les modes rotatifs activés.',
   'Cliquez sur %save. Fermez l’éditeur et choisissez explicitement la révision dans %post → %controller. Recalculez les opérations en attente, simulez la séquence et vérifiez dans le programme complet le premier Z, les changements, les avances et l’arrêt final.'
  ],
  warning:'L’aperçu vérifie le profil avec l’exemple choisi. La simulation n’exécute ni la logique de changement, ni les entrées et sorties, ni les compensations de la machine. Vérifiez le fichier sur la commande et suivez la procédure d’essai du constructeur avant d’usiner.',
  bounds:'Pour réunir plusieurs montages dans un fichier XYZ, utilisez la même révision, activez chaque origine et remplissez %setupChange. La limite est de 20 opérations au total. Utilisez T1 à T999 et attribuez un nom unique à chaque T pour la sélection par nom. La présélection exige un changement automatique.',
  guard:'Dans %origin, utilisez <code>{workOffset}</code> à la place d’une origine fixe. La FAO a déjà calculé la trajectoire du centre de la fraise. L’éditeur refuse G41/G42, les coordonnées fixes, les expressions et les cycles tels que G81–G84. Réglez les commentaires dans %format → %comments.',
  preview:'Avec %single, le test %toolMode doit refuser T2. Le test %origins exige G54, G55 et %setupChange. Ces blocages permettent de vérifier les limites du profil. L’aperçu du projet affiche jusqu’à 180 000 caractères. Exportez le fichier CN pour en vérifier la fin.',
  revision:'La bibliothèque locale fonctionne hors ligne et accepte jusqu’à 100 profils, exemples compris. %save crée une nouvelle révision et remplace la précédente dans la liste. Pour conserver les deux dans la liste, choisissez %duplicate avant d’enregistrer et changez le nom ou la version.',
  project:'Le fichier .ofcam contient la révision choisie. Si elle disparaît de la bibliothèque, %project conserve les commandes, même sur un autre ordinateur dont la bibliothèque est vide. Ouvrir le projet n’installe pas le profil. Pour adopter une autre révision, sélectionnez-la sous %controller et enregistrez de nouveau le projet.',
  files:'Pour transférer un profil déclaratif, utilisez %export dans la bibliothèque. Le fichier .ofpost contient le brouillon actuel au format JSON. %import ouvre un fichier .ofpost de 128 Kio au maximum dans un brouillon distinct. Vérifiez les commandes, effectuez les tests et cliquez sur %save pour ajouter le profil à la liste.',
  backup:'Restaurer une <a href="#projetos-configuracoes">sauvegarde des réglages</a> contenant la bibliothèque de post-processeurs remplace toute la liste locale, même si la liste importée est vide. Les sauvegardes anciennes sans cette section préservent les profils locaux.',
  examples:'Les exemples XYZ sont installés une fois et servent à la simulation. Pour récupérer un exemple supprimé, téléchargez le fichier correspondant ci-dessous et importez-le. Tous deux utilisent G54 à G59.',
  fanuc:'fichier .nc avec I/J incrémentaux en XY, T numérique, M06 et H égal à T. Dans cet exemple IS-B, 1 s donne <code>G04 P1000</code>.',
  siemens:'fichier .mpf en mode natif avec G710, arcs XY de 120° au plus avec CR positif et temporisation en secondes. Vérifiez <code>1=END_MILL_4</code> et <code>2=BALL_4</code> dans la table de la machine. La sélection par nom et M6 figurent sur des lignes distinctes. D1 sélectionne l’arête et D0 annule la correction.',
  check:'Pour tester le blocage, dupliquez le profil SINUMERIK, supprimez la ligne de T2 dans %tools et choisissez l’exemple %toolMode. L’aperçu doit signaler que <code>{toolName}</code> manque. Rétablissez la ligne puis vérifiez que <code>T="BALL_4"</code> précède M6.',
  faultHead:['Symptôme','Vérifications'],faults:['Fichier refusé','Cercle complet ou axe A refusé','Variable indisponible','Arc incompatible','Changement ou origine refusé','Arrêt exact requis'],
  fixes:['Utilisez le fichier .ofpost exporté par l’éditeur au format <code>oficina-cam-post</code>, version 1 (modèles) ou 2 (CPS). Renommer un fichier CN ou une sauvegarde des réglages ne le convertit pas en profil.','Pour les cercles complets, utilisez des centres IJK et un angle maximal de 360°. Pour l’axe A, prévoyez au moins 3 décimales pour l’avance et, en coupe simultanée, au moins 5 pour l’angle.','Ouvrez %variables pour le bon événement. Vérifiez la casse, les noms et la présence d’un outil suivant.','Vérifiez le plan, le mode du centre, la limite angulaire et la conversion en droites dans la tolérance.','Vérifiez l’origine du montage, le mode de changement, les noms et les correcteurs distincts.','Choisissez un post-processeur compatible. Le taraudage rigide est bloqué dans les profils personnalisés.']
 }
};
