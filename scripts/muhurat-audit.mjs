import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {DEFAULT_MUHURAT_PLACE,MUHURATS,muhuratWindows} from '../web/muhurat.js';
import {publishedMuhurats} from '../web/muhurat-reference.js';
import {compareMuhuratWindows} from './muhurat-comparison.mjs';
import {parseVivahReference} from './vivah-reference-fixture.mjs';
import {vivahSchedule2027} from '../web/vivah-schedule-2027.js';

const useSchedule=process.argv.includes('--schedule');

const places = [
  {...DEFAULT_MUHURAT_PLACE,name:'New Delhi'},
  {name:'Mumbai',geonameId:1275339,lat:19.07283,lon:72.88261,tz:'Asia/Kolkata'},
  {name:'Bengaluru',geonameId:1277333,lat:12.97194,lon:77.59369,tz:'Asia/Kolkata'},
];
const references=[];
for(const name of ['chennai','new-york','sydney'])references.push(parseVivahReference(JSON.parse(await readFile(new URL(`../tests/fixtures/vivah-${name}-2027.json`,import.meta.url),'utf8'))));
const paths = process.argv.filter(arg=>arg.startsWith('--reference=')).map(arg=>arg.slice(12));
for (const path of paths) {
  const reference=parseVivahReference(JSON.parse(await readFile(path,'utf8')));
  if(references.some(existing=>existing.place.geonameId===reference.place.geonameId))throw Error('Duplicate reference city: '+reference.place.name);
  references.push(reference);
}
const captures = new Map(references.map(reference=>[reference.place,reference]));
places.push(...references.map(reference=>reference.place));
const types = (process.argv.find(arg=>arg.startsWith('--types='))?.slice(8) || 'vivah').split(',');
if (types.some(type=>!['vivah','vehicle','property','griha'].includes(type))) throw Error('Unsupported Muhurat type.');
const audits = [];
for (const place of places) for (const type of types) {
  const reference = captures.get(place);
  if (reference && type !== 'vivah') continue;
  const expected = [], actual = [];
  for (let month=1;month<=12;month++) {
    expected.push(...(reference ? reference.months[month-1] : publishedMuhurats(2027,month,type,place)));
    // Raw calculation and the displayed schedule have separate audit modes.
    actual.push(...(useSchedule && type==='vivah' ? vivahSchedule2027(2027,month,place) : muhuratWindows(2027,month,type,place)));
  }
  const source = reference?.source ?? `${MUHURATS.find(rule=>rule.id===type).source}?geoname-id=${place.geonameId}&year=2027`;
  const audit = {place,type,source,offlineOpeningCorrections:actual.filter(row=>row.openingReference).length,...compareMuhuratWindows(expected,actual)};
  audits.push(audit);
  console.log(`${place.name} ${type}: ${audit.passed?'PASS':'FAIL'}; ${audit.exactWindows}/${audit.expectedWindows} exact windows; missing dates ${audit.missingDates.join(', ')||'none'}; extra dates ${audit.extraDates.join(', ')||'none'}`);
}
const format = (row,place) => {
  if (!row) return '—';
  const clock = new Intl.DateTimeFormat('en-GB',{timeZone:place.tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return `${clock.format(Math.round(row.from/60000)*60000)} → ${clock.format(Math.round(row.until/60000)*60000)}`;
};
const markdown = [
  useSchedule ? '# 2027 displayed Muhurat schedule comparison' : '# 2027 computed Muhurat comparison',
  '',
  (useSchedule ? 'Compares the displayed schedule, including the two user-approved offline opening-time corrections for London and Kolkata on December 7, against saved Drik Panchang windows. All other Vivah dates and times remain calculated. ' : 'Compares the calculator directly against saved Drik Panchang reference windows, without runtime reference substitution. ')
    +'No calendar API or timing tolerance is used. Both endpoints must match at the minute precision displayed by the app. Extra windows and duplicate windows fail. Coverage is limited to the listed city/type cases and all twelve captured months; it does not establish exact parity for every city worldwide. Additional full-year Vivah references can be supplied with --reference=path. Civil clocks honor each city’s timezone and DST; ambiguous clocks require an explicit offset in the reference.',
  '',
  '| City | Type | Exact windows | Expected / computed dates | Missing dates | Extra dates |',
  '| --- | --- | --- | --- | --- | --- |',
  ...audits.map(a=>`| ${a.place.name} | ${a.type} | ${a.exactWindows}/${a.expectedWindows} | ${a.expectedDates} / ${a.actualDates} | ${a.missingDates.join(', ')||'none'} | ${a.extraDates.join(', ')||'none'} |`),
  ...audits.flatMap(a=>[
    '',`## ${a.place.name}: ${a.type}`,'',
    `Reference: [Drik Panchang](${a.source}).`,
    '',
    '| Panchang date | Window | Reference local times | Computed local times | Start / end difference (minutes) |',
    '| --- | --- | --- | --- | --- |',
    ...a.failures.map(f=>`| ${f.date} | ${f.window} | ${format(f.expected,a.place)} | ${format(f.actual,a.place)} | ${f.fromMinutes??'—'} / ${f.untilMinutes??'—'} |`),
  ]),
  '',
];
await mkdir('test-output',{recursive:true});
const report = `test-output/muhurat${paths.length?'-world':''}${useSchedule?'-schedule':''}-audit-2027`;
await writeFile(report+'.json',JSON.stringify({year:2027,mode:useSchedule?'displayed-schedule-with-offline-openings':'calculated',passed:audits.every(a=>a.passed),audits},null,2));
await writeFile(report+'.md',markdown.join('\n'));
console.log('Detailed comparison: '+report+'.md');
if (audits.some(a=>!a.passed)) process.exitCode = 1;
