import assert from 'node:assert/strict';
import {test} from 'node:test';
import {initConfigurationMachining} from '../../../src/ui/configuration-machining.js';

const states=[
 {id:'a',name:'<Base>',count:1,ready:true},
 {id:'r',name:'Rotary',count:2,ready:true,rotary:true},
 {id:'b',name:'Pass 2',count:1,ready:true,workOffset:'G56',stockFrom:'a'},
 {id:'c',name:'Finish',count:0,ready:false,workOffset:'G59'}
];
const initial={items:states,activeId:'b',projectId:'first'};

function fixture(overrides={}){
 const nodes=[],calls=[];
 function create(tag,className=''){
  const el={tag,className,children:[],dataset:{},attributes:{},
   get firstElementChild(){return this.children[0]??null;},
   get nextElementSibling(){const siblings=this.parent.children;return siblings[siblings.indexOf(this)+1]??null;},
   insertBefore(item,cursor){
    if(item===cursor)return;
    item.remove();item.parent=this;
    this.children.splice(cursor?this.children.indexOf(cursor):this.children.length,0,item);
   },
   append(...items){for(const node of items)this.insertBefore(node,null);},
   prepend(node){this.insertBefore(node,this.firstElementChild);},
   replaceChildren(...items){this.children=[];this.append(...items);},
   remove(){if(this.parent){const items=this.parent.children;items.splice(items.indexOf(this),1);this.parent=null;}},
   setAttribute(k,v){this.attributes[k]=v;},
   querySelector(selector){return this.children.find(node=>selector==='.'+node.className||selector===node.tag)??null;}
  };
  nodes.push(el);return el;
 }
 const tree=states.map(item=>{
  const row=create('div','configuration-row'),button=create('button','configuration-select');
  row.dataset.configurationId=item.id;row.append(button);button.append(create('span','configuration-count'));
  return row;
 });
 const hosts={'.origin-section':create('section'),'.export-panel':create('div')};
 const doc={createElement:create,querySelector:sel=>hosts[sel],
  querySelectorAll:sel=>{assert.equal(sel,'#configuration-list .configuration-row');return tree;}};
 let lang='en';
 const {render}=initConfigurationMachining({doc,getLanguage:()=>lang,
  onChange:data=>calls.push(data),onOutput:(...args)=>calls.push(args),...overrides});
 const id=key=>nodes.find(n=>n.id==='configuration-'+key);
 const row=key=>id('output-list').children.find(n=>n.firstElementChild.value===key);
 function check(key,enabled=true){
  const box=row(key).firstElementChild;
  assert.equal(box.disabled,false);box.checked=enabled;box.onchange();
 }
 render(initial);
 return {render,id,row,tree,calls,check,language:x=>{lang=x;render();}};
}

test('Work offset and starting stock follow the active setup and list only previous XYZ setups',()=>{
 const {render,id,tree,calls}=fixture(),offset=id('work-offset'),stock=id('stock-from');
 assert.deepEqual(offset.children.map(n=>n.value),['G54','G55','G56','G57','G58','G59']);
 assert.equal(offset.value,'G56');
 assert.deepEqual(stock.children.map(n=>n.value),['','a']);
 assert.equal(stock.value,'a');
 assert.equal(id('stock-hint').hidden,false);
 assert.match(id('stock-hint').textContent,/without flipping/);
 assert.equal(stock.attributes['aria-describedby'],id('stock-hint').id);
 offset.value='G57';offset.onchange();
 stock.value='';stock.onchange();
 assert.deepEqual(calls,[{workOffset:'G57',stockFrom:'a'},{workOffset:'G57',stockFrom:null}]);
 render({...initial,activeId:'a'});
 assert.equal(offset.value,'G54');
 assert.equal(stock.disabled,true);
 assert.equal(id('stock-hint').hidden,true);
 assert.equal(tree[0].firstElementChild.children.length,2);
 assert.equal(id('wcs-a').textContent,'G54');
 assert.equal(id('wcs-r').hidden,true);
 render({...initial,activeId:'r'});
 assert.equal(id('machining').hidden,true);
 assert.equal(id('combined').hidden,true);
 render({...initial,items:states.slice(0,2),activeId:'a'});
 assert.equal(id('combined').hidden,true);
 assert.equal(id('machining').hidden,false);
});

