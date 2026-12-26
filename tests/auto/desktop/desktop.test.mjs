import assert from 'node:assert/strict';
import {checkRecoveryIndex} from '../../helpers/recovery-index-cases.mjs';
import fs from 'node:fs';
import {getDesktop,initializeDesktop,appStorage,saveDownload,connectDesktopProjectLaunches} from '../../../src/desktop/desktop.js';
import {installDesktopLinks,desktopNotice} from '../../../src/desktop/desktop-ui.js';
import {setLanguage,translateText} from '../../../src/i18n/i18n.js';
import {canPickSTL,showSTLPicker,readLinkedSTL,rememberSTLHandle,recallSTLHandle} from '../../../src/projects/project-files.js';
import {canPickProjectOpen,canPickProjectSave,showProjectOpenPicker,showProjectSavePicker,writeProjectHandle,saveProjectRecovery,readProjectRecovery,listProjectRecoveries,removeProjectRecovery} from '../../../src/projects/project-persistence.js';

// Exercise the real native branches without granting Node filesystem access.
// The backend mock enforces picker grants, just like the Rust command boundary.
function harness({data={},files={},capability}={}){
 const calls=[],events=new Map(),notifications=[],grants=new Set(),open=[],save=[],launches=[],disk=new Map(Object.entries(files)),state=structuredClone(data);
 let rejectWrite=null,rejectKey=null,acceptClose=true,closed=0;
 const host={dispatchEvent:event=>notifications.push(event),__TAURI__:{event:{async listen(name,fn){events.set(name,fn);return ()=>events.delete(name);}},core:{async invoke(command,args){
  calls.push({command,args:structuredClone(args)});
  switch(command){
   case 'read_app_data':return structuredClone(state[args.key]??null);
   case 'write_app_data':if(rejectWrite&&(!rejectKey||rejectKey===args.key))throw rejectWrite;state[args.key]=structuredClone(args.value);return;
   case 'pick_open':case 'pick_save':{const path=(command==='pick_open'?open:save).shift();if(!path)return null;grants.add(path);return {path,name:path.split('/').pop()};}
   case 'take_project_launches':return launches.splice(0).map(path=>{grants.add(path);return {Ok:{path,name:path.split('/').pop()}};});
   case 'read_file':if(!grants.has(args.path))throw 'NotAllowedError: Arquivo sem permissão.';if(!disk.has(args.path))throw 'NotFoundError: Arquivo não encontrado.';return {name:args.path.split('/').pop(),bytesBase64:Buffer.from(disk.get(args.path)).toString('base64'),lastModified:123456789};
   case 'write_file':if(!grants.has(args.path))throw 'NotAllowedError: Arquivo sem permissão.';if(rejectWrite)throw rejectWrite;disk.set(args.path,new Uint8Array(Buffer.from(args.bytesBase64,'base64')));return;
   case 'confirm_close':return acceptClose;
   case 'close_window':closed++;return;
   case 'desktop_ready':return capability;
   case 'open_external':return;
   default:throw Error('Unexpected command '+command);
  }
 }}}};
 return {host,calls,events,notifications,grants,open,save,launches,disk,state,get closed(){return closed;},set acceptClose(value){acceptClose=value;},set rejectWrite(value){rejectWrite=value;},set rejectKey(value){rejectKey=value;}};
}

// Explorer opens route through the same selected-file grants as the picker.
// The startup file and later files are serialized even while the app is busy.
{
 const config=JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json','utf8'));
 assert.ok(config.bundle.fileAssociations.some(({ext,role})=>ext.includes('ofcam')&&role==='Editor'));
 assert.equal(config.bundle.createUpdaterArtifacts,true);
 assert.equal(config.plugins.updater.requireSignedVersion,true);
 const first='/projects/Peça um.OFCAM',second='/projects/Peça dois.ofcam';
 const h=harness({files:{[first]:'one',[second]:'two'}}),desktop=await initializeDesktop(h.host);
 const received=[],errors=[];
 desktop.setUpdateHandler(async()=>true);
 assert.equal(await desktop.prepareForUpdate(),true);
 h.launches.push(first);
 await connectDesktopProjectLaunches(desktop,{canOpen:()=>!desktop.isUpdating(),open:async(file,handle)=>received.push([handle.nativePath,await file.text()]),reportError:error=>errors.push(error)});
 h.launches.push(second);
 h.events.get('desktop-project-launch')();
 assert.deepEqual(received,[]);
 desktop.finishUpdateAttempt();
 for(let i=0;i<100&&received.length<2&&!errors.length;i++)await new Promise(resolve=>setTimeout(resolve,10));
 assert.deepEqual(received,[[first,'one'],[second,'two']]);
 assert.deepEqual(errors,[]);
 assert.ok(!h.calls.some(({command})=>command==='pick_open'));
}

