// @ts-check
// 2d/area.js, 3d/cavity.js, selection-geometry.js and face-resolution.js, by
// direct questions and by the facing, rough and parallel which use the area.
// The solids are those of 3d/cavity-*, 3d/multi-cavity and 2d/area.test.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate} from '../../../src/cam/engine.js';
import {buildArea,cadRegionTriangles,demoFaces,faceOutline,planarFace} from '../../../src/cam/2d/area.js';
import {cavityOpeningGroups,cavitySectionOpenings,createClosedContourGeometry,detectCavity} from '../../../src/cam/3d/cavity.js';
import {cadFaceOutline,cadFaceSelection,createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {clipPathsToSelection} from '../../../src/geometry/face-resolution.js';

/** @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} d */
const quad=(a,b,c,d)=>[[...a,...b,...c],[...a,...c,...d]];
export const sheet=(x0,y0,x1,y1,z=0)=>quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);

// Closed terraces joined by vertical walls. No height is a through opening.
export function terraces(xs,ys,at,bottom){
 const triangles=[];
 const middle=(row,i)=>(row[i]+row[i+1])/2;
 const heights=ys.slice(1).map((_,j)=>xs.slice(1).map((_,i)=>at(middle(xs,i),middle(ys,j))));
 const levels=[...new Set([bottom,...heights.flat().filter(Number.isFinite)])].sort((a,b)=>a-b);
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const z=heights[j][i];
  if(z===undefined)continue;
  const [x0,x1,y0,y1]=[xs[i],xs[i+1],ys[j],ys[j+1]];
  triangles.push(...sheet(x0,y0,x1,y1,z));
  triangles.push(...quad([x0,y0,bottom],[x0,y1,bottom],[x1,y1,bottom],[x1,y0,bottom]));
  const walls=[[[x0,y0],[x1,y0],heights[j-1]?.[i]],[[x1,y0],[x1,y1],heights[j][i+1]],
   [[x1,y1],[x0,y1],heights[j+1]?.[i]],[[x0,y1],[x0,y0],heights[j][i-1]]];
  for(const [a,b,next] of walls){
   const steps=levels.filter(v=>v>=(next??bottom)&&v<=z);
   for(let k=1;k<steps.length;k++){
    triangles.push(...quad([...a,steps[k-1]],[...b,steps[k-1]],[...b,steps[k]],[...a,steps[k]]));
   }
  }
 }
 return {size:[xs.at(-1),ys.at(-1),-bottom],triangles};
}

const within=(x,y,[x0,y0,x1,y1])=>x>x0&&x<x1&&y>y0&&y<y1;
export const pocket=terraces([0,4,12,18,26,30],[0,4,12,18,26,30],
 (x,y)=>within(x,y,[4,4,26,26])&&!within(x,y,[12,12,18,18])?-6:0,-8);
const through=terraces([0,4,26,30],[0,4,26,30],(x,y)=>within(x,y,[4,4,26,26])?undefined:0,-8);
const levels=terraces([0,3,12,16,20,29,32],[0,3,17,20],
 (x,y)=>within(x,y,[3,3,12,17])?-6:within(x,y,[20,3,29,17])?-9:x<16?0:-3,-11);
const channel=two=>terraces([0,2,6,8,14,18,22,32,40],[0,3,6,8,12,18,22,30],(x,y)=>{
 if(within(x,y,[8,8,32,22]))return within(x,y,[14,12,18,18])?0:-8;
 if(x>18&&x<22&&(y<8||two&&y>22))return -3;
 return within(x,y,[2,3,6,6])?-4:0;
},-10);
const many=terraces([0,3,6,9,12,16,20,23,26,29,32,36,44,48],[0,3,8,12,17,20],(x,y)=>{
 if(within(x,y,[3,3,12,17]))return within(x,y,[6,8,9,12])?0:-6;
 if(within(x,y,[20,3,29,17]))return within(x,y,[23,8,26,12])?-3:-9;
 return within(x,y,[36,3,44,17])?-5:x>16&&x<32?-3:0;
},-11);

