// Only loaded with the optional indexed A modules. Gear and angles live in
// the machine snapshot. Stock size, manual sweep and clearance live in setup.
const words={
 jaw:['castanha','jaw','mordaza','Spannbacke','griffa','mors'],
 drill:['broca','drill','broca','Bohrer','punta','foret'],
 chuck:['placa','chuck','plato','Spannfutter','mandrino','mandrin'],
 jaws:['castanhas','jaws','mordazas','Spannbacken','griffe','mors'],
 tailstock:['contraponto','tailstock','contrapunto','Reitstock','contropunta','poupée mobile'],
 tip:['ponta do contraponto','tailstock centre','punta del contrapunto','Reitstockspitze','punta della contropunta','pointe de la poupée mobile'],
 cutter:['fresa','cutter','fresa','Fräser','fresa','fraise'],
 holder:['porta-ferramenta','holder','portaherramientas','Werkzeughalter','portautensile','porte-outil'],
 shank:['haste','shank','vástago','Schaft','gambo','queue'],
 reach:['projeção da ferramenta','tool stickout','salida de la herramienta','Ausspannlänge','sporgenza utensile','sortie outil'],
 unknown:['Informe as dimensões em falta','Enter missing dimensions','Indique las medidas que faltan','Fehlende Maße eingeben','Inserire le misure mancanti','Renseignez les dimensions manquantes'],
 invalid:['Não foi possível verificar o percurso completo. Exportação bloqueada.','The full path could not be verified. Export blocked.','No se pudo verificar todo el recorrido. Exportación bloqueada.','Bahnprüfung unvollständig. Export gesperrt.','Verifica percorso incompleta. Esportazione bloccata.','Vérification du parcours incomplète. Export bloqué.'],
 unsafe:['Retração insuficiente para girar.','Not enough clearance to index.','Altura insuficiente para girar.','Zu wenig Freiraum zum Drehen.','Altezza insufficiente per ruotare.','Dégagement insuffisant pour tourner.'],
 collision:['Risco de colisão','Collision risk','Riesgo de colisión','Kollisionsgefahr','Rischio di collisione','Risque de collision'],
 disabled:['Mantenha o eixo A habilitado nesta montagem.','Keep A enabled for this setup.','Mantenga A habilitado para este montaje.','A für diese Aufspannung aktiviert lassen.','Tenere attivo A per questo staffaggio.','Gardez A actif pour ce montage.'],
 travel:['Fora do curso de A','Outside A travel','Fuera del recorrido de A','Außerhalb des A-Verfahrwegs','Oltre la corsa di A','Hors course de A'],
 grip:['As castanhas invadem o bloco ou se sobrepõem. Confira a abertura, a largura, a fase e o comprimento.','Jaws overlap the blank or each other. Check opening, width, phase and length.','Las mordazas invaden el bloque o se solapan. Revise apertura, ancho, fase y longitud.','Spannbacken überlappen das Rohteil oder einander. Öffnung, Breite, Phase und Länge prüfen.','Le griffe si sovrappongono al grezzo o tra loro. Verificare apertura, larghezza, fase e lunghezza.','Les mors se chevauchent ou pénètrent dans le brut. Vérifiez ouverture, largeur, phase et longueur.'],
 gap:['Há castanhas sem contato com o bloco. Confira a fixação.','Some jaws do not touch the stock. Check clamping.','Hay mordazas sin contacto con el bloque. Revise la sujeción.','Nicht alle Backen berühren das Rohteil. Spannung prüfen.','Alcune griffe non toccano il grezzo. Verificare il serraggio.','Certains mors ne touchent pas le brut. Vérifiez le serrage.'],
 manual:['Só o raio manual protege o giro. Cadastre os dispositivos em Máquina para verificar colisões no corte.','Only the manual radius protects indexing. Add workholding under Machine for cutting checks.','Solo el radio manual protege el giro. Añada dispositivos en Máquina para verificar colisiones de corte.','Nur der manuelle Radius schützt beim Drehen. Für Schnittprüfungen Spannmittel unter Maschine erfassen.','Solo il raggio manuale protegge la rotazione. Aggiungere gli elementi in Macchina per controllare i tagli.','Seul le rayon manuel protège la rotation. Ajoutez les bridages dans Machine pour vérifier les coupes.'],
 envelope:['Raio de giro','Sweep radius','Radio de giro','Schwenkradius','Raggio di rotazione','Rayon de rotation'],
 hardware:['Verificação limitada aos dispositivos cadastrados. Confira o curso Z e a fixação real.','Only registered hardware is checked. Check Z travel and actual clamping.','Solo se verifican los elementos registrados. Compruebe recorrido Z y sujeción real.','Nur erfasste Spannmittel werden geprüft. Z-Verfahrweg und reale Spannung prüfen.','Controllo limitato ai dispositivi registrati. Verificare la corsa Z e il serraggio reale.','Seuls les éléments enregistrés sont vérifiés. Vérifiez la course Z et le serrage réel.'],
 limited:['Avanço limitado pela máquina','Feed capped by machine','Avance limitado por la máquina','Vorschub durch Maschine begrenzt','Avanzamento limitato dalla macchina','Avance limitée par la machine'],
 verified:['Sem interferência detectada','No interference detected','Sin interferencias detectadas','Keine Kollision erkannt','Nessuna interferenza rilevata','Aucune interférence détectée'],
 timing:['Giro desde A0° com aceleração estimada.','Indexing from A0° with estimated acceleration.','Giro desde A0° con aceleración estimada.','Drehung ab A0° mit geschätzter Beschleunigung.','Rotazione da A0° con accelerazione stimata.','Rotation depuis A0° avec accélération estimée.']
};
export function rotaryGuardText(key,lang){
 const list=words[key];
 return list?.[['pt','en','es','de','it','fr'].indexOf(lang)]??list?.[1]??'';
}
export function rotaryHitText(t,hit){
 const where=Number.isFinite(hit.angle)?' · A'+hit.angle+'°':'';
 const part=hit.jaw?t('jaw')+' '+hit.jaw:t(hit.part),tool=t(hit.tool==='cutter'&&hit.drill?'drill':hit.tool);
 const text=hit.kind==='collision'&&part&&tool?t('collision')+' · '+tool+' × '+part:
  hit.kind==='unknown'&&tool?t('unknown')+' · '+tool:hit.kind==='unsafe'?t('unsafe'):t('invalid');
 return text+where;
}
export function checkAxisTravel(a,angle,t){
 if(a&&(angle<a.minAngle||angle>a.maxAngle))throw Error(t('travel')+' · A'+angle+'° ('+a.minAngle+'° … '+a.maxAngle+'°)');
}
// Opening is measured across flats. At A0° test separating axes of both
// rectangles. The stock and jaws stay rigidly connected at all subsequent A.
export function rotaryGrip(config,a,t){
 const j=a?.jaws;
 if(!j)return;
 const r=j.gripDiameter/2,w=j.width/2;
 if(j.depth>config.length||w>r*Math.tan(Math.PI/j.count)+1e-7)throw Error(t('grip'));
 let gap=false;
 for(let i=0;i<j.count;i++){
  const angle=(j.phase+i*360/j.count)*Math.PI/180;
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),y=config.width/2,z=config.height/2;
  const separation=config.shape==='cylinder'?r-y:Math.max(r-y*c-z*s,r*c-w*s-y,r*s-w*c-z);
  if(separation< -1e-7)throw Error(t('grip'));
  gap||=separation>1e-6;
 }
 return gap?t('gap'):'';
}

