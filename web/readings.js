import {calculationLabel,calculationRows,CALCULATION_PRECISION} from './calculations.js';
import {verificationSection} from './verification.js';
import {calculatedReportSections} from './calculated-report.js';
import {dataReportConfig} from './report-options.js';
import {kpOccupation,kpReportSections,reportChartConfig,reportChartModel} from './report-zodiacs.js';
import {findGocharIngresses} from './gochar.js';
import {natalYogaSections} from './natal-yogas.js';
import {chartPlanetStatus,chartPlacementText,PLANET_STATUS_LEGEND,SIGNS,SIGN_SHORT,LORDS,PLANETS,POINTS,VARGAS,DAY,YEAR,norm,houseFrom,signOf,dignity,grahaTargets,rasiAspects,argala,coverage,runningDasha,transitSnapshot,monthlyTransits,formatDate,longitudeText,kpChain,positions} from './engine.js';
export const SYSTEMS = [
  {id:'raman',name:'B.V. Raman',short:'Raman',tag:'Parashari',color:'#6457a1'},
  {id:'rath',name:'Sanjay Rath',short:'Rath',tag:'Jaimini',color:'#658c7e'},
  {id:'rgrao',name:'R.G. Rao',short:'R.G. Rao',tag:'Nadi',color:'#bf9450'},
  {id:'kp',name:'Krishnamurti',short:'KP',tag:'Cusp sub-lords',color:'#b2768e'},
  {id:'knrao',name:'K.N. Rao',short:'K.N. Rao',tag:'Composite',color:'#6187a2'},
  {id:'lalkitab',name:'Lal Kitab',short:'Lal Kitab',tag:'House-based',color:'#b87964'},
  {id:'ukjha',name:'U.K. Jha',short:'U.K. Jha',tag:'Applicable methods',color:'#858693'}
];
export const TOPICS = [
  {id:'career',name:'Career',house:10,varga:10,karaka:'Saturn',plain:'work, responsibility and professional choices'},
  {id:'wealth',name:'Wealth',house:2,varga:2,karaka:'Jupiter',plain:'resources, savings and financial habits'},
  {id:'marriage',name:'Relationships',house:7,varga:9,karaka:'Venus',plain:'partnership and communication'},
  {id:'children',name:'Children',house:5,varga:7,karaka:'Jupiter',plain:'children, care and family plans'},
  {id:'home',name:'Home & property',house:4,varga:4,karaka:'Moon',plain:'home, property and family comfort'},
  {id:'parents',name:'Parents',house:9,varga:12,karaka:'Sun',plain:'parents and family responsibilities'},
  {id:'siblings',name:'Siblings',house:3,varga:3,karaka:'Mars',plain:'siblings, juniors and neighbours'},
  {id:'education',name:'Education',house:5,varga:24,karaka:'Jupiter',plain:'learning and teachers'},
  {id:'health',name:'Health & resilience',house:6,varga:6,karaka:'Sun',plain:'daily routines and wellbeing'},
  {id:'gains',name:'Gains & networks',house:11,varga:11,karaka:'Jupiter',plain:'networks, gains and fulfilment'},
  {id:'vehicles',name:'Vehicles & comfort',house:4,varga:16,karaka:'Venus',plain:'vehicles and comforts'},
  {id:'spiritual',name:'Spiritual practice',house:9,varga:20,karaka:'Jupiter',plain:'reflection and spiritual practice'},
  {id:'strength',name:'Personal strengths',house:1,varga:27,karaka:'Mars',plain:'effort and resilience'},
  {id:'misfortunes',name:'Obstacles',house:8,varga:30,karaka:'Saturn',plain:'obstacles and preparation'},
  {id:'karma',name:'Karmic patterns',house:9,varga:60,karaka:'Saturn',plain:'recurring patterns and reflection'}
];
export const HOUSE_TOPICS=['identity and vitality','resources and family','siblings and effort','home and property','children and learning','routines, service and disputes','partnerships','shared resources and obstacles','parents, mentors and belief','career and responsibility','gains and networks','rest, distance and expenses'];
export function topicKaraka(topic,profile) {return topic.id==='marriage'&&profile.gender==='female'?'Mars':topic.karaka;}
export function referenceReading(chart,base,house,karaka) {
  const target=norm(base+house-1,12), lord=LORDS[target], placement=houseFrom(chart[lord],base), occupants=PLANETS.filter(p=>chart[p]===target);
  const support=['Jupiter','Venus','Mercury'].filter(p=>chart[p]===target||grahaTargets(p,chart[p]).includes(target));
  const pressure=['Sun','Mars','Saturn','Rahu','Ketu'].filter(p=>chart[p]===target||grahaTargets(p,chart[p]).includes(target));
  return {base,target,lord,placement,occupants,support,pressure,karakaHouse:houseFrom(chart[karaka],base),dignity:dignity(lord,chart[lord]),tone:support.length>pressure.length?'Supportive emphasis':pressure.length>support.length?'Requires attention':'Mixed indications'};
}
export function topicReading(model,topic) {
  const c=model.vargas[1].signs,k=topicKaraka(topic,model.profile);
  const refs=[['Lagna',c.Ascendant],['Moon',c.Moon],['Sun',c.Sun],[k+' · natural karaka',c[k]]].map(([name,base])=>({name,...referenceReading(c,base,topic.house,k)}));
  const v=model.vargas[topic.varga],meta=VARGAS.find(x=>x.id===topic.varga);
  const vargaRefs=[['Lagna',v.signs.Ascendant],['Moon',v.signs.Moon]].map(([name,base])=>({name,...referenceReading(v.signs,base,topic.house,k)}));
  return {topic,karaka:k,refs,vargaRefs,varga:meta,tone:refs[0].tone,summary:`${topic.name}: ${refs[0].lord}, lord of the ${topic.house}th from Lagna, is in house ${refs[0].placement}${refs[0].dignity!=='—'?' ('+refs[0].dignity.toLowerCase()+')':''}. ${refs[0].support.length?refs[0].support.join(', ')+' supply conjunction / aspect support.':'No Jupiter, Venus or Mercury conjunction / aspect to this house.'} ${refs[0].pressure.length?refs[0].pressure.join(', ')+' add pressure to the same house.':'No counted classical malefic conjunction / aspect to this house.'}`};
}
export function statusFromAL(model) {
  const c=model.vargas[1].signs,ak=model.karakas8[0].name,al=model.arudhas.AL;
  return {al,sun:houseFrom(c.Sun,al),ak,akHouse:houseFrom(c[ak],al),amk:model.karakas8[1].name,varnada:model.specials.Varnada!=null?signOf(model.specials.Varnada):null};
}
export function jaiminiDetails(model,id=1) {
  const c=model.vargas[id].signs,ak=model.karakas8[0],a=argala(c,c.Ascendant),status=statusFromAL(model),lagna=c.Ascendant;
  return {argala:a,status,akArgala:a.filter(x=>x.planets.includes(ak.name)&&x.status==='Unobstructed'),karakamsa:model.vargas[9].signs[ak.name],badhaka:norm(lagna+([10,8,6][lagna%3]),12),aspects:POINTS.map(p=>({name:p,sign:c[p],targets:rasiAspects(c[p])})),order:[1,id,9,12,7,30].filter((n,i,list)=>list.indexOf(n)===i)};
}
export function nadiCombinations(model) {
  const c=model.vargas[1].signs,relations={Sun:'father and authority',Moon:'mother and mind',Mars:'siblings and initiative',Mercury:'learning and communication',Jupiter:'children, guidance and wealth',Venus:'partnership and comforts',Saturn:'work, service and endurance',Rahu:'unconventional settings',Ketu:'separation and reflection'};
  const rows=[];
  for(const name of PLANETS){const same=PLANETS.filter(p=>p!==name&&c[p]===c[name]),trinal=PLANETS.filter(p=>p!==name&&[5,9].includes(houseFrom(c[p],c[name]))),opposed=PLANETS.filter(p=>p!==name&&houseFrom(c[p],c[name])===7); rows.push({name,sign:SIGNS[c[name]],relative:relations[name],same,trinal,opposed,direction:['East','South','West','North'][c[name]%4]});}
  return rows;
}
function activeSignDasha(periods,date) {const ms=+new Date(date);return periods.find(p=>p.start<=ms&&p.end>ms);}
export function systemReading(model,id,topic,anchor) {
  const r=topicReading(model,topic),c=model.vargas[1].signs,run=runningDasha(model.dashas.vimshottari,anchor),t=transitSnapshot(model,anchor),active=run?[run.md.lord,run.ad?.lord,run.pd?.lord].filter(Boolean):[],status=statusFromAL(model);
  const connected=active.filter(p=>[topic.house,2,11].includes(houseFrom(c[p],c.Ascendant))||LORDS[norm(c.Ascendant+topic.house-1,12)]===p);
  if(id==='raman')return `${r.summary} Vimshottari ${active.join(' / ')||'unavailable'}${connected.length?'; '+connected.join(', ')+' connects to the topic or resource/gain houses':''}. Jupiter is ${SIGNS[t.planets.Jupiter.sign]}, Saturn ${SIGNS[t.planets.Saturn.sign]}; read both from the natal 10th and Moon. ${r.varga.name} confirms the attributed ${r.varga.person.toLowerCase()} topic.`;
  if(id==='rath'){
    const j=jaiminiDetails(model),p=activeSignDasha(model.dashas.narayana,anchor),a=j.akArgala.length?'AK has unobstructed argala via '+j.akArgala.map(x=>'house '+x.support).join(', '):'AK has no unobstructed counted argala on Lagna';
    return `8-karaka AK ${status.ak}; AmK ${status.amk}. AL ${SIGNS[status.al]}: Sun in ${status.sun}, AK in ${status.akHouse}. Karakamsa ${SIGNS[j.karakamsa]}; badhaka ${SIGNS[j.badhaka]}. ${a}. ${p?'Narayana period '+p.lord+'.':'Narayana periods missing: timing withheld.'} D-${topic.varga} concerns ${r.varga.person.toLowerCase()}; read its Lagna and Moon separately. ${status.varnada==null?'Varnada community-status reading needs imported Varnada.':'Varnada '+SIGNS[status.varnada]+'.'}`;
  }
  if(id==='rgrao'){
    const k=r.karaka,row=nadiCombinations(model).find(x=>x.name===k);
    return `${k} signifies ${row.relative}; natal ${row.sign}, ${row.direction} direction. ${row.same.length?'Conjunction: '+row.same.join(' + ')+'.':'No same-sign planet pair with this karaka.'} ${row.trinal.length?'Trinal links: '+row.trinal.join(', ')+'.':''} ${row.opposed.length?'Opposite-sign links: '+row.opposed.join(', ')+'.':''} Jupiter / Saturn / Rahu transit signs: ${['Jupiter','Saturn','Rahu'].map(p=>SIGNS[t.planets[p].sign]).join(' / ')}. Natal combination inventory is provided for whole-life review. Book-specific event assertions require practitioner annotation. No Vimshottari used.`;
  }
  if(id==='kp') {
    const houses=topic.id==='career'?[2,6,10,11]:topic.id==='marriage'?[2,7,11]:topic.id==='children'?[2,5,11]:[topic.house];
    if(model.kpCusps?.length!==12)return `Cusp sub-lords missing. ${topic.name} requires ${houses.join('/')} linkage. Conjoined period ${active.join(' / ')||'missing'} is displayed for review; a KP event promise is withheld until KP cusps, occupation and ownership are supplied.`;
    const cusp=model.kpCusps.find(x=>x.house===topic.house),sub=cusp.subLord,kpp=Object.keys(model.overrides.longitudes||{}).length?model.planets:positions(model.birth,'KP',false,model.calculation.nodes),star=kpChain(kpp[sub].longitude).starLord;
    const ordered=[star,sub],evidence=ordered.map(p=>{const occupation=kpOccupation(kpp[p].longitude,model.kpCusps),owns=model.kpCusps.filter(x=>LORDS[signOf(x.longitude)]===p).map(x=>x.house);return `${p}: occupies ${occupation}; owns ${owns.join(', ')||'none'}`;});
    return `Cusp ${topic.house} sub-lord ${sub}; star-lord-first chain ${star} → ${sub}. ${evidence.join('. ')}. Required houses ${houses.join('/')}. Judge all three period lords together: ${active.join(' / ')||'missing'}. Cusp ayanamsa: ${model.overrides.kpAyanamsa||'KP assumed — verify source setting'}.`;
  }
  if(id==='knrao')return `7-karaka AK ${model.karakas7[0].name}, AmK ${model.karakas7[1].name}. Parashari: ${r.summary} Confirm with Vimshottari ${active.join(' / ')||'missing'}, ${model.dashas.yogini.length?'calculated / supplied Yogini':'Yogini missing'} and ${activeSignDasha(model.dashas.chara,anchor)?'Chara '+activeSignDasha(model.dashas.chara,anchor).lord:'Rao-method Chara missing'}. D-${topic.varga} is confirmation only.`;
  if(id==='lalkitab')return `House inventory for practitioner review: ${PLANETS.filter(p=>houseFrom(c[p],c.Ascendant)===topic.house).join(', ')||'No planet'} in house ${topic.house}. House-based Lal Kitab conclusions and remedies require a supplied, reviewed Lal Kitab method. No automatic remedy is asserted.`;
  return `No applicable U.K. Jha rule or source passage supplied for ${topic.name.toLowerCase()}. Keep this section separate; add a practitioner note when a specific method applies.`;
}
export {kpOccupation};
export function transitNarrative(model,snapshot) {
  const c=model.vargas[1].signs,pl=snapshot.planets,run=runningDasha(model.dashas.vimshottari,snapshot.date),points=[['Moon',c.Moon],['Lagna',c.Ascendant],...(run?[['running MD '+run.md.lord,c[run.md.lord]]]:[])];
  return points.map(([name,sign])=>{const hits=['Jupiter','Saturn','Rahu','Mars'].filter(p=>pl[p].sign===sign||grahaTargets(p,pl[p].sign).includes(sign));return `${name} (${SIGNS[sign]}): Saturn H${houseFrom(pl.Saturn.sign,sign)}, Rahu H${houseFrom(pl.Rahu.sign,sign)}, Mars H${houseFrom(pl.Mars.sign,sign)}; ${hits.length>=3?'triple-or-greater':hits.length===2?'double':hits.length===1?'single':'no counted'} conjunction/aspect impact${hits.length?' from '+hits.join(', '):''}.`;}).join(' ');
}
export function yearRows(model,anchor,years=5) {
  const current=new Date(anchor).getUTCFullYear(),result=[];
  for(let year=current-1;year<current-1+years;year++){
    const d=new Date(Date.UTC(year,6,1,12)),t=transitSnapshot(model,d),run=runningDasha(model.dashas.vimshottari,d),nar=activeSignDasha(model.dashas.narayana,d),ch=activeSignDasha(model.dashas.chara,d),peak=t.pressure[0],jHouse=houseFrom(t.planets.Jupiter.sign,model.vargas[1].signs.Ascendant),career=TOPICS[0],c=model.vargas[1].signs;
    const row={year,raman:`${run?run.md.lord+' / '+run.ad?.lord:'No period'}. Jupiter H${jHouse}; Saturn H${houseFrom(t.planets.Saturn.sign,c.Ascendant)}. ${HOUSE_TOPICS[jHouse-1]} foregrounded.`,rath:nar?`Narayana ${nar.lord}; AL ${SIGNS[model.arudhas.AL]}. Confirm topic through rasi drishti and attributed vargas.`:'Narayana missing; natal Jaimini available, annual timing withheld.',rgrao:`Jupiter ${SIGNS[t.planets.Jupiter.sign]}, Saturn ${SIGNS[t.planets.Saturn.sign]}, Rahu ${SIGNS[t.planets.Rahu.sign]}. Review natal karaka contacts; no Vimshottari.`,kp:model.kpCusps?.length===12?`Conjoined ${run?[run.md.lord,run.ad?.lord,run.pd?.lord].join(' / '):'unavailable'}; verify cusp promise.`:'KP cusps missing; event timing withheld.',knrao:ch?`Chara ${ch.lord}; cross-check with Vimshottari${model.dashas.yogini.length?' and Yogini':'; Yogini missing'}.`:'Rao Chara / Yogini confirmation incomplete.',lalkitab:'No reviewed annual Lal Kitab rule supplied.',ukjha:'No applicable sourced annual rule supplied.',combined:`Review ${HOUSE_TOPICS[peak.house-1]}: ${peak.planets.join(', ')} contact ${SIGNS[peak.sign]}. This is a ${formatDate(d)} snapshot, not a whole-year event date. Systems remain separate; no unsupported consensus.`};
    result.push(row);
  }return result;
}
export function findEdge(model) {
  const j=jaiminiDetails(model),c=model.vargas[1].signs,ak=model.karakas8[0].name;
  const details=[];
  if(j.akArgala.length)details.push({title:'Atmakaraka intervenes directly in the public story',text:`${ak} provides unobstructed counted argala to Lagna from ${j.akArgala.map(a=>'H'+a.support).join(', ')}. From AL it is H${j.status.akHouse}; Sun is H${j.status.sun}. This links the AK / Lagna relationship to the status axis and merits practitioner attention.`,reason:'AK argala, Lagna and Arudha were checked together.'});
  const vargottama=PLANETS.filter(n=>c[n]===model.vargas[9].signs[n]);
  if(vargottama.length)details.push({title:'The repeating signature across Rasi and Navamsa',text:`${vargottama.join(', ')} repeat their Rasi signs in D-9. ${vargottama.includes(ak)?'The Atmakaraka is included. ':''}Read the native’s Rasi topic and the spouse’s D-9 context separately before connecting them.`,reason:'Direct comparison of supplied or calculated D-1 and D-9 signs.'});
  if(!details.length)details.push({title:'Status and vocation tell different parts of the story',text:`AL is ${SIGNS[j.status.al]}; Sun is H${j.status.sun} and ${ak} (AK) H${j.status.akHouse} from AL. Karakamsa is ${SIGNS[j.karakamsa]}. Check this three-point contrast against the actual life history.`,reason:'AL, Sun, AK and Karakamsa were jointly inspected.'});
  return {...details[0],label:'Chart-specific candidate · practitioner review required'};
}
export function clientSummary(model,anchor,custom='') {
  if(custom.trim())return custom.trim();
  const t=transitSnapshot(model,anchor),p=t.pressure[0],j=houseFrom(t.planets.Jupiter.sign,model.vargas[1].signs.Ascendant);
  return `Prepared for ${model.profile.name}. This reading draws attention to ${HOUSE_TOPICS[p.house-1]}, alongside opportunities to reflect on ${HOUSE_TOPICS[j-1]}. Give these areas time, planning and clear conversations. Family themes are recorded against the relevant family member, so a partner’s or child’s experience is considered in their own context. Some specialist information remains to be reviewed; the practitioner should confirm the observations and timing before this summary is shared. These are interpretive themes, not guaranteed events.`;
}
function baseReportTables(model,config,anchor){
  const cap=coverage(model),c=model.vargas[1].signs,sections=[],has=id=>config.widgets.includes(id),add=(id,title,body)=>sections.push({id,title,...body});
  const zodiac=calculationLabel('ayanamsa',model.calculation.ayanamsa);
  add('coverage','Birth details & calculation sources',{paragraphs:[`Birth: ${model.profile.date} ${model.profile.time} · ${model.profile.place} · ${model.profile.tz}${model.profile.utcOffset!==''&&model.profile.utcOffset!=null?' · UTC override '+model.profile.utcOffset:''}. Coordinates ${model.profile.lat}, ${model.profile.lon}. UTC: ${model.birth}.`,`${model.ephemeris}; ${model.calculation.nodes} nodes; ${model.calculation.ayanamsa} ayanamsa ${model.ayanamsa.toFixed(6)}°, KP ${model.kpAyanamsa.toFixed(6)}°; whole-sign Parashari houses. Supplied values take priority. Missing: ${cap.missing.map(x=>x.name).join(', ')||'none'}.`],columns:['Data group','Status','Source / coverage'],rows:cap.checks.map(x=>[x.name,x.ready?'Available':'Missing',x.effect])});
  if(has('planets')){
    add('planets',zodiac+' · planetary positions & Panchang',{paragraphs:[`Tithi ${model.panchang.tithi} · ${model.panchang.paksha} paksha · ${model.panchang.weekday} · Panchang yoga index ${model.panchang.yoga}. ${PLANET_STATUS_LEGEND}`],columns:['Point','Sidereal longitude','D-1 sign','Nakshatra / pada','D-9','Motion / dignity','Source'],rows:POINTS.map(p=>{const pl=model.planets[p];return [p,longitudeText(pl.longitude),SIGNS[c[p]],`${pl.nakshatraName} · ${pl.pada}`,SIGNS[model.vargas[9].signs[p]],chartPlanetStatus(model.vargas[1],p).text,pl.source];})});
    add('houses','D-1 · house and lord inventory',{columns:['House','Sign','Lord','Occupants'],rows:Array.from({length:12},(_,i)=>{const sign=norm(c.Ascendant+i,12);return [i+1,SIGNS[sign],LORDS[sign],PLANETS.filter(p=>c[p]===sign).join(', ')||'None'];})});
  }
  if(has('yogas'))sections.push(...natalYogaSections(model));
  if(has('charts'))for(const id of config.charts){const v=VARGAS.find(v=>v.id===id);add('chart-'+id,`${zodiac} · D-${id} ${v.name}`,{layout:'chart',chart:{...model.vargas[id],style:config.chartStyle||'north'},paragraphs:[`Source: ${model.vargas[id].source}. Attribution: ${v.person}.`],columns:['Point',...POINTS],rows:[['Sign',...POINTS.map(p=>chartPlacementText(model.vargas[id],p))]]});}
  if(has('references'))for(const t of TOPICS){const r=topicReading(model,t);add('reference-'+t.id,t.name+' · Rasi & varga references',{columns:['Chart / reference','Target sign','Lord','Lord house','Benefic contacts','Malefic contacts'],rows:[...r.refs.map(x=>['D-1 / '+x.name,SIGNS[x.target],x.lord,x.placement,x.support.join(', ')||'—',x.pressure.join(', ')||'—']),...r.vargaRefs.map(x=>['D-'+t.varga+' / '+x.name,SIGNS[x.target],x.lord,x.placement,x.support.join(', ')||'—',x.pressure.join(', ')||'—'])]});}
  if(has('jaimini')){
    const j=jaiminiDetails(model);
    add('jaimini','Jaimini · seven and eight karakas',{columns:['Karaka (8)','Planet','Adjusted degree','Karaka (7)'],rows:model.karakas8.map(k=>[k.karaka,k.name,k.degree.toFixed(5),model.karakas7.find(x=>x.name===k.name)?.karaka||'—'])});
    add('jaimini-points','Jaimini · reference points',{columns:['Point / reference','Value'],rows:[['Karakamsa',SIGNS[j.karakamsa]],['Badhaka',SIGNS[j.badhaka]],['Sun from AL','H'+j.status.sun],['AK from AL',j.status.ak+' · H'+j.status.akHouse],['AmK',j.status.amk],['Varnada',j.status.varnada==null?'Unavailable':SIGNS[j.status.varnada]],['AK unobstructed argala',j.akArgala.map(x=>'H'+x.support).join(', ')||'None']]});
    add('arudhas','Arudha padas',{
      compact:true, columns:['Pada','Sign','Name / cross-reference'],
      rows:[...Object.entries(model.arudhas).map(([k,v])=>[k,SIGNS[v],k==='UL'?'Upapada (A12)':k==='AL'?'Arudha Lagna (A1)':'']),['A12',SIGNS[model.arudhas.UL],'12th-house pada (UL)']]
    });
    const references=[
      ['Lagna',c.Ascendant],['Moon',c.Moon],['Karakamsa',j.karakamsa],
      ...Object.entries(model.arudhas),['A12',model.arudhas.UL],
      ...model.karakas8.map(k=>[`${k.karaka} (${k.name}, 8K)`,c[k.name]]),
      ...model.karakas7.map(k=>[`${k.karaka} (${k.name}, 7K)`,c[k.name]]),
      ...Object.entries(model.specials).map(([name,longitude])=>[name+' Lagna',signOf(longitude)])
    ];
    add('argala','Argala by Lagna, Moon, pada, karaka and special point',{
      compact:true,
      paragraphs:['References sharing a sign share its four Argala tests. Counts compare the planets in the supporting and blocking houses. Equal nonzero counts are balanced / obstructed.'],
      columns:['Reference sign','References','Argala house / planets','Blocking house / planets','Result'],
      rows:SIGNS.flatMap((sign,index)=>{
        const labels=references.filter(([,s])=>s===index).map(([name])=>name);
        return labels.length?argala(c,index).map((row,i)=>[
          sign,i===0?labels.join(', '):'',`H${row.support} / ${row.planets.join(', ')||'None'}`,
          `H${row.obstruction} / ${row.blockers.join(', ')||'None'}`,row.status
        ]):[];
      })
    });
    for(const id of [1,9,12,7,30]){const details=jaiminiDetails(model,id);add('drishti-'+id,'D-'+id+' · rasi drishti',{columns:['Point','Sign','Aspected signs'],rows:details.aspects.map(x=>[x.name,SIGNS[x.sign],x.targets.map(s=>SIGNS[s]).join(', ')])});}
  }
  if(has('transits')){
    const t=transitSnapshot(model,anchor);add('matrix','Natal varga matrix · one Rasi transit row',{paragraphs:[`Reference ${anchor}. Transit positions remain Rasi; divisional placements are natal.`],columns:['Chart',...POINTS],rows:[['TRANSIT · '+anchor,'—',...PLANETS.map(p=>SIGN_SHORT[t.planets[p].sign])],...VARGAS.map(v=>['D-'+v.id,...POINTS.map(p=>chartPlacementText(model.vargas[v.id],p))])]});
    add('transit-points','Rasi transits · Jaimini point contacts',{columns:['Point / house','Natal sign','Transit conjunctions / aspects'],rows:[...t.hits.map(h=>[h.name,SIGNS[h.sign],h.hits.join(', ')||'—']),...t.pressure.slice(0,4).map(p=>['H'+p.house,SIGNS[p.sign],p.planets.join(', ')])]});
  }
  if(has('systems')){
    const settings={raman:['Parashari','vimshottari','Lagna / Moon; selected vargas'],rath:['8 karakas','narayana','AL, UL, karakamsa, argala, rasi drishti'],rgrao:['Natural karakas',null,'Same-sign, trinal and opposite-sign combinations'],kp:['Krishnamurti / Placidus',null,'Star lord, occupation, ownership and cusp sub-lords'],knrao:['7 karakas','chara','Vimshottari, Yogini and Chara'],lalkitab:['House inventory',null,'D-1 house occupants']};
    const enabled=SYSTEMS.filter(s=>s.id in settings&&(!config.systems||config.systems.includes(s.id)));
    add('system-settings','System reference settings',{columns:['System','Convention','Period at reference date','Data register'],rows:enabled.map(s=>{const [scheme,id,register]=settings[s.id],r=id?runningDasha(model.dashas[id],anchor):null;return [s.name,scheme,r?[r.md.lord,r.ad?.lord,r.pd?.lord].filter(Boolean).join(' / '):s.id==='kp'&&has('kp')&&has('dashas')?'See KP Vimshottari calendar':'Not used / supplied',register];})});
    if(enabled.some(s=>s.id==='rgrao')){
      add('nadi-combinations','R.G. Rao · natal combination inventory',{columns:['Planet','Sign','Same sign','Trinal links','Opposite sign','Direction'],rows:nadiCombinations(model).map(r=>[r.name,r.sign,r.same.join(', ')||'None',r.trinal.join(', ')||'None',r.opposed.join(', ')||'None',r.direction])});
      if(has('transits')||has('events')) {
        const starts=new Date(anchor).toISOString();
        const rows=findGocharIngresses(model,{
          clock:'live',liveUTC:starts,wall:starts.slice(0,19),tz:'UTC',
          months:1,ayanamsa:model.calculation.ayanamsa,reference:'Ascendant',
          group:'custom',selected:['Sun','Moon','Mars','Mercury','Venus']
        });
        const planetsIn=(sign,houses)=>PLANETS.filter(p=>houses.includes(houseFrom(c[p],sign))).join(', ')||'None';
        add('nadi-short-transits','R.G. Rao · short-transit reference',{
          compact:true,
          paragraphs:[`One month from ${anchor} 00:00 UTC in ${zodiac}. Calculated sign entries and the same-sign, trinal and opposite-sign contacts used in the natal inventory. The book’s transit tables are unavailable as a verified source.`],
          columns:['UTC entry','Planet','Entered sign','Natal same sign','Natal trines','Natal opposite sign'],
          rows:rows.map(r=>[r.start,r.planet,SIGNS[r.sign],planetsIn(r.sign,[1]),planetsIn(r.sign,[5,9]),planetsIn(r.sign,[7])])
        });
      }
    }
  }
  if(has('events')){
    const months=monthlyTransits(model,anchor);
    for(const [id,title,subset]of [['past','Last 12 months',months.filter(m=>m.delta<0)],['future','Next 12 months',months.filter(m=>m.delta>0)]])add('events-'+id,title+' · transit & period register',{columns:['Date','Conjoined period','House / planet group','Jaimini point contacts'],rows:subset.map(m=>[formatDate(m.date),m.running?[m.running.md.lord,m.running.ad?.lord,m.running.pd?.lord].filter(Boolean).join(' / '):'Unavailable','H'+m.pressure[0].house+' · '+m.pressure[0].planets.join(', '),m.hits.filter(h=>h.hits.length>=2).map(h=>h.name+': '+h.hits.join('+')).join('; ')||'None'])});
    add('relatives','Varga attribution & reference houses',{columns:['Chart','Attribution','Lagna / Jupiter / Saturn','Moon / Jupiter / Saturn'],rows:VARGAS.map(v=>{const ch=model.vargas[v.id].signs;return ['D-'+v.id+' '+v.name,v.person,`${SIGNS[ch.Ascendant]} / H${houseFrom(ch.Jupiter,ch.Ascendant)} / H${houseFrom(ch.Saturn,ch.Ascendant)}`,`${SIGNS[ch.Moon]} / H${houseFrom(ch.Jupiter,ch.Moon)} / H${houseFrom(ch.Saturn,ch.Moon)}`];})});
  }
  return sections;
}

