// Optional XZA rest machining. A cell holds an upper bound on the radius
// of ALL material in its axial/angular rectangle, never a centre sample.
// The previous cuts can leave islands or a hollow shell. In that case the
// bound may be high, but it will never certify the shell as air.
const TAU=2*Math.PI,rad=Math.PI/180,eps=1e-8;
const messages={
 prior:['Selecione um desbaste rotativo anterior da mesma montagem.','Select a previous rotary roughing operation from the same setup.','Seleccione un desbaste rotativo anterior de la misma configuración.','Vorherige Drehachs-Schruppbearbeitung derselben Aufspannung wählen.','Selezionare una sgrossatura rotativa precedente dello stesso staffaggio.','Sélectionnez une ébauche rotative précédente du même montage.',"Выберите предыдущую операцию ротационной черновой обработки в той же установке."],
 invalid:['Confira a fresa, os percursos anteriores e a montagem rotativa.','Check the tool, previous paths and rotary setup.','Revise la fresa, las trayectorias anteriores y el montaje rotativo.','Werkzeug, vorherige Bahnen und Drehachsaufspannung prüfen.','Controllare utensile, percorsi precedenti e staffaggio rotativo.','Vérifiez la fraise, les parcours précédents et le montage rotatif.',"Проверьте инструмент, предыдущие траектории и установку поворотной оси."],
 empty:['Sem material para este redesbaste. Remova a operação redundante.','No material remains for this roughing pass. Remove the redundant operation.','No queda material para este desbaste. Quite la operación redundante.','Kein Restmaterial für diesen Schruppgang. Überflüssige Bearbeitung entfernen.','Nessun materiale rimasto per questa sgrossatura. Rimuovere la lavorazione ridondante.','Aucune matière restante pour cette ébauche. Supprimez l’opération redondante.',"Для этого чернового прохода не осталось материала. Удалите лишнюю операцию."],
 limit:['Sobremetal estimado de até {max} mm, acima do limite de {limit} mm. Faça outro desbaste antes do acabamento.','Estimated remaining stock up to {max} mm exceeds the {limit} mm limit. Rough again before finishing.','El material restante estimado de hasta {max} mm supera el límite de {limit} mm. Vuelva a desbastar antes del acabado.','Geschätztes Restaufmaß bis {max} mm über dem Grenzwert von {limit} mm. Vor dem Schlichten erneut schruppen.','Sovrametallo stimato fino a {max} mm oltre il limite di {limit} mm. Sgrossare ancora prima della finitura.','Surépaisseur estimée jusqu’à {max} mm au-delà de la limite de {limit} mm. Refaire une ébauche avant la finition.',"Расчётный остаток материала до {max} мм превышает предел {limit} мм. Перед чистовой обработкой повторите черновую."],
 large:['Não foi possível verificar o material restante. Reduza o número de passadas.','Could not verify remaining stock. Reduce the number of passes.','No se pudo verificar el material restante. Reduzca el número de pasadas.','Restmaterialprüfung nicht möglich. Anzahl der Bahnen reduzieren.','Verifica del materiale residuo non riuscita. Ridurre il numero di passate.','Vérification de la matière restante impossible. Réduisez le nombre de passes.',"Не удалось проверить остаток материала. Уменьшите число проходов."]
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

export function applyRotaryRest(result,previous,progress=()=>{},lang='en',worthRetracting=null){
 const {p,paths,stats}=result,f=p?.rotaryFinish;
 if(!f?.useRest)return {paths,stats};
 const index=['pt','en','es','de','it','fr','ru'].indexOf(lang);
 const fail=(key,max=0)=>{throw Error(messages[key][index<0?1:index].replace('{max}',mm(max)).replace('{limit}',f.restLimit));};
 if(!Array.isArray(previous)||!previous.some(op=>op?.p?.rotaryFinish?.roughing===true))fail('prior');
 const R=f.diameter/2,L=f.length,C=TAU*R,rough=f.roughing===true;
 if(f.useRest!==true||f.mode!=='model'||!positive(L)||!positive(f.diameter)||L>10000||f.diameter>10000||
    !rough&&!positive(f.restLimit)||previous.length>19)fail('invalid');
 progress(0);
 let budget=0,segments=0;
 for(const op of [...previous,result]){
  const q=op?.p,c=q?.rotaryFinish;
  if(!c||common.some(k=>c[k]!==f[k]))fail('prior');
  if(q.operation!=='parallel'||c.prepared===true||rough&&!c.roughing||
     !positive(q.diameter)||!positive(q.flute)||!(q.tool==='ball'||c.roughing===true&&q.tool==='flat')||
     q.tool==='ball'&&q.flute<q.diameter/2||!Array.isArray(op.paths)||!op.paths.length)fail('invalid');
  const r=q.diameter/2;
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
     const width=Math.min(Math.PI,2*Math.atan2(r,Math.min(a[2],b[2])));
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
 const report=()=>{if(++done/segments>=last+.01){last=done/segments;progress(.05+.94*last);}};
 progress(.05);

 // Enumerate complete cells around one linear XZA interpolation. Work in
 // unwrapped radians and wrap only when indexing, even at a spiral seam.
 // A point in the cutter must have rho*cos(delta)>=tip and
 // rho*abs(sin(delta))<=r, hence abs(delta)<=atan2(r,tip).
 function sweep(a,b,r,ball,prior){
  const [x0,a0,z0]=a,[x1,a1,z1]=b;
  const xlo=Math.min(x0,x1),xhi=Math.max(x0,x1),zlo=Math.min(z0,z1);
  if(zlo>R+eps)return false;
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
     const h=(z0+t*vz+(ball?r-Math.sqrt(sq):0)+eps)/(fixed?co:Math.cos(e));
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
     if(ball)excess=(y*y<=k2*c*c?M*c+Math.sqrt(Math.max(0,k2-y*y)):Math.sqrt(k2)/s)-zlo-r;
     else if(y*y>k2)excess=Math.sqrt(k2)*c/s-zlo;
     if(excess>=-eps)cutting=true;
     if(excess>maximum)maximum=excess;
    }
   }
  }
  return cutting;
 }

 function pass(op,prior){
  const r=op.p.diameter/2,ball=op.p.tool==='ball';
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
    for(let j=1;j<=n;j++){
     const end=j===n?b:[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,a[2]+(b[2]-a[2])*j/n];
     if(sweep(start,end,r,ball,prior)&&flags)flags[i-1]=1;
     start=end;
    }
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
 if(!rough&&mm(maximum)>f.restLimit+eps)fail('limit',maximum);
 const output=rough?kept:paths;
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
  restApplied:true,restOperations:previous.length,restOriginalSegments:original,restRemovedSegments:original-points+output.length,
  restOriginalMM:full,restRemovedMM:removed,restMaxMM:mm(maximum),restCellMM:Math.max(dx,R*da)}};
}
