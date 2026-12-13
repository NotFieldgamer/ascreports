import {SIGNS,PLANETS,LORDS,VARGAS,POINTS,YEAR,DAY,norm,signOf,angleDiff,houseFrom,createModel,ayanamsa,tropicalLongitude,siderealLongitude,nakshatra,longitudeText} from './engine.js';
import {annualDashas} from './dashas.js';
import {marakaIndicators,localParts} from './points.js';
import {calculationRows,CALCULATION_PRECISION} from './calculations.js';
import {returnBracket} from './return-search.js';

const cache=new WeakMap();
export function parseAnnualYears(input){
  const set=new Set();for(const token of String(input).split(/[,;\s]+/).filter(Boolean)){
    const match=token.match(/^(\d{1,4})(?:-(\d{1,4}))?$/);if(!match)throw new Error('Enter years such as 2026, 2030 or 2024-2028.');
    const a=+match[1],b=match[2]?+match[2]:a;if(a<1||a>9998||b<1||b>9998)throw new Error('Annual calendar years must be from 1 through 9998.');if(Math.abs(b-a)>199)throw new Error('Generate up to 200 consecutive years in one batch; additional batches can be added at any time.');
    for(let y=Math.min(a,b);y<=Math.max(a,b);y++)set.add(y);
  }if(!set.size)throw new Error('Enter at least one annual year.');return [...set].sort((a,b)=>a-b);
}
export function solarReturn(natal,year,mode='tropical'){
  if(!Number.isInteger(year)||year<1||year>9999)throw new Error('Invalid solar-return year.');
  if(!['tropical','sidereal'].includes(mode))throw new Error('Choose tropical or sidereal return timing.');
  const birthInstant=natal.instant??+new Date(natal.birth),age=year-Number(natal.profile.date.slice(0,4)),target=mode==='tropical'?tropicalLongitude('Sun',birthInstant,natal.calculation.nodes,natal.calculation.positionMode):natal.planets.Sun.longitude;
  let time=birthInstant+age*(mode==='tropical'?365.2425:365.25636)*DAY,iteration=0,error=Infinity;
  const longitude=ms=>mode==='tropical'?tropicalLongitude('Sun',ms,natal.calculation.nodes,natal.calculation.positionMode):siderealLongitude('Sun',ms,natal.calculation.ayanamsa,natal.calculation.nodes,natal.calculation.positionMode);
  for(;iteration<25;iteration++){
    const actual=longitude(time);error=angleDiff(actual,target);if(Math.abs(error)<1e-8)break;
    const speed=angleDiff(longitude(time+DAY/2),longitude(time-DAY/2));if(!Number.isFinite(speed)||Math.abs(speed)<.3)throw new Error('Solar return could not be resolved by the ephemeris.');time-=Math.max(-180,Math.min(180,error/speed))*DAY;
  }
  if(!Number.isFinite(time)||Math.abs(error)>1e-5)throw new Error('Solar-return solution did not converge for this year.');
  // JHora compatibility: its search starts thirty days beyond a mean-year
  // estimate, steps back by ten days, and returns the later subsecond bracket
  // edge. The mean-year seed is tropical for sidereal searches and vice versa.
  const seed=birthInstant/DAY+2440587.5+age*(mode==='sidereal'?365.24219:365.256364)+30;
  let bracket=returnBracket(longitude,target,seed);
  // Very remote years can put the legacy mean-year seed in the wrong cycle.
  // Keep the selected return year by anchoring the same search after its root.
  const recentered=Math.abs(bracket.instant-time)>7*DAY;
  if(recentered)bracket=returnBracket(longitude,target,time/DAY+2440587.5+30);
  return {...bracket,rootInstant:time,rootErrorDegrees:Math.abs(error),errorDegrees:Math.abs(angleDiff(longitude(bracket.instant),target)),rootIterations:iteration,mode,targetLongitude:target,recentered,timingMethod:'JHora-compatible later bracket edge; bracket at most one second'};
}
export function annualOptions(config,year,natal){const times=!config.annualUseReferenceTimes?{}:natal&&config.annualReferenceBirthUTC&&config.annualReferenceBirthUTC!==natal.birth?{}:config.annualReferenceTimes;return {mode:config.annualMode||'tropical',munthaMode:config.annualMuntha||'varga',...(config.annualLocation||{}),referenceUTC:times?.[year]||'',nextReferenceUTC:times?.[year+1]||''};}
function referenceReturn(raw,year,computed){
  if(!raw)return computed;
  if(typeof raw!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(raw))throw new Error('Reference return time must be an explicit UTC timestamp, for example 2026-07-16T11:14:11Z.');
  const instant=Date.parse(raw);if(!Number.isFinite(instant)||new Date(instant).toISOString().slice(0,10)!==raw.slice(0,10)||new Date(instant).getUTCFullYear()!==year||Math.abs(instant-computed.instant)>7*DAY)throw new Error('Reference return time must be a real UTC date within seven days of the calculated return in the selected year.');
  return {...computed,instant,source:'JHora / practitioner UTC',calculatedInstant:computed.instant,offsetSeconds:(instant-computed.instant)/1000,errorDegrees:null};
}
function tajakaAspect(a,b){const h=houseFrom(b,a);return [3,5,9,11].includes(h)?'Friendly':[1,4,7,10].includes(h)?'Inimical':'Neutral';}
export function annualVarshesh(natal,model,muntha){
  const c=model.vargas[1].signs,dayKnown=model.points.solar.available,day=model.points.solar.isDay;
  // Trirashi lords are sign-specific, not a repeating four-element table.
  const triplicity=(day?['Sun','Venus','Saturn','Venus','Jupiter','Moon','Mercury','Mars','Saturn','Mars','Jupiter','Moon']:['Jupiter','Moon','Mercury','Mars','Sun','Venus','Saturn','Venus','Saturn','Mars','Jupiter','Moon'])[c.Ascendant];
  const roles=[['Munthesh',LORDS[signOf(muntha)]],['Janma lagnesh',LORDS[natal.vargas[1].signs.Ascendant]],['Varsha lagnesh',LORDS[c.Ascendant]],['Trirashi lord',dayKnown?triplicity:null],['Dina / ratri lord',dayKnown?LORDS[c[day?'Sun':'Moon']]:null]];
  const candidates=roles.map(([role,planet])=>planet?{role,planet,strength:model.strengths.pancha.find(x=>x.name===planet)?.score||0,aspect:tajakaAspect(c[planet],c.Ascendant),house:houseFrom(c[planet],c.Ascendant)}:{role,planet:'Unavailable',strength:null,aspect:'Unknown',house:null});
  if(!dayKnown)return {candidates,varshesh:'Unavailable',varsheshReason:'Day/night unavailable'};
  const distinct=[...new Set(candidates.map(r=>r.planet))].map(planet=>({...candidates.find(r=>r.planet===planet),roles:candidates.filter(r=>r.planet===planet).length}));
  const rank=rows=>rows.sort((a,b)=>b.strength-a.strength||b.roles-a.roles);
  const friendly=rank(distinct.filter(r=>r.aspect==='Friendly')),inimical=rank(distinct.filter(r=>r.aspect==='Inimical')),strong=rank(distinct.filter(r=>r.strength>15));
  const selected=friendly[0]||inimical[0]||strong[0]||candidates.find(r=>r.role==='Dina / ratri lord');
  return {candidates,varshesh:selected.planet,varsheshReason:friendly.length?'Strongest friendly-aspecting candidate':inimical.length?'Strongest inimical-aspecting candidate':strong.length?'Very strong candidate without an aspect':'Dina / ratri lord fallback'};
}
export function annualSahams(model){
  if(!model.points.solar.available)return [];
  const p=Object.fromEntries(Object.entries(model.planets).map(([k,v])=>[k,v.longitude])),c=model.vargas[1].signs,night=!model.points.solar.isDay,out=[];
  const lot=(name,a,b,centre='Ascendant',reverse=true,correction=true)=>{
    let x=typeof a==='number'?a:p[a],y=typeof b==='number'?b:p[b],z=typeof centre==='number'?centre:p[centre];if(night&&reverse)[x,y]=[y,x];
    // JHora tests the Lagna against the directed B-to-A arc, even for lots
    // whose additive point is Sun, Mercury or a bhava cusp.
    const extra=correction&&norm(p.Ascendant-y)>norm(x-y)?30:0,longitude=norm(x-y+z+extra);p[name]=longitude;
    out.push({name,longitude,sign:SIGNS[signOf(longitude)],nakshatra:nakshatra(longitude).name,pada:nakshatra(longitude).pada,formula:`${night&&reverse?b:a} - ${night&&reverse?a:b} + ${centre}${extra?' + 30° correction':''}`,lord:LORDS[signOf(longitude)]});return longitude;
  };
  lot('Punya','Moon','Sun');lot('Vidya','Sun','Moon');lot('Yashas','Jupiter','Punya');lot('Mitra','Jupiter','Punya','Venus');lot('Mahatmya','Punya','Mars');lot('Asha','Saturn','Mars');const lagnaLord=LORDS[c.Ascendant];lot('Samartha',lagnaLord==='Mars'?'Jupiter':'Mars',lagnaLord,'Ascendant');lot('Bhratri','Jupiter','Saturn','Ascendant',false);lot('Gaurava','Jupiter','Moon','Sun');lot('Pitri','Saturn','Sun');lot('Rajya','Saturn','Sun');lot('Matri','Moon','Venus');lot('Putra','Jupiter','Moon');lot('Jeeva','Saturn','Jupiter');lot('Karma','Mars','Mercury');lot('Roga','Ascendant','Moon','Ascendant',false,false);lot('Kali','Jupiter','Mars');lot('Sastra','Jupiter','Saturn','Mercury');lot('Bandhu','Mercury','Moon');lot('Mrityu',norm(p.Ascendant+210),'Moon','Ascendant',false);
  const cusp=n=>norm(p.Ascendant+(n-1)*30),lordLong=n=>p[LORDS[signOf(cusp(n))]];
  lot('Paradesa',cusp(9),lordLong(9),'Ascendant',false);lot('Artha',cusp(2),lordLong(2),'Ascendant',false);lot('Paradara','Venus','Sun');lot('Vanijya','Moon','Mercury');const luminary=night?'Moon':'Sun';lot('Karyasiddhi','Saturn',luminary,LORDS[c[luminary]],false);lot('Vivaha','Venus','Saturn');lot('Santapa','Saturn','Moon',cusp(6));lot('Shraddha','Venus','Mars');lot('Preeti','Sastra','Punya');lot('Jadya','Mars','Saturn','Mercury');lot('Vyapara','Mars','Saturn','Ascendant',false);lot('Shatru','Mars','Saturn');lot('Jalapatana',105,'Saturn');lot('Bandhana','Punya','Saturn');lot('Apamrityu',cusp(8),'Mars');lot('Labha',cusp(11),lordLong(11),'Ascendant',false);
  return out;
}
function tajakaConnections(model){
  const names=PLANETS.slice(0,7),orbs={Sun:15,Moon:12,Mars:8,Mercury:7,Jupiter:9,Venus:7,Saturn:9},out=[];
  for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){
    const a=names[i],b=names[j],pa=model.planets[a],pb=model.planets[b],d=Math.abs(angleDiff(pb.longitude,pa.longitude));
    const aspect=[0,60,90,120,180].reduce((best,x)=>Math.abs(x-d)<Math.abs(best-d)?x:best,0),error=Math.abs(d-aspect),orb=(orbs[a]+orbs[b])/2;if(error>orb)continue;
    const later=Math.abs(angleDiff(pb.longitude+pb.speed/24,pa.longitude+pa.speed/24)),applying=Math.abs(later-aspect)<error;
    out.push({a,b,aspect,errorDegrees:+error.toFixed(4),orb,relationship:tajakaAspect(pa.sign,pb.sign),state:applying?'Applying · Ithasala candidate':'Separating · Ishrafa candidate'});
  }return out;
}
export function calculateAnnual(natal,year,options={}){
  if(!Number.isInteger(year)||year<1||year>9998)throw new Error('Enter an annual year from 1 through 9998.');
  if(options.mode!=null&&!['tropical','sidereal'].includes(options.mode))throw new Error('Choose tropical or sidereal return timing.');
  let entries=cache.get(natal);if(!entries){entries=new Map();cache.set(natal,entries);}const key=JSON.stringify([year,options]);if(entries.has(key))return entries.get(key);
  const mode=options.mode==='sidereal'?'sidereal':'tropical',ret=referenceReturn(options.referenceUTC,year,solarReturn(natal,year,mode)),next=referenceReturn(options.nextReferenceUTC,year+1,solarReturn(natal,year+1,mode)),location={place:options.place||natal.profile.place,lat:options.lat??natal.profile.lat,lon:options.lon??natal.profile.lon,tz:options.tz||natal.profile.tz};
  if(!Number.isFinite(+location.lat)||Math.abs(+location.lat)>89||!Number.isFinite(+location.lon)||Math.abs(+location.lon)>180)throw new Error('Enter valid annual-chart coordinates.');new Intl.DateTimeFormat('en',{timeZone:location.tz});
  const supplied=natal.overrides.annual?.year===year?natal.overrides.annual:null,annualOverrides={};
  if(supplied)for(const k of ['longitudes','motions','vargas','arudhas','arudhaLongitudes','specialLagnas','upagrahas','dashas','strengths','ashtakavarga','kpCusps'])if(supplied[k])annualOverrides[k]=supplied[k];
  const model=createModel({...natal.profile,...location},annualOverrides,{instant:ret.instant}),age=year-Number(natal.profile.date.slice(0,4)),muntha=norm(natal.vargas[1].signs.Ascendant*30+natal.planets.Ascendant.degree+age*30);
  const dayKnown=model.points.solar.available,{candidates,varshesh,varsheshReason}=annualVarshesh(natal,model,muntha);
  const dashas=annualDashas(natal,model,ret.instant,next.instant,year),maraka=marakaIndicators(model),sahams=annualSahams(model),connections=tajakaConnections(model);
  const munthaMode=options.munthaMode==='rasi'?'rasi':'varga',munthaSigns=Object.fromEntries(VARGAS.map(v=>[v.id,munthaMode==='rasi'?signOf(muntha):norm(natal.vargas[v.id].signs.Ascendant+age,12)]));
  const result={year,age,munthaMode,munthaSigns,natalBirth:natal.birth,natalCoordinates:natal.profile.lat+', '+natal.profile.lon,model,start:ret.instant,end:next.instant,returnInfo:ret,local:localParts(Math.round(ret.instant/1000)*1000,location.tz),location,muntha,munthesh:LORDS[signOf(muntha)],varshesh,varsheshReason,candidates,dashas,sahams,connections,maraka,source:ret.source|| (supplied?'Calculated solar return with supplied annual overrides':'Calculated · solar return'),notes:supplied?.notes||'',method:'Return timing follows the JHora-compatible later edge of a subsecond solar-crossing bracket. Tropical timing is the default, with sidereal timing selectable. The exact root and bracket are retained in structured exports. Both display sidereal charts using the saved calculation recipe. A supplied UTC return replaces the chart instant and dasha interval start. Annual location changes the Ascendant, houses, lagnas and strengths. Varshesh prefers friendly aspects, then inimical aspects, then a very strong candidate, with Dina/ratri lord as fallback. Sahams use day/night formulas and a degree-arc Lagna correction. Annual dashas retain complete parent periods and their initial balance.'+' '+CALCULATION_PRECISION+(!dayKnown?' Sunrise/sunset is unavailable at this location; day/night Sahams and Varshesh are left unavailable.':'')};
  entries.set(key,result);return result;
}
export function annualReportRows(annual){const a=annual,m=a.model;return [
 ['Annual calculation instant UTC',m.birth],['Annual interval length',((a.end-a.start)/DAY).toFixed(8)+' days'],['Annual day / night',m.strengths.context.dayNight],['Previous sunrise UTC',m.strengths.context.sunriseUTC||'Unavailable'],['Next annual return UTC',new Date(Math.round(a.end)).toISOString()],['Sun target · '+a.returnInfo.mode,longitudeText(a.returnInfo.targetLongitude)],['Strength calculation place',m.strengths.context.place+' · '+m.strengths.context.lat+', '+m.strengths.context.lon],['Panchavargiya formula','(Kshetra + Uccha + Hadda + Drekkana + Navamsa) / 4; component maxima 30, 20, 15, 10, 5; maximum 20'],['Harsha formula','Four factors of 5: joy house, own/exalted sign, gender-house group and annual day/night. Venus joy house: 5.'],['Annual recalculation','Planets, D-charts, strengths, special points, Sahams, Varshesh and annual dashas use this return. Natal Lagna supplies Janma lagnesh and Muntha progression.'],
 ['Return year',a.year],['Completed years',a.age],['Solar return UTC',new Date(Math.round(a.start)).toISOString()],['Next solar return UTC',new Date(Math.round(a.end)).toISOString()],['Local return',a.local.date+' '+a.local.time+' · '+a.location.tz],['Return method',a.returnInfo.mode],['Timing source',a.source],['Timing convention',a.returnInfo.source?'Supplied UTC':a.returnInfo.timingMethod],['Calculated bracket width',a.returnInfo.bracketMilliseconds.toFixed(3)+' ms'],['Solar longitude residual · internal only',a.returnInfo.errorDegrees==null?'Supplied reference UTC':a.returnInfo.errorDegrees.toExponential(3)+'°'],...(a.returnInfo.calculatedInstant?[['Calculated return UTC',new Date(a.returnInfo.calculatedInstant).toISOString()],['Reference adjustment',a.returnInfo.offsetSeconds.toFixed(3)+' seconds']]:[]),...calculationRows(m.calculation),['Birth UTC',a.natalBirth],['Birth coordinates',a.natalCoordinates],['Place',a.location.place],['Coordinates',a.location.lat+', '+a.location.lon],['Muntha · Rasi',longitudeText(a.muntha)],['Muntha in D-charts',a.munthaMode==='rasi'?'Repeat the Rasi Muntha sign':'Progress each natal varga Lagna by completed years'],['Munthesh',a.munthesh],['Varshesh',a.varshesh],['Varshesh selection',a.varsheshReason],['AL',SIGNS[m.arudhas.AL]],['UL',SIGNS[m.arudhas.UL]],['VL / Varnada',m.specials.Varnada!=null?longitudeText(m.specials.Varnada):'Unavailable'],['Maandi',m.upagrahas.Maandi!=null?longitudeText(m.upagrahas.Maandi):'Unavailable'],['Gulika',m.upagrahas.Gulika!=null?longitudeText(m.upagrahas.Gulika):'Unavailable'],['Vighati',m.specials.Vighati!=null?longitudeText(m.specials.Vighati):'Unavailable'],['Maraka lords',a.maraka.lords.join(', ')],['Badhaka',SIGNS[a.maraka.badhaka]+' · '+a.maraka.badhakaLord]
 ];}
