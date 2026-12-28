import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {parseVivahReference,referenceClock} from '../scripts/vivah-reference-fixture.mjs';

test('reference clocks preserve local overnight dates across spring DST and year boundaries', () => {
  assert.equal(referenceClock('2027-03-27','27:30','Europe/London'),Date.parse('2027-03-28T02:30:00Z'));
  assert.equal(referenceClock('2027-03-13','27:30','America/New_York'),Date.parse('2027-03-14T07:30:00Z'));
  assert.equal(referenceClock('2027-12-31','25:00','Pacific/Kiritimati'),Date.parse('2027-12-31T11:00:00Z'));
  assert.equal(referenceClock('2027-01-01','06:00','Asia/Kathmandu'),Date.parse('2027-01-01T00:15:00Z'));
});

test('ambiguous or nonexistent source clocks cannot silently become passing references', () => {
  assert.throws(()=>referenceClock('2027-03-27','25:30','Europe/London'),/gap/i);
  assert.throws(()=>referenceClock('2027-11-06','25:30','America/New_York'),/twice/i);
  assert.equal(referenceClock('2027-11-06','25:30@-04:00','America/New_York'),Date.parse('2027-11-07T05:30:00Z'));
  assert.equal(referenceClock('2027-11-06','25:30@-05:00','America/New_York'),Date.parse('2027-11-07T06:30:00Z'));
  assert.throws(()=>referenceClock('2027-07-01','12:00@+00:00','Europe/London'),/offset/i);
});

test('reference fixtures require all twelve captured months and the matching source city', async () => {
  const fixture = JSON.parse(await readFile(new URL('./fixtures/vivah-chennai-2027.json',import.meta.url),'utf8'));
  const parsed = parseVivahReference(fixture);
  assert.equal(parsed.months.flat().length,99);
  const december = parsed.months[11].find(row=>row.date==='2027-12-07');
  assert.equal(december.from,Date.parse('2027-12-07T14:14:00+05:30'));
  assert.equal(december.until,Date.parse('2027-12-08T06:19:00+05:30'));
  const missing = structuredClone(fixture);delete missing.months[8];
  assert.throws(()=>parseVivahReference(missing),/Missing captured month/);
  assert.throws(()=>parseVivahReference({...fixture,place:{...fixture.place,geonameId:2643743}}),/same 2027/);
  const duplicate = structuredClone(fixture);duplicate.months[1]+=';15 06:35-14:13';
  assert.throws(()=>parseVivahReference(duplicate),/Duplicate/);
});
