// Las seis ediciones comparten las mismas anclas.
export const rotaryChapters=[
{
 id:'quatro-eixos',title:'Elegir el modo y configurar el bloque',
 summary:'Una pieza y un eje giratorio (A ∥ X o B ∥ Y). Elija si la pieza debe girar entre cortes o mientras la fresa corta.',
 html:`
<p>En un proyecto vacío, abra el selector de mecanizado de la esquina superior izquierda, junto a <strong>Abrir proyecto</strong>. Elija el modo <strong>antes de importar</strong>. Puede practicar con el mango de ejemplo. Al importar su pieza, esta sustituye al ejemplo. Si ya ha importado la geometría, abra otra pestaña de proyecto para cambiar de modo.</p>
<table><thead><tr><th>Modo</th><th>Qué se mueve</th><th>Trabajo típico</th></tr></thead><tbody>
<tr><td><a href="#indexado">4 ejes indexados</a> · 3+1</td><td>A gira entre posiciones. Los ejes XYZ mecanizan con A inmóvil.</td><td>Planear caras o taladrar varios lados de un modelo 3D.</td></tr>
<tr><td><a href="#rotativo">4 ejes rotativos</a></td><td>Se mueven X y A. Z sigue la superficie cuando hace falta. Y permanece sobre el eje de giro durante el corte.</td><td>Grabar letras o un mapa de alturas sobre un cilindro, o desbastar y acabar un mango.</td></tr>
</tbody></table>
<p>La barra de herramientas se adapta al archivo. En modo rotativo, un dibujo vectorial muestra Trace cilíndrico. Un mapa de alturas abre Relieve cilíndrico. Un modelo 3D permite desbastar y acabar. Para colocar varios modelos en el mismo bloque, use tres ejes.</p>
<p>Los nuevos comandos <a href="#furacao-fresamento">Fresado de agujeros</a>, Alojamientos de tornillos, Fresado de roscas, Roscado con macho y <a href="#contorno-externo-chanfro">Chaflán 2D</a> requieren una configuración XYZ. El taladrado sigue disponible en modo indexado. Elegir un controlador de cuatro ejes no añade operaciones exclusivas de XYZ a la barra rotativa.</p>
<p>En <a href="#gcode-masso">MASSO G3</a>, use G54 y una sola herramienta entre T1 y T100 por archivo rotativo. Revise la retracción de seguridad antes de cada indexación. El corte simultáneo requiere G93 y avance en cada bloque interpolado. Las opciones de cambio por controlador y G81/G82 solo se aplican en XYZ.</p>
<h2 id="quatro-maquina">Comprobar la máquina y la sujeción</h2>
<ol><li>En <a href="#maquinas">Máquinas</a>, elija A paralelo a X para este ejemplo. Las medidas de la máquina incluida son de ejemplo. Compruebe el recorrido angular, el avance máximo y la aceleración. Active las vueltas continuas solo si la máquina las admite.</li>
<li>Haga coincidir el lado, el diámetro y la longitud del plato con el montaje real. Mida la apertura, cuente las mordazas y compruebe su ancho, altura radial y solape axial, además del ángulo de la primera mordaza en A0. Compruebe el cuerpo y el cono del contrapunto. Elegir el lado del plato no invierte X.</li>
<li>Introduzca el diámetro y la longitud del portaherramientas, la longitud libre de la fresa y el diámetro del mango. Revise el margen de seguridad y la opción <strong>Limitar el mecanizado cerca de la sujeción</strong>. Inspeccione las zonas excluidas en naranja y los taladros omitidos. La aplicación solo puede comprobar los componentes registrados. Aplique la máquina al proyecto.</li></ol>
<h2 id="quatro-bloco">Orientar la pieza y definir el material en bruto</h2>
<p>Alinee la longitud de la pieza con X en <strong>Configuración → Orientación</strong>. Compruebe qué cara queda hacia arriba en A0 y aplique la orientación. Girar la vista solo cambia la cámara.</p>
{{screenshot:rotary-setup}}
<p>Para el mecanizado indexado, abra <strong>Bloque</strong>. Introduzca la longitud total en X y el diámetro del cilindro o, si el bloque es rectangular, la anchura en Y y la altura en Z. <strong>Centro Y</strong> y <strong>Centro Z</strong> sitúan el eje de giro respecto al centro de la caja envolvente del modelo orientado. Deje ambos a cero para una pieza centrada. Compruebe el radio de la sujeción, la holgura radial y el avance de A en grados por minuto. Aplique el bloque antes de añadir operaciones.</p>
<p>Para la rotación continua use un cilindro. Compruebe las dimensiones en <strong>Pasadas</strong> para Trace o en <strong>Geometría → Montaje y material</strong> para las superficies. Centro X y Fase angular sitúan el diseño. Eje ΔY y Eje ΔZ ubican el eje de giro en un modelo 3D. Estos ajustes mantienen el cero de pieza de la máquina.</p>
<aside class="warning">El mecanizado de cuatro ejes es experimental. Mida el montaje real. Al girar, un bloque cuadrado de 36 × 36 mm barre un radio de unos 25,46 mm, aunque en A0 la cara superior solo quede a 18 mm del eje. Tenga en cuenta las mordazas salientes, la holgura y el recorrido disponible en Z.</aside>
<p>A continuación, <a href="#zeramento-a">ajuste G54 y establezca A0</a> antes de comprobar el programa.</p>`
},
{
 id:'zeramento-a',title:'Ajustar G54 y A0',
 summary:'En ambos modos de cuatro ejes el origen está en el punto medio del bloque sobre el eje de giro. Ajuste el cero de pieza en el control. Oficina CAM calcula las coordenadas, pero no pone a cero la máquina.',
 html:`
<h2 id="zero-referencia">Localizar el origen sin cortar</h2>
<p>Use la longitud total del bloque, incluidas las reservas de ambos extremos. El mango de ejemplo mide 80 mm y el bloque 124 mm. Los extremos del bloque están en X−62 y X+62. Los del modelo están en X−40 y X+40. Y0 y Z0 pasan por el eje físico de giro.</p>
{{rotary-zero}}
<h2 id="zero-procedimento">Ejemplo con un cilindro de Ø36 × 124 mm</h2>
<ol>
<li><strong>Preparación.</strong> Siga el procedimiento de referencia de la máquina indicado por el fabricante. Seleccione el sistema de trabajo G54 previsto y compruebe que las unidades sean milímetros. Sujete el bloque, detenga el husillo y mantenga la fresa alejada. Verifique el diámetro real y el descentramiento en una superficie cilíndrica concéntrica y regular. Si el material es irregular, use una barra de referencia calibrada.</li>
<li><strong>X0 · a mitad de camino entre las caras de los extremos.</strong> Localice ambas caras con un palpador adecuado o a partir de una referencia conocida del montaje. Compense el radio del palpador. El punto medio es X0. En el extremo derecho, la coordenada de trabajo es +62 mm, aunque parte del extremo opuesto quede dentro del plato.</li>
<li><strong>Y0 · sobre el eje.</strong> Localice los dos lados opuestos de un cilindro concéntrico a la misma altura. Tome el punto medio de las lecturas corregidas. Repita la medición en otra posición de X para detectar desalineaciones. Si el eje se desvía, corrija el montaje.</li>
<li><strong>Z0 · a la altura del eje.</strong> En Y0, la parte superior del cilindro está un radio por encima del eje. Tomando la punta real de la herramienta como referencia, el contacto con la parte superior debe indicar <strong>Z+18 mm</strong> en G54. Sobre una galga de 2 mm apoyada en esa superficie debe indicar <strong>Z+20 mm</strong>. Compense el espesor de la galga o el palpador una sola vez. Son las lecturas que debe obtener. Los valores que se introducen en la tabla de orígenes dependen del control.</li>
<li><strong>A0 · referencia angular.</strong> Alinee una marca o una cara de referencia con la parte superior que muestra el CAM en A0. Defina esa posición como A0 de trabajo según el manual del control. Antes de cualquier giro, retire la herramienta fuera de todo el volumen barrido. En el sentido normal, +90° sitúa el lado +Y arriba. Compare el sentido real con la vista previa. Si difieren, revise <strong>Invertir el sentido físico del eje A</strong> y recalcule.</li>
</ol>
<aside class="warning">Nunca mueva la herramienta a Z0 para comprobar el centro. Está dentro del material. Fijar Z0 en la parte superior de este cilindro desplazaría el programa 18 mm. En bloques rectangulares o excéntricos, mida el eje real desde una referencia conocida en lugar de tomar la mitad de la altura.</aside>
<h2 id="zero-conferir">Comprobar las lecturas y los primeros movimientos</h2>
<p>En este cilindro, un Trace cilíndrico de 0,5 mm de profundidad debe cortar en <strong>Z+17,5 mm</strong> con Y0. Esta comprobación sirve para una línea de profundidad constante. Una trayectoria de acabado compensada varía con la superficie y la fresa. Las alturas de contacto anteriores no son alturas de retirada segura.</p>
<p>Retire la galga y el palpador. Compruebe la primera retirada, el posicionamiento X/Y, el sentido de A y los límites de recorrido en la vista previa del código NC. Verifique las holguras siguiendo el procedimiento de prueba en vacío del control. Mantenga los mismos G54 y A0 en todas las caras. Después de cambiar la herramienta, compruebe la nueva punta respecto al mismo eje y siga el <a href="#gcode">procedimiento de cambio del postprocesador</a>.</p>`
},
{
 id:'indexado',title:'Mecanizado indexado · 3+1',
 summary:'Mecanice el mango de ejemplo a 0°, 90°, 180° y 270°. Cada ángulo crea una operación que puede editar por separado.',
 html:`
<h2 id="indexado-escolher">Elegir una operación con ángulo fijo</h2>
<p>Empiece en <a href="#quatro-eixos">4 ejes indexados</a> y compruebe <a href="#zeramento-a">G54 y A0</a>. Puede usar <a href="#faceamento">Planeado</a>, <a href="#desbaste-2d">Desbaste 2D</a>, <a href="#contorno-externo">Contorno 2D</a>, <a href="#adaptativo-3d">Desbaste 3D</a>, <a href="#paralelo-3d">Paralelo 3D</a>, <a href="#contorno-3d-z">Contorno 3D por niveles Z</a>, <a href="#crista-constante">Cresta constante</a> o <a href="#furacao">Taladrado</a>. Una única operación Paralelo 3D en A0 solo mecaniza el lado expuesto.</p>
<h2 id="indexado-lote">Calcular cuatro posiciones a la vez</h2>
<ol><li>Elija A0, abra <strong>Desbaste 3D</strong> y revise la fresa y las pasadas. En <strong>Geometría</strong>, use el bloque o la silueta. Elija el ángulo antes de seleccionar la geometría.</li>
<li>Active <strong>Calcular varias posiciones de A</strong>. El ángulo actual ocupa el primer lugar. Seleccione 90°, 180° y 270° en el orden de corte. Confirme cada ángulo escrito con <strong>+ Añadir</strong>.</li>
<li>En <strong>Alturas</strong>, compruebe la altura de seguridad y las reservas medidas hacia dentro desde ambos extremos del bloque. En el ejemplo de 124 mm queda una reserva mínima de 22 mm por extremo alrededor del modelo de 80 mm. El borde de la fresa debe permanecer dentro de esos límites. Aumente las reservas si la sujeción requiere más apoyo.</li>
<li>Calcule, inspeccione los resultados y pulse <strong>+ Añadir 4 operaciones</strong>. Para el acabado, repita el proceso con Paralelo 3D y la fresa adecuada. Compruebe las ocho operaciones en el árbol antes de simular.</li></ol>
{{screenshot:rotary-index}}
<p>Para una operación existente, marque solo esa entrada y use <strong>Repetir en A</strong>. Cuatro posiciones con incrementos de 90° incluyen la original. Recalcule las copias. El programa admite hasta 20 operaciones. Para calcular varias posiciones a la vez, use el bloque, siluetas sin puentes o taladros manuales. Seleccione las caras, cavidades y otras zonas locales por separado en cada ángulo.</p>
<h2 id="indexado-limites">Inspeccionar el apoyo y el indexado</h2>
<p>En el rotativo simultáneo, si falta superficie para una vuelta completa, el cálculo local puede usar franjas longitudinales con giro solo a Z segura. Utilice una operación aislada con ventana angular completa y revise el material inaccesible. No se admiten restos. Antes de acabar, confirme que el desbaste conservó los apoyos. La verificación parte del cilindro nominal y exige filo útil hasta el punto más profundo.</p>
<p>Por defecto el corte se detiene en G54 Z0. Solo las operaciones 3+1 nuevas admiten un límite inferior personalizado negativo. Defina el plato, las garras, el mango y el portaherramientas reales y compruebe la longitud de corte. La continuidad del material simulado no demuestra su resistencia. La penetración en la placa de sacrificio no está disponible. Programe la cara opuesta para llegar al otro lado. En 3+1 no se puede usar la altura de la operación anterior ni el mecanizado de material restante. La simulación acumula la eliminación de material en las posiciones marcadas, aunque las trayectorias se calculen para vistas fijas.</p>
<p>Ejecute <strong>Simular seleccionadas</strong>. Use el grupo de corte para revisar la retirada, el giro y la siguiente entrada. Las operaciones consecutivas con el mismo ángulo comparten la posición. Compruebe los ángulos absolutos en el orden del árbol y la Z de seguridad común. Inspeccione el material restante junto a las mordazas, el contrapunto y el centro. Resuelva todas las alertas de colisión antes de exportar.</p>
<h2 id="indexado-ddcs">DDCS 4.1 y Expert · preparación del giro indexado</h2>
<p>En <strong>Máquina → Cuarto eje rotativo · A / B → DDCS 4.1 / Expert · 3+1</strong>, elija la letra A o B del controlador. La letra solo cambia la dirección del eje en el archivo. Seleccione el montaje físico por separado. Estos dos posprocesadores giran entre cortes y mantienen el eje inmóvil durante el corte XYZ. Los cortes XYZ entre giros indexados admiten <a href="#gcode-ddcs-r">Arcos XY con R</a>. Estos perfiles no permiten corte simultáneo con G93.</p>
<p>Antes de confirmar la configuración para la vista previa o la exportación, compruebe la máquina real y la versión del firmware.</p>
<ul><li>Compruebe que el eje sea independiente, esté configurado en grados y no esté asignado a un motor esclavo ni al husillo. Verifique el cero físico de trabajo a 0° y el sentido de giro respecto a la vista previa. Use ángulos absolutos acumulados sin reinicio cíclico.</li>
<li>Confirme que un giro aislado con G1 respete el avance F del programa en °/min. Compruebe los límites de velocidad, el G0 interpolado y la ausencia de retorno automático con M30.</li></ul>
<table><thead><tr><th>DDCS</th><th>Comprobaciones en el controlador</th></tr></thead><tbody>
<tr><td>4.1</td><td>Revise la asignación #033–035, el modo cíclico #036 desactivado y la letra #039. Compruebe el canal del servohusillo en #188–189. Verifique #101 en código G, la protección #117 y la interpolación en #120.</td></tr>
<tr><td>Expert</td><td>Compruebe la letra #443 y el tipo rotativo #449 del cuarto eje, la calibración #9 y la asignación #488–492, si está disponible. Revise el husillo en #79–80, #60 en G Code, Ignore F desactivado, #72 en interpolación, el límite #222 y #230 en No Action.</td></tr>
</tbody></table>
<aside class="warning">La espera adicional tras M5 y antes del giro comienza en 0 ms. La estabilización después del giro comienza en 1 ms. Ajuste cada espera hasta 60 000 ms según el montaje. Los temporizadores no detectan la parada del husillo ni el bloqueo del eje. Verifique la parada, la sujeción y la holgura real antes de mecanizar.</aside>`
},
{
 id:'rotativo',title:'Operaciones de rotación continua',
 summary:'Elija la operación según el tipo de archivo. El control debe admitir movimiento coordinado con A o B en grados y avance en tiempo inverso G93.',
 html:`
<h2 id="rotativo-trace">Trace cilíndrico · dibujos y textos</h2>
<p>En <strong>4 ejes rotativos</strong>, abra un DXF o SVG, o use letras de un solo trazo en <strong>Trace cilíndrico</strong>. Convierta las demás fuentes en trazados antes de importar. Revise el cilindro en Pasadas y elija los trazos en Geometría. X recorre el eje longitudinal. La dimensión Y del dibujo se enrolla a su escala original. Si el dibujo ocupa un cuarto de la circunferencia, cubre 90°.</p>
<p>Use Centro X y Centro A para colocar el dibujo. La altura seleccionada debe caber en una vuelta (π × diámetro). Revise la profundidad, el ancho real del surco y las reservas de los extremos. Compruebe el dibujo sobre el cilindro en la vista previa, incluidos los desplazamientos entre trazos independientes. Use un proyecto aparte para esta operación.</p>
<h2 id="rotativo-relevo">Relieve cilíndrico · PNG o JPG</h2>
<p>Abra un mapa de alturas en <strong>Relieve 3D</strong>. Revise el recorte y la escala, cree el relieve y elija <strong>Relieve cilíndrico</strong>. Mantenga el mapa plano, sin inclinación. El ancho se extiende en X y la altura cubre una vuelta completa. El punto más alto queda en el radio exterior. La altura radial determina cuánto se hunde el punto más bajo. La base plana se ignora.</p>
<p>Ajuste la fase angular para situar el centro de la imagen. Los bordes superior e inferior se juntan en el lado opuesto. Inspeccione la unión si la aplicación ajusta bordes desiguales. Una imagen repetible con bordes coincidentes produce una unión más limpia.</p>
<h2 id="rotativo-desbaste">Desbaste rotativo 3D y material restante</h2>
<ol><li>Importe un modelo 3D, alinee su longitud con X y compruebe el cilindro y el eje. En <strong>Desbaste rotativo 3D</strong>, seleccione una fresa plana o esférica. Defina el paso radial, el paso máximo y el sobrematerial. Calcule y añada la operación.</li>
<li>Para usar una fresa menor, añada otro desbaste y seleccione <strong>Usar material restante acumulado</strong>. Solo se omiten los tramos que se han verificado en vacío. Mantenga seleccionados todos los desbastes anteriores en su orden original. Si modifica un corte anterior, recalcule las operaciones dependientes.</li>
<li>Abra <strong>Acabado rotativo continuo</strong>. Compruebe el material máximo antes del acabado. Si la estimación es excesiva, vuelva a desbastar o use <strong>Retirar el exceso antes del acabado</strong> para dar pasadas previas con la misma fresa de acabado. Compruebe su capacidad de entrada. El acabado conserva todas sus pasadas.</li></ol>
<h2 id="rotativo-acabamento">Acabar el mango o el relieve</h2>
<p>Use una fresa esférica o cónica de punta esférica, como la T3. Verifique el diámetro de la punta, el ángulo cónico por lado, la longitud útil de corte y la holgura del portaherramientas. Si no hay historial de desbaste, confirme <strong>Pieza preparada para acabado</strong> solo después de comprobar el sobrematerial real. La única capa de acabado presupone un bloque preparado, aunque la simulación empiece con un cilindro completo.</p>
<table><thead><tr><th>Estrategia</th><th>Movimiento de la herramienta</th></tr></thead><tbody>
<tr><td>Longitudinal</td><td>Recorre X y luego avanza en A para la pasada siguiente.</td></tr>
<tr><td>Circular</td><td>Sigue la circunferencia o el arco seleccionado y luego avanza en X.</td></tr>
<tr><td>Espiral continua</td><td>Avanza en X mientras gira A. Requiere franjas de 360° y vueltas acumuladas sin reiniciar el ángulo en cada vuelta.</td></tr></tbody></table>
<p>Revise el paso máximo, la cresta objetivo y la tolerancia. La cresta determina una separación nominal en la punta esférica. La inclinación y el acceso afectan al acabado. Si falta superficie radial, compruebe la malla y el eje. Revise los extremos omitidos. Puede quedar material en las zonas con contrasalida.</p>
{{screenshot:rotary-cut}}
<h2 id="rotativo-regioes">Limitar la zona de corte</h2>
<p>En <strong>Geometría → Regiones rotativas</strong>, elija una franja de 360° o un sector angular. Introduzca los límites de X, el ángulo A inicial y la amplitud angular o marque dos puntos en la pieza. Primero se selecciona el arco menor. Use <strong>Otro arco</strong> para cambiar de lado. Compruebe el mapa desplegado. Mantenga las regiones separadas y más anchas que la fresa. La herramienta permanece dentro de los límites en todo su ancho, por lo que puede quedar material en los bordes. Para un sector, elija pasadas circulares o longitudinales.</p>
<h2 id="rotativo-saida">Simular y postprocesar</h2>
<p>Revise <a href="#zeramento-a">G54 y A0</a>, la holgura, las reservas de los extremos y el recorrido con el portaherramientas visible. Verifique el recorrido de varias vueltas y el espacio para los cables. Compruebe las retiradas, la unión, el material restante y las pausas. Elija un <a href="#gcode">postprocesador compatible con G93</a>. En los bloques de corte con tiempo inverso, F representa el inverso de la duración del movimiento en minutos. Interpretarlo como mm/min cambia el movimiento.</p>`
}
];
