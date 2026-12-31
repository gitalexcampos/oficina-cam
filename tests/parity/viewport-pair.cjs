'use strict';
const assert=require('node:assert/strict');
// Identical crop, scale and channel comparison for each interactive scene.
module.exports=function pair({ref,get,put,hash,PNG},prefix,name,shot){
   const source=ref(shot.file);
 const candidate=get(name+'.png');
 assert.equal(hash(source),shot.hash);
 const left=PNG.sync.read(source),right=PNG.sync.read(candidate);
 const {width,height}=left;
 assert.deepEqual([right.width,right.height],[width,height]);
 let different=0;
 for(let i=0;i<left.data.length;i+=4)if(left.data.readUInt32LE(i)!==right.data.readUInt32LE(i))different++;
 const pair=new PNG({width:width*2,height});
 PNG.bitblt(left,pair,0,0,width,height,0,0);
 PNG.bitblt(right,pair,0,0,width,height,width,0);
 const file='Oficina-CAM-131-'+prefix+'-'+name+'.png';
 put(file,PNG.sync.write(pair));
 return {name,file,different,width,height,source:shot.hash,candidate:hash(candidate)};
};
