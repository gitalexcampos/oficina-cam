// Optional XZA rest machining. A cell holds an upper bound on the radius
// of ALL material in its axial/angular rectangle, never a centre sample.
// The previous cuts can leave islands or a hollow shell. In that case the
// bound may be high, but it will never certify the shell as air.
const TAU=2*Math.PI,rad=Math.PI/180,eps=1e-8;
const messages={
 prior:['Selecione um desbaste rotativo anterior da mesma montagem.','Select a previous rotary roughing operation from the same setup.','Seleccione un desbaste rotativo anterior de la misma configuración.','Vorherige Drehachs-Schruppbearbeitung derselben Aufspannung wählen.','Selezionare una sgrossatura rotativa precedente dello stesso staffaggio.','Sélectionnez une ébauche rotative précédente du même montage.',"Выберите предыдущую операцию ротационной черновой обработки в той же установке.","Aynı kurulumdan önceki bir döner kaba işleme operasyonunu seçin.","Wybierz wcześniejszą obrotową obróbkę zgrubną z tego samego ustawienia."],
 invalid:['Confira a fresa, os percursos anteriores e a montagem rotativa.','Check the tool, previous paths and rotary setup.','Revise la fresa, las trayectorias anteriores y el montaje rotativo.','Werkzeug, vorherige Bahnen und Drehachsaufspannung prüfen.','Controllare utensile, percorsi precedenti e staffaggio rotativo.','Vérifiez la fraise, les parcours précédents et le montage rotatif.',"Проверьте инструмент, предыдущие траектории и установку поворотной оси.","Takımı, önceki takım yollarını ve döner eksen kurulumunu kontrol edin.","Sprawdź frez, wcześniejsze ścieżki narzędzia i ustawienie obrotowe."],
 empty:['Sem material para este redesbaste. Remova a operação redundante.','No material remains for this roughing pass. Remove the redundant operation.','No queda material para este desbaste. Quite la operación redundante.','Kein Restmaterial für diesen Schruppgang. Überflüssige Bearbeitung entfernen.','Nessun materiale rimasto per questa sgrossatura. Rimuovere la lavorazione ridondante.','Aucune matière restante pour cette ébauche. Supprimez l’opération redondante.',"Для этого чернового прохода не осталось материала. Удалите лишнюю операцию.","Bu kaba işleme pasosu için malzeme kalmadı. Gereksiz operasyonu kaldırın.","Brak materiału dla tej obróbki zgrubnej resztek. Usuń zbędną operację."],
 limit:["Sobremetal estimado de até {max} mm, acima do limite de {limit} mm. Faça outro desbaste ou marque “Retirar excesso antes de acabar” em Passadas.","Estimated remaining stock up to {max} mm exceeds the {limit} mm limit. Rough again or select “Remove excess before finishing” in Passes.","El material restante estimado de hasta {max} mm supera el límite de {limit} mm. Vuelva a desbastar o active “Retirar el exceso antes del acabado” en Pasadas.","Geschätztes Restaufmaß bis {max} mm über dem Grenzwert von {limit} mm. Erneut schruppen oder unter Bahnen „Überschuss vor dem Schlichten entfernen“ wählen.","Sovrametallo stimato fino a {max} mm oltre il limite di {limit} mm. Sgrossare ancora o scegliere “Rimuovi eccesso prima della finitura” in Passate.","Surépaisseur estimée jusqu’à {max} mm au-delà de la limite de {limit} mm. Refaire une ébauche ou sélectionner « Retirer l’excédent avant finition » dans Passes.","Расчётный остаток до {max} мм превышает предел {limit} мм. Повторите черновую обработку или включите «Снять излишки перед чистовой обработкой» в разделе проходов.","Tahmini kalan talaş miktarı {max} mm’ye ulaşıyor ve {limit} mm sınırını aşıyor. Kaba işlemeyi tekrarlayın veya Pasolar sekmesinde “Finişten önce fazla talaşı kaldır” seçeneğini etkinleştirin.","Szacowany naddatek do {max} mm, powyżej limitu {limit} mm. Wykonaj kolejną obróbkę zgrubną lub zaznacz „Usuń nadmiar przed wykańczaniem” w sekcji Przejścia."],
 large:['Não foi possível verificar o material restante. Reduza o número de passadas.','Could not verify remaining stock. Reduce the number of passes.','No se pudo verificar el material restante. Reduzca el número de pasadas.','Restmaterialprüfung nicht möglich. Anzahl der Bahnen reduzieren.','Verifica del materiale residuo non riuscita. Ridurre il numero di passate.','Vérification de la matière restante impossible. Réduisez le nombre de passes.',"Не удалось проверить остаток материала. Уменьшите число проходов.","Kalan malzeme doğrulanamadı. Paso sayısını azaltın.","Nie udało się zweryfikować pozostałego materiału. Zmniejsz liczbę przejść."]
};
const common=['mode','diameter','length','offsetX','offsetY','offsetZ','reverse','angle','clearance','depth'];
const positive=x=>Number.isFinite(x)&&x>0;
const clamp=t=>Math.max(0,Math.min(1,t));
const circularIndex=(i,n)=>(i%n+n)%n;
const mm=x=>Math.ceil((x-1e-10)*1000)/1000;
// Use the same XZA blocks as the post, including outward Z rounding.
function pose(pt){
 return [+pt[0].toFixed(3),+pt[1].toFixed(5)*rad,Math.ceil(pt[2]*1000-1e-8)/1000];
}

