import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;
const E=await import('../web/engine.js'),A=await import('../web/annual.js');
const fixture=JSON.parse(await readFile(new URL('./fixtures/jhora-annual.json',import.meta.url)));
for(const c of fixture.cases){
 const n=E.createModel({name:'Synthetic annual regression',...fixture.location,date:c.date,time:c.time}),a=A.calculateAnnual(n,c.year);
 test(`JHora annual D7, D10 and D16: ${c.date}, return ${c.year}`,()=>{
  assert.ok(Math.abs(a.start-Date.parse(c.returnUTC))<1000,'Independently captured rounded return time');
  for(const division of [7,10,16])for(const [i,p]of fixture.order.entries())assert.equal(E.SIGN_SHORT[a.model.vargas[division].signs[p]],c['d'+division][i],`D${division} ${p}`);
  assert.deepEqual(n.overrides,{});assert.deepEqual(a.model.overrides,{});
 });
 test(`JHora annual Panchavargiya and all 36 Sahams: ${c.date}, return ${c.year}`,()=>{
  assert.deepEqual(a.model.strengths.pancha.map(r=>r.score),c.pancha);
  assert.equal(a.sahams.length,c.sahams.length);
  for(const [name,sign,d,m,s]of c.sahams){
   const row=a.sahams.find(r=>r.name===name),expected=E.SIGN_SHORT.indexOf(sign)*30+d+m/60+s/3600;
   assert.ok(Math.abs(E.angleDiff(row.longitude,expected))*3600<2,`${name}: ${E.longitudeText(row.longitude)} vs JHora ${sign} ${d}:${m}:${s}`);
  }
 });
 if(c.mudda)test(`JHora annual Moon seed and Mudda balance: ${c.date}, return ${c.year}`,()=>{
  for(const [i,[lord,start,end]]of c.mudda.entries()){
   const p=a.dashas.mudda[i];assert.equal(p.lord,lord);
   // Known unresolved solar-clock residual, measured separately from correct
   // seed/balance handling. Do not describe these timestamps as second-exact.
   assert.ok(Math.abs(p.start-Date.parse(start))<90000,`${lord} start residual`);
   assert.ok(Math.abs(p.end-Date.parse(end))<90000,`${lord} end residual`);
  }
  assert.ok(a.dashas.mudda[0].start<a.start);
  const ad=E.subPeriods(a.dashas.mudda[0]);assert.equal(ad[0].start,a.dashas.mudda[0].start);
  assert.ok(ad.some(p=>p.start<a.start&&p.end>a.start),'The running AD must retain the elapsed MD balance');
  const progressed=A.calculateAnnual(E.createModel({...n.profile,calculation:{annualDashaSeed:'progressed-natal'}}),c.year);
  assert.notEqual(progressed.dashas.mudda[0].lord,a.dashas.mudda[0].lord);
 });
 if(c.patyayini)test(`JHora Patyayini order and measured timing bounds: ${c.date}, return ${c.year}`,()=>{
  for(const [i,[lord,start,end]]of c.patyayini.entries()){
   const p=a.dashas.patyayini[i];assert.equal(p.lord,lord);
   // Patyayini amplifies the sub-arcsecond Ascendant residual. Five minutes
   // is a documented regression bound here, not a claim of exact parity.
   assert.ok(Math.abs(p.start-Date.parse(start))<300000,`${lord} start residual`);
   assert.ok(Math.abs(p.end-Date.parse(end))<300000,`${lord} end residual`);
  }
 });
 if(c.narayanaYears)test(`JHora Varsha Narayana order, first durations and complementary cycle: ${c.date}, return ${c.year}`,()=>{
  const rows=a.dashas.varsha_narayana,first=rows.filter(r=>r.cycle===1),second=rows.filter(r=>r.cycle===2);
  assert.deepEqual(first.map(p=>p.lord),c.narayanaOrder);
  assert.deepEqual(first.map(p=>p.weights[p.lord]),c.narayanaYears);
  for(const p of second)assert.equal(p.weights[p.lord],12-c.narayanaYears[c.narayanaOrder.indexOf(p.lord)]);
 });
}
test('Varshesh follows PVR textbook example 120: a friendly candidate precedes stronger inimical candidates',()=>{
 // PVR, Vedic Astrology: An Integrated Approach, pp.380-381. Capricorn annual
 // Lagna, night chart; natal Leo, Muntha Taurus; Mars in Pisces is the sole
 // friendly candidate. Sun is neutral; Venus/Jupiter/Saturn are inimical.
 const signs={Ascendant:9,Sun:10,Moon:11,Mars:11,Mercury:10,Jupiter:0,Venus:9,Saturn:0};
 const model={vargas:{1:{signs}},points:{solar:{available:true,isDay:false}},strengths:{pancha:E.PLANETS.slice(0,7).map(name=>({name,score:name==='Mars'?6:18}))}};
 const result=A.annualVarshesh({vargas:{1:{signs:{Ascendant:4}}}},model,30);
 assert.equal(result.varshesh,'Mars');assert.equal(result.candidates.find(r=>r.role==='Trirashi lord').planet,'Mars');
 assert.equal(result.varsheshReason,'Strongest friendly-aspecting candidate');
});
