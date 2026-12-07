// Complete Spanish workflow chapters; public anchors match the source manual.
export const workflowChapters = [
{
id:'inicio',title:'Primeros pasos',group:'Empiece aquí',summary:'Del STL al proyecto guardado, con una secuencia sencilla para programar, comprobar y exportar.',
html:`
<p>Oficina CAM prepara trayectorias para una máquina CNC de tres ejes XYZ a partir de un modelo STL. Usted define la preparación, elige las herramientas y las operaciones, comprueba la eliminación simulada y exporta un programa para Mach3. El cálculo se realiza en el propio navegador; importar una pieza no envía su STL a GitHub.</p>
<p>Una instalación nueva usa inglés de forma predeterminada. Se conserva cualquier preferencia de idioma guardada expresamente. Puede elegir español, inglés o portugués en el selector junto a <strong>Documentación</strong>, en la ventana inicial o en <strong>Configuración de la aplicación</strong>; la documentación está disponible en los tres idiomas. En la ventana de inicio puede marcar «No mostrar esta ventana la próxima vez». Para recuperarla, abra el engranaje a la derecha de GitHub y active <strong>Mostrar ventana inicial al abrir</strong>.</p>
{{screenshot:workspace}}
<h2 id="inicio-primeiro-trabalho">Su primer trabajo</h2>
<ol>
<li><strong>Elija cómo empezar.</strong> En la ventana inicial, <strong>Empezar sin guardar</strong> abre una pieza de ejemplo. Para trabajar en un archivo desde el principio, utilice <strong>Crear y guardar un proyecto</strong>, indique el nombre y elija el destino del <code>.ofcam</code>.</li>
<li><strong>Importe el STL.</strong> En el navegador, <strong>Importar STL</strong> abre directamente el selector de archivos. En escritorio, elija Del equipo o De SolidCraft. Tras cargarlo, utilice Configurar STL para revisar el modelo y orientar la pieza. Compruebe las dimensiones X × Y × Z en la esquina superior izquierda de la vista.</li>
<li><strong>Oriente la pieza.</strong> La cara a la que accederá la herramienta debe mirar hacia arriba. Escriba las rotaciones o utilice los botones de 90° y aplique la orientación. Girar la cámara con el ratón no cambia la preparación.</li>
<li><strong>Defina bloque y origen.</strong> En <strong>Configuración</strong>, ajuste los márgenes y elija el cero G54. Puede seleccionar un punto en la parte superior o en la base del bloque. Consulte <a href="#bloco-origem">Bloque y origen</a> para distinguir la referencia del STL de la referencia de la máquina.</li>
<li><strong>Cree una operación.</strong> Pulse el icono de la estrategia en la barra superior. Utilice <strong>Pasadas</strong> para elegir la fresa, el ajuste predefinido y los parámetros. Revise también <strong>Herramienta</strong>, <strong>Geometría</strong> y <strong>Alturas</strong>.</li>
<li><strong>Calcule y añada.</strong> Pulse <strong>Calcular trayectoria</strong> dentro del panel. Compruebe el resultado y utilice <strong>Añadir operación</strong> para guardar la etapa en el árbol. Calcular por sí solo no equivale a guardar el proyecto.</li>
<li><strong>Prepare la secuencia.</strong> Repita el proceso para las otras etapas. Un trabajo puede combinar planeado, desbaste, acabado y recorte exterior. La elección y el orden dependen de la pieza y de la fijación.</li>
<li><strong>Compruebe y exporte.</strong> Marque las operaciones deseadas, ejecute la <a href="#simulacao">simulación</a> y abra <strong>Posprocesar</strong> para generar el <code>.tap</code>. Guarde también el <code>.ofcam</code> para continuar la programación más adelante.</li>
</ol>
<h2 id="inicio-escolher-estrategia">¿Qué estrategia abrir?</h2>
<table><thead><tr><th>Objetivo</th><th>Capítulo</th></tr></thead><tbody>
<tr><td>Pasar sobre la parte superior del bloque o rebajar una cara plana</td><td><a href="#faceamento">Planeado</a></td></tr>
<tr><td>Eliminar material mediante líneas por capas</td><td><a href="#desbaste-camadas">Desbaste por capas</a></td></tr>
<tr><td>Desbastar mediante contornos a varias alturas y reducir escalones en las paredes</td><td><a href="#adaptativo-3d">Desbaste adaptativo 3D</a></td></tr>
<tr><td>Cubrir un área accesible a la altura de acabado</td><td><a href="#desbaste-2d">Acabado plano</a></td></tr>
<tr><td>Cortar por dentro o por fuera de la silueta completa, con puentes opcionales</td><td><a href="#contorno-externo">Contorno 2D</a></td></tr>
<tr><td>Acabar una superficie tridimensional</td><td><a href="#paralelo-3d">Paralelo 3D</a></td></tr>
</tbody></table>
<h2 id="inicio-tres-arquivos">Tres archivos, tres finalidades</h2>
<p><strong>STL</strong> es la geometría de la pieza. <strong>OFCAM</strong> es el proyecto editable, con ese STL incorporado y la programación. <strong>TAP</strong> es el programa de movimientos para la CNC; no sustituye al proyecto. Las bibliotecas personales de <a href="#ferramentas">fresas</a> y <a href="#presets">ajustes predefinidos</a> tienen sus propias copias de seguridad JSON.</p>
<p>Los valores iniciales sirven para rellenar la interfaz; compruebe su herramienta, el material y la preparación. La simulación es una vista previa geométrica y no comprueba fijaciones, portaherramientas o recorridos de la máquina. Los capítulos de cada operación explican los supuestos del cálculo.</p>`
},
{
id:'interface',title:'Conocer la interfaz',group:'Empiece aquí',summary:'Barra superior, árbol, panel de parámetros, vista 3D, ayuda y atajos.',
html:`
<p>La pantalla se organiza en cuatro áreas: comandos en la barra superior, proyecto en el árbol izquierdo, vista 3D central y opciones en el panel derecho. Cada comando abre el contexto correspondiente. El mismo botón puede cerrar un panel ya abierto; los cambios pendientes de una operación pasan por la confirmación de añadir, actualizar o descartar.</p>
<h2 id="interface-barra">Comandos de la barra superior</h2>
<table><thead><tr><th>Comando</th><th>Qué hace</th></tr></thead><tbody>
<tr><td>Nuevo</td><td>Inicia un proyecto. Si la pestaña actual ya contiene trabajo, crea otra y conserva el proyecto anterior.</td></tr>
<tr><td>Abrir proyecto</td><td>Elige un <code>.ofcam</code> y restaura su programación y el STL incorporado. Abre otra pestaña si la actual ya contiene trabajo.</td></tr>
<tr><td>Guardar proyecto</td><td>Guarda directamente el proyecto. La primera vez solicita el destino; después actualiza el archivo vinculado cuando el navegador lo permite. El nombre del proyecto se guarda dentro del OFCAM y puede ser distinto del nombre del archivo.</td></tr>
<tr><td>Importar STL / Configurar STL</td><td>Sin modelo, abre el selector de archivos en el navegador o la elección Del equipo / De SolidCraft en escritorio. Tras importar, abre el mismo panel del modelo del árbol, con los controles de su origen.</td></tr>
<tr><td>Configuración</td><td>Abre Orientación, Origen y Bloque, compartidos por todas las operaciones.</td></tr>
<tr><td>Herramientas / Ajustes predefinidos</td><td>Abre las bibliotecas reutilizables de este navegador.</td></tr>
<tr><td>Iconos de las operaciones</td><td>Inicia una operación nueva con la estrategia elegida. Para editar una existente, utilice el árbol.</td></tr>
<tr><td>Calcular</td><td>Recalcula las operaciones ya añadidas. Con el árbol vacío, informa de que no hay operaciones; el borrador se calcula dentro de su panel.</td></tr>
<tr><td>Simular / Posprocesar</td><td>Abre la inspección de la eliminación y la exportación del programa Mach3.</td></tr>
</tbody></table>
<p>En la cabecera, <strong>Documentación</strong> abre este manual en el idioma seleccionado a su lado. El icono de GitHub lleva al código fuente y a la información del proyecto. El engranaje a su derecha abre <strong>Configuración de la aplicación</strong>: transferencia de bibliotecas, idioma, ventana inicial, actualización del STL y recuperación local. Los comandos compactos se distribuyen en más filas cuando no hay suficiente espacio, sin ocultarlos.</p>
<h2 id="interface-atualizacoes">Actualizar la aplicación de escritorio</h2>
<p>A partir de <strong>0.85.0</strong>, el botón junto a <strong>SpaceMouse</strong> muestra la versión instalada. Al abrir la aplicación de escritorio, se consulta la última versión estable del repositorio oficial de GitHub. Si hay una versión más reciente, el botón ofrece <strong>Actualizar</strong>; la consulta inicial no instala nada por sí sola.</p>
<ol><li>Termine los cálculos y guarde o descarte las ediciones pendientes de operaciones y bibliotecas.</li><li>Pulse el botón de versión. Si hay una actualización, la aplicación vuelve a consultar la versión e intenta guardar el proyecto y la configuración antes de continuar. Cancelar o fallar el guardado impide la instalación.</li><li>Siga el progreso de descarga, verificación de firma e instalación. El paquete corresponde a su sistema operativo, arquitectura y tipo de instalación.</li><li>La aplicación se reinicia al terminar. Si falla el reinicio automático, utilice <strong>Reiniciar aplicación</strong>. El sistema puede solicitar permisos o una contraseña de administrador para instalar, especialmente con los paquetes DEB.</li></ol>
<p>Una consulta correcta sin una versión más reciente informa de que ya utiliza la última versión disponible. Un error de conexión o del servidor se muestra como fallo de comprobación, nunca como confirmación de que está actualizado. La función está disponible en las instalaciones de escritorio Windows NSIS/MSI, Linux AppImage/DEB y macOS Apple Silicon/Intel; no aparece en el navegador. La firma de la actualización se verifica antes de instalar y es independiente de la firma o notarización del sistema operativo.</p>
<p><strong>La versión 0.84.0 y las anteriores requieren instalar manualmente 0.85.0 o posterior una vez</strong>, mediante los <a href="https://github.com/gitalexcampos/oficina-cam/releases" target="_blank" rel="noopener">instaladores de GitHub</a>. Después use el nuevo botón para futuras versiones. Conserve los archivos OFCAM y las copias de configuración para transferir o recuperar su trabajo; los datos locales permanecen separados de los archivos instalados.</p>
<h2 id="interface-arvore">Árbol del proyecto</h2>
<p><strong>Modelos</strong> abre los comandos del STL; <strong>Bloque y orientación</strong> y <strong>Origen G54</strong> llevan a la preparación. Cada tarjeta de operación muestra su nombre, tipo, herramienta, resultado y estimación de tiempo cuando está calculada. Utilice las flechas para cambiar el orden, <strong>Editar</strong> para abrir los parámetros y <strong>×</strong> para eliminar la etapa.</p>
<p>La casilla de una operación controla la trayectoria mostrada y su inclusión en la simulación y la exportación. Se pueden marcar varias. Pulsar el nombre para editar no equivale a marcar o desmarcar. El menú del botón derecho ofrece <strong>Actualizar trayectoria</strong>; en los modelos ofrece <strong>Actualizar modelo</strong>. Con el teclado, utilice <strong>Shift+F10</strong> sobre el elemento.</p>
<h2 id="interface-painel">Pestañas de una operación</h2>
<table><thead><tr><th>Pestaña</th><th>Contenido</th></tr></thead><tbody>
<tr><td>Pasadas</td><td>Estrategia, elección de la biblioteca, ajuste predefinido, tolerancia, separaciones y ajustes propios de la operación.</td></tr>
<tr><td>Herramienta</td><td>Geometría y medidas de la fresa, avances, RPM, referencias de corte y Z segura.</td></tr>
<tr><td>Geometría</td><td>Área XY, caras, cavidades o, en el contorno exterior, silueta y puentes.</td></tr>
<tr><td>Alturas</td><td>Líneas superior e inferior que delimitan el corte.</td></tr>
</tbody></table>
<p>El pie del panel reúne nombre, número T, cálculo y guardado de la operación. En una operación guardada aparece solo el nombre de la estrategia en lugar del selector completo. <strong>Gestionar biblioteca</strong> y <strong>Biblioteca de ajustes predefinidos</strong> ofrecen <strong>Volver a la operación</strong> cuando se abrieron desde ella.</p>
<h2 id="interface-vista">Vista 3D y ayuda</h2>
<p>Arrastre con el <strong>botón izquierdo</strong> para girar la cámara y con el <strong>derecho</strong> para desplazar la vista; la rueda controla el zoom. <strong>3D</strong>, <strong>Superior</strong>, <strong>Lateral</strong>, <strong>Ajustar</strong> y el cubo de orientación facilitan el encuadre. Estos controles no modifican la pieza, el cero o el programa. Las dimensiones mostradas son X × Y × Z, en milímetros.</p>
<p>Deje el cursor quieto durante aproximadamente 1,5 segundos sobre un campo o icono para abrir su explicación. El foco mediante el teclado también puede mostrar la ayuda. <strong>Esc</strong> cierra la ventana emergente. Las pestañas aceptan flechas, Home y End. La leyenda identifica rojo para hélice/rampa, verde para corte y amarillo para desplazamientos. Consulte <a href="#simulacao">Simulación y navegación</a> para SpaceMouse y controles de inspección.</p>`
},
{
id:'projetos',title:'Proyectos, guardado y recuperación',group:'Proyecto y preparación',summary:'Qué guarda OFCAM, cómo llevar el trabajo a otro PC y cómo funciona la protección automática.',
html:`
<p>El archivo <code>.ofcam</code> reúne los datos editables del trabajo y el STL incorporado. Para continuar en otro ordenador basta con llevar ese archivo; el STL original solo vuelve a ser necesario si quiere comprobar una actualización externa del modelo.</p>
<h2 id="projetos-abas">Varios proyectos en pestañas</h2>
<p><strong>Nuevo</strong>, a la izquierda de <strong>Abrir</strong>, inicia otro proyecto. Si la pestaña actual ya contiene trabajo, Nuevo y Abrir proyecto crean otra pestaña. Haga clic en su título para volver al proyecto: cada una conserva su modelo, configuración, operaciones, borrador, trayectorias calculadas, destino de archivo y estado de guardado automático. Cambiar de pestaña no exige recalcular trayectorias válidas. Las bibliotecas de fresas, máquinas y presets siguen compartidas por la aplicación.</p>
<p>La <strong>×</strong> de una pestaña cierra solo ese proyecto. Si hay cambios sin guardar, elija <strong>Guardar</strong>, <strong>Descartar</strong> o <strong>Cancelar</strong>. Cancelar o fallar el guardado mantiene abierta la pestaña. Termine o cancele un cálculo o una operación de archivo antes de cambiar de proyecto.</p>
<p>Cada proyecto tiene su propia copia de recuperación. En <strong>Configuración de la aplicación → Proyecto y recuperación</strong>, use el selector de copias locales para elegir el trabajo que desea recuperar. Recuperar otra copia conserva el proyecto en curso en su pestaña. Cambiar de pestaña conserva los resultados en memoria; reabrir un OFCAM guardado sigue requiriendo el recálculo explicado a continuación.</p>
<h2 id="projetos-inicio">Opciones de la ventana inicial</h2>
<table><thead><tr><th>Opción</th><th>Resultado</th></tr></thead><tbody>
<tr><td>Empezar sin guardar</td><td>Abre el modelo de ejemplo y mantiene desactivada la protección automática hasta el primer guardado. Esc tiene el mismo efecto cuando no se está revisando una importación de configuración.</td></tr>
<tr><td>Abrir proyecto existente</td><td>Elige un OFCAM ya creado. Cancelar la selección o encontrar un archivo no válido mantiene abierta la ventana inicial, con el mensaje correspondiente.</td></tr>
<tr><td>Crear y guardar un proyecto</td><td>Recibe un nombre y solicita de inmediato el destino del archivo. Si se cancela el guardado, conserva el nombre escrito.</td></tr>
<tr><td>Recuperar copia local</td><td>Restaura la copia disponible en este navegador. La opción no está disponible cuando no existe una recuperación accesible.</td></tr>
<tr><td>Importar configuración</td><td>Abre el JSON de configuración exportado desde otro ordenador, muestra las fresas, máquinas y ajustes predefinidos y solo sustituye la configuración después de Aplicar importación. La ventana inicial permanece abierta.</td></tr>
</tbody></table>
<h2 id="projetos-conteudo">Qué acompaña al proyecto</h2>
<table><thead><tr><th>Guardado en OFCAM</th><th>Separado o recalculado</th></tr></thead><tbody>
<tr><td>Malla STL incorporada, nombre y orientación de la pieza</td><td>El vínculo autorizado al archivo original depende de este navegador.</td></tr>
<tr><td>Márgenes del bloque, origen y sentidos de los ejes</td><td>No ajusta ni mide físicamente el cero en la CNC.</td></tr>
<tr><td>Operaciones, orden, selección, parámetros y datos de las fresas utilizadas</td><td>No se transfiere toda la biblioteca de herramientas.</td></tr>
<tr><td>Caras, cavidades, puentes manuales y borrador actual</td><td>Las regiones pueden necesitar revisión después de modificar el STL.</td></tr>
<tr><td>Preferencias de visualización admitidas, incluido el material simulado</td><td>No se almacenan las trayectorias calculadas ni la eliminación simulada.</td></tr>
</tbody></table>
<p>Por eso, <strong>volver a abrir un proyecto deja las operaciones pendientes</strong>. Utilice <strong>Recalcular operaciones</strong> antes de simular o exportar. El recálculo no empieza por sí solo. Los parámetros siguen rellenados; no es necesario rehacer la programación. <strong>Abrir un proyecto ya activa el guardado automático</strong>, sin tener que pulsar Guardar proyecto primero. El mensaje bajo el árbol indica si los cambios actualizarán el archivo o solo la copia local.</p>
<h2 id="projetos-gravar">Guardar, Guardar como y copia local</h2>
<ol>
<li>Defina el <strong>Nombre del proyecto</strong> en la ventana de creación o en <strong>Configuración de la aplicación → Proyecto y recuperación</strong>. Este título se guarda dentro del OFCAM y aparece en el árbol; el archivo puede tener otro nombre.</li>
<li>Pulse <strong>Guardar proyecto</strong> en la barra superior. La primera vez, el selector de destino propone el título como nombre del <code>.ofcam</code>. Elegir otro nombre de archivo no cambia el título del proyecto.</li>
<li>Los siguientes clics guardan en el mismo archivo autorizado. Sin acceso persistente a archivos, la primera vez solicita <strong>Nombre del proyecto</strong> y descarga un archivo con ese nombre. Los siguientes clics no repiten la pregunta.</li>
<li>Compruebe el mensaje de resultado debajo del árbol. Distingue entre archivo actualizado y recuperación guardada solo en el navegador.</li>
<li>Abra el engranaje y utilice <strong>Guardar proyecto como…</strong> para elegir otro destino. El selector conserva el título. En el modo de descarga, la pregunta <strong>Nombre del proyecto</strong> permite cambiarlo antes de descargar la copia.</li>
</ol>
<p>Abrir o recuperar un proyecto conserva el título guardado dentro de él, incluso si se cambió el nombre del archivo en el ordenador. Los caracteres incompatibles con nombres de archivo se adaptan solo en el nombre de archivo propuesto.</p>
<p>Después de abrir un proyecto o completar el primer guardado, los cambios se agrupan para evitar guardar todo el STL con cada tecla: normalmente hay un intervalo de cuatro segundos desde el último cambio, con un intento de guardado en un máximo de treinta segundos mientras continúa editando. Es una programación temporal, no una garantía de finalización en un tiempo fijo. Los cálculos, los permisos y el almacenamiento del navegador pueden afectar al resultado.</p>
<p>Cuando existe un permiso persistente de escritura, la aplicación intenta actualizar el archivo vinculado y guardar una copia local. La autorización se solicita solo cuando es necesaria; si no se concede, el mensaje indica cómo autorizar con <strong>Guardar proyecto</strong>. Sin acceso persistente, la protección mantiene la copia de recuperación; <strong>un archivo ya descargado no se sustituye automáticamente</strong>. Pulse Guardar proyecto para descargar una versión actualizada antes de transferir el trabajo.</p>
<h2 id="projetos-recuperar">Recuperar y cambiar de ordenador</h2>
<p>La recuperación permanece en el mismo navegador, perfil y dirección de la aplicación. Se puede acceder desde la ventana inicial o desde <strong>Configuración de la aplicación → Recuperar copia local</strong>. No es un historial de versiones ni una copia en su cuenta de GitHub. Borrar los datos del sitio, utilizar navegación privada o cambiar de navegador puede hacer que deje de estar disponible.</p>
<p>Para llevar un trabajo completo, guarde el OFCAM y ábralo en el otro ordenador. Una fresa que no exista en la nueva biblioteca sigue rellenada en la operación con sus datos del proyecto. Para transferir también las bibliotecas reutilizables, utilice la copia conjunta descrita a continuación.</p>
<h2 id="projetos-configuracoes">Transferir la configuración de la aplicación</h2>
<ol>
<li>Abra el <strong>engranaje a la derecha de GitHub</strong> y pulse <strong>Exportar configuración</strong>.</li>
<li>El JSON reúne las bibliotecas de <strong>fresas, máquinas y ajustes predefinidos</strong>, el idioma y la preferencia de la ventana inicial. Lleve el archivo al otro ordenador.</li>
<li>En el destino, utilice el cuadro <strong>Importar configuración</strong> de la ventana inicial o el mismo comando del engranaje. Elija el JSON y revise las cantidades de la vista previa antes de aplicarlo.</li>
<li><strong>Aplicar importación</strong> sustituye esas bibliotecas locales; no las combina. Cancele para conservarlas o expórtelas antes si quiere una copia.</li>
</ol>
<p>Importar la configuración al inicio no crea, abre ni recupera un proyecto. Se conserva el nombre escrito. Las demás acciones esperan mientras se lee o aplica el archivo. En la vista previa, <strong>Cancelar</strong> o <strong>Esc</strong> abandona solo la importación y mantiene abierta la ventana inicial. Al aplicar se actualizan el idioma y la preferencia de inicio; después elija cómo comenzar el trabajo.</p>
<p>El proyecto abierto conserva sus operaciones, parámetros de herramienta y máquina aplicada. La copia de configuración no incluye su STL, proyectos, copia de recuperación ni permisos de acceso a archivos. Lleve también el <code>.ofcam</code> para transferir el mecanizado. Los ajustes predefinidos sin herramienta correspondiente se indican en la vista previa y se conservan para cuando la herramienta esté disponible.</p>
<p>El mismo panel permite cambiar el idioma, activar <strong>Mostrar ventana inicial al abrir</strong>, <strong>Actualizar STL actual</strong> y <strong>Recuperar copia local</strong>. La actualización del STL sigue las reglas del panel del modelo: conserva las trayectorias si la geometría no cambió y exige recalcular si cambió.</p>
<p>El formato admite proyectos de hasta 40 MB y hasta 20 operaciones. Si el mensaje indica que no se pudo guardar, mantenga abierta la sesión, corrija la condición indicada y utilice Guardar como o una descarga. No confunda una trayectoria calculada, una operación añadida y un proyecto guardado: son tres etapas diferentes.</p>`
},
{
id:'modelo',title:'STL y orientación de la pieza',group:'Proyecto y preparación',summary:'Importar, orientar, actualizar y exportar la malla incorporada sin confundir la pieza con la cámara.',
html:`
<p>El STL proporciona los triángulos utilizados para calcular el CAM. La aplicación admite STL binario o ASCII e interpreta las coordenadas en milímetros. Como el formato no aporta una unidad fiable para este flujo, compruebe el tamaño mostrado antes de programar. Si el modelo está a una escala incorrecta, ajústelo en el programa que generó el STL y vuelva a exportarlo; Oficina CAM no dispone de una herramienta de escala.</p>
<h2 id="modelo-importar">Importar y comprobar</h2>
<ol>
<li>Pulse <strong>Importar STL</strong>. En el navegador, seleccione directamente el archivo; en escritorio, elija Del equipo para un archivo o De SolidCraft para un cuerpo CAD.</li>
<li>Compruebe el nombre, las dimensiones X × Y × Z y la cantidad de caras.</li>
<li>Ajuste la orientación en el panel que se abre después de importar.</li>
<li>Defina los márgenes y el origen y después cree las operaciones.</li>
</ol>
<p>La entrada admite archivos de hasta 25 MB y 250 mil triángulos. El modelo debe tener dimensiones válidas en los tres ejes, de al menos 0,001 mm y como máximo 2.000 mm. El importador recoloca la malla: los mínimos X e Y quedan en cero y el punto más alto del STL queda en Z0. Esto no significa que el cero G54 de la máquina tenga que estar obligatoriamente en ese punto.</p>
<p>Con un modelo cargado, el comando cambia a <strong>Configurar STL</strong>. Este comando y el clic en el modelo del árbol abren el mismo panel, siempre para la pestaña de proyecto activa. Los controles corresponden al origen del modelo: un archivo del ordenador o un vínculo con SolidCraft. <strong>Orientar pieza</strong> abre la orientación; Exportar STL recupera la malla incorporada. El navegador mantiene la importación directa de archivos, sin selector CAD.</p>
<h2 id="modelo-orientacao">Controles de orientación</h2>
<table><thead><tr><th>Campo o comando</th><th>Unidad / inicio</th><th>Uso</th></tr></thead><tbody>
<tr><td>Rotación X, Y y Z</td><td>Grados; 0° en el STL importado</td><td>Define ángulos absolutos respecto a la malla original. El orden aplicado es X → Y → Z.</td></tr>
<tr><td>−90° / +90°</td><td>Incremento por eje</td><td>Realiza un cuarto de vuelta y aplica la preparación.</td></tr>
<tr><td>Aplicar orientación</td><td>Después de escribir los ángulos</td><td>Transforma la malla utilizada en el cálculo y ajusta el bloque, conservando los márgenes.</td></tr>
<tr><td>Restaurar orientación original</td><td>Vuelve a 0°, 0°, 0°</td><td>Regresa a la orientación de entrada sin acumular giros sucesivos.</td></tr>
</tbody></table>
<p>Ejemplo: para colocar la otra cara de la pieza hacia arriba, una rotación de 180° en X puede ser adecuada para la geometría. Después de aplicarla, compruebe de nuevo Z+, las dimensiones y la posición del cero. La aplicación no mueve ejes A, B o C; la pieza debe montarse físicamente en la posición programada.</p>
<p>Escribir un ángulo deja una orientación pendiente e impide calcular hasta aplicarla. Cambiar la preparación marca las trayectorias existentes para recalcular. Se mantienen las selecciones que pueden reconocerse, pero las inclinaciones pueden invalidar cavidades y puentes definidos en el plano XY. La cámara sigue siendo independiente: arrastrar la imagen solo cambia la manera de ver la misma preparación.</p>
<h2 id="modelo-atualizar">Actualizar el archivo vinculado</h2>
<p>Para un STL importado del ordenador, pulse Configurar STL o el modelo del árbol y utilice <strong>Actualizar modelo</strong>, también disponible en el menú del botón derecho. La aplicación intenta volver a leer el STL autorizado previamente. Si la geometría no ha cambiado, conserva las trayectorias; si ha cambiado, actualiza la malla, intenta mantener las regiones reconocibles y deja pendientes las operaciones. El mismo panel ofrece Exportar STL y Orientar pieza.</p>
<p>Cuando no hay un vínculo disponible, el archivo ya no existe o el navegador no puede volver a abrirlo, será necesario localizar el STL. Un permiso denegado puede exigir autorizar de nuevo el archivo. Este acceso depende del navegador y no se transporta libremente a otro PC mediante el OFCAM. Cancelar la selección o fallar en la lectura conserva el trabajo actual.</p>
<h2 id="modelo-solidcraft">Integración con SolidCraft en escritorio</h2>
<p>Utilice <strong>Importar STL → De SolidCraft</strong> para conectar ambas aplicaciones en el mismo ordenador. La conexión lee un cuerpo del documento activo; no modifica el diseño en SolidCraft. La versión web no ofrece este integrador y sigue abriendo directamente el selector de STL.</p>
<figure><svg viewBox="0 0 760 150" role="img" aria-labelledby="modelo-solidcraft-fluxo-title"><title id="modelo-solidcraft-fluxo-title">Del cuerpo CAD al proyecto CAM</title><desc>El cuerpo del documento activo de SolidCraft actualiza la malla incorporada de la pestaña CAM activa; los cambios requieren revisar y recalcular las operaciones.</desc><g fill="#e9f2fa" stroke="#66869e" stroke-width="2"><rect x="10" y="20" width="218" height="90" rx="10"/><rect x="270" y="20" width="218" height="90" rx="10"/><rect x="530" y="20" width="218" height="90" rx="10"/></g><path d="M234 65h28m-8-7 8 7-8 7M494 65h28m-8-7 8 7-8 7" fill="none" stroke="#367bb0" stroke-width="3"/><g fill="#183347" text-anchor="middle" font-family="sans-serif" font-size="17"><text x="119" y="54">SolidCraft</text><text x="119" y="82">Documento activo + cuerpo</text><text x="379" y="54">STL incorporado</text><text x="379" y="82">Pestaña CAM activa</text><text x="639" y="54">Operaciones</text><text x="639" y="82">Revisar y recalcular</text></g></svg><figcaption>El vínculo actualiza la geometría; la programación continúa en el proyecto CAM.</figcaption></figure>
<h3 id="modelo-solidcraft-conectar">Elegir el cuerpo y controlar el vínculo</h3>
<ol>
<li>Abra la pieza en SolidCraft y mantenga activa su pestaña. Si la conexión no está disponible, active <strong>Preferences → Assistant → Agents through MCP → Let AI agents connect</strong>, según el <a href="https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md" target="_blank" rel="noopener">protocolo oficial de SolidCraft</a>.</li>
<li>En Oficina CAM de escritorio, abra <strong>Importar STL → De SolidCraft</strong>, utilice Buscar documentos y seleccione el cuerpo deseado. Para elegir un cuerpo de otro documento, active primero esa pestaña en SolidCraft.</li>
<li>Utilice Importar y vincular. Compruebe dimensiones, orientación, bloque y cero G54. El botón cambia a Configurar STL. Este y el modelo del árbol abren el mismo panel de configuración del vínculo.</li>
<li>Edite la pieza en SolidCraft. Cuando un cambio terminado modifica la malla, CAM sustituye el modelo y conserva los parámetros de las operaciones. Las trayectorias quedan pendientes; revise las regiones señaladas y utilice <strong>Recalcular operaciones</strong> antes de simular o exportar.</li>
<li>Utilice <strong>Desvincular</strong> para detener la sincronización y continuar con la malla actual.</li>
</ol>
<p>No hay un botón SolidCraft separado en la cabecera. Todos los controles del modelo vinculado están en su panel:</p>
<table><thead><tr><th>Control</th><th>Resultado</th></tr></thead><tbody>
<tr><td>Buscar documentos / Cuerpo / Importar y vincular</td><td>Elige el cuerpo del documento activo de SolidCraft e incorpora su malla al proyecto CAM.</td></tr>
<tr><td>Actualizar automáticamente</td><td>Empieza activado. Recibe los cambios terminados sin solicitar cada lectura.</td></tr>
<tr><td>Actualizar ahora</td><td>Consulta el vínculo manualmente, incluso si las actualizaciones automáticas están desactivadas.</td></tr>
<tr><td>Desvincular</td><td>Detiene la conexión y conserva la malla actual y la programación.</td></tr>
<tr><td>Exportar STL / Orientar pieza</td><td>Exporta la malla incorporada o abre su orientación CAM, como con un modelo importado de archivo.</td></tr>
</tbody></table>
<h3 id="modelo-solidcraft-sincronizar">Sincronización, pestañas y recálculo</h3>
<p>Solo se sincroniza la pestaña de proyecto activa en CAM. Cada pestaña conserva su propio cuerpo, vínculo y malla; las pestañas inactivas no reciben cambios en segundo plano. La actualización también espera mientras CAM calcula, simula o mantiene una edición pendiente, y mientras otro documento está activo en SolidCraft. Vuelva a la pestaña CAM deseada y al documento CAD vinculado, y termine la actividad pendiente para sincronizar. Una revisión sin cambios geométricos conserva las trayectorias. La aplicación no cambia automáticamente a un cuerpo con el mismo nombre si el original se elimina o se recrea.</p>
<p>Si cambia la geometría, se conservan los parámetros de mecanizado. La aplicación intenta preservar las selecciones reconocibles de caras y cavidades y señala las demás para revisión. Compruebe también orientación, bloque, origen y límites antes de recalcular; el vínculo no recalcula ni ejecuta el mecanizado automáticamente.</p>
<h3 id="modelo-solidcraft-reconectar">Reabrir, trasladar y límites de la conexión</h3>
<p>El <code>.ofcam</code> conserva la malla incorporada: puede cerrar SolidCraft y seguir trabajando en CAM. Si el documento CAD está guardado, el vínculo también conserva un identificador opaco de ese archivo. Con la actualización automática activada, al reabrir SolidCraft o restaurar el proyecto CAM se reconectan el mismo archivo y cuerpo cuando la coincidencia es única, aunque cambie el identificador de sesión. Con la actualización automática desactivada, utilice Actualizar ahora para reconectar ese vínculo manualmente. Los nombres iguales no bastan. Los documentos sin guardar, archivos movidos, vínculos antiguos sin este identificador o coincidencias ambiguas requieren seleccionar y vincular el cuerpo otra vez. Las credenciales y rutas locales completas no se guardan en el proyecto.</p>
<p>La transferencia utiliza una malla STL en milímetros, con una desviación de teselación solicitada de <strong>0,01 mm</strong>. Este valor es independiente de la tolerancia de la trayectoria. Actualiza la malla sin una asociación exacta a las caras paramétricas del CAD. Las caras y cavidades se conservan solo cuando se reconoce su geometría; las demás selecciones requieren revisión.</p>
<p>Como al importar un STL, la malla se recoloca con el mínimo X/Y en cero y su parte superior en Z0, antes de la orientación CAM. Una traslación global del cuerpo en CAD no mueve el cero de la máquina. Los cambios en los límites de la pieza pueden cambiar esta colocación; compruebe bloque, alturas y selecciones después de actualizar.</p>
<h2 id="modelo-exportar">Exportar el STL incorporado</h2>
<p><strong>Exportar STL</strong>, en el panel del modelo, descarga la malla incorporada como STL binario. Exporta la geometría de entrada recolocada por el importador, <strong>antes de la rotación CAM</strong>. No incluye márgenes del bloque, cero G54, trayectorias, puentes de mecanizado ni la forma eliminada por la simulación. Utilícelo para recuperar la geometría contenida en el proyecto; OFCAM sigue siendo el formato para preservar la programación.</p>`
},
{
id:'bloco-origem',title:'Bloque y punto cero G54',group:'Proyecto y preparación',summary:'Márgenes independientes, puntos en la parte superior y en la base y sentido de los ejes exportados.',
html:`
<p>El bloque representa el material inicial y el origen define cómo se expresarán sus coordenadas en el programa. Estos ajustes se comparten en la secuencia. Se permite cambiar la preparación después de crear operaciones, pero hay que recalcular las trayectorias.</p>
{{diagram:bloco-origem}}
<h2 id="bloco-origem-margens">Dimensiones y márgenes</h2>
<table><thead><tr><th>Campo</th><th>Predeterminado</th><th>Qué añade</th></tr></thead><tbody>
<tr><td>Margen X · mm</td><td>0</td><td>Material a cada lado de X; 2 mm aumentan la dimensión total en 4 mm.</td></tr>
<tr><td>Margen Y · mm</td><td>0</td><td>Material a cada lado de Y, independientemente de X.</td></tr>
<tr><td>Margen superior · mm</td><td>0</td><td>Material por encima del punto más alto del STL.</td></tr>
<tr><td>Margen inferior · mm</td><td>0</td><td>Material por debajo de la base del STL; no desplaza la pieza.</td></tr>
</tbody></table>
<p>Para un STL de 60 × 40 × 12 mm, los márgenes X = 2, Y = 3, superior = 1 e inferior = 2 producen un bloque de <strong>64 × 46 × 15 mm</strong>. En el sistema recolocado del modelo, ese bloque va de X−2 a X62, de Y−3 a Y43 y de Z−14 a Z+1. Las dimensiones permanecen visibles en la vista 3D.</p>
<p>El margen inferior no permite automáticamente cortar por debajo del STL. Las estrategias conservan sus límites de profundidad; <a href="#contorno-externo">Contorno 2D</a> permite utilizar ese margen para el recorte, respetando la base del bloque. El <strong>margen exterior del Planeado</strong> tiene otra finalidad: amplía únicamente la cobertura de esa operación y no modifica estas dimensiones.</p>
<h2 id="bloco-origem-campos">Configuración del origen</h2>
<table><thead><tr><th>Campo</th><th>Predeterminado / opciones</th><th>Significado</th></tr></thead><tbody>
<tr><td>Referencia XY</td><td>Límites del bloque</td><td>Utiliza la caja del bloque, la caja del STL o una posición personalizada para elegir X0 e Y0.</td></tr>
<tr><td>Cuadrícula de nueve puntos</td><td>Esquina X mínimo / Y mínimo</td><td>Cuatro esquinas, cuatro puntos medios de borde o centro de la referencia XY.</td></tr>
<tr><td>Cero X / Cero Y en el modelo</td><td>mm; visibles en el modo personalizado</td><td>Coordenadas del cero en el STL recolocado, cuyos mínimos XY son cero.</td></tr>
<tr><td>Referencia Z</td><td>Parte superior del modelo STL</td><td>Parte superior o base del modelo, parte superior o base del bloque, o altura personalizada.</td></tr>
<tr><td>Cero Z en el modelo</td><td>mm; modo personalizado</td><td>Altura del cero respecto a la parte superior del STL: positiva por encima y negativa por debajo.</td></tr>
<tr><td>Dirección de X positivo</td><td>X+ de la pieza</td><td>Puede apuntar hacia X+, Y+, X− o Y− de la pieza; Y acompaña la rotación y Z sigue hacia arriba.</td></tr>
<tr><td>Invertir X e Y · 180°</td><td>Comando</td><td>Gira los dos ejes en el plano; no refleja la geometría.</td></tr>
</tbody></table>
<h2 id="bloco-origem-clique">Elegir directamente en la vista</h2>
<ol>
<li>Utilice <strong>Elegir directamente en la vista 3D</strong> en el panel o <strong>Definir cero</strong> sobre la vista.</li>
<li>Observe los nueve puntos en la parte superior y los nueve en la base del bloque. Gire la cámara si necesita separar puntos superpuestos.</li>
<li>Pulse la esquina, el punto medio o el centro deseado. La referencia XY pasa a ser el bloque y la referencia Z cambia automáticamente a la parte superior o la base elegida.</li>
<li>Compruebe las flechas y el resumen G54 antes de recalcular.</li>
</ol>
<p>En el ejemplo del bloque anterior, elegir la esquina mínima de la parte superior sitúa el cero en el modelo en X−2, Y−3, Z+1. La parte superior del STL pasa a estar en G54 Z−1. Elegir la base del bloque sitúa Z0 en −14 del modelo y la parte superior del STL pasa a G54 Z+14. La pieza no se mueve: cambia el sistema de referencia.</p>
<p>Debe definir la misma referencia en la máquina. La aplicación calcula y exporta coordenadas, pero no mide ni configura automáticamente G54 en Mach3. Consulte <a href="#alturas">Alturas y límites</a> para distinguir cero, plano de corte y Z segura.</p>`
},
{
id:'operacoes',title:'Crear y organizar operaciones',group:'Programación',summary:'Borradores, edición, selección, recálculo y el orden utilizado en la simulación y en el G-code.',
html:`
<p>Una operación guarda una estrategia, una copia de los datos de la fresa, parámetros de corte, límites y selecciones propias. El árbol reúne esas etapas en el orden de ejecución. La aplicación permite hasta veinte operaciones en el mismo proyecto.</p>
<h2 id="operacoes-criar">De la programación a la tarjeta del árbol</h2>
<ol>
<li>Pulse la estrategia deseada en la barra superior para abrir un borrador.</li>
<li>Compruebe la herramienta. Las operaciones nuevas utilizan la T1 de la biblioteca; <a href="#paralelo-3d">Paralelo 3D</a> utiliza T2. Si esos registros han cambiado, compruebe los valores realmente rellenados.</li>
<li>Configure Pasadas, Herramienta, Geometría y Alturas. Asigne un nombre que identifique la etapa y compruebe el número T.</li>
<li>Utilice <strong>Calcular trayectoria</strong> en el propio panel. El cálculo muestra el progreso y permite cancelar; un resultado incompleto no queda disponible para exportar.</li>
<li>Compruebe la trayectoria y pulse <strong>Añadir operación</strong>. Aparecerá marcada en el árbol.</li>
</ol>
<p>Puede salir de un borrador todavía sin calcular. La confirmación permite <strong>Añadir</strong> con trayectoria pendiente, <strong>No añadir</strong> o <strong>Seguir editando</strong>. Esto evita perder los parámetros ya rellenados, pero la operación pendiente todavía necesita calcularse.</p>
<h2 id="operacoes-editar">Editar sin cambiar la estrategia</h2>
<p>Pulse la tarjeta o <strong>Editar</strong>. Se restauran los campos y las selecciones de esa operación. El tipo queda fijo y aparece como nombre compacto en la pestaña Pasadas. Para utilizar otra estrategia, cree otra operación desde el menú superior.</p>
<p>Modificar parámetros invalida el resultado de la edición. Calcule y utilice <strong>Actualizar operación</strong> para sustituir la versión guardada. <strong>Descartar edición</strong> abandona los cambios del panel y mantiene la operación guardada. Al cambiar de panel o cerrarlo, la confirmación ofrece actualizar, descartar o continuar. La fresa del proyecto sigue rellenada aunque no exista en la biblioteca local.</p>
<h2 id="operacoes-controles">Controles de la secuencia</h2>
<table><thead><tr><th>Control</th><th>Efecto</th></tr></thead><tbody>
<tr><td>Casilla de selección</td><td>Incluye la etapa en la visualización de trayectorias, la simulación y la exportación; no la elimina del proyecto.</td></tr>
<tr><td>Subir / Bajar</td><td>Cambia la posición en la secuencia. El programa y la simulación siguen ese orden.</td></tr>
<tr><td>Editar</td><td>Carga los parámetros en el panel sin cambiar las casillas marcadas.</td></tr>
<tr><td>Eliminar</td><td>Quita la operación. El archivo de proyecto guardado anteriormente no es una función automática de deshacer para la sesión.</td></tr>
<tr><td>Botón derecho → Actualizar trayectoria</td><td>Recalcula únicamente esa operación, con sus parámetros guardados.</td></tr>
<tr><td>Recalcular operaciones</td><td>Aparece cuando hay un resultado pendiente y recalcula toda la secuencia, incluidas las operaciones desmarcadas.</td></tr>
</tbody></table>
<h2 id="operacoes-recalculo">Cuándo recalcular</h2>
<p>Editar origen, márgenes u orientación actualiza la preparación compartida y destaca las tarjetas que han perdido su trayectoria válida. Cambiar el STL también exige recalcular y puede exigir revisar Geometría. Abrir un OFCAM restaura los parámetros, pero sus trayectorias siempre se recalculan.</p>
<p>El botón <strong>Calcular</strong> de la barra superior y <strong>Recalcular operaciones</strong> trabajan sobre <strong>todas las operaciones guardadas</strong>, no solo las marcadas o pendientes. La ventana de progreso indica la etapa actual y la cantidad procesada. Los errores dejan pendiente la operación correspondiente; los mensajes indican qué corregir. Utilice el menú contextual para actualizar solo una.</p>
<p>El Acabado plano puede depender de la altura de la operación inmediatamente anterior, aunque esté desmarcada. Con la referencia <strong>Operación anterior</strong>, los cambios en esa etapa o en el orden del árbol exigen recalcular los acabados dependientes. Si la predecesora está pendiente, recalcule primero esa etapa o utilice el recálculo de la secuencia.</p>
<p>Resuelva una edición pendiente y aplique los ángulos de orientación escritos antes de iniciar un recálculo general. Después, compruebe la selección de operaciones y la <a href="#simulacao">eliminación acumulada</a>. Las casillas controlan la simulación y la exportación. En Desbaste adaptativo 3D, <strong>Usar material de las operaciones anteriores</strong> activa el cálculo sobre el material previsto después de todas las predecesoras, incluidas las desmarcadas. Recalcule las pendientes en el orden del árbol. Modificar, eliminar o reordenar una predecesora deja pendientes de recálculo los REST dependientes. Con la opción desactivada, cada operación mantiene los supuestos de material de su propia estrategia.</p>
<h2 id="operacoes-tempo">Tiempo estimado y archivo final</h2>
<p>Cuando hay una trayectoria calculada, la tarjeta muestra horas, minutos y segundos. El total de la esquina inferior derecha suma todas las operaciones del proyecto, incluidas las desmarcadas; una operación actual todavía no añadida se indica por separado. El tiempo considera los límites y la aceleración de la <a href="#maquinas">máquina aplicada</a>, cambios de dirección, rápidos y pausas programadas. Configure la duración manual de los cambios de herramienta si quiere incluirla. El <a href="#gcode">archivo final</a>, en cambio, contiene únicamente las operaciones marcadas.</p>`
},
{
id:'geometria',title:'Límites por silueta, caras y cavidades',group:'Programación',summary:'Seleccionar áreas en cadena, reunir varias regiones y comprender la proyección XY utilizada por el cálculo.',
html:`
<p>La pestaña <strong>Geometría</strong> delimita dónde puede trabajar la operación en X e Y. La profundidad se define por separado en <a href="#alturas">Alturas</a>. Cada operación tiene sus propias caras, cavidades o puentes; no existe una selección global que se aplique obligatoriamente a las etapas siguientes.</p>
{{diagram:geometria}}
<h2 id="geometria-modos">Modos de área</h2>
<p>El cálculo solo utiliza el modo de área activo. Se pueden seleccionar varias caras o varias cavidades, pero ambos conjuntos no se combinan. Al cambiar de modo, las selecciones inactivas permanecen guardadas para editarlas.</p>
<table><thead><tr><th>Modo</th><th>Región utilizada</th><th>Cuándo considerarlo</th></tr></thead><tbody>
<tr><td>Bloque completo</td><td>Área XY del bloque de la preparación.</td><td>Cuando la estrategia deba cubrir toda el área disponible. En Planeado admite los márgenes exteriores propios de la operación.</td></tr>
<tr><td>Silueta de toda la pieza</td><td>Proyección superior del STL.</td><td>Limitar a la forma vista desde arriba sin seleccionar caras individualmente.</td></tr>
<tr><td>Caras planas o curvas</td><td>Unión de las proyecciones de las superficies elegidas.</td><td>Mecanizar una o varias partes de la pieza, preservando los recortes entre ellas.</td></tr>
<tr><td>Cavidades</td><td>Aberturas detectadas en cadena, incluidas las islas interiores.</td><td>Trabajar dentro de una o varias cavidades con los mismos parámetros.</td></tr>
</tbody></table>
<p>En <a href="#desbaste-2d">Acabado plano</a> y <a href="#contorno-externo">Contorno 2D</a>, el botón <strong>Usar silueta completa del STL</strong> muestra la opción <strong>Lado de la silueta</strong>. <strong>Interior</strong> trabaja dentro del límite completo; <strong>Exterior</strong> trabaja fuera de él. La elección se guarda en cada operación y no modifica el cero o la altura. Interior no significa seleccionar solo los agujeros.</p>
<p>El Acabado plano empieza en Interior y también admite las selecciones de caras y cavidades descritas a continuación. Su modo Exterior está limitado por el bloque. El Contorno 2D empieza en Exterior, utiliza el contorno completo y ofrece puentes; no selecciona caras o cavidades separadas. En Contorno 2D, cambiar a Interior desplaza el canal hacia dentro del mismo contorno, sin crear trayectorias individuales en los agujeros.</p>
<h2 id="geometria-faces">Seleccionar caras planas o curvas</h2>
<ol>
<li>En la operación, abra Geometría y pulse <strong>Limitar por caras</strong>.</li>
<li>Pulse la superficie deseada. La aplicación agrupa los triángulos conectados hasta las aristas reconocidas.</li>
<li>Pulse otras superficies para añadir regiones. Pulsar de nuevo una región seleccionada permite retirarla.</li>
<li>Compruebe el resaltado y el contorno rosa. Utilice <strong>Terminar caras</strong> o Esc para finalizar la selección.</li>
</ol>
<p><strong>Ángulo entre triángulos</strong> utiliza grados, admite de 1° a 60° y empieza en 20°. Redúzcalo cuando la selección atraviese una arista y alcance una cara vecina; auméntelo cuando se detenga en medio de una curva facetada. Modificar este campo afecta a los siguientes clics y conserva las regiones ya seleccionadas. El STL no tiene los nombres ni los límites paramétricos de las caras del CAD: la selección se reconstruye a partir de sus triángulos.</p>
<h2 id="geometria-cavidades">Seleccionar varias cavidades</h2>
<ol>
<li>Pulse <strong>Limitar por cavidad</strong>. La vista cambia a Superior.</li>
<li>Pulse dentro de una abertura. La aplicación busca su contorno en cadena, manteniendo las islas interiores.</li>
<li>Pulse las otras aberturas para incluirlas. Pulsar de nuevo la misma cadena y altura elimina la selección.</li>
<li>Compruebe la lista de cavidades y termine la selección. Las regiones reciben la misma herramienta y los mismos parámetros de la operación.</li>
</ol>
<table><thead><tr><th>Control de la cavidad</th><th>Comportamiento</th></tr></thead><tbody>
<tr><td>Altura de la próxima selección: Automática</td><td>Busca la abertura por encima de la superficie alcanzada por el clic.</td></tr>
<tr><td>Altura de la próxima selección: Manual</td><td>Utiliza el plano Z indicado para detectar la próxima cadena.</td></tr>
<tr><td>Z de la silueta sobre la parte superior del STL · mm</td><td>0 está en la parte superior del STL; un valor negativo desciende. Es el plano de selección, no el límite inferior de mecanizado.</td></tr>
<tr><td>Lista de cavidades</td><td>Identifica las regiones seleccionadas y permite quitar una.</td></tr>
<tr><td>Borrar todas las selecciones</td><td>Borra las caras y cavidades de este borrador, incluidas las guardadas en el otro modo; no modifica otras operaciones.</td></tr>
</tbody></table>
<h2 id="geometria-interpretar">Cómo interpretar el dibujo</h2>
<p>El contorno rosa se muestra en la parte superior del bloque para facilitar la comprobación. Su altura de dibujo no determina dónde corta la fresa. El cálculo utiliza la proyección XY de la región y retrasa el centro de la herramienta para que su volumen de corte quepa en el área. Las regiones menores que la fresa o muy estrechas pueden no producir una trayectoria.</p>
<p>Una cara inclinada seleccionada no convierte la máquina en una de cinco ejes: las paredes ocultas y los entrantes siguen dependiendo del acceso desde arriba. Una pared sin área en la proyección XY no define, por sí sola, una franja utilizable. Los agujeros pasantes y las cavidades con fondo pueden tener siluetas diferentes; elija el modo de cavidad cuando el objetivo sea la abertura.</p>
<p>Al añadir o descartar, la siguiente operación empieza sin selecciones. Al editar una guardada reaparecen sus regiones. Si cambia el STL, la aplicación intenta reconocer los triángulos y contornos que siguen existiendo; los cambios de forma, posición o triangulación pueden exigir una selección nueva. Revise las tarjetas señaladas antes de recalcular.</p>`
},
{
id:'alturas',title:'Alturas, sobrematerial y tolerancia',group:'Programación',summary:'Distinguir cero G54, líneas de corte, Z segura, descenso por capa y aproximación geométrica.',
html:`
<p>El <strong>origen</strong> indica dónde están las coordenadas cero; las <strong>líneas superior e inferior</strong> definen el intervalo permitido para la punta de la fresa durante el corte. La <strong>Z segura</strong> se utiliza en las aproximaciones y retracciones. El <strong>descenso por capa</strong> divide una operación en alturas intermedias. Cambiar uno de estos conceptos no sustituye la configuración de los otros.</p>
{{diagram:alturas}}
<h2 id="alturas-campos">Líneas superior e inferior</h2>
<table><thead><tr><th>Campo</th><th>Predeterminado</th><th>Interpretación</th></tr></thead><tbody>
<tr><td>Referencia del límite superior</td><td>Parte superior del bloque</td><td>También puede utilizar la parte superior o la base del STL, o una Z personalizada en G54.</td></tr>
<tr><td>Desplazamiento superior · mm</td><td>0</td><td>Se suma a la referencia. Un valor positivo sube la línea; uno negativo la baja.</td></tr>
<tr><td>Referencia del límite inferior</td><td>Base del modelo STL</td><td>Elige la referencia de profundidad máxima de la punta.</td></tr>
<tr><td>Desplazamiento inferior · mm</td><td>0</td><td>Un valor positivo deja el fondo más alto; uno negativo profundiza, dentro de los límites permitidos.</td></tr>
<tr><td>Z personalizada (G54)</td><td>Alternativa en cada referencia</td><td>El valor indicado es la coordenada Z deseada en el cero de trabajo, no la distancia a la parte superior del STL.</td></tr>
<tr><td>Ver líneas en la vista lateral</td><td>Comando</td><td>Ayuda a comparar intervalo, pieza y bloque sin modificar los parámetros.</td></tr>
<tr><td>Mostrar límites Z</td><td>Marcado inicialmente</td><td>Controla únicamente la visibilidad de las líneas azul y naranja.</td></tr>
</tbody></table>
<h2 id="alturas-exemplo">Ejemplo de referencias</h2>
<p>Considere un STL de 10 mm de altura, margen superior de 2 mm y cero G54 en la parte superior del bloque. La parte superior del STL está en G54 Z−2 y su base en Z−12. Para detenerse 1 mm por encima de la base, elija <strong>Base del modelo STL + 1 mm</strong>: la línea inferior queda en G54 Z−11. Utilizar <strong>Z personalizada = −11</strong> define la misma altura con esa preparación.</p>
<p>Si el campo <strong>Z segura sobre la parte superior del STL</strong> está en 10 mm, la coordenada correspondiente será G54 Z+8 en este ejemplo. Ese campo está en Herramienta, mide la altura sobre el STL y debe quedar por encima del bloque y de la línea superior. Cambiar el origen puede modificar el número exportado sin cambiar la distancia física.</p>
<h2 id="alturas-camadas">Profundidad, pasos y sobrematerial</h2>
<table><thead><tr><th>Parámetro</th><th>Qué controla</th><th>No confundir con</th></tr></thead><tbody>
<tr><td>Descenso máximo por capa</td><td>Mayor descenso entre capas. Planeado solo lo utiliza con varias pasadas activadas; Contorno 2D lo utiliza en el modo múltiple.</td><td>Profundidad total, comprobada mediante la longitud libre de la herramienta.</td></tr>
<tr><td>Subida por las paredes</td><td>Pasadas intermedias del Desbaste adaptativo 3D, después de una capa principal.</td><td>Descenso principal; cero desactiva las subidas.</td></tr>
<tr><td>Sobrematerial</td><td>Material dejado para el acabado. En superficies añade altura; en los contornos también aleja el corte de los bordes.</td><td>Márgenes del bloque, que representan el material inicial.</td></tr>
<tr><td>Paso lateral</td><td>Distancia entre pasadas vecinas en XY.</td><td>Tolerancia o tamaño de la malla de apoyo.</td></tr>
</tbody></table>
<p>Paralelo 3D, Acabado plano y Contorno 2D nuevos empiezan con sobrematerial cero; los dos desbastes por capas empiezan con 0,4 mm. Planeado no añade sobrematerial. Las operaciones guardadas conservan los valores programados.</p>
<p>En Acabado plano, <strong>Altura del acabado → Operación anterior</strong> utiliza la menor Z de corte efectiva de la predecesora inmediata, suma el sobrematerial actual y limita el plano al intervalo actual. Sin predecesora, informa del uso de la cara, la abertura o la parte superior del STL; si la predecesora está pendiente, exige recalcularla. La referencia no mide el material residual ni elimina la protección del modelo.</p>
<p>En Desbaste adaptativo 3D, la <a href="#adaptativo-3d-ligacoes">microelevación de 0,3 mm</a> aporta holgura en las conexiones rápidas que se ha demostrado que están libres. Es un movimiento de desplazamiento, no una capa nueva de corte ni la Subida por las paredes. No sustituye la Z segura. El retorno a la altura de corte utiliza el avance de Penetración.</p>
<h2 id="alturas-faixa">Reglas que afectan al resultado</h2>
<p>Las alturas se redondean de forma conservadora a la precisión de 0,001 mm exportada a Mach3. Normalmente, la línea inferior no puede sobrepasar la base del STL; Contorno 2D permite la base del bloque con margen inferior. Las pasadas adicionales de Planeado deben caber íntegramente en el intervalo: una cantidad excesiva causa un error en lugar de eliminar menos pasadas de forma silenciosa.</p>
<p>En los demás cálculos, una línea superior por debajo de la parte superior del bloque puede representar material ya preparado por encima de ella. La vista previa aislada considera ese supuesto; no crea una operación que elimine ese exceso. En la simulación conjunta, el bloque empieza lleno y la eliminación se acumula mediante las operaciones marcadas. Planeado siempre empieza en la parte superior original del bloque y no permite bajar la línea superior para sustituir su opción de pasadas adicionales.</p>
<h2 id="alturas-tolerancia">Tolerancia y malla de apoyo</h2>
<p>La <strong>Tolerancia de la trayectoria</strong>, en milímetros, controla el objetivo de aproximación de las curvas y la superficie. Los valores menores pueden generar más puntos y trabajo de cálculo. La <strong>Malla de apoyo</strong> controla la búsqueda de regiones, detalles estrechos y algunos límites de selección; reduzca su separación cuando no se encuentre un detalle. Los tramos rectos, como en Planeado, no necesitan puntos adicionales solo porque disminuya la tolerancia.</p>
<p>La tolerancia no es el paso lateral, no modifica el tamaño de los triángulos del STL y no configura G64 de Mach3. Consulte el capítulo de la estrategia para su uso específico y <a href="#solucao-problemas">Resolución de problemas</a> cuando el intervalo, la herramienta o la región no produzcan una trayectoria.</p>`
}
];
