import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;
const E=await import('../web/engine.js'),S=await import('../web/strengths.js');
const f=JSON.parse(await readFile(new URL('./fixtures/jhora-bala-epochs.json',import.meta.url),'utf8'));
for(const item of f.cases)test('JHora bala components across '+item.date,()=>{
 const m=E.createModel({name:'Synthetic strength fixture',...f.location,date:item.date,time:item.time});
 for(const key of ['ayana','drik','nathonnatha','paksha','abda','masa','hora'])for(let i=0;i<7;i++){
  const actual=m.strengths.shadbala[i][key],expected=item[key][i];
  assert.ok(Math.abs(actual-expected)<=.011,`${f.planetOrder[i]} ${key}: ${actual}, JHora ${expected}`);
 }
 for(let i=0;i<7;i++){
  assert.ok(Math.abs(m.strengths.shadbala[i].cheshta-item.pending.cheshta[i])<=.021,f.planetOrder[i]+' classical Cheshta');
  assert.ok(Math.abs(m.strengths.shadbala[i].saptavargaja-item.pending.saptavargaja[i])<=.011,f.planetOrder[i]+' Saptavargaja');
  assert.equal(m.strengths.shadbala[i].drekkana,item.pending.drekkana[i],f.planetOrder[i]+' selected-D3 Drekkana');
 }
 for(const row of m.strengths.shadbala){
  assert.equal(row.cheshtaIncluded,!['Sun','Moon'].includes(row.name));
  const sum=row.sthana+row.kala+row.dig+row.naisargika+row.drik+(row.cheshtaIncluded?row.cheshta:0);
  assert.ok(Math.abs(row.total-sum)<.035,'Luminary Cheshta must not be counted again in Shadbala');
 }
});
test('Venus Cheshta agrees at displayed precision after the art.103 secular coefficient correction',()=>{
 for(const item of f.cases){
  const model=E.createModel({name:'Synthetic Venus check',...f.location,date:item.date,time:item.time});
  assert.equal(model.strengths.shadbala.find(r=>r.name==='Venus').cheshta,item.pending.cheshta[f.planetOrder.indexOf('Venus')]);
 }
});
test('special-aspect curves are continuous and full at their exact aspect points',()=>{
 const special={Mars:[90,180,210],Jupiter:[120,180,240],Saturn:[60,180,270]};
 for(const [p,angles]of Object.entries(special))for(const d of angles)assert.equal(S.aspectVirupas(0,d,p),60,p+' '+d);
 for(const p of ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'])for(let boundary=30;boundary<=300;boundary+=30){
  assert.ok(Math.abs(S.aspectVirupas(0,boundary-.000001,p)-S.aspectVirupas(0,boundary+.000001,p))<.00001,`${p} discontinuity at ${boundary}`);
 }
});
test('the bala sayana reference never changes calculated tropical or sidereal positions',()=>{
 const m=E.createModel({name:'Synthetic recipe fixture',...f.location,date:f.cases[0].date,time:f.cases[0].time});
 const before=JSON.stringify(m.planets);S.calculateStrengths(m);assert.equal(JSON.stringify(m.planets),before);
});
