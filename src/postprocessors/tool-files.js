import {consecutiveToolGroups,usesToolFiles} from './program.js';
import {ncOperationName} from './nc-language.js';
import {ncTextChunks} from '../cam/engine.js';

const languages=['pt','en','es','de','it','fr','ru','tr','pl'];
const messages={
 separate:'Um arquivo por ferramenta|One file per tool|Un archivo por herramienta|Eine Datei pro Werkzeug|Un file per utensile|Un fichier par outil|Один файл на инструмент|Takım başına bir dosya|Jeden plik na narzędzie',
 files:'Arquivos NC|NC files|Archivos NC|NC-Dateien|File NC|Fichiers CN|Файлы УП|NC dosyaları|Pliki NC',
 clearance:'Retração comum|Shared retract|Retracción común|Gemeinsamer Rückzug|Retrazione comune|Retrait commun|Общий отвод|Ortak geri çekilme|Wspólne wycofanie',
 folder:'Escolher pasta|Choose folder|Elegir carpeta|Ordner wählen|Scegli cartella|Choisir le dossier|Выбрать папку|Klasör seç|Wybierz folder',
 order:'Execute na ordem numérica. Confira a ferramenta e o zero da ponta antes de cada arquivo.|Run in numbered order. Check the tool and tip zero before each file.|Ejecute en orden numérico. Compruebe la herramienta y el cero de la punta antes de cada archivo.|In Nummernfolge ausführen. Vor jeder Datei Werkzeug und Nullpunkt der Spitze prüfen.|Esegui in ordine numerico. Verifica utensile e zero della punta prima di ogni file.|Exécutez dans l’ordre numérique. Vérifiez l’outil et le zéro de la pointe avant chaque fichier.|Выполняйте по порядку номеров. Перед каждым файлом проверьте инструмент и ноль его вершины.|Numaralandırma sırasına göre çalıştırın. Her dosyadan önce takımı ve takım ucunun sıfırını kontrol edin.|Uruchamiaj w kolejności numerów. Przed każdym plikiem sprawdź narzędzie i zero wierzchołka.',
 preview:'Prévia por arquivo|Preview by file|Vista previa por archivo|Vorschau je Datei|Anteprima per file|Aperçu par fichier|Просмотр по файлам|Dosya önizlemesi|Podgląd według pliku',
 limit:'Prévia limitada. O arquivo contém o programa completo.|Preview truncated. The file contains the entire program.|Vista previa truncada. El archivo contiene el programa completo.|Vorschau gekürzt. Die Datei enthält das vollständige Programm.|Anteprima abbreviata. Il file contiene il programma completo.|Aperçu tronqué. Le fichier contient le programme complet.|Просмотр сокращён. В файле сохраняется полная программа.|Önizleme kısaltıldı. Dosya programın tamamını içerir.|Podgląd ograniczony. Plik zawiera cały program.',
 saved:'Arquivos NC salvos|NC files saved|Archivos NC guardados|NC-Dateien gespeichert|File NC salvati|Fichiers CN enregistrés|Файлы УП сохранены|NC dosyaları kaydedildi|Zapisano pliki NC',
 batchInvalid:'Um nome ou arquivo NC é inválido. Revise o pós-processador.|Invalid NC file or filename. Review the post processor.|Archivo NC o nombre no válido. Revise el posprocesador.|Ungültige NC-Datei oder ungültiger Dateiname. Postprozessor prüfen.|File NC o nome non valido. Verifica il post-processore.|Fichier CN ou nom incorrect. Vérifiez le post-processeur.|Недопустимый файл УП или его имя. Проверьте постпроцессор.|NC dosyası veya dosya adı geçersiz. Post işlemciyi gözden geçirin.|Nazwa lub plik NC są nieprawidłowe. Sprawdź postprocesor.',
 batchTooLarge:'Um arquivo ultrapassa o limite de 256 MiB. Selecione menos operações.|A file exceeds the 256 MiB limit. Select fewer operations.|Un archivo supera los 256 MiB. Seleccione menos operaciones.|Eine Datei überschreitet 256 MiB. Weniger Operationen auswählen.|Un file supera 256 MiB. Seleziona meno operazioni.|Un fichier dépasse 256 Mio. Sélectionnez moins d’opérations.|Файл больше 256 МиБ. Выберите меньше операций.|Bir dosya 256 MiB sınırını aşıyor. Daha az operasyon seçin.|Jeden z plików przekracza limit 256 MiB. Wybierz mniej operacji.',
 archiveLimit:'O lote excede o limite do ZIP. Selecione menos operações.|ZIP size limit exceeded. Select fewer operations.|Se superó el límite del ZIP. Seleccione menos operaciones.|ZIP-Größenlimit überschritten. Weniger Operationen auswählen.|Limite ZIP superato. Seleziona meno operazioni.|Limite du ZIP dépassée. Sélectionnez moins d’opérations.|Превышен лимит ZIP. Выберите меньше операций.|ZIP boyut sınırı aşıldı. Daha az operasyon seçin.|Pakiet przekracza limit ZIP. Wybierz mniej operacji.',
 batchWriteFailed:'Não foi possível salvar os arquivos NC. Confira o espaço livre e a permissão da pasta.|Could not save the NC files. Check disk space and folder permissions.|No se pudieron guardar los archivos NC. Compruebe el espacio y los permisos de la carpeta.|NC-Dateien konnten nicht gespeichert werden. Speicherplatz und Ordnerrechte prüfen.|Impossibile salvare i file NC. Verifica lo spazio disponibile e i permessi della cartella.|Impossible d’enregistrer les fichiers CN. Vérifiez l’espace libre et les droits du dossier.|Не удалось сохранить файлы УП. Проверьте свободное место и права доступа к папке.|NC dosyaları kaydedilemedi. Boş disk alanını ve klasör izinlerini kontrol edin.|Nie udało się zapisać plików NC. Sprawdź wolne miejsce i uprawnienia do folderu.'
};
export function toolFileText(key,language){
 return messages[key].split('|')[languages.indexOf(language)]??messages[key].split('|')[1];
}
export function toolFileError(error,lang){
 const key=({NC_ARCHIVE_NAME:'batchInvalid',NC_ARCHIVE_DATA:'batchInvalid',NC_ARCHIVE_LIMIT:'archiveLimit',
  batchInvalid:'batchInvalid',batchTooLarge:'batchTooLarge',batchWriteFailed:'batchWriteFailed'})[error?.code];
 return key?toolFileText(key,lang):null;
}

