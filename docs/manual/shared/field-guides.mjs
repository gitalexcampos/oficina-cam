// The field index follows the shipped tooltips. Some tooltips describe only the
// simplest setup. Use the full instructions here when the choice of post,
// tool or setup changes the procedure. Keep the original field anchors.
const languages=['en','pt','es','de','it','fr','tr','pl'];
const advice=[
  [["machine-apply"],'maquinas-cadastro',[
    "Changing XYZ timing limits updates the estimate. Changing the holder requires recalculation. Changes to tapping settings also require a new pilot-hole confirmation and a new calculation for affected taps.",
    "Alterar os limites de movimento em XYZ atualiza a estimativa. Mudar o porta-ferramenta exige recalcular os percursos. Se mudar os parâmetros do macho na máquina, confirme novamente os pré-furos e recalcule os rosqueamentos afetados.",
    "Cambiar los límites de movimiento XYZ actualiza la estimación de tiempo. Al cambiar el portaherramientas, recalcula las trayectorias. Si cambias los ajustes de roscado de la máquina, vuelve a confirmar los taladros previos y recalcula los roscados afectados.",
    "Geänderte XYZ-Bewegungswerte aktualisieren die Zeitschätzung. Nach einem Halterwechsel die Bahnen neu berechnen. Nach Änderungen der Einstellungen zum Gewindebohren die Kernlöcher erneut bestätigen und die betroffenen Operationen neu berechnen.",
    "Le modifiche ai limiti di movimento XYZ aggiornano la stima dei tempi. Se cambia il portautensile, ricalcola i percorsi. Se modifichi i parametri di maschiatura della macchina, conferma di nuovo i prefori e ricalcola le maschiature interessate.",
    "Les limites de mouvement XYZ actualisent la durée estimée. Après un changement de porte-outil, recalculez les parcours. Après modification des réglages de taraudage de la machine, confirmez de nouveau les avant-trous et recalculez les taraudages concernés.",
    "XYZ hareket sınırlarını değiştirmek süre tahminini günceller. Tutucu değiştiğinde takım yolunu yeniden hesaplayın. Kılavuz çekme ayarları değişirse ilgili işlemlerin ön deliklerini doğrulayıp hesabı yenileyin.",
    "Zmiana limitów ruchu XYZ aktualizuje szacowany czas. Po zmianie oprawki przelicz ścieżkę narzędzia ponownie. Jeśli zmienią się ustawienia gwintowania gwintownikiem, potwierdź ponownie otwory wstępne dla danych operacji i przelicz je ponownie."
  ]],
  [["project","app-settings"],'projetos-configuracoes',[
    "Transfer tools, machines, presets, custom post-processors and preferences in a settings backup. Review the libraries before replacing them. Save projects separately as .ofcam files.",
    "Transfira ferramentas, máquinas, presets, pós-processadores personalizados e preferências pelo backup das configurações. Confira as bibliotecas antes de substituí-las. Salve os projetos separadamente em .ofcam.",
    "Transfiere herramientas, máquinas, preajustes, postprocesadores personalizados y preferencias con la copia de ajustes. Revisa las bibliotecas antes de sustituirlas. Guarda los proyectos por separado en archivos .ofcam.",
    "Werkzeuge, Maschinen, Voreinstellungen, eigene Postprozessoren und Einstellungen per Sicherung übertragen. Vor dem Ersetzen die Bibliotheken prüfen. Projekte separat als .ofcam speichern.",
    "Trasferisci utensili, macchine, preimpostazioni, post-processori personalizzati e preferenze con il backup delle impostazioni. Controlla le librerie prima di sostituirle. Salva i progetti separatamente in file .ofcam.",
    "Transférez outils, machines, préréglages, post-processeurs personnalisés et préférences avec la sauvegarde des paramètres. Vérifiez les bibliothèques avant de les remplacer. Enregistrez les projets séparément au format .ofcam.",
    "Takımlar, tezgâhlar, hazır ayarlar, özel son işlemciler ve tercihler için bir ayar yedeği oluşturun. Mevcut kütüphaneleri değiştirmeden önce dosyanın içeriğini inceleyin. Projeleri ayrıca .ofcam dosyası olarak kaydedin.",
    "Utwórz kopię zapasową ustawień, aby przenieść narzędzia, maszyny, presety, niestandardowe postprocesory i preferencje. Przed zastąpieniem istniejących bibliotek przejrzyj zawartość pliku. Projekty zapisuj osobno jako pliki .ofcam."
  ]],
  [["project-open","project-file"],'projetos-abas',[
    "Open all setups in the .ofcam file. A project already in progress stays in its own tab. Review flagged selections and recalculate pending operations before simulation or export.",
    "Abra todas as montagens do arquivo .ofcam. O projeto em andamento continua na própria aba. Revise as seleções sinalizadas e recalcule as operações pendentes antes de simular ou exportar.",
    "Abre todas las configuraciones del archivo .ofcam. El proyecto en curso permanece en su pestaña. Revisa las selecciones marcadas y recalcula las operaciones pendientes antes de simular o exportar.",
    "Alle Aufspannungen der .ofcam-Datei öffnen. Das laufende Projekt bleibt im eigenen Tab. Markierte Auswahlen prüfen und ausstehende Operationen vor Simulation oder Export neu berechnen.",
    "Apri tutte le configurazioni del file .ofcam. Il progetto in corso resta nella propria scheda. Controlla le selezioni segnalate e ricalcola le operazioni in sospeso prima di simulare o esportare.",
    "Ouvrez tous les montages du fichier .ofcam. Le projet en cours reste dans son onglet. Vérifiez les sélections signalées et recalculez les opérations en attente avant de simuler ou d’exporter.",
    ".ofcam dosyasındaki tüm kurulumlar açılır. Devam eden proje ayrı bir sekmede kalır. Simülasyon veya dışa aktarma öncesinde uyarı verilen seçimleri kontrol edin ve bekleyen işlemleri hesaplayın.",
    "Otwierane są wszystkie konfiguracje z pliku .ofcam. Projekt będący w toku pozostaje na osobnej karcie. Przed symulacją lub eksportem sprawdź wybory oznaczone ostrzeżeniem i przelicz oczekujące operacje."
  ]],
  [["project-save"],'projetos-gravar',[
    "Save all setups, models, operations and the selected custom post revision in one .ofcam file. After saving, check whether automatic protection writes to that file or keeps a local recovery copy.",
    "Salve todas as montagens, modelos, operações e a revisão do pós personalizado escolhido em um .ofcam. Após salvar, confira se a proteção automática grava nesse arquivo ou mantém uma cópia local de recuperação.",
    "Guarda todas las configuraciones, modelos, operaciones y la revisión del postprocesador personalizado elegido en un .ofcam. Comprueba si la protección automática escribe en ese archivo o conserva una copia local de recuperación.",
    "Alle Aufspannungen, Modelle, Operationen und die gewählte Version des eigenen Postprozessors in einer .ofcam-Datei speichern. Prüfen, ob die automatische Sicherung diese Datei aktualisiert oder eine lokale Wiederherstellungskopie anlegt.",
    "Salva configurazioni, modelli, operazioni e la revisione del post-processore personalizzato scelto in un unico .ofcam. Controlla se la protezione automatica aggiorna il file o conserva una copia di ripristino locale.",
    "Enregistrez les montages, modèles, opérations et la révision du post-processeur personnalisé choisi dans un même fichier .ofcam. Vérifiez si la protection automatique met ce fichier à jour ou conserve une copie locale de récupération.",
    "Tüm kurulumları, modelleri, işlemleri ve seçtiğiniz özel son işlemci sürümünü bir .ofcam dosyasına kaydedin. Otomatik kaydın aynı dosyayı mı yoksa yerel kurtarma kopyasını mı güncellediğini kontrol edin.",
    "Zapisz wszystkie konfiguracje, modele, operacje i wybraną wersję niestandardowego postprocesora w jednym pliku .ofcam. Sprawdź, czy automatyczny zapis aktualizuje ten sam plik, czy lokalną kopię odzyskiwania."
  ]],
  [["profile2d","profilePassMode"],'contorno-externo-linhas',[
    "For closed profiles, choose a ramp or a vertical plunge per layer with a flat end mill rated for plunging. With a compatible side-cutting tool, check the selected lines and clear entry and exit. The cutter head must clear the groove before any Z lift.",
    "Em perfis fechados, escolha rampa ou descida vertical por camada com fresa de topo reto apta para mergulho. Para ferramentas compatíveis com corte lateral, confira as linhas, a entrada e a saída livres. A cabeça da fresa deve sair do canal antes de qualquer subida em Z.",
    "En perfiles cerrados, elija rampa o entrada vertical por capa con una fresa de punta plana apta para penetración vertical. Con una herramienta compatible de corte lateral, comprueba las líneas y el espacio de entrada y salida. La cabeza debe salir del canal antes de subir en Z.",
    "Bei geschlossenen Profilen können Sie eine Rampe oder senkrechtes Eintauchen je Ebene mit einem dafür zugelassenen Flachfräser wählen. Bei geeigneten seitlich schneidenden Werkzeugen die Linien und den freien Ein- und Austritt prüfen. Vor dem Anheben in Z muss der Fräskopf die Nut vollständig verlassen haben.",
    "Per i profili chiusi scegli una rampa o l’affondamento verticale per livello con una fresa a fondo piano adatta all’affondo. Con utensili compatibili per il taglio laterale, verifica le linee e lo spazio in entrata e uscita. La testa deve essere fuori dalla scanalatura prima di risalire in Z.",
    "Pour un profil fermé, choisissez une rampe ou une plongée verticale par couche avec une fraise à bout plat adaptée à la plongée. Avec un outil de coupe latérale compatible, vérifiez les lignes et le dégagement en entrée et en sortie. La tête doit sortir de la rainure avant toute remontée en Z.",
    "Kapalı profillerde rampa veya dalmaya uygun düz uçlu parmak frezeyle her katmanda dikey dalma seçin. Yandan kesen uyumlu bir takımda seçilen çizgileri, giriş ve çıkış boşluklarını doğrulayın. Takım başı kanaldan tamamen çıkmadan Z yükselmemelidir.",
    "W profilach zamkniętych wybierz rampę lub pionowe zagłębianie na każdej warstwie frezem płaskim dopuszczonym do takiego ruchu. Przy zgodnym narzędziu skrawającym bokiem sprawdź wybrane linie oraz wolne miejsce na wejściu i wyjściu. Oś Z nie może się podnieść, zanim głowica narzędzia całkowicie nie wyjdzie z rowka."
  ]],
  [["drill"],'furacao-ciclos',[
    "Choose a cycle and select hole centers from STEP, DXF, circular SVG profiles or manual XY points. Check tip depth in Heights. Confirm the pilot dimensions before reaming or countersinking.",
    "Escolha o ciclo e selecione os centros no STEP, DXF, em círculos do SVG ou por pontos XY manuais. Confira a profundidade da ponta em Alturas. Para alargar ou escarear, confirme as medidas do pré-furo.",
    "Elige el ciclo e indica los centros mediante STEP, DXF, círculos de SVG o puntos XY manuales. Comprueba la profundidad de la punta en Alturas. Confirma el taladro previo antes de escariar o avellanar.",
    "Zyklus und Mittelpunkte aus STEP, DXF, SVG-Kreisen oder manuellen XY-Punkten wählen. Spitzentiefe unter Höhen prüfen. Vor dem Reiben oder Senken die Maße der Vorbohrung bestätigen.",
    "Scegli il ciclo e seleziona i centri da STEP, DXF, cerchi SVG o punti XY manuali. Controlla la profondità della punta in Altezze. Prima di alesare o svasare conferma le misure del preforo.",
    "Choisissez le cycle et les centres dans un STEP, un DXF, des cercles SVG ou par saisie XY. Vérifiez la profondeur de pointe dans Hauteurs. Confirmez les dimensions de l’avant-trou avant d’aléser ou de fraiser le logement conique.",
    "Çevrimi seçin. STEP, DXF veya dairesel SVG profillerinden delik merkezlerini seçin ya da XY değerlerini girin. Yükseklikler sekmesinde uç derinliğini kontrol edin. Raybalama ve havşa açma öncesinde ön delik ölçülerini doğrulayın.",
    "Wybierz cykl. Wybierz środki otworów z pliku STEP, DXF lub z okrągłych profili SVG albo wpisz wartości XY. Na karcie Wysokości sprawdź głębokość wierzchołka. Przed rozwiercaniem i pogłębianiem stożkowym potwierdź wymiary otworu wstępnego."
  ]],
  [["setup","tree-setup"],'bloco-origem',[
    "Choose stock margins or a fixed block, set the work origin and review the machine. Recalculate after changing part placement, origin or holder. Recheck the active setup before export.",
    "Escolha margens ou bloco fixo, defina a origem de trabalho e confira a máquina. Recalcule após alterar a posição da peça, a origem ou o porta-ferramenta. Confira a montagem ativa antes de exportar.",
    "Elige márgenes o un bloque fijo, define el origen y revisa la máquina. Recalcula después de cambiar la posición de la pieza, el origen o el portaherramientas. Revisa la configuración activa antes de exportar.",
    "Ränder oder festes Rohteil wählen, Werkstücknullpunkt festlegen und Maschine prüfen. Nach Änderungen an Teileposition, Nullpunkt oder Halter neu berechnen. Vor dem Export die aktive Aufspannung prüfen.",
    "Scegli i margini o un grezzo fisso, imposta lo zero pezzo e controlla la macchina. Ricalcola dopo aver modificato posizione, origine o portautensile. Verifica la configurazione attiva prima di esportare.",
    "Choisissez les marges ou un brut fixe, réglez l’origine et vérifiez la machine. Recalculez après modification de la position de la pièce, de l’origine ou du porte-outil. Vérifiez le montage actif avant l’exportation.",
    "Ham parça paylarını veya sabit ölçüleri seçin. İş parçası sıfırını ayarlayıp tezgâhı gözden geçirin. Yerleşim, sıfır veya tutucu değiştiğinde yeniden hesaplayın. Çıktı almadan önce etkin kurulumu doğrulayın.",
    "Wybierz marginesy półfabrykatu lub stałe wymiary. Ustaw punkt zerowy przedmiotu i sprawdź maszynę. Po zmianie położenia części, punktu zerowego lub oprawki przelicz ponownie. Przed eksportem sprawdź aktywną konfigurację."
  ]],
  [["output","post-processor","export-program","export"],'pos-operacoes',[
    "Choose a compatible native controller or a custom .ofpost profile. Mach3 is the initial default. Check work offsets, tool changes and any restrictions on tapping or rotary moves. Save the project to preserve the selected revision.",
    "Escolha um controlador nativo compatível ou um perfil personalizado .ofpost. O padrão inicial é Mach3. Confira origens, trocas de ferramenta e restrições ao rosqueamento com macho ou aos movimentos rotativos. Salve o projeto para guardar a revisão escolhida.",
    "Elige un controlador nativo compatible o un perfil .ofpost personalizado. Mach3 es la opción inicial. Revisa orígenes, cambios de herramienta y restricciones de roscado con macho o movimientos rotativos. Guarda el proyecto para conservar la revisión elegida.",
    "Einen kompatiblen integrierten Postprozessor oder ein eigenes .ofpost-Profil wählen. Mach3 ist voreingestellt. Nullpunkte, Werkzeugwechsel und Einschränkungen für Gewindebohren und Drehachsen prüfen. Projekt mit der gewählten Version speichern.",
    "Scegli un controllo integrato compatibile o un profilo .ofpost personalizzato. Mach3 è la scelta iniziale. Verifica origini, cambi utensile e limiti di maschiatura o rotazione. Salva il progetto per conservare la revisione scelta.",
    "Choisissez une commande intégrée compatible ou un profil .ofpost personnalisé. Mach3 est le choix initial. Vérifiez origines, changements d’outil et restrictions liées au taraudage ou aux mouvements rotatifs. Enregistrez le projet pour conserver la révision sélectionnée.",
    "Uyumlu bir yerleşik son işlemci veya özel bir .ofpost profili seçin. İlk varsayılan Mach3'tür. İş parçası sıfırlarını, takım değişimlerini, kılavuz çekme ve döner eksen kısıtlarını kontrol edin. Sürümü saklamak için projeyi kaydedin.",
    "Wybierz zgodny wbudowany postprocesor lub niestandardowy profil .ofpost. Początkowo domyślny jest Mach3. Sprawdź bazy przedmiotu, wymiany narzędzi oraz ograniczenia dotyczące gwintowania gwintownikiem i osi obrotowej. Zapisz projekt, aby zachować wybraną wersję."
  ]],
  [["tool-number"],'gcode-trocas-opcoes',[
    "Give different tool geometries distinct T numbers. Depending on the post and settings, a change requires separate files, a manual pause or a controller tool change. Verify the actual tool and length offset.",
    "Atribua números T distintos a ferramentas de geometrias diferentes. Conforme o pós e as opções, uma troca exige arquivos separados, pausa manual ou troca pelo controlador. Confira a ferramenta montada e o corretor de comprimento.",
    "Asigna números T distintos a herramientas de geometrías diferentes. Según el postprocesador y las opciones, el cambio requiere archivos separados, una pausa manual o el cambio mediante el controlador. Comprueba la herramienta y el corrector de longitud.",
    "Unterschiedliche Werkzeuggeometrien benötigen eigene T-Nummern. Je nach Postprozessor und Einstellungen erfordert ein Wechsel separate Dateien, eine manuelle Pause oder einen Wechsel über die Steuerung. Werkzeug und Längenkorrektur prüfen.",
    "Assegna numeri T distinti a utensili con geometrie diverse. In base al post-processore e alle impostazioni, occorrono file separati, una pausa manuale o un cambio gestito dal controllo. Verifica utensile e correttore di lunghezza.",
    "Attribuez des numéros T distincts aux outils de géométries différentes. Selon le post-processeur et les options, prévoyez des fichiers séparés, une pause manuelle ou un changement géré par la commande. Vérifiez l’outil et le correcteur de longueur.",
    "Farklı geometriler için ayrı T numaraları kullanın. Son işlemci ve ayarlara göre takım değişimi için ayrı dosyalar, elle değişim duraklaması veya tezgâhın takım değiştirme komutu gerekir. Takımla boy telafisini doğrulayın.",
    "Dla różnych geometrii używaj osobnych numerów T. Zależnie od postprocesora i ustawień wymiana narzędzia wymaga osobnych plików, postoju na ręczną wymianę lub polecenia wymiany narzędzia w sterowniku. Sprawdź narzędzie i korekcję długości."
  ]],
  [["stock"],'bloco-multimodelo',[
    "Use margins around one model or set fixed stock dimensions for several parts in XYZ. Check distances to each stock face and leave enough space for the cutter and fixtures.",
    "Use margens em torno de um modelo ou defina um bloco fixo para várias peças em XYZ. Confira as distâncias às faces do bloco e reserve espaço para a ferramenta e a fixação.",
    "Utiliza márgenes alrededor de un modelo o define un bloque fijo para varias piezas en XYZ. Comprueba las distancias a las caras del bloque y deja espacio para la herramienta y las sujeciones.",
    "Ränder für ein Modell oder ein festes Rohteil für mehrere Teile im XYZ-Betrieb wählen. Abstände zu den Rohteilflächen prüfen und Platz für Werkzeug und Spannmittel lassen.",
    "Usa i margini per un modello o un grezzo fisso per più pezzi in XYZ. Controlla le distanze dalle facce del grezzo e lascia spazio per utensile e staffaggi.",
    "Utilisez des marges pour un seul modèle ou un brut fixe pour plusieurs pièces en XYZ. Vérifiez les distances aux faces du brut et réservez de la place pour l’outil et le bridage.",
    "Tek model çevresinde pay bırakın veya XYZ üzerinde çoklu parça için sabit ham parça ölçüleri tanımlayın. Her yüze uzaklığı kontrol edin. Takım ve bağlama elemanları için yer bırakın.",
    "Pozostaw marginesy wokół jednego modelu lub zdefiniuj stałe wymiary półfabrykatu dla wielu części w XYZ. Sprawdź odległość od każdej ściany. Zostaw miejsce na narzędzie i mocowania."
  ]],
  [["library","operation-library-open","operation-library-select"],'ferramentas-cadastrar',[
    "The operation lists compatible tools from the local library. Choose a tool and apply it to copy its data into the operation. Check its T number, geometry and cutting parameters before recalculating.",
    "A operação lista ferramentas compatíveis da biblioteca local. Escolha e aplique uma ferramenta para copiar os dados para a operação. Confira o número T, a geometria e os parâmetros de corte antes de recalcular.",
    "La operación muestra herramientas compatibles de la biblioteca local. Elige y aplica una para copiar sus datos. Revisa el número T, la geometría y los parámetros de corte antes de recalcular.",
    "Die Operation zeigt passende Werkzeuge der lokalen Bibliothek. Werkzeug wählen und anwenden, um seine Daten zu übernehmen. Vor der Neuberechnung T-Nummer, Geometrie und Schnittwerte prüfen.",
    "L’operazione elenca gli utensili compatibili della libreria locale. Scegli e applica un utensile per copiarne i dati. Verifica numero T, geometria e parametri di taglio prima di ricalcolare.",
    "L’opération affiche les outils compatibles de la bibliothèque locale. Choisissez un outil et appliquez-le pour copier ses données. Vérifiez le numéro T, la géométrie et les paramètres de coupe avant de recalculer.",
    "İşlem, yerel kütüphanedeki uyumlu takımları gösterir. Takım seçip uygulayarak verilerini işleme kopyalayın. Hesaplamadan önce T numarasını, geometriyi ve kesme değerlerini kontrol edin.",
    "Operacja pokazuje zgodne narzędzia z biblioteki lokalnej. Wybierz narzędzie i zastosuj je, aby skopiować jego dane do operacji. Przed obliczeniem sprawdź numer T, geometrię i parametry skrawania."
  ]],
  [["preset-library","presetlibrary","material-preset-library"],'presets-aplicar',[
    "Choose the tool, material and operation. Save the preset in the local library, then apply it in Passes. The operation determines which values are copied. Verify the remaining fields before calculating.",
    "Escolha a ferramenta, o material e a operação. Salve o preset na biblioteca local e aplique-o em Passadas. Cada operação determina quais valores serão copiados. Confira os demais campos antes de calcular.",
    "Elige la herramienta, el material y la operación. Guarda el preajuste en la biblioteca local y aplícalo en Pasadas. La operación determina qué valores se copian. Revisa los demás campos antes de calcular.",
    "Werkzeug, Material und Operation wählen. Voreinstellung lokal speichern und unter Durchgänge anwenden. Die Operation bestimmt die übernommenen Werte. Übrige Felder vor der Berechnung prüfen.",
    "Scegli utensile, materiale e operazione. Salva la preimpostazione nella libreria locale e applicala in Passate. L’operazione determina quali valori vengono copiati. Verifica gli altri campi prima del calcolo.",
    "Choisissez l’outil, le matériau et l’opération. Enregistrez le préréglage dans la bibliothèque locale et appliquez-le sous Passes. Les valeurs copiées dépendent de l’opération. Vérifiez les autres champs avant le calcul.",
    "Takımı, malzemeyi ve işlemi seçin. Hazır ayarı yerel kütüphaneye kaydedip Pasolar sekmesinden uygulayın. Hangi değerlerin kopyalanacağı işleme bağlıdır. Kalan alanları da kontrol edin.",
    "Wybierz narzędzie, materiał i operację. Zapisz preset w bibliotece lokalnej i zastosuj go na karcie Przejścia. To, które wartości zostaną skopiowane, zależy od operacji. Sprawdź także pozostałe pola."
  ]]
];
const byKey=new Map();
for(const [keys,target,texts] of advice){
 if(texts.length!==languages.length||texts.some(text=>!text))throw Error('Incomplete field guide: '+keys[0]);
 for(const key of keys)byKey.set(key,{target,texts});
}
export function fieldGuide(key,language){
 const item=byKey.get(key);
 return item&&{target:item.target,text:item.texts[languages.indexOf(language)]};
}

