import {siderealLongitude,PLANETS,LORDS,SIGNS,VARGAS,DAY,norm,signOf,houseFrom,angleDiff,dignity,vargaSign,ayanamsa,tropicalLongitude} from './engine.js';
import {midheaven,declination,localParts,utcDate} from './points.js';

const SEVEN=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
const FRIENDS={Sun:['Moon','Mars','Jupiter'],Moon:['Sun','Mercury'],Mars:['Sun','Moon','Jupiter'],Mercury:['Sun','Venus'],Jupiter:['Sun','Moon','Mars'],Venus:['Mercury','Saturn'],Saturn:['Mercury','Venus']};
const ENEMIES={Sun:['Venus','Saturn'],Moon:[],Mars:['Mercury'],Mercury:['Moon'],Jupiter:['Mercury','Venus'],Venus:['Sun','Moon'],Saturn:['Sun','Moon','Mars']};
const EXALT={Sun:10,Moon:33,Mars:298,Mercury:165,Jupiter:95,Venus:357,Saturn:200};
const MOOLA={Sun:4,Moon:1,Mars:0,Mercury:5,Jupiter:8,Venus:6,Saturn:10};
const NATURAL={Sun:60,Moon:360/7,Mars:120/7,Mercury:180/7,Jupiter:240/7,Venus:300/7,Saturn:60/7};
const MINIMUM={Sun:5,Moon:6,Mars:5,Mercury:7,Jupiter:6.5,Venus:5.5,Saturn:5};
const AVERAGE_SPEED={Mars:.524039,Mercury:1.3833,Jupiter:.083092,Venus:1.2,Saturn:.033459};
const VIM_WEIGHTS={shadvarga:{1:6,2:2,3:4,9:5,12:2,30:1},saptavarga:{1:5,2:2,3:3,7:1,9:2.5,12:4.5,30:2},dasavarga:{1:3,2:1.5,3:1.5,7:1.5,9:1.5,10:1.5,12:1.5,16:1.5,30:1.5,60:5},shodasavarga:{1:3.5,2:1,3:1,4:.5,7:.5,9:3,10:.5,12:.5,16:2,20:.5,24:.5,27:.5,30:1,40:.5,45:.5,60:4}};
// Classical bindu contribution houses, contributor order Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Lagna.
const BINDU=[
 [[1,2,4,7,8,9,10,11],[3,6,10,11],[1,2,4,7,8,9,10,11],[3,5,6,9,10,11,12],[5,6,9,11],[6,7,12],[1,2,4,7,8,9,10,11],[3,4,6,10,11,12]],
 [[3,6,7,8,10,11],[1,3,6,7,9,10,11],[2,3,5,6,10,11],[1,3,4,5,7,8,10,11],[1,2,4,7,8,10,11],[3,4,5,7,9,10,11],[3,5,6,11],[3,6,10,11]],
 [[3,5,6,10,11],[3,6,11],[1,2,4,7,8,10,11],[3,5,6,11],[6,10,11,12],[6,8,11,12],[1,4,7,8,9,10,11],[1,3,6,10,11]],
 [[5,6,9,11,12],[2,4,6,8,10,11],[1,2,4,7,8,9,10,11],[1,3,5,6,9,10,11,12],[6,8,11,12],[1,2,3,4,5,8,9,11],[1,2,4,7,8,9,10,11],[1,2,4,6,8,10,11]],
 [[1,2,3,4,7,8,9,10,11],[2,5,7,9,11],[1,2,4,7,8,10,11],[1,2,4,5,6,9,10,11],[1,2,3,4,7,8,10,11],[2,5,6,9,10,11],[3,5,6,12],[1,2,4,5,6,7,9,10,11]],
 [[8,11,12],[1,2,3,4,5,8,9,11,12],[3,4,6,9,11,12],[3,5,6,9,11],[5,8,9,10,11],[1,2,3,4,5,8,9,10,11],[3,4,5,8,9,10,11],[1,2,3,4,5,8,9,11]],
 [[1,2,4,7,8,10,11],[3,6,11],[3,5,6,10,11,12],[6,8,9,10,11,12],[5,6,11,12],[6,11,12],[3,5,6,11],[1,3,4,6,10,11]]
];
const HADDA=[[[4,6],[5,12],[3,20],[2,25],[6,30]],[[5,8],[3,14],[4,22],[6,27],[2,30]],[[3,6],[5,12],[4,17],[2,24],[6,30]],[[2,7],[5,13],[3,19],[4,26],[6,30]],[[4,6],[5,11],[6,18],[3,24],[2,30]],[[3,7],[5,17],[4,21],[2,28],[6,30]],[[6,6],[3,14],[4,21],[5,28],[2,30]],[[2,7],[5,11],[3,19],[4,24],[6,30]],[[4,12],[5,17],[3,21],[2,26],[6,30]],[[3,7],[4,14],[5,22],[6,26],[2,30]],[[3,7],[5,13],[4,20],[2,25],[6,30]],[[5,12],[4,16],[3,19],[2,28],[6,30]]];
const round=x=>Number.isFinite(x)?Math.round(x*100)/100:null;
const clip=(x,min,max)=>Math.min(max,Math.max(min,x));
export function naturalRelation(planet,lord){return planet===lord?2:FRIENDS[planet]?.includes(lord)?1:ENEMIES[planet]?.includes(lord)?-1:0;}
export function compoundRelation(planet,lord,chart){if(planet===lord)return 3;const temporary=[2,3,4,10,11,12].includes(houseFrom(chart[lord],chart[planet]))?1:-1;return naturalRelation(planet,lord)+temporary;}
function dignityScore(p,s,chart,system='sapta',division=1){
  if(system==='sapta'&&division===1&&s===MOOLA[p])return 45;
  if(LORDS[s]===p)return system==='sapta'?30:20;
  const relation=compoundRelation(p,LORDS[s],chart),index=clip(relation+2,0,4);
  return system==='sapta'?[1.875,3.75,7.5,15,22.5][index]:[5,7,10,15,18][index];
}
export function aspectVirupas(from,to,planet){
  const d=norm(to-from);let value=0;
  if(d>30&&d<=60)value=(d-30)/2;
  else if(d<=90&&d>60)value=d-45;
  else if(d<=120&&d>90)value=105-d/2;
  else if(d<=150&&d>120)value=150-d;
  else if(d<=180&&d>150)value=(d-150)*2;
  else if(d>180&&d<=300)value=(300-d)/2;
  if(planet==='Mars'&&((d>=90&&d<120)||(d>=210&&d<240)))value+=15;
  if(planet==='Jupiter'&&((d>=120&&d<150)||(d>=240&&d<270)))value+=30;
  if(planet==='Saturn'&&((d>=60&&d<90)||(d>=270&&d<300)))value+=45;
  return clip(value,0,60);
}
function motionStrength(p,model,ayana,paksha){
  if(p==='Sun')return {value:ayana,motion:'Ayana equivalent'};
  if(p==='Moon')return {value:paksha/2,motion:'Undoubled Paksha equivalent'};
  const obj=model.planets[p],speed=obj.speed,ratio=speed/AVERAGE_SPEED[p],past=signOf(siderealLongitude(p,new Date(+new Date(model.birth)-DAY),model.calculation.ayanamsa,model.calculation.nodes,model.calculation.positionMode));
  if(speed<0)return {value:obj.sign!==past?30:60,motion:obj.sign!==past?'Anuvakra':'Vakra'};
  if(ratio<.1)return {value:15,motion:'Vikala'};
  if(ratio<.5)return {value:15,motion:'Mandatara'};
  if(ratio<1)return {value:30,motion:'Manda'};
  if(ratio<=1.5)return {value:7.5,motion:'Sama'};
  return {value:obj.sign!==past?30:45,motion:obj.sign!==past?'Atichara':'Chara'};
}
export function calculateAshtakavarga(model){
  const c=model.vargas[1].signs,contributors=[...SEVEN,'Ascendant'],bav={},prastara={};
  SEVEN.forEach((p,index)=>{const values=Array(12).fill(0);prastara[p]={};contributors.forEach((name,j)=>{const row=Array(12).fill(0);for(const h of BINDU[index][j]){const s=norm(c[name]+h-1,12);values[s]++;row[s]=1;}prastara[p][name]=row;});bav[p]=values;});
  const sav=SIGNS.map((_,s)=>SEVEN.reduce((sum,p)=>sum+bav[p][s],0));
  return {sav,bav,prastara,totals:Object.fromEntries(SEVEN.map(p=>[p,bav[p].reduce((a,b)=>a+b,0)])),source:'Calculated · classical unreduced BAV / SAV',method:'Seven BAVs, each from eight contributors including Lagna. SAV sums the seven planet BAVs; no Lagna BAV is added.'};
}
export function calculateStrengths(model){
  const c=model.vargas[1].signs,p=model.planets,solar=model.points.solar,mc=midheaven(model.birth,+model.profile.lon,model.calculation.ayanamsa),asc=p.Ascendant.longitude;
  const moonPhase=norm(p.Moon.longitude-p.Sun.longitude),phaseStrength=Math.abs(angleDiff(p.Moon.longitude,p.Sun.longitude))/3,mercuryMalefic=['Sun','Mars','Saturn','Rahu','Ketu'].some(n=>c[n]===c.Mercury),benefic=n=>['Jupiter','Venus'].includes(n)||(n==='Moon'&&moonPhase<180)||(n==='Mercury'&&!mercuryMalefic);
  const local=localParts(model.birth,model.profile.tz),dayNames=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
  const yearLord=dayNames[utcDate(local.year).getUTCDay()],monthLord=dayNames[utcDate(local.year,local.month-1,1).getUTCDay()];
  const luminaryData={};
  for(const n of SEVEN){const dec=declination(n,model.birth,model.calculation.positionMode);const effective=n==='Mercury'?Math.abs(dec):['Moon','Saturn'].includes(n)?-dec:dec;luminaryData[n]={declination:dec,ayana:clip((24+effective)*1.25,0,60)*(n==='Sun'?2:1),paksha:n==='Moon'?2*phaseStrength:benefic(n)?phaseStrength:60-phaseStrength};}
  const working=SEVEN.map(name=>{
    const pl=p[name],s=c[name],uccha=Math.abs(angleDiff(pl.longitude,norm(EXALT[name]+180)))/3;
    const sapta=[1,2,3,7,9,12,30].reduce((sum,n)=>sum+dignityScore(name,model.vargas[n].signs[name],model.vargas[n].signs,'sapta',n),0);
    const female=['Moon','Venus'].includes(name),oja=[1,9].reduce((sum,n)=>sum+((model.vargas[n].signs[name]%2===1)===female?15:0),0);
    const h=houseFrom(s,c.Ascendant),kendra=[1,4,7,10].includes(h)?60:[2,5,8,11].includes(h)?30:15;
    const drekkana=Math.floor(pl.degree/10),desired=['Sun','Mars','Jupiter'].includes(name)?0:['Moon','Venus'].includes(name)?1:2,drek=drekkana===desired?15:0;
    const sthana=uccha+sapta+oja+kendra+drek;
    const weak=['Sun','Mars'].includes(name)?norm(asc+90):['Moon','Venus'].includes(name)?norm(asc+270):['Mercury','Jupiter'].includes(name)?norm(asc+180):asc;
    const dig=Math.abs(angleDiff(pl.longitude,weak))/3;
    const {ayana,paksha}=luminaryData[name],motion=motionStrength(name,model,ayana,paksha);
    let nathonnatha=null,tribhaga=null,abda=null,masa=null,vara=null,hora=null;
    if(solar.available){
      const solarNoon=(solar.previousRise+(solar.isDay?solar.nextSet:solar.previousSet))/2;
      const hours=Math.abs(angleDiff((+new Date(model.birth)-solarNoon)/3600000*15,0))/15,dayPower=clip(60-hours*5,0,60);
      nathonnatha=name==='Mercury'?60:['Sun','Jupiter','Venus'].includes(name)?dayPower:60-dayPower;
      const third=Math.min(2,Math.floor(solar.fraction*3)),thirdLord=(solar.isDay?['Mercury','Sun','Saturn']:['Moon','Venus','Mars'])[third];
      tribhaga=name==='Jupiter'||name===thirdLord?60:0;abda=name===yearLord?15:0;masa=name===monthLord?30:0;vara=name===solar.dayLord?45:0;hora=name===solar.horaLord?60:0;
    }
    const drik=SEVEN.filter(n=>n!==name).reduce((sum,n)=>sum+(benefic(n)?1:-1)*aspectVirupas(p[n].longitude,pl.longitude,n)/4,0);
    return {name,uccha,saptavargaja:sapta,ojayugma:oja,kendradi:kendra,drekkana:drek,sthana,dig,nathonnatha,paksha,tribhaga,abda,masa,vara,hora,ayana,yuddha:0,cheshta:motion.value,motion:motion.motion,naisargika:NATURAL[name],drik,minimum:MINIMUM[name]};
  });
  // Declared war convention: higher zodiacal longitude wins within a one-degree pair.
  for(let i=2;i<working.length;i++)for(let j=i+1;j<working.length;j++)if(Math.abs(angleDiff(p[working[i].name].longitude,p[working[j].name].longitude))<1){const x=working[i],y=working[j],sx=x.sthana+x.dig+(x.nathonnatha||0)+x.paksha+(x.tribhaga||0),sy=y.sthana+y.dig+(y.nathonnatha||0)+y.paksha+(y.tribhaga||0),transfer=Math.abs(sx-sy),winner=angleDiff(p[x.name].longitude,p[y.name].longitude)>0?x:y,loser=winner===x?y:x;winner.yuddha+=transfer;loser.yuddha-=transfer;}
  const shadbala=working.map(r=>{const kala=solar.available?r.nathonnatha+r.paksha+r.tribhaga+r.abda+r.masa+r.vara+r.hora+r.ayana+r.yuddha:null,total=kala==null?null:r.sthana+r.dig+kala+r.cheshta+r.naisargika+r.drik;return Object.fromEntries(Object.entries({...r,kala,total,rupas:total==null?null:total/60,ratio:total==null?null:total/60/r.minimum,source:'Calculated · declared classical model'}).map(([k,v])=>[k,typeof v==='number'?round(v):v]));});
  const ishtaKashta=working.map(r=>({name:r.name,ishta:round(Math.sqrt(r.uccha*clip(r.cheshta,0,60))),kashta:round(Math.sqrt((60-r.uccha)*(60-clip(r.cheshta,0,60)))),uccha:round(r.uccha),cheshta:round(r.cheshta),source:'Calculated · square-root formula'}));
  const vimsopaka=SEVEN.map(name=>{const row={name};for(const [group,weights]of Object.entries(VIM_WEIGHTS))row[group]=round(Object.entries(weights).reduce((sum,[n,w])=>sum+dignityScore(name,model.vargas[n].signs[name],model.vargas[n].signs,'vim',+n)*w/20,0));return {...row,source:'Calculated · 20-point weighted dignity'};});
  const bhava=SIGNS.map((_,i)=>{const s=norm(c.Ascendant+i,12),lord=LORDS[s],lordBala=shadbala.find(r=>r.name===lord).total,mid=norm(asc+i*30),drishti=SEVEN.reduce((sum,n)=>sum+(benefic(n)?1:-1)*aspectVirupas(p[n].longitude,mid,n),0);const directionalTarget=[2,5,6,10].includes(s)?asc:[0,1,4,8,9].includes(s)?mc:s===3||s===11?norm(mc+180):norm(asc+180),dig=60-Math.abs(angleDiff(mid,directionalTarget))/3;return {name:'House '+(i+1),sign:SIGNS[s],lord,adhipathi:lordBala,dig:round(dig),drishti:round(drishti),total:lordBala==null?null:round(lordBala+dig+drishti),source:'Calculated · equal bhava centres'};});
  const pancha=SEVEN.map(name=>{
    const pl=p[name],relation=n=>naturalRelation(name,LORDS[model.vargas[n].signs[name]]),score=(n,max)=>LORDS[model.vargas[n].signs[name]]===name?max:relation(n)>0?max*.75:relation(n)===0?max*.5:max*.25;
    const lord=SEVEN[HADDA[c[name]].find(([,end])=>pl.degree<end)[0]],hadda=lord===name?15:naturalRelation(name,lord)>0?7.5:3.75,kshetra=score(1,30),drekkana=score(3,10),navamsa=score(9,5),uccha=Math.abs(angleDiff(pl.longitude,norm(EXALT[name]+180)))/9;
    return {name,kshetra:round(kshetra),uccha:round(uccha),hadda:round(hadda),drekkana:round(drekkana),navamsa:round(navamsa),score:round((kshetra+uccha+hadda+drekkana+navamsa)/4),haddaLord:lord,source:'Calculated · Tajaka Panchavargiya'};
  });
  const harsha=SEVEN.map((name,i)=>{const h=houseFrom(c[name],c.Ascendant),first=h===[9,3,6,1,11,12,12][i]?5:0,second=['Exalted','Own sign'].includes(dignity(name,c[name]))?5:0,feminine=['Moon','Mercury','Venus','Saturn'].includes(name),third=(feminine?[1,2,3,7,8,9]:[4,5,6,10,11,12]).includes(h)?5:0,fourth=solar.available&&(solar.isDay?!feminine:feminine)?5:0;return {name,house:first,dignity:second,genderHouse:third,dayNight:solar.available?fourth:null,score:solar.available?first+second+third+fourth:null,source:'Calculated · four five-point factors'};});
  return {shadbala,ishtaKashta,vimsopaka,bhava,pancha,harsha,method:'Shadbala: six-component sum in virupas, 60 virupas = 1 rupa. Saravali motion-state Cheshta; compound friendship per varga; civil year/month lord convention; selected sunrise/day-night; equal bhava centres. Vimsopaka weights sum to 20. JHora method parity is not yet verified for every component.',solarAvailable:solar.available};
}
export function mergeStrengths(calculated,imported={}){
  const out={};
  for(const [key,rows]of Object.entries(calculated)){
    if(!Array.isArray(rows)){out[key]=rows;continue;}
    const custom=imported[key]||[];
    out[key]=rows.map(row=>{
      const supplied=custom.find(r=>r.name===row.name);if(!supplied)return row;
      const value={...row,...supplied,source:'JHora / practitioner override',importedFields:Object.keys(supplied).filter(k=>k!=='name').join(', ')};
      if(key==='shadbala'){
        if(supplied.rupas!=null&&supplied.total==null)value.total=+supplied.rupas*60;
        if(supplied.total!=null&&supplied.rupas==null)value.rupas=+supplied.total/60;
        if(supplied.ratio==null&&value.minimum>0&&value.rupas!=null)value.ratio=round(value.rupas/value.minimum);
      }
      if(key==='vimsopaka'&&supplied.score!=null&&supplied.shodasavarga==null)value.shodasavarga=supplied.score;
      if(key==='bhava'&&supplied.value!=null&&supplied.total==null)value.total=supplied.value;
      return value;
    });
    for(const row of custom)if(!out[key].some(r=>r.name===row.name))out[key].push({...row,source:'JHora / practitioner'});
  }
  return out;
}

export function strengthColumn(key){return ({name:'Planet / house',sthana:'Sthana',dig:'Dig',kala:'Kala',cheshta:'Cheshta',naisargika:'Naisargika',drik:'Drik',total:'Total / virupas',rupas:'Rupas',minimum:'Required rupas',ratio:'Ratio',uccha:'Uccha',saptavargaja:'Saptavargaja',ojayugma:'Ojayugma',kendradi:'Kendradi',drekkana:'Drekkana',nathonnatha:'Nathonnatha',paksha:'Paksha',tribhaga:'Tribhaga',abda:'Year',masa:'Month',vara:'Weekday',hora:'Hora',ayana:'Ayana',yuddha:'War',ishta:'Ishta',kashta:'Kashta',shadvarga:'Shadvarga / 20',saptavarga:'Saptavarga / 20',dasavarga:'Dasavarga / 20',shodasavarga:'Shodasavarga / 20',sign:'Sign',lord:'Lord',adhipathi:'Lord virupas',drishti:'Aspects',kshetra:'Kshetra',hadda:'Hadda',navamsa:'Navamsa',score:'Score / 20',house:'Joy house',dignity:'Dignity',genderHouse:'House factor',dayNight:'Day / night',source:'Source'})[key]||key;}
