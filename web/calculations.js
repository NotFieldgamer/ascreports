// The recipe is saved with each person and reused by natal, annual and point calculations.
export const DEFAULT_CALCULATION=Object.freeze({ayanamsa:'Spica',positionMode:'true',dashaYear:'true-tropical',annualDashaSeed:'annual-chart',nodes:'true',d2:'us',d3:'us',d7:'reverse',d10:'reverse',d16:'revised',d24:'revised',d60:'aries-reverse',sunrise:'centre',specialSun:'instant',arudhas:'longitude',arudhaNodes:'stronger'});
export const CALCULATION_CHOICES={
  ayanamsa:[['Spica','True Chitrapaksha · Spica'],['Lahiri','Traditional Lahiri'],['KP','Krishnamurti']],
  positionMode:[['true','True geometric positions · JHora recipe'],['apparent','Apparent positions']],
  dashaYear:[['true-tropical','True tropical solar years'],['mean-tropical','Mean tropical years - 365.24219 days']],
  annualDashaSeed:[['annual-chart','Annual chart Moon / Lagna · JHora current recipe'],['progressed-natal','Progressed natal Moon / Muntha']],
  nodes:[['true','True · osculating lunar nodes'],['mean','Mean lunar nodes']],
  d2:[['us','D-2 · Uma Shambhu'],['traditional','D-2 · Cancer / Leo']],
  d3:[['us','D-3 · Uma Shambhu'],['traditional','D-3 · Parashari trines']],
  d7:[['reverse','D-7 (7-1) · reverse even signs'],['traditional','D-7 · forward in all signs']],
  d10:[['reverse','D-10 (5-8) · reverse even signs'],['traditional','D-10 · traditional forward counting']],
  d16:[['revised','D-16 Rev · reverse even divisions'],['traditional','D-16 · forward in all signs']],
  d24:[['revised','D-24 Rev · reverse even signs'],['traditional','D-24 · forward in all signs']],
  d60:[['aries-reverse','D-60 RvAr · Aries, reverse even signs'],['sign','D-60 · from natal sign'],['aries','D-60 · from Aries'],['sign-reverse','D-60 · natal sign, reverse even signs']],
  sunrise:[['centre','Sun centre · geometric horizon'],['upper-limb','Upper limb · standard refraction']],
  specialSun:[['instant','Special lagnas · Sun at chart instant'],['sunrise','Special lagnas · Sun at sunrise']],
  arudhas:[['longitude','Longitude-based · map padas into vargas'],['sign','Sign-based · seven classical lords']],
  arudhaNodes:[['stronger','Longitude padas · stronger nodal co-lord'],['classical','Longitude padas · classical lord only']]
};
export function calculationSettings(input={}){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Calculation settings must be an object.');
  const result={...DEFAULT_CALCULATION};
  for(const [key,value]of Object.entries(input)){
    if(!CALCULATION_CHOICES[key]?.some(([id])=>id===value))throw new Error('Unsupported calculation setting: '+key);
    result[key]=value;
  }
  return result;
}
export function calculationLabel(key,value){return CALCULATION_CHOICES[key]?.find(([id])=>id===value)?.[1]||String(value);}
export function calculationRows(input){const settings=calculationSettings(input);return Object.entries(settings).map(([key,value])=>[({ayanamsa:'Ayanamsa',positionMode:'Planetary positions',dashaYear:'Dasha year',annualDashaSeed:'Annual dasha basis',nodes:'Nodes',d2:'D-2',d3:'D-3',d7:'D-7',d10:'D-10',d16:'D-16',d24:'D-24',d60:'D-60',sunrise:'Sunrise / sunset',specialSun:'Special-lagna solar base',arudhas:'Arudha method',arudhaNodes:'Arudha co-lords'})[key],calculationLabel(key,value)]);}
export const CALCULATION_PRECISION='Swiss Ephemeris 2.02.01 with JPL DE431 data and its original Delta-T model. True geometric positions and true nodes are the default. Sidereal planets use the mean equinox and the original Spica catalogue; tropical solar returns retain nutation. Missing ephemeris data raises an error instead of using Moshier. Astronomy parity and astrological method parity are separate: dasha, strength and point methods still require independent JHora comparisons.';
