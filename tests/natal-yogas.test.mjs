import assert from 'node:assert/strict';
import test from 'node:test';
import * as Astronomy from 'astronomy-engine';
import {createModel, EXALTATION_SIGNS, houseFrom, POINTS} from '../web/engine.js';
import {nabhasaYogas} from '../web/nabhasa.js';
import {natalYogaFindings, natalYogaSections, natalYogaSummary} from '../web/natal-yogas.js';
import {yogaOverview} from '../web/yoga-view.js';
import {dataReportConfig} from '../web/report-options.js';
import {reportSections} from '../web/readings.js';
import {createPDFDocument} from '../web/report.js';
import {jsPDF} from 'jspdf';
import {applyPlugin} from 'jspdf-autotable';

globalThis.Astronomy = Astronomy;

const baseline = {Ascendant:0, Sun:1, Moon:5, Mars:3, Mercury:2, Jupiter:9, Venus:10, Saturn:7, Rahu:4, Ketu:10};
function chart(changes = {}, degrees = {}, navamsa = {}) {
  const signs = {...baseline, ...changes};
  const planets = Object.fromEntries(POINTS.map(p => [p, {longitude: signs[p] * 30 + (degrees[p] ?? 15), retrograde: false}]));
  return {
    planets, vargas: {1: {signs, source: 'Calculated'}, 9: {signs: {...signs, ...navamsa}, source: 'Calculated'}},
    calculation: {ayanamsa: 'Lahiri'}, overrides: {},
    strengths: {
      shadbala: [{name: 'Mars', rupas: 6.25, minimum: 5, source: 'Calculated'}],
      vimsopaka: [{name: 'Mars', shodasavarga: 16.25, source: 'JHora / practitioner override'}],
    },
  };
}

const finding = (model, name) => natalYogaFindings(model).find(row => row.name.startsWith(name));

test('each Mahapurusha requires both its own or exaltation sign and a kendra', () => {
  for (const [name, planet, own] of [
    ['Ruchaka', 'Mars', 7], ['Bhadra', 'Mercury', 2], ['Hamsa', 'Jupiter', 8],
    ['Malavya', 'Venus', 1], ['Shasha', 'Saturn', 10],
  ]) {
    const exalted = EXALTATION_SIGNS[planet];
    assert.equal(finding(chart({Ascendant: exalted, [planet]: exalted}), name).status, 'Formed');
    assert.equal(finding(chart({Ascendant: own, [planet]: own}), name).status, 'Formed');
    assert.equal(finding(chart({Ascendant: (exalted + 1) % 12, Moon: exalted, [planet]: exalted}), name).status, 'Moon variant');
    assert.equal(finding(chart({Ascendant: (exalted + 1) % 12, Moon: (exalted + 2) % 12, [planet]: exalted}), name).status, 'Absent');
  }
  assert.equal(finding(chart({Ascendant: 3, Mars: 3}), 'Ruchaka').status, 'Absent');
});

test('Vasumati requires the whole trio inside upachayas counted from one reference', () => {
  assert.match(finding(chart(), 'Vasumati').evidence, /Lagna: Mercury Gemini \(H3\), Jupiter Capricorn \(H10\), Venus Aquarius \(H11\)/);
  assert.equal(finding(chart(), 'Vasumati').status, 'Formed');
  const moonOnly = chart({Ascendant:1, Moon:0});
  assert.equal(finding(moonOnly, 'Vasumati').status, 'Formed');
  assert.match(finding(moonOnly, 'Vasumati').evidence, /Moon:/);
  assert.equal(finding(chart({Moon: 3, Mercury: 2, Jupiter: 5, Venus: 0}), 'Vasumati').status, 'Absent');
  assert.equal(finding(chart({Sun:2}), 'Vasumati').status, 'Placement only');
  assert.equal(finding(chart({Sun:5, Moon:0, Mercury:5, Jupiter:6, Venus:7}), 'Chandra Adhi').status, 'Placement only');
});

