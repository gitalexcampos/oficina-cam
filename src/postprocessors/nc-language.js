// NC text is produced from typed parameters, never by translating the motion
// stream or the user's text. The UI passes its current language at export time.
// A missing option preserves the historical, byte-stable low-level API.
// Columns: original, English, Spanish, German, Italian, French, optional Portuguese.
// The ASCII controller profiles use English for Russian, Turkish and Polish interfaces.
function ncColumn(language){
 if(language==null)return 0;
 return ({pt:6,en:1,es:2,de:3,it:4,fr:5,ru:1,tr:1,pl:1})[language]??1;
}

export function ncTranslator(language,catalog){
 const column=ncColumn(language);
 return (key,...values)=>{
  const row=catalog[key],template=row[column]??row[0];
  return template.replace(/\{(\d+)\}/g,(_,index)=>values[index]);
 };
}

const ncTools={
 tap:['MACHO DE ROSCAR','TAP','MACHO DE ROSCAR','GEWINDEBOHRER','MASCHIO','TARAUD'],
 threadMill:['FRESA DE ROSCA','THREAD MILL','FRESA DE ROSCAR','GEWINDEFRAESER','FRESA PER FILETTARE','FRAISE A FILETER'],
 flat:['PLANA','FLAT END MILL','FRESA PLANA','SCHAFTFRAESER','FRESA PIANA','FRAISE PLATE'],
 ball:['ESFERICA','BALL END MILL','FRESA ESFERICA','KUGELFRAESER','FRESA SFERICA','FRAISE SPHERIQUE'],
 'tapered-ball':['CONICA ESFERICA','TAPERED BALL END MILL','CONICA ESFERICA','KONISCHER KUGELFRAESER','CONICA SFERICA','FRAISE CONIQUE SPHERIQUE'],
 bull:['TOPO COM RAIO DE CANTO','BULL NOSE','TORICA','ECKRADIUSFRAESER','TORICA','TORIQUE'],
 'tapered-flat':['CONICA DE TOPO RETO','TAPERED FLAT','CONICA PLANA','KONISCH FLACH','CONICA PIANA','CONIQUE PLATE'],
 form:['PERFIL PERSONALIZADO','FORM MILL','PERFIL PERSONALIZADO','FORMFRAESER','FRESA SAGOMATA','FRAISE DE FORME'],
 barrel:['FRESA BARRIL','BARREL MILL','FRESA DE BARRIL','TONNENFRAESER','FRESA A BOTTE','FRAISE TONNEAU'],
 roundover:['ARREDONDAMENTO DE BORDAS','EDGE ROUNDOVER','REDONDEO DE BORDES','ABRUNDFRAESER','ARROTONDAMENTO BORDI','ARRONDI DES BORDS'],
 'face-mill':['FACEAMENTO COM PASTILHAS','INDEXABLE FACE MILL','PLANEADO CON PLAQUITAS','PLANFRAESER','SPIANATURA A INSERTI','SURFACAGE A PLAQUETTES'],
 't-slot':['CANAL T','T-SLOT','RANURA EN T','T-NUT','CAVA A T','RAINURE EN T'],keyhole:Array(6).fill('KEYHOLE'),
 dovetail:['RABO DE ANDORINHA','DOVETAIL','COLA DE MILANO','SCHWALBENSCHWANZ','CODA DI RONDINE','QUEUE D ARONDE'],
 vbit:['EM V','V-BIT','FRESA EN V','V-FRAESER','FRESA A V','FRAISE EN V'],
 center:['BROCA DE CENTRO','CENTER DRILL','BROCA DE CENTRAR','ZENTRIERBOHRER','PUNTA DA CENTRO','FORET A CENTRER'],
 countersink:['ESCAREADOR','COUNTERSINK','AVELLANADOR','KEGELSENKER','SVASATORE','FRAISE A FRAISURER'],
 reamer:['ALARGADOR','REAMER','ESCARIADOR','REIBAHLE','ALESATORE','ALESOIR'],
 drill:['BROCA','DRILL','BROCA','BOHRER','PUNTA','FORET']
};
export function ncToolName(type,language){
 if(!language||!Object.hasOwn(ncTools,type))return type;
 return ncTranslator(language,ncTools)(type);
}

