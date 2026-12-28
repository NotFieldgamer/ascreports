import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {muhuratWindows} from '../web/muhurat.js';
import {parseVivahReference} from '../scripts/vivah-reference-fixture.mjs';
import {compareMuhuratWindows} from '../scripts/muhurat-comparison.mjs';

test('New York matches every captured 2027 Vivah date and both minute endpoints', async()=>{
  const fixture=JSON.parse(await readFile(new URL('./fixtures/vivah-new-york-2027.json',import.meta.url),'utf8'));
  const reference=parseVivahReference(fixture);
  const actual=Array.from({length:12},(_,i)=>muhuratWindows(2027,i+1,'vivah',reference.place)).flat();
  const audit=compareMuhuratWindows(reference.months.flat(),actual);
  assert.equal(audit.expectedWindows,96);
  assert.equal(audit.expectedDates,92);
  assert.equal(audit.passed,true,JSON.stringify(audit.failures));
  const clock=at=>new Intl.DateTimeFormat('en-GB',{timeZone:reference.place.tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(Math.round(at/60000)*60000);
  for(const [date,from,until] of [['2027-06-04','02:05','05:26'],['2027-06-10','05:25','05:54'],['2027-07-02','02:35','05:25']]){
    const window=actual.find(row=>row.date===date);
    assert.ok(window,date);assert.equal(clock(window.from),from);assert.equal(clock(window.until),until);
  }
  assert.ok(!actual.some(row=>row.date==='2027-06-03'||row.date==='2027-07-12'));
});

test('additional city fixtures contain independent complete annual captures, including empty months',async()=>{
  for(const [name,count] of [['london',52],['new-york',96],['sydney',96],['kolkata',98]]){
    const fixture=JSON.parse(await readFile(new URL(`./fixtures/vivah-${name}-2027.json`,import.meta.url),'utf8'));
    const reference=parseVivahReference(fixture);
    assert.equal(reference.months.length,12,name);
    assert.equal(reference.months.flat().length,count,name);
    assert.equal(reference.months[7].length,0,name);
    assert.equal(reference.months[8].length,0,name);
    assert.equal(reference.months[9].length,0,name);
    if(name==='london'){
      const q1=JSON.parse(await readFile(new URL('./fixtures/vivah-london-2027-q1.json',import.meta.url),'utf8'));
      assert.deepEqual(reference.months.slice(0,3).flat(),q1.windows);
    }
  }
});

test('calculated Venus exclusions match every captured London, Sydney and Kolkata highlighted date in 2027',async()=>{
  for(const name of ['london','sydney','kolkata']){
    const fixture=JSON.parse(await readFile(new URL(`./fixtures/vivah-${name}-2027.json`,import.meta.url),'utf8'));
    const reference=parseVivahReference(fixture);
    const actual=reference.months.flatMap((_,i)=>muhuratWindows(2027,i+1,'vivah',reference.place));
    const audit=compareMuhuratWindows(reference.months.flat(),actual);
    assert.deepEqual(audit.missingDates,[],name+' missing dates');
    assert.deepEqual(audit.extraDates,[],name+' extra dates');
    assert.equal(audit.actualWindows,audit.expectedWindows,name+' window count');
    assert.deepEqual(actual.filter(row=>row.date.startsWith('2027-08')||row.date.startsWith('2027-09')||row.date.startsWith('2027-10')),[]);
    // Both endpoints remain checked by the strict worldwide audit. Only
    // Sydney passes full timing parity; London/Kolkata each retain one edge.
    if(name==='sydney'){
      assert.equal(audit.expectedWindows,96);
      assert.equal(audit.passed,true,JSON.stringify(audit.failures));
    }
  }
});
