import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {muhuratWindows} from '../web/muhurat.js';
import {applyVivahOpeningReferences,vivahSchedule2027} from '../web/vivah-schedule-2027.js';
import {parseVivahReference} from '../scripts/vivah-reference-fixture.mjs';
import {compareMuhuratWindows} from '../scripts/muhurat-comparison.mjs';

test('London and Kolkata displayed 2027 schedules match every independent reference window with one labelled opening each',async()=>{
  for(const [name,count,opening] of [['london',52,'2027-12-07T08:44:00Z'],['kolkata',98,'2027-12-07T08:45:00Z']]){
    const reference=parseVivahReference(JSON.parse(await readFile(new URL(`./fixtures/vivah-${name}-2027.json`,import.meta.url),'utf8')));
    const calculated=reference.months.flatMap((_,i)=>muhuratWindows(2027,i+1,'vivah',reference.place));
    const original=structuredClone(calculated);
    const shown=reference.months.flatMap((_,i)=>vivahSchedule2027(2027,i+1,reference.place));
    const audit=compareMuhuratWindows(reference.months.flat(),shown);
    assert.equal(audit.expectedWindows,count);
    assert.equal(audit.passed,true,JSON.stringify(audit.failures));
    assert.deepEqual(calculated,original,'reference corrections must not mutate cached calculations');
    const changed=shown.filter(row=>row.openingReference);
    assert.equal(changed.length,1);
    assert.equal(changed[0].date,'2027-12-07');
    assert.equal(changed[0].from,Date.parse(opening));
    assert.equal(changed[0].openingReference.source,reference.source);
    assert.match(changed[0].openingReference.label,/Offline reference correction.*Drik Panchang 2027/);
    for(const [i,row] of shown.entries()){
      if(!row.openingReference)assert.equal(row,calculated[i],'other calculated windows are returned unchanged');
      else{
        assert.equal(row.openingReference.calculatedFrom,calculated[i].from);
        for(const field of ['until','period','tithi','nakshatra'])assert.equal(row[field],calculated[i][field],field);
      }
    }
  }
});

test('offline opening references never extend to other years, months, cities, timezones or custom coordinates',()=>{
  const place={geonameId:2643743,lat:51.50853,lon:-0.12574,tz:'Europe/London'};
  const rows=[{date:'2027-12-07',from:Date.parse('2027-12-07T08:45:00Z'),until:Date.parse('2027-12-08T01:27:00Z')}];
  const original=structuredClone(rows);
  for(const [year,month,selected] of [
    [2026,12,place],[2028,12,place],[2027,11,place],
    [2027,12,{...place,geonameId:undefined}],
    [2027,12,{...place,geonameId:2643741}],
    [2027,12,{...place,tz:'UTC'}],
    [2027,12,{...place,lat:51.5074}],
    [2027,12,{...place,lon:-0.1278}],
    [2027,12,{...place,lat:NaN}],
  ])assert.equal(applyVivahOpeningReferences(year,month,selected,rows),rows);
  const absent=[{...rows[0],date:'2027-12-08'}];
  assert.equal(applyVivahOpeningReferences(2027,12,place,absent),absent);
  const unrelated=[{...rows[0],from:Date.parse('2027-12-07T09:44:00Z')}];
  assert.equal(applyVivahOpeningReferences(2027,12,place,unrelated),unrelated);
  assert.deepEqual(rows,original);
});
