import {reviewRelease,recordRelease,pickRelease} from './mcp-release-review.js';
import {reviewDraft} from './mcp-plan-review.js';
import {createInputDraftHost} from '../application/input-draft.js';
import {inputFailure} from '../application/input-jobs.js';
import {importCADInWorker} from '../importers/model-import.js';
import {getLanguage} from '../i18n/i18n.js';
import {desktopXYZQualifications} from './mcp-xyz-policy.js';

const labels={
 pt:['Escolha o modelo para este rascunho MCP. O cliente poderá receber medidas e resumos.','Perfil local opcional (JSON)','Conferi as medidas, o apoio, as ferramentas e os parâmetros deste perfil para esta peça.','Cancelar','Usar no rascunho'],
 en:['Choose a model for this MCP draft. The client may receive measurements and summaries.','Optional local profile (JSON)','I reviewed the measurements, support, tools and settings in this profile for this part.','Cancel','Use in draft'],
 es:['Elija el modelo para este borrador MCP. El cliente podrá recibir medidas y resúmenes.','Perfil local opcional (JSON)','He revisado las medidas, el apoyo, las herramientas y los ajustes del perfil para esta pieza.','Cancelar','Usar en borrador'],
 de:['Modell für diesen MCP-Entwurf auswählen. Der Client kann Maße und Zusammenfassungen erhalten.','Optionales lokales Profil (JSON)','Ich habe Maße, Auflage, Werkzeuge und Einstellungen des Profils für dieses Teil geprüft.','Abbrechen','Im Entwurf verwenden'],
 it:['Scegli il modello per questa bozza MCP. Il client può ricevere misure e riepiloghi.','Profilo locale facoltativo (JSON)','Ho verificato misure, supporto, utensili e impostazioni del profilo per questo pezzo.','Annulla','Usa nella bozza'],
 fr:['Choisissez le modèle pour ce brouillon MCP. Le client peut recevoir des mesures et des résumés.','Profil local facultatif (JSON)','J’ai vérifié les mesures, le support, les outils et les paramètres du profil pour cette pièce.','Annuler','Utiliser dans le brouillon'],
 ru:['Выберите модель для черновика MCP. Клиент может получить размеры и сводку.','Локальный профиль (JSON), необязательно','Я проверил размеры, опору, инструменты и параметры профиля для этой детали.','Отмена','Использовать'],
 tr:['Bu MCP taslağı için model seçin. İstemci ölçüleri ve özetleri alabilir.','İsteğe bağlı yerel profil (JSON)','Bu parça için profildeki ölçüleri, desteği, takımları ve ayarları kontrol ettim.','İptal','Taslakta kullan']
};

