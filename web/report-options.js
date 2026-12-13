export const REPORT_WIDGETS=[
 ['planets','Planetary positions & Panchang','Longitudes, nakshatras, dignity, whole-sign inventory and equal-house boundaries'],
 ['charts','Divisional charts','Clearly labeled charts, packed two per row'],
 ['references','Reference tables','Lagna, Moon, Sun and karaka positions and contacts'],
 ['dashas','Dasha calendars','Separate calendars for all selected systems'],
 ['transits','Transit & natal varga matrix','Rasi transits, natal divisional placements and contacts'],
 ['gochar','Selected gochar','Chosen instant, references, planet filters and tables'],
 ['jaimini','Jaimini tables','Karakas, argala, arudhas and rasi drishti'],
 ['strengths','Strength & bala tables','All Shadbala components, Ishta/Kashta and other balas'],
 ['ashtakavarga','Ashtakavarga','SAV and all seven BAV tables'],
 ['kp','KP tables','Placidus cusps, significators and six-level natal KP lord table'],
 ['special','Special lagnas & upagrahas','Special points, maraka and classical lord indicators'],
 ['systems','System reference data','Method settings and Nadi combinations, without predictions'],
 ['events','Monthly transit registers','Past/next 12 months of positions, contacts and periods'],
 ['annual','Annual charts & tables','Every selected year, annual strengths, Sahams and dashas']
];
const allowed=new Set(REPORT_WIDGETS.map(w=>w[0]));
export function dataReportConfig(config){return {...config,widgets:(config.widgets||[]).filter(id=>allowed.has(id))};}
