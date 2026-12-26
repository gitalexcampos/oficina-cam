import {appStorage} from '../desktop/desktop.js';
import {getLanguage,subscribeLanguage,translateText} from '../i18n/i18n.js';
import {cpsMachineNotice} from '../postprocessors/cps-editor.js';
import {postProcessorNotes} from '../postprocessors/post-processor-ui.js';
import {supportsInchOutput,assertNcUnits} from '../postprocessors/post-processors.js';
import {DEFAULT_UNIT_KEY,STL_PROMPT_KEY,projectUnitSettings,getProjectUnit,setProjectUnit,resolveOutputUnit,MM_PER_INCH} from './units.js';
import {installUnitFields,refreshUnitFields} from './unit-fields.js';
import {installUnitDisplay,refreshUnitDisplay} from './unit-display.js';
import {MODEL_MAX_DIMENSION_MM,MODEL_MIN_DIMENSION_MM} from '../geometry/model-dimensions.js';

const strings={
 en:['Project units','Default units for new projects','Millimeters','Inches','G-code units','Project units','Output','Ask for STL units in metric projects too','STL source units','Part dimensions','Enter a value in the active unit, a fraction (1/4) or a value with a unit (6 mm).','Could not save your unit preference.'],
 pt:['Unidades do projeto','Unidade padrão para novos projetos','Milímetros','Polegadas','Unidade do G-code','Unidade do projeto','Saída','Perguntar a unidade do STL também em projetos métricos','Unidade de origem do STL','Dimensões da peça','Digite um valor na unidade ativa, uma fração (1/4) ou um valor com unidade (6 mm).','Não foi possível salvar a preferência de unidade.'],
 es:['Unidades del proyecto','Unidad predeterminada para proyectos nuevos','Milímetros','Pulgadas','Unidad del código G','Unidad del proyecto','Salida','Preguntar la unidad del STL también en proyectos métricos','Unidad de origen del STL','Dimensiones de la pieza','Introduce un valor en la unidad activa, una fracción (1/4) o una medida con unidad (6 mm).','No se pudo guardar la preferencia de unidad.'],
 de:['Projekteinheit','Standardeinheit für neue Projekte','Millimeter','Zoll','G-Code-Einheit','Projekteinheit','Ausgabe','STL-Einheit auch in metrischen Projekten abfragen','STL-Quelleinheit','Werkstückmaße','Wert in der aktiven Einheit, als Bruch (1/4) oder mit Einheit (6 mm) eingeben.','Die Einheit konnte nicht gespeichert werden.'],
 it:['Unità del progetto','Unità predefinita per nuovi progetti','Millimetri','Pollici','Unità del G-code','Unità del progetto','Uscita','Chiedi l’unità STL anche nei progetti metrici','Unità di origine STL','Dimensioni del pezzo','Inserisci un valore nell’unità attiva, una frazione (1/4) o un valore con unità (6 mm).','Impossibile salvare la preferenza per l’unità.'],
 fr:['Unité du projet','Unité par défaut des nouveaux projets','Millimètres','Pouces','Unité du G-code','Unité du projet','Sortie','Demander l’unité STL aussi pour les projets métriques','Unité du fichier STL','Dimensions de la pièce','Entrez une valeur dans l’unité active, une fraction (1/4) ou une valeur avec unité (6 mm).','Impossible d’enregistrer la préférence d’unité.'],
 ru:['Единицы проекта','Единицы новых проектов','Миллиметры','Дюймы','Единицы G-кода','Единицы проекта','Вывод','Запрашивать единицы STL и в метрических проектах','Единицы файла STL','Размеры детали','Введите значение в текущих единицах, дробь (1/4) или значение с единицей (6 mm).','Не удалось сохранить выбор единиц.'],
 tr:['Proje birimi','Yeni projeler için varsayılan birim','Milimetre','İnç','G kodu birimi','Proje birimi','Çıkış','Metrik projelerde de STL birimini sor','STL kaynak birimi','Parça boyutları','Etkin birimde bir değer, kesir (1/4) veya birimli bir değer (6 mm) girin.','Birim tercihi kaydedilemedi.'],pl:['Jednostki projektu','Domyślne jednostki nowych projektów','Milimetry','Cale','Jednostki G-code','Jednostki projektu','Wyjście','Pytaj o jednostki STL także w projektach metrycznych','Jednostki źródłowe STL','Wymiary części','Podaj wartość w aktywnej jednostce, ułamek (1/4) lub wartość z jednostką (6 mm).','Nie udało się zapisać preferencji jednostek.']
};
const estlcamLabels={
 pt:'Configurei o Estlcam em polegadas e o avanço em in/min. O arquivo não muda essas opções no controlador.',
 en:'I set Estlcam to inches and in/min. The file cannot change these controller settings.',
 es:'Configuré Estlcam en pulgadas y el avance en in/min. El archivo no modifica estos ajustes.',
 de:'Ich habe Estlcam auf Zoll und in/min eingestellt. Die Datei ändert diese Einstellungen nicht.',
 it:'Ho impostato Estlcam in pollici e in/min. Il file non modifica queste impostazioni.',
 fr:'J’ai réglé Estlcam en pouces et en in/min. Le fichier ne change pas ces réglages.',
 ru:'Я настроил Estlcam на дюймы и дюймы/мин. Файл не меняет эти настройки.',
 tr:'Estlcam’i inç ve inç/dk olarak ayarladım. Dosya bu ayarları değiştirmez.',pl:'Potwierdzam, że Estlcam jest ustawiony na cale, a posuw na in/min. Plik nie zmienia tych opcji w sterowniku.'
};
function words(){return strings[getLanguage()]??strings.en;}
function stored(key){try{return appStorage()?.getItem(key);}catch{return null;}}
function defaultUnit(){return stored(DEFAULT_UNIT_KEY)==='in'?'in':'mm';}
function choices(select,options){
 const previous=select.value;
 select.replaceChildren(...options.map(([value,label])=>new Option(label,value)));
 if(options.some(o=>o[0]===previous))select.value=previous;
}
function unitOptions(){return [['mm',words()[2]+' (mm)'],['in',words()[3]+' (in)']];}

