import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
import {parasaraPhala,planetaryWarBala,shadbalaTotals,drekkanaBala,calculateVimsopaka} from '../web/strengths.js';
import {createModel,PLANETS} from '../web/engine.js';
import {reportSections} from '../web/readings.js';
import {calculateAnnual} from '../web/annual.js';
globalThis.Astronomy=Astronomy;
const profile={name:'Synthetic strength detail fixture',date:'1992-08-15',time:'06:35:00',place:'Jaipur',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata'};

test('nodal Vimsopaka uses the declared per-varga friendship without awarding automatic nodal ownership',()=>{
 const signs={Sun:0,Moon:1,Mars:0,Mercury:3,Jupiter:4,Venus:5,Saturn:11,Rahu:10,Ketu:7};
 const model={vargas:Object.fromEntries([1,2,3,4,7,9,10,12,16,20,24,27,30,40,45,60].map(id=>[id,{signs:{...signs}}]))};
 const rows=calculateVimsopaka(model);assert.equal(rows.length,9);
 for(const key of ['shadvarga','saptavarga','dasavarga','shodasavarga']){
  assert.equal(rows.find(r=>r.name==='Rahu')[key],18,'Aquarius is evaluated through Saturn, not an own-sign twenty');
  assert.equal(rows.find(r=>r.name==='Ketu')[key],5,'Scorpio is evaluated through Mars');
  assert.equal(rows.find(r=>r.name==='Rahu')[key+'Percent'],90);
 }
 for(const varga of Object.values(model.vargas)){varga.signs.Rahu=2;varga.signs.Ketu=2;}
 assert.equal(calculateVimsopaka(model).find(r=>r.name==='Ketu').shadvarga,15,'Mercury is neutral and temporarily friendly');
 const before=calculateVimsopaka(model),altered={vargas:{...model.vargas,60:{signs:{...model.vargas[60].signs,Rahu:10}}}},after=calculateVimsopaka(altered);
 assert.equal(after[7].shadvarga,before[7].shadvarga);assert.equal(after[7].saptavarga,before[7].saptavarga);
 assert.equal(after[7].dasavarga-before[7].dasavarga,.75);assert.ok(Math.abs(after[7].shodasavarga-before[7].shodasavarga-.6)<1e-9);
});

test('Parasara rays use the doubled display scale and remain distinct from Raman phala',()=>{
 assert.deepEqual(parasaraPhala(30,50),{ucchaRashmi:8,cheshtaRashmi:12,subhaRashmi:5,asubhaRashmi:3,ishta:40,kashta:20});
 assert.deepEqual(parasaraPhala(0,0),{ucchaRashmi:2,cheshtaRashmi:2,subhaRashmi:1,asubhaRashmi:7,ishta:0,kashta:60});
 assert.deepEqual(parasaraPhala(60,60),{ucchaRashmi:14,cheshtaRashmi:14,subhaRashmi:7,asubhaRashmi:1,ishta:60,kashta:0});
 assert.equal(parasaraPhala(null,50),null);
 const m=createModel(profile);
 assert.equal(m.strengths.parasara.length,7);
 assert.ok(m.strengths.parasara.some((r,i)=>r.ishta!==m.strengths.ishtaKashta[i].ishta));
 for(const r of m.strengths.parasara){assert.ok(Math.abs(r.ishta+r.kashta-60)<.011);assert.ok(Math.abs(r.subhaRashmi+r.asubhaRashmi-8)<.011);}
});

test('strength percentages and downstream totals retain unrounded component precision',()=>{
 const row={name:'Mars',sthana:100.004,dig:10.004,nathonnatha:1.004,paksha:2.004,tribhaga:0,abda:0,masa:0,vara:0,hora:0,ayana:3.004,yuddha:0,cheshta:4.004,naisargika:17.14,drik:-1.004,minimum:5};
 const r=shadbalaTotals(row,true);
 assert.ok(Math.abs(r.total-136.16)<1e-9);
 assert.ok(Math.abs(r.percentage-45.38666666666667)<1e-9);
 assert.equal(shadbalaTotals({...row,name:'Sun'},true).cheshtaIncluded,false);
 assert.equal(shadbalaTotals({...row,yuddha:null},true).total,null);
 assert.equal(shadbalaTotals(row,false).total,null);
});

test('Raman war uses lower longitude, every pre-Ayana factor and the disc denominator',()=>{
 const base={dig:20,nathonnatha:10,paksha:10,tribhaga:0,abda:15,masa:30,vara:45,hora:60};
 const rows=[{name:'Mars',sthana:100,...base},{name:'Mercury',sthana:90,dig:30,nathonnatha:40,paksha:10,tribhaga:0,abda:0,masa:0,vara:0,hora:60},{name:'Sun',sthana:500,...base}];
 const positions={Mars:{longitude:200},Mercury:{longitude:200.5},Sun:{longitude:200.3}};
 const r=planetaryWarBala(rows,positions);
 assert.equal(r.pairs.length,1);assert.equal(r.pairs[0].winner,'Mars');assert.equal(r.pairs[0].prewarFirst,290);assert.equal(r.pairs[0].prewarSecond,230);
 assert.ok(Math.abs(r.balas.Mars-60/2.8)<1e-9);assert.equal(r.balas.Mercury,-r.balas.Mars);assert.equal(r.balas.Sun,0);
 assert.equal(planetaryWarBala(rows,{...positions,Mercury:{longitude:201}}).pairs.length,0,'exactly one degree is outside war');
 const tie=planetaryWarBala(rows,{...positions,Mercury:{longitude:200}});assert.equal(tie.balas.Mars,null);assert.equal(tie.balas.Mercury,null);
 const absent=planetaryWarBala(rows.map(r=>({...r,hora:null})),positions);assert.equal(absent.pairs[0].transfer,null);
});

test('traditional D3 sign relationships preserve the published ten-degree Drekkana rule',()=>{
 for(const name of PLANETS.slice(0,7))for(let sign=0;sign<12;sign++)for(const degree of [0,9.999999,10,19.999999,20,29.999999]){
  const longitude=sign*30+degree,d3=(sign+4*Math.floor(degree/10))%12;
  assert.equal(drekkanaBala(name,longitude,d3),drekkanaBala(name,longitude));
 }
});

test('Parasara data is recomputed for annual instants and included in data-only report exports',()=>{
 const n=createModel(profile),a=calculateAnnual(n,2026);
 assert.notDeepEqual(a.model.strengths.parasara,n.strengths.parasara);
 const sections=reportSections(n,{widgets:['strengths','annual'],annualYears:[2026],charts:[],systems:[]},'2026-12-12');
 assert.equal(sections.find(s=>s.id==='strength-parasara').rows.length,7);
 assert.equal(sections.find(s=>s.id==='annual-2026-parasara').rows.length,7);
});
