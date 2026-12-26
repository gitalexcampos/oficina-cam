import {getLanguage} from '../i18n/i18n.js';
import {getDesktop} from './desktop.js';

const labels={
 en:['Local NC review','Blocked. Check measured zero, tool offsets, travel, workholding, tool change and first and last moves. Simulation cannot confirm the physical setup.','Reach','Minimum clearance estimate','Stock left','Gouge','Close','Refuse','Operator name','I verified the setup, offsets, tools, movements and program.','Authorize and save once','Program','Support'],
 pt:['Revisão local do NC','Bloqueado. Confira zero medido, corretores, curso, fixação, troca e movimentos inicial e final. A simulação não confirma a montagem física.','Alcance','Folga mínima estimada','Sobra','Sobrecorte','Fechar','Recusar','Nome do responsável','Conferi a montagem, os corretores, as ferramentas, os movimentos e o programa.','Autorizar e gravar uma vez','Programa','Apoio'],
 es:['Revisión local de NC','Bloqueado. Compruebe cero medido, correctores, recorrido, fijación, cambio y movimientos inicial y final. La simulación no confirma el montaje físico.','Alcance','Holgura mínima estimada','Sobrante','Sobrecorte','Cerrar','Rechazar','Nombre del responsable','He comprobado montaje, correctores, herramientas, movimientos y programa.','Autorizar y guardar una vez','Programa','Apoyo'],
 de:['Lokale NC-Prüfung','Gesperrt. Nullpunkt, Korrekturen, Verfahrweg, Aufspannung, Werkzeugwechsel und erste und letzte Bewegung prüfen. Die Simulation bestätigt den realen Aufbau nicht.','Reichweite','Geschätzter Mindestabstand','Restmaterial','Übermaßabtrag','Schließen','Ablehnen','Name des Bedieners','Aufbau, Korrekturen, Werkzeuge, Bewegungen und Programm geprüft.','Einmal freigeben und speichern','Programm','Auflage'],
 it:['Revisione NC locale','Bloccato. Verificare zero, correttori, corsa, fissaggio, cambio e movimenti iniziale e finale. La simulazione non conferma il montaggio fisico.','Portata','Distanza minima stimata','Residuo','Sovrataglio','Chiudi','Rifiuta','Nome operatore','Ho verificato montaggio, correttori, utensili, movimenti e programma.','Autorizza e salva una volta','Programma','Appoggio'],
 fr:['Contrôle NC local','Bloqué. Vérifier zéro mesuré, correcteurs, course, bridage, changement et mouvements initial et final. La simulation ne confirme pas le montage réel.','Portée','Jeu minimal estimé','Reste','Surcoupe','Fermer','Refuser','Nom du responsable','J’ai vérifié montage, correcteurs, outils, mouvements et programme.','Autoriser et enregistrer une fois','Programme','Appui'],
 ru:['Локальная проверка УП','Заблокировано. Проверьте ноль, коррекции, ход, зажим, смену инструмента, первое и последнее движения. Симуляция не подтверждает реальный монтаж.','Вылет','Оценка минимального зазора','Остаток','Зарез','Закрыть','Отказать','Имя оператора','Я проверил установку, коррекции, инструменты, движения и программу.','Разрешить и сохранить один раз','Программа','Опора'],
 tr:['Yerel NC incelemesi','Engellendi. Sıfırı, telafileri, hareket sınırlarını, bağlamayı, takım değişimini, ilk ve son hareketi kontrol edin. Simülasyon fiziksel kurulumu doğrulamaz.','Erişim','Tahmini en düşük boşluk','Kalan','Fazla kesim','Kapat','Reddet','Operatör adı','Kurulumu, telafileri, takımları, hareketleri ve programı kontrol ettim.','Bir kez onayla ve kaydet','Program','Destek']
};

