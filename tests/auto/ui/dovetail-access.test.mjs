import test from 'node:test';
import assert from 'node:assert/strict';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {dovetailAccessPreview,dovetailPickIssue} from '../../../src/ui/dovetail-access.js';
import {translateText} from '../../../src/i18n/i18n.js';

const line=(x,y,X,Y)=>[0,'LINE',10,x,20,y,11,X,21,Y];
const text=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 ...line(0,30,80,30),...line(0,0,80,0),...line(20,60,50,60),...line(48,42,0,42),
 0,'CIRCLE',10,40,20,12,40,4,0,'ENDSEC',0,'EOF',''].join('\n');
const model=dxfStockModel(prepareDXFDrawing(readDXF(text),{unit:'mm',thickness:18,name:'Access.dxf'}));
const byY=y=>dxfPaths(model.dxf).find(l=>l.chains[0][0][1]===y).id;
const trace={operation:'trace',areaMode:'dxf-profile',tool:'dovetail',diameter:12,dxfProfileIds:[byY(30)]};
const contour={operation:'profile2d',areaMode:'model-lines',tool:'dovetail',diameter:12,allowance:0,
 profileLineSide:'left',profileOffsetEnabled:true,profileOffset:1,profileLines:[{a:[0,30,-2],b:[80,30,-2]}]};
const inspect=p=>dovetailAccessPreview(model,p);
const open=p=>inspect(p).rows.map(row=>row.ends.filter(end=>end.open).map(end=>end.point));
test('Dovetail access · through and blind slots use the original references, blocked ends cannot replace picks',()=>{
 assert.deepEqual(open(trace),[[[0,30,0],[80,30,0]]]);
 const p={...trace,dxfProfileIds:[byY(42)]},preview=inspect(p);
 assert.deepEqual(open(p),[[[0,42,0]]]);
 assert.equal(preview.rows[0].sameEnd,true);
 assert.match(dovetailPickIssue(preview,{x:48,y:42}),/cega/);
 assert.equal(dovetailPickIssue(preview,{x:0,y:42}),undefined);
 assert.deepEqual(open(contour),[[[0,30,-2],[80,30,-2]]]);
 assert.deepEqual(open({...contour,profileLines:[{a:[0,30,-2],b:[40,30,-2]}]}),[[[0,30,-2]]]);
 assert.deepEqual(open({...contour,profileLines:[{a:[0,30,-2],b:[40,50,-2]}]}),[[]],'offset end too close to wall');
});
test('Dovetail access · only actual masking margins are reported and the male needs both sides',()=>{
 for(const p of [trace,contour]){
  assert.equal(inspect({...p,marginY:5}).error,undefined);
  const blocked={...p,marginX:.1,marginY:4};
  assert.deepEqual(inspect(blocked).margins,[['X',.1]]);
  assert.deepEqual(open(blocked),[[]]);
  for(const lang of ['en','es','fr','de','it','ru'])assert.notEqual(translateText(inspect(blocked).error,lang),inspect(blocked).error);
 }
 const male={...trace,jointType:'male'};
 assert.equal(inspect(male).rows[0].sameEnd,true);
 assert.deepEqual(open({...male,dxfProfileIds:[byY(42)]}),[[]]);
 assert.deepEqual(open({...male,dxfProfileIds:[byY(42),byY(30)]}),[[],[]]);
 assert.deepEqual(open({...trace,dxfProfileIds:[byY(60)]}),[[]]);
});
test('Dovetail access · no invented openings for circles, duplicate references or unselected tools',()=>{
 const circle=dxfPaths(model.dxf).find(path=>path.kind==='closed');
 assert.match(inspect({...trace,dxfProfileIds:[circle.id]}).error,/reto/);
 const shared=inspect({...contour,profileLines:[...contour.profileLines,{a:[0,30,-2],b:[50,40,-2]}]});
 assert.match(dovetailPickIssue(shared,{x:0,y:30}),/compartilhada/);
 assert.equal(inspect({...trace,dxfProfileIds:[]}),null);
 assert.equal(inspect({...trace,tool:'flat'}),null);
 assert.equal(dovetailAccessPreview({...model,assemblyParts:[{}]},trace),null);
});
