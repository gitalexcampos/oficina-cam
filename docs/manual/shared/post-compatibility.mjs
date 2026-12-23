import {operationNotes} from './post-operation-notes.mjs';
import {postProcessors,supportsInchOutput} from '../../../src/postprocessors/post-processors.js';
import {helixPostEnabled} from '../../../src/cam/helix.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {nativeRetractMethods} from '../../../src/postprocessors/safe-retract.js';
import {retractText} from '../../../src/i18n/retract-text.js';

// Group related controllers for comparison. Keep one set of capability rules for
// all translations. These flags describe the bundled writers, not CNC firmware.
const ids=['mach3','mach4','linuxcnc','grbl','fluidnc','ddcs31','ddcs41','ddcsexpert','estlcam','masso'];
const posts=ids.map(id=>postProcessors.find(post=>post.id===id));
if(posts.length!==postProcessors.length||posts.some(post=>!post))throw Error('Update the manual compatibility tables for the native posts');
const supported=()=>true,none=()=>false;
const only=(...keys)=>p=>keys.includes(p.id);
const except=(...keys)=>p=>!keys.includes(p.id);
const xyzModes=except('estlcam'),exactMode=only('mach3','mach4','linuxcnc');
const ijk=p=>helixPostEnabled(p.id);
const lateral=except('estlcam','masso');
const protectedExit=p=>p.id==='estlcam'?'M00':lateral(p);
const languages=['pt','en','es','de','it','fr','tr'];
export function phrases(lang){
 const index=languages.indexOf(lang);
 return text=>{
  const parts=text.split('|');
  if(parts.length!==languages.length||!parts[index])throw Error('Missing post reference translation: '+text);
  return parts[index];
 };
}
export function postGroup(lang){
 return phrases(lang)('Pós-processadores|Post-processors|Posprocesadores|Postprozessoren|Post-processori|Post-processeurs|Son işlemciler');
}
function matrix(lang,id,label,rows){
 const l=phrases(lang);
 const yes=l('Sim|Yes|Sí|Ja|Sì|Oui|Evet'),no=l('Não|No|No|Nein|No|Non|Hayır');
 const limited=l('Com condições|Conditional|Con condiciones|Bedingt|Con condizioni|Sous conditions|Koşullu');
 const controller=translateText('Controlador',lang);
 const select='<label class="post-filter">'+controller+'<select data-post-filter aria-controls="'+id+'"><option value="">'+l('Comparar todos|Compare all|Comparar todos|Alle vergleichen|Confronta tutti|Tout comparer|Tümünü karşılaştır')+'</option>'+
  posts.map(p=>'<option value="'+p.id+'">'+p.name+' (.'+p.extension+')</option>').join('')+'</select></label>';
 const legend='<div class="post-key"><span><b class="post-ok">✓</b> '+yes+'</span><span><b class="post-maybe">◐</b> '+limited+'</span><span><b class="post-no">—</b> '+no+'</span></div>';
 const headings=posts.map(p=>'<th scope="col" data-controller="'+p.id+'">'+p.name.replace(' ','<br>')+'</th>').join('');
 const body=rows.map(([key,name,rule=supported,details])=>{
  const head=details?'<a href="#'+details+'">'+name+'</a>':name;
  const cells=posts.map(p=>{
   const value=rule(p),[style,symbol,description]=value===true?['ok','✓',yes]:!value?['no','—',no]:['maybe',value===1?'◐':value,limited];
   const text=p.name+' · '+description+(typeof value==='string'?' · '+value:'');
   const mark='<b class="post-'+style+'" aria-hidden="true">'+symbol+'</b>';
   const content=details&&style==='maybe'?'<a aria-label="'+text+'" href="#'+details+'">'+mark+'</a>':mark;
   return '<td data-controller="'+p.id+'" title="'+text+'" aria-label="'+text+'">'+content+'</td>';
  }).join('');
  return '<tr data-feature="'+key+'"><th scope="row">'+head+'</th>'+cells+'</tr>';
 }).join('');
 return '<div class="post-controls">'+select+legend+'</div><table class="post-matrix" id="'+id+'" aria-label="'+label+'"><thead><tr><th scope="col">'+label+'</th>'+headings+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function gcodeRows(l,lang){
 const arcs='pos-arcos',modes='pos-movimento',cycles='pos-ciclos',tools='pos-trocas';
 const mach=only('mach3','mach4');
 return [
  ['rapid','G0 / G1 · '+l('Rápido e avanço|Rapid and feed|Rápido y avance|Eilgang und Vorschub|Rapido e avanzamento|Rapide et avance|Hızlı ve ilerlemeli hareket')],
  ['units','G21 / G90 · mm, XYZ',xyzModes,modes],
  ['inch','G20 · in, XYZ',p=>p.id==='estlcam'?false:p.id==='ddcs31'?'F mm/min':supportsInchOutput(p),'unidades-pos'],
  ['inchOutput','in · '+l('Saída XYZ|XYZ output|Salida XYZ|XYZ-Ausgabe|Uscita XYZ|Sortie XYZ|XYZ çıkışı'),p=>['estlcam','ddcs31'].includes(p.id)?1:supportsInchOutput(p),'unidades-pos'],
  ['g94','G94 · mm/min',except('ddcs41','ddcsexpert','estlcam'),modes],
  ['inchFeed','G94 · in/min',p=>supportsInchOutput(p)&&p.id!=='estlcam'&&p.id!=='ddcs31','unidades-pos'],
  ['g93','G93 · '+l('Tempo inverso|Inverse time|Tiempo inverso|Inverse Zeit|Tempo inverso|Temps inverse|Ters zaman'),p=>p.inverseTime?1:false,'pos-rotacao'],
  ['zero','G10 / G92 · '+l('Definir zero|Set zero|Definir cero|Nullpunkt setzen|Imposta zero|Définir le zéro|Sıfır ayarı'),none,modes],
  ['wcs','G54–G59 · '+l('Origens XYZ|XYZ offsets|Orígenes XYZ|XYZ-Nullpunkte|Origini XYZ|Origines XYZ|XYZ sıfırları'),xyzModes,modes],
  ['extended','G59.1–G59.3 · '+l('Origens extras|Extra offsets|Orígenes extra|Zusatznullpunkte|Origini extra|Origines étendues|Ek sıfırlar'),p=>p.extendedOffsets?1:false,modes],
  ['g17','G17 · XY',xyzModes,arcs],
  ['vertical','G18 / G19 · XZ / YZ',p=>p.id!=='estlcam'&&ijk(p),arcs],
  ['ij','G2 / G3 · XY (IJ)',p=>p.id==='estlcam'?1:ijk(p),arcs],
  ['radius','G2 / G3 · XY (R)',p=>p.ddcsIndexed?1:false,arcs],
  ['helix','G2 / G3 · XY + Z · '+l('Hélice|Helix|Hélice|Helix|Elica|Hélice|Helis'),ijk,arcs],
  ['center','G91.1 · IJK',p=>p.id==='mach3'?1:!p.ddcs&&xyzModes(p)&&p.id!=='masso',arcs],
  ['g4','G4 / G04 · P · '+l('Espera|Dwell|Pausa|Verweilzeit|Sosta|Temporisation|Bekleme'),p=>!xyzModes(p)?false:p.ddcs||p.id==='masso'?'ms':p.id==='mach3'?'s/ms':'s',cycles],
  ['g64','G64 · '+l('Contínuo|Continuous|Continuo|Bahnsteuerung|Continuo|Continu|Sürekli hareket'),p=>p.id==='linuxcnc'?'P Q':mach(p),modes],
  ['g61','G61 · '+l('Trajetória exata|Exact path|Trayectoria exacta|Genaues Fahren|Percorso esatto|Trajet exact|Kesin yol'),exactMode,modes],
  ['g53',retractText('machineZ',lang),p=>nativeRetractMethods(p.id).includes('G53')?1:false,'pos-editor-retracoes'],
  ['g28',retractText('storedZ',lang),p=>nativeRetractMethods(p.id).includes('G28')?1:false,'pos-editor-retracoes'],
  ['g611','G61.1 · '+l('Parada exata|Exact stop|Parada exacta|Genauhalt|Arresto esatto|Arrêt exact|Tam duruş'),p=>p.id==='linuxcnc'?1:false,modes],
  ['tap','G33.1 · K · '+l('Macho|Rigid tapping|Macho|Gewindebohren|Maschiatura|Taraudage|Rijit kılavuz çekme'),p=>p.id==='linuxcnc'?1:false,cycles],
  ['drill','G98 · G81 / G82 · '+l('Furação|Drilling|Taladrado|Bohren|Foratura|Perçage|Delik delme'),p=>p.id==='masso'?1:false,cycles],
  ['noCycle','G83 / G84 · '+l('Ciclos fixos|Canned cycles|Ciclos fijos|Festzyklen|Cicli fissi|Cycles fixes|Hazır çevrimler'),none,cycles],
  ['cancelCycle','G80 · '+l('Cancela ciclo|Cancel cycle|Cancela ciclo|Zyklus aus|Annulla ciclo|Fin de cycle|Çevrim iptali'),p=>!p.ddcs&&xyzModes(p),cycles],
  ['g40','G40 · '+l('Cancela raio|Cancel radius comp.|Cancela radio|Radiuskorrektur aus|Annulla comp. raggio|Annule corr. rayon|Yarıçap telafisini iptal et'),except('ddcs31','ddcs41','estlcam'),tools],
  ['comp','G41 / G42 · '+l('Corrige raio|Radius comp.|Compensa radio|Radiuskorrektur|Comp. raggio|Corr. rayon|Yarıçap telafisi'),none,tools],
  ['length','G43 · H · '+l('Comprimento|Tool length|Longitud|Werkzeuglänge|Lunghezza|Longueur|Takım boyu'),p=>p.id==='linuxcnc'?1:false,tools],
  ['g49','G49 · '+l('Cancela comprimento|Cancel length comp.|Cancela longitud|Längenkorrektur aus|Annulla comp. lunghezza|Annule corr. longueur|Boy telafisini iptal et'),p=>['linuxcnc','fluidnc'].includes(p.id)?1:except('estlcam','masso','ddcs31')(p),tools],
  ['g97','G97 · '+l('Rotação em rpm|Speed in rpm|Velocidad en rpm|Drehzahl in U/min|Velocità in giri/min|Vitesse en tr/min|Devir (dev/dk)'),only('mach4','linuxcnc')],
  ['spindle','S · M3 / M5 · '+l('Giro e parada|Start and stop|Giro y parada|Start und Stopp|Avvio e arresto|Marche et arrêt|Başlatma ve durdurma')],
  ['reverse','M4 · '+l('Anti-horário|Counterclockwise|Antihorario|Linkslauf|Antiorario|Antihoraire|Saat yönünün tersi'),p=>p.id==='linuxcnc'?1:false,cycles],
  ['coolant','M7 / M8 / M9 · '+l('Refrigeração|Coolant|Refrigeración|Kühlmittel|Refrigerante|Arrosage|Soğutma'),p=>p.id==='estlcam'?'M8/9':p.coolant?1:false,tools],
  ['output2','M10 / M11 · '+l('Saída 2|Output 2|Salida 2|Ausgang 2|Uscita 2|Sortie 2|Çıkış 2'),p=>p.id==='estlcam'?1:false,'gcode-estlcam'],
  ['rpmPause','M00 · '+l('Ajustar RPM|Set RPM|Ajustar RPM|Drehzahl einstellen|Impostare i giri|Régler le régime|Devir ayarı'),p=>p.id==='estlcam'?1:false,'gcode-estlcam'],
  ['manual','M0 · '+l('Troca manual|Manual change|Cambio manual|Manueller Wechsel|Cambio manuale|Changement manuel|Elle değişim'),p=>p.manualPause?1:false,tools],
  ['change','M6 · '+l('Troca|Tool change|Cambio|Wechsel|Cambio|Changement|Takım değiştirme'),p=>p.id==='estlcam'?'M6':p.supportsToolChanges||p.controllerTools?1:false,tools],
  ['pause','M0 · '+l('Entre configurações|Between setups|Entre configuraciones|Zwischen Aufspannungen|Tra piazzamenti|Entre montages|Kurulumlar arası'),xyzModes,tools],
  ['exit','M00 · '+l('Saída do canal|Slot exit|Salida de la ranura|Nutauslauf|Uscita dalla cava|Sortie de rainure|Kanal çıkışı'),p=>p.id==='estlcam'?1:false,'pos-canais'],
  ['end','M30 · '+l('Fim|End|Fin|Ende|Fine|Fin|Son'),except('linuxcnc','estlcam'),tools],
  ['endLinux','M2 · '+l('Fim|End|Fin|Ende|Fine|Fin|Son'),only('linuxcnc'),tools]
 ];
}

function operationRows(l,lang){
 const t=name=>translateText(name,lang);
 const drill='pos-furos',slots='pos-canais',rough='pos-desbastes',rotary='pos-rotacao';
 const helix=p=>ijk(p)?true:'G1';
 const adaptive=p=>lateral(p)?true:1;
 return [
  ['face',t('Faceamento')],
  ['contours2d',t('Desbaste 2D')],
  ['adaptive2d',l('Adaptativo 2D|2D Adaptive|Adaptativo 2D|Adaptiv 2D|Adattivo 2D|Adaptatif 2D|2B adaptif'),adaptive,rough],
  ['profile2d',t('Contorno 2D')],
  ['chamfer',t('Chanfro 2D')],
  ['adaptive3d',t('Desbaste 3D')],
  ['engagement3d',l('Adaptativo 3D|3D Adaptive|Adaptativo 3D|Adaptiv 3D|Adattivo 3D|Adaptatif 3D|3B adaptif'),adaptive,rough],
  ['trochoidal',l('Trocoidal / automático|Trochoidal / auto|Trocoidal / automático|Trochoidal / automatisch|Trocoidale / automatico|Trochoïdal / automatique|Trokoidal / otomatik'),adaptive,rough],
  ['parallel',t('Paralelo 3D')],
  ['zContour',t('Contorno 3D em Z')],
  ['scallop',t('Crista Constante')],
  ['vcarve',t('Entalhe em V')],
  ['photo','Photo V-Carve'],
  ['trace',t('Gravação em Linha')],
  ['drill',t('Furação')+' · '+l('simples|simple|simple|einfach|semplice|simple|basit'),supported,drill],
  ['peck',t('Furação profunda'),supported,drill],
  ['chipBreak',t('Quebra de cavaco'),supported,drill],
  ['dwell',l('Pausa no fundo|Bottom dwell|Pausa en el fondo|Verweilzeit am Grund|Sosta sul fondo|Temporisation au fond|Dipte bekleme'),p=>p.id==='mach3'?1:xyzModes(p),drill],
  ['center',l('Centro / escareamento|Spotting / countersinking|Centrado / avellanado|Zentrieren / Senken|Centratura / svasatura|Pointage / fraisurage|Puntalama / havşa açma'),supported,drill],
  ['ream',l('Alargamento|Reaming|Escariado|Reiben|Alesatura|Alésage à l’alésoir|Raybalama'),supported,drill],
  ['bore',t('Fresamento de furos'),helix,drill],
  ['screwSeat',t('Alojamentos de parafusos'),helix,drill],
  ['thread',t('Rosqueamento com fresa'),helix,drill],
  ['tap',t('Rosqueamento com macho'),p=>p.id==='linuxcnc'?1:false,drill],
  ['dovetail',t('Rabo de andorinha'),protectedExit,slots],
  ['undercut',t('Canal T')+' / Keyhole',protectedExit,slots],
  ['form',t('Perfil personalizado')+' · '+l('lateral|lateral|lateral|seitlich|laterale|latéral|yandan'),protectedExit,slots],
  ['male',l('Encaixe macho com pré-desbaste|Male joint with pre-roughing|Ensamble macho con desbaste previo|Zapfen mit Vorschruppen|Incastro maschio con pre-sgrossatura|Tenon avec pré-ébauche|Ön kaba işlemeli erkek geçme'),p=>p.id==='estlcam'?'M6':lateral(p)&&(p.supportsToolChanges||p.manualPause)?1:false,slots],
  ['indexed',l('Indexado 3+1|3+1 indexed|Indexado 3+1|Indexiert 3+1|Indicizzato 3+1|Indexé 3+1|3+1 indeksli'),p=>p.indexed?1:false,rotary],
  ...[
   ['rough',l('Desbaste rotativo|Rotary roughing|Desbaste rotativo|Rotationsschruppen|Sgrossatura rotativa|Ébauche rotative|Döner eksende kaba işleme')],
   ['model',l('Acabamento rotativo|Rotary finishing|Acabado rotativo|Rotationsschlichten|Finitura rotativa|Finition rotative|Döner eksende finiş')],
   ['relief',l('Relevo rotativo|Rotary relief|Relieve rotativo|Rotationsrelief|Rilievo rotativo|Relief rotatif|Döner eksende kabartma')],
   ['trace',l('Trace cilíndrico|Cylindrical trace|Grabado cilíndrico|Zylindrische Gravur|Tracciatura cilindrica|Gravure cylindrique|Silindirik çizgi kazıma')]
  ].map(([k,v])=>['rotary-'+k,v,p=>p.inverseTime?'G93':false,rotary])
 ];
}
function codePage(lang,l){
 const title=l('G-codes por controlador|G-codes by controller|Códigos G por controlador|G-Codes je Steuerung|Codici G per controllo|Codes G par commande|Kontrol ünitesine göre G kodları');
 const summary=l('Veja quais comandos o Oficina CAM pode gravar no arquivo NC com cada um dos dez pós nativos. A tabela descreve a saída do aplicativo. O firmware da sua máquina pode oferecer outros recursos.|Check which commands each of the ten built-in posts can write to an NC file. This table describes the output of Oficina CAM. Your firmware may offer other features.|Consulte qué comandos puede escribir cada uno de los diez posprocesadores nativos en el archivo NC. La tabla describe la salida de Oficina CAM. Su firmware puede ofrecer otras funciones.|Die Tabelle zeigt, welche Befehle die zehn integrierten Postprozessoren in NC-Dateien schreiben können. Die Firmware Ihrer Maschine kann weitere Funktionen bieten.|Verifica quali comandi i dieci post-processori nativi possono scrivere nel file NC. La tabella descrive l’uscita di Oficina CAM. Il firmware della macchina può offrire altre funzioni.|Retrouvez les commandes que chacun des dix post-processeurs intégrés peut écrire dans le fichier CN. Le micrologiciel de votre machine peut proposer d’autres fonctions.|On yerleşik son işlemcinin NC dosyasına yazabildiği komutları karşılaştırın. Tablo Oficina CAM çıktısını gösterir. Tezgâh yazılımınız başka özellikleri de destekleyebilir.');
 const html='<p>'+l('Escolha um controlador para isolar sua coluna. Clique em um comando destacado para ler as condições. Um traço indica que o pós não emite aquele comando. Confira também a <a href="#pos-operacoes">tabela de operações</a>.|Choose a controller to isolate its column. Follow a linked command for details. A dash means the post does not emit that command. See also the <a href="#pos-operacoes">operation table</a>.|Elija un controlador para aislar su columna. Pulse un comando enlazado para consultar las condiciones. Un guion indica que el posprocesador no emite ese comando. Vea también la <a href="#pos-operacoes">tabla de operaciones</a>.|Wählen Sie eine Steuerung, um nur ihre Spalte zu sehen. Verlinkte Befehle führen zu den Bedingungen. Ein Strich bedeutet, dass der Postprozessor den Befehl nicht ausgibt. Siehe auch die <a href="#pos-operacoes">Bearbeitungstabelle</a>.|Scegli un controllo per isolare la colonna. Segui i collegamenti per le condizioni. Un trattino indica che il post non emette il comando. Consulta anche la <a href="#pos-operacoes">tabella delle operazioni</a>.|Sélectionnez une commande pour isoler sa colonne. Les liens précisent les conditions. Un tiret indique que le post-processeur n’émet pas ce code. Voir aussi le <a href="#pos-operacoes">tableau des opérations</a>.|Tek bir sütunu görmek için kontrol ünitesini seçin. Koşullar için bağlantılı komutlara dokunun. Çizgi, son işlemcinin bu komutu üretmediğini belirtir. Ayrıca <a href="#pos-operacoes">işlem tablosuna</a> bakın.')+'</p>'+
 matrix(lang,'pos-codigos-tabela','G / M',gcodeRows(l,lang))+
 '<h2 id="pos-arcos">'+l('Arcos e hélices|Arcs and helices|Arcos y hélices|Kreise und Schraubenlinien|Archi ed eliche|Arcs et hélices|Yaylar ve helisler')+'</h2>'+
 '<p>'+l('G17 seleciona XY, G18 seleciona XZ e G19 seleciona YZ. G91.1 torna incrementais apenas os centros IJK. No Mach3 aparece quando há arcos. O Estlcam aceita arcos parciais em XY com IJ. No DDCS 4.1 e Expert, ative R para arcos XY menores que 180° em Z constante. Se o raio arredondado não preservar a tolerância, o pós usa G1. O DDCS 3.1 usa G1.|G17 selects XY, G18 selects XZ and G19 selects YZ. G91.1 makes only the IJK centres incremental. Mach3 emits it for arcs. Estlcam accepts partial XY arcs with IJ. Enable R on DDCS 4.1 and Expert for XY arcs below 180° at constant Z. If the rounded radius cannot preserve tolerance, the post uses G1. DDCS 3.1 uses G1.|G17 selecciona XY, G18 XZ y G19 YZ. G91.1 solo hace incrementales los centros IJK. Mach3 lo emite para arcos. Estlcam admite arcos parciales XY con IJ. Active R en DDCS 4.1 y Expert para arcos XY menores de 180° a Z constante. Si el radio redondeado no conserva la tolerancia, se usa G1. DDCS 3.1 usa G1.|G17 wählt XY, G18 XZ und G19 YZ. G91.1 gilt nur für inkrementelle IJK-Mittelpunkte. Mach3 gibt es bei Kreisen aus. Estlcam unterstützt XY-Teilkreise mit IJ. Bei DDCS 4.1 und Expert lässt sich R für XY-Bögen unter 180° bei konstantem Z aktivieren. Verletzt der gerundete Radius die Toleranz, wird G1 ausgegeben. DDCS 3.1 nutzt G1.|G17 seleziona XY, G18 XZ e G19 YZ. G91.1 rende incrementali solo i centri IJK. Mach3 lo emette per gli archi. Estlcam accetta archi parziali XY con IJ. Su DDCS 4.1 ed Expert attiva R per archi XY inferiori a 180° a Z costante. Se il raggio arrotondato non rispetta la tolleranza, il post usa G1. DDCS 3.1 usa G1.|G17 sélectionne XY, G18 XZ et G19 YZ. G91.1 rend seulement les centres IJK incrémentaux. Mach3 l’émet pour les arcs. Estlcam accepte les arcs partiels XY avec IJ. Sur DDCS 4.1 et Expert, activez R pour les arcs XY inférieurs à 180° à Z constant. Si le rayon arrondi dépasse la tolérance, le post utilise G1. DDCS 3.1 utilise G1.|G17 XY, G18 XZ, G19 YZ düzlemini seçer. G91.1 yalnızca merkez koordinatlarını (IJK) artımlı yapar. Mach3 bunu yaylarda kullanır. Estlcam XY düzleminde IJ ile kısmi yayları kabul eder. DDCS 4.1 ve Expert\'te sabit Z seviyesindeki 180° altı XY yayları için R seçeneği vardır. Yuvarlanmış yarıçap toleransı karşılamazsa G1 kullanılır. DDCS 3.1 de G1 kullanır.')+'</p>'+
 '<h2 id="pos-movimento">'+l('Origens e controle de trajetória|Work offsets and path control|Orígenes y control de trayectoria|Nullpunkte und Bahnsteuerung|Origini e controllo traiettoria|Origines et suivi de trajectoire|İş parçası sıfırları ve yol kontrolü')+'</h2>'+
 '<p>'+l('Prepare cada zero no comando. Estlcam usa o zero ativo, sem emitir G54. As origens estendidas exigem LinuxCNC ou FluidNC compatível. Mach3 e Mach4 podem alternar G61 e G64. No LinuxCNC, G64 usa P limitado a 0,01 mm e Q0. G61 segue o caminho exato e G61.1 exige parada exata, usada no macho e em movimentos rotativos protegidos.|Set each work zero on the controller. Estlcam uses the active zero without emitting G54. Extended offsets require LinuxCNC or compatible FluidNC. Mach3 and Mach4 can alternate G61 and G64. LinuxCNC uses G64 with P capped at 0.01 mm and Q0. G61 requests exact path and G61.1 exact stop for tapping and protected rotary moves.|Prepare cada cero en el control. Estlcam usa el cero activo sin emitir G54. Los orígenes extendidos requieren LinuxCNC o FluidNC compatible. Mach3 y Mach4 pueden alternar G61 y G64. LinuxCNC usa G64 con P limitado a 0,01 mm y Q0. G61 pide trayectoria exacta y G61.1 parada exacta para el macho y movimientos rotativos protegidos.|Richten Sie jeden Nullpunkt an der Steuerung ein. Estlcam verwendet den aktiven Nullpunkt ohne G54. Erweiterte Nullpunkte erfordern LinuxCNC oder kompatibles FluidNC. Mach3 und Mach4 können zwischen G61 und G64 wechseln. LinuxCNC nutzt G64 mit P bis 0,01 mm und Q0. G61 fordert genaue Bahnführung, G61.1 genauen Halt beim Gewindebohren und bei geschützten Drehbewegungen.|Imposta ogni zero sul controllo. Estlcam usa lo zero attivo senza emettere G54. Le origini estese richiedono LinuxCNC o FluidNC compatibile. Mach3 e Mach4 possono alternare G61 e G64. LinuxCNC usa G64 con P fino a 0,01 mm e Q0. G61 richiede il percorso esatto e G61.1 l’arresto esatto per maschiatura e movimenti rotativi protetti.|Réglez chaque zéro sur la commande. Estlcam utilise le zéro actif sans émettre G54. Les origines étendues exigent LinuxCNC ou FluidNC compatible. Mach3 et Mach4 peuvent alterner G61 et G64. LinuxCNC utilise G64 avec P limité à 0,01 mm et Q0. G61 demande le trajet exact et G61.1 l’arrêt exact pour le taraudage et les mouvements rotatifs protégés.|Her sıfırı kontrol ünitesinde ayarlayın. Estlcam G54 yazmadan etkin sıfırı kullanır. Ek sıfırlar LinuxCNC veya uyumlu FluidNC gerektirir. Mach3 ve Mach4 G61 ile G64 arasında geçiş yapabilir. LinuxCNC, G64 ile en çok 0,01 mm P ve Q0 kullanır. G61 kesin yolu, G61.1 kılavuz çekmede ve korumalı döner hareketlerde tam duruşu ister.')+'</p>'+
 '<p>'+l('O GRBL usa o planejador do firmware.|GRBL relies on the firmware planner.|GRBL deja el recorrido al planificador del firmware.|GRBL verwendet den Bahnplaner der Firmware.|GRBL usa il pianificatore del firmware.|GRBL utilise le planificateur du micrologiciel.|GRBL kendi hareket planlayıcısını kullanır.')+' '+
 l('Em chegadas protegidas, o FluidNC usa G4 P0 e o DDCS usa G4 P1. O GRBL usa G4 P0.01 para perfis laterais presos. Essas esperas não ativam G61.|At protected arrivals FluidNC uses G4 P0 and DDCS uses G4 P1. GRBL uses G4 P0.01 for trapped side cutters. These waits do not enable G61.|En las llegadas protegidas FluidNC usa G4 P0 y DDCS usa G4 P1. GRBL usa G4 P0.01 para fresas laterales atrapadas. Estas esperas no activan G61.|An geschützten Punkten verwendet FluidNC G4 P0 und DDCS G4 P1. GRBL nutzt G4 P0.01 bei seitlich gefangenen Fräsern. Die Pausen aktivieren kein G61.|Nei punti protetti FluidNC usa G4 P0 e DDCS usa G4 P1. GRBL usa G4 P0.01 con frese laterali vincolate. Queste pause non attivano G61.|Aux arrivées protégées, FluidNC utilise G4 P0 et DDCS G4 P1. GRBL emploie G4 P0.01 pour les fraises latérales engagées en contre-dépouille. Ces pauses n’activent pas G61.|Korumalı bir hedefe ulaşırken FluidNC G4 P0, DDCS G4 P1 kullanır. Yandan kesen takımın kanalda sıkışabileceği yerlerde GRBL G4 P0.01 kullanır. Bu beklemeler G61\'i etkinleştirmez.')+'</p>'+
 '<h2 id="pos-ciclos">'+l('Pausas e ciclos|Dwell and cycles|Pausas y ciclos|Verweilzeit und Zyklen|Soste e cicli|Temporisations et cycles|Bekleme ve çevrimler')+'</h2>'+
 '<p>'+l('Em G4, s significa segundos e ms, milissegundos. No Mach3, confira a opção G04 Dwell in ms antes de escolher a unidade da pausa de furação. No MASSO G3, os ciclos opcionais em XYZ usam G81 para furação simples ou G82 com pausa, G98 para voltar ao Z inicial e G80 para cancelar o ciclo. Os incrementos continuam em G0/G1. No LinuxCNC, G33.1 usa K para o passo da rosca e o macho esquerdo usa M4.|For G4, s means seconds and ms milliseconds. Check G04 Dwell in ms in Mach3 before choosing the drilling dwell unit. Optional MASSO G3 XYZ cycles use G81 for simple drilling or G82 with dwell, G98 to return to initial Z and G80 to cancel. Peck moves remain G0/G1. LinuxCNC uses G33.1 with K for pitch and M4 for left-hand tapping.|En G4, s indica segundos y ms milisegundos. Confirme G04 Dwell in ms en Mach3 antes de elegir la unidad de pausa. En MASSO G3, los ciclos XYZ opcionales usan G81 para taladrado simple o G82 con pausa, G98 para volver al Z inicial y G80 para cancelar. Los incrementos siguen en G0/G1. LinuxCNC usa G33.1 con K para el paso y M4 para rosca izquierda.|Bei G4 steht s für Sekunden und ms für Millisekunden. Prüfen Sie in Mach3 vor der Wahl der Verweilzeit G04 Dwell in ms. Die optionalen XYZ-Zyklen von MASSO G3 verwenden G81 zum Bohren oder G82 mit Verweilzeit, G98 für die Rückkehr zum Start-Z und G80 zum Abbrechen. Tiefbohren bleibt bei G0/G1. LinuxCNC nutzt G33.1 mit K für die Steigung und M4 beim Linksgewinde.|Per G4, s indica secondi e ms millisecondi. Controlla G04 Dwell in ms in Mach3 prima di scegliere l’unità della sosta. I cicli XYZ opzionali di MASSO G3 usano G81 per foratura semplice o G82 con sosta, G98 per il ritorno alla Z iniziale e G80 per annullare. Gli incrementi usano G0/G1. LinuxCNC usa G33.1 con K per il passo e M4 per la maschiatura sinistra.|Pour G4, s indique les secondes et ms les millisecondes. Dans Mach3, vérifiez G04 Dwell in ms avant de choisir l’unité de temporisation. Les cycles XYZ facultatifs de MASSO G3 utilisent G81 pour le perçage simple ou G82 avec temporisation, G98 pour revenir au Z initial et G80 pour annuler. Le débourrage reste en G0/G1. LinuxCNC utilise G33.1 avec K pour le pas et M4 pour le taraudage à gauche.|G4 için s saniye, ms milisaniyedir. Delme çevriminde birimi seçmeden önce Mach3 üzerinde G04 Dwell in ms ayarını kontrol edin. MASSO G3 isteğe bağlı XYZ çevrimlerinde basit delme için G81, beklemeli delme için G82, başlangıç Z seviyesine dönmek için G98 ve iptal için G80 kullanır. Kademeli delme G0/G1 ile yapılır. LinuxCNC rijit kılavuz çekmede G33.1, hatve için K ve sol dişte M4 kullanır.')+'</p>'+
 '<h2 id="pos-trocas">'+l('Trocas, compensação e fim do arquivo|Tool changes, offsets and file end|Cambios, compensación y fin de archivo|Wechsel, Korrekturen und Dateiende|Cambi, compensazioni e fine file|Changements, corrections et fin de fichier|Takım değiştirme, telafiler ve dosya sonu')+'</h2>'+
 '<p><a href="#gcode-estlcam">Estlcam</a> · '+l('M6 opcional, saída 1 com M8/M9 e saída 2 com M10/M11.|Optional M6, output 1 with M8/M9 and output 2 with M10/M11.|M6 opcional, salida 1 con M8/M9 y salida 2 con M10/M11.|Optionaler M6-Wechsel, Ausgang 1 mit M8/M9 und Ausgang 2 mit M10/M11.|M6 opzionale, uscita 1 con M8/M9 e uscita 2 con M10/M11.|M6 facultatif, sortie 1 avec M8/M9 et sortie 2 avec M10/M11.|İsteğe bağlı M6, M8/M9 ile çıkış 1 ve M10/M11 ile çıkış 2.')+'</p>'+
 '<p>'+l('G40 cancela a compensação de raio. O CAM já calculou a trajetória do centro da fresa. G49 cancela a compensação de comprimento. No LinuxCNC e FluidNC, a troca gerenciada em XYZ omite esse cancelamento. O LinuxCNC aplica G43 Hn e o FluidNC depende da macro de troca. M7, M8 e M9 dependem da refrigeração selecionada.|G40 cancels radius compensation. CAM already computed the tool centre path. G49 cancels length compensation. Managed XYZ changes on LinuxCNC and FluidNC omit that cancellation. LinuxCNC applies G43 Hn and FluidNC relies on its tool-change macro. M7, M8 and M9 depend on the coolant selection.|G40 cancela la compensación radial. El CAM ya calculó la trayectoria del centro. G49 cancela la compensación de longitud. El cambio gestionado XYZ de LinuxCNC y FluidNC omite esta cancelación. LinuxCNC aplica G43 Hn y FluidNC depende de su macro. M7, M8 y M9 dependen del refrigerante elegido.|G40 hebt die Radiuskorrektur auf. Das CAM hat die Werkzeugmittelbahn bereits berechnet. G49 hebt die Längenkorrektur auf. Beim gesteuerten XYZ-Wechsel entfällt G49 in LinuxCNC und FluidNC. LinuxCNC setzt G43 Hn, FluidNC nutzt das Wechselmakro. M7, M8 und M9 richten sich nach der Kühlmittelauswahl.|G40 annulla la compensazione radiale. Il CAM ha già calcolato la traiettoria del centro. G49 annulla la compensazione di lunghezza. Il cambio gestito XYZ di LinuxCNC e FluidNC omette G49. LinuxCNC applica G43 Hn e FluidNC usa la macro di cambio. M7, M8 e M9 dipendono dal refrigerante scelto.|G40 annule la correction de rayon. La FAO a déjà calculé le trajet du centre de l’outil. G49 annule la correction de longueur. Le changement géré en XYZ sous LinuxCNC et FluidNC omet G49. LinuxCNC applique G43 Hn et FluidNC dépend de sa macro de changement. M7, M8 et M9 dépendent de l’arrosage choisi.|G40 yarıçap telafisini iptal eder. Takım merkezinin yolu CAM tarafından hesaplanmıştır. G49 boy telafisini iptal eder. LinuxCNC ve FluidNC\'de yönetilen XYZ takım değişimlerinde bu iptal atlanır. LinuxCNC G43 Hn uygular. FluidNC takım değiştirme makrosuna dayanır. M7, M8 ve M9 soğutma seçimine bağlıdır.')+'</p>'+
 '<p>'+l('Um M0 entre configurações não habilita a troca manual de ferramenta. Confira a sequência Tn M6 e a medição de comprimento antes de exportar. O Estlcam encerra com M5 e o fim do arquivo.|An M0 between setups does not enable manual tool changes. Check the Tn M6 sequence and length measurement before export. Estlcam ends with M5 and end of file.|Un M0 entre configuraciones no habilita el cambio manual. Compruebe Tn M6 y la medición de longitud antes de exportar. Estlcam termina con M5 y el fin de archivo.|Ein M0 zwischen Aufspannungen aktiviert keinen manuellen Werkzeugwechsel. Prüfen Sie Tn M6 und die Längenmessung vor dem Export. Estlcam endet mit M5 und dem Dateiende.|Un M0 tra piazzamenti non abilita il cambio manuale. Verifica Tn M6 e la misura della lunghezza prima di esportare. Estlcam termina con M5 e la fine del file.|Un M0 entre montages n’active pas le changement manuel. Vérifiez Tn M6 et la mesure de longueur avant l’export. Estlcam se termine par M5 et la fin du fichier.|Kurulumlar arasındaki M0 elle takım değişimini etkinleştirmez. Çıktıdan önce Tn M6 sırasını ve boy ölçümünü kontrol edin. Estlcam programı M5 ve dosya sonuyla bitirir.')+' <a href="#gcode-trocas-opcoes">'+l('Opções de troca|Tool change options|Opciones de cambio|Wechseloptionen|Opzioni di cambio|Options de changement|Takım değiştirme seçenekleri')+'</a>.</p>';
 return {id:'pos-codigos',title,summary,html};
}

export function postTables(lang){
 const l=phrases(lang);
 const title=l('Operações por controlador|Operations by controller|Operaciones por controlador|Bearbeitungen je Steuerung|Operazioni per controllo|Opérations par commande|Kontrol ünitesine göre işlemler');
 const summary=l('Consulte o que cada pós nativo exporta. As primeiras linhas consideram operações XYZ com ferramentas compatíveis. Confira as exceções para canais e o quarto eixo nas últimas linhas.|Check what each built-in post exports. The first rows cover XYZ operations with compatible tools. See the last rows for slots and fourth-axis exceptions.|Consulte qué exporta cada posprocesador nativo. Las primeras filas cubren operaciones XYZ con herramientas compatibles. Las últimas detallan las ranuras y el cuarto eje.|Die ersten Zeilen zeigen XYZ-Bearbeitungen mit passenden Werkzeugen je integriertem Postprozessor. Die letzten Zeilen behandeln Nuten und die vierte Achse.|Verifica cosa esporta ogni post nativo. Le prime righe riguardano le operazioni XYZ con utensili compatibili. Le ultime descrivono le cave e il quarto asse.|Consultez les possibilités de chaque post intégré. Les premières lignes concernent les opérations XYZ avec outils compatibles. Les dernières traitent des rainures et du quatrième axe.|Her son işlemcinin hangi işlemleri desteklediğini inceleyin. İlk satırlar uyumlu takımla XYZ işlemlerini, son satırlar kanalları ve dördüncü eksen istisnalarını gösterir.');
 const html='<p>'+l('G1 indica uma hélice dividida em retas. G93 indica avanço em tempo inverso. Clique nas células destacadas para ver as condições ou consulte os <a href="#pos-codigos">G-codes por controlador</a>.|G1 means a helix split into lines. G93 means inverse time feed. Select highlighted cells for conditions or check <a href="#pos-codigos">G-codes by controller</a>.|G1 indica una hélice dividida en rectas. G93 indica avance en tiempo inverso. Pulse las celdas destacadas para consultar las condiciones o vea los <a href="#pos-codigos">códigos G por controlador</a>.|G1 bedeutet eine in Geraden aufgeteilte Helix. G93 steht für inversen Zeitvorschub. Markierte Zellen führen zu den Bedingungen. Siehe auch <a href="#pos-codigos">G-Codes je Steuerung</a>.|G1 indica un’elica suddivisa in rette. G93 indica avanzamento a tempo inverso. Seleziona le celle evidenziate per le condizioni o consulta i <a href="#pos-codigos">codici G per controllo</a>.|G1 indique une hélice découpée en segments. G93 correspond à l’avance en temps inverse. Sélectionnez les cellules en surbrillance pour connaître les conditions ou consultez les <a href="#pos-codigos">codes G par commande</a>.|G1 helisin doğrularla yazıldığını, G93 ters zamanlı ilerlemeyi belirtir. Koşullar için bağlantılı hücreleri veya <a href="#pos-codigos">G kodlarını</a> inceleyin.')+'</p>'+
  matrix(lang,'pos-operacoes-tabela',translateText('Operação',lang),operationRows(l,lang))+operationNotes(lang)+
  '<p><strong>3+1</strong> · '+['Faceamento','Desbaste 2D','Contorno 2D','Desbaste 3D','Paralelo 3D','Contorno 3D em Z','Crista Constante','Furação'].map(k=>translateText(k,lang)).join(' · ')+'.</p>'+
  '<p>'+l('Use G54 no eixo de rotação (A ∥ X ou B ∥ Y). Na indexação, a furação é simples ou profunda e o Desbaste 3D não usa estoque anterior. Para G93 no DDCS 3.1, confira se o firmware é 2019-05-27-111 ou posterior.|Use G54 at the rotation axis (A ∥ X or B ∥ Y). Indexed mode offers simple or deep drilling and excludes rest stock in 3D Roughing. G93 on DDCS 3.1 requires firmware 2019-05-27-111 or later.|Use G54 en el eje de rotación (A ∥ X o B ∥ Y). En indexado, el taladrado es simple o profundo y el desbaste 3D no usa material anterior. Para G93 en DDCS 3.1 compruebe el firmware 2019-05-27-111 o posterior.|G54 liegt auf der Drehachse (A ∥ X oder B ∥ Y). Indexiert sind einfaches Bohren und Tiefbohren möglich, 3D-Schruppen ohne Restmaterial. G93 auf DDCS 3.1 erfordert Firmware 2019-05-27-111 oder höher.|Usa G54 sull’asse di rotazione (A ∥ X o B ∥ Y). In modalità indicizzata la foratura è semplice o profonda e la sgrossatura 3D esclude il grezzo residuo. Per G93 su DDCS 3.1 verifica il firmware 2019-05-27-111 o successivo.|Utilisez G54 sur l’axe de rotation (A ∥ X ou B ∥ Y). En indexé, le perçage est simple ou profond et l’ébauche 3D exclut le brut précédent. G93 sur DDCS 3.1 exige le micrologiciel 2019-05-27-111 ou ultérieur.|G54 sıfırını dönme ekseninde (A ∥ X veya B ∥ Y) ayarlayın. İndeksli modda basit ve derin delme vardır. 3B kaba işlemede kalan malzeme kullanılamaz. DDCS 3.1\'de G93 için 2019-05-27-111 veya daha yeni bir sürüm gerekir.')+'</p>';
 return [codePage(lang,l),{id:'pos-operacoes',title,summary,html}];
}