// This lazy worker also runs embedded without module imports. Match
// cutterProfile's tangent join: diameter is the nose, angle is per side.
function taperProfile(p,fail){
 if(p.tool!=='tapered-ball')return null;
 if(p.rotaryFinish.roughing||!positive(p.taperAngle)||p.taperAngle>45)fail('invalid');
 const r=p.diameter/2,a=p.taperAngle*rad,rt=r*Math.cos(a),zt=r*(1-Math.sin(a)),m=Math.tan(a);
 if(!positive(m)||p.flute<zt||rt+(p.flute-zt)*m>1000)fail('invalid');
 return {r,r2:r*r,rt,rt2:rt*rt,zt,m};
}
// Bound just the portion of the cone that can be inside the blank.
function taperRadius(t,depth){
 return Math.max(t.r,t.rt+(depth-t.zt)*t.m)+eps;
}
function taperOffset(t,d2){
 return d2<=t.rt2?t.r-Math.sqrt(Math.max(0,t.r2-d2)):t.zt+(Math.sqrt(d2)-t.rt)/t.m;
}
// Maximum of rho*c - profile(hypot(d,rho*s)) on [0,M]. This is concave.
// If the ray is steeper than the flank it peaks at M. Otherwise solve
// for the stationary point on the cap or on the tangent cone, in y=rho*s.
function taperHeight(t,d,c,s,M){
 const dd=d*d,k=t.m*c;
 let rho=M;
 if(s>k){
  const capY2=Math.max(0,t.r2-dd)*c*c;
  const y=dd+capY2<=t.rt2?Math.sqrt(capY2):
   Math.max(Math.sqrt(Math.max(0,t.rt2-dd)),d*k/Math.sqrt((s-k)*(s+k)));
  rho=Math.min(M,y/s);
 }
 return rho*c-taperOffset(t,dd+(rho*s)**2);
}

