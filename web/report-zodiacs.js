import {
  PLANETS, POINTS, SIGNS, LORDS, chartPlanetStatus, chartPlacementText, createModel,
  kpChain, longitudeText, norm, positions, runningDasha, signOf
} from './engine.js';
import {calculationLabel} from './calculations.js';
import {KP_LEVELS, KP_COLUMNS, ordinal} from './natal-tables.js';
import {dashaDetailSection} from './report-dashas.js';
import {findGocharIngresses} from './gochar.js';

const calculatedSets = new WeakMap();
function calculatedSet(model, ayanamsa) {
  let sets = calculatedSets.get(model);
  if (!sets) {
    sets = new Map();
    calculatedSets.set(model, sets);
  }
  if (!sets.has(ayanamsa)) {
    sets.set(ayanamsa, createModel({
      ...model.profile, calculation: {...model.calculation, ayanamsa}
    }));
  }
  return sets.get(ayanamsa);
}

export function reportChartModel(model, config) {
  const zodiac=config.reportZodiac;
  return ['Lahiri','KP','Spica'].includes(zodiac) && model.calculation.ayanamsa !== zodiac
    ? calculatedSet(model, zodiac) : model;
}

export function reportChartConfig(model, reportModel, config) {
  if (model === reportModel) return config;
  // Reference returns and imported chart data belong to the saved zodiac.
  return {...config, annualUseReferenceTimes: false, annualReferenceTimes: {}};
}

export function kpOccupation(longitude, cusps) {
  const sorted = [...cusps].sort((a,b) => a.house - b.house);
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i].longitude, end = sorted[(i + 1) % sorted.length].longitude;
    if (norm(longitude - start) < norm(end - start)) return sorted[i].house;
  }
  return 'Unresolved';
}

