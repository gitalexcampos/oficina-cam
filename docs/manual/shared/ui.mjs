export const manualStyles=`
:root{color-scheme:light;--ink:#233b4e;--muted:#587082;--blue:#076e9b;--line:#d9e4eb;--paper:#fff;--wash:#f4f8fa;--nav:260px}*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:90px}body{margin:0;background:var(--wash);color:var(--ink);font:16px/1.7 system-ui,-apple-system,Segoe UI,sans-serif}a{color:var(--blue);text-underline-offset:3px}button,input{font:inherit}button,a,input{touch-action:manipulation}button{cursor:pointer}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #edb94d;outline-offset:3px}.skip{position:fixed;top:-80px;left:20px;z-index:50;padding:10px;background:white}.skip:focus{top:8px}.topbar{height:70px;position:sticky;top:0;z-index:20;background:#18384c;color:#fff;display:flex;align-items:center;gap:22px;padding:0 28px;box-shadow:0 2px 8px #09243825}.wordmark{display:flex;align-items:center;gap:10px;text-decoration:none;color:#fff;white-space:nowrap;font-size:15px;letter-spacing:1px}.wordmark img{width:30px;height:30px}.wordmark span{font-weight:400;color:#b9d8e7}.topbar .edition{font-size:12px;color:#c0d6e2;margin-right:auto}.topbar button,.topbar .open-app{border:1px solid #69899c;border-radius:7px;padding:7px 14px;color:#f3fbff;background:#ffffff0b;text-decoration:none;font-size:13px;white-space:nowrap}.topbar .open-app{background:#d2edf7;color:#163c52;border:0;font-weight:650}.menu-toggle{display:none}.sidebar{position:fixed;left:0;top:70px;bottom:0;width:var(--nav);padding:26px 15px 20px 24px;overflow:auto;border-right:1px solid var(--line);background:#f8fbfd}.nav-label{margin:17px 10px 7px;text-transform:uppercase;color:#617987;letter-spacing:1.5px;font-size:10px;font-weight:750}.sidebar a{display:block;color:#435d70;text-decoration:none;font-size:13px;line-height:1.4;padding:8px 12px;border-radius:6px;margin:2px 0}.sidebar a:hover{background:#eaf1f5}.sidebar a[aria-current="page"]{background:#dbeef7;color:#075a82;font-weight:700;box-shadow:inset 3px 0 #1386b6}.sidebar .nav-footer{border-top:1px solid var(--line);margin:24px 12px 0;padding-top:16px;color:var(--muted);font-size:11px}.sidebar .nav-footer a{padding:0;font-size:12px}.layout{margin-left:var(--nav);display:grid;grid-template-columns:minmax(0,850px) 184px;gap:36px;max-width:1200px;padding:38px 36px 70px}.article{background:var(--paper);padding:36px 42px 30px;border:1px solid var(--line);border-radius:12px;box-shadow:0 3px 14px #163d5404;min-width:0}.eyebrow{color:#558095;text-transform:uppercase;letter-spacing:1.7px;font-size:11px;font-weight:700;margin-bottom:10px}h1{font-size:clamp(28px,3vw,40px);line-height:1.2;letter-spacing:-1.2px;margin:0 0 18px;color:#16374d}h2{font-size:23px;line-height:1.3;margin:36px 0 13px;letter-spacing:-.4px;color:#1b435b;padding-top:9px;border-top:1px solid var(--line)}h3{font-size:17px;line-height:1.4;margin:25px 0 9px;color:#244d65}.lead{font-size:18px;line-height:1.65;color:#567082;margin:0 0 26px}.article p{margin:12px 0}.article ul,.article ol{padding-left:24px;margin:12px 0}.article li{padding-left:4px;margin:7px 0}.article strong{color:#183e56}.article .note,.article .warning,.article aside{background:#edf6fa;border-left:3px solid #3e9ec0;padding:13px 17px;border-radius:0 6px 6px 0;font-size:14px;margin:20px 0}.article .warning{background:#fff8e8;border-color:#c79c40}.table-wrap{overflow:auto;max-width:100%;border:1px solid var(--line);border-radius:7px;margin:20px 0}table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.55}th,td{padding:11px 13px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}th{background:#eff5f8;color:#274b61;font-weight:650}tbody tr:last-child td{border-bottom:0}td:first-child{min-width:120px}tr:nth-child(even) td{background:#fbfcfd}figure{margin:25px -10px}figure svg{width:100%;height:auto;display:block}figure img{display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:9px}figcaption{font-size:12px;line-height:1.6;color:#688091;text-align:center;margin:9px 12px 0}code{background:#ecf2f6;padding:2px 5px;border-radius:4px;font-size:.88em;overflow-wrap:anywhere}pre{background:#163347;color:#d9eff9;padding:18px;border-radius:8px;overflow:auto;line-height:1.5}pre code{background:none;color:inherit;padding:0}blockquote{border-left:3px solid #b9d9e8;margin:20px 0;padding:4px 20px;color:#527084}details{padding:13px 0;border-bottom:1px solid var(--line)}summary{cursor:pointer;font-weight:650}summary:hover{color:#0776a5}details p{font-size:14px}.reference-list h3{font-size:16px}.reference-list section{padding:3px 0 10px;border-bottom:1px solid var(--line)}.toc{position:sticky;top:105px;align-self:start;font-size:12px;max-height:calc(100vh - 140px);overflow:auto}.toc-title{text-transform:uppercase;font-size:10px;letter-spacing:1.3px;font-weight:750;color:#658294;margin:3px 0 10px}.toc a{display:block;text-decoration:none;color:#5a7485;line-height:1.45;border-left:2px solid var(--line);padding:6px 0 6px 12px}.toc a:hover{color:#076e9b;border-color:#178fbd}.chapter-footer{margin-top:38px;border-top:1px solid var(--line);padding-top:21px;display:flex;gap:15px;justify-content:space-between;font-size:13px}.chapter-footer a{max-width:47%;text-decoration:none;display:flex;flex-direction:column;gap:3px}.chapter-footer a:last-child{text-align:right;margin-left:auto}.chapter-footer small{color:#718795}.page-note{margin:20px 2px 0;font-size:12px;color:#708696}.search-panel{margin:0 0 25px;padding:24px;border:1px solid #aad1e4;background:white;border-radius:10px}.search-panel h2{margin:0 0 15px;padding:0;border:0}.search-panel label{display:block;font-size:13px;font-weight:650;margin-bottom:6px}.search-input-row{display:flex;gap:9px}.search-input-row input{min-width:0;flex:1;border:1px solid #9db9c9;border-radius:6px;padding:10px 12px}.search-input-row button{border:1px solid var(--line);background:#f3f7fa;border-radius:6px;padding:8px 12px;font-size:13px}.search-meta{font-size:12px;color:#678091;margin:9px 0}.search-results{list-style:none;padding:0!important;margin:0!important}.search-results li{padding:13px 0!important;margin:0!important;border-bottom:1px solid var(--line)}.search-results a{font-weight:650;font-size:16px}.search-results p{font-size:13px;line-height:1.6;margin:4px 0;color:#5c7485}.chapter-index{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0}.chapter-index a{display:block;padding:16px;background:#f0f7fa;border:1px solid #d7e8f0;border-radius:8px;text-decoration:none;line-height:1.45}.chapter-index strong{display:block;font-size:15px}.chapter-index small{display:block;color:#5a7789;font-size:12px;margin-top:6px}[hidden]{display:none!important}
@media(min-width:1600px){.layout{margin-left:calc(var(--nav) + (100vw - 1530px)/2)}}
@media(max-width:1220px){.layout{grid-template-columns:minmax(0,1fr);padding:28px}.toc{display:none}.article{padding:30px 32px}.topbar{gap:14px}.topbar .edition{font-size:11px}}
@media(max-width:820px){:root{--nav:250px}.topbar{height:62px;padding:0 16px;gap:10px}.topbar .edition{display:none}.wordmark{margin-right:auto;font-size:12px}.wordmark span{display:none}.topbar button,.topbar .open-app{padding:7px 9px;font-size:12px}.menu-toggle{display:inline-block}.sidebar{top:62px;transform:translateX(-100%);z-index:18;box-shadow:10px 0 22px #15374d20;transition:transform .15s}.sidebar.open{transform:translateX(0)}.layout{margin-left:0;padding:20px 14px;display:block}.article{padding:24px 22px}.lead{font-size:16px}h1{font-size:30px}h2{font-size:22px}.topbar #print-manual{display:none}.chapter-index{grid-template-columns:1fr}figure{margin:22px -10px}.article p,.article li{font-size:15px}.table-wrap{font-size:13px}.search-panel{padding:17px}.search-input-row{flex-wrap:wrap}.search-input-row input{min-width:170px}}
@media(max-width:460px){.topbar{padding:0 10px;gap:8px}.wordmark img{display:none}.topbar button,.topbar .open-app{padding:7px 8px;font-size:11px}.sidebar:not(.open){visibility:hidden}}

@media screen and (max-width:1110px){.topbar .edition{display:none}.wordmark{margin-right:auto}.topbar{gap:10px;padding-inline:14px}.wordmark span{display:none}}
@media screen and (max-width:640px){
 html{scroll-padding-top:116px}
 .topbar{display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:36px 34px;gap:5px 9px;height:94px;padding:8px 12px}
 .topbar .wordmark{grid-column:2;font-size:12px;letter-spacing:.4px}
 .topbar .wordmark img{display:none}
 .topbar .manual-language-label{grid-column:3;font-size:0;gap:0;justify-self:end}
 .topbar .manual-language-label select{font-size:12px;max-width:108px}
 .topbar #open-search{grid-column:1/3;justify-self:start}
 .topbar .open-app{grid-column:3;justify-self:end}
 .sidebar{top:94px}
 .article,.sidebar,.chapter-footer{overflow-wrap:anywhere}
 .article h1{font-size:26px}
}
.capture .enlarge{display:block;position:relative;width:100%;border:0;padding:0;background:none;cursor:zoom-in}
.capture .enlarge img{display:block;width:100%;height:auto}
.capture .enlarge span{position:absolute;right:8px;top:8px;background:#173649e6;color:#fff;font:22px/30px system-ui;width:32px;border:1px solid #fff;border-radius:6px}
.capture-view{padding:0;border:none;max-width:98vw;max-height:98vh;overflow:auto;background:#142735;border-radius:6px}
.capture-view::backdrop{background:#0b1c2ddd}
.capture-view img{display:block;max-width:96vw;max-height:95vh;cursor:zoom-out}
@media print{.capture .enlarge span,.capture-view{display:none!important}}
.post-controls,.post-key,.post-filter{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.post-controls{margin:20px 0 0;justify-content:space-between;color:#294d62;font-size:14px}
.post-filter{font-weight:650}.post-filter select{max-width:100%;padding:8px;border:1px solid #adc4d2;color:#173b52;background:#f8fbfc;border-radius:6px;font:inherit}
.post-key{font-size:13px}.post-key span{white-space:nowrap}.post-key b{margin-right:3px}
.post-controls+.table-wrap{margin-top:10px;max-height:68vh}
.post-matrix{border-collapse:separate;border-spacing:0;font-size:12px;line-height:1.32}
.post-matrix th,.post-matrix td{padding:8px 4px;text-align:center;vertical-align:middle;border-right:1px solid #e4ecf1}
.post-matrix th:first-child{text-align:left;padding-left:10px;min-width:136px;max-width:175px;position:sticky;left:0;z-index:1;overflow-wrap:anywhere}
.post-matrix thead th{position:sticky;top:0;z-index:2;min-width:48px;background:#21485e;color:white;font-size:11px}
.post-matrix thead th:first-child{z-index:3}
.post-matrix tbody tr:hover td,.post-matrix tbody tr:hover th{background:#e5f5fb}
.post-matrix td a{text-decoration:none;display:block}
.post-matrix b,.post-key b{display:inline-block;font-size:13px;min-width:20px;border-radius:4px;padding:2px 3px;font-weight:700}
.post-matrix td a:hover b{outline:1px solid}
.post-ok{background:#e1f4ed;color:#12674f}.post-maybe{background:#fff1d0;color:#83500b}.post-no{color:#62778a}
.post-recipe th,.post-recipe td{padding:8px 10px;vertical-align:top}
.post-recipe th[scope=row]{width:32%;font-weight:550;background:#f3f8fa}
.post-recipe td:nth-child(2){width:17%;color:#567082;font-size:13px}
.post-recipe td strong{color:#076e9b}.post-recipe code{white-space:pre-wrap;display:inline-block;color:#163d54;user-select:all}
@media screen{.post-matrix [data-excluded]{display:none}.post-matrix.filtered th:first-child{width:62%;max-width:none}}
@media screen and (max-width:540px){.post-recipe{font-size:12px}.post-recipe th,.post-recipe td{padding:6px;overflow-wrap:anywhere}.post-recipe td:nth-child(2){font-size:11px}.post-matrix th:first-child{min-width:110px;max-width:120px}}
@media print{.post-filter{display:none}.post-controls+.table-wrap{max-height:none;overflow:visible}.post-matrix,.post-recipe{break-inside:auto;font-size:8pt}.post-matrix tr,.post-recipe tr{break-inside:avoid}.post-matrix th,.post-matrix td,.post-recipe td,.post-recipe th{padding:3px 2px}.post-matrix th:first-child,.post-matrix thead th{min-width:0;position:static;background:white;color:black;font-size:7pt}.post-matrix b,.post-key b{min-width:0;font-size:8pt;color:black}.post-matrix th:first-child{max-width:95px;padding-left:3px}.post-matrix thead{display:table-header-group}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.sidebar{transition:none}}
.datum-views{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.datum-views svg{margin:auto;max-width:455px}@media screen and (max-width:680px){.datum-views{grid-template-columns:1fr}}.rotary-datum{break-inside:avoid}
@media print{body{background:white;font-size:11pt;color:#111}.topbar,.sidebar,.toc,.search-panel,.chapter-footer,.page-note,.skip{display:none!important}.layout{margin:0;display:block;padding:0;max-width:none}.article,.article[hidden]{display:block!important;border:0;box-shadow:none;padding:0 0 24px;border-radius:0;break-before:page}.article:first-of-type{break-before:auto}.article h1{font-size:26pt}.article h2{font-size:18pt;break-after:avoid}.article h3{break-after:avoid}figure,table{break-inside:avoid}.table-wrap{overflow:visible}a{color:inherit;text-decoration:none}.manual-diagram{max-height:230px}figure img{max-height:350px;margin:auto}.article .lead{font-size:12pt}}
`;

