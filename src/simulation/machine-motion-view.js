// @ts-check
import {chain,point,checkPose} from './machine-chain.js';

/** @typedef {{position:number[],axes?:number[][]}} Origin */
/** @typedef {{reach:number,diameter:number,rotaryAngle?:number}} Cutter */
/** @typedef {{toWork:(p:number[],o:Origin)=>number[],origin:Origin,size:number[],
 * bottom:number,deck:number,holderLength:number,tableY?:boolean,tableXY?:boolean,rotary?:boolean,offset?:number[]}} Scene */
/** @param {string} id @param {string|null} parent */
const fixed = (id,parent,rest=[0,0,0]) => ({id,parent,rest,kind:'fixed'});
// Keep the version 1 property order for saved gantry bindings.
export function machineAxes(tableY=false,tableXY=false) {
  const rest=[0,0,0];
  if(tableXY)return [
    fixed('base',null),
    {id:'tableX',parent:'base',kind:'linear',rest,axis:[-1,0,0]},
    {id:'tableY',parent:'tableX',kind:'linear',rest,axis:[0,-1,0]},
    {id:'head',parent:'base',kind:'linear',rest,axis:[0,0,1]}
  ];
  return [
    {id:'base',parent:null,kind:'fixed',rest},
    {id:tableY?'tableY':'gantry',parent:'base',kind:'linear',rest,axis:[0,tableY?-1:1,0]},
    {id:'carriage',parent:tableY?'base':'gantry',kind:'linear',rest,axis:[1,0,0]},
    {id:'head',parent:'carriage',kind:'linear',rest,axis:[0,0,1]}
  ];
}
/** @param {number[]} p @param {number[]} q */
const minus = (p,q) => p.map((x,i)=>x-q[i]);

// Único adaptador de postura do simulador. A referência é a ponta, com direção para a haste.
/** @param {{position:number[],currentParameters:Cutter,machinePoint?:unknown,result:{rotary?:unknown}}} sim */
export function readFrame(sim) {
  const p = sim.currentParameters;
  if (sim.machinePoint || p.rotaryAngle!==undefined || sim.result.rotary) throw Error('xyz');
  return {tip:sim.position.slice(),direction:[0,0,1],reach:p.reach,diameter:p.diameter};
}

// toWork é fornecida pelo chamador. O centro de montagem é só uma referência visual.
/** @param {Scene} scene */
export function router({toWork,origin,size,bottom,deck,holderLength,tableY=false,tableXY=false,rotary=false,offset=[0,0]}) {
  const center = toWork([size[0]/2,size[1]/2,bottom],origin);
  /** @param {number[]} v */
  const place = v => minus(toWork(v,origin),center).map((n,i)=>n+(i===2?deck:offset[i]));
  const base = place([0,0,0]), x = minus(place([1,0,0]),base);
  const yaw = Math.atan2(x[1],x[0])*180/Math.PI;
  const slides=machineAxes(tableY,tableXY);
  const support=tableY||tableXY?'tableY':'base';
  const neutral=chain([fixed('base',null),{...fixed('piece','base',base),yaw}])(new Map()).get('piece');
  const cache = new Map();
  /** @param {ReturnType<typeof readFrame>&{angle?:number}} frame */
  return ({tip,direction,reach,diameter,angle=0}) => {
    if (!(Number.isFinite(reach) && reach>0)) throw Error('reach');
    if (!(Number.isFinite(holderLength) && holderLength>0)) throw Error('holder');
    if (!(Number.isFinite(diameter) && diameter>0)) throw Error('machineGeometry');
    if (!cache.has(reach)) cache.set(reach,chain([
      ...slides,{...fixed('piece',support,base),yaw},
      rotary?{id:'stock',parent:'piece',rest:[0,0,0],kind:'rotary',axis:[1,0,0],pivot:[0,0,0]}:fixed('stock','piece'),
      fixed('fixtures','piece'),fixed('surface','piece'),
      fixed('holder','head',[0,0,-holderLength]),fixed('tool','holder',[0,0,-reach])
    ]));
    const [a,b,c] = place(tip);
    const world = cache.get(reach)(new Map([
      [tableY||tableXY?'tableY':'gantry',b],[tableXY?'tableX':'carriage',a],['head',c+reach+holderLength],['stock',angle]]));
    const pose = checkPose(world.get('tool'),world.get('piece'),tip,direction);
    const work = minus(point(world.get('tool')),point(world.get('piece'),origin.position));
    return {world,work,pose,neutral};
  };
}