export function kpReportSections(model, config, anchor) {
  const kp = calculatedSet(model, 'KP');
  const results = [], add = (id, title, body) => results.push({id, title, compact: true, ...body});
  const chart = kp.vargas[1], cusps = kp.kpCusps, hasCusps = cusps.length === 12;
  const ayanamsa = calculationLabel('ayanamsa', kp.calculation.ayanamsa);
  add('kp-chart-1', 'KP · D-1 Rasi', {
    layout: 'chart', chart,
    paragraphs: [`${ayanamsa} ayanamsa ${kp.ayanamsa.toFixed(8)}°. Calculated from birth data. The chart shows signs; KP house occupation uses Placidus.`],
    columns: ['Point', ...POINTS], rows: [['Sign', ...POINTS.map(p => chartPlacementText(chart, p))]]
  });
  add('kp-positions', 'KP · natal planets and Ascendant', {
    columns: ['Body', 'KP longitude', 'Nakshatra / pada', 'Motion / dignity', 'Placidus house'],
    rows: POINTS.map(name => {
      const p = kp.planets[name];
      return [name, longitudeText(p.longitude), `${p.nakshatraName} / ${p.pada}`,
        chartPlanetStatus(chart, name).text, hasCusps ? name === 'Ascendant' ? 1 : kpOccupation(p.longitude, cusps) : 'Unavailable'];
    })
  });
  add('kp', 'KP · Placidus cusps and house occupants', {
    paragraphs: [hasCusps ? 'Each cusp starts its house. The next cusp ends it.' : 'Placidus cusps are unavailable at this latitude.'],
    columns: ['House', 'Start cusp', 'End cusp', 'Occupants'],
    rows: hasCusps ? cusps.map((cusp, i) => [
      cusp.house, longitudeText(cusp.longitude), longitudeText(cusps[(i + 1) % 12].longitude),
      PLANETS.filter(p => kpOccupation(kp.planets[p].longitude, cusps) === cusp.house).join(', ') || 'None'
    ]) : []
  });
  add('kp-six-levels', 'KP · six levels of planetary and cusp lords', {
    paragraphs: ['Krishnamurti longitudes for the nine planets, Lagna and Placidus cusps. Each interval is subdivided in Vimshottari proportions.'],
    columns: KP_COLUMNS,
    rows: [...POINTS.map(name => [name === 'Ascendant' ? 'Lagna' : name, kpChain(kp.planets[name].longitude)]),
      ...(hasCusps ? cusps.map(cusp => [ordinal(cusp.house) + ' cusp', kpChain(cusp.longitude)]) : [])]
      .map(([name, chain]) => [name, ...KP_LEVELS.map(key => chain[key])])
  });
  if (hasCusps) {
    const occupies = p => kpOccupation(kp.planets[p].longitude, cusps);
    const owns = p => cusps.filter(c => LORDS[signOf(c.longitude)] === p).map(c => c.house).join(', ') || 'None';
    add('kp-significators', 'KP · planet significator register', {
      columns: ['Planet', 'Star lord', 'Star lord occupies', 'Planet occupies', 'Star lord owns', 'Planet owns'],
      rows: PLANETS.map(p => {
        const star = kpChain(kp.planets[p].longitude).starLord;
        return [p, star, occupies(star), occupies(p), owns(star), owns(p)];
      })
    });
  }
  if (config.widgets.includes('dashas')) {
    const periods = kp.dashas.vimshottari;
    const natal = +new Date(kp.birth), horizon = new Date(kp.birth);
    horizon.setUTCFullYear(horizon.getUTCFullYear() + 120);
    const running = runningDasha(periods, anchor), calendar = periods.filter(p => p.end > natal && p.start < +horizon);
    if (running && !calendar.includes(running.md)) calendar.push(running.md);
    add('kp-vimshottari', 'KP · Vimshottari Mahadashas', {
      paragraphs: ['Seeded from the Krishnamurti natal Moon. ' + (calendar[0]?.source || '')],
      layout: 'periods', columns: ['Level', 'Lord', 'Starts UTC', 'Ends UTC, exclusive'],
      rows: calendar.map(p => ['MD', p.lord, new Date(p.start).toISOString(), new Date(p.end).toISOString()])
    });
    const full = config.dashaDetail === 'all';
    const detail = dashaDetailSection('kp-vimshottari-detail', 'KP · Vimshottari AD and PD',
      full ? calendar : running ? [running.md] : [],
      full ? 'All listed KP Mahadashas.' : `Active KP Mahadasha on ${anchor}.`);
    if (detail) results.push(detail);
  }
  if (config.widgets.some(widget => widget === 'transits' || widget === 'events' || widget === 'gochar')) {
    const sky = positions(anchor, 'KP', true, kp.calculation.nodes, kp.calculation.positionMode);
    add('kp-transits', 'KP · reference-date transits', {
      paragraphs: [`Snapshot at ${new Date(anchor).toISOString()}. Occupation uses the natal KP Placidus cusps.`],
      columns: ['Planet', 'KP transit longitude', 'Star lord', 'Sub lord', 'Natal cusp house'],
      rows: PLANETS.map(p => {
        const l = sky[p].longitude, chain = kpChain(l);
        return [p, longitudeText(l), chain.starLord, chain.subLord, hasCusps ? kpOccupation(l, cusps) : 'Unavailable'];
      })
    });
    const ingresses = findGocharIngresses(kp, {
      clock: 'live', liveUTC: new Date(anchor).toISOString(), wall: new Date(anchor).toISOString().slice(0, 19),
      tz: 'UTC', months: 1, ayanamsa: 'KP', reference: 'Ascendant', group: 'all'
    });
    add('kp-ingresses', 'KP · next month of sign ingress dates', {
      paragraphs: [`Calculated from ${anchor} 00:00 UTC using the Krishnamurti zodiac.`],
      columns: ['UTC entry', 'Planet', 'From sign', 'Into sign', 'Motion'],
      rows: ingresses.map(row => [row.start, row.planet, SIGNS[row.from], SIGNS[row.sign], row.motion])
    });
  }
  return results;
}
