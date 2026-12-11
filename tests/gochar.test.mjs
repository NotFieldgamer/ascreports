import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;
const E=await import('../web/engine.js'),G=await import('../web/gochar.js');
const model=E.createModel({name:'Gochar fixture',date:'1992-08-15',time:'06:35',place:'Jaipur, India',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata',gender:'male'});
const options={wall:'2026-12-09T18:30',tz:'Asia/Kolkata',offset:'',kind:'overlay',reference:'Moon',group:'all',selected:E.PLANETS,ayanamsa:'Lahiri',aspects:'graha',compareWall:'2027-01-09T18:30',months:1};

test('gochar resolves a chosen local instant, validates real dates and handles DST ambiguity',()=>{
 assert.equal(G.gocharInstant(options.wall,options.tz).toISOString(),'2026-12-09T13:00:00.000Z');
 assert.throws(()=>G.gocharInstant('2026-02-30T10:00','UTC'),/real date/);
 assert.throws(()=>G.gocharInstant('2024-03-10T02:30','America/New_York'),/clock gap/);
 assert.throws(()=>G.gocharInstant('2024-11-03T01:30','America/New_York'),/occurs twice/);
 assert.equal(G.gocharInstant('2024-11-03T01:30','America/New_York',-5).toISOString(),'2024-11-03T06:30:00.000Z');
 assert.equal(G.gocharInstant('0001-01-01T12:00','UTC').toISOString(),'0001-01-01T12:00:00.000Z');
 assert.equal(G.gocharInstant('2500-07-01T10:15','Asia/Kolkata').getUTCFullYear(),2500);
});
test('gochar references use natal points, while its sky Ascendant belongs to the selected instant',()=>{
 const g=G.calculateGochar(model,options);assert.equal(g.ref,model.vargas[1].signs.Moon);assert.equal(g.instant,'2026-12-09T13:00:00.000Z');
 assert.equal(G.gocharReference(model,'AL'),model.arudhas.AL);assert.equal(G.gocharReference(model,'UL'),model.arudhas.UL);assert.notEqual(g.skyAsc,model.planets.Ascendant.longitude);
 for(const p of E.PLANETS){assert.equal(g.sky.signs[p],g.planets[p].sign);assert.ok(Number.isFinite(g.planets[p].speed));}
 assert.equal(Object.keys(g.sky.signs).length,10);assert.equal(g.sky.id,1);
});
test('planet groups and aspect models are independent and KP retains its own ayanamsa',()=>{
 assert.deepEqual(G.chosenPlanets({...options,group:'nodes'}),['Rahu','Ketu']);assert.deepEqual(G.chosenPlanets({...options,group:'custom',selected:['Moon','Saturn','bad']}),['Moon','Saturn']);
 const a=G.calculateGochar(model,options),b=G.calculateGochar(model,{...options,ayanamsa:'KP',group:'slow',aspects:'rasi'});
 assert.notEqual(a.planets.Sun.longitude,b.planets.Sun.longitude);assert.equal(b.selected.length,4);assert.ok(b.hits.every(h=>h.planets.every(p=>['Jupiter','Saturn','Rahu','Ketu'].includes(p))));
 assert.deepEqual(model.vargas[9].signs,E.createModel(model.profile).vargas[9].signs);
});
test('nakshatra gochar includes star/sub-lords and a bounded natal Moon Tara count',()=>{
 const g=G.calculateGochar(model,options),rows=G.nakshatraGocharRows(model,g);assert.equal(rows.length,9);
 rows.forEach(row=>{assert.ok(E.PLANETS.includes(row[3]));assert.ok(E.PLANETS.includes(row[4]));assert.ok(+row[5].split(' / ')[0]>=1&&+row[5].split(' / ')[0]<=9);});
});
test('comparison dates are truly independent and report sections retain the chosen settings',()=>{
 const c=G.compareGochar(model,options);assert.notEqual(c.a.instant,c.b.instant);assert.equal(c.rows.length,9);assert.notEqual(c.rows[1][1],c.rows[1][2]);
 const sections=G.gocharReportSections(model,{...options,kind:'compare'});assert.ok(sections.some(s=>s.id==='gochar-comparison'));assert.ok(sections.some(s=>s.id==='gochar-nakshatra'));assert.ok(sections[0].paragraphs[0].includes('2026-12-09 13:00:00 UTC'));assert.ok(!JSON.stringify(sections).includes('undefined'));
});
test('ingresses are sign-boundary crossings, sorted, and obey selected planets',()=>{
 const opts={...options,wall:'2026-01-01T00:00',tz:'UTC',group:'custom',selected:['Sun','Moon']},rows=G.findGocharIngresses(model,opts);
 assert.ok(rows.some(r=>r.planet==='Sun'));assert.ok(rows.some(r=>r.planet==='Moon'));let previous='';
 for(const row of rows){assert.ok(row.start>=previous);previous=row.start;assert.ok(['Sun','Moon'].includes(row.planet));const ms=+new Date(row.start);assert.equal(E.positions(new Date(ms-1000),opts.ayanamsa,true,model.calculation.nodes)[row.planet].sign,row.from);assert.equal(E.positions(new Date(ms+1000),opts.ayanamsa,true,model.calculation.nodes)[row.planet].sign,row.sign);}
});
