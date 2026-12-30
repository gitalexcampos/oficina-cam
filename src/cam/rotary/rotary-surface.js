// Radial roughing and ball / tapered-ball finishing in the part frame. No DOM or CAM imports:
// the same pure solver is used for the portable app and for numerical tests.
const DEG=Math.PI/180, TAU=Math.PI*2, POINT_LIMIT=470000, FACE_LIMIT=1200000;
const messages={
 taper:["Confira o diâmetro da ponta, o ângulo por lado e o corte útil da fresa cônica esférica.","Check the tapered ball end mill tip diameter, taper per side and cutting length.","Revise el diámetro de punta, el ángulo por lado y la longitud de corte de la fresa cónica esférica.","Spitzendurchmesser, Winkel pro Seite und Schneidenlänge des konischen Kugelfräsers prüfen.","Controlla il diametro della punta, l’angolo per lato e la lunghezza di taglio della fresa conica sferica.","Vérifiez le diamètre de pointe, le demi-angle et la longueur de coupe de la fraise conique à bout sphérique.","Проверьте диаметр наконечника, угол на сторону и длину режущей части конической сферической фрезы.","Küresel uçlu konik frezenin uç çapını, tek taraflı koniklik açısını ve kesme boyunu kontrol edin.","Sprawdź średnicę wierzchołka, kąt na stronę i długość części skrawającej frezu stożkowego kulowego.","請檢查錐度球刀的刀尖直徑、單邊錐度與刃長。"],
 sides:["Confira os limites esquerdo e direito em Alturas. A fresa deve caber no trecho de corte. Recalcule o percurso.","Check the left and right limits in Heights. The cutter must fit the cutting span. Recalculate the path.","Revise los límites izquierdo y derecho en Alturas. La fresa debe caber en el tramo de corte. Recalcule la trayectoria.","Linke und rechte Grenze unter Höhen prüfen. Der Fräser muss in den Bearbeitungsbereich passen. Bahn neu berechnen.","Controlla i limiti sinistro e destro in Altezze. La fresa deve rientrare nella zona di taglio. Ricalcola il percorso.","Vérifiez les limites gauche et droite dans Hauteurs. La fraise doit tenir dans la zone de coupe. Recalculez le parcours.","Проверьте левую и правую границы на вкладке «Высоты». Фреза должна помещаться в зоне резания. Пересчитайте траекторию.","Yükseklikler sekmesinde sol ve sağ sınırları kontrol edin. Kesici kesim aralığına sığmalıdır. Takım yolunu yeniden hesaplayın.","Sprawdź lewą i prawą granicę w sekcji Wysokości. Frez musi mieścić się w odcinku skrawania. Przelicz ścieżkę narzędzia ponownie.","請在「高度」中檢查左右界限。切削範圍必須容得下銑刀。請重新計算刀具路徑。"],
 region:['Escolha de 1 a 16 regiões dentro do comprimento da peça, com abertura maior que 0° e até 360°.','Select 1–16 regions within the part length, each with a span greater than 0° and up to 360°.','Seleccione entre 1 y 16 regiones dentro de la longitud de la pieza, con apertura mayor que 0° y hasta 360°.','Wählen Sie 1 bis 16 Bereiche innerhalb der Werkstücklänge mit Öffnung über 0° bis 360°.','Scegliere da 1 a 16 regioni entro la lunghezza del pezzo, con apertura maggiore di 0° e fino a 360°.','Choisissez de 1 à 16 zones dans la longueur de la pièce, avec une ouverture supérieure à 0° et jusqu’à 360°.',"Выберите от 1 до 16 областей в пределах длины детали, каждую с угловым диапазоном больше 0° и не более 360°.","Parça uzunluğu içinde, her biri 0°’den büyük ve en fazla 360° açısal aralığa sahip 1–16 bölge seçin.","Wybierz od 1 do 16 obszarów w obrębie długości części, o rozpiętości większej niż 0° i do 360°.",'請在工件長度範圍內選取 1–16 個區域，每個區域的角度範圍須大於 0° 且不超過 360°。'],
 overlap:['Há regiões sobrepostas. Confira também a passagem por 0°.','Regions overlap. Check the crossing at 0° as well.','Hay regiones superpuestas. Revise también el paso por 0°.','Bereiche überschneiden sich. Prüfen Sie auch den Übergang bei 0°.','Alcune regioni si sovrappongono. Controllare anche il passaggio per 0°.','Des zones se chevauchent. Vérifiez aussi le passage à 0°.',"Области перекрываются. Проверьте также переход через 0°.","Bölgeler çakışıyor. 0° geçişini de kontrol edin.","Obszary nakładają się. Sprawdź też przejście przez 0°.",'區域互相重疊。也請檢查跨越 0° 處。'],
 narrow:['A fresa não cabe na região. Amplie os limites ou use uma fresa menor.','The cutter does not fit the region. Expand the boundaries or use a smaller tool.','La fresa no cabe en la región. Amplíe los límites o use una fresa menor.','Der Fräser passt nicht in den Bereich. Bereich vergrößern oder kleineren Fräser wählen.','La fresa non entra nella zona. Ampliare i limiti o usare una fresa più piccola.','La fraise ne tient pas dans la zone. Élargissez les limites ou utilisez une fraise plus petite.',"Фреза не помещается в области. Расширьте границы или выберите инструмент меньшего диаметра.","Kesici bölgeye sığmıyor. Sınırları genişletin veya daha küçük bir takım kullanın.","Frez nie mieści się w obszarze. Powiększ granice lub użyj mniejszego frezu.",'區域容不下銑刀。請擴大邊界或使用較小的刀具。'],
 sector:['A espiral precisa de 360°. Para um setor parcial, escolha Circular ou Longitudinal.','Spiral needs 360°. For a partial sector, choose Circular or Longitudinal.','La espiral requiere 360°. En un sector parcial, elija Circular o Longitudinal.','Die Spirale benötigt 360°. Für einen Teilbereich Kreis- oder Längsbahnen wählen.','La spirale richiede 360°. Per un settore parziale scegliere Circolare o Longitudinale.','La spirale exige 360°. Pour un secteur partiel, choisissez Circulaire ou Longitudinal.',"Для спирали нужно 360°. Для неполного сектора выберите круговые или продольные проходы.","Spiral için 360° gerekir. Kısmi sektörde Dairesel veya Boyuna seçeneğini kullanın.","Spirala wymaga 360°. Dla wycinka częściowego wybierz strategię Obwodowa lub Wzdłużna.",'螺旋需要 360°。局部扇形區請選擇「圓周」或「縱向」。'],
 rough:['Confira o passo radial, o sobremetal e o bruto do desbaste rotativo.','Check radial stepdown, allowance and stock for rotary roughing.','Revise el paso radial, el sobrematerial y el bruto del desbaste rotativo.','Radiale Zustellung, Aufmaß und Rohling für das Rotationsschruppen prüfen.','Verificare il passo radiale, il sovrametallo e il grezzo della sgrossatura rotativa.','Vérifiez la passe radiale, la surépaisseur et le brut de l’ébauche rotative.',"Проверьте радиальный шаг по глубине, припуск и заготовку для ротационной черновой обработки.","Döner kaba işleme için radyal paso derinliğini, işleme payını ve kütüğü kontrol edin.","Sprawdź krok promieniowy, naddatek i półfabrykat obrotowej obróbki zgrubnej.",'請檢查旋轉粗加工的徑向每層切深、預留量與素材。'],
 roughTool:['Use uma fresa de topo reto ou esférica com corte útil suficiente para o desbaste.','Use a flat or ball end mill with sufficient cutting length for roughing.','Use una fresa plana o esférica con longitud de corte suficiente para desbastar.','Schaft- oder Kugelfräser mit ausreichender Schneidenlänge zum Schruppen verwenden.','Usare una fresa piana o sferica con tagliente sufficiente per la sgrossatura.','Utilisez une fraise plate ou boule avec une longueur taillée suffisante pour l’ébauche.',"Для черновой обработки используйте фрезу с плоским торцом или сферическую фрезу с достаточной длиной режущей части.","Kaba işleme için yeterli kesme boyuna sahip düz veya küresel uçlu bir parmak freze kullanın.","Użyj frezu walcowo-czołowego lub kulowego o długości części skrawającej wystarczającej do obróbki zgrubnej.",'請使用刃長足以進行粗加工的平刀或球刀。'],
 empty:['Não há material acessível para desbastar. Confira o bruto, a fresa e o sobremetal.','No accessible stock to rough. Check stock, tool and allowance.','No hay material accesible para desbastar. Revise bruto, fresa y sobrematerial.','Kein erreichbares Material zum Schruppen. Rohling, Fräser und Aufmaß prüfen.','Nessun materiale accessibile da sgrossare. Verificare grezzo, fresa e sovrametallo.','Aucune matière accessible à ébaucher. Vérifiez le brut, la fraise et la surépaisseur.',"Нет доступного материала для черновой обработки. Проверьте заготовку, инструмент и припуск.","Kaba işlenecek erişilebilir malzeme yok. Kütüğü, takımı ve işleme payını kontrol edin.","Brak dostępnego materiału do obróbki zgrubnej. Sprawdź półfabrykat, frez i naddatek.",'沒有可到達的素材可供粗加工。請檢查素材、刀具與預留量。'],
 settings:['Confira o bruto, o passo, a crista e a tolerância do acabamento rotativo.','Check stock, stepover, scallop and rotary finishing tolerance.','Revise el bruto, el paso, la cresta y la tolerancia del acabado rotativo.','Rohling, Bahnabstand, Rautiefe und Toleranz prüfen.','Verificare grezzo, passo, cresta e tolleranza di finitura rotativa.','Vérifiez le brut, le pas, la crête et la tolérance de finition rotative.',"Проверьте заготовку, поперечный шаг, высоту гребешка и допуск ротационной чистовой обработки.","Kütüğü, yanal adımı, tarak yüksekliğini ve döner finiş toleransını kontrol edin.","Sprawdź półfabrykat, krok, wysokość nierówności i tolerancję obrotowej obróbki wykańczającej.",'請檢查旋轉精加工的素材、側向步距、殘留高度與公差。'],
 tool:["Use uma fresa esférica ou cônica esférica com corte útil suficiente para a profundidade radial.","Use a ball end mill or tapered ball end mill with enough cutting length for the radial depth.","Use una fresa esférica o cónica de punta esférica con longitud de corte suficiente para la profundidad radial.","Kugel- oder konischen Kugelfräser mit ausreichender Schneidenlänge für die radiale Tiefe verwenden.","Usare una fresa sferica o conica a punta sferica con tagliente sufficiente per la profondità radiale.","Utilisez une fraise boule ou conique à bout sphérique avec une longueur taillée suffisante pour la profondeur radiale.","Используйте сферическую или коническую сферическую фрезу с достаточной длиной режущей части.","Radyal derinlik için kesme boyu yeterli bir küresel uçlu freze veya küresel uçlu konik freze kullanın.","Użyj frezu kulowego lub stożkowego kulowego o długości części skrawającej wystarczającej dla głębokości promieniowej.","請使用刃長足以涵蓋徑向深度的球刀或錐度球刀。"],
 model:['Selecione uma única malha 3D válida.','Select a single valid 3D mesh.','Seleccione una única malla 3D válida.','Ein einzelnes gültiges 3D-Netz auswählen.','Selezionare una sola mesh 3D valida.','Sélectionnez un seul maillage 3D valide.',"Выберите одну корректную 3D-сетку.","Geçerli tek bir 3B ağ seçin.","Wybierz jedną prawidłową siatkę 3D.",'請選取單一有效的 3D 網格。'],
 outside:['O modelo ultrapassa o cilindro. Confira o diâmetro, o comprimento e os deslocamentos.','Model extends outside the cylinder. Check diameter, length and offsets.','El modelo sobresale del cilindro. Revise diámetro, longitud y desplazamientos.','Modell außerhalb des Zylinders. Durchmesser, Länge und Versätze prüfen.','Il modello supera il cilindro. Verificare diametro, lunghezza e offset.','Le modèle dépasse du cylindre. Vérifiez diamètre, longueur et décalages.',"Модель выходит за пределы цилиндра. Проверьте диаметр, длину и смещения.","Model silindirin dışına taşıyor. Çapı, uzunluğu ve ofsetleri kontrol edin.","Model wykracza poza walec. Sprawdź średnicę, długość i przesunięcia.",'模型超出圓柱。請檢查直徑、長度與偏移。'],
 relief:['Use um mapa de altura plano, com variação de altura e sem inclinação.','Use a flat, untilted heightmap with height variation.','Use un mapa de altura plano, sin inclinar y con variación de altura.','Ebene, nicht geneigte Höhenkarte mit Höhenunterschieden verwenden.','Usare una mappa piana, non inclinata e con variazioni di altezza.','Utilisez une carte de hauteur plane, sans inclinaison et avec des variations de hauteur.',"Используйте плоскую карту высот без наклона с перепадами высоты.","Yükseklik farkları olan, düz ve eğimsiz bir yükseklik haritası kullanın.","Użyj płaskiej mapy wysokości, ze zróżnicowaniem wysokości i bez nachylenia.",'請使用平坦、未傾斜且有高度變化的高度圖。'],
 gap:['Faltou superfície radial em parte da volta. Confira a malha e o centro do eixo rotativo.','No radial surface on part of the turn. Check the mesh and rotary axis centre.','Falta superficie radial en parte de la vuelta. Revise la malla y el centro del eje giratorio.','Radialfläche fehlt auf einem Teil der Drehung. Netz und Drehachsmitte prüfen.','Superficie radiale assente in parte del giro. Verificare mesh e centro dell’asse rotativo.','Surface radiale absente sur une partie du tour. Vérifiez le maillage et le centre de l’axe rotatif.',"На части оборота нет радиальной поверхности. Проверьте сетку и центр оси вращения.","Turun bir bölümünde radyal yüzey yok. Ağı ve döner eksenin merkezini kontrol edin.","Na części obrotu zabrakło powierzchni promieniowej. Sprawdź siatkę i środek osi obrotowej.",'部分圓周上沒有徑向曲面。請檢查網格與旋轉軸中心。'],
 limit:['Cálculo rotativo muito grande. Aumente o passo ou a tolerância, ou reduza a malha.','Rotary job too large. Increase stepover or tolerance, or simplify the mesh.','Cálculo rotativo demasiado grande. Aumente el paso o la tolerancia, o simplifique la malla.','Rotationsberechnung zu groß. Bahnabstand oder Toleranz erhöhen oder Netz vereinfachen.','Calcolo rotativo troppo grande. Aumentare passo o tolleranza o semplificare la mesh.','Calcul rotatif trop grand. Augmentez le pas ou la tolérance, ou simplifiez le maillage.',"Слишком большой объём ротационной обработки. Увеличьте поперечный шаг или допуск либо упростите сетку.","Döner işleme çok büyük. Yanal adımı veya toleransı artırın ya da ağı sadeleştirin.","Obliczenia obrotowe są zbyt duże. Zwiększ krok lub tolerancję albo zredukuj siatkę.",'旋轉加工計算量過大。請加大側向步距或公差，或簡化網格。'],
 precision:['Não foi possível validar a interpolação na precisão do código. Confira a escala e a tolerância.','Cannot validate interpolation at NC precision. Check scale and tolerance.','No se puede validar la interpolación con la precisión del código. Revise escala y tolerancia.','Interpolation bei NC-Genauigkeit nicht prüfbar. Maßstab und Toleranz prüfen.','Impossibile verificare l’interpolazione alla precisione NC. Verificare scala e tolleranza.','Impossible de valider l’interpolation à la précision CN. Vérifiez l’échelle et la tolérance.',"Не удалось проверить интерполяцию с точностью программы ЧПУ. Проверьте масштаб и допуск.","İnterpolasyon NC hassasiyetinde doğrulanamıyor. Ölçeği ve toleransı kontrol edin.","Nie udało się zweryfikować interpolacji przy dokładności kodu. Sprawdź skalę i tolerancję.",'無法在 NC 精度下驗證插補。請檢查比例與公差。']
};
const positive=v=>Number.isFinite(v)&&v>0;
const sq=x=>x*x;
const cross=(a,b,c,d)=>a*d-b*c;
const clamp=x=>Math.min(1,Math.max(0,x));

