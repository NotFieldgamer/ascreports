import {strengthColumn,strengthValue,saptavargajaReport} from './strengths.js';
import {SIGNS,SIGN_SHORT,PLANETS,LORDS,YEAR,formatDate,longitudeText,runningDasha} from './engine.js';
import {DASHA_CATALOG,systemEligibility} from './dashas.js';
import {SPECIAL_NAMES,UPAGRAHA_NAMES} from './points.js';
import {annualSections} from './annual-report.js';
import {natalTableSection} from './natal-tables.js';
import {DASHA_GRID_KEY,dashaDetailSection} from './report-dashas.js';

export function calculatedReportSections(model,config,anchor){
  const result=[],add=(id,title,body)=>result.push({id,title,...body}),has=id=>config.widgets.includes(id);
  if(has('jaimini'))add('pachakadi','Pachaka, Bodhaka, Karaka & Vedhaka',{paragraphs:[model.overrides.jaiminiRelations||'Classical seven-planet Pachakadi relationship table. A relationship is active only when its required relative house is occupied by the specified planet.'],columns:['Planet','Relation','Partner','Required house','Actual house','Active','Quality'],rows:model.pachakadi.map(r=>[r.planet,r.relation,r.other,r.required,r.actual,r.active?'Yes':'No',r.enemy?'Inimical marker':'Ordinary'])});
  if(has('strengths')){
    add('strength-sapta','Saptavargaja contributions',{...saptavargajaReport(model),compact:true});
    const descriptions=[['shadbala','Shadbala · six sources of strength',['name','sthana','dig','kala','cheshta','naisargika','drik','total','rupas','minimum','percentage']],['shadbalaSthana','Sthana bala · five components',['name','uccha','saptavargaja','ojayugma','kendradi','drekkana','sthana']],['shadbalaKala','Kala bala · temporal components',['name','nathonnatha','paksha','tribhaga','abda','masa','vara','hora','ayana','yuddha','kala']],['ishtaKashta','Ishta / Kashta (Raman)',['name','uccha','cheshta','ishta','kashta']],['parasara','Parasara rashmi / phala',['name','ucchaRashmi','cheshtaRashmi','subhaRashmi','asubhaRashmi','ishta','kashta']],['vimsopaka','Vimsopaka · four weighted schemes',['name','shadvarga','saptavarga','dasavarga','shodasavarga']],['bhava','Bhava bala · all twelve houses',['name','sign','lord','adhipathi','dig','drishti','total','rupas']],['pancha','Panchavargiya bala',['name','kshetra','uccha','hadda','drekkana','navamsa','score']],['harsha','Harsha bala',['name','annualHouse','joyHouse','house','dignity','genderHouse','dayNight','score']]];
    for(const [index,[key,title,cols]]of descriptions.entries()){const table=key.startsWith('shadbala')?'shadbala':key,rows=model.strengths[table];add('strength-'+key,title,{compact:true,...(['ishtaKashta','parasara'].includes(key)?{layout:'strength'}:{}),paragraphs:[...(index===0?['Virupas; 60 = 1 rupa. Sun/Moon Cheshta is excluded from the total. Strength percentages and dependent totals use unrounded intermediate values. Drekkana follows the selected D3. Detailed formulas and comparison limits are recorded in Methods.']:[]),rows.some(r=>r.source.startsWith('JHora'))?'Source: Calculated with practitioner overrides; see source register.':'Source: Calculated.'],columns:cols.map(strengthColumn),rows:rows.map(r=>cols.map(k=>strengthValue(r,k)))});}
    if(model.strengths.war.length){const keys=['name','winner','loser','separation','prewarFirst','prewarSecond','discDifference','transfer'];add('strength-war','Planetary war · calculation details',{compact:true,paragraphs:['Raman arts.76–77; independent nonzero JHora comparison pending.'],columns:keys.map(strengthColumn),rows:model.strengths.war.map(r=>keys.map(k=>r[k]??'Unavailable'))});}
    const imported=Object.entries(model.strengths).filter(([,rows])=>Array.isArray(rows)).flatMap(([key,rows])=>rows.filter(r=>r.source?.startsWith('JHora')).map(r=>[key,r.name,r.source,r.importedFields||'Supplied row']));if(imported.length)add('strength-sources','Strength override source register',{columns:['Table','Planet / house','Source','Imported fields'],rows:imported});
  }
  if(has('ashtakavarga')){const av=model.ashtakavarga;add('av','Ashtakavarga · calculated SAV and all BAVs',{paragraphs:[av.method,'Invariant check: seven BAV totals are 48/49/39/54/56/52/39; unreduced SAV sums to 337. Imported rows can differ and remain final.'],columns:['Table',...SIGN_SHORT,'Total'],rows:[['SAV',...av.sav,av.sav.reduce((a,b)=>a+b,0)],...PLANETS.slice(0,7).map(p=>[p,...av.bav[p],av.bav[p].reduce((a,b)=>a+b,0)])]});}
  if(has('planets'))result.push(natalTableSection(model,'houses',{outerPlanets:false}));
  if(has('kp'))result.push(natalTableSection(model,'kp',{outerPlanets:false}));
  if(has('special')){
    add('special','Calculated special lagnas & upagrahas',{paragraphs:[model.points.method],columns:['Point','Longitude','Source','Calculation time UTC'],rows:[...SPECIAL_NAMES.map(k=>[k,model.specials[k]!=null?longitudeText(model.specials[k]):'Unavailable',model.points.sources[k]||'Sunrise required','—']),...UPAGRAHA_NAMES.map(k=>[k,model.upagrahas[k]!=null?longitudeText(model.upagrahas[k]):'Unavailable',model.points.sources[k]||'Sunrise required',model.points.events[k]||'—'])]});
    const i=model.indicators;add('maraka','Maraka, badhaka & classical lord indicators',{paragraphs:[i.note,model.dashaIndicators.selection],columns:['Indicator','Result'],rows:[['Lagna lord',i.lagnaLord],['Second / seventh signs',i.houses.map(s=>SIGNS[s]).join(' / ')],['Maraka lords',i.lords.join(', ')],['Maraka occupants',i.occupants.join(', ')||'None'],['Conjunct associates',i.associates.join(', ')||'None'],['Badhaka',i.badhakaLord+' · '+SIGNS[i.badhaka]],['Eighth lord',i.eighthLord],['Twelfth lord',i.twelfthLord],['Brahma seed',i.brahma+' · '+SIGNS[i.brahmaSign]]]});
  }
  if(has('dashas')){
    const selected=DASHA_CATALOG.filter(s=>s.category!=='annual'&&(config.dashaScope!=='primary'||['vimshottari','narayana','chara','yogini'].includes(s.id)));
    const full=config.dashaDetail==='all',scope=full?'All listed Mahadashas.':`Active Mahadasha on ${anchor}.`;
    add('dasha-catalogue','Dasha catalogue · methods and applicability',{paragraphs:['MD = Mahadasha. Calendars cover birth through 120 years where available and include the active MD.',DASHA_GRID_KEY,`Grid scope: ${scope} Subperiods use each parent’s interval, including supplied parents.`],columns:['System','Type','Applicability','Method'],rows:selected.map(s=>{const e=systemEligibility(model,s.id);return [s.name,s.category,e.conditional?(e.applicable===null?'Unknown':e.applicable?'Met':'Not met'):'General / comparison',s.method];})});
    const horizon=+new Date(model.birth)+120*YEAR;
    const details=[];
    for(const sys of selected) {
      const list=model.dashas[sys.id]||[], running=runningDasha(list,anchor);
      const rows=list.filter(p=>p.end>+new Date(model.birth)&&p.start<horizon);
      if(running&&!rows.includes(running.md))rows.push(running.md);
      rows.sort((a,b)=>a.start-b.start);
      add('dasha-'+sys.id,sys.name+' · Mahadasha calendar',{
        layout:'periods',
        paragraphs:[`Source: ${list[0]?.source||'No applicable seed'}. Current MD / AD / PD: ${running?[running.md.lord,running.ad?.lord,running.pd?.lord].filter(Boolean).join(' / '):'outside available periods'}.`],
        columns:['Level','Lord','Starts UTC','Ends UTC, exclusive'],
        rows:rows.map(p=>['MD',p.lord,new Date(p.start).toISOString(),new Date(p.end).toISOString()])
      });
      const detail=dashaDetailSection('subperiods-'+sys.id,sys.name+' · Antardasha and Pratyantardasha',
        full?rows:running?[running.md]:[],scope);
      if(detail)details.push(detail);
    }
    result.push(...details);
    add('conditionals','Conditional dasha eligibility',{columns:['Dasha','Result','Chart condition'],rows:model.conditionals.map(x=>[x.name,x.applicable===null?'Unknown':x.applicable?'Applicable':'Not met',x.test])});
  }
  if(has('annual'))result.push(...annualSections(model,config,config.annualYears?.length?config.annualYears:[Number(anchor.slice(0,4))]));
  return result;
}