// Only the exact generated name for this operation may change. Project names
// are stored in Portuguese for XYZ, and in the creation language for rotary.
const ncOperations={
 screwSeat:['Alojamentos de parafusos','Screw seats','Alojamientos de tornillos','Schraubensitze','Sedi per viti','Logements de vis'],
 bore:['Fresamento de furos','Bore milling','Fresado de agujeros','Bohrfraesen','Fresatura di fori','Fraisage de trous'],
 chamfer:['Chanfro 2D','2D Chamfer','Chaflán 2D','2D-Fase','Smusso 2D','Chanfrein 2D'],
 tap:['Rosqueamento com macho','Rigid tapping','Roscado con macho','Gewindebohren','Maschiatura','Taraudage'],
 thread:['Rosqueamento com fresa','Thread milling','Fresado de roscas','Gewindefraesen','Fresatura di filetti','Fraisage de filets'],
 scallop:['Crista Constante','Scallop','Cresta constante','Konstante Rautiefe','Cresta costante','Crête constante'],
 zContour:['Contorno 3D em Z','Z-Level 3D Contour','Contorno 3D por niveles Z','3D-Z-Ebenenkontur','Contorno 3D a livelli Z','Contour 3D par niveaux Z'],
 vcarve:['Entalhe em V','V-Carve','Tallado en V','V-Gravur','Incisione a V','Gravure en V'],
 photo:['Photo V-Carve'],
 trace:['Gravação em Linha','Trace','Grabado en línea','Liniengravur','Incisione lineare','Gravure en ligne'],
 adaptive2d:['Adaptativo 2D (experimental)','2D Adaptive Clearing - experimental','Desbaste adaptativo 2D - experimental','Adaptiv 2D - experimentell','Adattiva 2D - sperimentale','Adaptatif 2D - expérimental'],
 drill:['Furação','Drilling','Taladrado','Bohren','Foratura','Perçage'],
 adaptive3d:['Desbaste 3D','3D Roughing','Desbaste 3D','3D-Schruppen','Sgrossatura 3D','Ébauche 3D'],
 contours2d:['Desbaste 2D','2D Roughing','Desbaste 2D','2D-Schruppen','Sgrossatura 2D','Ébauche 2D'],
 profile2d:['Contorno 2D','2D Contour','Contorno 2D','2D-Kontur','Contorno 2D','Contour 2D'],
 face:['Faceamento','Face Milling','Planeado','Planfräsen','Spianatura','Surfaçage'],
 rough:['Desbaste em camadas','Layer Roughing','Desbaste por capas','Ebenenweise schruppen','Sgrossatura a livelli','Ébauche par niveaux'],
 parallel:['Paralelo 3D','3D Parallel','Paralelo 3D','3D-Parallelfräsen','Parallelo 3D','Parallèle 3D']
};
export const ncDefaultNames=Object.fromEntries(Object.entries(ncOperations).map(([key,row])=>[key,row[0]]));
const ncSurfaceNames={
 model:['Acabamento rotativo contínuo','Continuous rotary finishing','Acabado rotativo continuo','Kontinuierliches Rotationsschlichten','Finitura rotativa continua','Finition rotative continue','Непрерывная ротационная чистовая обработка','Sürekli döner finiş','Ciągła obrotowa obróbka wykańczająca'],
 rough:['Desbaste rotativo 3D','3D rotary roughing','Desbaste rotativo 3D','3D-Rotationsschruppen','Sgrossatura rotativa 3D','Ébauche rotative 3D','Ротационная черновая обработка 3D','3B döner kaba işleme','Obrotowa obróbka zgrubna 3D'],
 rest:['Redesbaste rotativo','Rotary rest roughing','Redesbaste rotativo','Rotations-Restschruppen','Sgrossatura rotativa del residuo','Reprise d’ébauche rotative','Ротационная доработка остатков','Döner kalan talaş işleme','Obrotowa obróbka zgrubna resztek'],
 relief:['Relevo cilíndrico','Cylindrical relief','Relieve cilíndrico','Zylinderrelief','Rilievo cilindrico','Relief cylindrique','Цилиндрический рельеф','Silindirik rölyef','Relief na walcu']
};
export function ncOperationName(entry,language){
 const p=entry.result?.p??entry.parameters??{},surface=p.rotaryFinish;
 const name=entry.name??'';
 if(!language)return name;
 const column=language==='pt'?0:ncColumn(language);
 const labels=ncOperations[p.operation];
 const rotary=surface&&ncSurfaceNames[surface.roughing?(surface.useRest?'rest':'rough'):surface.mode];
 if(rotary&&(!name||rotary.includes(name)||name===labels?.[0]))return rotary[column];
 if(labels&&(!name||name===labels[0]))return labels[column]??labels[0];
 return name;
}
