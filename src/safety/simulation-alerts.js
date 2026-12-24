import {toWork} from '../cam/engine.js';
import {getLanguage,INTERFACE_LANGUAGES} from '../i18n/i18n.js';

// Keep variable fixture names, coordinates and angles out of DOM translation.
const strings={
 transparent:['Porta-ferramentas translúcido','Translucent holder','Portaherramientas translúcido','Transparenter Halter','Portautensile traslucido','Porte-outil translucide','Полупрозрачный держатель',"Yarı saydam takım tutucu","Półprzezroczysta oprawka"],
 normal:['Sem alerta no trecho','No alert on this move','Sin alertas en el tramo','Keine Warnung im Abschnitt','Nessun avviso nel tratto','Aucune alerte sur ce trajet','На участке нет предупреждений',"Bu harekette uyarı yok","Brak alertu na odcinku"],
 near:['Proximidade','Close approach','Proximidad','Annäherung','Vicinanza','Proximité','Сближение',"Yakın geçiş","Zbliżenie"],
 collision:['Possível colisão','Possible collision','Posible colisión','Mögliche Kollision','Possibile collisione','Collision possible','Возможное столкновение',"Olası çarpışma","Możliwa kolizja"],
 margin:['Limite de segurança','Safety limit','Límite de seguridad','Sicherheitsgrenze','Limite di sicurezza','Limite de sécurité','Предел безопасности',"Emniyet sınırı","Limit bezpieczeństwa"],
 pause:['Pausa automática','Auto-paused','Pausa automática','Automatisch pausiert','Pausa automatica','Pause automatique','Автопауза',"Otomatik duraklatıldı","Automatyczne wstrzymanie"],
 resume:['Continuar simulação','Resume simulation','Continuar simulación','Simulation fortsetzen','Riprendi simulazione','Reprendre la simulation','Продолжить симуляцию',"Simülasyonu sürdür","Kontynuuj symulację"],
 missing:['Verificação parcial. Falta informar','Partial check. Missing','Verificación parcial. Falta','Teilprüfung. Fehlend','Verifica parziale. Manca','Contrôle partiel. Manque','Неполная проверка. Не задано',"Kısmi kontrol. Eksik bileşenler","Weryfikacja częściowa. Nie podano"],
 cutter:['Fresa','Cutter','Fresa','Fräser','Fresa','Fraise','Фреза',"Kesici","Frez"],
 body:['Corpo da fresa','Cutter body','Cuerpo de la fresa','Fräserkörper','Corpo della fresa','Corps de fraise','Корпус фрезы',"Kesici gövdesi","Korpus frezu"],
 bearing:['Rolamento','Bearing','Rodamiento','Kugellager','Cuscinetto','Roulement','Подшипник',"Rulman","Łożysko"],
 neck:['Pescoço','Neck','Cuello','Hals','Collo','Col','Шейка',"Boyun","Szyjka"],
 shank:['Haste','Shank','Mango','Schaft','Gambo','Queue','Хвостовик',"Sap","Chwyt"],
 holder:['Porta-ferramentas','Holder','Portaherramientas','Halter','Portautensile','Porte-outil','Держатель',"Tutucu","Oprawka"],
 reach:['Balanço','Stickout','Voladizo','Auskraglänge','Sporgenza','Sortie d’outil','Вылет',"Takım çıkıntısı","Wysięg"],
 stock:['Material restante','Remaining stock','Material restante','Restmaterial','Materiale residuo','Matière restante','Остаток заготовки',"Kalan malzeme","Pozostały materiał"],
 chuck:['Placa','Chuck','Plato','Spannfutter','Mandrino','Mandrin','Патрон',"Ayna","Uchwyt"],
 jaws:['Castanhas','Jaws','Mordazas','Spannbacken','Griffe','Mors','Кулачки',"Ayna ayakları","Szczęki"],
 tailstock:['Contraponto','Tailstock','Contrapunto','Reitstock','Contropunta','Contre-pointe','Задняя бабка',"Gezer punta","Konik"],
 tip:['Ponta do contraponto','Tailstock tip','Punta del contrapunto','Reitstockspitze','Punta della contropunta','Pointe de contre-pointe','Центр задней бабки',"Punta ucu","Kieł konika"],
 fixture:['Fixador','Fixture','Fijación','Spannmittel','Fissaggio','Bridage','Крепление',"Bağlama elemanı","Mocowanie"],
 scope:['Alerta a 1 mm do limite. O material é verificado na resolução e na área simuladas. Apenas componentes cadastrados.','Warn within 1 mm of the limit. Stock checks use the simulated resolution and area. Only configured components are included.','Aviso a 1 mm del límite. El material se verifica en el área y la resolución simuladas. Solo componentes configurados.','Warnung 1 mm vor dem Grenzwert. Materialprüfung im simulierten Bereich und Raster. Nur eingetragene Komponenten.','Avviso a 1 mm dal limite. Verifica del materiale alla risoluzione e nell’area simulate. Solo componenti configurati.','Alerte à 1 mm de la limite. Matière contrôlée dans la zone et à la résolution simulées. Composants configurés uniquement.','Предупреждение за 1 мм до предела. Проверка материала в области моделирования с заданным разрешением. Только заданные компоненты.',"Sınıra 1 mm kaldığında uyar. Malzeme kontrollerinde simülasyonun çözünürlüğü ve alanı kullanılır. Yalnızca tanımlanmış bileşenler dahildir.","Alert 1 mm przed limitem. Materiał jest sprawdzany w symulowanej rozdzielczości i obszarze. Tylko zapisane komponenty."]
};
export function simulationAlertStyle(sim){
 const safety=sim.safety,hit=safety.event;
 return {component:hit?.component,level:hit?hit.collision?'collision':'near':safety.tool(sim.currentParameters).missing.length?'unknown':'normal'};
}
export function updateSimulationAlert(sim,doc){
 const get=id=>doc.getElementById(id),panel=get('sim-safety');
 if(!panel)return;
 const safety=sim?.safety,banner=get('sim-contact');
 banner.hidden=!safety?.event||get('sim-timeline').hidden;
 panel.hidden=!safety;
 if(!safety)return;
 const lang=INTERFACE_LANGUAGES.indexOf(getLanguage()),t=k=>strings[k]?.[lang]??strings[k]?.[1]??k;
 const set=(id,value)=>{const el=get(id);if(el.textContent!==value)el.textContent=value;};
 const {level}=simulationAlertStyle(sim),hit=safety.event;
 const {missing,mounted:p}=safety.tool(sim.currentParameters);
 if(panel.dataset.level!==level)panel.dataset.level=level;
 const header=level==='unknown'?'':level==='collision'?(safety.paused?t('pause')+' · ':'')+t(hit.conservative?'margin':'collision'):t(level);
 set('sim-alert-title',header);
 const pair=hit?t(hit.component)+' / '+(hit.name||t(hit.obstacle))+(hit.jaw?' '+hit.jaw:''):'';

 let position='';
 if(hit?.collision){
  const local=toWork(sim.position,sim.result.origin);
  const xyz=sim.machinePoint?sim.machinePoint(local):local;
  position=xyz.map((v,i)=>'XYZ'[i]+v.toFixed(2)).join(' ');
  if(sim.indexed)position+=(sim.options?.machine?.rotaryA?.orientation==='B'?' B':' A')+sim.angle.toFixed(2)+'°';
 }
 if(!banner.hidden){
  if(banner.dataset.level!==level)banner.dataset.level=level;
  set('sim-contact',header+' · '+pair);
 }
 set('sim-alert-hit',[pair,position].filter(Boolean).join(' · '));
 set('sim-alert-missing',missing.length?t('missing')+' '+missing.map(t).join(', '):'');
 set('sim-alert-option',t('transparent')+(p.holderDiameter&&p.holderLength&&p.reach?' · Ø'+p.holderDiameter+' × '+p.holderLength+' mm':''));
 get('sim-transparent').disabled=missing.includes('holder')||!get('sim-show-tool').checked;
 if(panel.title!==t('scope'))panel.title=t('scope');
 set('sim-alert-scope',t('scope'));
 if(safety.paused)set('sim-play','▶ '+t('resume'));
}
