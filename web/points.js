import {PLANETS,LORDS,SIGNS,DAY,norm,signOf,houseFrom,ascendant,ayanamsa,tropicalLongitude,nakshatra,arudhas,arudhaLongitude,vargaSign,siderealLongitude} from './engine.js';
import {calculationSettings} from './calculations.js';
import {dashaSignLord} from './dashas.js';
import {ephemeris} from './ephemeris.js';

const WEEK=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
const HORA=['Saturn','Jupiter','Mars','Sun','Venus','Mercury','Moon'];
export const SPECIAL_NAMES=['Bhava','Hora','Ghatika','Vighati','Varnada','Sree','Indu','Pranapada','Kunda','Bhrigu Bindu'];
export const UPAGRAHA_NAMES=['Maandi','Gulika','Kaala','Mrityu','Artha Praharaka','Yama Ghantaka','Dhuma','Vyatipata','Parivesha','Indrachapa','Upaketu'];
export function localParts(instant,tz){
  const raw=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(instant));
  const p=Object.fromEntries(raw.filter(x=>x.type!=='literal').map(x=>[x.type,+x.value]));
  return {...p,date:`${String(p.year).padStart(4,'0')}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`,time:`${String(p.hour).padStart(2,'0')}:${String(p.minute).padStart(2,'0')}:${String(p.second).padStart(2,'0')}`};
}
export function utcDate(year,month=0,day=1,hour=0,minute=0,second=0){const d=new Date(0);d.setUTCFullYear(year,month,day);d.setUTCHours(hour,minute,second,0);return d;}
function weekday(instant,tz){const p=localParts(instant,tz);return utcDate(p.year,p.month-1,p.day).getUTCDay();}
export function solarContext(instant,profile){
  const A=globalThis.Astronomy,timestamp=typeof instant==='number'?instant:+new Date(instant),date=new Date(timestamp),observer=new A.Observer(+profile.lat,+profile.lon,0);
  const settings=calculationSettings(profile.calculation);
  const find=(direction,limit)=>{
    return (settings.sunrise==='centre'?A.SearchAltitude('Sun',observer,direction,date,limit,0):A.SearchRiseSet('Sun',observer,direction,date,limit))?.date;
  };
  let previousRise,nextRise,previousSet,nextSet;
  if(ephemeris()){
    // Preserve the reference program's event-search anchors. Swiss rise/set
    // interpolation can return slightly different subsecond instants when the
    // search starts elsewhere, which fast special lagnas amplify.
    const event=(from,direction)=>ephemeris().riseSet(from,+profile.lat,+profile.lon,direction,settings.sunrise,settings.positionMode);
    nextRise=event(timestamp,1);
    if(nextRise!=null){
      previousRise=event(nextRise-1.5*DAY,1);
      if(previousRise!=null){
        const sunset=event(previousRise,-1),priorSet=event(previousRise-1.2*DAY,-1);
        if(sunset!=null){previousSet=timestamp<sunset?priorSet:sunset;nextSet=timestamp<sunset?sunset:event(nextRise,-1);}
      }
    }
  }else{previousRise=find(1,-2);nextRise=find(1,2);previousSet=find(-1,-2);nextSet=find(-1,2);}
  if(!previousRise||!nextRise||!previousSet||!nextSet)return {available:false,reason:'Sunrise / sunset is absent within two days at this latitude; time-derived points require a supplied convention.'};
  const isDay=+previousRise>+previousSet,start=isDay?previousRise:previousSet,end=isDay?nextSet:nextRise;
  const dayLord=WEEK[weekday(previousRise,profile.tz)],elapsed=(timestamp-+previousRise)/60000;
  const fraction=Math.min(1,Math.max(0,(timestamp-+start)/(+end-+start))),horaNumber=Math.max(0,Math.floor(elapsed/60));
  const horaLord=HORA[norm(HORA.indexOf(dayLord)+horaNumber,7)];
  return {available:true,isDay,previousRise:+previousRise,nextRise:+nextRise,previousSet:+previousSet,nextSet:+nextSet,start:+start,end:+end,elapsedMinutes:elapsed,fraction,dayLord,weekday:WEEK.indexOf(dayLord),horaLord,horaNumber:horaNumber+1,dayHours:(isDay?+nextSet-+previousRise:+previousSet-+previousRise)/3600000};
}
export function midheaven(instant,longitude,mode='Spica'){
  if(ephemeris())return ephemeris().houses(instant,0,longitude,mode).midheaven;
  const A=globalThis.Astronomy,T=(+new Date(instant)-Date.UTC(2000,0,1,12))/(36525*DAY),e=(23.4392911-.0130042*T)*Math.PI/180,theta=norm(A.SiderealTime(new Date(instant))*15+longitude)*Math.PI/180;
  return norm(Math.atan2(Math.sin(theta),Math.cos(theta)*Math.cos(e))*180/Math.PI-ayanamsa(instant,mode));
}
export function declination(planet,instant,positionMode='true'){
  if(ephemeris())return ephemeris().declination(planet,instant,positionMode);
  const A=globalThis.Astronomy,date=new Date(instant);return A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(date),A.GeoVector(planet,date,true))).dec;
}
export function varnadaSign(ascSign,horaSign){
  const a=ascSign%2===0?ascSign+1:12-ascSign,b=horaSign%2===0?horaSign+1:12-horaSign;
  const count=ascSign%2===horaSign%2?a+b:Math.abs(a-b);
  return ascSign%2===0?norm(count-1,12):norm(12-count,12);
}
export function calculatePoints(model){
  const settings=calculationSettings(model.profile.calculation);
  const p=model.planets,c=model.vargas[1].signs,solar=solarContext(model.instant??model.birth,model.profile),specials={},upagrahas={},events={},sources={};
  const at=time=>ascendant(time,+model.profile.lat,+model.profile.lon,settings.ayanamsa);
  if(solar.available){
    const sunriseSun=siderealLongitude('Sun',solar.previousRise,settings.ayanamsa,settings.nodes,settings.positionMode),solarBase=settings.specialSun==='instant'?p.Sun.longitude:sunriseSun;
    for(const [name,rate]of [['Bhava',.25],['Hora',.5],['Ghatika',1.25],['Vighati',5]])specials[name]=norm(solarBase+solar.elapsedMinutes*rate);
    specials.Varnada=varnadaSign(c.Ascendant,signOf(specials.Hora))*30+p.Ascendant.degree;
    specials.Pranapada=norm(p.Sun.longitude+solar.elapsedMinutes*5+[0,240,120][c.Sun%3]);
    const first=norm(solar.weekday+(solar.isDay?0:4),7),part=(solar.end-solar.start)/8;
    for(const [name,planet,middle]of [['Gulika','Saturn',false],['Maandi','Saturn',true],['Kaala','Sun',true],['Mrityu','Mars',true],['Artha Praharaka','Mercury',true],['Yama Ghantaka','Jupiter',true]]){
      const index=norm(WEEK.indexOf(planet)-first,8),offset=middle?.5:0,time=solar.start+(index+offset)*part;upagrahas[name]=at(time);events[name]=new Date(time).toISOString();
    }
  }
  specials.Sree=norm(p.Ascendant.longitude+nakshatra(p.Moon.longitude).fraction*360);
  specials.Kunda=norm(p.Ascendant.longitude*81);
  specials['Bhrigu Bindu']=norm(p.Rahu.longitude+norm(p.Moon.longitude-p.Rahu.longitude)/2);
  const kala={Sun:30,Moon:16,Mars:6,Mercury:8,Jupiter:10,Venus:12,Saturn:1};
  const sum=kala[LORDS[norm(c.Ascendant+8,12)]]+kala[LORDS[norm(c.Moon+8,12)]],induCount=norm(sum,12)||12;
  specials.Indu=norm(c.Moon+induCount-1,12)*30+p.Moon.degree;
  upagrahas.Dhuma=norm(p.Sun.longitude+133+1/3);upagrahas.Vyatipata=norm(-upagrahas.Dhuma);upagrahas.Parivesha=norm(upagrahas.Vyatipata+180);upagrahas.Indrachapa=norm(-upagrahas.Parivesha);upagrahas.Upaketu=norm(p.Sun.longitude-30);
  Object.assign(specials,model.overrides.specialLagnas||{});Object.assign(upagrahas,model.overrides.upagrahas||{});
  for(const name of Object.keys(model.overrides.upagrahas||{}))delete events[name];
  for(const name of Object.keys(specials))sources[name]=model.overrides.specialLagnas?.[name]!=null?'JHora / practitioner':'Calculated';
  for(const name of Object.keys(upagrahas))sources[name]=model.overrides.upagrahas?.[name]!=null?'JHora / practitioner':'Calculated';
  const arudhaLongitudes={},arudhaLords={};
  for(let h=0;h<12;h++){
    const key=h===0?'AL':h===11?'UL':'A'+(h+1),cusp=norm(c.Ascendant*30+p.Ascendant.degree+h*30),lord=dashaSignLord({...model,strengths:null},signOf(cusp),settings.arudhaNodes==='stronger');
    arudhaLords[key]=lord;arudhaLongitudes[key]=model.overrides.arudhaLongitudes?.[key]??arudhaLongitude(cusp,p[lord].longitude);
  }
  const vargaPoints={};for(const [id,v]of Object.entries(model.vargas)){
    const padas=settings.arudhas==='longitude'?Object.fromEntries(Object.entries(arudhaLongitudes).map(([key,l])=>[key,vargaSign(l,+id,settings)])):arudhas(v.signs);
    if(id==='1')Object.assign(padas,model.overrides.arudhas||{});
    vargaPoints[id]={arudhas:padas,specials:Object.fromEntries(Object.entries(specials).map(([k,l])=>[k,vargaSign(l,+id,settings)])),upagrahas:Object.fromEntries(Object.entries(upagrahas).map(([k,l])=>[k,vargaSign(l,+id,settings)]))};
  }
  return {specials,upagrahas,solar,events,sources,vargaPoints,arudhaLongitudes,arudhaLords,method:'Bhava/Hora/Ghatika/Vighati: selected solar base plus 0.25/0.5/1.25/5 degrees per elapsed minute. Sunrise follows the saved definition. Varnada: B.V. Raman parity count. Gulika: start of Saturn eighth; Maandi: midpoint. The eight-slot cycle retains an unruled slot after Saturn when wrapping. Night starts with the fifth weekday lord. Longitude-based arudhas reflect the house cusp through its selected lord, subtract 90 degrees in the declared exception arcs and map the physical pada into vargas. Co-lord selection uses companions, dignity, modality and degree tie-breaks.'};
}
// Classical Pachakadi relationship table: target planet, required house and inimical marker.
const PACHAKADI={Sun:[['Saturn',6,true],['Mars',7,false],['Jupiter',9,false],['Venus',11,false]],Moon:[['Venus',7,false],['Mars',9,false],['Saturn',11,false],['Sun',3,false]],Mars:[['Sun',2,false],['Moon',6,false],['Saturn',11,false],['Mercury',12,true]],Mercury:[['Moon',2,false],['Jupiter',4,false],['Venus',5,false],['Mars',3,true]],Jupiter:[['Saturn',6,true],['Mars',5,false],['Moon',7,false],['Sun',12,false]],Venus:[['Moon',2,false],['Mercury',6,false],['Sun',12,false],['Saturn',4,true]],Saturn:[['Venus',3,false],['Moon',11,false],['Jupiter',6,true],['Mars',7,false]]};
export function pachakadi(model,id=1){const c=model.vargas[id].signs;return Object.entries(PACHAKADI).flatMap(([planet,rules])=>rules.map(([other,required,enemy],i)=>({planet,relation:['Pachaka','Bodhaka','Karaka','Vedhaka'][i],other,required,actual:houseFrom(c[other],c[planet]),active:houseFrom(c[other],c[planet])===required,enemy})));}
export function marakaIndicators(model,id=1){
  const c=model.vargas[id].signs,lagna=c.Ascendant,h2=norm(lagna+1,12),h7=norm(lagna+6,12),lords=[...new Set([LORDS[h2],LORDS[h7]])],occupants=PLANETS.filter(p=>c[p]===h2||c[p]===h7),badhaka=norm(lagna+[10,8,6][lagna%3],12);
  const associates=PLANETS.filter(p=>!lords.includes(p)&&lords.some(l=>c[p]===c[l]));
  return {houses:[h2,h7],lords,occupants,associates,badhaka,badhakaLord:LORDS[badhaka],lagnaLord:LORDS[lagna],eighthLord:LORDS[norm(lagna+7,12)],twelfthLord:LORDS[norm(lagna+11,12)],note:'Classical house/lord indicators for practitioner assessment. These labels alone do not determine death, disease or an event date.'};
}
