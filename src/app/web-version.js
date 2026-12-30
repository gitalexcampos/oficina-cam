import {getLanguage,subscribeLanguage} from '../i18n/i18n.js';

const webVersionText={
 de:{title:'Webversion',version:'Anwendungsversion',message:'Speichern Sie Ihr Projekt und laden Sie die Seite im Browser neu, um die neueste veröffentlichte Version zu verwenden.',close:'Schließen'},
 it:{title:'Versione web',version:'Versione dell’applicazione',message:'Per caricare l’ultima versione pubblicata, salva il progetto e ricarica la pagina nel browser.',close:'Chiudi'},
 tr:{title:'Web sürümü',version:'Uygulama sürümü',message:'Yayımlanan en son sürümü yüklemek için projenizi kaydedin ve tarayıcı sayfasını yenileyin.',close:'Kapat'},pl:{title:'Wersja internetowa',version:'Wersja aplikacji',message:'Aby wczytać najnowszą opublikowaną wersję, zapisz projekt i odśwież stronę w przeglądarce.',close:'Zamknij'},'zh-TW':{title:'網頁版',version:'應用程式版本',message:'若要載入最新發布的版本，請先儲存專案，再重新整理瀏覽器頁面。',close:'關閉'},
 ru:{title:'Веб-версия',version:'Версия приложения',message:'Чтобы загрузить последнюю опубликованную версию, сохраните проект и обновите страницу в браузере.',close:'Закрыть'},
 fr:{title:'Version web',version:'Version de l’application',message:'Pour charger la dernière version publiée, enregistrez votre projet et actualisez la page du navigateur.',close:'Fermer'},
 pt:{title:'Versão web',version:'Versão do aplicativo',message:'Para carregar a versão publicada mais recente, salve seu projeto e atualize a página do navegador.',close:'Fechar'},
 en:{title:'Web version',version:'Application version',message:'To load the latest published version, save your project and refresh the browser page.',close:'Close'},
 es:{title:'Versión web',version:'Versión de la aplicación',message:'Para cargar la última versión publicada, guarde su proyecto y actualice la página del navegador.',close:'Cerrar'}
};
const desktopDownload={
 de:{label:'Desktop-App herunterladen',page:''},
 it:{label:'Scarica app desktop',page:''},
 tr:{label:'Masaüstü uygulamasını indir',page:''},pl:{label:'Pobierz aplikację na komputer',page:''},'zh-TW':{label:'下載桌面版應用程式',page:''},
 ru:{label:'Скачать приложение',page:''},
 fr:{label:'Télécharger l’appli de bureau',page:''},
 pt:{label:'Baixar versão desktop',page:'pt.html'},
 en:{label:'Download desktop app',page:''},
 es:{label:'Descargar versión de escritorio',page:'es.html'}
};

const ebookText={
 en:['E-book','A Beginner’s Guide to CNC and CAM'],
 pt:['E-book','Guia de CNC e CAM para iniciantes'],
 es:['Libro digital','Guía de CNC y CAM para principiantes'],
 de:['E-Book','Einsteigerleitfaden für CNC und CAM'],
 it:['E-book','Guida al CNC e al CAM per principianti'],
 fr:['Livre numérique','Guide du CNC et de la FAO pour débutants'],
 tr:['E-kitap','Yeni başlayanlar için CNC ve CAM kılavuzu'],pl:['E-book','Przewodnik po CNC i CAM dla początkujących'],'zh-TW':['電子書','CNC 與 CAM 新手指南'],
 ru:['Электронная книга','Руководство по ЧПУ и CAM для начинающих']
};

// Web, portable and desktop share one ordinary HTTPS link. On desktop the
// existing external-link handler opens the system browser on activation.
export function installEbookLink(versionButton,doc=globalThis.document){
 if(!versionButton)return null;
 const link=doc.createElement('a'),label=doc.createElement('span');
 link.id='ebook-link';link.target='_blank';link.rel='noopener noreferrer';
 link.setAttribute('data-i18n-skip','');
 link.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12M18 17v4"/><path d="M10 3v8l2.5-2 2.5 2V3"/></svg>';
 link.append(label);
 function render(){
  const language=getLanguage(),[name,title]=ebookText[language]??ebookText.en;
  label.textContent=name;link.title=name+' · '+title;link.setAttribute('aria-label',link.title);
  link.href=language==='pt'?'https://www.oficinacam.com/ebook-pt.html':'https://www.oficinacam.com/ebook.html';
 }
 render();versionButton.after(link);
 const unsubscribe=subscribeLanguage(render);
 return {link,destroy(){unsubscribe();link.remove();}};
}

// The tablet web build adds its offline status and PWA update action separately.
export function initWebVersionUI(after,doc=globalThis.document){
 const version=doc.querySelector('meta[name="application-version"]')?.content;
 if(!version)return null;
 const button=doc.createElement('button'),dialog=doc.createElement('dialog'),heading=doc.createElement('h2'),message=doc.createElement('p'),actions=doc.createElement('div'),close=doc.createElement('button');
 const download=doc.createElement('a');
 download.id='web-desktop-download';download.target='_blank';download.rel='noopener noreferrer';download.setAttribute('data-i18n-skip','');
 doc.getElementById('header-credit').prepend(download);
 button.id='web-version';button.type='button';button.textContent='v'+version;button.setAttribute('data-i18n-skip','');after.after(button);
 const ebook=installEbookLink(button,doc);
 dialog.id='web-version-dialog';dialog.className='desktop-update-dialog';dialog.setAttribute('data-i18n-skip','');dialog.setAttribute('aria-labelledby','web-version-title');heading.id='web-version-title';actions.className='desktop-update-actions';close.type='button';actions.append(close);dialog.append(heading,message,actions);doc.body.append(dialog);
 const render=()=>{
  const language=getLanguage(),text=webVersionText[language]??webVersionText.en,installer=desktopDownload[language]??desktopDownload.en;
  download.textContent=installer.label;download.href='https://www.oficinacam.com/'+installer.page+'#downloads';
  heading.textContent=text.title+' · v'+version;message.textContent=text.message;close.textContent=text.close;button.title=text.title+' · '+version;button.setAttribute('aria-label',text.version+' '+version+' · '+text.title);
 };
 button.onclick=()=>{if(!dialog.open){dialog.showModal();close.focus();}};close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>button.focus());
 render();const unsubscribe=subscribeLanguage(render);
 return {button,dialog,destroy(){unsubscribe();ebook.destroy();download.remove();button.remove();dialog.remove();}};
}
