import {POINTS,positions,kpChain,norm,longitudeText,SIGN_SHORT,signOf,ABBR} from './engine.js';
import {calculationLabel} from './calculations.js';

export const OUTER_PLANETS=['Uranus','Neptune','Pluto'];
export const KP_LEVELS=['starLord','subLord','pratiSubLord','sookshmaSubLord','praanaSubLord','dehaSubLord'];
export const KP_COLUMNS=['Body / cusp','Nakshatra lord','Sub lord','Prati-sub','Sookshma-sub','Praana-sub','Deha-sub'];
export const HOUSE_COLUMNS=['House','Start','Cusp / centre','End','Planets in it'];
export const NATAL_ABBR={...ABBR,Uranus:'Ur',Neptune:'Ne',Pluto:'Pl'};
const cache=new WeakMap();
export const ordinal=n=>n+(n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));

export function equalHouseBoundaries(ascendant,bodies){
  if(!Number.isFinite(ascendant))throw new Error('House boundaries require a finite Ascendant longitude.');
  return Array.from({length:12},(_,i)=>{
    const cusp=norm(ascendant+i*30),start=norm(cusp-15),end=norm(cusp+15);
    const occupants=Object.entries(bodies).filter(([,p])=>Number.isFinite(p.longitude)&&norm(p.longitude-start)<30).map(([name])=>name);
    return {house:i+1,start,cusp,end,occupants};
  });
}
export function natalTables(model){
  if(cache.has(model))return cache.get(model);
  const extras=positions(model.instant??model.birth,model.calculation.ayanamsa,true,model.calculation.nodes,model.calculation.positionMode,OUTER_PLANETS),bodies={...model.planets,...extras};
  const houses=equalHouseBoundaries(model.planets.Ascendant.longitude,bodies),kp=[...POINTS,...OUTER_PLANETS].map(name=>({name,kind:'body',longitude:bodies[name].longitude,...kpChain(bodies[name].longitude)}));
  for(const row of houses)kp.push({name:ordinal(row.house)+' house',kind:'cusp',house:row.house,longitude:row.cusp,...kpChain(row.cusp)});
  const result={bodies,extras,houses,kp,ayanamsa:model.calculation.ayanamsa,houseMethod:'Equal 30-degree houses; Lagna at the centre; starts included and ends excluded.'};cache.set(model,result);return result;
}
export function shortLongitude(value){const full=longitudeText(value);return full.replace(/^[^ ]+/,SIGN_SHORT[signOf(value)]);}
export function natalTableSection(model,tab,{outerPlanets=true}={}){
  const data=natalTables(model),supplied=Object.keys(model.overrides?.longitudes||{}).length>0,
    frame=calculationLabel('ayanamsa',model.calculation.ayanamsa)+'; '+model.calculation.nodes+' nodes.'+(supplied?' Uses supplied longitude overrides.':' Calculated.');
  const included=name=>outerPlanets||!OUTER_PLANETS.includes(name);
  if(tab==='houses')return {id:'natal-houses',title:'Natal houses · start, cusp and end',compact:true,paragraphs:[data.houseMethod+' '+frame],columns:HOUSE_COLUMNS,rows:data.houses.map(r=>[ordinal(r.house),shortLongitude(r.start),shortLongitude(r.cusp),shortLongitude(r.end),r.occupants.filter(included).map(n=>NATAL_ABBR[n]).join(', ')||'None'])};
  if(tab==='kp')return {id:'natal-kp',title:`${calculationLabel('ayanamsa',model.calculation.ayanamsa)} · equal-house lord subdivisions`,compact:true,paragraphs:['This table uses the main chart ayanamsa and equal-house centres. Each lord interval is subdivided in Vimshottari proportions, starting with its own lord. '+frame],columns:KP_COLUMNS,rows:data.kp.filter(r=>included(r.name)).map(r=>[r.name==='Ascendant'?'Lagna':r.name,...KP_LEVELS.map(k=>r[k])])};
  throw new Error('Choose the Houses or KP natal table.');
}