test('Gajakesari distinguishes qualified placement, combustion, and mixed longitude sources', () => {
  const good = chart({Sun: 0, Moon: 2, Jupiter: 3, Venus: 9});
  assert.equal(finding(good, 'Gajakesari').status, 'Formed');
  const close = chart({Sun: 3, Moon: 0, Jupiter: 3, Venus: 9}, {Sun:12, Jupiter:18});
  assert.equal(finding(close, 'Gajakesari').status, 'Placement only');
  assert.match(finding(close, 'Gajakesari').evidence, /Jupiter combust/);
  assert.equal(finding(close, 'Kesari').status, 'Formed');
  good.planets.Jupiter.longitude = 122;
  assert.match(finding(good, 'Gajakesari').evidence, /combustion unresolved/);
});

test('planetary lordship, exchanges and debility checks use whole-sign houses', () => {
  const exchange = chart({Sun:8, Jupiter:4});
  assert.match(finding(exchange, 'Parivartana (Maha)').evidence, /H5 lord Sun Sagittarius \(H9\).*H9 lord Jupiter Leo \(H5\)/);
  assert.ok(natalYogaFindings(exchange).some(row => row.name.startsWith('Dhana yoga') && /H5\/H9/.test(row.evidence)));
  const cancellation = chart({Moon:3, Jupiter:9, Saturn:3});
  assert.ok(natalYogaFindings(cancellation).some(row => row.name==='Neecha Bhanga' && /Jupiter Capricorn.*Saturn/.test(row.evidence)));
  const shadbala = natalYogaSections(cancellation).find(section=>section.id==='natal-yoga-strengths').rows.find(row => row[0]==='Mars');
  assert.equal(shadbala[3], '6.25 / 5.00');
  assert.equal(shadbala[4], '16.25 [supplied/mixed]');
  assert.match(shadbala[5], /Vargottama/);
});

test('yoga totals count distinct formations and keep Moon variants, qualifications and cancellations separate', () => {
  const rows=[
    {name:'Amala',status:'Formed',evidence:'Lagna'},
    {name:'Amala',status:'Formed',evidence:'Moon'},
    {name:'Kemadruma',status:'Formed by tested rule',evidence:'Tested condition'},
    {name:'Bhadra · Mahapurusha',status:'Moon variant',evidence:'Moon only'},
    {name:'Gajakesari',status:'Placement only',evidence:'Combust'},
    {name:'Vasumati (Vasumat)',status:'Absent',evidence:'No trio'},
    {name:'Neecha Bhanga',status:'Cancellation indicated',evidence:'Dispositor angular'},
    {name:'Yogakaraka',status:'Lordship',evidence:'Functional ownership'},
  ];
  const summary=natalYogaSummary(chart(),rows);
  assert.equal(summary.formedCount,2);
  assert.equal(summary.mahapurushaCount,0);
  assert.equal(summary.conditional.length,3);
  assert.equal(summary.cancellations.length,1);
  assert.equal(summary.absent.length,1);
  assert.equal(summary.formed.find(group=>group.name==='Amala').rows.length,2);
});

test('the personal overview always shows all five Mahapurusha checks and the two requested principal yogas', () => {
  const model=chart({Jupiter:4,Moon:5});
  model.profile={name:'A <personal> chart'};
  const summary=natalYogaSummary(model),html=yogaOverview(model);
  assert.deepEqual(summary.pancha.map(row=>row.title),['Bhadra','Shasha (Sasa)','Ruchaka','Malavya','Hamsa']);
  assert.equal(finding(model,'Gajakesari').status,'Absent');
  for(const name of ['Bhadra','Shasha (Sasa)','Ruchaka','Malavya','Hamsa','Gajakesari','Vasumati (Vasumat)'])assert.ok(html.includes(`data-yoga-name="${name}"`),name);
  assert.ok(html.includes('A &lt;personal&gt; chart'));
  assert.ok(!html.includes('A <personal> chart'));
  const pancha=natalYogaSections(model).find(section=>section.id==='natal-yoga-pancha');
  assert.equal(pancha.rows.length,5);
  assert.match(natalYogaSections(model)[0].paragraphs[0],/distinct yogas formed/);
});

