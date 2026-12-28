import assert from 'node:assert/strict';
import test from 'node:test';
import {calendarView, initialCalendar} from '../web/calendar-view.js';
import {festivalSource, festivalsForYear, findFestivals} from '../web/festival-calendar.js';
import {ephemeris} from '../web/ephemeris.js';
import {vivahAstronomy2027} from '../web/vivah-astronomy-2027.js';
import {DEFAULT_MUHURAT_PLACE, MUHURATS, muhuratWindows, panchangAt} from '../web/muhurat.js';
import {dailyMuhuratWindows, MUHURAT_OPTIONS} from '../web/muhurat-daily.js';
import {publishedMuhurats} from '../web/muhurat-reference.js';
import {REPORT_WIDGETS} from '../web/report-options.js';

test('festival search finds aliases and keeps observance dates distinct from government closures', () => {
  const diwali = findFestivals(2027, {query:'deepavali'}).filter(item => item.name === 'Diwali');
  assert.deepEqual(diwali.map(item => [item.name,item.date,item.holiday]), [['Diwali','2027-10-29',true]]);
  assert.equal(findFestivals(2026, {query:'rakhi',month:8})[0].date, '2026-08-28');
  assert.deepEqual(findFestivals(2027, {query:'Holi'}).filter(item => item.name === 'Holi').map(item => item.date), ['2027-03-22','2027-03-23']);
  assert.deepEqual(findFestivals(2027, {query:'holi',holidaysOnly:true}).map(item => item.date), ['2027-03-23']);
  assert.deepEqual(festivalsForYear(2034), []);
  assert.equal(new URL(festivalSource(2034)).searchParams.get('year'), '2034');
  assert.equal(initialCalendar(new Date('2026-12-18T17:00:00Z')).year, 2027);
  assert.equal(initialCalendar(new Date('2027-01-01T07:00:00Z')).year, 2027);
  assert.ok(!REPORT_WIDGETS.some(([id]) => ['calendar','muhurat','festivals'].includes(id)));
});

test('all purposes supply sorted windows inside their supported solar-day boundaries', () => {
  assert.ok(MUHURATS.length >= 12);
  for (const rule of MUHURATS) {
    const astronomy = rule.id === 'vivah' ? vivahAstronomy2027(ephemeris()) : null;
    const rows = muhuratWindows(2027,1,rule.id);
    assert.ok(rows.length, rule.id);
    for (const [index,row] of rows.entries()) {
      assert.match(row.date, /^2027-01-\d{2}$/);
      assert.ok(row.until - row.from >= (rule.minimumMinutes ?? 2) * 60000);
      if (index > 0) assert.ok(row.from >= rows[index - 1].until);
      const midnight = Date.parse(`${row.date}T00:00:00+05:30`);
      const {lat,lon} = DEFAULT_MUHURAT_PLACE;
      const solarEvent = (at,direction) => astronomy
        ? astronomy.riseSet(at,DEFAULT_MUHURAT_PLACE,direction,rule.atmosphere)
        : ephemeris().riseSet(at,lat,lon,direction,'upper-limb','apparent',rule.atmosphere);
      const sunrise = solarEvent(midnight,1);
      const sunset = solarEvent(sunrise,-1);
      const day = new Date(row.date).getUTCDay();
      const eighth = (sunset-sunrise)/8, rahu = sunrise + eighth * [7,1,6,4,5,3,2][day];
      const followingSunrise = solarEvent(midnight+86400000,1);
      const limit = rule.overnight ? followingSunrise : sunrise + (sunset - sunrise) * (rule.daylightCutoff ?? 1);
      assert.ok(row.from >= sunrise && row.until <= limit + 1);
      if (rule.id !== 'vivah' && !rule.calendarScreen) assert.ok(row.until <= rahu || row.from >= rahu + eighth);
      if (rule.days) assert.ok(rule.days.includes(day));
      if (row.period !== 'day' && rule.latestStartHoursAfterSunrise) {
        assert.ok(row.from < sunrise + rule.latestStartHoursAfterSunrise * 3600000);
      }
      const precision = astronomy?.transitionMs ?? 1;
      for (const time of [row.from+precision,(row.from+row.until)/2,row.until-precision]) {
        const panchang = panchangAt(time,rule.checkAsta,astronomy);
        assert.ok(rule.stars.includes(panchang.star));
        const tithi = Math.floor(panchang.halfTithi / 2) % 15 + 1;
        if (rule.tithis) assert.ok((panchang.halfTithi < 30 ? rule.tithis : rule.waningTithis || rule.tithis).includes(tithi));
        assert.ok(!rule.sunSigns || rule.sunSigns.includes(panchang.sunSign));
        if (!rule.calendarScreen) assert.ok(panchang.halfTithi === 0 || panchang.halfTithi >= 57 || panchang.halfTithi % 7 !== 0);
        assert.ok(!panchang.jupiterAsta && !panchang.venusAsta);
      }
    }
  }
  assert.deepEqual(muhuratWindows(2027,8,'vivah'), []);
  assert.deepEqual(muhuratWindows(2026,1,'vivah'), []);
  assert.deepEqual(muhuratWindows(2027,0,'griha'), []);
});

