import {ephemeris} from './ephemeris.js';
import {BENGALURU_2027_MUHURATS} from './muhurat-bengaluru-2027.js';
import {DELHI_2027_MUHURATS} from './muhurat-delhi-2027.js';
import {MUMBAI_2027_MUHURATS} from './muhurat-mumbai-2027.js';

export const MUHURAT_YEAR = 2027;

const cityCalendars = new Map([
  [1261481, DELHI_2027_MUHURATS],
  [1275339, MUMBAI_2027_MUHURATS],
  [1277333, BENGALURU_2027_MUHURATS],
]);
function instantAt(midnight, time) {
  const [hours,minutes] = time.split(':').map(Number);
  return midnight + (hours * 60 + minutes) * 60000;
}

export function hasPublishedMuhurats(year, month, id, place) {
  const calendar = cityCalendars.get(place.geonameId);
  return year === MUHURAT_YEAR && Number.isInteger(month) && month >= 1 && month <= 12
    && place.tz === 'Asia/Kolkata' && !!calendar && Object.hasOwn(calendar,id);
}

export function publishedMuhurats(year, month, id, place) {
  if (!hasPublishedMuhurats(year,month,id,place)) return null;
  const prefix = `${year}-${String(month).padStart(2,'0')}-`;
  return cityCalendars.get(place.geonameId)[id][month - 1].map(([day,starts,ends,tithi,nakshatra]) => {
    const date = prefix + String(day).padStart(2,'0');
    const midnight = Date.parse(date + 'T00:00:00+05:30');
    const from = instantAt(midnight,starts), until = instantAt(midnight,ends);
    const sunset = ephemeris()?.riseSet(midnight,place.lat,place.lon,-1,'upper-limb','apparent');
    const period = from >= midnight + 86400000 || (sunset != null && from >= sunset) ? 'night'
      : until >= midnight + 86400000 || (sunset != null && until > sunset + 30000) ? 'day-night' : 'day';
    return {date,from,until,tithi,nakshatra,period,published:true};
  });
}
