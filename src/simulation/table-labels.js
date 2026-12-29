// @ts-check
import {INTERFACE_LANGUAGES} from '../i18n/browser-language.js';

const labels={
 title:[
  "Posicionamento na mesa",
  "Stock placement on table",
  "Posición en la mesa",
  "Position auf dem Tisch",
  "Posizione sulla tavola",
  "Position sur la table",
  "Положение на столе",
  "Tabla üzerinde konum",
  "Położenie na stole",
  "工作台上的位置"
 ],
 left:[
  "Esquerda",
  "Left",
  "Izquierda",
  "Links",
  "Sinistra",
  "Gauche",
  "Слева",
  "Sol",
  "Lewa",
  "左側"
 ],
 right:[
  "Direita",
  "Right",
  "Derecha",
  "Rechts",
  "Destra",
  "Droite",
  "Справа",
  "Sağ",
  "Prawa",
  "右側"
 ],
 front:[
  "Frente",
  "Front",
  "Frente",
  "Vorn",
  "Davanti",
  "Avant",
  "Спереди",
  "Ön",
  "Przód",
  "前側"
 ],
 back:[
  "Trás",
  "Back",
  "Atrás",
  "Hinten",
  "Dietro",
  "Arrière",
  "Сзади",
  "Arka",
  "Tył",
  "後側"
 ],
 center:[
  "Centralizar",
  "Center",
  "Centrar",
  "Zentrieren",
  "Centra",
  "Centrer",
  "По центру",
  "Ortala",
  "Wyśrodkuj",
  "置中"
 ],
 board:[
  "Espessura da placa de sacrifício",
  "Spoilboard thickness",
  "Espesor del tablero de sacrificio",
  "Dicke der Opferplatte",
  "Spessore del piano sacrificale",
  "Épaisseur du martyr",
  "Толщина жертвенной плиты",
  "Kurban tabla kalınlığı",
  "Grubość płyty ofiarnej",
  "墊板厚度"
 ],
 hint:[
  "Arraste o bloco ou as setas. As medidas partem dos limites da face selecionada.",
  "Drag the stock or arrows. Distances are from the bounds of the selected face.",
  "Arrastre el bloque o las flechas. Se mide desde los límites de la cara seleccionada.",
  "Rohteil oder Pfeile ziehen. Die Maße beziehen sich auf die Grenzen der gewählten Fläche.",
  "Trascina il grezzo o le frecce. Le distanze partono dai limiti della faccia selezionata.",
  "Déplacez le brut ou les flèches. Les cotes partent des limites de la face choisie.",
  "Перетащите заготовку или стрелки. Отсчёт от границ выбранной грани.",
  "Bloğu veya okları sürükleyin. Mesafeler seçili yüzün sınırlarından ölçülür.",
  "Przeciągnij półfabrykat lub strzałki. Odległości są liczone od granic wybranej powierzchni.",
  "拖曳毛胚或箭頭，距離從選取面的邊界量起。"
 ],
 support:[
  "Altura de apoio acima da placa",
  "Support height above board",
  "Altura de apoyo sobre el tablero",
  "Auflagehöhe über der Platte",
  "Altezza di appoggio sopra il piano",
  "Hauteur d’appui au-dessus du martyr",
  "Высота опоры над плитой",
  "Plaka üzerinde destek yüksekliği",
  "Wysokość podparcia nad płytą",
  "墊板上方支撐高度"
 ],
 note:[
  "Use 0 para a placa já modelada. Confira o apoio da morsa. Mover o bloco com fixadores presos à mesa requer novo cálculo.",
  "Use 0 for a modeled board. Check vise support. Moving stock with table-mounted fixtures requires recalculation.",
  "Use 0 si ya hay tablero. Compruebe el apoyo. Si mueve el bloque con fijaciones a la mesa, vuelva a calcular.",
  "Bei modellierter Platte 0 eingeben. Auflage prüfen. Bei tischfesten Spannmitteln nach dem Verschieben neu berechnen.",
  "Usa 0 se il piano è già nel modello. Verifica il supporto. Con staffe fisse sulla tavola ricalcola dopo lo spostamento.",
  "Saisir 0 si le martyr est modélisé. Vérifier l’appui. Recalculer après déplacement si les brides sont fixées à la table.",
  "Если плита в модели, введите 0. Проверьте опору. При креплении к столу после смещения пересчитайте траекторию.",
  "Plaka modelde varsa 0 girin. Desteği kontrol edin. Tablaya sabit bağlama varsa taşıdıktan sonra yeniden hesaplayın.",
  "Wpisz 0 dla zamodelowanej płyty. Sprawdź podparcie. Przy mocowaniach na stole przelicz po przesunięciu.",
  "模型已有墊板時設為 0。請確認支撐高度。移動毛胚後若夾具固定於工作台，請重新計算。"
 ],
 outside:[
  "Posição fora da mesa. Confira as medidas. A simulação usará o centro até o ajuste.",
  "Position outside table bounds. Check dimensions. The simulation uses the center until adjusted.",
  "Posición fuera de la mesa. La simulación usa el centro hasta corregirla.",
  "Position außerhalb des Tischs. Bis zur Korrektur wird mittig simuliert.",
  "Posizione fuori tavola. La simulazione usa il centro fino alla correzione.",
  "Position hors table. La simulation centre le brut en attendant la correction.",
  "Положение вне стола. До исправления показ по центру.",
  "Tabla dışında. Düzeltmeye kadar simülasyon merkezde gösterilir.",
  "Poza stołem. Do czasu korekty symulacja pokazuje środek.",
  "位置超出工作台。修正前模擬會將毛胚置中。"
 ],
 invalid:[
  "Medida inválida. Foi mantido o último valor válido.",
  "Invalid distance. The last valid value was kept.",
  "Medida no válida. Se conservó el último valor válido.",
  "Ungültiges Maß. Letzter gültiger Wert beibehalten.",
  "Misura non valida. Mantenuto l’ultimo valore valido.",
  "Cote incorrecte. Dernière valeur valide conservée.",
  "Недопустимый размер. Оставлено прежнее значение.",
  "Geçersiz ölçü. Son geçerli değer korundu.",
  "Nieprawidłowy wymiar. Zachowano ostatnią poprawną wartość.",
  "尺寸無效，已保留前次有效值。"
 ],
 oversize:[
  "O bloco ultrapassa a face da mesa. Ajuste o bloco ou confira a face escolhida.",
  "Stock exceeds the table face. Check the stock size or the selected face.",
  "El bloque excede la mesa. Revise el bloque o la cara elegida.",
  "Rohteil größer als Tischfläche. Maße oder gewählte Fläche prüfen.",
  "Grezzo oltre la tavola. Verifica le misure o la faccia.",
  "Le brut dépasse de la table. Vérifiez les dimensions ou la face.",
  "Заготовка больше поверхности стола. Проверьте размеры или грань.",
  "Blok tabla yüzeyini aşıyor. Boyutu veya yüzü kontrol edin.",
  "Półfabrykat przekracza obrys stołu. Sprawdź wymiary lub powierzchnię.",
  "毛胚超出工作台，請檢查尺寸或所選面。"
 ],
 overhang:[
  "Um fixador ultrapassa os limites da mesa.",
  "A fixture extends beyond the table bounds.",
  "Una fijación sobresale de la mesa.",
  "Ein Spannmittel ragt über den Tisch hinaus.",
  "Un fissaggio sporge dalla tavola.",
  "Un bridage dépasse de la table.",
  "Крепление выходит за границы стола.",
  "Bir bağlama elemanı tabla dışına taşıyor.",
  "Mocowanie wystaje poza stół.",
  "夾具超出工作台邊界。"
 ],
 stale:[
  "Máquina ou modelo alterado. Posição central usada. Ajuste o bloco neste modelo.",
  "Machine or model changed. Centered for now. Set placement for this model.",
  "Máquina o modelo cambiado. Bloque centrado. Ajuste la posición.",
  "Maschine oder Modell geändert. Vorläufig zentriert. Position einstellen.",
  "Macchina o modello cambiato. Grezzo centrato. Regola la posizione.",
  "Machine ou modèle modifié. Brut centré. Réglez sa position.",
  "Станок или модель изменены. Заготовка по центру. Уточните положение.",
  "Makine veya model değişti. Blok ortalandı. Konumu ayarlayın.",
  "Zmieniono maszynę lub model. Ustaw pozycję zamiast tymczasowego środka.",
  "機台或模型已變更。暫時置中，請重新設定位置。"
 ],
 missing:[
  "Modelo 3D indisponível. Posição salva preservada.",
  "3D model unavailable. Saved placement retained.",
  "Modelo 3D no disponible. Se conserva la posición.",
  "3D-Modell nicht verfügbar. Position bleibt gespeichert.",
  "Modello 3D non disponibile. Posizione salvata mantenuta.",
  "Modèle 3D indisponible. Position enregistrée conservée.",
  "3D-модель недоступна. Положение сохранено.",
  "3B model yok. Kayıtlı konum korunuyor.",
  "Model 3D niedostępny. Zachowano położenie.",
  "無法使用 3D 模型，已保留原本位置。"
 ],
 loading:[
  "Lendo a mesa…",
  "Reading table…",
  "Leyendo la mesa…",
  "Tisch wird geladen…",
  "Lettura tavola…",
  "Lecture de la table…",
  "Чтение стола…",
  "Tabla okunuyor…",
  "Wczytywanie stołu…",
  "正在讀取工作台…"
 ]
};

export function tableLabel(key,language){
 const row=labels[key];
 return row[INTERFACE_LANGUAGES.indexOf(language)]??row[1];
}
