import {vectorGrids} from './vector-project.js';
export const rasterVectorFields=`<div class="vector-fields">
 <label>Preparação do desenho<select id="vector-mode"><option value="logo">Logo ou desenho</option><option value="photo">Foto: simplificar antes</option></select></label>
 <div id="vector-logo-controls">
  <label>Enviar ao projeto<select id="vector-output"><option value="edges">Bordas (Entalhe em V)</option><option value="center">Linha central (Trace)</option></select></label>
  <label>Preparação<select id="vector-preparation"><option value="original">Original</option><option value="paper">Papel adaptativo</option><option value="auto">Limiar automático</option></select></label>
  <label id="vector-threshold-field">Limiar de tinta · 1–254<input id="vector-threshold" type="number" min="1" max="254" step="1" value="128"></label>
  <p id="vector-auto-level"></p>
  <label>Mostrar na prévia<select id="vector-view"><option value="edges">Só bordas</option><option value="center">Só linha central</option><option value="both">Ambas sobrepostas</option></select></label>
  <div class="vector-pair" id="vector-center-fields">
   <label>Linha central<select id="vector-center"><option value="original">Original</option><option value="adjusted">Ajustada</option></select></label>
   <label id="vector-spur-field">Remover ramificações até · mm<input id="vector-spur" type="number" min="0" max="20" step="any" value="0.2"></label>
  </div>
 </div>
 <div id="vector-photo-controls" hidden>
  <label>Preparar a foto por<select id="vector-method">
   <optgroup label="V-Carve"><option value="mixed">Misto</option><option value="fine">Faixas finas</option><option value="local">Contraste local (OpenCV)</option><option value="tones">Redução de tons</option></optgroup>
   <optgroup label="Trace"><option value="light">Traços leves</option><option value="balanced">Traços equilibrados</option><option value="detail">Traços detalhados</option><option value="hatch">Hachuras tonais</option></optgroup>
   <option value="layers">Quatro tons em camadas</option>
  </select></label>
  <div id="vector-mixed-tools" class="vector-buttons">
   <button type="button" id="vector-focus" aria-pressed="false">Definir foco</button><button type="button" id="vector-unfocus" hidden>Limpar foco</button>
   <button type="button" id="vector-reset">Restaurar Misto</button>
  </div>
  <div class="vector-pair" id="vector-response">
   <label id="vector-cut-field">Corte de resposta<input id="vector-cut" type="number" step="any" value="6.5" required></label>
   <label>Limpeza · px de referência<input id="vector-cleanup" type="number" min="0" step="any" value="10" required></label>
  </div>
  <div class="vector-pair" id="vector-hatch-fields">
   <label>Espaçamento · mm<input id="vector-spacing" type="number" step="any" min="0.01" value=".42" required></label>
   <label>Ângulo das linhas · °<input id="vector-angle" type="number" step="any" min="-360" max="360" value="27" required></label>
  </div>
  <div class="vector-pair" id="vector-classic-fields">
   <label>Suavização<select id="vector-smooth"><option>0</option><option>2</option><option selected>4</option><option>8</option></select></label>
   <label>Contraste<input id="vector-contrast" type="number" min=".25" max="4" step="any" value="1"></label>
   <label id="vector-window-field">Vizinhança · mm<input id="vector-window" type="number" min="0.01" step="any" value="7.5"></label>
   <label id="vector-offset-field">Diferença mínima · 0–64<input id="vector-offset" type="number" min="0" max="64" step="any" value="7"></label>
   <label id="vector-pivot-field">Separação claro/escuro<input id="vector-pivot" type="number" min="1" max="254" value="128"></label>
   <label id="vector-levels-field">Número de tons<select id="vector-levels"><option>2</option><option>3</option><option>4</option></select></label>
   <label id="vector-band-field">Tom a entalhar<select id="vector-band"></select></label>
  </div>
 </div>
 <div class="vector-pair" id="vector-contour-fields">
  <label>Qualidade do contorno<select id="vector-quality"><option value="original">Original</option><option value="faithful">Fiel</option><option value="compact">Compacto</option></select></label>
  <label id="vector-tolerance-field">Tolerância · mm<input id="vector-tolerance" type="number" min=".0001" max="2" step="any" value=".035" required></label>
 </div>
 <div class="vector-pair">
  <label>Grade máxima · pixels<select id="vector-grid">${vectorGrids.map(n=>'<option'+(n===1024?' selected':'')+'>'+n+'</option>').join('')}</select></label>
  <label id="vector-area-field">Área mínima da mancha · mm²<input id="vector-min-area" type="number" min="0" step="any" value="0"></label>
  <label>Espessura do bloco · mm<input id="vector-stock" type="number" min=".001" max="2000" step="any" value="3" required></label>
  <label id="vector-invert-field"><input id="vector-invert" type="checkbox"> Vetorizar tons claros</label>
 </div>
 <details id="vector-inspection"><summary>Inspecionar detalhes na escala final</summary>
  <label>Fresa em V para comparação<select id="vector-inspect-tool"></select></label>
  <label><input id="vector-overlay" type="checkbox"> Mostrar detalhes estreitos e removidos</label>
  <p>Vermelho indica manchas ou ramos removidos. Amarelo indica detalhes estreitos para a grade ou a ponta plana. A estimativa usa a largura da ponta na superfície.</p>
 </details>
 <div id="vector-check">
  <button type="button" id="vector-feasible">Comparar versão para Entalhe em V</button>

 </div>
</div>`;

