import {assertOriginReady,assertOriginOutput} from '../geometry/origin-geometry.js';
import {createProgram,toolSignature,usesPreviousStock,usesPreviousPlanarHeight} from '../postprocessors/program.js';
import {analyzeFixtureCollisions,assertFixtureClearance} from '../safety/fixtures.js';
import {fixtureResultMatches} from '../safety/fixture-manager.js';
import {machineHolderResultMatches} from '../machines/machine-tool.js';
import {machineHolderKey,machineProfileKey} from '../machines/machine-profile.js';
import {simulationMotionSegments} from '../simulation/simulation.js';
import {previousSetupOperations} from './configuration-stock.js';
import {externalDependency} from './plugin-recipe.js';
import {isProjectWorkOffset,setupWorkOffsets} from './project.js';

const messages={
 TRAVEL_EXCEEDED:['O percurso excede o curso cadastrado da máquina.','The toolpath exceeds the configured machine travel.','La trayectoria supera el recorrido configurado de la máquina.','Die Werkzeugbahn überschreitet den eingestellten Verfahrweg der Maschine.','Il percorso supera la corsa configurata della macchina.','Le parcours dépasse la course configurée de la machine.','Траектория превышает заданный ход станка.','Takım yolu, tanımlanan tezgâh hareket sınırlarını aşıyor.','Ścieżka przekracza ustawiony zakres ruchu maszyny.','刀具路徑超出設定的機台行程。'],
 incompatibleOffset:['O pós selecionado não aceita esta origem. Troque a origem ou o pós antes de exportar.',
 'This post does not support the work offset. Change the offset or post before exporting.',
 'Este posprocesador no admite este origen. Cambie el origen o el posprocesador antes de exportar.',
 'Dieser Postprozessor unterstützt diesen Nullpunkt nicht. Vor dem Export Nullpunkt oder Postprozessor wechseln.',
 'Il post-processore non supporta questa origine. Cambia origine o post-processore prima di esportare.',
 'Ce post-processeur ne prend pas en charge cette origine. Changez d’origine ou de post-processeur avant l’exportation.',
 'Постпроцессор не поддерживает эту рабочую систему координат. Перед экспортом смените её или постпроцессор.',
 "Bu post işlemci iş parçası sıfırını desteklemiyor. Dışa aktarmadan önce sıfırı veya post işlemciyi değiştirin.","Wybrany postprocesor nie obsługuje tej bazy. Zmień bazę lub postprocesor przed eksportem.",'此後處理器不支援此工件座標系。匯出前請變更工件座標系或後處理器。'],
 stockOrder:['Mantenha a configuração de origem do estoque antes das dependentes. Inclua a origem na importação ou desligue o vínculo antes de mover ou excluir.',
 'Keep the stock source before its dependents. Include the source when importing or disconnect it before moving or deleting.',
 'Mantenga el origen del material antes de sus dependientes. Inclúyalo en la importación o desvincúlelo antes de moverlo o eliminarlo.',
 'Die Rohteilquelle muss vor den abhängigen Aufspannungen stehen. Quelle mit importieren oder vor dem Verschieben oder Löschen trennen.',
 'Mantenere la sorgente del grezzo prima delle configurazioni dipendenti. Importarla insieme o scollegarla prima di spostarla o eliminarla.',
 'Gardez la source du brut avant les configurations dépendantes. Importez-la avec elles ou dissociez-la avant de la déplacer ou de la supprimer.',
 'Источник заготовки должен предшествовать зависимым установам. Включите его в импорт или разорвите связь перед перемещением или удалением.',
 "Kütük kaynağını ona bağlı kurulumlardan önce tutun. İçe aktarırken kaynağı da ekleyin. Taşımadan veya silmeden önce bağlantısını kaldırın.","Zachowaj konfigurację źródłową materiału przed konfiguracjami zależnymi. Uwzględnij źródło przy imporcie albo rozłącz powiązanie przed przeniesieniem lub usunięciem.",'素材來源的加工設定必須排在依賴它的加工設定之前。匯入時請一併納入來源，或在移動或刪除前先中斷連結。'],
 stockIncompatible:['Confira se peça, orientação, bloco, fixadores e porta-ferramenta coincidem. Não vire nem reposicione a peça.',
 'Check part, orientation, stock, fixtures and holder. Do not flip or move the workpiece.',
 'Compruebe pieza, orientación, material, fijaciones y portaherramientas. No gire ni mueva la pieza.',
 'Teil, Ausrichtung, Rohteil, Spannmittel und Halter prüfen. Werkstück nicht wenden oder verschieben.',
 'Verificare pezzo, orientamento, grezzo, staffaggi e portautensile. Non capovolgere o spostare il pezzo.',
 'Vérifiez la pièce, son orientation, le brut, les bridages et le porte-outil. Ne retournez pas et ne déplacez pas la pièce.',
 'Проверьте деталь, ориентацию, заготовку, крепления и держатель. Не перемещайте и не переворачивайте деталь.',
 "Parçayı, yönü, kütüğü, bağlama elemanlarını ve takım tutucuyu kontrol edin. İş parçasını çevirmeyin veya taşımayın.","Sprawdź, czy część, orientacja, półfabrykat, mocowania i oprawka są zgodne. Nie odwracaj ani nie przestawiaj części.",'請檢查工件、擺放方向、素材、夾治具與刀把是否一致。請勿翻轉或移動工件。'],
 stockRecalculate:['Conclua a edição e recalcule as operações desta configuração primeiro.','Finish editing and recalculate this setup’s operations first.','Termine de editar y recalcule primero las operaciones de esta configuración.','Zuerst Bearbeitung abschließen und Vorgänge dieser Aufspannung neu berechnen.','Terminare le modifiche e ricalcolare prima le operazioni di questa configurazione.','Terminez les modifications et recalculez d’abord les opérations de cette configuration.','Завершите редактирование и сначала пересчитайте операции этого установа.',"Önce düzenlemeyi bitirin ve bu kurulumun operasyonlarını yeniden hesaplayın.","Najpierw zakończ edycję i przelicz ponownie operacje tej konfiguracji.",'請先完成編輯，並重新計算此加工設定的作業。'],
 stockUnsupported:['Não é possível transferir o estoque desta operação. Use um bloco novo.','This operation’s stock cannot be transferred. Use fresh stock.','No se puede transferir el material de esta operación. Use material nuevo.','Rohteilübernahme für diesen Vorgang nicht möglich. Neues Rohteil verwenden.','Impossibile trasferire il grezzo per questa operazione. Usare un grezzo nuovo.','Transfert du brut impossible pour cette opération. Utilisez un nouveau brut.','Перенос заготовки для этой операции невозможен. Используйте новую заготовку.',"Bu operasyondan kalan malzeme aktarılamaz. Yeni kütük kullanın.","Nie można przenieść materiału z tej operacji. Użyj nowego półfabrykatu.",'此作業的素材無法轉移。請使用新的素材。'],
 stockResolution:['Resolução insuficiente para confirmar o estoque anterior.','Insufficient resolution to verify the previous stock.','Resolución insuficiente para confirmar el material anterior.','Auflösung zur Prüfung des vorherigen Rohteils zu gering.','Risoluzione insufficiente per verificare il grezzo precedente.','Résolution insuffisante pour vérifier le brut précédent.','Недостаточно разрешения для проверки предыдущей заготовки.',"Önceki operasyondan kalan malzemeyi doğrulamak için çözünürlük yetersiz.","Rozdzielczość niewystarczająca do potwierdzenia poprzedniego materiału.",'解析度不足，無法驗證先前的殘料。'],
 stockMissing:['Inclua todas as operações das configurações de origem do estoque, em ordem.','Include every operation of the stock source setups in order.','Incluya todas las operaciones de las configuraciones de origen del material en orden.','Alle Vorgänge der Rohteilquellen der Reihe nach einbeziehen.','Includere in ordine tutte le operazioni delle configurazioni di origine del grezzo.','Incluez dans l’ordre toutes les opérations des configurations sources du brut.','Включите по порядку все операции установов, задающих заготовку.',"Kütüğü sağlayan kurulumların tüm operasyonlarını sırayla ekleyin.","Uwzględnij po kolei wszystkie operacje konfiguracji źródłowych materiału.",'請依序納入素材來源加工設定中的所有作業。'],
 sameMachine:['Selecione configurações XYZ com a mesma máquina e o mesmo pós-processador.','Select XYZ setups using the same machine and post-processor.','Seleccione configuraciones XYZ con la misma máquina y el mismo posprocesador.','XYZ-Aufspannungen mit gleicher Maschine und gleichem Postprozessor wählen.','Selezionare configurazioni XYZ con la stessa macchina e lo stesso post-processore.','Sélectionnez des configurations XYZ avec la même machine et le même post-processeur.','Выберите установки XYZ с одинаковым станком и постпроцессором.',"Aynı tezgâhı ve post işlemciyi kullanan XYZ kurulumlarını seçin.","Wybierz konfiguracje XYZ z tą samą maszyną i tym samym postprocesorem.",'請選取使用相同機台與後處理器的 XYZ 加工設定。'],
 incomplete:['Verificação de fixadores incompleta. Confira a montagem da ferramenta.','Fixture check incomplete. Check the tool assembly.','Verificación de fijaciones incompleta. Revise el montaje de la herramienta.','Spannmittelprüfung unvollständig. Werkzeugaufbau prüfen.','Verifica staffaggi incompleta. Controllare il montaggio utensile.','Vérification des bridages incomplète. Vérifiez le montage de l’outil.','Проверка креплений не завершена. Проверьте инструментальную сборку.',"Bağlama elemanlarının kontrolü tamamlanmadı. Takım grubunu kontrol edin.","Kontrola mocowań niepełna. Sprawdź zespół narzędzia.",'夾治具檢查未完成。請檢查刀具組件。']
};

