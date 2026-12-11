import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;
const E=await import('../web/engine.js'),S=await import('../web/strengths.js'),D=await import('../web/dashas.js'),A=await import('../web/annual.js'),C=await import('../web/chakra.js'),R=await import('../web/readings.js'),PDF=await import('../web/report.js');
const profile={name:'Advanced fixture',date:'1992-08-15',time:'06:35',place:'Jaipur, India',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata',gender:'male'};
const m=E.createModel(profile),a=A.calculateAnnual(m,2030,{mode:'sidereal'}),sum=values=>values.reduce((x,y)=>x+y,0);
const near=(actual,expected,tolerance=.03)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} differs from ${expected}`);
function partition(parent){const children=E.subPeriods(parent);assert.ok(children.length);assert.equal(children[0].start,parent.start);assert.equal(children.at(-1).end,parent.end);children.forEach((p,i)=>{assert.ok(p.end>p.start);if(i)assert.equal(p.start,children[i-1].end);});return children;}

test('all six Shadbala components and subcomponents add up in virupas',()=>{
  assert.equal(m.strengths.shadbala.length,7);
  for(const r of m.strengths.shadbala){
    near(r.sthana,sum(['uccha','saptavargaja','ojayugma','kendradi','drekkana'].map(k=>r[k])));
    near(r.kala,sum(['nathonnatha','paksha','tribhaga','abda','masa','vara','hora','ayana','yuddha'].map(k=>r[k])));
    near(r.total,sum(['sthana','dig','kala','naisargika','drik'].map(k=>r[k]))+(r.cheshtaIncluded?r.cheshta:0));
    near(r.rupas,r.total/60,.006);near(r.ratio,r.rupas/r.minimum,.006);
  }
});
test('Uccha, Ishta/Kashta, natural strength and weighted divisional bounds',()=>{
  const exact=E.createModel(profile,{longitudes:{Sun:10,Moon:33,Mars:298,Mercury:165,Jupiter:95,Venus:357,Saturn:200}});
  exact.strengths.shadbala.forEach(r=>near(r.uccha,60,.001));near(m.strengths.shadbala.find(r=>r.name==='Sun').naisargika,60,.001);
  for(const row of m.strengths.ishtaKashta){near(row.ishta,Math.sqrt(row.uccha*Math.min(60,row.cheshta)));near(row.kashta,Math.sqrt((60-row.uccha)*(60-Math.min(60,row.cheshta))));}
  for(const row of m.strengths.vimsopaka)for(const field of ['shadvarga','saptavarga','dasavarga','shodasavarga'])assert.ok(row[field]>=0&&row[field]<=20);
});
test('JHora lunar Paksha uses the larger phase share and remains continuous',()=>{
  const make=lon=>E.createModel(profile,{longitudes:{Sun:0,Moon:lon}}).strengths.shadbala.find(r=>r.name==='Moon').paksha;
  near(make(0),120,.001);near(make(90),60,.001);near(make(180),120,.001);near(make(179.9),make(180.1),.001);
});
test('classical BAV totals and the SAV 337 invariant survive chart relocation',()=>{
  const expected={Sun:48,Moon:49,Mars:39,Mercury:54,Jupiter:56,Venus:52,Saturn:39};
  for(const model of [m,E.createModel({...profile,time:'17:40',lat:51.5072,lon:-.1276,tz:'Europe/London'})]){
    const av=S.calculateAshtakavarga(model);assert.deepEqual(av.totals,expected);assert.equal(sum(av.sav),337);
    for(const planet of E.PLANETS.slice(0,7))for(let i=0;i<12;i++)assert.equal(av.bav[planet][i],sum(Object.values(av.prastara[planet]).map(row=>row[i])));
  }
});
test('strengths are calculated from birth data and authoritative fields remain final',()=>{
  const changed=E.createModel({...profile,time:'18:35'});assert.notEqual(changed.strengths.shadbala[0].dig,m.strengths.shadbala[0].dig);
  const manual=E.createModel(profile,E.validateOverrides({strengths:{shadbala:[{name:'Sun',rupas:3.5}],bhava:[{name:'House 1',value:123}]},ashtakavarga:{sav:[],bav:{Sun:Array(12).fill(1)}}}));
  assert.equal(manual.strengths.shadbala[0].rupas,3.5);assert.equal(manual.strengths.shadbala[0].total,210);assert.equal(manual.strengths.shadbala[0].ratio,.7);assert.equal(manual.strengths.bhava[0].total,123);assert.deepEqual(manual.ashtakavarga.bav.Sun,Array(12).fill(1));assert.equal(manual.ashtakavarga.sav.length,12);
});
test('the 36-system catalogue has 32 natal systems with their own MD/AD/PD weights',()=>{
  assert.equal(D.DASHA_CATALOG.length,36);assert.equal(new Set(D.DASHA_CATALOG.map(s=>s.id)).size,36);assert.equal(Object.keys(m.dashas).length,32);
  for(const meta of D.DASHA_CATALOG.filter(s=>s.category!=='annual')){const periods=m.dashas[meta.id];assert.ok(periods.length,meta.id);periods.forEach((p,i)=>{assert.ok(Number.isFinite(p.start)&&p.end>p.start,meta.id);if(i)assert.equal(p.start,periods[i-1].end,meta.id);});const children=partition(periods[0]);partition(children[0]);}
  assert.equal(partition(m.dashas.yogini[0]).length,8);assert.equal(partition(m.dashas.chara[0]).length,12);
  for(const child of partition(m.dashas.chara[0]))near((child.clock.endYear-child.clock.startYear)/(m.dashas.chara[0].clock.endYear-m.dashas.chara[0].clock.startYear),1/12,1e-8);
});
test('Vimshottari and Yogini birth seeds retain independently known balances',()=>{
  const n=E.createModel(profile,{longitudes:{Moon:0}});assert.equal(n.dashas.vimshottari[0].lord,'Ketu');assert.equal(n.dashas.vimshottari[0].start,+new Date(n.birth));near(n.dashas.vimshottari[0].clock.endYear-n.dashas.vimshottari[0].clock.startYear,7,1e-8);assert.equal(n.dashas.yogini[0].lord,'Mars');
  const half=E.createModel(profile,{longitudes:{Moon:20/3}});near(-half.dashas.vimshottari[0].clock.startYear,3.5,1e-8);
});
test('conditional dashas expose their condition without hiding comparison periods',()=>{
  assert.equal(m.conditionals.length,9);const e=D.systemEligibility(m,'shodashottari');assert.equal(e.conditional,true);assert.equal(typeof e.applicable,'boolean');assert.ok(m.dashas.shodashottari.length);
  const blank=E.createModel(profile,E.validateOverrides(E.sampleImport()));assert.ok(blank.dashas.narayana.length);assert.ok(blank.dashas.yogini.length);
});
test('solar returns converge for requested ancient, modern and distant years',()=>{
  for(const year of [1,1600,2026,2030,2500,9998]){const r=A.solarReturn(m,year,'sidereal');assert.ok(r.errorDegrees<1e-5);const actual=E.siderealLongitude('Sun',new Date(r.instant));near(E.angleDiff(actual,m.planets.Sun.longitude),0,1e-5);}
  near((a.end-a.start)/E.DAY,365.26,.1);assert.equal(new Date(a.start).getUTCFullYear(),2030);
});
test('annual relocation changes houses and strengths while preserving return instant',()=>{
  const moved=A.calculateAnnual(m,2030,{place:'London',lat:51.5072,lon:-.1276,tz:'Europe/London',mode:'sidereal'});
  assert.equal(moved.start,a.start);assert.notEqual(moved.model.planets.Ascendant.longitude,a.model.planets.Ascendant.longitude);assert.notEqual(moved.model.strengths.shadbala[0].dig,a.model.strengths.shadbala[0].dig);
  const tropical=A.calculateAnnual(m,2030,{mode:'tropical'});near(E.angleDiff(E.tropicalLongitude('Sun',new Date(tropical.start)),E.tropicalLongitude('Sun',m.birth)),0,1e-5);assert.notEqual(tropical.start,a.start);
});
test('annual points, arudhas, vargas, Sahams and strengths belong to the annual chart',()=>{
  assert.equal(Object.keys(a.model.vargas).length,18);assert.equal(a.sahams.length,36);assert.equal(a.model.kpCusps.length,12);assert.equal(a.model.strengths.bhava.length,12);
  for(const key of ['Maandi','Gulika','Mrityu','Yama Ghantaka'])assert.ok(Number.isFinite(a.model.upagrahas[key]));
  for(const key of ['Vighati','Varnada','Hora','Bhava','Ghatika'])assert.ok(Number.isFinite(a.model.specials[key]));
  assert.notEqual(a.model.upagrahas.Maandi,m.upagrahas.Maandi);assert.notEqual(a.model.strengths.shadbala[0].rupas,m.strengths.shadbala[0].rupas);
  assert.equal(a.model.points.vargaPoints[1].arudhas.AL,a.model.arudhas.AL);assert.ok(a.maraka.lords.length);assert.equal(a.model.pachakadi.length,28);
});
test('annual dashas cover the return interval and retain full balanced parents for subdivisions',()=>{
  assert.equal(Object.keys(a.dashas).length,4);
  for(const periods of Object.values(a.dashas)){assert.ok(periods[0].start<=a.start);assert.ok(periods.at(-1).end>=a.end-2);periods.forEach((p,i)=>{assert.ok(p.end>p.start);if(i)assert.equal(p.start,periods[i-1].end);partition(p);});}
  const rohini=E.createModel({...profile,date:'1977-08-15',calculation:{annualDashaSeed:'progressed-natal'}},{longitudes:{Moon:45}}),annual=A.calculateAnnual(rohini,2026);assert.equal(annual.dashas.mudda[0].lord,'Saturn');
});
test('annual year entry supports ranges, deduplication, validation and supplied values',()=>{
  assert.deepEqual(A.parseAnnualYears('2032, 2026; 2030-2032'),[2026,2030,2031,2032]);assert.throws(()=>A.parseAnnualYears('year 2026'));assert.throws(()=>A.parseAnnualYears('0'));assert.throws(()=>A.parseAnnualYears('9999'));assert.throws(()=>A.parseAnnualYears('1900-2200'));
  const supplied=E.createModel(profile,E.validateOverrides({annual:{year:2500,vargas:{9:{Moon:0}},specialLagnas:{Vighati:10}}}));const year=A.calculateAnnual(supplied,2500);assert.equal(year.model.vargas[9].signs.Moon,0);assert.equal(year.model.specials.Vighati,10);const natalSign=E.createModel(profile,{vargas:{1:{Ascendant:0}}});assert.equal(E.signOf(A.calculateAnnual(natalSign,2030).muntha),2);assert.notEqual(A.calculateAnnual(supplied,2501).model.specials.Vighati,10);
});
test('Sarvatobhadra has 81 cells, 28 stars, 12 signs and known Ashwini/Krittika Vedhas',()=>{
  const model={...a.model,planets:{...a.model.planets,Sun:{...a.model.planets.Sun,longitude:0,nakshatraName:'Ashwini'},Moon:{...a.model.planets.Moon,longitude:28,nakshatraName:'Krittika'}}},c=C.chakraData({...a,model});
  assert.equal(c.cells.length,81);assert.equal(c.cells.filter(x=>x.kind==='star').length,28);assert.equal(c.cells.filter(x=>x.kind==='sign').length,12);
  assert.deepEqual(c.vedhas.find(x=>x.point==='Sun'),{point:'Sun',star:'Ashwini',forward:'Rohini',opposite:'Purva Phalguni',backward:'Jyeshtha'});
  assert.deepEqual(c.vedhas.find(x=>x.point==='Moon'),{point:'Moon',star:'Krittika',forward:'Vishakha',opposite:'Shravana',backward:'Bharani'});
  assert.equal(C.chakraStar({longitude:278,nakshatraName:'Uttara Ashadha'}),'Abhijit');assert.ok(C.chakraSVG(c).includes('viewBox="0 0 900 900"'));
});
test('complete reports include every selected annual year, strengths, dashas and actual chakra',()=>{
  const cfg={widgets:['strengths','ashtakavarga','kp','special','dashas','annual','jaimini'],charts:E.VARGAS.map(v=>v.id),systems:[],annualYears:[2026,2030],dashaScope:'all',years:5};
  const sections=R.reportSections(m,cfg,'2026-12-09');
  assert.equal(sections.filter(s=>s.id.startsWith('dasha-')&&s.id!=='dasha-catalogue').length,32);
  for(const year of cfg.annualYears){assert.equal(sections.filter(s=>s.id.startsWith(`annual-${year}-`)&&s.chart).length,18);assert.equal(sections.filter(s=>s.id.startsWith(`annual-${year}-dasha-`)).length,4);assert.ok(sections.find(s=>s.id===`annual-${year}-sbc`).chakra);assert.ok(sections.find(s=>s.id===`annual-${year}-points`).rows.some(row=>row[0]==='Maandi'));}
  assert.ok(!JSON.stringify(sections).includes('undefined'));const html=PDF.reportHTML(m,sections,cfg,'2026-12-09');assert.ok(html.includes('Sarvatobhadra Chakra</title>'));assert.ok(html.includes('Shadbala'));assert.ok(html.includes('Vighati'));
});
test('polar sunrise gaps remain explicit while supplied time-derived points are accepted',()=>{
  const polar=E.createModel({...profile,date:'2026-06-21',lat:78,lon:15,tz:'Arctic/Longyearbyen'});assert.equal(polar.points.solar.available,false);assert.equal(polar.kpCusps.length,0);assert.ok(E.coverage(polar).missing.some(x=>x.name==='Shadbala'));assert.equal(polar.strengths.shadbala[0].total,null);
  const manual=E.createModel({...polar.profile},{specialLagnas:{Vighati:30},upagrahas:{Maandi:40}});assert.equal(manual.specials.Vighati,30);assert.equal(manual.upagrahas.Maandi,40);assert.equal(manual.points.events.Maandi,undefined);const polarAnnual=A.calculateAnnual(polar,2026);assert.equal(polarAnnual.sahams.length,0);assert.equal(polarAnnual.varshesh,'Unavailable');
});