// A repeated cutter may occur in nonadjacent runs. The leading ordinal
// disambiguates those files and makes lexical order equal machining order.
function fileName(program,index,count,post,language){
 const first=program.operations[0];
 const slug=ncOperationName(first,language).normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
  .replace(/[^A-Za-z0-9_]+/g,'-').slice(0,48).replace(/^-+|-+$/g,'');
 return String(index+1).padStart(Math.max(2,String(count).length),'0')+'-T'+first.toolNumber+'-'+(slug||'CAM')+'.'+post.extension;
}

// Even a bounded preview must consume the final line and its validation.
export function stageNcText(lines,preview){
 const chunks=[];
 let text='',limited=false;
 for(const chunk of ncTextChunks(lines)){
  if(!preview)chunks.push(chunk);
  else if(!limited){
   text+=chunk;
   if(text.length>180000){text=text.slice(0,180000);limited=true;}
  }
 }
 const blob=preview?null:new Blob(chunks,{type:'text/plain'});
 if(preview?!text:!blob.size)throw Object.assign(Error('Empty NC'),{code:'batchInvalid'});
 return {text,limited,blob};
}
export async function prepareToolFiles(programs,post,lang,preview,generate,check){
 const files=[];
 check?.();
 for(const [i,program] of programs.entries()){
  const pending=generate(program);
  let generated=pending;
  if(typeof pending?.then==='function'){
   generated=await pending;
   check?.();
  }
  const {lines,notice}=generated;
  files.push({name:fileName(program,i,programs.length,post,lang),...stageNcText(lines,preview),notice});
 }
 check?.();
 return files;
}

export function showToolFilePreview(doc,files,post,lang){
 const body=doc.getElementById('modalbody'),title=doc.createElement('h2');
 title.dataset.i18nSkip='';
 title.textContent=post.name+' · '+toolFileText('files',lang)+' ('+files.length+')';
 const label=doc.createElement('label'),select=doc.createElement('select'),pre=doc.createElement('pre');
 label.dataset.i18nSkip='';label.textContent=toolFileText('preview',lang);label.append(select);
 select.id='nc-file-preview';pre.dataset.i18nSkip='';
 for(const file of files){
  const option=doc.createElement('option');option.textContent=file.name;select.append(option);
 }
 const warning=doc.createElement('div'),limit=doc.createElement('p');
 limit.dataset.i18nSkip='';limit.className='hint';limit.textContent=toolFileText('limit',lang);
 const render=()=>{
  const file=files[select.selectedIndex];
  pre.textContent=file.text;pre.scrollTop=0;limit.hidden=!file.limited;
  warning.replaceChildren();if(file.notice)warning.append(file.notice.cloneNode(true));
 };
 select.onchange=render;body.replaceChildren(title,label,warning,limit,pre);render();
 doc.getElementById('modal').showModal();select.focus();
}

export function bindToolFilePanel(doc,read,subscribe,refresh){
 const el=id=>doc.getElementById(id),plan=el('post-file-plan'),field=el('post-separate-tools-field');
 const separate=el('post-separate-tools'),feedback=el('post-file-feedback');
 const pause=el('post-manual-pause');
 function message(text='',kind='error'){
  feedback.hidden=!text;feedback.textContent=text;feedback.dataset.kind=kind;
  if(text&&kind==='error')feedback.scrollIntoView({block:'nearest'});
 }
 function update(){
  const {post,language,desktop,operations,xyz,options}=read();
  const t=key=>toolFileText(key,language);
  field.hidden=!xyz||!['mach3','mach4'].includes(post.id);
  if(field.hidden)separate.checked=false;
  field.querySelector('span').textContent=t('separate');
  const groups=xyz&&operations.length>1&&usesToolFiles(post,options)&&operations.every(e=>e.result?.p)
   ?consecutiveToolGroups(operations):[];
  plan.hidden=groups.length<2;
  el('post-tool-change-note').hidden=!plan.hidden||post.supportsToolChanges||post.manualPause||post.id==='estlcam';
  el('post-manual-pause-note').hidden=separate.checked;
  el('mach3-tool-change-note').hidden=post.id!=='mach3'||pause.checked||separate.checked;
  if(!plan.hidden){
   plan.querySelector('strong').textContent=t('files')+' ('+groups.length+') · '+(desktop?t('folder'):'ZIP');
   plan.querySelector('span').textContent=groups.map(group=>'T'+group[0].toolNumber).join(' → ');
   plan.querySelector('small').textContent=t('order');
  }
  message();
 }
 separate.onchange=()=>{
  if(separate.checked&&pause.checked){pause.checked=false;pause.dispatchEvent(new Event('change'));}
 };
 for(const id of ['post-separate-tools','post-manual-pause','post-controller-tools','post-estlcam-change']){
  el(id).addEventListener('change',refresh);
 }
 subscribe(update);update();
 return {update,message,split:()=>!plan.hidden};
}
