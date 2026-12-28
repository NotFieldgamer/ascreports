import {angleDiff, DAY, NAKSHATRAS, norm, PLACES, siderealLongitude} from './engine.js';
import {ephemeris} from './ephemeris.js';
import {vivahAstronomy2027} from './vivah-astronomy-2027.js';
import {vivahPlace2027} from './muhurat-locations-2027.js';
import {vivahVisibility2027} from './vivah-visibility-2027.js';

const minute = 60000, hour = 60 * minute;
export const DEFAULT_MUHURAT_PLACE = {...PLACES[0], name:'New Delhi, Delhi, India', lat:28.63576, lon:77.22445, geonameId:1261481};
export const MIN_MUHURAT_MINUTES = 2;
const gentle = [4, 5, 12, 14, 17, 21, 26, 27];
const commonDays = [1, 3, 4, 5];
const favorableTithis = [2, 3, 5, 6, 7, 10, 11, 12, 13];
const openTithis = [1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15];
const studyStars = [1, 4, 5, 7, 8, 12, 13, 14, 15, 17, 21, 22, 23, 24, 26, 27];
const calendarAtmosphere = {pressure:1010,temperature:10};

export const MUHURAT_GROUPS = [
  {name:'Family and marriage', options:[
    {id:'vivah', name:'Vivah · wedding', stars:[4,5,10,12,13,15,17,19,21,26,27], sunSigns:[0,1,2,6,7,9,10], checkAsta:true, lunarCalendar:true, overnight:true, atmosphere:calendarAtmosphere, minimumMinutes:5, source:'https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html'},
    {id:'engagement', name:'Sagai or Roka · engagement', days:commonDays, stars:gentle, tithis:favorableTithis, overnight:true},
    {id:'namkaran', name:'Namkaran · naming', days:commonDays, stars:studyStars, tithis:[1,2,3,5,7,10,11,12,13]},
    {id:'annaprashan', name:'Annaprashan · first solid food', days:commonDays, stars:[1,5,7,8,12,13,14,15,17,22,23,24], tithis:favorableTithis},
    {id:'mundan', name:'Mundan · first haircut', days:commonDays, stars:[1,5,7,8,13,14,15,17,22,23,24,27], tithis:[2,3,5,7,10,11,13]},
    {id:'karnavedha', name:'Karnavedha · ear piercing', days:commonDays, stars:[1,5,7,8,12,13,14,15,17,22,23,27], tithis:favorableTithis},
    {id:'upanayana', name:'Upanayana · sacred thread', days:[0,1,3,4,5], stars:[...studyStars,6,9,11,19,20,25], tithis:[2,3,5,10,11,12], waningTithis:[2,3,5], daylightCutoff:0.6},
  ]},
  {name:'Home, property and business', options:[
    {id:'griha', name:'Griha Pravesh · housewarming', days:[1,3,4,5,6], stars:[4,5,12,14,17,21,26,27], tithis:[2,3,5,7,10,11,13], waningTithis:[1,2,3,5,7,10,11], checkAsta:true, lunarCalendar:true, overnight:true, calendarScreen:true, source:'https://www.drikpanchang.com/shubh-dates/griha-pravesh-dates-with-muhurat.html'},
    {id:'bhoomi', name:'Bhoomi Pujan · foundation ceremony', days:commonDays, stars:[4,5,12,13,14,18,21,22], tithis:[1,2,3,5,6,7,10,11,13], sunSigns:[0,1,3,4,6,7,9,10], overnight:true},
    {id:'property', name:'Property purchase or registration', days:[4,5], stars:[5,7,9,10,11,16,17,19,20,25,27], overnight:true, calendarScreen:true, source:'https://www.drikpanchang.com/shubh-dates/property-registration-auspicious-dates.html'},
    {id:'business', name:'Business or shop opening', days:commonDays, stars:[...gentle,1,8,13], tithis:favorableTithis, overnight:true},
    {id:'vehicle', name:'Vehicle purchase or delivery', days:[0,1,3,4,5], stars:[4,5,7,8,13,14,15,17,22,23,24,27], tithis:[3,5,6,8,10,11,13,15], waningTithis:[1,3,5,6,8,10,11,13], overnight:true, lunarCalendar:true, calendarScreen:true, atmosphere:calendarAtmosphere, latestStartHoursAfterSunrise:15, minimumMinutes:5, source:'https://www.drikpanchang.com/shubh-dates/vehicle-buying-auspicious-dates-with-muhurat.html'},
  ]},
  {name:'Learning and travel', options:[
    {id:'vidyarambh', name:'Vidyarambh · beginning education', days:commonDays, stars:studyStars, tithis:[2,3,5,6,10,11,12], overnight:true},
    {id:'travel', name:'Yatra · travel or pilgrimage', days:[1,3,4,5,6], stars:[1,5,7,8,13,14,15,17,22,23,24,27], tithis:openTithis, overnight:true},
  ]},
];