function meshForCut(model,c,stock,fail,report){
 const [length,width,height]=model.size,xc=length/2-(c.offsetX??0),
       yc=width/2+(c.offsetY??0),zc=-height/2+(c.offsetZ??0);
 const faces=[],relief=c.mode==='relief',angle=(c.angle??0)*DEG;
 const cos=Math.cos(angle),sin=Math.sin(angle);
 const top=[],seam=new Map();
 let low=Infinity,high=-Infinity,area=0,seamAdjusted=false;
 const add=tri=>{if(faces.length>=FACE_LIMIT)fail('limit');faces.push(tri);};
 for(const t of model.triangles){
  if(!(Array.isArray(t)||ArrayBuffer.isView(t))||t.length!==9||!t.every(Number.isFinite))fail('model');
  for(let k=0;k<9;k+=3){
   if(t[k]<-1e-6||t[k]>length+1e-6||t[k+1]<-1e-6||t[k+1]>width+1e-6||
      t[k+2]>1e-6||t[k+2]<-height-1e-6)fail('model');
  }
  if(!relief){
   const v=[];
   for(let j=0;j<9;j+=3){
    const y=t[j+1]-yc,z=t[j+2]-zc;
    if(y*y+z*z>sq(stock+1e-7))fail('outside');
    v.push(t[j]-xc,y*cos+z*sin,z*cos-y*sin);
   }
   add(v);
   continue;
  }
  // Both heightmap generators wind the top upwards, the base downwards.
  // Neither the bottom fan nor the vertical skirt is part of the pattern.
  const signed=cross(t[3]-t[0],t[4]-t[1],t[6]-t[0],t[7]-t[1]);
  if(signed<=1e-12)continue;
  top.push(t);area+=signed/2;
  for(let k=0;k<9;k+=3){
   const y=t[k+1],z=t[k+2];
   low=Math.min(low,z);high=Math.max(high,z);
   if(y<1e-7||width-y<1e-7){
    const x=t[k],pair=seam.get(x)??[];
    pair[y<width/2?0:1]=z;seam.set(x,pair);
   }
  }
 }
 report(.035);
 if(relief){
  if(!(high-low>1e-8)||Math.abs(area-length*width)>length*width*1e-5||seam.size<2)fail('relief');
  for(const [a,b] of seam.values()){
   if(!Number.isFinite(a+b))fail('relief');
   if(Math.abs(a-b)>1e-7)seamAdjusted=true;
  }
  // Lift the lower lip to its opposite, retaining material at a mismatched
  // seam. Ease back to the original height over a small fraction of a turn.
  function vertex(t,k){
   const x=t[k],y=t[k+1]/width,pair=seam.get(x);
   let z=t[k+2];
   if(pair&&seamAdjusted){
    const d=clamp(1-Math.min(y,1-y)*40);
    const change=Math.max(...pair)-pair[y<.5?0:1];
    z=Math.min(high,z+change*d*d*(3-2*d));
   }
   return [x-xc,y,stock-c.depth*(high-z)/(high-low)];
  }
  function wrap([x,y,r]){
   const a=angle+TAU*((y>=1-1e-12?0:y)-.5);
   return [x,r*Math.sin(a),r*Math.cos(a)];
  }
  // Slice each source triangle in the unrolled plane before wrapping.
  // In particular a two-row map must never collapse to a single meridian.
  function clip(poly,y,sign){
   const result=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],d0=(a[1]-y)*sign,d1=(b[1]-y)*sign;
    if(d0>=0)result.push(a);
    if(d0*d1<0){
     const u=d0/(d0-d1);
     result.push([a[0]+(b[0]-a[0])*u,y,a[2]+(b[2]-a[2])*u]);
    }
   }
   return result;
  }
  const maxArc=Math.min(.15,Math.sqrt(2*c.tolerance/stock));
  for(const t of top){
   const v=[vertex(t,0),vertex(t,3),vertex(t,6)];
   const lo=Math.min(v[0][1],v[1][1],v[2][1]),hi=Math.max(v[0][1],v[1][1],v[2][1]);
   const count=Math.max(1,Math.ceil((hi-lo)*TAU/maxArc));
   if(count>FACE_LIMIT)fail('limit');
   for(let i=0;i<count;i++){
    let strip=v;
    if(i)strip=clip(strip,lo+(hi-lo)*i/count,1);
    if(i+1<count)strip=clip(strip,lo+(hi-lo)*(i+1)/count,-1);
    const w=strip.map(wrap);
    for(let k=2;k<w.length;k++)add([...w[0],...w[k-1],...w[k]]);
   }
  }
 }
 if(!faces.length)fail('model');
 report(.08);
 return {faces,seamAdjusted};
}

