import {SIGNS,PLANETS,LORDS,DASHA_ORDER,DASHA_YEARS,YEAR,norm,signOf,nakshatra,houseFrom,dignity,rasiAspects,tropicalLongitude,angleDiff} from './engine.js';
import {solarClock,clockPeriods} from './dasha-clock.js';

const ODD_FOOT=[0,1,2,6,7,8];
const YOGINI_ORDER=['Moon','Sun','Jupiter','Mars','Mercury','Saturn','Venus','Rahu'];
const YOGINI_NAMES={Moon:'Mangala',Sun:'Pingala',Jupiter:'Dhanya',Mars:'Bhramari',Mercury:'Bhadrika',Saturn:'Ulka',Venus:'Siddha',Rahu:'Sankata'};
const KC_YEARS=[7,16,9,21,5,9,16,7,10,4,4,10];
const KC_STARS=[[0,2,6,8,12,14,18,20,24],[1,7,13,19,25,26],[3,9,15,21],[4,5,10,11,16,17,22,23]];
const KC_TABLES=[
 [[0,1,2,3,4,5,6,7,8],[9,10,11,7,6,5,3,4,2],[1,0,11,10,9,8,0,1,2],[3,4,5,6,7,8,9,10,11]],
 [[7,6,5,3,4,2,1,0,11],[10,9,8,0,1,2,3,4,5],[6,7,8,9,10,11,7,6,5],[3,4,2,1,0,11,10,9,8]],
 [[8,9,10,11,0,1,2,4,3],[5,6,7,11,10,9,8,7,6],[5,4,3,2,1,0,8,9,10],[11,0,1,2,4,3,5,6,7]],
 [[11,10,9,8,7,6,5,4,3],[2,1,0,8,9,10,11,0,1],[2,4,3,5,6,7,11,10,9],[8,7,6,5,4,3,2,1,0]]
];
export const DASHA_CATALOG=[
 ['vimshottari','Vimshottari','nakshatra','Moon nakshatra; Ketu-first 120-year cycle.'],
 ['ashtottari','Ashtottari','nakshatra','108 years; 28-star groups including Abhijit, beginning at Ardra.'],
 ['yogini','Yogini','nakshatra','36 years; eight Yoginis, birth-star number plus three.'],
 ['shodashottari','Shodashottari','nakshatra','116 years; count forward from Pushya, 11–18-year periods.'],
 ['dwadashottari','Dwadashottari','nakshatra','112 years; count backwards from Revati, 7–21-year periods.'],
 ['panchottari','Panchottari','nakshatra','105 years; count from Anuradha; seven lords, 12–18 years.'],
 ['shatabdika','Shatabdika','nakshatra','100 years; count from Revati; seven-lord cycle.'],
 ['chaturashiti','Chaturashiti-sama','nakshatra','84 years; Swati seed; seven equal 12-year periods.'],
 ['dwisaptati','Dwisaptati-sama','nakshatra','72 years; Mula seed; eight equal 9-year periods.'],
 ['shashtihayani','Shashtihayani','nakshatra','60 years; 28-star groups, Jupiter first.'],
 ['shattrimsat','Shat-trimsat-sama','nakshatra','36 years; Shravana seed; Moon-first 1–8-year periods.'],
 ['yoga_vimshottari','Yoga Vimshottari','nakshatra','120-year cycle from Sun + Moon yoga longitude; Vaidhriti / Saturn seed.'],
 ['lagna_vimshottari','Lagna Vimshottari','nakshatra','Vimshottari proportions using the Ascendant nakshatra.'],
 ['tithi_ashtottari','Tithi Ashtottari','other','108-year planetary cycle keyed to the current lunar tithi.'],
 ['tithi_yogini','Tithi Yogini','other','36-year Yogini cycle keyed to the tithi.'],
 ['tara','Tara · Rath sequence','nakshatra','Strongest planet in the most occupied kendra; Rath planetary order and Moon-star balance.'],
 ['narayana','Narayana','rasi','Stronger Lagna/seventh seed; modality progression, Saturn/Ketu exceptions and sign-lord years.'],
 ['chara','Chara · K.N. Rao','rasi','Lagna seed; ninth-sign direction; classical seven sign lords; exaltation/debilitation adjustment.'],
 ['kalachakra','Kalachakra','rasi','Savya/apasavya Moon-star and pada tables, sign-specific years and pada balance.'],
 ['sthira','Sthira','rasi','Brahma-sign seed; fixed 7/8/9-year periods for movable/fixed/dual signs.'],
 ['shoola','Shoola','rasi','Stronger Lagna/seventh seed; zodiacal order; nine years per sign.'],
 ['trikona','Trikona','rasi','Strongest Lagna trine; odd/even direction and Narayana years.'],
 ['mandooka','Mandooka · Rath','rasi','Frog jumps in modality groups; declared Rath seed convention; 7/8/9-year periods.'],
 ['sandhya','Sandhya','rasi','Lagna-first zodiacal sequence; twelve equal ten-year periods.'],
 ['navamsa','Navamsa','rasi','Navamsa-lagna elemental seed; nine years per sign.'],
 ['sudasa','Sudasa','rasi','Sree Lagna seed, kendra-first order and first-period sign balance.'],
 ['kendradi','Kendradi Rasi','rasi','Stronger Lagna/seventh seed; kendra, panaphara, apoklima ordering; Narayana years.'],
 ['yogardha','Yogardha','rasi','Stronger Lagna/seventh seed; average of Chara years and Sthira 7/8/9 years.'],
 ['drig','Drig','rasi','Ninth-sign seed; ninth/tenth/eleventh groups followed by their rasi aspects; fixed 7/8/9 years.'],
 ['naisargika','Naisargika','other','Natural planetary age cycle: Moon 1, Mars 2, Mercury 9, Venus 20, Jupiter 18, Sun 20, Saturn 50 years.'],
 ['karaka','Karaka','other','Eight chara-karaka order; years equal completed houses from Lagna; zero-year signs skipped.'],
 ['sudarshana','Sudarshana Chakra','other','Three parallel annual house cycles from Lagna, Moon and Sun; Lagna cycle is shown in the timeline.'],
 ['mudda','Mudda Vimshottari','annual','Vimshottari compressed to 120 parts of a solar year, retaining the initial nakshatra balance. Uses the saved annual-Moon or progressed-natal basis.'],
 ['patyayini','Patyayini','annual','Annual periods from differences between ordered within-sign longitudes of seven planets and Lagna.'],
 ['varsha_narayana','Varsha Narayana','annual','Narayana sign years compressed by 120, using the saved annual-Lagna or progressed-natal Muntha basis.'],
 ['varsha_yogini','Varsha Yogini','annual','Eight Yogini periods compressed by 36 with the initial nakshatra balance; uses the saved annual-Moon or progressed-natal basis.']
].map(([id,name,category,method])=>({id,name,category,method}));