// Browser operation remains unchanged and no native storage is initialized.
{
 const localStorage={getItem:()=> 'browser'},browser={localStorage};
 assert.equal(getDesktop(browser),null);assert.equal(appStorage(browser),localStorage);
 assert.equal(await initializeDesktop(browser),null);
 assert.equal(canPickSTL(browser),false);assert.equal(canPickProjectSave(browser),false);
}

// Settings are loaded before the application starts, persisted outside WebView
// caches, and failed disk writes remain retryable instead of being marked saved.
{
 const h=harness({data:{settings:{tools:'saved cutters',presets:'saved recipes',invalid:7}}}),bridge=await initializeDesktop(h.host);
 assert.equal(appStorage(h.host),bridge.storage);assert.equal(bridge.storage.getItem('tools'),'saved cutters');assert.equal(bridge.storage.getItem('invalid'),null);
 assert.ok(h.events.has('desktop-close-requested'));await bridge.ready();
 bridge.storage.setItem('tools','new cutters');bridge.storage.setItem('presets','new recipes');await bridge.flush();
 assert.deepEqual(h.state.settings,{tools:'new cutters',presets:'new recipes'});
 const writes=h.calls.filter(c=>c.command==='write_app_data');assert.equal(writes.length,1,'rapid library updates share one committed settings snapshot');
 bridge.storage.removeItem('tools');h.rejectWrite='NotAllowedError: Disco protegido.';
 await assert.rejects(bridge.flush(),{name:'NotAllowedError'});assert.equal(h.state.settings.tools,'new cutters');
 h.rejectWrite=null;await bridge.flush();assert.deepEqual(h.state.settings,{presets:'new recipes'});
 const reopened=harness({data:h.state}),restarted=await initializeDesktop(reopened.host);assert.equal(restarted.storage.getItem('presets'),'new recipes');assert.equal(restarted.storage.getItem('tools'),null);
}

// Native STL reads retain a grant and re-read the same path for updates without
// opening another dialog. Path strings from imported data cannot authorize I/O.
{
 const bytes=Uint8Array.from([0,255,128,13,10,1]),h=harness({files:{'/models/Peça.stl':bytes}});
 h.open.push('/models/Peça.stl');assert.equal(canPickSTL(h.host),true);
 const chosen=await showSTLPicker(h.host);assert.deepEqual(new Uint8Array(await chosen.file.arrayBuffer()),bytes);assert.equal(chosen.file.lastModified,123456789);
 await rememberSTLHandle('source-1',chosen.handle,h.host);assert.deepEqual(h.state.links['source-1'],{path:'/models/Peça.stl',name:'Peça.stl'});
 const linked=await recallSTLHandle('source-1',h.host);h.disk.set('/models/Peça.stl',Uint8Array.of(42));assert.deepEqual(new Uint8Array(await (await readLinkedSTL(linked)).arrayBuffer()),Uint8Array.of(42));
 assert.equal(h.calls.filter(c=>c.command==='pick_open').length,1);
 h.disk.delete('/models/Peça.stl');await assert.rejects(readLinkedSTL(linked),{name:'NotFoundError'});
 await assert.rejects(getDesktop(h.host).handle({path:'/private/unapproved.stl'}).getFile(),{name:'NotAllowedError'});
 const before=h.calls.length;assert.equal(await rememberSTLHandle('../bad',chosen.handle,h.host),false);assert.equal(h.calls.length,before);
 await assert.rejects(showSTLPicker(h.host),{name:'AbortError'});
}

