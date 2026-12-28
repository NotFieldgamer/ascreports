import {ascendant, DAY, siderealLongitude, signOf, SIGNS} from './engine.js';
import {ephemeris} from './ephemeris.js';
import {panchangAt, startOfLocalDay} from './muhurat.js';

export const MUHURAT_OPTIONS = [
  ['choghadiya','Choghadiya'], ['vehicle','Vehicle Purchase'], ['auspicious-yoga','Auspicious Yoga'],
  ['hora','Shubha Hora'], ['lagna','Lagna Table'], ['panchaka','Panchaka Rahita'],
  ['vivah','Vivah Muhurat'], ['gowri','Gowri Panchangam'], ['abhijit','Abhijit Muhurat'],
  ['griha','Griha Pravesh'], ['pachchakkhan','Jain Pachchakkhan'], ['do-ghati','Do Ghati Muhurat'],
  ['property','Property Purchase'], ['rahu','Rahu Kala'], ['shubha-dates','Shubha Dates'],
];

const MINUTE = 60000;
const weekdayLord = [0,3,6,2,5,1,4];
const horaLords = ['Sun','Venus','Mercury','Moon','Saturn','Jupiter','Mars'];
const horaNotes = ['Vigorous','Beneficial','Quick','Gentle','Sluggish','Fruitful','Aggressive'];
const choghadiyaDay = ['Udvega','Chara','Labha','Amrita','Kala','Shubha','Roga'];
const choghadiyaNight = ['Shubha','Amrita','Chara','Roga','Kala','Labha','Udvega'];
const nightChoghadiyaStart = [0,2,4,6,1,3,5];
const choghadiyaNotes = {Amrita:'Auspicious',Shubha:'Auspicious',Labha:'Favourable',Chara:'Neutral'};
const vaarVela = [3,6,1,4,7,2,5], kaalRatri = [5,3,1,6,4,2,0];
const rahuPart = [7,1,6,4,5,3,2];
const gowriNames = ['Uthi','Amirdha','Rogam','Laabam','Dhanam','Sugam','Soram','Visham'];
const gowriDay = [
  [0,1,2,3,4,5,6,7], [1,7,2,3,4,5,6,0], [2,3,4,5,6,0,7,1],
  [3,4,5,6,7,0,1,2], [4,5,6,0,1,7,2,3], [5,6,0,7,1,2,3,4], [6,0,7,1,2,3,4,5],
];
const gowriNight = [
  [4,5,6,7,0,1,2,3], [5,6,0,1,7,2,3,4], [6,0,7,1,2,3,4,5],
  [0,1,2,3,4,5,6,7], [1,7,2,3,4,5,6,0], [2,3,4,5,6,0,7,1], [3,4,5,6,0,7,1,6],
];
const ghatiNames = [
  'Rudra','Uraga','Mitra','Pitara','Vasu','Ambu','Vishwedeva','Vidhi','Brahma','Indra',
  'Indragni','Daitya','Varuna','Aryama','Bhaga','Ishwara','Ajaikapada','Ahirbudhnya','Pusha',
  'Ashwini Kumara','Yama','Agni','Brahma','Chandra','Aditi','Brihaspati','Vishnu','Surya','Tvashta','Samirana',
];
const avoidedGhatis = new Set([0,1,3,10,11,14,15,16,20,21]);
const panchakaNames = {1:'Mrityu',2:'Agni',4:'Raja',6:'Chora',8:'Roga'};
const amritSiddhi = [13,5,1,17,8,27,4];
const sarvartha = [
  [1,8,12,13,19,21,26], [4,5,8,17,22], [1,3,9,26], [3,4,5,13,17], [1,7,8,17,27], [1,7,17,22,27], [4,15,22],
];
const pushkarDays = [0,2,6], pushkarTithis = [2,7,12];
const raviOffsets = [4,6,9,10,13,20];
const solarMonths = new Map();

