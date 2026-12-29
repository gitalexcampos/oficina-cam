// @ts-check
// Matrizes rígidas por colunas. Deslocamentos em mm e giros em graus, no referencial do pai.
const zero = [0, 0, 0];
/** @param {string} reason @returns {never} */
const fail = (reason) => { throw Error(reason); };
/** @param {unknown} v */
const xyz = v => Array.isArray(v) && v.length === 3 && [v[0],v[1],v[2]].every(Number.isFinite);
/** @param {number[]} v */
const norm = v => Math.hypot(...v);
/** @param {number[]} a @param {number[]} b */
const delta = (a,b) => a.map((x,i) => x-b[i]);
/** @param {number[]} v */
function unit(v) {
  if (!xyz(v) || !(norm(v)>0) || !Number.isFinite(norm(v))) fail('machineGeometry');
  const n = norm(v);
  return v.map(x => x/n);
}
/** @param {number[]} t */
const translate = t => [1,0,0,0, 0,1,0,0, 0,0,1,0, ...t,1];
/** @param {number[]} m */
export const point = (m, v=zero, w=1) => zero.map((_,i) => m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*w);
/** @param {number[]} a @param {number[]} b */
const compose = (a,b) => [0,4,8,12].flatMap(i => [...point(a,b.slice(i,i+3),b[i+3]),b[i+3]]);
/** @param {number[]} axis @param {number} degrees @param {number[]} pivot */
function turn([x,y,z], degrees, pivot) {
  const a = degrees*(Math.PI/180), c = Math.cos(a), s = Math.sin(a), t = 1-c;
  const r = [c+x*x*t,y*x*t+z*s,z*x*t-y*s,0, x*y*t-z*s,c+y*y*t,z*y*t+x*s,0, x*z*t+y*s,y*z*t-x*s,c+z*z*t,0, 0,0,0,1];
  return [...r.slice(0,12),...delta(pivot,point(r,pivot)),1];
}
/** @param {number[]} frame @param {number[]} world */
export function relative(frame, world, w=1) {
  const v = w ? delta(world,point(frame)) : world;
  return [0,4,8].map(i => frame[i]*v[0]+frame[i+1]*v[1]+frame[i+2]*v[2]);
}

/** @typedef {{id:string,parent:string|null,rest:number[],kind:string,axis?:number[],pivot?:number[],yaw?:number}} Part */
/** @param {Part[]} parts */
export function chain(parts) {
  const byId = new Map(), visiting = new Set(), ordered = new Map();
  for (const p of parts) {
    if (!p.id || byId.has(p.id)) fail('machineGeometry');
    if (!xyz(p.rest) || !['fixed','linear','rotary'].includes(p.kind)) fail('machineGeometry');
    if (p.kind==='rotary' && !xyz(p.pivot)) fail('machineGeometry');
    if (!Number.isFinite(p.yaw??0)) fail('machineGeometry');
    const rest = compose(translate(p.rest),turn([0,0,1],p.yaw??0,zero));
    byId.set(p.id, {...p,rest,axis:p.kind==='fixed'?null:unit(p.axis??[]),pivot:p.pivot?.slice()});
  }
  const roots = parts.filter(p => p.parent === null);
  if (roots.length!==1 || roots[0].kind!=='fixed') fail('machineGeometry');
  /** @param {string} id */
  function visit(id) {
    if (ordered.has(id)) return;
    if (visiting.has(id)) fail('machineGeometry');
    const p = byId.get(id);
    if (!p) fail('machineGeometry');
    visiting.add(id);
    if (p.parent!==null) visit(p.parent);
    visiting.delete(id);
    ordered.set(id,p);
  }
  byId.forEach(p => visit(p.id));
  /** @param {Map<string,number>} values */
  return values => {
    const world = new Map();
    for (const [id,p] of ordered) {
      let local = p.rest;
      if (p.kind!=='fixed') {
        const a = values.get(id)??NaN;
        if (!Number.isFinite(a)) fail('machineGeometry');
        const move = p.kind==='linear' ? translate(p.axis.map(/** @param {number} x */ x => x*a)) : turn(p.axis,a,p.pivot);
        local = compose(move,local);
      }
      const m = p.parent===null ? local : compose(world.get(p.parent),local);
      if (!m.every(Number.isFinite)) fail('machineGeometry');
      world.set(id,m);
    }
    return world;
  };
}

// Verifica o que será desenhado a partir dos eixos recebidos. Não resolve cinemática inversa.
/** @param {number[]} tool @param {number[]} work @param {number[]} tip @param {number[]} direction */
export function checkPose(tool, work, tip, direction) {
  if (!xyz(tip)) fail('machineGeometry');
  const position = relative(work,point(tool));
  const axis = relative(work,point(tool,[0,0,1],0),0);
  const error = norm(delta(position,tip));
  if (!(error<=0.01) || !(norm(delta(axis,unit(direction)))<=1e-8)) fail('machineGeometry');
  return {position,axis,error};
}
