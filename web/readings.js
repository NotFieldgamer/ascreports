import {calculatedReportSections} from './calculated-report.js';
import {SIGNS,SIGN_SHORT,LORDS,PLANETS,POINTS,VARGAS,DAY,YEAR,norm,houseFrom,signOf,dignity,grahaTargets,rasiAspects,argala,coverage,runningDasha,transitSnapshot,monthlyTransits,formatDate,longitudeText,kpChain,positions} from './engine.js';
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
    const cusp=model.kpCusps.find(x=>x.house===topic.house),sub=cusp.subLord,kpp=Object.keys(model.overrides.longitudes||{}).length?model.planets:positions(model.birth,'KP',false),star=kpChain(kpp[sub].longitude).starLord;
    const ordered=[star,sub],evidence=ordered.map(p=>{const occupation=kpOccupation(kpp[p].longitude,model.kpCusps),owns=model.kpCusps.filter(x=>LORDS[signOf(x.longitude)]===p).map(x=>x.house);return `${p}: occupies ${occupation}; owns ${owns.join(', ')||'none'}`;});
    return `Cusp ${topic.house} sub-lord ${sub}; star-lord-first chain ${star} → ${sub}. ${evidence.join('. ')}. Required houses ${houses.join('/')}. Judge all three period lords together: ${active.join(' / ')||'missing'}. Cusp ayanamsa: ${model.overrides.kpAyanamsa||'KP assumed — verify source setting'}.`;
  }
  if(id==='knrao')return `7-karaka AK ${model.karakas7[0].name}, AmK ${model.karakas7[1].name}. Parashari: ${r.summary} Confirm with Vimshottari ${active.join(' / ')||'missing'}, ${model.dashas.yogini.length?'calculated / supplied Yogini':'Yogini missing'} and ${activeSignDasha(model.dashas.chara,anchor)?'Chara '+activeSignDasha(model.dashas.chara,anchor).lord:'Rao-method Chara missing'}. D-${topic.varga} is confirmation only.`;
  if(id==='lalkitab')return `House inventory for practitioner review: ${PLANETS.filter(p=>houseFrom(c[p],c.Ascendant)===topic.house).join(', ')||'No planet'} in house ${topic.house}. House-based Lal Kitab conclusions and remedies require a supplied, reviewed Lal Kitab method. No automatic remedy is asserted.`;
  return `No applicable U.K. Jha rule or source passage supplied for ${topic.name.toLowerCase()}. Keep this section separate; add a practitioner note when a specific method applies.`;
}
export function kpOccupation(lon,cusps) {
  const sorted=[...cusps].sort((a,b)=>a.house-b.house);
  for(let i=0;i<sorted.length;i++){const start=sorted[i].longitude,end=sorted[(i+1)%sorted.length].longitude;if(norm(lon-start)<norm(end-start))return sorted[i].house;}
  return 'unresolved';
}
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
function legacyReportSections(model,config,anchor) {
  const cap=coverage(model),c=model.vargas[1].signs,all=Object.fromEntries(TOPICS.map(t=>[t.id,topicReading(model,t)]));
  const sections=[];const add=(id,title,body)=>sections.push({id,title,...body});
  add('coverage','Coverage & calculation provenance',{paragraphs:[`Birth: ${model.profile.date} ${model.profile.time} · ${model.profile.place} · ${model.profile.tz}${model.profile.utcOffset!==''&&model.profile.utcOffset!=null?' · UTC override '+model.profile.utcOffset:''}. Coordinates ${model.profile.lat}, ${model.profile.lon}. UTC instant ${model.birth}.`,`${cap.ready} of ${cap.total} data groups available. Astronomy Engine geocentric positions; mean lunar nodes; approximate Lahiri (${model.ayanamsa.toFixed(6)}°), KP (${model.kpAyanamsa.toFixed(6)}°). Whole-sign Parashari houses. No claim of JHora equivalence. Imported JHora placements are final and never recalculated for validation.`,`Missing: ${cap.missing.map(x=>x.name).join(', ')||'none'}. Continue with available evidence. Computed transit dates and positions are to be verified. Divisional transit positions are never calculated. Higher-varga Moon weighting applies only to D-40, D-45 and D-60 here.`],columns:['Data group','Status','Effect'],rows:cap.checks.map(x=>[x.name,x.ready?'Available':'Missing',x.effect])});
  if(config.widgets.includes('planets'))add('planets','Planetary positions & Panchang',{paragraphs:[`Tithi ${model.panchang.tithi} · ${model.panchang.paksha} paksha · ${model.panchang.weekday} · Yoga index ${model.panchang.yoga}. D-1 sign-only overrides do not change longitude-derived nakshatra / pada; each remains explicitly sourced.`],columns:['Point','Longitude (Lahiri)','D-1 sign','Nakshatra / pada','D-9','Dignity','Source'],rows:POINTS.map(p=>{const pl=model.planets[p];return [p,longitudeText(pl.longitude),SIGNS[c[p]],`${pl.nakshatraName} · ${pl.pada}`,SIGNS[model.vargas[9].signs[p]],dignity(p,c[p]),pl.source];})});
  if(config.widgets.includes('charts'))for(const id of config.charts){const v=VARGAS.find(v=>v.id===id);add('chart-'+id,`D-${id} · ${v.name}`,{chart:{...model.vargas[id],style:config.chartStyle||'north'},paragraphs:[`Attribution: ${v.person}. Source: ${model.vargas[id].source}. ${v.higher?'Moon reading receives higher weight; the ascendant is highly time-sensitive.':'Lagna-first reading; Moon reference also required.'}`],columns:['Point',...POINTS],rows:[['Sign',...POINTS.map(p=>SIGNS[model.vargas[id].signs[p]])]]});}
  if(config.widgets.includes('references'))for(const t of TOPICS){const r=all[t.id];add('reference-'+t.id,t.name+' · four Rasi references & two varga references',{paragraphs:[r.summary,`D-${t.varga} attribution: ${r.varga.person}. ${r.varga.higher?'Moon weighted higher.':'Lagna first.'}`],columns:['Chart / reference','Topic sign','Lord','Lord house','Support','Pressure'],rows:[...r.refs.map(x=>['D-1 / '+x.name,SIGNS[x.target],x.lord,''+x.placement,x.support.join(', ')||'—',x.pressure.join(', ')||'—']),...r.vargaRefs.map(x=>['D-'+t.varga+' / '+x.name,SIGNS[x.target],x.lord,''+x.placement,x.support.join(', ')||'—',x.pressure.join(', ')||'—'])]});}
  if(config.widgets.includes('dashas')){
    const run=runningDasha(model.dashas.vimshottari,anchor);add('dashas','Dashas · compulsory systems',{paragraphs:[`Running conjoined period: ${run?[run.md.lord,run.ad?.lord,run.pd?.lord].join(' / '):'unavailable'}. Calculated Vimshottari uses a 365.2425-day year. Imported period dates take precedence. Narayana and Chara are never reconstructed from screenshots.`],columns:['System','Period','Start (UTC)','End, exclusive (UTC)'],rows:Object.entries(model.dashas).flatMap(([key,arr])=>arr.length?arr.slice(0,27).map(p=>[key,p.lord,formatDate(p.start),formatDate(p.end)]):[[key,'Missing — import periods','—','—']])});
    add('conditionals','Conditional dasha eligibility',{columns:['Dasha','Test result','Condition / action'],rows:model.conditionals.map(x=>[x.name,x.applicable===null?'Unknown':x.applicable?'Applicable':'Not met',x.test+(x.applicable?' Request the JHora screen; no period dates reconstructed.':'')])});
  }
  if(config.widgets.includes('jaimini')){const j=jaiminiDetails(model);add('jaimini','Jaimini · karakas, arudhas, argala & rasi drishti',{paragraphs:[`8-karaka scheme includes Rahu at 30° minus longitude within sign. 7-karaka scheme excludes Rahu. Karakamsa ${SIGNS[j.karakamsa]}; badhaka ${SIGNS[j.badhaka]}. AK unobstructed argala: ${j.akArgala.length?j.akArgala.map(x=>'H'+x.support).join(', '):'none by counted rule'}.`, `Status from AL: Sun H${j.status.sun}, AK (${j.status.ak}) H${j.status.akHouse}. Varnada: ${j.status.varnada==null?'missing — community standing withheld':SIGNS[j.status.varnada]}. Rasi-aspect reading order: D-1 first, requested varga next, then D-9, D-12, D-7, D-30. Equal-count argala is marked obstructed; strength-based exceptions need practitioner review.`,model.overrides.jaiminiRelations?`Pachaka / Bodhaka / related methods: ${model.overrides.jaiminiRelations}`:'Pachaka / Bodhaka / Karaka / Vedhaka are calculated in the relationship table. Supplied method notes take priority.'],columns:['Karaka (8)','Planet','Adjusted degree','Karaka (7)'],rows:model.karakas8.map(k=>[k.karaka,k.name,k.degree.toFixed(5),model.karakas7.find(x=>x.name===k.name)?.karaka||'—'])});add('arudhas','Arudha padas & Lagna argala',{columns:['Pada','Sign','Argala house','Planets','Blocking house / planets','Result'],rows:[...Object.entries(model.arudhas).map(([k,v])=>[k,SIGNS[v],'','','','']),...j.argala.map(x=>['Lagna','',x.support,x.planets.join(', ')||'—',x.obstruction+' / '+(x.blockers.join(', ')||'—'),x.status])]});for(const id of [1,9,12,7,30]){const details=jaiminiDetails(model,id);add('drishti-'+id,'D-'+id+' · rasi drishti',{columns:['Point','Sign','Aspected signs'],rows:details.aspects.map(x=>[x.name,SIGNS[x.sign],x.targets.map(s=>SIGNS[s]).join(', ')])});}}
  if(config.widgets.includes('strengths')){
    for(const [key,title]of [['shadbala','Shadbala'],['ishtaKashta','Ishta / Kashta'],['vimsopaka','Vimsopaka bala'],['bhava','Bhava bala']]){const rows=model.overrides.strengths?.[key]||[];const cols=[...new Set(rows.flatMap(Object.keys))];add('strength-'+key,title,{paragraphs:rows.length?['JHora / practitioner values, preserved exactly.']:['Missing — import the authoritative table. No substitute strength score generated.'],columns:cols,rows:rows.map(r=>cols.map(k=>r[k]??'—'))});}
  }
  if(config.widgets.includes('ashtakavarga')){const av=model.overrides.ashtakavarga;add('av','Ashtakavarga · SAV & all BAVs',{paragraphs:av?.sav?.length===12?['Imported sign-wise bindus. Missing BAVs are flagged separately.']:['Missing — import SAV and seven BAVs.'],columns:['Table',...SIGNS],rows:av?[['SAV',...(av.sav?.length===12?av.sav:Array(12).fill('—'))],...PLANETS.slice(0,7).map(p=>[p,...(av.bav?.[p]||Array(12).fill('—'))])]:[]});}
  if(config.widgets.includes('kp')){const rows=model.kpCusps||[];add('kp','KP · cusp sub-lords',{paragraphs:[`KP section uses approximate KP ayanamsa ${model.kpAyanamsa.toFixed(6)}°. Imported cusps remain final. ${rows.length===12?'All 12 cusps supplied.':'Full cusp table missing.'} Significators are read star lord first, then occupation, then ownership. Promotion: 2/6/10/11; marriage: 2/7/11; children: 2/5/11. Judge MD + bhukti + antara together.`],columns:['House','Cusp longitude','Star lord','Sub lord'],rows:rows.map(r=>[r.house,longitudeText(r.longitude),r.starLord,r.subLord])});}
  if(config.widgets.includes('special')){add('special','Special lagnas & upagrahas',{paragraphs:['Only supplied special-point longitudes are shown; no invented special lagnas or upagrahas.'],columns:['Point','Longitude','Availability'],rows:[...['Bhava','Hora','Ghatika','Vighati','Varnada'].map(k=>[k,model.specials[k]!=null?longitudeText(model.specials[k]):'—',model.specials[k]!=null?'Imported':'Missing']),...['Maandi','Gulika','Mrityu','Yama Ghantaka'].map(k=>[k,model.overrides.upagrahas?.[k]!=null?longitudeText(model.overrides.upagrahas[k]):'—',model.overrides.upagrahas?.[k]!=null?'Imported':'Missing'])]});}
  if(config.widgets.includes('transits')){
    const t=transitSnapshot(model,anchor);add('matrix','Natal varga matrix · one Rasi transit row',{paragraphs:[`${formatDate(anchor)} first. Transit positions are to be verified. Sun and Mars are included. The transit row is Rasi only; no planet is projected into a divisional chart.`,transitNarrative(model,t)],columns:['Chart',...POINTS],rows:[['TRANSIT · '+anchor,'—',...PLANETS.map(p=>SIGN_SHORT[t.planets[p].sign])],...VARGAS.map(v=>['D-'+v.id,...POINTS.map(p=>SIGN_SHORT[model.vargas[v.id].signs[p]])])]});
    add('transit-points','Transits over Jaimini points & concentrated pressure',{columns:['Point / sign','Natal sign','Transit conjunctions / aspects'],rows:[...t.hits.map(h=>[h.name,SIGNS[h.sign],h.hits.join(', ')||'—']),...t.pressure.slice(0,4).map(p=>['Pressure H'+p.house,SIGNS[p.sign],p.planets.join(', ')])]});
  }
  if(config.widgets.includes('systems'))for(const sys of SYSTEMS.filter(s=>config.systems.includes(s.id)))add('system-'+sys.id,sys.name+' · '+sys.tag,{paragraphs:[sys.id==='rgrao'?'Whole-life Nadi inventory follows natal planet / relative combinations; unverified book-specific events need a practitioner note. R.G. Rao Core of Nadi Astrology is the primary requested text; Bhrigu Nandi Nadi secondary. No source text was supplied, so exact textual claims are not invented.':'Independent system reading. Sanjay Rath receives priority in a synthesis only when supported; disagreements remain visible.'],columns:['Life area','System-specific reading'],rows:TOPICS.map(t=>[t.name,systemReading(model,sys.id,t,anchor)])});
  if(config.widgets.includes('years'))add('years','Year-by-year · all systems kept separate',{paragraphs:['Annual rows use 1 July snapshots. They cover all life areas through the natal topic sections and house themes; they are review prompts, not fabricated event histories. A year-wide prediction needs period changes and verified transit dates.'],columns:['Year',...SYSTEMS.map(s=>s.short),'Combined'],rows:yearRows(model,anchor,config.years||5).map(r=>[r.year,...SYSTEMS.map(s=>r[s.id]),r.combined])});
  if(config.widgets.includes('events')){
    const months=monthlyTransits(model,anchor);for(const [id,title,subset]of [['past','Last 12 months',months.filter(m=>m.delta<0)],['future','Next 12 months',months.filter(m=>m.delta>0)]])add('events-'+id,title+' · native & relative review windows',{paragraphs:['Each row is a monthly snapshot, dated first. No past event is claimed to have occurred. Verify transit positions before using the date. Family-member attribution is retained in the following varga register.'],columns:['Date','Conjoined period','Main pressure area','Jaimini point contacts'],rows:subset.map(m=>[formatDate(m.date),m.running?[m.running.md.lord,m.running.ad?.lord,m.running.pd?.lord].join(' / '):'Missing','H'+m.pressure[0].house+' · '+HOUSE_TOPICS[m.pressure[0].house-1]+' · '+m.pressure[0].planets.join(', '),m.hits.filter(h=>h.hits.length>=2).map(h=>h.name+': '+h.hits.join('+')).join('; ')||'No counted double contact'])});
    add('relatives','Varga attribution · native & relatives',{columns:['Chart','Whose experience','Lagna reading','Moon reading','Priority'],rows:VARGAS.map(v=>{const ch=model.vargas[v.id].signs;return ['D-'+v.id+' '+v.name,v.person,`${SIGNS[ch.Ascendant]}; Jupiter H${houseFrom(ch.Jupiter,ch.Ascendant)}, Saturn H${houseFrom(ch.Saturn,ch.Ascendant)}`,`${SIGNS[ch.Moon]}; Jupiter H${houseFrom(ch.Jupiter,ch.Moon)}, Saturn H${houseFrom(ch.Saturn,ch.Moon)}`,v.higher?'Moon weighted higher':'Lagna first'];})});
    for(const m of months.filter(m=>[-2,-1,0,1,2,3].includes(m.delta)))add('influence-'+m.delta,formatDate(m.date)+' · near-term transit influence',{paragraphs:['Positions to be verified. '+transitNarrative(model,m),'Double and triple here count sign conjunctions / classical graha aspects from Jupiter, Saturn, Rahu and Mars; they are not an automatic event prediction. Vedha is reserved for final event timing.']});
  }
  if(config.widgets.includes('annual'))add('annual','Varshaphal & annual Sarvatobhadra',{chart:POINTS.every(p=>Number.isInteger(model.overrides.annual?.vargas?.[1]?.[p]))?{id:1,signs:model.overrides.annual.vargas[1]}:undefined,paragraphs:model.overrides.annual?.year?[`Annual year: ${model.overrides.annual.year}. ${model.overrides.annual.notes||'Imported annual chart available.'}`,'Sarvatobhadra analysis requires the practitioner’s verified annual chart and method. Natal Sarvatobhadra is not substituted.']:['Annual chart missing. Supply Varshaphal for the year; Sarvatobhadra is only assessed on the annual chart.'],columns:['Field','Imported value'],rows:Object.entries(model.overrides.annual||{}).filter(([k])=>k!=='notes').map(([k,v])=>[k,typeof v==='object'?JSON.stringify(v):String(v)])});
  if(config.widgets.includes('edge')){const e=findEdge(model);add('edge','The edge · '+e.title,{paragraphs:[e.label,e.text,'Reason: '+e.reason]});}
  if(config.widgets.includes('synthesis'))add('synthesis','Agreement, disagreement & reasons for synthesis',{paragraphs:['No systems are merged into an event assertion automatically. Shared astronomical contacts may appear in multiple sections because they refer to the same calculated transit; this is shared evidence, not independent confirmation.','Raman uses Parashari / Vimshottari; Rath uses 8 karakas / Narayana; R.G. Rao uses karaka combinations and Jupiter / Saturn / Rahu without Vimshottari; KP needs cusp sub-lords and the conjoined period; K.N. Rao uses 7 karakas and confirmation from Vimshottari, Yogini and Rao Chara. Their results may disagree. Missing timing evidence is shown rather than averaged away.','Priority for reviewed synthesis: Sanjay Rath over K.N. Rao, as specified. A combined client statement needs the practitioner’s explicit reason; add it as a custom note.']});
  for(const w of config.customWidgets||[])add('custom-'+w.id,w.title,{paragraphs:[w.text||'No practitioner note entered.']});
  if(config.widgets.includes('summary'))add('summary','Final client summary',{paragraphs:[clientSummary(model,anchor,config.clientSummary||''),`Status: ${config.reviewed?'Practitioner marked reviewed':'Draft — practitioner review pending'}. Prepared by ${config.practitioner||'Jyotish Atlas'}.`]});
  return sections;
}

export function reportSections(model,config,anchor){
  const replaced=['dashas','strengths','ashtakavarga','kp','special','annual'];
  const base=legacyReportSections(model,{...config,widgets:config.widgets.filter(id=>!replaced.includes(id))},anchor);
  const additions=calculatedReportSections(model,config,anchor);
  const insert=base.findIndex(s=>s.id==='edge'||s.id==='synthesis'||s.id==='summary'||s.id.startsWith('custom-'));
  if(insert<0)base.push(...additions);else base.splice(insert,0,...additions);
  return base;
}
