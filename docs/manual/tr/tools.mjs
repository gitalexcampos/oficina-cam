export const toolChapters = [
 {
  id:'fixadores', title:`Bağlama elemanları`,
  summary:`Mengene, pabuç veya dayamayı gerçek ölçülerini örten kutu veya silindirle temsil edin.`,
  html:`
<h2 id="fixadores-cadastro">Ekleme</h2>
<p>Kurulum ağacında bağlama elemanlarını açın. Kutu veya silindir ekleyip tanınabilir bir ad verin. Üst görünüşte konumlandırın. Sınırın dışına taşan kısımları ve cıvata başlarını da kapsayın.</p>
<h2 id="fixadores-campos">Ölçüler</h2>
<p>Kutu için X ve Y boyutlarını, silindir için çapı girin. Alt seviye ve yükseklik gerçek bağlamanın üst sınırını vermelidir. Ön ve yan görünüşte kütük ve takım tutucusuyla karşılaştırın.</p>
<h2 id="fixadores-percursos">Takım yoluna etkisi</h2>
<p>Kısıtlı alan, kesme ve bağlantıların geçebileceği yerleri daraltır. Bazı yollar bölünebilir veya tamamen engellenebilir. Bağlama yerini değiştirmeniz gerekiyorsa önce gerçek tutmayı güvenceye alın. Sonra modeli güncelleyin ve yeniden hesaplayın.</p>
<h2 id="fixadores-verificacao">Çakışma kontrolü</h2>
<p>Kesici, sap ve tanımlı tutucuyu girişte, dönüşte ve hızlı harekette izleyin. Uyarıyı gidermek için konumu veya gerçek takım tertibatını düzeltin. Tanımlanmayan bir bileşen denetlenemez.</p>
<h2 id="fixadores-exemplo">Örnek</h2>
<p>Kenarın üzerine taşan bir pabuç ekleyin. Üst görünüşte kesme çizgisinin pabuçtan uzaklaştığını, yan görünüşte hızlı aktarım sırasında tutucunun temiz geçtiğini doğrulayın. Koruma nedeniyle kalan şeridi ayrıca inceleyin.</p>
<h2 id="fixadores-limites">Sınırlar</h2>
<p>Geometrik kontrol parçanın yeterince sıkıldığını, kesme kuvvetini, esnemeyi veya montajın ölçü doğruluğunu kanıtlamaz. Fiziksel boşluğu ayrıca kontrol edin.</p>
`
 },
 {
  id:'maquinas', title:`Tezgâhlar ve süre tahmini`,
  summary:`Her tezgâha gerçek hız, ivme, takım tutucu ve desteklenen eksen değerlerini atayın.`,
  html:`
<h2 id="maquinas-cadastro">Tezgâh kaydı</h2>
<p>Takımlar menüsünün okundan tezgâhları veya kurulumdaki tezgâh sekmesini açın. Yeni profil oluşturun, ad verin, kaydedin ve etkin projeye uygulayın. Başka kuruluma geçtiğinizde seçili profili doğrulayın.</p>
<h2 id="maquinas-campos">Alanlar</h2>
<table><thead><tr><th>Değer</th><th>Kontrol</th></tr></thead><tbody>
<tr><td>Azami hız</td><td>Her eksenin gerçek sınırı, mm/dk</td></tr>
<tr><td>İvme</td><td>mm/s² olarak hızlanma ve yavaşlama</td></tr>
<tr><td>Takım değişim süresi</td><td>Tahmine eklenecek süre</td></tr>
<tr><td>Tutucu</td><td>Gerçek çap ve boy</td></tr>
<tr><td>Döner eksen</td><td>X'e paralel A, derece, açısal hız, ivme ve bağlama düzeni</td></tr>
</tbody></table>
<h2 id="maquinas-modelo">Hesaplama</h2>
<p>Örnek 3.000 mm/dk hız ve 150 mm/s² ivme her tezgâha uygun değildir. Kısa çizgilerde eksen hedef hıza ulaşamayabilir. Gerçek bir iş kaydıyla karşılaştırırken bağlamayı, elle değişimleri ve duraklamaları ayrı değerlendirin.</p>
<h2 id="maquinas-limites">Sınırlar</h2>
<p>Kontrol ünitesinin ileri okuması, yol yumuşatması ve operatör müdahalesi sonucu değiştirir. Hız ayarı takım ilerlemesini yükseltmez. Tutucu değişince tekrar hesaplayın. Kılavuz çekme, doğrulanmış senkronizasyon ve hareket payı gerektirir.</p>
`
 },
 {
  id:'ferramentas', title:`Takımlar ve kesme değerleri`,
  summary:`Kesici geometrisini, serbest boyu ve T numarasını gerçek montajla eşleştirin.`,
  html:`
{{diagram:ferramentas}}
<h2 id="ferramentas-cadastrar">Takım ekleyin</h2>
<p>Kütüphaneyi açın. Yeni bir kayıt veya kopya oluşturun. Adı, tipi ve kullanılmayan T numarasını seçin. Ölçüleri kaydedin. İşlemde uyumlu takımı seçip uygulayın. Önceden eklenen işlemlerin değerlerini ayrıca kontrol edin.</p>
<p><strong>Delik Delme</strong> işleminde düz uçlu parmak frezeyi seçin. <strong>2B Kontur</strong> işleminde bu frezeyle <strong>Her katmanda dikey dalma</strong> seçeneğini kullanın. Oturum boyunca hesaplama, yeniden hesaplama, önizleme ve dışa aktarmada bu seçim için yeniden onay istenmez. Aynı T numarasını kullanan başka işlemler olsa bile seçim yalnızca bu işlem ve freze için geçerlidir.</p>
<p>Dosyayı yeniden açtığınızda, işlemi kopyaladığınızda veya yapay zekâdan ya da bir eklentiden yeni bir öneri aldığınızda <strong>Pasolar → Kütüphaneden seç</strong> bölümünde frezeyi kontrol edin ve <strong>Takımı uygula</strong> düğmesine tıklayın. Eksenel ilerlemeyi doğrulayın. Programı onaylamadan önce operatör frezenin merkezden kesmeye ve dik dalmaya uygunluğunu ve parçanın sağlam bağlandığını kontrol etmelidir.</p>
<h2 id="ferramentas-campos">Geometri</h2>
<table><thead><tr><th>Ölçü</th><th>Anlamı</th></tr></thead><tbody>
<tr><td>Çap</td><td>Etkin kesme çapı. Küresel uçta çap = 2 × R.</td></tr>
<tr><td>Kesici boyu</td><td>Kesebilen ağızların uzunluğu.</td></tr>
<tr><td>Serbest boy</td><td>Uçtan pense veya tutucunun alt yüzüne kadar ölçülür.</td></tr>
<tr><td>Sap çapı</td><td>Kesici üstündeki gövdenin çarpışma sınırı.</td></tr>
<tr><td>Tutucu</td><td>Tezgâh profilinde tutucu çapı ve boyu.</td></tr>
</tbody></table>
<h2 id="ferramentas-especiais">Özel takımlar</h2>
<table><thead><tr><th>Takım</th><th>Kullanım</th></tr></thead><tbody>
<tr><td>Düz ve köşe radyüslü</td><td>Düzlem, cep ve uygun kaba işleme.</td></tr>
<tr><td>Küresel, konik küresel, varil</td><td>Uyumlu 3B yüzeylerde temas geometrisini ve erişimi denetleyin.</td></tr>
<tr><td>Konik düz veya V uç</td><td>Yan açı veya toplam açı ayrımını ve uç çapını kontrol edin.</td></tr>
<tr><td>Plaketli yüzey frezesi</td><td>Tüm kütük ve dışarıdan giriş.</td></tr>
<tr><td>Kırlangıç kuyruğu, T kanal ve Keyhole</td><td>Yandan giriş ve doğrulanmış çıkış gerektiren kanallar.</td></tr>
<tr><td>Kenar yuvarlama</td><td>Uygun üst kenar ve radyüs.</td></tr>
<tr><td>Özel profil</td><td>Eksen boyunca yarıçapı tanımlayın. Kesici, boyun ve rulman bölgelerini ayırt edin. Rulman kesmez.</td></tr>
<tr><td>Matkap ve diş takımları</td><td>Yalnızca uyumlu delik işlemleri.</td></tr>
</tbody></table>
<h2 id="ferramentas-alcance">Erişim analizi</h2>
<p>Simülasyon menüsünden erişim analizini seçin. Parçayı gerçek yönünde inceleyin. Kırmızı alanlar erişilemeyen bölgeleri gösterir. Belirsiz renk için çözünürlük ve eksik takım ölçülerini inceleyin. Erişilebilir yüzeyin gerçekten kesilip kesilmediğini simülasyon gösterir.</p>
<h2 id="ferramentas-sincronizacao">İlerleme ve devir</h2>
{{diagram:parametros-corte}}
<p>İlerleme F = diş başı ilerleme × ağız sayısı × dev/dk. Kesme hızı Vc = π × çap (mm) × dev/dk ÷ 1.000. Örneğin 0,05 mm/diş, iki ağız ve 15.000 dev/dk, 1.500 mm/dk verir. Ø4 mm için Vc yaklaşık 188,5 m/dk'dır. Gerçek değerleri takım üreticisi ve tezgâh kapasitesiyle doğrulayın.</p>
<h2 id="ferramentas-iniciais">Başlangıç kütüphanesi</h2>
<p><a href="#furacao-rosca">Diş frezeleri</a> T19 ve T20 ile <a href="#furacao-macho">kılavuzlar</a> T21 ve T22 örnek kayıtlardır. Mevcut numaralarla çakışma varsa gerçek atamayı listede kontrol edin. Örnek ölçüleri fiziksel takımla karşılaştırın.</p>
<h2 id="ferramentas-backup">Yedek</h2>
<p><strong>Fusion 360</strong> · Takım kütüphanesinin içe aktarma düğmesiyle Fusion JSON dosyasını seçin (en fazla 10 MB). .tools ZIP arşivi desteklenmez. Her takımın inç ölçüleri ve ilerlemeleri mm ve mm/dak değerlerine dönüştürülür. Yeniden atanan T numaralarını kontrol edin. Kimlik çakışırsa yerel kayıt korunur. Rapordaki 4.2, dördüncü takımın ikinci ön ayarıdır. Eksik geometri, sol kesim, belirsiz profil ve eksik kesme verileri raporlanır. Geçerli ön ayarlar özel malzeme olarak eklenir. 2500 sınırına fabrika ön ayarları dahildir. Tutucuyu ve parçalı sapı ayrıca kontrol edin.</p>
<p>Ayar yedeğiyle kütüphaneyi başka bilgisayara taşıyın. Proje kendi işlem verilerini korur. Kayıt silmek daha önce oluşturulmuş NC dosyalarını güncellemez.</p>
`
 },
 {
  id:'presets', title:`Malzemeye göre hazır ayarlar`,
  summary:`Sık kullanılan kesme değerlerini takım, işlem ve malzemeyle birlikte kaydedin.`,
  html:`
<h2 id="presets-aplicar">Uygulama</h2>
<p>Pasolar sekmesinde önce takım ve strateji seçin. Uyumlu malzeme ayarını uygulayıp değişen alanları kontrol edin. <a href="#furacao">Delik işlemlerinde</a> kullanılan değerler <a href="#contorno-externo-chanfro">pah işleminden</a> farklıdır.</p>
<h2 id="presets-cadastro">Kayıt oluşturma</h2>
<p>Takımlar yanındaki oktan hazır ayarları açın. Malzeme, takım ve işlem seçin. Denenmiş değerleri girip adlandırın ve kaydedin. Başka takım çapına aynı ayarı doğrudan taşımayın.</p>
<h2 id="presets-campos">Alanlar</h2>
<p>İlerleme, dalış, devir ve desteklenen adımlar işleme göre uygulanır. Kurulum, geometri, sıfır, güvenli Z ve işleme payını ayrıca kontrol edin. Kılavuzda yalnızca devir uygulanır.</p>
<h2 id="presets-padroes">İlk değerler</h2>
<p>Örnekler tezgâhınız için garanti değildir. Malzeme, takım kaplaması, ağız sayısı, çıkıntı, soğutma ve talaş tahliyesini dikkate alın.</p>
<h2 id="presets-backup">Taşıma</h2>
<p>Ayarları dışa aktarıp ikinci bilgisayarda içe alın. Takım eşleşmesini ve yerel kütüphaneleri doğrulayın. İşlemi tekrar açıp değişen ayarı uygulayın ve hesaplayın.</p>
`
 },
 {
  id:'simulacao', title:`Simülasyon ve yüzey kontrolü`,
  summary:`İşaretli işlemlerin malzemeyi hangi sırada kaldırdığını, geçişleri ve kalan bölgeleri inceleyin.`,
  html:`
{{screenshot:simulation}}
{{diagram:simulacao}}
<h2 id="simulacao-iniciar">Başlatma</h2>
<p>Bekleyen işlemleri yeniden hesaplayıp ağaçta işaretleyin. Sırayla simüle edin. Tek bir finiş işlemiyle başlarsanız gerçek ön kaba işleme simülasyonda eksik olabilir.</p>
<h2 id="simulacao-controles">Oynatma</h2>
<p>Oynatın, duraklatın, kaydırıcıyla ilerleyin veya sona gidin. Hız yalnızca gösterimi etkiler. Takım değişimi ve ilk dalış gibi kritik geçişleri düşük oynatma hızında izleyin.</p>
<h2 id="simulacao-acabamento">Yüzey</h2>
<p>Ahşap, MDF, kontrplak veya metal görünümünü seçin. Görsel malzeme, takım yolunu ve kesme değerlerini değiştirmez. Yakın denetim için ilgili bölgeyi büyütün. Yüzey görünümü lif kopmasını ve titreşimi ölçmez.</p>
<h2 id="simulacao-seguranca">Güvenlik</h2>
<p>Kesici, sap, tutucu, bağlama, ilk ve son Z hareketi ile geçişleri denetleyin. Döner işte çene ve punta yakınlarını da inceleyin. Bir uyarı varsa fiziksel nedeni giderip yeniden hesaplayın.</p>
<p>Uzun kütüklerde 3B önizleme örnekleri yüzeye dağıtır. Küçük deliklerde en yüksek kaliteyi seçip çapı gösterilen aralıkla karşılaştırın. Hızlı görünümde delik kare görünebilir veya kaybolabilir. Çarpışma denetimi ve kaldırılan hacim referans ızgarasını kullanmaya devam eder.</p>
<h2 id="simulacao-o-que-confere">Neler doğrulanabilir?</h2>
<p>Simülasyon hesaplanan yolu, gerçek kontrol ünitesi ise NC programını izler. Çözünürlük küçük ayrıntıları etkiler. Makrolar, telafiler, dönme yönü, gevşeklik ve gerçek hızlanma ayrıca doğrulanmalıdır.</p>
<h2 id="simulacao-furos">Delik ve dişler</h2>
<p>MASSO G3 hazır çevrimleri veya açık hareketler aynı planlanan derinlikleri kullanabilir. G2/G3 veya Estlcam için gerektiğinde G1 parçalarını çıktıda kontrol edin. Görsel vida izi hatve uyumunu, ölçü sınıfını veya senkronizasyonu doğrulamaz.</p>
<h2 id="simulacao-spacemouse">Fare ve SpaceMouse</h2>
<p>Sol tuşla döndürün, sağ tuşla kaydırın, tekerlekle yaklaşın. Sistem ayarlarında SpaceMouse durumunu inceleyip bağlanın veya bağlantıyı kesin. 3DxWare çalışıyorsa otomatik bağlantı denenir. Gerekirse tarayıcı izinlerini kontrol edin. 3B görünüme odaklanın. Açık iletişim kutuları ve seçimler gezinmeyi duraklatabilir.</p>
`
 },
 {
  id:'gcode', title:`NC programı ve dışa aktarma`,
  summary:`Seçilen işlemleri doğru sırada, kontrol ünitenize uygun biçimde dışa aktarın.`,
  html:`
<h2 id="gcode-sequencia">İşlem sırası</h2>
<p>Yolları hesaplayın ve simüle edin. Son işlem ekranında dosya adını, sıfırı, takımları, ilk yaklaşmayı ve son geri çekilmeyi kontrol edin. Önizleme kısaltılmışsa dosyanın sonuna da bakın.</p>
<h2 id="gcode-por-ferramenta">Dosya başına bir takım</h2>
<p>Tek XYZ kurulumunda aynı T ve aynı geometriye sahip ardışık işlemler gruplanır. Tek grup normal bir NC dosyası verir. Mach3 ve Mach4 için varsayılan M6'dır. Ayrı dosyalar için açıksa elle M0 değişimini kapatıp dosya başına tek takım seçin.</p>
<p><strong>T1 → T2 → T1</strong> üç dosya üretir. Böylece 3B kaba işleme ve 3B paralel sonrasında ilk takımla 2B kontur en son yapılır.</p>
<ol><li>Her programda ilk yaklaşma, takım ve sıfırı inceleyin.</li><li>Seçilenleri dışa aktarın. Tarayıcı ve taşınabilir sürümde ZIP içeriğini çıkarın. Masaüstünde hedef klasörü seçin.</li><li>Dosyaları numara sırasıyla çalıştırın. Program bitip iş mili durmadan takım değiştirmeyin. Her yeni uçta X ve Y korunarak aynı iş parçası sıfırına göre Z doğrulanmalıdır.</li></ol>
<table><thead><tr><th>Sıra</th><th>Takım</th><th>Dosyada kalacak işlemler</th><th>Başlatmadan önce</th></tr></thead><tbody>
<tr><td>01</td><td>T1 · Ø6 düz</td><td>3B Kaba İşleme</td><td>Kütüğün üstünü ve dayama konumlarını ölçün. İlk takımın Z değerini belirleyin.</td></tr>
<tr><td>02</td><td>T2 · Ø4 küresel</td><td>3B Paralel</td><td>İlk programın tamamlandığını, küresel uç yüksekliğini ve sap boşluğunu denetleyin.</td></tr>
<tr><td>03</td><td>T1 · Ø6 düz</td><td>2B Kontur</td><td>İlk takımı yeniden bağladığınız için boyu tekrar ölçün. Kesme altlığını ve parçayı tutacak köprüleri denetleyin.</td></tr>
</tbody></table>
<p>İlk ve son işlemleri aynı takımı kullandıkları için birleştirmeyin. Parça finişten önce serbest kalabilir. Ardışık iki T1 işlemi ise takım geometrisi aynıysa aynı grupta kalır. Aynı T numarasını farklı çaplara verdiyseniz önce kütüphane ve işlemlerde numaraları düzeltin. Arşivi bir kontrol ünitesine doğrudan göndermeyin. Dosyaları çıkarın ve sırayla denetleyin.</p>
<h3 id="gcode-ddcs-lote">DDCS 4.1 ile deneme</h3>
<p><strong>Takım başına bir dosya</strong> için DDCS 4.1 ile M0 seçeneğini kapalı tutun. <strong>Seçilenleri dışa aktar</strong> düğmesine basmadan önce üç dosyanın sırasını kontrol edin. Tek takımlı özel profiller de işlemleri gruplara ayırır. Desteklenen bir profilde M0 veya M6 ile takım değiştirmeyi seçerseniz tek program üretilir. Bu gruplama döner eksende ve birleştirilmiş kurulumlarda uygulanmaz.</p>
<h2 id="gcode-montagens">Birden çok kurulum</h2>
<p>Aynı post işlemciyi kullanan en az iki kurulum seçin. Birleşik dosya en çok 20 işlem ve iki milyon nokta içerir. Her sıfırı önceden ayarlayın. M0 duraklamalarında bağlamayı, takımı, Z sıfırını ve aktarma boşluğunu doğrulayın. Güvenli değilse ayrı dosyalar kullanın. Estlcam her kurulumu ayrı aktarır.</p>
<p>G54 ile birinci yüzü ve G55 ile ikinci yüzü işliyorsanız iki sıfırı da gerçek bağlama düzenine göre ölçün. Tek dosyaya almak, parçayı ters çevirme veya dayama değiştirme gereğini ortadan kaldırmaz. Konumları yalnızca operatör müdahalesiyle doğrulayabiliyorsanız ayrı dosyalar daha kolay denetlenebilir.</p>
<p>Önceki stoktan yararlanan kurulumlarda kaynak yolları da gözden geçirin. Örneğin ikinci kurulumun yaklaşması birinci kurulumda açılmış boşluğa dayanıyorsa ilk program yarım kaldığında ikinciye geçmeyin. Önce gerçek malzemeyi ve öngörülen ara durumu karşılaştırın.</p>
<h2 id="gcode-pos-processador">Post işlemci seçimi</h2>
<p>Her kurulum seçimini saklar. Post işlemciyi değiştirdiğinizde helis gösterimi, uyumluluk ve süre değişebilir. <a href="#pos-codigos">Komutları</a> ve <a href="#pos-operacoes">işlemleri</a> karşılaştırın.</p>
<table><thead><tr><th>Profil</th><th>Dosya</th><th>XYZ</th><th>3+1</th><th>Eş zamanlı</th><th>Takım değişimi</th></tr></thead><tbody>
<tr><td>Mach3</td><td><code>.tap</code></td><td>Evet</td><td>Evet</td><td>Evet</td><td>M6 / M0 / <a href="#gcode-por-ferramenta">Tek takım (XYZ)</a></td></tr>
<tr><td>Mach4</td><td><code>.tap</code></td><td>Evet</td><td>Evet</td><td>Evet</td><td>M6 + M0 / <a href="#gcode-por-ferramenta">Tek takım (XYZ)</a></td></tr>
<tr><td>FluidNC</td><td><code>.nc</code></td><td>Evet</td><td>Evet</td><td>Evet</td><td>Tek takım / M0 / M6</td></tr>
<tr><td>DDCS 3.1</td><td><code>.nc</code></td><td>Evet</td><td>Evet</td><td>Evet</td><td>Tek takım veya M0</td></tr>
<tr><td>DDCS 4.1</td><td><code>.nc</code></td><td>Evet</td><td>Evet</td><td>Hayır</td><td>Tek takım veya M0</td></tr>
<tr><td>DDCS Expert</td><td><code>.nc</code></td><td>Evet</td><td>Evet</td><td>Hayır</td><td>Tek takım veya M0</td></tr>
<tr><td>Estlcam</td><td><code>.nc</code></td><td>Evet</td><td>Hayır</td><td>Hayır</td><td>Tek takım / M6 + M00</td></tr>
<tr><td>MASSO G3</td><td><code>.nc</code></td><td>Evet</td><td>Evet</td><td>Evet</td><td>Tek takım / Tn M6 (XYZ, T1–T100)</td></tr>
<tr><td>GRBL 1.1</td><td><code>.nc</code></td><td>Evet</td><td>Hayır</td><td>Hayır</td><td>Tek takım</td></tr>
<tr><td>LinuxCNC</td><td><code>.ngc</code></td><td>Evet</td><td>Evet</td><td>Evet</td><td>Tek takım / M0 / M6 (XYZ)</td></tr>
</tbody></table>
<p>Denetleyicideki aynı uzantı farklı komut kümeleriyle kullanılabilir. Örnek olarak GRBL ve DDCS dosyaları <code>.nc</code> ile bitebilir, ancak yay, takım değiştirme veya indeksleme özellikleri aynı değildir. Dosyanın adını değiştirmek post işlemciyi değiştirmez. Projede doğru profili seçip çıktıyı yeniden oluşturun.</p>
<p>Yeni bir profil için önce <a href="#pos-fanuc">FANUC örneğini</a> ve <a href="#pos-editor-cps">.cps uyumluluğunu</a> inceleyin. Özel profilde kullanılan bir makro veya kalıcı ayar denetleyicide farklı davranabilir. Düzenleyicide başarılı bir önizleme elde etmek fiziksel tezgâhın uyumlu olduğu anlamına gelmez.</p>
<h2 id="gcode-idioma">Yorum dili</h2>
<p>Türkçe arayüzde NC yorumları İngilizce ve ASCII biçimindedir. Dosyanın koordinatları, komutları ve ilerlemeleri çeviriden etkilenmez. Ondalık ayracını tezgâh programında değiştirmeyin.</p>
<h2 id="gcode-trocas-opcoes">Takım değiştirme seçenekleri</h2>
<p>Tek takım, uyumlu elle M0 duraklaması veya kontrol ünitesinin M6 yordamını kullanın. İlk takımı bağlayıp ölçün. Boy telafisi uygulanan tezgâhta ölçümü iki kez eklemeyin. Korunan ayarlara göre <a href="#gcode-por-ferramenta">ayrı dosyaları</a> tercih edebilirsiniz.</p>
<h2 id="gcode-interpretacao">Programı okuyun</h2>
<p>Birimleri, mutlak konumu, düzlemi, iş sıfırını, S ve F değerlerini, iş mili yönünü ve ilk hızlı hareketi doğrulayın. G0 hızlı, G1 ilerlemeli doğru, G2/G3 yaydır. Komutların tam anlamını kontrol ünitesinin kılavuzunda doğrulayın.</p>
<table><thead><tr><th>Okunan satır veya grup</th><th>Yorumlama</th><th>Doğrulama</th></tr></thead><tbody>
<tr><td>G20, G90</td><td>İnç ve mutlak konum.</td><td>Doğrusal ilerlemenin in/min olduğunu doğrulayın. DDCS 3.1 için F mm/min olarak kalır.</td></tr><tr><td>G21, G90</td><td>Milimetre ve mutlak konum.</td><td>Modelin dış ölçüsünü, programın en küçük ve en büyük koordinatlarıyla karşılaştırın. Takım merkezi, profilden yarıçap kadar uzakta olabilir.</td></tr>
<tr><td>G17, G18, G19</td><td>XY, XZ ve YZ yay düzlemleri.</td><td>Yeni yaydan önce geçerli düzlemi ve merkez gösterimini kontrol edin. Mutlak hedefler ile artımlı yay merkezleri birlikte kullanılabilir.</td></tr>
<tr><td>G54–G59</td><td>İş parçası sıfırı seçimi.</td><td>Kontrol ünitesindeki gerçek ofset kaydını okuyun. Sıfırın üst yüzde, alt yüzde veya bir dayamada olması kesme derinliğini değiştirir.</td></tr>
<tr><td>G0 ve Z</td><td>Hızlı konumlandırma.</td><td>İlk yatay hareketten önce ucun yeterince yüksek olduğunu ve hareket bitmeden malzemeye inmediğini izleyin. Tutucu çapını hesaba katın.</td></tr>
<tr><td>G1, G2, G3 ve F</td><td>İlerlemeli hareketler.</td><td>Başlangıç, son nokta ve uygulanacak ilerlemeyi denetleyin. Yeni satırda F yoksa önceki modal değeri kontrol edin.</td></tr>
<tr><td>G94 ve G93</td><td>Dakikada uzunluk ve ters zaman.</td><td>G93 kipinde F, hareket süresinin dakika cinsinden tersidir. Bu değeri doğrudan mm/dk olarak karşılaştırmayın. Döner bölümden çıktıktan sonra geçerli kipi doğrulayın.</td></tr>
<tr><td>M5 ve program sonu</td><td>İş milinin durması ve programın bitmesi.</td><td>Kesici profilden bütünüyle çıktıktan sonra geri çekildiğini, seçilen park konumunu ve yardımcı çıkışların son durumunu denetleyin.</td></tr>
</tbody></table>
<p>Bu tablo bir çalıştırma programı değildir. Üretilen dosyada her kodun bulunması gerekmez. Örneğin doğrulara bölünmüş bir yayda G2 veya G3 görülmeyebilir. Doğru profilin gerçek sınırlarını <a href="#pos-codigos">G kodu tablosundan</a> kontrol edin.</p>
<h2 id="gcode-troca">Mach3</h2>
<p>İlk Tn takım numarasını seçer. Fiziksel takım ve sıfır önceden doğrulanmalıdır. Değişimde Tn M6 için Config → General Config → Tool Change → Stop Spindle, Wait for Cycle Start ayarını denetleyin. Yalnızca hız veya devir değişimi takım değişimi değildir. Yaylarda G91.1 artımlı merkezleri belirtir.</p>
<h2 id="gcode-ddcs-r">DDCS 4.1 ve Expert</h2>
<p>Sabit Z'de 180° altı XY yayları için deneysel R seçeneğini kullanabilirsiniz. Tolerans korunamazsa doğrulara dönülür. DDCS 3.1 yayları G1 ile yazar. Eş zamanlı G93 için 2019-05-27-111 veya sonrası gerekir. <a href="#indexado-ddcs">İndeksli kurulum</a> sınırlarını inceleyin.</p>
<h2 id="gcode-estlcam">Estlcam</h2>
<p>Tek XYZ kurulumu ve .nc kullanın. Tezgâhta çıktı birimlerini (mm ve mm/min veya in ve in/min), etkin sıfırı ve iş mili beklemesini doğrulayın. G54 seçimi veya G4 beklemesi yazılmaz. XY yaylarında artımlı I/J kullanılır. Uygun kısmi helisler dışında G1 gerekebilir.</p>
<p>Kırlangıç kuyruğu, T kanal, yandan Keyhole veya özel yanal profilde takım önce tamamen kanaldan çıkmalıdır. M00 sırasında eksenleri hareket ettirmeyin. Başın dışarıda olduğunu doğrulayın. Askı yuvası engellenir.</p>
<p>Deneysel değişimde Estlcam 12 için M6 Tn, eski biçim için M6 (Tn) seçilir. İkincide T yorumdur. M5 sonrası değişimi ve M00 durmasını doğrulayın. G43 uygulanmaz. İsteğe bağlı birinci çıkış M8/M9, ikinci çıkış M10/M11 kullanır.</p>
<h2 id="gcode-masso">MASSO G3</h2>
<p>XYZ takım değişiminde T1–T100, M5 ve Tn M6 sırasını doğrulayın. F1 takım değiştiricisini ve F4 boy telafilerini inceleyin. Soğutmada M7, M8 ve M9 kullanılır. G81/G82 basit ve milisaniye beklemeli delme içindir. G98 başlangıç yüksekliğine döner, G80 çevrimi iptal eder. Kademeli delme açık hareketler kullanır. Döner eksende tek takım ve G54 gerekir.</p>
<h2 id="gcode-grbl">GRBL 1.1</h2>
<p>Tek takım dosyalarını sırayla kullanın. Yeni takımın ucunu aynı referansa göre ölçün. Hareket yumuşatmasını ürün yazılımı belirler. <a href="https://github.com/gnea/grbl/blob/master/README.md">GRBL belgeleri ↗</a></p>
<h2 id="gcode-linuxcnc">LinuxCNC</h2>
<p>M0 otomatik modda kalır. M6 için tabloda takım ve boyları doğrulayın. G43 Hn boy telafisi uygular. G49 iptali değişim yöntemine bağlıdır. G64 P… Q0 için P en çok 0,01 mm'dir. <a href="https://linuxcnc.org/docs/html/gcode/m-code.html">M komutları</a> · <a href="https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64">G64</a></p>
<h2 id="gcode-ligacoes">Geri çekilme ve park</h2>
<p>İlk XY öncesinde takım yüksekliğini doğrulayın. <a href="#pos-editor-retracoes">Güvenli yükseklik, G53 ve G28</a> farklı referanslara dayanır. Tezgâh konumuna dönüş için gerçek hareket sınırlarını ve kayıtlı konumu kontrol edin.</p>
<p>Kırlangıç kuyruğu gibi üstü dar bir kanalda kesici başı malzemeye kilitlenebilir. Dikey çıkışı ancak kesici başı kanal dışındaki serbest alana ulaştıktan sonra doğrulayın. Kör kanalda dönüşün kesme derinliğinde açık ağza kadar sürdüğünü programın son satırlarına kadar izleyin. Dışa aktardıktan sonra eklenen gelişigüzel bir Z satırı bu sırayı bozabilir.</p>
<h2 id="gcode-tempo">Süre</h2>
<p>Toplam süre, hareket ve tanımlı değişim tahminidir. Denetleyicinin makroları ve operatör beklemeleri farklı olabilir. İşe başlamadan önce üreticinin güvenli kuru denemesini uygulayın.</p>
`
 },
 {
  id:'solucao-problemas', title:`Sorun giderme`,
  summary:`İlk uyarıyı okuyun. Kaynak ve kurulumu doğruladıktan sonra işlemleri sırayla yenileyin.`,
  html:`
<h2 id="solucao-problemas-calculo">Yol hesaplanmıyor</h2>
<p>Kesilecek alanı, tarafı, Z aralığını ve kesici çapını denetleyin. <a href="#contorno-externo-placa">Altlığa giriş</a> yalnızca uygun kurulumda mümkündür. Geometri değiştiyse işaretli yüzleri yeniden seçin.</p>
<h2 id="solucao-problemas-ferramentas">Takım görünmüyor</h2>
<p>İşlemin desteklediği takım tipini kontrol edin. Kütüphanede kaydedin ve işlemde uygulayın. Kesici boyu veya tutucu uyarısını gerçeğe aykırı ölçüyle atlatmayın.</p>
<h2 id="solucao-problemas-arquivos">Dosya açılmıyor</h2>
<p>Biçim, birim, izinler ve sürümü kontrol edin. Özgün dosyayı koruyun. Eksik veya bozuk geometriyi önce kaynağında düzeltin.</p>
<h2 id="solucao-problemas-vista">Görünüş</h2>
<p>Sığdır ve üst görünüşü deneyin. Bekleyen hesapları, yol görünürlüğünü ve seçimleri kontrol edin. Tarayıcıyı yenilemeden önce kaydedin.</p>
<table><thead><tr><th>Belirti</th><th>Önce sınayın</th></tr></thead><tbody>
<tr><td>Dışa aktarım başlatılamıyor</td><td>Yalnızca güncel hesaplanmış bir işlemi işaretleyin. Post işlemci, takım tipi ve eksen uyumuna bakın. Birden çok takımda <a href="#gcode-por-ferramenta">dosya gruplarını</a> denetleyin.</td></tr>
<tr><td>Yanlış parça güncelleniyor</td><td>SolidCraft belgesini, etkin proje sekmesini, kurulumu ve bağlı gövdeyi kontrol edin. Güncelleme öncesi kopya alın.</td></tr>
<tr><td>Kesim beklenenden derin</td><td>Programı çalıştırmayın. Tezgâhtaki sıfırı, üst ve alt referansı, Z ofsetini, varsa boy telafisini ve altlığa giriş değerini inceleyin.</td></tr>
<tr><td>Yol bir yüzü atlıyor</td><td>Yüz seçimini, eğim sınırını, işleme payını ve takımın erişebildiği genişliği kontrol edin. Korunan adaları ve bağlama elemanlarını üst görünüşte inceleyin.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-relatar">Sorun bildirin</h2>
<p>Yardım menüsünden sürüm, platform, adımlar ve tam iletiyle sorunu bildirin. Tally formu internet gerektirir. Özel dosyaları, anahtarları ve makine bilgilerini paylaşmadan önce denetleyin.</p>
`
 },
 {
  id:'instalacao', title:`Web, masaüstü ve taşınabilir sürüm`,
  summary:`Dosyalarınızı kaydedebileceğiniz ve gerekli bağlantıları kullanabileceğiniz sürümü seçin.`,
  html:`
<h2 id="instalacao-online">Tarayıcı</h2>
<p><a href="https://app.oficinacam.com/">Web uygulamasını açın</a>. İlk yükleme için bağlantı gerekir. Hesaplama yereldir. Dosya yazma izinleri tarayıcıya göre değişir.</p>
<h2 id="instalacao-desktop">Masaüstü</h2>
<p><a href="https://www.oficinacam.com/">Resmî siteden</a> işletim sisteminize uygun paketi alın. .ofcam ilişkilendirmesini kontrol edin. SolidCraft ve MCP bağlantıları masaüstüne özgüdür.</p>
<h2 id="instalacao-fonte">Kaynak kodu</h2>
<p><a href="https://github.com/gitalexcampos/oficina-cam">Depodaki</a> güncel gereksinimleri izleyin. Proje dizininde <code>npm ci</code> ve <code>npm start</code> kullanın. Yerel sunucunun gösterdiği adresi açın.</p>
<h2 id="instalacao-portatil">Taşınabilir kullanım</h2>
<p><code>npm run portable</code> komutu <code>portable-output/Oficina-CAM.html</code> oluşturur. Tamamlanmış HTML için Node.js gerekmez. Kılavuz için <code>npm run manual</code> kullanıp dosyaları aynı klasörde tutun.</p>
<h2 id="instalacao-organizacao">Dosya düzeni</h2>
<p>Kaynakları, .ofcam dosyasını, ayar yedeklerini ve kontrol edilmiş NC çıktılarını ayrı saklayın. Taşınabilir dosyayı güncellemek projeleri otomatik taşımaz.</p>
`
 },
 {
  id:'glossario', title:`Terimler ve birimler`,
  summary:`CAM terimlerini ve tezgâha aktarılan değerleri karşılaştırın.`,
  html:`
<h2 id="glossario-termos">Terimler</h2>
<table><thead><tr><th>Terim</th><th>Anlamı</th></tr></thead><tbody>
<tr><td>Kütük</td><td>İşlenecek başlangıç malzemesi.</td></tr>
<tr><td>İşleme payı</td><td>Sonraki işlem için bilerek bırakılan malzeme.</td></tr>
<tr><td>Yanal adım</td><td>İki komşu yolun aralığı.</td></tr>
<tr><td>Düşey adım</td><td>Ardışık katmanlar arası azami iniş.</td></tr>
<tr><td>Tepe yüksekliği</td><td>Komşu pasolar arasında kalan ince sırtın yüzeyden ölçülen yüksekliği.</td></tr>
<tr><td>G54</td><td>İş parçası koordinat sistemlerinden biri.</td></tr>
<tr><td>.ofcam</td><td>Düzenlenebilir proje.</td></tr>
<tr><td>.ofpost</td><td><a href="#pos-processadores">Post işlemci profili</a>.</td></tr>
<tr><td>.cps</td><td>Desteklenen Fusion post işlemci betiği.</td></tr>
</tbody></table>
<h2 id="glossario-unidades">Birimler</h2>
<p>Metrik projelerde boyutlar mm, doğrusal ilerleme mm/dk, ivme mm/s² ve kesme hızı m/dk cinsindendir. İnç seçildiğinde sırasıyla in, in/min, in/s² ve ft/min kullanılır. Devir ve açılar değişmez. G93 modunda F sürenin tersidir. NC dosyasındaki ondalık noktayı yerel gösterime göre değiştirmeyin.</p>
`
 },
];
