/* Calculation provenance is deliberately carried into the UI and every export. */
import {calculatePoints,localParts,marakaIndicators,pachakadi} from './points.js';
import {calculateStrengths,mergeStrengths,calculateAshtakavarga} from './strengths.js';
import {calculateDashas} from './dashas.js';
import {placidusCusps} from './houses.js';
import {calculationSettings} from './calculations.js';
import {configureAstronomy,apparentSolarLongitude} from './solar-ephemeris.js';
import {ephemeris} from './ephemeris.js';
import {clockSubperiods} from './dasha-clock.js';
export const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
export const SIGN_SHORT = ['Ar','Ta','Ge','Cn','Le','Vi','Li','Sc','Sg','Cp','Aq','Pi'];
export const SIGN_GLYPHS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
export const LORDS = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
export const PLANETS = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
export const POINTS = ['Ascendant',...PLANETS];
export const ABBR = {Ascendant:'As',Sun:'Su',Moon:'Mo',Mars:'Ma',Mercury:'Me',Jupiter:'Ju',Venus:'Ve',Saturn:'Sa',Rahu:'Ra',Ketu:'Ke'};
export const COLORS = {Sun:'#c17934',Moon:'#697ca3',Mars:'#c25b59',Mercury:'#3d8b75',Jupiter:'#b28b34',Venus:'#a96998',Saturn:'#7261a5',Rahu:'#648e93',Ketu:'#96816d',Ascendant:'#584f98'};
export const NAKSHATRAS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
export const DASHA_ORDER = ['Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury'];
export const DASHA_YEARS = {Ketu:7,Venus:20,Sun:6,Moon:10,Mars:7,Rahu:18,Jupiter:16,Saturn:19,Mercury:17};
export const VARGAS = [
  [1,'Rasi','Life & identity','Native'],[2,'Hora','Wealth & resources','Native'],[3,'Drekkana','Siblings & courage','Siblings, juniors, neighbours'],
  [4,'Chaturthamsa','Property & home','Home and mother’s comfort'],[6,'Shashthamsa','Health & challenges','Enemies, disease, subordinates'],
  [7,'Saptamsa','Children & legacy','Children'],[9,'Navamsa','Marriage & dharma','Spouse'],[10,'Dasamsa','Career & vocation','Career and superiors'],
  [11,'Rudramsa','Gains & fulfilment','Gains'],[12,'Dwadasamsa','Parents & ancestry','Parents'],[16,'Shodasamsa','Vehicles & comforts','Vehicles'],
  [20,'Vimsamsa','Spiritual practice','Spiritual practice'],[24,'Siddhamsa','Learning & education','Education and teachers'],
  [27,'Bhamsa','Strengths & resilience','Native'],[30,'Trimsamsa','Obstacles & misfortunes','Misfortunes'],
  [40,'Khavedamsa','Maternal inheritance','Maternal lineage'],[45,'Akshavedamsa','Paternal inheritance','Paternal lineage'],[60,'Shashtiamsa','Karmic patterns','Karmic patterns']
].map(([id,name,topic,person])=>({id,name,topic,person,higher:30/id<1}));
export const PLACES = [
  ['New Delhi, India',28.6139,77.209,'Asia/Kolkata','Delhi'],['Jaipur, India',26.9124,75.7873,'Asia/Kolkata','Rajasthan'],
  ['Mumbai, India',19.076,72.8777,'Asia/Kolkata','Maharashtra'],['Bengaluru, India',12.9716,77.5946,'Asia/Kolkata','Karnataka'],
  ['Chennai, India',13.0827,80.2707,'Asia/Kolkata','Tamil Nadu'],['Kolkata, India',22.5726,88.3639,'Asia/Kolkata','West Bengal'],
  ['Ahmedabad, India',23.0225,72.5714,'Asia/Kolkata','Gujarat'],['Pune, India',18.5204,73.8567,'Asia/Kolkata','Maharashtra'],
  ['Lucknow, India',26.8467,80.9462,'Asia/Kolkata','Uttar Pradesh'],['Hyderabad, India',17.385,78.4867,'Asia/Kolkata','Telangana'],
  ['Bhopal, India',23.2599,77.4126,'Asia/Kolkata','Madhya Pradesh'],['Indore, India',22.7196,75.8577,'Asia/Kolkata','Madhya Pradesh'],
  ['Patna, India',25.5941,85.1376,'Asia/Kolkata','Bihar'],['Chandigarh, India',30.7333,76.7794,'Asia/Kolkata','Chandigarh'],
  ['London, United Kingdom',51.5074,-0.1278,'Europe/London'],['New York, USA',40.7128,-74.006,'America/New_York'],
  ['Los Angeles, USA',34.0522,-118.2437,'America/Los_Angeles'],['Dubai, UAE',25.2048,55.2708,'Asia/Dubai'],
  ['Singapore',1.3521,103.8198,'Asia/Singapore'],['Sydney, Australia',-33.8688,151.2093,'Australia/Sydney'],
  ['Kathmandu, Nepal',27.7172,85.324,'Asia/Kathmandu'],['Toronto, Canada',43.6532,-79.3832,'America/Toronto']
].map(([name,lat,lon,tz,state])=>({name,lat,lon,tz,state}));
export const DAY = 86400000, YEAR = 365.24219 * DAY;
export const norm = (x,m=360) => ((x%m)+m)%m;
export const signOf = x => Math.floor(norm(x)/30);
export const houseFrom = (target,base) => norm(target-base,12)+1;
export const angleDiff = (a,b) => norm(a-b+180)-180;
const rad = Math.PI/180;
export function dateISO(value=new Date()) {return new Date(value).toISOString().slice(0,10);}
export function formatDate(value,short=false) {return new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:short?'short':'long',year:'numeric',timeZone:'UTC'}).format(new Date(value));}
export function degreeText(value) {const ticks=Math.round(norm(value,30)*360000)%10800000;return `${Math.floor(ticks/360000)}° ${String(Math.floor(ticks/6000)%60).padStart(2,'0')}′ ${((ticks%6000)/100).toFixed(2).padStart(5,'0')}″`;}
export function longitudeText(value) {const rounded=norm(Math.round(norm(value)*360000)/360000);return `${SIGNS[signOf(rounded)]} ${degreeText(rounded)}`;}
export function nakshatra(lon) {const x=norm(lon)/(40/3), index=Math.floor(x); return {index,name:NAKSHATRAS[index],pada:Math.floor((x-index)*4)+1,lord:DASHA_ORDER[index%9],fraction:x-index};}
function wallParts(ms,tz) {
  const parts = new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms));
  const v=Object.fromEntries(parts.filter(x=>x.type!=='literal').map(x=>[x.type,+x.value]));
  return Date.UTC(v.year,v.month-1,v.day,v.hour,v.minute,v.second);
}
export function birthUTC(profile) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(profile.date||'') || !/^\d{2}:\d{2}(:\d{2})?$/.test(profile.time||'')) throw new Error('Enter a valid birth date and time.');
  const wall = Date.parse(profile.date+'T'+profile.time+'Z');
  if (!Number.isFinite(wall) || dateISO(wall)!==profile.date || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(profile.time)) throw new Error('Enter a real calendar date and time.');
  if (+profile.date.slice(0,4)<1900 || +profile.date.slice(0,4)>2100) throw new Error('Supported birth years are 1900–2100.');
  if (profile.utcOffset!=='' && profile.utcOffset!=null) {
    const offset=+profile.utcOffset;
    if(!Number.isFinite(offset)||offset< -14||offset>14) throw new Error('UTC offset must be between −14 and +14 hours.');
    return new Date(wall-offset*3600000);
  }
  let guess=wall;
  for (let i=0;i<6;i++) {const delta=wallParts(guess,profile.tz)-wall; if(delta===0) break; guess-=delta;}
  if(wallParts(guess,profile.tz)!==wall) throw new Error('This local time falls in a daylight-saving clock gap. Supply the historical UTC offset.');
  if([-7200000,-3600000,3600000,7200000].some(d=>wallParts(guess+d,profile.tz)===wall)) throw new Error('This time occurs twice during a daylight-saving change. Enter an explicit UTC offset to choose the correct instant.');
  return new Date(guess);
}
export function validateProfile(profile) {
  if(!profile||typeof profile!=='object')throw new Error('Invalid birth profile.');
  calculationSettings(profile.calculation);
  if(typeof profile.name!=='string'||typeof profile.place!=='string')throw new Error('Name and place must be text.');
  if (!profile.name?.trim()) throw new Error('Enter the person’s name.');
  if(!profile.place?.trim()) throw new Error('Enter a birth place.');
  if(profile.lat===''||profile.lon===''||!Number.isFinite(+profile.lat)||!Number.isFinite(+profile.lon)||Math.abs(+profile.lat)>89||Math.abs(+profile.lon)>180) throw new Error('Enter latitude between −89 and 89 and longitude between −180 and 180.');
  new Intl.DateTimeFormat('en',{timeZone:profile.tz});
  return birthUTC(profile);
}
function astro() {if(!globalThis.Astronomy) throw new Error('The astronomy library did not load. Reload the application.'); return configureAstronomy(globalThis.Astronomy);}
export function ayanamsa(date,mode='Spica') {
  if(ephemeris())return ephemeris().ayanamsa(date,mode);
  if(mode==='Spica'){
    // ICRS J2000 Spica and Hipparcos proper motion (SIMBAD). This is an
    // ecliptic-of-date anchor, not JHora's solar/invariable-plane True Lahiri.
    const a=astro(),time=a.MakeTime(new Date(date)),years=(+new Date(date)-Date.UTC(2000,0,1,12))/(365.25*DAY);
    const dec0=-11-9/60-40.7501/3600,ra=((13+25/60+11.57937/3600)*15-42.35/3600000*years/Math.cos(dec0*rad))*rad,dec=(dec0-30.67/3600000*years)*rad;
    return norm(a.Ecliptic(new a.Vector(Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec),time)).elon-180);
  }
  const t=(new Date(date).getTime()-Date.UTC(2000,0,1,12))/(36525*DAY);
  return (mode==='KP'?23.76024:23.85675) + 1.3969713*t + 0.0003086*t*t;
}
export function tropicalLongitude(planet,date,nodes='true',positionMode='true') {
  if(ephemeris())return ephemeris().tropicalLongitude(planet,date,nodes,positionMode);
  const a=astro();
  if(planet==='Sun')return apparentSolarLongitude(date);
  if(planet==='Rahu'||planet==='Ketu') {
    if(nodes==='true'){
      const state=a.RotateState(a.Rotation_EQJ_ECT(new Date(date)),a.GeoMoonState(new Date(date)));
      const hx=state.y*state.vz-state.z*state.vy,hy=state.z*state.vx-state.x*state.vz;
      return norm(Math.atan2(hx,-hy)/rad+(planet==='Ketu'?180:0));
    }
    const t=(new Date(date).getTime()-Date.UTC(2000,0,1,12))/(36525*DAY);
    return norm(125.04452-1934.136261*t+0.0020708*t*t+t*t*t/450000+(planet==='Ketu'?180:0));
  }
  return a.Ecliptic(a.GeoVector(planet,new Date(date),true)).elon;
}
export function ascendant(date,lat,lon,mode='Spica') {
  if(ephemeris())return ephemeris().houses(date,lat,lon,mode).ascendant;
  const theta=norm(astro().SiderealTime(new Date(date))*15+lon)*rad;
  const t=(new Date(date).getTime()-Date.UTC(2000,0,1,12))/(36525*DAY), eps=(23.4392911-.0130042*t)*rad;
  return norm(Math.atan2(-Math.cos(theta),Math.sin(theta)*Math.cos(eps)+Math.tan(lat*rad)*Math.sin(eps))/rad+180-ayanamsa(date,mode));
}
export function siderealLongitude(planet,date,mode='Spica',nodes='true',positionMode='true'){
  return ephemeris()?ephemeris().position(planet,date,mode,nodes,positionMode).longitude:norm(tropicalLongitude(planet,date,nodes,positionMode)-ayanamsa(date,mode));
}
export function positions(date,mode='Spica',withSpeed=true,nodes='true',positionMode='true',names=PLANETS) {
  const result={}; const aya=ayanamsa(date,mode);
  for(const name of names) {
    const computed=ephemeris()?.position(name,date,mode,nodes,positionMode),longitude=computed?.longitude??norm(tropicalLongitude(name,date,nodes,positionMode)-aya);
    // Use a short central interval: true nodes can briefly move direct.
    const interval=DAY/24,speed=withSpeed?(computed?.speed??angleDiff(tropicalLongitude(name,new Date(+new Date(date)+interval/2),nodes,positionMode),tropicalLongitude(name,new Date(+new Date(date)-interval/2),nodes,positionMode))*24):null;
    const nak=nakshatra(longitude);
    result[name]={name,...computed,longitude,sign:signOf(longitude),degree:norm(longitude,30),retrograde:speed==null?null:speed<0,speed,nakshatraName:nak.name,nakshatraIndex:nak.index,pada:nak.pada,starLord:nak.lord,source:'Calculated'};
  }
  return result;
}
export function vargaSign(longitude,n,settings={}) {
  const s=signOf(longitude), d=norm(longitude,30), p=Math.min(n-1,Math.floor(d*n/30)), odd=s%2===0, modality=s%3;
  if(n===1) return s;
  if(n===2) return settings.d2==='traditional'?(odd?(d<15?4:3):(d<15?3:4)):norm(s*2+(odd?p:1-p),12);
  if(n===3) return settings.d3==='traditional'?norm(s+p*4,12):norm(s*3+(odd?p:2-p),12);
  if(n===4) return norm(s+p*3,12);
  if(n===6) return norm((odd?0:6)+p,12);
  if(n===7) return norm(s+(odd?0:6)+(odd||settings.d7==='traditional'?p:-p),12);
  if(n===9) return norm(s+([0,8,4][modality])+p,12);
  if(n===10) return norm(s+(odd?0:settings.d10==='traditional'?8:4)+(odd||settings.d10==='traditional'?p:-p),12);
  if(n===11) return norm(-s+p,12);
  if(n===12) return norm(s+p,12);
  if(n===16) return norm([0,4,8][modality]+(odd||settings.d16==='traditional'?p:15-p),12);
  if(n===45) return norm([0,4,8][modality]+p,12);
  if(n===20) return norm([0,8,4][modality]+p,12);
  if(n===24) return norm((odd?4:3)+(settings.d24==='traditional'||odd?p:-p),12);
  if(n===27) return norm([0,3,6,9][s%4]+p,12);
  if(n===30) {
    const cuts=odd?[5,10,18,25,30]:[5,12,20,25,30], signs=odd?[0,10,8,2,6]:[1,5,11,9,7];
    return signs[cuts.findIndex(c=>d<c)||0];
  }
  if(n===40) return norm((odd?0:6)+p,12);
  if(n===60){const method=settings.d60||'aries-reverse';return norm((method.startsWith('sign')?s:0)+(method.endsWith('reverse')&&!odd?59-p:p),12);}
  return norm(s*n+p,12);
}
export function makeVarga(planets,n,override,settings={}) {
  const signs={}, sources={};
  for(const name of POINTS) {
    const imported=override?.[name];
    signs[name]=imported!=null?imported:vargaSign(planets[name].longitude,n,settings);
    sources[name]=imported!=null?'JHora / practitioner':'Calculated';
  }
  const complete=POINTS.every(name=>override?.[name]!=null);
  return {id:n,signs,sources,statuses:chartStatuses(planets,signs),source:complete?'JHora / practitioner':POINTS.some(name=>override?.[name]!=null)?'Mixed sources':'Calculated',complete};
}
export const EXALTATION_SIGNS=Object.freeze({Sun:0,Moon:1,Mars:9,Mercury:5,Jupiter:3,Venus:11,Saturn:6});
export function dignity(planet,sign) {
  const exaltation=EXALTATION_SIGNS[planet];
  if(exaltation===sign) return 'Exalted';
  if(exaltation!=null&&norm(exaltation+6,12)===sign) return 'Debilitated';
  if(LORDS[sign]===planet) return 'Own sign';
  return '—';
}
export const PLANET_STATUS_LEGEND='R = Retrograde; E = Exalted; D = Debilitated. Motion belongs to the chart instant; dignity is evaluated in each displayed varga.';
export function planetStatus(name,sign,planet={}) {
  if(name==='Ascendant')return {motion:'Not applicable',retrograde:false,dignity:'Not applicable',code:'',text:'Ascendant'};
  const retrograde=typeof planet.retrograde==='boolean'?planet.retrograde:null;
  const motion=retrograde===true?'Retrograde':retrograde===false?'Direct':'Not supplied';
  const state=dignity(name,sign),code=[retrograde?'R':'',state==='Exalted'?'E':state==='Debilitated'?'D':''].filter(Boolean).join('');
  return {motion,retrograde,dignity:state,code,text:[motion,state==='—'?'':state].filter(Boolean).join(' · ')};
}
export function chartStatuses(planets,signs) {return Object.fromEntries(POINTS.map(name=>[name,planetStatus(name,signs[name],planets[name])]));}
export function chartPlanetStatus(chart,name) {return chart.statuses?.[name]||planetStatus(name,chart.signs[name]);}
export function chartPlacementText(chart,name) {const status=chartPlanetStatus(chart,name);return SIGNS[chart.signs[name]]+(status.code?' ['+status.code+']':'');}
export function karakas(planets,eight=true) {
  const names=eight?PLANETS.filter(n=>n!=='Ketu'):PLANETS.slice(0,7);
  const labels=eight?['AK','AmK','BK','MK','PiK','PK','GK','DK']:['AK','AmK','BK','MK','PK','GK','DK'];
  return names.map(name=>({name,degree:name==='Rahu'?30-planets[name].degree:planets[name].degree})).sort((a,b)=>b.degree-a.degree).map((x,i)=>({...x,karaka:labels[i],sign:planets[x.name].sign}));
}
export function arudha(houseSign,lordSign) {
  const projected=norm(lordSign+norm(lordSign-houseSign,12),12), d=norm(projected-houseSign,12);
  return d===0?norm(houseSign+9,12):d===6?norm(houseSign+3,12):projected;
}
export function arudhaLongitude(cusp,lordLongitude){
  const point=norm(2*lordLongitude-cusp),arc=norm(point-cusp);
  return norm(point-((arc<30||(arc>=180&&arc<210))?90:0));
}
export function arudhas(chart,overrides={}) {
  const out={};
  for(let h=0;h<12;h++) {const s=norm(chart.Ascendant+h,12), k=h===0?'AL':h===11?'UL':'A'+(h+1);out[k]=overrides[k]??arudha(s,chart[LORDS[s]]);}
  return out;
}
export function rasiAspects(sign) {
  const mode=sign%3;
  return SIGNS.map((_,i)=>i).filter(i=>mode===0?i%3===1&&i!==norm(sign+1,12):mode===1?i%3===0&&i!==norm(sign-1,12):i%3===2&&i!==sign);
}
export function grahaTargets(planet,sign) {
  const offsets=planet==='Mars'?[3,6,7]:planet==='Jupiter'?[4,6,8]:planet==='Saturn'?[2,6,9]:[6];
  return offsets.map(x=>norm(sign+x,12));
}
export function argala(chart,reference) {
  return [[2,12],[4,10],[11,3],[5,9]].map(([support,obstruction])=>{
    const a=PLANETS.filter(n=>houseFrom(chart[n],reference)===support),b=PLANETS.filter(n=>houseFrom(chart[n],reference)===obstruction);
    return {support,obstruction,planets:a,blockers:b,status:a.length===0?'Absent':a.length>b.length?'Unobstructed':a.length===b.length?'Balanced / obstructed':'Obstructed'};
  });
}
export function vimshottari(moonLongitude,birth) {
  const nak=nakshatra(moonLongitude), index=nak.index%9;
  let start=Math.round(+new Date(birth)-nak.fraction*DASHA_YEARS[DASHA_ORDER[index]]*YEAR); const periods=[];
  for(let i=0;i<27;i++) {const lord=DASHA_ORDER[(index+i)%9],end=Math.round(start+DASHA_YEARS[lord]*YEAR);periods.push({lord,start,end,source:'Calculated · 365.24219-day mean tropical year'}); start=end;}
  return periods;
}
export function subPeriods(parent) {
  if(parent.clock)return clockSubperiods(parent,subPeriods);
  if(parent.order?.length){
    const sequence=parent.subOrder||parent.order,weights=parent.subWeights||parent.weights||Object.fromEntries(sequence.map(x=>[x,1])),index=parent.subOrder?0:Math.max(0,sequence.indexOf(parent.lord)),order=sequence.slice(index).concat(sequence.slice(0,index)),sum=order.reduce((s,l)=>s+(weights[l]||0),0);
    let start=parent.start;return order.filter(l=>(weights[l]||0)>0).map((lord,i,arr)=>{const end=i===arr.length-1?parent.end:Math.round(start+(parent.end-parent.start)*weights[lord]/sum),row={lord,start,end,source:parent.source,system:parent.system,order:sequence,weights};start=end;return row;});
  }
  const index=DASHA_ORDER.indexOf(parent.lord); if(index<0) return [];
  let start=parent.start;
  return DASHA_ORDER.map((_,i)=>{const lord=DASHA_ORDER[(index+i)%9],end=i===8?parent.end:Math.round(start+(parent.end-parent.start)*DASHA_YEARS[lord]/120);const p={lord,start,end,source:parent.source};start=end;return p;});
}
export function runningDasha(periods,date) {
  const ms=+new Date(date),md=periods.find(p=>p.start<=ms&&p.end>ms); if(!md)return null;
  const ad=subPeriods(md).find(p=>p.start<=ms&&p.end>ms), pd=ad?subPeriods(ad).find(p=>p.start<=ms&&p.end>ms):null;
  return {md,ad,pd};
}
export function kpChain(longitude) {
  if(!Number.isFinite(longitude))throw new Error('KP lord calculations need a finite longitude.');
  const value=norm(longitude),epsilon=8*Number.EPSILON*360,index=Math.min(26,Math.floor((value+epsilon)/(40/3))),starLord=DASHA_ORDER[index%9];
  const result={signLord:LORDS[signOf(value)],starLord};let start=index*40/3,width=40/3,parent=starLord;
  for(const key of ['subLord','pratiSubLord','sookshmaSubLord','praanaSubLord','dehaSubLord']){
    const first=DASHA_ORDER.indexOf(parent);let cursor=start;
    for(let i=0;i<9;i++){
      const lord=DASHA_ORDER[(first+i)%9],span=width*DASHA_YEARS[lord]/120,end=cursor+span;
      if(value<end-epsilon||i===8){result[key]=lord;start=cursor;width=span;parent=lord;break;}cursor=end;
    }
  }
  return result;
}
function daylight(profile,birth,solar) {
  if(!solar.available)return {isDay:null,sunrise:null,sunset:null,priorSunrise:null};
  return {isDay:solar.isDay,sunrise:new Date(solar.previousRise).toISOString(),sunset:new Date(solar.isDay?solar.nextSet:solar.previousSet).toISOString(),priorSunrise:new Date(solar.previousRise).toISOString()};
}