// Partition once in stock coordinates. Per tool pose only the query frame
// changes, never the mesh. Visit the outermost children first.
function buildIndex(faces){
 function split(lo,hi){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=lo;i<hi;i++){
   const t=faces[i];
   x0=Math.min(x0,t[0],t[3],t[6]);x1=Math.max(x1,t[0],t[3],t[6]);
   y0=Math.min(y0,t[1],t[4],t[7]);y1=Math.max(y1,t[1],t[4],t[7]);
   z0=Math.min(z0,t[2],t[5],t[8]);z1=Math.max(z1,t[2],t[5],t[8]);
  }
  const x=(x1+x0)/2,y=(y1+y0)/2,z=(z1+z0)/2,dx=(x1-x0)/2,dy=(y1-y0)/2,dz=(z1-z0)/2;
  const node={x,y,z,dx,dy,dz,lo,hi,left:null,right:null};
  if(hi-lo<=8)return node;
  const axis=dx>=dy&&dx>=dz?0:dy>=dz?1:2,pivot=3*[x,y,z][axis];
  let mid=lo;
  for(let i=lo;i<hi;i++){
   const t=faces[i];
   if(t[axis]+t[axis+3]+t[axis+6]<pivot){
    faces[i]=faces[mid];faces[mid++]=t;
   }
  }
  if(Math.min(mid-lo,hi-mid)<(hi-lo)/32)mid=(lo+hi)>>1;
  node.left=split(lo,mid);node.right=split(mid,hi);
  return node;
 }
 return split(0,faces.length);
}

