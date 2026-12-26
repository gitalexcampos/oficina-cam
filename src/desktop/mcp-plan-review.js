import {getLanguage} from '../i18n/i18n.js';

const labels={
 pl:['Sprawdź projekt P01','Utwórz nową kartę i zachowaj bieżącą','Dodaj do pustej karty','Kieszeń','Otwory przelotowe','Płyta ofiarna','Sprawdź mocowanie, wymianę narzędzia, zakresy ruchu maszyny i limity obrotów wrzeciona. Przed obróbką wykonaj symulację. Akceptacja dodaje tylko projekt. Wydanie programu NC pozostaje zablokowane.','Odrzuć','Zaakceptuj projekt'],
 pt:['Revisar projeto P01','Criar outra aba e manter a atual','Adicionar à aba vazia','Bolsão','Furos passantes','Apoio sacrificial','Confira a fixação, a troca de ferramenta, os cursos e a rotação da máquina. Simule antes de usinar. Este aceite incorpora apenas o projeto, sem liberar NC.','Recusar','Incorporar projeto'],
 en:['Review P01 project','Create a new tab and keep the current one','Add to the empty tab','Pocket','Through holes','Sacrificial support','Check workholding, tool change, machine travel and spindle limits. Simulate before machining. Acceptance adds the project only. NC release remains disabled.','Decline','Accept project'],
 es:['Revisar proyecto P01','Crear otra pestaña y conservar la actual','Añadir a la pestaña vacía','Cajera','Taladros pasantes','Apoyo sacrificial','Compruebe la fijación, el cambio de herramienta, los recorridos y el husillo. Simule antes de mecanizar. La aceptación solo incorpora el proyecto, sin autorizar NC.','Rechazar','Incorporar proyecto'],
 de:['Projekt P01 prüfen','Neuen Tab anlegen und aktuellen behalten','Zum leeren Tab hinzufügen','Tasche','Durchgangsbohrungen','Opferplatte','Aufspannung, Werkzeugwechsel, Verfahrwege und Spindeldrehzahl prüfen. Vor der Bearbeitung simulieren. Nur das Projekt wird übernommen. Keine NC-Freigabe.','Ablehnen','Projekt übernehmen'],
 it:['Verifica progetto P01','Crea una scheda e mantieni quella attuale','Aggiungi alla scheda vuota','Tasca','Fori passanti','Supporto sacrificale','Controlla staffaggio, cambio utensile, corse e velocità del mandrino. Simula prima della lavorazione. Solo il progetto verrà acquisito, senza autorizzazione NC.','Rifiuta','Accetta progetto'],
 fr:['Vérifier le projet P01','Créer un onglet et garder l’onglet actuel','Ajouter à l’onglet vide','Poche','Perçages traversants','Support sacrificiel','Vérifiez le bridage, le changement d’outil, les courses et la broche. Simulez avant usinage. Seul le projet sera intégré, sans autorisation NC.','Refuser','Accepter le projet'],
 ru:['Проверить проект P01','Создать вкладку и сохранить текущую','Добавить в пустую вкладку','Карман','Сквозные отверстия','Жертвенная подложка','Проверьте крепление, смену инструмента, ход осей и обороты шпинделя. Выполните симуляцию до обработки. Подтверждается только проект, без разрешения на выпуск УП.','Отклонить','Принять проект'],
 tr:['P01 projesini inceleyin','Yeni sekme oluştur ve geçerli sekmeyi koru','Boş sekmeye ekle','Cep','Boydan boya delikler','Kurban plaka','Bağlamayı, takım değişimini, eksen hareketlerini ve iş mili devrini kontrol edin. İşlemeden önce simülasyon yapın. Yalnızca proje kabul edilir. NC izni verilmez.','Reddet','Projeyi kabul et']
};

const contextLabels={
 pl:['G54 w lewym dolnym rogu górnej powierzchni','Projekt źródłowy','Konfiguracja','Plan','Model','Bryła'],
 pt:['G54 no canto inferior esquerdo da face superior','Projeto de origem','Configuração','Plano','Modelo','Corpo'],
 en:['G54 at the lower left of the top face','Source project','Setup','Plan','Model','Body'],
 es:['G54 en la esquina inferior izquierda de la cara superior','Proyecto de origen','Configuración','Plan','Modelo','Cuerpo'],
 de:['G54 unten links auf der Oberseite','Ausgangsprojekt','Aufspannung','Plan','Modell','Körper'],
 it:['G54 in basso a sinistra sulla faccia superiore','Progetto di origine','Configurazione','Piano','Modello','Corpo'],
 fr:['G54 en bas à gauche de la face supérieure','Projet source','Montage','Plan','Modèle','Corps'],
 ru:['G54 в левом нижнем углу верхней грани','Исходный проект','Установ','План','Модель','Тело'],
 tr:['Üst yüzün sol alt köşesinde G54','Kaynak proje','Kurulum','Plan','Model','Gövde']
};

