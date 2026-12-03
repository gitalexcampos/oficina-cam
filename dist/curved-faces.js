// STL has no CAD face identifiers. A curved face is reconstructed as an
// edge-connected patch whose neighbouring facets meet below the given angle.
// Models are immutable in the app; rotations and STL updates create a new one.
const curvedFaceCache=new WeakMap();

function curvedFaceGraph(model){
 const triangles=model?.triangles;
 if(!Array.isArray(triangles)||!triangles.length)throw Error('Modelo STL vazio ou inválido.');
 const cached=curvedFaceCache.get(model);
 if(cached?.triangles===triangles&&cached.count===triangles.length)return cached;
 const count=triangles.length,normals=new Float64Array(count*3),projectedArea=new Float64Array(count),valid=new Uint8Array(count),across=new Int32Array(count*3).fill(-1),directions=new Int8Array(count*3),vertices=new Map(),edges=new Map();
 for(let i=0;i<count;i++){
  const t=triangles[i];
  if(!t||t.length!==9||!Array.prototype.every.call(t,Number.isFinite))throw Error('Geometria STL inválida.');
  const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,length=Math.hypot(nx,ny,nz);
  if(!Number.isFinite(length))throw Error('Geometria STL inválida.');
  if(length){valid[i]=1;normals[i*3]=nx/length;normals[i*3+1]=ny/length;normals[i*3+2]=nz/length;projectedArea[i]=Math.abs(nz);}
  const ids=[];
  for(let corner=0;corner<3;corner++){
   const offset=corner*3,key=t[offset]+','+t[offset+1]+','+t[offset+2];
   let id=vertices.get(key);if(id===undefined){id=vertices.size;vertices.set(key,id);}ids.push(id);
  }
  const faceEdges=new Set();
  for(let edge=0;edge<3;edge++){
   const a=ids[edge],b=ids[(edge+1)%3];if(a===b)continue;
   const corner=i*3+edge,key=a<b?a+','+b:b+','+a;
   // A collapsed facet can contain the same edge twice. Count it only once
   // when detecting non-manifold edges, and never use it to bridge patches.
   if(faceEdges.has(key))continue;faceEdges.add(key);directions[corner]=a<b?1:-1;
   const previous=edges.get(key);
   if(previous===undefined)edges.set(key,corner);
   else if(previous>=0){across[corner]=previous;across[previous]=corner;edges.set(key,-previous-2);}
   else if(previous<=-2){
    // A third facet makes the entire shared edge ambiguous. Remove both
    // sides of the earlier connection, independent of STL facet order.
    const first=-previous-2,second=across[first];
    if(second>=0)across[second]=-1;across[first]=-1;edges.set(key,-1);
   }
  }
 }
 const graph={triangles,count,normals,projectedArea,valid,across,directions};
 curvedFaceCache.set(model,graph);return graph;
}

export function curvedFace(model,seed,{angleDegrees=20}={}){
 if(!Number.isFinite(angleDegrees)||angleDegrees<1||angleDegrees>60)throw Error('O ângulo entre faces curvas deve estar entre 1 e 60 graus.');
 const triangles=model?.triangles;
 if(!Array.isArray(triangles)||!Number.isInteger(seed)||seed<0||seed>=triangles.length)throw Error('Selecione uma face válida.');
 const graph=curvedFaceGraph(model),{count,normals,projectedArea,valid,across,directions}=graph;
 if(!valid[seed])throw Error('Este triângulo é degenerado. Clique em outra parte da superfície.');
 const threshold=Math.cos(angleDegrees*Math.PI/180),visited=new Uint8Array(count),queue=[seed];visited[seed]=1;let projection=0;
 for(let at=0;at<queue.length;at++){
  const face=queue[at],normal=face*3;projection+=projectedArea[face];
  for(let edge=0;edge<3;edge++){
   const corner=normal+edge,opposite=across[corner];if(opposite<0)continue;
   const other=Math.floor(opposite/3);if(visited[other]||!valid[other])continue;
   const index=other*3,dot=normals[normal]*normals[index]+normals[normal+1]*normals[index+1]+normals[normal+2]*normals[index+2];
   // Consistent adjacent facets traverse their shared edge in opposite
   // directions. Correct a reversed winding using that topology instead of
   // abs(dot), which would incorrectly cross a fold approaching 180 degrees.
   const cosine=directions[corner]===directions[opposite]?-dot:dot;
   if(cosine+1e-12<threshold)continue;
   visited[other]=1;queue.push(other);
  }
 }
 if(projection<=1e-12)throw Error('A superfície selecionada não tem área na projeção XY. Reoriente a peça ou selecione outra superfície.');
 return queue.sort((a,b)=>a-b);
}