test('named variants and reference pairs do not inflate a yoga family count', () => {
  const names=['Lakshmi (Parashara)','Lakshmi (Phaladeepika)','Chandra Adhi','Lagna Adhi','Parivartana (Maha)','Parivartana (Dainya)'];
  const summary=natalYogaSummary(chart(),names.map(name=>({name,status:'Formed',evidence:name})));
  assert.equal(summary.formedCount,3);
  assert.deepEqual(summary.formed.map(group=>group.name),['Lakshmi','Adhi','Parivartana']);
  assert.ok(summary.formed.every(group=>group.rows.length===2));
});

test('Kalanidhi requires Jupiter in H2/H5 and contact from both Mercury and Venus', () => {
  assert.equal(finding(chart({Sun:0,Jupiter:1,Mercury:1,Venus:1}),'Kalanidhi').status,'Formed');
  assert.equal(finding(chart({Sun:0,Jupiter:1,Mercury:7,Venus:7,Saturn:10}),'Kalanidhi').status,'Formed');
  assert.equal(finding(chart({Sun:0,Jupiter:1,Mercury:1,Venus:5}),'Kalanidhi'),undefined);
  assert.equal(finding(chart({Sun:0,Jupiter:2,Mercury:2,Venus:2}),'Kalanidhi'),undefined);
});

test('Shankha retains the required lord strength and Chamara checks the eligible shared house', () => {
  const strong=chart({Sun:1,Mercury:4});
  assert.equal(finding(strong,'Shankha').status,'Formed');
  strong.strengths.shadbala[0].rupas=4.9;
  assert.equal(finding(strong,'Shankha'),undefined);
  assert.equal(finding(chart({Jupiter:8,Venus:8}),'Chamara').status,'Formed');
  assert.equal(finding(chart({Jupiter:8,Venus:7}),'Chamara'),undefined);
});

test('Kalpadruma uses both rasi and navamsa dispositors in the published four-planet chain', () => {
  // PVR chapter 11: Leo Lagna, Sun Aquarius, Saturn Libra, Venus Aries;
  // Saturn in Aquarius navamsa produces Sun → Saturn → Venus / Saturn.
  const example=chart({Ascendant:4,Sun:10,Saturn:6,Venus:0},{},{Saturn:10});
  assert.match(finding(example,'Kalpadruma').evidence,/Sun → Saturn → Venus → Saturn/);
  const changed=chart({Ascendant:4,Sun:10,Saturn:6,Venus:0},{},{Saturn:2});
  assert.equal(finding(changed,'Kalpadruma'),undefined);
});

test('additional classical formations retain their full house, dignity and strength requirements', () => {
  const bheri=chart({Sun:0,Moon:1,Mars:2,Mercury:11,Jupiter:8,Venus:6});
  bheri.strengths.shadbala.push({name:'Jupiter',rupas:7,minimum:6.5});
  assert.equal(finding(bheri,'Bheri').status,'Formed');
  bheri.vargas[1].signs.Mercury=5;
  assert.equal(finding(bheri,'Bheri'),undefined);
  assert.equal(finding(chart({Jupiter:3}),'Mridanga').status,'Formed');
  assert.equal(finding(chart({Jupiter:2}),'Mridanga'),undefined);
  assert.equal(finding(chart({Ascendant:8,Sun:5,Mercury:5}),'Srinatha').status,'Formed');
  assert.equal(finding(chart({Ascendant:8,Sun:6,Mercury:5}),'Srinatha'),undefined);
  assert.equal(finding(chart({Ascendant:1,Venus:1,Moon:5,Jupiter:5,Saturn:10}),'Kusuma').status,'Formed');
  assert.equal(finding(chart({Ascendant:1,Venus:1,Moon:5,Jupiter:5,Saturn:9}),'Kusuma'),undefined);
  assert.equal(finding(chart({Sun:3,Moon:4,Mars:7,Mercury:0,Jupiter:8}),'Matsya').status,'Formed');
  assert.equal(finding(chart({Sun:3,Moon:4,Mars:7,Mercury:0,Jupiter:9}),'Matsya'),undefined);
  const kurma={Sun:1,Moon:5,Mars:0,Mercury:2,Jupiter:4,Venus:6,Saturn:10,Rahu:2,Ketu:8};
  assert.equal(finding(chart(kurma),'Kurma').status,'Formed');
  assert.equal(finding(chart({...kurma,Moon:6}),'Kurma'),undefined);
});

