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
 ["Rever seleção","Review selection","Revisar selección","Auswahl prüfen","Verifica selezione","Vérifier la sélection","Проверить выбор","Seçimi gözden geçirin","Sprawdź wybór","檢查選取範圍"]
])I18N_CATALOG[source]={en,es,de,it,fr,ru,tr,pl,'zh-TW':zh};
