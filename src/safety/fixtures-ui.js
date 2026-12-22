import {validateFixtures} from './fixtures.js';
import {getLanguage,subscribeLanguage,translateText} from '../i18n/i18n.js';

// This panel owns no project data: every accepted edit is returned to the
// active setup. In particular, selecting another tab must never share clamps.
const words={
 title:['Fixadores','Fixtures','Fijaciones','Spannmittel','Staffaggi','Bridages',"Крепления","Bağlama elemanları"],box:['Caixa','Box','Caja','Quader','Blocco','Pavé',"Параллелепипед","Kutu"],cylinder:['Cilindro','Cylinder','Cilindro','Zylinder','Cilindro','Cylindre',"Цилиндр","Silindir"],
 addBox:['+ Caixa','+ Box','+ Caja','+ Quader','+ Blocco','+ Pavé',"+ Параллелепипед","+ Kutu"],addCylinder:['+ Cilindro','+ Cylinder','+ Cilindro','+ Zylinder','+ Cilindro','+ Cylindre',"+ Цилиндр","+ Silindir"],
 choose:['Fixadores desta montagem','Fixtures in this setup','Fijaciones de este montaje','Spannmittel dieser Aufspannung','Staffaggi di questo piazzamento','Bridages de cette configuration',"Крепления в этом установе","Bu kurulumdaki bağlama elemanları"],
 empty:['Nenhum fixador cadastrado.','No fixtures added.','No hay fijaciones añadidas.','Keine Spannmittel hinzugefügt.','Nessuno staffaggio aggiunto.','Aucun bridage ajouté.',"Крепления не добавлены.","Bağlama elemanı eklenmedi."],
 name:['Nome','Name','Nombre','Name','Nome','Nom',"Название","Ad"],width:['Largura X · mm','Width X · mm','Ancho X · mm','Breite X · mm','Larghezza X · mm','Largeur X · mm',"Ширина X · мм","X genişliği · mm"],depth:['Largura Y · mm','Width Y · mm','Ancho Y · mm','Breite Y · mm','Larghezza Y · mm','Largeur Y · mm',"Ширина Y · мм","Y genişliği · mm"],
 diameter:['Diâmetro · mm','Diameter · mm','Diámetro · mm','Durchmesser · mm','Diametro · mm','Diamètre · mm',"Диаметр · мм","Çap · mm"],height:['Altura · mm','Height · mm','Altura · mm','Höhe · mm','Altezza · mm','Hauteur · mm',"Высота · мм","Yükseklik · mm"],
 rotation:['Rotação Z · °','Z rotation · °','Rotación Z · °','Drehung um Z · °','Rotazione attorno a Z · °','Rotation autour de Z · °',"Поворот вокруг Z · °","Z dönüşü · °"],clearance:['Folga · mm','Clearance · mm','Separación · mm','Sicherheitsabstand · mm','Distanza di sicurezza · mm','Distance de sécurité · mm',"Зазор · мм","Emniyet mesafesi · mm"],
 position:['Posição G54 · mm — centro XY / base Z','G54 position · mm — XY center / Z base','Posición G54 · mm — centro XY / base Z','Position in G54 · mm — XY-Mitte / Z-Unterkante','Posizione G54 · mm — centro XY / base Z','Position G54 · mm — centre XY / base Z',"Положение G54 · мм — центр XY / основание Z","G54 konumu · mm — XY merkezi / Z tabanı"],
 place:['Posicionar na vista 3D','Position in 3D view','Colocar en la vista 3D','In der 3D-Ansicht platzieren','Posiziona nella vista 3D','Positionner dans la vue 3D',"Разместить в окне 3D","3B görünümde konumlandır"],cancelPlace:['Concluir posicionamento','Finish positioning','Finalizar colocación','Platzierung abschließen','Termina posizionamento','Terminer le positionnement',"Завершить размещение","Konumlandırmayı bitir"],
 placing:['Clique na vista ou arraste o fixador. A altura da base é mantida.','Click in the view or drag the fixture. Its base height stays fixed.','Haga clic en la vista o arrastre la fijación. Se mantiene la altura de la base.','Klicken Sie in die Ansicht oder ziehen Sie das Spannmittel. Die Höhe der Unterkante bleibt unverändert.','Fai clic nella vista o trascina lo staffaggio. La quota della base rimane invariata.','Cliquez dans la vue ou faites glisser le bridage. La hauteur de sa base reste fixe.',"Щёлкните в окне вида или перетащите крепление. Высота его основания не изменится.","Görünüme tıklayın veya bağlama elemanını sürükleyin. Taban yüksekliği sabit kalır."],
 duplicate:['Duplicar','Duplicate','Duplicar','Duplizieren','Duplica','Dupliquer',"Создать копию","Çoğalt"],remove:['Remover','Remove','Eliminar','Entfernen','Rimuovi','Supprimer',"Удалить","Kaldır"],copy:['cópia','copy','copia','Kopie','copia','copie',"копия","kopya"],
 check:['Verificar percursos','Check toolpaths','Verificar trayectorias','Werkzeugwege prüfen','Verifica percorsi','Vérifier les parcours',"Проверить траектории","Takım yollarını kontrol et"],
 notice:['Recalcule após alterar os fixadores. O cálculo preserva material nas regiões bloqueadas e ajusta as ligações.','Recalculate after changing fixtures. Calculation leaves material in blocked regions and adjusts linking moves.','Recalcule después de cambiar las fijaciones. El cálculo conserva material en las zonas bloqueadas y ajusta los enlaces.','Berechnen Sie die Werkzeugwege nach jeder Änderung der Spannmittel neu. In gesperrten Bereichen bleibt Material stehen. Die Verbindungsbewegungen werden angepasst.','Ricalcola i percorsi dopo ogni modifica agli staffaggi. Il calcolo lascia materiale nelle zone bloccate e adatta i movimenti di collegamento.','Recalculez les parcours après toute modification des bridages. Le calcul laisse de la matière dans les zones bloquées et adapte les mouvements de liaison.',"После изменения креплений пересчитайте траектории. Расчёт сохранит материал в закрытых областях и скорректирует переходы.","Bağlama elemanlarını değiştirdikten sonra yeniden hesaplayın. Hesaplama, engellenen bölgelerde malzeme bırakır ve bağlantı hareketlerini ayarlar."],
 unchecked:['Percursos ainda não verificados.','Toolpaths have not been checked yet.','Las trayectorias aún no se han verificado.','Die Werkzeugwege wurden noch nicht geprüft.','I percorsi non sono ancora stati verificati.','Les parcours n’ont pas encore été vérifiés.',"Траектории ещё не проверены.","Takım yolları henüz kontrol edilmedi."],
 collision:['Colisão ou folga insuficiente. Corrija antes de exportar.','Collision or insufficient clearance. Correct it before exporting.','Colisión o separación insuficiente. Corríjala antes de exportar.','Kollision oder unzureichender Sicherheitsabstand. Beheben Sie das Problem vor dem Export.','Collisione o distanza di sicurezza insufficiente. Correggi il problema prima di esportare.','Collision ou distance de sécurité insuffisante. Corrigez le problème avant l’exportation.',"Столкновение или недостаточный зазор. Устраните проблему до экспорта.","Çarpışma veya yetersiz emniyet mesafesi. Dışa aktarmadan önce düzeltin."],
 incomplete:['Verificação incompleta. Há componentes ou movimentos não verificados.','Incomplete check. Some components or movements were not verified.','Verificación incompleta. Hay componentes o movimientos sin verificar.','Prüfung unvollständig. Einige Komponenten oder Bewegungen wurden nicht geprüft.','Verifica incompleta. Alcuni componenti o movimenti non sono stati verificati.','Vérification incomplète. Certains composants ou mouvements n’ont pas été vérifiés.',"Проверка неполная. Некоторые компоненты или перемещения не проверены.","Kontrol eksik. Bazı bileşenler veya hareketler doğrulanmadı."],
 clear:['Nenhuma colisão detectada nos componentes verificados.','No collision detected in the checked components.','No se detectaron colisiones en los componentes verificados.','Bei den geprüften Komponenten wurden keine Kollisionen erkannt.','Nessuna collisione rilevata per i componenti verificati.','Aucune collision détectée pour les composants vérifiés.',"В проверенных компонентах столкновений не обнаружено.","Kontrol edilen bileşenlerde çarpışma saptanmadı."],
 checked:['Trechos verificados:','Checked segments:','Tramos verificados:','Geprüfte Segmente:','Segmenti verificati:','Segments vérifiés :',"Проверено сегментов:","Kontrol edilen kesitler:"],missing:['Não verificado:','Not checked:','Sin verificar:','Nicht geprüft:','Elementi non verificati:','Éléments non vérifiés :',"Не проверено:","Kontrol edilmedi:"],checkedComponents:['Componentes verificados:','Checked components:','Componentes verificados:','Geprüfte Komponenten:','Componenti verificati:','Composants vérifiés :',"Проверенные компоненты:","Kontrol edilen bileşenler:"],
 busy:['Aguarde a tarefa em andamento.','Wait for the current task to finish.','Espere a que termine la tarea actual.','Warten Sie, bis der aktuelle Vorgang abgeschlossen ist.','Attendi il completamento dell’attività in corso.','Attendez la fin de la tâche en cours.',"Дождитесь завершения текущей задачи.","Mevcut işlemin bitmesini bekleyin."],
 invalid:['Confira as dimensões e a posição.','Check the dimensions and position.','Compruebe las dimensiones y la posición.','Prüfen Sie Abmessungen und Position.','Controlla le dimensioni e la posizione.','Vérifiez les dimensions et la position.',"Проверьте размеры и положение.","Boyutları ve konumu kontrol edin."],
 limit:['Limite de 64 fixadores por montagem.','A setup can contain up to 64 fixtures.','El montaje admite hasta 64 fijaciones.','Pro Aufspannung sind maximal 64 Spannmittel möglich.','Sono consentiti al massimo 64 staffaggi per piazzamento.','Chaque configuration accepte jusqu’à 64 bridages.',"В одном установе допускается до 64 креплений.","Bir kurulumda en fazla 64 bağlama elemanı bulunabilir."],
 body:['Corpo da fresa','Cutter body','Cuerpo de la fresa','Fräserkörper','Corpo della fresa','Corps de fraise','Корпус фрезы',"Kesici gövdesi"],
 cutter:['Parte cortante','Cutter','Parte cortante','Schneidteil','Parte tagliente','Partie coupante',"Фреза","Kesici"],bearing:['Rolamento','Bearing','Rodamiento','Kugellager','Cuscinetto','Roulement','Подшипник',"Rulman"],neck:['Pescoço','Neck','Cuello','Hals','Collo','Col','Шейка',"Boyun"],shank:['Haste','Shank','Vástago','Schaft','Gambo','Queue',"Хвостовик","Sap"],holder:['Porta-ferramenta','Tool holder','Portaherramientas','Werkzeughalter','Portautensile','Porte-outil',"Оправка","Takım tutucu"],motion:['Movimentos','Motions','Movimientos','Bewegungen','Movimenti','Mouvements',"Перемещения","Hareketler"],reach:['Comprimento livre','Tool reach','Longitud libre','Auskraglänge','Lunghezza libera','Longueur de sortie',"Досягаемость инструмента","Takım erişimi"],
 checking:['Verificando percursos…','Checking toolpaths…','Verificando trayectorias…','Werkzeugwege werden geprüft…','Verifica dei percorsi in corso…','Vérification des parcours…',"Проверка траекторий…","Takım yolları kontrol ediliyor…"],
 scope:['Escopo da verificação','Check scope','Alcance de la verificación','Prüfumfang','Ambito della verifica','Portée de la vérification',"Объём проверки","Kontrol kapsamı"],
 approachLimit:['A aproximação da posição real da máquina ao primeiro ponto não está incluída.','The approach from the machine’s actual position to the first point is not included.','No se incluye la aproximación desde la posición real de la máquina hasta el primer punto.','Die Anfahrt von der tatsächlichen Maschinenposition zum ersten Punkt wird nicht geprüft.','La verifica esclude l’avvicinamento dalla posizione effettiva della macchina al primo punto.','Le déplacement de la position réelle de la machine jusqu’au premier point n’est pas vérifié.',"Подход от фактического положения станка к первой точке не учитывается.","Tezgâhın gerçek konumundan ilk noktaya yaklaşma hareketi dahil değildir."],
 machineLimit:['Mesa, spindle e movimentos manuais de troca de ferramenta não estão incluídos.','The table, spindle and manual tool-change movements are not included.','No se incluyen la mesa, el husillo ni los movimientos manuales de cambio de herramienta.','Maschinentisch, Spindel und manuelle Bewegungen beim Werkzeugwechsel werden nicht berücksichtigt.','La verifica esclude la tavola, il mandrino e i movimenti manuali per il cambio utensile.','La vérification exclut la table, la broche et les mouvements manuels de changement d’outil.',"Стол, шпиндель и движения при ручной смене инструмента не учитываются.","Tabla, iş mili ve elle takım değiştirme hareketleri dahil değildir."],
 controllerLimit:['A folga considera o percurso programado; ajustes de G64 do controlador não são simulados.','Clearance follows the programmed path; the controller’s G64 settings are not simulated.','La separación considera la trayectoria programada; no se simulan los ajustes G64 del controlador.','Der Abstand wird anhand des programmierten Werkzeugwegs geprüft. Die G64-Einstellungen der Steuerung werden nicht simuliert.','La distanza di sicurezza si basa sul percorso programmato. Le impostazioni G64 del controllo non vengono simulate.','La distance de sécurité est calculée à partir du parcours programmé. Les réglages G64 de la commande ne sont pas simulés.',"Зазор проверяется вдоль запрограммированной траектории. Настройки G64 контроллера не моделируются.","Emniyet mesafesi programlanan yola göre hesaplanır. Kontrol ünitesinin G64 ayarları simüle edilmez."],
 rapidLimit:['Nos rápidos, a área verificada é conservadora e pode ser maior que a linha desenhada.','Rapid moves use a conservative checked area that can extend beyond the drawn line.','Los rápidos usan una zona de verificación conservadora que puede superar la línea dibujada.','Bei Eilgangbewegungen kann der vorsorglich geprüfte Bereich über die dargestellte Linie hinausreichen.','Per i movimenti in rapido, la zona verificata include un margine di sicurezza e può estendersi oltre la linea tracciata.','Pour les déplacements rapides, la zone vérifiée inclut une marge de sécurité et peut dépasser la ligne tracée.',"Быстрые перемещения проверяются с запасом в области, которая может выходить за пределы показанной линии.","Hızlı hareketlerde, çizilen hattın ötesine uzanabilen geniş bir güvenlik alanı kontrol edilir."]
};
function label(key){const index={pt:0,en:1,es:2,de:3,it:4,fr:5,ru:6,tr:7}[getLanguage()]??1;return words[key]?.[index]??key;}
function identityPosition(f){return [f.x,f.y,f.z];}
function id(){return globalThis.crypto?.randomUUID?.()??'fixture-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}

export function initFixtureUI({getFixtures,onChange,getStock=()=>({min:[0,0,0],max:[60,40,10]}),isBusy=()=>false,onSelect=()=>{},onPlace=()=>{},onCheck=()=>{},getDisplayPosition=identityPosition,fromDisplayPosition=(_fixture,position)=>position,doc=globalThis.document}={}){
 if(typeof getFixtures!=='function'||typeof onChange!=='function')throw Error('Fixture UI needs project getters and an edit callback.');
 const root=doc.createElement('section');root.className='fixtures-panel';root.setAttribute('data-i18n-skip','');
 const field=(key,min,max)=>'<label id="fixture-wrap-'+key+'"><span id="fixture-label-'+key+'"></span><input id="fixture-'+key+'" type="number" step="any" min="'+min+'" max="'+max+'" required></label>';
 root.innerHTML='<h2 id="fixture-title"></h2><div class="fixture-actions"><button id="fixture-add-box" type="button"></button><button id="fixture-add-cylinder" type="button"></button></div><label class="fixture-select-label"><span id="fixture-label-choose"></span><select id="fixture-list"></select></label><p id="fixture-empty" class="hint"></p><form id="fixture-form"><label><span id="fixture-label-name"></span><input id="fixture-name" maxlength="80" required></label><div class="fixture-dimensions">'+field('width',.001,10000)+field('depth',.001,10000)+field('diameter',.001,10000)+field('height',.001,10000)+field('rotation',-360000,360000)+field('clearance',0,1000)+'</div><p id="fixture-position-label" class="fixture-position-label"></p><div class="fixture-position">'+['x','y','z'].map(key=>field(key,-100000,100000)).join('')+'</div><button id="fixture-place" class="fixture-place" type="button" aria-pressed="false"></button><p id="fixture-placement-hint" class="hint" hidden></p><div class="fixture-actions fixture-edit-actions"><button id="fixture-duplicate" type="button"></button><button id="fixture-remove" type="button"></button></div></form><p id="fixture-message" class="fixture-message" role="status" aria-live="polite" hidden></p><div class="fixture-verification"><button id="fixture-check" type="button"></button><p id="fixture-report" role="status" aria-live="polite"></p><ul id="fixture-report-details" hidden></ul><details id="fixture-scope" class="fixture-scope" hidden><summary id="fixture-scope-title"></summary><ul id="fixture-scope-details"></ul></details><p id="fixture-notice" class="hint"></p></div>';
 const find=key=>root.querySelector('#fixture-'+key),numbers=['width','depth','diameter','height','rotation','clearance','x','y','z'];
 let selected=null,placing=false,pending=false,report=null,lastSignature='',lastSelected=null,lastLabelLanguage=null,lastLabelPlacing=null;
 const records=()=>getFixtures()??[],current=()=>records().find(f=>f.id===selected)??null;
 const busy=()=>pending||isBusy();
 const errorText=error=>translateText(error?.message||String(error));
 function showMessage(text='',error=false){find('message').textContent=text;find('message').hidden=!text;find('message').dataset.kind=error?'error':'info';}
 function syncBusy(){const locked=busy(),exists=!!current();for(const key of ['add-box','add-cylinder','list','name',...numbers,'place','duplicate','remove','check']){const disabled=locked||(!exists&&['name',...numbers,'place','duplicate','remove'].includes(key))||key==='check'&&!records().length;if(find(key).disabled!==disabled)find(key).disabled=disabled;}}
 function renderReport(){
  const details=find('report-details');details.replaceChildren();
  const collisions=Array.isArray(report?.collisions)?report.collisions:[],missing=Array.isArray(report?.missingComponents)?report.missingComponents:[];
  // Missing assembly data can never be displayed as a complete clearance pass.
  const state=collisions.length?'collision':report?.status==='clear'&&missing.length?'incomplete':report?.status;
  find('report').textContent=state==='checking'?label('checking'):label(['collision','clear','incomplete'].includes(state)?state:'unchecked');
  find('report').dataset.kind=state==='collision'?'error':state==='incomplete'?'warning':state==='clear'?'checked':'info';
  const item=text=>{const li=doc.createElement('li');li.textContent=text;details.append(li);};
  for(const hit of collisions.slice(0,5)){const component=label(hit.component??''),name=hit.fixtureName??hit.fixture?.name??hit.fixtureId??'',operation=hit.operationName??'';item([operation,name,component].filter(Boolean).join(' · '));}
  if(missing.length)item(label('missing')+' '+[...new Set(missing.map(value=>label(typeof value==='string'?value:value.component)))].join(', '));
  const checked=Array.isArray(report?.checkedComponents)?[...new Set(report.checkedComponents.flatMap(value=>typeof value==='string'?[value]:value.components??[]))]:[];
  if(checked.length)item(label('checkedComponents')+' '+checked.map(value=>label(value)).join(', '));
  if(Number.isFinite(report?.checkedSegments))item(label('checked')+' '+report.checkedSegments);
  if(report?.message)item(translateText(String(report.message)));
  details.hidden=!details.children.length;
  const scope=find('scope-details');scope.replaceChildren();find('scope-title').textContent=label('scope');
  const limits=Array.isArray(report?.limitations)?report.limitations:[];
  for(const limit of limits){const key=['approachLimit','machineLimit','controllerLimit'].find(key=>words[key][0]===limit),li=doc.createElement('li');li.textContent=key?label(key):translateText(String(limit));scope.append(li);}
  if(collisions.some(hit=>hit.rapidEnvelope)){const li=doc.createElement('li');li.textContent=label('rapidLimit');scope.append(li);}
  find('scope').hidden=!scope.children.length;
 }
 function renderLabels(){
  const language=getLanguage();if(lastLabelLanguage===language&&lastLabelPlacing===placing)return;lastLabelLanguage=language;lastLabelPlacing=placing;
  for(const key of ['title','empty','name','width','depth','diameter','height','rotation','clearance','choose'])find(['name','width','depth','diameter','height','rotation','clearance','choose'].includes(key)?'label-'+key:key).textContent=label(key);
  for(const [key,word] of [['add-box','addBox'],['add-cylinder','addCylinder'],['duplicate','duplicate'],['remove','remove'],['check','check'],['notice','notice']])find(key).textContent=label(word);
  for(const key of ['x','y','z'])find('label-'+key).textContent=key.toUpperCase();
  find('position-label').textContent=label('position');find('placement-hint').textContent=label('placing');
  find('place').textContent=label(placing?'cancelPlace':'place');find('place').setAttribute('aria-pressed',String(placing));find('placement-hint').hidden=!placing;
  renderReport();
 }
 function refresh({force=false}={}){
  const list=records();if(!list.some(f=>f.id===selected))selected=list[0]?.id??null;
  // Origin edits change the displayed numbers without moving the fixture.
  // Include that frame in the render key, even when the geometry is unchanged.
  const selectedValue=current(),position=selectedValue?getDisplayPosition(selectedValue):null;
  const signature=JSON.stringify([list,position]),changed=force||signature!==lastSignature||selected!==lastSelected;
  if(changed){
   const select=find('list');select.replaceChildren();for(const f of list){const option=doc.createElement('option');option.value=f.id;option.textContent=f.name;select.append(option);}select.value=selected??'';
   const value=current();find('form').hidden=!value;find('empty').hidden=!!value;select.hidden=!list.length;
   if(value){const position=getDisplayPosition(value);const values={...value,x:position[0],y:position[1],z:position[2]};for(const key of ['name',...numbers])if(force||doc.activeElement!==find(key))find(key).value=typeof values[key]==='number'?Number(values[key].toFixed(6)):values[key];find('wrap-width').hidden=find('wrap-depth').hidden=find('wrap-rotation').hidden=value.type!=='box';find('wrap-diameter').hidden=value.type!=='cylinder';}
   if(!value&&placing){placing=false;onPlace(null);}
   lastSignature=signature;lastSelected=selected;
  }
  renderLabels();syncBusy();return selected;
 }
 function setPlacement(value,{notify=true}={}){placing=!!value&&!!current();renderLabels();if(notify)onPlace(placing?selected:null);return placing;}
 function setSelected(value,{notify=true}={}){const next=records().some(f=>f.id===value)?value:null;if(next!==selected&&placing)setPlacement(false);selected=next;showMessage();refresh({force:true});if(notify)onSelect(selected);return selected;}
 async function change(list,selection,reason){
  if(busy()){showMessage(label('busy'),true);return false;}
  let next;try{next=validateFixtures(list);}catch(error){showMessage(label('invalid')+' '+errorText(error),true);return false;}
  pending=true;syncBusy();try{await onChange(next,{selectedId:selection,reason});selected=selection;report=null;renderReport();showMessage();refresh({force:true});onSelect(selected);return true;}catch(error){showMessage(errorText(error),true);return false;}finally{pending=false;syncBusy();}
 }
 async function add(type){
  if(records().length>=64){showMessage(label('limit'),true);return;}
  const stock=getStock(),min=stock?.min??[0,0,0],max=stock?.max??[60,40,10],size=type==='box'?20:10;
  const fixture={id:id(),name:label(type)+' '+(records().length+1),type,x:max[0]+size/2+7,y:(min[1]+max[1])/2,z:min[2],width:20,depth:10,height:15,diameter:10,rotation:0,clearance:2};
  await change([...records(),fixture],fixture.id,'add');
 }
 async function update(changedKey='position'){
  const previous=current();if(!previous)return false;
  const fixture={...previous,name:find('name').value.trim()};
  for(const key of numbers.filter(key=>!['x','y','z'].includes(key))){const text=find(key).value.trim();fixture[key]=text===''?NaN:Number(text);}
  if(['position','x','y','z'].includes(changedKey)){
   const displayed=['x','y','z'].map(key=>find(key).value.trim()===''?NaN:Number(find(key).value));
   [fixture.x,fixture.y,fixture.z]=fromDisplayPosition(fixture,displayed);
  }
  return change(records().map(f=>f.id===fixture.id?fixture:f),fixture.id,'edit');
 }
 find('add-box').onclick=()=>add('box');find('add-cylinder').onclick=()=>add('cylinder');
 find('list').onchange=()=>setSelected(find('list').value);
 find('form').onsubmit=event=>{event.preventDefault();return update();};
 for(const key of ['name',...numbers])find(key).onchange=()=>update(key);
 find('place').onclick=()=>{if(!busy())setPlacement(!placing);};
 find('duplicate').onclick=async()=>{const value=current();if(!value)return;if(records().length>=64){showMessage(label('limit'),true);return;}const duplicate={...value,id:id(),name:(value.name+' '+label('copy')).slice(0,80),x:value.x+(value.type==='box'?value.width:value.diameter)+2*value.clearance+5};await change([...records(),duplicate],duplicate.id,'duplicate');};
 find('remove').onclick=async()=>{if(!current())return;const list=records().filter(f=>f.id!==selected);setPlacement(false);await change(list,list[0]?.id??null,'remove');};
 find('check').onclick=async()=>{if(busy())return;showMessage();try{await onCheck();}catch(error){showMessage(errorText(error),true);}};
 const unsubscribe=subscribeLanguage(()=>refresh({force:true}));refresh({force:true});
 return {element:root,refresh,setSelected,getSelected:()=>selected,setPlacement,setReport:value=>{report=value??null;renderReport();},destroy:unsubscribe};
}
