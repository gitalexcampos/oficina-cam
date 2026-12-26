// Synthetic interchange, deliberately separate from Gerber and Excellon.
// Only the content of each explicitly chosen role reaches this guest.
function run({input}){
 const {layout,holes}=JSON.parse(input.text);
 function read(text,format){
  const data=JSON.parse(text);
  const keys=['part','unit','origin','axes','format',...(format==='paths/1'?['outline','traces','thickness']:['holes'])];
  if(JSON.stringify(data)!==text.trim()||Object.keys(data).length!==keys.length||keys.some(key=>!Object.hasOwn(data,key)))throw Error();
  if(data.format!==format||data.unit!=='mm'||data.origin!=='lower-left'||data.axes!=='+X+Y'||
     !/^[a-z0-9-]{1,32}$/.test(data.part)||typeof data.part!=='string')throw Error();
  return data;
 }
 const a=read(layout,'paths/1'),b=read(holes,'centers/1');
 if(a.part!==b.part||!Array.isArray(a.traces)||a.traces.length!==2||
    !Array.isArray(b.holes)||b.holes.length!==4||new Set(b.holes.map(h=>h[2])).size!==2)throw Error();
 const {unit,origin,axes,outline,traces,thickness}=a;
 if(wasm.hasFunction('caliper.rectangle')){
  if(wasm.hasFunction('caliper.distances'))throw Error();
  const perimeter=wasm.call('caliper.rectangle',{unit,values:outline[2]}).values[0];
  const measured=outline.slice(1).reduce((sum,[x,y],i)=>sum+Math.abs(x-outline[i][0])+Math.abs(y-outline[i][1]),0);
  if(Math.abs(perimeter-measured)>1e-8)throw Error();
 }
 return {kind:'message',text:JSON.stringify({unit,origin,axes,thickness,outline,traces,holes:b.holes})};
}