// In the moving frame each point on a face contributes
// h + sqrt(ball² - x² - u²) to the outermost permissible centre height.
// The maximum is either tangent to the plane inside the projected triangle
// or on an edge (including its endpoints). No assumptions about face winding,
// cavities or the number of layers at the same X and angle are needed.
// For a flat disk, maximize h alone over the same projected disk. The
// extreme is a vertex, an edge / circle intersection or the point of the
// circle in the steepest uphill direction in the triangle's plane.
// A tapered ball has a spherical cap up to d=R cos(alpha), then the
// tangent line. Inflating R at the same centre offsets BOTH by the same
// normal margin. Extending the cone beyond the flute cannot lift any
// valid cut: stock - tipZ is required to be <= flute.
function contactSolver(faces,root,ball,disk=false,cone=null){
 const rr=ball*ball,rise=disk?0:ball;
 const shoulder=cone?ball*cone.cos:ball,shoulder2=shoulder*shoulder;
 const extent=cone?cone.radius+(ball-cone.r)/cone.cos:ball;
 function lift(d2){
  return d2<=shoulder2?Math.sqrt(Math.max(0,rr-d2)):
   ball*cone.sin-(Math.sqrt(d2)-shoulder)/cone.slope;
 }
 let x,s,c,sa,ca,best;
 function edge(ax,ay,az,bx,by,bz){
  const dx=bx-ax,dy=by-ay,dz=bz-az,d=dx*dx+dy*dy;
  if(d<1e-22){
   if(cone){best=Math.max(best,Math.max(az,bz)+lift(ax*ax+ay*ay));return;}
   const q=rr-ax*ax-ay*ay;
   if(q>=0)best=Math.max(best,Math.max(az,bz)+(disk?0:Math.sqrt(q)));
   return;
  }
  const t0=-(ax*dx+ay*dy)/d;
  const nearest=sq(ax+t0*dx)+sq(ay+t0*dy);
  const q=rr-nearest;
  if(cone){
   // Maximize linear height minus radial offset along this edge. The
   // derivative is continuous at tangency. Use the sphere's stationary
   // point if it lies on the cap, otherwise solve the cone derivative.
   let t;
   if(q>=0){
    t=clamp(t0+dz*Math.sqrt(q/(d*(d+dz*dz))));
    const d2=sq(ax+t*dx)+sq(ay+t*dy);
    if(d2<=shoulder2){best=Math.max(best,az+t*dz+lift(d2));return;}
   }
   const k=dz*cone.slope;
   t=k*k>=d?(k>0?1:0):clamp(t0+k*Math.sqrt(nearest/(d*(d-k*k))));
   best=Math.max(best,az+t*dz+lift(sq(ax+t*dx)+sq(ay+t*dy)));
   return;
  }
  if(q<0)return;
  const delta=disk?(dz<0?-1:1)*Math.sqrt(q/d):dz*Math.sqrt(q/(d*(d+dz*dz)));
  const t=clamp(t0+delta);
  const h=rr-sq(ax+t*dx)-sq(ay+t*dy);
  if(h>=-1e-12)best=Math.max(best,az+t*dz+(disk?0:Math.sqrt(Math.max(0,h))));
 }
 function test(t){
  const ax=t[0]-x,bx=t[3]-x,cx=t[6]-x;
  if(Math.min(ax,bx,cx)>extent||Math.max(ax,bx,cx)<-extent)return;
  const ay=t[1]*c-t[2]*s,by=t[4]*c-t[5]*s,cy=t[7]*c-t[8]*s;
  if(Math.min(ay,by,cy)>extent||Math.max(ay,by,cy)<-extent)return;
  const az=t[1]*s+t[2]*c,bz=t[4]*s+t[5]*c,cz=t[7]*s+t[8]*c;
  if(Math.max(az,bz,cz)+rise<=best)return;
  const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
  const nz=ux*vy-uy*vx;
  if(Math.abs(nz)>1e-15){
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz;
   const k=ball*Math.sign(nz)/(disk?Math.sqrt(nx*nx+ny*ny)||1:Math.sqrt(nx*nx+ny*ny+nz*nz));
   const px=-nx*k-ax,py=-ny*k-ay;
   const u=(px*vy-py*vx)/nz,v=(ux*py-uy*px)/nz;
   // A plane steeper than the flank attains its maximum on an edge.
   if((!cone||nz*k>=ball*cone.sin)&&u>=-1e-11&&v>=-1e-11&&u+v<=1+1e-11){
    best=Math.max(best,az+u*uz+v*vz+(disk?0:nz*k));
    return;
   }
  }
  edge(ax,ay,az,bx,by,bz);edge(bx,by,bz,cx,cy,cz);edge(cx,cy,cz,ax,ay,az);
 }
 function visit(n){
  const dx=Math.max(0,Math.abs(n.x-x)-n.dx);
  if(dx>extent)return;
  const dy=Math.max(0,Math.abs(n.y*c-n.z*s)-ca*n.dy-sa*n.dz);
  const d2=dx*dx+dy*dy;
  if(d2>extent*extent||n.y*s+n.z*c+n.dy*sa+n.dz*ca+(disk?0:lift(d2))<=best)return;
  if(n.left){
   const a=n.left,b=n.right;
   if((a.y-b.y)*s+(a.z-b.z)*c>=0){visit(a);visit(b);}
   else{visit(b);visit(a);}
  }else for(let i=n.lo;i<n.hi;i++)test(faces[i]);
 }
 return (xx,aa)=>{
  x=xx;s=Math.sin(aa);c=Math.cos(aa);sa=Math.abs(s);ca=Math.abs(c);
  best=-Infinity;visit(root);
  return best;
 };
}

// Endpoints have already been proved clear with an oversized ball. The
// shortest distance between an edge and the interior of the centre chord
// is found by projecting the edge perpendicular to the chord. If the nearest
// point is beyond an endpoint the endpoint certificate already applies.
function segmentVerifier(faces,root,stock,r,margin,capOnly=false){
 let ax,ay,az,dx,dy,dz,len2,rr,midX,s,c,sa,ca,proj,low,high,spanX;
 function nearEdge(t,i,j){
  const px=t[i]-ax,py=t[i+1]-ay,pz=t[i+2]-az;
  const ex=t[j]-t[i],ey=t[j+1]-t[i+1],ez=t[j+2]-t[i+2];
  const u=(px*dx+py*dy+pz*dz)/len2,v=(ex*dx+ey*dy+ez*dz)/len2;
  const vx=ex-v*dx,vy=ey-v*dy,vz=ez-v*dz;
  const d=vx*vx+vy*vy+vz*vz;
  // A parallel edge spanning the chord is covered at an endpoint. If it
  // is shorter than the chord, either edge endpoint gives the distance.
  const k=d>1e-22?clamp(-(px*vx+py*vy+pz*vz)/d):0;
  const m=u+v*k;
  if(m<=0||m>=1)return false;
  return sq(px+ex*k-dx*m)+sq(py+ey*k-dy*m)+sq(pz+ez*k-dz*m)<rr;
 }
 function pierces(t){
  // With clear endpoints, a closest point strictly inside a face and the
  // segment either intersects the plane or ties an edge/endpoint.
  const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2];
  const hx=dy*vz-dz*vy,hy=dz*vx-dx*vz,hz=dx*vy-dy*vx;
  const det=ux*hx+uy*hy+uz*hz;
  if(Math.abs(det)<1e-20)return false;
  const px=ax-t[0],py=ay-t[1],pz=az-t[2];
  const u=(px*hx+py*hy+pz*hz)/det;
  if(u<0||u>1)return false;
  const qx=py*uz-pz*uy,qy=pz*ux-px*uz,qz=px*uy-py*ux;
  const v=(dx*qx+dy*qy+dz*qz)/det;
  if(v<0||u+v>1)return false;
  const k=(vx*qx+vy*qy+vz*qz)/det;
  return k>0&&k<1;
 }
 function shaftPossible(t){
  // Clip to points which could rise above the ball equator. Test their
  // projected polygon against the shank enlarged by half the pose change.
  const v=[];
  for(let i=0;i<9;i+=3){
   const j=(i+3)%9,h=t[i+1]*s+t[i+2]*c-low,k=t[j+1]*s+t[j+2]*c-low;
   const x=t[i]-midX,y=t[i+1]*c-t[i+2]*s;
   if(h>=0)v.push(x,y);
   if(h*k<0){
    const f=h/(h-k);
    v.push(x+f*(t[j]-t[i]),y+f*((t[j+1]-t[i+1])*c-(t[j+2]-t[i+2])*s));
   }
  }
  let pos=false,neg=false;
  for(let i=0;i<v.length;i+=2){
   const j=(i+2)%v.length,x=v[i],y=v[i+1],ex=v[j]-x,ey=v[j+1]-y;
   const q=x*ey-y*ex;
   if(q>0)pos=true;
   if(q<0)neg=true;
   const k=clamp(-(x*ex+y*ey)/(ex*ex+ey*ey||1));
   if(sq(x+ex*k)+sq(y+ey*k)<=proj*proj)return true;
  }
  return v.length>=6&&pos!==neg;
 }
 function visit(n){
  if(Math.abs(n.x-midX)>n.dx+spanX||Math.abs(n.y*c-n.z*s)>ca*n.dy+sa*n.dz+proj)return true;
  const h=n.y*s+n.z*c+n.dy*sa+n.dz*ca;
  if(h<low-r)return true;
  if(n.left)return visit(n.left)&&visit(n.right);
  for(let i=n.lo;i<n.hi;i++){
   const t=faces[i];
   if(Math.min(t[0],t[3],t[6])>midX+spanX||Math.max(t[0],t[3],t[6])<midX-spanX)continue;
   if(nearEdge(t,0,3)||nearEdge(t,3,6)||nearEdge(t,6,0)||pierces(t))return false;
   if(!capOnly&&h>=low&&high>=low&&shaftPossible(t))return false;
  }
  return true;
 }
 return (a,b)=>{
  const arc=Math.abs(b[1]-a[1])*DEG,travel=Math.hypot(b[0]-a[0],stock*arc);
  // In the cutter frame every material point moves by at most 'travel'
  // relative to the lower endpoint, before the additional outward lift.
  if(travel<=margin-1e-8)return true;
  // The real interpolant is not a straight line in the stock frame.
  // Max chord error <= max |centre''(t)| / 8 on a unit time interval.
  const sag=(Math.max(Math.abs(a[2]+r),Math.abs(b[2]+r))*arc*arc+2*Math.abs(a[2]-b[2])*arc)/8;
  if(sag>margin*.8)return false;
  const a0=a[1]*DEG,a1=b[1]*DEG,m=(a0+a1)/2;
  ax=a[0];ay=(a[2]+r)*Math.sin(a0);az=(a[2]+r)*Math.cos(a0);
  dx=b[0]-ax;dy=(b[2]+r)*Math.sin(a1)-ay;dz=(b[2]+r)*Math.cos(a1)-az;
  len2=dx*dx+dy*dy+dz*dz;
  rr=sq(r+sag+1e-8);midX=ax+dx/2;
  s=Math.sin(m);c=Math.cos(m);sa=Math.abs(s);ca=Math.abs(c);
  spanX=r+Math.abs(dx)/2+1e-8+(capOnly?sag:0);proj=r+travel/2+1e-8+(capOnly?sag:0);
  low=Math.min(a[2],b[2])+r-stock*arc/2-1e-8;high=stock;
  if(capOnly)low-=sag;
  return visit(root);
 };
}

