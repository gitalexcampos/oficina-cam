// UI and orchestration for single-part, indexed A work only.
const labels={
 singlePosition:["Uma única posição de corte. Para usinar outro lado, adicione uma operação em outro ângulo.","Only one cutting position. To machine another side, add an operation at a different angle.","Una sola posición de corte. Para mecanizar otro lado, añada una operación en otro ángulo.","Nur eine Schnittposition. Für eine weitere Seite eine Operation mit anderem Winkel hinzufügen.","Una sola posizione di taglio. Per lavorare un altro lato, aggiungi una lavorazione con un angolo diverso.","Une seule position de coupe. Pour usiner un autre côté, ajoutez une opération à un angle différent.","Одна позиция резания. Для обработки другой стороны добавьте операцию под другим углом."],
 noTurn:["Só A0° selecionado. A peça não vai girar. Para usinar o verso, crie outra operação em A180°.","Only A0° selected. The part will not rotate. To cut the opposite side, create another operation at A180°.","Solo A0° seleccionado. La pieza no girará. Para la cara opuesta, cree otra operación a A180°.","Nur A0° ausgewählt. Das Werkstück dreht sich nicht. Für die Rückseite eine weitere Operation bei A180° anlegen.","È selezionato solo A0°. Il pezzo non ruota. Per il lato opposto crea una lavorazione ad A180°.","Seul A0° est sélectionné. La pièce ne tournera pas. Créez une autre opération à A180° pour usiner le dos.","Выбрано только A0°. Деталь не будет вращаться. Для обработки обратной стороны добавьте операцию при A180°."],
 fixedHint:["O eixo A fica parado no corte. Para girar enquanto corta, escolha Rotativo simultâneo em outro projeto.","A is fixed while cutting. For rotation during cutting, choose Simultaneous rotary in a separate project.","A queda fijo al cortar. Para girar durante el corte, elija Rotativo simultáneo en otro proyecto.","A steht beim Fräsen still. Für Drehung beim Fräsen in einem anderen Projekt „Simultane Drehachse“ wählen.","A resta fermo durante il taglio. Per ruotare durante il taglio scegli Rotativo simultaneo in un altro progetto.","A reste fixe pendant la coupe. Pour tourner pendant la coupe, choisissez Rotation simultanée dans un autre projet.","При резании ось A неподвижна. Для вращения при резании выберите «Непрерывное вращение» в другом проекте."],
 editAngle:["Para mudar o ângulo desta operação, abra Geometria.","Open Geometry to change this operation’s angle.","Abra Geometría para cambiar el ángulo de esta operación.","Den Winkel dieser Operation unter Geometrie ändern.","Apri Geometria per cambiare l’angolo della lavorazione.","Ouvrez Géométrie pour modifier l’angle de cette opération.","Измените угол этой операции на вкладке «Геометрия»."],
 traceHint:["Grave linhas DXF, SVG ou texto ao redor da peça.","Engrave DXF or SVG lines or text around the part.","Grabe líneas DXF, SVG o texto alrededor de la pieza.","DXF-, SVG-Linien oder Text rund um das Werkstück gravieren.","Incidi linee DXF, SVG o testo attorno al pezzo.","Gravez des lignes DXF, SVG ou du texte autour de la pièce.","Выгравируйте линии DXF, SVG или текст вокруг детали."],
 sourceHint:["Alinhe o comprimento da peça com X. Cada operação define seu tarugo em Geometria.","Align the part length with X. Set the round stock in the operation’s Geometry tab.","Alinee la longitud con X. Defina el cilindro en Geometría de la operación.","Länge entlang X ausrichten. Rundmaterial unter Geometrie der Operation einstellen.","Allinea la lunghezza con X. Imposta il grezzo cilindrico in Geometria.","Alignez la longueur sur X. Définissez le brut cylindrique dans Géométrie.","Расположите деталь вдоль X. Задайте заготовку на вкладке «Геометрия» операции."],
 switchHint:["Para usar a rotação simultânea, saia do 3+1. O modelo será mantido e a configuração do bloco indexado será removida.","Leave 3+1 to use simultaneous rotation. This keeps the model and removes the indexed stock setup.","Salga de 3+1 para usar el giro simultáneo. Se conserva el modelo y se elimina la configuración indexada.","Für simultane Drehung 3+1 verlassen. Das Modell bleibt, die indexierte Einrichtung entfällt.","Esci da 3+1 per la rotazione simultanea. Il modello resta, la configurazione indicizzata viene rimossa.","Quittez le 3+1 pour la rotation simultanée. Le modèle reste, le réglage indexé est supprimé.","Для непрерывного вращения выйдите из 3+1. Модель сохранится, настройки индексации будут сброшены."],
 leaveIndexed:["Sair do 3+1 e continuar","Leave 3+1 and continue","Salir de 3+1 y continuar","3+1 verlassen und fortfahren","Esci da 3+1 e continua","Quitter le 3+1 et continuer","Выйти из 3+1 и продолжить"],
 separate:["Este projeto já tem operações incompatíveis. Use outro projeto para mudar de modo.","This project already has incompatible operations. Use another project to switch modes.","Este proyecto ya tiene operaciones incompatibles. Use otro proyecto para cambiar de modo.","Das Projekt enthält inkompatible Operationen. Zum Moduswechsel ein anderes Projekt verwenden.","Il progetto contiene lavorazioni incompatibili. Usa un altro progetto per cambiare modalità.","Ce projet contient des opérations incompatibles. Changez de projet pour changer de mode.","В проекте уже есть несовместимые операции. Для смены режима используйте другой проект."],
 next:["Escolha o ângulo e depois uma operação 2D ou 3D na barra superior. Outros ângulos em Geometria.","Pick an angle, then a 2D or 3D operation above. Set custom angles in Geometry.","Elija el ángulo y una operación 2D o 3D en la barra superior. Otros ángulos en Geometría.","Winkel und dann oben eine 2D- oder 3D-Operation wählen. Weitere Winkel unter Geometrie.","Scegli un angolo, poi una lavorazione 2D o 3D in alto. Altri angoli in Geometria.","Choisissez un angle, puis une opération 2D ou 3D en haut. Autres angles dans Géométrie.","Задайте угол и выберите вверху операцию 2D или 3D. Другие углы задаются на вкладке «Геометрия»."],
 chooseOperation:["Escolha a operação","Choose an operation","Elija la operación","Operation auswählen","Scegli la lavorazione","Choisissez l’opération","Выберите операцию"],
 roughHint:["Comece pelo tarugo bruto e remova material em camadas.","Start from round stock and remove material in layers.","Empiece con el cilindro en bruto y retire material por capas.","Material vom runden Rohteil schichtweise abtragen.","Asporta materiale dal grezzo cilindrico a strati.","Retirez la matière du brut cylindrique par couches.","Снимайте материал с круглой заготовки послойно."],
 modelHint:["Finalize o modelo 3D após o desbaste, com fresa esférica.","Finish the roughed 3D model with a ball end mill.","Acabe el modelo 3D desbastado con fresa esférica.","Das vorgeschruppte 3D-Modell mit Kugelfräser schlichten.","Rifinisci il modello 3D sgrossato con una fresa sferica.","Finissez le modèle 3D ébauché avec une fraise boule.","Чистовая обработка 3D-модели сферической фрезой после черновой."],
 reliefHint:["Aplique um mapa de altura PNG ou JPG ao cilindro.","Wrap a PNG or JPG height map around the cylinder.","Aplique un mapa de altura PNG o JPG al cilindro.","PNG- oder JPG-Höhenkarte um den Zylinder legen.","Avvolgi una mappa di altezza PNG o JPG sul cilindro.","Enroulez une carte de hauteur PNG ou JPG sur le cylindre.","Нанесите карту высот PNG или JPG на цилиндр."],
 guideTitle:["Usinagem em 4 eixos","4-axis machining","Mecanizado de 4 ejes","4-Achs-Bearbeitung","Lavorazione a 4 assi","Usinage 4 axes","4-осевая обработка"],
 indexed:["Indexado · 3+1","Indexed · 3+1","Indexado · 3+1","Indexiert · 3+1","Indicizzato · 3+1","Indexé · 3+1","Индексация · 3+1"],
 continuous:["Rotativo simultâneo","Simultaneous rotary","Rotativo simultáneo","Simultane Drehachse","Rotativo simultaneo","Rotation simultanée","Непрерывное вращение"],
 indexHint:["Gire até um ângulo e usine com a peça parada. Para faces, rasgos e furos.","Turn to an angle and cut with the part stationary. For faces, slots and holes.","Gire a un ángulo y mecanice con la pieza fija. Para caras, ranuras y agujeros.","Winkel einstellen und bei stehender Drehachse fräsen. Für Flächen, Nuten und Bohrungen.","Ruota a un angolo e lavora con il pezzo fermo. Per facce, cave e fori.","Orientez la pièce puis usinez à angle fixe. Pour faces, rainures et trous.","Поверните деталь на нужный угол и обрабатывайте без вращения. Для граней, пазов и отверстий."],
 continuousHint:["A peça gira durante o corte. Para cabos, relevos e gravações em cilindros.","The part rotates during the cut. For handles, reliefs and cylindrical engraving.","La pieza gira durante el corte. Para mangos, relieves y grabados cilíndricos.","Das Werkstück dreht sich beim Fräsen. Für Griffe, Reliefs und Zylindergravuren.","Il pezzo ruota durante il taglio. Per manici, rilievi e incisioni cilindriche.","La pièce tourne pendant la coupe. Pour manches, reliefs et gravures cylindriques.","Деталь вращается во время резания. Для рукояток, рельефов и гравировки на цилиндре."],
 reviewMachine:['Máquina alterada. Recalcule as operações.','Machine changed. Recalculate operations.','Máquina modificada. Recalcule las operaciones.','Maschine geändert. Bearbeitungen neu berechnen.','Macchina modificata. Ricalcolare le operazioni.','Machine modifiée. Recalculez les opérations.',"Станок изменён. Пересчитайте операции."],
 title:['4 eixos · A indexado','4 axes · Indexed A',"4 ejes · A indexado", "4 Achsen · A indexiert", "4 assi · A indicizzato", "4 axes · A indexé","4 оси · индексация A"],
 beta:['Experimental','Experimental',"Experimental", "Experimentell", "Sperimentale", "Expérimental", "Экспериментально"],
 shape:['Formato','Shape','Forma','Form','Forma','Forme',"Форма"],
 geometry:['Bloco e eixo','Stock and axis',"Bloque y eje", "Rohteil und Achse", "Grezzo e asse", "Brut et axe","Заготовка и ось"],
 box:['Retangular','Rectangular',"Rectangular", "Rechteckig", "Rettangolare", "Rectangulaire","Прямоугольная"],
 cylinder:['Cilíndrico','Cylindrical',"Cilíndrico", "Zylindrisch", "Cilindrico", "Cylindrique","Цилиндрическая"],
 length:['Comprimento X','X length',"Longitud X", "Länge X", "Lunghezza X", "Longueur X","Длина по X"],
 width:['Largura Y','Y width',"Anchura Y", "Breite Y", "Larghezza Y", "Largeur Y","Ширина по Y"],
 height:['Altura Z','Z height',"Altura Z", "Höhe Z", "Altezza Z", "Hauteur Z","Высота по Z"],
 diameter:['Diâmetro','Diameter',"Diámetro", "Durchmesser", "Diametro", "Diamètre","Диаметр"],
 offsetY:['Centro Y','Y centre',"Centro Y", "Mitte Y", "Centro Y", "Centre Y","Центр по Y"],
 offsetZ:['Centro Z','Z centre',"Centro Z", "Mitte Z", "Centro Z", "Centre Z","Центр по Z"],
 centre:['G54 no centro do bloco. Informe o deslocamento do eixo A em Y e Z a partir do centro do modelo orientado.','G54 at stock centre. Enter A-axis offsets in Y and Z from the oriented model centre.',"G54 en el centro del bloque. Indique los desplazamientos del eje A en Y y Z respecto al centro del modelo orientado.", "G54 liegt in der Rohteilmitte. Geben Sie den Versatz der A-Achse in Y und Z zur Mitte des ausgerichteten Modells ein.", "G54 al centro del grezzo. Inserire gli scostamenti dell’asse A in Y e Z rispetto al centro del modello orientato.", "G54 au centre du brut. Indiquez les décalages de l’axe A en Y et Z par rapport au centre du modèle orienté.","G54 в центре заготовки. Введите смещения оси A по Y и Z от центра ориентированной модели."],
 protection:['Giro e segurança','Indexing and clearance',"Indexado y seguridad", "Indexierung und Sicherheit", "Indicizzazione e sicurezza", "Indexage et sécurité","Индексация и зазор"],
 fixtureRadius:['Raio da fixação','Fixture radius',"Radio de la sujeción", "Spannmittelradius", "Raggio di staffaggio", "Rayon du dispositif de serrage","Радиус крепления"],
 clearance:['Folga radial','Radial clearance',"Holgura radial", "Radialer Abstand", "Distanza radiale di sicurezza", "Dégagement radial","Радиальный зазор"],
 speed:['Avanço A · °/min','A feed · °/min',"Avance A · °/min", "Vorschub A · °/min", "Avanzamento A · °/min", "Avance A · °/min","Подача A · °/мин"],
 reverse:['Inverter sentido físico de A','Reverse physical A direction',"Invertir el sentido físico del eje A", "Drehrichtung der A-Achse umkehren", "Inverti il senso di rotazione dell’asse A", "Inverser le sens de rotation de l’axe A","Инвертировать физическое направление A"],
 warning:['Confira o curso Z, a placa e o contraponto. O raio informado protege o giro. As colisões com a fixação durante o corte não são verificadas.','Check Z travel, chuck and tailstock. The specified radius protects indexing. Fixture collisions during cutting are not checked.',"Compruebe el recorrido Z, el plato y el contrapunto. El radio indicado protege el giro. No se comprueban las colisiones con la sujeción durante el corte.", "Prüfen Sie den Z-Verfahrweg, das Spannfutter und den Reitstock. Der angegebene Radius sichert die Drehung ab. Kollisionen mit Spannmitteln während des Fräsens werden nicht geprüft.", "Verificare la corsa Z, il mandrino portapezzo e la contropunta. Il raggio specificato protegge la rotazione. Il software non controlla le collisioni con lo staffaggio durante il taglio.", "Vérifiez la course en Z, le mandrin et la contre-pointe. Le rayon indiqué protège la rotation. Les collisions avec les dispositifs de serrage ne sont pas vérifiées pendant la coupe.","Проверьте ход Z, зажимной патрон и заднюю бабку. Заданный радиус учитывается для безопасности индексации. Столкновения с креплениями при резании не проверяются."],
 activate:['Aplicar 3+1','Apply 3+1',"Aplicar 3+1", "3+1 anwenden", "Applica 3+1", "Appliquer le mode 3+1","Применить 3+1"],
 close:['Cancelar','Cancel',"Cancelar", "Abbrechen", "Annulla", "Annuler","Отмена"],
 exit:['Voltar a 3 eixos','Return to 3 axes',"Volver a 3 ejes", "Zurück zu 3 Achsen", "Torna a 3 assi", "Revenir à 3 axes","Вернуться к 3 осям"],
 angle:['Posição A · graus','A position · degrees',"Posición A · grados", "Position A · Grad", "Posizione A · gradi", "Position A · degrés","Положение A · градусы"],
 at:['Aplicar ângulo','Apply angle',"Aplicar ángulo", "Winkel anwenden", "Applica angolo", "Appliquer l’angle","Применить угол"],
 applied:['Posição de corte','Cutting position',"Posición de corte", "Bearbeitungsposition", "Posizione di taglio", "Position de coupe","Положение обработки"],
 limit:['Z mínimo para giro','Minimum indexing Z',"Z mínima para girar", "Mindest-Z zum Drehen", "Z minima per la rotazione", "Z minimal pour la rotation","Минимальная Z для индексации"],
 single:['Use apenas um modelo 3D, sem montagem, cópias, imagens ou desenhos vetoriais.','Use a single 3D model without a layout, copies, images or vector drawings.',"Use un único modelo 3D sin montaje, copias, imágenes ni dibujos vectoriales.", "Verwenden Sie ein einzelnes 3D-Modell ohne Anordnung, Kopien, Bilder oder Vektorzeichnungen.", "Usare un solo modello 3D senza disposizione multipla, copie, immagini o disegni vettoriali.", "Utilisez un seul modèle 3D, sans assemblage, copies, images ni dessins vectoriels.","Используйте одну 3D-модель без компоновки, копий, изображений или векторных чертежей."],
 unsupported:['Use uma operação XYZ sem material restante nem altura de operação anterior.','Use an XYZ operation without rest machining or previous operation height.',"Use una operación XYZ sin mecanizado de restos ni altura de la operación anterior.", "Wählen Sie eine XYZ-Bearbeitung ohne Restbearbeitung und ohne Höhenbezug zur vorherigen Operation.", "Usare un’operazione XYZ senza ripresa del residuo né riferimento alla quota dell’operazione precedente.", "Utilisez une opération XYZ sans reprise de matière résiduelle ni référence à la hauteur de l’opération précédente.","Используйте операцию XYZ без обработки остатков и без привязки высоты к предыдущей операции."],
 invalid:['Verifique dimensões, folga e avanço de A.','Check stock dimensions, clearance and A feed.',"Revise las dimensiones del bloque, la holgura y el avance de A.", "Prüfen Sie die Rohteilmaße, den Sicherheitsabstand und den Vorschub der A-Achse.", "Verificare le dimensioni del grezzo, la distanza di sicurezza e l’avanzamento di A.", "Vérifiez les dimensions du brut, le dégagement et l’avance de l’axe A.","Проверьте размеры заготовки, зазор и подачу по A."],
 outside:['O modelo ultrapassa o bloco. Verifique o tamanho e o centro do eixo.','Model exceeds stock. Check dimensions and axis centre.',"El modelo sobresale del bloque. Revise las dimensiones y el centro del eje.", "Das Modell ragt aus dem Rohteil heraus. Prüfen Sie die Maße und die Lage der Drehachse.", "Il modello sporge dal grezzo. Verificare le dimensioni e il centro di rotazione.", "Le modèle dépasse du brut. Vérifiez les dimensions et le centre de rotation.","Модель выходит за границы заготовки. Проверьте размеры и центр оси."],
 badAngle:['Use um ângulo entre −360° e 360°, com até três casas decimais.','Use an angle from −360° to 360° with up to three decimal places.',"Indique un ángulo entre −360° y 360° con un máximo de tres decimales.", "Geben Sie einen Winkel zwischen −360° und 360° mit höchstens drei Nachkommastellen ein.", "Inserire un angolo tra −360° e 360° con un massimo di tre decimali.", "Saisissez un angle entre −360° et 360° avec trois décimales au maximum.","Введите угол от −360° до 360° с точностью до трёх знаков после запятой."],
 locked:['Configure o eixo antes de adicionar operações. Para alterar o bloco, use um projeto sem operações.','Set up the axis before adding operations. To change the stock, use a project without operations.',"Configure el eje antes de añadir operaciones. Para cambiar el bloque, use un proyecto sin operaciones.", "Richten Sie die Achse ein, bevor Sie Operationen hinzufügen. Das Rohteil lässt sich nur in einem Projekt ohne Operationen ändern.", "Configurare l’asse prima di aggiungere operazioni. Per modificare il grezzo, usare un progetto senza operazioni.", "Configurez l’axe avant d’ajouter des opérations. Pour modifier le brut, utilisez un projet sans opérations.","Настройте ось до добавления операций. Для изменения заготовки используйте проект без операций."],
 busy:['Termine o cálculo, a orientação ou a edição antes de continuar.','Finish the calculation, orientation or edit first.',"Finalice el cálculo, la orientación o la edición antes de continuar.", "Schließen Sie zuerst die Berechnung, die Ausrichtung oder die Bearbeitung der Einstellungen ab.", "Terminare il calcolo, l’orientamento o la modifica prima di continuare.", "Terminez le calcul, l’orientation ou la modification avant de continuer.","Сначала завершите расчёт, ориентацию или редактирование."],
 post:["O modo 3+1 requer um pós com indexação A e uma montagem sem fixadores planos.", "3+1 requires an A-axis indexing post and a setup without planar fixtures.", "3+1 requiere un posprocesador con indexación A y un montaje sin fijaciones planas.", "3+1 erfordert einen Postprozessor mit A-Indexierung und einen Aufbau ohne flache Spannmittel.", "3+1 richiede un postprocessor con indicizzazione A e un montaggio senza staffaggi piani.", "Le mode 3+1 requiert un post-processeur avec indexation A et un montage sans bridages plans.","Для режима 3+1 нужен постпроцессор с индексацией по оси A и установка без плоских креплений."],
 review:['O ângulo mudou. Selecione novamente a geometria desta operação.','Angle changed. Select this operation’s geometry again.',"El ángulo ha cambiado. Vuelva a seleccionar la geometría de esta operación.", "Der Winkel hat sich geändert. Wählen Sie die Geometrie dieser Operation erneut aus.", "L’angolo è cambiato. Selezionare di nuovo la geometria dell’operazione.", "L’angle a changé. Sélectionnez à nouveau la géométrie de cette opération.","Угол изменён. Повторно выберите геометрию этой операции."],
 sim:['A remoção se acumula nas posições marcadas, na ordem da árvore. Selecione uma posição para ir ao início do corte.','Cuts accumulate across checked positions in tree order. Select a position to jump to the start of its cut.','La retirada se acumula en las posiciones marcadas en orden. Seleccione una posición para ir al inicio del corte.','Der Abtrag bleibt über alle ausgewählten Positionen erhalten. Position wählen, um zum Schnittanfang zu springen.','Il materiale asportato resta rimosso nelle posizioni selezionate, in ordine. Selezionare una posizione per andare a inizio taglio.','La matière retirée reste enlevée au fil des positions cochées. Sélectionnez une position pour aller au début de la coupe.',"Съём материала накапливается по отмеченным положениям в порядке дерева. Выберите положение, чтобы перейти к началу обработки в нём."],
 indexing:['Giro do eixo A','Indexing A','Giro del eje A','A-Achse dreht','Rotazione asse A','Rotation de l’axe A',"Индексация A"],
 grid:['Resolução do volume','Volume resolution','Resolución del volumen','Volumenauflösung','Risoluzione del volume','Résolution du volume',"Разрешение объёмной модели"],
 limitGrid:['Detalhes menores que a resolução podem não aparecer.','Details smaller than the resolution may be lost.','Los detalles menores que la resolución pueden perderse.','Kleinere Details als die Auflösung können verloren gehen.','I dettagli più piccoli della risoluzione potrebbero non apparire.','Les détails plus fins que la résolution peuvent disparaître.',"Элементы меньше разрешения могут потеряться."],
 accumulated:['Simulação acumulada','Cumulative simulation','Simulación acumulada','Kumulative Simulation','Simulazione cumulativa','Simulation cumulée',"Накопительная симуляция"],
 hint:['O giro começa em A0° e usa o avanço angular programado, sem aceleração de A. A marca âmbar acompanha a peça. A simulação não verifica colisões com a fixação.','Indexing starts at A0° at the programmed angular feed, without A acceleration. The amber mark follows the part. Fixture collisions are not checked.','Giro desde A0° al avance angular programado, sin aceleración de A. La marca ámbar gira con la pieza. No se verifican colisiones con la sujeción.','Drehung ab A0° mit programmiertem Winkelvorschub ohne Beschleunigung von A. Die gelbe Markierung dreht sich mit dem Werkstück. Keine Prüfung auf Kollisionen mit Spannmitteln.','Rotazione da A0° con avanzamento angolare programmato, senza accelerazione di A. Il segno ambra segue il pezzo. Collisioni con i fissaggi non verificate.','Rotation depuis A0° à l’avance programmée sans accélération de A. Le repère orange suit la pièce. Les collisions avec les fixations ne sont pas vérifiées.',"Индексация начинается с A0° при заданной угловой подаче без учёта ускорения оси A. Янтарная метка движется вместе с деталью. Столкновения с креплениями не проверяются."],
 group:['Grupo de corte','Cutting group',"Grupo de corte", "Bearbeitungsgruppe", "Gruppo di lavorazione", "Groupe d’usinage","Группа операций"],
 time:['Giros de A, estimativa adicional','A indexing, extra estimated time',"Giros de A, tiempo adicional estimado", "Geschätzte Zusatzzeit für A-Drehungen", "Tempo aggiuntivo stimato per le rotazioni di A", "Temps supplémentaire estimé pour les rotations de A","Дополнительное расчётное время индексации A"],
 ready:['Eixo A ativo. Escolha o ângulo em Geometria antes de selecionar a região.','A axis active. Choose the angle under Geometry before selecting a region.',"Eje A activo. Elija el ángulo en Geometría antes de seleccionar la región.", "A-Achse aktiv. Stellen Sie unter Geometrie den Winkel ein, bevor Sie den Bereich auswählen.", "Asse A attivo. Impostare l’angolo in Geometria prima di selezionare la regione.", "Axe A actif. Réglez l’angle dans Géométrie avant de sélectionner la zone.","Ось A активна. Перед выбором области задайте угол на вкладке «Геометрия»."],
 restricted:['No modo 3+1, use o modelo atual. Para substituir a peça, abra outro projeto.','In 3+1 mode use the current model. Open another project to replace the part.',"En modo 3+1, use el modelo actual. Para sustituir la pieza, abra otro proyecto.", "Verwenden Sie im Modus 3+1 das aktuelle Modell. Öffnen Sie ein anderes Projekt, um das Werkstück zu ersetzen.", "In modalità 3+1 usare il modello attuale. Per sostituire il pezzo, aprire un altro progetto.", "En mode 3+1, utilisez le modèle actuel. Pour remplacer la pièce, ouvrez un autre projet.","В режиме 3+1 используйте текущую модель. Для замены детали откройте другой проект."],
 repeat:['Repetir em A','Repeat on A',"Repetir en A", "Um A wiederholen", "Ripeti su A", "Répéter sur A","Повторить по A"],
 count:['Posições','Positions',"Posiciones", "Positionen", "Posizioni", "Positions","Положения"],
 pitch:['Incremento · °','Increment · °',"Incremento · °", "Winkelschritt · °", "Incremento · °", "Incrément · °","Шаг · °"],
 only:['Marque uma operação calculada de bloco inteiro, silhueta ou furos manuais. Recalcule as cópias antes de usinar.','Select one calculated operation using the full stock, silhouette or manual holes. Recalculate copies before machining.',"Marque una sola operación calculada para todo el bloque, la silueta o los agujeros manuales. Vuelva a calcular las copias antes de mecanizar.", "Markieren Sie genau eine berechnete Operation für das gesamte Rohteil, die Silhouette oder manuell gesetzte Bohrungen. Berechnen Sie die Kopien vor der Bearbeitung neu.", "Selezionare una sola operazione già calcolata per l’intero grezzo, la sagoma o i fori manuali. Ricalcolare le copie prima della lavorazione.", "Cochez une seule opération déjà calculée pour le brut entier, la silhouette ou les trous définis manuellement. Recalculez les copies avant l’usinage.","Выберите одну рассчитанную операцию для всей заготовки, силуэта или отверстий, заданных вручную. Перед обработкой пересчитайте копии."],
 repeated:['Repetições adicionadas. Recalcule as operações.','Repeats added. Recalculate operations.',"Se han añadido las repeticiones. Vuelva a calcular las operaciones.", "Wiederholungen hinzugefügt. Berechnen Sie die Operationen neu.", "Ripetizioni aggiunte. Ricalcolare le operazioni.", "Répétitions ajoutées. Recalculez les opérations.","Повторы добавлены. Пересчитайте операции."],
 cancelEdit:['Conclua ou descarte a edição antes de mudar a vista.','Finish or discard your edit before changing the view.',"Finalice o descarte la edición antes de cambiar de vista.", "Schließen Sie die Bearbeitung ab oder verwerfen Sie Ihre Änderungen, bevor Sie die Ansicht wechseln.", "Completare o annullare le modifiche prima di cambiare vista.", "Terminez ou annulez la modification avant de changer de vue.","Перед сменой вида завершите или отмените редактирование."],
 pending:['Aplique o ângulo ou restaure o valor anterior.','Apply the angle or restore the previous value.',"Aplique el ángulo o restablezca el valor anterior.", "Übernehmen Sie den Winkel oder stellen Sie den vorherigen Wert wieder her.", "Applicare l’angolo o ripristinare il valore precedente.", "Appliquez l’angle ou rétablissez la valeur précédente.","Примените угол или восстановите прежнее значение."]
};