export function applyRotaryRest(result,previous,progress=()=>{},lang='en',worthRetracting=null){
 const {p,paths,stats}=result,f=p?.rotaryFinish;
 if(!f?.useRest)return {paths,stats};
 const index=['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(lang);
 const fail=(key,max=0)=>{throw Error(messages[key][index<0?1:index].replace('{max}',mm(max)).replace('{limit}',f.restLimit));};
 if(!Array.isArray(previous)||!previous.some(op=>op?.p?.rotaryFinish?.roughing===true))fail('prior');
 const R=f.diameter/2,L=f.length,C=TAU*R,rough=f.roughing===true;
 const prepare=f.prepasses===true;
 if(f.prepasses!=null&&(typeof f.prepasses!=='boolean'||rough))fail('invalid');
 if(f.useRest!==true||f.mode!=='model'||!positive(L)||!positive(f.diameter)||L>10000||f.diameter>10000||
    !rough&&!positive(f.restLimit)||previous.length>19)fail('invalid');
 progress(0);
 // Optional stock-limited prepasses use the exact finishing X/A blocks.
 // One layer can only raise each certified endpoint. The previous level
 // passes the same tool over the same interpolant, at most step higher.
 const lastRough=previous.findLast(op=>op?.p?.rotaryFinish?.roughing===true);
 const step=prepare?Math.floor(Math.min(f.restLimit,lastRough.p.rotaryFinish.stepDown)*1000+1e-8):0;
 const top=Math.ceil(R*1000-1e-8),levels=[];
 if(prepare&&(!positive(step)||Math.ceil(top/step)>2000))fail('large');
 const tapers=new Map();
 let budget=0,segments=0;
 for(const op of [...previous,result]){
  const q=op?.p,c=q?.rotaryFinish;
  if(!c||common.some(k=>c[k]!==f[k]))fail('prior');
  if(q.operation!=='parallel'||c.prepared===true||rough&&!c.roughing||
     !positive(q.diameter)||!positive(q.flute)||!(q.tool==='ball'||q.tool==='tapered-ball'||c.roughing===true&&q.tool==='flat')||
     q.tool==='ball'&&q.flute<q.diameter/2||!Array.isArray(op.paths)||!op.paths.length)fail('invalid');
  const taper=taperProfile(q,fail);
  if(taper)tapers.set(op,taper);
  for(const path of op.paths){
   if(!Array.isArray(path)||path.length<2)fail('invalid');
   segments+=path.length-1;
   if(segments>2500000)fail('large');
   let a=null;
   for(const b of path){
    if(!Array.isArray(b)||b.length!==3||!b.every(Number.isFinite)||Math.abs(b[0])>L/2+.000501||
       Math.abs(b[1])>1e7||b[2]<=0||b[2]>R+.051||R-b[2]>q.flute+eps)fail('invalid');
    if(a){
     const span=Math.abs(a[1]-b[1])*rad;
     const z=Math.min(a[2],b[2]),r=taper?taperRadius(taper,R-z):q.diameter/2;
     const width=Math.min(Math.PI,2*Math.atan2(r,z));
     budget+=(Math.abs(a[0]-b[0])+2*r)*R*(span+width);
    }
    a=b;
   }
  }
 }
 // Coarser cells increase false positives only. Bound memory even on very
 // large stock, and fail closed if an extreme job exhausts the work budget.
 const h=Math.max(.035,Math.min(.2,p.diameter/12,(f.tolerance||.05)*2),
                  Math.sqrt(L*C/1800000),Math.sqrt(budget/85000000));
 const nx=Math.max(1,Math.ceil(L/h)),na=Math.max(8,Math.ceil(C/h)),dx=L/nx,da=TAU/na;
 if(nx*na>2200000)fail('large');
 const map=new Float64Array(nx*na).fill(R);
 let visits=0,done=0,last=0,maximum=0;
 let height,excessBound,added=0,preCount=0;
 function stage(path,i){
  // height bounds the material under the cutter after subtracting the
  // nose profile, even across subdivisions of steep NC blocks. Floors
  // at/above it are proven air. Below both endpoints the original cut
  // suffices. Round inwards on the already quantised NC grid.
  if(mm(excessBound)<=step/1000)return;
  const a=path[i-1],b=path[i];
  const upper=Math.min(top,Math.ceil(height*1000));
  const lower=Math.round(Math.min(a[2],b[2])*1000);
  for(let n=Math.floor((top-upper)/step)+1;top-n*step>lower;n++){
   const level=levels[n]??={lines:[]},z=(top-n*step)/1000;
   const lift=q=>[q[0],q[1],Math.max(q[2],z)];
   // A short interval between two cuts can follow the *original* raised
   // blocks, never a shortcut. A missing level there is either air or
   // already within one step of the finished surface.
   if(worthRetracting&&level.path===path&&level.end<i-1&&i-level.end<=48){
    const bridge=path.slice(level.end,i).map(lift);
    if(!worthRetracting(bridge,0,bridge.length-1)){
     level.lines.at(-1).push(...bridge.slice(1));
     added+=bridge.length-1;level.end=i-1;
    }
   }
   if(level.path!==path||level.end!==i-1){
    level.lines.push([lift(a)]);added++;preCount++;
   }
   level.lines.at(-1).push(lift(b));added++;
   if(added+4*preCount+paths.length*5+pathsSegments>470000)fail('large');
   level.path=path;level.end=i;
  }
 }
 const pathsSegments=prepare?paths.reduce((n,line)=>n+line.length-1,0):0;
 const report=()=>{if(++done/segments>=last+.01){last=done/segments;progress(.05+.94*last);}};
 progress(.05);

 // Enumerate complete cells around one linear XZA interpolation. Work in
 // unwrapped radians and wrap only when indexing, even at a spiral seam.
 // A point in the cutter must have rho*cos(delta)>=tip and
 // rho*abs(sin(delta))<=r, hence abs(delta)<=atan2(r,tip).
 function sweep(a,b,r,ball,prior,taper){
  const [x0,a0,z0]=a,[x1,a1,z1]=b;
  const xlo=Math.min(x0,x1),xhi=Math.max(x0,x1),zlo=Math.min(z0,z1);
  if(zlo>R+eps)return false;
  if(taper)r=taperRadius(taper,R-zlo);
  const lo=Math.min(a0,a1),hi=Math.max(a0,a1),aperture=Math.atan2(r,zlo)+eps;
  const il=Math.max(0,Math.floor((xlo-r+L/2-eps)/dx)),ih=Math.min(nx-1,Math.floor((xhi+r+L/2+eps)/dx));
  const jl=Math.floor((lo-aperture)/da),jh=Math.floor((hi+aperture)/da);
  visits+=(ih-il+1)*(jh-jl+1);
  if(visits>180000000)fail('large');
  const vx=x1-x0,va=a1-a0,vz=z1-z0,rr=r*r;
  const span=vx*vx+R*R*va*va;
  let cutting=false;
  for(let j=jl;j<=jh;j++){
   const row=circularIndex(j,na)*nx,angle=(j+.5)*da;
   if(prior){
    // Pick a pose actually traversed, then require coverage of every
    // corner up to the current radial bound M, including the ball nose.
    // A constant A sweep admits one common angular bound for the row.
    const fixed=!vx||!va;
    const rowT=va?clamp((angle-a0)/va):0;
    const delta=Math.abs(angle-a0-rowT*va)+da/2+eps,co=Math.cos(delta),sn=Math.sin(delta);
    if(delta>=Math.PI/2)continue;
    for(let i=il;i<=ih;i++){
     const M=map[row+i];
     if(M<=zlo)continue;
     const x=(i+.5)*dx-L/2;
     const t=!vx&&va?rowT:span?clamp(((x-x0)*vx+R*R*(angle-a0)*va)/span):Number(z1<z0);
     const d=Math.abs(x-x0-t*vx)+dx/2+eps;
     if(d>=r)continue;
     const e=fixed?delta:Math.abs(angle-a0-t*va)+da/2+eps;
     if(e>=Math.PI/2)continue;
     const y=M*(fixed?sn:Math.sin(e)),sq=rr-d*d-y*y;
     if(sq<=0)continue;
     const offset=taper?taperOffset(taper,d*d+y*y):ball?r-Math.sqrt(sq):0;
     const h=(z0+t*vz+offset+eps)/(fixed?co:Math.cos(e));
     if(h<M)map[row+i]=h;
    }
   }else{
    // Bound the axial excess over the whole swept tool, not just its
    // centreline. Minimise the three distances independently. Maximising
    // rho*cos(delta)-tip-profile over [0,M] is exact at M or at the
    // stationary point of the ball section (the flank for a flat cutter).
    const e=Math.max(0,lo-angle-da/2-eps,angle-hi-da/2-eps);
    if(e>=Math.PI/2)continue;
    const c=Math.cos(e),s=Math.sin(e);
    for(let i=il;i<=ih;i++){
     const M=map[row+i];
     if(M*c<zlo-eps)continue;
     const x=(i+.5)*dx-L/2,d=Math.max(0,xlo-x-dx/2-eps,x-xhi-dx/2-eps);
     if(d>r)continue;
     const k2=rr-d*d,y=M*s;
     let excess=M*c-zlo;
     if(taper)excess=taperHeight(taper,d,c,s,M)-zlo;
     else if(ball)excess=(y*y<=k2*c*c?M*c+Math.sqrt(Math.max(0,k2-y*y)):Math.sqrt(k2)/s)-zlo-r;
     else if(y*y>k2)excess=Math.sqrt(k2)*c/s-zlo;
     if(excess>=-eps)cutting=true;
     if(excess>maximum)maximum=excess;
     if(prepare&&excess>0){
      excessBound=Math.max(excessBound,excess);
      height=Math.max(height,excess+zlo);
     }
    }
   }
  }
  return cutting;
 }

 function pass(op,prior){
  const r=op.p.diameter/2,ball=op.p.tool==='ball',taper=tapers.get(op);
  for(const [pathIndex,path] of op.paths.entries()){
   if(!prior&&rough&&pathIndex===stats?.layerStarts?.[starts.length])starts.push(kept.length);
   let a=pose(path[0]);
   const flags=prior||!rough?null:new Uint8Array(path.length-1);
   for(let i=1;i<path.length;i++){
    const b=pose(path[i]);
    // On sloping blocks, a long box would combine a deep tip with a
    // remote high wall. Test shorter pieces but keep the original NC
    // segment whenever any of its subintervals might touch stock.
    const n=prior?1:Math.max(1,Math.ceil(Math.min(Math.abs(b[2]-a[2]),
     Math.hypot(b[0]-a[0],R*(b[1]-a[1])))/Math.max(h,.1)));
    if(n>100000)fail('large');
    let start=a;
    if(prepare&&!prior){height=0;excessBound=0;}
    for(let j=1;j<=n;j++){
     const end=j===n?b:[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,a[2]+(b[2]-a[2])*j/n];
     if(sweep(start,end,r,ball,prior,taper)&&flags)flags[i-1]=1;
     start=end;
    }
    if(prepare&&!prior)stage(path,i);
    a=b;report();
   }
   if(flags)trim(path,flags);
  }
 }
 const kept=[],starts=[];
 function trim(path,flags){
  // Discard only whole, certified air blocks. A new disconnected path
  // gets its own retract and plunge from the ordinary rotary post.
  let first=flags.indexOf(1);
  if(first<0)return;
  const end=flags.lastIndexOf(1)+1;
  const gap=Math.max(2*p.diameter,2*f.clearance,5);
  for(let i=first+1;i<end;){
   if(flags[i]){i++;continue;}
   const start=i;
   let length=0;
   while(i<end&&!flags[i]){
    const a=path[i],b=path[++i];
    length+=Math.hypot(b[0]-a[0],R*(b[1]-a[1])*rad,b[2]-a[2]);
   }
   if(length>=gap&&kept.length<Math.max(64,3*paths.length)&&(!worthRetracting||worthRetracting(path,start,i))){
    kept.push(path.slice(first,start+1));first=i;
   }
  }
  kept.push(path.slice(first,end+1));
 }
 for(const op of previous)pass(op,true);
 pass(result,false);
 const needed=!rough&&mm(maximum)>f.restLimit+eps;
 if(needed&&(!prepare||!preCount))fail('limit',maximum);
 const extra=needed?levels.flatMap(level=>level.lines):[];
 const output=rough?kept:extra.length?[...extra,...paths]:paths;
 if(!output.length)fail('empty');
 let points=0,minZ=Infinity,maxZ=0,turns=0;
 for(const path of output){
  points+=path.length;
  turns+=Math.abs(path.at(-1)[1]-path[0][1])/360;
  for(const q of path){minZ=Math.min(minZ,q[2]);maxZ=Math.max(maxZ,q[2]);}
 }
 const original=paths.reduce((n,path)=>n+path.length-1,0);
 // An entire top layer can have disappeared. Index only surviving paths.
 const layerStarts=starts.filter((n,i)=>n<(starts[i+1]??kept.length));
 const length=lines=>{
  let sum=0;
  for(const path of lines)for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   sum+=Math.hypot(b[0]-a[0],R*(b[1]-a[1])*rad,b[2]-a[2]);
  }
  return sum;
 };
 const full=length(paths),removed=rough?Math.max(0,full-length(output)):0;
 progress(1);
 return {paths:output,stats:{...stats,passes:output.length,points,minZ,maxZ,maxDepth:Math.max(0,R-minZ),
  ...(layerStarts.length?{layerStarts,layers:layerStarts.length,turns,restOriginalLayers:stats.layers}:{}),
  restApplied:true,restOperations:previous.length,restOriginalSegments:original,restRemovedSegments:rough?original-points+output.length:0,
  restOriginalMM:full,restRemovedMM:removed,
  ...(extra.length?{prepasses:extra.length,prepassStep:step/1000,restBeforeMM:mm(maximum),turns}:{}),
  restMaxMM:extra.length?step/1000:mm(maximum),restCellMM:Math.max(dx,R*da)}};
}
