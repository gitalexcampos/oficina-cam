// Lazy 3+1 post. An index is a separate, stopped event between XYZ
// programs. Never carry an angular coordinate into the XYZ/Wasm motion writer.
const messages={
 changedTool:["Geometria da ferramenta alterada. Recalcule.","Tool geometry changed. Recalculate.","Geometría de herramienta modificada. Vuelva a calcular.","Werkzeuggeometrie geändert. Neu berechnen.","Geometria utensile modificata. Ricalcolare.","Géométrie de l’outil modifiée. Relancez le calcul.","Геометрия инструмента изменена. Пересчитайте.","Takım geometrisi değişti. Yeniden hesaplayın.","Zmieniono geometrię narzędzia. Przelicz ponownie.","刀具幾何已變更，請重新計算。"],
 assembly:["Cadastre placa, castanhas, haste e porta-ferramenta reais e confira o comprimento de corte. A continuidade do material no volume simulado não comprova resistência mecânica.","Define the actual chuck, jaws, shank and holder and check the flute length. Connected stock in the simulation does not prove mechanical strength.","Defina el plato, las garras, el mango y el portaherramientas reales y compruebe la longitud de corte. La continuidad del material simulado no demuestra su resistencia.","Erfassen Sie Futter, Spannbacken, Schaft und Halter mit realen Maßen und prüfen Sie die Schneidenlänge. Durchgehendes Material in der Simulation belegt keine Festigkeit.","Definire autocentrante, griffe, gambo e portautensile reali e verificare la lunghezza di taglio. La continuità del materiale simulato non prova la resistenza meccanica.","Renseignez les dimensions réelles du mandrin, des mors, de la queue et du porte-outil et vérifiez la longueur de coupe. La continuité du brut simulé ne prouve pas sa résistance.","Задайте фактические размеры патрона, кулачков, хвостовика и держателя и проверьте длину резания. Непрерывность материала в симуляции не доказывает его прочность.","Ayna, çeneler, sap ve tutucunun gerçek ölçülerini girin ve kesici boyunu kontrol edin. Simülasyonda malzemenin kesintisiz olması dayanımı kanıtlamaz.","Wprowadź rzeczywiste wymiary uchwytu, szczęk, chwytu i oprawki oraz sprawdź długość ostrza. Ciągłość materiału w symulacji nie potwierdza wytrzymałości.","請輸入實際的夾頭、夾爪、刀柄及刀把尺寸並檢查刃長。模擬中材料連通不代表強度足夠。"],
 support:["Não foi possível confirmar a ligação do material entre os apoios. Reduza a profundidade ou reveja as posições.","Cannot verify a material bridge between supports. Reduce depth or review the indexed positions.","No se pudo verificar la continuidad del material entre apoyos. Reduzca la profundidad o revise las posiciones.","Keine durchgehende Materialverbindung zwischen den Auflagen bestätigt. Tiefe verringern oder Positionen prüfen.","Continuità del materiale tra i supporti non verificata. Ridurre la profondità o controllare le posizioni.","Continuité de matière entre les appuis non vérifiée. Réduisez la profondeur ou vérifiez les positions.","Связность материала между опорами не подтверждена. Уменьшите глубину или проверьте положения.","Destekler arasında malzeme sürekliliği doğrulanamadı. Derinliği azaltın veya konumları inceleyin.","Nie potwierdzono ciągłości materiału między podporami. Zmniejsz głębokość lub sprawdź pozycje.","無法確認支撐點間的材料連通性。請減少深度或檢查分度位置。"],
 sides:['Corte fora dos limites laterais ou abaixo do eixo A. Confira Alturas e recalcule.','Cut outside the side limits or below the A axis. Check Heights and recalculate.','Corte fuera de los límites laterales o por debajo del eje A. Revise Alturas y recalcule.','Schnitt außerhalb der Seitengrenzen oder unter der A-Achse. Höhen prüfen und neu berechnen.','Taglio oltre i limiti laterali o sotto l’asse A. Verificare le altezze e ricalcolare.','Coupe hors limites latérales ou sous l’axe A. Vérifiez les hauteurs et recalculez.','Рез за боковыми границами или ниже оси A. Проверьте высоты и пересчитайте.',"Kesim yan sınırların dışında veya A ekseninin altında. Yükseklikler sekmesini kontrol edip yeniden hesaplayın.","Skrawanie poza granicami bocznymi lub poniżej osi A. Sprawdź Wysokości i przelicz ponownie.",'切削超出側邊限制或低於 A 軸。請檢查「高度」並重新計算。'],
 post:['Escolha um pós-processador Mach3 ou outro perfil com indexação A.','Choose Mach3 or another post with A-axis indexing.','Elija Mach3 u otro perfil con indexación en A.','Wählen Sie Mach3 oder einen anderen Postprozessor mit A-Indexierung.','Scegliere Mach3 o un altro postprocessor con indicizzazione A.','Choisissez Mach3 ou un autre post-processeur avec indexation A.',"Выберите Mach3 или другой постпроцессор с индексацией по оси A.","Mach3 veya A ekseninde indekslemeyi destekleyen başka bir post işlemci seçin.","Wybierz postprocesor Mach3 lub inny profil z indeksowaniem A.",'請選擇 Mach3 或其他支援 A 軸分度的後處理器。'],
 setup:['Confira o bloco, o raio de giro, a folga e o avanço angular.','Check stock, swept radius, clearance and angular feed.','Compruebe el bloque, el radio de giro, la holgura y el avance angular.','Prüfen Sie Rohteil, Schwenkradius, Sicherheitsabstand und Winkelvorschub.','Controllare grezzo, raggio di rotazione, distanza di sicurezza e avanzamento angolare.','Vérifiez le brut, le rayon de rotation, le dégagement et l’avance angulaire.',"Проверьте заготовку, радиус вращения, зазор и угловую подачу.","Kütüğü, dönüş yarıçapını, emniyet mesafesini ve açısal ilerlemeyi kontrol edin.","Sprawdź półfabrykat, promień obrotu, prześwit i posuw kątowy.",'請檢查素材、迴轉半徑、間隙與角度進給。'],
 invalid:['Confira o G54 no eixo A e recalcule as operações na posição indicada.','Check G54 on the A axis and recalculate the operations at the indicated angle.','Verifique G54 en el eje A y recalcule las operaciones en la posición indicada.','Prüfen Sie G54 auf der A-Achse und berechnen Sie die Bearbeitungen für den angegebenen Winkel neu.','Verificare G54 sull’asse A e ricalcolare le operazioni nella posizione indicata.','Vérifiez G54 sur l’axe A et recalculez les opérations à l’angle indiqué.',"Проверьте G54 по оси A и пересчитайте операции при указанном угле.","A eksenindeki G54 sıfırını kontrol edin ve belirtilen açıdaki operasyonları yeniden hesaplayın.","Sprawdź G54 na osi A i przelicz operacje ponownie we wskazanej pozycji.",'請檢查 A 軸上的 G54，並以指示的角度重新計算作業。'],
 tools:['Use números de ferramenta de 1 a 255 no Mach3 / Mach4.','Use tool numbers from 1 to 255 in Mach3 / Mach4.','Use números de herramienta de 1 a 255 en Mach3 / Mach4.','Verwenden Sie in Mach3 / Mach4 Werkzeugnummern von 1 bis 255.','Usare numeri utensile da 1 a 255 in Mach3 / Mach4.','Utilisez les numéros d’outil de 1 à 255 dans Mach3 / Mach4.',"В Mach3 / Mach4 используйте номера инструментов от 1 до 255.","Mach3 / Mach4 için 1 ile 255 arasında takım numaraları kullanın.","Używaj numerów narzędzi od 1 do 255 w Mach3 / Mach4.",'Mach3 / Mach4 請使用 1 到 255 的刀號。'],
};
const format=v=>v.toFixed(3);
const ascii=v=>String(v).normalize('NFD').replace(/[^a-zA-Z0-9 ._\/+-]/g,' ').replace(/\s+/g,' ').slice(0,80);
// Standalone lazy asset. The post supplies its translator when exporting.
// PT / EN / ES / DE / IT / FR. Legacy exports use the English column here.
const ncMessages={
 title:['OFICINA CAM - MACH3 - 3+1 INDEXADO EXPERIMENTAL','OFICINA CAM - MACH3 - EXPERIMENTAL 3+1 INDEXED','OFICINA CAM - MACH3 - 3+1 INDEXADO EXPERIMENTAL','OFICINA CAM - MACH3 - 3+1 INDEXIERT EXPERIMENTELL','OFICINA CAM - MACH3 - 3+1 INDICIZZATO SPERIMENTALE','OFICINA CAM - MACH3 - 3+1 INDEXE EXPERIMENTAL'],
 frame:['G54 XYZ NO CENTRO DO BLOCO - A EM TORNO DE X - GRAUS ABSOLUTOS - DESATIVAR ROLLOVER','G54 XYZ AT STOCK CENTER - A ABOUT X - ABSOLUTE DEGREES - DISABLE ROLLOVER','G54 XYZ EN EL CENTRO DEL BRUTO - A ALREDEDOR DE X - GRADOS ABSOLUTOS - DESACTIVAR ROLLOVER','G54 XYZ IN ROHTEILMITTE - A UM X - ABSOLUTE GRADANGABEN - ROLLOVER AUS','G54 XYZ AL CENTRO DEL GREZZO - A ATTORNO A X - GRADI ASSOLUTI - DISATTIVARE ROLLOVER','G54 XYZ AU CENTRE DU BRUT - A AUTOUR DE X - DEGRES ABSOLUS - DESACTIVER ROLLOVER'],
 start:['INICIAR FORA DO BLOCO COM A PRIMEIRA FERRAMENTA MONTADA E A PONTA ZERADA - G49','START CLEAR WITH FIRST TOOL MOUNTED AND TOOL TIP ZEROED - G49','INICIAR FUERA DEL BRUTO CON LA PRIMERA HERRAMIENTA MONTADA Y LA PUNTA A CERO - G49','FREI STARTEN MIT ERSTEM WERKZEUG UND GENULLTER SPITZE - G49','AVVIARE IN ZONA LIBERA CON IL PRIMO UTENSILE MONTATO E LA PUNTA AZZERATA - G49','DEMARRER HORS MATIERE AVEC LE PREMIER OUTIL MONTE ET LA POINTE A ZERO - G49'],
 change:['M6 - PARAR E ZERAR A PONTA NO MESMO G54 ANTES DE RETOMAR','M6 - STOP AND TOUCH OFF TOOL TIP IN SAME G54 BEFORE RESUMING','M6 - PARAR Y PONER LA PUNTA A CERO EN EL MISMO G54 ANTES DE REANUDAR','M6 - ANHALTEN UND SPITZE VOR DEM FORTSETZEN IM SELBEN G54 NULLEN','M6 - FERMARE E AZZERARE LA PUNTA NELLO STESSO G54 PRIMA DI RIPRENDERE','M6 - ARRETER ET FAIRE LE ZERO DE LA POINTE DANS LE MEME G54 AVANT REPRISE'],
 drive:['VERIFICAR ACIONAMENTO ROTATIVO E FIXACAO - SEM MACROS DE FIXACAO','VERIFY ROTARY DRIVE AND CLAMPING - NO CLAMP MACROS ISSUED','VERIFICAR ACCIONAMIENTO ROTATIVO Y SUJECION - SIN MACROS DE SUJECION','DREHANTRIEB UND SPANNUNG PRUEFEN - KEINE SPANNMAKROS','VERIFICARE AZIONAMENTO ROTATIVO E SERRAGGIO - NESSUNA MACRO DI SERRAGGIO','VERIFIER ENTRAINEMENT ROTATIF ET SERRAGE - SANS MACROS DE SERRAGE'],
 clearance:['Z SEGURO {0} G54 / RAIO DE GIRO R{1} / FOLGA {2} MM','SAFE Z{0} G54 / SWEEP R{1} / CLEARANCE {2} MM','Z SEGURO {0} G54 / RADIO DE GIRO R{1} / HOLGURA {2} MM','SICHERES Z{0} G54 / SCHWENKRADIUS R{1} / ABSTAND {2} MM','Z SICURA {0} G54 / RAGGIO DI ROTAZIONE R{1} / DISTANZA {2} MM','Z DE SECURITE {0} G54 / RAYON DE ROTATION R{1} / DEGAGEMENT {2} MM'],
 travel:['MANTER G54 FIXO - INICIAR ACIMA DO BLOCO E CONFERIR O CURSO Z DA MAQUINA','KEEP G54 FIXED - START ABOVE STOCK AND CONFIRM MACHINE Z TRAVEL','MANTENER G54 FIJO - INICIAR SOBRE EL BRUTO Y COMPROBAR EL RECORRIDO Z','G54 UNVERAENDERT LASSEN - UEBER ROHTEIL STARTEN UND Z-VERFAHRWEG PRUEFEN','MANTENERE G54 FISSO - INIZIARE SOPRA IL GREZZO E VERIFICARE LA CORSA Z','GARDER G54 FIXE - DEMARRER AU-DESSUS DU BRUT ET VERIFIER LA COURSE Z'],
 hardware:['3+1 - SOMENTE FIXACAO CADASTRADA VERIFICADA - CONFERIR MONTAGEM REAL','3+1 - ONLY REGISTERED WORKHOLDING CHECKED - VERIFY ACTUAL SETUP','3+1 - SOLO SE VERIFICO LA SUJECION REGISTRADA - COMPROBAR MONTAJE REAL','3+1 - NUR ERFASSTE SPANNMITTEL GEPRUEFT - REALE AUFSPANNUNG PRUEFEN','3+1 - VERIFICATO SOLO IL FISSAGGIO REGISTRATO - CONTROLLARE IL MONTAGGIO REALE','3+1 - SEUL LE BRIDAGE ENREGISTRE A ETE VERIFIE - CONTROLER LE MONTAGE REEL'],
 op:['OP {0} / A{1} GRAUS / {2}','OP {0} / A{1} DEG / {2}','OP {0} / A{1} GRADOS / {2}','OP {0} / A{1} GRAD / {2}','OP {0} / A{1} GRADI / {2}','OP {0} / A{1} DEGRES / {2}'],
 tool:['FERRAMENTA T{0} / {1} / D{2} MM','TOOL T{0} / {1} / D{2} MM','HERRAMIENTA T{0} / {1} / D{2} MM','WERKZEUG T{0} / {1} / D{2} MM','UTENSILE T{0} / {1} / D{2} MM','OUTIL T{0} / {1} / D{2} MM'],
 reserves:['RESERVAS X ESQ {0} DIR {1} MM / G54 Z MIN 0','X RESERVES L {0} R {1} MM / G54 Z MIN 0','RESERVAS X IZQ {0} DER {1} MM / G54 Z MIN 0','X-RESERVEN LINKS {0} RECHTS {1} MM / G54 Z MIN 0','RISERVE X SX {0} DX {1} MM / G54 Z MIN 0','RESERVES X GAUCHE {0} DROITE {1} MM / G54 Z MIN 0'],
 exclusion:['EXCLUSAO POR FIXACAO - CONFERIR MATERIAL RESTANTE','WORKHOLDING EXCLUSION - CHECK REMAINING STOCK','EXCLUSION POR SUJECION - COMPROBAR MATERIAL RESTANTE','SPANNBEREICH AUSGESPART - RESTMATERIAL PRUEFEN','ZONA DI FISSAGGIO ESCLUSA - VERIFICARE IL MATERIALE RESIDUO','ZONE DE BRIDAGE EXCLUE - VERIFIER LA MATIERE RESTANTE'],
 skipped:['FUROS OMITIDOS {0}','SKIPPED HOLES {0}','TALADROS OMITIDOS {0}','AUSGELASSENE BOHRUNGEN {0}','FORI SALTATI {0}','PERCAGES OMIS {0}'],
 same:['MESMO NUMERO T - FRESA DIFERENTE - TROCA OBRIGATORIA','SAME T NUMBER - DIFFERENT CUTTER - TOOL CHANGE REQUIRED','MISMO NUMERO T - FRESA DIFERENTE - CAMBIO OBLIGATORIO','GLEICHE T-NUMMER - ANDERER FRAESER - WERKZEUGWECHSEL ERFORDERLICH','STESSO NUMERO T - FRESA DIVERSA - CAMBIO OBBLIGATORIO','MEME NUMERO T - FRAISE DIFFERENTE - CHANGEMENT OBLIGATOIRE'],
 index:['INDEXACAO {0}/{1} / A{2} GRAUS','INDEX {0}/{1} / A{2} DEG','INDEXACION {0}/{1} / A{2} GRADOS','INDEXIERUNG {0}/{1} / A{2} GRAD','INDICIZZAZIONE {0}/{1} / A{2} GRADI','INDEXATION {0}/{1} / A{2} DEGRES']
};
const validAngle=a=>Number.isFinite(a)&&Math.abs(a)<=360&&Math.round(a*1000)/1000===a;
const positive=v=>Number.isFinite(v)&&v>0&&v<=10000;
function validPose(entry,length,radius){
 const r=entry?.result,p=r?.p,o=r?.origin,size=r?.modelSize;
 if(!validAngle(entry?.angle)||!p||p.rotaryAngle!==entry.angle||
    (entry.parameters&&entry.parameters.rotaryAngle!==entry.angle)||
    !r.paths?.length||entry.needsAreaReview||r.assemblyParts||p.assemblyIds||
    p.restMachining||['trace','vcarve','photo'].includes(p.operation)||p.areaMode==='dxf-profile'||
    p.drillHoles?.some(h=>h.kind==='dxf')||
    p.operation==='contours2d'&&!p.contourMultiLayer&&p.areaMode!=='cad-pocket'&&(p.contourHeight??'previous')==='previous'||
    r.restStock&&(p.operation!=='contours2d'||!['initial-stock','previous-operations'].includes(r.contours?.wallClearance?.source))||
    !Number.isFinite(p.safe)||p.safe<=0||!Number.isFinite(p.rpm)||p.rpm<=0||
    !Array.isArray(o?.position)||o.position.length!==3||!o.position.every(Number.isFinite)||
    !Array.isArray(size)||size.length!==3||!size.every(positive))return false;
 // Origin coordinates are in each rotated, normalized mesh. They can differ
 // greatly at 0 and 180 degrees even though the physical pivot is stationary.
 const [x,y,z]=o.position,epsilon=.000001;
 if(p.originRef==='custom'&&(p.originX!==x||p.originY!==y)||p.originZ==='custom'&&p.originZValue!==z)return false;
 return (o.axisX??'x+')==='x+'&&(!o.axes||JSON.stringify(o.axes)==='[[1,0,0],[0,1,0],[0,0,1]]')&&
  Math.abs(x-size[0]/2)<=epsilon&&size[0]<=length+epsilon&&
  Math.max(Math.abs(y),Math.abs(size[1]-y),Math.abs(z),Math.abs(size[2]+z))<=radius+epsilon;
}

