// @ts-check
// Positions refer to the original JSON, even when earlier records were skipped.
const words = {
 added:{
  'pt':"Ferramentas importadas",
  'en':"Tools imported",
  'es':"Herramientas importadas",
  'de':"Importierte Werkzeuge",
  'fr':"Outils importés",
  'it':"Utensili importati",
  'tr':"İçe aktarılan takımlar",
  'pl':"Zaimportowane narzędzia",
  'ru':"Импортировано инструментов",
  'zh-TW':"已匯入刀具"
 },
 duplicates:{
  'pt':"Já cadastradas",
  'en':"Already present",
  'es':"Ya registradas",
  'de':"Bereits vorhanden",
  'fr':"Déjà enregistrés",
  'it':"Già registrati",
  'tr':"Zaten kayıtlı",
  'pl':"Już zapisane",
  'ru':"Уже в библиотеке",
  'zh-TW':"已存在"
 },
 renumbered:{
  'pt':"T renumerados",
  'en':"T numbers reassigned",
  'es':"Números T reasignados",
  'de':"Neu vergebene T-Nummern",
  'fr':"Numéros T réattribués",
  'it':"Numeri T riassegnati",
  'tr':"Yeniden atanan T numaraları",
  'pl':"Zmienione numery T",
  'ru':"Переназначено номеров T",
  'zh-TW':"重新分配的 T 號"
 },
 presets:{
  'pt':"Presets importados",
  'en':"Presets imported",
  'es':"Preajustes importados",
  'de':"Importierte Vorgaben",
  'fr':"Préréglages importés",
  'it':"Preimpostazioni importate",
  'tr':"İçe aktarılan ön ayarlar",
  'pl':"Zaimportowane ustawienia",
  'ru':"Импортировано наборов",
  'zh-TW':"已匯入切削參數組"
 },
 skipped:{
  'pt':"Ignorados por posição no arquivo (ferramenta.preset)",
  'en':"Skipped by file position (tool.preset)",
  'es':"Omitidos por posición en el archivo (herramienta.preajuste)",
  'de':"Übersprungen nach Dateiposition (Werkzeug.Vorgabe)",
  'fr':"Ignorés par position dans le fichier (outil.préréglage)",
  'it':"Esclusi per posizione nel file (utensile.preimpostazione)",
  'tr':"Dosyadaki sıraya göre atlananlar (takım.ön ayar)",
  'pl':"Pominięte według pozycji w pliku (narzędzie.ustawienie)",
  'ru':"Пропуски по позиции в файле (инструмент.набор)",
  'zh-TW':"依檔案位置略過（刀具.參數組）"
 },
 type:{
  'pt':"Tipo incompatível",
  'en':"Unsupported type",
  'es':"Tipo incompatible",
  'de':"Nicht unterstützter Typ",
  'fr':"Type non pris en charge",
  'it':"Tipo non supportato",
  'tr':"Desteklenmeyen tür",
  'pl':"Nieobsługiwany typ",
  'ru':"Тип не поддерживается",
  'zh-TW':"不支援的類型"
 },
 unit:{
  'pt':"Unidade ausente ou desconhecida",
  'en':"Missing or unknown unit",
  'es':"Unidad desconocida o ausente",
  'de':"Einheit fehlt oder ist unbekannt",
  'fr':"Unité absente ou inconnue",
  'it':"Unità assente o sconosciuta",
  'tr':"Birim eksik veya bilinmiyor",
  'pl':"Brak lub nieznana jednostka",
  'ru':"Единица отсутствует или неизвестна",
  'zh-TW':"未指定單位或單位不明"
 },
 geometry:{
  'pt':"Geometria incompleta ou inválida",
  'en':"Missing or invalid geometry",
  'es':"Geometría incompleta o no válida",
  'de':"Geometrie fehlt oder ist ungültig",
  'fr':"Géométrie incomplète ou incorrecte",
  'it':"Geometria incompleta o non valida",
  'tr':"Geometri eksik veya geçersiz",
  'pl':"Niepełna lub błędna geometria",
  'ru':"Неполная или неверная геометрия",
  'zh-TW':"幾何資料缺漏或無效"
 },
 flutes:{
  'pt':"Número de cortes inválido ou ausente",
  'en':"Missing or invalid flute count",
  'es':"Número de filos incorrecto o ausente",
  'de':"Schneidenzahl fehlt oder ist ungültig",
  'fr':"Nombre de dents absent ou incorrect",
  'it':"Numero di taglienti assente o non valido",
  'tr':"Ağız sayısı eksik veya geçersiz",
  'pl':"Brak lub błędna liczba ostrzy",
  'ru':"Не задано или неверно число зубьев",
  'zh-TW':"刃數缺漏或無效"
 },
 reach:{
  'pt':"Comprimento livre menor que o corte útil",
  'en':"Reach shorter than cutting length",
  'es':"Longitud libre menor que la de corte",
  'de':"Ausspannlänge kürzer als Schneidenlänge",
  'fr':"Longueur libre inférieure à la longueur de coupe",
  'it':"Sporgenza minore della lunghezza di taglio",
  'tr':"Serbest boy kesme boyundan kısa",
  'pl':"Wysięg krótszy od długości roboczej",
  'ru':"Вылет меньше длины режущей части",
  'zh-TW':"伸出長度小於刃長"
 },
 hand:{
  'pt':"Corte à esquerda ou sentido inválido",
  'en':"Left-hand cut or invalid direction",
  'es':"Corte a izquierdas o sentido incorrecto",
  'de':"Linksschneidend oder ungültige Drehrichtung",
  'fr':"Coupe à gauche ou sens incorrect",
  'it':"Taglio sinistro o direzione non valida",
  'tr':"Sol kesim veya geçersiz yön",
  'pl':"Cięcie lewostronne lub błędny kierunek",
  'ru':"Левое резание или неверное направление",
  'zh-TW':"左旋切削或方向無效"
 },
 name:{
  'pt':"Nome ausente ou longo demais",
  'en':"Missing or oversized name",
  'es':"Nombre ausente o demasiado largo",
  'de':"Name fehlt oder ist zu lang",
  'fr':"Nom manquant ou trop long",
  'it':"Nome assente o troppo lungo",
  'tr':"Ad eksik veya çok uzun",
  'pl':"Brak nazwy lub zbyt długa nazwa",
  'ru':"Имя отсутствует или слишком длинное",
  'zh-TW':"缺少名稱或名稱太長"
 },
 profile:{
  'pt':"Perfil cônico indefinido",
  'en':"Ambiguous taper profile",
  'es':"Perfil cónico ambiguo",
  'de':"Kegelprofil nicht eindeutig",
  'fr':"Profil conique ambigu",
  'it':"Profilo conico ambiguo",
  'tr':"Konik profil belirsiz",
  'pl':"Niejednoznaczny profil stożka",
  'ru':"Неоднозначный конический профиль",
  'zh-TW':"錐形輪廓不明"
 },
 rates:{
  'pt':"Confira avanço, mergulho e rotação",
  'en':"Check feed, plunge and RPM",
  'es':"Revise avance, penetración y RPM",
  'de':"Vorschub, Eintauchen und Drehzahl prüfen",
  'fr':"Vérifier avance, plongée et régime",
  'it':"Verificare avanzamento, affondo e giri",
  'tr':"İlerleme, dalma ve devri kontrol edin",
  'pl':"Sprawdź posuw, zagłębianie i obroty",
  'ru':"Проверьте подачу, врезание и обороты",
  'zh-TW':"請檢查進給、下刀與轉速"
 },
 validation:{
  'pt':"Fora dos limites da biblioteca",
  'en':"Outside library limits",
  'es':"Fuera de los límites de la biblioteca",
  'de':"Außerhalb der Bibliotheksgrenzen",
  'fr':"Hors des limites de la bibliothèque",
  'it':"Fuori dai limiti della libreria",
  'tr':"Kütüphane sınırları dışında",
  'pl':"Poza zakresem biblioteki",
  'ru':"За пределами библиотеки",
  'zh-TW':"超出刀具庫限制"
 },
 conflict:{
  'pt':"Cadastro diferente, original mantido",
  'en':"Conflicting record, original kept",
  'es':"Conflicto de datos, se conserva el original",
  'de':"Abweichender Eintrag, Original beibehalten",
  'fr':"Données différentes, original conservé",
  'it':"Dati diversi, originale conservato",
  'tr':"Kayıt farklı, aslı korundu",
  'pl':"Konflikt wpisów, zachowano oryginał",
  'ru':"Данные отличаются, сохранён оригинал",
  'zh-TW':"資料衝突，保留原始資料"
 },
 presetName:{
  'pt':"Preset sem nome válido",
  'en':"Invalid preset name",
  'es':"Nombre de preajuste no válido",
  'de':"Ungültiger Vorgabename",
  'fr':"Nom de préréglage invalide",
  'it':"Nome preimpostazione non valido",
  'tr':"Geçersiz ön ayar adı",
  'pl':"Błędna nazwa ustawienia",
  'ru':"Неверное имя набора",
  'zh-TW':"參數組名稱無效"
 },
 steps:{
  'pt':"Passos ausentes ou desligados",
  'en':"Missing or disabled steps",
  'es':"Pasos ausentes o desactivados",
  'de':"Zustellungen fehlen oder sind deaktiviert",
  'fr':"Pas manquants ou désactivés",
  'it':"Passi mancanti o disattivati",
  'tr':"Adımlar eksik veya kapalı",
  'pl':"Brak lub wyłączone kroki",
  'ru':"Шаги отсутствуют или отключены",
  'zh-TW':"缺少步距或未啟用"
 },
 presetKind:{
  'pt':"Geometria sem suporte a presets",
  'en':"No presets for this geometry",
  'es':"Geometría sin preajustes",
  'de':"Keine Vorgaben für diese Geometrie",
  'fr':"Aucun préréglage pour cette géométrie",
  'it':"Nessuna preimpostazione per questa geometria",
  'tr':"Bu geometri için ön ayar yok",
  'pl':"Brak ustawień dla tej geometrii",
  'ru':"Для этой геометрии нет наборов",
  'zh-TW':"此幾何不支援參數組"
 },
 bounds:{
  'pt':"Preset fora dos limites",
  'en':"Preset outside limits",
  'es':"Preajuste fuera de límites",
  'de':"Vorgabe außerhalb der Grenzen",
  'fr':"Préréglage hors limites",
  'it':"Preimpostazione fuori limite",
  'tr':"Ön ayar sınır dışında",
  'pl':"Ustawienie poza zakresem",
  'ru':"Набор вне допустимых границ",
  'zh-TW':"參數組超出範圍"
 },
 json:{
  'pt':"JSON inválido",
  'en':"Invalid JSON",
  'es':"JSON no válido",
  'de':"Ungültiges JSON",
  'fr':"JSON invalide",
  'it':"JSON non valido",
  'tr':"Geçersiz JSON",
  'pl':"Nieprawidłowy JSON",
  'ru':"Неверный JSON",
  'zh-TW':"JSON 無效"
 },
 format:{
  'pt':"Formato desconhecido. Exporte em JSON, não .tools.",
  'en':"Unknown format. Export JSON instead of .tools.",
  'es':"Formato desconocido. Exporte como JSON en vez de .tools.",
  'de':"Unbekanntes Format. JSON statt .tools exportieren.",
  'fr':"Format inconnu. Exportez en JSON plutôt qu’en .tools.",
  'it':"Formato sconosciuto. Esportare JSON anziché .tools.",
  'tr':"Bilinmeyen biçim. .tools yerine JSON olarak dışa aktarın.",
  'pl':"Nieznany format. Wyeksportuj JSON zamiast .tools.",
  'ru':"Неизвестный формат. Экспортируйте JSON вместо .tools.",
  'zh-TW':"格式不明。請匯出 JSON 而非 .tools。"
 },
 toolLimit:{
  'pt':"Limite de 500 ferramentas",
  'en':"500 tool limit",
  'es':"Límite de 500 herramientas",
  'de':"Maximal 500 Werkzeuge",
  'fr':"Limite de 500 outils",
  'it':"Limite di 500 utensili",
  'tr':"En fazla 500 takım",
  'pl':"Limit 500 narzędzi",
  'ru':"Не более 500 инструментов",
  'zh-TW':"上限 500 把刀具"
 },
 presetLimit:{
  'pt':"Limite de 2.500 presets",
  'en':"2,500 preset limit",
  'es':"Límite de 2500 preajustes",
  'de':"Maximal 2500 Vorgaben",
  'fr':"Limite de 2 500 préréglages",
  'it':"Limite di 2500 preimpostazioni",
  'tr':"En fazla 2500 ön ayar",
  'pl':"Limit 2500 ustawień",
  'ru':"Не более 2500 наборов",
  'zh-TW':"上限 2,500 組切削參數"
 },
 size:{
  'pt':"Limites de tamanho — Fusion 10 MB, Oficina CAM 1 MB",
  'en':"Size limits — Fusion 10 MB, Oficina CAM 1 MB",
  'es':"Límites de tamaño — Fusion 10 MB, Oficina CAM 1 MB",
  'de':"Größenlimits — Fusion 10 MB, Oficina CAM 1 MB",
  'fr':"Taille limite — Fusion 10 Mo, Oficina CAM 1 Mo",
  'it':"Dimensioni massime — Fusion 10 MB, Oficina CAM 1 MB",
  'tr':"Boyut sınırları — Fusion 10 MB, Oficina CAM 1 MB",
  'pl':"Limity rozmiaru — Fusion 10 MB, Oficina CAM 1 MB",
  'ru':"Предельный размер — Fusion 10 МБ, Oficina CAM 1 МБ",
  'zh-TW':"大小上限 — Fusion 10 MB，Oficina CAM 1 MB"
 },
 storage:{
  'pt':"Falha ao salvar. Confira o espaço livre e as bibliotecas.",
  'en':"Save failed. Check available storage and library data.",
  'es':"No se pudo guardar. Revise el espacio y las bibliotecas.",
  'de':"Speichern fehlgeschlagen. Speicherplatz und Bibliotheken prüfen.",
  'fr':"Échec de l’enregistrement. Vérifiez l’espace et les bibliothèques.",
  'it':"Salvataggio non riuscito. Verificare spazio e librerie.",
  'tr':"Kaydedilemedi. Boş alanı ve kütüphaneleri kontrol edin.",
  'pl':"Zapis nieudany. Sprawdź wolne miejsce i biblioteki.",
  'ru':"Ошибка записи. Проверьте место и библиотеки.",
  'zh-TW':"儲存失敗。請檢查空間與刀具庫。"
 },
 restore:{
  'pt':"Confira as bibliotecas antes de continuar. Não foi possível restaurar tudo.",
  'en':"Restore incomplete. Check both libraries before continuing.",
  'es':"Restauración incompleta. Revise ambas bibliotecas antes de continuar.",
  'de':"Wiederherstellung unvollständig. Beide Bibliotheken prüfen.",
  'fr':"Restauration incomplète. Vérifiez les deux bibliothèques.",
  'it':"Ripristino incompleto. Verificare entrambe le librerie.",
  'tr':"Geri yükleme eksik. İki kütüphaneyi de kontrol edin.",
  'pl':"Niepełne przywrócenie. Sprawdź obie biblioteki.",
  'ru':"Восстановление не завершено. Проверьте обе библиотеки.",
  'zh-TW':"還原不完整。請檢查兩個資料庫。"
 }
};

export function fusionImportMessage(lang,report){
 const tr = id => words[id]?.[lang] ?? words[id]?.en ?? words.storage[lang] ?? words.storage.en;
 if(typeof report === 'string') return tr(report);
 const summary = [
  tr('added')+' '+report.tools.length, tr('duplicates')+' '+report.duplicates,
  tr('renumbered')+' '+report.renumbered, tr('presets')+' '+report.presets.length
 ];
 if(report.skipped.length){
  summary.push(tr('skipped'));
  const groups = new Map();
  for(const {row,preset,reason} of report.skipped){
   if(!groups.has(reason)) groups.set(reason,[]);
   groups.get(reason).push(preset ? row+'.'+preset : String(row));
  }
  for(const [reason,positions] of groups) summary.push(tr(reason)+' ('+positions.join(', ')+')');
 }
 return summary.join(' · ');
}