// For a flat cutter the entire end disk, including its rim, has to clear
// every face between poses. In tool coordinates a moving triangle is inside
// the hull of its six endpoint vertices enlarged by stock * deltaA² / 8.
// Clip that hull at the end plane. A separating line between the remaining
// XY polygon and the disk certifies both the end face and the full shank.
// The same test certifies the conical flank above its tangency circle.
// At each clipped vertex the required projection is affine in height,
// so one common separating direction also separates the entire hull.
function diskVerifier(faces,root,stock,r,margin,cone=null){
 let x0,x1,z0,z1,s0,s1,c0,c1,midX,dx,sag,reach,base,lo,hi;
 let rim;
 const v=new Float64Array(18);
 function separate(x,y,h=0){
  const d2=x*x+y*y;
  const radius=cone?rim+h*cone.slope:reach;
  if(d2<=radius*radius)return false;
  const a=Math.atan2(y,x),w=Math.acos(radius/Math.sqrt(d2));
  if(base===undefined){base=a;lo=-w;hi=w;return true;}
  let delta=a-base;
  if(delta>Math.PI)delta-=TAU;
  if(delta< -Math.PI)delta+=TAU;
  lo=Math.max(lo,delta-w);hi=Math.min(hi,delta+w);
  return hi>lo+1e-12;
 }
 function test(t){
  base=undefined;
  for(let j=0;j<9;j+=3){
   const x=t[j],y=t[j+1],z=t[j+2];
   v[j]=x-x0;v[j+1]=y*c0-z*s0;v[j+2]=y*s0+z*c0-z0+sag;
   v[j+9]=x-x1;v[j+10]=y*c1-z*s1;v[j+11]=y*s1+z*c1-z1+sag;
  }
  // The vertices of a clipped hull are either original points or edge
  // crossings. Including the interior diagonals only adds redundant points.
  for(let i=0;i<18;i+=3){
   if(v[i+2]<0)continue;
   if(!separate(v[i],v[i+1],v[i+2]))return false;
   for(let j=0;j<18;j+=3)if(v[j+2]<0){
    const u=v[i+2]/(v[i+2]-v[j+2]);
    if(!separate(v[i]+u*(v[j]-v[i]),v[i+1]+u*(v[j+1]-v[i+1])))return false;
   }
  }
  return true;
 }
 function visit(n){
  if(Math.abs(n.x-midX)>n.dx+dx+reach)return true;
  const h0=n.y*s0+n.z*c0+Math.abs(s0)*n.dy+Math.abs(c0)*n.dz-z0;
  const h1=n.y*s1+n.z*c1+Math.abs(s1)*n.dy+Math.abs(c1)*n.dz-z1;
  if(Math.max(h0,h1)<-sag)return true;
  const u0=n.y*c0-n.z*s0,u1=n.y*c1-n.z*s1;
  const w0=n.dy*Math.abs(c0)+n.dz*Math.abs(s0),w1=n.dy*Math.abs(c1)+n.dz*Math.abs(s1);
  if(Math.min(u0-w0,u1-w1)>reach||Math.max(u0+w0,u1+w1)<-reach)return true;
  if(n.left)return visit(n.left)&&visit(n.right);
  for(let i=n.lo;i<n.hi;i++)if(!test(faces[i]))return false;
  return true;
 }
 return (a,b)=>{
  const arc=Math.abs(b[1]-a[1])*DEG;
  if(Math.hypot(b[0]-a[0],stock*arc)<=margin-1e-8)return true;
  x0=a[0];x1=b[0];z0=a[2];z1=b[2];midX=(x0+x1)/2;dx=Math.abs(x1-x0)/2;
  const t0=(a[1]%360)*DEG,t1=(b[1]%360)*DEG;
  s0=Math.sin(t0);s1=Math.sin(t1);c0=Math.cos(t0);c1=Math.cos(t1);
  sag=stock*arc*arc/8+1e-8;reach=r+sag;
  if(cone){
   rim=(r+sag)*cone.cos;
   reach=cone.radius+sag/cone.cos;
   // test() adds sag to the vertex heights for a disk. For the cone,
   // clip at the actual tangent height of the sag-inflated profile.
   const shift=r-(r+sag)*cone.sin+sag;
   z0+=shift;z1+=shift;
  }
  return visit(root);
 };
}

// Insert each shell intersection once, on the NC grid. All layers then
// follow the same X/A knots. For layer i the command at each knot is
// max(protected Z, stock - i * stepDown). Consecutive commands differ by
// at most stepDown, so the same bound applies throughout each linear block.
// Lifting along the already-cleared cutter axis preserves the certificate.
function roughLayers(profiles,c,stock,stats,progress,fail){
 const stepUM=Math.floor(c.stepDown*1000+1e-8),top=Math.ceil(stock*1000-1e-8);
 const layers=Math.ceil((top-Math.round(stats.minZ*1000))/stepUM);
 if(layers<=0)fail('empty');
 if(layers>2000||layers*profiles.length>POINT_LIMIT)fail('limit');
 let knots=0;
 const grid=profiles.map(path=>{
  const out=[path[0]];
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],z0=Math.round(a[2]*1000),z1=Math.round(b[2]*1000);
   if(z0!==z1){
    const sign=Math.sign(z1-z0);
    let j=sign>0?Math.ceil((top-z0)/stepUM)-1:Math.max(0,Math.floor((top-z0)/stepUM)+1);
    for(;j>=0&&j<layers;j-=sign){
     const h=top-j*stepUM;
     if((h-z1)*sign>=0)break;
     const f=(h-z0)/(z1-z0);
     if(knots+out.length>=POINT_LIMIT)fail('limit');
     out.push([+(a[0]+(b[0]-a[0])*f).toFixed(3),+(a[1]+(b[1]-a[1])*f).toFixed(5),h/1000]);
    }
   }
   out.push(b);
  }
  knots+=out.length;
  if(knots>POINT_LIMIT)fail('limit');
  return out;
 });
 if(knots*layers>20000000)fail('limit');
 const paths=[],layerStarts=[];
 let points=0,skippedAir=0,turns=0,minZ=Infinity,maxZ=-Infinity;
 for(let layer=0;layer<layers;layer++){
  const upper=(top-layer*stepUM)/1000,floor=(top-(layer+1)*stepUM)/1000;
  layerStarts.push(paths.length);
  for(const line of grid){
   let path=[];
   function emit(v){
    const pt=[v[0],v[1],Math.max(v[2],floor)];
    const b=path.at(-1);
    if(b&&pt[0]===b[0]&&pt[1]===b[1]&&pt[2]===b[2])return;
    // A straight, horizontal shelf needs just its two ends for a linear
    // traverse. Retain rotary knots to keep the existing sweep resolution.
    if(path.length>=2&&c.strategy==='longitudinal'&&b[2]===pt[2]&&path.at(-2)[2]===pt[2]){
     path[path.length-1]=pt;
    }else path.push(pt);
   }
   function close(){
    if(path.length>1&&(path[0][0]!==path.at(-1)[0]||path[0][1]!==path.at(-1)[1])){
     points+=path.length;
     if(points+4*paths.length>POINT_LIMIT)fail('limit');
     turns+=Math.abs(path.at(-1)[1]-path[0][1])/360;
     for(const pt of path){minZ=Math.min(minZ,pt[2]);maxZ=Math.max(maxZ,pt[2]);}
     paths.push(path);
    }
    path=[];
   }
   for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    if(a[2]>=upper&&b[2]>=upper){skippedAir++;if(path.length)close();continue;}
    if(!path.length)emit(a);
    emit(b);
   }
   if(path.length)close();
  }
  const start=layerStarts.at(-1);
  if(paths.length===start)fail(layer?'precision':'empty');
  if(c.strategy==='spiral'){
   // Traverse the identical certified helix backwards on alternate layers.
   // Between separated cuts A may move only in the safe plane. Choose its
   // nearest equivalent turn without ever reducing a cutting span modulo 360.
   if(layer%2){
    for(let i=start,j=paths.length-1;i<j;i++,j--){
     const tmp=paths[i];paths[i]=paths[j];paths[j]=tmp;
    }
    for(let i=start;i<paths.length;i++)paths[i].reverse();
   }
   for(let i=start;i<paths.length;i++){
    const from=i?paths[i-1].at(-1)[1]:0;
    const shift=360*Math.round((from-paths[i][0][1])/360);
    if(shift)for(const pt of paths[i])pt[1]=+(pt[1]+shift).toFixed(5);
   }
  }
  progress(.8+.2*(layer+1)/layers);
 }
 return {paths,stats:{...stats,roughing:true,layers,layerStarts,passes:paths.length,turns,points,minZ,maxZ,
  maxDepth:Math.max(0,stock-minZ),stepDown:stepUM/1000,allowance:c.allowance,skippedAir}};
}

