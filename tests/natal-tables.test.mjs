import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
import {jsPDF} from 'jspdf';
import {applyPlugin} from 'jspdf-autotable';
globalThis.Astronomy=Astronomy;applyPlugin(jsPDF);
const E=await import('../web/engine.js'),N=await import('../web/natal-tables.js'),S=await import('../web/natal-sheet.js');
const R=await import('../web/readings.js'),P=await import('../web/report.js'),X=await import('../web/analysis-export.js');
const profile={name:'Natal <test> & tables',date:'1984-03-21',time:'10:15:20',place:'London',lat:51.5,lon:-.12,tz:'Europe/London',calculation:{ayanamsa:'Lahiri'}};
const model=E.createModel(profile),data=N.natalTables(model),cfg={widgets:['planets','kp'],charts:[],systems:[],practitioner:'Ascreports'},anchor='2026-12-13';

test('KP levels use exact nested intervals and half-open boundaries',()=>{
 // Ashwini begins Ketu/Ketu/...; first sub width = 13 1/3 * 7/120 = 7/9 degrees.
 assert.deepEqual(N.KP_LEVELS.map(k=>E.kpChain(0)[k]),Array(6).fill('Ketu'));
 assert.equal(E.kpChain(7/9-1e-8).subLord,'Ketu');
 assert.equal(E.kpChain(7/9).subLord,'Venus');
 // Venus' first sub-sub is Venus. Its endpoint is 7/9 + (20/9)*(20/120) = 31/27.
 assert.equal(E.kpChain(31/27-1e-8).pratiSubLord,'Venus');
 assert.equal(E.kpChain(31/27).pratiSubLord,'Sun');
 assert.equal(E.kpChain(40/3).starLord,'Venus');
 assert.deepEqual(E.kpChain(360),E.kpChain(0));
 assert.deepEqual(E.kpChain(-1),E.kpChain(359));
 assert.throws(()=>E.kpChain(NaN),/finite/);
 // Repeated Ketu intervals shrink by 7/120 at each level. Test every depth independently.
 for(let depth=1;depth<6;depth++){
  const boundary=40/3*(7/120)**depth,key=N.KP_LEVELS[depth];
  assert.equal(E.kpChain(boundary-1e-9)[key],'Ketu');
  assert.equal(E.kpChain(boundary)[key],'Venus');
 }
});

test('equal-house boundaries wrap the zodiac and assign boundary planets exactly once',()=>{
 const bodies={A:{longitude:345},B:{longitude:15},C:{longitude:344.999},D:{longitude:359},E:{longitude:45}};
 const houses=N.equalHouseBoundaries(0,bodies);
 assert.deepEqual(houses[0],{house:1,start:345,cusp:0,end:15,occupants:['A','D']});
 assert.deepEqual(houses[1].occupants,['B']);assert.deepEqual(houses[2].occupants,['E']);
 assert.deepEqual(houses[11].occupants,['C']);
 assert.deepEqual(houses.flatMap(h=>h.occupants).sort(),Object.keys(bodies).sort());
 assert.throws(()=>N.equalHouseBoundaries(Infinity,bodies),/finite/);
});

test('outer planets are confined to natal tables and saved settings recalculate all levels',()=>{
 assert.equal(E.PLANETS.length,9);assert.equal(E.POINTS.length,10);
 assert.equal(Object.keys(model.planets).length,10);assert.equal(data.kp.length,25);
 assert.equal(data.houses.length,12);assert.equal(data.houses.flatMap(h=>h.occupants).length,13);
 assert.deepEqual(Object.keys(data.extras),['Uranus','Neptune','Pluto']);
 for(const p of Object.values(data.extras)){assert.ok(Number.isFinite(p.longitude));assert.ok(Number.isFinite(p.speed));}
 const changed=N.natalTables(E.createModel({...profile,time:'12:15:20',calculation:{ayanamsa:'Spica'}}));
 assert.notEqual(changed.houses[0].cusp,data.houses[0].cusp);
 assert.notEqual(changed.extras.Uranus.longitude,data.extras.Uranus.longitude);
 assert.notDeepEqual(changed.kp[0],data.kp[0]);assert.equal(changed.ayanamsa,'Spica');
});

test('reports and analysis archive retain both tables with selectable sections',()=>{
 const sections=R.reportSections(model,cfg,anchor);
 assert.equal(sections.find(s=>s.id==='natal-houses').rows.length,12);
 assert.equal(sections.find(s=>s.id==='natal-kp').rows.length,22);
 assert.equal(sections.find(s=>s.id==='kp-six-levels').rows.length,22);
 assert.ok(sections.some(s=>s.id==='kp')); // Existing independent Placidus table remains available.
 const empty=R.reportSections(model,{...cfg,widgets:[]},anchor);assert.ok(!empty.some(s=>s.id.startsWith('natal-')));
 const files=X.analysisFiles(model,sections,cfg,anchor);
 for(const tab of ['houses','kp'])for(const style of ['north','south'])assert.ok(files[`charts/natal-${tab}-${style}.svg`]);
 const json=JSON.parse(new TextDecoder().decode(files['natal-calculations.json']));assert.equal(json.natalTables.kp.length,25);
 const filtered=X.analysisFiles(model,empty,{...cfg,widgets:[]},anchor);assert.ok(!filtered['charts/natal-kp-north.svg']);
});

test('chart sheets preserve all table cells and safely escape profile text',()=>{
 for(const tab of ['houses','kp']){
  const svg=S.natalSheetSVG(model,tab,'south'),section=N.natalTableSection(model,tab);
  assert.ok(svg.includes('Natal &lt;test&gt; &amp; tables'));assert.ok(!svg.includes('<test>'));
  for(const row of section.rows)for(const cell of row)assert.ok(svg.includes(String(cell)));
  assert.ok(!svg.includes('https://'));assert.match(svg,/xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  const height=+svg.match(/height="(\d+)"/)[1];
  for(const [,y]of svg.matchAll(/<text[^>]* y="([\d.]+)"/g))assert.ok(+y<height,'sheet text is clipped');
 }
});

test('each focused natal PDF fits one page and preserves every table row',async()=>{
 globalThis.jspdf={jsPDF};
 try{for(const tab of ['houses','kp']){
  const doc=await P.createPDFDocument(model,[N.natalTableSection(model,tab)],cfg,anchor);
  assert.equal(doc.getNumberOfPages(),1);assert.ok(doc.lastAutoTable.finalY<279);
  assert.equal(doc.lastAutoTable.body.length,tab==='houses'?12:25);
 }}finally{delete globalThis.jspdf;}
});