export const manualScript=`
(() => {
 const articles=[...document.querySelectorAll('.article')],nav=[...document.querySelectorAll('.sidebar a[data-chapter]')],sidebar=document.getElementById('manual-nav'),menu=document.getElementById('menu-toggle'),toc=document.getElementById('chapter-toc'),searchPanel=document.getElementById('search-panel'),searchInput=document.getElementById('manual-search'),results=document.getElementById('search-results'),searchStatus=document.getElementById('search-status');
 const normalize=value=>value.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/ł/g,'l');
 const searchableText=node=>{const copy=node.cloneNode(true);for(const decoration of copy.querySelectorAll('svg,style,script'))decoration.remove();return copy.textContent;};
 const index=articles.flatMap(article=>{const chapter=article.querySelector('h1').textContent;return [...article.querySelectorAll('h1,h2,h3')].map(heading=>{let text=heading.textContent,node=heading.nextElementSibling;while(node&&!/^H[123]$/.test(node.tagName)){text+=' '+searchableText(node);node=node.nextElementSibling;}const title=heading.tagName==='H1'?chapter:chapter+' › '+heading.textContent;return {id:heading.id||article.id,title,text,normalized:normalize(title+' '+text)};});});
 const closeMenu=()=>{sidebar.classList.remove('open');menu.setAttribute('aria-expanded','false');};
 // Existing bookmarks into retired release articles lead to the current instructions.
 const movedSections=new Map([
  ['novidades-089-cad','modelo-cad'],['novidades-089-interface','interface-barra'],
  ['novidades-091-relevo','imagem-relevo'],['novidades-091-imagem','vetor-foto'],
  ['novidades-091-desbaste','adaptativo-3d-estrategias'],['novidades-091-idiomas','inicio']
 ]);
 function route(){
  let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{hash='inicio';}
  hash=movedSections.get(hash)||(/^novidades-[0-9]+$/.test(hash)?'novidades':hash);
  if(hash==='main-content'){document.getElementById('main-content').focus();return;}
  const target=document.getElementById(hash||'inicio'),article=target?.closest('.article')||articles[0];
  for(const item of articles)item.hidden=item!==article;
  for(const link of nav){if(link.dataset.chapter===article.id)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
  toc.replaceChildren();for(const h of article.querySelectorAll('h2')){const a=document.createElement('a');a.href='#'+h.id;a.textContent=h.textContent;toc.append(a);}
  document.title=article.querySelector('h1').textContent+' · Manual do Oficina CAM';
  closeMenu();searchPanel.hidden=true;
  if(target&&target!==article)target.scrollIntoView({block:'start'});else window.scrollTo({top:0});
 }
 function search(){
  const query=normalize(searchInput.value.trim()),terms=query.split(/\\s+/).filter(Boolean);results.replaceChildren();
  if(!terms.length){searchStatus.textContent='Busque uma função, campo ou mensagem de erro. Ex.: hélice, Vc, recuperar.';return;}
  const matches=index.filter(item=>terms.every(term=>item.normalized.includes(term))).sort((a,b)=>Number(normalize(b.title).includes(query))-Number(normalize(a.title).includes(query)));
  searchStatus.textContent=matches.length+' resultados'+(matches.length>30?' · mostrando os primeiros 30; refine a busca':'');
  for(const item of matches.slice(0,30)){const li=document.createElement('li'),a=document.createElement('a'),p=document.createElement('p');a.href='#'+item.id;a.textContent=item.title;const at=normalize(item.text).indexOf(terms[0]),start=Math.max(0,at-80);p.textContent=(start?'… ':'')+item.text.slice(start,start+240).replace(/\\s+/g,' ')+'…';a.addEventListener('click',()=>{if(location.hash==='#'+item.id)route();});li.append(a,p);results.append(li);}
 }
 // Keep the same controller when switching between the two reference pages.
 // Only screen CSS hides columns, so print/PDF always includes every post.
 const filters=document.querySelectorAll('[data-post-filter]');
 for(const filter of filters)filter.addEventListener('change',()=>{
  for(const other of filters){
   other.value=filter.value;
   const table=document.getElementById(other.getAttribute('aria-controls'));
   table.classList.toggle('filtered',!!filter.value);
   for(const cell of table.querySelectorAll('[data-controller]'))cell.toggleAttribute('data-excluded',!!filter.value&&cell.dataset.controller!==filter.value);
   table.parentElement.scrollLeft=0;
  }
 });
 function openSearch(){searchPanel.hidden=false;closeMenu();window.scrollTo({top:0});searchInput.focus();search();}
 document.getElementById('open-search').addEventListener('click',openSearch);
 document.getElementById('close-search').addEventListener('click',()=>{searchPanel.hidden=true;document.getElementById('open-search').focus();});
 searchInput.addEventListener('input',search);
 menu.addEventListener('click',()=>{const open=sidebar.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
 document.getElementById('print-manual').addEventListener('click',()=>window.print());
 document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}if(event.key==='Escape'){searchPanel.hidden=true;closeMenu();}});
 document.addEventListener('click',event=>{const link=event.target.closest('a[href^="#"]');if(link&&link.getAttribute('href')===location.hash&&link.getAttribute('href')!=='#main-content'){route();}});
 // One full-resolution view per document, created on demand. Escape closes it natively.
 for(const button of document.querySelectorAll('.capture .enlarge')){
  button.addEventListener('click',()=>{
   const viewer=document.createElement('dialog'),image=button.querySelector('img').cloneNode();
   viewer.className='capture-view';viewer.setAttribute('aria-label',image.alt);
   image.loading='eager';viewer.append(image);document.body.append(viewer);
   viewer.addEventListener('click',()=>viewer.close());
   viewer.addEventListener('close',()=>{viewer.remove();button.focus({preventScroll:true});});
   viewer.showModal();
  });
 }
 window.addEventListener('hashchange',route);route();
})();
`;
