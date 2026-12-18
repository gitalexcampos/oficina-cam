import assert from 'node:assert/strict';
import {vectorizeRaster} from '../../../src/images/raster-vector.js';
import {prepareDXFDrawing,dxfPaths,dxfDimensions} from '../../../src/importers/dxf.js';
import {vcarveRegions} from '../../../src/cam/2d/vector-vcarve.js';
import {svgPathData,svgTransform} from '../../../src/importers/svg-curves.js';
import {translateText} from '../../../src/i18n/i18n.js';

const options={threshold:128,invert:false,minArea:0};
function pixels(rows){
 const chars=rows.join('').split('');
 return {width:rows[0].length,height:rows.length,tones:chars.map(c=>c==='W'?255:0),alpha:chars.map(c=>c==='.'?0:255)};
}
const raster=pixels(['.........','..BBB....','..B.B....','..BBB....','.......B.','........B']);
const draw=(image,params=options)=>vectorizeRaster(image,image.width,image.height,params);
const model=parsed=>prepareDXFDrawing(parsed,{unit:'mm',thickness:3,name:'logo'});
const all=draw(raster),filtered=draw(raster,{...options,minArea:1.1});
assert.equal(all.vectorPaths.length,4);
assert.equal(filtered.removed,2);
assert.equal(filtered.vectorPaths.length,2);
assert.equal(vcarveRegions(model(filtered),[0])[0].holes.length,1);
assert.throws(()=>draw(raster,{...options,invert:true}),/Nenhum contorno/);
const reversed=pixels(['.....','.WWW.','.W.W.','.WWW.','.....']);
assert.equal(draw(reversed,{...options,invert:true}).vectorPaths.length,2);
assert.equal(draw(pixels(['BB','BB']),{...options,threshold:1}).segments.some(s=>s.c),false);
assert.throws(()=>draw(pixels(['...'])),/Nenhum contorno/);
const pitch=vectorizeRaster(raster,18,12,options);
assert.deepEqual(dxfDimensions(pitch,'mm'),dxfDimensions(all,'mm').map(n=>n*2));
const basis=svgTransform('translate(2,3) scale(2)');
const paths=svgPathData('M 0 0 Q 3 4 6 0 T 12 0 M 12 0 a 4 2 0 0 1 8 0',basis);
assert.equal(paths.length,2);assert.ok(paths.every(p=>!p.closed&&p.approximated));
assert.deepEqual(paths[0].edges[0].a,[2,3]);assert.deepEqual(paths[0].edges.at(-1).b,[26,3]);
assert.ok(paths[0].edges.some(e=>e.a[1]<2.99));
const circle=svgPathData('M 1 0 A 1 1 0 011 2',basis)[0];
assert.equal(circle.edges.length,1);assert.equal(circle.edges[0].r,2);
assert.equal(dxfPaths(model(all)).length,4);
for(const text of ['Vetorizar desenho','Importar desenho SVG','Confira o limiar, o tamanho e a área mínima.','Traços abertos ou sem preenchimento ficam disponíveis para Trace.']){
 for(const lang of ['en','es'])assert.notEqual(translateText(text,lang),text);
}
console.log('PASS: raster topology, holes, four-connected foreground, physical speck filtering, transparent background, inversion, scaling, SVG curves and interface languages.');
