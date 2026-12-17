import {ABBR, SIGN_SHORT, SIGNS, subPeriods} from './engine.js';

const utc = instant => new Date(instant).toISOString();
const utcSeconds = instant => utc(instant).replace('T', ' ').slice(0, -5);
export const DASHA_GRID_KEY = 'AD = Antardasha; PD = Pratyantardasha. Read PD ends down each column, then left to right. Each PD begins at the previous end, or the AD start for the first PD. Grid times are UTC to the second and ends are exclusive.';

function shortLord(lord) {
  return ABBR[lord] || SIGN_SHORT[SIGNS.indexOf(lord)] || lord;
}

export function dashaDetailSection(id, title, periods, scope) {
  if (!periods.length) return null;
  const rows = periods.flatMap(md => subPeriods(md).map(ad => {
    const pd = subPeriods(ad);
    const size = Math.ceil(pd.length / 4);
    const groups = Array.from({length: 4}, (_, i) => pd.slice(i * size, (i + 1) * size)
      .map(p => `${shortLord(p.lord)} ${utcSeconds(p.end)}`).join('\n'));
    return [shortLord(md.lord), shortLord(ad.lord), utcSeconds(ad.start), utcSeconds(ad.end), ...groups];
  }));
  if (!rows.length) return null;
  return {
    id, title, compact: true, detailGrid: true,
    paragraphs: [scope],
    columns: ['Main', 'AD', 'AD start UTC', 'AD end UTC', 'PD ends 1', 'PD ends 2', 'PD ends 3', 'PD ends 4'],
    rows
  };
}