function solarMonth(year, month, place) {
  const provider = ephemeris();
  if (!provider) throw new Error('Panchang calculations are still loading.');
  const {lat,lon,tz} = place;
  const key = [year,month,lat,lon,tz].join('/');
  if (solarMonths.has(key)) return solarMonths.get(key);
  const civil = new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric'});
  const length = new Date(Date.UTC(year,month,0)).getUTCDate();
  const rise = stamp => {
    const midnight = startOfLocalDay(civil,stamp);
    const nextMidnight = startOfLocalDay(civil,stamp + DAY);
    const instant = provider.riseSet(midnight,lat,lon,1,'upper-limb','apparent');
    return instant != null && instant < nextMidnight ? instant : null;
  };
  const rises = Array.from({length:length + 1},(_, i) => rise(Date.UTC(year,month-1,i+1)));
  const days = [];
  for (let day=1; day<=length; day++) {
    const sunrise = rises[day-1], nextSunrise = rises[day];
    if (sunrise == null || nextSunrise == null) continue;
    const sunset = provider.riseSet(sunrise,lat,lon,-1,'upper-limb','apparent');
    if (sunset == null || sunset <= sunrise || sunset >= nextSunrise) continue;
    const anchor = new Date(Date.UTC(year,month-1,day));
    days.push({date:anchor.toISOString().slice(0,10),weekday:anchor.getUTCDay(),sunrise,sunset,nextSunrise});
  }
  if (solarMonths.size >= 48) solarMonths.delete(solarMonths.keys().next().value);
  solarMonths.set(key,days);
  return days;
}

function makeRow(day, from, until, title, note = '', points = []) {
  const period = from >= day.sunset ? 'night' : until > day.sunset ? 'day-night' : 'day';
  return {date:day.date,from,until,title,note,points,period};
}

function divide(day, count, labels) {
  return [[day.sunrise,day.sunset],[day.sunset,day.nextSunrise]].flatMap(([start,end],night) =>
    Array.from({length:count},(_,i) => {
      const at = fraction => start + (end-start)*fraction/count;
      const [title,note,...markers] = labels(night,i);
      const points = markers.map(([name,fraction]) => [name,at(i+fraction)]);
      return makeRow(day,at(i),at(i+1),title,note,points);
    }));
}

function choghadiya(day) {
  return divide(day,8,(night,i) => {
    const start = night ? nightChoghadiyaStart[day.weekday] : weekdayLord[day.weekday];
    const name = (night ? choghadiyaNight : choghadiyaDay)[(start+i)%7];
    const restricted = night ? (i%7 === kaalRatri[day.weekday] && 'Kaal Ratri')
      : (i === vaarVela[day.weekday] && 'Vaar Vela') || (name === 'Kala' && 'Kaal Vela');
    return [name,restricted ? restricted+' · Traditionally avoided' : choghadiyaNotes[name] || 'Traditionally avoided'];
  });
}

function hora(day) {
  return divide(day,12,(night,i) => {
    const index = (weekdayLord[day.weekday]+12*night+i)%7;
    return [horaLords[index],horaNotes[index]];
  });
}

function gowri(day) {
  return divide(day,8,(night,i) => {
    const index = (night ? gowriNight : gowriDay)[day.weekday][i];
    return [gowriNames[index],[0,1,3,4,5].includes(index) ? 'Favourable' : 'Traditionally avoided'];
  });
}

function pachchakkhan(day) {
  const names = ['First Prahar','Second Prahar','Third Prahar','Fourth Prahar'];
  const landmarks = [
    [[['Navkarshi',4/15]],[['Porshi',0],['Sadha Porshi',0.5]],[['Purimaddha',0]],[['Avaddha',0],['Chovihar',11/15]]],
    [[['Evening Pratikraman',0]],[['Santhara Porshi',0]],[['Nishita',0]],[['Morning Pratikraman',0]]],
  ];
  return divide(day,4,(night,i) => [names[i],night ? 'Night Prahar' : 'Day Prahar',...landmarks[night][i]]);
}

function doGhati(day) {
  return divide(day,15,(night,i) => {
    const index = night*15+i;
    return [ghatiNames[index],avoidedGhatis.has(index) ? 'Traditionally avoided' : 'Auspicious'];
  });
}

function abhijit(day) {
  const daylight = day.sunset-day.sunrise;
  return [makeRow(day,day.sunrise+daylight*7/15,day.sunrise+daylight*8/15,
    'Abhijit Muhurat',day.weekday === 3 ? 'Traditionally avoided on Wednesday' : 'Auspicious')];
}

function rahu(day) {
  const daylight = (day.sunset-day.sunrise)/8;
  const part = rahuPart[day.weekday];
  return [makeRow(day,day.sunrise+daylight*part,day.sunrise+daylight*(part+1),'Rahu Kala','Traditionally avoided')];
}

function changes(start, end, read, step) {
  const boundaries = [];
  let previous = read(start);
  for (let left=start; left<end;) {
    const right = Math.min(left+step,end);
    const target = read(right);
    while (target !== previous) {
      let lo=left, hi=right;
      while (hi-lo>500) {
        const middle = (lo+hi)/2;
        if (read(middle) === previous) lo=middle;
        else hi=middle;
      }
      boundaries.push(hi);
      previous = read(hi);
      left = hi;
    }
    left = right;
  }
  return boundaries;
}