// Project writes preserve Unicode and embedded STL bytes. Recovery stores only
// handle records locally, hydrates them on reopen, and updates the original file.
{
 const h=harness(),raw=JSON.stringify({name:'Peça de alumínio',stl:'AP+A',operations:[{name:'Paralelo'}]});
 h.save.push('/work/Peça.ofcam');assert.equal(canPickProjectSave(h.host),true);assert.equal(canPickProjectOpen(h.host),true);
 const handle=await showProjectSavePicker('Peça.ofcam',h.host);await writeProjectHandle(handle,raw);
 assert.equal(new TextDecoder().decode(h.disk.get('/work/Peça.ofcam')),raw);
 h.open.push('/work/Peça.ofcam');const opened=await showProjectOpenPicker(h.host);assert.equal(await opened.file.text(),raw);
 await saveProjectRecovery({raw,name:'Peça.ofcam',savedAt:100,projectHandle:handle,sourceHandle:null},h.host);
 assert.deepEqual(h.state.recovery.projectHandle,{path:'/work/Peça.ofcam',name:'Peça.ofcam'});assert.equal(JSON.stringify(h.state.recovery).includes('nativePath'),false);
 const recovery=await readProjectRecovery(h.host);assert.equal(recovery.raw,raw);await writeProjectHandle(recovery.projectHandle,raw+' ');assert.equal(await (await recovery.projectHandle.getFile()).text(),raw+' ');
 assert.equal(h.calls.filter(c=>c.command==='pick_save').length,1,'autosave reuses its native destination');
 h.rejectWrite='NotAllowedError: Disco protegido.';await assert.rejects(writeProjectHandle(handle,raw),{name:'NotAllowedError'});assert.equal(await (await handle.getFile()).text(),raw+' ');
 h.rejectWrite=null;await removeProjectRecovery(h.host);assert.equal(await readProjectRecovery(h.host),null);
}

// The language for each system dialog follows the latest interface preference.
{
 const h=harness({data:{settings:{'oficina-cam.language.v1':'es'}}}),bridge=await initializeDesktop(h.host);
 bridge.setCloseHandler(async()=>false);h.acceptClose=false;
 for(const [preference,expected] of [['es','es'],['pt','pt'],['en','en'],['fr','fr'],['it','it'],['de','de'],['ru','ru'],['tr','tr'],['pl','pl'],['xx','en']]){
  bridge.storage.setItem('oficina-cam.language.v1',preference);
  await assert.rejects(showProjectOpenPicker(h.host),{name:'AbortError'});
  await assert.rejects(showProjectSavePicker('Test.ofcam',h.host),{name:'AbortError'});
  await h.events.get('desktop-close-requested')();
  assert.deepEqual(h.calls.filter(({command})=>['pick_open','pick_save','confirm_close'].includes(command)).slice(-3).map(({args})=>args.language),[expected,expected,expected]);
 }
}

// Native project slots share a serial index lane but never share mesh files.
{
 const h=harness(),bridge=getDesktop(h.host),legacy={raw:'legacy',name:'Legacy.ofcam',savedAt:1,projectHandle:null,sourceHandle:null};
 await saveProjectRecovery(legacy,h.host);
 const a={...legacy,slotId:'tab-a',raw:'A',name:'A.ofcam',savedAt:2},b={...legacy,slotId:'tab-b',raw:'B',name:'B.ofcam',savedAt:3};
 await Promise.all([saveProjectRecovery(a,h.host),saveProjectRecovery(b,h.host)]);
 assert.equal(h.state['recovery-tab-tab-a'].raw,'A');assert.equal(h.state['recovery-tab-tab-b'].raw,'B');assert.equal(h.state.recovery.raw,'legacy');
 assert.deepEqual(await readProjectRecovery(h.host,'tab-a'),a);assert.deepEqual(await readProjectRecovery(h.host),b);
 assert.deepEqual(await listProjectRecoveries(h.host),[{slotId:'tab-b',name:'B.ofcam',savedAt:3},{slotId:'tab-a',name:'A.ofcam',savedAt:2},{slotId:'legacy',name:'Legacy.ofcam',savedAt:1}]);
 h.rejectWrite='NotAllowedError: Disk full.';await assert.rejects(saveProjectRecovery({...a,raw:'lost',savedAt:4},h.host));h.rejectWrite=null;
 assert.deepEqual(await readProjectRecovery(h.host,'tab-a'),a);assert.deepEqual(await readProjectRecovery(h.host,'tab-b'),b);
 h.rejectKey='recovery-index';h.rejectWrite='NotAllowedError: Index unavailable.';
 await assert.rejects(saveProjectRecovery({...a,raw:'A pending index',savedAt:4},h.host));h.rejectWrite=null;h.rejectKey=null;
 assert.deepEqual(await readProjectRecovery(h.host),b,'failed index update must preserve the previous latest project');
 assert.equal((await readProjectRecovery(h.host,'tab-a')).raw,'A pending index','the independent snapshot remains recoverable even if indexing fails');
 const interrupted=harness({data:h.state});
 assert.deepEqual(await readProjectRecovery(interrupted.host),b);
 assert.equal((await readProjectRecovery(interrupted.host,'tab-a')).raw,'A pending index');
 assert.deepEqual(await readProjectRecovery(h.host,'tab-b'),b);
 assert.equal((await readProjectRecovery(h.host,'legacy')).raw,'legacy');
 await saveProjectRecovery({...a,raw:'A2',savedAt:4},h.host);assert.equal((await readProjectRecovery(h.host)).raw,'A2');
 const restarted=harness({data:h.state});assert.equal((await readProjectRecovery(restarted.host,'tab-b')).raw,'B');assert.equal((await listProjectRecoveries(restarted.host)).length,3);
 for(const slot of ['../bad','a/b','a\\b','', 'x'.repeat(81)])await assert.rejects(bridge.readRecovery(slot),{name:'DataError'});
 await removeProjectRecovery(h.host,'tab-a');assert.equal((await readProjectRecovery(h.host)).raw,'B');assert.equal((await readProjectRecovery(h.host,'legacy')).raw,'legacy');
}