export function pickDraftModel(doc,{format,unit,draftId,projectId,linked,signal}){
 if(signal.aborted||doc.getElementById('mcp-model-input'))return null;
 const [prompt,optional,review,cancel,use]=labels[getLanguage()]??labels.en;
 const make=(tag,label='')=>{const element=doc.createElement(tag);element.textContent=label;return element;};
 const dialog=make('dialog'),model=make('input'),profile=make('input'),check=make('input'),confirm=make('label',review);
 const accept=make('button',use),deny=make('button',cancel),preview=make('pre');
 dialog.id='mcp-model-input';dialog.setAttribute('data-i18n-skip','');dialog.setAttribute('aria-label',prompt);
 dialog.style.cssText='width:min(500px,85vw);max-height:85vh;color:#f4f7fb;background:#202b37;border:1px solid #86c8ed;padding:20px;overflow-wrap:anywhere';
 preview.style.cssText='max-height:24vh;overflow:auto;background:#18222c;white-space:pre-wrap';
 model.type=profile.type='file';model.accept=format==='step'?'.step,.stp,.ste':'.stl';profile.accept='.json';
 accept.id='mcp-model-accept';check.id='mcp-profile-check';check.type='checkbox';confirm.prepend(check);
 deny.autofocus=true;accept.disabled=preview.hidden=confirm.hidden=true;
 dialog.append(make('p',prompt),make('small',projectId+' · '+draftId),make('p',format.toUpperCase()+' · '+(unit??'STEP')));
 if(linked)dialog.append(make('strong','SolidCraft · '+linked.documentId+' · '+linked.bodyId+' · R'+linked.revision));
 else dialog.append(model);
 dialog.append(make('p',optional),profile,preview,confirm,make('hr'),deny,accept);
 doc.body.append(dialog);
 return new Promise(resolve=>{
  let approved;
  function finish(value){
   signal.removeEventListener('abort',close);dialog.remove();resolve(value);
  }
  function close(){finish(null);}
  function update(){accept.disabled=!(linked||model.files?.length)||!!profile.files?.length&&!(approved&&check.checked);}
  profile.onchange=async()=>{
   const file=profile.files[0];
   approved=null;check.checked=false;confirm.hidden=preview.hidden=true;update();
   if(!file)return;
   try{
    if(file.size>65536)throw Error();
    const data=JSON.parse(await file.text());
    if(profile.files[0]!==file||signal.aborted)return;
    preview.textContent=JSON.stringify(data,null,2);approved=data;
    confirm.hidden=preview.hidden=false;
   }catch{preview.hidden=false;preview.textContent='JSON · 64 KiB ⚠';}
  };
  check.onchange=update;model.onchange=()=>{check.checked=false;update();};
  dialog.oncancel=dialog.onclose=deny.onclick=close;
  accept.onclick=event=>{if(event.isTrusted&&!accept.disabled)finish({file:model.files[0],profile:approved});};
  signal.addEventListener('abort',close,{once:true});
  try{dialog.showModal();deny.focus();update();}catch{close();}
 });
}

function runWorker(url,message,signal,phase){
 return new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  const worker=new Worker(url,{type:'module'});
  function finish(error,result){
   signal.removeEventListener('abort',abort);worker.terminate();
   if(error)reject(error);else resolve(result);
  }
  function abort(){finish(Error('Cancelled'));}
  signal.addEventListener('abort',abort,{once:true});
  worker.onmessage=({data})=>{
   if(data.progress){
    if(phase&&['checking_motion','posting','replaying','checking_replay'].includes(data.progress)){
     try{phase(data.progress,data.completed,5);}catch(error){finish(error);}
    }
    return;
   }
   if(data.result)finish(null,data);
   else finish(Object.assign(Error(),{code:data.code??'CALCULATION_FAILED',field:data.field}));
  };
  worker.onerror=worker.onmessageerror=()=>finish(Error('Input worker failed'));
  try{worker.postMessage(message);}catch(error){finish(error);}
 });
}

export async function runInputWorker(task,input,signal,phase){
 const {result}=await runWorker('./input-worker.js',{task,input},signal,phase);
 return result;
}

export function createDesktopInputHost(ports,options){
 const qualifications=ports.xyzCandidate?.qualifications??desktopXYZQualifications;
 async function discoverXYZ(client){
  if(!ports.xyzCandidate||!qualifications().length)return [];
  const {discoverCandidates}=await import('./mcp-xyz.js');
  return discoverCandidates(ports,qualifications,client,options.uuid);
 }
 const host=createInputDraftHost({pickModel:args=>pickDraftModel(document,args),runInput:runInputWorker,
  discoverXYZ,
  calculateDraft:(input,signal)=>runWorker('./worker.js',input,signal),
  reviewDraft:(review,signal)=>reviewDraft(document,review,signal),
  reviewRelease:(review,signal)=>reviewRelease(document,review,signal),recordRelease,pickRelease,
  importCAD:(buffer,signal)=>importCADInWorker(buffer,'step',document,undefined,signal),...ports},options);
 return {...host,failure:inputFailure};
}
