import {fixtureChapter} from '../shared/fixtures.mjs';
// Complete Spanish reference chapters; all identifiers retain their source form.
export const toolChapters = [
fixtureChapter('es'),
{
id:'maquinas',title:'Máquinas y tiempo de mecanizado',group:'Herramientas y materiales',summary:'Registre máquinas, aplique sus límites al proyecto y estime el tiempo incluyendo aceleración, esquinas y pausas.',
html:`<p>Abra <strong>Configuración → Máquina</strong>. Los proyectos nuevos usan <strong>CNC XYZ + A</strong>, con velocidad máxima y rápidos de 3.000 mm/min y aceleración de 150 mm/s². Los anteriores conservan la máquina guardada. Sustituya las medidas y límites de ejemplo por los de su montaje.</p><p>Para <a href="#quatro-eixos">cuatro ejes</a>, compruebe el accionamiento de A, recorrido angular, avance en grados/min, aceleración en grados/s² y capacidad de giro continuo. Defina el lado del plato, la apertura y fase de las mordazas, el contrapunto, el portaherramientas y el margen de seguridad. La apertura de ejemplo sigue el tamaño del bruto. Compruebe la sujeción real en la máquina.</p>
<h2 id="maquinas-cadastro">Biblioteca y máquina del proyecto</h2>
<ol><li>Elija una máquina de la biblioteca o pulse <strong>+ Nueva máquina</strong>.</li><li>Rellene el nombre y los límites. Utilice <strong>Guardar en la biblioteca</strong> para conservar el registro en este navegador o instalación.</li><li>Pulse <strong>Aplicar al proyecto</strong> para actualizar la estimación y la simulación del trabajo actual.</li></ol>
<p>Seleccionar o guardar un registro no lo aplica automáticamente. El proyecto guarda su propia copia: editar o eliminar la biblioteca no modifica los proyectos existentes. <strong>Datos del proyecto</strong> restaura los campos de esa copia. Utilice <strong>Exportar biblioteca</strong> e <strong>Importar biblioteca</strong> para llevar todos los registros en JSON a otro ordenador. El archivo <code>.ofcam</code> ya incluye la máquina aplicada, aunque no esté registrada en la biblioteca de destino.</p>
<h2 id="maquinas-campos">Campos de la máquina</h2>
<table><thead><tr><th>Campo</th><th>Uso</th></tr></thead><tbody>
<tr><td>Velocidad máxima · mm/min</td><td>Limita la velocidad estimada. El movimiento sigue respetando el avance solicitado por la operación.</td></tr>
<tr><td>Aceleración · mm/s²</td><td>Limita el aumento y la reducción de velocidad. Los movimientos cortos pueden terminar antes de alcanzar el avance nominal.</td></tr>
<tr><td>Avance rápido · mm/min</td><td>Velocidad de referencia para G0, sujeta a los límites de la máquina y de los ejes.</td></tr>
<tr><td>Desviación en las esquinas · mm</td><td>Parámetro del modelo de velocidad en los cambios de dirección, inicialmente 0,02 mm. Un valor menor estima frenadas mayores; cero estima una parada en las esquinas. No modifica la geometría ni configura G64/CV en Mach3.</td></tr>
<tr><td>Cambio manual estimado · s</td><td>Tiempo añadido cuando la secuencia requiere cambiar la fresa. Cero no estima la espera humana. No crea una pausa nueva en el G-code.</td></tr>
<tr><td>Límites por eje X/Y/Z</td><td>Velocidades y aceleraciones individuales. En blanco heredan los valores generales. El cálculo considera las componentes del movimiento en los ejes G54.</td></tr>
<tr><td>Diámetro / Longitud del portaherramientas · mm</td><td>Envolvente cilíndrica del portaherramientas de la máquina. Se usa en las comprobaciones de alcance, paredes y fijaciones. Vacío significa geometría desconocida.</td></tr>
</tbody></table>
<h2 id="maquinas-modelo">Aceleración y reproducción</h2>
<p>El planificador considera la longitud, el avance y la dirección de los movimientos; anticipa las frenadas necesarias en los siguientes segmentos. Los segmentos colineales mantienen la continuidad. Las inversiones, las esquinas, los arcos y los límites de eje reducen la velocidad disponible. La posición de la herramienta durante la reproducción sigue la aceleración, el tramo a velocidad constante y la desaceleración, en lugar de repartir el tiempo proporcionalmente a la distancia.</p>
<p>Cuente tres segundos por operación para arrancar el husillo (<code>G4 P3</code> o G4 P3000 en DDCS). En Estlcam, la espera depende de la configuración del controlador. Introduzca por separado el tiempo de cambio manual. Monte la primera herramienta antes de empezar. El árbol suma todas las operaciones calculadas y la simulación solo la secuencia elegida.</p><p>Los límites de velocidad y aceleración XYZ actualizan la estimación. Los de A también pueden afectar al indexado y a los avances en tiempo inverso. Si modifica la sujeción o las medidas del portaherramientas, vuelva a calcular y compruebe la holgura y el programa.</p>
<h2 id="maquinas-limites">Cómo interpretar la estimación</h2>
<p>Este es un modelo cinemático aproximado, no un emulador de Mach3. La desviación del modelo no corresponde directamente a CV Distance Tolerance. No calcula jerk, retrasos de la controladora, ajustes porcentuales, flexión, pérdida de velocidad bajo carga o tiempo humano no indicado. Tampoco se estima el desplazamiento desde la posición inicial desconocida de la CNC hasta el inicio del programa. Ajuste los campos con los valores reales de la máquina y compárelos con trabajos cronometrados.</p>
<p>Para comparar estrategias de desbaste mantenga máquina, herramienta, material y límites. Compare tiempos y enlaces con la misma selección. Las paradas exactas y tramos cortos pueden alargar el tiempo incluso con menos recorrido.</p>`
},
{
id:'ferramentas',title:'Herramientas y parámetros de corte',group:'Herramientas y materiales',summary:'Registre las fresas, distinga longitud de corte útil y longitud libre y entienda avance, avance por diente, penetración, RPM y Vc.',
html:`<p>La biblioteca guarda herramientas para reutilizarlas. Cada operación recibe una <strong>copia de los parámetros</strong>: editar o eliminar el registro no modifica una operación ya guardada. Esto permite abrir un proyecto en otro ordenador sin depender de la biblioteca de ese navegador.</p>
{{diagram:ferramentas}}
<h2 id="ferramentas-cadastrar">Registrar y aplicar</h2>
<ol><li>Abra <strong>Herramientas</strong> en el menú superior y pulse <strong>+ Nueva herramienta</strong>. <strong>Copiar de la operación</strong> rellena un registro a partir de la fresa actual.</li><li>Indique nombre, número T, geometría, medidas reales y parámetros de corte. Utilice <strong>Guardar herramienta</strong>.</li><li>En la operación, abra <strong>Pasadas → Elegir de la biblioteca</strong>, elija la fresa y pulse <strong>Aplicar herramienta</strong>. También existe <strong>Usar en la operación</strong> en el registro.</li><li>Compruebe los datos en la pestaña <strong>Herramienta</strong>, recalcule y actualice la operación. El botón <strong>← Volver a la operación</strong> regresa de la biblioteca a la edición.</li></ol>
<p>El selector conserva la herramienta asociada cuando todavía coincide con el registro. Si la fresa de un proyecto no existe en la biblioteca local, los campos de la operación siguen rellenados con los datos del proyecto. Elegir otra herramienta sustituye únicamente esos datos.</p>
<h2 id="ferramentas-campos">Campos de la herramienta</h2>
<table><thead><tr><th>Campo</th><th>Unidad y uso</th></tr></thead><tbody>
<tr><td>Nombre / Número T</td><td>Nombre descriptivo e identificador entero de 1 a 999. La biblioteca exige números T únicos.</td></tr>
<tr><td>Tipo / Geometría</td><td>Fresas planas, esféricas, cónicas de punta esférica, brocas y fresas en V. Use una fresa plana para planear y desbastar en plano. El desbaste rotativo admite fresas planas y esféricas. Use brocas para taladrar y fresas en V para V-Carve o Photo V-Carve.</td></tr>
<tr><td>Diámetro</td><td>Milímetros. En la cónica es el <strong>diámetro de la punta esférica</strong>: R0,5 significa Ø1,0 mm.</td></tr>
<tr><td>Ángulo por lado</td><td>Grados entre el lateral del cono y el eje de la fresa. Un ángulo total de 8,36° corresponde a 4,18° por lado.</td></tr>
<tr><td>Fresa en V</td><td>Introduzca el ángulo total, diámetro máximo de corte y longitud útil. Use diámetro de punta cero para una punta aguda. Una punta plana deja un surco al menos tan ancho como la punta.</td></tr><tr><td>Broca</td><td>Indique el ángulo total de punta y la longitud útil. La punta sobrepasa el fondo cilíndrico de un agujero ciego. Revise la Z de la punta y el espacio bajo el material.</td></tr>
<tr><td>Longitud de corte útil</td><td>Longitud de las aristas que cortan, en mm. Limita el descenso por capa en las estrategias de desbaste.</td></tr>
<tr><td>Longitud libre bajo la pinza</td><td>Distancia real de la punta a la fijación, en mm. Limita el alcance total en Z. En blanco, el cálculo utiliza la longitud de corte útil como límite conservador. No representa la forma del vástago o del portaherramientas.</td></tr>
<tr><td>Número de filos</td><td>Cantidad de aristas, de 1 a 12. Participa en el cálculo del avance por diente.</td></tr>
<tr><td>Avance</td><td>Velocidad de los cortes programados, en <strong>mm/min</strong>.</td></tr>
<tr><td>Penetración</td><td>Velocidad de entrada, en mm/min. Se aplica a las penetraciones y a las entradas en rampa/hélice según la estrategia; no hay tres campos de velocidad separados.</td></tr>
<tr><td>Rotación</td><td>RPM del husillo solicitadas en el G-code.</td></tr>
<tr><td>Avance por diente / Vc</td><td>Referencias sincronizadas, explicadas a continuación.</td></tr>
<tr><td>Material / observaciones</td><td>Texto libre para fabricante, referencia e información del registro. No elige automáticamente un ajuste predefinido.</td></tr>
<tr><td>Z segura en la operación</td><td>Ajuste la retracción en <a href="#alturas">Alturas</a>. En cuatro ejes, compruebe la holgura sobre todo el volumen de giro.</td></tr>
</tbody></table>
<h2 id="ferramentas-alcance">Analizar alcance de la herramienta</h2>
<p>El mapa de alcance acepta fresas planas, esféricas y cónicas esféricas. Compruebe las brocas y fresas en V en sus operaciones.</p>
<p>Abra la flecha junto a <strong>Simular</strong> y elija <strong>Analizar alcance</strong> o use el panel del modelo. Seleccione la fresa, ajuste la resolución espacial y pulse <strong>Analizar</strong>. El mapa usa la orientación actual del montaje. Repita con otra herramienta para comparar. <strong>Ocultar mapa</strong> restaura la vista normal.</p>
<p>El análisis busca posiciones de contacto de la parte cortante sin invadir el modelo durante la aproximación desde arriba, incluido el contacto lateral en superficies inclinadas. Utiliza el diámetro de la esfera de la punta, el ángulo por lado y la longitud de corte útil de la cónica. Que una punta R0,5 quepa en la abertura no garantiza el acceso al fondo: el cono puede tocar las paredes antes que ella.</p>
<table><thead><tr><th>Color</th><th>Interpretación</th></tr></thead><tbody><tr><td>Verde</td><td>Contacto y aproximación vertical encontrados en los puntos analizados, con los componentes considerados.</td></tr><tr><td>Rojo</td><td>La geometría impide el contacto considerado en la orientación de tres ejes.</td></tr><tr><td>Ámbar</td><td>Resultado no concluyente: faltan datos, la resolución es insuficiente o se ha alcanzado el presupuesto de análisis.</td></tr></tbody></table>
<p>La fresa guarda el <strong>Diámetro del vástago</strong> y la longitud libre. El <strong>Diámetro / longitud del portaherramientas</strong> se registra en <strong>Configuración → Máquina</strong> y se utiliza con las fresas de esa máquina. Son envolventes cilíndricas: el vástago ocupa el tramo entre la longitud de corte útil y la longitud libre, y el portaherramientas empieza en la cara de fijación, a la distancia de la longitud libre desde la punta. El panel identifica los componentes incluidos y los datos ausentes; no inventa medidas para los registros antiguos.</p>
<p>Los triángulos grandes se subdividen y reciben varias muestras para examinar porciones menores. El color resume los puntos analizados, no una prueba continua de cada punto del área entre ellos. La resolución define la escala del análisis visual, no la tolerancia de las trayectorias; los detalles menores pueden exigir una resolución más fina. Un resultado mixto o no concluyente utiliza ámbar. El mapa no representa fijaciones, recorridos de la máquina o flexión de la herramienta, y no sustituye la verificación de un programa de mecanizado. El análisis utiliza el portaherramientas de la máquina aplicada al proyecto, incluso al elegir una fresa de la biblioteca. Cambiar su geometría exige repetir el análisis y recalcular las operaciones.</p>
<p><strong>Alcance no es material restante.</strong> Una región verde puede seguir llena porque ninguna trayectoria haya pasado por ella. El desbaste de restos utiliza la eliminación prevista por los movimientos anteriores; el mapa de alcance consulta la geometría del modelo y de la herramienta, sin suponer material ya eliminado. Una orientación nueva u otro STL exigen un análisis nuevo.</p>
<h2 id="ferramentas-sincronizacao">Avance por diente y velocidad de corte</h2>
{{diagram:parametros-corte}}
<p><code>F = fz × n × z</code>, donde F es el avance en mm/min, fz es mm/diente, n son las RPM y z es el número de filos. <code>Vc = π × D × n ÷ 1000</code>, con D en mm y Vc en m/min.</p>
<table><thead><tr><th>Cuando modifica</th><th>Qué recalcula la aplicación</th></tr></thead><tbody>
<tr><td>Avance</td><td>Avance por diente; conserva las RPM y el número de filos.</td></tr>
<tr><td>Avance por diente</td><td>Avance en mm/min.</td></tr>
<tr><td>RPM o número de filos</td><td>Avance, conservando el avance por diente. Las RPM también actualizan Vc.</td></tr>
<tr><td>Vc</td><td>RPM y avance, conservando el avance por diente.</td></tr>
<tr><td>Diámetro</td><td>Vc; conserva RPM y avance.</td></tr>
</tbody></table>
<p><strong>Ejemplo matemático:</strong> Ø4 mm, 2 filos, 15.000 RPM y 1.800 mm/min producen fz = 0,06 mm/diente y Vc ≈ 188,50 m/min. Son cálculos de referencia, no una recomendación de mecanizado. En las fresas cónicas y esféricas, el diámetro efectivo de contacto puede variar; Vc utiliza el diámetro indicado en el registro.</p>
<h2 id="ferramentas-iniciais">Biblioteca inicial y números repetidos en las operaciones</h2>
<table><thead><tr><th>Registro inicial</th><th>Geometría</th><th>Longitud de corte útil / longitud libre</th><th>Avance / penetración / RPM</th></tr></thead><tbody>
<tr><td>T1</td><td>Extremo plano Ø4 mm</td><td>15 / 40 mm</td><td>1.800 / 300 mm/min / 15.000 RPM</td></tr>
<tr><td>T2</td><td>Esférica Ø4 mm</td><td>12 / 40 mm</td><td>1.800 / 300 mm/min / 15.000 RPM</td></tr>
<tr><td>T3</td><td>Cónica R0,5; 4,18° por lado</td><td>20 / 40 mm</td><td>1.800 / 300 mm/min / 18.000 RPM</td></tr>
</tbody></table>
<p>T1–T3 tienen dos filos. Una biblioteca nueva incluye brocas HSS en T4–T7 (Ø5, 3, 6 y 8 mm, 118°) y fresas en V en T8–T10 (60°, 30° y 90°, Ø3,175 mm con punta de 0,1 mm). Otras bibliotecas pueden usar otros números T. Compruebe la herramienta instalada.</p>
<p>Para <a href="#rotativo">acabado rotativo continuo y relieve cilíndrico</a>, utilice una fresa esférica o cónica de punta esférica. Para T3 indique Ø1 mm en la punta y 4,18° por lado. Compruebe la holgura entre la pieza y la parte ancha del cono, el mango y el portaherramientas.</p><p>Un proyecto puede guardar geometrías distintas con el mismo T. Asigne un número a cada herramienta antes de exportar. Mach4 y los programas con cambio manual M0 rechazan los números ambiguos.</p>
<h2 id="ferramentas-backup">Buscar, eliminar y transferir</h2>
<p>Utilice <strong>Buscar herramienta</strong> por nombre o número. <strong>Eliminar</strong> pide confirmación y quita solo el registro, conservando las operaciones guardadas. <strong>Exportar biblioteca .json</strong> crea una copia de seguridad. La importación añade registros e ignora copias idénticas; un T ya existente con otros datos cancela toda la importación, sin sobrescribir herramientas. La biblioteca admite hasta 500 herramientas y la copia importada debe tener hasta 1 MB.</p>
<p>El almacenamiento pertenece al navegador, al perfil y a la dirección utilizados. Para otro ordenador, lleve el <a href="#projetos">proyecto .ofcam</a> y, si quiere los registros reutilizables, los JSON de herramientas y <a href="#presets">ajustes predefinidos</a>.</p>`
},
{
id:'presets',title:'Ajustes predefinidos por fresa, material y operación',group:'Herramientas y materiales',summary:'Edite recetas por operación, entienda los porcentajes del diámetro y aplique los valores solo a la programación actual.',
html:`<p>Un ajuste predefinido es un conjunto de parámetros asociado a una <strong>fresa registrada</strong>, un <strong>material</strong> y una <strong>operación</strong>. El mismo material puede tener valores diferentes para Planeado, Desbaste por capas, Desbaste 3D, Desbaste 2D, Contorno 2D y Paralelo 3D.</p>
<h2 id="presets-aplicar">Aplicar en la operación</h2>
<ol><li>En la pestaña <strong>Pasadas</strong>, aplique la herramienta deseada en el cuadro <strong>Elegir de la biblioteca</strong>.</li><li>En el cuadro <strong>Ajustes predefinidos para esta operación</strong>, seleccione el <strong>Material</strong>.</li><li>Pulse <strong>Aplicar en esta operación</strong>. El programa utiliza el perfil correspondiente a la estrategia actual.</li><li>Compruebe los campos sustituidos, recalcule y actualice la operación del árbol.</li></ol>
<p>Seleccionar un material no aplica valores por sí solo. Editar o guardar un ajuste predefinido tampoco modifica automáticamente las operaciones existentes. El ajuste no cambia la fresa, las selecciones de geometría, el bloque, el cero, el sobrematerial o la Z segura.</p>
<p>Para taladrar, compruebe avance, giro y profundidad por picado según la broca y su longitud útil. El selector excluye fresas en V. Elegir madera en la simulación no aplica datos de corte.</p>
<h2 id="presets-cadastro">Editar o crear material</h2>
<ol><li>Abra la flecha junto a <strong>Herramientas</strong> y elija <strong>Preajustes</strong> o abra la <strong>Biblioteca de presets</strong> en la operación.</li><li>Elija <strong>Herramienta registrada</strong> y <strong>Material</strong>. Para añadir otro, utilice <strong>Nuevo material</strong> e indique el nombre.</li><li>En el campo <strong>Operación</strong>, elija qué receta quiere editar. Cambiar ese selector conserva las ediciones de los otros perfiles del mismo material.</li><li>Rellene los valores y pulse <strong>Guardar ajuste predefinido</strong>. Utilice <strong>Descartar cambios</strong> para volver a lo que estaba guardado.</li><li>Si está programando, <strong>← Volver a la operación</strong> regresa al panel de mecanizado.</li></ol>
<p>Al crear un material, el primer perfil rellenado sirve de base para los demás. Después puede elegir otra operación y ajustar su receta por separado. El botón <strong>Restaurar avances y RPM</strong> recupera los valores iniciales de avance, penetración y rotación del perfil seleccionado cuando existe una referencia predeterminada; conserva los porcentajes de paso lateral y descenso. Guarde para confirmar.</p>
<h2 id="presets-campos">Campos y conversión a milímetros</h2>
<table><thead><tr><th>Campo</th><th>Significado y aplicación</th></tr></thead><tbody>
<tr><td>Paso lateral · % del diámetro</td><td>Se convierte a mm utilizando el diámetro registrado. En el Adaptativo 3D rellena el paso lateral de los contornos; en las demás estrategias, el paso lateral común.</td></tr>
<tr><td>Descenso máximo · % del diámetro</td><td>Se convierte a mm y limita el resultado a la longitud de corte útil y a la longitud libre indicada. Solo se aplica en las estrategias que utilizan descensos.</td></tr>
<tr><td>Avance · mm/min</td><td>Sustituye el avance de la operación.</td></tr>
<tr><td>Penetración · mm/min</td><td>Sustituye el avance de entrada.</td></tr>
<tr><td>Rotación · rpm</td><td>Sustituye la rotación solicitada.</td></tr>
<tr><td>Avance por diente / Vc</td><td>Campos sincronizados con avance y RPM mediante las mismas reglas de la <a href="#ferramentas-sincronizacao">herramienta</a>. Al aplicar, los valores derivados de la operación pasan a corresponder a la receta.</td></tr>
</tbody></table>
<p><strong>Ejemplo geométrico:</strong> en una fresa Ø4, el 25% corresponde a 1 mm lateral y el 150% a 6 mm de descenso. Si la longitud de corte útil indicada es de 4 mm, el descenso aplicado se limita a 4 mm. Esta conversión no significa que esos pasos sean apropiados para todas las máquinas, fresas y materiales.</p>
<table><thead><tr><th>Estrategia</th><th>Qué ocurre con el descenso del ajuste predefinido</th></tr></thead><tbody>
<tr><td>Desbaste por capas / Adaptativo 3D / Contorno 2D</td><td>Recibe el valor en mm. En Contorno 2D solo tiene efecto cuando el modo utiliza varias pasadas.</td></tr>
<tr><td>Planeado</td><td>Recibe el descenso solo cuando está marcada la opción <strong>Varias pasadas</strong>. El ajuste no activa esa opción ni modifica la cantidad adicional.</td></tr>
<tr><td>Paralelo 3D / Desbaste 2D</td><td>No recibe descenso por capas; recibe velocidades y paso lateral.</td></tr>
</tbody></table>
<p>En el Adaptativo, la subida intermedia se ajusta si necesita caber en la nueva capa principal. Compruebe ese campo después de aplicar.</p>
<h2 id="presets-padroes">Materiales iniciales y revisión</h2>
<p>El registro inicial incluye <strong>MDF / Pino / Madera blanda</strong>, <strong>Contrachapado / Madera media</strong>, <strong>Madera dura</strong>, <strong>Aluminio</strong> y <strong>Grafito</strong>. Los porcentajes iniciales son 25% lateral y 150% axial; las velocidades dependen de la geometría, el diámetro, el número de filos y el material. Los registros iniciales de T3 utilizan avance 1.800, penetración 333 mm/min y 18.000 RPM en todos los materiales y operaciones. Esto difiere de la penetración de 300 mm/min en la biblioteca de herramientas.</p>
<p>Los ajustes predefinidos son puntos de partida editables. El programa no conoce la potencia, rigidez, recubrimiento, fijación o material real de cada trabajo. Las combinaciones sin referencia automática pueden exigir rellenar los valores manualmente. Modificar la geometría de la fresa vinculada puede marcar sus ajustes para revisión; compruébelos y guarde antes de aplicar. La indicación «55 HRC» no identifica por sí sola el recubrimiento de la herramienta.</p>
<h2 id="presets-backup">Copia de seguridad y límites del registro</h2>
<p><strong>Exportar ajustes predefinidos .json</strong> guarda la biblioteca; <strong>Importar ajustes predefinidos .json</strong> añade recetas e ignora copias idénticas. Cuando hay un conflicto, el panel pregunta si desea sustituir los ajustes por los valores de la copia. Las herramientas y los ajustes utilizan archivos separados: importe primero las herramientas y después los ajustes.</p>
<p>El vínculo utiliza la identificación interna de la herramienta, no solo el número T o el nombre. Recrear manualmente una fresa igual en otro navegador no recupera ese vínculo. Si ya existe un registro idéntico con otro identificador, la importación de la herramienta lo conserva y no vuelve a vincular automáticamente los ajustes importados. Conserve las copias originales y compruebe la herramienta vinculada cuando no aparezca una receta.</p>
<p>El registro admite porcentajes laterales de hasta el 80%, descenso de hasta el 1.000%, avance y penetración de hasta 3.000 mm/min y RPM de hasta 24.000. Son límites del editor, no una aprobación para cortar con esos valores. La importación de ajustes admite hasta 20 MB. Consulte <a href="#solucao-problemas">Resolución de problemas</a> si el botón Aplicar no está disponible.</p>`
},
{
id:'simulacao',title:'Simulación e inspección del acabado',group:'Verificación y salida',summary:'Reproduzca las operaciones seleccionadas, siga la eliminación de material y utilice los controles de calidad, luz y apariencia.',
html:`<p>La simulación retira material siguiendo las trayectorias en el orden del árbol. Pause en una entrada, examine un enlace y compare la superficie final con el modelo.</p>
{{screenshot:simulation}}
<h2 id="simulacao-iniciar">Preparar y reproducir</h2>
<ol><li>Calcule las operaciones que quiere comprobar. En el árbol, marque las casillas de las operaciones que entrarán en la simulación.</li><li>Abra <strong>Simular</strong> en el menú superior. Compruebe la secuencia y la herramienta indicadas en el panel derecho.</li><li>Utilice <strong>Simular seleccionadas</strong> o el botón de reproducción del panel flotante.</li><li>Pause, gire la vista y acerque las regiones importantes. Arrastre la barra de progreso para inspeccionar una etapa.</li><li>Para comprobar solo el resultado acumulado, utilice <strong>Ver resultado final</strong>.</li></ol>
<p>Cuando no existe una secuencia en el árbol, puede simularse la operación actual calculada. Al seleccionar otra combinación de operaciones, la simulación se reconstruye para ese conjunto. Las operaciones desmarcadas no eliminan material en esta vista previa.</p>
<p><strong>XYZ</strong> · La secuencia seleccionada normalmente empieza con el bloque completo. Si la primera operación utiliza <strong>Usar material de las operaciones anteriores</strong>, empieza con el material previsto de esas operaciones, suponiendo que ya se ejecutaron. Ese estado inicial no vuelve a aplicarse a mitad de la secuencia. Se rechaza una selección parcial que omita una predecesora necesaria para un REST posterior: incluya las anteriores o inicie la selección en el propio REST. Compruebe la indicación <strong>Material previsto de las operaciones anteriores</strong> en el panel.</p>
<p>La vista previa aislada de una operación sin REST puede suponer que se ha eliminado el exceso por encima de su línea superior, según el intervalo programado, preservando los picos protegidos cuando existe ese cálculo. Compruebe el texto <strong>Parte superior inicial</strong>: este supuesto no ejecuta un desbaste anterior.</p>
<h2 id="simulacao-controles">Panel flotante</h2>
<table><thead><tr><th>Control</th><th>Función</th></tr></thead><tbody>
<tr><td>Reproducir / Pausar</td><td>Inicia o interrumpe el avance de la herramienta. Reproducir después del final vuelve a empezar.</td></tr>
<tr><td>Reiniciar</td><td>Vuelve al inicio, con el bloque sin la eliminación de esta simulación.</td></tr>
<tr><td>Velocidad</td><td>1×, 10×, 50× o 200×; el valor predeterminado es 50×. Acelera la reproducción sin modificar los avances del G-code o la estimación de mecanizado.</td></tr>
<tr><td>Progreso</td><td>Navega por el tiempo del programa y pausa la reproducción. Retroceder en el tiempo recompone el material correspondiente.</td></tr>
<tr><td>Tiempo, posición y volumen</td><td>Muestran el tiempo actual/total, XYZ y el volumen eliminado aproximado.</td></tr>
<tr><td>Asa «Simulación»</td><td>Arrastre para mover el panel dentro de la vista. Con el foco en el asa, utilice las flechas; Shift aumenta el desplazamiento. Home o el botón de reposicionar lo devuelve a la parte inferior.</td></tr>
</tbody></table>
<p>La posición del panel se recuerda en ese navegador. Mover el panel no mueve la pieza ni modifica el progreso.</p>
<h2 id="simulacao-acabamento">Inspección y apariencia</h2>
{{diagram:simulacao}}
<table><thead><tr><th>Opción</th><th>Cómo utilizarla</th></tr></thead><tbody>
<tr><td>Visualización</td><td><strong>Material simulado</strong> muestra el bloque mecanizado; <strong>Modelo STL</strong> muestra la referencia geométrica.</td></tr>
<tr><td>Material del bloque</td><td>Predeterminado, nogal, roble, pino, ipé, peroba, MDF, contrachapado, grafito, aluminio o acero. Vetas y sombras de contacto facilitan la inspección sin cambiar avances ni dimensiones.</td></tr>
<tr><td>Calidad de eliminación</td><td>Rápida, Detallada (inicial) o Acabado. Más detalle aumenta el coste de la simulación. El panel indica la separación XY y las dimensiones de la malla resultante.</td></tr>
<tr><td>Inspeccionar acabado</td><td>Va al resultado final con calidad Acabado, selecciona material simulado y luz rasante y oculta herramienta, trayectorias y líneas de límite Z.</td></tr>
<tr><td>Iluminación</td><td>Estudio o Luz rasante. La luz rasante destaca las diferencias de altura y las marcas entre pasadas.</td></tr>
<tr><td>Dirección de la luz / Contraste</td><td>Ajustan únicamente la visualización. Los valores predeterminados son 315° y 60%.</td></tr>
<tr><td>Mostrar herramienta / Mostrar trayectorias</td><td>Permiten comprobar la posición de la fresa y la trayectoria o despejar la vista para evaluar la superficie.</td></tr>
</tbody></table>
<p>La simulación empieza con las trayectorias ocultas. Cuando se muestran, el <strong>rojo</strong> identifica entradas en hélice/rampa, el <strong>verde</strong> los movimientos de corte programados y el <strong>amarillo</strong> desplazamientos/tramos exteriores. El verde no demuestra que se esté arrancando viruta en ese instante: la clasificación procede del movimiento planificado.</p>
<h2 id="simulacao-seguranca">Portaherramientas, holgura y pausa automática</h2>
<p>Active <strong>Mostrar herramienta</strong>. Revise el voladizo y diámetro del mango en la herramienta y las dimensiones del portaherramientas en la máquina. Seleccione <strong>Portaherramientas translúcido</strong> para ver detrás. Una verificación parcial indica datos ausentes.</p><p>El aviso de proximidad aparece a 1 mm o menos del límite. Una posible colisión o el límite de seguridad detienen la simulación. Lea los componentes y la posición. Gire la vista y revise mango, portaherramientas, material restante y sujeción. Compruebe las medidas reales y recalcule antes de exportar. Reanudar solo confirma el aviso en la simulación.</p><p>Con varios modelos en XYZ, use <strong>Detalle por región</strong> para examinar una pieza con calidad de acabado. El volumen es local y el tiempo corresponde a la secuencia completa. Los cortes de piezas vecinas pueden entrar en la zona. Vuelva al bruto completo para revisar los enlaces.</p><p>En <a href="#indexado">3+1</a>, siga los grupos de corte y el ángulo A. La eliminación de material se acumula entre posiciones. Revise el montaje completo a la resolución indicada, incluidas retracciones y rotaciones.</p>
<h2 id="simulacao-o-que-confere">Qué permite concluir la vista previa</h2>
<p>Con fresas de cola de milano, de ranura en T, Keyhole o de perfil lateral, la abertura vista desde arriba puede ser más estrecha que el corte interior. Gire la pieza y observe la entrada de la ranura de lado. La vista 3D y el volumen estimado de material retirado incluyen los rebajes muestreados. La sección muestra las medidas nominales. Aumente la calidad si la malla XY oculta detalles finos.</p>
<p>Revise la profundidad, las islas, los puentes, las aproximaciones y el material restante. La simulación acumula el material retirado por las operaciones seleccionadas. Para calcular el material restante, Desbaste 3D tiene en cuenta todas las operaciones anteriores calculadas del mismo montaje, incluso las desmarcadas. Compruebe que el bloque real coincida con esa previsión.</p>
<p>Para ver crestas leves, use el material predeterminado, inspeccione el acabado y gire la luz. Si el surco es más estrecho que el paso de la malla XY, aumente la calidad. Solo cambia la simulación. Para cambiar el corte, edite la operación y recalcule.</p><p>Revise los avisos de sujeción y portaherramientas al calcular y exportar. La simulación por sí sola no certifica holguras, fuerzas, vibraciones, acabado real ni recorridos.</p>
<p>El tiempo utiliza la <a href="#maquinas">máquina aplicada al proyecto</a>: límites de velocidad y aceleración, frenadas en las esquinas, rápidos, pausas programadas y duración manual de los cambios cuando se indica. La posición sigue esa velocidad variable. La vista previa sigue los movimientos exportados, pero no reproduce el redondeo CV configurado en Mach3; 50× multiplica la reproducción sin modificar el tiempo estimado.</p>
<p>Al cerrar la simulación, regresan el STL y el bloque original, se recupera la vista anterior y <strong>Mostrar trayectoria</strong> queda marcado para las operaciones seleccionadas. La eliminación simulada no es un cambio permanente del STL o del proyecto.</p>
<h2 id="simulacao-spacemouse">Ratón y SpaceMouse</h2>
<p>El botón izquierdo gira, el derecho desplaza la vista y la rueda acerca/aleja. Los botones 3D, Superior, Lateral, Ajustar y el cubo de orientación ayudan a comparar vistas. En <strong>Configuración de la aplicación → SpaceMouse</strong>, revise el estado y use <strong>Conectar</strong> o <strong>Desconectar</strong>. Con 3DxWare en ejecución, la aplicación intenta conectarse automáticamente de forma predeterminada y respeta su preferencia. Si el navegador requiere una acción, use Conectar. Los ejes y la velocidad siguen al controlador. La integración se implementó y probó en software, pero no se validó con un dispositivo físico. Girar la cámara con el ratón o SpaceMouse no cambia la <a href="#modelo">orientación de la preparación</a>.</p>`
},
{
id:'gcode',title:'Exportación y posprocesadores',group:'Verificación y salida',summary:'Elija uno de los nueve posprocesadores, compruebe el modo de mecanizado y configure los comentarios y los cambios de herramienta.',
html:`<p><strong>Posprocesar</strong> exporta coordenadas en milímetros. <strong>Mach3</strong> es el perfil inicial en proyectos nuevos y antiguos sin perfil guardado. Para mover A, elija un <a href="#quatro-eixos">modo de cuatro ejes</a> antes de importar la pieza.</p>
<h2 id="gcode-sequencia">Elegir qué exportar</h2>
<ol><li>En el árbol, marque las operaciones deseadas y ajuste su orden con las flechas.</li><li>Recalcule las pendientes. Si ha editado parámetros, utilice <strong>Actualizar operación</strong> para registrar la versión deseada.</li><li>Simule exactamente el mismo conjunto de operaciones y compruebe el cero, las alturas y la herramienta.</li><li>Abra <strong>Posprocesar</strong>. Utilice <strong>Ver código de las seleccionadas</strong> y <strong>Exportar seleccionadas</strong>. Sin secuencia, estos comandos aparecen como <strong>Ver código generado</strong> y <strong>Exportar operación actual</strong>.</li></ol>
<p>Con operaciones en el árbol, la exportación utiliza las marcadas, en el orden mostrado. Sin operaciones añadidas, puede utilizar la operación actual calculada. El programa exige modelo, bloque, orientación y G54 compatibles entre todas las operaciones. Una secuencia puede contener hasta 20 operaciones.</p>
<h2 id="gcode-pos-processador">Elegir el posprocesador</h2>
<p>En el panel <strong>Programa NC → G-code</strong>, elija <strong>Controlador</strong> antes de visualizar o exportar. La opción se guarda en el proyecto y es independiente en cada pestaña. Cambiar el posprocesador no recalcula ni modifica las trayectorias. Compruebe el programa en el controlador correspondiente.</p>
<table><thead><tr><th>Perfil</th><th>Archivo</th><th>XYZ</th><th>3+1</th><th>A continuo</th><th>Cambio de herramienta</th></tr></thead><tbody>
<tr><td>Mach3</td><td><code>.tap</code></td><td>Sí</td><td>Sí</td><td>Sí</td><td>M6 / M0</td></tr>
<tr><td>Mach4</td><td><code>.tap</code></td><td>Sí</td><td>Sí</td><td>Sí</td><td>M6 + M0</td></tr>
<tr><td>FluidNC</td><td><code>.nc</code></td><td>Sí</td><td>Sí</td><td>Sí</td><td>Una herramienta o M0</td></tr>
<tr><td>DDCS 3.1</td><td><code>.nc</code></td><td>Sí</td><td>Sí</td><td>Sí</td><td>Una herramienta o M0</td></tr>
<tr><td>DDCS 4.1</td><td><code>.nc</code></td><td>Sí</td><td>Sí</td><td>No</td><td>Una herramienta o M0</td></tr>
<tr><td>DDCS Expert</td><td><code>.nc</code></td><td>Sí</td><td>Sí</td><td>No</td><td>Una herramienta o M0</td></tr>
<tr><td>Estlcam</td><td><code>.nc</code></td><td>Sí</td><td>No</td><td>No</td><td>Una herramienta</td></tr>
<tr><td>GRBL 1.1</td><td><code>.nc</code></td><td>Sí</td><td>No</td><td>No</td><td>Una herramienta</td></tr>
<tr><td>LinuxCNC</td><td><code>.ngc</code></td><td>Sí</td><td>No</td><td>No</td><td>Una herramienta</td></tr>
</tbody></table>
<p>La tabla describe los perfiles de la aplicación. Compruebe el controlador y su firmware. El movimiento simultáneo con A requiere G93. DDCS 3.1 necesita el firmware 2019-05-27-111 o posterior para G93. DDCS utiliza segmentos G1 de forma predeterminada. En FluidNC, verifique que A utiliza grados sin retorno automático a cero.</p><p>Ajuste el cero de la punta de la primera herramienta en el origen de trabajo sin compensación de longitud activa. El programa usa coordenadas de la punta. DDCS 3.1 y Estlcam omiten G49. En cuatro ejes mantenga el <a href="#zeramento-a">mismo cero de trabajo sobre el eje A</a> durante todo el mecanizado.</p>
<p><a href="#indexado-ddcs">Revise los ajustes del DDCS 4.1 o Expert para el indexado 3+1.</a></p>
<h2 id="gcode-idioma">Idioma de los comentarios</h2>
<p>Los nueve perfiles usan por defecto el idioma de la interfaz para los comentarios generados. En otro idioma, active <strong>Comentarios en inglés</strong> para la vista previa y el archivo. La elección es temporal. En ruso el inglés es obligatorio y la casilla está bloqueada. En inglés se oculta.</p><p>Los comentarios usan ASCII. Pueden perderse los acentos y los avisos largos se dividen en líneas. Compare las coordenadas, avances y órdenes en ambas vistas previas. Solo cambia el texto generado.</p>
<h2 id="gcode-trocas-opcoes">Cómo elegir el cambio de herramienta</h2>
<p>Con <strong>Cambio manual con M0 (experimental)</strong>, Mach3, FluidNC y DDCS se retraen, paran el husillo con M5 y hacen una pausa sin llamar a M6. Use únicamente puntas preajustadas a la misma altura. Compruebe la parada del husillo y que la reanudación conserve XYZ, A y G54 hasta el arranque programado. Revise la opción al cambiar de perfil o reabrir el proyecto.</p><p>Sin M0, FluidNC y DDCS requieren la misma herramienta y el mismo T por archivo. Con longitudes diferentes exporte grupos consecutivos por herramienta y ajuste cada punta en la misma referencia. GRBL, LinuxCNC y Estlcam siempre exigen grupos separados.</p><p>Mach4 exige una macro M6 probada y un T exclusivo del 1 al 255 para cada geometría. Después de M6, el programa restablece G90 G54 G49 y hace una pausa M0 de confirmación. Compruebe la referencia de la nueva punta y la posición de retorno antes de continuar.</p>
<h2 id="gcode-interpretacao">Qué aparece en el archivo</h2>
<table><thead><tr><th>Elemento</th><th>Comportamiento del posprocesador</th></tr></thead><tbody>
<tr><td>Comentarios iniciales</td><td>Identifican la operación, la fresa, la preparación, el cero, los límites y los supuestos de la trayectoria.</td></tr>
<tr><td>G21 / G90 / G94</td><td>Unidades métricas y coordenadas absolutas. En G94, avances lineales en mm/min e indexado exclusivo de A en grados/min.</td></tr><tr><td>G93</td><td>Tiempo inverso en cortes rotativos simultáneos. Cada bloque lleva su propio F. F60 indica un segundo para ese bloque.</td></tr>
<tr><td>G54</td><td>Utiliza el sistema de referencia elegido en la aplicación. El código no crea ese cero mediante G92 o G10.</td></tr>
<tr><td>G49</td><td>El programa trabaja con la punta puesta a cero manualmente, sin aplicar una tabla de compensación de longitud de herramienta.</td></tr>
<tr><td>Control de trayectoria</td><td>G64 permite suavizado en Mach3. G61 exige parada exacta entre bloques. El desbaste híbrido alterna modos según el movimiento. Revise los bloques y los ajustes CV del control. GRBL usa el planificador del firmware.</td></tr>
<tr><td>G0</td><td>Aproximaciones y retracciones rápidas. La estimación utiliza Avance rápido y los límites de la máquina aplicada al proyecto; inicialmente 3.000 mm/min.</td></tr>
<tr><td>G1 y F</td><td>Estlcam requiere G1 en cada movimiento lineal de avance. Otros perfiles pueden omitir G1 y F si se mantienen los valores actuales.</td></tr>
<tr><td>G2/G3</td><td>Centros I/J/K incrementales cuando se admiten. En DDCS 4.1 y Expert, el radio R es opcional para arcos XY compatibles. Compruebe el plano activo.</td></tr>
<tr><td>S… M3 / M5</td><td>Arranque y parada del husillo. Compruebe las unidades de espera. DDCS usa milisegundos.</td></tr>
<tr><td>Tn M6 / M30 / M2</td><td>LinuxCNC termina con M2. El archivo de Estlcam termina después de la retirada final y M5. Los demás perfiles usan M30.</td></tr>
</tbody></table>
<p>El exportador no garantiza arcos en todas las curvas. Algunos movimientos deben seguir siendo lineales para respetar la tolerancia, la geometría o la estrategia. En esta versión, <a href="#contorno-externo">Contorno 2D</a> utiliza segmentos lineales, también en las rampas y los puentes. La ausencia de G1 repetidos tampoco modifica la trayectoria.</p>
<h2 id="gcode-troca">Mach3 con M0 desactivado</h2>
<p>La primera herramienta debe estar montada y puesta a cero antes del inicio, con la herramienta actual comprobada en Mach3. El <strong>Tn</strong> inicial solo selecciona la herramienta; no ejecuta M6 ni actualiza por sí solo el registro de la herramienta montada. Entre operaciones, cambiar el número T o la geometría de la fresa genera <strong>Tn M6</strong>. Cambiar solo avance o RPM no exige un cambio de herramienta.</p>
<p>Antes del cambio, el programa se retrae a la Z segura compartida y detiene el husillo con <strong>M5</strong>. Configure Mach3 en <strong>Config → General Config → Tool Change → Stop Spindle, Wait for Cycle Start</strong>. No utilice <strong>Ignore Tool Change</strong>, pues se omitiría el cambio. En este modo manual, M6 llama a <strong>M6Start</strong> y espera Cycle Start antes de M6End y de continuar. Consulte el <a href="https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_1.84.pdf" target="_blank" rel="noopener">manual oficial de Mach3, secciones 10.8.3 y 10.10.3</a>.</p>
<p>Durante el cambio, monte la fresa indicada, ajuste de nuevo la Z de la punta en la misma referencia G54 conservando X e Y y compruebe la holgura antes de Cycle Start. El programa mantiene <strong>G49</strong>: no aplica compensación automática de longitud. La aplicación no instala macros, configura Mach3 ni añade posiciones G53 para cambiar herramientas.</p>
<p>Las fresas con geometrías distintas que comparten el mismo T también generan <strong>Tn M6</strong>, sin renumerarlas. Compruebe que las macros instaladas no omitan el cambio cuando SelectedTool y CurrentTool coinciden. Revise <strong>M6Start/M6End</strong> y el plugin del controlador: permitir movimientos manuales para poner Z a cero y reanudar depende de ellos. La salida se verificó con pruebas de software; los movimientos manuales y la reanudación físicos no se han validado en una CNC.</p>
<p>El archivo Mach3 admite <strong>T1 a T255</strong>. Los registros con números superiores pueden seguir en la biblioteca, pero la operación necesita un número compatible antes de exportar.</p>
<h2 id="gcode-ddcs-r">DDCS 4.1 y Expert · arcos XY con R</h2>
<p>En <strong>Posprocesador</strong>, marque <strong>Arcos XY con R (experimental)</strong> para la vista previa y la exportación. Esta opción temporal empieza desactivada y conserva la trayectoria calculada. Se aplica a tres ejes y a los cortes XYZ entre giros indexados. DDCS 3.1 siempre recibe los arcos como segmentos G1.</p>
<p>Solo los arcos XY con Z constante y amplitud inferior a 180° pueden exportarse como G2/G3 con radio R positivo. El posprocesador comprueba la equivalencia tras el redondeo. Si no puede confirmarla o el arco queda fuera de esos límites, utiliza segmentos G1. Estos perfiles no emiten centros I/J/K. Compruebe los arcos en la vista previa del controlador.</p>
<h2 id="gcode-estlcam">Estlcam · tres ejes XYZ</h2>
<p>Seleccione <strong>Estlcam</strong> y exporte un archivo <code>.nc</code> por configuración y herramienta. En Estlcam, seleccione <strong>mm</strong> y <strong>mm/min</strong>. Con la herramienta montada, ajuste manualmente el cero XYZ de la punta para que coincida con el origen de la vista previa. Configure y compruebe en el controlador el tiempo de arranque del husillo antes del primer corte. El archivo no incluye espera G4 ni selección de origen mediante G54–G59.</p>
<p>Cada movimiento indica G0, G1, G2 o G3 y usa coordenadas absolutas. Los arcos en XY usan I/J incrementales. Las hélices y los arcos en planos verticales se exportan como segmentos G1. El perfil excluye la exportación conjunta de configuraciones, el eje rotativo y las trayectorias que exigen parada exacta. Compruebe la primera aproximación y la retirada final en la vista previa de Estlcam. <a href="https://www.estlcam.de/steuerung_cnc_programme_en.php" target="_blank" rel="noopener noreferrer">Requisitos de los programas CNC de Estlcam ↗</a></p>
<h2 id="gcode-grbl">GRBL 1.1: un archivo por fresa</h2>
<p>En el árbol, marque solo el grupo de operaciones que ejecutará con la misma fresa y T, manteniendo el orden de mecanizado. Exporte, termine ese programa, cambie la herramienta con el programa finalizado y ajuste la Z de la nueva punta en el mismo G54 antes del siguiente archivo. Si hay otra fresa en medio de la secuencia, exporte grupos consecutivos para conservar el orden necesario.</p>
<p>El posprocesador usa G17/G18/G19, centros de arco incrementales con G91.1, G49 y los movimientos ya validados por CAM. No emite cambios M6 ni sustituye G64 por G61. La aceleración y la continuidad se configuran en el firmware. Los comentarios usan caracteres ASCII y las líneas están limitadas para GRBL 1.1. Consulte los <a href="https://github.com/gnea/grbl/blob/master/README.md" target="_blank" rel="noopener">comandos admitidos en el proyecto oficial GRBL</a>.</p>
<h2 id="gcode-linuxcnc">LinuxCNC: referencia de la punta y continuidad</h2>
<p>Esta versión usa la misma convención de punta puesta a cero en G54, sin G43 ni tablas automáticas de longitud. Exporte un grupo consecutivo por fresa, termine el programa y ajuste Z al cambiar la herramienta antes del siguiente archivo. El posprocesador no emite M6 ni usa M0 para prometer movimientos manuales: en LinuxCNC, una pausa M0 mantiene el modo Auto. Consulte los <a href="https://linuxcnc.org/docs/html/gcode/m-code.html" target="_blank" rel="noopener">comandos de pausa y cambio de LinuxCNC</a>.</p>
<p>En modo continuo, el posprocesador emite <strong>G64 P… Q0</strong>. P es el menor valor entre 0,01 mm y la tolerancia positiva de la operación; sin una tolerancia válida, usa 0,01 mm. P se redondea hacia abajo con seis decimales; un valor menor que 0,000001 mm usa G61. Q0 desactiva el filtro adicional de segmentos pequeños. Las operaciones antiguas en modo exacto conservan G61. Esta desviación del controlador se suma a la aproximación geométrica CAM; la simulación muestra la trayectoria programada sin simular el redondeo G64. Consulte el <a href="https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64" target="_blank" rel="noopener">control de trayectoria en la documentación de LinuxCNC</a>.</p>
<p>Los posprocesadores GRBL y LinuxCNC se han comprobado mediante pruebas de software; esa validación no sustituye una prueba en la máquina con su controladora, montaje y configuración. La aplicación exporta archivos y no configura ni envía movimientos a la CNC.</p>
<h2 id="gcode-ligacoes">Retracciones, arcos y continuidad</h2>
<p>El CAM simplifica los movimientos que pueden representarse con menos puntos y utiliza conexiones/retracciones locales cuando demuestra que hay espacio libre en el material restante de la operación. En el planeado con margen exterior, esa área ampliada también entra en la comprobación de las conexiones. Si no puede demostrar que el paso está libre, mantiene una retracción mayor.</p>
<p>La secuencia adopta una Z segura común suficiente para sus operaciones. El inicio, el final y las transiciones entre operaciones conservan ese plano. El orden de los contornos puede optimizarse por proximidad, pero esto no significa eliminar todas las retracciones ni suponer material eliminado por otra operación.</p>
<h2 id="gcode-tempo">Estimaciones y comparación con la CNC</h2>
<p>La tarjeta de cada operación muestra horas, minutos y segundos. La esquina inferior derecha suma las operaciones del proyecto, incluidas las desmarcadas, e indica pendientes cuando no están todos los cálculos. La simulación utiliza el conjunto seleccionado.</p>
<p><strong>Ejemplo de unidad:</strong> 1.800 mm/min equivalen a 30 mm/s. Escribir 1.800 en el campo Avance solicita 1.800 mm por minuto, no por segundo. Si la ejecución real tarda más que la estimación, pueden contribuir la aceleración, la desaceleración, la configuración CV, las pausas y los segmentos pequeños. El valor de tolerancia del CAM no es una configuración de G64 en Mach3.</p>
<p>Antes de ejecutar, coteje primera aproximación, Z mínima, G54, números T, giro y retirada final con el montaje y los recorridos reales. Resuelva los avisos de sujeción y guarde el .ofcam editable por separado.</p>`
},
{
id:'solucao-problemas',title:'Resolución de problemas',group:'Consulta y ayuda',summary:'Encuentre causas frecuentes de errores de cálculo, selección, herramientas, guardado, visualización y exportación.',
html:`<p>Lea el mensaje que aparece junto al cálculo o al campo. El primer paso es comprobar <strong>operación, herramienta, área y alturas</strong>. Corregir una dimensión real es distinto de aumentar artificialmente un valor para que el cálculo sea aceptado.</p>
<h2 id="solucao-problemas-calculo">Cálculo y geometría</h2>
<table><thead><tr><th>Síntoma o mensaje</th><th>Qué comprobar</th></tr></thead><tbody>
<tr><td>No hay operaciones para calcular</td><td><strong>Simular</strong> → <strong>Calcular</strong> procesa las operaciones guardadas. En un borrador, use <strong>Calcular trayectoria</strong> en su panel y añada la operación al árbol.</td></tr>
<tr><td>Operaciones pendientes al abrir el proyecto</td><td>Es el comportamiento actual: el .ofcam guarda la programación y el STL, no las trayectorias. Utilice <strong>Recalcular operaciones</strong>.</td></tr>
<tr><td>El cálculo continúa después de 120 segundos</td><td>La versión actual informa de que sigue en curso y permite esperar o cancelar. No interprete el aviso de progreso como la antigua finalización obligatoria a los 120 segundos.</td></tr>
<tr><td>«Malla demasiado grande» o cálculo complejo</td><td>Compruebe la malla de apoyo, el área seleccionada y el tamaño del STL. Una separación mayor reduce el coste, pero puede perder detalles estrechos. Pruebe primero una región menor; no aumente la tolerancia sin evaluar el resultado.</td></tr>
<tr><td>«Ninguna trayectoria dentro de los límites»</td><td>Compruebe las referencias y los desplazamientos de las líneas Z, el sobrematerial, la herramienta y la región. Una selección XY válida puede estar fuera del intervalo vertical.</td></tr>
<tr><td>«La fresa no cabe en el área»</td><td>La contención considera el radio de la herramienta. Compruebe la anchura de la región, las islas, el diámetro real y la altura. Puede ser necesaria una fresa menor.</td></tr>
<tr><td>«Seleccione una cara, una cavidad o la silueta» en Desbaste 2D</td><td>Esta estrategia necesita un área delimitada. Elíjala en la pestaña Geometría; Bloque completo no proporciona el contorno requerido.</td></tr>
<tr><td>Desbaste 2D exige recalcular la operación anterior</td><td>La referencia Operación anterior necesita una trayectoria calculada de la predecesora inmediata, incluso desmarcada. Recalcúlela o recalcule la secuencia. Si no hay predecesora, la aplicación informa de que utilizará la cara, la abertura o la parte superior del STL.</td></tr>
<tr><td>La altura automática exige caras horizontales</td><td>En la referencia de superficie del Desbaste 2D, las caras a distintas alturas o inclinadas no definen un único plano. Elija caras horizontales compatibles, Línea inferior u Operación anterior con una predecesora calculada.</td></tr>
<tr><td>Cavidad no reconocida o contorno abierto</td><td>Utilice la vista superior, pulse dentro de la abertura y compruebe el plano de selección. Revise la malla STL si hay grietas o cadenas rotas; la aplicación no cierra automáticamente todos los defectos.</td></tr>
<tr><td>Las caras seleccionadas proyectan un área inesperada</td><td>En malla, compruebe proyección y ángulo. En STEP revise bucle, fondo e islas. Mire desde arriba y gire para comprobar el acceso.</td></tr>
<tr><td>«Las pasadas adicionales… sobrepasan el límite inferior»</td><td>En el planeado, multiplique la cantidad adicional por el descenso. Reduzca uno de ellos o corrija el intervalo solo si corresponde al mecanizado previsto.</td></tr>
<tr><td>El planeado no elimina material</td><td>Con Varias pasadas desactivado, pasa sobre la parte superior nominal. Para eliminar espesor, active la opción y programe pasadas adicionales.</td></tr>
<tr><td>Márgenes exteriores del planeado no disponibles</td><td>Se aplican a Bloque completo. Silueta, caras y cavidades conservan sus límites seleccionados.</td></tr>
<tr><td>Límite inferior por debajo de la base del bloque</td><td>En Contorno 2D de 3 ejes, elija <a href="#contorno-externo-placa">Tablero de sacrificio</a> en Alturas. Introduzca la penetración como valor positivo sin el signo menos.</td></tr>
<tr><td>Pestañas sin apoyo o por debajo de la pieza</td><td>Compruebe la anchura del canal y el apoyo de las pestañas a ambos lados. Con Tablero de sacrificio, mida su altura desde la base del bloque.</td></tr>
<tr><td>Error de límite de puntos</td><td>Aísle la región y revise tolerancia y separación. En una imagen compleja, previsualice la reducción de resolución sugerida. Compare huecos, islas y trazos finos antes de confirmar.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-ferramentas">Herramientas y ajustes predefinidos</h2>
<table><thead><tr><th>Mensaje o situación</th><th>Acción</th></tr></thead><tbody>
<tr><td>Longitud de corte útil insuficiente para la capa</td><td>Reduzca el descenso por capa o utilice una herramienta con aristas adecuadas. No indique el vástago liso como longitud de corte útil.</td></tr>
<tr><td>Longitud libre insuficiente</td><td>Compruebe la profundidad total y la medida real desde la punta hasta la fijación. Una capa pequeña no resuelve la falta de alcance total.</td></tr>
<tr><td>Longitud libre no indicada</td><td>El cálculo utiliza la longitud de corte útil como límite conservador. Mida e indique la longitud libre real, si es apropiada para la preparación.</td></tr>
<tr><td>Aplicar herramienta muestra un error</td><td>Lea el mensaje junto al selector. Planeado y los contornos de desbaste exigen extremo plano. El intento rechazado conserva la fresa anterior.</td></tr>
<tr><td>«T… ya está registrada» en la biblioteca</td><td>Edite el registro existente o elija otro T. Esto es distinto de que las operaciones guardadas reutilicen el mismo número con datos propios.</td></tr>
<tr><td>Ajuste predefinido no disponible o que pide revisión</td><td>Aplique la fresa registrada correspondiente, compruebe si cambió su geometría, rellene las velocidades ausentes y guarde el ajuste. El tipo de fresa debe ser compatible con la operación.</td></tr>
<tr><td>Los valores por diente o Vc quedan vacíos</td><td>Compruebe diámetro, RPM, avance y número entero de filos. Un campo base vacío o no válido borra el resultado dependiente.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-arquivos">Archivos y bibliotecas</h2>
<table><thead><tr><th>Situación</th><th>Acción</th></tr></thead><tbody>
<tr><td>La biblioteca «desapareció»</td><td>Compruebe navegador, perfil, dirección y modo privado. Las exportaciones JSON son la copia transferible; el .ofcam preserva las fresas utilizadas en las operaciones, pero no sustituye la biblioteca completa.</td></tr>
<tr><td>Actualizar modelo pide un archivo</td><td>Si el archivo de origen no está disponible o su permiso caducó, vuelva a seleccionarlo en el mismo formato. La geometría incorporada sigue abriéndose con el proyecto.</td></tr>
<tr><td>Importación de JSON cancelada por un conflicto</td><td>Compruebe si es una biblioteca de herramientas o de ajustes predefinidos. No se sobrescriben herramientas con el mismo T y datos diferentes. Los ajustes en conflicto ofrecen una confirmación de sustitución.</td></tr>
<tr><td>No hay confirmación de guardado</td><td>Compruebe el estado debajo del árbol y en Guardar proyecto. Un error de permisos no significa que el archivo del disco se haya actualizado. Guarde una copia explícita antes de cerrar.</td></tr>
<tr><td>STL no válido, incompleto o con dimensiones inesperadas</td><td>Vuelva a exportarlo en milímetros y compruebe que el archivo contiene triángulos válidos. El importador interpreta los números como mm; no detecta la unidad original.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-vista">Vista, simulación y máquina</h2>
<p>Si desaparecen las trayectorias, compruebe las casillas de las operaciones y <strong>Mostrar trayectoria</strong>; en la simulación, su propia opción empieza desmarcada. Si el detalle parece basto, compruebe la calidad y la separación indicadas; aumentar el detalle visual no corrige una trayectoria imprecisa. Utilice <strong>Ajustar</strong>, Superior o 3D para recuperar la vista.</p>
<p>Si SpaceMouse no conecta, compruebe que el controlador 3DxWare y su servicio estén disponibles y que el navegador permita la conexión. Pruebe de nuevo el botón Conectar y pulse en la vista 3D para darle el foco. Los diálogos y los modos de selección suspenden esa navegación; la velocidad y los ejes pertenecen al controlador.</p>
<p>Si la CNC es más lenta que la estimación, compare las unidades en mm/min, los valores del código y los límites en <strong>Configuración → Máquina</strong>. El modelo incluye aceleración, pero no reproduce exactamente el CV, LookAhead, jerk o los retrasos de su controladora. No existe un porcentaje universal de aceleración que pueda deducirse del avance máximo.</p>
<h2 id="solucao-problemas-relatar">Cómo comunicar un problema reproducible</h2><p>Los formularios de ayuda y envío de proyectos se abren en inglés en todos los idiomas. Revise los adjuntos para evitar enviar información privada.</p>
<p>Indique la versión de la aplicación, navegador, operación, fresa, paso lateral, descenso, tolerancia, malla de apoyo, área y límites Z, además del mensaje completo y de los pasos. Un proyecto .ofcam de ejemplo reúne esos parámetros y el STL. Comparta únicamente archivos que se puedan divulgar; no hace falta publicar una pieza privada para describir el error.</p>`
},
{
 id:"instalacao",title:"Uso en línea, sin conexión y código fuente",group:"Consulta y ayuda",
 summary:"Use la web, instale la edición de escritorio o genere un HTML portátil con manuales sin conexión.",
 html:`<p>Los cálculos son locales en las tres ediciones. La web carga componentes CAD y de imagen bajo demanda. Sin conexión, use la aplicación instalada o genere el archivo portátil.</p>
<h2 id="instalacao-online">Acceso en línea</h2>
<p><a href="https://app.oficinacam.com/">app.oficinacam.com</a> · Ayuda → Documentación</p>
<p>Los proyectos, las bibliotecas y los permisos de archivos siguen perteneciendo al entorno local. Utilizar la misma cuenta de GitHub no sincroniza sus fresas, ajustes predefinidos o recuperación entre ordenadores. Para transferirlos, utilice <a href="#projetos">.ofcam</a> y las copias JSON.</p>
<h2 id="instalacao-desktop">Aplicación de escritorio</h2><p><a href="https://github.com/gitalexcampos/oficina-cam/releases/latest" target="_blank" rel="noopener noreferrer">Descargar la última versión estable</a> · Windows x64 (EXE / MSI), macOS (Intel / Apple Silicon DMG), Linux x64 (AppImage / DEB).</p><p>Elija un instalador para su sistema. Guarde copia de proyectos y ajustes antes de actualizar. La aplicación de escritorio incluye los manuales y las conexiones con SolidCraft y MCP. Consulte las actualizaciones con el botón de versión.</p>
<h2 id="instalacao-fonte">Ejecutar la versión modular</h2>
<p>Use Git y Node.js 24. Instale las dependencias fijadas en el proyecto antes de iniciar el servidor local.</p>
<pre><code>git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm ci
npm start</code></pre>
<p>Abra <a href="http://127.0.0.1:4173">http://127.0.0.1:4173</a>. El servidor proporciona la versión modular en <code>src/</code>. Recargue el navegador después de editar los módulos. Para detener el servidor en el terminal, utilice Ctrl+C. Si el puerto ya está ocupado, compruebe si se está ejecutando otra instancia.</p>
<p>No abra directamente <code>src/index.html</code> como sustituto de la versión portátil: los módulos y el Worker están organizados para ejecutarse mediante el servidor local.</p>
<h2 id="instalacao-portatil">Generar la aplicación para usarla sin conexión</h2>
<pre><code>npm run build</code></pre>
<p>Para publicar la web, use toda la carpeta site/. Incluye seis manuales, workers, Open CASCADE y OpenCV. Copiar solo site/index.html impide algunas importaciones.</p>
<p>Para la aplicación autónoma y los seis manuales sin conexión, ejecute ambos comandos en el repositorio y copie la carpeta completa.</p>
<pre><code>npm run portable
npm run manual</code></pre>
<p>El resultado es <code>portable-output/Oficina-CAM.html</code>. Esa generación se realiza una vez en el ordenador con Node.js; el ordenador que abre el archivo ya creado no lo necesita. Los recursos dependientes de controladores o permisos, como SpaceMouse y el acceso persistente a archivos, siguen sujetos al entorno.</p>
<p>La versión publicada no debe tratarse como una aplicación sin conexión instalada automáticamente. Para trabajar sin conexión de manera previsible, conserve la versión portátil generada. En el protocolo de archivo local, la persistencia de las bibliotecas puede variar según el navegador y la ruta; conserve las copias JSON y el proyecto .ofcam.</p>
<h2 id="instalacao-organizacao">Organización y actualización</h2>
<table><thead><tr><th>Ubicación</th><th>Contenido</th></tr></thead><tbody>
<tr><td>Rama main</td><td>Código modular, pruebas, documentación, imágenes y scripts.</td></tr>
<tr><td>src/</td><td>Módulos editables de la interfaz, geometría, estrategias, simulación y persistencia.</td></tr>
<tr><td>site/</td><td>Salida generada del build; no es el lugar donde se edita la aplicación.</td></tr>
<tr><td>Rama gh-pages</td><td>Archivos publicados mediante GitHub Pages.</td></tr>
</tbody></table>
<p>Para verificar un cambio:</p>
<pre><code>npm test
npm run build</code></pre>
<p>Después, compruebe el HTML generado en el navegador. La publicación de este proyecto se realiza copiando la salida validada a la rama <code>gh-pages</code>; un cambio en <code>main</code> no actualiza automáticamente la aplicación pública. Conserve el manual junto a la página de la aplicación.</p>
<p>El código y la información para colaborar están en el <a href="https://github.com/gitalexcampos/oficina-cam">repositorio de Oficina CAM</a>. En una contribución, describa el comportamiento, los pasos para reproducirlo y la verificación realizada; actualice el manual si cambia la función.</p>`
},
{
id:'glossario',title:'Glosario y unidades',group:'Consulta y ayuda',summary:'Referencia rápida de términos utilizados en los campos, las operaciones y el programa exportado.',
html:`<h2 id="glossario-termos">Términos de la aplicación</h2>
<table><thead><tr><th>Término</th><th>Significado en Oficina CAM</th></tr></thead><tbody>
<tr><td>STL</td><td>Malla de triángulos utilizada como referencia de la pieza. La aplicación interpreta sus coordenadas en milímetros.</td></tr>
<tr><td>Bloque</td><td>Material inicial. Compruebe los márgenes XYZ o las dimensiones del bruto rotativo.</td></tr>
<tr><td>Preparación</td><td>Orientación de la pieza, bloque, punto cero y sentidos de los ejes compartidos por las operaciones.</td></tr>
<tr><td>G54 / punto cero</td><td>Sistema de referencia de las coordenadas exportadas. Su punto físico debe coincidir con el definido en la máquina.</td></tr><tr><td>A</td><td>Rotación en grados absolutos alrededor de X. El centro del bruto define el <a href="#zeramento-a">cero en cuatro ejes</a>.</td></tr>
<tr><td>Margen del bloque</td><td>Material añadido a la caja nominal en X, Y, parte superior o base.</td></tr>
<tr><td>Margen exterior del planeado</td><td>Cobertura adicional de la trayectoria más allá del bloque; no modifica la preparación.</td></tr>
<tr><td>Sobrematerial</td><td>Material dejado por la estrategia para un mecanizado posterior. No es el margen de definición del bloque.</td></tr>
<tr><td>Paso lateral</td><td>Distancia XY entre pasadas vecinas, en mm en la operación o en % del diámetro en el ajuste predefinido.</td></tr>
<tr><td>Descenso máximo</td><td>Límite del avance en Z entre capas principales, distinto de la profundidad total.</td></tr>
<tr><td>Subida por las paredes</td><td>Incremento de las pasadas intermedias del Adaptativo 3D, realizadas de abajo hacia arriba junto a la superficie.</td></tr>
<tr><td>Tolerancia</td><td>Objetivo de aproximación geométrica del CAM; no configura CV de Mach3 ni representa toda la precisión de la máquina.</td></tr>
<tr><td>Malla de apoyo</td><td>Separación auxiliar utilizada para localizar regiones y apoyar el cálculo geométrico.</td></tr>
<tr><td>Silueta</td><td>Proyección del contorno de la pieza o de la región sobre XY.</td></tr>
<tr><td>Puente de sujeción o pestaña</td><td>Pequeña unión de material que mantiene la pieza sujeta al bloque durante el corte en Contorno 2D.</td></tr>
<tr><td>Longitud de corte útil / longitud libre</td><td>La longitud de corte útil corresponde a los filos de la herramienta. La longitud libre es la distancia desde la punta hasta la pinza o el portaherramientas.</td></tr>
<tr><td>Avance F</td><td>Velocidad lineal programada en mm/min.</td></tr>
<tr><td>Penetración</td><td>Avance utilizado en las entradas, en mm/min, según la estrategia.</td></tr>
<tr><td>fz / avance por diente</td><td>Avance dividido por RPM y número de filos, en mm/diente.</td></tr>
<tr><td>Vc</td><td>Velocidad de corte de referencia, en m/min, calculada con el diámetro nominal indicado.</td></tr>
<tr><td>Retracción / Z segura</td><td>La retracción aparta la herramienta del material. La Z segura es la altura programada para las aproximaciones y los desplazamientos entre zonas de corte.</td></tr>
<tr><td>Ajuste predefinido</td><td>Receta editable por fresa, material y operación, aplicada explícitamente.</td></tr>
<tr><td>Trayectoria</td><td>Secuencia de posiciones calculadas para la punta de la herramienta.</td></tr>
<tr><td>.ofcam / .json</td><td>Proyecto editable / copia de bibliotecas o ajustes.</td></tr><tr><td>.tap / .nc / .ngc</td><td>Mach3, Mach4 / GRBL 1.1, FluidNC, DDCS / LinuxCNC</td></tr><tr><td>Carga radial</td><td>Anchura de corte prevista en XY. El valor calculado en milímetros no mide la fuerza de corte.</td></tr>
</tbody></table>
<h2 id="glossario-unidades">Conversiones útiles</h2>
<p><code>mm/s = mm/min ÷ 60</code>. <code>Diámetro = 2 × radio</code>. <code>Ángulo total del cono = 2 × ángulo por lado</code>. En los ajustes predefinidos, <code>paso en mm = diámetro × porcentaje ÷ 100</code>. RPM significa revoluciones por minuto.</p>
<p>Para ejemplos y reglas de sincronización, consulte <a href="#ferramentas">Herramientas</a>. Para distinguir cero, intervalo de corte y Z segura, consulte <a href="#alturas">Alturas</a>.</p>`
}
];
