import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';

// A large mesh can describe a simple surface. Work must depend on nearby
// facets, not on scanning the complete STL again at every finishing pass.
// This synthetic model contains no customer geometry or external fixture.
const nx=160,ny=240,w=80,d=120,gx=.04,gy=.06,zsize=gx*w+gy*d,triangles=[];
const vertex=(i,j)=>{const x=i*w/nx,y=j*d/ny;return [x,y,gx*x+gy*y-zsize];};
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
 const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),e=vertex(i,j+1);
 triangles.push([...a,...b,...c],[...a,...c,...e]);
}
const model={size:[w,d,zsize],triangles},base={operation:'parallel',diameter:4,flute:30,taperAngle:4.18,step:1.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.1,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1},report=[];
for(const tool of ['flat','ball','tapered-ball']){
 const started=performance.now(),p={...base,tool},progress=[],r=generate(model,p,value=>progress.push(value.message)),stats=r.mesh.geometry;
 const norm=Math.hypot(gx,gy),radius=p.diameter/2,support=tool==='flat'?radius*norm:radius*(Math.sqrt(1+norm*norm)-1);
 let checks=0;
 // The spherical stationary point lies below the cone join for this slope,
 // so ball and tapered-ball have the same independent analytic expectation.
 for(const row of r.paths)for(let i=1;i<row.length;i++)for(const t of [0,.2,.5,.8,1]){
  const a=row[i-1],b=row[i],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;
  if(x<6||x>w-6||y<6||y>d-6)continue;
  const expected=gx*x+gy*y-zsize+support+p.allowance;
  assert.ok(z>=expected-1e-7,tool+' continuously protects the analytic plane');
  assert.ok(z-expected<=p.meshTolerance+.006,tool+' preserves the requested tolerance');checks++;
 }
 assert.ok(checks>30);
 assert.equal(stats.sourceTriangles,76800,'all source facets must remain available');
 const rowCount=Math.ceil(d/p.step)+1;
 assert.ok(stats.rowFacetChecks>0&&stats.rowFacetChecks<triangles.length*rowCount*.1,'row queries inspect local strips, not the whole dense STL');
 assert.ok(stats.facetChecks<1500000,'spatial pruning keeps the job far from the geometry-work limit');
 assert.ok(progress.some(message=>message.includes('contatos da fresa'))&&progress.some(message=>message.includes('busca espacial')),'large source preparation reports its phases');
 report.push({tool,ms:Math.round(performance.now()-started),points:r.paths.reduce((n,row)=>n+row.length,0),rowFacetChecks:stats.rowFacetChecks,facetChecks:stats.facetChecks});
}
console.log('PASS: dense 76,800-facet finishing, local search work, unchanged analytic flat/ball/taper clearance and tolerance, and preparation progress. '+JSON.stringify(report));
