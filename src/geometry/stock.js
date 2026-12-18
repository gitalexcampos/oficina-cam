// Preserve legacy symmetric setups while allowing independent axis margins.
export function stockMargins(p){return [p.marginX??p.margin??0,p.marginY??p.margin??0];}
// Extra material below the model does not move the STL or its machining floor.
export function stockBottom(size,p){return -size[2]-(p.bottomMargin??0);}

export function boundedResolution(size,p,requested,limit=65000){const [mx,my]=stockMargins(p),w=size[0]+2*mx,d=size[1]+2*my;let h=Math.max(.02,requested,Math.sqrt(w*d/limit));while((Math.ceil(w/h)+4)*(Math.ceil(d/h)+4)>limit)h*=1.025;return h;}