export function initUnitControls({context,onChange,onError}){
 const find=id=>document.getElementById(id);
 const project=find('project-unit'),defaults=find('default-unit'),output=find('output-unit'),ask=find('ask-stl-unit');
 const external=find('estlcam-units'),confirmInches=find('estlcam-inch-confirm');
 let outputChoice='project';
 function exportOptions(){
  return {outputUnit:resolveOutputUnit(snapshot()),uiLanguage:getLanguage(),
   ...(!external.hidden&&confirmInches.checked?{estlcamInchConfirmed:true}:{})};
 }
 const snapshot=()=>({display:getProjectUnit(),output:outputChoice});
 function renderOutput(){
  const {post,rotary,offset}=context(),w=words(),unit=resolveOutputUnit(snapshot());
  const available=supportsInchOutput(post,{rotary}),metric=post.profile?.units?.metric!==false;
  const unsupported=unit==='in'?!available:!metric;
  const estlcam=post.id==='estlcam'&&unit==='in'&&available;
  if(!estlcam)confirmInches.checked=false;
  external.hidden=!estlcam;confirmInches.disabled=!estlcam;
  external.querySelector('span').textContent=estlcamLabels[getLanguage()]??estlcamLabels.en;
  output.querySelector('option[value="mm"]').disabled=!metric;
  output.querySelector('option[value="in"]').disabled=!available;
  const message=find('output-unit-note');
  message.classList.toggle('unit-error',unsupported);
  if(unsupported){
   try{assertNcUnits(post,{outputUnit:unit,uiLanguage:getLanguage()},rotary);}
   catch(error){message.textContent=error.message;}
   }else{
   const feedUnit=unit==='in'&&post.id!=='ddcs31'?'in/min':'mm/min';
   message.textContent=w[6]+' · '+(unit==='mm'?w[2]:w[3])+' ('+unit+', F '+feedUnit+')';
  }
  const modes=find('post-processor-modes');
  if(post.custom){
   const profile=post.profile,mode=profile.units?.[unit==='in'?'inchCode':'mmCode'];
   modes.textContent=['v'+profile.version,profile.xyz?'XYZ':'',post.indexed?'3+1':'',post.inverseTime?'G93':'',
    unsupported?'':mode??unit].filter(Boolean).join(' · ');
   if(profile.cps){
    const notice=cpsMachineNotice(profile,getLanguage(),unit);
    if(notice)find('custom-post-notice').textContent=notice;
   }
  }else if(post.id!=='estlcam'){
   const next=modes.textContent.replace(/\bG2[01]\b/,unit==='in'&&available?'G20':'G21');
   if(modes.textContent!==next)modes.textContent=next;
  }
  const note=find('post-processor-note');
  if(!post.custom){
   // This panel describes the *file*. It may differ from the workspace.
   note.dataset.i18nSkip='';
   let text=translateText(postProcessorNotes[post.id]??'').replace(/\bG54\b/g,offset);
   if(estlcam)text=text.replace(/(?:mm|мм)\b/giu,'in').replaceAll('мм','in');
   else if(unit==='in'&&available&&post.id!=='ddcs31')text=text.replace(/(?:mm|мм)\s*\/\s*(?:min|мин|dk|dak)/gi,'in/min')
    .replace(/0[,.]01\s*(?:mm|мм)/gi,'0.00039370 in')
    .replace(/\bin in\/min/g,'(in/min)');
   if(note.textContent!==text)note.textContent=text;
  }
 }
 function renderLabels(){
  const w=words(),unit=getProjectUnit();
  find('project-unit-label').textContent=w[0];project.title=w[10];
  find('default-unit-label').textContent=w[1];find('ask-stl-unit-label').textContent=w[7];
  find('output-unit-label').textContent=w[4];
  find('tree-units').textContent=unit;find('view-units').textContent=unit.toUpperCase();
  choices(defaults,unitOptions());
  choices(output,[['project',w[5]+' ('+unit+')'],...unitOptions()]);
  project.value=unit;output.value=outputChoice;
  renderOutput();
 }
 function preferences(){
  defaults.value=defaultUnit();ask.checked=stored(STL_PROMPT_KEY)==='true';
 }
 function save(key,value){
  try{appStorage().setItem(key,value);}catch{preferences();onError(words()[11]);}
 }
 function restore(value){
  const settings=projectUnitSettings(value),changed=settings.display!==getProjectUnit();
  confirmInches.checked=false;
  setProjectUnit(settings.display);outputChoice=settings.output;
  renderLabels();
  if(changed){refreshUnitFields();refreshUnitDisplay();}
 }
 defaults.onchange=()=>save(DEFAULT_UNIT_KEY,defaults.value);
 ask.onchange=()=>save(STL_PROMPT_KEY,String(ask.checked));
 project.onchange=()=>{restore({display:project.value,output:outputChoice});onChange();};
 output.onchange=()=>{confirmInches.checked=false;outputChoice=output.value;renderOutput();onChange();};
 setProjectUnit(defaultUnit());
 installUnitFields();installUnitDisplay();renderLabels();preferences();
 subscribeLanguage(renderLabels);
 return {snapshot,restore,preferences,renderOutput,newSettings:()=>({display:defaultUnit(),output:'project'}),
  exportOptions,
  check:()=>{const {post,rotary}=context();assertNcUnits(post,exportOptions(),rotary);},
  chooseSTL:(size,newTab)=>chooseSTLUnit(size,newTab?defaultUnit():getProjectUnit(),ask.checked)};
}