export const MUHURATS = MUHURAT_GROUPS.flatMap(group => group.options);
export const MUHURAT_METHOD = 'https://rteks.io/muhurta.pdf';
const lunarDayNames = ['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi','Purnima'];
const rahuEighth = [7, 1, 6, 4, 5, 3, 2];
const prohibitedWeddingYogas = new Set([1,6,9,10,13,15,17,19,27]);
const cache = new Map();
const lunationCache = new Map();
const weddingStarSpans = [];

export function panchangAt(instant, checkAsta = false, astronomy = null) {
  const moon = astronomy ? astronomy.longitude('Moon',instant) : siderealLongitude('Moon', instant, 'Lahiri', 'true', 'apparent');
  const sun = astronomy ? astronomy.longitude('Sun',instant) : siderealLongitude('Sun', instant, 'Lahiri', 'true', 'apparent');
  const state = {
    halfTithi: Math.floor(norm(moon - sun) / 6),
    star: Math.floor(moon / (40 / 3)) + 1,
    pada: Math.floor(moon / (10 / 3)) % 4 + 1,
    yoga: Math.floor(norm(moon + sun) / (40 / 3)) + 1,
    sunSign: Math.floor(sun / 30),
  };
  if (checkAsta) {
    const provider = ephemeris();
    const jupiter = provider.position('Jupiter', instant, 'Lahiri', 'true', 'apparent');
    const venus = provider.position('Venus', instant, 'Lahiri', 'true', 'apparent');
    const venusElongation = angleDiff(venus.longitude,sun);
    state.jupiterAsta = Math.abs(angleDiff(jupiter.longitude,sun)) <= 10;
    // Approximate disappearance and reappearance separately, using the 2027 Asta reference.
    state.venusAsta = venus.speed < 0 ? Math.abs(venusElongation) <= 8 : venusElongation >= -6 && venusElongation <= 8;
  }
  return state;
}

function transition(lo, hi, key, previous, get, precision = 1) {
  while (hi - lo > precision) {
    const mid = (lo + hi) / 2;
    if (get(mid)[key] === previous) lo = mid;
    else hi = mid;
  }
  return hi;
}

function weddingStarQuarter(instant, star, astronomy = null) {
  if (![10,19,27].includes(star)) return null;
  let span = weddingStarSpans.find(value => value.astronomy === astronomy && value.star === star && instant >= value.from && instant < value.until);
  if (!span) {
    const get = at => ({sameStar:panchangAt(at,false,astronomy).star === star});
    span = {
      star, astronomy,
      from:transition(instant - 1.5 * DAY,instant,'sameStar',false,get,astronomy?.transitionMs),
      until:transition(instant,instant + 1.5 * DAY,'sameStar',true,get,astronomy?.transitionMs),
    };
    if (weddingStarSpans.length >= 128) weddingStarSpans.shift();
    weddingStarSpans.push(span);
  }
  // The annual wedding calendar divides the complete Nakshatra duration into
  // quarters. Natal and daily Panchang padas retain their angular definition.
  return Math.min(4,Math.floor(4 * (instant - span.from) / (span.until - span.from)) + 1);
}