const groups={
 en:['Zero, travel and spindle','Tools and workholding','Approach, changes and return','Stock and accuracy','Program and evidence','Details by line'],
 pt:['Zero, curso e rotação','Ferramentas e fixação','Aproximação, trocas e retorno','Estoque e precisão','Programa e evidências','Detalhes por linha'],
 es:['Cero, recorrido y giro','Herramientas y fijación','Aproximación, cambios y retorno','Material y precisión','Programa y evidencias','Detalles por línea'],
 de:['Nullpunkt, Verfahrweg und Drehzahl','Werkzeuge und Aufspannung','Anfahrt, Wechsel und Rückkehr','Material und Genauigkeit','Programm und Nachweise','Zeilendetails'],
 it:['Zero, corsa e giri','Utensili e fissaggio','Avvicinamento, cambi e ritorno','Grezzo e precisione','Programma e verifiche','Dettagli per riga'],
 fr:['Zéro, course et broche','Outils et bridage','Approche, changements et retour','Brut et précision','Programme et contrôles','Détails par ligne'],
 ru:['Ноль, ход и шпиндель','Инструменты и зажим','Подвод, смена и возврат','Заготовка и точность','Программа и проверки','По строкам'],
 tr:['Sıfır, hareket ve mil','Takımlar ve bağlama','Yaklaşım, değişim ve dönüş','Stok ve hassasiyet','Program ve kanıtlar','Satır ayrıntıları']
};
function groupIndex(code){
 if(/ZERO|MACHINE|TRAVEL|SPINDLE/.test(code))return 0;
 if(/CHANGE|POSITION|APPROACH|RETURN|CONTROLLER|DWELL/.test(code))return 2;
 if(/TOOL|FIXTURE|SHANK|HOLDER|REACH|CONTACT|SUPPORT|CUTTING/.test(code))return 1;
 if(/GRID|STOCK|DESIGN|GOUGE/.test(code))return 3;
 return 4;
}

// Desktop only. A cancelled picker cannot fall through to a web download.
export function pickRelease(){
 return getDesktop().pick('gcode',true,'P01-mach3.tap');
}
export function recordRelease(row){
 const key='oficina-cam.local-nc-audit.v1';
 const prior=JSON.parse(localStorage.getItem(key)??'[]');
 localStorage.setItem(key,JSON.stringify([...prior.slice(-199),row]));
}

// Render only visible lines. No selectable program, download URL, copy
// command, editor, printable text or access via the 3D capture surface.
function programView(doc,program,signal){
 const lines=program.split('\n'),box=doc.createElement('div'),range=doc.createElement('div'),canvas=doc.createElement('canvas');
 box.tabIndex=0;box.style.cssText='height:180px;overflow:auto;background:#101a24;user-select:none';
 range.style.height=Math.max(180,lines.length*18)+'px';
 canvas.width=Math.min(4096,Math.max(560,lines.reduce((n,s)=>Math.max(n,s.length),0)*9+75));
 canvas.height=180;
 // The main viewport stylesheet sets every canvas to 100% × 100%.
 canvas.style.cssText='display:block;position:sticky;top:0;height:180px;width:'+canvas.width+'px;touch-action:auto';
 const ctx=canvas.getContext('2d');
 function paint(){
  ctx.clearRect(0,0,canvas.width,180);
  ctx.font='13px monospace';ctx.fillStyle='#d8eaf6';
  const start=Math.min(Math.max(0,lines.length-10),Math.floor(box.scrollTop/18));
  for(let i=start;i<Math.min(start+10,lines.length);i++)ctx.fillText(String(i+1).padStart(5)+'  '+lines[i],6,(i-start)*18+14);
 }
 box.onscroll=paint;box.oncontextmenu=e=>e.preventDefault();
 signal.addEventListener('abort',()=>{canvas.width=0;lines.length=0;},{once:true});
 range.append(canvas);box.append(range);paint();
 return box;
}

