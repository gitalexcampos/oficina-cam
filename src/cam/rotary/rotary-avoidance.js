// Called only after a positive collision on a fully generated operation.
// The original selection and all saved design coordinates are immutable.
// Exclusions are derived data. The final NC preflight always runs again.
const messages={
 omitted:['Fixação · corte limitado em laranja','Workholding · cut limited in orange','Sujeción · corte limitado en naranja','Spannmittel · Schnitt orange begrenzt','Fissaggio · taglio limitato in arancione','Bridage · coupe limitée en orange','Крепление · ограничение резания отмечено оранжевым',"Bağlama düzeni · kesim sınırları turuncu","Mocowanie · skrawanie ograniczone na pomarańczowo"],
 holes:['Furos omitidos','Skipped holes','Taladros omitidos','Ausgelassene Bohrungen','Fori omessi','Perçages omis','Пропущено отверстий',"Atlanan delikler","Pominięte otwory"],
 stock:['Pode sobrar material. Confira a simulação.','Stock may remain. Check the simulation.','Puede quedar material. Revise la simulación.','Restmaterial möglich. Simulation prüfen.','Può rimanere materiale. Verificare la simulazione.','Du brut peut rester. Vérifiez la simulation.','Может остаться материал. Проверьте симуляцию.',"Malzeme kalabilir. Simülasyonu kontrol edin.","Może pozostać materiał. Sprawdź symulację."],
 blocked:['Não há percurso seguro para esta montagem. Revise a fixação, a ferramenta ou a região.','No safe path for this setup. Review workholding, tool or region.','No hay trayectoria segura. Revise la sujeción, la herramienta o la región.','Keine sichere Bahn. Aufspannung, Werkzeug oder Bereich prüfen.','Nessun percorso sicuro. Controllare fissaggio, utensile o area.','Aucun parcours sûr. Vérifiez le bridage, l’outil ou la zone.','Нет безопасной траектории. Проверьте крепление, инструмент или область.',"Bu kurulum için güvenli yol bulunamadı. Bağlama düzenini, takımı veya bölgeyi kontrol edin.","Brak bezpiecznej ścieżki narzędzia dla tego ustawienia. Sprawdź mocowanie, narzędzie lub obszar."],
 planning:['Recalculando com a proteção da fixação…','Replanning around workholding…','Recalculando con protección de la sujeción…','Bahn mit Spannmittelschutz neu berechnen…','Ricalcolo con protezione del fissaggio…','Recalcul avec protection du bridage…','Перерасчёт с учётом крепления…',"Takım yolu bağlama elemanlarına göre yeniden planlanıyor…","Ponowne obliczanie z ochroną mocowania…"]
};
const text=(k,lang)=>messages[k][['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(lang)]??messages[k][1];
export function rotaryExclusionLabel(r,lang,longitudinal='X'){
 const a=r?.rotaryExclusion;
 if(!a)return '';
 const details=a.holes?text('holes',lang)+' '+a.holes.length:
  a.bands.map(([x0,x1])=>longitudinal+' '+x0.toFixed(2)+' … '+x1.toFixed(2)+' mm').join(' / ');
 return '⚠ '+text('omitted',lang)+' · '+details+' · '+text('stock',lang);
}

// Conservative boxes in the *current* indexed frame. Native CAM can mask
// roughing stock before entry planning and rebuild links around these boxes.
function boxes(solids,origin,clearance){
 return solids.map((f,i)=>{
  const r=Math.max(f.r0,f.r1);
  const jaw=f.part==='jaws',mid=jaw?(f.outer+f.inner)/2:0,half=jaw?(f.outer-f.inner)/2:0;
  const y=jaw?mid*f.cos:0,z=jaw?mid*f.sin:0;
  const dy=jaw?half*Math.abs(f.cos)+f.halfWidth*Math.abs(f.sin):r;
  const dz=jaw?half*Math.abs(f.sin)+f.halfWidth*Math.abs(f.cos):r;
  return {id:'rotary-'+i,name:f.part,type:'box',width:Math.abs(f.x1-f.x0),depth:2*dy,height:2*dz,
   x:(f.x1+f.x0)/2+origin[0],y:y+origin[1],z:z-dz+origin[2],clearance};
 });
}

// At any angular position, a component above the swept radius cannot touch.
// Otherwise its widest axial projection and the configured gap bound X.
// Use the lower tip over the complete operation, including every layer.
function limits(solids,components,z,margin,c){
 const half=c.length/2,gap=margin+.006;
 let lo=-Infinity,hi=Infinity;
 for(const f of solids){
  const outer=f.part==='jaws'?Math.hypot(f.outer,f.halfWidth):Math.max(f.r0,f.r1);
  for(const tool of components){
   if(z+tool.low>outer+gap)continue;
   const width=tool.radius+gap;
   // x0 of jaws can be on either face. A tailstock extends *away* from
   // the centre, including its conical nose.
   if(f.x0<0)lo=Math.max(lo,Math.ceil((Math.max(f.x0,f.x1)+width)*1000)/1000);
   else hi=Math.min(hi,Math.floor((Math.min(f.x0,f.x1)-width)*1000)/1000);
  }
 }
 const bands=[];
 if(lo> -half)bands.push([-half,Math.min(half,lo)]);
 if(hi<half)bands.push([Math.max(-half,hi),half]);
 return {lo,hi,bands};
}

// Preserve intact peck cycles. In particular, do not leave a partial hole
// or move a drill to the edge of a protected region.
function omitHoles(result,verify,block){
 const holes=[],paths=[],entries=[],retracts=[];
 const {paths:src,pathEntryHeights:input,pathRetractHeights:out}=result;
 for(let i=0;i<src.length;){
  const [x,y]=src[i][0];
  let end=i+1;
  while(end<src.length&&src[end][0][0]===x&&src[end][0][1]===y)end++;
  const part={paths:src.slice(i,end),pathEntryHeights:input.slice(i,end),pathRetractHeights:out.slice(i,end)};
  try{verify({...result,...part});}
  catch(e){
   if(e.rotaryHit?.kind!=='collision')throw e;
   holes.push([x,y,src[i][0][2]]);i=end;continue;
  }
  for(;i<end;i++){paths.push(src[i]);entries.push(input[i]);retracts.push(out[i]);}
 }
 if(!paths.length||!holes.length)throw block();
 return {...result,paths,pathEntryHeights:entries,pathRetractHeights:retracts,
  drilling:{...result.drilling,holes:result.drilling.holes-holes.length,plunges:paths.length},rotaryExclusion:{holes}};
}

// Intersect each unfolded Trace segment with the same safe slab. Never
// bridge a removed return, wrap to the other side, or invent a drill point.
export function trimTrace(result,range,block){
 const shift=result.p.cylinderTrace.offsetX-result.modelSize[0]/2;
 const lo=range.lo-shift,hi=range.hi-shift,paths=[];
 for(const path of result.paths){
  let row=null;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],dx=b[0]-a[0];
   if(Math.max(a[0],b[0])<lo||Math.min(a[0],b[0])>hi){row=null;continue;}
   const clamp=x=>Math.min(hi,Math.max(lo,x));
   const at=p=>{
    const x=clamp(p[0]);
    if(x===p[0])return p;
    const t=(x-a[0])/dx;
    return [x,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
   };
   const start=at(a),end=at(b);
   if(start[0]===end[0]&&start[1]===end[1]){if(end!==b)row=null;continue;}
   if(!row||start!==a){row=[start];paths.push(row);}
   row.push(end);
   if(end!==b)row=null;
  }
 }
 if(!paths.length)throw block();
 // A manual X window is not a collision retry. Keep the automatic
 // chuck/tailstock check enabled for the resulting disconnected strokes.
 return range.bands?{...result,paths,rotaryExclusion:{bands:range.bands}}:{...result,paths};
}

export function planRotaryExclusion(result,hit,config,machine,kit,engine,lang,verifyHole){
 const axis=machine.rotaryA,p=result.p;
 if(hit?.kind!=='collision'||axis?.autoAvoid!==true)return null;
 const block=()=>Error(text('blocked',lang));
 const margin=kit.rotarySafetyMargin(axis);
 const {missing,components}=engine.createFixtureCollisionQuery({...p,holderLength:machine.holderLength,holderDiameter:machine.holderDiameter},[]);
 if(missing.length)throw Error(kit.rotaryHitText(k=>kit.rotaryGuardText(k,lang),{kind:'unknown',tool:missing[0]}));
 if(p.operation==='drill')return {result:omitHoles(result,verifyHole,block)};
 const wrapped=p.rotaryFinish??p.cylinderTrace,c=wrapped??config;
 const angle=wrapped?0:(c.reverse?-1:1)*p.rotaryAngle;
 const solids=kit.rotaryFixtureSolids(axis.exampleHardware?kit.rotaryStockAxis(axis,c):axis,c.length,angle);
 let z=Infinity;
 for(const path of result.paths)for(const point of path)z=Math.min(z,point[2]);
 if(p.cylinderTrace)z=c.diameter/2-p.depth;
 else if(!wrapped)z-=result.origin.position[2];
 const range=limits(solids,components,z,margin,c);
 if(!range.bands.length)throw block();
 if(wrapped&&range.lo>=range.hi)throw block();
 if(p.cylinderTrace)return {result:trimTrace(result,range,block)};
 const retry={message:text('planning',lang),failure:text('blocked',lang),bands:range.bands};
 if(p.rotaryFinish)return {retry:{...retry,lo:range.lo,hi:range.hi}};
 // The adaptive 2D solver does not provide fixture-aware ramp/engagement
 // certificates. Never turn a clipped ramp into a vertical plunge.
 if(p.operation==='adaptive2d')return null;
 return {retry:{...retry,lo:range.lo,hi:range.hi,fixtures:boxes(solids,result.origin.position,margin)}};
}

// Show a conservative operating envelope, not a claim about exact residual
// volume. Playback's remaining stock is still produced by the actual moves.
export function paintRotaryExclusion(ctx,project,result,c){
 const report=result.rotaryExclusion;
 if(!report)return;
 ctx.save();
 ctx.strokeStyle='#ffaf44';ctx.lineWidth=2;ctx.setLineDash([]);
 if(report.holes){
  for(const p of report.holes){
   const [x,y]=project(p);
   ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.moveTo(x-4,y-4);ctx.lineTo(x+4,y+4);
   ctx.moveTo(x-4,y+4);ctx.lineTo(x+4,y-4);ctx.stroke();
  }
 }else{
  const [ox,oy,oz]=result.p.cylinderTrace||result.p.rotaryFinish?[0,0,0]:result.origin.position;
  const angle=c.shape==='box'?(c.reverse?-1:1)*(result.p.rotaryAngle||0)*Math.PI/180:0;
  const co=Math.cos(angle),si=Math.sin(angle);
  const ring=c.shape==='box'?[[-1,-1],[1,-1],[1,1],[-1,1]]:Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
  const at=(x,i)=>{
   const [a,b]=ring[i%ring.length],y=a*c.width/2,z=b*c.height/2;
   return project([x+ox,oy+y*co-z*si,oz+y*si+z*co]);
  };
  for(const [left,right] of report.bands){
   ctx.fillStyle='#ff9f2233';
   for(let i=0;i<ring.length;i++){
    const [a,b,d,e]=[at(left,i),at(right,i),at(right,i+1),at(left,i+1)];
    ctx.beginPath();ctx.moveTo(a[0],a[1]);for(const p of [b,d,e])ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fill();
   }
   for(const x of [left,right]){
    ctx.beginPath();
    for(let i=0;i<=ring.length;i++){const [u,v]=at(x,i);if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v);}
    ctx.stroke();
   }
  }
 }
 ctx.restore();
}
