import {getDesktop,saveDownload} from '../desktop/desktop.js';
import {changeProfileOption,configureProfileUnits,profileUnitDefaults,deleteProfile,duplicateProfile,genericProfile,listProfiles,nativeTemplates,parseProfile,saveProfile,serializeProfile,templateVariables,validateProfile} from './custom-profiles.js';
import {previewCustom} from './custom-program.js';
import {customEditorText,customErrorText} from './custom-editor-i18n.js';
import {importCpsProfile,prepareCps,configureCpsDialect} from './cps-profile.js';
import {cpsEditorText,cpsEditorFields,cpsReportNode} from './cps-editor.js';

// The same field can be exposed in several tabs. The profile is the single
// source of truth: changing a tool sequence edits the very same template on
// both the Tools and Program sequences tabs.
const sections={
 general:[
  ['general','name version manufacturer model description extension'],
  ['capabilities','?xyz ?arcs ?continuous ?exact ?indexed ?simultaneous ?inverseTime ?helical']
 ],
 moves:[
  ['moves','@rapid @linear @ramp @retract @dwell dwellUnit @continuous @exact @sync','placeholders'],
  ['commands','?modal ?repeat ?continuous ?exact'],
  ['arcs','?arcs ?xy ?xz ?yz ?fullCircles ?helical ?linearize'],
  ['arcMode','arcMode maxSweep @cw @ccw']
 ],
 axes:[
  ['axes','?xyz ?indexed ?simultaneous ?inverseTime'],
  ['axis','axisX axisY axisZ axisA angleDecimals'],
  ['feed','@feedOn @inverseOn'],
  ['index','@beforeIndex @index @afterIndex @sync']
 ],
 tools:[
  ['toolMode','toolMode toolBy toolNames','aliasHint'],
  ['tools','?preselect ?lengthComp'],
  ['lengthComp','lengthOffset cuttingEdge @compOn @compOff','toolHint'],
  ['toolMode','@beforeTool @toolChange @afterTool @preselect']
 ],
 power:[
  ['power','spindle spinDelay @speed @spindleCW @spindleCCW @stop @dwell dwellUnit'],
  ['coolantMode','coolantMode @flood @mist @coolantOff','coolantHint']
 ],
 coordinates:[
  ['coordinates','positioning @origin @setupChange'],
  ['offsets','?G54 ?G55 ?G56 ?G57 ?G58 ?G59'],
  ['extensions','?G59.1 ?G59.2 ?G59.3'],
  ['plane','@planeXY @planeXZ @planeYZ']
 ],
 format:[
  ['format','programNumber programName extension maxLength separator comments @fileStart @fileEnd'],
  ['lineNumbers','?lineNumbers ?trailing'],
  ['number','lineStart lineStep decimals feedDecimals angleDecimals leading']
 ],
 sequences:[
  ['sequences','@programStart @operationStart @beforeTool @toolChange @afterTool @preselect @cutStart @retract @operationEnd @setupChange @beforeIndex @index @afterIndex @programEnd']
 ],
 preview:[]
};
// Only expose options used by the CPS adapter. Its code, not the OFPOST
// template editor, provides the syntax of each emitted command.
const cpsSections={
 general:[
  ['general','name version description extension'],
  ['capabilities','?arcs ?helical ?continuous ?exact ?indexed ?simultaneous'],
  ['tools','toolMode dwellUnit']
 ],
 properties:[],source:[],preview:[]
};
const icons={
 properties:'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h10m4 0h4M13 4h4v4h-4zM7 10h4v4H7zM13 16h4v4h-4z',
 source:'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
 general:'M4 5h16M4 12h16M4 19h16M9 2v6m6 1v6m-7 1v6',
 moves:'M3 19V8l7 7L20 5m-8 0h8v8',
 axes:'M5 3v15h16M2 6l3-3 3 3m10 9 3 3-3 3M5 18l13-12',
 tools:'M7 3h10v5l-2 3v6l-3 4-3-4v-6L7 8zM7 8h10m-8 5 6-2m-6 6 6-2',
 power:'M5 3h9v5l-3 3v5l-2 2-1-2v-5L5 8zm0 5h9m4 3c-2 4-3 5-3 7a3 3 0 0 0 6 0c0-2-1-3-3-7z',
 coordinates:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M11 12h2',
 format:'M4 5h16M4 10h10M4 15h16M4 20h10',
 sequences:'M3 4h5v5H3zm13 11h5v5h-5zM8 7h8v4M5 9v9h11m-3-3 3 3-3 3',
 preview:'M3 4h18v16H3zm4 5 3 3-3 3m6 0h4'
};
const options={
 arcMode:['incremental','absolute','radius'],toolMode:['single','manual','automatic'],toolBy:['number','name'],
 spindle:['cw','ccw'],coolantMode:['off','mist','flood'],dwellUnit:['s','ms'],positioning:['absolute'],
 separator:['space','none'],comments:['parentheses','semicolon','none']
};
const moves=['rapid','linear','ramp','retract','cw','ccw','index'];
const templatesWithMoreLines=['programStart','operationStart','beforeTool','toolChange','afterTool','operationEnd','setupChange','beforeIndex','afterIndex','programEnd'];
const workOffsets=['G54','G55','G56','G57','G58','G59','G59.1','G59.2','G59.3'];
const samples=['linear','arcs','tools','origins','indexed','simultaneous'];
const unit=(label,u)=>label+' · '+u;

