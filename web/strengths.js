import {siderealLongitude,PLANETS,LORDS,SIGNS,VARGAS,DAY,norm,signOf,houseFrom,angleDiff,dignity,vargaSign,ayanamsa,tropicalLongitude} from './engine.js';
import {midheaven,declination,localParts,utcDate} from './points.js';
import {classicalCheshta} from './bala-motion.js';

const SEVEN=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
// The nodal Vimsopaka convention is common to both nodes: Venus/Saturn
// friendly, Sun/Moon/Mars inimical, Mercury/Jupiter neutral. It reproduces
// all sixteen nodal scheme scores in the separate natal/annual captures.
// It does not give the nodes an automatic own/exalted-sign twenty points.
const FRIENDS={Sun:['Moon','Mars','Jupiter'],Moon:['Sun','Mercury'],Mars:['Sun','Moon','Jupiter'],Mercury:['Sun','Venus'],Jupiter:['Sun','Moon','Mars'],Venus:['Mercury','Saturn'],Saturn:['Mercury','Venus'],Rahu:['Venus','Saturn'],Ketu:['Venus','Saturn']};
const ENEMIES={Sun:['Venus','Saturn'],Moon:[],Mars:['Mercury'],Mercury:['Moon'],Jupiter:['Mercury','Venus'],Venus:['Sun','Moon'],Saturn:['Sun','Moon','Mars'],Rahu:['Sun','Moon','Mars'],Ketu:['Sun','Moon','Mars']};
const EXALT={Sun:10,Moon:33,Mars:298,Mercury:165,Jupiter:95,Venus:357,Saturn:200};
const MOOLA={Sun:4,Moon:1,Mars:0,Mercury:5,Jupiter:8,Venus:6,Saturn:10};
// Raman, Graha and Bhava Balas, art.108. These published decimal constants
// also match the independently captured JHora Naisargika column. Replacing
// them with exact fractions changes Mercury/Jupiter/Venus by 0.01 virupa.
const NATURAL={Sun:60,Moon:51.43,Mars:17.14,Mercury:25.70,Jupiter:34.28,Venus:42.85,Saturn:8.57};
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
// BPHS 28.2-6. Displayed Uccha/Cheshta rays use twice the 1..7 scale
// used by the phala formula. Use unrounded bala throughout. This is
// separate from Raman's geometric-mean Ishta/Kashta.
export function parasaraPhala(uccha,cheshta){
  if(!Number.isFinite(uccha)||!Number.isFinite(cheshta))return null;
  const u=clip(uccha,0,60),c=clip(cheshta,0,60),ucchaRashmi=2+u/5,cheshtaRashmi=2+c/5,subhaRashmi=(ucchaRashmi+cheshtaRashmi)/4,ishta=(u+c)/2;
  return Object.fromEntries(Object.entries({ucchaRashmi,cheshtaRashmi,subhaRashmi,asubhaRashmi:8-subhaRashmi,ishta,kashta:60-ishta}).map(([k,v])=>[k,round(v)]));
}
export function shadbalaTotals(r,solarAvailable){
  const kalaKeys=['nathonnatha','paksha','tribhaga','abda','masa','vara','hora','ayana','yuddha'],kala=solarAvailable&&kalaKeys.every(k=>Number.isFinite(r[k]))?kalaKeys.reduce((s,k)=>s+r[k],0):null,
    cheshtaIncluded=!['Sun','Moon'].includes(r.name),total=kala==null?null:r.sthana+r.dig+kala+(cheshtaIncluded?r.cheshta:0)+r.naisargika+r.drik;
  return {...r,cheshtaIncluded,kala,total,rupas:total==null?null:total/60,ratio:total==null?null:total/60/r.minimum,percentage:total==null?null:100*total/60/r.minimum};
}
// JHora's strength tables retain a fixed 23-degree sayana reference. This
// convention belongs to bala calculations; it must never alter chart positions.
const BALA_SAYANA=23;
const KRANTI_MINUTES=[0,362,703,1002,1238,1388,1440];
export function balaAyana(planet,longitude){
  const sayana=norm(longitude+BALA_SAYANA),bhuja=90-Math.abs(angleDiff(sayana,sayana<180?90:270));
  const i=Math.min(5,Math.floor(bhuja/15)),kranti=(KRANTI_MINUTES[i]+(KRANTI_MINUTES[i+1]-KRANTI_MINUTES[i])*(bhuja/15-i))/60;
  const north=sayana<180?1:-1,effective=planet==='Mercury'?kranti:kranti*north*(['Moon','Saturn'].includes(planet)?-1:1);
  return (24+effective)*1.25*(planet==='Sun'?2:1);
}
export function balaCalendarLords(instant,tz){
  const p=localParts(instant,tz),epoch=utcDate(1827,4,2),days=Math.floor((utcDate(p.year,p.month-1,p.day)-epoch)/DAY)+1;
  // The condensed ahargana starts on Wednesday. These are 360-day years and
  // 30-day months, not the weekday of January 1 or the civil month's first day.
  return {year:SEVEN[norm(Math.floor(days/360)*3+3,7)],month:SEVEN[norm(Math.floor(days/30)*2+3,7)]};
}
export function naturalRelation(planet,lord){return planet===lord?2:FRIENDS[planet]?.includes(lord)?1:ENEMIES[planet]?.includes(lord)?-1:0;}
// JHora's Panchavargiya table uses the two fixed Tajaka camps, with half
// strength in a friend's division and one quarter in an enemy's division.
// This relationship is independent of Parashari and positional friendships.
export function tajakaDignityRelation(planet,lord){
  if(planet===lord)return 'Own';
  const camp=p=>['Sun','Moon','Mars','Jupiter'].includes(p);
  return camp(planet)===camp(lord)?'Friend':'Enemy';
}
export function compoundRelation(planet,lord,chart){if(planet===lord)return 3;const temporary=[2,3,4,10,11,12].includes(houseFrom(chart[lord],chart[planet]))?1:-1;return naturalRelation(planet,lord)+temporary;}
export function drekkanaBala(planet,longitude,drekkanaSign){
  const desired=['Sun','Mars','Jupiter'].includes(planet)?0:['Mercury','Saturn'].includes(planet)?4:8;
  // Traditional D3 maps the three ten-degree segments into 1st/5th/9th
  // signs from Rasi. JHora's captured non-traditional D3 strengths also
  // follow this sign relationship, not an unconditional natal decan award.
  const d3=drekkanaSign??norm(signOf(longitude)+4*Math.floor(norm(longitude,30)/10),12);
  return norm(d3-signOf(longitude),12)===desired?15:0;
}
export function mercuryBalaNature(signs,brightMoon){
  const companions=SEVEN.filter(n=>n!=='Mercury'&&signs[n]===signs.Mercury),benefics=companions.filter(n=>['Jupiter','Venus'].includes(n)||(n==='Moon'&&brightMoon));
  const malefic=benefics.length===0||companions.length-benefics.length>benefics.length;
  return {malefic,companions,benefics,reason:!companions.length?'No same-sign benefic association':malefic?'Malefic association predominates':'Benefic association'};
}
export function shadbalaComponentRows(model){
  const groups=[['Sthana',['uccha','saptavargaja','ojayugma','kendradi','drekkana','sthana']],['Dig',['dig']],['Kala',['nathonnatha','paksha','tribhaga','abda','masa','vara','hora','ayana','yuddha','kala']],['Cheshta',['cheshta']],['Naisargika',['naisargika']],['Drik',['drik']],['Final',['total','rupas','minimum','percentage']]];
  return groups.flatMap(([group,keys])=>keys.map(key=>[group+' · '+strengthColumn(key),...SEVEN.map(planet=>{
    const row=model.strengths.shadbala.find(r=>r.name===planet);
    if(!row)return 'Unavailable';
    const overridden=(row.importedFields||'').split(', ').includes(key);
    return String(row[key]??'Unavailable')+(key==='cheshta'&&!row.cheshtaIncluded?' (excluded from total)':'')+(overridden?' [supplied]':'');
  })]));
}
export function saptavargajaBreakdown(model){
  const natal=model.vargas[1].signs,relations=['Great enemy','Enemy','Neutral','Friend','Great friend'];
  return SEVEN.flatMap(name=>[1,2,3,7,9,12,30].map(division=>{
    const sign=model.vargas[division].signs[name],lord=LORDS[sign],relation=division===1&&sign===MOOLA[name]?'Moolatrikona':lord===name?'Own sign':relations[clip(compoundRelation(name,lord,natal)+2,0,4)];
    return {name,division:'D-'+division,sign:SIGNS[sign],lord,relation,virupas:dignityScore(name,sign,natal,'sapta',division),source:'Calculated · natal compound friendship'};
  }));
}
export function saptavargajaReport(model){
  const divisions=['D-1','D-2','D-3','D-7','D-9','D-12','D-30'];
  return {columns:['Planet',...divisions],rows:SEVEN.map(name=>[name,...divisions.map(division=>model.strengths.sapta.find(r=>r.name===name&&r.division===division).virupas)]),paragraphs:['Virupa contributions before total rounding. Each cell is one of the seven divisional contributions to Saptavargaja. Sign, lord and friendship details are available in the Saptavargaja detail view and structured/CSV export.']};
}
export function calculateHarsha(model){
  const c=model.vargas[1].signs,solar=model.points.solar;
  return SEVEN.map((name,i)=>{
    const annualHouse=houseFrom(c[name],c.Ascendant),joyHouse=[9,3,6,1,11,5,12][i],house=annualHouse===joyHouse?5:0,
      ownOrExalted=['Exalted','Own sign'].includes(dignity(name,c[name])),feminine=['Moon','Mercury','Venus','Saturn'].includes(name),
      genderHouse=(feminine?[1,2,3,7,8,9]:[4,5,6,10,11,12]).includes(annualHouse)?5:0,
      dayNight=solar.available?(solar.isDay?!feminine:feminine)?5:0:null,dignityBala=ownOrExalted?5:0;
    return {name,house,dignity:dignityBala,genderHouse,dayNight,score:dayNight==null?null:house+dignityBala+genderHouse+dayNight,annualHouse,joyHouse,source:'Calculated · PVR Tajaka four five-point factors'};
  });
}
function dignityScore(p,s,chart,system='sapta',division=1){
  if(system==='sapta'&&division===1&&s===MOOLA[p])return 45;
  if(LORDS[s]===p)return system==='sapta'?30:20;
  const relation=compoundRelation(p,LORDS[s],chart),index=clip(relation+2,0,4);
  return system==='sapta'?[1.875,3.75,7.5,15,22.5][index]:[5,7,10,15,18][index];
}
export function calculateVimsopaka(model){
  return PLANETS.map(name=>{const row={name};for(const [group,weights]of Object.entries(VIM_WEIGHTS)){
    // Weights are half-integers and dignity scores are integers. Sum before
    // dividing, retaining the exact 0.0125-point grid rather than rounding
    // a weighted score twice. A two-decimal native display can sit on a tie.
    const numerator=Object.entries(weights).reduce((sum,[n,w])=>sum+dignityScore(name,model.vargas[n].signs[name],model.vargas[n].signs,'vim',+n)*w,0);
    row[group]=numerator/20;row[group+'Percent']=numerator/4;
  }return {...row,source:'Calculated · exact weighted score / 20; per-varga compound friendship'};});
}
export function aspectVirupas(from,to,planet){
  const d=norm(to-from);let value=0;
  if(d>30&&d<=60)value=(d-30)/2;
  else if(d<=90&&d>60)value=d-45;
  else if(d<=120&&d>90)value=90-d/2;
  else if(d<=150&&d>120)value=150-d;
  else if(d<=180&&d>150)value=(d-150)*2;
  else if(d>180&&d<=300)value=(300-d)/2;
  // Continuous special-aspect curves (BPHS 26.9-12), rather than adding a
  // constant over a whole sign and introducing jumps at each boundary.
  if(planet==='Mars'){
    if(d>=60&&d<90)value=15+1.5*(d-60);
    else if(d>=90&&d<120)value=150-d;
    else if(d>=180&&d<210)value=60;
    else if(d>=210&&d<240)value=270-d;
  }
  if(planet==='Jupiter'){
    if(d>=90&&d<120)value=45+(d-90)/2;
    else if(d>=120&&d<150)value=300-2*d;
    else if(d>=210&&d<240)value=45+(d-210)/2;
    else if(d>=240&&d<270)value=60-1.5*(d-240);
  }
  if(planet==='Saturn'){
    if(d>=30&&d<60)value=2*(d-30);
    else if(d>=60&&d<90)value=60-(d-60)/2;
    else if(d>=240&&d<270)value=d-210;
    else if(d>=270&&d<300)value=2*(300-d);
  }
  return clip(value,0,60);
}
// Raman arts.127-132: sign classes, including the split signs, and a
// ten-virupa step per house from the weakest direction. This is distinct
// from a planet's continuous Dig bala and does not use the MC longitude.
export function bhavaDirectionalBala(house,longitude){
  const sign=signOf(longitude),degree=norm(longitude,30);
  const strongest=[2,5,6,10].includes(sign)||(sign===8&&degree<15)?1:
    [0,1,4].includes(sign)||(sign===8&&degree>=15)||(sign===9&&degree<15)?10:sign===7?7:4;
  return 60-10*Math.min(norm(house-strongest,12),norm(strongest-house,12));
}
// Raman art.132 and its explicit Mercury footnote: Jupiter and Mercury
// contribute their full positive aspect, irrespective of Mercury's nature
// in planetary Shadbala. The other five contribute a signed quarter.
export function bhavaAspectBala(planets,longitude,brightMoon){
  return SEVEN.reduce((sum,name)=>{
    const full=['Jupiter','Mercury'].includes(name),positive=full||name==='Venus'||(name==='Moon'&&brightMoon);
    return sum+(positive?1:-1)*(full?1:.25)*aspectVirupas(planets[name].longitude,longitude,name);
  },0);
}
// Raman arts.76-77: lower longitude wins; use all pre-Ayana Kala factors
// and divide the pre-war strength difference by the fixed disc difference.
// This published rule still needs an independent nonzero JHora capture.
export function planetaryWarBala(rows,planets){
  const diameters={Mars:9.4,Mercury:6.6,Jupiter:190.4,Venus:16.6,Saturn:158},eligible=rows.filter(r=>Object.hasOwn(diameters,r.name)),balas=Object.fromEntries(rows.map(r=>[r.name,0])),pairs=[];
  const prewar=r=>['sthana','dig','nathonnatha','paksha','tribhaga','abda','masa','vara','hora'].every(k=>Number.isFinite(r[k]))?['sthana','dig','nathonnatha','paksha','tribhaga','abda','masa','vara','hora'].reduce((sum,k)=>sum+r[k],0):null;
  for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
    const x=eligible[i],y=eligible[j],a=norm(planets[x.name].longitude),b=norm(planets[y.name].longitude),separation=Math.abs(angleDiff(a,b));
    if(separation>=1)continue;
    const sx=prewar(x),sy=prewar(y),discDifference=Math.abs(diameters[x.name]-diameters[y.name]),winner=a===b?null:a<b?x.name:y.name,loser=winner===x.name?y.name:x.name,transfer=winner&&sx!=null&&sy!=null?Math.abs(sx-sy)/discDifference:null;
    if(transfer==null){balas[x.name]=null;balas[y.name]=null;}else{if(balas[winner]!=null)balas[winner]+=transfer;if(balas[loser]!=null)balas[loser]-=transfer;}
    pairs.push({name:x.name+' / '+y.name,winner:winner||'Undetermined · identical longitudes',loser:winner?loser:'Undetermined',separation:round(separation),prewarFirst:round(sx),prewarSecond:round(sy),discDifference,transfer:round(transfer),source:'Calculated · Raman arts.76–77; nonzero JHora comparison pending'});
  }
  return {balas,pairs};
}
function motionStrength(p,model,ayana,paksha){
  if(p==='Sun')return {value:Math.abs(angleDiff(model.planets.Sun.longitude+BALA_SAYANA+90,0))/3,motion:'Solar arc · Ishta/Kashta only'};
  if(p==='Moon')return {value:Math.abs(angleDiff(model.planets.Moon.longitude,model.planets.Sun.longitude))/3,motion:'Lunar phase · Ishta/Kashta only'};
  return {value:classicalCheshta(p,model.instant??model.birth,model.planets[p].longitude,model.profile),motion:'Classical mean-motion kendra'};
}
export function calculateAshtakavarga(model){
  const c=model.vargas[1].signs,contributors=[...SEVEN,'Ascendant'],bav={},prastara={};
  SEVEN.forEach((p,index)=>{const values=Array(12).fill(0);prastara[p]={};contributors.forEach((name,j)=>{const row=Array(12).fill(0);for(const h of BINDU[index][j]){const s=norm(c[name]+h-1,12);values[s]++;row[s]=1;}prastara[p][name]=row;});bav[p]=values;});
  const sav=SIGNS.map((_,s)=>SEVEN.reduce((sum,p)=>sum+bav[p][s],0));
  return {sav,bav,prastara,totals:Object.fromEntries(SEVEN.map(p=>[p,bav[p].reduce((a,b)=>a+b,0)])),source:'Calculated · classical unreduced BAV / SAV',method:'Seven BAVs, each from eight contributors including Lagna. SAV sums the seven planet BAVs; no Lagna BAV is added.'};
}
export function calculateStrengths(model){
  const c=model.vargas[1].signs,p=model.planets,solar=model.points.solar,asc=p.Ascendant.longitude;
  const phaseStrength=Math.abs(angleDiff(p.Moon.longitude,p.Sun.longitude))/3,brightMoon=phaseStrength>30;
  const mercuryNature=mercuryBalaNature(c,brightMoon),mercuryMalefic=mercuryNature.malefic;
  const benefic=n=>['Jupiter','Venus'].includes(n)||(n==='Moon'&&brightMoon)||(n==='Mercury'&&!mercuryMalefic);
  const calendar=balaCalendarLords(solar.available?solar.previousRise:model.birth,model.profile.tz),yearLord=calendar.year,monthLord=calendar.month;
  const luminaryData={};
  for(const n of SEVEN)luminaryData[n]={ayana:balaAyana(n,p[n].longitude),paksha:n==='Moon'?2*Math.max(phaseStrength,60-phaseStrength):benefic(n)?phaseStrength:60-phaseStrength};
  const sapta=saptavargajaBreakdown(model),working=SEVEN.map(name=>{
    const pl=p[name],s=c[name],uccha=Math.abs(angleDiff(pl.longitude,norm(EXALT[name]+180)))/3;
    const saptaTotal=sapta.filter(r=>r.name===name).reduce((sum,r)=>sum+r.virupas,0);
    const female=['Moon','Venus'].includes(name),oja=[1,9].reduce((sum,n)=>sum+((model.vargas[n].signs[name]%2===1)===female?15:0),0);
    const h=houseFrom(s,c.Ascendant),kendra=[1,4,7,10].includes(h)?60:[2,5,8,11].includes(h)?30:15;
    const drek=drekkanaBala(name,pl.longitude,model.vargas[3].signs[name]);
    const sthana=uccha+saptaTotal+oja+kendra+drek;
    const weak=['Sun','Mars'].includes(name)?norm(asc+90):['Moon','Venus'].includes(name)?norm(asc+270):['Mercury','Jupiter'].includes(name)?norm(asc+180):asc;
    const dig=Math.abs(angleDiff(pl.longitude,weak))/3;
    const {ayana,paksha}=luminaryData[name],motion=motionStrength(name,model,ayana,paksha);
    let nathonnatha=null,tribhaga=null,abda=null,masa=null,vara=null,hora=null;
    if(solar.available){
      const dayPower=Math.abs(angleDiff(p.Sun.longitude,norm(asc+90)))/3;
      nathonnatha=name==='Mercury'?60:['Sun','Jupiter','Venus'].includes(name)?dayPower:60-dayPower;
      const third=Math.min(2,Math.floor(solar.fraction*3)),thirdLord=(solar.isDay?['Mercury','Sun','Saturn']:['Moon','Venus','Mars'])[third];
      tribhaga=name==='Jupiter'||name===thirdLord?60:0;abda=name===yearLord?15:0;masa=name===monthLord?30:0;vara=name===solar.dayLord?45:0;hora=name===solar.horaLord?60:0;
    }
    const drik=SEVEN.filter(n=>n!==name).reduce((sum,n)=>sum+(benefic(n)?1:-1)*aspectVirupas(p[n].longitude,pl.longitude,n)/4,0);
    return {name,uccha,saptavargaja:saptaTotal,ojayugma:oja,kendradi:kendra,drekkana:drek,sthana,dig,nathonnatha,paksha,tribhaga,abda,masa,vara,hora,ayana,yuddha:0,cheshta:motion.value,motion:motion.motion,naisargika:NATURAL[name],drik,minimum:MINIMUM[name]};
  });
  const war=planetaryWarBala(working,p);for(const row of working)row.yuddha=war.balas[row.name];
  const summed=working.map(r=>shadbalaTotals(r,solar.available)),shadbala=summed.map(r=>Object.fromEntries(Object.entries({...r,source:'Calculated · declared bala recipe'}).map(([k,v])=>[k,typeof v==='number'?k==='ratio'?Math.round(v*1e6)/1e6:round(v):v])));
  const ishtaKashta=working.map(r=>({name:r.name,ishta:round(Math.sqrt(r.uccha*clip(r.cheshta,0,60))),kashta:round(Math.sqrt((60-r.uccha)*(60-clip(r.cheshta,0,60)))),uccha:round(r.uccha),cheshta:round(r.cheshta),source:'Calculated · Raman square-root formula'}));
  const parasara=working.map(r=>({name:r.name,...parasaraPhala(r.uccha,r.cheshta),source:'Calculated · Parasara rashmi / arithmetic-mean phala'}));
  const vimsopaka=calculateVimsopaka(model);
  const bhava=SIGNS.map((_,i)=>{const s=norm(c.Ascendant+i,12),lord=LORDS[s],lordBala=summed.find(r=>r.name===lord).total,mid=norm(asc+i*30),drishti=bhavaAspectBala(p,mid,brightMoon),dig=bhavaDirectionalBala(i+1,mid),total=lordBala==null?null:lordBala+dig+drishti;return {name:'House '+(i+1),sign:SIGNS[s],lord,adhipathi:round(lordBala),dig:round(dig),drishti:round(drishti),total:round(total),rupas:total==null?null:round(total/60),source:'Calculated · Raman factors / equal bhava centres'};});
  const pancha=SEVEN.map(name=>{
    const pl=p[name],portion=(lord,max)=>max*({Own:1,Friend:.5,Enemy:.25}[tajakaDignityRelation(name,lord)]),score=(n,max)=>portion(LORDS[model.vargas[n].signs[name]],max);
    const lord=SEVEN[HADDA[c[name]].find(([,end])=>pl.degree<end)[0]],hadda=portion(lord,15),kshetra=score(1,30),drekkana=score(3,10),navamsa=score(9,5),uccha=Math.abs(angleDiff(pl.longitude,norm(EXALT[name]+180)))/9;
    return {name,kshetra:round(kshetra),uccha:round(uccha),hadda:round(hadda),drekkana:round(drekkana),navamsa:round(navamsa),score:round((kshetra+uccha+hadda+drekkana+navamsa)/4),haddaLord:lord,source:'Calculated · Tajaka Panchavargiya'};
  });
  const harsha=calculateHarsha(model);
  return {shadbala,sapta,ishtaKashta,parasara,vimsopaka,bhava,pancha,harsha,war:war.pairs,context:{mercuryNature,instant:model.birth,place:model.profile.place,lat:+model.profile.lat,lon:+model.profile.lon,tz:model.profile.tz,dayNight:solar.available?(solar.isDay?'Day':'Night'):'Unavailable',sunriseUTC:solar.available?new Date(solar.previousRise).toISOString():null},method:'Shadbala in virupas, 60 virupas = 1 rupa. Luminary Cheshta is displayed for Ishta/Kashta and excluded from total. Equal-house solar arc for Nathonnatha; condensed ahargana year/month lords; fixed 23° bala sayana reference with classical kranti interpolation; continuous special aspects. Classical Cheshta uses continuous historical mean elements and the JHora civil-clock convention; all 21 public captured values agree at displayed precision. Divisional dignity uses natal compound friendships. Selected D7 counting gives Saptavargaja parity in all 21 captured synthetic values. Drekkana uses the selected D3 sign relative to Rasi (21 public captured values agree). Planetary war follows Raman arts.76–77; a nonzero JHora capture is still pending. Parasara rashmi/phala is separate from Raman Ishta/Kashta. Percentages and Bhava totals use unrounded intermediate strengths. Naisargika uses Raman\'s published decimal constants. Harsha uses Venus in the fifth house per PVR\'s Tajaka method. Vimsopaka covers nine planets with weights summing to 20, exact weighted scores and unrounded percentages; nodal friends are Venus/Saturn, enemies Sun/Moon/Mars, neutrals Mercury/Jupiter.',solarAvailable:solar.available};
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
        if(supplied.ratio==null&&value.minimum>0&&value.total!=null)value.ratio=Math.round(value.total/60/value.minimum*1e6)/1e6;
        if(supplied.percentage==null&&value.minimum>0&&value.total!=null)value.percentage=round(value.total/60/value.minimum*100);
      }
      if(key==='vimsopaka'){
        if(supplied.score!=null&&supplied.shodasavarga==null)value.shodasavarga=supplied.score;
        for(const group of Object.keys(VIM_WEIGHTS))if(supplied[group+'Percent']==null&&Number.isFinite(value[group]))value[group+'Percent']=round(value[group]*5);
      }
      if(key==='bhava'){if(supplied.value!=null&&supplied.total==null)value.total=supplied.value;if(supplied.rupas==null&&value.total!=null)value.rupas=round(value.total/60);}
      return value;
    });
    for(const row of custom)if(!out[key].some(r=>r.name===row.name))out[key].push({...row,source:'JHora / practitioner'});
  }
  return out;
}

