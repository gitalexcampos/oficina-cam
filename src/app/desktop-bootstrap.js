import {initializeDesktop} from '../desktop/desktop.js';
import {installDesktopLinks} from '../desktop/desktop-ui.js';
import {installDesktopUpdaterUI} from '../desktop/desktop-updater-ui.js';
import {installEbookLink} from './web-version.js';
import {installSolidCraftUI} from '../desktop/solidcraft-desktop.js';
import {installMCPUI} from '../desktop/mcp-desktop.js';
import {translateText} from '../i18n/i18n.js';
try{
 const desktop=await initializeDesktop();
 if(desktop)globalThis.oficinaBoot?.language(desktop.storage.getItem('oficina-cam.language.v1'));
 await import('./app.js');
 if(desktop)installDesktopLinks(desktop);
 if(desktop)installDesktopUpdaterUI(desktop);
 if(desktop)installEbookLink(document.getElementById('desktop-update'));
 if(desktop)installSolidCraftUI(desktop);
 if(desktop)await installMCPUI(desktop);
 if(desktop)await desktop.ready();
}catch(error){
 globalThis.oficinaBoot?.dismiss();
 document.body.replaceChildren();const box=document.createElement('main'),title=document.createElement('h1'),message=document.createElement('p');title.textContent=translateText('Não foi possível iniciar o Oficina CAM');message.textContent=translateText(error?.message??String(error));box.append(title,message);document.body.append(box);
}
