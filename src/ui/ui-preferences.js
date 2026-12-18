import {appStorage} from '../desktop/desktop.js';
export const STARTUP_HIDDEN_KEY='oficina-cam.startup-hidden.v1';
export function shouldShowStartup(storage=appStorage()){
 try{return storage?.getItem(STARTUP_HIDDEN_KEY)!=='true';}catch{return true;}
}
export function setStartupHidden(hidden,storage=appStorage()){
 if(!storage?.setItem)throw Error('Não foi possível salvar a preferência neste navegador.');
 storage.setItem(STARTUP_HIDDEN_KEY,hidden?'true':'false');
}
