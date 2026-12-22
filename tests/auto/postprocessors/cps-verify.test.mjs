import assert from 'node:assert/strict';
import {test} from 'node:test';
import {verifyCpsOutput} from '../../../src/postprocessors/cps-verify.js';
import {customMotion,customRotaryEntries,customRotarySample} from '../../../src/postprocessors/custom-motion.js';
import {genericProfile} from '../../../src/postprocessors/custom-profiles.js';
import {previewCustom} from '../../../src/postprocessors/custom-program.js';

const values={tool:1,workOffset:'G54',safeZ:8,rpm:12000,diameter:4,programNumber:1001};
const retract={type:'retract',z:8};
const section={values,events:[
 retract,{type:'rapid',x:5,y:6},{type:'linear',z:-2,feed:120},
 {type:'ramp',x:10,y:6,z:-3,feed:360},
 {type:'ccw',x:6,y:10,z:-3,i:-4,j:0,feed:360,plane:'xy'},
 {type:'linear',x:6,y:11,z:-3,feed:320},retract
]};
const header=['%','O1001','G21 G90 G94 G17 G40 G49 G80','G54 G64','M5'];
const moves=['G0 Z8','G00 X5. Y6','S12000 M03','G1 Z-2 F120','X10 Z-3 F360','G03 X6Y10I-4','G1 Y11 F320','G0 Z8'];
const end=['M5','M30','%'];
const code=[...header,...moves,...end];
const bad=(lines,sections=[section],opts)=>assert.throws(()=>verifyCpsOutput(lines,sections,opts),/^Error: CPS · /);
const swap=(from,to,input=code)=>input.flatMap(s=>s===from?to:s);

test('CPS verification · modal XY suppression is valid only directly above the same point at safe Z',()=>{
 const first=section.events.slice(0,3);
 const replay={values,events:[...first,retract,{type:'rapid',x:5,y:6},first[2],retract]};
 const compressed=[...header,...moves.slice(0,4),'G0 Z8',moves[3],'G0 Z8',...end];
 verifyCpsOutput(compressed,[replay]);
 const moved=structuredClone(replay);moved.events[4].x=5.001;
 bad(compressed,[moved]);
 bad([...header,...moves.slice(0,4),moves[3],'G0 Z8',...end],[replay]);
 const lower=structuredClone(replay);lower.events[3]={type:'rapid',z:7};
 bad([...header,...moves.slice(0,4),'G0 Z7',moves[3],'G0 Z8',...end],[lower]);
});

test('CPS verification · parses the actual program, including modal omissions, comments, N words and incremental I/J',()=>{
 const lines=code.map((s,i)=>i>1&&i<code.length-1?'N'+i+' '+s+' (ok)':s);
 verifyCpsOutput(lines,[section]);
 verifyCpsOutput(['; stock ready',...swap(moves[1],'G0\tX5 Y6 ; position')],[section]);
 const copy=structuredClone(section);
 copy.events[4].helical=true;copy.events[4].z=-4;
 const helix=swap(moves[5],moves[5]+' Z-4',swap(moves[6],moves[6]+' Z-3'));
 verifyCpsOutput(helix,[copy]);
 bad(helix,[section]);bad(code,[copy]);
 for(const [from,to] of [
  [moves[1],'G0 X6 Y5'],[moves[1],'G0 X5 Y6 Z7'],[moves[2],'S12001 M3'],[moves[2],'S12000 M4'],
  [moves[3],'G0 Z-2'],[moves[3],'G1 Z-2'],[moves[4],'X10 Z-3 F360.001'],
  [moves[5],'G2 X6Y10I-4'],[moves[5],'G03 X6Y10I-4.00001'],[moves[5],'G03 X6Y10R4'],
  [moves[6],'Y11 F320'],[moves[6],[moves[6],moves[6]]],[moves[7],[]],[moves[7],'G0 Z7'],
  [header[2],'G21 G94'],[header[2],'G90'],[header[3],'G55'],['M5',[]],['M30',[]]
 ])bad(swap(from,to));
});

test('CPS verification · rejects hidden, truncated, unmodelled or ambiguous controller commands',()=>{
 for(const word of ['G53 G0 Z8','G28','G20','G90.1','G91','G92 Z0','G18','G41','G43 H1','G10 L2 P1 X0',
  'G64 P2','G81','G0 G1 Z8','M8','M98 P1','M6 T1','M0','M3 M5','M3 S12000 M30','M00 (T1)',
  'T2','M30','%','/G0 Z8','G0 Z8 X1 X0','G0 Z8 (A) G1 X1','; M30','(x)\nG1X50','(x) M6 (y)',
  '(DEBUG,#1)','((text))','(x\u0000)','G0Z[8]','G0 Z8e0','G00 Z8.0.0','G1.5','GG21','G0 #100','N-1 G90',
  'Z8'.repeat(600),null,42]){
  bad([...header,word,...moves,...end]);
 }
 bad([...code,'M3']);bad([...code,'G0Z10']);bad(code.slice(1));bad(code.slice(0,-1));
 bad(swap(moves[0],'G0 G80 Z8'));bad(['; G + 1 X - 3',...code]);
 bad(code,[section,undefined]);bad(code,[{...section,events:[...section.events.slice(0,-1),{type:'rapid',z:8}]}]);
 bad(swap(moves[4],['M5','S12000 M3',moves[4]]));
 bad(swap(moves[4],['G4 P10',moves[4]]));
});

