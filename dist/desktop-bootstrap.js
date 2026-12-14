import {initializeDesktop} from './desktop.js';
import {installDesktopLinks} from './desktop-ui.js';
import {installDesktopUpdaterUI} from './desktop-updater-ui.js';
import {installSolidCraftUI} from './solidcraft-desktop.js';
import {installMCPUI} from './mcp-desktop.js';
import {translateText} from './i18n.js';
try{
 const desktop=await initializeDesktop();
 await import('./app.js');
 if(desktop)installDesktopLinks(desktop);
 if(desktop)installDesktopUpdaterUI(desktop);
 if(desktop)installSolidCraftUI(desktop);
 if(desktop)await installMCPUI(desktop);
 if(desktop)await desktop.ready();
}catch(error){
 document.body.replaceChildren();const box=document.createElement('main'),title=document.createElement('h1'),message=document.createElement('p');title.textContent=translateText('Não foi possível iniciar o Oficina CAM');message.textContent=translateText(error?.message??String(error));box.append(title,message);document.body.append(box);
}