export function guardRotarySetup(config,machine,kit,t){
 const a=machine?.rotaryA,fixtureRadius=Math.max(config.fixtureRadius,kit.rotaryFixtureRadius(a));
 const effective={...config,fixtureRadius};
 const sweepRadius=kit.sweptRadius(effective);
 const degreesPerMinute=Math.min(config.degreesPerMinute,a?.maxFeed??Infinity);
 const hardware=!!(a?.chuck||a?.tailstock);
 const gap=rotaryGrip(config,a,t);
 const parts=['chuck','jaws','tip','tailstock'].filter(k=>a?.[k]||k==='tip'&&a?.tailstock).map(t);
 const note=[a&&machine.name,parts.join(' · '),t('envelope')+' '+(Math.ceil(sweepRadius*1000)/1000)+' mm',
  a&&'A '+a.minAngle+'° … '+a.maxAngle+'°',degreesPerMinute<config.degreesPerMinute&&t('limited')+' · '+degreesPerMinute+' °/min',
  gap,t(hardware?'hardware':'manual')].filter(Boolean).join(' · ');
 return {hardware,effective,note,sweepRadius,degreesPerMinute,acceleration:a?.acceleration,axis:a,
  angle(value){checkAxisTravel(a,value,t);},
  verify(sequence,engine){
   if(!hardware)return;
   const hit=kit.checkRotaryCollisions(sequence,config,machine,engine);
   if(hit){
    hit.drill=sequence.groups.flatMap(g=>g.program.operations?.map(e=>e.result)??[g.program])[hit.index-1]?.p.tool==='drill';
    throw Object.assign(Error(rotaryHitText(t,hit)),{rotaryHit:hit});
   }
  }
 };
}
