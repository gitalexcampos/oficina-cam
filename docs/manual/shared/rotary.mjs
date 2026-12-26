import {rotaryChapters as tr} from '../tr/rotary.mjs';
import {rotaryChapters as pl} from '../pl/rotary.mjs';
import {rotaryChapters as en} from '../en/rotary.mjs';
import {rotaryChapters as pt} from '../pt/rotary.mjs';
import {rotaryChapters as es} from '../es/rotary.mjs';
import {rotaryChapters as de} from '../de/rotary.mjs';
import {rotaryChapters as it} from '../it/rotary.mjs';
import {rotaryChapters as fr} from '../fr/rotary.mjs';

export const rotaryEditions={en,pt,es,de,it,fr,tr,pl};
export const rotaryGroups={en:'4 axes',pt:'4 eixos',es:'4 ejes',de:'4 Achsen',it:'4 assi',fr:'4 axes',tr:'4 eksen',pl:'4 osie'};
const views={
 tr:['Yan görünüş','Alın görünüşü','G54 sıfırı ham parçanın merkezindedir. Ø36 mm silindirin üstüne dokunan takım ucunun Z değeri +18 mm olmalıdır. Renkli şeritler her uçta ayrılan 22 mm tutma payını gösterir.'],
 pl:['Widok z boku','Widok od czoła','Zero G54 leży w środku półfabrykatu. Wierzchołek narzędzia dotykający góry walca Ø36 mm powinien wskazywać Z+18 mm. Kolorowe pasy pokazują naddatek 22 mm na zamocowanie, pozostawiony na każdym końcu.'],
 en:['Side view','End view','G54 is at the centre of the blank. The tool tip at the top of the Ø36 mm cylinder reads Z+18 mm. The shaded bands reserve 22 mm at each end.'],
 pt:['Vista lateral','Vista de frente para o eixo','O G54 fica no centro do bruto. A ponta da fresa no topo do cilindro de Ø36 mm indica Z+18 mm. As faixas sombreadas reservam 22 mm em cada ponta.'],
 es:['Vista lateral','Vista desde el extremo','G54 está en el centro del material. En la parte superior del cilindro de Ø36 mm, la punta de la fresa marca Z+18 mm. Las franjas sombreadas reservan 22 mm en cada extremo.'],
 de:['Seitenansicht','Stirnansicht','G54 liegt in der Rohteilmitte. An der Oberseite des Zylinders mit Ø36 mm steht die Werkzeugspitze auf Z+18 mm. Die markierten Bereiche halten an beiden Enden je 22 mm frei.'],
 it:['Vista laterale','Vista in direzione dell’asse','G54 si trova al centro del grezzo. Sulla sommità del cilindro di Ø36 mm la punta della fresa indica Z+18 mm. Le fasce ombreggiate riservano 22 mm a ogni estremità.'],
 fr:['Vue de côté','Vue en bout','G54 se trouve au centre du brut. Au sommet du cylindre de Ø36 mm, la pointe de la fraise indique Z+18 mm. Les zones ombrées réservent 22 mm à chaque extrémité.']
};

// Two independent views keep the dimension labels legible on a narrow screen.
export function rotaryDatum(language){
 const [side,end,caption]=views[language];
 return `<figure class="rotary-datum">
<div class="datum-views">
<svg viewBox="0 0 410 278" role="img" aria-labelledby="datum-side-title">
<title id="datum-side-title">${side} · G54 X0</title>
<rect width="410" height="278" rx="12" fill="#f2f7fa"/>
<g fill="#163e57" font-family="system-ui,sans-serif" font-size="15" text-anchor="middle">
<text x="205" y="29" font-weight="700">${side}</text>
<path d="M31 84V52M379 84V52M31 61H139M271 61H379" stroke="#638597" fill="none"/>
<text x="205" y="66" font-weight="600">124 mm</text>
<rect x="31" y="93" width="348" height="100" fill="#c7e6ee"/>
<path fill="#f9d29b" d="M31 93h62v100H31zM317 93h62v100h-62z"/>
<path d="M31 93H379V193H31ZM93 93V193M317 93V193" stroke="#436579" stroke-width="1.6" fill="none"/>
<path d="M10 143H400M205 84V110M205 132V154M205 177V203" stroke="#127b85" stroke-width="1.8" stroke-dasharray="7 4"/>
<circle cx="205" cy="143" r="5" fill="#c24d22" stroke="white" stroke-width="2"/>
<text x="205" y="127" font-weight="700">G54</text><text x="205" y="170" font-weight="700">X0</text>
<text x="62" y="123">22</text><text x="348" y="123">22</text>
<text x="31" y="216">X−62</text><text x="93" y="216">X−40</text><text x="317" y="216">X+40</text><text x="379" y="216">X+62</text>
<path d="M93 225V249M317 225V249M93 239H164M246 239H317" stroke="#638597" fill="none"/>
<text x="205" y="244" font-weight="600">80 mm</text>
</g></svg>
<svg viewBox="0 0 410 278" role="img" aria-labelledby="datum-end-title">
<title id="datum-end-title">${end} · Y0 Z0</title>
<rect width="410" height="278" rx="12" fill="#f2f7fa"/>
<g fill="#163e57" font-family="system-ui,sans-serif" font-size="15" text-anchor="middle">
<text x="205" y="29" font-weight="700">${end}</text>
<circle cx="205" cy="163" r="82" fill="#c7e6ee" stroke="#436579" stroke-width="1.6"/>
<path d="M97 163H306M205 81V174M205 202V257" stroke="#127b85" stroke-width="1.8" stroke-dasharray="7 4"/>
<path d="M196 41H214V80H196Z" fill="#24877c" stroke="#1d605d" stroke-width="1.5"/>
<path d="M194 81H216" stroke="#c24d22" stroke-width="3"/>
<path d="M217 81H332M311 81V163M301 163H321" fill="none" stroke="#638597"/>
<text x="295" y="68" font-weight="700">Z+18 mm</text><text x="350" y="127">18 mm</text>
<circle cx="205" cy="163" r="5" fill="#c24d22" stroke="white" stroke-width="2"/>
<text x="205" y="193" font-weight="700">Y0 Z0</text>
<path d="M80 81H188M80 245H188M90 81V245" fill="none" stroke="#638597"/>
<text x="48" y="168">Ø36</text>
</g></svg></div>
<figcaption>${caption}</figcaption></figure>`;
}