export function reviewRelease(doc,review,signal){
 if(signal.aborted||doc.getElementById('mcp-release-review'))throw Error();
 const [title,warning,reach,clearance,stock,gouge,close,deny,author,verified,save,program,support]=labels[getLanguage()]??labels.en;
 const {audit,fabrication:f,checks,summary,sequence,blocked}=review;
 const make=(tag,text='')=>{const node=doc.createElement(tag);node.textContent=text;return node;};
 const dialog=make('dialog'),dismiss=make('button',blocked?close:deny);
 dialog.id='mcp-release-review';dialog.setAttribute('data-i18n-skip','');dialog.setAttribute('aria-label',title);
 dialog.style.cssText='width:min(710px,88vw);max-height:86vh;overflow:auto;overflow-wrap:anywhere;color:#f4f7fb;background:#202b37;border:1px solid #86c8ed;padding:20px;line-height:1.45';
 dismiss.id='mcp-release-refuse';dismiss.autofocus=true;
 dialog.append(make('strong','P01 · '+title+' · R'+audit.revision),make('div',review.modelName+' · '+review.bodyId+' · '+review.machineName),
  make('div',audit.post+' · G54 · X+ · Z+ · '+f.stock.size.join(' × ')+' mm · '+f.stock.material),
  make('div',support+' · '+f.support.id+' · Z '+f.support.top+' mm · ≤ '+f.support.maxPenetration+' mm'));
 const size=x=>Number.isFinite(x)?x.toFixed(3):'—';
 for(const [i,n] of sequence.entries()){
  const t=f.tools.find(t=>t.toolNumber===n);
  dialog.append(make('div',[(i+1)+' · '+(i?'4 × Ø5':'44 × 24 · R6 · Z −4'),'T'+n,t.assemblyId,
   reach+' '+size(t.reach)+' mm',clearance+' '+size(checks[i].clearanceMm)+' mm'].join(' · ')));
 }
 dialog.append(make('div',stock+' '+size(summary.remainingMm3)+' mm³ · '+gouge+' '+size(summary.gougeMm3)+' mm³'));
 const groupNames=groups[getLanguage()]??groups.en,details=make('details');
 const summaryNode=make('summary',groupNames[5]+' · '+review.findings.length);
 summaryNode.style.cssText='cursor:pointer;padding:6px 0;color:#ade0ff';
 details.append(summaryNode);
 if(blocked){
  const note=make('p',warning);note.style.color='#ffd090';
  const counts=[0,0,0,0,0],warnings=make('div');
  warnings.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 16px';
  for(const code of review.blockers)counts[groupIndex(code)]++;
  counts.forEach((n,i)=>{if(n)warnings.append(make('div',groupNames[i]+' · '+n));});
  const rows=review.findings.slice().sort((a,b)=>a.line-b.line);
  const missing=review.blockers.filter(code=>!rows.some(row=>row.code===code));
  const issues=make('pre',[...rows.map(({code,line,operationId})=>'L'+line+' · OP '+operationId+' · '+code),...missing].join('\n'));
  issues.style.cssText='padding:8px;max-height:140px;overflow:auto;background:#14202a';
  dialog.append(note,warnings);details.append(issues);
 }
 details.append(make('div',audit.projectId+' · '+audit.setupId),make('div',audit.reportId));
 if(review.sha256)details.append(make('small','SHA-256 · '+review.sha256));
 dialog.append(details);
 if(review.program)dialog.append(make('strong',program),programView(doc,review.program,signal));
 dialog.append(make('small',new Date(review.expiresAt).toLocaleString()),make('hr'),dismiss);
 return new Promise(resolve=>{
  function finish(decision){
   signal.removeEventListener('abort',cancel);dialog.remove();resolve(decision);
  }
  function cancel(){finish(null);}
  dialog.oncancel=dialog.onclose=dismiss.onclick=cancel;
  if(!blocked&&review.program){
   const name=make('input'),checkbox=make('input'),label=make('label',verified),accept=make('button',save);
   checkbox.type='checkbox';name.placeholder=author;name.maxLength=80;
   label.prepend(checkbox);accept.disabled=true;
   let deliberate=false;
   name.oninput=()=>{deliberate=false;checkbox.checked=false;accept.disabled=true;};
   checkbox.onchange=e=>{deliberate=e.isTrusted&&checkbox.checked;accept.disabled=!deliberate||!name.value.trim();};
   accept.onclick=e=>{
    if(e.isTrusted&&dialog.open&&deliberate&&checkbox.checked&&name.value.trim())
     finish({approved:true,operator:name.value.trim()});
   };
   dialog.append(name,label,accept);
  }
  signal.addEventListener('abort',cancel,{once:true});
  try{doc.body.append(dialog);dialog.showModal();dismiss.focus({preventScroll:true});dialog.scrollTop=0;}catch{cancel();}
 });
}