// Ordinary orientation comments describe a manual three-axis setup. The
// program-wide G54 is the physical centre: never tell an operator to re-zero
// it to the normalized mesh at each index. Retain the XYZ cutting annotations.
function* indexedCut(result,gcodeLines,fail,post,language,indexedFixtureComment,ddcsArcs,outputUnit,rotaryOrientation){
 // The full setup and index have been validated. Only this transient copy
 // is a plain XYZ cut; originals and simulation groups stay index-tagged.
 const {rotaryAngle,...p}=result.p;
 const r={...result,p,orientation:null,origin:{...result.origin,axisLabel:''}};
 const postProcessor=['linuxcnc','masso'].includes(post?.id)?post.id:'mach3';
 for(const line of gcodeLines(r,{postProcessor,outputUnit,linearArcs:post?.ddcs&&!ddcsArcs,ddcsArcs,language,indexed:true,rotaryOrientation,indexedFixtureComment,indexedPost:post?.id})){
  if(line===(postProcessor==='linuxcnc'?'M2':'M30'))continue;
  if(line.startsWith('(')){
   if(!/^\([^()\r\n]*\)$/.test(line))fail('invalid');
  }else if((line.includes('R')&&!ddcsArcs)||!/^(?:[GMTFSXYZIJKPQR][-+]?\d+(?:\.\d+)? *)+$/.test(line))fail('invalid');
  yield line;
 }
}

