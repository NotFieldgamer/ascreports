import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;
const E=await import('../web/engine.js'),A=await import('../web/annual.js'),G=await import('../web/gochar.js'),C=await import('../web/calculations.js'),R=await import('../web/readings.js'),UI=await import('../web/ui.js');
const profile={name:'Recipe fixture',date:'1992-08-15',time:'06:35:00',place:'Jaipur',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata'},m=E.createModel(profile);
const near=(a,b,tolerance)=>assert.ok(Math.abs(E.angleDiff(a,b))<tolerance,`${a} differs from ${b}`);

test('apparent solar longitude agrees with an independent NASA DE441 benchmark',()=>{
  // Horizons: Sun 10, centre 500@399, observer quantity 31, UTC, true ecliptic of date.
  // https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%2710%27&CENTER=%27500%40399%27&START_TIME=%271992-10-13%27&STOP_TIME=%271992-10-14%27&STEP_SIZE=%271%20d%27&QUANTITIES=%2731%27&CSV_FORMAT=%27YES%27
  near(E.tropicalLongitude('Sun',new Date('1992-10-13T00:00:00Z'),'true','apparent'),199.9066621,0.1/3600);
  near(E.tropicalLongitude('Sun',new Date('1992-10-14T00:00:00Z'),'true','apparent'),200.8967695,0.1/3600);
});
test('D24 revised counting follows the published Taurus 8 degree example',()=>{
  // P.V.R. Narasimha Rao, pp_transits.pdf p.2: Jupiter 8 Ta maps to 18 Cp in revised D24.
  assert.equal(E.vargaSign(38,24),9);assert.equal(E.vargaSign(38,24,{d24:'traditional'}),9);
  assert.equal(E.vargaSign(30,24),3);assert.equal(E.vargaSign(31.25,24),2);
  assert.equal(E.vargaSign(31.25,24,{d24:'traditional'}),4);
});
test('D60 exposes all four sign-counting methods and their even-sign boundaries',()=>{
  assert.equal(E.vargaSign(30,60),11);assert.equal(E.vargaSign(30.5,60),10);
  assert.equal(E.vargaSign(30,60,{d60:'aries'}),0);
  assert.equal(E.vargaSign(30,60,{d60:'sign'}),1);
  assert.equal(E.vargaSign(30,60,{d60:'sign-reverse'}),0);
  assert.equal(E.vargaSign(60.5,60),1);
});
test('longitude arudhas and mapped padamsas agree with the published worked examples',()=>{
  // P.V.R. Narasimha Rao, padamsa_transit.pdf pp.2-3.
  const n=E.createModel(profile,{longitudes:{Ascendant:164+7/60,Mercury:3+8/60,Saturn:15+6/60}});
  near(n.arudhaLongitudes.AL,202+9/60,1e-9);near(n.arudhaLongitudes.A5,16+5/60,1e-9);
  assert.equal(n.arudhas.AL,6);assert.equal(n.points.vargaPoints[9].arudhas.AL,0);assert.equal(n.points.vargaPoints[10].arudhas.AL,1);
  const sign=E.createModel({...profile,calculation:{arudhas:'sign'}},{longitudes:{Ascendant:164+7/60,Mercury:3+8/60}});
  assert.equal(sign.arudhas.AL,7);
});
test('nodal co-lords and supplied pada longitudes govern UL and all mapped vargas',()=>{
  const values={longitudes:{Ascendant:240,Mars:48,Ketu:126,Venus:132}},n=E.createModel(profile,values),classical=E.createModel({...profile,calculation:{arudhaNodes:'classical'}},values);
  assert.equal(n.points.arudhaLords.UL,'Ketu');assert.equal(n.arudhas.UL,10);assert.equal(classical.arudhas.UL,8);
  const supplied=E.createModel(profile,E.validateOverrides({...values,arudhaLongitudes:{UL:33.5}}));
  assert.equal(supplied.arudhas.UL,1);assert.equal(supplied.points.vargaPoints[9].arudhas.UL,10);
  assert.throws(()=>E.validateOverrides({arudhaLongitudes:{UL:360}}),/range/);
});
test('dignity belongs to each varga while retrograde belongs to the chart instant',()=>{
  const n=E.createModel(profile,E.validateOverrides({longitudes:{Saturn:195},vargas:{9:{Saturn:0}},motions:{Saturn:'retrograde'}}));
  assert.equal(n.vargas[1].statuses.Saturn.code,'RE');assert.equal(n.vargas[9].statuses.Saturn.code,'RD');
  for(const v of Object.values(n.vargas))assert.equal(v.statuses.Saturn.motion,'Retrograde');
  assert.equal(n.vargas[1].statuses.Ascendant.code,'');assert.equal(E.dignity('Rahu',1),'—');
  const svg=UI.chartSVG(n.vargas[9]);assert.match(svg,/Saturn Aries Retrograde · Debilitated/);assert.match(svg,/>RD<\/tspan>/);
});
test('missing velocity cannot silently be labelled direct, and motion imports are validated',()=>{
  assert.equal(E.planetStatus('Mercury',0,E.positions(m.birth,'Spica',false).Mercury).motion,'Not supplied');
  assert.throws(()=>E.validateOverrides({motions:{Mercury:'unknown'}}),/Motion/);
  assert.throws(()=>E.validateOverrides({motions:{Ascendant:'direct'}}),/Motion/);
  assert.equal(E.positions(new Date('2026-07-16T11:14:11Z')).Mercury.retrograde,true);
  assert.equal(E.positions(new Date('2026-08-20T11:14:11Z')).Mercury.retrograde,false);
});
test('one saved recipe is reused by the annual chart, special points and daylight rules',()=>{
  const settings={ayanamsa:'Lahiri',nodes:'mean',d24:'traditional',d60:'sign',sunrise:'upper-limb',specialSun:'sunrise'},n=E.createModel({...profile,calculation:settings}),a=A.calculateAnnual(n,2030);
  assert.deepEqual(a.model.calculation,C.calculationSettings(settings));assert.equal(n.daylight.isDay,n.points.solar.isDay);
  near(n.ayanamsa,E.ayanamsa(n.birth,'Lahiri'),1e-9);
  const v=n.points.vargaPoints[24];assert.equal(v.specials.Hora,E.vargaSign(n.specials.Hora,24,settings));
  assert.notEqual(n.points.solar.previousRise,m.points.solar.previousRise);
  assert.notDeepEqual(n.strengths.shadbala,m.strengths.shadbala);
  assert.throws(()=>E.createModel({...profile,calculation:{nodes:'invented'}}),/Unsupported/);
});
test('Vighati advances five degrees per minute and uses the selected solar base',()=>{
  const s=m.points.solar;near(m.specials.Vighati,E.norm(m.planets.Sun.longitude+s.elapsedMinutes*5),1e-9);
  near(m.specials.Pranapada,E.norm(m.specials.Vighati+[0,240,120][m.planets.Sun.sign%3]),1e-9);
  near(m.specials.Ghatika,E.norm(m.planets.Sun.longitude+s.elapsedMinutes*1.25),1e-9);
});
test('tropical return is the default and still produces sidereal charts',()=>{
  const a=A.calculateAnnual(m,2030);assert.equal(a.returnInfo.mode,'tropical');
  near(E.tropicalLongitude('Sun',a.returnInfo.rootInstant),E.tropicalLongitude('Sun',m.birth),1e-7);
  assert.ok(a.start>=a.returnInfo.rootInstant-1&&a.start-a.returnInfo.rootInstant<=1001);
  near(a.model.planets.Sun.longitude,E.siderealLongitude('Sun',a.start,a.model.calculation.ayanamsa),1e-9);
  assert.notEqual(a.start,A.calculateAnnual(m,2030,{mode:'sidereal'}).start);
  assert.throws(()=>A.solarReturn(m,2030,'invalid'),/timing/);
});
test('annual Muntha supports individual natal varga progression and the Rasi-only convention',()=>{
  const a=A.calculateAnnual(m,2030),r=A.calculateAnnual(m,2030,{munthaMode:'rasi'});
  assert.equal(a.munthaSigns[1],E.signOf(a.muntha));
  assert.equal(a.munthaSigns[9],E.norm(m.vargas[9].signs.Ascendant+38,12));
  assert.notEqual(a.munthaSigns[9],a.munthaSigns[1]);
  assert.ok(Object.values(r.munthaSigns).every(sign=>sign===E.signOf(r.muntha)));
});
test('per-year reference UTC changes the complete annual model and adjacent dasha boundaries',()=>{
  const automatic=A.calculateAnnual(m,2030),referenceUTC=new Date(automatic.start+60000).toISOString(),nextReferenceUTC=new Date(automatic.end+120000).toISOString();
  const a=A.calculateAnnual(m,2030,{referenceUTC,nextReferenceUTC});assert.equal(a.start,Date.parse(referenceUTC));assert.equal(a.end,Date.parse(nextReferenceUTC));
  assert.equal(a.model.birth,referenceUTC);assert.notEqual(a.model.planets.Ascendant.longitude,automatic.model.planets.Ascendant.longitude);
  assert.notEqual(a.model.specials.Vighati,automatic.model.specials.Vighati);assert.notEqual(a.model.strengths.shadbala[0].dig,automatic.model.strengths.shadbala[0].dig);
  for(const periods of Object.values(a.dashas)){assert.ok(periods[0].start<=a.start);assert.ok(periods.at(-1).end>=a.end-2);}
  assert.match(a.source,/practitioner/);assert.equal(a.returnInfo.errorDegrees,null);
  assert.deepEqual(A.annualOptions({annualUseReferenceTimes:true,annualReferenceTimes:{2030:referenceUTC,2031:nextReferenceUTC}},2030),{mode:'tropical',munthaMode:'varga',referenceUTC,nextReferenceUTC});
  for(const bad of ['2030-02-30T10:00:00Z','2030-08-15T12:00:00+05:30','2031-08-15T12:00:00Z'])assert.throws(()=>A.calculateAnnual(m,2030,{referenceUTC:bad}),/UTC/);
});
test('annual reference motion and placements survive calculation and data-only exports',()=>{
  const n=E.createModel(profile,E.validateOverrides({annual:{year:2030,motions:{Mercury:'retrograde'},vargas:{9:{Mercury:11}}}})),a=A.calculateAnnual(n,2030),sections=R.reportSections(n,{widgets:['planets','charts','annual'],charts:[1,9],annualYears:[2030]},'2030-08-15');
  assert.equal(a.model.vargas[9].statuses.Mercury.code,'RD');
  assert.ok(sections.find(s=>s.id==='annual-2030-planets').rows.some(r=>r[0]==='Mercury'&&r.some(c=>String(c).includes('Retrograde'))));
  assert.ok(sections.find(s=>s.id==='annual-2030-varga-matrix').rows.some(r=>r.includes('Pisces [RD]')));
  assert.ok(sections.find(s=>s.id==='calculation-recipe'));
});
test('a reference return bound to another birth instant remains inactive',()=>{
  const config={annualUseReferenceTimes:true,annualReferenceBirthUTC:m.birth,annualReferenceTimes:{2030:'2030-08-15T05:27:50Z'}},changed=E.createModel({...profile,time:'06:35:10'});
  assert.equal(A.annualOptions(config,2030,m).referenceUTC,config.annualReferenceTimes[2030]);
  assert.equal(A.annualOptions(config,2030,changed).referenceUTC,'');assert.equal(config.annualReferenceTimes[2030],'2030-08-15T05:27:50Z');
});
test('gochar sky motion and dignity belong to the requested date',()=>{
  const g=G.calculateGochar(m,{...G.defaultGochar(),wall:'2026-07-16T11:14:11',tz:'UTC'});
  assert.equal(g.sky.statuses.Mercury.motion,'Retrograde');assert.equal(g.sky.statuses.Jupiter.dignity,'Exalted');
  assert.equal(g.sky.statuses.Ascendant.motion,'Not applicable');
});
test('gochar renders its selected recipe in every explorer view',()=>{
  const ctx={model:m,state:{settings:{chartStyle:'north'}},safeTable:(columns,rows)=>UI.table(columns,rows.map(row=>row.map(UI.esc))),esc:UI.esc,icon:UI.icon,pill:UI.pill,chartSVG:UI.chartSVG,heading:title=>title,btn:title=>title};
  for(const [kind]of G.GOCHAR_KINDS){const html=G.gocharView(ctx,{...G.defaultGochar(),kind},null);assert.match(html,/Spica uses the selected ayanamsa and true nodes/);assert.ok(!html.includes('undefined'));}
});
test('report ingress boundaries retain the person’s selected ayanamsa and node convention',()=>{
  const n=E.createModel({...profile,calculation:{ayanamsa:'Lahiri',nodes:'mean'}}),rows=E.findIngresses(n,'2026-01-01','2026-03-01');
  assert.ok(rows.length);for(const row of rows){const ms=Date.parse(row.date);assert.equal(E.positions(new Date(ms-1000),'Lahiri',false,'mean')[row.planet].sign,row.from);assert.equal(E.positions(new Date(ms+1000),'Lahiri',false,'mean')[row.planet].sign,row.sign);}
});
