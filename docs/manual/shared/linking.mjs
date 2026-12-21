// Localized additions to the existing operation pages. Use the app's actual
// field labels and one set of measurements for all manual editions.
import {translateText} from '../../../src/i18n/i18n.js';
import {linkingCopy} from './linking-copy.mjs';

export function linkingSections(language,chapters){
 const c=linkingCopy[language],ui=key=>translateText(key,language);
 const label=(...keys)=>'<strong>'+keys.map(ui).join(' → ')+'</strong>';
 const decimal=(v,digits)=>v.toLocaleString(language,{minimumFractionDigits:digits,maximumFractionDigits:digits});
 const pair=(a,b,d=0)=>decimal(a,d)+' → '+decimal(b,d);
 const heading=(id,title)=>'<h2 id="'+id+'">'+title+'</h2>';
 const note=body=>'<p>'+body+'</p>';
 const picture=id=>'{{screenshot:'+id+'}}';
 const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const controls=label('Ligações','Personalizar entrada e saída');
 const shared='<a href="#operacoes-ligacoes">'+c.guide+'</a>';
 const operationLink=id=>'<a href="#'+id+'-entrada-saida">'+chapters.find(chapter=>chapter.id===id).title+'</a>';
 const finish='<a href="#operacoes-entre-passadas">'+ui('Entre passadas')+'</a>';
 const section=(id,body,shot,finishing=false)=>heading(id+'-entrada-saida',ui('Ligações'))+
   note(controls+' · '+shared+(finishing?' · '+finish:''))+note(body)+picture(shot);
 const order=note(label('Passadas','Ordem de usinagem'))+table([c.order,c.use],[
  [ui('Por cavidade'),c.byPocket],[ui('Por camada'),c.byLayer]
 ])+note(c.common);
 const example=note(c.machine);
 const options=heading('operacoes-ligacoes',c.guide)+
   note(['gravacao-linha','contorno-externo','desbaste-2d','adaptativo-2d','adaptativo-3d'].map(operationLink).join(' · '))+
   '<ol><li>'+c.select+'</li><li>'+controls+'. '+c.enable+'</li><li>'+label('Marcar entrada')+' / '+label('Marcar saída')+'. '+c.mark+'</li><li>'+c.check+'</li></ol>'+
   table([ui('Prioridade'),c.result],['Automática','Preferencial','Obrigatória'].map((key,i)=>[ui(key),c.priority[i]]))+
   heading('operacoes-forma-ligacao',c.shape)+note(c.shapeIntro)+
   table([c.setting,c.effect],['Tangente · mm','Raio horizontal · mm','Ângulo do arco · °','Lado do arco','Raio vertical · mm'].map((key,i)=>[ui(key),c.dimensions[i]]))+
   note(label('Usar as mesmas medidas na saída')+'. '+c.match)+
   heading('operacoes-entre-passadas',ui('Entre passadas'))+note(c.fine)+
   table([c.setting,c.effect],[
    [ui('Otimizar transferências'),c.transfer],[ui('Unir trechos próximos'),c.join],
    [ui('Acompanhar a inclinação da superfície'),c.slope]
   ])+note(c.guard)+
   note(['paralelo-3d','contorno-3d-z','crista-constante'].map(operationLink).join(' · '));
 return {
  operacoes:options,
  'desbaste-2d':section('desbaste-2d',c.pockets,'links-pockets')+note(c.pocketAxis)+note(c.pocketOrder)+note(operationLink('adaptativo-2d')),
  'adaptativo-2d':section('adaptativo-2d',c.adaptive,'links-adaptive'),
  'adaptativo-3d':section('adaptativo-3d',c.rough,'links-roughing')+heading('adaptativo-3d-ordem',ui('Ordem de usinagem'))+order,
  'gravacao-linha':section('gravacao-linha',c.trace,'links-trace')+note(c.slot),
  'contorno-externo':section('contorno-externo',c.profile,'links-profile')+note(c.slot),
  'contorno-3d-z':section('contorno-3d-z',c.level,'links-z',true),
  'paralelo-3d':section('paralelo-3d',c.parallel,'parallel-links-before',true)+
    note(label('Entre passadas','Unir trechos próximos')+'. '+c.turn)+picture('parallel-links-after')+
    heading('paralelo-3d-comparacao',c.compare)+example+note(c.saving)+
    table([c.part,c.retracts,c.cycle,c.percent],[
     [c.two,pair(103,8),'13:32 → 08:23',decimal(38.1,1)+'%'],
     [c.relief,pair(8,5),'05:59 → 05:58',decimal(.3,1)+'%']
    ])+note(c.interpret),
  'crista-constante':section('crista-constante',c.scallop,'links-scallop',true)+
    heading('crista-constante-reforco',ui('Reforçar cobertura'))+
    note(label('Passadas','Reforçar cobertura')+'. '+c.refine)+picture('scallop-refine-before')+
    note(c.audit)+picture('scallop-refine-after')+note(c.missing)+
    heading('crista-constante-comparacao',c.compare)+example+
    table([c.part,c.target,c.passes,c.covered,c.inTarget,c.cycle],[
     [c.two,decimal(.05,2)+' mm',2,decimal(107789,0)+' / '+decimal(107789,0),pair(91342,94285),'14:21 → 14:56'],
     [c.relief,decimal(.10,2)+' mm',22,decimal(31806,0)+' / '+decimal(36040,0),pair(22119,25298),'03:16 → 04:28']
    ])+note(c.p95)+note(c.save)
 };
}
