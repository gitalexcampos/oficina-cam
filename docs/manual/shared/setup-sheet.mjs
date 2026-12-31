// Local file installation in the desktop and HTTPS editions.
const guide={
 pt:['Ficha de preparação','Em Configurações → Plugins, instale o arquivo .ofplugin do Oficina Setup Sheet. Confira o autor e a permissão de leitura. Na configuração desejada, use Ficha de preparação ao lado de Simular ou abra o grupo Simular no tablet.','Confira bloco, zero, fixadores e operações salvas. L indica alcance. Recalcule operações pendentes antes de imprimir ou salvar em PDF. O tempo é estimado. Gere uma ficha por configuração.'],
 en:['Setup sheet','In Settings → Plugins, install the Oficina Setup Sheet .ofplugin file. Check the publisher and read permission. Select a setup and use Setup sheet next to Simulate or open the Simulate group on a tablet.','Check stock, zero, fixtures and saved operations. L is tool reach. Recalculate pending operations before printing or saving to PDF. Times are estimates. Generate one sheet per setup.'],
 es:['Hoja de preparación','En Configuración → Plugins, instale el archivo .ofplugin de Oficina Setup Sheet. Compruebe el autor y el permiso de lectura. Abra la hoja junto a Simular o en el grupo Simular de la tableta.','Revise material, cero, sujeciones y operaciones guardadas. L indica el alcance. Recalcule las pendientes antes de imprimir o guardar en PDF. El tiempo es estimado. Genere una hoja por configuración.'],
 de:['Einrichtblatt','Installieren Sie die .ofplugin-Datei von Oficina Setup Sheet unter Einstellungen → Plugins. Prüfen Sie Herausgeber und Leserecht. Öffnen Sie das Einrichtblatt neben Simulieren oder auf dem Tablet in der Gruppe Simulieren.','Prüfen Sie Rohteil, Nullpunkt, Spannmittel und gespeicherte Bearbeitungen. L ist die Reichweite. Berechnen Sie ausstehende Bearbeitungen vor dem Drucken oder Speichern als PDF. Zeiten sind Schätzwerte. Erstellen Sie ein Blatt pro Einrichtung.'],
 it:['Scheda di attrezzaggio','In Impostazioni → Plugin installa il file .ofplugin di Oficina Setup Sheet. Controlla autore e permesso di lettura. Apri la scheda accanto a Simula o nel gruppo Simula sul tablet.','Verifica grezzo, zero, staffaggi e operazioni salvate. L indica la lunghezza utile. Ricalcola le operazioni in sospeso prima di stampare o salvare in PDF. I tempi sono stime. Genera una scheda per configurazione.'],
 fr:['Fiche de préparation','Dans Paramètres → Plugins, installez le fichier .ofplugin d’Oficina Setup Sheet. Vérifiez l’auteur et le droit de lecture. Ouvrez la fiche près de Simuler ou dans le groupe Simuler sur tablette.','Vérifiez le brut, le zéro, les bridages et les opérations enregistrées. L indique la portée. Recalculez les opérations en attente avant d’imprimer ou d’enregistrer en PDF. Les temps sont estimés. Créez une fiche par configuration.'],
 pl:['Karta ustawienia','W Ustawieniach → Wtyczki zainstaluj plik .ofplugin Oficina Setup Sheet. Sprawdź autora i prawo odczytu. Otwórz kartę obok Symuluj lub w grupie Symuluj na tablecie.','Sprawdź półfabrykat, zero, mocowania i zapisane operacje. L oznacza zasięg. Przelicz oczekujące operacje przed drukowaniem lub zapisem PDF. Czasy są szacunkowe. Utwórz kartę dla każdego ustawienia.'],
 tr:['Hazırlık formu','Ayarlar → Eklentiler bölümünde Oficina Setup Sheet .ofplugin dosyasını yükleyin. Yayıncıyı ve okuma iznini kontrol edin. Formu Simülasyon yanında veya tablette Simülasyon grubunda açın.','Kütüğü, sıfırı, bağlama elemanlarını ve kayıtlı işlemleri kontrol edin. L erişim uzunluğudur. Yazdırmadan veya PDF olarak kaydetmeden önce bekleyen işlemleri hesaplayın. Süreler tahminidir. Her kurulum için ayrı form oluşturun.']
};
const catalog={
 en:'In Settings → Plugins, browse the free catalog and check the permissions before installing or updating. '+
  'Use the installed item to roll back one version or remove it. After the web app finishes caching, reopen it offline '+
  'in the same browser profile. Printing and PDF depend on your device. A saved catalog can be outdated. '+
  'Reconnect and refresh to download changes. Clearing site data deletes local plugins and backups.',
 pt:'Em Configurações → Plugins, consulte o catálogo gratuito e confira os acessos antes de instalar ou atualizar. '+
  'No item instalado, volte à versão anterior ou remova o plugin. Após o app web preparar o uso offline, reabra no mesmo '+
  'perfil do navegador. Impressão e PDF dependem do aparelho. A lista salva pode estar desatualizada. '+
  'Reconecte e atualize o catálogo para baixar alterações. Limpar os dados do site apaga plugins e cópias locais.',
 es:'En Configuración → Plugins, abre el catálogo gratuito y revisa los permisos para instalar o actualizar. '+
  'Puedes volver a la versión anterior o eliminar el complemento. Con la caché web lista, usa el mismo perfil sin conexión. '+
  'Impresión y PDF dependen del dispositivo. Vuelve a conectarte para actualizar el catálogo y descargar cambios.',
 de:'Unter Einstellungen → Plugins den kostenlosen Katalog öffnen und die Rechte vor Installation oder Update prüfen. '+
  'Die vorige Version lässt sich wiederherstellen, das Plugin entfernen. Nach dem Laden des Webcaches ist die Nutzung im '+
  'selben Profil offline möglich. Druck und PDF sind geräteabhängig. Für aktuelle Einträge und Downloads erneut verbinden.',
 fr:'Dans Paramètres → Plugins, ouvrez le catalogue gratuit et vérifiez les accès avant installation ou mise à jour. '+
  'Vous pouvez revenir à la version précédente ou supprimer le module. Après la mise en cache, utilisez le même profil hors ligne. '+
  'Impression et PDF dépendent de l’appareil. Reconnectez-vous pour actualiser la liste et télécharger les changements.',
 it:'In Impostazioni → Plugins apri il catalogo gratuito e verifica i permessi prima di installare o aggiornare. '+
  'Puoi ripristinare la versione precedente o rimuovere il plugin. Dopo il caricamento della cache usa lo stesso profilo offline. '+
  'Stampa e PDF dipendono dal dispositivo. Riconnettiti per aggiornare il catalogo e scaricare modifiche.',
 pl:'W Ustawieniach → Plugins otwórz bezpłatny katalog i sprawdź uprawnienia przed instalacją lub aktualizacją. '+
  'Możesz przywrócić poprzednią wersję lub usunąć wtyczkę. Po zapisaniu w pamięci podręcznej użyj tego samego profilu offline. '+
  'Druk i PDF zależą od urządzenia. Połącz się ponownie, aby odświeżyć katalog i pobrać zmiany.',
 tr:'Ayarlar → Plugins altında ücretsiz kataloğu açın ve kurulum veya güncelleme öncesi izinleri inceleyin. '+
  'Önceki sürüme dönebilir veya eklentiyi kaldırabilirsiniz. Web önbelleği hazır olunca aynı profili çevrimdışı kullanın. '+
  'Yazdırma ve PDF cihaza bağlıdır. Listeyi yenilemek ve değişiklikleri indirmek için yeniden bağlanın.'
};
const marketplace={
 pt:'Cada versão gratuita de terceiros passa por revisão. Confira autor, origem e permissões. Em ofertas pagas, confira o endereço e o preço no site do vendedor. Obtenha o .ofplugin e as atualizações com ele e instale pelo arquivo. Confirme a chave por um canal independente. A listagem não certifica o código comercial. Feche e reabra offline no mesmo perfil, sem limpar os dados do site.',
 en:'Each free third-party version is reviewed. Check the publisher, source and permissions. For paid listings verify the address and price on the seller’s site. Get the .ofplugin and updates from the seller and install from file. Verify the key independently. Listing does not certify commercial code. Reopen offline in the same profile without clearing site data.',
 es:'Se revisa cada versión gratuita de terceros. Compruebe autor, origen y permisos. En ofertas de pago, confirme dirección y precio en el sitio del vendedor. Obtenga allí el .ofplugin y sus actualizaciones e instale desde archivo. Verifique la clave por otro canal. La oferta no certifica el código. Vuelva a abrir sin conexión en el mismo perfil sin borrar datos.',
 de:'Jede kostenlose Drittversion wird geprüft. Anbieter, Quelle und Rechte prüfen. Bei Kaufangeboten Adresse und Preis prüfen. Datei .ofplugin und Updates vom Anbieter beziehen und aus Datei installieren. Schlüssel unabhängig prüfen. Der Eintrag zertifiziert keinen Code. Offline im selben Profil öffnen und Website-Daten behalten.',
 it:'Ogni versione gratuita di terzi è esaminata. Controlla autore, origine e permessi. Per gli acquisti verifica indirizzo e prezzo dal venditore. Installa il file .ofplugin e gli aggiornamenti forniti dal venditore. Verifica la chiave separatamente. L’offerta non certifica il codice. Riapri offline nello stesso profilo senza cancellare i dati.',
 fr:'Chaque version gratuite de tiers est examinée. Vérifiez auteur, source et autorisations. Pour un achat, vérifiez adresse et prix chez le vendeur. Installez le fichier .ofplugin et les mises à jour fournis par le vendeur. Vérifiez la clé séparément. La fiche ne certifie pas le code. Rouvrez hors ligne dans le même profil sans effacer les données.',
 pl:'Każda bezpłatna wersja zewnętrzna jest sprawdzana. Sprawdź autora, źródło i uprawnienia. Przy zakupie sprawdź adres i cenę u sprzedawcy. Zainstaluj plik .ofplugin i aktualizacje od sprzedawcy. Zweryfikuj klucz niezależnie. Oferta nie certyfikuje kodu. Otwórz ponownie offline w tym samym profilu bez usuwania danych.',
 tr:'Her ücretsiz üçüncü taraf sürümü incelenir. Yazar, kaynak ve izinleri kontrol edin. Ücretli ürünlerde adres ve fiyatı satıcıdan doğrulayın. Satıcının .ofplugin dosyasını ve güncellemelerini dosyadan yükleyin. Anahtarı bağımsız olarak doğrulayın. Listeleme kodu onaylamaz. Site verilerini silmeden aynı profilde çevrimdışı açın.'
};
export function setupSheetGuide(language){
 const [title,install,use]=guide[language];
 return '<h2 id="setup-sheet">'+title+' · Oficina Setup Sheet</h2><p>'+catalog[language]+'</p><p>'+install+'</p><p>'+use+'</p><p>'+marketplace[language]+'</p>';
}
