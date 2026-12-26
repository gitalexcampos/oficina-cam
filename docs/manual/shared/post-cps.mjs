import {translateText} from '../../../src/i18n/i18n.js';
import {retractText} from '../../../src/i18n/retract-text.js';
import {cpsEditorText} from '../../../src/postprocessors/cps-editor.js';
import {customEditorText} from '../../../src/postprocessors/custom-editor-i18n.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {nativeRetractMethods} from '../../../src/postprocessors/safe-retract.js';

// Keep the in-app labels and native return choices in sync. The separate
// table below describes the four tested scripts, not their native namesakes.
export function postCpsLinks(lang){
 const d=copy[lang];
 return '<p><a href="#pos-editor-cps">'+d.title+'</a> · <a href="#pos-editor-cps-xyz">'+d.matrix+'</a> · '+
  '<a href="#pos-editor-retracoes">'+retractText('title',lang)+'</a></p>';
}
export function postCpsSections(lang){
 const d=copy[lang],t=customEditorText(lang),c=cpsEditorText(lang),r=k=>retractText(k,lang);
 const ui=s=>translateText(s,lang);
 const labels={
  post:ui('Pós-processar'),controller:ui('Controlador'),coolant:ui('Refrigeração'),
  method:r('strategy'),clearance:r('clearance'),measure:r('measure'),end:r('end'),
  dialect:c('dialect'),source:c('source'),properties:c('properties'),run:c('run'),
  notices:c('title'),review:c('review'),original:c('original')
 };
 const rich=s=>s.replace(/%([a-zA-Z]+)/g,(_,key)=>'<strong>'+(labels[key]??t(key))+'</strong>');
 const p=s=>'<p>'+rich(s)+'</p>';
 const table=(heads,rows)=>'<table><thead><tr>'+heads.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(([first,...cells])=>'<tr><th scope="row">'+first+'</th>'+cells.map(s=>'<td>'+rich(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const native=method=>postProcessors.filter(post=>nativeRetractMethods(post.id).includes(method)).map(post=>post.name).join(', ');
 const height='%clearance',flood='%flood (M8)',both=flood+' · %mist (M7)';
 return '<h2 id="pos-editor-cps">'+d.title+'</h2>'+
  p(d.about)+'<ol>'+d.steps.map(s=>'<li>'+rich(s)+'</li>').join('')+'</ol>'+
  p(d.storage)+'<p class="note">'+rich(d.notices)+'</p>'+p(d.limits)+
  '<h2 id="pos-editor-cps-xyz">'+d.matrix+'</h2>'+p(d.tested)+
  table([ui('Controlador'),r('strategy'),t('toolMode'),t('arcs')+' XY',ui('Refrigeração')],[
   ['Estlcam',height,d.single+' · G54','≤ 180°',flood],
   ['GRBL',height+' / G28',d.single+' · T1–T255','≤ 180°',flood],
   ['UCCNC',height+' / G53 Z','M6 · G43 · T = H (1–96)','≤ 90°',both],
   ['Mach3Mill',height+' / G53 Z → XY','M6 · G43 · T = H (1–255)','≤ 180°',both]
  ])+p(d.arcs)+p(d.tools)+p(d.water)+
  '<p class="warning">'+rich(d.est)+' '+c('estPause')+'</p>'+
  '<h2 id="pos-editor-retracoes">'+r('title')+'</h2>'+p(d.setup)+
  table([r('strategy'),d.use],[
   [height,d.height],
   ['G53',r('notice')+' '+d.park],
   ['G28',r('controller')+' '+d.stored]
  ])+
  p(d.native+' · G53 — '+native('G53')+'. G28 — '+native('G28')+'.')+
  p(r('limited')+' '+d.confirm)+'<p class="warning"><strong>GRBL .cps · G28</strong> — '+c('liveReturn')+'</p>'+
  p('%measure — '+r('zeroHint')+' '+r('unmeasured'))+p(d.end+' '+r('startNote'))+
  '<p class="note">'+r('note')+' '+c('verify')+'</p>';
}

const copy={
 tr:{
  title:'Fusion .cps dosyasını içe aktarma ve sınama (deneysel)',
  about:'Görsel düzenleyici bildirim temelli şablonlar oluşturur. Fusion betiği kullanmak için güvenilir bir .cps dosyasını içe aktarın. Oficina CAM, Fusion API işlevlerinin bir bölümünü yerel QuickJS ortamında, tarayıcı ve işletim sisteminden yalıtılmış olarak çalıştırır. NC dosyası betiğin özgün çıktısıdır. Doğrulayıcı, komutları eklemeden, taşımadan veya düzeltmeden tam bir kopyayı inceler.',
  steps:[
   'Önce %post → %title → %import yolunu izleyin. En fazla 512 KiB boyutunda UTF-8 .cps dosyası seçin. %source ve %properties alanlarını inceleyin. %general sekmesinde önerilen %dialect seçeneğini doğrulayın. Dosya adı tek başına uyumluluğu göstermez.',
   '%preview sekmesinde doğru, yay ve delme örneklerini çalıştırın. Yeniden açtığınız profil için %run kullanın. Bir özelliği değiştirmeden önce %freeze komutuyla iki çıktıyı karşılaştırın. T2 geçişini yalnızca takım değiştirmeyi destekleyen profilde sınayın.',
   '%save ile kaydedip %post → %controller altında o sürümü seçin. Projeyi gerçek takım ve iş parçası sıfırı ile önizleyin. Bir .ofcam dosyasını açmak betiği çalıştırmaz.'
  ],
  storage:'%original özgün kaynağı verir. Özellikleri de saklamak için %export ile sürüm 2 .ofpost oluşturun (en çok 2 MiB). .ofcam dosyası seçilen sürümü kütüphaneden silinse bile korur. Bildirim temelli profiller sürüm 1 olarak kalır.',
  notices:'%notices → %review bölümünü açın. Başlangıç koşulları veya M98 P123 gibi doğrulanmamış makrolar için uyarı çıkabilir. CPS çıktısı için onay listesi yoktur. Eksik işlev, farklı hareket, yanlış ilerleme veya güvensiz geri dönüş çıktıyı engeller. Tekrar denemeden önce belirtilen satırı inceleyin.',
  limits:'Her çalıştırmada en çok 100.000 hareket olayı, 250.000 satır ve 8 MiB çıktı üretilebilir. Betik için doğrulanmış birim, mutlak koordinatlar ve delmede açık hareketler kullanın. CPS çıktısı yalnızca XYZ ile sınırlıdır.',
  matrix:'Denenen Fusion XYZ profilleri',
  tested:'Yazılım testlerinde Autodesk özgün sürüm 44253, tek XYZ kurulumu ve program başına tek iş parçası sıfırı kullanıldı. Sürüm veya ayar değiştiğinde yeniden sınayın. İki CAM yazılımı aynı post işlemciyi kullansa bile farklı yollar üretebilir.',
  single:'Dosya başına bir takım',
  arcs:'İlk ayar doğrusal parçalardır. XY düzleminde artımlı I/J ile G2/G3 için %general → %arcs seçin. Yön, merkez, uç noktalar ve tüm yay boyunca sapma denetlenir. Yuvarlamada yalnızca kalan tolerans kullanılabilir. Bağlama elemanları varken bu pay kapatılır. Helisler G1 olarak kalır. Bir yay reddedilirse %arcs seçeneğini kapatıp yeni önizlemeyi inceleyin.',
  tools:'Her işlem takım tipini ve bilinen ölçüleri verir. Ø6 küresel frezenin köşe yarıçapı 3 mm, düz frezeninki sıfırdır. GRBL için T yalnızca takımı tanımlar. GRBL ve Estlcam tam duruş gerektiren işlemleri reddeder.',
  water:'%post → %coolant başlangıçta kapalıdır. Etkinleştirirseniz fiziksel çıkışları ve son M9 dâhil betik komutlarını kontrol edin.',
  est:'Estlcam .cps aynı takımla arada M5 olmadan M00 komutunu tekrarlayabilir. Takımı yerinde bırakın. Korumalı yandan çıkış gerektiren kırlangıç kuyruğu için <a href="#gcode-estlcam">yerleşik Estlcam</a> kullanın.',
  setup:'%post içinde bu çıktı için %method seçin. Kayıtlı profil değişmez. İlk hızlı XY hareketinden önce ve takım değişiminden sonra sıfırı, telafileri ve takım ucunun parça ve bağlama elemanları üzerindeki gerçek yüksekliğini doğrulayın.',
  use:'Kullanım ve kontroller',
  height:'İş parçası sıfırına göre güvenli Z değerini kullanır. Varsa ilk seçimdir. Tezgâh Z ölçümü gerekmez. Bu seçeneği sunmayan betikler kendi geri çekilme yöntemlerini belirleyebilir.',
  park:'Tezgâhı referansa gönderin ve hareket sınırlarını girin. Mach3Mill .cps ayrıca XY sınırları ve park konumu ister. UCCNC yalnızca Z yönünde geri döner.',
  stored:'Oficina CAM bu konumu ayarlamaz. Hangi eksenlerin hareket ettiğini ve yol boyunca boşluğu doğrulayın.',
  native:'Yerleşik post işlemcilerde ek dönüşler',
  confirm:'Yerleşik post işlemcilerde G53 veya G28 kullanmadan önce referanslamayı ve boşluğu onaylayın. Seçenek yoksa planlanan geri çekilmeyi koruyun. Yerleşik Estlcam, Z yükselmeden önce yandan çıkışı korur.',
  end:'Uyumlu yerleşik post işlemcilerde %end ile son XY konumunda kalın, ilk XY noktasına dönün veya XY park konumu tanımlıysa G53 ile park edin.'
 },
 pl:{
  title:'Importowanie i testowanie pliku .cps z Fusion (eksperymentalne)',
  about:'Edytor wizualny tworzy szablony deklaratywne. Aby użyć skryptu Fusion, zaimportuj zaufany plik .cps. Oficina CAM uruchamia część funkcji API Fusion lokalnie w środowisku QuickJS, w izolacji od przeglądarki i systemu operacyjnego. Plik NC jest oryginalnym wyjściem skryptu. Weryfikator sprawdza pełną kopię, nie dodając, nie przestawiając ani nie poprawiając poleceń.',
  steps:[
   'Najpierw przejdź ścieżką %post → %title → %import. Wybierz plik .cps w UTF-8 o rozmiarze najwyżej 512 KiB. Przejrzyj pola %source i %properties. Na karcie %general potwierdź sugerowaną opcję %dialect. Sama nazwa pliku nie świadczy o zgodności.',
   'Na karcie %preview uruchom przykłady odcinka prostego, łuku i wiercenia. Dla ponownie otwartego profilu użyj %run. Przed zmianą właściwości użyj polecenia %freeze i porównaj oba wyniki. Przejście na T2 testuj tylko w profilu obsługującym wymianę narzędzia.',
   'Zapisz przyciskiem %save i wybierz tę wersję w %post → %controller. Obejrzyj podgląd projektu z rzeczywistym narzędziem i bazą przedmiotu. Otwarcie pliku .ofcam nie uruchamia skryptu.'
  ],
  storage:'%original zwraca oryginalne źródło. Aby zachować także właściwości, utwórz przez %export plik .ofpost w wersji 2 (najwyżej 2 MiB). Plik .ofcam zachowuje wybraną wersję, nawet jeśli zostanie ona usunięta z biblioteki. Profile deklaratywne pozostają w wersji 1.',
  notices:'Otwórz sekcję %notices → %review. Ostrzeżenie może dotyczyć warunków początkowych lub niezweryfikowanych makr, takich jak M98 P123. Dla wyjścia CPS nie ma listy potwierdzeń. Brakująca funkcja, rozbieżny ruch, błędny posuw lub niebezpieczny powrót blokują wyjście. Przed ponowną próbą sprawdź wskazany wiersz.',
  limits:'Każde uruchomienie może wygenerować najwyżej 100.000 zdarzeń ruchu, 250.000 wierszy i 8 MiB wyjścia. Używaj jednostki zweryfikowanej dla skryptu, współrzędnych absolutnych i jawnych ruchów przy wierceniu. Wyjście CPS jest ograniczone do XYZ.',
  matrix:'Przetestowane profile XYZ z Fusion',
  tested:'W testach oprogramowania użyto oryginałów Autodesk w wersji 44253, jednej konfiguracji XYZ i jednej bazy przedmiotu na program. Po zmianie wersji lub ustawień przetestuj ponownie. Dwa programy CAM mogą wygenerować różne ścieżki narzędzia nawet z tym samym postprocesorem.',
  single:'Jedno narzędzie na plik',
  arcs:'Ustawieniem początkowym są odcinki proste. Aby uzyskać G2/G3 z przyrostowymi I/J w płaszczyźnie XY, wybierz %general → %arcs. Sprawdzane są kierunek, środek, punkty końcowe i odchyłka na całym łuku. Zaokrąglanie może wykorzystać tylko pozostałą tolerancję. Gdy są mocowania, ten zapas jest wyłączany. Spirale pozostają w G1. Jeśli łuk zostanie odrzucony, wyłącz opcję %arcs i sprawdź nowy podgląd.',
  tools:'Każda operacja podaje typ narzędzia i znane wymiary. Frez kulowy Ø6 ma promień naroża 3 mm, a frez walcowo-czołowy – zero. W GRBL T jedynie identyfikuje narzędzie. GRBL i Estlcam odrzucają operacje wymagające zatrzymania dokładnego.',
  water:'%post → %coolant jest początkowo wyłączone. Jeśli je włączysz, sprawdź fizyczne wyjścia i polecenia skryptu, w tym końcowe M9.',
  est:'Estlcam .cps może powtórzyć polecenie M00 z tym samym narzędziem bez M5 pomiędzy. Zostaw narzędzie na miejscu. Dla jaskółczego ogona wymagającego chronionego wyjścia bokiem użyj <a href="#gcode-estlcam">wbudowanego postprocesora Estlcam</a>.',
  setup:'W %post wybierz %method dla tego wyjścia. Zapisany profil się nie zmienia. Przed pierwszym ruchem szybkim w XY i po wymianie narzędzia sprawdź zero, korekcje oraz rzeczywistą wysokość wierzchołka narzędzia nad częścią i mocowaniami.',
  use:'Zastosowanie i kontrole',
  height:'Używa bezpiecznej wartości Z względem zera przedmiotu. Jeśli jest dostępna, jest wyborem początkowym. Nie wymaga pomiaru Z maszyny. Skrypty, które nie oferują tej opcji, mogą określać własną metodę wycofania.',
  park:'Zbazuj maszynę i wpisz granice przejazdu. Mach3Mill .cps wymaga też granic XY i pozycji parkowania. UCCNC wraca tylko w kierunku Z.',
  stored:'Oficina CAM nie ustawia tej pozycji. Sprawdź, które osie się poruszają, i potwierdź prześwit na całej drodze.',
  native:'Dodatkowe powroty we wbudowanych postprocesorach',
  confirm:'We wbudowanych postprocesorach przed użyciem G53 lub G28 potwierdź bazowanie i prześwit. Jeśli opcji nie ma, zachowaj zaplanowane wycofanie. Wbudowany postprocesor Estlcam zachowuje wyjście bokiem, zanim Z się podniesie.',
  end:'W zgodnych wbudowanych postprocesorach opcja %end pozwala pozostać w ostatniej pozycji XY, wrócić do pierwszego punktu XY lub zaparkować przez G53, jeśli zdefiniowano pozycję parkowania XY.'
 },
 pt:{
  title:'Importar e testar um .cps do Fusion (experimental)',
  about:'O editor visual cria modelos declarativos. Para aproveitar um script do Fusion, importe um .cps de confiança. O Oficina CAM executa uma parte da API do Fusion localmente, com o QuickJS isolado do navegador e do sistema. O arquivo NC é a saída original do script. O verificador examina uma cópia completa, sem inserir, reordenar ou corrigir comandos.',
  steps:[
   'Abra %post → %title → %import e escolha um .cps em UTF-8 de até 512 KiB. Leia %source e confira %properties. Em %general, confirme o %dialect sugerido. Só o nome do arquivo não garante compatibilidade.',
   'Em %preview, teste uma reta, arcos e furação. Ao reabrir um cadastro, use %run. Use %freeze antes de alterar uma propriedade e compare as duas saídas. Confira a troca para T2 apenas em um perfil com troca de ferramenta.',
   'Clique em %save e selecione a revisão em %post → %controller. Confira a prévia do projeto, com a ferramenta e a origem reais. Abrir um .ofcam não executa o script.'
  ],
  storage:'%original recupera o código-fonte. Para levar também as propriedades, use %export e guarde o .ofpost de versão 2 (até 2 MiB). O .ofcam mantém a revisão escolhida, mesmo que o cadastro seja excluído. Os perfis declarativos continuam na versão 1.',
  notices:'Abra %notices → %review. Um aviso pode indicar uma condição inicial a conferir ou uma macro como M98 P123 cujo efeito não foi verificado. Não há lista de confirmações obrigatória para o CPS. Função ausente, movimento divergente, avanço errado ou retorno inseguro bloqueiam a saída. Confira a linha indicada antes de repetir o teste.',
  limits:'Cada execução admite até 100.000 eventos de movimento, 250.000 linhas e 8 MiB de saída. Use a unidade validada para o script, coordenadas absolutas e furação por movimentos explícitos. A exportação com CPS é limitada a XYZ.',
  matrix:'Perfis XYZ do Fusion testados',
  tested:'Os testes de software usaram os originais da Autodesk na revisão 44253, com uma configuração XYZ e uma origem por programa. Outra revisão ou propriedade exige um novo teste. Dois CAMs podem calcular percursos diferentes com o mesmo pós.',
  single:'Uma ferramenta por arquivo',
  arcs:'O padrão usa retas. Ative %general → %arcs para enviar G2/G3 em XY com I/J incrementais. A validação considera sentido, centro, extremos e desvio ao longo do arco. O arredondamento só pode usar a tolerância restante e essa margem não se aplica com fixadores. As hélices continuam em G1. Se um arco falhar, desative %arcs e confira a nova prévia.',
  tools:'Cada operação informa ao script o tipo de fresa e as medidas disponíveis. Em uma esférica Ø6, o raio de canto é 3 mm. Em uma fresa de topo reto é zero. No GRBL, T só identifica a ferramenta. GRBL e Estlcam não aceitam operações que exigem parada exata.',
  water:'Em %post → %coolant, o padrão é desligado. Se ativar a refrigeração, confira a saída física e a sequência do script, incluindo M9 no fim.',
  est:'O Estlcam .cps pode repetir M00 com a mesma ferramenta, sem M5 intermediário. Mantenha a fresa instalada. Para rabo de andorinha com saída lateral protegida, use o <a href="#gcode-estlcam">Estlcam nativo</a>.',
  setup:'Em %post, escolha %method para esta exportação. A escolha não altera o cadastro. Antes do primeiro rápido XY e após uma troca, confirme a origem, os corretores e a altura real da ponta acima da peça e dos fixadores.',
  use:'Quando usar e o que conferir',
  height:'Usa o Z seguro em relação à origem da peça. É o padrão quando disponível. Dispensa o Z de máquina. Um script sem essa opção pode usar a estratégia que ele próprio define.',
  park:'Referencie a máquina e cadastre os limites de curso. No .cps do Mach3Mill, informe também os limites e o estacionamento XY. O UCCNC retorna só em Z.',
  stored:'O Oficina CAM não grava essa posição. Confira os eixos envolvidos e a folga de todo o trajeto.',
  native:'Retornos adicionais dos pós nativos',
  confirm:'Nos pós nativos, confirme o referenciamento e a folga antes de usar G53 ou G28. Se a opção estiver indisponível, mantenha a retração planejada. O Estlcam nativo preserva a saída lateral antes de subir o Z.',
  end:'Nos pós nativos compatíveis, %end permite manter o XY final, voltar ao primeiro XY ou estacionar com G53 se a posição XY estiver cadastrada.'
 },
 en:{
  title:'Import and test a Fusion .cps file (experimental)',
  about:'The visual editor builds declarative templates. To use a Fusion script, import a trusted .cps file. Oficina CAM supports part of the Fusion API and runs the script locally in QuickJS, isolated from browser and system APIs. The script writes the NC file. The verifier checks a complete copy without adding, reordering or repairing commands.',
  steps:[
   'Open %post → %title → %import and select a UTF-8 .cps file up to 512 KiB. Read %source and check %properties. Under %general, verify the suggested %dialect. The file name alone cannot establish compatibility.',
   'Under %preview, test a line, arcs and drilling. When reopening a saved profile, choose %run. Choose %freeze before changing a property and compare both outputs. Test a change to T2 only with a profile that supports tool changes.',
   'Choose %save, then select the revision in %post → %controller. Preview the project with the actual tool and work offset. Opening an .ofcam project does not run the script.'
  ],
  storage:'%original retrieves the source. Choose %export to keep the properties with it in a version 2 .ofpost file (up to 2 MiB). The .ofcam project retains the selected revision even if it is deleted from the library. Declarative profiles still use version 1.',
  notices:'Expand %notices → %review. A notice may flag a starting condition or an unverified macro such as M98 P123. CPS downloads do not require a checklist. A missing function, conflicting move, wrong feed or unsafe return blocks output. Check the indicated line before trying again.',
  limits:'Each run allows up to 100,000 motion events, 250,000 lines and 8 MiB of output. Use a unit validated for the script, absolute coordinates and explicit drilling moves. CPS export is limited to XYZ.',
  matrix:'Tested Fusion XYZ profiles',
  tested:'Software tests used the original Autodesk posts at revision 44253 with one XYZ setup and one work offset per program. Retest other revisions and settings. Different CAM systems can calculate different toolpaths for the same post.',
  single:'One tool per file',
  arcs:'The default is linear segments. Enable %general → %arcs to send XY G2/G3 moves with incremental I/J. Verification checks direction, center, endpoints and deviation throughout the arc. Rounding may use only the remaining tolerance. This allowance is disabled with fixtures. Helices still use G1. If an arc fails, turn off %arcs and inspect the new preview.',
  tools:'Each operation supplies the cutter type and available dimensions. A Ø6 ball mill reports a 3 mm corner radius. A flat end mill reports zero. On GRBL, T only identifies the tool. GRBL and Estlcam do not accept operations requiring exact stop.',
  water:'Under %post → %coolant, the default is off. If enabled, verify the physical outputs and check the script’s commands, including M9 at the end.',
  est:'The Estlcam .cps may repeat M00 for the same cutter without an intervening M5. Leave the tool installed. For dovetails requiring a protected side exit, use the <a href="#gcode-estlcam">native Estlcam post</a>.',
  setup:'In %post, choose the %method for this export. The saved profile stays unchanged. Before the first XY rapid and after tool changes, verify the work offset, compensation and actual tip clearance above the work and clamps.',
  use:'When to use it and what to check',
  height:'Uses safe Z relative to work zero. This is the default when available. No machine Z measurement is required. A script without this option may define its own retract method.',
  park:'Home the machine and enter travel limits. The Mach3Mill .cps also needs XY limits and parking coordinates. UCCNC returns Z only.',
  stored:'Oficina CAM never sets this position. Check which axes move and confirm clearance along the entire route.',
  native:'Additional returns for built-in posts',
  confirm:'For native posts, confirm homing and clearance before using G53 or G28. If the option is unavailable, keep the planned retract. Native Estlcam preserves the side exit before raising Z.',
  end:'On compatible built-in posts, %end lets you retain the final XY, return to the first XY or park using G53 if XY parking coordinates are configured.'
 },
 es:{
  title:'Importar y probar un archivo .cps de Fusion (experimental)',
  about:'El editor visual crea plantillas declarativas. Para usar un script de Fusion, importe un .cps de confianza. Oficina CAM admite parte de la API de Fusion y ejecuta el script localmente en QuickJS, aislado de las API del navegador y del sistema. El script escribe el archivo NC. El verificador revisa una copia completa sin agregar, reordenar ni corregir instrucciones.',
  steps:[
   'Abra %post → %title → %import y elija un .cps en UTF-8 de hasta 512 KiB. Lea %source y revise %properties. En %general, compruebe el %dialect sugerido. El nombre del archivo por sí solo no garantiza la compatibilidad.',
   'En %preview, pruebe una recta, arcos y taladrado. Al volver a abrir un perfil, pulse %run. Use %freeze antes de modificar una propiedad y compare las dos salidas. Pruebe el cambio a T2 solo con un perfil que admita cambios de herramienta.',
   'Pulse %save y elija la revisión en %post → %controller. Revise la vista previa del proyecto con la herramienta y el origen reales. Abrir un .ofcam no ejecuta el script.'
  ],
  storage:'%original recupera el código fuente. Use %export para incluir las propiedades en un .ofpost de versión 2 (hasta 2 MiB). El .ofcam conserva la revisión seleccionada aunque se elimine de la biblioteca. Los perfiles declarativos siguen usando la versión 1.',
  notices:'Despliegue %notices → %review. Un aviso puede indicar una condición inicial o una macro sin verificar, como M98 P123. No hay que marcar una lista para descargar el programa CPS. Una función ausente, un movimiento distinto del previsto, un avance incorrecto o un retorno inseguro bloquean la salida. Compruebe la línea indicada y repita la prueba.',
  limits:'Cada ejecución admite hasta 100.000 eventos de movimiento, 250.000 líneas y 8 MiB de salida. Use una unidad validada para el script, coordenadas absolutas y movimientos explícitos de taladrado. La exportación con CPS se limita a XYZ.',
  matrix:'Perfiles XYZ de Fusion probados',
  tested:'Las pruebas de software utilizaron los originales de Autodesk de la revisión 44253, con una configuración XYZ y un origen por programa. Repita las pruebas si cambia la revisión o los ajustes. Distintos sistemas CAM pueden calcular trayectorias diferentes con el mismo posprocesador.',
  single:'Una herramienta por archivo',
  arcs:'Por defecto se usan segmentos rectos. Active %general → %arcs para enviar G2/G3 en XY con I/J incrementales. Se comprueban sentido, centro, extremos y desviación a lo largo del arco. El redondeo solo puede usar la tolerancia restante. Con elementos de sujeción se desactiva este margen. Las hélices siguen usando G1. Si un arco falla, desactive %arcs y revise la nueva vista previa.',
  tools:'Cada operación proporciona el tipo de fresa y las dimensiones disponibles. Una fresa esférica de Ø6 indica un radio de esquina de 3 mm. Una de punta plana indica cero. En GRBL, T solo identifica la herramienta. GRBL y Estlcam no admiten operaciones que exigen parada exacta.',
  water:'En %post → %coolant, el valor inicial es desactivado. Si activa la refrigeración, compruebe las salidas físicas y las instrucciones del script, incluido M9 al final.',
  est:'El .cps de Estlcam puede repetir M00 con la misma herramienta sin un M5 intermedio. Mantenga la fresa instalada. Para colas de milano con salida lateral protegida, use el <a href="#gcode-estlcam">Estlcam nativo</a>.',
  setup:'En %post, elija %method para esta exportación. El perfil guardado no cambia. Antes del primer rápido XY y después de un cambio, compruebe el origen, las compensaciones y la altura real de la punta por encima de la pieza y las fijaciones.',
  use:'Cuándo usarla y qué comprobar',
  height:'Usa el Z seguro respecto al cero de pieza. Es el valor inicial cuando está disponible. No exige medir el Z de máquina. Un script sin esta opción puede definir su propia retracción.',
  park:'Referencie la máquina e introduzca los límites de recorrido. El .cps de Mach3Mill también necesita los límites y la posición de estacionamiento XY. UCCNC solo retorna en Z.',
  stored:'Oficina CAM no graba esta posición. Compruebe qué ejes se mueven y el espacio libre en todo el recorrido.',
  native:'Retornos adicionales de los posprocesadores nativos',
  confirm:'En los nativos, confirme el referenciado y la holgura antes de usar G53 o G28. Si la opción no está disponible, conserve la retracción prevista. Estlcam nativo mantiene la salida lateral antes de subir Z.',
  end:'En los nativos compatibles, %end permite mantener el XY final, volver al primer XY o estacionar con G53 si se ha configurado la posición XY.'
 },
 de:{
  title:'Fusion-Dateien im Format .cps importieren und testen (experimentell)',
  about:'Im visuellen Editor erstellen Sie deklarative Vorlagen. Für ein Fusion-Skript importieren Sie eine vertrauenswürdige .cps-Datei. Oficina CAM unterstützt einen Teil der Fusion-API und führt das Skript lokal in QuickJS aus, getrennt von Browser- und Systemschnittstellen. Das Skript schreibt die NC-Datei. Die Prüfung erfolgt an einer vollständigen Kopie, ohne Befehle einzufügen, umzustellen oder zu korrigieren.',
  steps:[
   'Wählen Sie %post → %title → %import und öffnen Sie eine .cps-Datei in UTF-8 bis 512 KiB. Prüfen Sie %source und %properties. Kontrollieren Sie unter %general die Auswahl für %dialect. Der Dateiname allein belegt keine Kompatibilität.',
   'Testen Sie unter %preview Geraden, Kreisbögen und Bohrungen. Nach erneutem Öffnen eines Profils wählen Sie %run. Wählen Sie vor dem Ändern einer Eigenschaft %freeze und vergleichen Sie beide Ausgaben. Testen Sie einen Wechsel auf T2 nur mit einem dafür geeigneten Profil.',
   'Klicken Sie auf %save und wählen Sie unter %post → %controller die gespeicherte Fassung. Prüfen Sie die Projektvorschau mit dem tatsächlichen Werkzeug und Nullpunkt. Beim Öffnen einer .ofcam-Datei wird das Skript nicht ausgeführt.'
  ],
  storage:'%original liefert den Quelltext. Mit %export speichern Sie auch die Eigenschaften als .ofpost der Version 2 (bis 2 MiB). Die .ofcam-Datei behält die gewählte Fassung auch nach dem Löschen aus der Bibliothek. Deklarative Profile verwenden weiterhin Version 1.',
  notices:'Öffnen Sie %notices → %review. Hinweise betreffen etwa Startbedingungen oder ein ungeprüftes Makro wie M98 P123. Für den CPS-Download ist keine Checkliste erforderlich. Fehlende Funktionen, abweichende Bewegungen, falsche Vorschübe oder unsichere Rückzüge sperren die Ausgabe. Prüfen Sie die angegebene Zeile vor dem nächsten Test.',
  limits:'Pro Lauf gelten höchstens 100.000 Bewegungsereignisse, 250.000 Zeilen und 8 MiB Ausgabe. Verwenden Sie eine für das Skript geprüfte Einheit, absolute Koordinaten und einzelne Bohrbewegungen. Der CPS-Export ist auf XYZ beschränkt.',
  matrix:'Getestete XYZ-Profile für Fusion',
  tested:'Die Softwaretests verwendeten die Autodesk-Originale der Revision 44253 mit einer XYZ-Einrichtung und einem Werkstücknullpunkt pro Programm. Testen Sie andere Revisionen und Einstellungen erneut. Verschiedene CAM-Systeme können mit demselben Postprozessor unterschiedliche Bahnen berechnen.',
  single:'Ein Werkzeug je Datei',
  arcs:'Standard sind Geradensegmente. Aktivieren Sie %general → %arcs für G2/G3 in XY mit inkrementellem I/J. Geprüft werden Richtung, Mittelpunkt, Endpunkte und Abweichung über den gesamten Bogen. Rundungen dürfen nur die Resttoleranz nutzen. Bei Spannmitteln entfällt dieser Spielraum. Helixbahnen bleiben G1-Segmente. Bei Problemen deaktivieren Sie %arcs und prüfen die neue Vorschau.',
  tools:'Jeder Arbeitsgang liefert den Fräsertyp und die verfügbaren Maße. Ein Kugelfräser Ø6 meldet 3 mm Eckenradius, ein flacher Schaftfräser null. Bei GRBL kennzeichnet T nur das Werkzeug. GRBL und Estlcam unterstützen keine Arbeitsgänge mit vorgeschriebenem Genauhalt.',
  water:'Unter %post → %coolant ist die Kühlung zunächst aus. Prüfen Sie bei aktivierter Kühlung die physischen Ausgänge und die Skriptbefehle einschließlich M9 am Ende.',
  est:'Die Estlcam-.cps kann bei gleichem Werkzeug erneut M00 ohne vorheriges M5 ausgeben. Lassen Sie den Fräser eingespannt. Verwenden Sie für Schwalbenschwanzfräser mit gesicherter seitlicher Ausfahrt den <a href="#gcode-estlcam">integrierten Estlcam-Postprozessor</a>.',
  setup:'Wählen Sie unter %post die %method für diese Ausgabe. Das gespeicherte Profil bleibt unverändert. Prüfen Sie vor dem ersten XY-Eilgang und nach dem Werkzeugwechsel Nullpunkt, Korrekturen und die tatsächliche Höhe der Spitze über Werkstück und Spannmitteln.',
  use:'Einsatz und Prüfung',
  height:'Verwendet das sichere Z relativ zum Werkstücknullpunkt. Dies ist die Vorgabe, sofern verfügbar. Eine Messung der Maschinenkoordinate Z entfällt. Fehlt die Option, kann das Skript den Rückzug selbst vorgeben.',
  park:'Referenzieren Sie die Maschine und geben Sie die Verfahrgrenzen ein. Mach3Mill .cps benötigt auch Grenzen und Parkposition für XY. UCCNC zieht nur Z zurück.',
  stored:'Oficina CAM speichert diese Position nicht in der Steuerung. Prüfen Sie die beteiligten Achsen und den Freiraum auf dem gesamten Weg.',
  native:'Zusätzliche Rückzüge der integrierten Postprozessoren',
  confirm:'Bestätigen Sie bei integrierten Postprozessoren vor G53 oder G28 die Referenzfahrt und den Freiraum. Ist die Option gesperrt, behalten Sie den geplanten Rückzug bei. Der integrierte Estlcam-Postprozessor fährt vor dem Anheben von Z seitlich aus.',
  end:'Bei geeigneten integrierten Postprozessoren lässt sich unter %end das letzte XY beibehalten, das erste XY anfahren oder mit G53 eine hinterlegte XY-Parkposition erreichen.'
 },
 it:{
  title:'Importare e provare un file .cps di Fusion (sperimentale)',
  about:'L’editor visivo crea modelli dichiarativi. Per usare uno script di Fusion, importa un .cps da una fonte attendibile. Oficina CAM supporta parte dell’API di Fusion ed esegue lo script in locale in QuickJS, isolato dalle API del browser e del sistema. Lo script scrive il file NC. La verifica avviene su una copia completa, senza aggiungere, riordinare o correggere i comandi.',
  steps:[
   'Apri %post → %title → %import e scegli un .cps in UTF-8 fino a 512 KiB. Leggi %source e controlla %properties. In %general, verifica il %dialect proposto. Il solo nome del file non garantisce la compatibilità.',
   'In %preview prova una retta, gli archi e la foratura. Quando riapri un profilo salvato, scegli %run. Prima di modificare una proprietà, scegli %freeze e confronta le due uscite. Prova il cambio a T2 solo con un profilo che supporti il cambio utensile.',
   'Fai clic su %save e seleziona la revisione in %post → %controller. Controlla l’anteprima del progetto con l’utensile e l’origine reali. Aprire un .ofcam non esegue lo script.'
  ],
  storage:'%original restituisce il sorgente. Con %export salvi anche le proprietà in un .ofpost di versione 2 (fino a 2 MiB). Il progetto .ofcam conserva la revisione selezionata anche se viene eliminata dalla libreria. I profili dichiarativi usano ancora la versione 1.',
  notices:'Espandi %notices → %review. Gli avvisi possono indicare condizioni iniziali da controllare o macro non verificate come M98 P123. Il download CPS non richiede una lista di conferme. Funzioni mancanti, movimenti difformi, avanzamenti errati o ritorni non sicuri bloccano l’uscita. Controlla la riga indicata prima di riprovare.',
  limits:'Ogni esecuzione ammette al massimo 100.000 eventi di movimento, 250.000 righe e 8 MiB di uscita. Usa un’unità convalidata per lo script, coordinate assolute e movimenti espliciti per la foratura. L’esportazione con CPS è limitata a XYZ.',
  matrix:'Profili XYZ di Fusion provati',
  tested:'Le prove software hanno usato gli originali Autodesk della revisione 44253 con una configurazione XYZ e un’origine per programma. Ripeti le prove con revisioni o impostazioni diverse. Due sistemi CAM possono calcolare percorsi diversi con lo stesso post-processore.',
  single:'Un utensile per file',
  arcs:'La modalità iniziale usa segmenti lineari. Attiva %general → %arcs per inviare G2/G3 in XY con I/J incrementali. La verifica considera verso, centro, estremi e deviazione lungo tutto l’arco. L’arrotondamento può usare solo la tolleranza residua. Questo margine è disattivato in presenza di staffaggi. Le eliche restano in G1. Se un arco non supera il controllo, disattiva %arcs e verifica la nuova anteprima.',
  tools:'Ogni operazione fornisce il tipo di fresa e le misure disponibili. Una fresa sferica Ø6 indica un raggio di raccordo di 3 mm, una a fondo piano indica zero. Su GRBL, T identifica solo l’utensile. GRBL ed Estlcam non accettano operazioni che richiedono l’arresto esatto.',
  water:'In %post → %coolant il refrigerante è inizialmente disattivato. Se lo attivi, controlla le uscite fisiche e i comandi dello script, compreso M9 alla fine.',
  est:'Il .cps di Estlcam può ripetere M00 con lo stesso utensile senza M5 intermedio. Lascia montata la fresa. Per le code di rondine con uscita laterale protetta usa il <a href="#gcode-estlcam">post-processore Estlcam integrato</a>.',
  setup:'In %post scegli %method per questa esportazione. Il profilo salvato rimane invariato. Prima del primo rapido XY e dopo ogni cambio, verifica l’origine, i correttori e l’altezza reale della punta sopra il pezzo e gli staffaggi.',
  use:'Quando usarla e cosa verificare',
  height:'Usa la Z sicura rispetto allo zero pezzo. È la scelta iniziale quando disponibile. Non richiede la misura della Z macchina. In assenza di questa opzione lo script può definire una propria ritrazione.',
  park:'Esegui l’azzeramento macchina e inserisci i limiti di corsa. Il .cps di Mach3Mill richiede anche limiti e parcheggio XY. UCCNC esegue il ritorno solo in Z.',
  stored:'Oficina CAM non imposta questa posizione. Controlla quali assi si muovono e lo spazio libero lungo tutto il percorso.',
  native:'Ritorni aggiuntivi dei post-processori integrati',
  confirm:'Con i post-processori integrati conferma l’azzeramento macchina e lo spazio libero prima di usare G53 o G28. Se l’opzione non è disponibile, mantieni la ritrazione pianificata. Estlcam integrato mantiene l’uscita laterale prima di sollevare Z.',
  end:'Nei post-processori integrati compatibili, %end consente di mantenere l’XY finale, tornare al primo XY o parcheggiare con G53 se è impostata la posizione XY.'
 },
 fr:{
  title:'Importer et tester un fichier .cps de Fusion (expérimental)',
  about:'L’éditeur visuel crée des modèles déclaratifs. Pour utiliser un script Fusion, importez un .cps de confiance. Oficina CAM prend en charge une partie de l’API Fusion et exécute le script localement dans QuickJS, isolé des API du navigateur et du système. Le script écrit le fichier CN. La vérification porte sur une copie complète, sans ajout, déplacement ni correction des commandes.',
  steps:[
   'Ouvrez %post → %title → %import et choisissez un .cps en UTF-8 de 512 Kio au maximum. Lisez le %source et vérifiez les %properties. Dans %general, vérifiez le %dialect proposé. Le nom du fichier seul ne garantit pas la compatibilité.',
   'Dans %preview, testez une droite, des arcs et le perçage. Pour un profil rouvert, choisissez %run. Cliquez sur %freeze avant de modifier une propriété et comparez les deux sorties. Testez le passage à T2 uniquement avec un profil qui gère les changements d’outil.',
   'Cliquez sur %save, puis choisissez la révision dans %post → %controller. Vérifiez l’aperçu du projet avec l’outil et l’origine réels. L’ouverture d’un fichier .ofcam ne lance pas le script.'
  ],
  storage:'%original restitue le code source. Choisissez %export pour conserver aussi les propriétés dans un .ofpost de version 2 (2 Mio au maximum). Le fichier .ofcam conserve la révision choisie même après sa suppression de la bibliothèque. Les profils déclaratifs restent en version 1.',
  notices:'Développez %notices → %review. Un avis peut signaler une condition de départ ou une macro non vérifiée comme M98 P123. Le téléchargement CPS ne nécessite aucune liste de confirmations. Une fonction manquante, un déplacement différent, une avance incorrecte ou un retour dangereux bloquent la sortie. Vérifiez la ligne indiquée avant de réessayer.',
  limits:'Chaque exécution accepte au maximum 100 000 événements de mouvement, 250 000 lignes et 8 Mio de sortie. Utilisez une unité validée pour le script, des coordonnées absolues et des mouvements explicites pour le perçage. L’exportation CPS se limite à XYZ.',
  matrix:'Profils XYZ de Fusion testés',
  tested:'Les essais logiciels ont porté sur les originaux Autodesk de révision 44253, avec un seul montage XYZ et une origine par programme. Refaites les essais si la révision ou les réglages changent. Deux logiciels de FAO peuvent calculer des trajectoires différentes avec le même post-processeur.',
  single:'Un outil par fichier',
  arcs:'Par défaut, la sortie utilise des segments de droite. Activez %general → %arcs pour envoyer des G2/G3 en XY avec I/J incrémentaux. La vérification porte sur le sens, le centre, les extrémités et l’écart sur tout l’arc. L’arrondi peut utiliser uniquement la tolérance restante. Cette marge est désactivée en présence de brides. Les hélices restent en G1. Si un arc échoue, désactivez %arcs et vérifiez le nouvel aperçu.',
  tools:'Chaque opération fournit le type de fraise et les dimensions disponibles. Une fraise boule Ø6 indique un rayon de coin de 3 mm. Une fraise à bout plat indique zéro. Sur GRBL, T identifie seulement l’outil. GRBL et Estlcam refusent les opérations exigeant un arrêt précis.',
  water:'Dans %post → %coolant, l’arrosage est désactivé par défaut. Si vous l’activez, vérifiez les sorties physiques et les commandes du script, dont M9 à la fin.',
  est:'Le .cps Estlcam peut répéter M00 avec le même outil sans M5 intermédiaire. Laissez la fraise en place. Pour les queues d’aronde avec sortie latérale protégée, utilisez le <a href="#gcode-estlcam">post-processeur Estlcam intégré</a>.',
  setup:'Dans %post, choisissez la %method pour cette exportation. Le profil enregistré reste inchangé. Avant le premier rapide XY et après un changement, contrôlez l’origine, les correcteurs et la hauteur réelle de la pointe au-dessus de la pièce et des brides.',
  use:'Utilisation et vérifications',
  height:'Utilise la cote Z de sécurité par rapport au zéro pièce. Ce choix est proposé par défaut quand il est disponible. Aucune mesure de la cote Z machine n’est requise. Un script sans cette option peut définir sa propre stratégie de retrait.',
  park:'Effectuez la prise d’origine machine et saisissez les limites de course. Le .cps Mach3Mill exige aussi les limites et la position de stationnement XY. UCCNC effectue le retour en Z uniquement.',
  stored:'Oficina CAM ne programme pas cette position. Vérifiez les axes concernés et le dégagement sur tout le trajet.',
  native:'Retours supplémentaires des post-processeurs intégrés',
  confirm:'Avec les post-processeurs intégrés, confirmez la prise d’origine machine et le dégagement avant G53 ou G28. Si le choix est indisponible, conservez le retrait prévu. Estlcam intégré maintient la sortie latérale avant de relever Z.',
  end:'Avec les post-processeurs intégrés compatibles, %end permet de conserver le dernier XY, de revenir au premier XY ou de stationner avec G53 si la position XY est renseignée.'
 }
};