function weightsObject(order,years){return Object.fromEntries(order.map((p,i)=>[p,years[i]]));}
function rotate(order,index){return order.slice(index).concat(order.slice(0,index));}
function makePeriods(model,id,order,weights,index=0,fraction=0,cycles=3){
  const total=order.reduce((s,p)=>s+(weights[p]||0),0),first=order[norm(index,order.length)];let start=Math.round(+new Date(model.birth)-fraction*weights[first]*YEAR);const out=[];
  for(let i=0;i<order.length*cycles;i++){const lord=order[norm(index+i,order.length)],years=weights[lord];if(!years||years<=0)continue;const end=Math.round(start+years*YEAR);out.push({lord,start,end,years,system:id,order,weights,cycle:Math.floor(i/order.length)+1,source:'Calculated · '+(DASHA_CATALOG.find(s=>s.id===id)?.name||id),subdivision:'proportional'});start=end;}
  return out;
}
function starCycle(model,id,order,years,seed=0,direction=1,longitude=model.planets.Moon.longitude){const n=nakshatra(longitude),index=norm(direction*(n.index-seed),27)%order.length;return makePeriods(model,id,order,weightsObject(order,years),index,n.fraction);}
function star28(longitude){
  const bounds=Array.from({length:28},(_,i)=>i*40/3);bounds.splice(21,0,276+2/3);bounds[22]=280+8/9; // Uttara Ashadha, Abhijit, then shortened Shravana.
  const lon=norm(longitude);let index=0;while(index<27&&lon>=bounds[index+1])index++;
  return {index,fraction:(lon-bounds[index])/(bounds[index+1]-bounds[index])};
}
function groupedStars(model,id,order,years,counts,seed){
  const n=star28(model.planets.Moon.longitude),progress=norm(n.index-seed,28);let begin=0,index=0;
  while(index<counts.length-1&&progress>=begin+counts[index]){begin+=counts[index];index++;}
  const fraction=(progress-begin+n.fraction)/counts[index];return makePeriods(model,id,order,weightsObject(order,years),index,fraction);
}
function phaseCycle(model,id,order,years){
  const x=norm(model.planets.Moon.longitude-model.planets.Sun.longitude)/12,tithi=Math.floor(x)+1;
  const mappings={Sun:[1,9,16,24],Moon:[2,10,17,25],Mars:[3,11,18,26],Mercury:[4,12,19,27],Jupiter:[5,13,20,28],Venus:[6,14,21,29],Saturn:[7,15,22],Rahu:[8,23,30]};
  const lord=order.find(p=>mappings[p]?.includes(tithi));return makePeriods(model,id,order,weightsObject(order,years),order.indexOf(lord),x-Math.floor(x));
}
export function strongerPlanet(model,a,b){
  const c=model.vargas[1].signs,rank=p=>[PLANETS.filter(n=>n!==p&&c[n]===c[p]).length,dignity(p,c[p])==='Exalted'?1:0,2-c[p]%3,model.strengths?.shadbala?.find(r=>r.name===p)?.rupas||0,model.planets[p].degree];
  const x=rank(a),y=rank(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]>y[i]?a:b;return a;
}
export function strongerSign(model,a,b){
  const c=model.vargas[1].signs,rank=s=>[PLANETS.filter(n=>c[n]===s).length,['Mercury','Jupiter',LORDS[s]].filter(n=>c[n]===s||rasiAspects(c[n]).includes(s)).length,PLANETS.filter(n=>c[n]===s&&dignity(n,s)==='Exalted').length,s%3,model.strengths?.shadbala?.find(r=>r.name===LORDS[s])?.rupas||0,model.planets[LORDS[s]].degree];
  const x=rank(a),y=rank(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]>y[i]?a:b;return a;
}
export function dashaSignLord(model,sign,coLords=true){
  const c=model.vargas[1].signs,first=LORDS[sign],other=sign===7?'Ketu':sign===10?'Rahu':null;if(!coLords||!other)return first;
  if(c[first]===sign&&c[other]!==sign)return other;if(c[other]===sign&&c[first]!==sign)return first;
  return strongerPlanet(model,first,other);
}
export function signYears(model,sign,coLords=true){
  const lord=dashaSignLord(model,sign,coLords),position=model.vargas[1].signs[lord];let years=norm((position-sign)*(ODD_FOOT.includes(sign)?1:-1),12)||12;
  // The installed JHora recipe has NodalExaltationParasara enabled. This
  // rasi-dasha adjustment does not assign a universal node dignity to charts.
  const nodeExalt={Rahu:1,Ketu:7},nodeDebil={Rahu:7,Ketu:1};
  if(dignity(lord,position)==='Exalted'||nodeExalt[lord]===position)years++;else if(dignity(lord,position)==='Debilitated'||nodeDebil[lord]===position)years--;
  return Math.max(1,years);
}
export function narayanaOrder(model,seed){
  const c=model.vargas[1].signs;if(c.Saturn===seed)return Array.from({length:12},(_,i)=>norm(seed+i,12));
  const direction=ODD_FOOT.includes(seed)?1:-1,reverse=c.Ketu===seed?-1:1;
  const offsets=seed%3===0?Array.from({length:12},(_,i)=>i):seed%3===1?Array.from({length:12},(_,i)=>i*7):[0,8,4,3,11,7,6,2,10,9,5,1];
  return offsets.map(n=>norm(seed+n*direction*reverse,12));
}
function rasiPeriods(model,id,order,years,{fraction=0,cycles=2,chara=false}={}){
  const names=order.map(s=>SIGNS[s]),weights=weightsObject(names,order.map(s=>typeof years==='function'?years(s):years)),out=makePeriods(model,id,names,weights,0,fraction,cycles);
  for(const period of out){const sign=SIGNS.indexOf(period.lord);let subs;
    if(chara)subs=rotate(order,order.indexOf(sign)+1).map(s=>SIGNS[s]);
    else {const c=model.vargas[1].signs,a=c[dashaSignLord(model,sign)],b=c[dashaSignLord(model,norm(sign+6,12))],seed=strongerSign(model,a,b),direction=(seed%2===0||c.Saturn===seed?1:-1)*(c.Ketu===seed?-1:1);subs=Array.from({length:12},(_,i)=>SIGNS[norm(seed+i*direction,12)]);}
    period.subOrder=subs;period.subWeights=Object.fromEntries(subs.map(s=>[s,1]));period.subdivision='equal signs';
  }return out;
}
function kendraOrder(seed,direction=1){return [0,3,6,9,1,4,7,10,2,5,8,11].map(n=>norm(seed+n*direction,12));}
function mandookaOrder(seed,direction){const type=seed%3,groups=[type,norm(type+2,3),norm(type+1,3)];return groups.flatMap((g,i)=>Array.from({length:4},(_,j)=>norm((i===0?seed:g)+j*3*direction,12)));}
function kalachakra(model){
  const nk=nakshatra(model.planets.Moon.longitude);let group=KC_STARS.findIndex(xs=>xs.includes(nk.index)),pada=nk.pada-1;
  const first=KC_TABLES[group][pada],total=first.reduce((s,r)=>s+KC_YEARS[r],0),elapsed=norm(nk.fraction*4,1)*total;let before=0,index=0;
  while(index<8&&before+KC_YEARS[first[index]]<=elapsed){before+=KC_YEARS[first[index]];index++;}
  let start=Math.round(+new Date(model.birth)-(elapsed-before)*YEAR);const out=[];
  for(let block=0;block<6;block++){
    const sequence=KC_TABLES[group][pada];for(let i=block===0?index:0;i<sequence.length;i++){
      const sign=sequence[i],years=KC_YEARS[sign],end=Math.round(start+years*YEAR),order=sequence.map(s=>SIGNS[s]);out.push({lord:SIGNS[sign],start,end,years,system:'kalachakra',source:'Calculated · Kalachakra pada tables',order,weights:Object.fromEntries(sequence.map(s=>[SIGNS[s],KC_YEARS[s]])),subOrder:rotate(order,i),subWeights:Object.fromEntries(sequence.map(s=>[SIGNS[s],KC_YEARS[s]])),pada:pada+1,group:['Savya I','Savya II','Apasavya I','Apasavya II'][group]});start=end;}
    pada++;if(pada===4){pada=0;group=group===0?1:group===1?0:group===2?3:2;}
  }return out;
}
export function calculateDashas(model){
  const out={},p=model.planets,c=model.vargas[1].signs,moon=nakshatra(p.Moon.longitude),birth=+new Date(model.birth);
  out.vimshottari=makePeriods(model,'vimshottari',DASHA_ORDER,DASHA_YEARS,moon.index%9,moon.fraction);
  out.ashtottari=groupedStars(model,'ashtottari',['Sun','Moon','Mars','Mercury','Saturn','Jupiter','Rahu','Venus'],[6,15,8,17,10,19,12,21],[4,3,4,3,4,3,4,3],5);
  out.yogini=makePeriods(model,'yogini',YOGINI_ORDER,weightsObject(YOGINI_ORDER,[1,2,3,4,5,6,7,8]),norm(moon.index+3,8),moon.fraction,4);out.yogini.forEach(r=>r.yogini=YOGINI_NAMES[r.lord]);
  out.shodashottari=starCycle(model,'shodashottari',['Sun','Mars','Jupiter','Saturn','Ketu','Moon','Mercury','Venus'],[11,12,13,14,15,16,17,18],7);
  out.dwadashottari=starCycle(model,'dwadashottari',['Sun','Jupiter','Ketu','Mercury','Rahu','Mars','Saturn','Moon'],[7,9,11,13,15,17,19,21],26,-1);
  out.panchottari=starCycle(model,'panchottari',['Sun','Mercury','Saturn','Mars','Venus','Moon','Jupiter'],[12,13,14,15,16,17,18],16);
  out.shatabdika=starCycle(model,'shatabdika',['Sun','Moon','Venus','Mercury','Jupiter','Mars','Saturn'],[5,5,10,10,20,20,30],26);
  out.chaturashiti=starCycle(model,'chaturashiti',['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'],Array(7).fill(12),14);
  out.dwisaptati=starCycle(model,'dwisaptati',['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu'],Array(8).fill(9),18);
  out.shashtihayani=groupedStars(model,'shashtihayani',['Jupiter','Sun','Mars','Moon','Mercury','Venus','Saturn','Rahu'],[10,10,10,6,6,6,6,6],[3,4,3,4,3,4,3,4],0);
  out.shattrimsat=starCycle(model,'shattrimsat',YOGINI_ORDER,[1,2,3,4,5,6,7,8],21);
  out.yoga_vimshottari=starCycle(model,'yoga_vimshottari',['Saturn','Mercury','Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter'],[19,17,7,20,6,10,7,18,16],0,1,norm(p.Sun.longitude+p.Moon.longitude));
  out.lagna_vimshottari=starCycle(model,'lagna_vimshottari',DASHA_ORDER,DASHA_ORDER.map(n=>DASHA_YEARS[n]),0,1,p.Ascendant.longitude);
  out.tithi_ashtottari=phaseCycle(model,'tithi_ashtottari',['Sun','Moon','Mars','Mercury','Saturn','Jupiter','Rahu','Venus'],[6,15,8,17,10,19,12,21]);
  out.tithi_yogini=phaseCycle(model,'tithi_yogini',YOGINI_ORDER,[1,2,3,4,5,6,7,8]);
  const angular=PLANETS.filter(n=>[1,4,7,10].includes(houseFrom(c[n],c.Ascendant))),taraSeed=angular.length?angular.reduce((a,b)=>strongerPlanet(model,a,b)):null,taraOrder=['Venus','Moon','Ketu','Saturn','Jupiter','Mercury','Rahu','Mars','Sun'];
  out.tara=taraSeed?makePeriods(model,'tara',taraOrder,DASHA_YEARS,taraOrder.indexOf(taraSeed),moon.fraction):[];
  const lagna=c.Ascendant,strong=strongerSign(model,lagna,norm(lagna+6,12)),natural=(seed,dir=1)=>Array.from({length:12},(_,i)=>norm(seed+i*dir,12));
  const narayanaSequence=narayanaOrder(model,strong);out.narayana=rasiPeriods(model,'narayana',narayanaSequence,s=>signYears(model,s),{cycles:1});
  const secondModel={...model,birth:new Date(out.narayana.at(-1).end).toISOString()};out.narayana.push(...rasiPeriods(secondModel,'narayana',narayanaSequence,s=>Math.max(0,12-signYears(model,s)),{cycles:1}).map(p=>({...p,cycle:2})));
  const charaOrder=natural(lagna,ODD_FOOT.includes(norm(lagna+8,12))?1:-1);out.chara=rasiPeriods(model,'chara',charaOrder,s=>signYears(model,s,false),{chara:true,cycles:2});
  out.kalachakra=kalachakra(model);
  const bh=[5,7,11].map(offset=>LORDS[norm(strong+offset,12)]).filter(n=>n!=='Saturn'),brahma=(bh.length?bh:['Jupiter']).reduce((a,b)=>strongerPlanet(model,a,b));
  model.dashaIndicators={brahma,brahmaSign:c[brahma],selection:'Strongest eligible sixth/eighth/twelfth lord from the stronger Lagna/seventh; Saturn excluded; occupancy/dignity/degree ties.'};
  out.sthira=rasiPeriods(model,'sthira',natural(c[brahma]),s=>[7,8,9][s%3]);
  out.shoola=rasiPeriods(model,'shoola',natural(strong),9);
  const trine=[lagna,norm(lagna+4,12),norm(lagna+8,12)].reduce((a,b)=>strongerSign(model,a,b));out.trikona=rasiPeriods(model,'trikona',natural(trine,trine%2===0?1:-1),s=>signYears(model,s));
  const mandookaSeed=lagna%2===1?[8,6,7][lagna%3]:strong;out.mandooka=rasiPeriods(model,'mandooka',mandookaOrder(mandookaSeed,mandookaSeed%2===0?1:-1),s=>[7,8,9][s%3]);
  out.sandhya=rasiPeriods(model,'sandhya',natural(lagna),10);
  const navSeed=[0,4,6,10][model.vargas[9].signs.Ascendant%4];out.navamsa=rasiPeriods(model,'navamsa',natural(navSeed),9);
  const sree=model.specials.Sree;if(sree!=null){const seed=signOf(sree);out.sudasa=rasiPeriods(model,'sudasa',kendraOrder(seed,seed%2===0?1:-1),s=>signYears(model,s),{fraction:norm(sree,30)/30});}else out.sudasa=[];
  out.kendradi=rasiPeriods(model,'kendradi',kendraOrder(strong,strong%2===0?1:-1),s=>signYears(model,s));
  out.yogardha=rasiPeriods(model,'yogardha',natural(strong,strong%2===0?1:-1),s=>(signYears(model,s,false)+[7,8,9][s%3])/2);
  const drig=[];for(const seed of [8,9,10].map(n=>norm(lagna+n,12)))for(const s of [seed,...rasiAspects(seed)])if(!drig.includes(s))drig.push(s);for(const s of natural(norm(lagna+8,12)))if(!drig.includes(s))drig.push(s);out.drig=rasiPeriods(model,'drig',drig,s=>[7,8,9][s%3]);
  const naturalOrder=['Moon','Mars','Mercury','Venus','Jupiter','Sun','Saturn'];out.naisargika=makePeriods(model,'naisargika',naturalOrder,weightsObject(naturalOrder,[1,2,9,20,18,20,50]),0,0,2);
  const karakaOrder=model.karakas8.map(k=>k.name),kw=Object.fromEntries(karakaOrder.map(n=>[n,norm(c[n]-lagna,12)]));out.karaka=makePeriods(model,'karaka',karakaOrder,kw,0,0,3);
  out.sudarshana=rasiPeriods(model,'sudarshana',natural(lagna),1,{cycles:12});
  if(model.calculation.dashaYear==='true-tropical'){const clock=solarClock(model);for(const id of Object.keys(out))out[id]=clockPeriods(out[id],clock);}
  for(const [id,list]of Object.entries(model.overrides.dashas||{}))if(list.length)out[id]=list.map(row=>({...row,clock:null,system:id,source:'JHora / practitioner',order:DASHA_CATALOG.find(s=>s.id===id)?.category==='rasi'?SIGNS:out[id]?.[0]?.order||DASHA_ORDER,weights:out[id]?.[0]?.weights||DASHA_YEARS}));
  return out;
}
export function systemEligibility(model,id){const aliases={shodashottari:'Shodashottari',dwadashottari:'Dwadashottari',panchottari:'Panchottari',shatabdika:'Shatabdika',chaturashiti:'Chaturashiti',dwisaptati:'Dwisaptati',shashtihayani:'Shashtihayani',shattrimsat:'Shat-trimsat',ashtottari:'Ashtottari'},rule=model.conditionals.find(c=>c.name===aliases[id]);return rule?{conditional:true,applicable:rule.applicable,reason:rule.test}:{conditional:false,applicable:true,reason:'General-purpose / explicitly selected comparison system.'};}
export function annualDashas(natal,annual,start,end,year){
  const span=end-start,age=year-Number(natal.profile.date.slice(0,4)),progressed=annual.calculation.annualDashaSeed==='progressed-natal',nak=nakshatra((progressed?natal:annual).planets.Moon.longitude),out={};
  // Preserve complete parent periods on both sides of the return interval.
  // Truncating the first parent would restart its AD/PD proportions at the return.
  const scale=(id,order,weights,index=0,fraction=0,denominator=Object.values(weights).reduce((a,b)=>a+b,0),complement=false)=>{
    const ordered=rotate(order,norm(index,order.length)).filter(p=>weights[p]>0);let elapsed=-fraction*weights[ordered[0]]/denominator;const rows=[];
    for(let i=0;i<ordered.length*3&&elapsed<1-1e-12;i++){
      const lord=ordered[i%ordered.length],cycle=Math.floor(i/ordered.length),periodWeights=complement&&cycle%2?Object.fromEntries(Object.entries(weights).map(([p,w])=>[p,Math.max(0,12-w)])):weights,duration=periodWeights[lord]/denominator,finish=elapsed+duration;
      if(duration>0)rows.push({lord,start:Math.round(start+span*elapsed),end:Math.round(start+span*finish),system:id,order,weights:periodWeights,source:'Calculated · annual '+id,years:duration,cycle:cycle+1,annualBasis:progressed&&id!=='patyayini'?'Progressed natal':'Annual chart'});elapsed=finish;
    }return rows;
  };
  out.mudda=scale('mudda',DASHA_ORDER,DASHA_YEARS,norm(nak.index+(progressed?age:0),9),nak.fraction,120);
  const names=[...PLANETS.slice(0,7),'Ascendant'].sort((a,b)=>annual.planets[a].degree-annual.planets[b].degree),weights={};let previous=0;for(const n of names){weights[n]=Math.max(0,annual.planets[n].degree-previous);previous=annual.planets[n].degree;}if(Object.values(weights).reduce((a,b)=>a+b,0)===0)names.forEach(n=>weights[n]=1);
  out.patyayini=scale('patyayini',names,weights);
  const muntha=norm(natal.vargas[1].signs.Ascendant+age,12),lagna=progressed?muntha:annual.vargas[1].signs.Ascendant,seed=strongerSign(annual,lagna,norm(lagna+6,12)),nrOrder=narayanaOrder(annual,seed).map(s=>SIGNS[s]),nw=Object.fromEntries(nrOrder.map(n=>[n,signYears(annual,SIGNS.indexOf(n))]));out.varsha_narayana=scale('varsha_narayana',nrOrder,nw,0,0,120,true);
  for(const period of out.varsha_narayana){const sign=SIGNS.indexOf(period.lord),c=annual.vargas[1].signs,a=c[dashaSignLord(annual,sign)],b=c[dashaSignLord(annual,norm(sign+6,12))],subSeed=strongerSign(annual,a,b),direction=(subSeed%2===0||c.Saturn===subSeed?1:-1)*(c.Ketu===subSeed?-1:1);period.subOrder=Array.from({length:12},(_,i)=>SIGNS[norm(subSeed+i*direction,12)]);period.subWeights=Object.fromEntries(nrOrder.map(n=>[n,1]));}
  out.varsha_yogini=scale('varsha_yogini',YOGINI_ORDER,weightsObject(YOGINI_ORDER,[1,2,3,4,5,6,7,8]),norm(nak.index+(progressed?age:0)+3,8),nak.fraction,36);
  if(annual.calculation.dashaYear==='true-tropical'){
    const clock=solarClock(annual),years=1+angleDiff(tropicalLongitude('Sun',end,clock.nodes,clock.positionMode),clock.sun)/360;
    for(const id of Object.keys(out)){
      const nominal=out[id].map(p=>({...p,start:clock.anchor+(p.start-start)/span*years*YEAR,end:clock.anchor+(p.end-start)/span*years*YEAR}));
      out[id]=clockPeriods(nominal,clock);
    }
  }
  return out;
}
