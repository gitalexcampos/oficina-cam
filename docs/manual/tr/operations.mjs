import {translateText} from '../../../src/i18n/i18n.js';
const ui=key=>translateText(key,'tr');

export const operationChapters = [
 {
  id:'faceamento', title:`Yüzey Frezeleme`,
  summary:`Kütüğün üst yüzeyini tarayın. Gerekirse her kenarda taşma payı ve ek pasolar tanımlayın.`,
  html:`
{{diagram:faceamento}}
<h2 id="faceamento-comportamento">Başlangıç yüzeyi</h2>
<p>Üst pay dâhil kütük üstü başlangıç düzlemidir. Varsayılan tek paso nominal yüzeyi tarar. Üstten kalınlık almak için çoklu pasoları etkinleştirin. Bu işlem ayrıca finiş payı eklemez.</p>
<h2 id="faceamento-campos">Pasolar</h2>
<table><thead><tr><th>Ayar</th><th>Etkisi</th></tr></thead><tbody>
<tr><td>Yanal adım</td><td>Komşu yollar arasındaki uzaklık. Düz kesen bölgeye uygun seçin.</td></tr>
<tr><td>X ve Y taşması</td><td>Yalnızca takım yolunu genişletir. G54 ve simüle edilen stok değişmez.</td></tr>
<tr><td>Ek pasolar</td><td>Her ek pasoda programlanan miktarda daha aşağı inilir.</td></tr>
</tbody></table>
<h2 id="faceamento-programar">Programlama</h2>
<ol><li>Tüm kütüğü veya uygun sınırlı alanı seçin. Plaketli yüzey frezesinde tüm kütük ve malzeme dışından giriş gerekir.</li><li>Düz tabanı, kesici boyu ve devir sınırını doğrulayın. Köşe radyüslü veya konik düz tabanlı takımda adımı düz çapla sınırlayın.</li><li>İlk yaklaşmayı, son düzlemi ve kenarlardan taşmayı kontrol edip hesaplayın.</li></ol>
<h2 id="faceamento-exemplo">Örnek</h2>
<p>G54 üstte sıfırsa başlangıç pasosu Z0'dadır. 0,5 mm'lik üç ek paso sırasıyla −0,5, −1 ve −1,5 mm seviyelerini işler.</p>
<h2 id="faceamento-conferir">Simülasyonda kontrol</h2>
<p>Sınırlı alan düşey giriş gerektirebilir. Takımın dalışa uygunluğunu doğrulayın. Taşmada bağlama elemanlarına, tutucuya ve eksen sınırlarına bakın. Gerçek kütük tanımlı boyuttan büyükse fazlalık simülasyonda görünmez.</p>
`
 },
 {
  id:'desbaste-camadas', title:`Katmanlı kaba işleme (eski projeler)`,
  summary:`Eski projelerdeki paralel kaba işleme yollarını yorumlayın. Yeni bir proje için güncel 3B kaba işlemeyi değerlendirin.`,
  html:`
{{diagram:desbaste-camadas}}
<h2 id="desbaste-camadas-comportamento">Çalışma ilkesi</h2>
<p>Takım her Z katmanında paralel çizgiler izler. Modelin korunması gereken bölümlerinde yükselir. Katman aralığı, çizgi aralığı ve yüzey örnekleme hassasiyeti bağımsızdır.</p>
<h2 id="desbaste-camadas-campos">Alanlar</h2>
<p>Yön, tarama doğrultusunu seçer. Yanal adım iki komşu çizgi arasındaki uzaklıktır. Düşey adım katmanlar arasındaki üst sınırdır. İşleme payı sonraki finiş için malzeme bırakır.</p>
<h2 id="desbaste-camadas-programar">Eski projeyi açma</h2>
<p>Önce farklı adla kaydedin. Geçerli tezgâh ve takımın kayıtlı değerlerle eşleştiğini doğrulayın. Yükseklikleri ve alanı inceleyin. Eski yol güncel değilse diğer işlemlerle birlikte yeniden hesaplayın.</p>
<h2 id="desbaste-camadas-exemplo">Örnek</h2>
<p>Bir adanın üzerinden geçen çizginin Z hareketini yan görünüşte izleyin. Üst katmanlarda tüm alan açık görünebilir. Daha altta takım adaya yaklaştığında yükselmeli ve parçadan çıktıktan sonra inmelidir.</p>
<h2 id="desbaste-camadas-limites">Sınırlar</h2>
<p>Dar bölgeler takım çapından dolayı işlenmeyebilir. Bu tarama sistemi sabit radyal yük sağlamaz. <a href="#adaptativo-3d">3B Kaba İşleme</a> ile karşılaştırırken aynı kütüğü, takımı ve işleme payını kullanın.</p>
`
 },
 {
  id:'adaptativo-3d', title:`3B Kaba İşleme`,
  summary:`Kabartma ve hacimli parçaların çevresindeki fazla malzemeyi katmanlar hâlinde kaldırın. Finiş için pay bırakın.`,
  html:`
{{diagram:adaptativo-3d}}
<h2 id="adaptativo-3d-comportamento">Katmanlar ve duvarlar</h2>
<p>Takım, her kesme seviyesinde parçanın ve adaların çevresinde konturları izler. Eğimli duvarlardaki basamakları küçültmek için aşağıdan yukarı doğru ara pasolar eklenebilir. Bunlar tüm cebi baştan işlemez. <a href="#geometria-faces">Açık yüzlerde</a> takım kütük kenarından girebilir.</p>
<h2 id="adaptativo-3d-estrategias">Strateji seçimi</h2>
<table><thead><tr><th>Strateji</th><th>Ne zaman seçilir?</th></tr></thead><tbody>
<tr><td>Standart</td><td>Konturlarda yanal adımla çalışmak için. Adım tek başına sabit yük garantisi vermez.</td></tr>
<tr><td>Adaptif</td><td>Mevcut malzemeye göre geçişi değiştirmek ve radyal kavramayı sınırlamak için.</td></tr>
<tr><td>Trokoidal</td><td>Dar bölgelerde birbirini izleyen kavislerle ilerlemek için.</td></tr>
<tr><td>Otomatik</td><td>Geometriye göre adaptif ve trokoidal yolları değerlendirmek için. Tüm bölge aynı stratejide kalabilir.</td></tr>
</tbody></table>
{{screenshot:roughing3d}}
<h2 id="adaptativo-3d-campos">Kesme ayarları</h2>
<p>Düşey adım ve ara duvar adımını ayrı ayarlayın. Adaptifte yanal adımın yerini radyal kavrama alır. Takım çapının %1,1–50 aralığını ve kesiciden kalın olmayan sapı kullanın. Helis ayrıca denetlenir. Radyal hedef gerçek kesme kuvvetini ölçmez.</p>
<h2 id="adaptativo-3d-programar">Programlama</h2>
<ol><li>Yüz, siluet veya cep seçin. İşlenecek alanla korunacak adaları kontrol edin.</li><li>Geçerli takımı, devir ve ilerlemeleri tanımlayın. Helis sığacak alan ve giriş kapasitesini doğrulayın.</li><li>Z aralığını ve finiş payını seçin. Hesaplayın, katmanları inceleyin ve ağaca ekleyin.</li></ol>
<h2 id="adaptativo-3d-exemplo">Örnek</h2>
<p>Üstten 8 mm derinliğe kadar 2 mm azami adımla dört ana aralık beklenir. Eğimli duvarlarda ek ara seviyeler görülebilir. Sonuçtaki gerçek seviyeleri ve kalan malzemeyi esas alın.</p>
<h2 id="adaptativo-3d-ligacoes">Katman içi bağlantılar</h2>
<p>Aynı seviyede açılmış alandan geçiş doğrulanırsa kısa bir Z yükselmesiyle bağlantı yapılabilir. Uygun boşluk yoksa normal geri çekilme gerekir. Bağlantının adadan veya işlenmemiş malzemeden geçmediğini inceleyin.</p>
<h2 id="adaptativo-3d-cantos">Köşe yükü ve hareket</h2>
<p>Keskin köşelerde uygun yer varsa küçük teğet geçiş ve azaltılmış ilerleme kullanılabilir. Mach3 için 3B başlangıç modu G64'tür. Köşe yuvarlama kavramayı artırabilir. Kritik hareketlerde tam duruş için uyumlu karma modu veya G61 seçimini değerlendirin.</p>
<h2 id="adaptativo-3d-conferir">Son kontrol</h2>
<p>Özellikle ilk giriş, komşu duvar, ada ve üstte kalan malzeme çevresinde sap ve tutucu boşluğuna bakın. Yetersiz erişimde takım boyunu gerçekte olduğundan büyük girmeyin.</p>
<h2 id="adaptativo-estoque-restante">Önceki işlemlerden kalan malzeme</h2>
<p>Aynı kurulumdaki önceki yolları hesaplayın. Daha küçük takımın işleminde kalan malzemeyi kullanın. Önceki kesicinin erişemediği köşeler ve alan seçimi dışında kalan şeritler yeniden değerlendirilebilir. Önceki takım, geometri, sıra veya Z değişirse bağımlı işlemleri yenileyin. Üç eksenli üstten işlem varsayımı ters açıların tümünü doğrulamaz.</p>
`
 },
 {
  id:'desbaste-2d', title:`2B Kaba İşleme`,
  summary:`Düz tabanlı cepleri veya tanımlı alanları tek ya da birden çok seviyede boşaltın.`,
  html:`
{{diagram:desbaste-2d}}
<h2 id="desbaste-2d-comportamento">Kesme alanı</h2>
<p>Bir konturun çevresini izlemek yerine tüm erişilebilir alanı tarar. İç tarafta seçili bölgeyi, dış tarafta kütük sınırına kadar olan kısmı işler. STEP tabanında gerçek sınırla iç halkaları, DXF ve SVG dosyalarında kapalı profilleri doğrulayın.</p>
<h2 id="desbaste-2d-ordem">Hangi cep önce?</h2>
<p>Yeni işlemlerde cep sırası her cebi kendi derinlikleri boyunca bitirir. Özellikle uzak iki cepte her katta uzun geçiş yapılmasını azaltır. Katman sırası tüm cepleri aynı seviyede işler. Eski sıra ayarı olmayan işlemler katman sırasını koruyabilir. Ortak açıklıklar önce birlikte işlenir.</p>
<h2 id="desbaste-2d-campos">Pasolar ve strateji</h2>
<table><thead><tr><th>Seçenek</th><th>Kontrol</th></tr></thead><tbody>
<tr><td>Standart</td><td>Yanal adım, düşey adım ve işlem yönü</td></tr>
<tr><td>Adaptif</td><td><a href="#adaptativo-2d">Radyal kavrama ve helis</a></td></tr>
<tr><td>Trokoidal</td><td>Kesici ve kanal boşluğu, yaklaşma ve çıkış</td></tr>
<tr><td>Otomatik</td><td>Bölgeye göre geçişler ve gerçek yük sınırı</td></tr>
</tbody></table>
{{screenshot:roughing2d}}
<h2 id="desbaste-2d-altura-anterior">Önceki işlem yüksekliği</h2>
<p>Tek düzlemde önceki işlemin en düşük kesme yüksekliği, geçerli alt ve üst sınıra ve işleme payına göre değerlendirilir. Önceki yol güncel olmalıdır. İstenen kesin derinlik için yükseklik referansını ve çoklu paso sınırını açıkça seçin.</p>
<h2 id="desbaste-2d-paredes">Duvar payı</h2>
<p>Önceki işlem duvarlarda pay bıraktıysa kısa kesiciyle sapı duvara sürtmeyin. CAM gerekli mesafeyi korumak için pasoları uzaklaştırabilir. Uyarı ve kalan kenar şeridini denetleyin.</p>
<h2 id="desbaste-2d-programar">Programlama</h2>
<ol><li>Düz tabanlı takım ve uygun strateji seçin. Geometride <a href="#geometria-faces">yüzleri</a> veya cepleri işaretleyin.</li><li>İç veya dış tarafı, yanal adımı ve işleme payını doğrulayın. Katmanlı çalışmada modele kadar veya çizim için sabit derinlik tanımlayın.</li><li>Düşey adımı, <a href="#operacoes-ligacoes">giriş ve çıkışı</a> denetleyin. Hesaplayıp her seviyeyi simüle edin.</li></ol>
<h2 id="desbaste-2d-exemplo">Örnek</h2>
<p>10 mm derinlik ve 4 mm azami inişte 4, 8 ve 10 mm derinlikleri kontrol edin. Cep sıralamasında ikinci cebin ilk pasosundan önce ilk cep tamamlanmalıdır. Uyarlamalı ağ kullanılan ceplerde program duvarların ve adaların çevresindeki kapsamı denetler. Dar geçitlerde freze çapı, işleme payı ve her iki taraftaki boşluklar için yeterli yer olup olmadığını simülasyonda kontrol edin.</p>
<p>XYZ’de tek bir parça üzerinde X veya Y eksenine paralel dikdörtgen kanalın düz tabanını yüz veya STEP cep tabanı olarak seçin. Kanala sığan ve kesici ağız uzunluğu tüm derinliğe yeten düz uçlu bir parmak freze kullanın. <strong>2B Kaba İşleme</strong> sırasında standart, adaptif, trokoidal veya otomatik stratejide ve <strong>3B Kaba İşleme</strong> sırasında standart veya kavrama kontrollü stratejide takım yolu, köşeleri temizlemek için kanalın bir veya iki ucundan otomatik olarak dışarı uzanabilir.</p>
<p>Program, taban ile dış yüzün açıklığın tüm genişliği boyunca ortak bir kenarı olduğunu ve bu yönde ek kütük payı bulunmadığını doğrular. Kapalı uçlar korunur. Deneysel 2B stratejilerde ve 3B kaba işlemede ayrıca geçişi engelleyen geometri, kayıtlı bağlama elemanı veya açıkça tanımlanmış giriş ve çıkış hareketleri bulunmamalıdır. Simülasyonda köşelerde kalan malzemeyi ve frezenin kütük dışına ne kadar çıktığını inceleyin. Gerçek kütüğü, bağlamayı ve tezgâhın kullanılabilir hareket mesafesini kontrol edin.</p>
<h2 id="desbaste-2d-problemas">Alan boş görünüyorsa</h2>
<p>Seçilen tarafı, geçerli Z aralığını ve ada ile duvar arasındaki net genişliği inceleyin. Helis sığmıyorsa daha küçük takım veya uygun giriş kullanın. Bağlama uyarısını yok saymayın.</p>
`
 },
 {
  id:'contorno-externo', title:`2B Kontur`,
  summary:`Parçayı kesmek, iç deliği izlemek veya desteklenen çizgileri işlemek için profil ve takım tarafını belirleyin.`,
  html:`
{{diagram:contorno-externo}}
<h2 id="contorno-externo-comportamento">Sınırı seçin</h2>
<p>Tüm siluet, cep, yüz veya vektör profili kullanın. STEP yüzünde birden fazla halka varsa kesilecek olanı ayrıca seçin. İç delikle dış çevreyi ayırt edin. Takım yolu, kesici merkezine göre telafi edilir.</p>
<p>Her yeni girişte hızlı hareket stok üst yüzeyinin 2 mm üzerinde veya daha alçaktaysa güvenli Z seviyesinde biter. Yanal giriş daha yüksekte başlıyorsa hızlı hareket o yükseklikte biter. Kalan inişte dalış ilerlemesi kullanılır. Yandan giren form takımları ve açık çizgilerdeki yanal girişler, güvenli Z seviyesinden ilerlemeyle inmeye devam eder.</p>
<h2 id="contorno-externo-rampa">Sürekli rampa</h2>
<p>Kapalı bir iç veya dış profil için Pasolar sekmesinde Sürekli rampa seçeneğini kullanın. Rampa için uygun, kesici boyu tüm derinliğe yeterli düz, köşe radyüslü veya düz uçlu konik parmak freze seçin.</p>
<p>Kesme yönü altında Aynı yönlü veya Zıt yönlü seçin. Kontur tarafı ve iş milinin dönüşü ilerleme yönünü belirler. Dönüş yönü değişirse yeniden hesaplayın. Köprüsüz STEP veya DXF dairelerinde sürekli rampa, Z ile G2/G3 kullanabilir. Helis doğrulanamazsa iniş G1 ile yapılır. Özgün (G1) eski projelerdeki rampayı korur.</p>
<p>5 mm derinlik için tur başına 0,5 mm, en fazla 2° açı ve bir finiş turu ayarlayın. Rampa ilerlemesini takıma göre seçin. Telafi edilmiş çevre yeterliyse takım geri çekilmeden 10 turda iner ve 11. turu sabit Z seviyesinde tamamlar. Kısa profillerde açı sınırı daha fazla tur gerektirebilir. Derinlik eşit dağıtılır.</p>
<p>Hesaplamadan sonra gerçek iniş miktarını, tur sayısını ve tahmini süreyi kontrol edin. Tutma köprülerindeki yükselmeleri ve profiller arası geçişleri simüle edin. 1 ile 10 arasında finiş turu seçebilirsiniz. Tek tek seçilen çizgilerde bu mod kullanılamaz.</p>
<p>Devir sayısı, ağız sayısı, diş başına ilerleme veya kesme hızı (Vc) değiştiğinde rampa ilerlemesi kesme ilerlemesiyle aynı oranda değişir. Kesme ilerlemesini doğrudan düzenlediğinizde rampa ilerlemesi aynı kalır. Yeni bir oran belirlemek için rampa ilerlemesini düzenleyin. Dalış ilerlemesi değişmez.</p>
<h2 id="contorno-externo-passadas">Taraf, ofset ve pasolar</h2>
<p>Kapalı profillerde çoklu paso 10° değerine kadar tam tur kullanır. 10,1° ile 89,9° arasında rampa tur bitmeden sona erebilir. Uygunsa dikey dalma için 90° girin. Sürekli rampa 45° değerine kadar tur başına iniş sınırını da korur. Tek paso sınırı 10° değeridir.</p>
<p>Tek bir XYZ parçasında kapalı bir profil için <strong>Pasolar → Derinlik pasoları → Çoklu paso → Rampa açısı 90°</strong> seçin. Kütüğün üstünden başlayın, en büyük düşey adımı ayarlayın, ek genişliği sıfırda bırakın ve yanal giriş ile çıkışı kapatın. Freze her katmanda aynı XY noktasında dalar ve profili bir kez dolaşır. Ek seviyeleme turu yoktur. Eski projelerde kayıtlı mod korunur.</p>
<p>Üreticinin dikey dalmaya uygun gördüğü, merkezden kesen düz uçlu parmak freze kullanın. Modu seçtikten sonra eksenel ilerlemeyi <strong>Takım → Dalma</strong> alanına girin veya <a href="#ferramentas-cadastrar">kütüphanedeki frezeyi yeniden uygulayıp</a> değeri doğrulayın. Takımın tabana eriştiğini kontrol edin. Köprü varsa dalma noktasının açık olduğu doğrulanmalıdır. Parçayı ve içinden kesilen bölümü kesim sonuna kadar sabitleyin. Serbest kalan bölüm tehlikelidir.</p>
<p>Ek ofset başlangıçta kapalıdır. Ø20 mm sınırda 2 mm iç ofset Ø16 mm, dış ofset Ø24 mm hedef verir. Ardından takım yarıçapı uygulanır. Ofset sınırı yok ederse daha küçük değer kullanın. Rampa kullanıyorsanız yeterli uzunluk bırakın.</p>
<h2 id="contorno-externo-linhas">Çizgiler ve yandan kesen takımlar</h2>
<p><strong>Geometri → Çizgileri seç</strong> ile düz çizgileri seçin. Düz uçlu, köşe radyüslü veya düz uçlu konik parmak frezede <strong>Okun solu</strong> ya da <strong>Okun sağı</strong> seçeneğini kullanın. Seçili çizginin beyaz okuna tıklayınca yalnız o çizginin kesme tarafı değişir. Rampa yönü aynı kalır. Eski tarafı geri getirmek için oka tekrar tıklayın. Seçimi kaldırmak için çizgiye okun dışında tıklayın. Sarı çizgi takım merkezinin yolunu gösterir.</p>
<p>Uyumlu açık çizgide yönü ve uçları kontrol edin. Kırlangıç kuyruğu, T kanal, Keyhole veya yandan kesen özel profilde giriş ve çıkış için takım başı sığmalıdır. Kör kanalda kesme derinliğinde geri dönün. Baş malzeme içindeyken Z yükseltilmemelidir. Kenar yuvarlamada rulmansız kesici uç ve en çok köşe yarıçapı kadar derinlik kullanın.</p>
<h2 id="contorno-externo-placa">Altlığa kontrollü giriş</h2>
<p>XYZ modunda <strong>${ui('Contorno 2D')} → ${ui('Alturas')}</strong> açın. <strong>${ui('Referência do limite inferior')}</strong> için <strong>${ui('Placa de sacrifício')}</strong> seçin. <strong>${ui('Penetração · mm')}</strong> alanına en az 0,001 mm girin. Üstü G54 Z0 olan 10 mm malzemede <strong>0,2</strong> mm ek giriş takım ucunu G54 Z−10,200 mm konumuna götürür. Altlığın kalınlığını, köprüleri ve tutma düzenini fiziksel olarak doğrulayın.</p>
<h2 id="contorno-externo-guias">Tutma köprüleri</h2>
<p>Dikdörtgen veya üçgen köprüler parçayı kesim sonunda yerinde tutar. Genişlik ve yüksekliği parça, takım ve tutmaya göre belirleyin. Yükseklik alt kesme çizgisinden ölçülür. Altlığa giriş etkinse parçanın içindeki gerçek köprü kalınlığını ayrıca kontrol edin.</p>
<h2 id="contorno-externo-programar">Programlama</h2>
<ol><li>İç delikleri dış çevreden önce planlayın. Uygun profili ve tarafı seçin.</li><li>İniş şeklini, adımı, son derinliği ve gerekiyorsa köprüleri ayarlayın.</li><li>Her giriş ve son geri çekilmeyi simüle edin. Parça serbest kaldığında hareket etmeyeceğini doğrulayın.</li></ol>
<h2 id="contorno-externo-exemplo">Merkez yolu örneği</h2>
<p>Ø20 mm dış hedef ve Ø4 mm düz frezeyle ek pay yoksa takım merkezi Ø24 mm çevre izler. İç kesimde merkez çapı Ø16 mm olur. Bunlar bitmiş parçanın çapı değildir.</p>
<h2 id="contorno-externo-limites">Sınırlar</h2>
<p>Açık veya dallanmış zinciri kapalı profil olarak kullanmayın. Rampa için yeterli yol yoksa kesmeyi dik dalışa zorlamayın. Takım veya bağlama çakışmasını gidermeden çıktı almayın.</p>
<h2 id="contorno-externo-chanfro">${ui('Chanfro 2D')}</h2>
<p>Üst kenarı seçin. V uçta toplam açı, konik düz frezede her yanın açısını girin. 1–100 paso ve paso başına en az 0,001 mm etkin derinlik kullanın. Kesme konisi uç ofseti ve işleme payından sonraki derinliği kapsamalıdır. Delik ağzı için yalnızca ilgili iç halkayı seçin.</p>
{{screenshot:chamfer}}
`
 },
 {
  id:'paralelo-3d', title:`3B Paralel`,
  summary:`Yüzeyi paralel taramalarla bitirin. Z değeri, takımın yüzeye temasına göre değişir.`,
  html:`
{{diagram:paralelo-3d}}
<h2 id="paralelo-3d-comportamento">Tarama ve dönüş</h2>
<p>Her çizgide takım, çevredeki kabartmayı ve kesici geometrisini izler. Yakın tam çizgiler uygun boşlukta teğet dönüşle birleşebilir. Ayrık adalar arasında güvenli aktarım gerekir.</p>
<h2 id="paralelo-3d-campos">Temel ayarlar</h2>
<table><thead><tr><th>Alan</th><th>Kontrol</th></tr></thead><tbody>
<tr><td>Açı</td><td>G54 X boyunca 0°, Y boyunca 90°, çapraz 45°. Üstten bakınca pozitif yön saat yönünün tersidir.</td></tr>
<tr><td>Yanal adım</td><td>Çizgilere dik uzaklık. Küçüldükçe taramalar sıklaşır.</td></tr>
<tr><td>Tolerans</td><td>Örnekleme ve izin verilen geometrik fark.</td></tr>
<tr><td>Çoklu katman</td><td>Kaldırılacak malzeme varsa ayarlanan düşey adımla iner.</td></tr>
</tbody></table>
<h2 id="paralelo-3d-programar">Programlama</h2>
<p>Küresel takım ve uygun erişim seçin. Geometride yüz veya cep seçin. STEP yüzlerinde desteklenen CAD temasını, STL'de ağ kalitesini inceleyin. Kesme aralığını ve önceki kaba işlemeden kalan malzemeyi kontrol edin.</p>
<h2 id="paralelo-3d-exemplo">Açı karşılaştırması</h2>
<p>Aynı takım ve adımla 0°, 45° ve 90° deneyin. Uzun düz bölümler ve dönüş sayısı süreyi, dik eğimler pasolar arasında kalan tepelerin yüksekliğini etkiler. Önce yüzey kalitesini sonra tam çevrimi karşılaştırın.</p>
<h2 id="paralelo-3d-suavizacao">Yol yumuşatma</h2>
<p>Filtre uyumlu kesme hareketlerinde gereksiz noktaları azaltır. Kabartmanın üzerine kestirme yapılamaz. Geometri ve post işlemci uygunsa G2/G3 üretilebilir. Yaydaki Z değişimi uygun değilse doğrusal parçalar kalır. Önizleme, simülasyon ve sonraki kalan malzeme aynı filtrelenmiş yolu kullanır.</p>
<h2 id="paralelo-3d-ferramentas">Takım seçimi</h2>
<p>Küçük küresel uç ayrıntıya girer ama sap veya tutucu duvara çarpabilir. Konik küresel uçta R uç yarıçapıdır. Konik açıyı, serbest boyu ve yandaki yüksek yüzeyleri inceleyin.</p>
<h2 id="paralelo-3d-pre-desbaste">Finiş öncesi hazırlık</h2>
<p>Kütükte tek katmanlı finişe doğrudan başlamayın. Kaba işlemeyi önce simüle edin, kalan kalınlığa göre ön kaba işleme veya çoklu katman seçin. Hazırlanmış malzeme onayı gerçek kesimin yerini tutmaz.</p>
<h2 id="paralelo-3d-conferir">Sonuç</h2>
<p>Sırtlarda, çukurlarda ve çizgi uçlarında kalan malzemeye bakın. <a href="#operacoes-entre-passadas">Pasolar arası bağlantılar</a> süreyi azaltabilir. Mach3 G64 köşe davranışı simülasyondan farklı olabilir.</p>
`
 },
 {
  id:'furacao', title:`Delik Delme`,
  summary:`Merkezleri belirleyin, uygun çevrimi ve takımı seçin. Delik tabanı ile takım ucu derinliğini ayırt edin.`,
  html:`
<h2 id="furacao-escolher">İşlem seçimi</h2>
<table><thead><tr><th>Amaç</th><th>İşlem</th></tr></thead><tbody>
<tr><td>Matkap veya düz uçlu parmak frezeyle delmek</td><td><a href="#furacao-simples">${ui('Furação')}</a></td></tr>
<tr><td>Deliği frezeyle genişletmek</td><td><a href="#furacao-fresamento">${ui('Fresamento de furos')}</a></td></tr>
<tr><td>Baş için yuva açmak</td><td><a href="#furacao-alojamentos">${ui('Alojamentos de parafusos')}</a></td></tr>
<tr><td>Freze ile diş açmak</td><td><a href="#furacao-rosca">${ui('Rosqueamento com fresa')}</a></td></tr>
<tr><td>Kılavuz kullanmak</td><td><a href="#furacao-macho">${ui('Rosqueamento com macho')}</a></td></tr>
<tr><td>Kenar kırmak</td><td><a href="#contorno-externo-chanfro">${ui('Chanfro 2D')}</a></td></tr>
</tbody></table>
<h2 id="furacao-simples">Basit ve derin delme</h2>
<p>STEP deliğini veya dairesel DXF ve SVG profilini seçin ya da XY merkezi girin. Otomatik bulunan çapı, deliğin ağzını ve tabanını doğrulayın. Ortak takım ve derinlik kullanan merkezleri gruplandırın. Farklı derinlikleri ayırın.</p>
<p>Tek bir XYZ parçasında, montaj ve döner eksen dışında <strong>Basit delme</strong> veya <strong>Derin delme</strong> seçin. 2B Kontur ile aynı düz uçlu parmak frezeyi kullanmak için aynı kütüphane kaydını uygulayın. Takılı frezeyi ve T numarasını doğrulayın. Delik ve freze çapları aynı olmalıdır. Son Z düz tabanı belirler, konik uç payı yoktur.</p>
<p>Üretici verilerinden frezenin merkezden kestiğini ve seçilen Z ilerlemesiyle dik dalmaya uygun olduğunu doğrulayın. “Corn teeth” gibi bir ad yeterli değildir. Kütüphanedeki <strong>Dalma</strong> değerini kontrol edin veya <strong>Delme ilerlemesi</strong> girin. Kesme boyunu, erişimi, tabanı, bağlamaları ve talaş tahliyesini kontrol edin.</p>
<p>Parçayı sağlam bağlayın. Dosyayı yeniden açarsanız <a href="#ferramentas-cadastrar">frezeyi işlemde yeniden uygulayın</a> ve Z ilerlemesini kontrol edin.</p>
<h2 id="furacao-ciclos">Çevrimler</h2>
<table><thead><tr><th>Tür</th><th>Davranış</th></tr></thead><tbody>
<tr><td>Basit</td><td>Hedefe tek ilerlemeli iniş.</td></tr>
<tr><td>Derin</td><td>Her kademede ağız üstüne tam geri çekme. 10 mm derinlik ve 4 mm kademe için 4, 8 ve 10 mm.</td></tr>
<tr><td>Talaş kırma</td><td>En az 0,001 mm ve kademeden küçük kısa geri çıkış. Tam boşaltma gerekiyorsa derin delme seçin.</td></tr>
<tr><td>Beklemeli</td><td>Dip süresini ve post işlemcinin saniye veya milisaniye ayarını doğrulayın.</td></tr>
<tr><td>Puntalama, havşa ve raybalama</td><td>Delik başına tek iniş. Havşa ve raybada ön delik çapını ve kullanılabilir derinliği onaylayın.</td></tr>
</tbody></table>
<h2 id="furacao-ponta">Uç derinliği</h2>
<p>Ø6 mm ve 118° matkapta konik uç yaklaşık 1,80 mm'dir. Uç 10 mm'ye indiğinde tam çap yaklaşık 8,20 mm'ye ulaşır. Alt boşluğu, kesici boyunu ve delikler arası güvenli Z seviyesini kontrol edin. Otomatik taşma varsaymayın.</p>
<p>Kütük içinde 1 ile 1000 arasında farklı merkez seçin. Çıkış hassasiyeti olan 0,001 mm'ye yuvarlandığında çakışan noktalar aynı merkez sayılır. Güvenli Z yüksekliğinin geri çekilme düzlemine ulaştığını ve takımın delikler arasında <a href="#fixadores">bağlama elemanlarının</a> üzerinden geçebildiğini doğrulayın.</p>
<h2 id="furacao-fresamento">${ui('Fresamento de furos')}</h2>
<p>Takım çapından büyük bir delik seçin. Merkezleri, nominal çapı, helis inişini ve radyal payı kontrol edin. Takımın merkeze kadar malzeme kaldırabildiğini veya ön deliğin yeterli olduğunu doğrulayın. Post işlemciye göre helis uygun yaylarla veya doğrulanmış doğrularla yazılır.</p>
{{screenshot:bore}}
<p>Üst görünümde bir STEP, DXF veya SVG dairesi seçtiğinizde son çapı sıfır bırakırsanız dairenin çapı kullanılır. X ve Y koordinatlarını elle girdiğinizde son çapı da girin. Ön delik çapının sıfır olması, malzemenin dolu olduğu anlamına gelir. Bu durumda dairesel katmanlarla işlemede bile freze merkezi helis çizerek açar.</p>
<p>Mevcut bir deliği genişletirken gerçek çapını ölçün. Ön delik çapı freze çapından en az 0,02 mm büyük olmalıdır. Yarıçap düzeltmesinin delik çapına etkisi iki katıdır. Diğer ayarlar aynı kaldığında +0,05 mm düzeltme, çapı 0,10 mm artırır.</p>
<h2 id="furacao-rosca">${ui('Rosqueamento com fresa')}</h2>
<p>XYZ içinde ISO metrik, ince metrik, UNC, UNF veya özel ölçü seçin. Listelenen standartların profili 60°'dir. T19 tek sıralı freze 1–1,25 mm hatve, T20 üç sıralı freze 1,25 mm hatve örneğidir. Boyun ve serbest boyu kontrol edin.</p>
<p>2–4 başlangıç için tek sıralı freze gerekir. Bir turdaki eksenel ilerleme hatve × başlangıç sayısıdır. 1 mm hatveli çift başlangıçta 2 mm/tur gerekir. En az tam bir tur için yükseklik bırakın. Radyal paso sayısı 1–20, finiş tekrarları 0–5 arasındadır.</p>
{{screenshot:thread}}
<p class="note">Önce ön deliği, ardından diş frezeleme işlemini aynı simülasyonda çalıştırın. Diş frezeleme ilk işlemse simülasyon, onayladığınız ön deliği hazır kabul eder. Öncesinde başka işlemler varsa onların bıraktığı malzemeyi kullanır. Dar veya sığ bir ön delik girişte çarpışmaya neden olabilir.</p>
<h2 id="furacao-macho">${ui('Rosqueamento com macho')}</h2>
<p>Tek başlangıçlı iç diş için hazır ön delik ve LinuxCNC G33.1 gerekir. Yalnızca iş mili konum ve indeks geri bildirimi, devirde sinyali, senkronizasyon ve iki yönde dönüş doğrulandıysa tezgâhta etkinleştirin. Ölçülmüş ters dönüş aşımını ve güvenilir devir aralığını girin.</p>
<p>T21 kesici ve T22 şekillendirici M6 × 1 örnekleri farklı ön delikler gerektirir. Hazır ayar yalnızca devri değiştirir. CAM ilerlemeyi hesaplar. Z hızlanması ve ters dönüş için her iki uçta yeterli boşluk bırakın.</p>
{{screenshot:tap}}
<p>Ön deliğin kullanılabilir silindirik derinliğini ölçerken matkabın bıraktığı konik kısmı hesaba katmayın. Bu derinlik, kılavuz ucunun ineceği derinlik ile ters dönüşte ölçülen aşımın toplamından fazla olmalıdır. Tam diş boyunu hesaplarken deliğin ağzından itibaren ölçülen ilerlemeden kılavuzun giriş boyunu çıkarın.</p>
<p>Simülasyon nominal eksen hareketini gösterir. Tezgâhın gerçek senkronizasyonunu, ataletini veya oluşan dişin uygunluğunu doğrulamaz. Tezgâhı ya da doğrulanmış sınırlarını değiştirirseniz işlemi yeniden hesaplayın.</p>
<h2 id="furacao-alojamentos">${ui('Alojamentos de parafusos')}</h2>
<p>Vida başına göre konik havşa veya düz tabanlı silindirik yuva seçin. Ön delik çap ve derinliğini ölçün. Takım geometrisi, baş çapı ve taban yüksekliğini her merkezde kontrol edin. Simülasyon gerçek vida uyumunu kanıtlamaz.</p>
{{screenshot:screw-seat}}
`
 },
 {
  id:'adaptativo-2d', title:`2B Adaptif Kaba İşleme (deneysel)`,
  summary:`Amaç, açık alanda ve dar köşelerde talaş genişliğini denetlemektir. Hedef, fiziksel kesme kuvvetinin ölçümü değildir.`,
  html:`
<p><strong>Geometri sekmesinde tek cep seçme.</strong> STEP veya STEP verisi olan bağlı katılarda <strong>Yüze Göre
Seç</strong> ile görünen düz tabana tıklayın. Ağda <strong>Ceple sınırla</strong> ile üst görünümde açıklığın içine
tıklayın. DXF veya SVG için <strong>Vektör profillerini seç</strong> ile kapalı profilin içine tıklayın. Yeni bir
adaptif seçim doğrudan içteki konturları ada olarak korur. Eski projelerde ilk seçim
korunur.</p>
<p>Mavi kullanılabilir konturları, sarı işaretçinin altındaki cebi, pembe seçili alanı, kesikli yeşil çizgiler
adaları gösterir. Seçim sayısını ve biliniyorsa taban Z değerini kontrol edin. Ağda ve çizimde başka bir cebe
tıklayarak ekleyin veya yeniden tıklayarak kaldırın. Seçim belirsizse yakınlaştırıp duvarlardan ve adalardan uzağa
tıklayın. Hesaplamadan önce kesişen veya birbirine değen konturları düzeltin.</p>
<p>Ağda mavi çizgiler seçim yüksekliğindeki kapalı açıklıkları gösterir. Bir tıklama başka bir seviyedeki veya yanı
açık bir cebi de bulabilir. Çizimde başka profilleri içeren dış profili seçmek için kenarına
tıklayın.</p>
<h2 id="adaptativo-2d-programar">Programlama</h2>
<p>2B Kaba İşleme içinde adaptif stratejiyi ve düz parmak frezeyi seçin. STEP tabanı, STL cebi veya DXF profili kullanın. Radyal kavramayı çapın %1,1–50 aralığında ayarlayın. İlk öneri %25'tir. Örneğin Ø4 mm frezede 1,2 mm %30'dur. Düşey adım, işleme payı ve sınırları ayrı kontrol edin. CAD ve ağ modellerinde işleme payı cep tabanını korur ve kesim alt Z sınırını aşmaz. Sabit derinlikli DXF profillerinde eksenel pay programlanan derinliği değiştirmez.</p>
<p>Izgara sınırı geometriye ve toleransa bağlıdır. Strateji değişikliği gerektiren sabit bir ölçü yoktur. Sınır aşılırsa seçimi daraltın veya parça izin veriyorsa toleransı artırın. Erişilebilir alanın tamamını kapsamayan takım yolları reddedilir.</p>
<p>Köşelerde malzeme kalırsa program takım yolunu reddetmeden önce duvarlar arasında kısa geçişler deneyebilir.
Simülasyonda duvar boyunca kalan malzemeyi kontrol edin. Yuvarlak freze keskin bir iç köşenin ucuna
ulaşamaz.</p>
<p><strong>Finiş pasosu.</strong> Pasolar sekmesinde seçeneği açın ve inçli projelerde bile payı mm cinsinden girin. Alan başlangıçta boştur. 0,001 mm ile radyal kavrama değeri arasındaki bu geçici pay sadece duvar ve adalara uygulanır. Hesaplamadan önce her iki değeri kontrol edin. 0,2 mm finiş payı ve 0,5 mm son pay ile duvarda kaba işlemeden sonra 0,7 mm, finişten sonra 0,5 mm kalır. Kaba işleme tabanı belirtilen payla son Z seviyesine getirir. DXF/SVG için çizim derinliği geçerlidir. Tabana finiş pasosu uygulanmaz. Her cebin kaba işlemesinden sonra aynı düz parmak freze duvarları son Z seviyesine kadar kademeli olarak işler. Tek XYZ parçası, düz taban ve hibrit veya hassas mod kullanın. Açık kanallarda otomatik girişi tercih edin. Boşluk, erişim, kavrama veya kapsama doğrulanamıyorsa takımı veya payı kontrol edin. Pay otomatik olarak azaltılmaz.</p><h2 id="adaptativo-2d-entrada">Helis girişi</h2><p>Bağlantılar bölümünde giriş ve çıkışı özelleştirin. Girişi işaretleyin veya parça sıfırına göre XY girin. Nokta merkezi, kesikli çizgi yörüngeyi, dış daire takımın süpürdüğü alanı gösterir. Tercih edilen konumda kullanılan merkezi veya serbest kenar girişini kontrol edin. Her cep için tek bir zorunlu nokta seçin. Helis sığmazsa hesaplama durur. Nokta seçmeden helis istemek için Otomatik merkezli zorunlu helis seçeneğini kullanın. Erişim ve boşlukları kontrol edin. Bağlama elemanları varsa sap ve tutucu ölçülerini girin. Parça sıfırı değişmez.</p>
<p>Otomatik seçim için helis çapını boş bırakın veya takım çapının en çok %80'i kadar pozitif merkez yolu çapı girin. İlk açı 4°'dir. Aralık 0° üzerinde ve en çok 10°'dir. Helis sığmazsa takım çapını, payı ve cep açıklığını inceleyin. Uygun eski işlemlerde açılmış alandaki bağlantı iyileştirmesi başlangıçta kapalıdır.</p>
<h2 id="adaptativo-2d-mach3">Mach3 hareketi</h2><p>Hibrit veya tam duruş modunda 2B adaptif kaba işleme, aynı derinlikteki daha uzun doğrudan bağlantıları da karşılaştırır. Takım yalnızca tüm yol açıksa ve çevrim kısalıyorsa aşağıda kalır. Cepler arasında veya boşluk belirsizse geri çekilir.</p>
<p>Karma mod doğrulanmış alanlarda G64 ve kritik noktalarda G61 kullanır. G64 daha akıcıdır ancak köşelerde yükü artırabilir. Mach3 CV ayarlarını denetleyin. G61 her harekette tam duruş istediği için genellikle daha yavaştır.</p>
`
 },
 {
  id:'contorno-3d-z', title:`Sabit Z Kontur (deneysel)`,
  summary:`Dik duvarları küresel frezeyle art arda sabit Z seviyelerinde bitirin.`,
  html:`
<h2 id="contorno-3d-z-selecao">Alan ve eğim</h2><p>Mavi uygun yüzeyleri, pembe seçimi gösterir. Önizleme erişim veya boşluğu doğrulamaz.</p><p>Yalnızca kontrol ettiğiniz bölgenin kaba işlemesini onaylayın. Bölge, eğim, derinlik veya takım değişince tekrar kontrol edin. Optimize edilmiş bağlantılarda bölge daralınca da onay gerekir.</p>
<p>Cep veya uygun STEP yüzleri seçin. Açık kenarlı alanda XY bölgesini karşılıklı iki köşeyle sınırlandırın. Ön kaba işlemeyi doğrulamadan finişe başlamayın. Eğim yataya göre ölçülür. 1°–90° aralığı içinde örneğin 45°–90° seçip vurgulanan duvarları doğrulayın.</p>
{{screenshot:z-contour}}
<h2 id="contorno-3d-z-passadas">Seviyeler</h2>
<p>Düşey adım en az 0,001 mm, tolerans 0,01–1 mm olmalıdır. 4 mm duvarda 0,4 mm adım on nominal aralık verir. Komşu yüzeyleri korumak için bölümler ayrılabilir veya atlanabilir. Ters açıya küçük adımla erişilemez.</p>
`
 },
 {
  id:'crista-constante', title:`Sabit Tepe Yüksekliği (deneysel)`,
  summary:`Yumuşak eğimlerde komşu pasolar arasında kalan sırtın yüksekliğini denetleyin.`,
  html:`
<h2 id="crista-constante-selecao">Seçim</h2><p>Mavi uygun yüzeyleri, pembe seçimi gösterir. Önizleme erişim veya boşluğu doğrulamaz.</p><p>Yalnızca kontrol ettiğiniz bölgenin kaba işlemesini onaylayın. Bölge, eğim, derinlik veya takım değişince tekrar kontrol edin. Optimize edilmiş bağlantılarda bölge daralınca da onay gerekir.</p>
<p>Küresel freze ve cep, XY bölgesi veya uyumlu STEP yüzleri seçin. 0°–85° arasında, başlangıçta 0°–45° eğimi deneyin. Yükseklik ve vurgu alanını denetleyin. Kaba işleme tamamlanmış olmalıdır.</p>
{{screenshot:scallop}}
<h2 id="crista-constante-passadas">Hedef tepe yüksekliği</h2>
<p>En düşük hedef 0,003 mm, üst sınır 1 mm ile takım çapının dörtte birinden küçük olanıdır. Ø2 mm frezede üst sınır 0,5 mm'dir. Yol toleransı ayrıca 0,005–1 mm arasında seçilir. Turuncu kalan alanlarda erişim ve Z sınırlarını inceleyin.</p>
`
 },
 {
  id:'entalhe-v', title:`V Oyma`,
  summary:`Kapalı şeklin genişliğine göre V ucun derinliğini değiştirin. Delikleri ve iç adaları koruyun.`,
  html:`
<h2 id="entalhe-v-regioes">Kapalı bölgeler</h2>
<p>DXF, SVG veya vektörleştirilmiş görüntüde fiziksel boyut ve kalınlığı kontrol edin. O harfinde iki çember arasındaki banda tıklayın. İç delik korunmalıdır. Seçimi tamamlayın. V frezenin toplam açısı, uç çapı, azami çapı ve kesici boyunu doğrulayın. Sivri uçta uç çapı sıfırdır.</p>
{{screenshot:vcarve}}
<h2 id="entalhe-v-sobras">Kalan malzeme</h2>
<p>Pasolarda azami derinliği, Yüksekliklerde alt sınırı ve güvenli Z seviyesini doğrulayın. Turuncu kalan bölgeleri büyütün. Uç genişliği veya derinlik sınırı küçük ayrıntıları engelleyebilir. Takım değişirse yeniden hesaplayın. Örnek için <a href="#inicio-roseta">rozeti açın</a>.</p>
`
 },
 {
  id:'gravacao-linha', title:`Çizgi Kazıma`,
  summary:`Bir çizginin veya bağlı zincirin merkezini sabit derinlikte izleyin.`,
  html:`
<h2 id="gravacao-linha-selecao">Zincir veya tek çizgi seçin</h2>
<p>DXF, SVG veya vektör orta çizgilerini açın. Zincirin tamamını veya yalnızca gerekli bölümü seçin. Başlangıç ve bitişi kontrol edin. Ters yönde başlamak için yönü değiştirin.</p>
{{screenshot:trace}}
<h2 id="gravacao-linha-canais">Yandan girişli kanallar</h2>
<p>Kırlangıç kuyruğu, T kanal ve yandan girişli Keyhole için gerçek kenara ulaşan açık, düz çizgi seçin. Dişi kanal veya erkek geçme seçin. Erkek parçada kenardan kenara tek X veya Y merkez çizgisi ve yan boşluk gerekir. Tam ön işlem iki yanı, sınırlı ön işlem sadece belirtilen bandı temizler. Ön işlem yoksa omuzlar önceden hazırlanmış olmalıdır. Düz ön işleme frezesine farklı T verin.</p>
<p>T kanal ve Keyhole başı yüzey altında, sapı yüzey üstünde, ucu kütük tabanı üzerinde kalmalıdır. Boyun kesemiyorsa boyundan geniş ve baştan dar bir ön kanal gerekir. Askı yuvasında takım yeniden giriş açıklığına döner. Yalnızca dalış ve boyunla kesmeye uygun takım kullanın.</p>
<aside class="warning">Baş kanalda sıkışmışken Z eksenini kaldırmayın. Kör kanaldan kesme seviyesinde girişe geri dönün. Çıkışı ve tutucu boşluğunu doğrulayın.</aside>
<h2 id="gravacao-linha-profundidade">Derinlik</h2>
<p>G54 Z0 üst yüzeydeyse 0,5 mm kazıma derinliği Z−0,5 mm verir. Kesme genişliğini, uç boyunu, kesme yönünü ve uzatmaların iz bırakıp bırakmadığını inceleyin.</p>
`
 },
 {
  id:'photo-vcarve', title:`Fotoğraf V Oyma`,
  summary:`Bir fotoğrafın tonlarını değişken derinlikli paralel kanallarla işleyin.`,
  html:`
<p>PNG veya JPEG açın. Kırpma, genişlik, açı ve kontrastı ayarlayın. Normalde koyu alanlar daha derin kesilir. Gerekiyorsa ters çevirin. Örnekleme ızgarasının uzun kenarı en çok 512 pikseldir.</p>
<h2 id="photo-perfis">Profil seçin</h2>
<table><thead><tr><th>Profil</th><th>İlk aralık</th><th>Derinlik sınırı</th></tr></thead><tbody>
<tr><td>P1 · Dengeli</td><td>0,90 mm</td><td>0,545 mm</td></tr>
<tr><td>P2 · Ayrıntı</td><td>0,80 mm</td><td>0,455 mm</td></tr>
<tr><td>Klasik</td><td>0,90 mm</td><td>0,60 mm</td></tr>
</tbody></table>
<p>P1 ve P2 tonları kanal genişliğine göre üretir. P2 daha sık çizgiler kullanır. Klasik tonları doğrudan derinliğe dönüştürür. Kalınlığı, minimum kesmeyi ve yumuşatmayı inceleyin.</p>
<h2 id="photo-reserva">Kanallar arasındaki malzeme</h2>
<p><strong>W = d + 2 × Z × tan(α / 2)</strong>. W kanal genişliği, d uç çapı, Z pozitif derinlik, α toplam açıdır. Boşluk, aralıktan W çıkarılarak bulunur. Aralığı sabitlerseniz derinlik, derinliği sabitlerseniz aralık uyarlanır.</p>
<p>İlk hedef 0,10 mm'dir. P1, 60° ve 0,10 mm uçta nominal genişlik yaklaşık 0,729 mm olur. Z için +0,04 mm, uçta +0,02 mm ve yuvarlama için 0,002 mm pay ile yaklaşık 0,103 mm kalır. Gerçek tezgâh değerlerini kullanın.</p>
<h2 id="photo-previa">Önizleme ve düzenleme</h2>
<p>Özgün fotoğrafı ton ızgarası, ahşap ve kapsama ile karşılaştırın. P1 ve P2'de saydam alan korumasını açık tutun. Klasikte yalnızca merkez çizgisi kesilir. 5.000 çizgi veya 200.000 nokta aşılırsa alanı kırpın veya aralığı artırın.</p>
{{screenshot:photo}}
<p>İşlemi oluşturup simüle edin. Ağaca tıklayıp kayıtlı fotoğrafı düzenleyin. Yeni alanın kütüğe sığdığını doğrulayarak işlemi güncelleyin.</p>
`
 },
];