function annualLunations(year, astronomy = null) {
  const key = `${year}/${astronomy?.id || 'default'}`;
  if (lunationCache.has(key)) return lunationCache.get(key);
  const read = at => {
    const state = panchangAt(at,false,astronomy);
    return {beforeNewMoon:state.halfTithi >= 30,solarSign:state.sunSign};
  };
  const moons = [];
  const end = Date.UTC(year+1,0,1)+40*DAY;
  for (let from=Date.UTC(year,0,1)-40*DAY; from<end; from+=DAY) {
    if (!read(from).beforeNewMoon || read(from+DAY).beforeNewMoon) continue;
    const instant = transition(from,from+DAY,'beforeNewMoon',true,read,astronomy?.transitionMs);
    moons.push({instant,sign:read(instant).solarSign});
  }
  const lunations = moons.slice(0,-1).map((moon,index)=>({...moon,adhika:moon.sign===moons[index+1].sign}));
  if (lunationCache.size >= 4) lunationCache.delete(lunationCache.keys().next().value);
  lunationCache.set(key,lunations);
  return lunations;
}

function daySegments(start, end, rahu, rule, get, precision = 1) {
  const boundaries = [start, end, ...rahu];
  const keys = ['halfTithi', 'star'];
  if (rule.lunarCalendar) keys.push('lunarMonth');
  if (rule.id === 'vivah') keys.push('weddingQuarter','yoga');
  if (rule.sunSigns) keys.push('sunSign');
  if (rule.checkAsta) keys.push('jupiterAsta','venusAsta');
  let left = start;
  while (left < end) {
    const right = Math.min(left + 3 * hour, end);
    const from = get(left), to = get(right);
    for (const key of keys) if (from[key] !== to[key]) boundaries.push(transition(left, right, key, from[key], get,precision));
    left = right;
  }
  return [...new Set(boundaries)].sort((a,b) => a-b).slice(1).map((until, index, sortedTail) => ({
    from:index === 0 ? start : sortedTail[index - 1], until,
  }));
}

function matchingWindow(rule, state) {
  const waxing = state.halfTithi < 30;
  const tithi = Math.floor(state.halfTithi / 2) % 15 + 1;
  const vishti = state.halfTithi > 0 && state.halfTithi < 57 && state.halfTithi % 7 === 0;
  const weddingKaranaScoped = rule.id !== 'vivah' || (state.halfTithi - state.sunriseHalfTithi + 60) % 60 < 3;
  const allowed = waxing ? rule.tithis : rule.waningTithis || rule.tithis;
  if ((!rule.calendarScreen && vishti && weddingKaranaScoped) || state.jupiterAsta || state.venusAsta || !rule.stars.includes(state.star)
    || (allowed && ((!waxing && tithi === 15) || !allowed.includes(tithi)))
    || (rule.sunSigns && !rule.sunSigns.includes(state.sunSign))) return null;
  if (rule.checkAsta && state.lunarMonth?.adhika) return null;
  const lunarSign = state.lunarMonth?.sign;
  if (rule.id === 'griha' && ![0,1,6,7,9,10].includes(lunarSign)) return null;
  if (rule.id === 'vehicle' && lunarSign === 4 && !waxing) return null;
  // Vivah uses the Panchang Shuddhi screen described in the linked calendar.
  // Kinstughna, Shakuni and Naga remain excluded throughout the day.
  // The annual publication's Chatushpada exclusion, like Vishti, covers its
  // first three Karana phases. New York's July 2 fourth phase is unexcluded.
  // Annual-calendar compatibility screens the sunrise Yoga and its successor.
  // A third Yoga does not introduce a new exclusion. This is a publication
  // convention inferred from the reference windows, not a change to Panchang.
  const weddingYogaExcluded = prohibitedWeddingYogas.has(state.yoga)
    && (state.yoga - state.sunriseYoga + 27) % 27 < 2;
  if (rule.id === 'vivah' && (weddingChaturmas(state) || [0,57,59].includes(state.halfTithi)
    || (state.halfTithi===58 && weddingKaranaScoped) || weddingYogaExcluded
    || (state.weddingQuarter === 1 && (state.star === 10 || state.star === 19))
    || (state.weddingQuarter === 4 && state.star === 27))) return null;
  return {tithi:`${waxing ? 'Shukla' : 'Krishna'} ${lunarDayNames[tithi - 1]}`, nakshatra:NAKSHATRAS[state.star - 1]};
}

function weddingChaturmas(state) {
  const sign=state.lunarMonth?.sign;
  return (sign===2 && state.halfTithi>=20) || [3,4,5].includes(sign)
    || (sign===6 && state.halfTithi<20);
}

