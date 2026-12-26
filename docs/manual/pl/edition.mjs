import {workflowChapters} from './workflow.mjs';
import {operationChapters} from './operations.mjs';
import {toolChapters} from './tools.mjs';
import {shell,diagrams} from './labels.mjs';
import {fieldGuide} from '../shared/field-guides.mjs';
import {CAM_HELP,CAM_COMMAND_HELP,CAM_TAB_HELP} from '../../../src/ui/help-content.js';
import {translateText} from '../../../src/i18n/i18n.js';

// Contextual command cards use the same Polish names and descriptions as the
// app and alphabetical reference. They remain usable without the app or a network.
const cards={
 interface:[
  ['Ustawianie widoku','iso topview sideview fit viewport-dimensions showpath showlimits'],
  ['Grupy poleceń','documentation setup library preset-library strategy calculate simulation output']
 ],
 projetos:[
  ['Praca na karcie projektu','project project-new project-name project-open project-save project-save-as project-recover project-cancel'],
  ['Przed zapisaniem konfiguracji','tree-models-heading tree-model machine-project project-area-confirm clear-program program-recalculate']
 ],
 modelo:[
  ['Kontrola pliku i źródła','import model-configure stl-refresh model-refresh meshTolerance'],
  ['Ustawianie osi narzędzia','orientation rotate-x rotate-y rotate-z apply-rotation reset-rotation']
 ],
 'bloco-origem':[
  ['Sprawdzanie wymiarów','stock marginX marginY top bottomMargin'],
  ['Uzgadnianie z zerem na maszynie','origin originRef originPoint originX originY originZ originZValue originAxis flip-origin-axes pick-zero-from-panel']
 ],
 fixadores:[
  ['Wartości do zmierzenia w pobliżu mocowań','safe reach flute shankDiameter holderDiameter holderLength'],
  ['Obserwowanie dojazdu i odjazdu w symulacji','sim-view sim-speed sim-timeline-handle sim-show-tool sim-show-paths sim-inspect']
 ],
 operacoes:[['Dodawanie lub zmiana operacji','operation-name operation-selection operation-edit save-operation discard-edit generate cancel-calc']],
 geometria:[['Polecenia używane przy wyborze geometrii','area areaMode pick-silhouette silhouetteSide pick-curved-boundary faceAngle pick-cavity cavity-height-mode cavity-height area-clear']],
 alturas:[['Ocena zakresu skrawania','heights limitTopRef limitTopOffset limitBottomRef limitBottomOffset view-limits allowance depth']],
 ferramentas:[
  ['Zarządzanie narzędziami','library-list library-search library-new library-from-operation library-name library-toolNumber library-notes library-save library-use library-delete library-export library-import'],
  ['Kontrola parametrów skrawania','diameter taperAngle flutes feed feedPerTooth cuttingSpeed rpm plunge']
 ],
 presets:[
  ['Wybór w operacji','material-preset-select material-preset-apply preset-library-use'],
  ['Materiał i dane skrawania','preset-library-list preset-library-new preset-library-name preset-library-tool preset-library-operation preset-library-stepPercent preset-library-depthPercent preset-library-feed preset-library-feedPerTooth preset-library-rpm preset-library-cuttingSpeed preset-library-plunge preset-library-notes'],
  ['Zapis i kopia zapasowa','preset-library-save preset-library-reload preset-library-restore preset-library-export preset-library-import']
 ],
 maquinas:[['Profil i limity ruchu','machine machine-list machine-name machine-maxFeed machine-rapidFeed machine-acceleration machine-junctionDeviation machine-toolChangeSeconds machine-save machine-apply']],
 faceamento:[['Parametry planowania','face facePattern faceZ faceMarginX faceMarginY faceExtension faceMultiPass faceExtraPasses']],
 'desbaste-camadas':[['Sprawdzanie starszej operacji','rough direction step depth resolution allowance']],
 gcode:[
  ['Końcowa kontrola pliku NC','post-processor tool-number simulate-program export-program code'],
  ['Interpretacja ustawień ruchu','adaptiveMotion smoothPath smoothingTolerance safe']
 ],
 'solidcraft-desktop':[['Polecenia aplikacji dla połączonego modelu','import tree-model model-configure model-refresh orientation meshTolerance program-recalculate']],
 'mcp-desktop':[
  ['Ręczne sprawdzanie zmian wprowadzonych przez klienta','project machine-project operation-selection operation-edit generate simulate-program export-program']
 ],
 'solucao-problemas':[
  ['Oczekujące obliczenia i problemy z wyborem','cancel-calc program-recalculate operation-library-select operation-library-use model-refresh project-recover'],
  ['Gdy symulacja wygląda inaczej, niż oczekujesz','sim-quality sim-material sim-lighting sim-light-angle sim-contrast sim-progress sim-reset sim-end']
 ],
 instalacao:[['Pierwsze uruchomienie i przenoszenie danych','project-new project-open project-recover library-import preset-library-import documentation']],
 glossario:[['Często mylone wielkości','feedPerTooth cuttingSpeed reach diameter allowance resolution']]
};
const fields={...CAM_COMMAND_HELP,...CAM_TAB_HELP,...CAM_HELP};
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const commandCards=id=>(cards[id]??[]).map(([title,keys])=>{
 const rows=keys.split(' ').map(key=>{
  const field=fields[key];
  if(!field)throw Error('Missing Polish manual command '+key);
  const label=translateText(field.title,'pl');
  const text=fieldGuide(key,'pl')?.text??translateText(field.text,'pl');
  return '<tr><th scope="row"><a href="#campo-'+key+'">'+escape(label)+'</a></th><td>'+escape(text)+'</td></tr>';
 }).join('');
 return '<details><summary><strong>'+title+'</strong></summary><table><thead><tr><th>Polecenie lub pole</th><th>Funkcja w aplikacji</th></tr></thead><tbody>'+rows+'</tbody></table></details>';
}).join('');
const chapters=[...workflowChapters,...operationChapters,...toolChapters].map(chapter=>({...chapter,html:chapter.html+commandCards(chapter.id)}));
export default {chapters,shell,diagrams};
