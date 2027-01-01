// @ts-check
// Exercise the original control semantics in src/assembly/assembly-ui.js.
// Only the initial layout is supplied to the UI. All actions come from events.
import assert from 'node:assert/strict';
import {instanceGeometry,patternInstances,removeInstance,rotateInstance,validateAssembly} from '../../../src/assembly/assembly.js';
import {setLanguage,getLanguage} from '../../../src/i18n/i18n.js';
import {assemblyText} from '../../../src/assembly/assembly-i18n.js';
import {row,requestFrom,updated,apply,localFile,placeholder,stockRequest,stockAction} from './assembly-actions.mjs';

function project(state,action){
 const {layout}=state;
 const {kind,axis,value}=action;
 const id=layout.selectedId;
 const part=layout.instances.find(p=>p.id===id);
 if(kind==='duplicate'||kind==='size')return apply(state,action);
 if(kind==='select')return updated(state,{...layout,selectedId:action.id});
 if(kind==='remove')return updated(state,removeInstance(layout,id));
 if(kind==='pattern')return updated(state,patternInstances(layout,id,action));
 if(kind==='reset')return updated(state,rotateInstance(layout,id,[0,0,0]));
 if(kind==='turn'||kind==='rot'){
  const rotation=part.rotation.map((v,i)=>i===axis?(kind==='turn'?v+value:value):v);
  return updated(state,rotateInstance(layout,id,rotation));
 }
 const position=part.position.slice();
 const {size}=instanceGeometry(layout,part);
 if(kind==='min')position[axis]=value;
 if(kind==='max')position[axis]=layout.size[axis]-size[axis]-value;
 if(kind==='center')position[axis]=(layout.size[axis]-size[axis])/2;
 if(kind==='top')position[2]=layout.size[2]-size[2];
 if(kind==='base')position[2]=0;
 const patch=kind==='rename'?{name:value.trim()}:{position};
 const instances=layout.instances.map(item=>item===part?{...part,...patch}:item);
 return updated(state,validateAssembly({...layout,instances}));
}

function script(id,locale='pt',initial='stationary'){
 setLanguage(locale,{persist:false});
 const request=requestFrom(row(initial).expected);
 let state=updated(request,request.layout);
 const steps=[];
 const click=button=>steps.push({click:'asm-'+button});
 const type=(key,value)=>steps.push({key:'asm-'+key,type:String(value)});
 const field=(id,text)=>steps.push({field:'asm-'+id,text:String(text)});
 function check(){
  steps.push({expected:state});
 }
 function issue(action,expectedError=''){
  try{
   state=project(state,action);
  }catch(e){
   if(!expectedError||!(e instanceof Error))throw e;
   assert.equal(e.message,expectedError);
   steps.push({error:e.message});
   field('feedback',assemblyText(e.message));
   check();
   return;
  }
  assert(!expectedError,id);
  check();
 }
 function button(kind,axis=0,value=0,expectedError=''){
  const name=kind==='turn'?'turn-'+axis+'-'+value:kind==='center'?'center-'+axis:kind;
  click(name);
  issue({kind,axis,value},expectedError);
 }
 function select(id){
  click('select-'+id);
  issue({kind:'select',id});
  field('selected',id);
 }
 function edit(kind,axis,value,expectedError=''){
  type(kind==='rename'?'name':kind+'-'+axis,value);
  issue({kind,axis,value},expectedError);
 }
 function array(columns,rows,gapX,gapY,center=true,error=''){
  click('pattern');
  type('columns',columns);
  type('rows',rows);
  type('gap-x',gapX);
  type('gap-y',gapY);
  if(!center)click('center-pattern');
  field('center-pattern',center);
  field('pattern-count',assemblyText('count')+' · '+(columns*rows));
  click('apply');
  issue({kind:'pattern',columns,rows,gapX,gapY,center},error);
 }
 function inspect(){
  const a=state.layout;
  const p=a.instances.find(part=>part.id===a.selectedId);
  const {size}=instanceGeometry(a,p);
  const number=x=>Number(x.toFixed(6));
  field('name',p.name);
  field('total','× '+a.instances.length);
  for(let i=0;i<3;i++){
   field('size-'+i,number(a.size[i]));
   field('min-'+i,number(p.position[i]));
   field('max-'+i,number(a.size[i]-p.position[i]-size[i]));
   field('rot-'+i,number(p.rotation[i]));
  }
 }
 return {scenario:{id:'assembly-panel-'+id,locale,request,steps},click,type,field,check,select,button,edit,array,inspect};
}

