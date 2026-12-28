import {birthUTC} from '../web/engine.js';

const DAY = 86400000;
const clockPattern = '(?:[0-3]\\d|4[0-7]):[0-5]\\d(?:@[+-](?:0\\d|1[0-4]):[0-5]\\d)?';
const pairPattern = new RegExp(`^(${clockPattern})-(${clockPattern})$`);

// Reference clocks are civil times, not durations after midnight. Adding
// hours to UTC midnight gives wrong answers on 23/25-hour DST days.
export function referenceClock(date, value, tz) {
  if (!/^2027-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0,10) !== date)
    throw Error('Reference date must be a real date in 2027.');
  if (!new RegExp(`^${clockPattern}$`).test(value)) throw Error('Invalid reference clock: '+value);
  const [clock,explicitOffset] = value.split('@');
  const [hours,minutes] = clock.split(':').map(Number);
  const day = new Date(Date.parse(date)+Math.floor(hours/24)*DAY).toISOString().slice(0,10);
  const time = `${String(hours%24).padStart(2,'0')}:${String(minutes).padStart(2,'0')}`;
  let utcOffset;
  if (explicitOffset) {
    const [h,m] = explicitOffset.slice(1).split(':').map(Number);
    utcOffset = (explicitOffset[0]==='-'?-1:1)*(h+m/60);
  }
  const instant = +birthUTC({date:day,time,tz,utcOffset});
  const formatter = new Intl.DateTimeFormat('en-GB',{
    timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',
  });
  const fields = Object.fromEntries(formatter.formatToParts(instant).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  if (`${fields.year}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}` !== `${day}T${time}`)
    throw Error('The explicit UTC offset does not match the reference location and civil time.');
  return instant;
}

export function parseVivahReference(fixture) {
  const {place,months} = fixture;
  if (fixture.year != null && fixture.year !== 2027) throw Error('Only 2027 references are supported.');
  if (!place?.name || !Number.isFinite(place.lat) || Math.abs(place.lat)>89
    || !Number.isFinite(place.lon) || Math.abs(place.lon)>180 || !place.tz)
    throw Error('A reference requires a named location, coordinates and IANA timezone.');
  new Intl.DateTimeFormat('en-GB',{timeZone:place.tz});
  const source = new URL(fixture.source);
  if (!['www.drikpanchang.com','drikpanchang.com'].includes(source.hostname)
    || source.protocol !== 'https:' || source.searchParams.get('year') !== '2027'
    || Number(source.searchParams.get('geoname-id')) !== place.geonameId)
    throw Error('The reference source must identify the same 2027 Drik Panchang city.');
  const result = [];
  for (let month=1;month<=12;month++) {
    if (typeof months?.[month] !== 'string') throw Error(`Missing captured month ${month} for ${place.name}.`);
    const rows = [], seen = new Set();
    for (const text of months[month].split(';').filter(Boolean)) {
      const dayMatch = /^(\d{1,2}) (.+)$/.exec(text);
      if (!dayMatch) throw Error('Invalid reference day: '+text);
      const [,day,times] = dayMatch;
      if (+day<1 || +day>new Date(Date.UTC(2027,month,0)).getUTCDate()) throw Error('Invalid reference day: '+day);
      const date = `2027-${String(month).padStart(2,'0')}-${day.padStart(2,'0')}`;
      for (const pair of times.split(',')) {
        const match = pairPattern.exec(pair);
        if (!match) throw Error('Invalid reference window: '+pair);
        const from = referenceClock(date,match[1],place.tz), until = referenceClock(date,match[2],place.tz);
        if (until<=from) throw Error('Reference windows must end after they begin.');
        const key = `${date}/${from}/${until}`;
        if (seen.has(key)) throw Error('Duplicate reference window: '+date);
        seen.add(key);rows.push({date,from,until});
      }
    }
    result.push(rows);
  }
  return {year:2027,place:{...place},source:source.href,months:result};
}
