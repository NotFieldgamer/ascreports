import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
import {jsPDF} from 'jspdf';
import {applyPlugin} from 'jspdf-autotable';
globalThis.Astronomy=Astronomy;applyPlugin(jsPDF);
const E=await import('../web/engine.js'),R=await import('../web/readings.js'),PDF=await import('../web/report.js'),G=await import('../web/gochar.js'),L=await import('../web/report-layout.js');
const UI=await import('../web/ui.js');
const profile={name:'Compact report fixture',date:'1992-08-15',time:'06:35',place:'Jaipur, India',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata',utcOffset:'',gender:'male'};
const model=E.createModel(profile),config={widgets:['planets','charts','references','dashas','transits','gochar','jaimini','strengths','ashtakavarga','kp','special','systems','years','events','annual','edge','synthesis','summary'],charts:E.VARGAS.map(v=>v.id),systems:R.SYSTEMS.map(s=>s.id),annualYears:[2026],reportZodiac:'Lahiri',dashaScope:'all',years:5,practitioner:'Ascreports',chartStyle:'north',customWidgets:[{id:'blank',title:'Blank note',text:''}]};
const sections=[...R.reportSections(model,config,'2026-12-10'),...G.gocharReportSections(model,{...G.defaultGochar(),wall:'2026-12-10T12:00'})];

test('older report settings cannot re-enable generated predictions or blank notes',()=>{
 for(const id of ['years','edge','synthesis','summary','custom-blank'])assert.ok(!sections.some(s=>s.id===id));
 assert.ok(!sections.some(s=>s.id.startsWith('influence-')||s.columns?.includes('System-specific reading')));
 assert.equal(sections.find(s=>s.id==='system-settings').rows.length,6);
 assert.equal(sections.filter(s=>s.id.startsWith('dasha-')&&s.id!=='dasha-catalogue').length,32);
 assert.equal(sections.filter(s=>s.id.startsWith('annual-2026-dasha-')).length,4);
 assert.equal(sections.filter(s=>s.chart).length,38);
});
test('packing and splitting long calendars retain every source row in order',()=>{
 const cards=L.reportBlocks(sections).flatMap(block=>block.sections);
 assert.deepEqual(cards.flatMap(s=>s.rows||[]),sections.flatMap(s=>s.rows||[]));
 const sudarshana=cards.filter(s=>s.id.startsWith('dasha-sudarshana'));assert.ok(sudarshana.length>1);assert.equal(sudarshana.reduce((n,s)=>n+s.rows.length,0),sections.find(s=>s.id==='dasha-sudarshana').rows.length);
 const table=L.displayTable(sections.find(s=>s.id==='chart-1')),placements=Object.fromEntries(table.rows.flatMap(row=>[[row[0],row[1]],[row[2],row[3]]]));
 assert.deepEqual(placements,Object.fromEntries(E.POINTS.map(p=>[p,E.chartPlacementText(sections.find(s=>s.id==='chart-1').chart,p)])));
});
test('the full PDF uses compact pages, preserves all tables, and keeps cards within their page',async()=>{
 const tables=[];
 function CheckedPDF(options){const doc=new jsPDF(options),original=doc.autoTable;doc.autoTable=function(table){const page=doc.getNumberOfPages();tables.push(table);original.call(doc,table);if(table.pageBreak==='avoid')assert.equal(doc.getNumberOfPages(),page,'a chart/calendar card overflowed its measured page');assert.ok(doc.lastAutoTable.finalY<=279.1,'table overlaps the footer');return doc;};return doc;}
 globalThis.jspdf={jsPDF:CheckedPDF};
 try{for(const chartStyle of ['north','south']){tables.length=0;const doc=await PDF.createPDFDocument(model,sections,{...config,chartStyle},'2026-12-10');assert.ok(doc.getNumberOfPages()<=88,`compact fixture unexpectedly grew to ${doc.getNumberOfPages()} pages`);const expected=L.reportBlocks(sections).flatMap(block=>block.sections).map(L.displayTable).filter(table=>table.rows.length);assert.equal(tables.length,expected.length);assert.equal(tables.reduce((n,t)=>n+t.body.length,0),expected.reduce((n,t)=>n+t.rows.length,0));}}finally{delete globalThis.jspdf;}
});
test('combined report computes two independent zodiacs and includes explicit A12, Argala and complete subperiod sequences',()=>{
 const lahiri=E.createModel({...profile,calculation:{ayanamsa:'Lahiri'}}),kp=E.createModel({...profile,calculation:{ayanamsa:'KP'}});
 const find=id=>sections.find(section=>section.id===id);
 const row=(id,name)=>find(id).rows.find(row=>row[0]===name);
 assert.equal(row('planets','Moon')[1],E.longitudeText(lahiri.planets.Moon.longitude));
 assert.equal(row('kp-positions','Moon')[1],E.longitudeText(kp.planets.Moon.longitude));
 assert.notEqual(row('planets','Moon')[1],row('kp-positions','Moon')[1]);
 assert.equal(find('kp-six-levels').rows.length,22);
 assert.deepEqual(row('kp-six-levels','2nd cusp').slice(1,3),[kp.kpCusps[1].starLord,kp.kpCusps[1].subLord]);
 assert.equal(row('arudhas','A12')[1],row('arudhas','UL')[1]);
 assert.match(find('argala').rows.map(r=>r[1]).join(' '),/A12/);
 assert.match(find('argala').rows.map(r=>r[1]).join(' '),/Ghatika Lagna/);
 assert.equal(sections.filter(s=>s.id.startsWith('annual-2026-subperiods-')).length,4);
 assert.ok(find('nadi-short-transits').rows.length>10);
 for(const [set,id] of [[lahiri,'subperiods-vimshottari'],[kp,'kp-vimshottari-detail']]){
  const ad=E.subPeriods(E.runningDasha(set.dashas.vimshottari,'2026-12-10').md),rows=find(id).rows;
  assert.equal(rows.length,ad.length);
  for(const [i,p] of ad.entries()){
   const printed=rows[i].slice(4).filter(Boolean).flatMap(cell=>cell.split('\n'));
   assert.deepEqual(printed,E.subPeriods(p).map(sub=>E.ABBR[sub.lord]+' '+new Date(sub.end).toISOString().replace('T',' ').slice(0,-5)));
  }
 }
 const expanded=R.reportSections(lahiri,{...config,widgets:['dashas'],dashaScope:'primary',dashaDetail:'all'},'2026-12-10');
 const md=expanded.find(s=>s.id==='dasha-vimshottari').rows;
 assert.equal(expanded.find(s=>s.id==='subperiods-vimshottari').rows.length,9*md.length);
});
test('printable HTML uses the same packed data sections without a dedicated cover page',()=>{
 const html=PDF.reportHTML(model,sections,config,'2026-12-10');assert.ok(html.includes('chart-grid'));assert.ok(html.includes('periods-grid'));assert.ok(!html.includes('header{break-after:page}'));assert.ok(html.includes('Vighati'));assert.ok(html.includes('Sarvatobhadra Chakra</title>'));assert.ok(!html.includes('Final client summary'));
});
test('a crowded South Indian chart keeps all ten point labels within their sign cell',()=>{
 const chart={id:2,signs:Object.fromEntries(E.POINTS.map(p=>[p,3]))},svg=UI.chartSVG(chart,{style:'south'}),labels=[...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]+)(?:<tspan[^>]*>[^<]*<\/tspan>)?<\/text>/g)].filter(m=>Object.values(E.ABBR).includes(m[3]));
 assert.equal(labels.length,10);for(const [,x,y]of labels){assert.ok(+x>290&&+x<380);assert.ok(+y>110&&+y<200);}
});
