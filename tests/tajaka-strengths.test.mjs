import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as Astronomy from 'astronomy-engine';
import {createModel,PLANETS,angleDiff,tropicalLongitude,siderealLongitude} from '../web/engine.js';
import {calculateHarsha,drekkanaBala,shadbalaComponentRows,mercuryBalaNature,saptavargajaReport,bhavaDirectionalBala,bhavaAspectBala} from '../web/strengths.js';
import {calculateAnnual,annualReportRows} from '../web/annual.js';
import {CAPTURE_RECIPE} from '../web/verification.js';
globalThis.Astronomy=Astronomy;
const profile={name:'Synthetic Tajaka test',date:'1992-08-15',time:'06:35:00',place:'Jaipur',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata',calculation:CAPTURE_RECIPE};

test('Raman house Dig bala uses sign classes and the Sagittarius/Capricorn half-sign boundaries',()=>{
  // Arts.127-131: human strongest in1, quadruped10, aquatic4, insect7.
  for(const [longitude,strongest]of [[65,1],[155,1],[185,1],[305,1],[254.9999,1],[255,10],[284.9999,10],[285,4],[5,10],[35,10],[125,10],[95,4],[335,4],[215,7]]){
    assert.equal(bhavaDirectionalBala(strongest,longitude),60);
    assert.equal(bhavaDirectionalBala((strongest+5)%12+1,longitude),0);
    assert.equal(bhavaDirectionalBala(strongest%12+1,longitude),50);
  }
  assert.equal(bhavaDirectionalBala(8,155),10,'Raman art.131 worked Virgo eighth-house example');
});

test('Bhava aspects use full positive Jupiter/Mercury and signed quarters for the other planets',()=>{
  const planets=Object.fromEntries(PLANETS.slice(0,7).map(name=>[name,{longitude:180}]));
  // At opposition all seven cast sixty virupas: full Ju+Me, quarters Ve+Mo,
  // and minus quarters Su+Ma+Sa. Nodes and Mercury association do not enter.
  assert.equal(bhavaAspectBala(planets,0,true),105);
  assert.equal(bhavaAspectBala(planets,0,false),75);
  planets.Mercury.longitude=0;
  assert.equal(bhavaAspectBala(planets,0,true),45);
});

test('Naisargika uses the published decimal constants captured independently from JHora',async()=>{
  const f=JSON.parse(await readFile(new URL('./fixtures/jhora-synthetic.json',import.meta.url))),index=f.shadbalaColumns.indexOf('naisargika');
  for(const date of ['1950-10-24','1992-08-15','2012-02-17']){
    const model=createModel({...profile,date});
    for(const row of model.strengths.shadbala)assert.equal(row.naisargika,f.shadbalaPending[row.name][index]);
  }
});
test('Harsha reproduces PVR textbook example 119, independently of Shadbala',()=>{
  // Vedic Astrology: An Integrated Approach, printed p.376, example119.
  const signs={Ascendant:9,Sun:10,Moon:11,Mars:11,Mercury:10,Jupiter:0,Venus:9,Saturn:0};
  const model={vargas:{1:{signs}},points:{solar:{available:true,isDay:false}}};
  assert.deepEqual(calculateHarsha(model).map(r=>r.score),[0,15,0,10,5,10,5]);
  const venusIn=house=>calculateHarsha({...model,vargas:{1:{signs:{...signs,Venus:(signs.Ascendant+house-1)%12}}}}).find(r=>r.name==='Venus');
  assert.equal(venusIn(5).house,5);assert.equal(venusIn(12).house,0);
  const polar=calculateHarsha({...model,points:{solar:{available:false}}});
  assert.ok(polar.every(r=>r.dayNight===null&&r.score===null));
});
test('Saptavargaja detail retains every raw contribution used by the planet total',()=>{
  for(const calculation of [CAPTURE_RECIPE,{...CAPTURE_RECIPE,d2:'traditional',d3:'traditional',d7:'traditional'}]){
    const model=createModel({...profile,calculation});assert.equal(model.strengths.sapta.length,49);
    for(const p of PLANETS.slice(0,7)){
      const rows=model.strengths.sapta.filter(r=>r.name===p);assert.equal(rows.length,7);
      const raw=rows.reduce((sum,r)=>sum+r.virupas,0),displayed=model.strengths.shadbala.find(r=>r.name===p).saptavargaja;
      assert.ok(Math.abs(raw-displayed)<=.00501);
    }
  }
});
test('selected Tajaka years recalculate the solar return, day/night and strengths at the annual place',()=>{
  for(const date of ['1950-10-24','1992-08-15','2012-02-17'])for(const mode of ['tropical','sidereal']){
    const n=createModel({...profile,date}),instants=new Set(),scores=new Set();
    for(const year of [2025,2026,2027,2030]){
      const a=calculateAnnual(n,year,{mode}),m=a.model;
      assert.equal(m.birth,new Date(Math.round(a.start)).toISOString());assert.equal(m.instant,a.start);assert.equal(m.strengths.context.instant,m.birth);
      assert.equal(a.age,year-Number(date.slice(0,4)));assert.equal(a.returnInfo.mode,mode);
      assert.ok(a.end>a.start&&a.end-a.start>364*86400000&&a.end-a.start<367*86400000);
      const lon=instant=>mode==='tropical'?tropicalLongitude('Sun',instant,CAPTURE_RECIPE.nodes,CAPTURE_RECIPE.positionMode):siderealLongitude('Sun',instant,CAPTURE_RECIPE.ayanamsa,CAPTURE_RECIPE.nodes,CAPTURE_RECIPE.positionMode);
      assert.ok(Math.abs(angleDiff(lon(a.returnInfo.rootInstant),lon(n.birth)))<1e-7);
      assert.ok(a.start>=a.returnInfo.rootInstant-1&&a.start-a.returnInfo.rootInstant<=1001);
      assert.equal(m.strengths.harsha[0].dayNight,m.points.solar.isDay?5:0);
      assert.equal(annualReportRows(a).find(([k])=>k==='Annual calculation instant UTC')[1],m.birth);
      assert.ok(!Object.keys(m.overrides).length);instants.add(a.start);scores.add(JSON.stringify(m.strengths.pancha.map(r=>r.score)));
    }
    assert.equal(instants.size,4);assert.ok(scores.size>1,'Panchavargiya must be recalculated, not copied between years');
  }
  const n=createModel(profile),home=calculateAnnual(n,2026),relocated=calculateAnnual(n,2026,{place:'London',lat:51.5072,lon:-.1276,tz:'Europe/London'});
  assert.equal(home.start,relocated.start);assert.notEqual(home.model.planets.Ascendant.longitude,relocated.model.planets.Ascendant.longitude);
  assert.equal(relocated.model.strengths.context.place,'London');assert.notDeepEqual(home.model.strengths.harsha,relocated.model.strengths.harsha);
  assert.throws(()=>calculateAnnual(n,2026,{mode:'unsupported'}),/tropical or sidereal/);
});

// Raman, Graha and Bhava Balas, example12; input longitudes from art.6.
// This independent check prevents fitting a different rule merely to the
// mostly-zero native sample. It does not establish JHora Drekkana parity.
test('declared Drekkana rule reproduces Raman example12 without fitting JHora reference values',()=>{
 const longitudes=[180+53/60+55/3600,311+17/60+19/3600,229+30/60+34/3600,181+31/60+34/3600,84+49/3600,171+9/60+56/3600,124+22/60+41/3600];
 assert.deepEqual(PLANETS.slice(0,7).map((p,i)=>drekkanaBala(p,longitudes[i])),[15,0,0,0,0,15,0]);
});
test('full Shadbala comparison grid preserves components, final totals and the luminary exclusion',()=>{
 const model=createModel(profile),rows=shadbalaComponentRows(model);
 assert.equal(rows.length,24);assert.ok(rows.every(row=>row.length===8));
 const total=rows.find(row=>row[0]==='Final · Total / virupas');
 assert.deepEqual(total.slice(1),model.strengths.shadbala.map(r=>String(r.total)));
 const motion=rows.find(row=>row[0]==='Cheshta · Cheshta');
 assert.match(motion[1],/excluded from total/);assert.match(motion[2],/excluded from total/);
 assert.ok(motion.slice(3).every(value=>!value.includes('excluded')));
});

test('Mercury requires a benefic association for the shared Paksha and Drik nature',()=>{
 const isolated={Sun:3,Moon:4,Mars:5,Mercury:2,Jupiter:6,Venus:7,Saturn:8};
 assert.equal(mercuryBalaNature(isolated,false).malefic,true);
 assert.equal(mercuryBalaNature({...isolated,Venus:2},false).malefic,false);
 assert.equal(mercuryBalaNature({...isolated,Venus:2,Sun:2},false).malefic,false);
 assert.equal(mercuryBalaNature({...isolated,Sun:2,Mars:2},false).malefic,true);
 const model=createModel(profile),packed=saptavargajaReport(model);
 assert.equal(packed.rows.length,7);assert.equal(packed.columns.length,8);
 for(const row of packed.rows)assert.deepEqual(row.slice(1),model.strengths.sapta.filter(r=>r.name===row[0]).map(r=>r.virupas));
});
