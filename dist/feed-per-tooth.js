// The saved cutting parameters remain feed, RPM and cutting-edge count. This
// editable display is derived on load, and never changes another field silently.
export function syncFeedPerTooth({feed,rpm,flutes,tooth},changed=null){
 if(!feed||!rpm||!flutes||!tooth)return false;
 if(![null,'feed','rpm','flutes','tooth'].includes(changed))throw Error('Campo de avanço por dente desconhecido.');
 const read=field=>String(field.value??'').trim()===''?NaN:Number(field.value);
 const positive=value=>Number.isFinite(value)&&value>0;
 const speed=read(rpm),edges=read(flutes),validBasis=positive(speed)&&Number.isInteger(edges)&&edges>=1&&edges<=12;
 const derive=changed===null||changed==='feed',source=read(derive?feed:tooth);
 const result=validBasis&&positive(source)?(derive?source/(speed*edges):source*speed*edges):NaN;
 const target=derive?tooth:feed;
 // Keep the user's source text, including incomplete decimal input. Invalid
 // source data clears only the dependent result rather than retaining a feed
 // that could still be saved/calculated with an invalid tooth value.
 target.value=positive(result)?String(Number(result.toPrecision(12))):'';
 return positive(result);
}