export function strengthValue(row,key){return Object.hasOwn(VIM_WEIGHTS,key)&&row[key]!=null?row[key]+' ('+(row[key+'Percent']??round(row[key]*5))+'%)':row[key]??'Unavailable';}
export function strengthColumn(key){return ({name:'Planet / house',division:'Division',relation:'Dignity / friendship',virupas:'Contribution / virupas',annualHouse:'Occupied house',joyHouse:'Required joy house',sthana:'Sthana',dig:'Dig',kala:'Kala',cheshta:'Cheshta',naisargika:'Naisargika',drik:'Drik',total:'Total / virupas',rupas:'Rupas',minimum:'Required rupas',ratio:'Ratio',percentage:'Strength %',ucchaRashmi:'Uccha Rashmi',cheshtaRashmi:'Cheshta Rashmi',subhaRashmi:'Subha Rashmi',asubhaRashmi:'Asubha Rashmi',uccha:'Uccha',saptavargaja:'Saptavargaja',ojayugma:'Ojayugma',kendradi:'Kendradi',drekkana:'Drekkana',nathonnatha:'Nathonnatha',paksha:'Paksha',tribhaga:'Tribhaga',abda:'Year',masa:'Month',vara:'Weekday',hora:'Hora',ayana:'Ayana',yuddha:'War',winner:'Winner',loser:'Loser',separation:'Separation / degrees',prewarFirst:'First pre-war bala',prewarSecond:'Second pre-war bala',discDifference:'Disc difference / arcseconds',transfer:'Transfer / virupas',ishta:'Ishta',kashta:'Kashta',shadvargaPercent:'Shadvarga %',saptavargaPercent:'Saptavarga %',dasavargaPercent:'Dasavarga %',shodasavargaPercent:'Shodasavarga %',shadvarga:'Shadvarga / 20',saptavarga:'Saptavarga / 20',dasavarga:'Dasavarga / 20',shodasavarga:'Shodasavarga / 20',sign:'Sign',lord:'Lord',adhipathi:'Lord virupas',drishti:'Aspects',kshetra:'Kshetra',hadda:'Hadda',navamsa:'Navamsa',score:'Score / 20',house:'Joy house',dignity:'Dignity',genderHouse:'House factor',dayNight:'Day / night',source:'Source'})[key]||key;}