function icon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','25');svg.setAttribute('height','25');svg.setAttribute('aria-hidden','true');
 path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.6');
 path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-linecap','round');path.setAttribute('d',icons[name]);
 svg.append(path);return svg;
}
function el(tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className='pe-'+cls;
 if(text!==undefined)node.textContent=text;
 return node;
}
function button(id,label,click,cls){
 const b=el('button',cls,label);b.type='button';b.dataset.action=id;b.onclick=click;return b;
}
function choice(parent,key,label){
 const o=el('option',null,label);o.value=key;parent.append(o);
}
function menu(name){
 const select=el('select');select.setAttribute('aria-label',name);return select;
}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function variableLabel(key,p,t){
 const suffix=p.units?.inch?(p.units.metric?'mm / in':'in'):'mm';
 const mm=k=>unit(t(k),suffix);
 if(['x','y','z','a'].includes(key))return unit(t('axis')+' '+key.toUpperCase(),key==='a'?'°':suffix);
 if(['i','j','k'].includes(key))return unit(t('center')+' '+({i:'X',j:'Y',k:'Z'})[key]+' · '+t(p.arcMode==='incremental'?'incremental':'absoluteCenter'),suffix);
 if(['safeZ','radius','diameter'].includes(key))return mm(key);
 if(key==='dwell')return unit(t('dwell'),p.dwellUnit);
 if(key==='rpm')return unit(t('speed'),'rpm');
 if(key==='feed')return unit(t('feed'),suffix.replace(/mm|in/g,'$&/min')+(p.inverseTime?' · 1/min':''));
 if(key==='toolName'||key==='nextToolName')return t(key==='toolName'?'tool':'nextTool')+' · '+t('name');
 if(key==='tool'||key==='nextTool')return t(key)+' · T';
 return t(key==='workOffset'?'origin':key);
}