// G54 X, material-frame angles before reversing A. A sector is a single
// positive interval, including one that straddles 0 or the +/-180 seam.
function surfaceWindows(c,length,offset,r,fail){
 const lo=offset-length/2,hi=offset+length/2,eps=1e-8;
 if(!Object.hasOwn(c,'regions'))return [{start:lo,end:hi,width:length}];
 if(!Array.isArray(c.regions)||!c.regions.length||c.regions.length>16)fail('region');
 const out=[];
 for(const value of c.regions){
  const {x0,x1,a0,span}=value??{};
  if(![x0,x1,a0,span].every(Number.isFinite)||x0<lo-eps||x1>hi+eps||
     x1<=x0||Math.abs(a0)>360||span<=0||span>360)fail('region');
  if(span<360&&c.strategy==='spiral')fail('sector');
  for(const {region:b} of out){
   if(Math.min(x1,b.x1)-Math.max(x0,b.x0)<=eps)continue;
   for(let n=-2;n<=2;n++){
    const from=b.a0+360*n;
    if(Math.min(a0+span,from+b.span)-Math.max(a0,from)>eps)fail('overlap');
   }
  }
  // Reserve the physical radius, then quantize inward before generating
  // the first or last station. A raised stock allowance cannot enlarge X.
  const start=Math.ceil((x0+r)*1000-1e-9)/1000,end=Math.floor((x1-r)*1000+1e-9)/1000;
  if(end<=start)fail('narrow');
  out.push({start,end,width:end-start,region:{x0,x1,a0,span},
   base:a0-360*Math.round((a0+span/2)/360),partial:span<360});
 }
 return out;
}

// For a fixed A, intersect every candidate triangle with the real cutter
// strip. A convex clipped face projects to a closed X interval. The union
// identifies where we have a witness even between two sampled contacts.
function axialSupport(root,faces,angle,radius,start,end,budget){
 const s=Math.sin(angle*DEG),c=Math.cos(angle*DEG),spans=[];
 function visit(n){
  if(n.x+n.dx<start||n.x-n.dx>end)return;
  if(Math.abs(n.y*c-n.z*s)>radius+Math.abs(c)*n.dy+Math.abs(s)*n.dz)return;
  if(n.left){
   visit(n.left);
   visit(n.right);
   return;
  }
  for(let i=n.lo;i<n.hi;i++){
   if(--budget.left<0)budget.fail('limit');
   const t=faces[i];
   let lo=Infinity,hi=-Infinity;
   for(let j=0;j<9;j+=3){
    const k=(j+3)%9,y=t[j+1]*c-t[j+2]*s,v=t[k+1]*c-t[k+2]*s;
    if(Math.abs(y)<=radius){
     lo=Math.min(lo,t[j]);
     hi=Math.max(hi,t[j]);
    }
    for(const edge of [-radius,radius]){
     if((y-edge)*(v-edge)>=0)continue;
     const x=t[j]+(edge-y)*(t[k]-t[j])/(v-y);
     lo=Math.min(lo,x);
     hi=Math.max(hi,x);
    }
   }
   if(hi>=start&&lo<=end)spans.push([Math.max(start,lo),Math.min(end,hi)]);
  }
 }
 visit(root);
 const ranges=[];
 for(const span of spans.sort((a,b)=>a[0]-b[0])){
  const tail=ranges.at(-1);
  if(!tail||span[0]>tail[1]+1e-10)ranges.push(span);
  else tail[1]=Math.max(tail[1],span[1]);
 }
 return ranges.map(([a,b])=>[Math.ceil(a*1000-1e-8)/1000,Math.floor(b*1000+1e-8)/1000]).filter(([a,b])=>b>a);
}

export function rotarySurfacePaths(model,p,progress=()=>{},lang='en',exclusion=null,allowBands=false){
 const config=p?.rotaryFinish;
 try{
  return surfacePlan(model,p,progress,lang,exclusion,false);
 }catch(error){
  // Retry only a missing radial turn. Never hide a precision, travel,
  // tool-length or workholding failure by changing the cutting strategy.
  if(!allowBands||error?.rotaryGap!==true||config?.mode!=='model'||config.useRest||
     config.regions?.some(w=>w.span!==360))throw error;
  return surfacePlan(model,p,progress,lang,exclusion,true);
 }
}

