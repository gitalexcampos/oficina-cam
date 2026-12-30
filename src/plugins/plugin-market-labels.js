// @ts-check
const rows={
 en:['Plugin catalog','Reviewed version · Third party','Publisher trusted for approved packages only','Source and documentation'],
 pt:['Catálogo de plugins','Versão revisada · Terceiro','Confiança limitada a pacotes aprovados','Código e documentação'],
 es:['Catálogo de plugins','Versión revisada · Terceros','Confianza limitada a paquetes aprobados','Código y documentación'],
 fr:['Catalogue de plugins','Version vérifiée · Tiers','Confiance limitée aux paquets approuvés','Code et documentation'],
 de:['Plugin-Katalog','Geprüfte Version · Drittanbieter','Nur freigegebene Pakete sind vertrauenswürdig','Code und Dokumentation'],
 it:['Catalogo plugin','Versione verificata · Terzi','Attendibilità limitata ai pacchetti approvati','Codice e documentazione'],
 tr:['Eklenti kataloğu','İncelenen sürüm · Üçüncü taraf','Yalnızca onaylı paketlere güvenilir','Kod ve belgeler'],
 pl:['Katalog wtyczek','Sprawdzona wersja · Zewnętrzna','Zaufanie tylko do zatwierdzonych pakietów','Kod i dokumentacja'],
 ru:['Каталог плагинов','Проверенная версия · Сторонний автор','Доверие только к одобренным пакетам','Код и документация'],
 'zh-TW':['外掛目錄','已審查版本 · 第三方','僅信任已核准的套件','原始碼和文件']
};
const offers={
 en:['Paid','See seller site','Open seller site','Install purchased file','Only the listing was reviewed. Get files and updates from the seller.'],
 pt:['Pago','Consulte o site','Abrir site do vendedor','Instalar arquivo adquirido','Só a oferta foi revisada. Obtenha o arquivo e as atualizações com o vendedor.'],
 es:['De pago','Consultar el sitio','Abrir sitio del vendedor','Instalar archivo adquirido','Solo se revisó la oferta. El vendedor entrega el archivo y las actualizaciones.'],
 fr:['Payant','Voir le site','Site du vendeur','Installer le fichier acheté','Seule l’offre a été vérifiée. Le vendeur fournit le fichier et les mises à jour.'],
 de:['Kostenpflichtig','Siehe Website','Anbieterseite öffnen','Gekaufte Datei installieren','Nur das Angebot wurde geprüft. Datei und Updates erhalten Sie beim Anbieter.'],
 it:['A pagamento','Vedi sito','Apri sito del venditore','Installa file acquistato','È stata verificata solo l’offerta. File e aggiornamenti sono forniti dal venditore.'],
 tr:['Ücretli','Siteye bakın','Satıcı sitesini aç','Satın alınan dosyayı yükle','Yalnızca teklif incelendi. Dosyayı ve güncellemeleri satıcıdan alın.'],
 pl:['Płatne','Zobacz stronę','Strona sprzedawcy','Zainstaluj kupiony plik','Sprawdzono tylko ofertę. Plik i aktualizacje udostępnia sprzedawca.'],
 ru:['Платный','См. сайт','Сайт продавца','Установить купленный файл','Проверено только объявление. Файл и обновления предоставляет продавец.'],
 'zh-TW':['付費','查看網站','開啟賣家網站','安裝已購買的檔案','僅審查刊登資訊。請向賣家取得檔案與更新。']
};
export function marketLabels(lang){
 const [title,reviewed,limited,source]=rows[lang]??rows.en;
 const [paid,see,buy,importFile,notice]=offers[lang]??offers.en;
 return {title,reviewed,limited,source,paid,see,buy,importFile,notice};
}
