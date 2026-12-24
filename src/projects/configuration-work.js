import {createProgram} from '../postprocessors/program.js';
import {analyzeFixtureCollisions,assertFixtureClearance} from '../safety/fixtures.js';
import {fixtureResultMatches} from '../safety/fixture-manager.js';
import {machineHolderResultMatches} from '../machines/machine-tool.js';
import {machineHolderKey,machineProfileKey} from '../machines/machine-profile.js';
import {simulationMotionSegments} from '../simulation/simulation.js';
import {previousSetupOperations} from './configuration-stock.js';
import {isProjectWorkOffset,setupWorkOffsets} from './project.js';

const messages={
 incompatibleOffset:['O pós selecionado não aceita esta origem. Troque a origem ou o pós antes de exportar.',
 'This post does not support the work offset. Change the offset or post before exporting.',
 'Este posprocesador no admite este origen. Cambie el origen o el posprocesador antes de exportar.',
 'Dieser Postprozessor unterstützt diesen Nullpunkt nicht. Vor dem Export Nullpunkt oder Postprozessor wechseln.',
 'Il post-processore non supporta questa origine. Cambia origine o post-processore prima di esportare.',
 'Ce post-processeur ne prend pas en charge cette origine. Changez d’origine ou de post-processeur avant l’exportation.',
 'Постпроцессор не поддерживает эту рабочую систему координат. Перед экспортом смените её или постпроцессор.',
 "Bu son işlemci iş parçası sıfırını desteklemiyor. Dışa aktarmadan önce sıfırı veya son işlemciyi değiştirin.","Wybrany postprocesor nie obsługuje tej bazy. Zmień bazę lub postprocesor przed eksportem."],
 stockOrder:['Mantenha a configuração de origem do estoque antes das dependentes. Inclua a origem na importação ou desligue o vínculo antes de mover ou excluir.',
 'Keep the stock source before its dependents. Include the source when importing or disconnect it before moving or deleting.',
 'Mantenga el origen del material antes de sus dependientes. Inclúyalo en la importación o desvincúlelo antes de moverlo o eliminarlo.',
 'Die Rohteilquelle muss vor den abhängigen Aufspannungen stehen. Quelle mit importieren oder vor dem Verschieben oder Löschen trennen.',
 'Mantenere la sorgente del grezzo prima delle configurazioni dipendenti. Importarla insieme o scollegarla prima di spostarla o eliminarla.',
 'Gardez la source du brut avant les configurations dépendantes. Importez-la avec elles ou dissociez-la avant de la déplacer ou de la supprimer.',
 'Источник заготовки должен предшествовать зависимым установам. Включите его в импорт или разорвите связь перед перемещением или удалением.',
 "Ham parça kaynağını ona bağlı kurulumlardan önce tutun. İçe aktarırken kaynağı da ekleyin. Taşımadan veya silmeden önce bağlantısını kaldırın.","Zachowaj konfigurację źródłową materiału przed konfiguracjami zależnymi. Uwzględnij źródło przy imporcie albo rozłącz powiązanie przed przeniesieniem lub usunięciem."],
 stockIncompatible:['Confira se peça, orientação, bloco, fixadores e porta-ferramenta coincidem. Não vire nem reposicione a peça.',
 'Check part, orientation, stock, fixtures and holder. Do not flip or move the workpiece.',
 'Compruebe pieza, orientación, material, fijaciones y portaherramientas. No gire ni mueva la pieza.',
 'Teil, Ausrichtung, Rohteil, Spannmittel und Halter prüfen. Werkstück nicht wenden oder verschieben.',
 'Verificare pezzo, orientamento, grezzo, staffaggi e portautensile. Non capovolgere o spostare il pezzo.',
 'Vérifiez la pièce, son orientation, le brut, les bridages et le porte-outil. Ne retournez pas et ne déplacez pas la pièce.',
 'Проверьте деталь, ориентацию, заготовку, крепления и держатель. Не перемещайте и не переворачивайте деталь.',
 "Parçayı, yönü, ham parçayı, bağlama elemanlarını ve takım tutucuyu kontrol edin. İş parçasını çevirmeyin veya taşımayın.","Sprawdź, czy część, orientacja, półfabrykat, mocowania i oprawka są zgodne. Nie odwracaj ani nie przestawiaj części."],
 stockRecalculate:['Conclua a edição e recalcule as operações desta configuração primeiro.','Finish editing and recalculate this setup’s operations first.','Termine de editar y recalcule primero las operaciones de esta configuración.','Zuerst Bearbeitung abschließen und Vorgänge dieser Aufspannung neu berechnen.','Terminare le modifiche e ricalcolare prima le operazioni di questa configurazione.','Terminez les modifications et recalculez d’abord les opérations de cette configuration.','Завершите редактирование и сначала пересчитайте операции этого установа.',"Önce düzenlemeyi bitirin ve bu kurulumun operasyonlarını yeniden hesaplayın.","Najpierw zakończ edycję i przelicz ponownie operacje tej konfiguracji."],
 stockUnsupported:['Não é possível transferir o estoque desta operação. Use um bloco novo.','This operation’s stock cannot be transferred. Use fresh stock.','No se puede transferir el material de esta operación. Use material nuevo.','Rohteilübernahme für diesen Vorgang nicht möglich. Neues Rohteil verwenden.','Impossibile trasferire il grezzo per questa operazione. Usare un grezzo nuovo.','Transfert du brut impossible pour cette opération. Utilisez un nouveau brut.','Перенос заготовки для этой операции невозможен. Используйте новую заготовку.',"Bu operasyondan kalan malzeme aktarılamaz. Yeni ham parça kullanın.","Nie można przenieść materiału z tej operacji. Użyj nowego półfabrykatu."],
 stockResolution:['Resolução insuficiente para confirmar o estoque anterior.','Insufficient resolution to verify the previous stock.','Resolución insuficiente para confirmar el material anterior.','Auflösung zur Prüfung des vorherigen Rohteils zu gering.','Risoluzione insufficiente per verificare il grezzo precedente.','Résolution insuffisante pour vérifier le brut précédent.','Недостаточно разрешения для проверки предыдущей заготовки.',"Önceki operasyondan kalan malzemeyi doğrulamak için çözünürlük yetersiz.","Rozdzielczość niewystarczająca do potwierdzenia poprzedniego materiału."],
 stockMissing:['Inclua todas as operações das configurações de origem do estoque, em ordem.','Include every operation of the stock source setups in order.','Incluya todas las operaciones de las configuraciones de origen del material en orden.','Alle Vorgänge der Rohteilquellen der Reihe nach einbeziehen.','Includere in ordine tutte le operazioni delle configurazioni di origine del grezzo.','Incluez dans l’ordre toutes les opérations des configurations sources du brut.','Включите по порядку все операции установов, задающих заготовку.',"Ham parçayı sağlayan kurulumların tüm operasyonlarını sırayla ekleyin.","Uwzględnij po kolei wszystkie operacje konfiguracji źródłowych materiału."],
 sameMachine:['Selecione configurações XYZ com a mesma máquina e o mesmo pós-processador.','Select XYZ setups using the same machine and post-processor.','Seleccione configuraciones XYZ con la misma máquina y el mismo posprocesador.','XYZ-Aufspannungen mit gleicher Maschine und gleichem Postprozessor wählen.','Selezionare configurazioni XYZ con la stessa macchina e lo stesso post-processore.','Sélectionnez des configurations XYZ avec la même machine et le même post-processeur.','Выберите установки XYZ с одинаковым станком и постпроцессором.',"Aynı tezgâhı ve son işlemciyi kullanan XYZ kurulumlarını seçin.","Wybierz konfiguracje XYZ z tą samą maszyną i tym samym postprocesorem."],
 incomplete:['Verificação de fixadores incompleta. Confira a montagem da ferramenta.','Fixture check incomplete. Check the tool assembly.','Verificación de fijaciones incompleta. Revise el montaje de la herramienta.','Spannmittelprüfung unvollständig. Werkzeugaufbau prüfen.','Verifica staffaggi incompleta. Controllare il montaggio utensile.','Vérification des bridages incomplète. Vérifiez le montage de l’outil.','Проверка креплений не завершена. Проверьте инструментальную сборку.',"Bağlama elemanlarının kontrolü tamamlanmadı. Takım grubunu kontrol edin.","Kontrola mocowań niepełna. Sprawdź zespół narzędzia."]
};