const lang=()=>document.documentElement.lang.slice(0,2);
const label=k=>labels[k]?.[['pt','en','es','de','it','fr','ru'].indexOf(lang())]??labels[k]?.[1];
const $=id=>document.getElementById(id);
const clean=a=>+a.toFixed(5);
export function mountRotary(kit,host){
 const tr=k=>label(k)??(kit.rotaryGuardText(k,lang())||k);
 const guardFor=(config,machine)=>kit.guardRotarySetup(config,machine,kit,tr);
 const panel=(id,html)=>{
  const node=document.createElement('div');node.className='rotary-panel';node.id=id;
  node.hidden=true;node.setAttribute('data-i18n-skip','');node.innerHTML=html;return node;
 };
 const span=k=>'<span data-i="'+k+'"></span>';
 const input=(k,id=k,unit=' · mm',attrs='')=>'<label>'+span(k)+'<input required type="number" step="any" id="rotary-'+id+'" aria-label="'+k+unit+'" '+attrs+'></label>';
 const button=(id,k)=>'<button type="button" id="rotary-'+id+'">'+span(k)+'</button>';
 const modeButton=(mode,hint,shape)=>'<button id="rotary-mode-'+mode+'" type="button" aria-controls="rotary-'+mode+'-page">'+
  '<svg viewBox="0 0 42 38" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+shape+'"/></svg>'+
  '<span><strong data-i="'+mode+'"></strong><span data-i="'+hint+'"></span></span></button>';
 const actions=['rough','model','relief','trace'];
 const operationChoice=k=>'<button id="rotary-choice-'+k+'" type="button" data-action="'+k+'"><strong></strong><span data-i="'+k+'Hint"></span></button>';
 const dlg=document.createElement('dialog');dlg.id='rotary-dialog';dlg.setAttribute('data-i18n-skip','');dlg.setAttribute('aria-labelledby','rotary-title');
 dlg.innerHTML='<form><header><h2 id="rotary-title" data-i="guideTitle"></h2>'+span('beta')+'</header>'+
  '<div class="rotary-modes">'+
    modeButton('indexed','indexHint','M4 13 12 8H35L27 13H4V28H27V13M27 28 35 23V8M1 21H13M18 21H24M30 18H40M22 3C29 4 34 12 33 18M29 15 33 19 37 14')+
    modeButton('continuous','continuousHint','M10 10H32C41 10 41 29 32 29H10C1 29 1 10 10 10C19 10 19 29 10 29M1 20H8M12 20H21M25 20H41M21 4C33 8 33 31 21 35M22 29 20 35 26 36')+
  '</div>'+
  '<section id="rotary-continuous-page" hidden><h3 data-i="chooseOperation"></h3><div class="rotary-choices">'+actions.map(operationChoice).join('')+'</div><p data-i="sourceHint"></p></section>'+
  '<section id="rotary-indexed-page">'+
  '<fieldset><legend data-i="geometry"></legend><div class="rotary-grid"><label>'+span('shape')+'<select id="rotary-shape"><option value="box" data-i="box"></option><option value="cylinder" data-i="cylinder"></option></select></label>'+
  ['length','width','height','offsetY','offsetZ'].map(k=>input(k)).join('')+'</div><p data-i="centre"></p></fieldset>'+
  '<fieldset><legend data-i="protection"></legend><div class="rotary-grid">'+input('fixtureRadius')+input('clearance')+input('speed','degreesPerMinute','')+
  '</div><label class="check"><input id="rotary-reverse" type="checkbox">'+span('reverse')+'</label><p data-i="warning"></p></fieldset></section>'+
  '<p id="rotary-error" class="rotary-error" role="alert" hidden></p><footer>'+button('exit','exit')+button('cancel','close')+'<button id="rotary-apply" data-i="activate"></button></footer></form>';
 document.body.append(dlg);
 const presetButtons=[0,90,180,270].map(deg=>'<button type="button" data-a="'+deg+'">'+deg+'°</button>').join('');
 const dock=panel('rotary-dock','<div><strong data-i="indexed"></strong><output id="rotary-dock-angle"></output></div><div class="rotary-presets">'+presetButtons+'</div><p data-i="next"></p>');
 $('operations-folder').before(dock);
 const position=panel('rotary-position','<strong></strong><div class="rotary-line">'+input('angle','angle','','min="-360" max="360"')+button('angle-apply','at')+
  '</div><div class="rotary-presets">'+presetButtons+'</div><p></p>');
 $('panel-area').prepend(position);
 const summary=panel('rotary-summary','<strong></strong><p></p><p class="rotary-next" data-i="next"></p>');
 $('rotary-open').after(summary);
 const sim=panel('rotary-sim','<label>'+span('group')+'<select id="rotary-group"></select></label><strong id="rotary-live"></strong><p data-i="sim"></p>');
 $('sim-region-field').before(sim);
 const singleNote=document.createElement('p');singleNote.id='rotary-single-note';singleNote.hidden=true;
 const fixedNote=document.createElement('p');fixedNote.dataset.i='fixedHint';fixedNote.hidden=true;
 sim.append(singleNote,fixedNote);
 const repeats=panel('rotary-repeats','<strong></strong><details><summary data-i="repeat"></summary><div class="rotary-line">'+input('count','count','','value="4" min="2" max="20"')+input('pitch','pitch','','value="90"')+button('repeat','repeat')+'</div><p data-i="only"></p></details>');
 $('program-list').before(repeats);
 const alarm=document.createElement('p');
 alarm.id='rotary-alarm';alarm.hidden=true;alarm.setAttribute('role','alert');
 alarm.setAttribute('data-i18n-skip','');repeats.before(alarm);
 const axes=document.createElement('small');axes.textContent='3+1';axes.id='rotary-axes';axes.hidden=true;
 document.querySelector('.workspace-label').append(axes);
 const notes=['orientation','origin','fixtures'].map(id=>{
  const n=panel('rotary-note-'+id,'<strong></strong><p data-i="'+(id==='fixtures'?'warning':'centre')+'"></p>');$('panel-'+id)?.prepend(n);return n;
 });
 const get=id=>$('rotary-'+id);
 const controls=['length','width','height','offsetY','offsetZ','fixtureRadius','clearance','degreesPerMinute'];
 let session=null,renderer,hit,lastCheck,hardwareCache;
 function resetCheck(){
  lastCheck=hit=hardwareCache=null;
  alarm.hidden=true;alarm.textContent='';
 }
 function guarded(check){
  try{return check();}catch(e){
   if(e.rotaryHit){
    hit=e.rotaryHit;hardwareCache=null;
    alarm.textContent='⚠ '+e.message;alarm.hidden=false;
   }
   throw e;
  }
 }
 function hardware(){
  if(!session?.guard.hardware)return null;
  return hardwareCache??=kit.createRotaryHardware(session.config,session.guard.axis,hit?.jaw?hit:hit?.part,kit.rotaryFixtureSolids);
 }
 function verifyResult(result){
  if(!session.guard.hardware)return;
  guarded(()=>session.guard.verify({groups:[{angle:result.p.rotaryAngle,program:result}],
   safeZ:result.p.safe-result.origin.position[2]},host.engine));
 }
 const refError=k=>{throw Error(tr(k));};
 function language(){
  for(const node of [dlg,dock,position,summary,sim,repeats,...notes])for(const el of node.querySelectorAll('[data-i]')){
   el.textContent=tr(el.dataset.i)+(el.closest('label')?.querySelector('input[aria-label$="mm"]')?' · mm':'');
   const control=el.parentElement.matches('label')&&el.parentElement.querySelector('input');
   if(control)control.setAttribute('aria-label',el.textContent);
  }
  if(dlg.open)showMode(continuous);
  if(hit)alarm.textContent='⚠ '+kit.rotaryHitText(tr,hit);
  updateShape();refresh();
 }
 function updateShape(){
  const cyl=get('shape').value==='cylinder';
  get('width').previousElementSibling.textContent=tr(cyl?'diameter':'width')+' · mm';
  get('width').setAttribute('aria-label',get('width').previousElementSibling.textContent);
  get('height').parentElement.hidden=cyl;get('height').disabled=cyl;
 }
 function checkMode(){
  const s=host.state();
  if(s.assembly||s.original.dxf||s.source?.photo||s.source?.reliefEditor||s.source?.format==='image'||s.operation==='photo')refError('single');
  if(!host.engine.getPostProcessor(s.post).indexed||s.fixtures.length)refError('post');
  if(s.busy||s.editing||s.pendingRotation)refError('busy');
  if(s.entries.length)refError('locked');
  if(s.draft)refError('busy');
  return s;
 }
 function showMachine(c,machine){
  const warning=dlg.querySelector('[data-i="warning"]');
  try{warning.textContent=guardFor(c,machine).note;}catch(e){warning.textContent=e.message;}
 }
 let continuous=false;
 function showMode(simultaneous){
  continuous=!!simultaneous;
  const s=host.state(),locked=s.entries.length>0;
  const active=s.entries.map(e=>e.parameters??e.result?.p);
  const indexed=get('indexed-page'),choices=get('continuous-page');
  let reason='';
  if(!continuous||session){
   try{checkMode();}catch(err){reason=err.message;}
  }else if(s.assembly)reason=tr('single');
  else if(s.busy||s.pendingRotation)reason=tr('busy');
  else if(locked&&!active.every(p=>p?.cylinderTrace||p?.rotaryFinish))reason=tr('separate');
  get('mode-indexed').setAttribute('aria-pressed',String(!continuous));
  get('mode-continuous').setAttribute('aria-pressed',String(continuous));
  indexed.hidden=continuous||!!reason&&!session;
  choices.hidden=!continuous||!!session;
  for(const field of indexed.querySelectorAll('fieldset'))field.disabled=continuous||!!reason;
  get('apply').hidden=get('apply').disabled=continuous||!!reason;
  get('exit').hidden=!session||!!reason;
  get('exit').querySelector('span').textContent=tr(continuous?'leaveIndexed':'exit');
  for(const k of actions){
   const b=get('choice-'+k);
   b.querySelector('strong').textContent=host.rotaryOperationName(k);
   b.disabled=!!reason||!host.rotaryActionAllowed(k);
  }
  if(continuous&&session)reason=locked?tr('separate'):reason||tr('switchHint');
  get('error').hidden=!reason;get('error').textContent=reason;
 }
 function configure(preferContinuous=false){
  const s=host.state();
  if(s.busy)refError('busy');
  const wrapped=s.entries.some(e=>{const p=e.parameters??e.result?.p;return p?.cylinderTrace||p?.rotaryFinish;});
  if(session||!s.assembly&&!s.original.dxf){
   const c=session?.config??kit.indexedDefaults(s.model);
   get('shape').value=c.shape;get('reverse').checked=c.reverse;
   if(!session&&s.machine?.rotaryA)c.degreesPerMinute=Math.min(c.degreesPerMinute,s.machine.rotaryA.maxFeed);
   showMachine(c,s.machine);
   for(const k of controls)get(k).value=c[k];
   updateShape();
  }
  showMode(!session&&(preferContinuous||wrapped||s.original.dxf||s.source?.format==='image'||!!s.source?.reliefEditor||document.body.classList.contains('has-cylinder-trace')));
  if(!dlg.open)dlg.showModal();
  get(continuous?'mode-continuous':'mode-indexed').focus({preventScroll:true});
 }
 get('mode-indexed').onclick=()=>showMode(false);
 get('mode-continuous').onclick=()=>showMode(true);
 dlg.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
 for(const k of actions)get('choice-'+k).onclick=()=>{
  if(session||!continuous)return;
  try{
   host.openRotaryOperation(k);
   dlg.close();
  }catch(err){dialogError(err);}
 };
 get('shape').onchange=()=>{
  if(get('shape').value==='cylinder')get('width').value=Math.ceil(Math.hypot(+get('width').value,+get('height').value)*1000)/1000;
  updateShape();
 };
 dlg.addEventListener('input',()=>{
  get('error').hidden=true;
  const c={shape:get('shape').value};
  for(const k of controls)c[k]=get(k).valueAsNumber;
  if(c.shape==='cylinder')c.height=c.width;
  if(controls.every(k=>Number.isFinite(c[k])))showMachine(c,host.state().machine);
 });
 get('cancel').onclick=()=>dlg.close();
 get('exit').onclick=()=>{
  try{
   checkMode();host.toggle(null);
   if(continuous)configure(true);else dlg.close();
  }catch(e){dialogError(e);}
 };
 function dialogError(e){get('error').textContent=e.message;get('error').hidden=false;}
 dlg.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  if(continuous||get('apply').disabled)return;
  try{
   const s=checkMode(),c={axis:'A',shape:get('shape').value,reverse:get('reverse').checked};
   for(const k of controls)c[k]=get(k).valueAsNumber;
   if(c.shape==='cylinder')c.height=c.width;
   const prepared=create(c,s.original,s.rotation,0);
   host.toggle(prepared);dlg.close();
   for(const group of document.querySelectorAll('.tree-root, .tree-root details:has(#rotary-dock)'))group.open=true;
   dock.scrollIntoView({block:'nearest'});
  }catch(err){dialogError(err);}
 };
 const run=f=>{try{f();}catch(e){host.message(e.message,'error');}};
 function turn(a){
  const s=host.state();if(s.busy||s.pendingRotation)refError('busy');
  if(a!==session.view.angle){const view=session.geometry.pose(a);resetCheck();host.position(view,false);}
  get('angle').value=session.view.angle;
 }
 get('angle-apply').onclick=()=>run(()=>turn(get('angle').valueAsNumber));
 get('angle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();get('angle-apply').click();}};
 const presets=[...position.querySelectorAll('[data-a]'),...dock.querySelectorAll('[data-a]')];
 for(const b of presets)b.onclick=()=>run(()=>{
  if(dock.contains(b)){
   const s=host.state();
   if(s.busy||s.pendingRotation)refError('busy');
   if(s.editing||s.draft)refError('editAngle');
   if(get('angle').valueAsNumber!==session.view.angle)refError('pending');
   if(s.simulating&&!host.closePlayback())return;
  }
  turn(+b.dataset.a);
  if(dock.contains(b))host.message(tr('applied')+' · A '+session.view.angle+'°. '+tr('next'),'success');
 });
 get('group').onchange=()=>run(()=>host.seek(+get('group').value));
 get('repeat').onclick=()=>run(()=>{
  const s=host.state(),selected=s.entries.filter(e=>e.selected!==false);
  if(s.editing||s.draft||s.busy)refError('busy');
  const p=selected[0]?.result?.p;
  if(selected.length!==1||!p||!['stock','silhouette'].includes(p.areaMode)||p.profileTabs||p.zRegion||p.cadProfile||p.cadProfiles?.length||
     p.operation==='drill'&&p.drillHoles.some(h=>h.kind!=='manual'))refError('only');
  const count=get('count').valueAsNumber,step=get('pitch').valueAsNumber;
  if(!Number.isInteger(count)||count<2||s.entries.length+count-1>20||!Number.isFinite(step)||!step)refError('invalid');
  const copies=[],seen=new Set([((p.rotaryAngle%360)+360)%360]);
  for(let i=1;i<count;i++){
   const a=clean(p.rotaryAngle+i*step),key=clean(((a%360)+360)%360);
   if(seen.has(key))refError('badAngle');
   seen.add(key);
   const v=session.geometry.pose(a),q=session.geometry.parameters({...structuredClone(p),rotaryAngle:a},v);
   if(p.operation==='drill')for(const h of q.drillHoles){
    h.xy=[h.xy[0]-p.originX+q.originX,h.xy[1]-p.originY+q.originY];
   }
   copies.push(q);
  }
  host.repeat(selected[0],copies);
  repeats.querySelector('details').open=false;
 });
 function create(config,model,rotation,angle,machine=host.state().machine){
  const guard=guardFor(config,machine);
  const geometry=kit.createIndexedGeometry(model,rotation,guard.effective,host.rotateModel,tr);
  const pose=geometry.pose;
  geometry.pose=a=>{guard.angle(a);return pose(a);};
  return {config:{...config},geometry,view:geometry.pose(angle),guard};
 }
 function changeMachine(machine){
  const s=host.state();
  if(s.busy||s.pendingRotation)refError('busy');
  if(session.guard.axis&&!machine.rotaryA)refError('disabled');
  const next=create(session.config,s.original,s.rotation,session.view.angle,machine);
  for(const entry of s.entries)next.guard.angle((entry.parameters??entry.result?.p).rotaryAngle);
  next.prior=session.prior;
  return next;
 }
 function bind(next){
  session=next;resetCheck();
  host.setRotaryMode(next?'indexed':null);
  singleNote.hidden=fixedNote.hidden=true;
  document.body.classList.toggle('has-rotary',!!next);
  for(const n of [dock,position,summary,sim,axes,...notes])n.hidden=!next;
  document.querySelector('.workspace-top .machine').firstChild.nodeValue=next?'XYZ + A ':'XYZ ';
  repeats.hidden=true;
  sim.querySelector('[data-i="sim"]').hidden=false;
  for(const id of ['post-processor','restMachining','pick-zero-from-panel','originX','originY','originZValue','originAxis','originRef','originZ','flip-origin-axes','marginX','marginY','top','bottomMargin']){
   const node=$(id);if(node)node.disabled=!!next;
  }
  const prev=$('contourHeight').querySelector('[value="previous"]');prev.disabled=!!next;
  if(next&&$('contourHeight').value==='previous')$('contourHeight').value='surface';
  if(next)$('restMachining').checked=false;
  refresh();
 }
 function refresh(){
  if(!session)return;
  const {view,config}=session;
  const a=session.guard.axis;
  // Rebuild the description for a language change without mutating the machine.
  const note=guardFor(config,{rotaryA:a,name:host.state().machine?.name}).note;
  $('rotary-note-fixtures').querySelector('p').textContent=note;
  get('angle').min=a?.minAngle??-360;get('angle').max=a?.maxAngle??360;
  for(const b of presets)b.disabled=!!a&&(+b.dataset.a<a.minAngle||+b.dataset.a>a.maxAngle);
  const heading=tr('applied')+' · A '+view.angle+'°';
  for(const n of [position,summary,...notes])n.querySelector('strong').textContent=heading;
  get('angle').value=view.angle;
  position.querySelector('p').textContent=tr('limit')+' · Z'+view.safeZ.toFixed(3)+' mm';
  get('dock-angle').textContent='A '+view.angle+'°';
  axes.textContent='3+1 · A '+view.angle+'°';
  for(const b of presets)b.setAttribute('aria-pressed',String(+b.dataset.a===view.angle));
  summary.querySelector('p').textContent=tr(config.shape)+' · '+config.length+' × '+config.width+(config.shape==='box'?' × '+config.height:'')+' mm · '+tr('limit')+' G54 Z+'+view.safeZ.toFixed(3)+' mm. '+note;
 }
 function program(entries){
  const s=host.state();
  if(!host.engine.getPostProcessor(s.post).indexed||s.fixtures.length||s.assembly)refError('post');
  const guard=session.guard;
  return guarded(()=>kit.createRotaryProgram(entries.map(e=>({...e,angle:e.result?.p.rotaryAngle})),{
   ...session.config,guard,sweepRadius:guard.sweepRadius,degreesPerMinute:guard.degreesPerMinute,
   acceleration:guard.acceleration,postProcessor:s.post,language:lang()
  },host.engine));
 }
 function simulated(target,options){
  return kit.createIndexedSimulation(target,session.config,options,kit,host.engine);
 }
 function frame(play,info){
  renderer??=kit.createRotaryRenderer(host.engine);
  return kit.indexedFrame(play,session.view,renderer,{...info,hardware:hardware(),envelope:kit.indexedEnvelope});
 }
 function detail(play){
  const v=play.stock,step=Math.max(v.effectiveSpacing,v.fieldSpacing??0);
  $('sim-detail').textContent=tr('grid')+' · '+step.toFixed(3)+' mm · '+v.nx+' × '+v.ny+' × '+v.nz+'. '+tr('limitGrid');
 }
 function singlePositionHint(groups){
  if(groups.length!==1)return null;
  const a=session.guard.axis,canFlip=!a||a.minAngle<=180&&a.maxAngle>=180;
  return canFlip&&groups[0].angle===0?'noTurn':'singlePosition';
 }
 function describe(play){
  const groups=play.plan.groups;
  singleNote.hidden=fixedNote.hidden=groups.length!==1;
  singleNote.dataset.i=singlePositionHint(groups)??'singlePosition';
  singleNote.textContent=tr(singleNote.dataset.i);
  const overview=sim.querySelector('[data-i="sim"]');
  overview.hidden=groups.length===1;
  overview.textContent=tr('sim');
  $('sim-scope').textContent=tr('accumulated')+' · 3+1';
  $('sim-note').textContent=session.guard.axis?tr('timing')+' '+tr(session.guard.hardware?'hardware':'manual'):tr('hint');
  const select=get('group');
  select.replaceChildren(...play.plan.groups.map((g,i)=>new Option((i+1)+' · A '+g.angle+'°',i)));
  select.disabled=select.length<2;
  detail(play);
 }
 function progress(play,pending,playing){
  const g=play.plan.groups[play.groupIndex],turning=play.kind==='index';
  const text=play.rotaryFinish?'X/Z/A':play.cylindrical?'X/A':turning?tr('indexing')+' · '+g.from+'° → '+g.angle+'°':tr('applied');
  const removal=play.removedByOperation&&play.result?.operations?.[0]?.result.p.rotaryFinish?.roughing;
  get('live').textContent=text+' · A '+Number(play.angle.toFixed(3))+'°'+(removal?
   ' · −'+(play.removedByOperation[play.groupIndex]/1000).toFixed(2)+' cm³ · Σ −'+(play.removedByOperation.reduce((a,b)=>a+b,0)/1000).toFixed(2)+' cm³':'');
  if(turning)$('sim-state').textContent=text+' · G54 Z+'+play.plan.safeZ.toFixed(3)+' mm';
  if(!pending||playing)get('group').value=play.groupIndex;
  if(!pending)detail(play);
 }
 function render(entries,ready){
  if(!session)return;
  if(!ready)lastCheck=null;
  repeats.hidden=!entries.length;
  const guide=dock.querySelector('p');
  guide.dataset.i='next';guide.textContent=tr('next');
  repeats.querySelector('strong').textContent=tr('applied')+' · A '+session.view.angle+'°';
  const select=get('group');
  select.replaceChildren();
  // Regenerating the sidebar must not rescan a large 3+1 job. Export and
  // simulation always run a fresh verification, independent of this UI cache.
  const reuse=lastCheck&&lastCheck.seq.postProcessor===host.state().post&&lastCheck.results.length===entries.length&&entries.every((e,i)=>e.result===lastCheck.results[i]&&e.toolNumber===lastCheck.tools[i]);
  const seq=ready?(reuse?lastCheck.seq:program(entries)):null;
  if(seq&&session.guard.hardware){
   lastCheck={seq,results:entries.map(e=>e.result),tools:entries.map(e=>e.toolNumber)};
   if(hit&&!host.state().draft&&!host.state().editing){hit=hardwareCache=null;alarm.hidden=true;}
  }
  if(ready){
   for(const [i,g] of seq.groups.entries())select.add(new Option((i+1)+' · A '+g.angle+'°',i));
   repeats.querySelector('strong').textContent=tr('time')+' · '+seq.indexSeconds.toFixed(1)+' s'+(session.guard.hardware?' · '+tr('verified'):'');
   const hint=singlePositionHint(seq.groups);
   if(hint&&seq.groups[0].angle===session.view.angle){
    guide.dataset.i=hint;guide.textContent=tr(hint);
   }
   select.value=host.playback()?.groupIndex??0;
  }else select.add(new Option('A '+session.view.angle+'°','0'));
  select.disabled=select.length<2;
  return seq;
 }
 function draw(line){
  const c=session.config,{angle,setup:s}=session.view,{cos,sin}=kit.indexedEnvelope(c,angle);
  const axis=(x,y,z)=>[s.originX+x,s.originY+y*cos-z*sin,s.originZValue+y*sin+z*cos];
  line(axis(-c.length*.59,0,0),axis(c.length*.59,0,0),'#f8af44',1.8);
  const ring=c.shape==='box'?[[-1,-1],[1,-1],[1,1],[-1,1]]:Array.from({length:64},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]);
  const at=(x,i)=>axis(x*c.length/2,ring[i][0]*c.width/2,ring[i][1]*c.height/2);
  for(let i=0;i<ring.length;i++){
   for(const x of [-1,1])line(at(x,i),at(x,(i+1)%ring.length),'#5bc8b4aa',1);
   if(!(i%(ring.length/4)))line(at(-1,i),at(1,i),'#5bc8b4aa',1);
  }
 }
 language();
 return {configure,create,bind,refresh,language,program,simulated,render,detail,describe,progress,frame,
  hardware,changeMachine,resetCheck,verifyResult,clearFrame:()=>renderer?.clear(),draw,tr,
  ensureApplied(){if(get('angle').valueAsNumber!==session.view.angle)refError('pending');}};
}
