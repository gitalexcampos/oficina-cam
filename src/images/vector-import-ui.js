import {dxfDimensions,prepareDXFDrawing,dxfPaths} from '../importers/dxf.js';

export function drawVectorPreview(canvas,drawing,frame,{clear=true,color}={}){
 const {width:W,height:H}=canvas,ctx=canvas.getContext('2d'),[w,h]=frame??dxfDimensions(drawing,'mm'),s=Math.min((W-12)/Math.max(.001,w),(H-12)/Math.max(.001,h));
 if(clear){ctx.fillStyle='#17252d';ctx.fillRect(0,0,W,H);}ctx.lineWidth=1.4;
 for(const path of dxfPaths(drawing)){
  ctx.beginPath();for(const chain of path.chains)chain.forEach(([x,y],i)=>{const X=(W-w*s)/2+(x+(frame?drawing.originMM[0]:0))*s,Y=(H+h*s)/2-(y+(frame?drawing.originMM[1]:0))*s;if(i)ctx.lineTo(X,Y);else ctx.moveTo(X,Y);});
  ctx.strokeStyle=color??(path.kind==='closed'?'#76e3ae':'#ffc977');ctx.stroke();
 }
}
export async function confirmSVGImport(parsed,name,doc=document){
 const dialog=doc.createElement('dialog');dialog.className='obj-import-dialog relief-import';
 dialog.innerHTML='<form method="dialog"><h2>Importar desenho SVG</h2><canvas id="svg-preview" width="380" height="180"></canvas><p id="svg-size"></p><label id="svg-scale-field">Maior dimensão do desenho · mm<input id="svg-length" type="number" min="0.001" max="2000" step="any" required></label><label id="svg-confirm-field"><input id="svg-confirm" type="checkbox"> Confirmo o tamanho físico do desenho</label><label>Espessura do bloco · mm<input id="svg-thickness" type="number" value="3" min=".001" max="2000" step="any" required></label><div id="svg-warnings"></div><div class="library-actions"><button type="button" id="svg-cancel">Cancelar</button><button value="import" id="svg-accept">Importar desenho</button></div></form>';
 const $=id=>dialog.querySelector('#'+id),size=dxfDimensions(parsed,'mm'),extent=Math.max(...size);
 // The preview may exceed stock limits at nominal scale. Fit to a preview-only unit square.
 const normalized={...parsed,unit:'',segments:parsed.segments.map(e=>({...e,a:e.a.map(x=>x/extent),b:e.b.map(x=>x/extent),...(e.c?{c:e.c.map(x=>x/extent),r:e.r/extent}:{})}))};
 drawVectorPreview($('svg-preview'),prepareDXFDrawing(normalized,{unit:'mm',thickness:3,name}));
 $('svg-length').value=Number(extent.toFixed(6));$('svg-scale-field').hidden=$('svg-confirm-field').hidden=!parsed.ambiguous;
 for(const warning of parsed.warnings){const p=doc.createElement('p');p.textContent=warning;$('svg-warnings').append(p);}
 function update(){
  const scale=parsed.ambiguous?$('svg-length').valueAsNumber/extent:1;
  $('svg-size').textContent='Dimensões do desenho: '+size.map(v=>Number((v*scale).toFixed(4))).join(' × ')+' mm';
  $('svg-accept').disabled=!Number.isFinite(scale)||extent*scale>2000||extent*scale<.001||!$('svg-thickness').checkValidity()||parsed.ambiguous&&!$('svg-confirm').checked;
 }
 dialog.oninput=update;$('svg-cancel').onclick=()=>dialog.close();update();doc.body.append(dialog);dialog.showModal();
 try{await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));return dialog.returnValue==='import'&&!$('svg-accept').disabled?{unit:'mm',thickness:$('svg-thickness').valueAsNumber,scale:parsed.ambiguous?$('svg-length').valueAsNumber/extent:1}:null;}
 finally{dialog.remove();}
}
