import {I18N_LEADS} from './leads-i18n.js';
import {I18N_POCKET_ORDER} from './pocket-order.js';
import {I18N_ESTLCAM} from './estlcam-i18n.js';
import {I18N_MASSO} from './masso.js';
import {I18N_TAPPING} from './tapping-i18n.js';
import {I18N_DRILLING_CYCLES} from './drilling-cycles-i18n.js';
import {I18N_SCREW_SEAT} from './screw-seat-i18n.js';
import {I18N_CHAMFER} from './chamfer-i18n.js';
import {I18N_HOLES_UI} from './holes-ui.js';
import {I18N_HOLES_ERRORS} from './holes-errors.js';
import {I18N_UI} from './i18n-ui.js';
import {I18N_EXTRA} from './i18n-extra.js';
import {I18N_HELP} from './i18n-help.js';
import {I18N_GAPS} from './i18n-gaps.js';
import {I18N_EUROPE} from './i18n-europe.js';
import {I18N_TR} from './i18n-tr.js';
import {I18N_PL} from './i18n-pl.js';
import {I18N_ZH_TW} from './i18n-zh-tw.js';
import {I18N_RU} from './i18n-ru.js';
import {I18N_DOVETAIL} from './dovetail.js';

// Every translation table in one: Portuguese source → {en, es, de, …}.
// Some legacy diagnostics originate in English and carry a `pt` text instead.
export const I18N_CATALOG={...I18N_UI,...I18N_EXTRA,...I18N_HELP,...I18N_GAPS,...I18N_DOVETAIL};
for(const [key,translations] of Object.entries(I18N_EUROPE))I18N_CATALOG[key]={...I18N_CATALOG[key],...translations,ru:I18N_RU[key]};
Object.assign(I18N_CATALOG,I18N_HOLES_ERRORS,I18N_HOLES_UI,I18N_CHAMFER,I18N_SCREW_SEAT,I18N_DRILLING_CYCLES,I18N_TAPPING,I18N_POCKET_ORDER,I18N_MASSO,I18N_LEADS,I18N_ESTLCAM);
for(const [source,tr] of Object.entries(I18N_TR))I18N_CATALOG[source]={...I18N_CATALOG[source],tr};
for(const [source,pl] of Object.entries(I18N_PL))I18N_CATALOG[source]={...I18N_CATALOG[source],pl};
for(const [source,zh] of Object.entries(I18N_ZH_TW))I18N_CATALOG[source]={...I18N_CATALOG[source],'zh-TW':zh};

