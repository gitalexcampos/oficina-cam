// Keep only the current release here. Procedures live in the relevant task chapters.
export const newsChapters={
 tr:{
 id:"novidades",title:"Yenilikler",
 summary:"Oficina CAM 0.97.0 · Uyumlu Fusion son işlemcileri, güvenli geri çekilme ve takım giriş ve çıkış ayarları.",
 html:`<h2 id="novidades-calculo">Tezgâhınız için .cps kullanın</h2>
<p>Güvenilir bir .cps dosyasını <a href="#pos-editor-cps">son işlemci kütüphanesine</a> aktarın. Düzenlenebilir profiller için .ofpost kullanın. İşin çıktısını almadan önce önizlemede bir doğruyu, bir yayı ve takım değişimini sınayın.</p>
<p>Estlcam, UCCNC, Mach3Mill ve GRBL için <a href="#pos-editor-cps-xyz">XYZ ayarlarını</a> inceleyin. Yalnızca desteklenen betik işlevleri çalışır. NC programını betik yazar. Oficina CAM çıktıyı değiştirmeden denetler.</p>
<p>Varsa <a href="#pos-editor-retracoes">güvenli yükseklik</a> seçeneğini kullanın. Ham parça ve bağlama elemanları çevresinde takım tertibatı için yeterli boşluk olduğunu doğrulayın. <a href="#gcode-estlcam">Yerleşik Estlcam</a> için M6 biçimini ve isteğe bağlı çıkışları tezgâha göre ayarlayın.</p>
<h2 id="novidades-simulacao">Yaklaşmayı planlayın ve çıkışı inceleyin</h2>
<p><a href="#operacoes-ligacoes">Bağlantılar</a> sekmesinde giriş ve çıkışları belirleyin. Birbirinden uzak ceplerde 2B veya 3B kaba işleme sırasında her bölgeyi ayrı ayrı bitirin. Kesmeden önce aktarmaları simülasyonda kontrol edin.</p>
<p><a href="#furacao-escolher">Delik işlemleri</a> · <a href="#pos-operacoes">Yerleşik son işlemciler (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">3+1 için G54 Z0 ve A0 kontrolü</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.97.0" target="_blank" rel="noopener noreferrer">Masaüstü sürümünü indirin · 0.97.0 ↗</a></p>`
},
 en:{
 id:"novidades",title:"What’s new",
 summary:"Oficina CAM 0.97.0 · Compatible Fusion posts, safe retracts and more control over tool entry and exit.",
 html:`<h2 id="novidades-calculo">Use a .cps post with your machine</h2>
<p>Import a trusted .cps file in the <a href="#pos-editor-cps">post library</a>. Keep using .ofpost for editable profiles. Test a line, an arc and a tool change in the preview before exporting a job.</p>
<p>Check the <a href="#pos-editor-cps-xyz">XYZ settings</a> for Estlcam, UCCNC, Mach3Mill and GRBL. Only supported script functions can run. The script writes the NC program. Oficina CAM checks the output without rewriting it.</p>
<p>Choose <a href="#pos-editor-retracoes">Clearance Height</a> when available. Check the tool assembly against the stock and fixtures. In the <a href="#gcode-estlcam">native Estlcam post</a>, set the M6 format and optional outputs to match the machine.</p>
<h2 id="novidades-simulacao">Plan the approach and inspect the exit</h2>
<p>Use <a href="#operacoes-ligacoes">Linking</a> to place lead-ins and lead-outs. For distant pockets, finish one region at a time in 2D or 3D Roughing. Check the transfers in the simulation before cutting.</p>
<p><a href="#furacao-escolher">Hole operations</a> · <a href="#pos-operacoes">Native posts (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Check G54 Z0 and A0 for 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.97.0" target="_blank" rel="noopener noreferrer">Desktop downloads · 0.97.0 ↗</a></p>
`
},
 pt:{
 id:"novidades",title:"Novidades",
 summary:"Oficina CAM 0.97.0 · Pós do Fusion compatíveis, retrações seguras e controle das entradas e saídas.",
 html:`<h2 id="novidades-calculo">Use um pós .cps na sua máquina</h2>
<p>Importe um arquivo .cps de procedência conhecida na <a href="#pos-editor-cps">biblioteca de pós</a>. Continue usando .ofpost para perfis editáveis. Teste uma reta, um arco e uma troca de ferramenta na prévia antes de exportar o trabalho.</p>
<p>Confira as <a href="#pos-editor-cps-xyz">opções XYZ</a> para Estlcam, UCCNC, Mach3Mill e GRBL. Só as funções compatíveis do script são executadas. O script escreve o programa NC e o Oficina CAM confere o resultado sem reescrevê-lo.</p>
<p>Escolha <a href="#pos-editor-retracoes">Altura de segurança</a> quando disponível. Confira a folga da ferramenta e da montagem em relação ao bloco e aos fixadores. No <a href="#gcode-estlcam">pós nativo do Estlcam</a>, ajuste o formato do M6 e as saídas opcionais conforme a máquina.</p>
<h2 id="novidades-simulacao">Planeje a entrada e confira a saída</h2>
<p>Use a aba <a href="#operacoes-ligacoes">Ligações</a> para posicionar entradas e saídas. Para cavidades distantes, termine uma região de cada vez no Desbaste 2D ou 3D. Confira os deslocamentos na simulação antes de usinar.</p>
<p><a href="#furacao-escolher">Operações de furos</a> · <a href="#pos-operacoes">Pós nativos (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Confira G54 Z0 e A0 em 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.97.0" target="_blank" rel="noopener noreferrer">Downloads para desktop · 0.97.0 ↗</a></p>
`
},
 es:{
 id:"novidades",title:"Novedades",
 summary:"Oficina CAM 0.97.0 · Posprocesadores de Fusion compatibles, retracciones seguras y control de entradas y salidas.",
 html:`<h2 id="novidades-calculo">Usa un posprocesador .cps en tu máquina</h2>
<p>Importa un archivo .cps de confianza en la <a href="#pos-editor-cps">biblioteca de posprocesadores</a>. Conserva .ofpost para los perfiles editables. Prueba una recta, un arco y un cambio de herramienta en la vista previa antes de exportar.</p>
<p>Revisa los <a href="#pos-editor-cps-xyz">ajustes XYZ</a> de Estlcam, UCCNC, Mach3Mill y GRBL. Solo se ejecutan las funciones compatibles. El script escribe el programa NC y Oficina CAM lo comprueba sin modificarlo.</p>
<p>Elige la <a href="#pos-editor-retracoes">altura de seguridad</a> cuando esté disponible. Comprueba que el conjunto de la herramienta quede libre del material y las sujeciones. En el <a href="#gcode-estlcam">posprocesador nativo de Estlcam</a>, configura el formato de M6 y las salidas opcionales según la máquina.</p>
<h2 id="novidades-simulacao">Planifica la entrada y comprueba la salida</h2>
<p>Usa <a href="#operacoes-ligacoes">Enlaces</a> para ubicar entradas y salidas. En el desbaste 2D o 3D puedes terminar una cavidad antes de pasar a la siguiente. Comprueba los desplazamientos en la simulación.</p>
<p><a href="#furacao-escolher">Operaciones de agujeros</a> · <a href="#pos-operacoes">Posprocesadores nativos (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Comprueba G54 Z0 y A0 en 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.97.0" target="_blank" rel="noopener noreferrer">Descargas de escritorio · 0.97.0 ↗</a></p>
`
},
 fr:{
 id:"novidades",title:"Nouveautés",
 summary:"Oficina CAM 0.97.0 · Postprocesseurs Fusion compatibles, retraits sûrs et réglage des entrées et sorties.",
 html:`<h2 id="novidades-calculo">Utiliser un postprocesseur .cps sur votre machine</h2>
<p>Importez un fichier .cps de confiance dans la <a href="#pos-editor-cps">bibliothèque de postprocesseurs</a>. Gardez le format .ofpost pour les profils modifiables. Testez une droite, un arc et un changement d’outil dans l’aperçu avant l’exportation.</p>
<p>Vérifiez les <a href="#pos-editor-cps-xyz">réglages XYZ</a> pour Estlcam, UCCNC, Mach3Mill et GRBL. Seules les fonctions prises en charge peuvent s’exécuter. Le script écrit le programme CN et Oficina CAM vérifie le résultat sans le modifier.</p>
<p>Choisissez la <a href="#pos-editor-retracoes">hauteur de sécurité</a> si elle est disponible. Vérifiez le dégagement de l’outil et du porte-outil par rapport au brut et aux brides. Dans le <a href="#gcode-estlcam">postprocesseur natif Estlcam</a>, réglez le format M6 et les sorties selon la machine.</p>
<h2 id="novidades-simulacao">Préparer l’entrée et vérifier la sortie</h2>
<p>Placez les entrées et sorties dans <a href="#operacoes-ligacoes">Liaisons</a>. En ébauche 2D ou 3D, terminez une poche avant de passer à la suivante si elles sont éloignées. Vérifiez les déplacements dans la simulation.</p>
<p><a href="#furacao-escolher">Usinage des trous</a> · <a href="#pos-operacoes">Postprocesseurs natifs (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Vérifier G54 Z0 et A0 en 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.97.0" target="_blank" rel="noopener noreferrer">Téléchargements pour ordinateur · 0.97.0 ↗</a></p>
`
},
 de:{
 id:"novidades",title:"Neuigkeiten",
 summary:"Oficina CAM 0.97.0 · Kompatible Fusion-Postprozessoren, sichere Rückzüge und einstellbare An- und Abfahrbewegungen.",
 html:`<h2 id="novidades-calculo">Einen .cps-Postprozessor für Ihre Maschine verwenden</h2>
<p>Importieren Sie eine vertrauenswürdige .cps-Datei in die <a href="#pos-editor-cps">Postprozessorbibliothek</a>. Bearbeitbare Profile bleiben im Format .ofpost. Prüfen Sie vor dem Export eine Gerade, einen Bogen und einen Werkzeugwechsel in der Vorschau.</p>
<p>Prüfen Sie die <a href="#pos-editor-cps-xyz">XYZ-Einstellungen</a> für Estlcam, UCCNC, Mach3Mill und GRBL. Nur unterstützte Funktionen können ausgeführt werden. Das Skript schreibt das NC-Programm. Oficina CAM prüft die Ausgabe, ohne sie zu verändern.</p>
<p>Wählen Sie die <a href="#pos-editor-retracoes">Sicherheitshöhe</a>, sofern verfügbar. Prüfen Sie den Abstand von Werkzeug und Halter zum Rohteil und den Spannmitteln. Passen Sie im <a href="#gcode-estlcam">nativen Estlcam-Postprozessor</a> das M6-Format und die optionalen Ausgänge an Ihre Maschine an.</p>
<h2 id="novidades-simulacao">Anfahrt planen und Abfahrt prüfen</h2>
<p>Legen Sie unter <a href="#operacoes-ligacoes">Verbindungen</a> die Ein- und Austritte fest. Bei weit auseinanderliegenden Taschen können Sie beim 2D- und 3D-Schruppen jede Tasche einzeln fertigstellen. Prüfen Sie die Verfahrwege in der Simulation.</p>
<p><a href="#furacao-escolher">Bohrungsbearbeitung</a> · <a href="#pos-operacoes">Native Postprozessoren (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">G54 Z0 und A0 bei 3+1 prüfen</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.97.0" target="_blank" rel="noopener noreferrer">Desktop-Downloads · 0.97.0 ↗</a></p>
`
},
 it:{
 id:"novidades",title:"Novità",
 summary:"Oficina CAM 0.97.0 · Postprocessor Fusion compatibili, ritrazioni sicure e controllo degli ingressi e delle uscite.",
 html:`<h2 id="novidades-calculo">Usare un postprocessor .cps sulla propria macchina</h2>
<p>Importa un file .cps attendibile nella <a href="#pos-editor-cps">libreria dei postprocessor</a>. Mantieni il formato .ofpost per i profili modificabili. Prima di esportare, verifica una retta, un arco e un cambio utensile nell’anteprima.</p>
<p>Controlla le <a href="#pos-editor-cps-xyz">opzioni XYZ</a> per Estlcam, UCCNC, Mach3Mill e GRBL. Sono eseguibili solo le funzioni supportate. Lo script scrive il programma NC e Oficina CAM verifica il risultato senza modificarlo.</p>
<p>Scegli l’<a href="#pos-editor-retracoes">altezza di sicurezza</a> quando disponibile. Controlla la distanza di utensile e portautensile da grezzo e staffe. Nel <a href="#gcode-estlcam">postprocessor nativo Estlcam</a>, imposta il formato M6 e le uscite opzionali in base alla macchina.</p>
<h2 id="novidades-simulacao">Pianificare l’ingresso e controllare l’uscita</h2>
<p>Usa <a href="#operacoes-ligacoes">Collegamenti</a> per posizionare ingressi e uscite. Nella sgrossatura 2D o 3D puoi finire una tasca prima di passare alla successiva se sono distanti. Verifica gli spostamenti nella simulazione.</p>
<p><a href="#furacao-escolher">Lavorazione dei fori</a> · <a href="#pos-operacoes">Postprocessor nativi (DDCS Expert, FluidNC)</a> · <a href="#zeramento-a">Controlla G54 Z0 e A0 in 3+1</a></p>
<p><a href="https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.97.0" target="_blank" rel="noopener noreferrer">Download per desktop · 0.97.0 ↗</a></p>
`
}
};
