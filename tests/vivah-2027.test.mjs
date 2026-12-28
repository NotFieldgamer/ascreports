import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {ephemeris} from '../web/ephemeris.js';
import {DEFAULT_MUHURAT_PLACE,muhuratWindows,panchangAt} from '../web/muhurat.js';
import {vivahAstronomy2027} from '../web/vivah-astronomy-2027.js';
import {vivahPlace2027} from '../web/muhurat-locations-2027.js';
import {compareMuhuratWindows} from '../scripts/muhurat-comparison.mjs';

test('London January–March 2027 includes the later eligible stars after sunrise exclusions', async () => {
  // Independently observed annual-calendar output. This fixture covers Q1
  // only; it cannot certify the unresolved overseas visibility exclusions.
  const reference=JSON.parse(await readFile(new URL('./fixtures/vivah-london-2027-q1.json',import.meta.url),'utf8'));
  const actual=reference.capturedMonths.flatMap(month=>muhuratWindows(2027,month,'vivah',reference.place));
  const audit=compareMuhuratWindows(reference.windows,actual);
  assert.equal(reference.windows.length,31);
  assert.equal(audit.passed,true,JSON.stringify(audit.failures));
  assert.equal(audit.expectedDates,29);
  for(const [date,from,until] of [
    ['2027-02-20','2027-02-21T05:57:00Z','2027-02-21T07:03:00Z'],
    ['2027-03-08','2027-03-09T04:28:00Z','2027-03-09T06:29:00Z'],
  ]){
    const window=actual.find(row=>row.date===date);
    assert.ok(window,date);
    assert.equal(Math.round(window.from/60000)*60000,Date.parse(from));
    assert.equal(Math.round(window.until/60000)*60000,Date.parse(until));
  }
});

test('named 2027 reference cities retain their published centre when geocoder data changes', () => {
  const selected = {name:'New Delhi',geonameId:1261481,lat:28.62137,lon:77.2148,tz:'Asia/Kolkata'};
  const before = {...selected};
  assert.deepEqual(muhuratWindows(2027,7,'vivah',selected),muhuratWindows(2027,7,'vivah',DEFAULT_MUHURAT_PLACE));
  assert.deepEqual(selected,before);
  const custom = {lat:28.62137,lon:77.2148,tz:'Asia/Kolkata'};
  assert.equal(vivahPlace2027(custom),custom);
  const distant = {...selected,lat:25};
  assert.equal(vivahPlace2027(distant),distant);
  assert.deepEqual(muhuratWindows(2027,7,'vivah',{...selected,lat:NaN}),[]);
});

test('2027 Vivah preserves each published near-half-minute opening without date or city exceptions', () => {
  const cases = [
    [DEFAULT_MUHURAT_PLACE,'2027-07-11','23:05'],
    [{lat:19.07283,lon:72.88261,tz:'Asia/Kolkata'},'2027-07-11','23:04'],
    [{lat:12.97194,lon:77.59369,tz:'Asia/Kolkata'},'2027-07-11','23:04'],
    [{lat:13.08784,lon:80.27847,tz:'Asia/Kolkata'},'2027-07-11','23:04'],
    [DEFAULT_MUHURAT_PLACE,'2027-12-07','14:14'],
    [{lat:19.07283,lon:72.88261,tz:'Asia/Kolkata'},'2027-12-07','14:15'],
    [{lat:12.97194,lon:77.59369,tz:'Asia/Kolkata'},'2027-12-07','14:14'],
    [{lat:13.08784,lon:80.27847,tz:'Asia/Kolkata'},'2027-12-07','14:14'],
  ];
  const provider = ephemeris(), at = Date.parse('2027-12-07T08:45:00Z');
  const ordinaryPanchang = panchangAt(at), natalMoon = provider.position('Moon',at);
  const clock = instant => new Date(Math.round(instant/60000)*60000+19800000).toISOString().slice(11,16);
  for (const [place,date,expected] of cases) {
    const window = muhuratWindows(2027,Number(date.slice(5,7)),'vivah',place).find(row=>row.date===date);
    assert.ok(window,date);
    assert.equal(clock(window.from),expected,`${date}/${place.lat}/${place.lon}`);
  }
  assert.equal(ephemeris(),provider);
  assert.deepEqual(panchangAt(at),ordinaryPanchang);
  assert.deepEqual(provider.position('Moon',at),natalMoon);
});

test('the 2027 solar compatibility convention handles western and fractional-hour time zones', () => {
  const samples = [
    [{lat:51.50853,lon:-0.12574,tz:'Europe/London'},'2027-03-10','+00:00','06:26:32','17:56:00'],
    [{lat:40.71427,lon:-74.00597,tz:'America/New_York'},'2027-03-10','-05:00','06:16:06','17:57:12'],
    [{lat:12.97194,lon:77.59369,tz:'Asia/Kolkata'},'2027-03-10','+05:30','06:30:29','18:29:32'],
  ];
  const astronomy = vivahAstronomy2027(ephemeris());
  for (const [place,date,offset,sunrise,sunset] of samples) {
    const midnight = Date.parse(`${date}T00:00:00${offset}`);
    for (const [direction,reference] of [[1,sunrise],[-1,sunset]]) {
      const actual = astronomy.riseSet(midnight,place,direction,{pressure:1010,temperature:10});
      const expected = Date.parse(`${date}T${reference}${offset}`);
      assert.ok(Math.abs(actual-expected)<1200,`${place.tz}/${direction}`);
    }
  }
  assert.equal(astronomy.riseSet(Date.parse('2027-06-21T00:00:00Z'),{lat:89,lon:0,tz:'UTC'},1),null);
});
