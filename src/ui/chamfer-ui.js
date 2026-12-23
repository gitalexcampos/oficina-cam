import {chamferDimensions} from '../cam/2d/chamfer.js';

const field=id=>document.getElementById(id);
const numberFields=['chamferWidth','chamferDepth','chamferTipOffset','chamferPasses'];
const defaults={chamferMode:'sharp',chamferDimension:'width',chamferWidth:.5,chamferDepth:.5,chamferTipOffset:.2,chamferPasses:1};
export function initChamferUI(invalidate){
 const panel=field('chamfer-controls');
 panel.innerHTML=`<h3>Chanfro 2D</h3>
 <div class="field-grid">
 <label>Tipo de aresta<select id="chamferMode"><option value="sharp">Quina viva</option><option value="existing">Chanfro existente</option></select></label>
 <label>Definir por<select id="chamferDimension"><option value="width">Largura</option><option value="depth">Profundidade</option></select></label>
 <label>Largura do chanfro · mm<input id="chamferWidth" type="number" min="0.001" step="any" value="0.5"></label>
 <label>Profundidade do chanfro · mm<input id="chamferDepth" type="number" min="0.001" step="any" value="0.5"></label>
 <label>Deslocamento da ponta · mm<input id="chamferTipOffset" type="number" min="0" step="any" value="0.2"></label>
 <label>Passadas<input id="chamferPasses" type="number" min="1" max="100" step="1" value="1"></label>
 <label>Direção de corte<select id="chamferDirection"><option value="climb">Concordante</option><option value="conventional">Discordante</option></select></label>
 </div>
 <p class="hint" id="chamfer-mode-note"></p>
 <p id="chamfer-readout" class="hint" aria-live="polite"></p>
 <label class="face-pass-toggle"><input id="chamferPrepared" type="checkbox"> Confirmo a aresta preparada e a folga para a ponta.</label>`;
 const update=e=>{
  if(e.target.id!=='chamferPrepared')field('chamferPrepared').checked=false;
  invalidate();
 };
 panel.addEventListener('input',update);
 for(const id of ['tool','diameter','taperAngle','vAngle','tipDiameter','flute','shankDiameter','reach','allowance','silhouetteSide',
  'limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset','areaMode','top']){
  field(id)?.addEventListener('input',()=>{field('chamferPrepared').checked=false;},true);
 }
 field('chamfer-auto-fields').addEventListener('input',update);
 field('chamferLineSide').addEventListener('change',update);
}
export function fillChamfer(p={}){
 for(const [key,value] of Object.entries(defaults))field(key).value=p[key]===null?'':String(p[key]??value);
 field('chamferDirection').value=p.millDirection??'climb';
 field('chamferLineSide').value=p.profileLineSide==='right'?'right':'left';
 field('chamferAutoChain').checked=p.chamferAutoChain===true;
 field('chamferAutoSide').checked=p.chamferAutoSide===true;
 field('chamferPrepared').checked=p.blankConfirmed===true;
}
export function readChamfer(){
 const p={chamferMode:field('chamferMode').value,chamferDimension:field('chamferDimension').value,
  profileLineSide:field('chamferLineSide').value,millDirection:field('chamferDirection').value,blankConfirmed:field('chamferPrepared').checked};
 if(field('chamferAutoChain').checked)p.chamferAutoChain=true;
 if(field('chamferAutoSide').checked)p.chamferAutoSide=true;
 for(const key of numberFields)p[key]=field(key).valueAsNumber;
 return p;
}
export function updateChamferUI(op,read,limits,vector){
 const active=op==='chamfer';
 field('chamfer-controls').hidden=!active;
 field('chamfer-auto-fields').hidden=!active;
 const autoSide=field('chamferAutoSide');
 autoSide.disabled=vector;
 if(vector)autoSide.checked=false;
 field('chamfer-line-field').hidden=!active||autoSide.checked||!['model-lines','dxf-profile'].includes(field('areaMode').value);
 if(!active)return;
 const p=read(),width=p.chamferDimension==='width';
 field('chamferDepth').disabled=width;
 field('chamferWidth').disabled=!width;
 field('chamfer-mode-note').textContent=p.chamferMode==='existing'?
  'Selecione a borda superior do chanfro. Informe a medida existente e use o mesmo ângulo da peça.':
  'Selecione a quina viva. O deslocamento é a distância da ponta abaixo do chanfro.';
 const info=field('chamfer-readout'),computed=field(width?'chamferDepth':'chamferWidth');
 try{
  const d=chamferDimensions(p);
  computed.value=String(Number((width?d.depth:d.width).toFixed(6)));
  const label=document.createElement('span');label.textContent='Largura × profundidade após sobremetal';
  info.replaceChildren(label,' · '+d.cutWidth.toFixed(3)+' × '+d.cutDepth.toFixed(3)+' mm');
  info.classList.remove('profile-preview-warning');
  const z=limits();
  if(z&&z.top-d.cutDepth-d.tipOffset<z.bottom-1e-7)throw Error('A cota da aresta e o curso da ponta devem respeitar os limites de altura e o alcance da ferramenta.');
 }catch(error){
  info.textContent=error.message;
  info.classList.add('profile-preview-warning');
 }
}

// A STEP rim or a single model edge supplies an exact height in setup coordinates.
// Only initialize the first selection. Never move a different set of edges to it.
export function setChamferEdgeHeight(z,stockTop){
 if(!Number.isFinite(z)||!Number.isFinite(stockTop))return;
 field('limitTopRef').value='stock-top';
 field('limitTopOffset').value=String(Number((z-stockTop).toFixed(6)));
}

export function drawChamferArrow(ctx,project,chain,z){
 let i=1,max=0;
 for(let j=1;j<chain.length;j++){
  const length=Math.hypot(chain[j][0]-chain[j-1][0],chain[j][1]-chain[j-1][1]);
  if(length>max){max=length;i=j;}
 }
 if(!max)return;
 const a=project([...chain[i-1].slice(0,2),z]),b=project([...chain[i].slice(0,2),z]);
 ctx.save();ctx.translate((a[0]+b[0])/2,(a[1]+b[1])/2);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
 ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-5);ctx.lineTo(-5,5);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.restore();
}
