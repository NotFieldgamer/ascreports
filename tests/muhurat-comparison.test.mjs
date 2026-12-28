import assert from 'node:assert/strict';
import test from 'node:test';
import {compareMuhuratWindows} from '../scripts/muhurat-comparison.mjs';

const window = (date,from,until) => ({date,from:Date.parse(from),until:Date.parse(until)});
const overnight = window('2027-07-01','2027-07-02T02:50:00+05:30','2027-07-02T05:27:00+05:30');

test('strict Muhurat comparison preserves the Panchang date and checks both overnight endpoints', () => {
  assert.equal(compareMuhuratWindows([overnight],[{...overnight,from:overnight.from+29000}]).passed,true);
  for (const actual of [
    {...overnight,date:'2027-07-02'},
    {...overnight,from:overnight.from+31000},
    {...overnight,until:overnight.until-31000},
  ]) assert.equal(compareMuhuratWindows([overnight],[actual]).passed,false);
});

test('strict Muhurat comparison rejects extra, missing and duplicate windows', () => {
  const later = {...overnight,from:overnight.from+60000};
  for (const [expected,actual] of [
    [[overnight],[overnight,later]],
    [[overnight,later],[overnight]],
    [[overnight],[overnight,overnight]],
    [[overnight,later],[overnight,overnight]],
  ]) assert.equal(compareMuhuratWindows(expected,actual).passed,false);
  const result = compareMuhuratWindows([overnight,later],[later,overnight]);
  assert.equal(result.passed,true);
  assert.equal(result.exactWindows,2);
});