export const rasterVectorPreviews=`<div class="vector-bar">
 <div class="vector-buttons" id="vector-layout"><button type="button" data-layout="both" aria-pressed="true">Lado a lado</button><button type="button" data-layout="left">Referência</button><button type="button" data-layout="right">Resultado</button></div>
 <div class="vector-buttons"><button type="button" id="vector-minus" aria-label="Afastar">−</button><button type="button" id="vector-fit">Enquadrar</button><button type="button" id="vector-plus" aria-label="Aproximar">+</button><output id="vector-zoom">100%</output></div>
</div>
<div id="vector-frames" data-layout="both">
 <figure id="vector-reference"><figcaption><strong id="vector-reference-title">Referência</strong><div class="vector-buttons" id="vector-source"><button type="button" data-source="image" aria-pressed="true">Imagem original</button><button type="button" data-source="mask">Preparação</button><button type="button" data-source="original">Traçado original</button></div></figcaption>
 <div class="vector-plane"><canvas tabindex="0" id="vector-original" aria-label="Imagem original"></canvas><canvas id="vector-prepared" hidden tabindex="0" aria-label="Preparação"></canvas></div>
 <div class="vector-foot" id="vector-prepared-caption"></div></figure>
 <figure id="vector-result"><figcaption><strong id="vector-caption">Contornos vetoriais</strong><div class="vector-buttons" id="vector-render"><button type="button" data-render="fill" aria-pressed="true">Preenchido</button><button type="button" data-render="lines">Linhas</button><button type="button" id="vector-vertices" aria-pressed="false">Vértices</button></div></figcaption>
 <div class="vector-plane"><canvas id="vector-preview" tabindex="0" aria-label="Resultado vetorial"></canvas></div>
 <div class="vector-foot" id="vector-counts"></div></figure>
</div>
<div class="vector-bar" id="vector-bottom">
 <span id="vector-hint"></span>
 <p id="vector-budget" role="status"></p>
 <div class="vector-buttons" id="vector-choice" hidden><button type="button" id="vector-adopt">Aplicar alternativa</button><button type="button" id="vector-keep">Manter atual</button></div>
 <div id="vector-inspect-actions" class="vector-buttons"><button type="button" id="vector-superpose" aria-pressed="false">Sobrepor à imagem</button><button type="button" id="vector-compare" aria-pressed="false">Comparar com Original</button></div>
</div>
<div class="vector-bar" id="vector-legend" hidden>Verde: bordas · Azul: linha central · Vermelho: removido · Amarelo: estreito</div>
<p id="vector-warning" role="status" hidden></p>`;
