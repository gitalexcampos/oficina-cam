import {drillPauseMilliseconds} from '../cam/2d/drilling.js';

// Programmed dwell at the bottom of a drilled hole. The spindle startup
// delay and planner synchronization blocks are separate controller commands.
export function drillDwellBlock(postId,seconds,unit){
 const ms=drillPauseMilliseconds(seconds);
 switch(postId){
  case 'mach3':
   // General Config > G04 Dwell in ms is local to the operator's controller.
   if(unit==='milliseconds')return 'G4 P'+ms;
   if(unit!=='seconds')throw Error('Confirme se o Mach3 usa segundos ou milissegundos para G4.');
   break;
  case 'ddcs31':case 'ddcs41':case 'ddcsexpert':case 'masso':
   // Digital Dream and MASSO manuals, G4/G04: P is milliseconds. Emit G04 to keep
   // even a 3 ms dwell distinct from the existing G4 P3 startup conversion.
   return 'G04 P'+ms;
  case 'mach4':case 'linuxcnc':case 'grbl':case 'fluidnc':
   break;
  default:
   throw Error('Este pós-processador não permite a pausa no fundo. Retire a pausa ou escolha um pós compatível.');
 }
 // Keep the decimal point even for whole seconds. Mach4 Mill can interpret
 // an integer P as milliseconds. GRBL, FluidNC and LinuxCNC use seconds.
 return 'G4 P'+(ms/1000).toFixed(3);
}