test('local calendars use the selected city and honor daylight saving', () => {
  const london = {lat:51.5074,lon:-0.1278,tz:'Europe/London'};
  const localDay = muhuratWindows(2027,9,'bhoomi',london).find(row => row.date === '2027-09-01');
  const clock = new Intl.DateTimeFormat('en-GB',{timeZone:london.tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  assert.equal(clock.format(localDay.from),'15:18');
  assert.equal(localDay.period,'day-night');
  const delhi = muhuratWindows(2027,9,'bhoomi').find(row => row.date === '2027-09-01');
  assert.equal(delhi.period,'night');
  const polar = {lat:69.6489,lon:18.9551,tz:'Europe/Oslo'};
  assert.deepEqual(muhuratWindows(2027,6,'travel',polar),[]);
});

test('the vehicle reference convention excludes a window shorter than five minutes', () => {
  const westBengaluru = {lat:12.97194,lon:77.2637,tz:'Asia/Kolkata'};
  const row = muhuratWindows(2027,4,'vehicle',westBengaluru).find(item=>item.date==='2027-04-19');
  assert.equal(row,undefined);
});

test('vehicle calculations match every published 2027 date in the three reference cities', () => {
  const cities = [
    DEFAULT_MUHURAT_PLACE,
    {geonameId:1275339,tz:'Asia/Kolkata',lat:19.07283,lon:72.88261},
    {geonameId:1277333,tz:'Asia/Kolkata',lat:12.97194,lon:77.59369},
  ];
  for (const place of cities) for (let month=1;month<=12;month++) {
    const expected=publishedMuhurats(2027,month,'vehicle',place);
    const actual=muhuratWindows(2027,month,'vehicle',place);
    assert.deepEqual([...new Set(actual.map(row=>row.date))],[...new Set(expected.map(row=>row.date))],place.geonameId+'/'+month);
    assert.equal(actual.length,expected.length,place.geonameId+'/'+month+' windows');
  }
});

test('Vivah uses duration quarters without changing angular Panchang padas', () => {
  const clock = instant => new Date(Math.round(instant/60000)*60000+19800000).toISOString().slice(0,16);
  const samples = [
    [1,'2027-01-24','from','2027-01-24T10:20'],
    [3,'2027-03-10','until','2027-03-11T05:13'],
    [6,'2027-06-01','until','2027-06-01T06:46'],
    [12,'2027-12-09','until','2027-12-09T11:08'],
  ];
  for (const [month,date,endpoint,expected] of samples) {
    const row = muhuratWindows(2027,month,'vivah').find(window=>window.date===date);
    assert.equal(clock(row[endpoint]),expected,date+'/'+endpoint);
  }
  // At 10:19 the Moon has already crossed the angular Magha pada boundary,
  // while the marriage calendar's first duration quarter has not finished.
  assert.equal(panchangAt(Date.parse('2027-01-24T10:19:00+05:30')).pada,2);
  assert.ok(muhuratWindows(2027,1,'vivah').find(row=>row.date==='2027-01-24').from > Date.parse('2027-01-24T10:19:00+05:30'));
});

test('Vivah waits for Kinstughna to finish on June 5 in each reference city', () => {
  const cities = [
    DEFAULT_MUHURAT_PLACE,
    {geonameId:1275339,tz:'Asia/Kolkata',lat:19.07283,lon:72.88261},
    {geonameId:1277333,tz:'Asia/Kolkata',lat:12.97194,lon:77.59369},
  ];
  for (const place of cities) {
    const [row] = muhuratWindows(2027,6,'vivah',place).filter(window=>window.date==='2027-06-05');
    const [reference] = publishedMuhurats(2027,6,'vivah',place).filter(window=>window.date==='2027-06-05');
    assert.ok(Math.abs(row.from-reference.from)<60000);
    const astronomy = vivahAstronomy2027(ephemeris());
    assert.equal(panchangAt(row.from-1500,false,astronomy).halfTithi,0);
    assert.equal(panchangAt(row.from+1500,false,astronomy).halfTithi,1);
    assert.equal(row.nakshatra,'Mrigashira');
  }
});

test('Vivah annual Yoga scope restores July 1 for early-sunrise cities', () => {
  const mumbai = {geonameId:1275339,tz:'Asia/Kolkata',lat:19.07283,lon:72.88261};
  const bengaluru = {geonameId:1277333,tz:'Asia/Kolkata',lat:12.97194,lon:77.59369};
  for (const place of [DEFAULT_MUHURAT_PLACE,bengaluru]) {
    const rows = muhuratWindows(2027,7,'vivah',place).filter(row=>row.date==='2027-07-01');
    const reference = publishedMuhurats(2027,7,'vivah',place).filter(row=>row.date==='2027-07-01');
    assert.equal(rows.length,1);
    assert.ok(Math.abs(rows[0].from-reference[0].from)<60000);
    assert.ok(Math.abs(rows[0].until-reference[0].until)<60000);
    assert.equal(rows[0].period,'night');
    assert.ok(rows[0].from>Date.parse('2027-07-02T00:00:00+05:30'));
    // Ganda remains the actual Panchang Yoga; compatibility does not relabel it.
    assert.equal(panchangAt((rows[0].from+rows[0].until)/2).yoga,10);
  }
  assert.ok(!muhuratWindows(2027,7,'vivah',mumbai).some(row=>row.date==='2027-07-01'));
});

test('the three-phase Yoga screen omits May 8 without discarding ordinary Shobhana days', () => {
  const cities = [
    [DEFAULT_MUHURAT_PLACE,false],
    [{lat:19.07283,lon:72.88261,tz:'Asia/Kolkata'},true],
    [{lat:12.97194,lon:77.59369,tz:'Asia/Kolkata'},true],
    [{lat:22.56263,lon:88.36304,tz:'Asia/Kolkata'},false],
    [{lat:13.08784,lon:80.27847,tz:'Asia/Kolkata'},false],
    [{lat:26.1844,lon:91.7458,tz:'Asia/Kolkata'},false],
  ];
  for (const [place,available] of cities) {
    assert.equal(muhuratWindows(2027,5,'vivah',place).some(row=>row.date==='2027-05-08'),available,place.lon);
  }
  for (const place of [DEFAULT_MUHURAT_PLACE,cities[1][0],cities[2][0]]) {
    assert.ok(muhuratWindows(2027,6,'vivah',place).some(row=>row.date==='2027-06-28'));
  }
});

test('a third Yoga does not truncate published Vivah overnight windows', () => {
  const rule = MUHURATS.find(rule=>rule.id==='vivah');
  const cities = [
    DEFAULT_MUHURAT_PLACE,
    {geonameId:1275339,tz:'Asia/Kolkata',lat:19.07283,lon:72.88261},
    {geonameId:1277333,tz:'Asia/Kolkata',lat:12.97194,lon:77.59369},
  ];
  for (const place of cities) for (const [month,date] of [[2,'2027-02-22'],[5,'2027-05-15'],[5,'2027-05-07']]) {
    const row = muhuratWindows(2027,month,'vivah',place).find(row=>row.date===date);
    const sunrise = vivahAstronomy2027(ephemeris()).riseSet(Date.parse(date+'T00:00:00+05:30')+86400000,place,1,rule.atmosphere);
    // Another Panchang condition can end the window before sunrise.
    assert.ok(row.until<=sunrise,place.geonameId+'/'+date);
    const reference = publishedMuhurats(2027,month,'vivah',place).find(row=>row.date===date);
    assert.ok(Math.abs(row.until-reference.until)<60000,place.geonameId+'/'+date);
  }
});

test('vehicle night-start eligibility follows hours since sunrise for the selected city', () => {
  const mumbai={geonameId:1275339,tz:'Asia/Kolkata',lat:19.07283,lon:72.88261};
  assert.ok(muhuratWindows(2027,6,'vehicle',mumbai).some(row=>row.date==='2027-06-27'));
  assert.ok(!muhuratWindows(2027,6,'vehicle',DEFAULT_MUHURAT_PLACE).some(row=>row.date==='2027-06-27'));
  assert.ok(muhuratWindows(2027,12,'vehicle',DEFAULT_MUHURAT_PLACE).some(row=>row.date==='2027-12-05'));
  const bengaluru={geonameId:1277333,tz:'Asia/Kolkata',lat:12.97194,lon:77.59369};
  assert.ok(!muhuratWindows(2027,12,'vehicle',bengaluru).some(row=>row.date==='2027-12-05'));
});

test('January 2027 New Delhi Vivah calculations match every published displayed minute', () => {
  const calendar = publishedMuhurats(2027,1,'vivah',DEFAULT_MUHURAT_PLACE);
  const calculated = muhuratWindows(2027,1,'vivah',DEFAULT_MUHURAT_PLACE);
  const dates = [15,18,19,20,24,26,27,30,31].map(day => `2027-01-${day}`);
  assert.deepEqual(calendar.map(row => row.date),dates);
  assert.deepEqual(calculated.map(row => row.date),dates);
  for (const [index, window] of calculated.entries()) {
    assert.equal(Math.round(window.from/60000),calendar[index].from/60000,window.date);
    assert.equal(Math.round(window.until/60000),calendar[index].until/60000,window.date);
  }
  const preDawn = calendar.find(row => row.date === '2027-01-30');
  assert.equal(preDawn.from,Date.parse('2027-01-31T03:55:00+05:30'));
  assert.equal(preDawn.until,Date.parse('2027-01-31T07:10:00+05:30'));
});

test('published New Delhi calendars cover all 12 months and retain zero counts and split windows', () => {
  const expected = {
    vivah:[9,13,7,9,18,16,6,0,0,0,11,7],
    griha:[1,7,10,1,8,5,0,0,0,0,8,5],
    property:[7,5,5,4,4,5,7,7,6,6,6,5],
    vehicle:[12,7,11,12,9,7,9,10,5,8,10,12],
  };
  for (const [id, counts] of Object.entries(expected)) {
    const calendar = counts.map((_, index) => publishedMuhurats(2027,index+1,id,DEFAULT_MUHURAT_PLACE));
    assert.deepEqual(calendar.map(windows => new Set(windows.map(row => row.date)).size),counts);
    assert.ok(calendar.flat().every(({from,until,published}) => from < until && published));
    assert.equal(calendar.flat().length,counts.reduce((total,count) => total+count,0) + (id === 'vivah' ? 3 : 0));
    assert.equal(publishedMuhurats(2028,1,id,DEFAULT_MUHURAT_PLACE),null);
    assert.equal(publishedMuhurats(2027,1,id,{...DEFAULT_MUHURAT_PLACE,geonameId:1273294}),null);
  }
  const vehicle = publishedMuhurats(2027,1,'vehicle',DEFAULT_MUHURAT_PLACE);
  assert.equal(vehicle.at(-1).until,Date.parse('2027-02-01T06:27:00+05:30'));
  const housewarming = publishedMuhurats(2027,2,'griha',DEFAULT_MUHURAT_PLACE).find(row => row.date === '2027-02-10');
  assert.equal(housewarming.from,Date.parse('2027-02-11T03:04:00+05:30'));
  assert.equal(housewarming.until,Date.parse('2027-02-11T07:03:00+05:30'));
  const split = publishedMuhurats(2027,2,'vivah',DEFAULT_MUHURAT_PLACE).filter(row => row.date === '2027-02-10');
  assert.deepEqual(split.map(row=>[row.from,row.until]),[
    ['2027-02-10T07:04:00+05:30','2027-02-10T14:45:00+05:30'].map(Date.parse),
    ['2027-02-11T03:04:00+05:30','2027-02-11T07:03:00+05:30'].map(Date.parse),
  ]);
  assert.equal(publishedMuhurats(2027,1,'business',DEFAULT_MUHURAT_PLACE),null);
});

test('published Mumbai and Bengaluru calendars retain the city-specific dates and times', () => {
  const places = [
    [{geonameId:1275339,tz:'Asia/Kolkata',lat:19.07283,lon:72.88261}, {
      vivah:[9,13,7,9,19,16,5,0,0,0,11,7],
      griha:[1,7,10,1,8,5,0,0,0,0,8,5],
      property:[7,5,5,4,4,5,8,7,6,6,6,5],
      vehicle:[12,7,11,11,9,8,9,9,5,8,10,12],
    }],
    [{geonameId:1277333,tz:'Asia/Kolkata',lat:12.97194,lon:77.59369}, {
      vivah:[9,13,7,9,19,16,6,0,0,0,11,7],
      griha:[1,7,10,1,8,5,0,0,0,0,8,5],
      property:[7,5,5,4,4,5,8,7,6,6,6,5],
      vehicle:[12,7,11,11,9,7,9,10,5,8,10,11],
    }],
  ];
  for (const [place, expected] of places) {
    for (const [id, counts] of Object.entries(expected)) {
      const months = counts.map((_, index) => publishedMuhurats(2027,index+1,id,place));
      assert.deepEqual(months.map(rows => new Set(rows.map(row => row.date)).size),counts);
      assert.equal(months.flat().length,counts.reduce((n,count) => n+count,0) + (id === 'vivah' ? 3 : 0));
      assert.equal(publishedMuhurats(2028,1,id,place),null);
    }
  }
  const getHousewarming = place => publishedMuhurats(2027,2,'griha',place).find(row => row.date === '2027-02-10');
  assert.equal(getHousewarming(places[0][0]).until,Date.parse('2027-02-11T07:09:00+05:30'));
  assert.equal(getHousewarming(places[1][0]).until,Date.parse('2027-02-11T06:44:00+05:30'));
});

test('Muhurat always displays 2027 independently of the selected festival year', () => {
  const calendar = {...initialCalendar(),year:2026};
  const state = {calendar};
  const heading = () => '';
  assert.match(calendarView({state,heading}),/name="year"[^>]+value="2026"/);
  calendar.tab = 'muhurat';
  const muhurat = calendarView({state,heading});
  assert.match(muhurat,/<input class="input" value="2027" readonly>/);
  assert.doesNotMatch(muhurat,/name="year"/);
  assert.deepEqual([...muhurat.matchAll(/name="type" value="([^"]+)"/g)].map(match=>match[1]), MUHURAT_OPTIONS.map(([id])=>id));
  assert.equal(MUHURAT_OPTIONS.length,15);
});

test('the four main calendars calculate local windows for cities beyond the published reference cities', () => {
  const london = {geonameId:2643743,tz:'Europe/London'};
  for (const id of ['vivah','griha','property','vehicle']) {
    assert.equal(publishedMuhurats(2027,2,id,london),null);
    const rows = muhuratWindows(2027,2,id,{...london,lat:51.50853,lon:-0.12574});
    assert.ok(rows.length>0,id);
    assert.ok(rows.every(row=>row.date.startsWith('2027-02-') && row.until>row.from));
  }
});

test('daily timings preserve their solar-day divisions and published New Delhi clock samples', () => {
  const firstDay = id => dailyMuhuratWindows(2027,1,id,DEFAULT_MUHURAT_PLACE).filter(row=>row.date==='2027-01-01');
  const wallClock = instant => new Date(Math.round(instant/60000)*60000+19800000).toISOString().slice(11,16);
  for (const [id, total] of [['choghadiya',16],['hora',24],['gowri',16],['pachchakkhan',8],['do-ghati',30]]) {
    const rows = firstDay(id);
    assert.equal(rows.length,total,id);
    assert.equal(wallClock(rows[0].from),'07:14',id);
    assert.equal(wallClock(rows.at(-1).until),'07:14',id);
    assert.equal(rows.at(-1).period,'night',id);
    assert.ok(rows.every((row,index)=>!index || row.from===rows[index-1].until),id);
  }
  for (const [id,times] of [['rahu',['11:07','12:25']],['abhijit',['12:04','12:45']]]) {
    const [{from,until}] = firstDay(id);
    const reference = times.map(time=>Date.parse('2027-01-01T'+time+'+05:30'));
    assert.ok(Math.abs(from-reference[0])<=60000 && Math.abs(until-reference[1])<=60000,id);
  }
  assert.equal(firstDay('panchaka')[0].title,'Roga');
  assert.equal(firstDay('lagna')[0].title,'Sagittarius');
  assert.ok(dailyMuhuratWindows(2027,1,'auspicious-yoga',DEFAULT_MUHURAT_PLACE).some(row=>row.title==='Amrit Siddhi Yoga'));
});

test('a window wholly after midnight highlights the preceding sunrise date, even across months', () => {
  const london = {lat:51.50853,lon:-0.12574,tz:'Europe/London'};
  const september = muhuratWindows(2027,9,'engagement',london);
  const windows = september.filter(row => row.date === '2027-09-30');
  assert.equal(windows.length,1);
  assert.equal(windows[0].period,'night');
  const clock = new Intl.DateTimeFormat('en-GB',{timeZone:london.tz,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  assert.match(clock.format(windows[0].from),/1 Oct.*01:05/);
  assert.match(clock.format(windows[0].until),/1 Oct.*07:00/);
  const october = muhuratWindows(2027,10,'engagement',london);
  assert.ok(october.every(row => row.from >= windows[0].until));
  assert.equal(new Set(september.map(row => row.date)).size,8);
  assert.equal(september.length,10);
});