test('CPS verification · checks exact-stop windows and individual drilling dwells in the selected units',()=>{
 const hybrid={...section,exact:true,events:[...section.events.slice(0,3),{type:'exactOff'},section.events[3],
  {type:'exactOn'},...section.events.slice(4)]};
 const hybridCode=swap(moves[4],['G64',moves[4],'G61'],swap(header[3],'G54 G61'));
 verifyCpsOutput(hybridCode,[hybrid]);
 bad(swap('G61',[],hybridCode),[hybrid]);bad(code,[hybrid]);bad(swap('G64',[],hybridCode),[hybrid]);
 const drill={values,events:[...section.events.slice(0,3),{type:'dwell',dwell:.25},retract]};
 const drilled=[...header,...moves.slice(0,3),'G04 P1500',moves[3],'G4 P250',moves[7],...end];
 const options={dwellUnit:'ms',spinDelay:1.5};
 verifyCpsOutput(drilled,[drill],options);
 for(const [from,to] of [['G04 P1500',[]],['G04 P1500','G4 P1499'],['G4 P250','G4 P251'],['G4 P250',[]]])
  bad(swap(from,to,drilled),[drill],options);
 bad(drilled,[drill],{dwellUnit:'s'});
});

test('CPS verification · checks T/M6 or manual tool pauses only between complete safe sections',()=>{
 const next={...section,values:{...values,tool:2,rpm:15000}};
 const sections=[section,next];
 for(const toolMode of ['manual','automatic']){
  const opts={toolMode},command=toolMode==='manual'?'M00':'M6';
  const lines=[...header,'T1',command,...moves,'M5','T2 '+command,...swap(moves[2],'S15000 M3',moves),...end];
  verifyCpsOutput(lines,sections,opts);
  for(const [from,to] of [['T1','T5'],['T2 '+command,[]],['T2 '+command,'T2 M3'],
   ['S15000 M3','S12000 M3'],['M5',[]],[moves[7],['T2 '+command,moves[7]]]])bad(swap(from,to,lines),sections,opts);
  bad(lines,sections,{toolMode:'single'});
 }
 verifyCpsOutput([...header,'T1',...moves,...moves.filter(s=>s!==moves[2]),...end],[section,section]);
 bad([...header,...moves,...moves,...end],sections);
});

test('CPS verification · setup pause after spindle stop is separate from tool selection and WCS change',()=>{
 for(const workOffset of ['G54','G55']){
  const sections=[section,{...section,setupChange:true,values:{...values,workOffset}}];
  const joined=(...boundary)=>[...header,...moves,...boundary,...moves,...end];
  verifyCpsOutput(joined('M5','M0',workOffset),sections);
  bad(joined('M0','M5',workOffset),sections);
  bad(joined('M5',workOffset,'M0'),sections);
  bad(joined('M5',workOffset),sections);
  if(workOffset==='G55')bad(joined('M5','M0'),sections);
 }
});

for(const kind of ['indexed','simultaneous'])test('CPS verification · confirms native '+kind+' events and refuses drift, unsafe indexing and feed changes',()=>{
 const p={...genericProfile(),indexed:true,simultaneous:true,inverseTime:true};
 const [{result}]=customRotaryEntries(customRotarySample(kind),p);
 const events=[...customMotion(result,p,{inProgram:true})];
 const sections=[{values:{...values,safeZ:16,rpm:10000},rotary:true,exact:true,events}];
 const lines=previewCustom(p,kind).trim().split('\n');
 verifyCpsOutput(lines,sections,p);
 const index=lines.find(s=>s.includes('G1 A'));
 for(const [from,to] of [['G4 P0',[]],[index,index.replace('A','A1')],[index,['S10000 M3',index]],
  ['G61','G64'],[index,index.replace('G1','G0')]])bad(swap(from,to,lines),sections,p);
 if(kind==='simultaneous'){
  const cut=lines.find(s=>s.includes('F12.345678'));
  verifyCpsOutput(swap(cut,cut.replace('A65.00000','A65.000005'),lines),sections,p);
  bad(swap(cut,cut.replace('A65.00000','A65.000006'),lines),sections,p);
  for(const [from,to] of [['G93',[]],['G94',[]],[cut,cut.replace('F12.345678','F12.345679')],
   [cut,cut.replace('F12.345678','')]])bad(swap(from,to,lines),sections,p);
 }
});
