// The same camera basis as the machining viewport (screen Y points down).
export function projectViewDirection([x,y,z],yaw,pitch,roll=0){
 const a=x*Math.cos(yaw)-y*Math.sin(yaw),b=x*Math.sin(yaw)+y*Math.cos(yaw);
 const v=-b*Math.sin(pitch)-z*Math.cos(pitch);
 return [a*Math.cos(roll)-v*Math.sin(roll),a*Math.sin(roll)+v*Math.cos(roll),-b*Math.cos(pitch)+z*Math.sin(pitch)];
}
export function createViewCube(element,onSelect){
 const ns='http://www.w3.org/2000/svg',svgNode=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs??{}))e.setAttribute(k,v);return e;};
 element.className='view-cube';element.setAttribute('role','group');element.setAttribute('aria-label','Cubo de orientação da vista');element.replaceChildren();
 const home=document.createElement('button');home.className='cube-home';home.type='button';home.title='Vista isométrica';home.setAttribute('aria-label','Cubo: vista isométrica');home.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m2 9 8-7 8 7M5 8v9h10V8M8 17v-6h4v6"/></svg>';home.onclick=()=>onSelect({yaw:-.65,pitch:.8});element.append(home);
 const svg=svgNode('svg',{viewBox:'0 0 176 176',class:'cube-svg'});element.append(svg);
 const faces=[
  {label:'Superior',n:[0,0,1],u:[1,0,0],v:[0,-1,0],yaw:0,pitch:Math.PI/2,color:'#bdc1c5'},
  {label:'Frontal',n:[0,-1,0],u:[1,0,0],v:[0,0,-1],yaw:0,pitch:0,color:'#9da3aa'},
  {label:'Direita',n:[1,0,0],u:[0,1,0],v:[0,0,-1],yaw:-Math.PI/2,pitch:0,color:'#adb2b8'},
  {label:'Traseira',n:[0,1,0],u:[-1,0,0],v:[0,0,-1],yaw:Math.PI,pitch:0,color:'#9da3aa'},
  {label:'Esquerda',n:[-1,0,0],u:[0,-1,0],v:[0,0,-1],yaw:Math.PI/2,pitch:0,color:'#adb2b8'}
 ];
 for(const face of faces){
  const g=svgNode('g',{class:'cube-face',role:'button',tabindex:'0','aria-label':'Cubo: vista '+face.label.toLowerCase()});
  const title=svgNode('title');title.textContent='Vista '+face.label.toLowerCase();
  const shape=svgNode('polygon',{fill:face.color}),grid=svgNode('path',{class:'cube-grid',fill:'none'}),text=svgNode('text',{'text-anchor':'middle','dominant-baseline':'central',class:'cube-label'});text.textContent=face.label.toLocaleUpperCase('pt-BR');
  g.append(title,shape,grid,text);svg.append(g);Object.assign(face,{g,shape,grid,text});
  const choose=()=>onSelect({yaw:face.yaw,pitch:face.pitch});g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});
 }
 const axes=svgNode('g',{class:'cube-axes','aria-hidden':'true'});svg.append(axes);
 const axisNodes=['X','Y','Z'].map((name,i)=>{const color=['#f05252','#65c768','#6094ff'][i],line=svgNode('line',{stroke:color,'stroke-width':'2'}),text=svgNode('text',{fill:color,'text-anchor':'middle','dominant-baseline':'central'});text.textContent=name;axes.append(line,text);return {line,text};});
 let previous='';
 function update(yaw,pitch,roll=0){
  const key=yaw+':'+pitch+':'+roll;if(previous===key)return;previous=key;
  const raw=p=>projectViewDirection(p,yaw,pitch,roll),project=p=>{const [x,y]=raw(p);return [88+28*x,78+28*y];},points=ps=>ps.map(p=>p.map(n=>n.toFixed(3)).join(',')).join(' ');
  for(const f of faces){
   const depth=raw(f.n)[2],visible=depth>1e-6;f.g.style.display=visible?'':'none';f.g.setAttribute('aria-hidden',String(!visible));f.g.setAttribute('tabindex',visible?'0':'-1');f.g.setAttribute('aria-pressed',String(depth>1-1e-6));if(!visible)continue;
   const at=(a,b)=>f.n.map((n,i)=>n+a*f.u[i]+b*f.v[i]);f.shape.setAttribute('points',points([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>project(at(a,b)))));
   let d='';for(const t of [-1/3,1/3])for(const ends of [[at(t,-1),at(t,1)],[at(-1,t),at(1,t)]]){const [a,b]=ends.map(project);d+='M'+a.join(',')+'L'+b.join(',');}f.grid.setAttribute('d',d);
   const [ux,uy]=raw(f.u),[vx,vy]=raw(f.v),[cx,cy]=project(f.n);f.text.setAttribute('transform',`matrix(${ux} ${uy} ${vx} ${vy} ${cx} ${cy})`);
  }
  const origin=[-1,-1,-1],start=project(origin);
  axisNodes.forEach(({line,text},axis)=>{const end=origin.slice();end[axis]+=axis===2?2.65:2.5;const p=project(end),dx=p[0]-start[0],dy=p[1]-start[1],len=Math.hypot(dx,dy);line.setAttribute('x1',start[0]);line.setAttribute('y1',start[1]);line.setAttribute('x2',p[0]);line.setAttribute('y2',p[1]);text.setAttribute('x',Math.max(8,Math.min(168,p[0]+(len>1?dx/len:0)*10)));text.setAttribute('y',Math.max(8,Math.min(168,p[1]+(len>1?dy/len:-1)*10)));text.style.display=len>2?'':'none';});
 }
 return {update};
}