export function openCustomEditor({language='en',onChange=()=>{},profile}={}){
 const existing=document.getElementById('ofpost-editor');
 if(existing?.open){existing.focus();return existing;}
 existing?.remove(); // A queued "close" event can follow an immediate reopen.
 const t=customEditorText(language),cpsText=cpsEditorText(language);
 const dialog=el('dialog');dialog.id='ofpost-editor';dialog.className='ofpost-editor';dialog.dataset.i18nSkip='';
 dialog.setAttribute('aria-labelledby','pe-title');
 const head=el('div','head'),title=el('h2',null,t('title'));title.id='pe-title';
 const close=button('close','×',attemptClose);close.setAttribute('aria-label',t('close'));
 const chip=el('span','chip','.ofpost');
 head.append(icon('preview'),title,chip,close);
 const bar=el('div','list'),pick=menu(t('library')),file=el('input');
 pick.id='ofpost-list';file.type='file';file.accept='.ofpost,.cps';file.hidden=true;
 const create=button('new','+ '+t('new'),()=>{if(canDiscard())load(genericProfile());});
 const duplicate=button('duplicate',t('duplicate'),()=>{
  if(busy)return;
  const {id,...copy}=structuredClone(draft);
  copy.name=copy.name.slice(0,105)+' · '+t('copy');
  load(copy,true);
 });
 const importFile=button('import',t('import')+' .ofpost / .cps',openFile),exportFile=button('export',t('export')+' .ofpost',()=>exportProfile());
 const originalFile=button('cps-original',cpsText('original'),()=>exportProfile(true));
 originalFile.title=cpsText('originalHint');
 bar.append(pick,create,duplicate,importFile,exportFile,originalFile,file);
 const body=el('div','body'),tabs=el('div','tabs'),content=el('div','content'),sample=el('div','sample');
 tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',t('title'));
 content.id='ofpost-fields';sample.id='ofpost-preview';content.setAttribute('role','tabpanel');
 body.append(tabs,content,sample);
 const foot=el('div','foot'),note=el('p','note');
 note.setAttribute('role','status');note.setAttribute('aria-live','polite');
 const remove=button('delete',t('remove'),removeProfile,'delete');
 const save=button('save',t('save'),saveDraft,'primary');
 foot.append(remove,note,button('done',t('close'),attemptClose),save);
 dialog.append(head,bar,body,foot);
 const live=el('div','bar'),test=menu(t('sample')),reference=button('variables','{ } '+t('variables'),()=>showReference(!showVars));
 const unitChoice=menu(t('units'));unitChoice.id='ofpost-output-unit';unitChoice.title=t('units');
 choice(unitChoice,'mm','mm');choice(unitChoice,'in','in');unitChoice.onchange=preview;
 test.id='ofpost-sample';
 const run=button('run-cps',cpsText('run'),()=>transact(async()=>{
  message(cpsText('loading'));
  await prepareCps(draft);previewAllowed=true;message('');preview();
 }),'primary');
 const panels=el('div','panels'),first=el('div','pane'),current=el('div','pane');
 const before=el('pre'),after=el('pre'),panelButtons=el('div','bar'),status=el('small');
 before.dataset.nc='before';after.dataset.nc='current';after.setAttribute('aria-live','polite');
 let baselineUnit='mm';
 const pin=button('freeze',t('freeze'),()=>{baseline=structuredClone(draft);baselineUnit=unitChoice.value;preview();});
 const compare=button('compare',t('compare'),()=>activate('preview',true));
 const eventChoice=menu(t('event')),info=el('small'),ref=el('div','ref');
 test.onchange=preview;eventChoice.onchange=renderVariables;
 live.append(test,unitChoice,reference,run);first.append(el('small',null,t('before')),before);current.append(status,after);panels.append(first,current);
 panelButtons.append(compare,pin);
 const warning=el('p','warning',t('safety'));
 const diagnostics=el('div','cps-diagnostics');diagnostics.hidden=true;
 sample.append(live,eventChoice,info,ref,panels,panelButtons,diagnostics,warning);
 let draft,original,baseline,savedId=null,busy=false,unsavedCopy=false,showVars=false,tab='general',selectedTemplate=null,previewAllowed=true;
 const tabButtons=new Map();
 function configureSamples(cps){
  const selected=test.value,dialect=draft.cps?.dialect;
  test.replaceChildren();
  for(const key of samples){
   if(dialect&&(['indexed','simultaneous','origins'].includes(key)||key==='tools'&&draft.toolMode==='single'))continue;
   choice(test,key,t(key==='tools'?'toolMode':key));
  }
  if(cps)choice(test,'drill',cpsText('drill'));
  if([...test.options].some(option=>option.value===selected))test.value=selected;
 }
 function configureEditor(cps){
  chip.textContent=cps?'.cps · Fusion':'.ofpost';
  originalFile.hidden=!cps;reference.hidden=cps;
  warning.textContent=cps?cpsText('verify'):t('safety');
  configureSamples(cps);tabs.replaceChildren();tabButtons.clear();
  for(const key of Object.keys(cps?cpsSections:sections)){
   const b=button(key,['properties','source'].includes(key)?cpsText(key):t(key),()=>activate(key));
   b.prepend(icon(key));b.id='ofpost-tab-'+key;b.setAttribute('role','tab');b.setAttribute('aria-controls',key==='preview'?sample.id:content.id);
   tabs.append(b);tabButtons.set(key,b);
  }
 }
 const small=matchMedia('(max-width:1050px), (max-height:540px)');
 const orientation=()=>tabs.setAttribute('aria-orientation',small.matches?'horizontal':'vertical');
 orientation();small.addEventListener('change',orientation);
 tabs.onkeydown=event=>{
  const items=[...tabButtons.keys()],pos=items.indexOf(tab);
  const next=({ArrowLeft:pos-1,ArrowUp:pos-1,ArrowRight:pos+1,ArrowDown:pos+1,Home:0,End:items.length-1})[event.key];
  if(next===undefined)return;
  event.preventDefault();activate(items[(next+items.length)%items.length],true);
 };
 function label(key){
  if(['xyz','xy','xz','yz'].includes(key))return key.toUpperCase();
  if(key.startsWith('axis'))return t('axis')+' '+key.at(-1);
  if(key.startsWith('plane'))return t('plane')+' '+key.slice(-2);
  if(key==='spinDelay')return unit(t(key),'s');
  if(key==='maxSweep')return unit(t(key),'°');
  if(key==='feedOn')return unit(t('feed'),draft.units?.inch?(draft.units.metric?'mm/min · in/min':'in/min'):'mm/min');
  if(key==='decimals'||key==='feedDecimals')return unit(t(key),key==='decimals'?'mm':'mm/min');
  if(key==='inverseOn')return unit(t('inverseTime'),'G93');
  return t(key);
 }
 function optionLabel(key,value){
  if(key==='spindle')return t('spindle'+value.toUpperCase());
  if(key==='arcMode'&&value==='absolute')return t('absoluteCenter');
  if(key==='comments'&&value!=='none')return value==='parentheses'?'( … )':'; …';
  return t(value);
 }
 function field(token){
  const template=token.startsWith('@'),checked=token.startsWith('?'),key=template||checked?token.slice(1):token;
  const box=el('label'),isOffset=workOffsets.includes(key);
  const multiline=template&&!moves.includes(key)||['description','toolNames'].includes(key);
  const input=el(options[key]?'select':multiline?'textarea':'input');
  input.dataset.field=token;
  if(checked){
   input.type='checkbox';input.checked=isOffset?draft.offsets.split(' ').includes(key):draft[key];
   box.append(input,el('span',null,label(key)));
  }else{
   if(options[key])for(const value of options[key])choice(input,value,optionLabel(key,value));
   else if(typeof draft[key]==='number'&&!template){input.type='number';input.step=['maxSweep','spinDelay'].includes(key)?'any':'1';}
   else if(multiline){
    input.rows=key==='toolNames'?3:templatesWithMoreLines.includes(key)||key==='description'?2:1;
    input.maxLength=template?2048:key==='toolNames'?16384:1500;
   }else input.maxLength=template?2048:key.startsWith('axis')?1:120;
   if(template||key==='toolNames'){
    input.className='pe-code';input.spellcheck=false;input.autocomplete='off';input.autocapitalize='off';
   }
   if(key==='toolNames')input.placeholder='1=END_MILL_4\n2=BALL_4';
   if(template)input.onfocus=()=>{selectedTemplate=input;eventChoice.value=key;if(showVars)renderVariables();};
   if(['description','toolNames','rapid','linear','cw','ccw','ramp'].includes(key))box.className='pe-wide';
   input.value=template?draft.templates[key]:draft[key];box.append(el('span',null,label(key)),input);
  }
  if(draft.cps?.dialect&&['helical','continuous','exact','indexed','simultaneous','toolMode','dwellUnit'].includes(key)){
   input.disabled=true;box.title=cpsText('locked');
  }
  input.oninput=()=>{
   if(input.disabled)return;
   if(template)draft.templates[key]=input.value;
   else if(isOffset){
    const chosen=new Set(draft.offsets.split(' '));
    if(input.checked)chosen.add(key);else chosen.delete(key);
    draft.offsets=workOffsets.filter(offset=>chosen.has(offset)).join(' ');
   }else{
    const value=checked?input.checked:input.type==='number'?input.valueAsNumber:input.value;
    draft=changeProfileOption(draft,key,value);
    if(draft.cps){
     if(key==='simultaneous')draft.inverseTime=value;
     if(key==='arcs'&&!value)draft.helical=false;
     if(key==='helical'&&value)draft.arcs=true;
    }
    // The profile only rewrites matching defaults. Keep text fields in sync
    // without replacing a focused element or losing its selection.
    if(options[key]||checked)for(const other of content.querySelectorAll('[data-field]')){
     if(other===input)continue;
     const id=other.dataset.field.slice(1);
     if(other.dataset.field.startsWith('@'))other.value=draft.templates[id];
     if(other.type==='checkbox'&&!workOffsets.includes(id))other.checked=draft[id];
    }
   }
   message(dirty()?t('edit'):'');
   preview();
  };
  return box;
 }
 function changeDialect(dialect){
  try{
   draft=configureCpsDialect(draft,dialect);
  }catch(error){message(customErrorText(error,language),'error');return false;}
  configureSamples(true);syncUnits();
  activate('general');
  content.querySelector('#ofpost-cps-dialect').focus();
  message(dirty()?t('edit'):'');
  return true;
 }
 function unitBox(){
  const box=el('div','box'),grid=el('div','grid'),settings=profileUnitDefaults(draft);
  box.classList.add('pe-units');
  box.append(el('h3',null,t('units')),grid);
  const add=(key,input,text)=>{
   input.dataset.postUnit=key;
   const row=el('label');
   row.append(...(input.type==='checkbox'?[input,el('span',null,text)]:[el('span',null,text),input]));
   grid.append(row);
   return input;
  };
  function edit(patch){
   draft=configureProfileUnits(draft,patch);
   if(patch.inch===true)unitChoice.value='in';
   syncUnits();
   message(dirty()?t('edit'):'');preview();
  }
  const checks={};
  for(const key of ['metric','inch']){
   const input=el('input');input.type='checkbox';input.checked=settings[key];
   checks[key]=add(key,input,t(key)+' ('+(key==='metric'?'mm':'in')+')');
   input.onchange=()=>{
    const other=key==='metric'?'inch':'metric';
    if(!input.checked&&!checks[other].checked){input.checked=true;message(t('selectUnit'),'error');return;}
    edit({[key]:input.checked});
    for(const field of grid.querySelectorAll('input[type=number]'))field.disabled=!checks.inch.checked;
   };
  }
  const mm=add('mmCode',menu(t('unit')+' mm'),unit(t('unit'),'mm'));
  const inch=add('inchCode',menu(t('unit')+' in'),unit(t('unit'),'in'));
  const pairs=[['G21','G20'],['G710','G700']];
  for(const [m,i] of pairs){choice(mm,m,m);choice(inch,i,i);}
  mm.value=settings.mmCode;inch.value=settings.inchCode;
  for(const input of [mm,inch])input.onchange=()=>{
   const [mmCode,inchCode]=pairs[input.selectedIndex];
   mm.value=mmCode;inch.value=inchCode;
   edit({mmCode,inchCode});
  };
  for(const key of ['inchDecimals','inchFeedDecimals']){
   const input=el('input');input.type='number';input.min=4;input.max=9;input.step=1;
   input.value=settings[key];input.disabled=!settings.inch;
   add(key,input,t(key));
   input.oninput=()=>edit({[key]:input.valueAsNumber});
  }
  box.append(el('p',null,t('unitHelp')));
  return box;
 }
 function syncUnits(){
  const eventKey=eventChoice.value;
  eventChoice.replaceChildren();
  for(const key of Object.keys(templateVariables))choice(eventChoice,key,label(key));
  if(eventKey)eventChoice.value=eventKey;
  const allowed=draft.cps?draft.cps.inch===true:!!draft.units?.inch;
  const metric=draft.units?.metric!==false;
  unitChoice.options[0].disabled=!metric;
  unitChoice.options[1].disabled=!allowed;
  if(!allowed)unitChoice.value='mm';
  if(!metric)unitChoice.value='in';
 }
 function activate(key,focus=false){
  tab=key;selectedTemplate=null;
  const expanded=key==='preview';
  for(const [id,b] of tabButtons){
   b.setAttribute('aria-selected',String(id===key));b.tabIndex=id===key?0:-1;
  }
  const active=tabButtons.get(key);
  body.classList.toggle('pe-compare',expanded);
  content.setAttribute('aria-labelledby',active.id);
  if(expanded){sample.setAttribute('role','tabpanel');sample.setAttribute('aria-labelledby',active.id);}
  else{sample.removeAttribute('role');sample.removeAttribute('aria-labelledby');}
  content.replaceChildren();
  if(draft.cps&&!expanded)cpsEditorFields(content,draft.cps,key,(id,value)=>{
   draft.cps.values[id]=value;
   message(dirty()?t('edit'):'');preview();
  },cpsText,changeDialect);
  for(const [heading,fields,hint] of (draft.cps?cpsSections:sections)[key]){
   const box=el('div','box'),grid=el('div','grid');
   if(fields.startsWith('?'))grid.classList.add('pe-checks');
   box.append(el('h3',null,t(heading)),grid);
   for(const token of fields.split(' '))grid.append(field(token));
   if(hint)box.append(el('p',null,t(hint)));
   if(heading==='capabilities'&&draft.cps?.dialect==='estlcam')box.append(el('p',null,cpsText('estArcs')));
   content.append(box);
  }
  if(!draft.cps&&(key==='general'||key==='format'))content.append(unitBox());
  content.scrollTop=0;showReference(false);preview();
  if(focus)active.focus();
 }
 function showReference(visible){
  showVars=visible;
  reference.setAttribute('aria-pressed',String(visible));
  for(const node of [eventChoice,info,ref])node.hidden=!visible;
  panels.hidden=panelButtons.hidden=test.hidden=unitChoice.hidden=visible;
  compare.hidden=tab==='preview';pin.hidden=first.hidden=!compare.hidden;
  if(visible){
   const field=selectedTemplate??content.querySelector('[data-field^="@"]');
   if(field)eventChoice.value=field.dataset.field.slice(1);
   renderVariables();
  }
 }
 function renderVariables(){
  const key=eventChoice.value,target=content.querySelector('[data-field="@'+key+'"]');
  info.textContent=target?t('insert'):t('available');
  ref.replaceChildren();
  for(const name of templateVariables[key]){
   if(name==='unit'&&!draft.units)continue;
   if((key==='cw'||key==='ccw')&&(draft.arcMode==='radius'?['i','j','k'].includes(name):name==='radius'))continue;
   const word='{'+name+'}';
   const b=button('insert-'+name,null,()=>{
    if(!target)return;
    target.setRangeText(word,target.selectionStart,target.selectionEnd,'end');
    target.dispatchEvent(new Event('input',{bubbles:true}));target.focus();
   });
   b.disabled=!target;b.append(el('code',null,word),el('small',null,variableLabel(name,draft,t)));ref.append(b);
  }
 }
 function message(text,kind='info'){note.textContent=text;note.dataset.kind=kind;}
 let previewTimer,controller;
 function cancelPreview(){
  clearTimeout(previewTimer);controller?.abort();controller=null;
 }
 function showOutput(node,text,ok){
  node.classList.remove('pe-paused');
  node.classList.toggle('pe-error',!ok);node.textContent=text;
  node.setAttribute('aria-busy','false');
  if(node===after){
   status.textContent=t('after')+(ok?' · '+draft.extension+' · '+unitChoice.value:'');
   pin.disabled=!ok;
  }
 }
 function output(node,p,signal){
  try{
   const outputUnit=node===before?baselineUnit:unitChoice.value;
   if(node===before)first.firstChild.textContent=t('before')+' · '+outputUnit;
   if(!p.cps){showOutput(node,previewCustom(p,test.value,{outputUnit,uiLanguage:language}),true);return;}
   const onCpsReport=report=>{
    if(signal.aborted||node!==after)return;
    const card=cpsReportNode(document,report,language);
    if(card){diagnostics.replaceChildren(card);diagnostics.hidden=false;}
   };
   Promise.resolve(previewCustom(structuredClone(p),test.value,{signal,onCpsReport,outputUnit,uiLanguage:language})).then(
    nc=>{if(!signal.aborted)showOutput(node,nc,true);},
    error=>{if(!signal.aborted)showOutput(node,customErrorText(error,language),false);}
   );
  }catch(error){showOutput(node,customErrorText(error,language),false);}
 }
 function preview(){
  cancelPreview();
  diagnostics.hidden=true;diagnostics.replaceChildren();
  run.hidden=previewAllowed;
  if(!draft.cps){
   output(after,draft);
   if(tab==='preview')output(before,baseline);
   return;
  }
  status.textContent=t('after');pin.disabled=true;
  for(const node of [after,before]){
   node.classList.remove('pe-error');
   node.classList.toggle('pe-paused',!previewAllowed);
   node.setAttribute('aria-busy',String(previewAllowed&&(node===after||tab==='preview')));
   node.textContent=cpsText(previewAllowed?'loading':'paused');
  }
  if(!previewAllowed)return;
  // Drop results from a previous sample, property value, or revision even
  // if a worker finishes while a replacement preview is starting.
  controller=new AbortController();
  const {signal}=controller;
  previewTimer=setTimeout(()=>{
   if(signal.aborted)return;
   output(after,draft,signal);
   if(tab==='preview')output(before,baseline,signal);
  },175);
 }
 function dirty(){return unsavedCopy||!same(draft,original);}
 function canDiscard(){return !busy&&(!dirty()||window.confirm(t('discard')));}
 function attemptClose(){if(canDiscard()){cancelPreview();dialog.close();dialog.remove();}}
 function load(p,unsaved=false,info='',runCps=false){
  const profiles=listProfiles(),registered=profiles.find(it=>it.id===p.id);
  savedId=registered?.id;
  const visible=profile?.id&&!profiles.some(it=>it.id===profile.id);
  pick.replaceChildren();
  if(!savedId&&(!p.id||!visible))choice(pick,'',t('draft')+' · '+p.name);
  if(visible)choice(pick,profile.id,t('project')+' · '+profile.name);
  if(profiles.length){
   const group=el('optgroup');group.label=t('library');
   for(const item of profiles)choice(group,item.id,item.name+' · '+item.version);
   pick.append(group);
  }
  const natives=el('optgroup');natives.label=t('builtIn');
  for(const item of nativeTemplates())choice(natives,item.id,item.name);
  pick.append(natives);pick.value=p.id??'';
  draft=structuredClone(p);original=structuredClone(draft);baseline=structuredClone(draft);
  unsavedCopy=unsaved;remove.disabled=!savedId;
  previewAllowed=!draft.cps||runCps;
  configureEditor(!!draft.cps);
  unitChoice.value='mm';syncUnits();baselineUnit=unitChoice.value;
  test.value=draft.xyz?'linear':draft.indexed?'indexed':'simultaneous';
  activate(draft.cps?.properties.length?'properties':'general');message(info);
 }
 pick.onchange=()=>{
  const id=pick.value;
  pick.value=draft.id??'';
  if(!canDiscard())return;
  try{
   if(profile?.id===id){load(profile);return;}
   const stored=listProfiles().find(it=>it.id===id);
   if(stored)load(stored);else load(duplicateProfile(id),false,t('template'));
  }catch(error){message(customErrorText(error,language),'error');}
 };
 async function transact(action){
  if(busy)return;
  busy=true;body.inert=bar.inert=foot.inert=true;
  try{await action();}catch(error){if(error.name!=='AbortError')message(customErrorText(error,language),'error');}
  finally{busy=false;body.inert=bar.inert=foot.inert=false;}
 }
 async function importProfile(f){
  if(!f)return;
  const script=/\.cps$/i.test(f.name);
  if((!script&&!/\.ofpost$/i.test(f.name))||f.size>(script?512:2048)*1024)throw Error(cpsText('invalid'));
  if(!script){load(parseProfile(await f.text()),true,t('imported'));return;}
  let source;
  const data=await f.arrayBuffer();
  try{source=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data);}
  catch{throw Error(cpsText('invalid'));}
  message(cpsText('loading'));
  try{
   const parsed=await importCpsProfile(source,f.name);
   load(parsed,true,t('imported'),true);
  }catch(error){throw Error(cpsText('unsupported')+' '+customErrorText(error,language));}
 }
 function openFile(){
  if(!canDiscard())return;
  const desktop=getDesktop();
  if(!desktop){file.click();return;}
  return transact(async()=>importProfile(await (await desktop.pick('ofpost')).getFile()));
 }
 file.onchange=()=>{
  const f=file.files?.[0];file.value='';
  return transact(()=>importProfile(f));
 };
 function exportProfile(originalCps=false){
  return transact(async()=>{
   const name=draft.name.replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^[.-]+|[.-]+$/g,'')||'Oficina-CAM';
   if(originalCps){
    await saveDownload(draft.cps.source,name+'.cps',{kind:'cps',type:'text/plain'});return;
   }
   await saveDownload(serializeProfile(draft),name+'.ofpost',{kind:'ofpost',type:'application/json'});
  });
 }
 function saveDraft(){
  return transact(async()=>{
   const saved=saveProfile(validateProfile(draft),savedId);
   load(saved,false,'',previewAllowed);message(t('saved'),'success');
   await onChange(saved);
   await getDesktop()?.flush();
  });
 }
 function removeProfile(){
  if(!savedId||busy||!window.confirm(t('confirm')+'\n'+original.name))return;
  return transact(async()=>{
   deleteProfile(savedId);
   load(listProfiles()[0]??genericProfile());
   await onChange(null);
   await getDesktop()?.flush();
  });
 }
 dialog.addEventListener('cancel',event=>{event.preventDefault();attemptClose();});
 dialog.addEventListener('keydown',event=>{
  event.stopPropagation();
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saveDraft();}
 });
 dialog.addEventListener('close',()=>{cancelPreview();small.removeEventListener('change',orientation);dialog.remove();},{once:true});
 try{load(profile??listProfiles()[0]??genericProfile());}
 catch(error){small.removeEventListener('change',orientation);throw error;}
 document.body.append(dialog);dialog.showModal();
 return dialog;
}
