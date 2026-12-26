export const workflowChapters = [
 {
  id:'inicio', title:`Başlarken`,
  summary:`Bir modeli, çizimi veya görüntüyü içe aktarın. Önce takım yollarını doğrulayın. Projeyi ve tezgâh programını ayrı kaydedin.`,
  html:`
<p>Oficina CAM hesaplamaları bilgisayarınızda yapar. STL, STEP, IGES ve OBJ modelleri, DXF ve SVG çizimleri, PNG ve JPEG görüntüleriyle çalışabilirsiniz. <a href="#gcode-pos-processador">On yerleşik son işlemciden</a> birini seçebilir veya <a href="#pos-processadores">özel bir profil</a> kullanabilirsiniz.</p>
<p>İçe aktarmadan önce sol üstten modu seçin. XYZ veya <a href="#bloco-multimodelo">çok parçalı yerleşim</a> için üç eksen kullanın. Döner eksen (A ∥ X veya B ∥ Y) için <a href="#quatro-eixos">dört eksen</a> ve <a href="#zeramento-a">sıfır ayarını</a> okuyun. <a href="#indexado">3+1</a> sabit açılarda, <a href="#rotativo">sürekli dönüş</a> kesim sırasında döner. Her iki mod da deneyseldir.</p>
<p>İlk dil İngilizcedir. Açılış penceresinde, Yardım yanındaki listede veya sistem seçeneklerinde Türkçe seçebilirsiniz. Tercihiniz kaydedilir. Açılış penceresini gizlediyseniz dişli simgesinden yeniden etkinleştirebilirsiniz.</p>
{{screenshot:workspace}}
<h2 id="inicio-roseta">Ekrandaki rozeti deneyin</h2>
<p><a download="Rosette.dxf" href="{{example:rosette}}">Örnek çizimi indirin · Rosette.dxf</a></p>
<ol><li>Modeli içe aktar ile çizimi açın. Milimetre, 88 × 88 mm ve 12 mm kalınlığı doğrulayın. X ve Y için her iki tarafta 5 mm payla 98 × 98 mm ham parça elde edin.</li><li>G54 sıfırını üst yüzeyin merkezine koyun. <a href="#entalhe-v">V Oyma</a> ile iki sınır arasındaki bandı seçin. Merkez korunmalıdır.</li><li>Bu simülasyonda 60° V freze, 0,2 mm uç, 10 mm azami çap ve kesici boyu, 5,5 mm derinlik sınırı kullanın. Turuncu kalıntıları inceleyin.</li><li><a href="#simulacao">Simülasyonu</a> sonuna kadar oynatıp meşe üzerinde uçları ve orta açıklığı inceleyin. Bu örnek fiziksel kesim tavsiyesi değildir.</li></ol>
<h2 id="inicio-primeiro-trabalho">İlk üç eksenli işiniz</h2>
<ol><li>Örnekle başlamak için kaydetmeden başlatın. Yeni proje oluşturup kaydederseniz ad ve .ofcam dosyası için konum seçin.</li><li>Modeli içe aktarın. Masaüstünde yerel dosya veya SolidCraft gövdesi seçebilirsiniz. Ağaçtan modeli açıp boyutları doğrulayın.</li><li>İşlenecek yüzü yukarı çevirip parça yönünü uygulayın. Kamerayı çevirmek parçanın yönünü değiştirmez.</li><li>Kurulumda ham parçayı ve G54 sıfırını belirleyin. Bağlama elemanlarını ekleyin.</li><li>İşlem seçin. Pasolar altında takım, hazır ayar ve kesme değerlerini kontrol edin. Geometri ve yükseklikleri belirleyin.</li><li>Hesaplayıp önizleyin, sonra işlemi ekleyin. Hesaplamak projeyi kaydetmez.</li><li>Diğer işlemleri oluşturun. Gerekirse yüzey frezeleme, kaba işleme, finiş ve en son dış kontur sırasını kullanın.</li><li>İstenen satırları işaretleyip simüle edin. Son işlem ekranından G kodunu ve ayrıca düzenlenebilir projeyi kaydedin.</li></ol>
<h2 id="inicio-escolher-estrategia">Hangi işlemi seçmeliyim?</h2>
<table><thead><tr><th>Amaç</th><th>İşlem</th></tr></thead><tbody>
<tr><td>Ham parçanın üstünü düzeltmek</td><td><a href="#faceamento">Yüzey Frezeleme</a></td></tr>
<tr><td>Düz taban veya cep</td><td><a href="#desbaste-2d">2B Kaba İşleme</a> · <a href="#adaptativo-2d">Adaptif strateji</a></td></tr>
<tr><td>Profili kesmek veya pah kırmak</td><td><a href="#contorno-externo">2B Kontur</a> · <a href="#contorno-externo-chanfro">2B Pah</a></td></tr>
<tr><td>Kabartmada fazla malzemeyi almak</td><td><a href="#adaptativo-3d">3B Kaba İşleme</a></td></tr>
<tr><td>Yüzey finişi</td><td><a href="#paralelo-3d">3B Paralel</a> · <a href="#contorno-3d-z">Sabit Z Kontur</a> · <a href="#crista-constante">Sabit Tepe Yüksekliği</a></td></tr>
<tr><td>Yuvarlak delikler</td><td><a href="#furacao-simples">Delme</a> · <a href="#furacao-fresamento">Frezeleme</a> · <a href="#furacao-alojamentos">Vida yuvaları</a></td></tr>
<tr><td>Diş açmak</td><td><a href="#furacao-rosca">Diş frezeleme</a> · <a href="#furacao-macho">Kılavuz çekme</a></td></tr>
<tr><td>İşaret ve fotoğraf</td><td><a href="#gravacao-linha">Çizgi Kazıma</a> · <a href="#entalhe-v">V Oyma</a> · <a href="#photo-vcarve">Fotoğraf V Oyma</a></td></tr>
</tbody></table>
<h2 id="inicio-tres-arquivos">Üç ayrı dosya</h2>
<p>Kaynak dosya şekli tanımlar. .ofcam modeli, kurulumları ve işlemleri yeniden düzenlemeye yarar. NC dosyası seçili işlemlerin tezgâh komutlarıdır. Bunların yanında kütüphaneler için <a href="#projetos-configuracoes">ayar yedeğini</a> saklayın.</p>
`
 },
 {
  id:'interface', title:`Çalışma alanı`,
  summary:`Üst çubuk komutları, sol ağaç proje içeriğini, sağ panel geçerli seçimin ayarlarını gösterir.`,
  html:`
<h2 id="interface-barra">Üst çubuk</h2>
<p>Sekmelerin yanındaki + ile yeni proje açın. Modeli içe aktarma sabit ham parçada mevcut yerleşime ekleme yapabilir. Takımların yanındaki oktan hazır ayarlara ve tezgâhlara, V Oyma altından Çizgi Kazımaya ulaşın. Simülasyon oku erişim analizi ve hesaplama komutlarını içerir. İşlem seçenekleri giriş türüyle değişir.</p>
<h2 id="interface-atualizacoes">Sürüm ve güncellemeler</h2>
<p>Tarayıcıda sürüm düğmesi mevcut sürümü gösterir. Yenilemeden önce kaydedin. Masaüstünde güncelleme durumunu inceleyip uygun sürüm varsa kurulumu başlatabilirsiniz. Taşınabilir kopyayı güncellemek için yeni paketi açın.</p>
<h2 id="interface-arvore">Proje ağacı</h2>
<p>Ağaçta model ayarları, kurulum, ham parça ve işlemleri açabilirsiniz. İşlem satırının kutusu işleme katılımını belirler. Görüntülemekle düzenlemek farklıdır. Ayar değiştirmek için satırdaki düzenleme komutunu kullanın.</p>
<h2 id="interface-painel">İşlem paneli</h2>
<table><thead><tr><th>Sekme</th><th>Denetlenecek değerler</th></tr></thead><tbody>
<tr><td>Pasolar</td><td>Strateji, kesici, kesme verileri, adım ve tolerans</td></tr>
<tr><td>Takım</td><td>Geometri, sap ve kullanılabilir boy</td></tr>
<tr><td>Geometri</td><td>İşlenecek ve korunacak alanlar</td></tr>
<tr><td>Yükseklikler</td><td>Üst ve alt kesme sınırı, güvenli Z</td></tr>
</tbody></table>
<h2 id="interface-vista">3B görünüş</h2>
<p>Sol tuşla döndürün, sağ tuşla kaydırın, tekerlekle yakınlaştırın. Üst ve yan görünüşleri karşılaştırın. İzometrik görünüme dönmek için <strong>3B</strong> düğmesine tıklayın. Sığdır komutuyla modeli geri getirin. Renk açıklamalarından kesimle boşta hareketi ayırt edin. Önizleme sadeleştirilirse kesin kontrolü simülasyonda yapın.</p>
`
 },
 {
  id:'projetos', title:`Projeleri kaydetme ve kurtarma`,
  summary:`Her proje ayrı bir sekmededir. Aynı .ofcam dosyasının içinde birden çok bağımsız kurulum tutulabilir.`,
  html:`
<h2 id="projetos-abas">Proje sekmeleri</h2>
<p>Dolu sekmede başka proje açmak mevcut çalışmayı korur. Sekmeyi kapatmadan önce kaydedilmemiş işaretini ve son kaydın yerini denetleyin. Aktif sekme hesabı, görünümü ve bağlantıları belirler.</p>
<h2 id="projetos-montagens">Bağımsız kurulumlar</h2>
<p>Aynı dosyada farklı modeller, ham parçalar, sıfırlar, tezgâhlar ve işlemler için kurulum ekleyin. Çift taraflı işte ilk kurulumu çoğaltın, parçayı fiziksel bağlamaya göre yeniden yönlendirin ve ikinci sıfırı doğrulayın. Çoğaltma, kavrama veya pim yerleşimini doğrulamaz.</p>
<p>Başka projeden kurulum alırken ortak CAD bağlantılarını korumak için ilgili kurulumları birlikte seçin. İçe aktarılan SolidCraft kopyalarında otomatik güncelleme duraklatılır. Önce kaynağı doğrulayın. <a href="#gcode-montagens">Birleşik çıktı</a> için kurulum sırasını kontrol edin.</p>
<p><strong>Örnek çalışma.</strong> Aynı levha üzerindeki üç parça tek bağlamada işlenecekse sabit ham parçalı bir kurulum ve üç model kullanın. İşin ikinci yüzünde levhayı ters çevirecekseniz aynı projede ikinci bir kurulum oluşturun. Ayrı bir siparişe geçiyorsanız + ile yeni proje sekmesi açın.</p>
<table><thead><tr><th>Durum</th><th>Kaydetmeden önce</th></tr></thead><tbody>
<tr><td>Kurulum kopyası</td><td>Yeni adı, bağlama yönünü, ham parçayı, Z sıfırını, fiziksel takım numaralarını ve kayıtlı yolların durumunu doğrulayın.</td></tr>
<tr><td>İkinci yüz</td><td>Dayamaların gerçek yerini, döndürme eksenini ve <a href="#bloco-origem">XY yönlerini</a> karşılaştırın. Sadece görünüşü döndürmek parçanın bağlamasını değiştirmez.</td></tr>
<tr><td>Önceki kurulumdan kalan malzeme</td><td>Kaynağın doğru kurulum olduğunu denetleyin. Önceki işlemler değişmişse bağımlı yolu tek başına üretmek yerine kaynak işlemleri yeniden hesaplayın.</td></tr>
</tbody></table>
<h2 id="projetos-inicio">Açılış seçenekleri</h2>
<p>Örnek projeyi açın, yeni bir dosya oluşturun, mevcut projeyi veya modeli yükleyin, yerel kopyayı kurtarın ya da başka bilgisayardan ayar alın. SolidCraft için pencereyi kapatıp masaüstü araç çubuğundan içe aktarın.</p>
<h2 id="projetos-conteudo">Dosya neleri saklar?</h2>
<p>Proje, gömülü geometriyi, uygun CAD kaynağını, işlem seçimlerini ve parametreleri taşır. Özel son işlemcinin seçilen sürümü proje içinde korunur. Başka bilgisayarda yeniden hesaplama gerekebilir. Kütüphaneleri ayrı taşıyın. Tezgâhtaki sıfırlar ve telafiler dosyayla ayarlanmaz.</p>
<h2 id="projetos-gravar">Kaydetme ve otomatik koruma</h2>
<p>İlk kayıtta proje adını ve hedefi seçin. Tarayıcı yazma izni verebiliyorsa ve erişim sürüyorsa otomatik kayıt dosyayı güncelleyebilir. İndirme kullanan tarayıcıda dosyanın kendiliğinden güncellendiğini varsaymayın. Durum satırını izleyin. Otomatik kayıt tüm kurulumları kapsar.</p>
<h2 id="projetos-recuperar">Yerel kopyayı kurtarma</h2>
<p>Beklenmedik kapanmada başlangıçtan veya ayarlardan yerel kopyayı açın. Tarihi, sekmeleri ve işlem sırasını kontrol ederek farklı adla kaydedin. Bilinçli olarak atılmış değişikliklerin geri gelmesi garanti edilmez. Tarayıcı verilerini temizlemek kurtarma kaydını silebilir.</p>
<h2 id="projetos-configuracoes">Ayarları taşıma</h2>
<p>Dişli simgesinden dışa aktarın. Diğer bilgisayarda içe aktarmadan önce kendi yedeğinizi alın. Araçlar, hazır ayarlar, tezgâhlar, son işlemciler ve tercihler değişebilir. Paylaşılan ayarlar ayrı projelerin yerini tutmaz.</p>
`
 },
 {
  id:'modelo', title:`Modeli içe aktarma ve parça yönü`,
  summary:`Birim, boyut, işlenecek yön ve kaynak bağlantısını ilk hesaplamadan önce doğrulayın.`,
  html:`
<h2 id="modelo-importar">Yerel dosyalar</h2>
<table><thead><tr><th>Biçim</th><th>Yapılacak kontrol</th></tr></thead><tbody>
<tr><td>STL</td><td>STL birim belirtmez. Kaynak birimini ve bilinen bir ölçüyü kontrol edin.</td></tr>
<tr><td>STEP, STP, STE, IGES, IGS</td><td>Tek parçalı CAD modelinin ölçülerini ve oluşturulan ağı inceleyin.</td></tr>
<tr><td>OBJ</td><td>Kaynak birimi seçip fiziksel boyutları doğrulayın. Doku ve malzemeler aktarılmaz.</td></tr>
<tr><td>DXF, SVG</td><td>Vektör çizimlerinde birimi, fiziksel ölçeği ve kapalı profilleri kontrol edin.</td></tr>
<tr><td>PNG, JPEG</td><td>Kabartma, vektörleştirme veya fotoğraf oyma seçin.</td></tr>
</tbody></table>
<h2 id="modelo-cad">Özgün CAD verileri</h2>
<p>STEP kaynağı ağla birlikte korunur. Uygun kapalı eğrileri <a href="#contorno-externo">2B Kontur</a> ile, düz taban ve adaları <a href="#desbaste-2d">2B Kaba İşleme</a> veya <a href="#adaptativo-2d">adaptif</a> stratejiyle kullanın. Desteklenen yüzeylerde <a href="#paralelo-3d">3B Paralel</a> takım temasını, <a href="#furacao">delik işlemleri</a> silindirik özellikleri değerlendirebilir. STL ağından gerçek CAD yayı elde edilmez.</p>
<h2 id="modelo-vetores">Vektörler</h2>
<p>ASCII DXF içindeki doğruları, yayları, çemberleri ve desteklenen çoklu çizgileri inceleyin. Eksik birimi girin. SVG metinlerini gerekirse yola çevirin. Açık çizgiler kazınabilir. Cep ve V oyma için geçerli kapalı bölgeler gerekir. Bir profildeki aralığı kaynak çizimde düzeltin.</p>
<h2 id="modelo-orientacao">Parça yönü</h2>
<p>Proje ağacından <strong>Ham parça ve parça yönü</strong> öğesini açın. <strong>Parça yönü</strong> sekmesinde X, Y ve Z dönüşlerini girip <strong>Parça yönünü uygula</strong> düğmesine tıklayın. Üstten erişimi, parçanın altını ve ham parça sınırlarını kontrol edin. Yön değişikliği eski seçimlerin ve yolların gözden geçirilmesini gerektirir.</p>
<h2 id="modelo-atualizar">Kaynağı değiştirme</h2>
<p>Model ayarından dosyayı yenileyin. Değişen boyutları, delikleri ve yüzleri kontrol edin. Artık eşleşmeyen seçimleri yeniden yapın. Masaüstü bağlantısı için <a href="#solidcraft-desktop">SolidCraft</a> bölümünü okuyun.</p>
<h2 id="modelo-exportar">Geometriyi dışa aktarma</h2>
<p>STL çıktısı ağı paylaşır. Özgün STEP sunuluyorsa CAD kaynağı için o seçeneği kullanın. İşlemleri ve kurulumları taşımak için projeyi de kaydedin.</p>
`
 },
 {
  id:'solidcraft-desktop', title:`SolidCraft bağlantısı`,
  summary:`Masaüstünde açık belgeden tek bir gövde seçin. Kaydedilmiş geometriyle SolidCraft kapalıyken de çalışabilirsiniz.`,
  html:`
<h2 id="modelo-solidcraft">CAD gövdesinden CAM projesine</h2>
<svg viewBox="0 0 760 150" role="img" aria-labelledby="modelo-solidcraft-fluxo-title"><title id="modelo-solidcraft-fluxo-title">CAD gövdesinden CAM projesine</title><desc>Etkin SolidCraft belgesindeki gövde, CAM sekmesinde ağı ve varsa STEP kaynağını günceller. Değişiklikten sonra işlemleri kontrol edip yeniden hesaplayın.</desc><g fill="#e9f2fa" stroke="#66869e" stroke-width="2"><rect x="10" y="20" width="218" height="90" rx="10"/><rect x="270" y="20" width="218" height="90" rx="10"/><rect x="530" y="20" width="218" height="90" rx="10"/></g><path d="M234 65h28m-8-7 8 7-8 7M494 65h28m-8-7 8 7-8 7" fill="none" stroke="#367bb0" stroke-width="3"/><g fill="#183347" text-anchor="middle" font-family="sans-serif" font-size="17"><text x="119" y="54">SolidCraft</text><text x="119" y="82">Etkin belge ve gövde</text><text x="379" y="54">Ağ ve varsa STEP</text><text x="379" y="82">Etkin CAM sekmesi</text><text x="639" y="54">İşlemler</text><text x="639" y="82">Kontrol et ve hesapla</text></g></svg>
<h2 id="modelo-solidcraft-conectar">Bağlantıyı kurun</h2>
<ol><li>SolidCraft belgesini açıp etkin tutun. Gerekirse Preferences → Assistant → Agents through MCP → Let AI agents connect ayarını açın. <a href="https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md" target="_blank" rel="noopener noreferrer">Resmî protokol ↗</a></li><li>Oficina CAM masaüstünde Modeli içe aktar → SolidCraft seçin. Belge, gövde ve boyutları doğrulayıp bağlantılı içe aktarın. Web sürümünde bu bağlayıcı bulunmaz.</li><li>Gövdeyi ağaçtan açıp kaynak, son güncelleme ve otomatik yenileme durumunu kontrol edin.</li></ol>
<h2 id="modelo-solidcraft-sincronizar">Güncelleme</h2>
<p>Etkin CAM sekmesinde elle yenileyin veya otomatik yenilemeyi açık tutun. Geometri değişince işlem ayarları korunur, ilgili yollar yeniden hesaplanmalıdır. Aynı kaynaktan çoğaltılan parçalar birlikte güncellenir. Uygun STEP ve eşleşen ağ saklanır. Aktarım yalnızca STL verirse eski STEP yeni ağın kaynağı sayılmaz.</p>
<h2 id="modelo-solidcraft-reconectar">Yeniden bağlanma</h2>
<p>CAD belgesini ve CAM projesini kaydedin. Asıl belgeyi yeniden açın. Kaynak ve gövde benzersiz biçimde eşleşirse bağlantı yenilenebilir. Aynı ad tek başına yeterli değildir. Başka bir gövdeyi yanlışlıkla bağlamamak için belirsiz seçimleri kontrol edin.</p>
<h2 id="solidcraft-desktop-problemas">Bağlantı sorunu</h2>
<p>Masaüstü sürümünü, izin ayarını, etkin sekmeyi, belgenin açık olduğunu ve gövdenin hâlâ mevcut olduğunu doğrulayın. Önce elle yenileyin. Değişiklik algılanmazsa boyutları karşılaştırın. Bağlantıyı kesmeden önce .ofcam yedeği alın.</p>
`
 },
 {
  id:'bloco-origem', title:`Ham parça ve iş parçası sıfırı`,
  summary:`Ham parça ölçüleri malzemeyi, iş parçası sıfırı NC koordinatlarının referansını tanımlar.`,
  html:`
{{diagram:bloco-origem}}
<h2 id="bloco-origem-margens">Model çevresinde pay</h2>
<p>Simetrik paylarda X boyu modele iki X payı eklenerek hesaplanır. Aynı kural Y için de geçerlidir. Üst ve alt paylar bağımsızdır. 80 × 40 × 10 mm modele iki yanda 5 mm, üstte 2 mm ve altta 1 mm eklerseniz 90 × 50 × 13 mm elde edilir.</p>
<h2 id="bloco-multimodelo">Sabit ham parçada birden çok model</h2>
<ol><li>Ham parça boyutlarını sabitleyin. Parça ekleyin veya ağaçta sağ tıklayıp çoğaltın. Dikdörtgen dizide satır, sütun ve aralığı seçin.</li><li>Oklarla taşıyın veya yüzlere uzaklıkları girin. X, Y ve Z dönüşleriyle merkez ve hizalamayı kontrol edin.</li><li>Otomatik doldurma veya düzensiz yerleştirmeden sonra komşular, takım ve bağlamalar arasındaki boşluğu kontrol edin. İşlemde istenen parçaları seçin.</li><li>Bağlantılı CAD kopyaları kaynağı paylaşır. Konumları ayrı kalır. Güncelleme sonrası ilgili tüm yolları gözden geçirin.</li></ol>
<h2 id="bloco-origem-campos">Koordinat alanları</h2>
<p>Model veya ham parça referansını, köşeyi ya da merkezi ve üst veya alt Z yüzünü seçin. İş parçası sıfırını tezgâhta aynı fiziksel noktada ayarlayın. Döner işleme için <a href="#zeramento-a">eksen merkezi</a> kullanılır.</p>
<h2 id="bloco-origem-clique">Görünüşte sıfır seçimi</h2>
<p>Sıfır belirleme komutunu açın ve işaretli noktaya tıklayın. G54 simgesiyle üst ve alt değerleri doğrulayın. Boydan boya kesim için <a href="#contorno-externo-placa">altlık ayarını</a> inceleyin.</p>
<p><strong>Delik merkezinde G54.</strong> Üç eksen modunda aynı komutu açın ve işaretçiyi parçanın en üst yüzeyindeki dairesel deliğin açık mavi kenarına getirin. Merkezi ve eksen oklarını kontrol edin. Yalnızca XY sıfırını ayarlamak için kenara tıklayın veya iptal etmek için Esc tuşuna basın. Dokunmatik ekranda önizleme için bir kez, onaylamak için tekrar dokunun. Z referansı ve eksen yönleri korunur. Ağdaki kenar eksikse veya merkez güvenilir biçimde belirlenemiyorsa XY değerlerini elle girin. Proje özel koordinatları kaydeder. Bu değerler deliği otomatik olarak izlemez. Parçayı döndürdükten, taşıdıktan veya güncelledikten sonra merkezi kontrol edin ve gerekirse yeniden seçin. Dışa aktarmadan önce takım yollarını yeniden hesaplayın.</p>
`
 },
 {
  id:'operacoes', title:`İşlem oluşturma ve sıralama`,
  summary:`Hesaplama geçici bir sonuç üretir. Ağaca ekleme veya güncelleme işlem ayarlarını projeye bağlar.`,
  html:`
<h2 id="operacoes-criar">İşlem oluşturun</h2>
<p>Komutu açın. Uyumlu takım ve gerekiyorsa hazır ayar seçin. Kesim alanını, Z sınırlarını ve bağlantıları belirleyin. Yolu hesaplayın. Uyarıları inceleyip işlemi ekleyin ve projeyi kaydedin.</p>
<h2 id="operacoes-editar">Düzenleyin</h2>
<p>Soldaki işlem satırında düzenleme komutunu kullanın. Parametreleri değiştirip yeniden hesaplayın. Var olan işlemi güncelleyin. İkinci bir örnek istiyorsanız çoğaltın ve bağımsız düzenleyin.</p>
<h2 id="operacoes-controles">Liste ve sıra</h2>
<p>Kutular simülasyona ve çıktıya katılan işlemleri belirler. Sıra yukarıdan aşağıdır. Örneğin önce kaba işleme, sonra finiş, en son parçayı serbest bırakan kontur uygulanır. Gereksiz adımı silmeden önce kalan malzeme bağımlılıklarını kontrol edin.</p>
<h2 id="operacoes-recalculo">Yeniden hesaplama</h2>
<p>Değişen takım geometrisi, iş parçası, yön, sıfır, bağlamalar veya önceki yollar bekleyen işlemler oluşturabilir. İlk hatayı giderin. Bir .ofcam dosyasını açtığınızda 2B Kaba İşleme için gereken önceki işlemlerden beklemede olanları önce ağaç sırasıyla yeniden hesaplayın. Taslak takım yolu hesaplanırken veya cep aranırken yeniden hesaplama yapılamaz. İşlemin bitmesini bekleyin ya da işlemi iptal edin. Önceki stok gerekiyorsa bağımlı işlemi tek başına dışa aktarmayın.</p>
<h2 id="operacoes-tempo">Süreyi yorumlama</h2>
<p>Hesaplama süresi bilgisayara, çevrim tahmini ise yol, hareketler ve tezgâh profiline bağlıdır. Çevrimleri aynı ilerleme, ivme, tolerans, bağlama ve ham parçayla karşılaştırın.</p>
<p>Bağlantı örneklerinde ölçülen takım yolları, karşılaştırmanın yapıldığı İngilizce ekran görüntüleriyle gösterilir. Her görselin açıklaması Türkçedir.</p>
`
 },
 {
  id:'geometria', title:`Siluetler, yüzler ve cepler`,
  summary:`Geometri nerede, yükseklikler hangi Z aralığında çalışılacağını belirler.`,
  html:`
{{diagram:geometria}}
<h2 id="geometria-modos">Seçim türleri</h2>
<table><thead><tr><th>Seçim</th><th>Kullanım</th></tr></thead><tbody>
<tr><td>Tüm siluet</td><td>Üstten izdüşümün içi veya dışı</td></tr>
<tr><td>Yüz</td><td>Görünen bir yüz ya da uyumlu CAD alanı</td></tr>
<tr><td>Cep</td><td>Açıklığın sınırları içinde kalan alan</td></tr>
<tr><td>Vektör</td><td>Kapalı profil, zincir veya işlem izin veriyorsa tek çizgi</td></tr>
</tbody></table>
<h2 id="geometria-faces">Yüz seçin</h2>
<p>Görünüşü eğip istenen yüzün içine tıklayın. STEP yüzünde birden çok kapalı sınır varsa 2B konturda doğru halkayı seçin. 2B kaba işlemede geçerli düz taban ve adaları, 3B finişte uygun eğim aralığını doğrulayın. Belirsiz seçimde kenardan uzakta yeniden deneyin.</p>
<p>XYZ’de tek parça için 2B veya 3B <strong>Standart kaba işleme</strong> seçin. Alçaktaki düz tabanı yüz seçimiyle işaretleyin. Taban ham parça kenarına ek pay olmadan ulaşıyorsa ve açıklıkla takım geçişi doğrulanırsa düz uçlu parmak freze dışarıda alçalıp yandan girebilir. Geçişin doğrulanamadığı seviyelerde, özel girişlerde, kalan malzeme işlenirken ve 3B yük kontrolü açıkken ilk giriş şekli korunur. Helisler dâhil her seviyeyi simüle edin. Bağlamaları ve parça dışındaki hareket mesafesini kontrol edin.</p>
<p>Düz bir yüzü daha sonra delmek için aynı bağlamada kaba işlemenin ardından helisel matkapla <strong>Basit delme</strong> veya <strong>Derin delme</strong> ekleyip sırayı yeniden hesaplayın. Freze ancak modelde merkezi, çapı ve Z seviyeleri uyumlu tam bir silindirik delik doğrulanırsa deliğin merkezi üzerinden geçebilir. Tabandaki işleme payı ve kaba işleme ilerlemesi korunur. Delme işlemini değiştirmek, silmek veya taşımak kaba işlemeyi yeniden hesaplamayı gerektirebilir. Dışa aktarma seçimini kaldırmak fiziksel işlem sırasını değiştirmez.</p>
<h2 id="geometria-cavidades">Birden fazla cep</h2>
<p>Üstten görünüşte boşluğun içine tıklayın. Seçilen her sınırı kontrol edin. Arada bağlantı varsa ortak bölge oluşabilir. Ada içinde istenmeyen kesim görünüyorsa hesabı sürdürmeden önce alanı düzeltin.</p>
<h2 id="geometria-interpretar">Vurguyu yorumlayın</h2>
<p>Seçim yalnızca mevcut işlem içindir. Vurgu, takımın her noktaya erişeceğini garanti etmez. Dar bölge, sap teması veya ters açı nedeniyle malzeme kalabilir. Erişim analizini ve simülasyonu kullanın.</p>
`
 },
 {
  id:'alturas', title:`Yükseklikler, işleme payı ve tolerans`,
  summary:`Tüm Z değerlerini seçilen referansa göre kontrol edin. Alt sınır ile iş parçası sıfırı farklı olabilir.`,
  html:`
{{diagram:alturas}}
<h2 id="alturas-campos">Temel alanlar</h2>
<table><thead><tr><th>Alan</th><th>Görevi</th></tr></thead><tbody>
<tr><td>Güvenli Z</td><td>Yatay aktarım için takımın, bağlama elemanlarının ve komşu parçaların üzerinde yeterli boşluk</td></tr>
<tr><td>Üst sınır</td><td>İşlenecek ilk bölge veya katman</td></tr>
<tr><td>Alt sınır</td><td>İzin verilen en düşük takım ucu yüksekliği</td></tr>
<tr><td>İşleme payı</td><td>Sonraki işlem için korunacak malzeme</td></tr>
</tbody></table>
<h2 id="alturas-exemplo">Sayısal örnek</h2>
<p>Ham parça üstü G54 Z0 ve kalınlık 10 mm ise alt yüzey Z−10 mm'dir. Üstte 2 mm pay varsa model üstü Z−2 mm olur. Altlığa kontrollü geçmek için <a href="#contorno-externo-placa">2B Kontur</a> ayarlarını kullanın.</p>
<h2 id="alturas-camadas">Katmanlar</h2>
<p>Azami düşey adım katman yüksekliğini sınırlar. 10 mm derinlik ve 4 mm adımda son katman daha kısa olabilir. Eşit adım ayarı varsa gerçek seviyeleri önizlemeden okuyun. 2B ve 3B kaba işlemede yanal adım geçişleri oluşturamayacak kadar küçükse hesaplama durur. Değer otomatik olarak değiştirilmez.</p>
<h2 id="alturas-faixa">Geçerli Z aralığı</h2>
<p>Üst sınır alttan yüksek olmalıdır. Pozitif ve negatif ofsetlerin yönünü inceleyin. Korunan malzeme veya takım boyu nedeniyle boş kalan aralıkta rastgele derinlik artırmayın.</p>
<h2 id="alturas-tolerancia">Tolerans</h2>
<p>Daha küçük tolerans ayrıntıyı iyileştirebilir, ancak süreyi ve NC boyutunu artırabilir. Tolerans talaş miktarı, işleme payı veya yüzey pürüzlülüğü değildir. Finişte yanal adımı ve kesici biçimini de kontrol edin.</p>
`
 },
 {
  id:'mcp-desktop', title:`Masaüstünde MCP ile yapay zekâ yardımcıları`,
  summary:`Yerel MCP sunucusu, yetkilendirdiğiniz istemcilerin açık projelere erişmesini sağlar. Web sürümünde bu sunucu yoktur.`,
  html:`
<svg viewBox="0 0 760 155" role="img" aria-labelledby="mcp-desktop-fluxo-title mcp-desktop-fluxo-desc" xmlns="http://www.w3.org/2000/svg"><title id="mcp-desktop-fluxo-title">Yardımcıdan CAM projesine</title><desc id="mcp-desktop-fluxo-desc">Yapay zekâ istemcisi yerel sunucuya kimlik doğrulamasıyla komut gönderir. Hesaplamadan önce proje ve değişiklikler denetlenir.</desc><g fill="#eaf3fb" stroke="#6a879a" stroke-width="2"><rect x="8" y="30" width="165" height="80" rx="8"/><rect x="200" y="30" width="165" height="80" rx="8"/><rect x="392" y="30" width="165" height="80" rx="8"/><rect x="584" y="30" width="165" height="80" rx="8"/></g><g fill="#18384c" font-family="system-ui,sans-serif" font-size="14" text-anchor="middle"><text x="90" y="62">YZ istemcisi</text><text x="90" y="89">MCP komutları</text><text x="282" y="62">Yerel sunucu</text><text x="282" y="89">Anahtar ve izin</text><text x="474" y="62">Hedef proje</text><text x="474" y="89">Sürüm denetimi</text><text x="666" y="62">Oficina CAM</text><text x="666" y="89">Veriler ve yollar</text></g><g stroke="#4381a6" stroke-width="3" fill="none"><path d="M177 70h17m-7-6 7 6-7 6 M369 70h17m-7-6 7 6-7 6 M561 70h17m-7-6 7 6-7 6"/></g></svg>
<h2 id="mcp-desktop-ativar">Bağlanma</h2>
<p>Sistem ayarlarında MCP sunucusunu etkinleştirin. Varsayılan bağlantı noktası <code>49731</code>, adres <code>http://127.0.0.1:49731/mcp</code> şeklindedir. Uygulayıp etkin durumu bekleyin. HTTP yapılandırmasını güvenilir istemciye kopyalayın.</p>
<h2 id="mcp-desktop-controles">Erişim denetimi</h2>
<p>Önce yalnızca okuma yetkisiyle proje bilgilerini sınayın. Değişikliklere ancak yedek aldıktan sonra izin verin. Anahtarı paylaşmayın. Anahtar yenilendiğinde istemciyi de güncelleyin. Kullanmayacaksanız sunucuyu kapatın. İstemcinin hangi verileri uzaktaki hizmetlere gönderdiğini ayrıca kontrol edin.</p>
<table><thead><tr><th>Ayar</th><th>Nasıl kullanılır?</th></tr></thead><tbody>
<tr><td>Sunucu</td><td>İlk açılışta kapalıdır. Etkinleştirdikten sonra uygulamayı açık tutun. Tercih kayıtlıysa uygulama hazır olduğunda sunucu yeniden başlar.</td></tr>
<tr><td>Yerel adres</td><td>İstemci aynı bilgisayarda çalışmalıdır. Başka bilgisayardaki bir hizmet için 127.0.0.1 kendi bilgisayarını ifade eder. Adresin sonundaki <code>/mcp</code> bölümünü koruyun.</td></tr>
<tr><td>Yetkilendirme anahtarı</td><td>Salt okunur erişimde de zorunludur. Ekran görüntüsünde veya destek iletisinde göstermeyin. Yeni anahtar oluşturduğunuzda eski istemci yapılandırması geçersiz olur.</td></tr>
<tr><td>Değişiklik izni</td><td>İstemciye proje oluşturma, işlem değiştirme ve hesaplatma gibi görevler verilecekse açın. Paylaşılan kütüphaneler yalnızca okunur. Çalışma bittikten sonra yetkileri gözden geçirin.</td></tr>
</tbody></table>
<p>Sunucu yalnızca yerel bağlantı kabul etse de seçtiğiniz yapay zekâ istemcisi aldığı verileri kendi sağlayıcısına iletebilir. Gizli bir parçayla çalışmadan önce istemcinin çalışma biçimini ve veri politikasını kontrol edin.</p>
<h2 id="mcp-desktop-configuracao">İstemci örneği</h2>
<p>Aşağıdaki YOUR_KEY yer tutucusunu yerel anahtarla değiştirin. İstemcinizin beklediği alanları doğrulayın.</p>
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
<h2 id="mcp-desktop-projetos">Proje ve sürüm</h2>
<p>Hedefi <code>projectId</code>, beklenen sürümü <code>expectedRevision</code> ile belirtin. Başka bir kullanıcı işlemi araya girdiyse güncel durumu okuyun. Etkin sekmede çalışan komutlardan önce doğru projeyi etkinleştirin. Hesaplama kimliğini <code>jobId</code> ile izleyin.</p>
<p><strong>Uygulamalı deneme.</strong> Bir örnek proje kopyası açıp aşağıdaki sırayı izleyin.</p>
<ol><li><code>get_status</code> ve <code>list_projects</code> ile bağlantıyı, izinleri ve sekme listesini okuyun. Hedef projeyi adıyla birlikte kimliğinden doğrulayın.</li>
<li>Gerekiyorsa <code>activate_project</code> ile doğru sekmeye geçin. <code>get_project</code> yanıtındaki <code>revision</code> alanını kaydedin. Değişiklik yapmadan önce arayüzde bekleyen düzenlemeleri bitirin.</li>
<li><code>get_operation_schema</code> ile birimleri ve desteklenen seçenekleri alın. Kütüphane verilerini <code>kind</code>, <code>offset</code> ve <code>limit</code> ile sayfa sayfa okuyabilirsiniz. Takım seçiminde çapı, tipi, numarayı ve kullanılabilir boyu kontrol edin.</li>
<li>İzin verdiyseniz geçerli sürümü göndererek işlemi ekleyin. Değişiklikten sonra yeni sürümü tekrar okuyun. Sürüm reddedilirse önce kullanıcının yaptığı son değişiklikleri inceleyin. Rastgele bir sürüm numarasıyla yeniden denemeyin.</li>
<li>Hesaplama kimliğini alın ve durumu <code>get_job</code> ile izleyin. <code>running</code> işlemin sürdüğünü gösterir. <code>completed</code> durumunda tüm yollar birlikte uygulanır. Hesaplama başarısız olursa, proje değişirse veya görev iptal edilirse görev projeyi değiştirmez.</li>
<li>Simülasyonu açıp geçişleri, kalan malzemeyi ve bağlama boşluğunu doğrulayın. İstemci tezgâhı çalıştırmaz ve iş milini başlatmaz. NC dosyasını denetleme sorumluluğu kullanıcıdadır.</li></ol>
<p>Yüz seçiminde üçgen kimlikleri kullanılabilir. Cep seçimi önceden projede bulunmalıdır. Asistan geometriden keyfî bir cep zinciri türetmez. Karmaşık yüz ve sınır seçimlerini 3B görünüşte doğrulayın.</p>
<h2 id="mcp-desktop-recursos">Komutlar</h2>
<table><thead><tr><th>Komut</th><th>Görevi</th></tr></thead><tbody>
<tr><td><code>get_status</code> / <code>list_projects</code></td><td>Durum, proje kimlikleri ve sürümleri.</td></tr>
<tr><td><code>get_project</code></td><td>Model bilgisi, kurulum, işlemler ve sonuçlar. Özel dosya yollarını vermez.</td></tr>
<tr><td><code>get_libraries</code> / <code>get_operation_schema</code></td><td>Kütüphaneler, parametreler, birimler ve varsayılanlar. Sayfa başına grup sınırı 100 kayıttır.</td></tr>
<tr><td><code>create_project</code> / <code>activate_project</code></td><td>Bağımsız sekme oluşturur veya sürüm kontrolüyle etkinleştirir.</td></tr>
<tr><td><code>import_stl</code></td><td>Dosya içeriğini alır. Değiştirme için <code>replaceExisting: true</code> gerekir.</td></tr>
<tr><td><code>update_setup</code></td><td>Ham parça, yön, tezgâh, ad veya sıfırı günceller.</td></tr>
<tr><td><code>add_operation</code> / <code>update_operation</code></td><td>Parametre ekler veya değiştirir. Ayrı hesaplama gerekir.</td></tr>
<tr><td><code>remove_operation</code></td><td>İşlemi siler ve bağımlı sonuçları geçersiz kılar.</td></tr>
<tr><td><code>reorder_operations</code> / <code>select_operations</code></td><td>Sıralamada her kimlik bir kez yer alır. Seçim simülasyonu ve çıktıyı etkiler.</td></tr>
<tr><td><code>calculate_operations</code></td><td>Tek işlem veya dizinin hesabını başlatır.</td></tr>
<tr><td><code>get_job</code> / <code>cancel_job</code></td><td><code>jobId</code> ile yalnızca işi başlatan oturumdan izleyin veya iptal edin. İptal için yazma izni gerekir. Önceki yollar korunur.</td></tr>
<tr><td><code>export_gcode</code></td><td><code>NC_ACCESS_DENIED</code> hatası döndürür.</td></tr><tr><td><code>export_project</code></td><td>Her kopya için MCP istemcisini, projeyi ve revizyonu kontrol edip süre dolmadan uygulamada onaylayın. Kopya CAD verilerini ve tüm kurulumları içerir. Değişiklik izni kopyalamaya yetmez. Projeyi değiştirmek veya kapatmak erişimi sonlandırır. Özel son işlemci içeren projeleri uygulamadan dışa aktarın.</td></tr>
<tr><td><code>read_artifact</code></td><td>Çıktı içeriğini sırasıyla okur.</td></tr>
<tr><td><code>capture_view</code> / <code>set_view</code></td><td>Görünüşü PNG olarak alır veya kamerayı ayarlar. Parçanın yönü değişmez.</td></tr>
<tr><td><code>show_simulation</code> / <code>close_simulation</code></td><td>Simülasyonu açar veya kapatır. Açmak tek başına doğrulama değildir.</td></tr>
</tbody></table>
<h2 id="mcp-desktop-arquivos">Dosya aktarımı</h2>
<p>STL verisini <code>dataBase64</code> ile gönderin. Kodlamadan önce en çok 25 MiB kabul edilir. İstemci sınırı aşılırsa arayüzden yükleyin.</p>
<p>Çıktının <code>artifactId</code> kimliğiyle sıfırdan başlayıp <code>nextOffset</code> üzerinden <code>eof</code> değerine kadar ilerleyin. Uzunluklar UTF-8 baytlarıdır. Her okumada en çok 65.536 baytı sırayla birleştirin. Proje çıktısı otomatik kayıt hedefi belirlemez.</p>
<p>NC programını yerel olarak inceleyip dışa aktarın. Proje değişikliklerine izin vermek veya <code>postProcessor</code> (<code>mach3</code>, <code>grbl</code>, <code>linuxcnc</code>) seçmek NC erişimi sağlamaz. MCP ayarları değiştirildiğinde veya anahtar yenilendiğinde önceki çıktı kimlikleri geçersiz olur.</p>
<p>Çıktılar bellekte değişmez kopyalar hâlinde tutulur. Ömürleri 30 dakikadır. Önbellek en fazla dört çıktı ve 128 MiB tutabilir. Eski kayıt daha önce düşerse yeniden dışa aktarın ve yeni kimlikle ilk bayttan başlayın. UTF-8 karakterleri birden çok bayt içerebildiğinden sonraki konumu elle hesaplamak yerine yanıttaki değeri kullanın. Dosyayı diske yazma işi istemciye aittir.</p>
<h2 id="mcp-desktop-problemas">Hatalar</h2>
<p>Adres, bağlantı noktası, Bearer anahtarı ve izinleri doğrulayın. Meşgul uygulamada işlemin bitmesini bekleyin. Sürüm uyuşmazlığında yeniden okuyun. <a href="#solidcraft-desktop">SolidCraft bağlantısı</a> bu sunucudan bağımsızdır.</p>
`
 },
 {
  id:'preparacao-imagens', title:`Görüntüleri hazırlama`,
  summary:`PNG veya JPEG dosyasını açın. Yükseklik haritası, vektör veya doğrudan fotoğraf oyma arasında seçim yapın.`,
  html:`
<h2 id="imagem-relevo">3B kabartma</h2>
<p>Kırpma, genişlik, yükseklik, taban, kabartma ve çözünürlüğü ayarlayın. Açık ve koyu alanları gerekirse ters çevirin. Gri tonlar veya dengeli yöntem arasında geçiş yapın. Yerel yükseltme, alçaltma ve yumuşatma için fırça yarıçapını ve gücü ayarlayın. Işığı çevirip kenarları kontrol edin. Görüntüden gerçek nesne derinliği ölçülmez.</p>
{{screenshot:relief}}
<p>Oluşturduktan sonra ağaçtaki modeli yeniden açabilirsiniz. İlgili işlemlerin seçimlerini gözden geçirip yeniden hesaplayın. Düzenlenebilir projeyi PNG veya STL çıktısına ek olarak saklayın.</p>
<h2 id="vetor-desenho">Çizimden vektör</h2>
<p>Kapalı alanlar için kenar, açık çizgiler için orta çizgi seçin. Eşik ve ayrıntı ayarlarını değiştirirken özgün görüntüyle üst üste karşılaştırın. Deliklerin korunduğunu, ince çizgilerin kopmadığını ve küçük parçaların silinmediğini doğrulayın.</p>
{{screenshot:vector}}
<h2 id="vetor-foto">Fotoğraftan vektör</h2>
<p>Yerel kontrast veya ton azaltmayla çalışın. Önce büyük şekilleri ayırın. Fazla ayrıntıyı eleyip göz, yazı ve dar boşlukları büyüterek inceleyin. Tonları paralel kanallarla işlemek isterseniz <a href="#photo-vcarve">Fotoğraf V Oyma</a> kullanın.</p>
<h2 id="vetor-conferencia">Son kontrol</h2>
<p>Fiziksel boyutları ve minimum işlenebilir genişliği doğrulayın. Kapalı bölgeleri <a href="#entalhe-v">V Oyma</a>, tek çizgileri <a href="#gravacao-linha">Çizgi Kazıma</a> ile deneyin. Ağaca dönüp vektörü düzenlerseniz etkilenen yolları yeniden hesaplayın.</p>
`
 },
];