function surfacePlan(model,p,progress,lang,exclusion,bands){
 const n=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(lang);
 const fail=k=>{throw Object.assign(Error(messages[k][n<0?1:n]),{rotaryGap:k==='gap'});};
 const c=bands?{...p.rotaryFinish,strategy:'longitudinal'}:p?.rotaryFinish;
 if(!c||p.operation!=='parallel'||!['relief','model'].includes(c.mode)||
    !['circular','longitudinal','spiral'].includes(c.strategy)||
    ![c.diameter,c.length,c.step,c.tolerance,c.scallop,c.clearance].every(x=>positive(x)&&x<=10000)||
    c.clearance<.1||![c.offsetX,c.offsetY,c.offsetZ,c.angle].every(x=>x==null||Number.isFinite(x))||
    Math.abs(c.angle??0)>360||typeof c.reverse!=='boolean')fail('settings');
 const rough=c.roughing===true,disk=rough&&p.tool==='flat';
 if(rough&&(!Number.isFinite(c.stepDown)||c.stepDown<.001||c.stepDown>10000||
    !Number.isFinite(c.allowance)||c.allowance<0||c.allowance>10000||typeof c.useRest!=='boolean'||c.prepared!==false))fail('rough');
 const tapered=!rough&&p.tool==='tapered-ball';
 if((!disk&&!tapered&&p.tool!=='ball')||!positive(p.diameter)||!positive(p.flute)||p.tool==='ball'&&p.flute<p.diameter/2)fail(rough?'roughTool':'tool');
 if(!Array.isArray(model?.size)||model.size.length!==3||!model.size.every(positive)||
    !Array.isArray(model.triangles)||!model.triangles.length||model.assemblyParts||model.dxf)fail('model');
 if(model.triangles.length>FACE_LIMIT)fail('limit');
 const stock=c.diameter/2,r=p.diameter/2,length=model.size[0],offset=c.offsetX??0;
 if(length+2*Math.abs(offset)>c.length+1e-7)fail('outside');
 // The portable worker is self-contained. Match cutterProfile: diameter
 // is the tip diameter and the taper is measured per side from the axis.
 let cone=null;
 if(tapered){
  if(!positive(p.taperAngle)||p.taperAngle>45)fail('taper');
  const a=p.taperAngle*DEG,cos=Math.cos(a),sin=Math.sin(a),slope=Math.tan(a);
  const tangentZ=r*(1-sin),radius=r*cos+(p.flute-tangentZ)*slope;
  if(!(slope>0)||p.flute<tangentZ||!positive(radius)||radius>1000)fail('taper');
  cone={r,cos,sin,slope,tangentZ,radius};
 }
 const envelope=cone?.radius??r;
 const windows=surfaceWindows(c,length,offset,envelope,fail);
 // Distances are from the ends of the blank, not the offset mesh. Restrict
 // centres before sampling, including the edge laps of a continuous spiral.
 // Zero leaves that end subject to the original region and hardware limits.
 if(p.rotarySides!==undefined){
  const {left,right}=p.rotarySides??{};
  if(![left,right].every(x=>Number.isFinite(x)&&x>=0)||left+right>=c.length)fail('sides');
  const lo=left?Math.ceil((left-c.length/2+envelope)*1000-1e-9)/1000:-Infinity;
  const hi=right?Math.floor((c.length/2-right-envelope)*1000+1e-9)/1000:Infinity;
  if(left||right)for(const w of windows){
   w.start=Math.max(w.start,lo);
   w.end=Math.min(w.end,hi);
   w.width=w.end-w.start;
   if(w.width<.001-1e-9)fail('sides');
  }
 }
 if(exclusion){
  // Restrict the cutter-centre domain BEFORE planning passes, layer
  // intersections and rest machining. Never truncate a validated spiral.
  for(const w of windows){
   w.start=Math.max(w.start,exclusion.lo);
   w.end=Math.min(w.end,exclusion.hi);
   w.width=w.end-w.start;
   if(!(w.width>=.001-1e-9))throw Error(exclusion.failure);
  }
 }
 if(c.tolerance<.004)fail('precision');
 if(c.mode==='relief'){
  if(c.offsetY||c.offsetZ||!positive(c.depth)||c.depth>=stock)fail('settings');
  if(!rough&&!c.regions&&c.depth>p.flute)fail('tool');
 }
 const circular=c.strategy==='circular',spiral=c.strategy==='spiral',longitudinal=c.strategy==='longitudinal';
 const circumference=TAU*stock,scallop=Math.min(c.scallop,cone?.tangentZ??r),chord=Math.sqrt(scallop*(2*r-scallop));
 // On a convex cylinder the same projected spacing leaves a higher crest
 // than on a plane. This is the exact circular-section limit at the blank.
 const arcSpacing=4*stock*Math.asin(chord/(2*Math.sqrt((stock+r)*(stock+scallop))));
 const pitch=Math.min(c.step,rough?2*r:longitudinal?arcSpacing:2*chord);
 const tolerance=c.tolerance,margin=Math.min(.045,Math.max(.002,tolerance*(bands ? .22 : .3)));
 const axialResolution=Math.max(.15,Math.min(2,Math.sqrt(6*r*tolerance)));
 const angularResolution=Math.min(.12,Math.sqrt(5*margin/(stock+r+margin)),axialResolution/stock);
 function layout(w,inset){
  const {width,partial,base,region}=w;
  const a=partial?Math.ceil((base+inset)*1e5)/1e5:spiral?0:-180;
  const b=partial?Math.floor((base+region.span-inset)*1e5)/1e5:a+360;
  if(b<=a)fail('narrow');
  const sweep=partial?(b-a)*DEG:TAU;
  const extent=longitudinal?(partial?sweep*stock:circumference):width;
  const intervals=Math.max(longitudinal&&!partial?3:1,Math.ceil(extent/pitch));
  const step=extent/intervals,passes=longitudinal?intervals+Number(!!partial):circular?intervals+1:1;
  const chunks=spiral?intervals+2:passes;
  const samples=longitudinal?Math.max(2,Math.ceil(width/axialResolution)):
    Math.ceil(Math.max(sweep/angularResolution,spiral?step/axialResolution:0));
  const work=chunks*samples+passes;
  if(intervals>10000||work>POINT_LIMIT)fail('limit');
  if(!longitudinal&&step<.001-1e-12||longitudinal&&partial&&(b-a)/intervals<.00001-1e-12)fail('precision');
  return {a,b,intervals,step,passes,chunks,samples,work};
 }
 // Protect the entire cutting envelope at the deepest tip position,
 // including the wide end of a taper. At a plunge the tip only rises
 // from that bound. Keep one NC angular unit against subsequent rounding.
 const guard=z=>Math.atan2(envelope,z)/DEG+.00001;
 const costs=windows.map(w=>layout(w,guard(stock)).work);
 const work=costs.reduce((a,b)=>a+b,0);
 if(work>POINT_LIMIT)fail('limit');
 progress(0);
 const {faces,seamAdjusted}=meshForCut(model,c,stock,fail,progress);
 // Offsetting only Z would shave vertical walls. Dilate the cutter laterally
 // as well. Extra 0.0012 mm covers rounding a layer intersection to X 0.001
 // and A 0.00001 degrees even at the largest supported cylinder radius.
 // Signed longitudinal bands can graze a flank almost edge-on. Keep a
 // separate radial reserve in the swept-volume test for that contact.
 const reserve=bands&&!tapered?Math.min(.023,c.tolerance*.46):0;
 const padding=(rough?c.allowance+.0012:0)+reserve;
 const root=buildIndex(faces),touch=contactSolver(faces,root,r+padding+margin,disk,cone);
 const check=disk?diskVerifier(faces,root,stock,r+padding,margin):segmentVerifier(faces,root,stock,r+padding,margin,tapered);
 const flank=cone&&diskVerifier(faces,root,stock,r,margin,cone);
 // For the ball this changes the trial tip but keeps the sphere centre
 // fixed. For the flat disk it protects both the lateral wall and end plane.
 const safe=rough||reserve?(a,b)=>check([a[0],a[1],a[2]-padding],[b[0],b[1],b[2]-padding]):
  flank?(a,b)=>check(a,b)&&flank(a,b):check;
 progress(.15);
 let points=0,minZ=Infinity,maxZ=-Infinity,checks=0,splits=0,merged=0;
 let windowMin,windowMax;
 const trimmedEnds=[];
 // A tool can reach around a narrow end that a smaller cutter cannot.
 // When an end loses support, discard the trial, never a single knot.
 // Re-plan a complete turn farther in. Never bridge an interior void,
 // guess a depth, alter explicit regions or mask a tool-length error.
 const missingEnd={};
 const paths=[];
 const xBound=Math.floor(c.length*500+1e-7)/1000;
 // Certify exactly the rounded X/A consumed by the post. Rounding Z
 // outwards can only move the cutter farther along its cleared axis.
 function sample(x,a){
  const xx=Math.max(-xBound,Math.min(xBound,+x.toFixed(3))),aa=+a.toFixed(5);
  const z=Math.ceil((touch(xx,(aa%360)*DEG)+(disk?padding+margin:-r))*1000-1e-8)/1000;
  if(!bands&&z<=0&&c.mode==='model'&&!c.regions){
   missingEnd.x=xx;
   throw missingEnd;
  }
  if(!Number.isFinite(z)||(!bands&&z<=0)||z<=-stock||z>stock+padding+.05+1e-7)fail('gap');
  if(!c.regions&&stock-z>p.flute+1e-8)fail(rough?'roughTool':'tool');
  return [xx,aa,z];
 }
 let path;
 function put(pt){
  windowMin=Math.min(windowMin,pt[2]);windowMax=Math.max(windowMax,pt[2]);
  // Longitudinal X is monotone and A is fixed. Collinearity in integer
  // NC microns leaves the certified interpolant identical, without a G61
  // stop at every internal sample of a cylindrical or conical flank.
  if(longitudinal&&path.length>=2){
   const a=path.at(-2),b=path.at(-1);
   const dx=Math.round((b[0]-a[0])*1000),dz=Math.round((b[2]-a[2])*1000);
   if(dx*Math.round((pt[2]-b[2])*1000)===dz*Math.round((pt[0]-b[0])*1000)){
    path[path.length-1]=pt;merged++;return;
   }
  }
  if(++points>POINT_LIMIT)fail('limit');
  path.push(pt);
 }
 function refine(a,b,level){
  if(a[0]===b[0]&&a[1]===b[1])return;
  if(level>28)fail('precision');
  const m=sample((a[0]+b[0])/2,(a[1]+b[1])/2);
  const coincident=(a[0]===m[0]&&a[1]===m[1])||(b[0]===m[0]&&b[1]===m[1]);
  checks++;
  if((coincident||Math.abs((a[2]+b[2])/2-m[2])<=Math.max(.001,tolerance*(bands ? .24 : .55)))&&safe(a,b)){
   put(b);return;
  }
  if(coincident)fail('precision');
  splits++;
  refine(a,m,level+1);refine(m,b,level+1);
 }
 let lastProgress=0,done=0,step=0,passes=0,turns=0;
 const regions=[];
 const budget={left:30000000,fail};
 let interruptions=0;
 function bandCut(w,plan){
  const {start,end}=w;
  windowMin=Infinity;
  windowMax=-Infinity;
  const first=paths.length;
  for(let i=0;i<plan.chunks;i++){
   const a=+(plan.a+(plan.b-plan.a)*i/plan.intervals).toFixed(5);
   const support=axialSupport(root,faces,a,Math.max(0,r-margin),start,end,budget);
   if(support.length!==1||support[0][0]>start+.001||support[0][1]<end-.001)interruptions++;
   if(i%2)support.reverse();
   for(const [lo,hi] of support){
    const x=i%2?hi:lo,endX=i%2?lo:hi;
    const n=Math.max(2,Math.ceil((hi-lo)/axialResolution));
    path=[];
    paths.push(path);
    put(sample(x,a));
    for(let j=1;j<=n;j++){
     if(--budget.left<0)fail('limit');
     refine(path.at(-1),sample(x+(endX-x)*j/n,a),0);
    }
    if(path.length<2)fail('precision');
   }
   if(i%16===0)progress(.15+(rough ? .64 : .84)*i/plan.chunks);
  }
  if(paths.length===first)fail('gap');
 }
 function cut(w,plan,cost){
  if(bands)return bandCut(w,plan);
  const {start,end,width}=w,{a,b,intervals,samples,chunks}=plan;
  windowMin=Infinity;windowMax=-Infinity;
  for(let i=0;i<chunks;i++){
   let x0,x1,a0,a1;
   if(longitudinal){
    x0=i%2?end:start;x1=i%2?start:end;
    a0=a1=a+(b-a)*i/intervals;
   }else if(circular){
    x0=x1=start+width*i/intervals;
    a0=i%2?b:a;a1=i%2?a:b;
   }else{
    // Two edge laps cover the triangular slivers left by a bare helix.
    // No retract, reset or modulo reduction is inserted between turns.
    x0=start+width*clamp((i-1)/intervals);x1=start+width*clamp(i/intervals);
    a0=360*i;a1=360*(i+1);
   }
   if(!spiral||i===0){
    path=[];paths.push(path);put(sample(x0,a0));
   }
   for(let j=1;j<=samples;j++){
    const q=sample(x0+(x1-x0)*j/samples,a0+(a1-a0)*j/samples);
    refine(path.at(-1),q,0);
    const f=(done+cost*((i+j/samples)/chunks))/work;
    if(f-lastProgress>=.005){progress(.15+(rough ? .64 : .84)*f);lastProgress=f;}
   }
   if(path.length<2)fail('precision');
  }
 }
 for(const [index,w] of windows.entries()){
  const {region,start,end,width,partial,base}=w;
  let inset=0;
  if(partial){
   // A few central poses only seed the inset. Use contact with the whole
   // model (including adjacent, protected material) and share its BVH.
   let low=stock;
   for(let j=0;j<=8;j++){
    const z=sample(start+width*j/8,base+region.span/2)[2];
    low=Math.min(low,z);
   }
   inset=guard(low);
  }
  const first=paths.length,count=points;
  let plan;
  for(let n=0;;n++){
   plan=layout(w,inset);
   try{cut(w,plan,costs[index]);}
   catch(error){
    if(error!==missingEnd)throw error;
    const x=error.x,limit=Math.min(2*r,length*.1),left=x<offset;
    const outer=offset+(left?-1:1)*length/2;
    const distance=Math.abs(x-outer);
    if(distance>=limit-.0005)fail('gap');
    const insetX=Math.min(limit,Math.max(r,distance+r/2));
    if(left)w.start=Math.ceil((outer+insetX)*1000)/1000;
    else w.end=Math.floor((outer-insetX)*1000)/1000;
    w.width=w.end-w.start;
    if(n>=5||w.width<.001||x>=w.start&&x<=w.end)fail('gap');
    paths.length=first;points=count;
    continue;
   }
   // Verify the actual rounded profile, not the seed. Each interpolated
   // tip is at least windowMin, and later radial roughing can only raise
   // it. Recompute this window alone if deeper areas need more margin.
   if(!partial||guard(windowMin)<=inset)break;
   if(n>=5)fail('precision');
   inset=guard(windowMin);
   paths.length=first;points=count;
  }
  if(w.start>start)trimmedEnds.push([start,w.start]);
  if(w.end<end)trimmedEnds.push([w.end,end]);
  if(stock-windowMin>p.flute+1e-8)fail(rough?'roughTool':'tool');
  minZ=Math.min(minZ,windowMin);maxZ=Math.max(maxZ,windowMax);
  done+=costs[index];passes+=plan.passes;step=Math.max(step,plan.step);
  turns+=spiral?plan.chunks:circular?plan.passes*((plan.b-plan.a)/360):0;
  if(region)regions.push({...region,centerX0:start,centerX1:end,centerA0:plan.a,centerA1:plan.b,
   angularMargin:inset,step:plan.step});
 }
 const stats={mode:c.mode,strategy:c.strategy,step,scallop:c.scallop,tolerance,passes,turns,points,
  minZ,maxZ,maxDepth:Math.max(0,stock-minZ),seamAdjusted,margin,checks,splits,merged,triangles:faces.length};
 if(bands){
  stats.bands=true;
  stats.interruptions=interruptions;
  stats.passes=paths.length;
 }
 if(regions.length)stats.regions=regions;
 if(trimmedEnds.length)stats.trimmedEnds=trimmedEnds;
 if(rough)return roughLayers(paths,c,stock,stats,progress,fail);
 progress(1);
 return {paths,stats};
}