test('Rejected changes restore field values and explain why, including missing sources',()=>{
 const f=fixture({onChange:()=>{throw new Error('Stock sizes differ');}});
 const stock=f.id('stock-from'),error=f.id('machining-error');
 stock.value='';stock.onchange();
 assert.equal(stock.value,'a');assert.equal(error.hidden,false);
 assert.equal(error.textContent,'Stock sizes differ');
 assert.equal(error.attributes.role,'alert');
 f.render({...initial,items:states.slice(2)});
 assert.equal(stock.value,'a');assert.equal(stock.children[1].textContent,'Source unavailable');
 f.render({...initial,activeId:'c',busy:true});
 assert.equal(stock.disabled,true);assert.equal(f.id('work-offset').disabled,true);
 assert.equal(error.hidden,true);
});

test('Combined export is optional, preserves checked rows across refreshes and follows tree order',async()=>{
 const {render,id,row,check,calls}=fixture(),preview=id('preview-all'),save=id('export-all');
 assert.equal(id('combined').open,false);
 assert.equal(row('r').hidden,true);
 assert.equal(row('c').firstElementChild.disabled,true);
 assert.match(id('output-warning').textContent,/M0/);
 assert.equal(save.disabled,true);
 check('b');assert.equal(save.disabled,true);check('a');
 render({...initial,singleSetup:true});
 assert.equal(id('combined').hidden,true);
 assert.equal(preview.disabled,true);assert.equal(save.disabled,true);
 render(initial);
 assert.equal(id('combined').hidden,false);
 assert.ok(row('a').firstElementChild.checked&&row('b').firstElementChild.checked);
 const first=row('a');render();
 assert.equal(row('a'),first);assert.equal(row('a').children[1].textContent,'<Base>');
 assert.equal(preview.disabled,false);
 await preview.onclick();
 render({...initial,items:[...states].reverse()});
 await save.onclick();
 assert.deepEqual(calls,[[['a','b'],true],[['b','a'],false]]);
 render({...initial,items:states.map(item=>item.id==='a'?{...item,ready:false}:item)});
 assert.equal(row('a').firstElementChild.checked,true);
 assert.equal(save.disabled,true);
 await save.onclick();assert.equal(calls.length,2);
 check('a',false);
 render({...initial,projectId:'other'});
 assert.ok(!row('b').firstElementChild.checked);
 assert.equal(preview.disabled,true);
});

test('Output cannot run twice, and a post error is displayed without clearing choices',async()=>{
 let reject,calls=0;
 const f=fixture({onOutput:()=>{calls++;return new Promise((_,fail)=>{reject=fail;});}});
 f.check('a');f.check('b');
 const first=f.id('preview-all').onclick();
 assert.equal(f.id('export-all').disabled,true);assert.equal(f.id('work-offset').disabled,true);
 await f.id('export-all').onclick();
 reject(new Error('Unavailable program'));await first;
 assert.equal(calls,1);
 assert.equal(f.id('output-error').hidden,false);
 assert.equal(f.id('output-error').textContent,'Unavailable program');
 assert.equal(f.id('export-all').disabled,false);
});

test('The eight UI languages update labels and warnings in place, preserving user data',()=>{
 const f=fixture(),titles=new Set();
 f.check('a');f.check('b');
 for(const lang of ['pt','en','es','de','fr','it','ru','tr']){
  f.language(lang);titles.add(f.id('output-list').attributes['aria-label']);
  assert.match(f.id('output-warning').textContent,/M0/);
  assert.equal(f.id('stock-from').children[1].textContent,'<Base> · G54');
  assert.equal(f.id('export-all').disabled,false);
 }
 assert.equal(titles.size,8);
 f.language('unknown');assert.equal(f.id('export-all').textContent,'Export together');
});
