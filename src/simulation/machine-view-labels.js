// @ts-check
import {INTERFACE_LANGUAGES} from '../i18n/browser-language.js';

// Order follows INTERFACE_LANGUAGES. Kept outside automatic translation for live status changes.
const messages={
 show:[
  'Mostrar máquina','Show machine','Mostrar máquina','Maschine anzeigen','Mostra macchina','Afficher la machine',
  'Показать станок','Makineyi göster','Pokaż maszynę','顯示機台'
 ],
 notice:[
  "Exibir a máquina não inicia a verificação.",
  "Showing the machine does not run a check.",
  "Mostrar la máquina no inicia la comprobación.",
  "Die Maschinenansicht startet keine Prüfung.",
  "La vista macchina non avvia la verifica.",
  "Afficher la machine ne lance pas la vérification.",
  "Отображение станка не запускает проверку.",
  "Makineyi göstermek denetimi başlatmaz.",
  "Wyświetlenie maszyny nie rozpoczyna kontroli.",
  "顯示機台不會自動開始檢查。"
 ],
 reach:[
  'Informe o comprimento livre de cada ferramenta usada.',
  'Enter the stickout of every tool in use.',
  'Indique la longitud libre de cada herramienta utilizada.',
  'Geben Sie die Auskraglänge für jedes verwendete Werkzeug an.',
  'Indica la sporgenza di ogni utensile utilizzato.',
  'Renseignez la longueur de sortie de chaque outil utilisé.',
  'Укажите вылет каждого используемого инструмента.',
  'Kullanılan her takımın çıkma boyunu girin.',
  'Podaj wysięg każdego używanego narzędzia.',
  '請輸入每把使用中刀具的伸出長度。'
 ],
 holder:[
  'Informe o comprimento do porta-ferramenta no cadastro da máquina.',
  'Enter the holder length in the machine profile.',
  'Indique la longitud del portaherramientas en el perfil de la máquina.',
  'Geben Sie die Länge des Werkzeughalters im Maschinenprofil an.',
  'Inserisci la lunghezza del portautensile nel profilo macchina.',
  'Renseignez la longueur du porte-outil dans le profil de la machine.',
  'Укажите длину держателя в профиле станка.',
  'Makine profilinde takım tutucu boyunu girin.',
  'Podaj długość oprawki w profilu maszyny.',
  '請在機台設定中輸入刀把長度。'
 ],
 diameter:[
  'Informe o diâmetro do porta-ferramenta no cadastro da máquina.',
  'Enter the holder diameter in the machine profile.',
  'Indique el diámetro del portaherramientas en el perfil de la máquina.',
  'Geben Sie den Durchmesser des Werkzeughalters im Maschinenprofil an.',
  'Inserisci il diametro del portautensile nel profilo macchina.',
  'Renseignez le diamètre du porte-outil dans le profil de la machine.',
  'Укажите диаметр держателя в профиле станка.',
  'Makine profilinde takım tutucu çapını girin.',
  'Podaj średnicę oprawki w profilu maszyny.',
  '請在機台設定中輸入刀把直徑。'
 ],
 xyz:[
  "A simulação não fornece a posição completa da máquina.",
  "Full machine position is unavailable in this simulation.",
  "No se conoce la posición completa de la máquina.",
  "Die vollständige Maschinenposition fehlt.",
  "Posizione completa della macchina non disponibile.",
  "Position complète de la machine indisponible.",
  "Полное положение станка недоступно.",
  "Makinenin tam konumu kullanılamıyor.",
  "Pełna pozycja maszyny jest niedostępna.",
  "無法取得完整的機台位置。"
 ],
 machineGeometry:[
  'Não foi possível posicionar a máquina. Confira a montagem e a ferramenta.',
  'Cannot position the machine. Check the setup and tool.',
  'No se puede posicionar la máquina. Compruebe el montaje y la herramienta.',
  'Maschine kann nicht positioniert werden. Einrichtung und Werkzeug prüfen.',
  'Impossibile posizionare la macchina. Verifica il piazzamento e l’utensile.',
  'Positionnement impossible. Vérifiez le montage et l’outil.',
  'Не удалось расположить станок. Проверьте установку и инструмент.',
  'Makine konumlandırılamıyor. Kurulumu ve takımı kontrol edin.',
  'Nie można ustawić maszyny. Sprawdź zamocowanie i narzędzie.',
  '無法定位機台。請檢查設定和刀具。'
 ],
 graphics:[
  'Visualização da máquina indisponível. A simulação continua sem ela.',
  'Machine view unavailable. Simulation continues without it.',
  'Vista de máquina no disponible. La simulación continúa sin ella.',
  'Maschinenansicht nicht verfügbar. Die Simulation läuft ohne sie weiter.',
  'Vista macchina non disponibile. La simulazione continua senza di essa.',
  'Vue machine indisponible. La simulation continue sans elle.',
  'Вид станка недоступен. Симуляция продолжается без него.',
  'Makine görünümü kullanılamıyor. Simülasyon makine görünümü olmadan devam ediyor.',
  'Widok maszyny niedostępny. Symulacja jest kontynuowana bez niego.',
  '無法顯示機台。模擬將繼續進行。'
 ]
};

export function machineViewLabel(key,lang) {
 return messages[key][INTERFACE_LANGUAGES.indexOf(lang)]??messages[key][1];
}
