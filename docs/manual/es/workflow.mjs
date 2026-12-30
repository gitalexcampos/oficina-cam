// Complete Spanish workflow chapters; public anchors match the source manual.
export const workflowChapters = [
{
 id:"inicio",title:"Primeros pasos",group:"Empiece aquí",
 summary:"De una pieza, dibujo o imagen a una trayectoria revisada y un proyecto guardado.",
 html:`
<p>Oficina CAM calcula las trayectorias localmente a partir de modelos STL, STEP, IGES y OBJ, dibujos DXF y SVG e imágenes PNG y JPEG. Compruebe el bloque, las herramientas y la eliminación de material simulada. En Posprocesar, elija uno de los <a href="#gcode-pos-processador">diez postprocesadores nativos</a> o un <a href="#pos-processadores">postprocesador personalizado</a>. El archivo <code>.ofpost</code> guarda el perfil del controlador. Exporte por separado el programa NC para la máquina.</p>
<p><strong>Antes de importar</strong>, use el selector de la esquina superior izquierda. Elija <strong>3 ejes</strong> para mecanizar en XYZ, incluso <a href="#bloco-multimodelo">varias piezas en un mismo bloque</a>. Para una pieza montada en el eje rotativo (A ∥ X o B ∥ Y), consulte <a href="#quatro-eixos">Cuatro ejes</a> y <a href="#zeramento-a">Ajuste del cero de pieza</a>. Use <a href="#indexado">3+1 indexado</a> para cortar en ángulos fijos o <a href="#rotativo">rotación continua</a> para girar la pieza durante el corte. Ambos modos son experimentales. Para cambiar de modo después de importar, abra otro proyecto.</p>
<p>La interfaz ofrece inglés, portugués, español, alemán, italiano, francés, ruso, turco y polaco. En el primer inicio, la aplicación usa el idioma del navegador o del sistema. Si no está disponible, usa el inglés. Elija el idioma al iniciar, junto a <strong>Ayuda</strong> o en <strong>Configuración de la aplicación</strong>. Hay ocho ediciones del manual. La interfaz en ruso abre el manual en inglés. Para entrar directamente en la aplicación, marque «No mostrar esta ventana en los próximos inicios». Para recuperar la ventana inicial, pulse el engranaje y active <strong>Mostrar ventana inicial al abrir</strong>.</p>
{{screenshot:workspace}}
<h2 id="inicio-roseta">Pruebe la roseta de la imagen</h2><p><a download="Rosette.dxf" href="{{example:rosette}}">Descargar el ejemplo · Rosette.dxf</a></p><ol>
<li>Abra el archivo con Importar modelo. Confirme milímetros, dibujo de 88 × 88 mm y espesor de 12 mm. Use márgenes X e Y de 5 mm para obtener un bloque de 98 × 98 mm.</li>
<li>Coloque G54 en el centro de la cara superior. Elija Tallado en V y seleccione la franja entre los contornos. El centro debe quedar sin cortar.</li>
<li>Para esta simulación, use una fresa en V de 60° con punta plana de 0,2 mm, diámetro máximo de 10 mm y longitud de corte útil de 10 mm. Limite la profundidad a 5,5 mm. Revise los restos en naranja antes de añadir la operación.</li>
<li>Simule hasta el final. Compare los pétalos y la abertura central con la vista en roble. Este ejemplo está pensado únicamente para la simulación.</li>
</ol>
<p><a href="#entalhe-v">Tallado en V</a> · <a href="#simulacao">Simulación e inspección del acabado</a></p>

<h2 id="inicio-primeiro-trabalho">Su primer trabajo de tres ejes</h2>
<ol>
<li><strong>Elija cómo empezar.</strong> En la ventana inicial, <strong>Empezar sin guardar</strong> abre una pieza de ejemplo. Para trabajar en un archivo desde el principio, utilice <strong>Crear y guardar un proyecto</strong>, indique el nombre y elija el destino del <code>.ofcam</code>.</li>
<li>Elija <strong>Importar modelo</strong>. El navegador abre el selector de archivos. En un proyecto vacío de escritorio elija <strong>Del equipo</strong> o <strong>De SolidCraft</strong>. Compruebe X × Y × Z en la vista. Para abrir <strong>Configurar modelo</strong>, pulse el modelo en el árbol.</li>
<li><strong>Oriente la pieza.</strong> La cara a la que accederá la herramienta debe mirar hacia arriba. Escriba las rotaciones o utilice los botones de 90° y aplique la orientación. Girar la cámara con el ratón no cambia la preparación.</li>
<li><strong>Defina bloque y origen.</strong> En <strong>Configuración</strong>, ajuste los márgenes y elija el cero G54. Puede seleccionar un punto en la parte superior o en la base del bloque. Consulte <a href="#bloco-origem">Bloque y origen</a> para distinguir la referencia del STL de la referencia de la máquina.</li>
<li><strong>Cree una operación.</strong> Pulse el icono de la estrategia en la barra superior. Utilice <strong>Pasadas</strong> para elegir la fresa, el ajuste predefinido y los parámetros. Revise también <strong>Herramienta</strong>, <strong>Geometría</strong> y <strong>Alturas</strong>.</li>
<li><strong>Calcule y añada.</strong> Pulse <strong>Calcular trayectoria</strong> dentro del panel. Compruebe el resultado y utilice <strong>Añadir operación</strong> para guardar la etapa en el árbol. Calcular por sí solo no equivale a guardar el proyecto.</li>
<li><strong>Prepare la secuencia.</strong> Repita el proceso para las otras etapas. Un trabajo puede combinar planeado, desbaste, acabado y recorte exterior. La elección y el orden dependen de la pieza y de la fijación.</li>
<li><strong>Compruebe y exporte.</strong> Marque las operaciones deseadas, ejecute la <a href="#simulacao">simulación</a> y abra <strong>Posprocesar</strong> para elegir el posprocesador y generar el archivo G-code. Guarde también el <code>.ofcam</code> para continuar la programación más adelante.</li>
</ol>
<h2 id="inicio-escolher-estrategia">¿Qué estrategia abrir?</h2>
<table><thead><tr><th>Objetivo</th><th>Capítulo</th></tr></thead><tbody>
<tr><td>Pasar sobre la parte superior del bloque o rebajar una cara plana</td><td><a href="#faceamento">Planeado</a></td></tr>
<tr><td>Desbastar mediante contornos a varias alturas y reducir escalones en las paredes</td><td><a href="#adaptativo-3d">Desbaste 3D</a></td></tr>
<tr><td>Cubrir una región accesible a una altura o a varias profundidades</td><td><a href="#desbaste-2d">Desbaste 2D</a></td></tr>
<tr><td>Cortar por dentro o por fuera de siluetas y perfiles seleccionados, con puentes opcionales</td><td><a href="#contorno-externo">Contorno 2D</a></td></tr>
<tr><td>Acabar superficies o eliminar material en varias capas</td><td><a href="#paralelo-3d">Paralelo 3D</a></td></tr>
<tr><td>Comparar pasadas adaptativas y trocoidales en una cavidad</td><td><a href="#adaptativo-2d">Estrategias experimentales de desbaste 2D</a></td></tr>
<tr><td>Acabar paredes inclinadas por niveles Z</td><td><a href="#contorno-3d-z">Contorno 3D por niveles Z (experimental)</a></td></tr>
<tr><td>Controlar la altura de cresta en superficies curvas</td><td><a href="#crista-constante">Cresta constante (experimental)</a></td></tr>
<tr><td>Grabar trazos abiertos o cerrados a profundidad fija</td><td><a href="#gravacao-linha">Grabado en línea</a></td></tr>
<tr><td>Tallar letras y logos cerrados a profundidad variable</td><td><a href="#entalhe-v">Tallado en V</a></td></tr>
<tr><td>Grabar una foto con surcos paralelos</td><td><a href="#photo-vcarve">Photo V-Carve</a></td></tr>
<tr><td>Crear un relieve con un mapa de altura o extraer vectores</td><td><a href="#preparacao-imagens">Importación y preparación de imágenes</a></td></tr>
<tr><td>Taladrar varios centros a una misma profundidad o elegir un ciclo de taladrado</td><td><a href="#furacao">Taladrado</a></td></tr>
<tr><td>Abrir o ampliar un agujero circular con una fresa de extremo</td><td><a href="#furacao-fresamento">Fresado de agujeros</a></td></tr>
<tr><td>Avellanar o cajear el alojamiento de la cabeza de un tornillo</td><td><a href="#furacao-alojamentos">Alojamientos de tornillos</a></td></tr>
<tr><td>Fresar una rosca interior o exterior (experimental)</td><td><a href="#furacao-rosca">Fresado de roscas</a></td></tr>
<tr><td>Roscar un agujero previo con el husillo sincronizado (LinuxCNC G33.1)</td><td><a href="#furacao-macho">Roscado con macho</a></td></tr>
<tr><td>Achaflanar una arista horizontal con una anchura definida</td><td><a href="#contorno-externo-chanfro">Chaflán 2D</a></td></tr>
</tbody></table>
<h2 id="inicio-tres-arquivos">Tres archivos, tres finalidades</h2>
<p><strong>El modelo o dibujo</strong> aporta la geometría de la pieza. <strong>OFCAM</strong> es el proyecto editable, con la geometría incorporada y la programación. <strong>G-code (.tap, .nc o .ngc)</strong> es el programa de movimientos para la CNC; no sustituye al proyecto. Las bibliotecas personales de <a href="#ferramentas">fresas</a> y <a href="#presets">ajustes predefinidos</a> tienen sus propias copias de seguridad JSON.</p>
<p>Compruebe el material, G54 y la herramienta montada. Registre las sujeciones y dimensiones del portaherramientas antes de calcular. Revise la simulación y los avisos de exportación. El modelo no contempla mordazas omitidas, medidas incorrectas ni recorridos reales de la máquina.</p>`
},
{
id:'interface',title:'Conocer la interfaz',group:'Empiece aquí',summary:'Barra superior, árbol, panel de parámetros, vista 3D, ayuda y atajos.',
html:`
<p>La pantalla se organiza en cuatro áreas: comandos en la barra superior, proyecto en el árbol izquierdo, vista 3D central y opciones en el panel derecho. Cada comando abre el contexto correspondiente. El mismo botón puede cerrar un panel ya abierto; los cambios pendientes de una operación pasan por la confirmación de añadir, actualizar o descartar.</p>
<h2 id="interface-barra">Comandos de la barra superior</h2>
<table><thead><tr><th>Comando</th><th>Qué hace</th></tr></thead><tbody>
<tr><td>+ · Nuevo proyecto</td><td>Use el + junto a las pestañas de proyecto. Crea otra pestaña si ya hay trabajo y reutiliza una pestaña vacía.</td></tr>
<tr><td>Abrir proyecto</td><td>Abra un proyecto .ofcam con su geometría y ajustes. El trabajo actual permanece en su pestaña.</td></tr>
<tr><td>Guardar proyecto</td><td>Guarda directamente el proyecto. La primera vez solicita el destino; después actualiza el archivo vinculado cuando el navegador lo permite. El nombre del proyecto se guarda dentro del OFCAM y puede ser distinto del nombre del archivo.</td></tr>
<tr><td>Importar modelo</td><td>Abre el selector de archivos o, en un proyecto vacío de escritorio, permite elegir entre un archivo y SolidCraft. En un <a href="#bloco-multimodelo">bloque fijo</a>, la importación añade piezas al mismo bloque. Para iniciar un trabajo independiente, pulse <strong>+</strong>.</td></tr>
<tr><td>Configuración</td><td>Orientación, origen G54, bloque, fijaciones y máquina del proyecto.</td></tr>
<tr><td><a href="#ferramentas">Herramientas y parámetros de corte</a> · <a href="#presets">Ajustes predefinidos por fresa, material y operación</a> · <a href="#maquinas">Máquinas y tiempo de mecanizado</a></td><td>Use el menú de la biblioteca para editar registros reutilizables. Aplique la máquina al proyecto para usar sus límites de movimiento.</td></tr>
<tr><td>Iconos de las operaciones</td><td>Abra el menú de Tallado en V y elija Grabado en línea (Trace). Para fotos, relieves o vectorización, empiece por Importar modelo. Elija la estrategia en Pasadas dentro de Desbaste 2D o 3D.</td></tr>
<tr><td>Taladrado ▾</td><td>En XYZ, abra la flecha junto a <strong>Taladrado</strong> para elegir <a href="#furacao-fresamento">Fresado de agujeros</a>, <a href="#furacao-alojamentos">Alojamientos de tornillos</a>, <a href="#furacao-rosca">Fresado de roscas</a> o <a href="#furacao-macho">Roscado con macho</a>.</td></tr>
<tr><td>Contorno 2D ▾</td><td>En XYZ, abra la flecha junto a <strong>Contorno 2D</strong> y elija <a href="#contorno-externo-chanfro">Chaflán 2D</a>.</td></tr>
<tr><td><a href="https://www.oficinacam.com/ebook.html" target="_blank" rel="noopener noreferrer">Libro digital</a></td><td>El enlace junto al botón de versión abre la guía de CNC y CAM para principiantes en el navegador. Requiere conexión a Internet.</td></tr>
<tr><td>Simular → Calcular</td><td>Abra la flecha junto a <strong>Simular</strong> y elija <strong>Calcular</strong> para recalcular las operaciones del árbol. Para un borrador use <strong>Calcular trayectoria</strong> en el panel de la operación. El mismo menú ofrece <strong>Analizar alcance</strong>.</td></tr>
<tr><td>Simular / Posprocesar</td><td>Permite inspeccionar el material retirado y exportar el código G con el posprocesador elegido.</td></tr>
</tbody></table>
<p><strong>Ayuda → Documentación</strong> abre el manual en el idioma seleccionado, o en inglés si la interfaz está en ruso. El icono de GitHub abre el repositorio. El engranaje adjunto abre <strong>Configuración de la aplicación</strong> para transferir bibliotecas y ajustar el idioma, la ventana inicial, la actualización del modelo y la recuperación local. En pantallas estrechas, los comandos ocupan varias filas.</p>
<p>En <strong>Ayuda</strong>, elija <strong>Informar de un problema</strong> o <strong>Enviar un proyecto realizado</strong>. Los dos formularios de Tally están en inglés y requieren conexión a Internet. Solo se rellenan automáticamente la versión y la plataforma. Usted elige qué archivos adjuntar. Si el formulario no se carga en la aplicación, use <strong>Abrir en el navegador</strong>.</p>
<p>En escritorio, el engranaje también ofrece <strong>MCP · Asistentes de IA</strong>. Consulte el capítulo <a href="#mcp-desktop">MCP y asistentes de IA</a> para habilitar la conexión local, elegir permisos y configurar el cliente.</p>
<h2 id="interface-atualizacoes">Actualizar la aplicación de escritorio</h2>
<p>Al iniciar, la aplicación de escritorio busca una versión estable más reciente en GitHub. El botón de versión muestra la instalada y avisa cuando puede iniciar una actualización verificada.</p>
<ol><li>Termine los cálculos y guarde o descarte las ediciones pendientes de operaciones y bibliotecas.</li><li>Pulse el botón de versión. Si hay una actualización, la aplicación vuelve a consultar la versión e intenta guardar el proyecto y la configuración antes de continuar. Cancelar o fallar el guardado impide la instalación.</li><li>Siga el progreso de descarga, verificación de firma e instalación. El paquete corresponde a su sistema operativo, arquitectura y tipo de instalación.</li><li>La aplicación se reinicia al terminar. Si falla el reinicio automático, utilice <strong>Reiniciar aplicación</strong>. El sistema puede solicitar permisos o una contraseña de administrador para instalar, especialmente con los paquetes DEB.</li></ol>
<p>Una consulta correcta sin una versión más reciente informa de que ya utiliza la última versión disponible. Un error de conexión o del servidor se muestra como fallo de comprobación, nunca como confirmación de que está actualizado. La función está disponible en las instalaciones de escritorio Windows NSIS/MSI, Linux AppImage/DEB y macOS Apple Silicon/Intel; no aparece en el navegador. La firma de la actualización se verifica antes de instalar y es independiente de la firma o notarización del sistema operativo.</p>
<p><a href="#instalacao">Uso en línea, sin conexión y código fuente</a></p>
<h2 id="interface-arvore">Árbol del proyecto</h2>
<p>Seleccione el modelo en el árbol para comprobar su procedencia. Pulse una operación para editarla, las flechas para moverla o × para quitarla. La ficha muestra la herramienta y el tiempo estimado tras calcular.</p>
<p>Las casillas seleccionan trayectorias para mostrar, simular y exportar. Pulse el nombre de una operación para editarla sin cambiar la selección. Pulse el botón derecho o <strong>Mayús+F10</strong>. Para una operación use <strong>Actualizar trayectoria</strong>. Según el origen del modelo, el menú ofrece <strong>Actualizar modelo</strong>, <strong>Editar relieve</strong> o <strong>Editar vectorización</strong>.</p>
<h2 id="interface-painel">Pestañas de una operación</h2>
<table><thead><tr><th>Pestaña</th><th>Contenido</th></tr></thead><tbody>
<tr><td>Pasadas</td><td>Estrategia, elección de la biblioteca, ajuste predefinido, tolerancia, separaciones y ajustes propios de la operación.</td></tr>
<tr><td>Herramienta</td><td>Geometría y dimensiones de la fresa, avances, velocidad del husillo y datos de corte.</td></tr>
<tr><td>Geometría</td><td>Área XY, caras, cavidades o, en el contorno exterior, silueta y puentes.</td></tr>
<tr><td>Alturas</td><td>Límites de corte superior e inferior, altura de seguridad para los desplazamientos y reservas en los extremos cuando proceda.</td></tr>
</tbody></table>
<p>El pie del panel reúne nombre, número T, cálculo y guardado de la operación. En una operación guardada aparece solo el nombre de la estrategia en lugar del selector completo. <strong>Gestionar biblioteca</strong> y <strong>Biblioteca de ajustes predefinidos</strong> ofrecen <strong>Volver a la operación</strong> cuando se abrieron desde ella.</p>
<h2 id="interface-vista">Vista 3D y ayuda</h2>
<p>Arrastre con el <strong>botón izquierdo</strong> para girar la cámara y con el <strong>derecho</strong> para desplazar la vista; la rueda controla el zoom. <strong>3D</strong>, <strong>Superior</strong>, <strong>Lateral</strong>, <strong>Ajustar</strong> y el cubo de orientación facilitan el encuadre. Estos controles no modifican la pieza, el cero o el programa. Las dimensiones mostradas son X × Y × Z, en la unidad del proyecto.</p>
<p>En la vista 3D, gire con un dedo, desplace con dos y pellizque para ajustar el zoom. El segundo dedo cancela el arrastre o la pincelada en curso. Levante ambos antes de seleccionar.</p><p>En los ajustes de la aplicación, elija Modo de interfaz. Automático usa el modo tableta si la entrada principal es táctil o si la ventana mide menos de 950 px de ancho o 560 px de alto. Modo clásico y Modo tableta guardan la elección en el dispositivo. Ambos admiten gestos. En tableta, las pestañas quedan arriba, Proyecto se pliega a la izquierda y el chat de IA se oculta. Desbaste 2D y Paralelo 3D aparecen inicialmente a la izquierda de + Operaciones. Toca el lápiz o elige Editar accesos directos de operaciones en los ajustes. Arrastra el icono a la barra o a Accesos directos. Para quitarlo, devuélvelo a + Operaciones. También puedes tocar un elemento. Toca Terminar. Las preferencias se guardan en este dispositivo y solo se muestran operaciones compatibles. Desliza la barra para ver más. En la tableta, abre … → Máquinas o la pestaña Máquina junto a las fresas y los presets. En modo clásico sigue en Configuración.</p><p><strong>Web en tableta</strong> · Proyecto abre el árbol y los archivos. Use + Operación, toque la zona y termine la selección en la vista. Contraiga el panel con la flecha y vuelva con la pestaña lateral sin perder cambios ni pausar la simulación. Toque ••• para ver acciones o mantenga pulsado un control para obtener ayuda.</p><p>En Chrome para Android o Safari para iPad abra el sitio HTTPS y añádalo a la pantalla de inicio desde el menú o Compartir. Abra el icono con conexión. Cuando se le indique, guarde y vuelva a abrir la aplicación. Compruebe que aparezca “Disponible sin conexión” en •••. Si falta un archivo, vuelva a conectarse y abra de nuevo. Cuando termine la descarga, la versión de la parte superior se pondrá verde. Guarde y cierre los proyectos, espere a que terminen los cálculos y cierre las demás ventanas de Oficina CAM. Toque <strong>Actualizar ahora</strong> junto a la versión, incluso sin conexión. Si la tableta borra los datos del sitio, abra la aplicación de nuevo con conexión. En iPad, Safari y la aplicación pueden usar almacenes separados. Guarde los archivos .ofcam y exporte una copia de los ajustes con las bibliotecas. Abra los archivos e importe la copia en la aplicación.</p>
<p>Deje el cursor quieto durante aproximadamente 1,5 segundos sobre un campo o icono para abrir su explicación. El foco mediante el teclado también puede mostrar la ayuda. <strong>Esc</strong> cierra la ventana emergente. Las pestañas aceptan flechas, Home y End. La leyenda identifica rojo para hélice/rampa, verde para corte y amarillo para desplazamientos. Consulte <a href="#simulacao">Simulación y navegación</a> para SpaceMouse y controles de inspección.</p>`
},
{
id:'projetos',title:'Proyectos, guardado y recuperación',group:'Proyecto y preparación',summary:'Qué guarda OFCAM, cómo llevar el trabajo a otro PC y cómo funciona la protección automática.',
html:`
<p>El archivo <code>.ofcam</code> reúne los datos editables del trabajo y la geometría incorporada. Para continuar en otro ordenador basta con llevar ese archivo; el archivo de origen solo vuelve a ser necesario si quiere comprobar una actualización externa del modelo.</p>
<p>Si el sistema asocia <code>.ofcam</code> con la aplicación instalada, haga doble clic en el archivo para abrirlo. En caso contrario, use Abrir proyecto en Oficina CAM. Abra solo proyectos de confianza y revise el postprocesador antes de exportar.</p>
<h2 id="projetos-abas">Varios proyectos en pestañas</h2>
<p>Pulse <strong>+ · Nuevo proyecto</strong> junto a las pestañas o <strong>Abrir proyecto</strong> en la barra. El trabajo de la pestaña actual sigue abierto. Pulse el título de una pestaña para volver a su modelo, montaje, operaciones, borrador, trayectorias, destino del archivo y estado de guardado automático. El cambio de pestaña conserva las trayectorias válidas. Las bibliotecas de herramientas, preajustes y máquinas son compartidas.</p>
<p>La <strong>×</strong> de una pestaña cierra solo ese proyecto. Si hay cambios sin guardar, elija <strong>Guardar</strong>, <strong>Descartar</strong> o <strong>Cancelar</strong>. Cancelar o fallar el guardado mantiene abierta la pestaña. Termine o cancele un cálculo o una operación de archivo antes de cambiar de proyecto.</p>
<p>Cada proyecto tiene su propia copia de recuperación. En <strong>Configuración de la aplicación → Proyecto y recuperación</strong>, use el selector de copias locales para elegir el trabajo que desea recuperar. Recuperar otra copia conserva el proyecto en curso en su pestaña. Cambiar de pestaña conserva los resultados en memoria; reabrir un OFCAM guardado sigue requiriendo el recálculo explicado a continuación.</p>
<h2 id="projetos-montagens">Configuraciones independientes en un archivo</h2>
<p>En el árbol, elige <strong>Configuraciones → Nueva configuración</strong>. Cada una guarda sus modelos, bloque, origen, fijaciones y operaciones. Actívala para editarla. El guardado manual y el automático incluyen todas las configuraciones en un solo <code>.ofcam</code>, hasta 32 por proyecto. Una pestaña nueva inicia otro proyecto.</p>
<p>Duplica con o sin operaciones. Con <strong>Duplicar con CAD compartido</strong>, los cambios de CAD actualizan los modelos vinculados. La posición, el bloque y los parámetros siguen siendo independientes. Revisa las selecciones y recalcula las trayectorias afectadas. Usa <strong>Hacer independiente</strong> para dejar de compartir los cambios.</p>
<p>Una copia normal conserva el modelo incorporado y empieza con la actualización automática de SolidCraft en pausa. Comparta el CAD para que un cambio del diseño afecte a varias configuraciones. Compruebe el origen y el material inicial de cada copia antes de mecanizarla.</p>
<p>Al importar de otro proyecto, selecciona juntas las configuraciones que deban conservar sus vínculos CAD entre sí. Las actualizaciones automáticas de SolidCraft quedan en pausa en las copias importadas.</p>
<p>En la sección de origen, elige <strong>Origen de trabajo</strong> y <strong>Material inicial</strong>. Para reutilizar el material, mantén el mismo modelo, posición, bloque, fijaciones y portaherramientas. Calcula y ejecuta primero todas las operaciones de la configuración de origen. La transferencia no admite voltear la pieza, cambiar las fijaciones ni usar el eje rotativo. La simulación parte del material transferido. Para limitar el Desbaste 3D al sobrante, activa también el uso del material de operaciones anteriores.</p>
<h2 id="projetos-inicio">Opciones de la ventana inicial</h2>
<table><thead><tr><th>Opción</th><th>Resultado</th></tr></thead><tbody>
<tr><td>Empezar sin guardar</td><td>Abre el modelo de ejemplo y mantiene desactivada la protección automática hasta el primer guardado. Esc tiene el mismo efecto cuando no se está revisando una importación de configuración.</td></tr>
<tr><td>Importar modelo</td><td>Elija un archivo 3D, un dibujo o una imagen del equipo. Para vincular un cuerpo de SolidCraft, cierre la ventana de inicio y use Importar modelo en la barra de la versión de escritorio.</td></tr>
<tr><td>Abrir proyecto existente</td><td>Elige un OFCAM ya creado. Cancelar la selección o encontrar un archivo no válido mantiene abierta la ventana inicial, con el mensaje correspondiente.</td></tr>
<tr><td>Crear y guardar un proyecto</td><td>Recibe un nombre y solicita de inmediato el destino del archivo. Si se cancela el guardado, conserva el nombre escrito.</td></tr>
<tr><td>Recuperar copia local</td><td>Restaura la copia disponible en este navegador. La opción no está disponible cuando no existe una recuperación accesible.</td></tr>
<tr><td>Importar configuración</td><td>Abre el JSON de configuración exportado desde otro ordenador, muestra las fresas, máquinas y ajustes predefinidos y solo sustituye la configuración después de Aplicar importación. La ventana inicial permanece abierta.</td></tr>
</tbody></table>
<h2 id="projetos-conteudo">Qué acompaña al proyecto</h2>
<table><thead><tr><th>Guardado en OFCAM</th><th>Separado o recalculado</th></tr></thead><tbody>
<tr><td>Geometría, origen del modelo y orientación</td><td>Incluye la geometría utilizada. Puede conservar el STEP, los vectores o la imagen editable. Los permisos de archivo son locales.</td></tr>
<tr><td>Márgenes del bloque, origen y sentidos de los ejes</td><td>No ajusta ni mide físicamente el cero en la CNC.</td></tr>
<tr><td>Sujeciones, perfil de máquina y posprocesador</td><td>Revise el montaje en cada pestaña. Cambiar la máquina puede requerir comprobar de nuevo el portaherramientas.</td></tr>
<tr><td>Operaciones, orden, selección, parámetros y datos de las fresas utilizadas</td><td>No se transfiere toda la biblioteca de herramientas.</td></tr>
<tr><td>Caras, cavidades, puentes manuales y borrador actual</td><td>Revise las selecciones tras un cambio de geometría. Abra la imagen editable del proyecto antes de sustituir la fuente.</td></tr>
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
<li>El JSON incluye las bibliotecas de herramientas, máquinas y ajustes predefinidos, el idioma y la preferencia de la ventana inicial. También incluye la biblioteca de <a href="#pos-processadores">posprocesadores personalizados</a> si está guardada.</li>
<li>En el equipo de destino, seleccione <strong>Importar configuración</strong> en la ventana inicial o en el engranaje. Abra el JSON y compruebe las cantidades de herramientas, máquinas y ajustes predefinidos. La vista previa omite el número de posprocesadores.</li>
<li>Haga una copia de seguridad en el destino antes de pulsar <strong>Aplicar importación</strong>. Cada biblioteca del archivo sustituye a la correspondiente biblioteca local. Las copias antiguas sin la sección <code>posts</code> conservan los posprocesadores locales.</li>
</ol>
<p>Importar la configuración al inicio no crea, abre ni recupera un proyecto. Se conserva el nombre escrito. Las demás acciones esperan mientras se lee o aplica el archivo. En la vista previa, <strong>Cancelar</strong> o <strong>Esc</strong> abandona solo la importación y mantiene abierta la ventana inicial. Al aplicar se actualizan el idioma y la preferencia de inicio; después elija cómo comenzar el trabajo.</p>
<p>El proyecto abierto conserva sus operaciones, parámetros de herramienta y máquina aplicada. La copia de configuración no incluye su STL, proyectos, copia de recuperación ni permisos de acceso a archivos. Lleve también el <code>.ofcam</code> para transferir el mecanizado. Los ajustes predefinidos sin herramienta correspondiente se indican en la vista previa y se conservan para cuando la herramienta esté disponible.</p>
<p>El mismo panel permite cambiar el idioma, activar <strong>Mostrar ventana inicial al abrir</strong>, <strong>Actualizar modelo actual</strong> y <strong>Recuperar copia local</strong>. La actualización del modelo sigue las reglas del panel del modelo: conserva las trayectorias si la geometría no cambió y exige recalcular si cambió.</p>
<p>El límite de 64 MB se aplica al archivo <code>.ofcam</code> completo, con todas las configuraciones y geometrías incorporadas. Si falla el guardado, mantenga la sesión abierta, corrija el problema indicado y pruebe Guardar como. Añadir una operación al árbol no garantiza que el proyecto ya se haya guardado en disco.</p>`
},
{
 id:"modelo",title:"Importar y orientar modelos",group:"Proyecto y preparación",
 summary:"Elija un formato, compruebe las medidas y oriente la pieza antes de definir el origen de trabajo.",
 html:`<p>Use <strong>Importar modelo</strong> para una pieza 3D, dibujo o imagen. El navegador abre el selector de archivos. En un proyecto vacío de escritorio elija <strong>Del equipo</strong> para un archivo o <a href="#solidcraft-desktop">De SolidCraft</a> para vincular un cuerpo CAD.</p>

<h2 id="modelo-importar">Archivos 3D y escala</h2>
<p>En STL binario o ASCII, compruebe la unidad de origen y la escala antes de continuar. Para OBJ, elija la unidad de origen y compare una medida conocida. Importe una sola pieza STEP (.step, .stp, .ste) o IGES (.igs, .iges). La conversión a malla es local. Compruebe X × Y × Z, oriente la pieza y defina los márgenes del bloque y G54.</p>
<p>La importación local de STL admite hasta 128 MiB y 500 mil triángulos. Si el archivo es demasiado grande, exporte en STL binario. Si hay demasiados triángulos, aumente la tolerancia de exportación o use STEP. STEP, IGES y OBJ admiten hasta 25 MiB y 250 mil triángulos. STL admite de 0,001 a 3000 mm por eje a escala original, incluida una plancha de 2440 × 1220 × 18 mm. STEP, IGES y OBJ admiten hasta 2000 mm por eje. Los mínimos X e Y de la malla quedan en cero y el punto superior en Z0. Configure el cero G54 por separado.</p><p>El límite de 64 MiB del proyecto incluye todas las piezas y configuraciones. Las versiones anteriores no abren proyectos si algún STL de origen supera los 25 MiB o contiene más de 250 mil triángulos.</p>

<h2 id="modelo-cad">Selección de geometría STEP</h2>
<p>Cuando está disponible, el proyecto .ofcam conserva el STEP original alineado con la malla. En <strong>Geometría</strong>, pulse una cara visible y revise los contornos resaltados antes del cálculo. Con STL se selecciona la geometría de la malla.</p>
<table><thead><tr><th>Operación</th><th>Cómo usa STEP</th></tr></thead><tbody>
<tr><td><a href="#contorno-externo">Contorno 2D</a></td><td>Muestra los perfiles CAD cerrados de la cara que son paralelos al plano XY. Pulse el contorno que quiera cortar, incluso el de un agujero. El desplazamiento se aplica antes de la compensación de la fresa. Los círculos compatibles generan arcos G2/G3.</td></tr>
<tr><td><a href="#desbaste-2d">Desbaste 2D</a></td><td>Al pulsar el fondo plano de una cavidad paralelo al plano XY, usa su Z, el contorno original y los contornos de las islas. Las alturas y el sobrematerial limitan la profundidad.</td></tr>
<tr><td><a href="#adaptativo-2d">Estrategia adaptativa de Desbaste 2D</a></td><td>Seleccione el fondo de la cavidad con sus islas o una proyección compatible. Compruebe el límite antes de definir la carga radial.</td></tr>
<tr><td><a href="#paralelo-3d">Paralelo 3D</a></td><td>Usa los bordes CAD de las caras seleccionadas y comprueba el contacto de la fresa en superficies compatibles, con protección de la malla. Las superficies libres y otros casos sin contacto analítico siguen usando la malla.</td></tr>
<tr><td><a href="#furacao">Taladrado</a></td><td>Reconoce paredes cilíndricas alineadas con Z para sugerir el centro, el diámetro y la altura de entrada. Si identifica un fondo o una salida, puede revisar la profundidad antes de confirmar el Z de la punta.</td></tr>
</tbody></table>

<p>Para fresar agujeros, hacer alojamientos o roscar, compruebe los centros marcados y defina las medidas en la operación. El círculo sitúa el eje de la herramienta. Su diámetro por sí solo no determina la profundidad del taladro previo, el paso ni el tamaño de la cabeza del tornillo. En <a href="#contorno-externo-chanfro">Chaflán 2D</a>, seleccione la arista horizontal que desee achaflanar.</p>
<h2 id="modelo-vetores">DXF, SVG e imágenes</h2>
<ul>
<li><strong>DXF</strong> admite geometría ASCII del espacio modelo en un solo plano Z. Revise la unidad declarada o elija una si falta. Use LINE, ARC, CIRCLE, POLYLINE, LWPOLYLINE, ELLIPSE o SPLINE en 2D. Los bloques (INSERT) se expanden. Las elipses y splines se convierten en segmentos rectos con una desviación de hasta 0,002 mm. Revise las entidades omitidas y convierta las curvas incompatibles o el texto en el programa de dibujo.</li>
<li><strong>SVG</strong> lee líneas, polilíneas, polígonos, círculos, elipses y trayectos con curvas y arcos. Convierta el texto en trayectos. Se omiten las imágenes incrustadas. Use un dibujo sin scripts ni recursos externos. Si la escala es ambigua, indique <strong>Mayor dimensión del dibujo · mm</strong> y confirme el tamaño. Verifique el dibujo completo, incluso fuera de la página. Los círculos nativos de SVG conservan el centro y el radio tras un giro o una reflexión. Si una escala no uniforme o un cizallamiento convierte un círculo en elipse, la importación aproxima la curva mediante segmentos. En ese caso, introduzca las coordenadas XY del centro en <a href="#furacao">Taladrado</a>.</li>
<li>Para <strong>PNG, JPG o JPEG</strong>, elija el resultado en <a href="#preparacao-imagens">Importación y preparación de imágenes</a>. El recorte y las dimensiones físicas se comparten entre pestañas.</li>
</ul>
<p>DXF y SVG admiten hasta 8 MB. Defina el espesor del bloque, revise las dimensiones del dibujo y ajuste los márgenes. En <strong>Alturas</strong> use el fondo del bloque para incluir el margen inferior en un corte pasante. Para trazos abiertos use <a href="#gravacao-linha">Grabado en línea</a>. Para letras rellenas use <a href="#entalhe-v">Tallado en V</a>. El proyecto conserva los vectores.</p>
<p>Tras importar, pulse el nombre del modelo en el árbol para abrir <strong>Configurar modelo</strong>. En español, el panel se titula «Configurar STL». Para una pieza 3D, <strong>Orientar pieza</strong> y <strong>Exportar STL</strong> están en este mismo panel. Con un dibujo vectorial puede configurar el bloque. Con un <a href="#bloco-multimodelo">bloque fijo</a>, Importar modelo añade piezas al bloque actual. Para otro trabajo, cree primero una pestaña de proyecto con +.</p>
<h2 id="modelo-orientacao">Controles de orientación</h2>
<table><thead><tr><th>Campo o comando</th><th>Unidad / inicio</th><th>Uso</th></tr></thead><tbody>
<tr><td>Rotación X, Y y Z</td><td>Grados; 0° en el STL importado</td><td>Define ángulos absolutos respecto a la malla original. El orden aplicado es X → Y → Z.</td></tr>
<tr><td>−90° / +90°</td><td>Incremento por eje</td><td>Realiza un cuarto de vuelta y aplica la preparación.</td></tr>
<tr><td>Aplicar orientación</td><td>Después de escribir los ángulos</td><td>Transforma la malla utilizada en el cálculo y ajusta el bloque, conservando los márgenes.</td></tr>
<tr><td>Restaurar orientación original</td><td>Vuelve a 0°, 0°, 0°</td><td>Regresa a la orientación de entrada sin acumular giros sucesivos.</td></tr>
</tbody></table>
<p>En tres ejes, gire el modelo 180° alrededor de X para colocar la cara opuesta hacia arriba. Vuelva a comprobar Z+, las dimensiones y el cero. Monte la pieza en esa posición. Girar el modelo por sí solo no programa un movimiento de A. Para usar varios ángulos sin cambiar el montaje, consulte <a href="#indexado">Mecanizado indexado</a>.</p>
<p>Escribir un ángulo deja una orientación pendiente e impide calcular hasta aplicarla. Cambiar la preparación marca las trayectorias existentes para recalcular. Se mantienen las selecciones que pueden reconocerse, pero las inclinaciones pueden invalidar cavidades y puentes definidos en el plano XY. La cámara sigue siendo independiente: arrastrar la imagen solo cambia la manera de ver la misma preparación.</p>
<h2 id="modelo-atualizar">Actualizar el archivo vinculado</h2>
<p>Para una malla o archivo CAD local, pulse el modelo en el árbol y elija <strong>Actualizar modelo</strong>. También puede usar el botón derecho. La aplicación intenta releer el archivo vinculado. Si la geometría es idéntica, conserva las trayectorias. Si cambió, revise las selecciones reconocidas y recalcule las operaciones pendientes.</p>
<p>Cuando no hay un vínculo disponible, el archivo ya no existe o el navegador no puede volver a abrirlo, será necesario localizar un archivo del mismo formato. Un permiso denegado puede exigir autorizar de nuevo el archivo. Este acceso depende del navegador y no se transporta libremente a otro PC mediante el OFCAM. Cancelar la selección o fallar en la lectura conserva el trabajo actual.</p>
<p>La conexión CAD del escritorio tiene su propio capítulo: <a href="#solidcraft-desktop">Integración con SolidCraft</a>, con selección del cuerpo, sincronización, reconexión y límites.</p>
<h2 id="modelo-exportar">Exportar el STL incorporado</h2>
<p><strong>Exportar STL</strong>, en el panel del modelo, descarga la malla incorporada como STL binario. Exporta la geometría de entrada recolocada por el importador, <strong>antes de la rotación CAM</strong>. No incluye márgenes del bloque, cero G54, trayectorias, puentes de sujeción ni el resultado de la simulación. Utilícelo para recuperar la geometría contenida en el proyecto; OFCAM sigue siendo el formato para preservar la programación.</p>
<p>Si el proyecto incluye el STEP de origen, <strong>Exportar STEP original</strong> guarda el archivo con sus coordenadas originales. Use esta opción para recuperar el CAD. Para obtener la malla incorporada use <strong>Exportar STL</strong>.</p>
`
},
{
 id:'solidcraft-desktop',title:'Integración con SolidCraft',group:'Integración',
 summary:'Importe un cuerpo CAD, mantenga un vínculo independiente por proyecto y revise el mecanizado después de cambiar la pieza.',
 html:`<h2 id="modelo-solidcraft">Cómo funciona la conexión</h2>
<p>Use <strong>Importar modelo → De SolidCraft</strong> con las dos aplicaciones de escritorio en el mismo equipo. La conexión lee un cuerpo del documento activo sin modificar el diseño. La versión web no ofrece este integrador y abre el selector de archivos locales.</p>
<figure><svg viewBox="0 0 760 150" role="img" aria-labelledby="modelo-solidcraft-fluxo-title"><title id="modelo-solidcraft-fluxo-title">Del cuerpo CAD al proyecto CAM</title><desc>El cuerpo del documento activo de SolidCraft actualiza la malla y el STEP disponible en la pestaña CAM activa; los cambios requieren revisar y recalcular las operaciones.</desc><g fill="#e9f2fa" stroke="#66869e" stroke-width="2"><rect x="10" y="20" width="218" height="90" rx="10"/><rect x="270" y="20" width="218" height="90" rx="10"/><rect x="530" y="20" width="218" height="90" rx="10"/></g><path d="M234 65h28m-8-7 8 7-8 7M494 65h28m-8-7 8 7-8 7" fill="none" stroke="#367bb0" stroke-width="3"/><g fill="#183347" text-anchor="middle" font-family="sans-serif" font-size="17"><text x="119" y="54">SolidCraft</text><text x="119" y="82">Documento activo + cuerpo</text><text x="379" y="54">Malla + STEP si disponible</text><text x="379" y="82">Pestaña CAM activa</text><text x="639" y="54">Operaciones</text><text x="639" y="82">Revisar y recalcular</text></g></svg><figcaption>El vínculo actualiza la geometría; la programación continúa en el proyecto CAM.</figcaption></figure>
<h2 id="modelo-solidcraft-conectar">Elegir el cuerpo y controlar el vínculo</h2>
<ol>
<li>Abra la pieza en SolidCraft y mantenga activa su pestaña. Si la conexión no está disponible, active <strong>Preferences → Assistant → Agents through MCP → Let AI agents connect</strong>, según el <a href="https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md" target="_blank" rel="noopener">protocolo oficial de SolidCraft</a>.</li>
<li>Si ya tiene un modelo cargado, pulse primero <strong>+ · Nuevo proyecto</strong>. En el proyecto vacío de escritorio, abra <strong>Importar modelo → De SolidCraft</strong>, pulse <strong>Buscar documentos</strong> y elija un cuerpo. Para otro documento, active su pestaña en SolidCraft.</li>
<li>Pulse <strong>Importar y vincular</strong>. Revise las dimensiones, orientación, bloque y cero G54. Para gestionar después el vínculo, pulse el modelo en el árbol y abra <strong>Configurar modelo</strong>.</li>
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
<h2 id="modelo-solidcraft-sincronizar">Sincronización, pestañas y recálculo</h2>
<p>Solo se sincroniza la pestaña de proyecto activa en CAM. Active el documento vinculado de SolidCraft y termine los cálculos, simulaciones o ediciones pendientes. Si la malla no cambia, se conservan las trayectorias. Si se eliminó o recreó un cuerpo, compruebe el vínculo aunque coincida el nombre.</p>
<p>Para <a href="#bloco-multimodelo">varias piezas en un mismo bloque</a>, abra <strong>Añadir modelos → Desde SolidCraft</strong> en el escritorio. Elija uno o varios cuerpos del documento activo y pulse <strong>Añadir y vincular</strong>. Actualizar o desvincular un modelo de origen afecta a todas las copias de ese cuerpo.</p>
<p>Si cambia la geometría, se conservan los parámetros de mecanizado. La aplicación intenta preservar las selecciones reconocibles de caras y cavidades y señala las demás para revisión. Compruebe también orientación, bloque, origen y límites antes de recalcular; el vínculo no recalcula ni ejecuta el mecanizado automáticamente.</p>
<h2 id="modelo-solidcraft-reconectar">Reabrir, trasladar y límites de la conexión</h2>
<p>El <code>.ofcam</code> conserva la malla incorporada: puede cerrar SolidCraft y seguir trabajando en CAM. Si el documento CAD está guardado, el vínculo también conserva un identificador opaco de ese archivo. Con la actualización automática activada, al reabrir SolidCraft o restaurar el proyecto CAM se reconectan el mismo archivo y cuerpo cuando la coincidencia es única, aunque cambie el identificador de sesión. Con la actualización automática desactivada, utilice Actualizar ahora para reconectar ese vínculo manualmente. Los nombres iguales no bastan. Los documentos sin guardar, archivos movidos, vínculos antiguos sin este identificador o coincidencias ambiguas requieren seleccionar y vincular el cuerpo otra vez. Las credenciales y rutas locales completas no se guardan en el proyecto.</p>
<p>Cuando SolidCraft puede exportar el cuerpo elegido como <strong>STEP</strong>, el proyecto conserva el archivo y su malla correspondiente. Consulta <a href="#modelo-cad">cómo cada operación usa el STEP original</a> para seleccionar contornos, calcular el desbaste y acabado o localizar agujeros. Si la transferencia STEP falla o el cuerpo es una malla, el vínculo utiliza STL. La geometría incorporada permite abrir el proyecto con SolidCraft cerrado.</p>
<p>Como al importar un STL, la malla se recoloca con el mínimo X/Y en cero y su parte superior en Z0, antes de la orientación CAM. Una traslación global del cuerpo en CAD no mueve el cero de la máquina. Los cambios en los límites de la pieza pueden cambiar esta colocación; compruebe bloque, alturas y selecciones después de actualizar.</p>
<h2 id="solidcraft-desktop-problemas">Resolver problemas de sincronización</h2>
<table><thead><tr><th>Situación</th><th>Qué comprobar</th></tr></thead><tbody>
<tr><td>No aparece la opción SolidCraft</td><td>Abra Oficina CAM de escritorio. En el navegador, importe un archivo STEP o una malla exportada desde CAD.</td></tr>
<tr><td>No hay cuerpos disponibles</td><td>Abra SolidCraft, active el documento deseado, compruebe el permiso de conexión en las preferencias y utilice Buscar documentos. Elija el cuerpo antes de Importar y vincular.</td></tr>
<tr><td>Actualización en espera</td><td>Termine o descarte la edición, finalice el cálculo o cierre la simulación. Active la pestaña CAM vinculada y el documento CAD correcto. Utilice Actualizar ahora para comprobar un cambio concreto.</td></tr>
<tr><td>SolidCraft se cerró y se volvió a abrir</td><td>Abra y active el archivo CAD original guardado. Espere la reconexión automática o utilice Actualizar ahora. Si no hay una coincidencia única, seleccione el cuerpo original y vincúlelo de nuevo.</td></tr>
<tr><td>Selecciones por revisar</td><td>Abra la geometría de cada operación señalada, compruebe caras, cavidades y puentes, confirme o seleccione otra vez la región y recalcule las trayectorias.</td></tr>
<tr><td>Continuar sin seguir los cambios CAD</td><td>Elija <strong>Desvincular</strong>. La malla incorporada sigue disponible para exportarla en STL. Para volver a vincular, pulse el modelo en el árbol y use los controles de SolidCraft en <strong>Configurar modelo</strong>.</td></tr>
</tbody></table>
<p>La conexión SolidCraft importa geometría. El <a href="#mcp-desktop">servidor MCP de Oficina CAM</a> es otra función que ofrece comandos CAM a asistentes de IA; no es necesario activarlo para importar un cuerpo.</p>`
},
{
id:'bloco-origem',title:'Bloque y punto cero G54',group:'Proyecto y preparación',summary:'Márgenes independientes, puntos en la parte superior y en la base y sentido de los ejes exportados.',
html:`
<p>El bloque representa el material inicial. El origen G54 define las coordenadas que comparten las operaciones. Recalcule después de cambiar el montaje. El ejemplo siguiente usa tres ejes. Para un bloque montado en A, siga las instrucciones de <a href="#zeramento-a">ajuste del cero de pieza</a>.</p>
{{diagram:bloco-origem}}
<h2 id="bloco-origem-margens">Dimensiones y márgenes</h2>
<table><thead><tr><th>Campo</th><th>Predeterminado</th><th>Qué añade</th></tr></thead><tbody>
<tr><td>Margen X · mm</td><td>0</td><td>Material a cada lado de X; 2 mm aumentan la dimensión total en 4 mm.</td></tr>
<tr><td>Margen Y · mm</td><td>0</td><td>Material a cada lado de Y, independientemente de X.</td></tr>
<tr><td>Margen superior · mm</td><td>0</td><td>Material por encima del punto más alto del STL.</td></tr>
<tr><td>Margen inferior · mm</td><td>0</td><td>Material por debajo de la base del STL; no desplaza la pieza.</td></tr>
</tbody></table>
<p>Para un STL de 60 × 40 × 12 mm, los márgenes X = 2, Y = 3, superior = 1 e inferior = 2 producen un bloque de <strong>64 × 46 × 15 mm</strong>. En el sistema recolocado del modelo, ese bloque va de X−2 a X62, de Y−3 a Y43 y de Z−14 a Z+1. Las dimensiones permanecen visibles en la vista 3D.</p>
<p>El margen inferior añade material debajo del modelo. En <a href="#contorno-externo">Contorno 2D</a> de 3 ejes, elija <a href="#contorno-externo-placa">Tablero de sacrificio</a> para cortar por debajo del bloque sin cambiar ese margen. El <strong>margen exterior del Planeado</strong> solo amplía la cobertura de esa operación.</p>
<h2 id="bloco-multimodelo">Varios modelos en un mismo bloque de tres ejes</h2>
<ol>
<li>Importe un modelo 3D. En <strong>Configuración → Bloque → Tipo de bloque</strong>, elija <strong>Dimensiones fijas</strong> e introduzca las medidas reales en X, Y y Z. Para practicar en la simulación, coloque dos piezas de 40 × 30 × 10 mm en un bloque de 120 × 60 × 12 mm.</li>
<li>Use <strong>Añadir modelos</strong> en el árbol para incorporar otra pieza, <strong>Duplicar</strong> para crear una copia o <strong>Patrón rectangular</strong> para distribuir las piezas en filas y columnas. Seleccione una pieza y arrastre las flechas o introduzca las distancias a las caras del bloque. Compruebe la altura en la vista lateral.</li>
<li><strong>Rellenar bloque</strong> recoloca la pieza seleccionada y añade copias en los espacios libres. <strong>Anidado inteligente</strong> reorganiza todas las piezas según sus siluetas. Ajuste el espacio entre piezas, el margen al borde y el giro permitido en Z.</li>
<li>Pulse <strong>Calcular distribución</strong>. Revise los solapes, los bordes, las fijaciones y el espacio para la fresa y el portaherramientas. La separación por sí sola no garantiza el paso. Si la distribución es correcta, pulse <strong>Aplicar al bloque</strong>.</li>
<li>En cada operación, compruebe <strong>Geometría → Piezas a mecanizar</strong>. Marque piezas individuales, <strong>Todas las copias</strong> de un modelo o <strong>Todas las piezas</strong>. Con <strong>Elegir en la vista 3D</strong>, pulse las piezas para marcarlas o desmarcarlas. El Planeado abarca todo el bloque. Después de mover piezas, revise las caras y cavidades seleccionadas y recalcule.</li>
<li>Simule el trabajo. Use <strong>Detalle por región</strong> para inspeccionar una pieza con resolución de acabado. El volumen corresponde a la zona y el tiempo al programa completo. Vuelva a <strong>Bloque completo</strong> para comprobar los enlaces entre piezas.</li>
</ol>
<p>Guarde el proyecto .ofcam para conservar los modelos juntos. Para volver al bloque por márgenes, guarde primero una copia, elimine las operaciones del montaje y conserve una sola pieza. La aplicación volverá a centrarla.</p>
<p>En un montaje, comprueba los centros de cada pieza antes de calcular agujeros, alojamientos o roscas. La selección de piezas limita la zona de trabajo. Revisa los marcadores de cada copia, incluidos los puntos XY manuales. Para el chaflán, revisa las aristas elegidas y la distancia a las piezas contiguas.</p>
<p>Cada pieza tiene sus propios ángulos de giro X, Y y Z. Las distancias a las seis caras del bloque se miden a partir de los límites de la pieza girada. Céntrela en un eje o alinéela con la cara superior o la base y compruebe las holguras. El bloque admite hasta 256 piezas, sujeto a los límites del modelo y del proyecto.</p>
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
<p><strong>Cero XY en la geometría.</strong> En tres ejes, use Definir cero. En un montaje, active primero la copia deseada. Apunte a un vértice STEP, un extremo, el punto medio de una arista, el centro de un arco o círculo o el borde resaltado de un agujero superior. Compruebe el marcador, el tipo, XY en las unidades del proyecto y las flechas de los ejes. Haga clic para confirmar. En una pantalla táctil, toque dos veces el mismo punto. Esc cancela. Amplíe o gire la vista para separar los puntos.</p><p>DXF y SVG admiten segmentos y arcos exactos. También puede elegir entidades POINT de DXF. Se excluyen los vértices de malla y los segmentos de aproximación. En proyectos DXF antiguos, vuelva a importar el dibujo para identificar las rectas originales o use Posición personalizada. Si el STEP no se puede asociar a un único sólido de la pieza, introduzca XY manualmente.</p><p>Solo cambia XY de la preparación activa. Se conservan Z, los ejes, G54 a G59 y la entrada de la herramienta. El proyecto guarda XY en milímetros. Si el punto cambia o no se puede verificar al girar, mover, sustituir o actualizar la pieza, XY queda fijo. Vuelva a elegir el cero o edite XY y recalcule antes de exportar, incluso programas combinados.</p>
<p>En el ejemplo del bloque anterior, elegir la esquina mínima de la parte superior sitúa el cero en el modelo en X−2, Y−3, Z+1. La parte superior del STL pasa a estar en G54 Z−1. Elegir la base del bloque sitúa Z0 en −14 del modelo y la parte superior del STL pasa a G54 Z+14. La pieza no se mueve: cambia el sistema de referencia.</p>
<p>Debe definir la misma referencia en la máquina. La aplicación calcula y exporta coordenadas, pero no mide ni configura automáticamente G54 en el controlador. Consulte <a href="#alturas">Alturas y límites</a> para distinguir cero, plano de corte y Z segura.</p>`
},
{
id:'operacoes',title:'Crear y organizar operaciones',group:'Programación',summary:'Borradores, edición, selección, recálculo y el orden utilizado en la simulación y en el G-code.',
html:`
<p>Una operación guarda una estrategia, una copia de los datos de la fresa, parámetros de corte, límites y selecciones propias. El árbol reúne esas etapas en el orden de ejecución. Cada configuración admite hasta 20 operaciones. Un <a href="#gcode-montagens">programa conjunto</a> admite un máximo de 20 operaciones marcadas entre todas las configuraciones incluidas.</p>
<h2 id="operacoes-criar">De la programación a la tarjeta del árbol</h2><p>Puede pasar a otra operación sin aviso si nada cambió. Los cambios de parámetros, herramienta o selección y los nuevos cálculos se protegen.</p>
<ol>
<li>Pulse la estrategia deseada en la barra superior para abrir un borrador.</li>
<li>Compruebe la herramienta sugerida. El fresado suele empezar con T1 y Paralelo 3D con T2. El taladrado propone una broca por defecto. Grabado en línea y Tallado en V proponen una fresa en V. Revise dimensiones y avances.</li>
<li>Configure Pasadas, Herramienta, Geometría y Alturas. Asigne un nombre que identifique la etapa y compruebe el número T.</li>
<li>Utilice <strong>Calcular trayectoria</strong> en el propio panel. El cálculo muestra el progreso y permite cancelar; un resultado incompleto no queda disponible para exportar.</li>
<li>Compruebe la trayectoria y pulse <strong>Añadir operación</strong>. Aparecerá marcada en el árbol.</li>
</ol>
<p>Puede salir de un borrador todavía sin calcular. La confirmación permite <strong>Añadir</strong> con trayectoria pendiente, <strong>No añadir</strong> o <strong>Seguir editando</strong>. Esto evita perder los parámetros ya rellenados, pero la operación pendiente todavía necesita calcularse.</p>
<h2 id="operacoes-editar">Editar una operación guardada</h2>
<p>Abra la ficha para editarla. El tipo de operación permanece fijo. En Desbaste 2D o 3D puede cambiar la estrategia en Pasadas. Recalcule, compruebe y actualice. Para pasar al acabado, cree otra operación.</p>
<p>Modificar parámetros invalida el resultado de la edición. Calcule y utilice <strong>Actualizar operación</strong> para sustituir la versión guardada. <strong>Descartar edición</strong> abandona los cambios del panel y mantiene la operación guardada. Al cambiar de panel o cerrarlo, la confirmación ofrece actualizar, descartar o continuar. La fresa del proyecto sigue rellenada aunque no exista en la biblioteca local.</p>
<h2 id="operacoes-controles">Controles de la secuencia</h2><p>En Geometría, elija la región en la fila de botones. En Contorno Z y Cresta, la región XY también puede limitar caras o una cavidad.</p>{{screenshot:region-picker}}
<table><thead><tr><th>Control</th><th>Efecto</th></tr></thead><tbody>
<tr><td>Casilla de selección</td><td>Incluye la etapa en la visualización de trayectorias, la simulación y la exportación; no la elimina del proyecto.</td></tr>
<tr><td>Subir / Bajar</td><td>Cambia la posición en la secuencia. El programa y la simulación siguen ese orden.</td></tr>
<tr><td>Editar</td><td>Carga los parámetros en el panel sin cambiar las casillas marcadas.</td></tr>
<tr><td>Eliminar</td><td>Quita la operación. El archivo de proyecto guardado anteriormente no es una función automática de deshacer para la sesión.</td></tr>
<tr><td>Botón derecho → Actualizar trayectoria</td><td>Recalcula únicamente esa operación, con sus parámetros guardados.</td></tr>
<tr><td>Recalcular operaciones</td><td>Aparece cuando hay un resultado pendiente y recalcula toda la secuencia, incluidas las operaciones desmarcadas.</td></tr>
</tbody></table>
<h2 id="operacoes-recalculo">Cuándo recalcular</h2>
<p>Editar origen, márgenes u orientación actualiza la preparación compartida y destaca las tarjetas que han perdido su trayectoria válida. Cambiar el STL también exige recalcular y puede exigir revisar Geometría. Al abrir un archivo .ofcam se recuperan los parámetros y las trayectorias quedan pendientes.</p>
<p>Abra la flecha junto a <strong>Simular</strong> y elija <strong>Calcular</strong>. Este comando y <strong>Recalcular operaciones</strong> procesan <strong>todas las operaciones guardadas</strong> en el orden del árbol, incluso las desmarcadas. La ventana muestra el progreso. Una operación con error queda pendiente. Para recalcular una sola, pulse su tarjeta con el botón derecho y elija <strong>Actualizar trayectoria</strong>.</p>
<p>El recálculo no está disponible mientras se calcula la trayectoria de un borrador o se busca una cavidad. Espere a que termine la tarea o cancélela. En cálculos largos, observe la barra inferior izquierda. La etapa aparece debajo de Cancelar. Tras cancelar, compruebe qué operaciones siguen pendientes antes de exportar.</p>
<p>Antes de calcular el Desbaste 2D, recalcule en el orden del árbol las operaciones pendientes de las que depende. Con <strong>Operación anterior</strong>, la altura procede de la operación inmediatamente anterior, aunque esté desmarcada. Si cambia esa operación o el orden del árbol, recalcule los acabados que usan esa altura.</p>
<p>Resuelva una edición pendiente y aplique los ángulos de orientación escritos antes de iniciar un recálculo general. Después, compruebe la selección de operaciones y la <a href="#simulacao">eliminación acumulada</a>. Las casillas controlan la simulación y la exportación. En Desbaste 3D, <strong>Usar material de las operaciones anteriores</strong> activa el cálculo sobre el material previsto después de todas las predecesoras, incluidas las desmarcadas. Recalcule las pendientes en el orden del árbol. Modificar, eliminar o reordenar una predecesora deja pendientes de recálculo los REST dependientes. Con la opción desactivada, cada operación mantiene los supuestos de material de su propia estrategia.</p>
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
<p>En <a href="#desbaste-2d">Desbaste 2D</a> y <a href="#contorno-externo">Contorno 2D</a>, el botón <strong>Usar silueta completa</strong> muestra la opción <strong>Lado de la silueta</strong>. <strong>Interior</strong> trabaja dentro del límite completo; <strong>Exterior</strong> trabaja fuera de él. La elección se guarda en cada operación y no modifica el cero o la altura. Interior no significa seleccionar solo los agujeros.</p>
<p>Desbaste 2D comienza dentro de la silueta. El exterior está limitado por el material. Contorno 2D comienza fuera. Para un bucle individual, seleccione una cara compatible o perfil cerrado. Cambiar el lado de la silueta completa no selecciona los agujeros.</p>
<p>Decida primero dónde retirar material. En STEP, pulse en el fondo visible alrededor de una isla para seleccionar la cavidad. Para un contorno, pulse una cara y elija el perfil resaltado que necesite. Si no se reconoce la cara, revise el límite antes de seguir. Consulte la <a href="#modelo-cad">selección STEP por operación</a>.</p>
<h2 id="geometria-faces">Seleccionar caras planas o curvas</h2>
<ol>
<li>En la operación, abra Geometría y pulse <strong>Seleccionar por cara</strong>.</li>
<li>En una malla, pulse una superficie para agrupar triángulos conectados. En STEP revise la cara o el bucle CAD resaltado. En dibujos vectoriales elija los perfiles o trazos deseados.</li>
<li>Pulse otras superficies para añadir regiones. Pulsar de nuevo una región seleccionada permite retirarla.</li>
<li>Compruebe el resaltado y el contorno rosa. Utilice <strong>Terminar selección de caras</strong> o Esc para finalizar la selección.</li>
</ol>
<p><strong>Ángulo entre triángulos</strong> utiliza grados, admite de 1° a 60° y empieza en 20°. Redúzcalo cuando la selección atraviese una arista y alcance una cara vecina; auméntelo cuando se detenga en medio de una curva facetada. Modificar este campo afecta a los siguientes clics y conserva las regiones ya seleccionadas. El STL no tiene los nombres ni los límites paramétricos de las caras del CAD: la selección se reconstruye a partir de sus triángulos.</p>
<p>En una sola pieza en XYZ, elija <strong>Desbaste convencional</strong> en 2D o 3D y seleccione por cara un fondo plano rebajado. La fresa de punta plana puede bajar fuera del bloque y entrar por el lateral si el fondo llega al borde sin margen y el cálculo confirma la abertura y el paso libre. Se conserva la entrada original en niveles sin paso verificado, con entradas programadas, al mecanizar material restante o con control de carga en 3D. Simule cada nivel, incluidas las hélices, y compruebe las fijaciones y el recorrido fuera de la pieza.</p>
<p>Para taladrar una cara plana después, añada <strong>Taladrado simple</strong> o <strong>Taladrado profundo</strong> con broca helicoidal tras el desbaste en el mismo montaje. Recalcule la secuencia. La fresa solo puede pasar sobre el centro de un orificio si el modelo confirma un orificio cilíndrico completo con centro, diámetro y cotas Z compatibles. Se conservan el sobrematerial sobre el fondo y el avance de desbaste. Modificar, eliminar o reordenar el taladrado puede exigir recalcular el desbaste. Desmarcarlo para la exportación no cambia la secuencia física.</p>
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
<tr><td>Referencia del límite inferior</td><td>Base del modelo STL</td><td>Determina la profundidad máxima de la punta. Para cortar por debajo del bloque en Contorno 2D de 3 ejes, elija <a href="#contorno-externo-placa">Tablero de sacrificio</a>.</td></tr>
<tr><td>Desplazamiento inferior · mm</td><td>0</td><td>Un valor positivo deja el fondo más alto; uno negativo profundiza, dentro de los límites permitidos.</td></tr>
<tr><td>Penetración · mm</td><td>En blanco</td><td>Introduzca la distancia positiva por debajo de la base del bloque. El mínimo es 0,001 mm.</td></tr>
<tr><td>Z personalizada (G54)</td><td>Alternativa en cada referencia</td><td>El valor indicado es la coordenada Z deseada en el cero de trabajo, no la distancia a la parte superior del STL.</td></tr>
<tr><td>Ver líneas en la vista lateral</td><td>Comando</td><td>Ayuda a comparar intervalo, pieza y bloque sin modificar los parámetros.</td></tr>
<tr><td>Mostrar límites Z</td><td>Marcado inicialmente</td><td>Muestra u oculta los límites de corte y el plano de seguridad sin cambiar la trayectoria.</td></tr>
</tbody></table>
<h2 id="alturas-exemplo">Ejemplo de referencias</h2>
<p>Considere un STL de 10 mm de altura, margen superior de 2 mm y cero G54 en la parte superior del bloque. La parte superior del STL está en G54 Z−2 y su base en Z−12. Para detenerse 1 mm por encima de la base, elija <strong>Base del modelo STL + 1 mm</strong>: la línea inferior queda en G54 Z−11. Utilizar <strong>Z personalizada = −11</strong> define la misma altura con esa preparación.</p>
<p>En <strong>Alturas</strong>, establezca <strong>Altura de seguridad · mm</strong> en 10 para este ejemplo de tres ejes. La referencia es la cara superior del STL, por lo que el plano queda en G54 Z+8. Para taladrar use <strong>Z seguro para desplazamiento · mm</strong>. Compruebe que la retirada supera el bloque, el límite superior y las fijaciones. Cambiar G54 puede modificar la coordenada mostrada sin variar la distancia física.</p>
<h2 id="alturas-camadas">Profundidad, pasos y sobrematerial</h2>
<table><thead><tr><th>Parámetro</th><th>Qué controla</th><th>No confundir con</th></tr></thead><tbody>
<tr><td>Descenso máximo por capa</td><td>Planeado usa este límite con varias pasadas. Contorno 2D lo usa con varias pasadas y con entrada vertical por capa.</td><td>Profundidad total, comprobada mediante la longitud libre de la herramienta.</td></tr>
<tr><td>Subida por las paredes</td><td>Pasadas intermedias del Desbaste 3D, después de una capa principal.</td><td>Descenso principal; cero desactiva las subidas.</td></tr>
<tr><td>Sobrematerial</td><td>Material dejado para el acabado. En superficies añade altura; en los contornos también aleja el corte de los bordes.</td><td>Márgenes del bloque, que representan el material inicial.</td></tr>
<tr><td>Paso lateral</td><td>Distancia en XY entre pasadas contiguas. Si el paso es demasiado pequeño para generar las pasadas de Desbaste 2D o 3D, el cálculo se detiene sin ajustar el valor.</td><td>Tolerancia o tamaño de la malla de apoyo.</td></tr>
</tbody></table>
<p>Paralelo 3D, Desbaste 2D y Contorno 2D nuevos empiezan con sobrematerial cero; el Desbaste 3D empieza con 0,4 mm. Planeado no añade sobrematerial. Las operaciones guardadas conservan los valores programados.</p>
<p>En Desbaste 2D, <strong>Altura del acabado → Operación anterior</strong> utiliza la menor Z de corte efectiva de la predecesora inmediata, suma el sobrematerial actual y limita el plano al intervalo actual. Sin predecesora, informa del uso de la cara, la abertura o la parte superior del STL; si la predecesora está pendiente, exige recalcularla. La referencia no mide el material residual ni elimina la protección del modelo.</p>
<p>En Desbaste 3D, la <a href="#adaptativo-3d-ligacoes">microelevación de 0,3 mm</a> aporta holgura en las conexiones rápidas que se ha demostrado que están libres. Es un movimiento de desplazamiento, no una capa nueva de corte ni la Subida por las paredes. No sustituye la Z segura. El retorno a la altura de corte utiliza el avance de Penetración.</p>
<h2 id="alturas-faixa">Reglas que afectan al resultado</h2>
<p>El programa redondea las alturas de forma conservadora a la resolución de 0,001 mm del código G. En Contorno 2D, un desplazamiento negativo permite aprovechar el margen inferior hasta la base del bloque. Para ir más allá, elija Tablero de sacrificio. Todas las pasadas adicionales de Planeado deben caber en el intervalo programado.</p>
<p>Bajar el límite superior puede suponer que el material de encima ya se retiró. La vista aislada no crea ese corte. La secuencia suele partir del material completo. Si comienza con mecanizado de restos, compruebe el material inicial previsto. El planeado parte del tope original. Use pasadas adicionales para quitar más material. <a href="#simulacao">Simulación e inspección del acabado</a></p>
<h2 id="alturas-tolerancia">Tolerancia y malla de apoyo</h2>
<p>La <strong>Tolerancia de la trayectoria</strong>, en la unidad del proyecto, controla el objetivo de aproximación de las curvas y la superficie. Los valores menores pueden generar más puntos y trabajo de cálculo. La <strong>Malla de apoyo</strong> controla la búsqueda de regiones, detalles estrechos y algunos límites de selección; reduzca su separación cuando no se encuentre un detalle. Los tramos rectos, como en Planeado, no necesitan puntos adicionales solo porque disminuya la tolerancia.</p>
<p>La tolerancia no es el paso lateral, no modifica el tamaño de los triángulos del STL y no configura G64 de Mach3. Consulte el capítulo de la estrategia para su uso específico y <a href="#solucao-problemas">Resolución de problemas</a> cuando el intervalo, la herramienta o la región no produzcan una trayectoria.</p>`
},
  {
    id: 'mcp-desktop', title: "MCP y asistentes de IA en escritorio", group: 'Consulta',
    summary: "Conectar un cliente de IA local, controlar los permisos y seguir comandos en proyectos identificados.",
    html: `
<p>MCP permite que un asistente de IA compatible consulte Oficina CAM de escritorio y, cuando usted lo permita, programe un proyecto mediante comandos estructurados. El asistente utiliza las herramientas que publica la aplicación; no necesita pulsar cada campo de la interfaz. El servidor funciona en el mismo equipo mientras Oficina CAM está abierto. La versión web no incluye este servidor.</p>
<figure><svg viewBox="0 0 760 155" role="img" aria-labelledby="mcp-desktop-fluxo-title mcp-desktop-fluxo-desc" xmlns="http://www.w3.org/2000/svg"><title id="mcp-desktop-fluxo-title">Del asistente al proyecto CAM</title><desc id="mcp-desktop-fluxo-desc">El cliente de IA envía comandos autenticados al servidor local. Los comandos de proyecto identifican el trabajo, y la aplicación valida los cambios antes de calcular el CAM.</desc><g fill="#eaf3fb" stroke="#6a879a" stroke-width="2"><rect x="8" y="30" width="165" height="80" rx="8"/><rect x="200" y="30" width="165" height="80" rx="8"/><rect x="392" y="30" width="165" height="80" rx="8"/><rect x="584" y="30" width="165" height="80" rx="8"/></g><g fill="#18384c" font-family="system-ui,sans-serif" font-size="14" text-anchor="middle"><text x="90" y="62">Cliente de IA</text><text x="90" y="89">Comandos MCP</text><text x="282" y="62">Servidor local</text><text x="282" y="89">Clave + permiso</text><text x="474" y="62">Proyecto identificado</text><text x="474" y="89">Revisión comprobada</text><text x="666" y="62">Oficina CAM</text><text x="666" y="89">Datos y trayectorias</text></g><g stroke="#4381a6" stroke-width="3" fill="none"><path d="M177 70h17m-7-6 7 6-7 6 M369 70h17m-7-6 7 6-7 6 M561 70h17m-7-6 7 6-7 6"/></g></svg><figcaption>El cliente de IA interpreta la solicitud; Oficina CAM valida y ejecuta los comandos disponibles.</figcaption></figure>
<h2 id="mcp-desktop-chat">Chat con IA</h2>
<p>Abra <strong>Chat con IA</strong> en la barra superior de la aplicación de escritorio. El servidor MCP externo puede seguir
apagado. Elija un asistente instalado que esté listo antes del primer mensaje. Para cambiar después, pulse
<strong>Nueva conversación</strong>.</p>
<p>El panel solo está en la versión de escritorio. Busca Codex y Claude Code. También muestra Antigravity,
OpenCode, Mistral Vibe, Grok, GitHub Copilot, Qwen Code y Goose con aviso de aislamiento sin verificar.</p>
<p>En <strong>Añadir o editar modelo…</strong> elija Ollama o LM Studio en ejecución en este equipo, o un servicio como OpenAI
con su clave de API. Elija o escriba el modelo y guarde. La clave queda en el almacén de credenciales del sistema operativo.
Quitar el modelo conserva la clave. Use <strong>Borrar clave</strong> para borrarla.</p>
<p>Para usar un programa propio compatible, elija <strong>Añadir o editar asistente…</strong>. Indique el programa y escriba
un argumento por línea, sin contraseñas. Use solo programas de confianza. Los asistentes con aviso pueden usar herramientas
propias fuera del control de Oficina CAM.</p>
<p>El mensaje incluye el nombre, identificador y revisión del proyecto y las operaciones marcadas. La empresa del asistente en
línea recibe la conversación y los datos que este consulta, incluidas las vistas solicitadas. Un programa local también puede
reenviarlos.</p>
<ul>
<li>Cada conversación empieza en <strong>Solo lectura</strong>. El asistente puede consultar el proyecto.</li>
<li>Con <strong>Preguntar antes de cada cambio</strong>, revise en la tarjeta la acción, la operación y los valores, como el
diámetro y el avance. Elija <strong>Permitir</strong> o <strong>Denegar</strong> antes de que venza el plazo. Si falta un dato
esencial, deniegue la solicitud.</li>
<li><strong>Cambiar sin preguntar y poder deshacer</strong> solo vale para esta conversación. Permite modificar el proyecto y
calcular trayectorias. Los borradores, el cambio de pestaña y la simulación aún requieren permiso.</li>
</ul>
<p>Durante el cálculo, pulse <strong>Parar</strong> para interrumpir la respuesta y el cálculo en curso. Si la respuesta ya
terminó, cancele en la ventana de progreso.</p>
<p>En la pestaña original, pulse <strong>Deshacer cambios</strong> junto al mensaje, empezando por el más reciente. El límite
es de 8 mensajes con cambios entre todas las conversaciones. Si el proyecto cambió después, se rechaza la acción. Los archivos
ya guardados quedan como están. Recalcule las trayectorias. El guardado automático se pausa hasta que guarde manualmente.</p>
<p>El asistente nunca exporta G-code ni acciona la máquina desde Oficina CAM. Compruebe los parámetros y la simulación antes
de autorizar el programa.</p>
<h2 id="mcp-desktop-ativar">Activar y conectar</h2>
<ol>
<li>En la aplicación de escritorio, pulse el engranaje y abra <strong>MCP · Asistentes de IA</strong>.</li>
<li>Marque <strong>Activar servidor MCP</strong> y pulse <strong>Aplicar</strong>.
Oficina CAM se conecta a los asistentes compatibles que encuentre.</li>
<li>Si no aparece la aplicación, instálela, ábrala y pulse <strong>Actualizar estado</strong>. Pulse <strong>Conectar</strong>
junto al nombre. Este botón también puede iniciar el servidor con los permisos guardados.</li>
<li><strong>Configurado</strong> indica que el asistente ha guardado los ajustes. No confirma que haya una conversación activa.</li>
<li>Mantenga Oficina CAM abierto. Inicie una conversación nueva en el asistente y pídale la lista de proyectos.</li>
</ol>
<p>Entre las aplicaciones compatibles están Codex, Claude Code, Claude Desktop, Cursor, VS Code, Windsurf,
Zed, OpenCode, Gemini CLI, GitHub Copilot CLI, Muse Code y AtomCode.
Algunos asistentes requieren reinicio.</p>
<p><strong>Última llamada</strong> muestra el último comando que recibió el servidor.</p>
<p>Pulse <strong>Desconectar</strong> para quitar la configuración del asistente. El servidor conserva su estado.</p>
<p>Para cortar el acceso de todas las aplicaciones externas, desmarque <strong>Activar servidor MCP</strong> y pulse
<strong>Aplicar</strong>. Se conservan los ajustes. Al reactivarlo se intenta conectar de nuevo las aplicaciones detectadas,
incluso las desconectadas antes.</p>
<p>Para usar otro cliente local, marque <strong>Activar servidor MCP</strong> y pulse <strong>Aplicar</strong>.
Abra <strong>Configuración manual</strong> y pulse <strong>Copiar configuración HTTP</strong>.
Pegue los ajustes en el cliente. Use el puerto predeterminado <code>49731</code> o el que haya aplicado.</p>
<p>La clave es obligatoria incluso en modo de solo lectura. El servidor escucha únicamente en <code>127.0.0.1</code>; un cliente del mismo equipo puede acceder a él. Un servicio de IA que ejecuta su conexión MCP en otro servidor no puede acceder a esta dirección local. Los datos devueltos reciben el tratamiento del cliente y del proveedor de IA elegidos.</p>
<h2 id="mcp-desktop-controles">Controles de conexión</h2>
<table><thead><tr><th>Control</th><th>Uso</th></tr></thead><tbody>
<tr><td>Activar servidor MCP</td><td>Empieza desmarcado. Aplicar inicia o detiene el servicio local.</td></tr>
<tr><td>Permitir cambios en los proyectos</td><td>Empieza desmarcado. Habilita comandos que modifican proyectos, operaciones, selección o resultados calculados. No concede acceso irrestricto al sistema de archivos.</td></tr>
<tr><td>Puerto</td><td>Puerto TCP local entre 1024 y 65535. Solo las conexiones manuales necesitan la nueva dirección.</td></tr>
<tr><td>Actualizar estado</td><td>Comprueba el servidor y vuelve a buscar asistentes en este equipo.</td></tr>
<tr><td>Dirección local</td><td>URL que debe usar el cliente, incluida la ruta <code>/mcp</code>.</td></tr>
<tr><td>Mostrar clave / Ocultar clave / Copiar clave</td><td>La clave empieza oculta. Cópiela solo al cliente que podrá acceder a la aplicación.</td></tr>
<tr><td>Generar nueva clave</td><td>La clave nueva invalida la anterior. Actualice solo las conexiones manuales. Las creadas con el botón siguen funcionando.</td></tr>
<tr><td>Copiar configuración HTTP</td><td>Copia la dirección y la autenticación para facilitar el registro. No instala ni configura automáticamente otra aplicación.</td></tr>
</tbody></table>
<p>Las opciones y la clave pertenecen a esta instalación de escritorio. La clave no se incluye en el proyecto OFCAM ni en <strong>Exportar configuración</strong>. En otro equipo, configure la conexión y utilice la clave de esa instalación. La indicación del último comando permite seguir la actividad sin mostrar sus argumentos.</p>
<h2 id="mcp-desktop-configuracao">Ejemplo de configuración del cliente</h2>
<pre><code>{
  "mcpServers": {
    "oficina-cam": {
      "type": "http",
      "url": "http://127.0.0.1:49731/mcp",
      "headers": {
        "Authorization": "Bearer SU_CLAVE"
      }
    }
  }
}</code></pre>
<p>Este es un ejemplo genérico. Sustituya <code>SU_CLAVE</code> por la clave mostrada en la aplicación y utilice el puerto configurado. Algunos clientes emplean otra estructura para registrar la URL y las cabeceras. La conexión utiliza <a href="https://modelcontextprotocol.io/specification/2025-11-25/basic/transports" target="_blank" rel="noopener">MCP Streamable HTTP</a> con respuestas JSON. Abrir la URL en un navegador no equivale a conectar un cliente MCP.</p>
<h2 id="mcp-desktop-projetos">Proyectos, revisiones y cálculos</h2>
<p>Empiece con <code>get_status</code> y <code>list_projects</code> y use el <code>projectId</code> devuelto en <code>get_project</code>. Los nombres pueden repetirse; el identificador distingue las pestañas. Se permite consultar el estado de un proyecto inactivo. Los cambios de proyecto se dirigen solo a la pestaña activa: use <code>activate_project</code> explícitamente cuando sea necesario. Una solicitud dirigida nunca se redirige al proyecto abierto por casualidad. <code>capture_view</code> también requiere que el proyecto indicado esté activo.</p>
<p>Antes de cambiar un proyecto, consulte su <code>revision</code> actual y envíe ese valor como <code>expectedRevision</code>. Vuelva a consultarlo después de los cambios. Si el usuario u otro comando ya modificó el trabajo, se rechaza una revisión antigua: consulte el proyecto y revise la acción. No repita una edición con números inventados. Las ediciones pendientes en la interfaz, los cálculos y otras actividades pueden impedir comandos incompatibles hasta que terminen o se cancelen.</p>
<p><code>calculate_operations</code> inicia el trabajo y devuelve <code>jobId</code>; consulte <code>get_job</code> hasta que su estado cambie de <code>running</code> a <code>completed</code>, <code>failed</code> o <code>cancelled</code>. Todas las trayectorias solicitadas se aplican juntas. Si falla el cálculo, cambia el proyecto o se usa <code>cancel_job</code>, la tarea no modifica el proyecto.</p>
<h2 id="mcp-desktop-recursos">Comandos disponibles</h2>
<table><thead><tr><th>Comando MCP</th><th>Uso y permiso</th></tr></thead><tbody>
<tr><td><code>get_status</code> / <code>list_projects</code></td><td>Consultan la disponibilidad, la actividad y los proyectos abiertos con sus identificadores y revisiones.</td></tr>
<tr><td><code>get_project</code></td><td>Consulta el modelo, el montaje, las operaciones y los resultados del proyecto indicado, incluso de una pestaña inactiva. No devuelve la malla ni las rutas privadas del equipo.</td></tr>
<tr><td><code>get_libraries</code> / <code>get_operation_schema</code></td><td>Consultan las bibliotecas y los parámetros, unidades y valores iniciales de la estrategia. MCP no edita las bibliotecas compartidas. Las consultas de bibliotecas aceptan <code>kind</code>, <code>offset</code> y <code>limit</code> para paginación, con un máximo de 100 registros por grupo en cada página.</td></tr>
<tr><td><code>create_project</code></td><td>Crea una pestaña independiente sin archivo guardado y conserva los trabajos existentes. Requiere permitir cambios.</td></tr>
<tr><td><code>activate_project</code></td><td>Activa explícitamente la pestaña identificada después de comprobar su revisión. Requiere permitir cambios; las actividades incompatibles impiden el cambio.</td></tr>
<tr><td><code>import_stl</code></td><td>Recibe el nombre y el contenido STL en base64. Requiere permitir cambios. Sustituir el modelo existente requiere <code>replaceExisting: true</code>; conserva la programación e invalida las trayectorias cuando cambia la geometría.</td></tr>
<tr><td><code>update_setup</code></td><td>Cambia el bloque, el origen G54, la rotación XYZ absoluta, el nombre o la máquina aplicada. Requiere permitir cambios. Los cambios geométricos dejan pendientes las trayectorias dependientes.</td></tr>
<tr><td><code>add_operation</code> / <code>update_operation</code></td><td>Añaden o editan parámetros validados, con selección de herramienta y preset. Requieren permitir cambios. Añadir no calcula la trayectoria; editar no cambia el tipo de una estrategia existente.</td></tr>
<tr><td><code>remove_operation</code></td><td>Elimina exactamente la operación indicada e invalida las dependencias afectadas. Requiere permitir cambios.</td></tr>
<tr><td><code>reorder_operations</code> / <code>select_operations</code></td><td>Reordenan la secuencia o seleccionan las operaciones mostradas, simuladas y exportadas. Requieren permitir cambios. La reordenación recibe todos los IDs una vez, en el orden deseado.</td></tr>
<tr><td><code>calculate_operations</code></td><td>Inicia una tarea de cálculo y devuelve <code>jobId</code>. Sin <code>operationId</code>, recalcula la secuencia; con él, solicita una operación. Requiere permitir cambios.</td></tr>
<tr><td><code>get_job</code> / <code>cancel_job</code></td><td>Use el <code>jobId</code> en la sesión que inició la tarea. Cancelar requiere permiso de escritura y conserva las trayectorias anteriores.</td></tr>
<tr><td><code>export_gcode</code></td><td>Devuelve <code>NC_ACCESS_DENIED</code>.</td></tr><tr><td><code>export_project</code></td><td>Crea una copia del proyecto OFCAM. Exporte los proyectos con posprocesadores personalizados desde la aplicación.</td></tr>
<tr><td><code>read_artifact</code></td><td>Consulta los fragmentos de texto de una exportación inmutable mediante su <code>artifactId</code>.</td></tr>
<tr><td><code>capture_view</code></td><td>Devuelve una imagen PNG de la vista 3D del proyecto activo. Es una vista previa de la aplicación, no una medición de la pieza mecanizada.</td></tr>
<tr><td><code>set_view</code></td><td>Selecciona la cámara isométrica, superior, lateral o ajustar. Requiere permitir cambios; no gira el montaje del mecanizado.</td></tr>
<tr><td><code>show_simulation</code> / <code>close_simulation</code></td><td>Abren la simulación de las operaciones seleccionadas y calculadas o restauran la vista original. Requieren permitir cambios. <code>play: true</code> inicia la reproducción; abrir la simulación no equivale a terminar una verificación del programa.</td></tr>
</tbody></table>
<p>El catálogo <code>tools/list</code> informa los esquemas exactos. Los nombres internos siguen en inglés en todos los idiomas de la interfaz. Para <code>operation</code>, utilice <code>face</code> (Planeado), <code>rough</code> (Desbaste por capas), <code>adaptive3d</code> (Desbaste 3D), <code>contours2d</code> (Desbaste 2D), <code>profile2d</code> (Contorno 2D) o <code>parallel</code> (Paralelo 3D). Consulte el esquema de la estrategia antes de enviar campos específicos.</p>
<p>Los valores utilizan las unidades del CAM: dimensiones y tolerancias en milímetros, avances en mm/min, ángulos en grados y rotación en rpm. <code>toolId</code> identifica el registro de la biblioteca; <code>toolNumber</code> es el número T de la operación. Un <code>presetMaterial</code> aplica el preset de la herramienta y la estrategia, y los campos de <code>parameters</code> enviados junto a él sustituyen los valores resultantes. Una solicitud de IA no convierte los valores iniciales en condiciones de corte validadas para su máquina.</p>
<p>Los límites por caras pueden utilizar IDs de triángulos; una selección por cavidad debe existir ya en el proyecto. MCP no inventa cadenas de cavidad ni ofrece selección interactiva de todas las entidades CAD. Revise las regiones en la vista 3D. Las operaciones conservan sus propios parámetros de herramienta y las bibliotecas siguen compartidas y accesibles por MCP solo para consulta.</p>
<p>Una secuencia posible es consultar el estado y los proyectos, activar explícitamente el trabajo deseado, leer su revisión, consultar el esquema de la estrategia, añadir la operación y seguir su cálculo. Después, solicite la simulación o una captura de la vista y revise el resultado. MCP no envía comandos a una CNC, no enciende el spindle ni ejecuta el programa en la máquina.</p>
<p>Revise y exporte el NC localmente. Permitir cambios en el proyecto o elegir un <code>postProcessor</code> (<code>mach3</code>, <code>grbl</code>, <code>linuxcnc</code>) no da acceso al NC. Cambiar la configuración de MCP o generar una clave nueva invalida los identificadores de artefactos anteriores.</p>
<h2 id="mcp-desktop-arquivos">Importación y exportaciones por partes</h2>
<p><code>import_stl</code> acepta <code>dataBase64</code> con STL binario o ASCII de hasta 25 MiB antes de codificarlo. Siguen aplicándose los límites y la normalización del importador. No existe un argumento de ruta local: el cliente proporciona el contenido. Para trabajos que superen el límite de mensajes del cliente de IA, importe el STL mediante la interfaz y utilice MCP con el proyecto ya abierto.</p>
<p>Para cada copia, compruebe el cliente MCP, el proyecto y la revisión y autorice en la aplicación antes de que venza el plazo. Incluye el CAD y todas las configuraciones. Permitir cambios no autoriza la copia. Editar o cerrar el proyecto invalida el acceso.</p><p><code>export_project</code> devuelve metadatos y un <code>artifactId</code>. Utilice <code>read_artifact</code> desde el desplazamiento cero, concatene el texto en el orden recibido y continúe con <code>nextOffset</code> hasta <code>eof</code>. Los desplazamientos y tamaños cuentan bytes UTF-8; cada lectura tiene como máximo 65.536 bytes y respeta los límites de caracteres completos. No cuente los caracteres visibles para inventar el siguiente desplazamiento.</p>
<p>Los artefactos son copias inmutables en memoria, no archivos guardados por Oficina CAM. Caducan a los 30 minutos; la caché admite hasta cuatro artefactos y 128 MiB y puede descartar los más antiguos. Si un artefacto caducó o fue descartado, exporte de nuevo y lea el nuevo identificador desde el principio. El cliente se encarga de escribir el contenido en un archivo. Exportar OFCAM por MCP no vincula un destino de guardado automático; para ello, utilice Guardar proyecto en la interfaz. Cada exportación se limita a 64 MiB; para archivos mayores, use el diálogo de exportación de la interfaz.</p>
<h2 id="mcp-desktop-problemas">Cuando falle la conexión o un comando</h2>
<table><thead><tr><th>Situación</th><th>Qué comprobar</th></tr></thead><tbody>
<tr><td>Conexión rechazada o servidor desactivado</td><td>Mantenga abierto el escritorio, habilite el servidor, aplique y use Actualizar estado. Compruebe el puerto y la dirección completa.</td></tr>
<tr><td>Puerto ocupado</td><td>Elija un puerto libre y pulse Aplicar. Actualice solo las conexiones manuales.</td></tr>
<tr><td>Autenticación rechazada</td><td>En las conexiones manuales, compruebe la cabecera Bearer y use la clave actual.</td></tr>
<tr><td>Cambios no permitidos</td><td>Habilite Permitir cambios en los proyectos solo cuando quiera que el cliente realice esas acciones; las consultas no necesitan ese permiso.</td></tr>
<tr><td>Proyecto, revisión o tarea desactualizados</td><td>Vuelva a listar y consultar el proyecto o la tarea. No cambie silenciosamente a otro trabajo ni dé por terminado un cálculo.</td></tr>
<tr><td>Aplicación ocupada o edición pendiente</td><td>Termine, guarde o descarte la edición en la interfaz, o espere a que termine la actividad actual. Después consulte el estado otra vez.</td></tr>
</tbody></table>
<p>MCP y el <a href="#solidcraft-desktop">vínculo con SolidCraft</a> son funciones distintas. El vínculo CAD actualiza la malla; MCP pone los comandos de Oficina CAM a disposición del asistente. Tener un vínculo no autoriza al asistente a modelar en SolidCraft. Ambas funciones respetan las pestañas y el estado de trabajo del CAM.</p>`
  },
{
 id:"preparacao-imagens",title:"Importación y preparación de imágenes",group:"Proyecto y preparación",
 summary:"Use el mismo PNG o JPEG para crear un relieve editable, una operación Photo V-Carve o un dibujo vectorial.",
 html:`<p>En <strong>Importar modelo</strong>, abra un PNG, JPG o JPEG de hasta 25 MB y 32 megapíxeles. <strong>Importar imagen</strong> se abre en <strong>Relieve 3D · Editor</strong>. Defina el recorte en píxeles midiendo Y desde arriba. Ajuste el ancho o el alto en la unidad del proyecto. La otra dimensión sigue la proporción del recorte. Cambie de pestaña para comparar las vistas previas. El proyecto solo cambia al confirmar. <strong>Cancelar</strong> lo deja intacto.</p>
<p>Use un mapa de altura para una superficie con volumen, <a href="#photo-vcarve">Photo V-Carve</a> para surcos paralelos en un bloque plano o <strong>Vectorizar dibujo</strong> para obtener trazados seleccionables. El proceso es local. En la web, el contraste local carga OpenCV cuando se necesita.</p>

<h2 id="imagem-relevo">De los tonos al relieve</h2>
<ol>
<li>Elija <strong>Escala de grises</strong> para un mapa de altura preparado. El blanco da la altura máxima y el negro queda en la base. La inversión intercambia los tonos. Los píxeles transparentes comienzan en la base. <strong>Equilibrado</strong> ajusta los tonos de una imagen normal. Las sombras y los reflejos pueden generar huecos o salientes indeseados.</li>
<li>Defina el espesor de la base y la altura del relieve. Una base de 2 mm y un relieve de 3 mm dan hasta 5 mm en total. La altura de la imagen es la dimensión Y. Revise la vista 3D con varios ángulos de luz. La luz y el material solo cambian el aspecto.</li>
<li>Pinte en la vista de relieve o de alturas. Las teclas 1–4 seleccionan <strong>Subir</strong>, <strong>Bajar</strong>, <strong>Suavizar</strong> e <strong>Invertir</strong>. Ajuste <strong>Radio</strong> e <strong>Intensidad</strong>. Pruebe <strong>Invertir solo el detalle</strong> para invertir la textura conservando el volumen local. Deshaga una pincelada o compare con <strong>Sin retoques</strong>.</li>
</ol>

{{screenshot:relief}}
<p>Termine el recorte y la inversión antes de pintar. Si los cambia después, <strong>Recalcular relieve</strong> descarta los retoques y el historial del recorte. <strong>Conservar retoques</strong> restaura el recorte y la inversión anteriores.</p>
<p><strong>Exportar PNG</strong> guarda el mapa de altura en 16 bits. <strong>Exportar STL</strong> usa la cuadrícula del editor, con hasta 1025 puntos en el lado mayor. <strong>Crear relieve</strong> genera el modelo CAM con hasta 250 000 triángulos. Compruebe los detalles finos y planifique el acabado <a href="#paralelo-3d">Paralelo 3D</a>. Guarde como .ofcam para reabrir el modelo en <strong>Editar relieve</strong>.</p>

<h2 id="vetor-desenho">Vectorizar logotipos y dibujos</h2>
<p>En <strong>Vectorizar dibujo</strong>, elija <strong>Logotipo o dibujo</strong>. Use <strong>Original</strong> para ajustar el umbral, <strong>Umbral automático</strong> para un valor global o <strong>Corrección adaptativa del papel</strong> para iluminación desigual. La transparencia es el fondo. Revise el área mínima de manchas en mm² a escala final.</p>
<ul>
<li><strong>Bordes (Tallado en V)</strong> crea contornos cerrados. Compare <strong>Original</strong>, <strong>Fiel</strong> para bordes con tonos intermedios y <strong>Compacto</strong> para reducir segmentos. Revise el centro de una O antes de <strong>Crear contornos</strong>.</li>
<li><strong>Línea central (Trace)</strong> sigue el centro del trazo. Compare <strong>Original</strong> con <strong>Ajustada</strong>, que afina el centro a partir de los bordes. Revise uniones y extremos antes de eliminar ramas cortas. <strong>Mostrar en la vista previa</strong> permite superponer los resultados. Solo <strong>Enviar al proyecto</strong> determina la salida.</li>
</ul>

{{screenshot:vector}}

<h2 id="vetor-foto">Simplificar una foto</h2>
<p>Elija <strong>Foto: simplificar primero</strong> y <strong>Mixto</strong>. <strong>Vectorizar tonos claros</strong> se activa de inicio en este perfil. Desmarque para tonos oscuros. Cada perfil recuerda el ajuste. Empiece con cuadrícula de 384 px, corte de respuesta 6,5 y limpieza 10. Aumente el corte para eliminar marcas débiles. La limpieza puede quitar manchas y cerrar huecos. Enfoque el motivo o use <strong>Restablecer Mixto</strong> para reiniciar.</p>
<p><strong>Franjas finas</strong> separa detalles. <strong>Contraste local (OpenCV)</strong> resalta marcas más oscuras que su entorno. En <strong>Reducción de tonos</strong> elija el tono que desea tallar. <strong>Cuatro tonos en capas</strong> solo permite una vista previa. Los perfiles de Trace siguen cambios de brillo y pueden marcar ambos lados de un trazo ancho. <strong>Rayado tonal</strong> crea líneas paralelas. Revise longitud y entradas antes de <strong>Crear trazos</strong>.</p>

<h2 id="vetor-conferencia">Comprobar a tamaño final</h2>
<p>Amplíe y active <strong>Mostrar detalles estrechos y eliminados</strong>. El rojo indica manchas o ramas eliminadas. El amarillo señala detalles estrechos para la cuadrícula o la punta plana de la fresa de comparación. <strong>Comparar alternativa para tallado en V</strong> puede sugerir una cuadrícula menor. Revise cambios en huecos e islas antes de aplicarla. La estimación no garantiza un recorrido válido.</p>
<p>Confirme para crear el dibujo. Seleccione la geometría en <strong>Tallado en V</strong> o <strong>Grabado en línea</strong>. Guarde el .ofcam para conservar la imagen y los ajustes. Pulse el modelo en el árbol y elija <strong>Editar vectorización</strong>. Tras <strong>Aplicar cambios</strong>, vuelva a seleccionar los perfiles modificados y recalcule antes de simular o exportar.</p>
`
}
];