function localDateStamp(formatter, instant) {
  const parts = formatter.formatToParts(instant);
  const fields = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  return Date.UTC(fields.year, fields.month - 1, fields.day);
}

export function startOfLocalDay(formatter, date) {
  // Find the first civil instant even when a timezone jumps over midnight.
  let lo = date - DAY, hi = date + DAY;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (localDateStamp(formatter, mid) < date) lo = mid;
    else hi = mid;
  }
  return hi;
}

export function muhuratWindows(year, month, id, place = DEFAULT_MUHURAT_PLACE) {
  const rule = MUHURATS.find(option => option.id === id);
  if (!rule || !Number.isInteger(year) || year < 1900 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) return [];
  if (year === 2027 && id === 'vivah') place = vivahPlace2027(place);
  const {lat, lon, tz} = place;
  if (!Number.isFinite(lat) || Math.abs(lat) > 89 || !Number.isFinite(lon) || Math.abs(lon) > 180 || !tz) return [];
  const key = `${year}/${month}/${id}/${lat}/${lon}/${tz}`;
  if (cache.has(key)) return cache.get(key);
  const civilDay = new Intl.DateTimeFormat('en-GB', {timeZone:tz, year:'numeric', month:'numeric', day:'numeric'});
  const provider = ephemeris();
  if (!provider) throw new Error('Panchang calculations are still loading.');
  const astronomy = year === 2027 && id === 'vivah' ? vivahAstronomy2027(provider) : null;
  const solarEvent = (instant,direction) => astronomy
    ? astronomy.riseSet(instant,place,direction,rule.atmosphere)
    : provider.riseSet(instant,lat,lon,direction,'upper-limb','apparent',rule.atmosphere);
  const sunrises = new Map();
  function sunriseOn(dayStamp) {
    if (!sunrises.has(dayStamp)) {
      const midnight = startOfLocalDay(civilDay, dayStamp);
      const stamp = localDateStamp(civilDay, midnight);
      const sunrise = solarEvent(midnight,1);
      sunrises.set(dayStamp,{stamp, instant:sunrise != null && localDateStamp(civilDay,sunrise) === stamp ? sunrise : null});
    }
    return sunrises.get(dayStamp);
  }
  const windows = [];
  const venusVisibility=astronomy ? vivahVisibility2027(place,stamp=>startOfLocalDay(civilDay,stamp)) : null;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const wedding = id === 'vivah';
  const lunations = rule.lunarCalendar ? annualLunations(year,astronomy) : null;
  for (let day = 1; day <= days; day++) {
    const calendarDay = new Date(Date.UTC(year, month - 1, day));
    const weekday = calendarDay.getUTCDay(), date = calendarDay.toISOString().slice(0,10);
    if(venusVisibility && date>=venusVisibility.from && date<=venusVisibility.until)continue;
    if (rule.days && !rule.days.includes(weekday)) continue;
    const {stamp,instant:start} = sunriseOn(+calendarDay);
    if (stamp !== +calendarDay || start == null) continue;
    const sunset = solarEvent(start,-1);
    if (sunset == null || sunset <= start || sunset - start >= DAY) continue;
    const eighth = (sunset - start) / 8, rahuStart = start + eighth * rahuEighth[weekday], rahuEnd = rahuStart + eighth;
    let end = rule.daylightCutoff ? start + (sunset - start) * rule.daylightCutoff : sunset;
    if (rule.overnight) {
      // Hours after midnight remain part of the Panchang day that began at this sunrise.
      const {instant:nextSunrise} = sunriseOn(+calendarDay + DAY);
      if (nextSunrise != null && nextSunrise > sunset && nextSunrise - sunset < DAY) end = nextSunrise;
    }
    const screenRahu = !wedding && !rule.calendarScreen;
    const scheduledRahu = screenRahu ? [Math.min(end, rahuStart), Math.min(end, rahuEnd)] : [];
    const recent = new Map();
    const sunrisePanchang = wedding ? panchangAt(start,false,astronomy) : null;
    const get = instant => {
      if (!recent.has(instant)) {
        const state = panchangAt(instant,rule.checkAsta,astronomy);
        if (wedding) {
          if(venusVisibility)state.venusAsta=false; // The complete excluded Panchang dates were screened above.
          state.weddingQuarter = weddingStarQuarter(instant,state.star,astronomy);
          state.sunriseYoga = sunrisePanchang.yoga;
          // The corresponding annual Vishti screen covers the first three
          // Karana phases. A fourth does not truncate the published window.
          state.sunriseHalfTithi = sunrisePanchang.halfTithi;
        }
        if (lunations) state.lunarMonth = lunations.findLast(moon=>moon.instant<=instant);
        recent.set(instant,state);
      }
      return recent.get(instant);
    };
    // A sunrise-to-sunrise day that straddles an excluded solar month is skipped.
    if (wedding && (!rule.sunSigns.includes(get(start).sunSign) || !rule.sunSigns.includes(get(end - 1).sunSign))) continue;
    if (wedding && (weddingChaturmas(get(start)) || weddingChaturmas(get(end-1)))) continue;
    // These whole-day exclusions apply to an eligible sunrise Nakshatra.
    // An ineligible sunrise star must not discard a later eligible star
    // after the exclusion ends (London's February 20 and March 8 examples).
    const eligibleSunriseStar = wedding && rule.stars.includes(get(start).star);
    // An opening Shakuni/Chatushpada has no eligible Karana among the three
    // published phases. An opening Naga can reach eligible Bava as phase 3.
    if (eligibleSunriseStar && [57,58].includes(get(start).halfTithi)) continue;
    if (wedding) {
      const firstYoga = get(start).yoga, lastYoga = get(end - 1).yoga;
      // Annual-calendar compatibility: when an intervening prohibited Yoga
      // separates two favorable Yogas in this solar day, the day is omitted.
      // This three-phase case differs from an ordinary good-to-bad transition.
      // It is inferred from the published calendar, not a universal Yoga rule.
      const interveningYoga = firstYoga % 27 + 1;
      if (eligibleSunriseStar && rule.stars.includes(get(end-1).star) && (lastYoga - firstYoga + 27) % 27 === 2
        && !prohibitedWeddingYogas.has(firstYoga)
        && prohibitedWeddingYogas.has(interveningYoga)
        && !prohibitedWeddingYogas.has(lastYoga)) continue;
    }
    const sunriseStar = wedding ? get(start).star : null;
    for (const {from, until} of daySegments(start, end, scheduledRahu, rule, get,astronomy?.transitionMs)) {
      const midpoint = (from + until) / 2;
      // Its daily Nakshatra scope contains the sunrise star and its immediate successor.
      if (wedding && (get(midpoint).star - sunriseStar + 27) % 27 > 1) continue;
      if (screenRahu && midpoint >= rahuStart && midpoint < rahuEnd) continue;
      const conditions = matchingWindow(rule, get(midpoint));
      if (!conditions) continue;
      const previous = windows.at(-1);
      const continuous = previous?.date === date && previous.until === from;
      const begins = continuous ? previous.from : from;
      const startsTooLate = rule.latestStartHoursAfterSunrise && until > sunset
        && begins >= start + rule.latestStartHoursAfterSunrise * hour;
      const finish = startsTooLate ? sunset : until;
      if (finish <= from) continue;
      if (continuous) {
        previous.until = finish;
        if (previous.tithis.at(-1) !== conditions.tithi) previous.tithis.push(conditions.tithi);
        if (previous.nakshatras.at(-1) !== conditions.nakshatra) previous.nakshatras.push(conditions.nakshatra);
      } else {
        windows.push({date, sunset, from, until:finish, tithis:[conditions.tithi], nakshatras:[conditions.nakshatra]});
      }
    }
  }
  const matching = [];
  for (const {date,sunset,from,until,tithis,nakshatras} of windows) {
    if (until - from < (rule.minimumMinutes ?? MIN_MUHURAT_MINUTES) * minute) continue;
    const period = until <= sunset ? 'day' : from >= sunset ? 'night' : 'day-night';
    matching.push({date,from,until,period,tithi:tithis.join(', '),nakshatra:nakshatras.join(', ')});
  }
  if (cache.size >= 48) cache.delete(cache.keys().next().value);
  cache.set(key, matching);
  return matching;
}