// STL does not declare units. Keep the existing metric workflow unless asked;
// never infer a scale from the display unit or from a file's bounding box.
async function chooseSTLUnit(size,display,ask){
 if(display==='mm'&&!ask)return 'mm';
 const dialog=document.createElement('dialog'),w=words();
 dialog.className='obj-import-dialog';dialog.dataset.i18nSkip='';
 dialog.setAttribute('aria-labelledby','stl-unit-title');
 dialog.innerHTML='<form method="dialog"><h2 id="stl-unit-title"></h2><select id="stl-source-unit" aria-labelledby="stl-unit-title"></select><p role="status"></p><div class="library-actions"><button type="button"></button><button value="import" class="primary"></button></div></form>';
 const select=dialog.querySelector('select'),[cancel,accept]=dialog.querySelectorAll('button');
 dialog.querySelector('h2').textContent=w[8];choices(select,unitOptions());
 cancel.textContent=translateText('Cancelar');accept.textContent=translateText('Importar modelo');
 cancel.onclick=()=>dialog.close();
 function preview(){
  const mm=size.map(v=>v*(select.value==='in'?MM_PER_INCH:1));
  accept.disabled=mm.some(v=>v>MODEL_MAX_DIMENSION_MM||v<MODEL_MIN_DIMENSION_MM);
  const dimensions=div=>mm.map(v=>Number((v/div).toFixed(6))).join(' × ');
  dialog.querySelector('p').textContent=w[9]+' · '+dimensions(1)+' mm · '+dimensions(MM_PER_INCH)+' in'+(accept.disabled?' · '+translateText('Dimensões fora dos limites do CAM.'):'');
 }
 select.onchange=preview;preview();
 dialog.addEventListener('keydown',event=>event.stopPropagation());
 return new Promise(resolve=>{
  dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==='import'?select.value:null);};
  document.body.append(dialog);dialog.showModal();select.focus();
 });
}