await checkRecoveryIndex((index,records=[])=>{
 const data=index?{'recovery-index':index}:{};
 for(const record of records)data[record.slotId?'recovery-tab-'+record.slotId:'recovery']=record;
 const h=harness({data});
 return {environment:h.host,writeCount:()=>h.calls.filter(({command})=>command.startsWith('write_')).length,
  failIndex(enabled){h.rejectKey='recovery-index';h.rejectWrite=enabled?'OperationError: Index unavailable.':null;},
  restart:()=>harness({data:h.state}).host};
});

// Negotiated binary transport must not begin a transfer at capacity.
{
 const slots=Array.from({length:10000},(_,i)=>({slotId:'s'+i,name:'Peca.ofcam',savedAt:i}));
 const h=harness({capability:'recovery-chunks-v1',data:{'recovery-index':{version:1,latest:'s9999',slots}}});
 const bridge=getDesktop(h.host);await bridge.ready();
 bridge.setFileMessageTranslator(desktopNotice);setLanguage('en',{persist:false});
 await assert.rejects(bridge.saveRecovery({slotId:'new',name:'Large.ofcam',savedAt:10000,raw:'x'.repeat(1024*1024)}),{name:'QuotaExceededError',code:'RECOVERY_INDEX_FULL',message:'Recovery copy limit reached.'});
 await assert.rejects(bridge.saveRecovery({...slots[0],savedAt:-1,raw:'bad'}),{name:'DataError'});
 assert.deepEqual(h.calls.map(({command})=>command),['desktop_ready','read_app_data','read_app_data']);
 for(const language of ['en','es','de','it','fr','ru','tr','pt']){
  setLanguage(language,{persist:false});
  const source='Limite de cópias de recuperação atingido.';
  assert.equal(desktopNotice(source),translateText(source,language));
 }
}

// Every exported artifact uses a native save dialog, and cancellation neither
// writes a file nor falls through to a browser download.
{
 const h=harness();
 for(const [kind,name,value] of [['gcode','programa.tap','G21\nG64\nM30\n'],['tools','fresas.json','{"nome":"Cônica"}'],['presets','presets.json','[]'],['stl','modelo.stl',new Blob([Uint8Array.from([0,7,255])])]]){
  h.save.push('/exports/'+name);assert.equal(await saveDownload(value,name,{kind,environment:h.host}),true);
  const bytes=value instanceof Blob?new Uint8Array(await value.arrayBuffer()):new TextEncoder().encode(value);assert.deepEqual(h.disk.get('/exports/'+name),bytes);
 }
 const writes=h.calls.filter(c=>c.command==='write_file').length;assert.equal(await saveDownload('cancelled','cancelled.tap',{kind:'gcode',environment:h.host}),false);assert.equal(h.calls.filter(c=>c.command==='write_file').length,writes);
}

