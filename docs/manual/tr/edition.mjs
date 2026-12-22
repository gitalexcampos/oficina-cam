import {workflowChapters} from './workflow.mjs';
import {operationChapters} from './operations.mjs';
import {toolChapters} from './tools.mjs';
import {shell,diagrams} from './labels.mjs';
import {fieldGuide} from '../shared/field-guides.mjs';
import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from '../../../src/ui/help-content.js';
import {translateText} from '../../../src/i18n/i18n.js';

// Contextual command cards use the same Turkish names and descriptions as the
// app and alphabetical reference. They remain usable without the app or a network.
const cards={
 interface:[
  ['Görünümü ayarlama','iso topview sideview fit viewport-dimensions showpath showlimits'],
  ['Komut grupları','documentation setup library preset-library strategy calculate simulation output']
 ],
 projetos:[
  ['Proje sekmesinde çalışırken','project project-new project-name project-open project-save project-save-as project-recover project-cancel'],
  ['Kurulumu kaydetmeden önce','tree-models-heading tree-model machine-project project-area-confirm clear-program program-recalculate']
 ],
 modelo:[
  ['Dosya ve kaynak denetimi','import model-configure stl-refresh model-refresh meshTolerance'],
  ['Takım eksenini ayarlama','orientation rotate-x rotate-y rotate-z apply-rotation reset-rotation']
 ],
 'bloco-origem':[
  ['Ölçüleri doğrulama','stock marginX marginY top bottomMargin'],
  ['Tezgâhtaki sıfırla eşleştirme','origin originRef originPoint originX originY originZ originZValue originAxis flip-origin-axes pick-zero-from-panel']
 ],
 fixadores:[
  ['Bağlama elemanlarının yakınında ölçülecek değerler','safe reach flute shankDiameter holderDiameter holderLength'],
  ['Simülasyonda yaklaşma ve uzaklaşmayı izleme','sim-view sim-speed sim-timeline-handle sim-show-tool sim-show-paths sim-inspect']
 ],
 operacoes:[['Bir işlemi ekleme veya değiştirme','operation-name operation-selection operation-edit save-operation discard-edit generate cancel-calc']],
 geometria:[['Geometri seçiminde kullanılan komutlar','area areaMode pick-silhouette silhouetteSide pick-curved-boundary faceAngle pick-cavity cavity-height-mode cavity-height area-clear']],
 alturas:[['Kesme aralığını değerlendirme','heights limitTopRef limitTopOffset limitBottomRef limitBottomOffset view-limits allowance depth']],
 ferramentas:[
  ['Takım yönetimi','library-list library-search library-new library-from-operation library-name library-toolNumber library-notes library-save library-use library-delete library-export library-import'],
  ['Kesme değerlerini denetleme','diameter taperAngle flutes feed feedPerTooth cuttingSpeed rpm plunge']
 ],
 presets:[
  ['İşlem içinde seçim','material-preset-select material-preset-apply preset-library-use'],
  ['Malzeme ve kesme verileri','preset-library-list preset-library-new preset-library-name preset-library-tool preset-library-operation preset-library-stepPercent preset-library-depthPercent preset-library-feed preset-library-feedPerTooth preset-library-rpm preset-library-cuttingSpeed preset-library-plunge preset-library-notes'],
  ['Kayıt ve yedek','preset-library-save preset-library-reload preset-library-restore preset-library-export preset-library-import']
 ],
 maquinas:[['Profil ve hareket sınırları','machine machine-list machine-name machine-maxFeed machine-rapidFeed machine-acceleration machine-junctionDeviation machine-toolChangeSeconds machine-save machine-apply']],
 faceamento:[['Yüzey frezeleme değerleri','face facePattern faceZ faceMarginX faceMarginY faceExtension faceMultiPass faceExtraPasses']],
 'desbaste-camadas':[['Eski bir işlemi denetleme','rough direction step depth resolution allowance']],
 gcode:[
  ['NC dosyası için son denetim','post-processor tool-number simulate-program export-program code'],
  ['Hareket ayarlarını yorumlama','adaptiveMotion smoothPath smoothingTolerance safe']
 ],
 'solidcraft-desktop':[['Bağlantılı model için uygulama komutları','import tree-model model-configure model-refresh orientation meshTolerance program-recalculate']],
 'mcp-desktop':[
  ['İstemcideki değişiklikleri elle doğrulama','project machine-project operation-selection operation-edit generate simulate-program export-program']
 ],
 'solucao-problemas':[
  ['Bekleyen hesaplama ve seçim sorunları','cancel-calc program-recalculate operation-library-select operation-library-use model-refresh project-recover'],
  ['Simülasyon beklediğiniz gibi görünmüyorsa','sim-quality sim-material sim-lighting sim-light-angle sim-contrast sim-progress sim-reset sim-end']
 ],
 instalacao:[['İlk açılış ve veri taşıma','project-new project-open project-recover library-import preset-library-import documentation']],
 glossario:[['Sık karıştırılan ölçüler','feedPerTooth cuttingSpeed reach diameter allowance resolution']]
};
const fields={...CAM_COMMAND_HELP,...CAM_TAB_HELP,...CAM_HELP};
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const commandCards=id=>(cards[id]??[]).map(([title,keys])=>{
 const rows=keys.split(' ').map(key=>{
  const field=fields[key];
  if(!field)throw Error('Missing Turkish manual command '+key);
  const label=translateText(field.title,'tr');
  const text=fieldGuide(key,'tr')?.text??translateText(field.text,'tr');
  return '<tr><th scope="row"><a href="#campo-'+key+'">'+escape(label)+'</a></th><td>'+escape(text)+'</td></tr>';
 }).join('');
 return '<details><summary><strong>'+title+'</strong></summary><table><thead><tr><th>Komut veya alan</th><th>Uygulamadaki işlevi</th></tr></thead><tbody>'+rows+'</tbody></table></details>';
}).join('');
const chapters=[...workflowChapters,...operationChapters,...toolChapters].map(chapter=>({...chapter,html:chapter.html+commandCards(chapter.id)}));
export default {chapters,shell,diagrams};