export function configurationWorkMessage(error,language,translate=x=>x){
 const row=Object.hasOwn(messages,error.code)?messages[error.code]:null;
 const text=row?row[['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(language)]??row[1]:translate(error.message);
 return [error.setupName,error.operationName,text].filter(Boolean).join(' · ');
}
function fail(code,row,entry){
 throw Object.assign(Error(code),{code,setupName:row?.name,operationName:entry?.name});
}
export function checkSetupOrder(items){
 const prior=new Set();
 for(const row of items){
  if(row.stockFrom&&!prior.has(row.stockFrom))fail('stockOrder',row);
  prior.add(row.id);
 }
}
export function updatedSetupBook(book,{workOffset,stockFrom},defaultName,postProcessor){
 const active=book.items.find(row=>row.id===book.activeId);
 if(!active||!isProjectWorkOffset(workOffset))fail('sameMachine');
 if(!setupWorkOffsets(postProcessor).includes(workOffset)&&active.workOffset!==workOffset)fail('incompatibleOffset',active);
 const next={...book,items:book.items.map(row=>{
  if(row.id!==book.activeId)return row;
  const item={...row,name:row.name??defaultName};
  if(workOffset!=='G54')item.workOffset=workOffset;else delete item.workOffset;
  if(stockFrom)item.stockFrom=stockFrom;else delete item.stockFrom;
  return item;
 })};
 checkSetupOrder(next.items);
 return next;
}

// Cache identity is in-memory only. Undoing a rename, changing visibility or
// choosing a different WCS number does not change a cutter sweep. Rebuilding,
// deleting or reordering operations does, even when their local IDs are reused.
const revisions=new WeakMap();
let nextRevision=1;
function stockRevision(result){
 if(!revisions.has(result))revisions.set(result,nextRevision++);
 return revisions.get(result);
}
function sourceRows(book,row){
 const sources=[];
 let before=book.items.indexOf(row);
 while(row.stockFrom){
  const index=book.items.findIndex(item=>item.id===row.stockFrom);
  if(index<0||index>=before)fail('stockOrder',row);
  before=index;
  row=book.items[index];
  sources.unshift(row);
 }
 return sources;
}
function sourceStamp(book,sources,activeEntries){
 return JSON.stringify(sources.map(row=>{
  const entries=row.id===book.activeId?activeEntries:row.session?.entries;
  return [row.id,entries?.map(e=>[e.id,e.result&&!e.needsAreaReview?stockRevision(e.result):null])];
 }));
}
export function invalidateStockSessions(book,activeEntries){
 for(const row of book.items){
  if(!row.session||!row.stockFrom)continue;
  const stamp=sourceStamp(book,sourceRows(book,row),activeEntries);
  const stale=result=>result&&result.setupStockStamp!==stamp;
  if(stale(row.session.result)||row.session.entries.some(e=>stale(e.result))){
   // Keep editable inputs, including pending edits, but never restore a
   // preview, simulation or output derived from the old stock.
   delete row.session;
  }
 }
}
function setupData(book,row,live){
 const active=book.activeId===row.id;
 const document=active?live.document:row.state,entries=active?live.entries:row.session?.entries;
 if(!document||document.draft?.rotationPending||(!active&&document.draft?.editingDirty))fail('stockRecalculate',row);
 if(document.rotary||document.workbench==='continuous')fail('sameMachine',row);
 return {...row,document,entries};
}
function verifyFixtures(program,setup){
 const fixtures=setup.document.fixtures??[];
 if(!fixtures.length)return;
 const report=analyzeFixtureCollisions(program,fixtures,{segments:simulationMotionSegments(program)});
 assertFixtureClearance(report);
 if(!report.complete)fail('incomplete',setup);
}
export function setupHistory(book,live,row=book.items.find(item=>item.id===book.activeId)){
 if(!row.stockFrom)return null;
 const sources=sourceRows(book,row),jobs=sources.map(source=>setupData(book,source,live));
 const target=setupData(book,row,live);
 // Inactive setups opened from disk may still be lazy summaries without a
 // mesh. Ask for their toolpaths before trying to compare physical stock.
 for(const source of jobs)if(!source.entries?.length||source.document.draft?.editingDirty)fail('stockRecalculate',source);
 const previous=previousSetupOperations(jobs,target);
 for(const source of jobs){
  const prior=sourceRows(book,book.items.find(item=>item.id===source.id));
  const expected=prior.length?sourceStamp(book,prior,live.entries):undefined;
  if(source.entries.some(e=>e.result.setupStockStamp!==expected))fail('stockRecalculate',source);
  verifyFixtures(createProgram(source.entries),source);
 }
 return {previous,stamp:sourceStamp(book,sources,live.entries)};
}
export function markSetupResult(result,history){
 if(result&&history){
  result.setupStockStamp=history.stamp;
  result.setupStockIds=history.previous.map(e=>e.id);
 }
 return result;
}

function machineIdentity(machine){
 return JSON.stringify([machine.id??null,machine.name,machineProfileKey(machine),machineHolderKey(machine)]);
}
export function setupOutputJobs(book,live,ids,postProcessor,machine){
 const selection=new Set(ids);
 if(selection.size<2||selection.size!==ids.length)fail('sameMachine');
 const jobs=[],included=new Set(),identity=machineIdentity(machine);
 for(const item of book.items){
  if(!selection.has(item.id))continue;
  const row=setupData(book,item,live),{document,entries}=row;
  if(document.postProcessor!==postProcessor||machineIdentity(document.machine)!==identity)fail('sameMachine',row);
  if(!setupWorkOffsets(postProcessor).includes(row.workOffset??'G54'))fail('incompatibleOffset',row);
  const chosen=entries?.filter(entry=>entry.selected!==false);
  if(!chosen?.length||document.draft?.editingDirty)fail('stockRecalculate',row);
  if(row.stockFrom&&!included.has(row.stockFrom))fail('stockMissing',row);
  const history=setupHistory(book,live,item);
  for(const entry of chosen){
   const result=entry.result;
   if(entry.needsAreaReview||!result?.paths?.length||result.setupStockStamp!==history?.stamp||
      !machineHolderResultMatches(result,document.machine)||!fixtureResultMatches(result,document.fixtures??[]))fail('stockRecalculate',row,entry);
   if(result.p?.cylinderTrace||result.p?.rotaryFinish||result.p?.rotaryAngle!==undefined)fail('sameMachine',row);
  }
  // A combined file cannot presume a hidden local predecessor ran between
  // setups. Reject incomplete REST selections, including a leading REST.
  const done=new Set(history?.previous.map(e=>e.id));
  for(const entry of chosen){
   const result=entry.result;
   const ids=result.restMachining?.sourceOperationIds??result.contours?.wallClearance?.sourceOperationIds;
   if(result.restStock&&ids?.some(id=>!done.has(id)))fail('stockMissing',row,entry);
   done.add(entry.id);
  }
  const program=createProgram(chosen);
  verifyFixtures(program,row);
  jobs.push({name:row.name,workOffset:row.workOffset??'G54',program});
  if(chosen.length===entries.length)included.add(item.id);
 }
 if(jobs.length!==selection.size)fail('sameMachine');
 return jobs;
}