// Check the rounded motion stream, not just the selected area. Retractions
// and transfers can cross X limits above the stock, never cutting blocks.
function checkedDepth(r,saved,engine,guard,fail){
 const p=r.p,oz=r.origin.position[2];
 const negative=p.indexedDepth===1&&p.limitBottomRef==='custom'&&p.limitBottomOffset<0;
 if(!negative){
  if(!r.limits||!engine.resolveMachiningLimits)return oz;
  const limit=engine.resolveMachiningLimits(r.modelSize,p).bottom;
  if(limit<oz-1e-7||limit!==r.limits.bottom)fail('invalid');
  return limit;
 }
 const keys=['indexedDepth','limitBottomRef','limitBottomOffset','diameter','flute','reach','shankDiameter','tool'];
 if(!saved||keys.some(k=>p[k]!==saved[k])||!engine.resolveMachiningLimits||!engine.simulationMotionSegments)fail('invalid');
 const floor=engine.resolveMachiningLimits(r.modelSize,p).bottom;
 if(!Number.isFinite(floor)||r.limits?.bottom!==floor||!guard?.verifyDepth)fail('invalid');
 if(floor<oz){
  if(!guard.depthTool?.(p,floor))fail('assembly');
 }
 return floor;
}

function checkIndexedBounds(program,length,engine,fail,guard){
 let deep=false;
 const bands=program.operations.map(({result:r,parameters:saved})=>{
  const s=r.p.rotarySides,min=(length-r.modelSize[0])/2;
  const radius=engine.cutterProfile?.(r.p).radius??r.p.diameter/2;
  if(!s||![s.left,s.right,radius].every(Number.isFinite)||s.left<min-1e-7||s.right<min-1e-7||
    saved?.rotarySides&&(s.left!==saved.rotarySides.left||s.right!==saved.rotarySides.right))fail('sides');
  const [ox,,originZ]=r.origin.position;
  const oz=checkedDepth(r,saved,engine,guard,fail);
  if(oz<originZ)deep=true;
  return {lo:ox-length/2+s.left+radius,hi:ox+length/2-s.right-radius,oz};
 });
 function test(q,i,rapid=false,extra=0){
  const band=bands[i];
  if(!band||!Number.isFinite(q[0]+q[2])||q[2]<band.oz-1e-7||
    !rapid&&(q[0]<band.lo+extra-1e-7||q[0]>band.hi-extra+1e-7))fail('sides');
 }
 if(engine.simulationMotionSegments){
  for(const move of engine.simulationMotionSegments(program)){
   if(move.kind==='dwell')continue;
   const i=move.operationIndex??0,rapid=move.kind==='rapid',extra=move.arc?.0011:0;
   test(move.a,i,rapid,extra);test(move.b,i,rapid,extra);
  }
 }else for(const [i,e] of program.operations.entries()){
  for(const path of e.result.paths)for(const q of path)test(q,i);
 }
 return deep;
}