// Closing waits for persistence and respects a native cancellation. A write
// failure must be presented as dirty; a rapid second close never duplicates it.
{
 const h=harness(),bridge=await initializeDesktop(h.host);let clean=false,checks=0;
 bridge.setCloseHandler(async()=>{checks++;return clean;});h.acceptClose=false;
 bridge.storage.setItem('tools','unsaved');await h.events.get('desktop-close-requested')();assert.equal(h.closed,0);assert.equal(h.state.settings.tools,'unsaved');assert.equal(h.calls.findLast(c=>c.command==='confirm_close').args.dirty,true);
 clean=true;h.acceptClose=true;await h.events.get('desktop-close-requested')();assert.equal(h.closed,1);assert.equal(h.calls.findLast(c=>c.command==='confirm_close').args.dirty,false);assert.equal(checks,2);
 h.rejectWrite='NotAllowedError: Disco cheio.';bridge.storage.setItem('tools','later');h.acceptClose=false;await h.events.get('desktop-close-requested')();assert.equal(h.closed,1);assert.equal(h.calls.findLast(c=>c.command==='confirm_close').args.dirty,true);h.rejectWrite=null;await bridge.flush();
 let release;bridge.setCloseHandler(()=>new Promise(resolve=>{release=resolve;}));const pending=h.events.get('desktop-close-requested')();await h.events.get('desktop-close-requested')();release(true);await pending;assert.equal(h.calls.filter(c=>c.command==='confirm_close').length,4);
}

