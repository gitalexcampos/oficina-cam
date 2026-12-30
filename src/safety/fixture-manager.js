import {shiftTableFixtures} from './device-geometry.js';
import {createCollisionInspector} from './simulation-alerts.js';
import {validateFixtures,fixtureMesh,assertFixtureClearance} from './fixtures.js';
import {initFixtureUI} from './fixtures-ui.js';
import {drawFixtureOverlays,pickFixture,pointOnFixturePlane} from './fixtures-view.js';
import {getLanguage,subscribeLanguage} from '../i18n/i18n.js';

const words={
 unchecked:['Fixadores: percursos não verificados','Fixtures: toolpaths not checked','Fijaciones: trayectorias sin verificar','Spannmittel: Werkzeugwege nicht geprüft','Staffaggi: percorsi non verificati','Bridages : parcours non vérifiés',"Крепления: траектории не проверены","Bağlama elemanları · takım yolları kontrol edilmedi","Mocowania: ścieżki narzędzia niesprawdzone",'夾治具：未檢查刀具路徑'],
 collision:['Fixadores: conflito detectado · exportação bloqueada','Fixtures: conflict detected · export blocked','Fijaciones: conflicto detectado · exportación bloqueada','Spannmittel: Konflikt erkannt · Export gesperrt','Staffaggi: conflitto rilevato · esportazione bloccata','Bridages : conflit détecté · exportation bloquée',"Крепления: обнаружен конфликт · экспорт заблокирован","Bağlama elemanları · çakışma belirlendi, dışa aktarma engellendi","Mocowania: wykryto konflikt · eksport zablokowany",'夾治具：偵測到干涉 · 已封鎖匯出'],
 incomplete:['Fixadores: verificação parcial','Fixtures: partial check','Fijaciones: verificación parcial','Spannmittel: teilweise geprüft','Staffaggi: verifica parziale','Bridages : vérification partielle',"Крепления: частичная проверка","Bağlama elemanları · kısmi kontrol","Mocowania: weryfikacja częściowa",'夾治具：部分檢查'],
 clear:['Fixadores: sem conflito nos componentes verificados','Fixtures: no conflict in checked components','Fijaciones: sin conflicto en los componentes verificados','Spannmittel: kein Konflikt bei den geprüften Komponenten','Staffaggi: nessun conflitto nei componenti verificati','Bridages : aucun conflit pour les composants vérifiés',"Крепления: в проверенных компонентах конфликтов нет","Bağlama elemanları · kontrol edilen bileşenlerde çakışma yok","Mocowania: brak konfliktu w sprawdzonych komponentach",'夾治具：已檢查的組件無干涉'],
 checking:['Verificando fixadores…','Checking fixtures…','Verificando fijaciones…','Spannmittel werden geprüft…','Verifica degli staffaggi in corso…','Vérification des bridages…',"Проверка креплений…","Bağlama elemanları kontrol ediliyor…","Sprawdzanie mocowań…",'正在檢查夾治具…'],
 changed:['A montagem ou o percurso mudou durante a verificação. Verifique novamente.','The setup or toolpath changed during the check. Check again.','El montaje o la trayectoria cambió durante la verificación. Vuelva a comprobar.','Die Aufspannung oder der Werkzeugweg hat sich während der Prüfung geändert. Wiederholen Sie die Prüfung.','Il piazzamento o il percorso è cambiato durante la verifica. Ripeti la verifica.','La configuration ou le parcours a changé pendant la vérification. Relancez la vérification.',"Во время проверки изменились установ или траектория. Повторите проверку.","Kontrol sırasında kurulum veya takım yolu değişti. Yeniden kontrol edin.","Ustawienie lub ścieżka narzędzia zmieniły się podczas weryfikacji. Sprawdź ponownie.",'檢查期間加工設定或刀具路徑已變更。請重新檢查。'],
 stale:['Fixadores alterados ou percurso antigo. Recalcule as operações para considerar os fixadores.','Fixtures changed or toolpath is outdated. Recalculate the operations to account for the fixtures.','Fijaciones modificadas o trayectoria antigua. Recalcule las operaciones para considerar las fijaciones.','Die Spannmittel haben sich geändert oder der Werkzeugweg ist veraltet. Berechnen Sie die Bearbeitungen mit den aktuellen Spannmitteln neu.','Gli staffaggi sono cambiati o il percorso non è aggiornato. Ricalcola le operazioni per tener conto degli staffaggi.','Les bridages ont changé ou le parcours n’est plus à jour. Recalculez les opérations pour tenir compte des bridages.',"Крепления изменены или траектория устарела. Пересчитайте операции с учётом креплений.","Bağlama elemanları değişti veya takım yolu güncel değil. Bağlama elemanlarını hesaba katmak için operasyonları yeniden hesaplayın.","Zmieniono mocowania lub ścieżka narzędzia jest nieaktualna. Przelicz operacje ponownie, aby uwzględnić mocowania.",'夾治具已變更或刀具路徑已過期。請重新計算作業以納入夾治具。'],
 side:['Use a vista de topo ou 3D para posicionar o fixador.','Use the top or 3D view to position the fixture.','Use la vista superior o 3D para colocar la fijación.','Verwenden Sie die Draufsicht oder die 3D-Ansicht, um das Spannmittel zu platzieren.','Usa la vista dall’alto o la vista 3D per posizionare lo staffaggio.','Utilisez la vue de dessus ou la vue 3D pour positionner le bridage.',"Для размещения крепления используйте вид сверху или окно 3D.","Bağlama elemanını konumlandırmak için üstten görünümü veya 3B görünümü kullanın.","Użyj widoku z góry lub 3D, aby ustawić mocowanie.",'請使用俯視圖或 3D 視圖擺放夾治具。']
};
const text=key=>(words[key]??words.unchecked)[{pt:0,en:1,es:2,de:3,it:4,fr:5,ru:6,tr:7,pl:8,'zh-TW':9}[getLanguage()]??1];
export function fixtureResultMatches(result,fixtures){
 if(!result)return false;
 if(result.operations)return result.operations.every(entry=>fixtureResultMatches(entry.result,fixtures));
 const fingerprint=JSON.stringify(fixtures);
 return fixtures.length?result.fixtureAvoidance?.version===1&&result.fixtureFingerprint===fingerprint:!result.fixtureFingerprint||result.fixtureFingerprint===fingerprint;
}
export function fixturePlanningWarning(result){
 const data=result?.fixtureAvoidance;if(data?.version!==1)return '';
 const parts=['Fixadores considerados. Áreas bloqueadas podem manter material.'];
 if(data.omittedLength>0)parts.push('Corte omitido: '+data.omittedLength.toFixed(1)+' mm.');
 if(data.skippedGroups>0)parts.push('Grupos de contorno não usinados: '+data.skippedGroups+'. Esta operação não conclui o corte nessas regiões.');
 else if(data.skippedPaths>0)parts.push('Passadas omitidas: '+data.skippedPaths+'.');
 if(data.raisedSafeZ&&Number.isFinite(data.safeZ))parts.push('Passagem segura elevada para G54 Z'+(data.safeZ-(result.origin?.position?.[2]??0)).toFixed(3)+' mm.');
 return parts.join(' ');
}
export function createFixtureManager({getStock,getOrigin,getTarget,getTargetIdentity,isBusy,onChange,onDraw,onStatus,onOpen,onPlace}={}){
 let fixtures=[],framing=[],revision=0,report=null,reportIdentity=null,checking=null,placing=null,active=false,project=null,gesture=null;
 const fit=()=>{framing=fixtures.flatMap(f=>fixtureMesh(f).flatMap(t=>[t.slice(0,3),t.slice(3,6),t.slice(6,9)]));};
 const badge=document.createElement('button');badge.id='fixture-viewport-status';badge.className='fixture-viewport-status';badge.type='button';badge.hidden=true;badge.dataset.i18nSkip='';badge.onclick=()=>onOpen?.();
 const busy=()=>!!checking||!!isBusy?.();
 let inspectionReport=null;
 function syncBadge(){
  const state=checking?'checking':inspectionReport?.status??report?.status??'unchecked';
  badge.hidden=!fixtures.length;
  badge.dataset.state=state;
  badge.textContent=text(state);
 }
 const inspection=createCollisionInspector(document);
 function invalidate(){inspectionReport=null;inspection.reset();revision++;if(checking){const pending=checking;checking=null;pending.worker.terminate();pending.reject(Error(text('changed')));}report=null;reportIdentity=null;ui?.setReport(null);syncBadge();}
 function publish(value,identity=getTargetIdentity?.()){report=value;reportIdentity=identity;ui.setReport(value);syncBadge();onDraw?.();}
 function update(next,{selectedId,reason}={}){if(busy())throw Error(text('changed'));fixtures=validateFixtures(next);if(['add','duplicate','remove'].includes(reason))fit();invalidate();if(selectedId!==undefined)ui.setSelected(selectedId,{notify:false});onChange?.();onDraw?.();}
 const ui=initFixtureUI({getFixtures:()=>fixtures,getStock,isBusy:busy,onChange:update,
  getDisplayPosition:f=>{const p=[f.x,f.y,f.z],o=getOrigin?.();return o?(o.axes??[[1,0,0],[0,1,0],[0,0,1]]).map(axis=>axis.reduce((s,v,i)=>s+v*(p[i]-o.position[i]),0)):p;},
  fromDisplayPosition:(_f,p)=>{const o=getOrigin?.();return o?o.position.map((v,i)=>v+p.reduce((s,n,j)=>s+n*(o.axes??[[1,0,0],[0,1,0],[0,0,1]])[j][i],0)):p;},
  onSelect:()=>onDraw?.(),onPlace:id=>{placing=id;gesture=null;onPlace?.(id);onDraw?.();},onCheck:()=>check(getTarget())});
 async function check(target){
  if(!fixtures.length)return {status:'clear',collisions:[],missingComponents:[],checkedSegments:0};
  invalidate();const ticket=revision,identity=getTargetIdentity?.(),list=structuredClone(fixtures),fingerprint=JSON.stringify(list);
  const pending=new Worker('./fixtures-worker.js',{type:'module'});
  try{
   const next=await new Promise((resolve,reject)=>{
    checking={worker:pending,reject};syncBadge();ui.setReport({status:'checking'});ui.refresh();
    pending.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.report);
    pending.onerror=event=>{event.preventDefault();reject(Error(event.message||'Fixture check failed.'));};
    pending.onmessageerror=()=>reject(Error('Fixture check failed.'));
    pending.postMessage({result:target,fixtures:list});
   });
   if(ticket!==revision||identity!==getTargetIdentity?.()||fingerprint!==JSON.stringify(fixtures))throw Error(text('changed'));
   checking=null;publish(next,identity);return next;
  }finally{pending.terminate();if(checking?.worker===pending)checking=null;syncBadge();ui.refresh();}
 }
 function pointerDown(x,y,id){
  if(!active||busy()||!project)return false;
  const hit=pickFixture(fixtures,project,x,y),chosen=hit??placing;if(!chosen)return false;
  const fixture=fixtures.find(f=>f.id===chosen);if(!fixture)return false;
  const start=pointOnFixturePlane(project,x,y,fixture.z);if(!start){onStatus?.(text('side'),'error');return true;}
  const previous=ui.getSelected(),placement=placing;
  ui.setSelected(chosen,{notify:false});gesture={id,previous,placement,chosen,start,original:{...fixture},hit:!!hit,moved:false};onDraw?.();return true;
 }
 function pointerMove(x,y,id){
  if(!gesture||gesture.id!==id||!project)return false;
  const point=pointOnFixturePlane(project,x,y,gesture.original.z);if(!point)return true;
  const {original,start}=gesture,round=v=>Math.round(v*100)/100;
  const candidate={...original,x:round(original.x+point[0]-start[0]),y:round(original.y+point[1]-start[1])};
  if(Math.hypot(candidate.x-original.x,candidate.y-original.y)<.01)return true;
  try{fixtures=validateFixtures(fixtures.map(f=>f.id===candidate.id?candidate:f));}catch{return true;}
  if(!gesture.moved)invalidate();gesture.moved=true;ui.refresh({force:true});onDraw?.();return true;
 }
 function pointerUp(x,y,id,{cancel=false}={}){
  if(!gesture||gesture.id!==id)return false;
  const old=gesture;gesture=null;
  if(cancel){
   ui.setSelected(old.previous,{notify:false});
   placing=old.placement;
   ui.setPlacement(!!placing,{notify:false});
   fixtures=fixtures.map(f=>f.id===old.chosen?old.original:f);
   if(old.moved)invalidate();
  }
  else if(!old.moved&&!old.hit&&placing){const p=pointOnFixturePlane(project,x,y,old.original.z);if(p){try{fixtures=validateFixtures(fixtures.map(f=>f.id===old.chosen?{...f,x:Math.round(p[0]*100)/100,y:Math.round(p[1]*100)/100}:f));invalidate();old.moved=true;}catch{/* Keep original on out-of-range clicks. */}}}
  if(old.moved&&!cancel)onChange?.();ui.refresh({force:true});onDraw?.();return true;
 }
 const unsubscribe=subscribeLanguage(syncBadge);
 return {ui,badge,inspection,getFixtures:()=>structuredClone(fixtures),getFingerprint:()=>JSON.stringify(fixtures),
  moveTable(previous,next){
   const moved=shiftTableFixtures(fixtures,previous,next,getOrigin());
   if(moved===fixtures)return;
   update(moved,{reason:'add'});
   ui.refresh({force:true});
  },
  restore(value=[]){const next=validateFixtures(value);invalidate();fixtures=next;fit();placing=null;gesture=null;ui.setPlacement(false,{notify:false});ui.setSelected(null,{notify:false});ui.refresh({force:true});syncBadge();},
  invalidate,check,isBusy:()=>!!checking,isResultCurrent:value=>fixtureResultMatches(value,fixtures),describeAvoidance:fixturePlanningWarning,assertExport:async target=>{if(!fixtureResultMatches(target,fixtures))throw Error(text('stale'));const next=await check(target);assertFixtureClearance(next);return next;},
  acceptResult(value){if(value?.fixtureFingerprint===JSON.stringify(fixtures)&&value.fixtureReport)publish(value.fixtureReport);},
  refresh(){if(report&&reportIdentity!==getTargetIdentity?.()){report=null;reportIdentity=null;ui.setReport(null);}ui.refresh();syncBadge();},
  setActive(value){const changed=active!==!!value;active=!!value;if(!active){if(gesture)pointerUp(0,0,gesture.id,{cancel:true});placing=null;ui.setPlacement(false,{notify:false});}if(changed)onDraw?.();},
  fit,framingPoints:()=>framing,
  draw(ctx,projection,drawings){
   project=projection;
   const collisions=drawings?.flatMap(d=>d.hits?.filter(h=>h.fixtureId)??[]);
   const changed=!!collisions?.length!==!!inspectionReport;
   inspectionReport=collisions?.length?{status:'collision',collisions}:null;
   if(changed)syncBadge();
   drawFixtureOverlays(ctx,fixtures,projection,{selectedId:ui.getSelected(),report:inspectionReport??report,editable:active});
  },
  pointerDown,pointerMove,pointerUp,cancelPlacement(){placing=null;ui.setPlacement(false,{notify:false});},
  destroy(){invalidate();unsubscribe();ui.destroy();badge.remove();}
 };
}
