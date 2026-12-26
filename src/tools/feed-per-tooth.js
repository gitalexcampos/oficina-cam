// The saved cutting parameters remain feed, RPM and cutting-edge count. This
// editable display is derived on load, and never changes another field silently.
export function syncFeedPerTooth({feed,rpm,flutes,tooth},changed=null){
 if(!feed||!rpm||!flutes||!tooth)return false;
 if(![null,'feed','rpm','flutes','tooth'].includes(changed))throw Error('Campo de avanço por dente desconhecido.');
 const read=field=>String(field.value??'').trim()===''?NaN:Number(field.value);
 const positive=value=>Number.isFinite(value)&&value>0;
 const speed=read(rpm),edges=read(flutes),validBasis=positive(speed)&&Number.isInteger(edges)&&edges>=1&&edges<=12;
 // A read-only chip load is informational. RPM and edge count must never
 // retune the axial rate selected for drilling with an end mill.
 const derive=tooth.readOnly===true||changed===null||changed==='feed',source=read(derive?feed:tooth);
 const result=validBasis&&positive(source)?(derive?source/(speed*edges):source*speed*edges):NaN;
 const target=derive?tooth:feed;
 // Keep the user's source text, including incomplete decimal input. Invalid
 // source data clears only the dependent result rather than retaining a feed
 // that could still be saved/calculated with an invalid tooth value.
 target.value=positive(result)?String(Number(result.toPrecision(12))):'';
 return positive(result);
}

// Vc is a nominal-diameter reference in m/min, derived on every load. Editing
// it changes RPM and therefore feed, preserving the current feed per tooth.
// A diameter edit changes the reference only; it never retunes a saved speed.
export function syncCuttingParameters(fields,changed=null){
 const {feed,rpm,flutes,tooth,diameter,vc}=fields;
 if(!feed||!rpm||!flutes||!tooth||!diameter||!vc)return false;
 if(![null,'feed','rpm','flutes','tooth','diameter','vc'].includes(changed))throw Error('Parâmetro de corte desconhecido.');
 const read=field=>String(field.value??'').trim()===''?NaN:Number(field.value);
 const positive=value=>Number.isFinite(value)&&value>0;
 const write=(field,value)=>{field.value=positive(value)?String(Number(value.toPrecision(12))):'';return positive(value);};
 const d=read(diameter);
 if(changed==='vc'){
  const speed=read(vc),rotation=positive(d)&&positive(speed)?speed*1000/(Math.PI*d):NaN;
  const validRotation=write(rpm,rotation);
  const validFeed=syncFeedPerTooth(fields,'rpm');
  return validRotation&&validFeed;
 }
 const validFeed=changed==='diameter'?true:syncFeedPerTooth(fields,changed);
 const rotation=read(rpm),speed=positive(d)&&positive(rotation)?Math.PI*d*rotation/1000:NaN;
 return write(vc,speed)&&validFeed;
}