// Entry point order is crucial: loading the app before restoring native settings
// would seed default tools over an existing user's library.
{
 const bootstrap=fs.readFileSync('src/app/desktop-bootstrap.js','utf8');assert.ok(bootstrap.indexOf('await initializeDesktop()')<bootstrap.indexOf("await import('./app.js')"));assert.ok(bootstrap.indexOf("await import('./app.js')")<bootstrap.indexOf('await desktop.ready()'));
 const app=fs.readFileSync('src/app/app.js','utf8');assert.match(app,/if\(!getDesktop\(\)\)window.addEventListener\('beforeunload'/);assert.match(app,/setCloseHandler/);assert.match(app,/toolLibrary.hasUnsavedChanges\(\)/);
}

// The CAD adapter exposes a fixed identity-guarded native command. It accepts no
// caller-supplied export path, server address, credential, or engine command.
{
 const calls=[],status={connected:true,activeDocumentId:'doc-1',busy:false,documents:[]};let fail=false;
 const bridge=getDesktop({__TAURI__:{core:{async invoke(command,args){calls.push({command,args});if(fail)throw 'BusyError: CAD em edição.';return command==='solidcraft_status'?status:{bytesBase64:'c3Rs'};}}}});
 assert.equal(await bridge.solidcraftStatus(),status);
 assert.deepEqual(await bridge.solidcraftExport({documentId:'doc-1',bodyId:'feature:1:Body',revision:4,path:'ignored.stl',host:'ignored',token:'ignored',command:'ignored'}),{bytesBase64:'c3Rs'});
 assert.deepEqual(calls,[{command:'solidcraft_status',args:{}},{command:'solidcraft_export',args:{selection:{documentId:'doc-1',bodyId:'feature:1:Body',revision:4}}}]);
 const documentKey='file-sha256:'+ 'a'.repeat(64);
 await bridge.solidcraftExport({documentId:'doc-2',documentKey,bodyId:'feature:1:Body',revision:0,path:'ignored.stl',token:'ignored'});
 assert.deepEqual(calls.at(-1),{command:'solidcraft_export',args:{selection:{documentId:'doc-2',documentKey,bodyId:'feature:1:Body',revision:0}}});
 const handlers={getContext(){},applyModel(){},setLink(){}},controller={updateNow(){},show(){}};
 bridge.setSolidCraftHandlers(handlers);assert.equal(bridge.getSolidCraftHandlers(),handlers);bridge.setSolidCraftController(controller);assert.equal(bridge.getSolidCraftController(),controller);bridge.setSolidCraftController(null);assert.equal(bridge.getSolidCraftController(),null);
 fail=true;await assert.rejects(bridge.solidcraftStatus(),{name:'BusyError',message:'CAD em edição.'});
 const bootstrap=fs.readFileSync('src/app/desktop-bootstrap.js','utf8'),page=fs.readFileSync('src/index.html','utf8');assert.match(bootstrap,/if\(desktop\)installSolidCraftUI\(desktop\)/);assert.doesNotMatch(page,/solidcraft-desktop\.js/);
}
// The manual is local and closable without reloading or replacing the working
// project. Internet links leave the WebView through the native command only.
{
 setLanguage('pt',{persist:false});
 const handlers=new Map(),insideHandlers=new Map(),nodes=[],external=[];let restored=0,prevented=0;
 const doc={activeElement:{focus(){restored++;}},defaultView:{dispatchEvent(){}},addEventListener:(name,fn)=>handlers.set(name,fn),body:{append:node=>nodes.push(node)},createElement(tag){const listeners=new Map(),node={tag,style:{},children:[],setAttribute(){},append(...children){this.children.push(...children);},addEventListener:(name,fn)=>listeners.set(name,fn),focus(){},showModal(){this.visible=true;},close(){this.visible=false;listeners.get('close')?.();},remove(){this.removed=true;},listeners};if(tag==='iframe')node.contentDocument={addEventListener:(name,fn)=>insideHandlers.set(name,fn)};return node;}};
 const click=(link,fn=handlers.get('click'))=>fn({target:{closest:()=>link},preventDefault(){prevented++;}}),link=(id,href,classes=[])=>({id,href,classList:{contains:value=>classes.includes(value)}});
 installDesktopLinks({openExternal:async url=>external.push(url)},doc);
 click(link('documentation','https://example.test/manual.html'));assert.equal(nodes.length,1);const dialog=nodes[0],frame=dialog.children[1];assert.equal(frame.src,'./manual.html');assert.equal(dialog.visible,true);
 click(link('documentation','https://example.test/manual.html'));assert.equal(nodes.length,1,'manual cannot duplicate');frame.listeners.get('load')();
 click(link('','https://github.com/gitalexcampos/oficina-cam'),insideHandlers.get('click'));assert.deepEqual(external,['https://github.com/gitalexcampos/oficina-cam']);
 click(link('','https://gitalexcampos.github.io/oficina-cam/',['open-app']),insideHandlers.get('click'));assert.equal(dialog.removed,true);assert.equal(restored,1);assert.equal(external.length,1,'return to app keeps the current local project');
 click(link('','./',['brand']));assert.equal(external.length,1);assert.equal(prevented,5);
 for(const [language,manual,filename] of [
  ['en','manual-en.html','File already closed.'],['es','manual-es.html','El archivo ya está cerrado.'],
  ['de','manual-de.html','Die Datei ist bereits geschlossen.'],['it','manual-it.html','Il file è già chiuso.'],
  ['fr','manual-fr.html','Le fichier est déjà fermé.'],['ru','manual-en.html','Файл уже закрыт.'],['tr','manual-tr.html','Dosya zaten kapalı.'],['pl','manual-pl.html','Plik jest już zamknięty.']
 ]){
  setLanguage(language,{persist:false});click(link('documentation','https://example.test/manual.html'));
  const opened=nodes.at(-1);assert.equal(opened.children[1].src,'./'+manual);opened.close();
  assert.equal(desktopNotice('Arquivo já fechado.'),filename);
  assert.equal(desktopNotice('driver: Peça 01.ofcam'),'driver: Peça 01.ofcam');
 }
 for(const [language,message] of [['fr','Le fichier dépasse 256 Mo.'],['ru','Размер файла превышает 256 МБ.'],['tr','Dosya boyutu 256 MB sınırını aşıyor.']]){
  setLanguage(language,{persist:false});
  const h=harness(),bridge=await initializeDesktop(h.host);
  installDesktopLinks(bridge,doc);h.rejectWrite='DataError: O arquivo excede 256 MB.';
  h.save.push('/new.ofcam');const file=await bridge.pick('project',true,'new.ofcam'),writer=await file.createWritable();
  await writer.write('test');
  await assert.rejects(writer.close(),{name:'DataError',message});
 }
 setLanguage('pt',{persist:false});
}
console.log('PASS: native settings durability, binary/Unicode file dialogs, remembered STL updates, project autosave/recovery, all exports, error propagation and close guards; browser fallback unchanged.');