test('Nabhasa uses the seven classical planets and applies shape precedence over sign count', () => {
  const planets = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
  const withHouses = houses => {
    const signs = Object.fromEntries(planets.map((planet, i) => [planet, houses[i] - 1]));
    return nabhasaYogas(planets, signs, p => houseFrom(signs[p], 0), p => ['Mercury','Jupiter','Venus'].includes(p));
  };
  const angularPair = withHouses([1,4,1,4,1,4,1]);
  assert.ok(angularPair.some(row => row.name === 'Gada (Nabhasa)'));
  assert.ok(!angularPair.some(row => row.name === 'Yuga (Nabhasa)'));
  assert.deepEqual(withHouses([1,3,1,3,1,3,1]).map(r => r.name), ['Yuga (Nabhasa)']);
  assert.ok(withHouses([2,3,4,5,6,7,8]).some(row => row.name === 'Ardha Chandra (Nabhasa)'));
});

test('saved PDF choices gain the yogas widget once and the report uses its selected ayanamsa', () => {
  assert.deepEqual(dataReportConfig({widgets:['strengths']}).widgets,['strengths','yogas']);
  assert.deepEqual(dataReportConfig({widgets:['strengths'],yogaWidgetVersion:1}).widgets,['strengths']);
  const profile = {name:'Yoga report fixture',date:'1992-08-15',time:'06:35',place:'Jaipur, India',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata'};
  const model = createModel(profile);
  const lahiri = createModel({...profile,calculation:{ayanamsa:'Lahiri'}});
  const report = reportSections(model,{widgets:['yogas'],reportZodiac:'Lahiri'},'2026-12-18');
  assert.deepEqual(report.filter(s=>s.id.startsWith('natal-yoga')),natalYogaSections(lahiri));
  const optedOut = reportSections(model,{widgets:['planets'],yogaWidgetVersion:1},'2026-12-18');
  assert.ok(!optedOut.some(s=>s.id.startsWith('natal-yoga')));
});

test('the Yoga PDF preserves the five highlighted checks, counts and all formation evidence', async () => {
  applyPlugin(jsPDF);
  const captured=[];
  function CheckedPDF(options){
    const doc=new jsPDF(options),original=doc.autoTable;
    doc.autoTable=function(table){
      captured.push(table.body);
      original.call(doc,table);
      assert.ok(doc.lastAutoTable.finalY<=279.1,'yoga evidence overlaps the page footer');
      return doc;
    };
    return doc;
  }
  globalThis.jspdf={jsPDF:CheckedPDF};
  try {
    const model=createModel({name:'Personal yoga export',date:'1992-08-15',time:'06:35',place:'Jaipur, India',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata'});
    const sections=natalYogaSections(model);
    const doc=await createPDFDocument(model,sections,{practitioner:'Ascreports'},'2026-12-25');
    assert.ok(doc.getNumberOfPages()>0);
    assert.equal(captured.length,3);
    assert.equal(captured.flat().length,sections.reduce((sum,section)=>sum+section.rows.length,0));
    const pancha=captured[1];
    assert.deepEqual(pancha.map(row=>row[0]),['Bhadra','Shasha (Sasa)','Ruchaka','Malavya','Hamsa']);
    assert.ok(captured[0].some(row=>row[0]==='Gajakesari'));
    assert.ok(captured[0].some(row=>row[0]==='Vasumati (Vasumat)'));
  } finally {delete globalThis.jspdf;}
});
