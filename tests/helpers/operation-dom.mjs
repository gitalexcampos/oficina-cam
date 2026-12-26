// Each harness owns its document and decides which controls exist by ID.
export function element(){
 return {
  get value(){return this._value??'';},
  set value(value){this._value=String(value);},
  disabled:false,hidden:false,textContent:'',checked:false,
  children:[],attributes:{},dataset:{},style:{},listeners:{},
  addEventListener(type,handler){this.listeners[type]=handler;},
  dispatch(type){this.listeners[type]?.({target:this});},
  classList:{toggle(){},add(){},remove(){}},
  setAttribute(name,value){this.attributes[name]=String(value);},
  getAttribute(name){return this.attributes[name];},
  removeAttribute(name){delete this.attributes[name];},
  replaceChildren(...children){this.children=children;},
  append(...children){this.children.push(...children);},
  prepend(...children){this.children.unshift(...children);},
  click(){if(!this.disabled)this.onclick?.();},
  focus(){},scrollIntoView(){},
  parentElement:{classList:{toggle(){}}}
 };
}

export function createDocument(){
 return {
  createElement:element,
  querySelectorAll:()=>[],
  querySelector(){return {click(){},classList:{toggle(){}}};}
 };
}