export function conditionalDashas(model) {
  const c=model.vargas[1].signs,p=model.planets,lagna=c.Ascendant,ll=c[LORDS[lagna]],n=model.vargas[9].signs.Ascendant,d12=model.vargas[12].signs.Ascendant;
  const shukla=norm(p.Moon.longitude-p.Sun.longitude)<180,moonHora=model.vargas[2].signs.Ascendant===3,day=model.daylight.isDay;
  const rahuHouse=houseFrom(c.Rahu,ll), h10=norm(lagna+9,12);
  const ashtoPlacement=[1,4,5,7,9,10].includes(rahuHouse), ashtoTime=day==null?null:((day&&!shukla)||(!day&&shukla));
  return [
    {name:'Ashtottari',applicable:ashtoPlacement?(ashtoTime??null):false,test:'Rahu in kendra/trikona from lagna lord; Krishna-day or Shukla-night birth. Hora variant requires practitioner confirmation.'},
    {name:'Shodashottari',applicable:shukla&&moonHora,test:'Shukla paksha and lagna in Moon’s hora.'},
    {name:'Shat-trimsat',applicable:day==null?null:(!day&&moonHora)||(day&&!moonHora),test:'Night birth in Moon’s hora or day birth in Sun’s hora.'},
    {name:'Dwadashottari',applicable:LORDS[n]==='Venus',test:'Lagna in Venus’s navamsa.'},
    {name:'Panchottari',applicable:lagna===3&&d12===3,test:'Cancer lagna in Cancer dwadasamsa.'},
    {name:'Shatabdika',applicable:lagna===n,test:'Lagna vargottama in navamsa.'},
    {name:'Chaturashiti',applicable:c[LORDS[h10]]===h10,test:'10th lord occupies the 10th house.'},
    {name:'Dwisaptati',applicable:[1,4,7,10].includes(houseFrom(c[LORDS[norm(lagna+6,12)]],ll)),test:'Lagna lord and 7th lord in mutual kendras.'},
    {name:'Shashtihayani',applicable:c.Sun===lagna,test:'Sun in lagna.'}
  ];
}
export function createModel(profile,overrides={},options={}) {
  const calculation=calculationSettings(profile.calculation);profile={...profile,calculation};
  const derived=options.instant!=null,instant=derived?(typeof options.instant==='number'?options.instant:+new Date(options.instant)):+validateProfile(profile);
  if(!Number.isFinite(instant))throw new Error('Invalid chart instant.');
  const birth=new Date(Math.round(instant));
  if(derived){const local=localParts(instant,profile.tz);profile={...profile,date:local.date,time:local.time,utcOffset:''};}
  const planets=positions(instant,calculation.ayanamsa,true,calculation.nodes,calculation.positionMode);
  planets.Ascendant={name:'Ascendant',longitude:ascendant(instant,+profile.lat,+profile.lon,calculation.ayanamsa),source:'Calculated',retrograde:false};
  for(const [name,longitude] of Object.entries(overrides.longitudes||{})) {if(POINTS.includes(name))planets[name]={...planets[name],longitude,source:'JHora / practitioner'};}
  for(const [name,motion]of Object.entries(overrides.motions||{}))if(planets[name])Object.assign(planets[name],{retrograde:motion==='retrograde',motionSource:'JHora / practitioner'});
  for(const p of Object.values(planets)){p.sign=signOf(p.longitude);p.degree=norm(p.longitude,30);const n=nakshatra(p.longitude);Object.assign(p,{nakshatraName:n.name,nakshatraIndex:n.index,pada:n.pada,starLord:n.lord});}
  const vargas={}; for(const v of VARGAS) vargas[v.id]=makeVarga(planets,v.id,overrides.vargas?.[v.id],calculation);
  // Explicit D-1 overrides also govern all sign-based natal readings. Longitude-derived fields remain separately labelled.
  for(const name of POINTS) if(overrides.vargas?.[1]?.[name]!=null) planets[name].sign=overrides.vargas[1][name];
  const specials={...overrides.specialLagnas};
  const phase=norm(planets.Moon.longitude-planets.Sun.longitude), yogaIndex=Math.floor(norm(planets.Sun.longitude+planets.Moon.longitude)/(40/3));
  const model={profile,birth:birth.toISOString(),instant,planets,vargas,arudhas:arudhas(vargas[1].signs,overrides.arudhas),karakas8:karakas(planets,true),karakas7:karakas(planets,false),specials,daylight:null,overrides,calculation,ephemeris:ephemeris()?.description||'Approximate legacy engine',ayanamsa:ayanamsa(instant,calculation.ayanamsa),kpAyanamsa:ayanamsa(instant,'KP'),panchang:{tithi:Math.floor(phase/12)+1,paksha:phase<180?'Shukla':'Krishna',yoga: yogaIndex+1,weekday:new Intl.DateTimeFormat('en',{timeZone:profile.tz,weekday:'long'}).format(birth)}};
  model.points=calculatePoints(model);model.daylight=daylight(profile,birth,model.points.solar);model.arudhas=model.points.vargaPoints[1].arudhas;model.arudhaLongitudes=model.points.arudhaLongitudes;model.specials=model.points.specials;model.upagrahas=model.points.upagrahas;
  model.calculatedStrengths=calculateStrengths(model);model.strengths=mergeStrengths(model.calculatedStrengths,overrides.strengths);
  const calculatedAV=calculateAshtakavarga(model);model.ashtakavarga={...calculatedAV,...overrides.ashtakavarga,sav:overrides.ashtakavarga?.sav?.length===12?overrides.ashtakavarga.sav:calculatedAV.sav,bav:{...calculatedAV.bav,...overrides.ashtakavarga?.bav}};
  model.conditionals=conditionalDashas(model);model.dashas=calculateDashas(model);model.kpCusps=placidusCusps(model);for(const supplied of overrides.kpCusps||[]){const index=model.kpCusps.findIndex(c=>c.house===supplied.house);if(index>=0)model.kpCusps[index]={...model.kpCusps[index],...supplied,source:'JHora / practitioner'};else model.kpCusps.push({...supplied,source:'JHora / practitioner'});}model.kpCusps.sort((a,b)=>a.house-b.house);model.pachakadi=pachakadi(model);
  model.indicators={...marakaIndicators(model),...model.dashaIndicators};
  return model;
}
export function transitSnapshot(model,date) {
  const planets=positions(date,model.calculation.ayanamsa,true,model.calculation.nodes,model.calculation.positionMode), c=model.vargas[1].signs;
  const pressure=SIGNS.map((name,sign)=>{const names=['Sun','Mars','Saturn','Rahu','Ketu'].filter(n=>planets[n].sign===sign||grahaTargets(n,planets[n].sign).includes(sign));return {name,sign,planets:names,count:names.length,house:houseFrom(sign,c.Ascendant)};}).sort((a,b)=>b.count-a.count);
  const points={Lagna:c.Ascendant,Moon:c.Moon,Sun:c.Sun,...Object.fromEntries(model.karakas8.map(k=>[k.karaka,c[k.name]])),...model.arudhas};
  if(model.specials.Ghatika!=null)points['Ghatika Lagna']=signOf(model.specials.Ghatika);
  const hits=Object.entries(points).map(([name,sign])=>({name,sign,hits:['Jupiter','Saturn','Rahu','Mars'].filter(n=>planets[n].sign===sign||grahaTargets(n,planets[n].sign).includes(sign))}));
  return {date:dateISO(date),planets,pressure,hits};
}
export function monthlyTransits(model,anchor) {
  const base=new Date(anchor); const out=[];
  for(let delta=-12;delta<=12;delta++){const month=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+delta,1)),last=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate(),date=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth(),Math.min(base.getUTCDate(),last))); const t=transitSnapshot(model,date);out.push({...t,delta,running:runningDasha(model.dashas.vimshottari,date)});}
  return out;
}
export function findIngresses(model,from,to) {
  const results=[];const names=['Sun','Mars','Jupiter','Saturn','Rahu'];let ms=+new Date(from),end=+new Date(to),prev=Object.fromEntries(names.map(n=>[n,signOf(siderealLongitude(n,new Date(ms),model.calculation.ayanamsa,model.calculation.nodes,model.calculation.positionMode))]));
  for(let next=Math.min(ms+DAY,end);next<=end&&ms<end;next=Math.min(next+DAY,end)) {
    for(const name of names){const s=signOf(siderealLongitude(name,new Date(next),model.calculation.ayanamsa,model.calculation.nodes,model.calculation.positionMode));if(s!==prev[name]){let lo=ms,hi=next;for(let i=0;i<18;i++){const mid=(lo+hi)/2,sm=signOf(siderealLongitude(name,new Date(mid),model.calculation.ayanamsa,model.calculation.nodes,model.calculation.positionMode));if(sm===prev[name])lo=mid;else hi=mid;}results.push({planet:name,from:prev[name],sign:s,date:new Date(hi).toISOString(),house:houseFrom(s,model.vargas[1].signs.Ascendant)});prev[name]=s;}}
    ms=next;
  }return results.sort((a,b)=>a.date.localeCompare(b.date));
}
export function validateOverrides(data) {
  if(!data||typeof data!=='object'||Array.isArray(data)) throw new Error('Import a JSON object.');
  const out=JSON.parse(JSON.stringify(data));
  const unsafe=value=>{if(value&&typeof value==='object')for(const [key,child]of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key))throw new Error('Unsupported reference key: '+key);unsafe(child);}};unsafe(out);
  for(const [name,motion]of Object.entries(out.motions||{}))if(!PLANETS.includes(name)||!['direct','retrograde'].includes(motion))throw new Error('Motion needs a known planet and direct or retrograde.');
  const checkNumber=(v,min,max,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>=max)throw new Error(label+' is outside its allowed range.');};
  for(const [p,v]of Object.entries(out.longitudes||{})){if(!POINTS.includes(p))throw new Error('Unknown planet: '+p);checkNumber(v,0,360,p+' longitude');}
  for(const [id,points]of Object.entries(out.vargas||{})){if(!VARGAS.some(v=>v.id===+id))throw new Error('Unsupported varga D-'+id);for(const [p,s]of Object.entries(points)){if(!POINTS.includes(p))throw new Error('Unknown chart point: '+p);checkNumber(s,0,12,p+' sign');if(!Number.isInteger(s))throw new Error('Signs must be integers, Aries=0 through Pisces=11.');}}
  if(out.arudhas?.A12!=null){out.arudhas.UL??=out.arudhas.A12;delete out.arudhas.A12;}
  for(const [k,s]of Object.entries(out.arudhas||{})){if(!['AL','UL',...Array.from({length:10},(_,i)=>'A'+(i+2))].includes(k))throw new Error('Unknown arudha: '+k);checkNumber(s,0,12,k);if(!Number.isInteger(s))throw new Error('Arudha signs must be integers.');}
  for(const [k,l]of Object.entries(out.arudhaLongitudes||{})){if(!['AL','UL',...Array.from({length:10},(_,i)=>'A'+(i+2))].includes(k))throw new Error('Unknown arudha: '+k);checkNumber(l,0,360,k+' longitude');}
  for(const [k,l]of Object.entries(out.specialLagnas||{}))checkNumber(l,0,360,k);
  for(const [key,list]of Object.entries(out.dashas||{})){
    if(!Array.isArray(list))throw new Error(key+' periods must be an array.');let last=-Infinity;
    for(const p of list){const start=typeof p.start==='number'?p.start:Date.parse(p.start),end=typeof p.end==='number'?p.end:Date.parse(p.end);if(!p.lord||!Number.isFinite(start)||!Number.isFinite(end)||start>=end||start<last)throw new Error('Dasha periods need a lord and ordered, non-overlapping start/end dates.');if(key==='vimshottari'&&!DASHA_ORDER.includes(p.lord))throw new Error('Vimshottari periods need valid planet names.');p.start=start;p.end=end;p.source='JHora / practitioner';last=end;}
  }
  if(out.strengths)for(const [table,rows]of Object.entries(out.strengths)){if(!['shadbala','vimsopaka','bhava','ishtaKashta','parasara','pancha','harsha'].includes(table)||!Array.isArray(rows))throw new Error('Unknown strength table or invalid rows.');for(const row of rows){if(!row.name||typeof row.name!=='string'||Object.values(row).some(v=>typeof v==='object'))throw new Error('Strength rows need a name and plain values.');}}
  if(out.ashtakavarga){const av=out.ashtakavarga;if(av.sav?.length){if(av.sav.length!==12)throw new Error('SAV needs twelve sign values.');av.sav.forEach(v=>checkNumber(v,0,57,'SAV'));}for(const [n,values]of Object.entries(av.bav||{})){if(!PLANETS.slice(0,7).includes(n)||!Array.isArray(values)||values.length!==12)throw new Error('Each BAV needs a classical planet and twelve values.');values.forEach(v=>checkNumber(v,0,9,'BAV'));}}
  if(out.kpCusps){if(!Array.isArray(out.kpCusps))throw new Error('KP cusps must be an array.');for(const c of out.kpCusps){if(!Number.isInteger(c.house)||c.house<1||c.house>12)throw new Error('Cusp house must be 1–12.');checkNumber(c.longitude,0,360,'Cusp longitude');if(!PLANETS.includes(c.subLord)||!PLANETS.includes(c.starLord))throw new Error('KP cusp star and sub lords need valid planet names.');}if(new Set(out.kpCusps.map(c=>c.house)).size!==out.kpCusps.length)throw new Error('KP cusp houses must be unique.');}
  if(out.upagrahas)for(const [k,v]of Object.entries(out.upagrahas))checkNumber(v,0,360,k);
  if(out.annual){if(typeof out.annual!=='object'||Array.isArray(out.annual))throw new Error('Annual chart data must be an object.');if(out.annual.year!=null&&(!Number.isInteger(out.annual.year)||out.annual.year<1||out.annual.year>9998))throw new Error('Annual year must be 1–9998.');for(const [id,points]of Object.entries(out.annual.vargas||{})){if(!VARGAS.some(v=>v.id===+id))throw new Error('Unknown annual varga.');for(const [p,s]of Object.entries(points)){if(!POINTS.includes(p)||!Number.isInteger(s)||s<0||s>11)throw new Error('Annual chart signs must be 0–11 for known points.');}}}
  if(out.annual){const nested=Object.fromEntries(['longitudes','motions','arudhas','arudhaLongitudes','specialLagnas','upagrahas','dashas','strengths','ashtakavarga','kpCusps'].filter(k=>out.annual[k]!=null).map(k=>[k,out.annual[k]]));Object.assign(out.annual,validateOverrides(nested));}
  return out;
}
export function coverage(model) {
  const o=model.overrides;
  const fullStrength=(key,names,required=[])=>names.every(name=>(model.strengths?.[key]||[]).some(r=>r.name===name&&Object.entries(r).some(([k,v])=>k!=='name'&&typeof v==='number'&&Number.isFinite(v))&&required.every(k=>typeof r[k]==='number'&&Number.isFinite(r[k]))));
  const checks=[
    ['Birth data',true,'Core chart, timezone and coordinates'],
    ['Planet longitudes',true,'Calculated; imported degrees take priority'],
    ['Divisional charts',true,'18 charts; imported placements take priority'],
    ['Vimshottari',model.dashas.vimshottari.length>0,'Mahadasha, bhukti and antara'],
    ['Narayana dasha',model.dashas.narayana.length>0,'Calculated rasi progression and sub-periods; imported periods override'],
    ['Chara dasha',model.dashas.chara.length>0,'Calculated K.N. Rao variant; method stated'],
    ['Yogini dasha',model.dashas.yogini.length>0,'Calculated eight-Yogini timing'],
    ['Special lagnas',['Bhava','Hora','Ghatika','Vighati','Varnada'].every(k=>model.specials[k]!=null),'Calculated Bhava, Hora, Ghatika, Vighati and Varnada'],
    ['Upagrahas',['Maandi','Gulika','Mrityu','Yama Ghantaka'].every(k=>model.upagrahas[k]!=null),'Calculated day/night eighths and solar points'],
    ['KP cusps',model.kpCusps?.length===12,'Calculated Placidus cusps with KP star/sub lords; unavailable near polar latitudes'],
    ['Shadbala',fullStrength('shadbala',PLANETS.slice(0,7),['total','rupas']),'Six-fold strength; no synthetic values'],
    ['Ishta / Kashta',fullStrength('ishtaKashta',PLANETS.slice(0,7),['ishta','kashta']),'Benefit / difficulty strength'],
    ['Vimsopaka bala',fullStrength('vimsopaka',PLANETS),'Divisional dignity weights'],
    ['Bhava bala',fullStrength('bhava',Array.from({length:12},(_,i)=>'House '+(i+1)),['total']),'House strength'],
    ['Ashtakavarga',model.ashtakavarga?.sav?.length===12&&PLANETS.slice(0,7).every(p=>model.ashtakavarga?.bav?.[p]?.length===12),'Calculated SAV and all seven BAVs'],
    ['Varshaphal',true,'Solar-return chart calculated on demand for selected calendar years'],
    ['Pachaka / Bodhaka',!!model.pachakadi?.length,'Classical Pachakadi house relationships; supplied method notes remain final']
  ].map(([name,ready,effect])=>({name,ready:!!ready,effect}));
  return {checks,ready:checks.filter(c=>c.ready).length,total:checks.length,missing:checks.filter(c=>!c.ready)};
}
export function sampleImport() {return {schemaVersion:1,source:'JHora — enter the values exactly as supplied',longitudes:{},vargas:{},arudhas:{},specialLagnas:{},upagrahas:{},dashas:{narayana:[],chara:[],yogini:[]},strengths:{shadbala:[],ishtaKashta:[],vimsopaka:[],bhava:[]},kpCusps:[],ashtakavarga:{sav:[],bav:{}},annual:{},jaiminiRelations:''};}