// A pocket with inclined walls. Without one wall its chain stays open.
export function sloped(side=-1){
 const corner=(lo,hi)=>[[lo,lo],[hi,lo],[hi,hi],[lo,hi]];
 const [rim,floor,outer]=[corner(4,26),corner(7,23),corner(0,30)];
 const at=(row,z)=>row.map(p=>[...p,z]);
 const triangles=[];
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  triangles.push(...quad([...rim[i],0],[...outer[i],0],[...outer[j],0],[...rim[j],0]));
  if(i!==side)triangles.push(...quad([...rim[i],0],[...rim[j],0],[...floor[j],-6],[...floor[i],-6]));
  triangles.push(...quad([...outer[i],0],[...outer[i],-8],[...outer[j],-8],[...outer[j],0]));
 }
 const [a,b,c,d]=at(floor,-6);
 const [e,f,g,h]=at(outer,-8);
 triangles.push(...quad(a,b,c,d),...quad(e,f,g,h));
 return {size:[30,30,8],triangles};
}

const base={operation:'parallel',tool:'flat',diameter:2,flute:12,reach:30,step:1.1,resolution:.5,feed:800,plunge:150,
 rpm:12000,safe:5,depth:3,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',meshMode:'fixed',meshTolerance:.1};

// What the editor and the planners of the next stages ask of an area.
const answers={
 detect:({model,at})=>detectCavity(model,at),
 openings:({model,z})=>cavitySectionOpenings(model,z),
 groups:({cavities})=>cavityOpeningGroups(cavities.map(loops=>({loops,bounds:box(loops[0])}))),
 planar:({model,seed})=>planarFace(model,seed),
 outline:({model,indices})=>faceOutline(model,indices),
 cad:({model,ids,top})=>cadFaceOutline(model,ids,top),
 select({model,p,points}){
  const geometry=createSelectionGeometry(model,p);
  return geometry&&{...replies(geometry,points),edges:geometry.boundarySegments};
 },
 contour:({loop,seed,outside,points})=>replies(createClosedContourGeometry(loop,seed,outside),points),
 clip:({model,p,rows,radius})=>clipPathsToSelection(rows,createSelectionGeometry(model,p),radius),
 build({model,p,raw,regions,caps,points}){
  let kept;
  const area=buildArea(model,p,raw,regions,(geometry,radius)=>{
   kept={...replies(geometry,points),radius};
  },caps);
  return area&&{...kept,area:plain(area)};
 }
};
function replies(geometry,points){
 const hits=points.map(([x,y])=>{
  const {distance,nearest}=geometry.query(x,y);
  return [distance,nearest];
 });
 const clearances=points.slice(1).map((b,i)=>geometry.segmentClearance(points[i],b));
 return {hits,clearances};
}
const plain=area=>area&&{...area,...(area.mask?{mask:Array.from(area.mask),rawMask:Array.from(area.rawMask)}:{})};
function box(loop){
 const axis=i=>loop.map(p=>p[i]);
 return {min:[Math.min(...axis(0)),Math.min(...axis(1))],max:[Math.max(...axis(0)),Math.max(...axis(1))]};
}
export function probe(ask,input){
 const request={probe:'area',ask,...input};
 try{
  return {input:request,expected:answers[ask](structuredClone(input))};
 }catch(error){
  return refusal(request,error);
 }
}
function refusal(input,error){
 if(!(error instanceof Error)||error instanceof TypeError||error instanceof ReferenceError)throw error;
 return {input,error:error.message};
}
/** Facing and the fixed grid, with every field which those comparators read. */
export function calculation(model,p){
 const input={model,p};
 try{
  const result=generate(structuredClone(model),structuredClone(p));
  const {paths,limits,face,origin,modelSize,area,stockEnvelope,motionOptimization}=result;
  const {pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks}=result;
  const links={pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks};
  const grid=p.operation==='face'?{face}:{motionOptimization,
   stockEnvelope:stockEnvelope&&{...stockEnvelope,cells:Array.from(stockEnvelope.cells)}};
  return {input,expected:{paths,limits,origin,modelSize,area:plain(area),...links,...grid}};
 }catch(error){
  return refusal(input,error);
 }
}

export function cases(){
 const list=[];
 const add=(id,row)=>list.push({id:'area-'+id,...row});
 const refuse=(id,row)=>{
  assert.ok(row.error,id+' expected a refusal');
  add(id,row);
 };
 const accept=(id,row)=>{
  assert.ok(!row.error,id+': '+row.error);
  add(id,row);
 };
 const points=[];
 for(let i=0;i<40;i++)points.push([(i*7.37)%33-1,(i*11.91)%32-1]);

 // Detection, by the highest closed opening or at a given height.
 const solids={pocket,through,levels,channel:channel(false),channels:channel(true),many,sloped:sloped(),open:sloped(1)};
 const seeds=[[7,7],[2,2],[15,15],[4,8],[-2,8],[24,10],[20,4],[40,10],[7,10],[25,15],[10.5,10]];
 for(const [name,model] of Object.entries(solids)){
  for(const [x,y] of seeds)for(const z of [undefined,0,-3,-5,-6,-20,.5]){
   add(['detect',name,x,y,z].join('_'),probe('detect',{model,at:{x,y,...(z===undefined?{}:{z})}}));
  }
  for(const z of [undefined,0,-2,-3,-5.5,-8,-20,1]){
   add(['openings',name,z].join('_'),probe('openings',{model,...(z===undefined?{}:{z})}));
  }
 }
 const near={size:[4,4,1],triangles:[...sheet(0,0,4,4,0),[0,0,0,4,0,-1e-320,4,4,-1]]};
 add('detect-close',probe('detect',{model:near,at:{x:3,y:1,z:0}}));
 refuse('detect-size',probe('detect',{model:{size:[4,0,1],triangles:near.triangles},at:{x:1,y:1}}));
 refuse('detect-empty',probe('detect',{model:{size:[4,4,1],triangles:[]},at:{x:1,y:1}}));
 refuse('detect-row',probe('detect',{model:{size:[4,4,1],triangles:[[1,2]]},at:{x:1,y:1}}));

 const picked=(model,...rows)=>rows.map(([x,y,z])=>detectCavity(model,{x,y,z}));
 const [ring]=picked(pocket,[7,7]);
 const pair=picked(many,[4.5,5],[21.5,5]);
 const three=[...pair,...picked(many,[40,10])];
 const square=(x,y,d)=>[[x,y],[x+d,y],[x+d,y+d],[x,y+d]];
 const sets=[[],[[square(0,0,4)]],[[square(0,0,4)],[square(9,0,4)]],[[square(0,0,4)],[square(4,0,4)]],
  [[square(0,0,20),square(4,4,12)],[square(6,6,4)],[square(5,5,2)]],[[square(0,0,4)],[square(0,0,4)]],
  [[square(0,0,20),square(4,4,12)],[square(1,1,2)]],three.map(c=>c.loops),[[square(0,0,4)],[square(9,9,2)],[square(3,3,7)]]];
 sets.forEach((cavities,i)=>accept('groups-'+i,probe('groups',{cavities})));
 const circle=(x,y,r,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n)]);
 accept('groups-many',probe('groups',{cavities:Array.from({length:14},(_,i)=>[circle(i*2.9,(i%3)*2.9,1.6,37)])}));

 // Coplanar faces, free edges and the outline of CAD faces.
 const demo=demoFaces();
 for(const seed of [0,4,8,11,13,99,-1,1.5])add('planar-'+seed,probe('planar',{model:demo,seed}));
 for(const [i,indices] of [[],[0,1],[0,1,2,3,4,5,6,7],[8,9,9],[14,15,20],[99],[.5]].entries()){
  add('outline-'+i,probe('outline',{model:demo,indices}));
 }
 const parts={...demo,cadFaceRanges:[{id:'low',first:0,last:7},{id:'high',first:8,last:9},{id:'bottom',first:10,last:11},
  {id:'wall',first:12,last:13},{id:'twice',first:14,last:15},{id:'twice',first:16,last:17}]};
 for(const [i,ids] of [['low'],['high','low'],['wall'],['low','wall','bottom'],['twice'],[],[4]].entries()){
  add('cad-'+i,probe('cad',{model:parts,ids,top:1.25}));
 }

 // The boundary itself: shared and covered edges, slits, holes and flips.
 const plate=triangles=>({size:[30,30,8],triangles});
 const cross=plate([...sheet(0,0,8,6),...sheet(4,3,12,9,-3)]);
 const frame=plate([...sheet(0,0,20,4),...sheet(0,16,20,20),...sheet(0,4,4,16),...sheet(16,4,20,16),...sheet(4,4,16,16)]);
 const slit=gap=>plate([...sheet(0,0,10,20),...sheet(10+gap,0,20,20)]);
 const turned=plate(cross.triangles.map(t=>[...t.slice(6,9),...t.slice(3,6),...t.slice(0,3)]));
 const faces=(...areaFaces)=>({areaMode:'faces',areaFaces});
 const silhouette={areaMode:'silhouette'};
 const shapes=[[cross,silhouette],[turned,silhouette],[frame,faces(0,1,2,3,4,5,6,7)],[frame,silhouette],[slit(1e-4),silhouette],
  [slit(1e-12),silhouette],[slit(0),silhouette],[demo,silhouette],[demo,faces(8,9,8)],[sloped(),faces(2,3,8,9)],
  [parts,{areaMode:'faces',cadFaces:['low','wall']}],[parts,{areaMode:'faces',cadFaces:['wall']}],[demo,faces(12)],
  [demo,faces()],[demo,faces(99)],[demo,{areaMode:'faces'}],[demo,{areaMode:'bad'}],[demo,{}],
  [pocket,{areaMode:'cavity',areaCavities:[ring]}],[pocket,{areaMode:'cavity',areaCavity:ring}],
  [many,{areaMode:'cavity',areaCavities:three}],[many,{areaMode:'cavity',areaCavities:[pair[0],pair[0]]}]];
 shapes.forEach(([model,p],i)=>add('select-'+i,probe('select',{model,p,points})));

 // A saved chain is checked again. Any wrong value asks for a new selection.
 const broken=patch=>({...structuredClone(ring),...patch});
 const loops=(...rows)=>({loops:rows,bounds:box(rows[0]),seed:[6,6],planeZ:0});
 const wrong=[{},[],[{}],[broken({planeZ:1})],[broken({planeZ:null})],[broken({seed:null})],[broken({seed:[1]})],
  [broken({seed:[15,15]})],[broken({bounds:null})],[broken({bounds:{min:[4,4],max:[26,25]}})],[broken({loops:[]})],
  [loops([[4,4],[8,8]])],[loops([[4,4],[8,8],[40,4]])],[loops([[4,4],[8,8],[6,6]])],[loops([[4,4],[8,4],[8,4],[4,8]])],
  [loops([[4,4],[12,4],[8,4],[4,8]])],[loops([[4,4],[9,9],[9,4],[4,9]])],[loops(square(4,4,9),square(20,20,2))],
  [loops(square(4,4,9),square(7,7,4),square(8,8,1))],[loops(square(4,4,9),square(4,4,3))],[loops([[4,4],[8,8],[12,12]])],
  [ring,{}],[ring,broken({planeZ:5})],null,'bad'];
 wrong.forEach((areaCavities,i)=>refuse('chain-'+i,probe('select',{model:pocket,p:{areaMode:'cavity',areaCavities},points})));
 const star=Array.from({length:22},(_,i)=>{
  const r=i%2?4.5:9;
  return [3+r*Math.cos(i*Math.PI/11),-7+r*Math.sin(i*Math.PI/11)];
 });
 const around=points.map(([x,y])=>[x-10,y-20]);
 for(const outside of [false,true])accept('contour-'+outside,probe('contour',{loop:star,seed:[3,-7],outside,points:around}));
 refuse('contour-seed',probe('contour',{loop:star,seed:[11,2],outside:true,points:around}));
 refuse('contour-two',probe('contour',{loop:star.slice(0,2),seed:[3,-7],outside:false,points:around}));

 // Support cells, whole and only planned, with CAD guards and hole caps.
 const few=points.slice(0,6);
 const cad=(...cadFaces)=>({areaMode:'faces',cadFaces});
 const cavities=(...areaCavities)=>({areaMode:'cavity',areaCavities});
 const regions=[{loops:[square(4,4,18),circle(13,13,5,24)],bounds:box(square(4,4,18)),planeZ:0}];
 const trimmed={areaMode:'faces',areaFaces:[],cadParallelFaces:['a']};
 const builds=[[demo,{}],[demo,silhouette],[demo,faces(8,9)],[demo,faces(0,1,2,3,4,5,6,7)],[demo,faces(12,13)],[demo,faces(1e9)],
  [demo,{...faces(8,9),diameter:20}],[demo,{...silhouette,resolution:.019}],[demo,{...silhouette,resolution:.1}],
  [demo,{...silhouette,resolution:1.7}],[parts,cad('low')],[parts,cad('low','wall','high')],[parts,cad('wall')],[parts,cad('none')],
  [{...parts,cadTessellationToleranceMM:.3},cad('high')],[{...parts,cadTessellationToleranceMM:9},cad('high')],
  [pocket,cavities(ring)],[pocket,{...cavities(ring),resolution:.1}],[pocket,{...cavities(ring),diameter:9}],[pocket,cavities()],
  [many,cavities(...three)],[many,{...cavities(...three),resolution:.37}],[many,{...cavities(...pair),diameter:5}],
  [many,{...cavities(...three),operation:'contours2d',contourOrder:'cavity'}],
  [many,{...cavities(...three),operation:'contours2d',contourOrder:'cavity',resolution:.43}],
  [many,{...cavities(...pair),operation:'contours2d',contourOrder:'cavity',resolution:6}],
  [pocket,{...cavities(ring),operation:'contours2d',contourOrder:'cavity'}]];
 const build=(id,model,patch,raw,more={})=>{
  const p={...base,...patch};
  add(id,probe('build',{model,p,raw,cutter:p.diameter/2,points:few,...more}));
 };
 builds.forEach(([model,patch],i)=>{
  for(const raw of [false,true])build('build-'+i+'-'+raw,model,patch,raw);
 });
 const slab={size:[30,30,8],triangles:sheet(0,0,30,30)};
 build('build-trim',slab,trimmed,false,{regions});
 build('build-trim-none',slab,trimmed,false);
 build('build-trim-empty',slab,{...trimmed,cadParallelFaces:[]},false,{regions:[]});
 build('build-trim-open',slab,trimmed,false,{regions:[{...regions[0],bounds:box(square(0,0,1))}]});
 for(const raw of [false,true]){
  build('build-caps-'+raw,frame,faces(0,1,2,3,4,5,6,7),raw,{caps:sheet(6,6,14,14)});
 }
 assert.ok(cadRegionTriangles(regions).length>20);

 // Straight rows cut on the exact boundary, by both kinds of transition.
 const rows=[];
 for(let y=-1;y<31;y+=1.37)rows.push([[-2,y,-1],[32,y+.4,-1],[32,y+.9,-1],[-2,y+1,-2.5]]);
 rows.push([[5,5,0],[5,5,-3],[9,5,-3],[11,5,-3]],[[28,1,0],[28,1,-2],[20,1,-2]]);
 for(const [i,[model,p]] of [[frame,faces(0,1,2,3,4,5,6,7)],[cross,silhouette],[pocket,cavities(ring)],[many,cavities(...three)],
  [slit(1e-4),silhouette],[sloped(),faces(2,3)]].entries()){
  for(const radius of [.004,1.004,2.37,40])add('clip-'+i+'-'+radius,probe('clip',{model,p,rows,radius}));
 }

 // The operations themselves.
 const request=JSON.parse(readFileSync('artifacts/131/default-face/reference/classic-draft.json','utf8')).worker.request;
 const facing={...request.p,diameter:2,flute:12,reach:30,shankDiameter:2,step:1.1,resolution:.5,safe:7};
 const areas=[['demo',demo,silhouette],['demo-top',demo,faces(8,9)],['frame',frame,faces(0,1,2,3,4,5,6,7)],['cross',cross,silhouette],
  ['pocket',pocket,cavities(ring)],['legacy',pocket,{areaMode:'cavity',areaCavity:ring}],['many',many,cavities(...three)],
  ['sloped',sloped(),faces(2,3,8,9)],['channel',solids.channel,cavities(...picked(solids.channel,[25,15]))]];
 const choices=[{},{direction:'y',originAxis:'y-',facePattern:'oneway'},{faceMultiPass:true,faceExtraPasses:2,depth:.5,top:.4,
  originZ:'custom',originZValue:.1234,faceMarginX:3,faceMarginY:2},{diameter:5,step:3,resolution:.8,marginX:2,marginY:1}];
 for(const [name,model,area] of areas)for(const [i,choice] of choices.entries()){
  for(const meshMode of ['adaptive','fixed']){
   add(['face',name,i,meshMode].join('_'),calculation(model,{...facing,...area,...choice,meshMode}));
  }
 }
 const mills=[{tool:'bull',cornerRadius:.5,diameter:3},{tool:'tapered-flat',taperAngle:3,diameter:2},
  {tool:'face-mill',diameter:8,flute:3,leadAngle:45,bodyLength:10,bodyDiameter:9,shankDiameter:6}];
 for(const [i,mill] of mills.entries())for(const meshMode of ['adaptive','fixed']){
  for(const [name,model,area] of areas.slice(3,5)){
   add(['mill',name,i,meshMode].join('_'),calculation(model,{...facing,...mill,...area,meshMode}));
  }
 }
 const badFaces=[{areaMode:'bad'},{areaMode:'cavity'},{areaMode:'cavity',areaCavities:[]},{areaMode:'cavity',areaCavities:{}},
  {areaMode:'cavity',areaCavities:[{loops:[]}]},{...faces(99)},{...faces(99),meshMode:'fixed'},{areaMode:'faces',areaFaces:null},
  {...silhouette,diameter:60,step:9},{...silhouette,diameter:60,step:9,meshMode:'fixed'},{...silhouette,resolution:.01,meshMode:'fixed'},
  {areaMode:'bad',pathControl:'bad'},{areaMode:'bad',meshMode:'bad'},{...silhouette,step:.000001}];
 badFaces.forEach((patch,i)=>refuse('face-invalid-'+i,calculation(demo,{...facing,...patch})));
 // The reference and the reserve of an older facing are not read.
 accept('face-reference',calculation(demo,{...facing,faceZRef:'model-top',faceZ:-4,allowance:.7}));

 const grids=[{},{tool:'ball',parallelAngle:37,allowance:.1},
  {tool:'tapered-ball',taperAngle:4,diameter:1,step:.7,parallelAngle:90,direction:'y'},
  {operation:'rough',direction:'y',originAxis:'y+'},{operation:'rough',tool:'ball',depth:1.7,top:.5},
  {step:.5,parallelAngle:12,tool:'ball',limitTopRef:'model-top',limitTopOffset:-1.3,limitBottomRef:'model-bottom',limitBottomOffset:1}];
 for(const [name,model,area] of areas)for(const [i,choice] of grids.entries()){
  add(['grid',name,i].join('_'),calculation(model,{...base,...area,...choice}));
 }
 const more=[[parts,cad('low')],[parts,cad('high','wall')],[{...parts,cadTessellationToleranceMM:.05},{...cad('low'),parallelAngle:33}],
  [parts,cad('wall')],[parts,cad('none')],[parts,cad()],[demo,trimmed],[demo,{...trimmed,cadParallelFaces:[]}],
  [demo,{...faces(0,1),cadParallelFaces:null}],[demo,{...silhouette,cadParallelFaces:['a']}],[demo,{...silhouette,diameter:60}],
  [demo,{...faces(8,9),limitTopRef:'model-bottom',limitTopOffset:1,limitBottomRef:'model-bottom'}],[demo,cavities()],
  [demo,{areaMode:'cavity',areaCavities:'x'}],[demo,{...silhouette,resolution:.05}],[demo,{areaMode:'bad'}],
  [parts,{...cad('low'),operation:'rough'}],[demo,{...silhouette,marginX:3,marginY:2,step:1.5}]];
 more.forEach(([model,patch],i)=>add('grid-more-'+i,calculation(model,{...base,...patch})));
 return list;
}