export function reviewDraft(doc,review,signal){
 if(signal.aborted||doc.getElementById('mcpPlanReview'))return false;
 const [title,create,add,pocket,holes,support,risk,decline,accept]=labels[getLanguage()]??labels.en;
 const [origin,project,setup,plan,model,body]=contextLabels[getLanguage()]??contextLabels.en;
 const make=(tag,label)=>{const node=doc.createElement(tag);node.textContent=label;return node;};
 const dialog=make('dialog',''),deny=make('button',decline),approve=make('button',accept);
 dialog.id='mcpPlanReview';dialog.setAttribute('data-i18n-skip','');dialog.setAttribute('aria-label',title);
 dialog.style.cssText='width:min(560px,85vw);max-height:85vh;color:#f4f7fb;background:#202b37;border:1px solid #86c8ed;padding:20px;overflow-wrap:anywhere';
 const {newProject,projectId,projectName,baseRevision,draftRevision,operations,stock,diff}=review;
 const {materialId,machineId,postId}=diff.resources;
 const details=make('details',''),heading=make('strong','MCP · '+title);
 heading.style.cssText='font-size:17px';
 details.style.cssText='color:#bccfdf;line-height:1.6;margin:10px 0';
 details.append(make('summary',[projectName,'R'+baseRevision,'→ P01 R'+draftRevision].join(' · ')));
 for(const [label,value] of [[project,projectId],[setup,review.setupId],[model,review.modelId],[plan,review.planId]])
  details.append(make('div',label+' · '+value));
 dialog.append(heading,make('p',newProject?create:add),details,
  make('strong',[review.modelName,body+' '+review.bodyId,stock.join(' × ')+' mm',materialId].join(' · ')),
  make('p',origin+' · +Z'),make('p',[review.machineName??machineId,postId].join(' · ')));
 for(const [i,row] of operations.entries()){
  const p=row.parameters;
  const block=make('div',''),tool='T'+row.toolNumber;
  block.style.cssText='display:grid;gap:4px;background:#17232d;padding:10px 12px;border-radius:5px;margin:6px 0';
  block.append(make('strong','+ '+(i+1)+' · '+(i?holes+' × 4 · Ø5':pocket+' · 44 × 24 · R6')+' mm'),
   make('span',[tool,...(tool===row.toolId?[]:[row.toolId]),row.assemblyId,row.presetId,'Ø'+p.diameter+' mm',
    p.feed+' mm/min',p.rpm+' rpm','Z '+(i?p.limitBottomOffset:-4)+' mm'].join(' · ')));
  dialog.append(block);
 }
 const limits=review.support;
 dialog.append(make('p',support+' · '+limits.id+' · Z '+limits.top+' mm · ≤ '+limits.maxPenetration+' mm'),make('p',risk));
 deny.id='mcpPlanDecline';approve.id='mcpPlanAccept';
 deny.autofocus=true;approve.type=deny.type='button';
 const actions=make('div','');
 actions.style.cssText='display:flex;justify-content:flex-end;flex-wrap:wrap;gap:12px;padding-top:8px';
 deny.style.margin=approve.style.margin='0';
 approve.style.cssText='margin:0;padding:10px 16px;background:#86c8ed;color:#142232;font-weight:600';
 actions.append(deny,approve);dialog.append(actions);doc.body.append(dialog);
 return new Promise(resolve=>{
  function finish(ok){signal.removeEventListener('abort',close);dialog.remove();resolve(ok&&!signal.aborted);}
  function close(){finish(false);}
  dialog.oncancel=dialog.onclose=deny.onclick=close;
  approve.onclick=event=>{if(event.isTrusted===true&&dialog.open)finish(true);};
  signal.addEventListener('abort',close,{once:true});
  try{dialog.showModal();deny.focus();}catch{close();}
 });
}