export function createRotaryProgram(entries,options,engine){
 const {createProgram,gcodeLines,requiresToolChange}=engine;
 const {guard}=options;
 const {postProcessor,shape,length,width,height,fixtureRadius=0,clearance,sweepRadius,degreesPerMinute,startAngle=0,acceleration}=options;
 const language=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(options.language);
 const axis=options.rotaryA??guard?.axis,orientation=axis?.orientation??'A';
 const fail=key=>{
  const message=messages[key][language<0?1:language];
  throw Error(orientation==='B'?message.replace(/\bA\b/g,'B'):message);
 };
 const post=postProcessor==='mach3'?null:engine.getPostProcessor?.(postProcessor);
 if(postProcessor!=='mach3'&&(!postProcessor||!post?.indexed||!engine.postRotaryLines))fail('post');
 if((options.axis??'A')!=='A'||!['cylinder','box'].includes(shape)||![length,width,height].every(positive)||
    shape==='cylinder'&&width!==height||!Number.isFinite(fixtureRadius)||fixtureRadius<0||fixtureRadius>10000||
    !positive(clearance)||clearance<.1||!validAngle(startAngle)||
    !Number.isFinite(degreesPerMinute)||degreesPerMinute<1||degreesPerMinute>360000||
    acceleration!==undefined&&!(Number.isFinite(acceleration)&&acceleration>0))fail('setup');
 if(guard){
  if(guard.sweepRadius>sweepRadius||degreesPerMinute>guard.degreesPerMinute)fail('setup');
  guard.angle(startAngle);
 }
 const radius=shape==='box'?Math.hypot(width,height)/2:width/2;
 if(!Number.isFinite(sweepRadius)||sweepRadius<Math.max(radius,fixtureRadius)-1e-9)fail('setup');
 if(!Array.isArray(entries)||!entries.length||entries.length>20)fail('invalid');
 const liftClearance=Math.max(clearance,guard?.effective?.clearance??0);
 let lift=Math.max(radius,fixtureRadius,sweepRadius)+liftClearance;
 for(const entry of entries){
  guard?.angle(entry?.angle);
  if(!validPose(entry,length,radius))fail('invalid');
  if(post?.id==='masso'&&(!Number.isInteger(entry.toolNumber)||entry.toolNumber<1||entry.toolNumber>100))
   throw Error('MASSO G3: use T1 a T100 para o spindle principal.');
  if(!Number.isInteger(entry.toolNumber)||entry.toolNumber<1||entry.toolNumber>(post?.manualPause?999:255))fail('tools');
  lift=Math.max(lift,entry.result.p.safe-entry.result.origin.position[2]);
 }
 // NC precision is 0.001 mm. Do not round down into the clearance or round
 // angular feed up beyond the requested limit.
 const safeZ=Math.ceil((lift-1e-9)*1000)/1000,rate=Math.floor(degreesPerMinute*1000)/1000;
 if(!Number.isFinite(safeZ)||safeZ>1000000)fail('setup');
 // The stock frame is always axial X. Its physical orientation and the
 // controller address are independent, including old DDCS A-about-X → B.
 const ddcs=post?.ddcsIndexed;
 const setup=axis?.ddcsIndex??{letter:orientation,stopMs:0,settleMs:1};
 const letter=axis?.outputAxis??(ddcs?setup.letter:orientation);
 if(!['A','B'].includes(orientation)||!['A','B'].includes(letter)||
    guard?.axis&&options.rotaryA&&(guard.axis.orientation??'A')!==orientation)fail('setup');
 const rotaryFrame=Object.freeze({orientation,letter,explicit:axis?.outputAxis!==undefined,language:options.language});
 if(ddcs&&(startAngle!==0||!['A','B'].includes(setup.letter)||
    !Number.isInteger(setup.stopMs)||setup.stopMs<0||setup.stopMs>60000||
    !Number.isInteger(setup.settleMs)||setup.settleMs<1||setup.settleMs>60000))fail('setup');
 const groups=[];
 let deep=false;
 let indexSeconds=0,toolChanges=0,previous=startAngle;
 for(let i=0;i<entries.length;){
  const angle=entries[i].angle,start=i;
  while(i<entries.length&&entries[i].angle===angle)i++;
  const batch=entries.slice(start,i).map(entry=>{
   const r=entry.result;
   return {...entry,result:{...r,p:{...r.p,safe:safeZ+r.origin.position[2]}}};
  });
  // A signed absolute command can span more than a revolution. Do not
  // silently wrap the angle, reorder cuts or merge non-adjacent positions.
  const degrees=Math.abs(angle-previous),speed=rate/60;
  const seconds=!acceleration?degrees/speed:degrees<=speed*speed/acceleration?
   2*Math.sqrt(degrees/acceleration):degrees/speed+speed/acceleration;
  // A planar wall guard may have sampled stock. Only use dependencies
  // actually present earlier in this group, never another indexed face.
  const available=new Set();
  for(const entry of batch){
   const wall=entry.result.contours?.wallClearance;
   if(entry.result.restStock&&wall?.source==='previous-operations'&&
      (!wall.sourceOperationIds?.length||wall.sourceOperationIds.some(id=>!available.has(id))))fail('invalid');
   available.add(entry.id);
  }
  const program=createProgram(batch);
  if(checkIndexedBounds(program,length,engine,fail,guard))deep=true;
  if(groups.length&&requiresToolChange(groups.at(-1).program.operations.at(-1),program.operations[0]))toolChanges++;
  groups.push({angle,program,indexSeconds:seconds,...(acceleration?{rampSeconds:Math.min(seconds/2,speed/acceleration)}:{})});
  toolChanges+=program.toolChanges;indexSeconds+=seconds;previous=angle;
 }
 const ddcsIndex=ddcs?Object.freeze({postProcessor,letter,stopMs:setup.stopMs,settleMs:setup.settleMs,
  rate,safeZ,angles:Object.freeze(groups.map(g=>g.angle)),reverse:options.reverse===true}):undefined;
 function* emit(context={}){
  const {ncTranslator,ncOperationName,ncToolName,language}=context;
  const nc=context.format??{unit:'G21',z:format,description:format};
  const tr=ncTranslator?.(language||'en',ncMessages)??((key,...args)=>ncMessages[key][1].replace(/\{(\d+)\}/g,(_,i)=>args[i]));
  const comment=(key,...args)=>{
   const rendered=tr(key,...args);
   const text=nc.inch&&['clearance','tool','reserves'].includes(key)?rendered.replace(/\bMM\b/g,'IN'):rendered;
   // Only the generated label can be remapped. Never rewrite operator names.
   if(key==='frame')return '('+text.replace(' - A ',' - '+letter+' ').replace(' X - ',orientation==='B'?' Y - ':' X - ')+')';
   if(key==='index'||key==='op')return '('+text.replace(' / A',' / '+letter)+')';
   if(key==='reserves'&&orientation==='B')return '('+text.replace(/\bX\b/,'Y')+')';
   return '('+text+')';
  };
  yield* [comment('title'),comment('frame'),comment('start'),comment('change'),comment('drive'),
   comment('clearance',nc.z(safeZ),nc.description(sweepRadius),nc.description(liftClearance)),comment('travel')];
  if(guard?.outputWarning)yield guard.warningFor?.(context)??guard.outputWarning;
  // An illustrative machine already carries the header warning.
  const fixture=guard?.hardware?(guard.axis?.exampleHardware?'':comment('hardware')):undefined;
  let prior=null,number=0;
  for(const [index,{program,angle}] of groups.entries()){
   for(const [i,entry] of program.operations.entries()){
    const r=entry.result,tool=entry.toolNumber;
    yield comment('op',++number,format(angle),ascii(language?ncOperationName(entry,language).normalize('NFD').replace(/[\u0300-\u036f]/g,''):entry.name));
    yield comment('tool',tool,ascii(language?ncToolName(r.p.tool,language):r.p.tool),nc.description(r.p.diameter));
    const reserves=comment('reserves',nc.description(r.p.rotarySides.left),nc.description(r.p.rotarySides.right));
    const floor=r.limits?.bottom-r.origin.position[2];
    yield floor<0?reserves.replace('G54 Z MIN 0','G54 Z MIN '+nc.z(floor)):reserves;
    if(r.rotaryExclusion)yield '('+tr('exclusion')+(r.rotaryExclusion.holes?' / '+tr('skipped',r.rotaryExclusion.holes.length):'')+')';
    if(!prior)yield 'T'+tool;
    else if(requiresToolChange(prior,entry)){
     if(tool===prior.toolNumber)yield comment('same');
     yield 'T'+tool+' M6';
    }
    if(!i){
     // Mach3Mill 10.1: G94 F is deg/min for a pure rotary move. The
     // ordinary XYZ preamble restores G61/G64 and the first cut states F.
     yield comment('index',index+1,groups.length,format(angle));
     yield nc.unit+' G17 G90 G94 G40 G49 G80';
     yield 'G54 G61';
     yield 'M5';
     yield 'G0 Z'+nc.z(safeZ);
     // DDCS validates the complete stopped transition before addressing
     // the fourth channel in controllerBlocks.
     yield 'G1 '+(ddcs?'A':letter)+format(angle)+' F'+format(rate);
    }
    const cut=indexedCut(r,gcodeLines,fail,post,language,fixture,context.ddcsArcs,context.outputUnit,orientation);
    // The MASSO planner consumes an already-certified XYZ section separately
    // from the G94 A index. Don't process its dwell units or IJK modes twice.
    if(post?.id==='masso')yield {cut};else yield* cut;
    prior=entry;
   }
  }
  yield 'M30';
 }
 // Preflight the entire program, including late operations, before
 // exposing bytes to the downloader. Avoid storing a second copy of the NC.
 function* lines(options={}){
  preflight();
  if(post?.custom)throw Error('Use o exportador de pós-processadores personalizados.');
  if(post||groups.some(g=>g.program.operations.some(e=>e.coolant))||options.outputUnit!==undefined&&options.outputUnit!=='mm'||options.manualPause===true||options.language||options.machineReturn!=null||options.retractMethod!==undefined&&options.retractMethod!=='clearanceHeight'){
   const massoMotion=post?.id==='masso'?{safeZ,rate,angles:groups.map(g=>g.angle)}:undefined;
   yield* engine.postRotaryLines(emit,post??engine.getPostProcessor(postProcessor),groups.flatMap(g=>g.program.operations),engine,{...options,ddcsIndex,massoMotion,rotaryFrame});return;
  }
  for(const line of emit()){/* Validate even the last operation before writing. */}
  yield* emit();
 }
 const seq={groups,toolChanges,indexSeconds,safeZ,rate,rotaryWarning:guard?.outputWarning,lines,postProcessor,rotaryFrame};
 if(ddcsIndex)seq.ddcsIndex=ddcsIndex;
 const toolKey=p=>JSON.stringify([p.tool,p.diameter,p.flute,p.reach,p.shankDiameter,p.taperAngle,p.cornerRadius]);
 const tools=groups.flatMap(g=>g.program.operations.map(e=>toolKey(e.result.p)));
 function preflight(){
  let crossed=false,index=0;
  for(const g of groups)for(const e of g.program.operations){
   if(toolKey(e.result.p)!==tools[index++])fail('changedTool');
  }
  if(index!==tools.length)fail('invalid');
  for(const g of groups){
   guard?.angle(g.angle);
   if(checkIndexedBounds(g.program,length,engine,fail,guard))crossed=true;
  }
  if(crossed!==deep)fail('invalid');
  verifyAssembly();
 }
 function verifyAssembly(){
  guard?.verify(seq,engine);
  if(deep&&!guard.verifyDepth(seq,engine))fail('support');
 }
 Object.defineProperty(seq,'preflight',{value:preflight});
 verifyAssembly();
 return seq;
}
