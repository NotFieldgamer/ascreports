export const REPORT_WIDGETS=[
 ['planets','Planetary positions & Panchang','Longitudes, nakshatras, dignity, whole-sign inventory and equal-house boundaries'],
 ['yogas','Kundali yogas & planetary strength','Mahapurusha and other classical yogas with planetary strengths'],
 ['charts','Divisional charts','Selected divisional charts'],
 ['references','Reference tables','Lagna, Moon, Sun and karaka positions and contacts'],
 ['dashas','Dasha calendars','Mahadashas plus Antardasha and Pratyantardasha grids'],
 ['transits','Transit & natal varga matrix','Rasi transits, natal divisional placements and contacts'],
 ['gochar','Selected gochar','Chosen instant, references, planet filters and tables'],
 ['jaimini','Jaimini tables','Karakas, all padas including A12, Argala by reference, and rasi drishti'],
 ['strengths','Strength & bala tables','All Shadbala components, Ishta/Kashta and other balas'],
 ['ashtakavarga','Ashtakavarga','SAV and all seven BAV tables'],
 ['kp','Separate KP chart set','Krishnamurti D-1, planet longitudes, Placidus cusps, six-level lords and significators'],
 ['special','Special lagnas & upagrahas','Special points, maraka and classical lord indicators'],
 ['systems','System reference data','Method settings and Nadi combinations'],
 ['events','Monthly transit registers','Past/next 12 months of positions, contacts and periods'],
 ['annual','Annual charts & tables','Every selected year, annual strengths, Sahams and dashas']
];
const allowed=new Set(REPORT_WIDGETS.map(w=>w[0]));
export function dataReportConfig(config){
 const widgets=(config.widgets||[]).filter(id=>allowed.has(id));
 if(!config.yogaWidgetVersion&&!widgets.includes('yogas')&&widgets.some(id=>id==='planets'||id==='strengths'))widgets.push('yogas');
 return {...config,widgets,yogaWidgetVersion:1};
}