// Geometry guidance (source, then the nine interface translations).
for(const [source,en,es,de,it,fr,ru,tr,pl,zh] of [
 ["Falta:","Missing:","Falta:","Fehlt:","Manca:","Manque :","Не хватает:","Eksik:","Brakuje:","尚缺："],
 ["Escolher região","Choose region","Elegir región","Bereich wählen","Scegli zona","Choisir la zone","Выбрать область","Bölge seçin","Wybierz obszar","選擇區域"],
 ["Confirmar desbaste","Confirm roughing","Confirmar desbaste","Schruppen bestätigen","Conferma sgrossatura","Confirmer l’ébauche","Подтвердить черновую обработку","Kaba işlemeyi onaylayın","Potwierdź obróbkę zgrubną","確認粗加工"],
 ["Rever inclinação","Check slope","Revisar inclinación","Neigung prüfen","Verifica pendenza","Vérifier la pente","Проверить уклон","Eğimi kontrol edin","Sprawdź nachylenie","檢查斜率"],
 ["Rever alturas","Check heights","Revisar alturas","Höhen prüfen","Verifica altezze","Vérifier les hauteurs","Проверить высоты","Yükseklikleri kontrol edin","Sprawdź wysokości","檢查高度"],
 ["Sem superfície na faixa","No surface in range","Sin superficie en el intervalo","Keine Fläche im Bereich","Nessuna superficie nell’intervallo","Aucune surface dans la plage","Нет поверхности в диапазоне","Aralıkta yüzey yok","Brak powierzchni w zakresie","範圍內無曲面"],
 ["Atualize ou descarte a edição para mudar de operação.","Update or discard your edits to switch operations.","Actualice o descarte la edición para cambiar de operación.","Zum Wechseln Änderungen übernehmen oder verwerfen.","Aggiorna o scarta le modifiche per cambiare operazione.","Validez ou annulez les modifications pour changer d’opération.","Сохраните или отмените изменения для смены операции.","İşlem değiştirmek için düzenlemeyi güncelleyin veya atın.","Zaktualizuj lub odrzuć zmiany, aby przełączyć operację.","請先更新或捨棄編輯，再切換作業。"],
 ["Rever seleção","Review selection","Revisar selección","Auswahl prüfen","Verifica selezione","Vérifier la sélection","Проверить выбор","Seçimi gözden geçirin","Sprawdź wybór","檢查選取範圍"],
 ["Azul indica superfícies compatíveis. Rosa indica a seleção.","Blue shows eligible surfaces. Pink shows your selection.","Azul indica superficies compatibles. Rosa indica la selección.","Blau zeigt geeignete Flächen, Rosa die Auswahl.","Blu per le superfici compatibili, rosa per la selezione.","Bleu pour les surfaces compatibles, rose pour la sélection.","Синий — подходящие поверхности. Розовый — выбор.","Mavi uygun yüzeyleri, pembe seçiminizi gösterir.","Niebieski oznacza pasujące powierzchnie, różowy zaznaczenie.","藍色為適用曲面，粉紅色為選取範圍。"],
 ["Face plana (0°). Escolha uma parede na faixa de inclinação.","Flat face (0°). Choose a wall in the slope range.","Cara plana (0°). Elija una pared en el intervalo de inclinación.","Ebene Fläche (0°). Wand im Neigungsbereich wählen.","Faccia piana (0°). Scegli una parete nell’intervallo di pendenza.","Face plane (0°). Choisissez une paroi dans la plage de pente.","Плоская грань (0°). Выберите стенку в диапазоне уклона.","Düz yüzey (0°). Eğim aralığında bir duvar seçin.","Płaska ściana (0°). Wybierz ścianę w zakresie nachylenia.","平面 (0°)。請選擇斜率範圍內的側壁。"],
 ["Esta face está fora das alturas de usinagem.","This face is outside the machining heights.","La cara está fuera de las alturas de mecanizado.","Fläche außerhalb der Bearbeitungshöhen.","Faccia fuori dalle altezze di lavorazione.","Face hors des hauteurs d’usinage.","Грань вне высот обработки.","Yüzey işleme yüksekliklerinin dışında.","Ściana poza wysokościami obróbki.","此面超出加工高度。"],
 ["Esta face não tem superfície na região e inclinação escolhidas.","No part of this face matches the region and slope.","Ninguna parte de la cara coincide con la región y la inclinación.","Keine Teilfläche passt zu Bereich und Neigung.","Nessuna parte della faccia corrisponde alla zona e alla pendenza.","Aucune partie ne correspond à la zone et à la pente.","Нет участков в выбранной области с заданным наклоном.","Yüzey seçilen bölge ve eğime uygun değil.","Żaden fragment nie pasuje do obszaru i nachylenia.","此面沒有符合區域及斜率的部分。"],
 ["Só a parte destacada desta face será usada.","Only the highlighted part of this face will be used.","Solo se usará la parte resaltada de la cara.","Nur der markierte Teil der Fläche wird verwendet.","Sarà usata solo la parte evidenziata.","Seule la partie en surbrillance sera utilisée.","Будет обработана только выделенная часть.","Yalnızca vurgulanan bölüm kullanılacak.","Użyta zostanie tylko wyróżniona część.","僅使用此面反白的部分。"],
 ["Esta parede não forma área vista de cima. Escolha o fundo ou a cavidade.","This wall has no area from above. Choose the floor or cavity.","Esta pared no forma área desde arriba. Elija el fondo o la cavidad.","Diese Wand hat in der Draufsicht keine Fläche. Boden oder Tasche wählen.","Questa parete non ha area in pianta. Scegli fondo o cavità.","Cette paroi n’a pas de surface vue de dessus. Choisissez le fond ou la cavité.","Сверху стенка не образует область. Выберите дно или карман.","Bu duvarın üstten görünüşte alanı yok. Tabanı veya cebi seçin.","Ściana nie ma pola w widoku z góry. Wybierz dno lub kieszeń.","此壁俯視時無面積。請選底面或型腔。"],
 ["Toque no primeiro canto.","Tap the first corner.","Toque la primera esquina.","Erste Ecke antippen.","Tocca il primo angolo.","Touchez le premier coin.","Коснитесь первого угла.","İlk köşeye dokunun.","Dotknij pierwszego narożnika.","點選第一個角落。"],
 ["Toque no canto oposto.","Tap the opposite corner.","Toque la esquina opuesta.","Gegenüberliegende Ecke antippen.","Tocca l’angolo opposto.","Touchez le coin opposé.","Коснитесь противоположного угла.","Karşı köşeye dokunun.","Dotknij przeciwległego narożnika.","點選對角。"],
 ["Falta calcular","Not calculated","Sin calcular","Nicht berechnet","Da calcolare","À calculer","Не рассчитана","Hesaplanmadı","Do obliczenia","尚未計算"],
 ["Alterada","Edited","Modificada","Geändert","Modificata","Modifiée","Изменена","Değiştirildi","Zmieniona","已修改"],
 ["Desatualizada","Out of date","Desactualizada","Veraltet","Non aggiornata","Obsolète","Устарела","Güncel değil","Nieaktualna","已過期"],
 ["Erro de cálculo","Calculation error","Error de cálculo","Berechnungsfehler","Errore di calcolo","Erreur de calcul","Ошибка расчёта","Hesaplama hatası","Błąd obliczeń","計算錯誤"],
 ["Colisão detectada","Collision detected","Colisión detectada","Kollision erkannt","Collisione rilevata","Collision détectée","Обнаружено столкновение","Çarpışma algılandı","Wykryto kolizję","偵測到碰撞"],
 ["Revisar região","Review region","Revisar región","Bereich prüfen","Controlla zona","Vérifier la zone","Проверить область","Bölgeyi inceleyin","Sprawdź obszar","檢查區域"],
 ["Calculada","Calculated","Calculada","Berechnet","Calcolata","Calculée","Рассчитана","Hesaplandı","Obliczona","已計算"],
 ["Silhueta","Silhouette","Silueta","Silhouette","Silhouette","Silhouette","Силуэт","Silüet","Sylwetka","輪廓"]
])I18N_CATALOG[source]={en,es,de,it,fr,ru,tr,pl,'zh-TW':zh};
