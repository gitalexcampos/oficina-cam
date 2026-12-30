// Les six éditions partagent les mêmes identifiants de section.
export const rotaryChapters=[
{
 id:'quatro-eixos',title:'Choisir le mode et préparer le brut',
 summary:'Une seule pièce et un axe rotatif (A ∥ X ou B ∥ Y). Choisissez si la pièce tourne entre les coupes ou pendant que la fraise travaille.',
 html:`
<p>Dans un projet vide, ouvrez le sélecteur d’usinage en haut à gauche, à côté de <strong>Ouvrir un projet</strong>. Choisissez le mode <strong>avant d’importer</strong>. Essayez d’abord le manche fourni en exemple. Il disparaît dès que vous importez votre pièce. Après l’importation, ouvrez un nouvel onglet de projet pour changer de mode.</p>
<table><thead><tr><th>Mode</th><th>Mouvements</th><th>Exemple d’usinage</th></tr></thead><tbody>
<tr><td><a href="#indexado">4 axes indexés</a> · 3+1</td><td>A tourne entre les positions. Les axes XYZ usinent avec A immobile.</td><td>Usiner des méplats ou percer plusieurs faces d’un même modèle 3D.</td></tr>
<tr><td><a href="#rotativo">4 axes rotatifs</a></td><td>X et A se déplacent ensemble. Z suit la surface si nécessaire. Y reste sur la ligne d’axe pendant la coupe.</td><td>Graver du texte sur un cylindre, usiner une carte de hauteur ou ébaucher et finir un manche.</td></tr>
</tbody></table>
<p>Le ruban dépend du fichier importé. En mode rotatif, un dessin vectoriel donne accès à Tracé cylindrique. Une carte de hauteur ouvre Relief cylindrique. Un modèle 3D permet l’ébauche et la finition. Pour disposer plusieurs modèles sur un même brut, utilisez trois axes.</p>
<p>Les nouvelles commandes <a href="#furacao-fresamento">Fraisage d’alésages</a>, Logements de vis, Fraisage de filets, Taraudage et <a href="#contorno-externo-chanfro">Chanfrein 2D</a> exigent un montage XYZ. Le perçage reste disponible en mode indexé. Le choix d’une commande quatre axes n’ajoute pas les opérations réservées à XYZ au ruban rotatif.</p>
<p>Sur <a href="#gcode-masso">MASSO G3</a>, utilisez G54 et un seul outil de T1 à T100 par fichier rotatif. Vérifiez le retrait de sécurité avant chaque indexation. La coupe simultanée exige G93 et une avance sur chaque bloc interpolé. Le changement géré par la commande et G81/G82 sont réservés à XYZ.</p>
<h2 id="quatro-maquina">Vérifier la machine et le bridage</h2>
<ol><li>Dans <a href="#maquinas">Machines</a>, choisissez A parallèle à X pour cet exemple. Les mesures fournies sont des exemples. Vérifiez la course angulaire, l’avance maximale et l’accélération. N’activez la rotation continue que si la machine le permet.</li>
<li>Indiquez le côté, le diamètre et la longueur du mandrin. Relevez le nombre de mors, leur ouverture, leur largeur, leur hauteur radiale, leur recouvrement axial et l’angle du premier mors à A0. Vérifiez le corps et le cône de la contre-pointe. Le choix du côté du mandrin ne change pas le sens de X.</li>
<li>Saisissez le diamètre et la longueur du porte-outil, la sortie d’outil et le diamètre de queue. Vérifiez la marge de sécurité et l’option <strong>Limiter l’usinage près du bridage</strong>. Examinez les exclusions en orange et les trous omis. Le contrôle ignore les composants non renseignés. Appliquez la machine au projet.</li></ol>
<h2 id="quatro-bloco">Orienter la pièce et définir le brut</h2>
<p>Alignez la longueur sur X dans <strong>Configuration → Orientation</strong>. Vérifiez quelle face est en haut à A0 et appliquez l’orientation. Faire pivoter la vue déplace seulement la caméra.</p>
{{screenshot:rotary-setup}}
<p>Pour l’indexage, ouvrez <strong>Brut</strong>. Saisissez la longueur totale en X et, selon la forme, le diamètre du cylindre ou la largeur Y et la hauteur Z du bloc rectangulaire. <strong>Centre Y</strong> et <strong>Centre Z</strong> situent le pivot par rapport au centre de la boîte englobante du modèle orienté. Pour une pièce centrée, laissez les deux valeurs à zéro. Vérifiez le rayon du dispositif de serrage, le dégagement radial et l’avance de A en degrés par minute. Appliquez le brut avant d’ajouter les opérations.</p>
<p>Pour la rotation continue, utilisez un cylindre. Vérifiez ses dimensions dans <strong>Passes</strong> pour le tracé ou dans <strong>Géométrie → Montage et brut</strong> pour les surfaces. Le centre X et la phase angulaire positionnent le motif. Les décalages d’axe ΔY et ΔZ situent l’axe de rotation dans un modèle 3D. Ces réglages laissent inchangée l’origine pièce sur la machine.</p>
<aside class="warning">L’usinage quatre axes est expérimental. Mesurez le montage réel. Un barreau carré de 36 × 36 mm balaie un rayon d’environ 25,46 mm en tournant, alors que sa face supérieure à A0 se trouve à seulement 18 mm de l’axe. Tenez compte des mors saillants, du dégagement et de la course disponible en Z.</aside>
<p>Ensuite, <a href="#zeramento-a">réglez G54 et définissez A0</a> avant de vérifier le programme.</p>`
},
{
 id:'zeramento-a',title:'Régler G54 et A0',
 summary:'Les deux modes quatre axes placent l’origine à mi-longueur du brut, sur l’axe de rotation. Réglez le décalage d’origine sur la commande. Oficina CAM calcule les coordonnées sans régler le zéro de la machine.',
 html:`
<h2 id="zero-referencia">Repérer l’origine sans usiner</h2>
<p>Prenez la longueur totale du brut, réserves aux deux extrémités comprises. Le manche d’exemple mesure 80 mm dans un brut de 124 mm. Le brut s’étend de X−62 à X+62 et le modèle de X−40 à X+40. Y0 et Z0 correspondent à l’axe physique de rotation.</p>
{{rotary-zero}}
<h2 id="zero-procedimento">Exemple avec un cylindre Ø36 × 124 mm</h2>
<ol>
<li><strong>Préparer la machine.</strong> Effectuez la prise d’origine machine selon les instructions du constructeur. Sélectionnez le décalage d’origine G54 prévu et vérifiez que la commande travaille en millimètres. Serrez le brut, arrêtez la broche et dégagez la fraise. Vérifiez le diamètre réel et le faux-rond sur une surface régulière et concentrique. Si le brut est irrégulier, utilisez une barre étalon calibrée.</li>
<li><strong>X0 · à mi-distance des faces d’extrémité.</strong> Repérez les deux faces avec un palpeur adapté ou une référence connue du montage. Corrigez le rayon du palpeur. Le milieu donne X0. À l’extrémité droite, la coordonnée pièce vaut +62 mm, même si l’autre extrémité est en partie engagée dans le mandrin.</li>
<li><strong>Y0 · à l’aplomb de l’axe.</strong> Palpez les deux côtés opposés d’un cylindre concentrique à la même hauteur. Prenez la moyenne des mesures corrigées. Recommencez à une seconde position en X pour détecter un défaut d’alignement. Rectifiez le montage si la ligne d’axe se décale.</li>
<li><strong>Z0 · à hauteur d’axe.</strong> À Y0, le sommet est situé un rayon au-dessus de l’axe. En prenant la pointe réelle de l’outil comme référence, le contact au sommet doit donner <strong>Z+18 mm</strong> dans G54. Sur une cale de 2 mm posée au sommet, vous devez lire <strong>Z+20 mm</strong>. Ne comptez qu’une fois la correction de la cale ou du palpeur. Ce sont les lectures attendues. Les valeurs à saisir dans les registres de décalage dépendent de la commande.</li>
<li><strong>A0 · référence angulaire.</strong> Alignez un repère ou une face de référence sur le haut de la pièce affiché à A0 dans la FAO. Définissez cette position comme A0 pièce selon le manuel de la commande. Avant toute rotation, retirez l’outil au-delà de l’enveloppe de rotation complète. Dans le sens standard, +90° amène le côté +Y en haut. Comparez le sens réel avec l’aperçu. En cas d’écart, vérifiez <strong>Inverser le sens de rotation de l’axe A</strong> et recalculez.</li>
</ol>
<aside class="warning">N’amenez jamais l’outil à Z0 pour vérifier le centre. Ce point se trouve dans la matière. Régler Z0 au sommet de ce cylindre décalerait le programme de 18 mm. Sur un brut rectangulaire ou excentré, mesurez l’axe réel à partir d’une référence connue au lieu d’utiliser la demi-hauteur du brut.</aside>
<h2 id="zero-conferir">Vérifier les lectures et les premiers mouvements</h2>
<p>Pour un tracé cylindrique de 0,5 mm de profondeur sur ce brut, la coupe doit se faire à <strong>Z+17,5 mm</strong>, avec Y0. Ce contrôle concerne un trait de profondeur constante. Un parcours de finition compensé varie avec la surface et la fraise. Les hauteurs de contact ci-dessus ne garantissent aucun dégagement pour le retrait.</p>
<p>Retirez la cale et le palpeur. Dans l’aperçu du programme CN, examinez le premier retrait, le positionnement X/Y, le sens de A et les limites de course. Vérifiez les dégagements selon la procédure d’essai à vide de votre commande. Gardez les mêmes G54 et A0 sur toutes les faces. Après un changement d’outil, vérifiez la nouvelle pointe par rapport au même axe et suivez la <a href="#gcode">procédure de changement du postprocesseur</a>.</p>`
},
{
 id:'indexado',title:'Usinage indexé · 3+1',
 summary:'Usinez le manche d’exemple à 0°, 90°, 180° et 270°. Chaque angle donne une opération modifiable séparément.',
 html:`
<h2 id="indexado-escolher">Choisir une opération à angle fixe</h2>
<p>Commencez en <a href="#quatro-eixos">4 axes indexés</a> et vérifiez <a href="#zeramento-a">G54 et A0</a>. Choisissez <a href="#faceamento">Surfaçage</a>, <a href="#desbaste-2d">Ébauche 2D</a>, <a href="#contorno-externo">Contour 2D</a>, <a href="#adaptativo-3d">Ébauche 3D</a>, <a href="#paralelo-3d">Parallèle 3D</a>, <a href="#contorno-3d-z">Contour 3D par niveaux Z</a>, <a href="#crista-constante">Crête constante</a> ou <a href="#furacao">Perçage</a>. Une seule opération Parallèle 3D à A0 usine uniquement le côté exposé.</p>
<h2 id="indexado-lote">Calculer quatre positions ensemble</h2>
<ol><li>Choisissez A0, ouvrez <strong>Ébauche 3D</strong> et vérifiez la fraise et les passes. Dans <strong>Géométrie</strong>, utilisez le brut ou la silhouette. Sélectionnez l’angle avant de désigner la géométrie.</li>
<li>Activez <strong>Calculer plusieurs positions de A</strong>. L’angle actuel vient en premier. Choisissez 90°, 180° et 270° dans l’ordre de coupe. Validez un angle saisi avec <strong>+ Ajouter</strong>.</li>
<li>Dans <strong>Hauteurs</strong>, vérifiez la hauteur de sécurité et les deux réserves mesurées depuis les extrémités du brut vers l’intérieur. Le brut d’exemple de 124 mm laisse au moins 22 mm de chaque côté du modèle de 80 mm. Le tranchant doit rester dans ces limites. Augmentez les réserves si le maintien de la pièce l’exige.</li>
<li>Calculez, examinez les résultats et choisissez <strong>+ Ajouter 4 opérations</strong>. Pour la finition, recommencez avec Parallèle 3D et la fraise adaptée. Contrôlez les huit opérations dans l’arborescence avant de simuler.</li></ol>
{{screenshot:rotary-index}}
<p>Pour répéter une opération existante, ne cochez qu’elle et utilisez <strong>Répéter sur A</strong>. Quatre positions espacées de 90° incluent l’original. Recalculez les copies. Le programme accepte jusqu’à 20 opérations. Pour les calculs groupés, utilisez le brut, les silhouettes sans attaches ou des perçages manuels. Sélectionnez les faces, poches et autres zones locales séparément pour chaque angle.</p>
<h2 id="indexado-limites">Vérifier le maintien et l’indexage</h2>
<p>En usinage rotatif simultané, si un tour complet manque de surface, le calcul local peut utiliser des bandes longitudinales avec rotation uniquement à Z de sécurité. Utiliser une opération isolée sur un tour complet et vérifier les zones inaccessibles. Pas de reprise de matière. Avant la finition, vérifier que l’ébauche a préservé les appuis. Le contrôle part du cylindre nominal et exige une longueur de coupe suffisante au point le plus profond.</p>
<p>Par défaut, la coupe s’arrête à G54 Z0. Seules les nouvelles opérations 3+1 acceptent une limite basse personnalisée négative. Renseignez les dimensions réelles du mandrin, des mors, de la queue et du porte-outil et vérifiez la longueur de coupe. La continuité du brut simulé ne prouve pas sa résistance. La pénétration dans le martyr est indisponible. Programmez la face opposée pour l’atteindre. En 3+1, la hauteur de l’opération précédente et la reprise de matière restante sont indisponibles. La simulation cumule les enlèvements entre les positions sélectionnées, même si chaque parcours est calculé à angle fixe.</p>
<p>Lancez <strong>Simuler la sélection</strong>. Utilisez le groupe de coupe pour vérifier le retrait, la rotation et l’entrée suivante. Les opérations consécutives au même angle partagent cette position. Contrôlez les angles absolus dans l’ordre de l’arborescence et le Z de sécurité commun. Examinez la matière restante près des mors, de la contre-pointe et du centre. Résolvez chaque alerte de collision avant l’export.</p>
<h2 id="indexado-ddcs">DDCS 4.1 et Expert · préparer l’indexage</h2>
<p>Dans <strong>Machine → Quatrième axe rotatif · A / B → DDCS 4.1 / Expert · 3+1</strong>, choisissez la lettre A ou B configurée sur la commande. Seule l’adresse dans le fichier change. Définissez le montage physique séparément. Ces deux post-processeurs indexent la pièce entre les coupes et maintiennent l’axe rotatif immobile pendant la coupe XYZ. Les coupes XYZ entre les indexages acceptent les <a href="#gcode-ddcs-r">arcs XY avec R</a>. Ces profils ne permettent pas la coupe simultanée avec G93.</p>
<p>Vérifiez la machine et la version du micrologiciel avant de confirmer les réglages pour l’aperçu ou l’exportation.</p>
<ul><li>Vérifiez que l’axe est indépendant, réglé en degrés et qu’il n’est affecté ni à un moteur esclave ni à la broche. Vérifiez l’origine physique de travail à 0° et comparez le sens de rotation avec l’aperçu. Utilisez des angles absolus cumulés sans remise à zéro cyclique.</li>
<li>Vérifiez qu’une rotation isolée en G1 respecte l’avance F programmée en °/min. Contrôlez les limites de vitesse, l’interpolation en G0 et l’absence de retour automatique à M30.</li></ul>
<table><thead><tr><th>DDCS</th><th>Contrôles sur la commande</th></tr></thead><tbody>
<tr><td>4.1</td><td>Vérifiez l’affectation #033–035, le mode cyclique #036 désactivé et la lettre #039. Contrôlez le canal de la servobroche en #188–189. Vérifiez la sélection du programme en #101, la protection #117 et l’interpolation en #120.</td></tr>
<tr><td>Expert</td><td>Contrôlez la lettre #443 et le type rotatif #449 du quatrième axe, l’étalonnage #9 et l’affectation #488–492 si disponible. Vérifiez les réglages de broche #79–80, #60 sur G Code, Ignore F désactivé, #72 en interpolation, la limite #222 et #230 sur No Action.</td></tr>
</tbody></table>
<aside class="warning">L’attente supplémentaire après M5 avant l’indexage vaut par défaut 0 ms. La stabilisation après rotation vaut par défaut 1 ms. Réglez chaque délai jusqu’à 60 000 ms selon le montage. Les temporisations ne détectent ni l’arrêt de la broche ni le verrouillage de l’axe. Vérifiez l’arrêt, le serrage et le dégagement réel avant d’usiner.</aside>`
},
{
 id:'rotativo',title:'Opérations en rotation continue',
 summary:'Choisissez l’opération selon le fichier importé. La commande doit gérer les mouvements coordonnés avec A ou B en degrés et l’avance en temps inverse G93.',
 html:`
<h2 id="rotativo-trace">Tracé cylindrique · dessins et texte</h2>
<p>En <strong>4 axes rotatifs</strong>, ouvrez un DXF ou SVG ou utilisez le lettrage à trait unique de <strong>Tracé cylindrique</strong>. Convertissez les autres polices en chemins avant l’importation. Vérifiez le cylindre dans Passes et sélectionnez les traits dans Géométrie. X suit la longueur de la pièce. La dimension Y du dessin s’enroule à l’échelle d’origine. Un dessin couvrant un quart de la circonférence s’étend sur 90°.</p>
<p>Utilisez Centre X et Centre A pour placer le dessin. La hauteur sélectionnée doit tenir sur un tour (π × diamètre). Vérifiez la profondeur, la largeur réelle du sillon et les réserves aux extrémités. Examinez l’enroulement et les déplacements entre les traits séparés. Utilisez un projet distinct pour cette opération.</p>
<h2 id="rotativo-relevo">Relief cylindrique · PNG ou JPG</h2>
<p>Ouvrez une carte de hauteur dans <strong>Relief 3D</strong>. Vérifiez le recadrage et l’échelle, créez le relief et choisissez <strong>Relief cylindrique</strong>. Gardez la carte à plat, sans inclinaison. La largeur suit X et la hauteur couvre un tour complet. Le point le plus haut reste au rayon extérieur. La hauteur radiale règle le retrait du point le plus bas. La base plane est ignorée.</p>
<p>Réglez la phase angulaire pour placer le milieu de l’image. Ses bords supérieur et inférieur se rejoignent sur le côté opposé. Si l’application ajuste des bords inégaux, inspectez le raccord. Une image répétitive aux bords concordants donne une jonction plus nette.</p>
<h2 id="rotativo-desbaste">Ébauche rotative 3D et matière restante</h2>
<ol><li>Importez un seul modèle 3D, alignez sa longueur sur X et vérifiez le cylindre et l’axe. Dans <strong>Ébauche rotative 3D</strong>, choisissez une fraise plate ou sphérique. Réglez la profondeur de passe radiale, le pas maximal et la surépaisseur à laisser. Calculez et ajoutez l’opération.</li>
<li>Pour reprendre avec une fraise plus petite, ajoutez une ébauche et cochez <strong>Utiliser le brut restant cumulé</strong>. Seuls les passages à vide vérifiés sont omis. Conservez toutes les ébauches précédentes sélectionnées dans leur ordre initial. Après modification d’une coupe antérieure, recalculez les opérations dépendantes.</li>
<li>Ouvrez <strong>Finition rotative continue</strong>. Vérifiez la surépaisseur maximale avant finition. Si l’estimation est trop élevée, refaites une ébauche ou utilisez <strong>Retirer l’excédent avant finition</strong> pour des passes préliminaires avec la même fraise de finition. Vérifiez sa capacité d’entrée en matière. La finition conserve toutes ses passes.</li></ol>
<h2 id="rotativo-acabamento">Finir le manche ou le relief</h2>
<p>Utilisez une fraise sphérique ou conique à bout sphérique comme T3. Vérifiez le diamètre de pointe, l’angle du cône par côté, la longueur de coupe et le dégagement du porte-outil. Sans historique d’ébauche, ne confirmez <strong>Pièce prête pour la finition</strong> qu’après avoir vérifié la surépaisseur réelle. La couche unique de finition suppose une pièce préparée, tandis que la simulation part d’un cylindre plein.</p>
<table><thead><tr><th>Stratégie</th><th>Mouvement de l’outil</th></tr></thead><tbody>
<tr><td>Longitudinale</td><td>Suivre X, puis avancer en A pour la passe suivante.</td></tr>
<tr><td>Circulaire</td><td>Suivre la circonférence ou l’arc choisi, puis avancer en X.</td></tr>
<tr><td>Spirale continue</td><td>Avancer en X pendant la rotation de A. Nécessite des bandes à 360° et des tours cumulés sans remise à zéro angulaire.</td></tr></tbody></table>
<p>Vérifiez le pas maximal, la crête cible et la tolérance. La crête fixe un espacement nominal à la pointe sphérique. Pente et accessibilité influencent la finition. Si une surface radiale manque, vérifiez le maillage et l’axe. Examinez les extrémités omises. De la matière peut subsister dans les contre-dépouilles.</p>
{{screenshot:rotary-cut}}
<h2 id="rotativo-regioes">Limiter la zone de coupe</h2>
<p>Dans <strong>Géométrie → Régions rotatives</strong>, choisissez une bande à 360° ou un secteur angulaire. Saisissez les limites X, l’angle A initial et l’étendue angulaire, ou désignez deux points sur la pièce. L’arc le plus court est sélectionné en premier. Utilisez <strong>Autre arc</strong> pour changer de côté. Vérifiez la vue développée. Séparez les zones et prévoyez une largeur supérieure à celle de la fraise. Toute la largeur de l’outil reste dans les limites, ce qui peut laisser de la matière aux bords. Pour un secteur, choisissez des passes circulaires ou longitudinales.</p>
<h2 id="rotativo-saida">Simuler et post-traiter</h2>
<p>Vérifiez <a href="#zeramento-a">G54 et A0</a>, le dégagement, les réserves d’extrémité et le parcours avec le porte-outil visible. Contrôlez la course sur plusieurs tours et le passage des câbles. Vérifiez les retraits, le raccord, la matière restante et les pauses. Choisissez un <a href="#gcode">postprocesseur compatible G93</a>. Dans chaque bloc de coupe en temps inverse, F représente l’inverse de la durée du mouvement exprimée en minutes. Une interprétation en mm/min modifierait le mouvement.</p>`
}
];