export async function scenarios(){
 const previous=getLanguage();
 const rows=[];
 function start(id,locale='pt',initial='stationary'){
  const actions=script(id,locale,initial);
  rows.push(actions.scenario);
  return actions;
 }
 try{
  const pick=start('tree');
  pick.scenario.request.action={kind:'remove',id:'i1'};
  pick.check();
  pick.inspect();
  pick.select('i4');
  pick.edit('rename',0,'  Revisão B  ');
  pick.inspect();
  pick.select('i1');
  pick.select('i4');
  pick.field('name','Revisão B');
  pick.edit('rename',0,'   ','assembly.invalid');
  pick.field('name','Revisão B');

  const stock=start('stock');
  for(const [i,v] of [160.125,140.0000004,59.7].entries())stock.edit('size',i,v);
  stock.inspect();
  stock.edit('size',0,0,'assembly.size');
  stock.edit('size',1,100001,'assembly.size');
  stock.inspect();
  stock.edit('size',1,125.5);
  stock.field('feedback','');

  const position=start('face-distances');
  position.select('i3');
  for(const i of [0,1,2]){
   position.edit('min',i,11.22345675+i);
   position.edit('max',i,2.75+i);
   position.button('center',i);
  }
  position.inspect();
  position.button('base');
  position.field('min-2','0');
  position.button('top');
  position.field('max-2','0');
  position.edit('min',2,100001,'assembly.position');
  position.inspect();

  const turn=start('rotations');
  turn.select('i3');
  for(const i of [0,1,2]){
   turn.edit('rot',i,[17.125,60,-12.5][i]);
   turn.button('turn',i,90);
   turn.button('turn',i,-90);
  }
  turn.inspect();
  turn.edit('rot',2,360001,'assembly.rotation');
  turn.button('reset');
  turn.inspect();

  const copies=start('copies');
  copies.button('duplicate');
  copies.field('selected','i2');
  copies.inspect();
  copies.button('duplicate');
  copies.field('selected','i5');
  copies.button('remove');
  copies.field('selected','i1');
  copies.select('i3');
  copies.button('remove');
  copies.select('i2');
  copies.button('remove');
  copies.field('remove-title',assemblyText('cannotDelete'));
  const one=start('single','pt','create');
  one.field('remove-title',assemblyText('assembly.last'));
  one.button('duplicate');
  one.inspect();
  one.button('remove');
  one.field('remove-title',assemblyText('assembly.last'));

  const grid=start('pattern');
  grid.click('pattern');
  for(const [id,n] of [['columns',2],['rows',2],['gap-x',5],['gap-y',5]])grid.field(id,n);
  grid.field('center-pattern',true);
  grid.click('cancel');
  grid.check();
  grid.array(3,2,1.75,.1,false);
  grid.inspect();
  grid.select('i2');
  grid.button('remove');
  const centered=start('centered','pt','rotate-2');
  centered.array(2,3,0,2);
  centered.inspect();

  const bad=start('pattern-errors');
  bad.array(2,2,0,-1,true,'assembly.pattern');
  bad.click('cancel');
  bad.array(255,1,0,0,true,'assembly.limit');
  bad.click('cancel');
  bad.array(2.5,2,0,0,true,'assembly.pattern');
  bad.click('cancel');
  bad.array(2,1,1,0);
  bad.field('feedback','');

  for(const [label,request] of [['files',requestFrom(row('stationary').expected)],['replace-sample',placeholder()]]){
   const first=localFile();
   const initial=updated(request,request.layout);
   const added=apply(request,{...first,kind:'add'});
   const imports=[first];
   const steps=[{expected:initial},{click:'asm-local'}];
   if(label==='files'){
    const second=localFile('Outro arquivo.stl');
    const bad={...localFile('Aberto.dxf'),source:{format:'dxf'}};
    imports.push(bad,second);
    let error;
    try{apply(added,{...bad,kind:'add'});}
    catch(e){
     if(!(e instanceof Error))throw e;
     error=e.message;
    }
    assert.equal(error,'assembly.unsupported');
    steps.push({error},{field:'asm-feedback',text:bad.name+' · '+assemblyText(error)});
    steps.push({expected:apply(added,{...second,kind:'add'})});
   }else{
    steps.push({expected:added},{field:'asm-name',text:first.name});
   }
   rows.push({id:'assembly-panel-'+label,locale:'pt',request:{...request,imports},steps});
  }
  for(const [label,request,error] of [
   ['many',requestFrom(row('stationary').expected),'oneOnly'],['saved',requestFrom(row('create').expected),'returnParts']
  ]){
   const expected=updated(request,request.layout);
   assert.throws(()=>stockAction(request,{kind:'margins'}),e=>e.message===error);
   const steps=[{click:'asm-margins'},{error},{field:'asm-feedback',text:assemblyText(error)},
    {field:'assembly-mode',text:'fixed'},{expected}];
   rows.push({id:'assembly-panel-mode-'+label,locale:'pt',request,steps});
  }
  for(const [i,rotation] of [[0,0,0],[0,90,0],[12,32.7,-48]].entries()){
   const request=stockRequest(rotation);
   let state=stockAction(request,{kind:'margins'});
   const steps=[{click:'asm-margins'},{field:'assembly-mode',text:'margins'},{expected:state}];
   const keys=['marginX','marginY','top','bottomMargin'];
   for(const [axis,value] of [1.12345678,2.75,3,4.25].entries()){
    const key='asm-'+keys[axis];
    steps.push({field:key,text:String(state.draft.parameters[keys[axis]])},{key,type:String(value)});
    state=stockAction(state,{kind:'margin',axis,value});
    steps.push({expected:state});
   }
   state=stockAction(state,{kind:'fixed'});
   steps.push({click:'asm-fixed'},{field:'assembly-mode',text:'fixed'},{expected:state});
   state=stockAction(state,{kind:'margins'});
   steps.push({click:'asm-margins'},{expected:state});
   rows.push({id:'assembly-panel-restore-'+i,locale:'pt',request,steps});
  }
  const keys=[
   'local add failed mode margins fixed returnParts wait',
   'fixedTitle size position name source copies',
   'sample select duplicate pattern remove columns',
   'rows gapX gapY centerPattern count apply',
   'cancel distances left right front back',
   'bottom top centerX centerY centerZ alignBase',
   'alignTop rotation reset oneOnly return stage',
   'invalid cannotDelete assembly.invalidLayout assembly.size assembly.position assembly.unsupported',
   'assembly.model assembly.rotation assembly.limit assembly.pattern assembly.last assembly.targets',
   'assembly.selectParts assembly.wrongArea assembly.unsupportedArea assembly.externalArea assembly.cadUnavailable',
  ].join(' ').split(' ');
  for(const locale of ['pt','en','es','de','it','fr','ru','tr','pl','zh-TW']){
   const view=start('locale-'+locale,locale);
   for(const field of keys)view.scenario.steps.push({field,text:assemblyText(field)});
   view.field('return',assemblyText('oneOnly'));
   view.field('source',assemblyText('source')+' · Peça  /  '+assemblyText('copies')+' · 2');
   view.edit('min',0,100001,'assembly.position');
   view.button('center',0);
   view.field('feedback','');
  }
  return rows;
 }finally{
  setLanguage(previous,{persist:false});
 }
}