// Sole entry for this optional module worker. Never route radial points into
// the conventional XYZ generator, and keep the selected holder fingerprint.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
  try{
   const {model,p,context}=data;
   const {machineHolderFingerprint,message,lang}=context;
   if(data.regionalPreview){
    // Generate the registered relief surface off the UI thread, using
    // exactly the same wrapping, subdivision and seam as the cutter.
    const f=p.rotaryFinish;
    const {faces}=meshForCut(model,f,f.diameter/2,()=>{throw Error('X/Z/A');},()=>{});
    const surface=new Float32Array(9*faces.length);
    for(let i=0;i<faces.length;i++)surface.set(faces[i],i*9);
    self.postMessage({surface},[surface.buffer]);return;
   }
   const report=fraction=>self.postMessage({progress:{message,fraction}});
   const stock=p.rotaryFinish?.useRest===true;
   let computed=rotarySurfacePaths(model,p,stock?t=>report(.60*t):report,lang,data.rotaryRetry,context.allowBands===true);
   if(stock){
    if(context.previous?.some(item=>item.bands))throw Error(messages.gap[Math.max(0,['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(lang))]);
    const apply=self.rotaryRest??(await import('./rotary-rest.js'+self.location.search)).applyRotaryRest;
    let split;
    if((p.rotaryFinish.roughing||p.rotaryFinish.prepasses)&&context.link){
     const make=self.airLink??(await import('./rotary-trace-plan.js'+self.location.search)).rotaryAirLink;
     split=make(p,context.link.machine,context.link.safeZ);
    }
    computed=apply({...computed,p},context.previous,t=>report(.60+.40*t),lang,split);
   }
   const {paths,stats}=computed;
   self.postMessage({result:{paths,p,modelSize:model.size.slice(),machineHolderFingerprint,
    rotaryId:context.rotaryId,rotarySources:context.rotarySources,
    ...(data.rotaryRetry?{rotaryExclusion:{bands:data.rotaryRetry.bands}}:{}),
    origin:{position:[0,0,0],axisX:'x+',axes:[[1,0,0],[0,1,0],[0,0,1]]},surfaceStats:stats}});
  }catch(e){self.postMessage({error:e.message||'X/Z/A'});}
 };
}
