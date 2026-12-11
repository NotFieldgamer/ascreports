import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8,zipSync} from 'fflate';
import {createModel} from '../web/engine.js';
import {CAPTURE_RECIPE,verificationData} from '../web/verification.js';
import {analysisFiles} from '../web/analysis-export.js';
import {reportSections} from '../web/readings.js';
import {jhoraComparison} from '../scripts/jhora-comparison.mjs';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;

const profile={name:'Active synthetic person',date:'1992-08-15',time:'06:35:00',place:'Jaipur',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata',calculation:CAPTURE_RECIPE};
test('comparison evidence is scoped to its recipe and never certifies a new profile',()=>{
  const model=createModel(profile),data=verificationData(model);
  assert.equal(data.recipeDifferences.length,0);
  assert.ok(data.notice.includes('does not certify this person'));
  assert.equal(data.groups.find(r=>r.area.includes('planetary war')).status,'Unresolved');
  const other=verificationData(createModel({...profile,calculation:{...CAPTURE_RECIPE,d7:'traditional'}}));
  assert.deepEqual(other.recipeDifferences,['d7']);
  assert.match(other.groups.find(r=>r.area==='Saptavargaja').status,/Outside captured/);
  const sidereal=verificationData(model,{annualMode:'sidereal'});
  assert.match(sidereal.groups.find(r=>r.area==='Annual return; D7, D10, D16').status,/Outside captured/);
  const imported=verificationData(createModel(profile,{longitudes:{Moon:45}}));
  assert.equal(imported.suppliedValuesPresent,true);
  assert.match(imported.groups.find(r=>r.area==='Saptavargaja').status,/Outside captured/);
});
test('analysis archive preserves visual charts, exact inputs, limits and source overrides for one person',()=>{
  const model=createModel({...profile,secretKey:'MUST_NOT_EXPORT',attachments:[{name:'MUST_NOT_EXPORT'}],notes:'MUST_NOT_EXPORT'}),config={widgets:['planets','charts','strengths'],charts:[1,9],systems:[],annualMode:'sidereal',chartStyle:'south'};
  const sections=reportSections(model,config,'2026-12-12'),before=JSON.stringify(model),files=unzipSync(zipSync(analysisFiles(model,sections,config,'2026-12-12')));
  assert.equal(JSON.stringify(model),before,'Export must not mutate chart inputs');
  const manifest=JSON.parse(strFromU8(files['manifest.json']));
  assert.equal(manifest.birthUTC,'1992-08-15T01:05:00.000Z');
  assert.equal(manifest.annualSettings.mode,'sidereal');
  assert.equal(manifest.verification.calculation.d7,'reverse');
  assert.match(strFromU8(files['report.html']),/JHora comparison status/);
  assert.match(strFromU8(files['charts/natal-D-9-south.svg']),/xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(strFromU8(files['READ-ME.txt']),/Shadbala totals.*unresolved/);
  assert.ok(Object.keys(files).some(k=>k.endsWith('.csv')));
  assert.ok(!Object.values(files).some(bytes=>strFromU8(bytes).includes('MUST_NOT_EXPORT')));
});
test('actual-versus-reference audit exposes known discrepancies rather than hiding them behind passing bounds',async()=>{
  const audit=await jhoraComparison();
  assert.equal(audit.rows.filter(r=>r.area==='D-7'||r.area==='D-10'||r.area==='D-16').length,60);
  assert.ok(audit.rows.filter(r=>r.area==='D-7'||r.area==='D-10'||r.area==='D-16').every(r=>r.error===0));
  assert.ok(audit.rows.some(r=>r.area==='drekkana'&&r.status==='Mismatch'));
  assert.ok(audit.rows.some(r=>r.area==='cheshta'&&r.status==='Residual within regression bound'));
  assert.ok(audit.rows.some(r=>r.area==='mudda'&&Math.abs(r.error)>1&&r.status==='Residual within regression bound'));
  assert.ok(audit.sources.every(s=>/^[a-f0-9]{64}$/.test(s.sha256)));
});