// The destination heading supplies the translated link label.
export const procedures={
 face:'faceamento',contours2d:'desbaste-2d',adaptive2d:'adaptativo-2d-programar',
 adaptive3d:'adaptativo-3d-estrategias',parallel:'paralelo-3d',scallop:'crista-constante',
 zContour:'contorno-3d-z',trace:'gravacao-linha',vcarve:'entalhe-v',photo:'photo-vcarve',
 chamfer:'contorno-externo-chanfro',bore:'furacao-fresamento',thread:'furacao-rosca',
 tap:'furacao-macho',screwSeat:'furacao-alojamentos',drillPeck:'furacao-simples',
 'model-configure':'modelo-atualizar',import:'modelo-importar',machine:'maquinas-cadastro',
 'sim-material':'simulacao-acabamento','sim-quality':'simulacao-o-que-confere',
 'machine-toolChangeSeconds':'gcode-tempo','machine-project':'maquinas-cadastro',
 'program-recalculate':'operacoes-recalculo','project-recover':'projetos-recuperar',
 'operation-edit':'operacoes-editar',tool:'ferramentas-especiais',reach:'ferramentas-alcance',
 'pick-cavity':'geometria-cavidades',area:'geometria-modos',heights:'alturas-campos',
 'material-preset-apply':'presets-aplicar',profileTabs:'contorno-externo-guias',
 contourHeight:'desbaste-2d-altura-anterior',parallelAngle:'paralelo-3d-campos',
 restMachining:'adaptativo-estoque-restante',adaptive2dMotion:'adaptativo-2d-mach3',
 smoothPath:'paralelo-3d-suavizacao',adaptiveStrategy:'adaptativo-3d-estrategias'
};
