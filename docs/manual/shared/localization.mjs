import tr from '../tr/edition.mjs';
import pl from '../pl/edition.mjs';
import de from '../de/edition.mjs';
import it from '../it/edition.mjs';
import fr from '../fr/edition.mjs';
export const additionalEditions={de,it,fr,tr,pl};
export const manualLanguages={pt:'Português',en:'English',es:'Español',de:'Deutsch',it:'Italiano',fr:'Français',tr:'Türkçe',pl:'Polski'};
// Authored manual chrome. Chapter bodies are translated in dedicated modules.
export const manualShellTranslations={
 'Referência de campos e comandos':['Fields and commands reference','Referencia de campos y comandos'],
 'Um índice alfabético das explicações presentes no aplicativo. Use a busca para localizar um campo pelo nome.':['An alphabetical index of the explanations in the application. Search for a field by name.','Índice alfabético de las explicaciones de la aplicación. Use la búsqueda para localizar un campo por su nombre.'],
 'Os capítulos anteriores explicam os procedimentos e os exemplos. Esta referência reúne as descrições dos controles do aplicativo para uma consulta pontual.':['The preceding chapters explain procedures and examples. This reference collects application control descriptions for quick lookup.','Los capítulos anteriores explican los procedimientos y ejemplos. Esta referencia reúne las descripciones de los controles para una consulta rápida.'],
 'Índice alfabético':['Alphabetical index','Índice alfabético'],
 'Comece aqui':['Start here','Empiece aquí'],'Preparação':['Preparation','Preparación'],'Programação':['Programming','Programación'],'Bibliotecas':['Libraries','Bibliotecas'],'Conferir e executar':['Check and run','Comprobar y ejecutar'],'Consulta':['Reference','Consulta'],'Integração':['Integration','Integración'],'Operações':['Operations','Operaciones'],
 'Vista geral do Oficina CAM com modelo, árvore de operações e painel de programação':['Oficina CAM workspace with model, operation tree and programming panel','Vista general de Oficina CAM con modelo, árbol de operaciones y panel de programación'],
 'Vista da simulação de remoção de material no Oficina CAM':['Material removal simulation in Oficina CAM','Simulación de eliminación de material en Oficina CAM'],
 'Vista geral do aplicativo com modelo de exemplo. A disposição pode variar com a largura da janela.':['Application overview with an example model. Layout may vary with window width. Screenshots show the Portuguese interface; the controls are available in all three languages.','Vista general con un modelo de ejemplo. La disposición puede variar según la anchura de la ventana. Las capturas muestran la interfaz en portugués; los controles están disponibles en los tres idiomas.'],
 'Capítulos anterior e seguinte':['Previous and next chapters','Capítulos anterior y siguiente'],
 ' · capítulo ':[' · chapter ',' · capítulo '],'← Anterior':['← Previous','← Anterior'],'Próximo →':['Next →','Siguiente →'],
 'Manual ilustrado do Oficina CAM: projetos STL, montagem, ferramentas, seis operações, simulação e G-code Mach3, GRBL e LinuxCNC. Instruções, exemplos e referência de campos.':['Illustrated Oficina CAM manual: STL projects, setup, tools, six operations, simulation and Mach3, GRBL and LinuxCNC G-code. Instructions, examples and field reference.','Manual ilustrado de Oficina CAM: proyectos STL, montaje, herramientas, seis operaciones, simulación y G-code Mach3, GRBL y LinuxCNC. Instrucciones, ejemplos y referencia de campos.'],
 'Manual do Oficina CAM':['Oficina CAM manual','Manual de Oficina CAM'],'Pular para o conteúdo':['Skip to content','Saltar al contenido'],'Abrir índice do manual':['Open manual contents','Abrir índice del manual'],
 'Versão ':['Version ','Versión '],' · documentação ilustrada':[' · illustrated documentation',' · documentación ilustrada'],'Buscar ':['Search ','Buscar '],'Imprimir / PDF':['Print / PDF','Imprimir / PDF'],'Abrir aplicativo ↗':['Open application ↗','Abrir aplicación ↗'],
 'Índice do manual':['Manual contents','Índice del manual'],'Desenvolvido por Alex Campos':['Developed by Alex Campos','Desarrollado por Alex Campos'],'Código-fonte no GitHub ↗':['Source code on GitHub ↗','Código fuente en GitHub ↗'],'Ilustrações esquemáticas, sem escala.':['Schematic illustrations, not to scale.','Ilustraciones esquemáticas, sin escala.'],
 'Busca no manual':['Search manual','Buscar en el manual'],'Encontrar no manual':['Find in the manual','Encontrar en el manual'],'Função, parâmetro ou dúvida':['Feature, parameter or question','Función, parámetro o pregunta'],'Ex.: hélice, sobremetal, backup…':['E.g. helix, stock allowance, backup…','Ej.: hélice, material a dejar, copia…'],'Fechar busca':['Close search','Cerrar búsqueda'],
 'Documentação do comportamento implementado no Oficina CAM ':['Documentation of the behavior implemented in Oficina CAM ','Documentación del comportamiento implementado en Oficina CAM '],
 '. Os exemplos geométricos explicam os controles; as condições de corte devem corresponder à ferramenta, material e máquina. ':['. Geometric examples explain controls; cutting conditions must match the tool, material and machine. ','. Los ejemplos geométricos explican los controles; las condiciones de corte deben corresponder a la herramienta, material y máquina. '],
 'Relatar uma dúvida ou correção ↗':['Report a question or correction ↗','Comunicar una duda o corrección ↗'],'Nesta página':['On this page','En esta página'],'Seções do capítulo':['Chapter sections','Secciones del capítulo'],
 'Busque uma função, campo ou mensagem de erro. Ex.: hélice, Vc, recuperar.':['Search for a feature, field or error message. E.g. helix, Vc, recovery.','Busque una función, campo o mensaje de error. Ej.: hélice, Vc, recuperar.'],
 ' resultados':[' results',' resultados'],' · mostrando os primeiros 30; refine a busca':[' · showing the first 30; refine your search',' · se muestran los primeros 30; refine la búsqueda'],
 'Idioma':['Language','Idioma']
};
export function localizeManualText(source,language='pt',dictionary=manualShellTranslations){
 if(language==='pt')return source;
 if(dictionary===manualShellTranslations && additionalEditions[language])dictionary=additionalEditions[language].shell;
 const index=language==='en'?0:1;
 const entries=Object.entries(dictionary).sort((a,b)=>b[0].length-a[0].length),mapping=new Map(entries);
 if(!entries.length)return source;
 const expression=new RegExp(entries.map(([key])=>key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
 return source.replace(expression,key=>{const value=mapping.get(key);return Array.isArray(value)?value[index]:typeof value==='object'?value[language]??key:value;});
}
export function manualLanguageControls(language){return '<label class="manual-language-label">'+localizeManualText('Idioma',language)+' <select id="manual-language" aria-label="'+localizeManualText('Idioma',language)+'">'+Object.entries(manualLanguages).map(([code,label])=>'<option value="'+code+'"'+(code===language?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';}
export const manualLanguageScript="const languagePicker=document.getElementById('manual-language');if(languagePicker)languagePicker.addEventListener('change',()=>{const code=languagePicker.value;location.href=(code==='pt'?'manual.html':'manual-'+code+'.html')+location.hash;});";
