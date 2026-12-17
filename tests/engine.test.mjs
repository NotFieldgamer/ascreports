import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;
const E=await import('../web/engine.js');
const R=await import('../web/readings.js');
const UI=await import('../web/ui.js');
const PDF=await import('../web/report.js');
const Edit=await import('../web/editors.js');
const profile={name:'Calculation fixture',date:'1992-08-15',time:'06:35',place:'Jaipur, India',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata',utcOffset:'',gender:'male'};
const m=E.createModel(profile);
const cfg={widgets:['planets','charts','references','dashas','transits','jaimini','strengths','ashtakavarga','kp','special','systems','years','events','annual','edge','synthesis','summary'],charts:E.VARGAS.map(v=>v.id),systems:R.SYSTEMS.map(s=>s.id),years:5,customWidgets:[{id:'source-note',title:'Custom evidence',text:'Practitioner’s source note <unsafe>'}]};
test('IANA timezones resolve India and historical London DST',()=>{
 assert.equal(E.birthUTC(profile).toISOString(),'1992-08-15T01:05:00.000Z');
 assert.equal(E.birthUTC({...profile,date:'1988-04-23',time:'14:20',tz:'Europe/London'}).toISOString(),'1988-04-23T13:20:00.000Z');
});
test('DST gaps and repeated times require an explicit offset',()=>{
 assert.throws(()=>E.birthUTC({...profile,date:'2024-03-10',time:'02:30',tz:'America/New_York'}),/clock gap/);
 assert.throws(()=>E.birthUTC({...profile,date:'2024-11-03',time:'01:30',tz:'America/New_York'}),/occurs twice/);
 assert.equal(E.birthUTC({...profile,date:'2024-11-03',time:'01:30',tz:'America/New_York',utcOffset:-5}).toISOString(),'2024-11-03T06:30:00.000Z');
});
test('invalid dates, coordinates and zones cannot generate a chart',()=>{
 assert.throws(()=>E.createModel({...profile,date:'2001-02-29'}),/real calendar/);
 assert.throws(()=>E.createModel({...profile,lat:95}),/latitude/);
 assert.throws(()=>E.createModel({...profile,tz:'invalid-zone'}));
 assert.throws(()=>E.createModel({...profile,utcOffset:15}),/offset/);
});
test('astronomy returns all nine planets and sensitive ascendant',()=>{
 assert.equal(m.birth,'1992-08-15T01:05:00.000Z');
 assert.ok(Math.abs(E.createModel({...profile,calculation:{ayanamsa:'Lahiri'}}).planets.Sun.longitude-118.70582)<0.001);
 assert.equal(m.planets.Ascendant.sign,4);assert.equal(m.planets.Moon.nakshatraName,'Shatabhisha');
 assert.ok(Math.abs(E.norm(m.planets.Rahu.longitude+180)-m.planets.Ketu.longitude)<1e-9);
 const moved=E.createModel({...profile,time:'12:35'});assert.notEqual(moved.planets.Ascendant.sign,m.planets.Ascendant.sign);
});
test('varga boundary rules are explicit and bounded',()=>{
 assert.equal(E.vargaSign(0,9),0);assert.equal(E.vargaSign(10,9),3);assert.equal(E.vargaSign(30,9),9);
 assert.equal(E.vargaSign(14.99,2,{d2:'traditional'}),4);assert.equal(E.vargaSign(15,2,{d2:'traditional'}),3);assert.equal(E.vargaSign(30,2),3);
 assert.equal(E.vargaSign(4.99,30),0);assert.equal(E.vargaSign(5,30),10);assert.equal(E.vargaSign(10,30),8);assert.equal(E.vargaSign(35,30),5);
 for(const v of E.VARGAS)for(let l=0;l<360;l+=.37){const s=E.vargaSign(l,v.id);assert.ok(Number.isInteger(s)&&s>=0&&s<12);}
 assert.deepEqual(E.VARGAS.filter(v=>v.higher).map(v=>v.id),[40,45,60]);
});
test('authoritative varga placements are never recomputed',()=>{
 const data=E.validateOverrides({vargas:{9:{Moon:0,Ascendant:11},60:{Sun:3}},longitudes:{Mars:33.5},arudhas:{AL:0}}),n=E.createModel(profile,data);
 assert.equal(n.vargas[9].signs.Moon,0);assert.equal(n.vargas[9].signs.Ascendant,11);assert.equal(n.vargas[60].signs.Sun,3);assert.equal(n.planets.Mars.longitude,33.5);assert.equal(n.arudhas.AL,0);assert.equal(n.vargas[9].source,'Mixed sources');
});
test('arudha exception rules and Jaimini sign aspects',()=>{
 assert.equal(E.arudha(0,0),9);assert.equal(E.arudha(0,3),3);assert.equal(E.arudha(0,2),4);
 assert.deepEqual(E.rasiAspects(0),[4,7,10]);assert.deepEqual(E.rasiAspects(1),[3,6,9]);assert.deepEqual(E.rasiAspects(2),[5,8,11]);
});
test('eight and seven karaka sets remain separate, Rahu is reversed',()=>{
 assert.equal(m.karakas8.length,8);assert.equal(m.karakas7.length,7);assert.ok(!m.karakas7.some(k=>k.name==='Rahu'));
 assert.equal(m.karakas8.find(k=>k.name==='Rahu').degree,30-m.planets.Rahu.degree);
});
test('dasha subperiods partition their parent and boundaries are exclusive',()=>{
 const major=m.dashas.vimshottari[1],children=E.subPeriods(major);
 assert.equal(children[0].start,major.start);assert.equal(children.at(-1).end,major.end);assert.equal(children[0].lord,major.lord);
 children.slice(1).forEach((p,i)=>assert.equal(p.start,children[i].end));
 assert.equal(E.runningDasha(m.dashas.vimshottari,new Date(major.end)).md.start,major.end);
 assert.equal(E.runningDasha(m.dashas.vimshottari,'2026-12-09').md.lord,'Saturn');
});
test('reference imports reject fabricated shape, bad signs and overlapping dates',()=>{
 assert.throws(()=>E.validateOverrides({vargas:{9:{Moon:12}}}),/range/);
 assert.throws(()=>E.validateOverrides({longitudes:{Moon:NaN}}),/range/);
 assert.throws(()=>E.validateOverrides({vargas:{9:{Moon:1.5}}}),/integers/);
 assert.throws(()=>E.validateOverrides({dashas:{narayana:[{lord:'Aries',start:'2020-01-01',end:'2022-01-01'},{lord:'Taurus',start:'2021-01-01',end:'2023-01-01'}]}}),/non-overlapping/);
 assert.doesNotThrow(()=>E.validateOverrides(E.sampleImport()));
});
test('partial supplied data preserves overrides while calculations complete the other fields',()=>{
 const n=E.createModel(profile,{ashtakavarga:{sav:Array(12).fill(28)},kpCusps:[{house:1,longitude:0,starLord:'Ketu',subLord:'Venus'}],strengths:{shadbala:[{name:'Sun',rupas:6}]}}),c=E.coverage(n);
 assert.equal(c.checks.find(x=>x.name==='Ashtakavarga').ready,true);assert.equal(c.checks.find(x=>x.name==='KP cusps').ready,true);assert.equal(c.checks.find(x=>x.name==='Shadbala').ready,true);assert.equal(n.kpCusps[0].longitude,0);assert.equal(n.strengths.shadbala[0].rupas,6);assert.equal(n.strengths.shadbala[0].total,360);assert.equal(n.strengths.shadbala[0].ratio,1.2);assert.equal(n.strengths.shadbala.length,7);
});
test('report includes every selected chart, custom note and both 12-month windows',()=>{
 const sections=R.reportSections(m,cfg,'2026-12-09');
 assert.equal(sections[0].id,'coverage');assert.equal(sections.filter(s=>s.chart&&s.id.startsWith('chart-')).length,18);
 assert.equal(sections.find(s=>s.id==='events-past').rows.length,12);assert.equal(sections.find(s=>s.id==='events-future').rows.length,12);
 assert.ok(sections.some(s=>s.id==='custom-source-note'));assert.equal(sections.find(s=>s.id==='planets').rows[1][3],'Ashlesha · 4');
 assert.equal(sections.find(s=>s.id==='matrix').rows[0].length,11);assert.ok(sections.find(s=>s.id==='matrix').rows[0][0].startsWith('TRANSIT'));
 assert.ok(!JSON.stringify(sections).includes('undefined'));assert.equal(sections.find(s=>s.id==='system-settings').rows.length,6);
 assert.ok(!sections.some(s=>['years','edge','synthesis','summary'].includes(s.id)||s.id.startsWith('influence-')));assert.ok(!sections.some(s=>s.columns?.includes('System-specific reading')));
});
test('HTML exports escape practitioner content and include all selected sections',()=>{
 const sections=R.reportSections(m,cfg,'2026-12-09'),html=PDF.reportHTML({...m,profile:{...profile,name:'<script>alert(1)</script>'}},sections,cfg,'2026-12-09');
 assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>alert(1)</script>'));assert.ok(html.includes('Custom evidence'));assert.ok(html.includes('Practitioner’s source note &lt;unsafe&gt;'));assert.ok(html.includes('D-60'));
});
test('CSV exports prevent spreadsheet formula injection',()=>{
 const csv=PDF.csvText([['=HYPERLINK("bad")','+formula','@name','plain']]);assert.ok(csv.includes("'=HYPERLINK"));assert.ok(csv.includes("'+formula"));
});
test('chart SVG remains accessible and user data is escaped',()=>{
 const svg=UI.chartSVG(m.vargas[1],{label:'<img onerror=bad>'});assert.ok(svg.includes('role="img"'));assert.ok(svg.includes('&lt;img'));assert.ok(!svg.includes('<img onerror'));
});
test('monthly snapshots clamp short months without skipping a month',()=>{
 const months=E.monthlyTransits(m,'2026-03-31');assert.equal(months.find(x=>x.delta===1).date,'2026-04-30');assert.equal(months.find(x=>x.delta===-1).date,'2026-02-28');assert.equal(new Set(months.map(x=>x.date.slice(0,7))).size,25);
});
test('plain table editors preserve zeroes and valid negative aspect strength',()=>{
 const form=new FormData();form.set('Sun.rupas','0');form.set('Sun.drik','-0.5');const values=Edit.parseReferenceTable('shadbala',form);assert.equal(values.strengths.shadbala[0].rupas,0);assert.equal(values.strengths.shadbala[0].drik,-0.5);
 const partial=new FormData();partial.set('SAV.0','28');assert.throws(()=>Edit.parseReferenceTable('ashtakavarga',partial),/all 12/);
 const signs=new FormData();signs.set('AL','0');assert.equal(Edit.parseReferenceTable('arudhas',signs).arudhas.AL,0);
});
test('annual charts and alias padas are validated independently of natal data',()=>{
 assert.equal(E.validateOverrides({arudhas:{A12:0}}).arudhas.UL,0);assert.throws(()=>E.validateOverrides({annual:{year:2026,vargas:{1:{Sun:12}}}}),/0–11/);assert.throws(()=>E.validateOverrides(JSON.parse('{"__proto__":{}}')),/Unsupported/);
});