function segments(day, readers, step) {
  const {sunrise,sunset,nextSunrise} = day;
  const cuts = [sunrise,sunset,nextSunrise,...readers.flatMap(read => changes(sunrise,nextSunrise,read,step))].sort((a,b)=>a-b);
  return cuts.slice(1).map((until,i) => ({from:cuts[i],until,at:(cuts[i]+until)/2}));
}

function risingSign(place, at) {
  return signOf(ascendant(at,place.lat,place.lon,'Lahiri'))+1;
}

function lagna(day, place, checkPanchaka) {
  const sign = at => risingSign(place,at);
  const star = at => panchangAt(at).star;
  const tithi = at => Math.floor(panchangAt(at).halfTithi/2)+1;
  const readers = checkPanchaka ? [sign,star,tithi] : [sign];
  const rows = [];
  for (const {from,until,at} of segments(day,readers,MINUTE*(Math.abs(place.lat)>=65 ? 2 : 15))) {
    const remainder = checkPanchaka ? (day.weekday+1+sign(at)+star(at)+tithi(at))%9 : 0;
    const title = checkPanchaka ? (panchakaNames[remainder] || 'Shubha') : SIGNS[sign(at)-1];
    const note = checkPanchaka ? (panchakaNames[remainder] ? 'Traditionally avoided' : 'Auspicious') : '';
    const previous = rows.at(-1);
    if (previous?.title === title && previous.until === from) {
      rows[rows.length-1] = makeRow(day,previous.from,until,title,note);
    } else if (until-from>=500) rows.push(makeRow(day,from,until,title,note));
  }
  return rows;
}

function yoga(day, place) {
  const {weekday} = day;
  const moonStar = at => panchangAt(at).star;
  const sunStar = at => Math.floor(siderealLongitude('Sun',at,'Lahiri','true','apparent')/(40/3))+1;
  const tithi = at => Math.floor(panchangAt(at).halfTithi/2)%15+1;
  const readers = [moonStar,sunStar,tithi];
  const tuesday = weekday === 2;
  const sign = at => risingSign(place,at);
  if (tuesday) readers.push(sign);
  const byName = new Map();
  for (const {from,until,at} of segments(day,readers,tuesday ? 10*MINUTE : 3*60*MINUTE)) {
    const star = moonStar(at), names = [];
    if (raviOffsets.includes((star-sunStar(at)+27)%27+1)) names.push('Ravi Yoga');
    if (sarvartha[weekday].includes(star)) names.push('Sarvartha Siddhi Yoga');
    if (amritSiddhi[weekday] === star) names.push('Amrit Siddhi Yoga');
    if (star === 8 && weekday === 0) names.push('Ravi Pushya Yoga');
    if (star === 8 && weekday === 4) names.push('Guru Pushya Yoga');
    if (tuesday && ((star === 1 && sign(at) === 1) || (star === 17 && sign(at) === 8))) names.push('Maitreya Yoga');
    if (pushkarDays.includes(weekday) && pushkarTithis.includes(tithi(at))) {
      if ([5,14,23].includes(star)) names.push('Dwipushkar Yoga');
      if ([3,7,12,16,21,25].includes(star)) names.push('Tripushkar Yoga');
    }
    for (const title of names) {
      if (!byName.has(title)) byName.set(title,[]);
      const rows = byName.get(title), previous = rows.at(-1);
      const start = previous?.until === from ? rows.pop().from : from;
      rows.push(makeRow(day,start,until,title));
    }
  }
  return [...byName.values()].flat().filter(row => row.until-row.from>=MINUTE).sort((a,b) => a.from-b.from);
}

const dailyCalculators = new Map([
  ['choghadiya',choghadiya], ['hora',hora], ['gowri',gowri], ['pachchakkhan',pachchakkhan],
  ['do-ghati',doGhati], ['abhijit',abhijit], ['rahu',rahu],
  ['lagna',(day,place)=>lagna(day,place,false)], ['panchaka',(day,place)=>lagna(day,place,true)], ['auspicious-yoga',yoga],
]);

export function isDailyMuhurat(type) {
  return dailyCalculators.has(type);
}

export function dailyMuhuratWindows(year, month, type, place) {
  const calculate = dailyCalculators.get(type);
  if (!calculate || !Number.isInteger(month) || month<1 || month>12) return [];
  return solarMonth(year,month,place).flatMap(day => calculate(day,place));
}