export function configurationWorkMessage(error,language,translate=x=>x){
 const row=Object.hasOwn(messages,error.code)?messages[error.code]:null;
 const text=row?row[['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(language)]??row[1]:translate(error.message);
 return [error.setupName,error.operationName,text].filter(Boolean).join(' · ');
}
function fail(code,row,entry){
 throw Object.assign(Error(code),{code,setupName:row?.name,operationName:entry?.name});
}
export function checkSetupOrder(items){
 const prior=new Set();
 for(const row of items){
  if(!row.id||prior.has(row.id)||row.stockFrom!=null&&!prior.has(row.stockFrom))fail('stockOrder',row);
  prior.add(row.id);
 }
}
export function updatedSetupBook(book,{workOffset,stockFrom},defaultName,postProcessor){
 const active=book.items.find(row=>row.id===book.activeId);
 if(active?.externalOperation)fail('stockUnsupported',active);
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
 if(!result||typeof result!=='object')return null;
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
// Editable scalar controls can change in place. Nested selections and large
// immutable resources are replaced by the editor, never walked as geometry.
const parameterRevisions=new WeakMap();
function parameterRevision(p){
 if(!p)return null;
 const prior=parameterRevisions.get(p),keys=Object.keys(p);
 if(prior?.keys.length===keys.length&&keys.every((k,i)=>k===prior.keys[i]&&Object.is(p[k],prior.values[i])))return prior.revision;
 const revision=nextRevision++;
 parameterRevisions.set(p,{keys,values:keys.map(k=>p[k]),revision});
 return revision;
}
function operationRevision(entry){
 const {id,result,parameters}=entry;
 return [id,!!entry.needsAreaReview,stockRevision(result),stockRevision(result?.paths),parameterRevision(parameters),parameterRevision(result?.p)];
}
export function operationStockStamp(entries){
 return JSON.stringify(entries.map(operationRevision));
}
function sourceStamp(book,sources,activeEntries,observed=new Map()){
 return JSON.stringify([stockRevision(book.stockScope??book),book.projectId,sources.map(row=>{
  if(observed.has(row))return observed.get(row);
  const entries=row.id===book.activeId?activeEntries:row.session?.entries;
  const snapshot=[row.id,row.stockFrom??null,row.externalOperation,entries?.map(operationRevision)];
  observed.set(row,snapshot);
  return snapshot;
 })]);
}
// An observation fence, never permission to use a result. Reading a lazy
// setup is allowed even when its stock still needs to be calculated.
export function projectStockStamp(book,row,activeEntries,activeDocument){
 checkSetupOrder(book.items);
 const chain=[...sourceRows(book,row),row];
 const physical=chain.map(item=>{
  const doc=item.id===book.activeId?activeDocument:item.state;
  return [stockRevision(doc?.originalModel),stockRevision(doc?.originalModel?.triangles),stockRevision(doc?.source?.step?.data),
   doc?.source?.step?.translationMM,doc?.rotation,doc?.setup,doc?.fixtures,doc?.machine?.holderDiameter,doc?.machine?.holderLength];
 });
 return JSON.stringify([sourceStamp(book,chain,activeEntries),physical]);
}
export function invalidateStockSessions(book,activeEntries){
 checkSetupOrder(book.items);
 // Each prefix shares its ancestors. Observe each one once in this pass,
 // after invalidating its own parents, and never across two editor actions.
 const observed=new Map();
 for(const row of book.items){
  if(!row.session||!row.stockFrom)continue;
  const stamp=sourceStamp(book,sourceRows(book,row),activeEntries,observed);
  const stale=result=>result&&result.setupStockStamp!==stamp;
  if(stale(row.session.result)||row.session.entries.some(e=>stale(e.result))){
   // Keep editable inputs, including pending edits, but never restore a
   // preview, simulation or output derived from the old stock.
   delete row.session;
  }
 }
}
function setupData(book,row,live){
 if(row.externalOperation)fail('stockUnsupported',row);
 const active=book.activeId===row.id;
 const document=active?live.document:row.state,entries=active?live.entries:row.session?.entries;
 if(!document||document.draft?.rotationPending||(!active&&(document.draft?.editingDirty||document.drafts?.some(d=>d.editingDirty))))fail('stockRecalculate',row);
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
 checkSetupOrder(book.items);
 if(!row||!book.items.includes(row))fail('stockOrder',row);
 if(externalDependency(book.items,row.id))fail('stockUnsupported',row);
 if(!row.stockFrom)return null;
 const sources=sourceRows(book,row),jobs=sources.map(source=>setupData(book,source,live));
 const target=setupData(book,row,live);
 // Inactive setups opened from disk may still be lazy summaries without a
 // mesh. Ask for their toolpaths before trying to compare physical stock.
 for(const source of jobs)if(!source.entries?.length||source.document.draft?.editingDirty||source.document.drafts?.some(d=>d.editingDirty))fail('stockRecalculate',source);
 const previous=previousSetupOperations(jobs,target);
 const inherited=[],observed=new Map();
 for(const [index,source] of jobs.entries()){
  const expected=index?sourceStamp(book,sources.slice(0,index),live.entries,observed):undefined;
  checkStockSequence(source.entries,{stamp:expected,previous:inherited},source.entries,source);
  verifyFixtures(createProgram(source.entries),source);
  inherited.push(...previous.slice(inherited.length,inherited.length+source.entries.length));
 }
 return {previous,stamp:sourceStamp(book,sources,live.entries,observed)};
}
function sameIds(ids,expected){
 return Array.isArray(ids)&&ids.length===expected.length&&expected.every((id,i)=>ids[i]===id);
}
export function assistedStockHistory(state){
 if(state.setups)checkSetupOrder(state.setups);
 if(externalDependency(state.setups,state.setupId))fail('stockUnsupported');
 const source=state.setups?.find(row=>row.id===state.setupId)?.stockFrom;
 const history=state.stockHistory?.();
 if(source&&(!history?.stamp||!history.previous?.length))fail('stockMissing');
 return history;
}
function stockConsumer(result){
 const wall=result?.contours?.wallClearance;
 return usesPreviousStock(result?.p)||!!result?.restStock||wall?.source==='previous-operations'&&wall.resolution!=null;
}
// The planner sees the entire physical prefix, including unchecked rows.
// A selected run must independently supply the cuts used by each consumer.
// Never seed this check from the first REST operation's own declarations.
export function checkStockSequence(entries,history,chosen=entries,row){
 const external=history?.previous.map(e=>e.id)??[],expected=external.slice(),executed=external.slice();
 const selected=new Set(chosen),seen=new Set(),before=[];
 let index=0;
 for(const entry of entries){
  if(!Number.isSafeInteger(entry.id)||entry.id<=0||seen.has(entry.id))fail('stockOrder',row,entry);
  seen.add(entry.id);
  if(selected.has(entry)){
   if(chosen[index++]!==entry)fail('stockOrder',row,entry);
   const {result,parameters}=entry,p=result?.p;
   if(entry.needsAreaReview||!result?.paths?.length||result.setupStockStamp!==history?.stamp||
      !sameIds(result.setupStockIds??[],external)||p&&parameters&&
      (p.operation!==parameters.operation||toolSignature(p)!==toolSignature(parameters)||usesPreviousStock(p)!==usesPreviousStock(parameters)||
       ['step','depth','resolution','allowance','feed','plunge','rpm','areaMode','direction'].some(k=>parameters[k]!==undefined&&parameters[k]!==p[k])))
    fail('stockRecalculate',row,entry);
   if(stockConsumer(result)||usesPreviousStock(parameters)){
    const dependency=usesPreviousStock(p)?result.restMachining:result.contours?.wallClearance;
    const grid=result.restStock;
    if(!expected.length||!sameIds(dependency?.sourceOperationIds,expected)||!sameIds(executed,expected)||
       !grid||!Number.isSafeInteger(grid.nx)||!Number.isSafeInteger(grid.ny)||grid.nx<1||grid.ny<1||
       grid.heights?.length!==grid.nx*grid.ny||!(grid.h>0)||!Number.isFinite(grid.h)||
       before.length&&result.localStockStamp!==operationStockStamp(before))fail('stockMissing',row,entry);
   }
   if(usesPreviousPlanarHeight(p)&&before.length&&executed.at(-1)!==before.at(-1).id)fail('stockMissing',row,entry);
   executed.push(entry.id);
  }
  expected.push(entry.id);
  before.push(entry);
 }
 if(index!==chosen.length)fail('stockOrder',row);
}
export function markSetupResult(result,history,entries=[],operationId=null){
 if(result&&history){
  result.setupStockStamp=history.stamp;
  result.setupStockIds=history.previous.map(e=>e.id);
 }
 if(stockConsumer(result)){
  const index=operationId===null?entries.length:entries.findIndex(e=>e.id===operationId);
  if(index<0)fail('stockOrder');
  result.localStockStamp=operationStockStamp(entries.slice(0,index));
 }
 return result;
}

function machineIdentity(machine){
 return JSON.stringify([machine.id??null,machine.name,machineProfileKey(machine),machineHolderKey(machine)]);
}
export function setupOutputJobs(book,live,ids,postProcessor,machine){
 checkSetupOrder(book.items);
 const selection=new Set(ids);
 if(selection.size<2||selection.size!==ids.length)fail('sameMachine');
 const jobs=[],included=new Set(),identity=machineIdentity(machine);
 for(const item of book.items){
  if(!selection.has(item.id))continue;
  const row=setupData(book,item,live),{document,entries}=row;
  assertOriginReady(document.setup);
  if(document.postProcessor!==postProcessor||machineIdentity(document.machine)!==identity)fail('sameMachine',row);
  if(!setupWorkOffsets(postProcessor).includes(row.workOffset??'G54'))fail('incompatibleOffset',row);
  const chosen=entries?.filter(entry=>entry.selected!==false);
  if(!chosen?.length||document.draft?.editingDirty||document.drafts?.some(d=>d.editingDirty))fail('stockRecalculate',row);
  assertOriginOutput(document,chosen.map(e=>e.result));
  if(row.stockFrom&&!included.has(row.stockFrom))fail('stockMissing',row);
  const history=setupHistory(book,live,item);
  for(const entry of chosen){
   const result=entry.result;
   if(entry.needsAreaReview||!result?.paths?.length||result.setupStockStamp!==history?.stamp||
      !machineHolderResultMatches(result,document.machine)||!fixtureResultMatches(result,document.fixtures??[]))fail('stockRecalculate',row,entry);
   if(result.p?.cylinderTrace||result.p?.rotaryFinish||result.p?.rotaryAngle!==undefined)fail('sameMachine',row);
  }
  checkStockSequence(entries,history,chosen,row);
  const program=createProgram(chosen);
  verifyFixtures(program,row);
  jobs.push({name:row.name,workOffset:row.workOffset??'G54',program});
  if(chosen.length===entries.length)included.add(item.id);
 }
 if(jobs.length!==selection.size)fail('sameMachine');
 return jobs;
}

// Resolve the exact setup before looking at a live editor or detached tab.
export function resolveProjectSetup(tab,id,requestedSetup){
 const book=tab.configurationBook,activeSetupId=book?.activeId??id,setupId=requestedSetup??activeSetupId;
 const row=book?.items.find(item=>item.id===setupId);
 if(book?.items.some(item=>item.externalOperation))
  throw Object.assign(Error('Plugins · MCP 🔒'),{code:'NC_ACCESS_DENIED'});
 if(book?!row:setupId!==id)throw Object.assign(Error('Unknown setup. Refresh the project.'),{code:'SETUP_NOT_FOUND'});
 const pending=draft=>!!(draft?.editingDirty||draft?.pending||draft?.rotationPending);
 const common={id,setupId,activeSetupId,assisted:!!book?.assisted,identity:book??tab,setups:book?.items,workOffset:row?.workOffset??'G54',
  projectPending:book?.items.some(item=>item.state?.drafts?.length||pending(item.state?.draft))};
 return {book,row,activeSetupId,setupId,common,pending};
}
