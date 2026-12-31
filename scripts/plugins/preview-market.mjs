// Local catalog exercise only. No paid files in the server's public tree.
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {issuer,keys,example,fixtures} from './preview-community.mjs';
const sign=issuer('market','market');
const base=JSON.parse(readFileSync(fixtures+'community.json')).payload.entries;
const owner=keys(),merchant=keys();
async function sample(first,n){
 const publisher=first?'io.github.gitalexcampos.plugins.commercial':'org.example.merchant';
 const dir=fixtures+'purchase/'+(first?'official':n);
 const e=await example(first?owner:merchant,publisher,'units','1.0.'+n,first?'Oficina Units DEMO':'Units Pro DEMO',dir,n===1);
 const {file,...entry}=e;
 writeFileSync(dir+'/publisher.sha256',entry.fingerprint);
 return {...entry,kind:'paid',minApp:'0.100.2',description:'1 in = 25.4 mm',
  buyUrl:first?'https://oficina.example/units':'https://workshop.example/units',
  ...(first?{}:{priceMinor:1290,currency:'USD'})};
}
const official=await sample(true,0),a=await sample(false,0),b=await sample(false,1);
const pin={id:official.manifest.publisher,fingerprint:official.fingerprint,source:'official'};
appendFileSync('src/plugins/plugin-market-root.js','export const paidPin=Object.freeze('+JSON.stringify(pin)+');\n');
const save=(name,text)=>writeFileSync(fixtures+name+'.json',text);
save('market',sign(20,[...base,a,official]));
save('market-update',sign(21,[...base,b,official]));
save('market-bad',sign(22,[{...a,buyUrl:'http://localhost/'}]));
save('market-suspended',sign(23,base,[a.manifest.id,official.manifest.id]));
