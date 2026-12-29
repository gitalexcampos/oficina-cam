// @ts-check
// O ensaio é o único ponto de ligação com o programa sintético de duas ferramentas.
import {resolveOrigin,toWork} from '../../src/cam/engine.js';
import {createProgram} from '../../src/postprocessors/program.js';
import {Simulation} from '../../src/simulation/simulation.js';
import {fitMach3Arcs} from '../../src/cam/arc-motion.js';
import {appendHelix} from '../../src/cam/helix.js';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';
import {router,readFrame} from '../../src/simulation/machine-motion-view.js';

export const machine = {...defaultMachineProfile(),holderLength:35,holderDiameter:32,toolChangeSeconds:2};
export const modelSize = [252,156,38];
export const deck = 60;

export function scenario(axis='x+',linear=false) {
  const common = {operation:'parallel',tool:'flat',diameter:12,flute:22,reach:36,resolution:.6,feed:1500,plunge:500,
    rpm:12000,safe:18,depth:6,allowance:0,marginX:0,marginY:0,top:0,direction:'x',meshTolerance:.02,
    originRef:'custom',originX:29.15,originY:46.4,originZ:'custom',originZValue:1.75,originAxis:axis};
  const origin = resolveOrigin(modelSize,common);
  const entry = (id,p,paths,pathArcs) => ({id,name:'Amostra '+id,toolNumber:id,result:{p,paths,pathArcs,modelSize,origin}});
  const small = {...common,diameter:8,reach:62,flute:26};
  if (linear) return createProgram([
    entry(1,common,[[[32.202,42.56,-2],[93.1,47.932,-3.175],[68.95,99.13,-2]],[[54,89,-1],[68,71,-1]]],[]),
    entry(2,small,[[[178,31,-4],[198.021,92.819,-5]]],[])
  ]);
  const arc = Array.from({length:141},(_,i)=>{
    const a = -Math.PI/2+i*Math.PI/140;
    return [121+38*Math.cos(a),78+38*Math.sin(a),-6];
  });
  const arcs = fitMach3Arcs(arc,origin,.02,()=>true,{planes:['G17']});
  const helix = [], turns = [];
  appendHelix(helix,turns,{center:[194,78],startAngle:0,radius:17,sweep:Math.PI*4,zStart:0,zEnd:-11,
    tolerance:.003,clockwise:false});
  return createProgram([
    entry(1,common,[[[49,40,-6],[121,40,-6]],arc,[[121,116,-6],[49,116,-6],[49,40,-6]]],[[],arcs,[]]),
    entry(2,{...small,operation:'profile2d'},[helix],[turns])
  ]);
}
export function playback(axis='x+',linear=false) {
  const program = scenario(axis,linear);
  const sim = new Simulation(program,{machine,quality:'detail'});
  const locate = router({origin:program.origin,size:modelSize,bottom:sim.stock.bottom,deck,holderLength:machine.holderLength,toWork});
  return {sim,program,pose:()=>locate(readFrame(sim))};
}
