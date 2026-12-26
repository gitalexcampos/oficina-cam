import {nativeOperationDescriptor,validateOperationInput} from './operation-registry.js';
import {validateOperationParameters} from '../projects/project.js';
import {validate} from '../cam/engine.js';

// A patch follows any accepted tool/preset snapshot. Changing speed alone
// preserves chip load. The two derived inputs are never persisted.
export function applyCuttingParameters(base,patch){
 if(patch.feed!==undefined&&patch.feedPerTooth!==undefined)throw Error('Specify feed or feedPerTooth, not both.');
 if(patch.rpm!==undefined&&patch.cuttingSpeed!==undefined)throw Error('Specify rpm or cuttingSpeed, not both.');
 const tooth=base.feed/(base.rpm*base.flutes),p={...base,...patch};
 if(patch.cuttingSpeed!==undefined)p.rpm=patch.cuttingSpeed*1000/(Math.PI*p.diameter);
 if(patch.feedPerTooth!==undefined)p.feed=patch.feedPerTooth*p.rpm*p.flutes;
 else if(patch.feed===undefined&&(patch.rpm!==undefined||patch.flutes!==undefined||patch.cuttingSpeed!==undefined))p.feed=tooth*p.rpm*p.flutes;
 delete p.feedPerTooth;delete p.cuttingSpeed;
 return p;
}

// Only the patch is caller data. The adapter supplies the current model,
// permission and saved/editor snapshot, including setup and local selections.
const hostFields=('operation libraryToolId holderDiameter holderLength cornerRadius leadAngle bodyDiameter bodyLength '+
 'margin marginX marginY top bottomMargin originRef originPoint originZ originAxis originX originY originZValue '+
 'faceAngle faceSelectionMode areaCavities areaCavity cavityHeightMode cavityHeight').split(' ');
export function resolveNativeOperation(id,version,{channel,mode,authorize,model,snapshot},patch={}){
 const descriptor=nativeOperationDescriptor(id,version);
 if(id!=='face')throw Object.assign(Error('Use host-issued STEP selections.'),{code:'UNSUPPORTED_OPERATION'});
 if(!descriptor.channels.includes(channel)||mode!==descriptor.mode||authorize?.(descriptor)!==true)
  throw Object.assign(Error('Operation unavailable for this channel or mode.'),{code:'OPERATION_DENIED'});
 if(snapshot.operation!==id||model.assemblyParts||model.dxf||snapshot.assemblyIds||snapshot.rotaryAngle!==undefined||
    snapshot.rotarySides||snapshot.rotaryFinish||snapshot.cylinderTrace)
  throw Object.assign(Error('Facing requires a native XYZ setup.'),{code:'UNSUPPORTED_OPERATION'});
 validateOperationInput(patch,descriptor.parameters,'parameters');
 const input=applyCuttingParameters(snapshot,patch);
 // Exclude dormant controls for other strategies. Never consult a live tool
 // library when reopening a saved physical cutter.
 const fields=[...hostFields,...Object.keys(descriptor.parameters.properties)];
 let p={faceMultiPass:false,faceMarginX:0,faceMarginY:0,faceExtraPasses:1,faceExtension:2,facePattern:'zigzag',areaMode:'stock',areaFaces:[],
  ...Object.fromEntries(fields.filter(key=>Object.hasOwn(input,key)).map(key=>[key,input[key]])),
  pathControl:'continuous',meshMode:'adaptive',allowance:0,faceZ:0,faceZRef:'stock-top'};
 if(!p.areaCavities?.length&&p.areaMode!=='cavity')delete p.areaCavities;
 if(!descriptor.tools.includes(p.tool))throw Error('Faceamento exige fresa de topo reto ou ferramenta de facear com fundo plano.');
 if(!Number.isFinite(p.faceExtension)||p.faceExtension<0||p.faceExtension>10000||!descriptor.parameters.properties.facePattern.enum.includes(p.facePattern))
  throw Error('Confira a extensão e o padrão do faceamento.');
 // Local drafts can contain blank inactive fields. Remote proposals must
 // additionally round-trip through the portable operation validator.
 if(channel==='editor')p=structuredClone(p);
 else p=validateOperationParameters(p,model.triangles.length);
 if(p.areaMode==='faces'&&!p.areaFaces?.length)
  throw Object.assign(Error('Nenhuma face selecionada. Clique em Limitar por faces e escolha a região, ou use Silhueta da peça.'),{code:'GEOMETRY_REQUIRED'});
 validate(p,model);
 return p;
}
