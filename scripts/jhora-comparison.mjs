import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {initializeSwiss} from '../web/swiss-ephemeris.js';
import {createModel,SIGN_SHORT,angleDiff,longitudeText} from '../web/engine.js';
import {calculateAnnual} from '../web/annual.js';
import {CAPTURE_RECIPE} from '../web/verification.js';
import {esc} from '../web/ui.js';
import * as Astronomy from 'astronomy-engine';

export async function jhoraComparison(){
  globalThis.Astronomy??=Astronomy;
  await initializeSwiss({readData:name=>readFile(new URL('../vendor/ephemeris/'+name,import.meta.url))});
  const rows=[],sources=[];
  const load=async name=>{const bytes=await readFile(new URL('../tests/fixtures/'+name,import.meta.url));sources.push({file:name,sha256:createHash('sha256').update(bytes).digest('hex')});return JSON.parse(bytes);};
  const row=(sample,area,item,expected,actual,unit,error,precision,bound=precision)=>rows.push({sample,area,item,expected,actual,unit,error,precision,bound,status:Math.abs(error)<=precision?'Within recorded precision':Math.abs(error)<=bound?'Residual within regression bound':'Mismatch'});
  const strength=await load('jhora-bala-epochs.json');
  for(const c of strength.cases){
    const model=createModel({name:'Synthetic strength comparison',...strength.location,date:c.date,time:c.time,calculation:CAPTURE_RECIPE});
    for(const key of ['ayana','drik','nathonnatha','paksha','abda','masa','hora','saptavargaja','drekkana','cheshta'])for(const [i,planet]of strength.planetOrder.entries()){
      const expected=(c[key]||c.pending[key])[i],actual=model.strengths.shadbala[i][key];
      row(c.date+' '+c.time,key,planet,expected,actual,'virupa',actual-expected,.005,key==='cheshta'?.021:.005);
    }
  }
  const fullStrength=await load('jhora-synthetic.json'),fullModel=createModel({...fullStrength.profile,calculation:CAPTURE_RECIPE});
  for(const planet of strength.planetOrder)for(const [i,component]of fullStrength.shadbalaColumns.entries()){
    const expected=fullStrength.shadbalaPending[planet][i],actual=fullModel.strengths.shadbala.find(r=>r.name===planet)[component];
    row(fullStrength.profile.date+' '+fullStrength.profile.time,'Shadbala '+component,planet,expected,actual,'virupa',actual-expected,.005,component==='cheshta'?.021:.005);
  }
  const annual=await load('jhora-annual.json');
  for(const c of annual.cases){
    const sample=c.date+' '+c.time+' → '+c.year,natal=createModel({name:'Synthetic annual comparison',...annual.location,date:c.date,time:c.time,calculation:CAPTURE_RECIPE}),a=calculateAnnual(natal,c.year,{mode:'tropical'});
    row(sample,'Annual return','UTC',c.returnUTC,new Date(a.start).toISOString(),'seconds',(a.start-Date.parse(c.returnUTC))/1000,1);
    for(const n of [7,10,16])for(const [i,p]of annual.order.entries()){
      const expected=c['d'+n][i],actual=SIGN_SHORT[a.model.vargas[n].signs[p]];row(sample,'D-'+n,p,expected,actual,'sign',expected===actual?0:1,0);
    }
    for(const [i,planet]of strength.planetOrder.entries()){const expected=c.pancha[i],actual=a.model.strengths.pancha[i].score;row(sample,'Panchavargiya',planet,expected,actual,'points',actual-expected,.005);}
    for(const [name,sign,d,m,s]of c.sahams){const expected=SIGN_SHORT.indexOf(sign)*30+d+m/60+s/3600,actual=a.sahams.find(r=>r.name===name).longitude;row(sample,'Saham',name,`${sign} ${d}° ${m}′ ${s}″`,longitudeText(actual),'arcseconds',angleDiff(actual,expected)*3600,.01,2);}
    for(const [key,limit]of [['mudda',90],['patyayini',300]])for(const [i,[lord,start,end]]of (c[key]||[]).entries()){
      const actual=a.dashas[key][i];row(sample,key,lord+' order',lord,actual.lord,'lord',lord===actual.lord?0:1,0);
      for(const [point,expected]of [['start',start],['end',end]])row(sample,key,lord+' '+point,expected,new Date(actual[point]).toISOString(),'seconds',(actual[point]-Date.parse(expected))/1000,1,limit);
    }
    if(c.narayanaYears)for(const [i,p]of a.dashas.varsha_narayana.filter(p=>p.cycle===1).entries()){
      row(sample,'Varsha Narayana',i+1+' lord',c.narayanaOrder[i],p.lord,'sign',c.narayanaOrder[i]===p.lord?0:1,0);
      row(sample,'Varsha Narayana',p.lord+' nominal weight',c.narayanaYears[i],p.weights[p.lord],'years before annual scaling',p.weights[p.lord]-c.narayanaYears[i],0);
    }
  }
  return {schemaVersion:1,generatedAt:new Date().toISOString(),recipe:CAPTURE_RECIPE,annualMode:'tropical',sources,notice:'Read-only saved captures from JHora 8. No JHora process, settings or files are opened or modified. These synthetic samples do not certify other births, years or recipes. Regression bounds are not claims of exact agreement.',notCompared:['Planetary-war expected totals','Varshesh native results','Vimsopaka, Harsha and Bhava bala','Other divisional variants, special points and dasha systems'],rows};
}
export async function writeJhoraComparison(directory='dist/verification',appVersion='development'){
  const result={...await jhoraComparison(),appVersion},counts=Object.fromEntries([...new Set(result.rows.map(r=>r.status))].map(status=>[status,result.rows.filter(r=>r.status===status).length]));
  const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ascreports · actual vs JHora captures</title><style>body{font:14px/1.5 system-ui;margin:24px;color:#24324a;background:#fafbff}h1{font-size:26px}table{border-collapse:collapse;width:100%;background:white;font-size:12px}th,td{padding:7px;border:1px solid #dce2ed;text-align:left}th{position:sticky;top:0;background:#edf0fa}tr[data-status="Mismatch"]{background:#fff0ee}tr[data-status="Residual within regression bound"]{background:#fff9e8}.table-wrap{overflow:auto}pre{white-space:pre-wrap}a{color:#4943b8}.hide-precision tr[data-status="Within recorded precision"]{display:none}@media print{button{display:none}th{position:static}}</style><h1>Actual website calculations vs saved JHora captures</h1><p>${esc(result.notice)}</p><p>${esc(JSON.stringify(counts))}. Generated ${esc(result.generatedAt)}.</p><p><a href="jhora-comparison.json" download>Download measured results JSON</a> · <a href="../#methods">Back to Ascreports</a></p><p><button onclick="document.body.classList.toggle('hide-precision')">Show / hide rows within recorded precision</button></p><details><summary>Exact comparison recipe and fixture hashes</summary><pre>${esc(JSON.stringify({recipe:result.recipe,annualMode:result.annualMode,sources:result.sources},null,2))}</pre></details><p>Not independently compared: ${esc(result.notCompared.join('; '))}.</p><div class="table-wrap"><table><thead><tr>${['Synthetic sample','Calculation','Item','JHora capture','Website result','Signed difference','Recorded precision','Regression bound','Status'].map(x=>'<th>'+esc(x)+'</th>').join('')}</tr></thead><tbody>${result.rows.map(r=>`<tr data-status="${esc(r.status)}">${[r.sample,r.area,r.item,r.expected,r.actual,r.error.toFixed(6)+' '+r.unit,r.precision+' '+r.unit,r.bound+' '+r.unit,r.status].map(v=>'<td>'+esc(v)+'</td>').join('')}</tr>`).join('')}</tbody></table></div></html>`;
  await mkdir(directory,{recursive:true});await writeFile(directory+'/jhora-comparison.json',JSON.stringify(result,null,2));await writeFile(directory+'/jhora-comparison.html',html);
  console.log('JHora saved-capture comparison:',counts);
  return result;
}