export function reportSections(model,config,anchor){
  config=dataReportConfig(config);
  const saved=model;
  model=reportChartModel(saved,config);
  config=reportChartConfig(saved,model,config);
  const base=baseReportTables(model,config,anchor),additions=calculatedReportSections(model,config,anchor);
  const kp=config.widgets.includes('kp')?kpReportSections(model,config,anchor):[];
  if(kp.length){
    const chartIndex=base.findIndex(section=>section.id==='chart-1');
    if(chartIndex>=0)base.splice(chartIndex+1,0,kp.shift());
  }
  const notes=(config.customWidgets||[]).filter(w=>w.text?.trim()).map(w=>({id:'custom-'+w.id,title:w.title,paragraphs:[w.text]}));
  const frame=calculationLabel('ayanamsa',model.calculation.ayanamsa);
  const recipe={id:'calculation-recipe',title:'Calculation inputs and conventions',
    paragraphs:[
      CALCULATION_PRECISION,PLANET_STATUS_LEGEND+' Rahu/Ketu dignity is unassigned; reference motions can be imported.',
      ...(config.widgets.includes('kp')?[`Main report: ${frame}. Separate KP set: Krishnamurti planets, Placidus cusps and its own Vimshottari and transits when those widgets are selected.`]:[]),
      ...(saved!==model?[`The main tables are recalculated from birth data in ${frame}. Saved ${calculationLabel('ayanamsa',saved.calculation.ayanamsa)} overrides and supplied return times are specific to the saved chart.`]:[])
    ],
    columns:['Input / setting','Value'],rows:[['Birth local',model.profile.date+' '+model.profile.time+' · '+model.profile.tz],['Birth UTC',model.birth],['Coordinates',model.profile.lat+', '+model.profile.lon],['Chart zodiac','Sidereal; whole-sign houses'],...calculationRows(model.calculation),['Ayanamsa degrees',model.ayanamsa.toFixed(8)]]
  };
  const annualIndex=additions.findIndex(section=>section.id.startsWith('annual-'));
  additions.splice(annualIndex<0?additions.length:annualIndex,0,...kp);
  return [base[0],verificationSection(model,config),recipe,...base.slice(1),...additions,...notes];
}
