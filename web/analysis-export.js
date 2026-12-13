import {zipSync,strToU8} from 'fflate';
import {chartSVG} from './ui.js';
import {verificationData} from './verification.js';
import {APP_CONFIG} from './config.js';
import {natalTables} from './natal-tables.js';
import {natalSheetSVG} from './natal-sheet.js';
import {reportHTML,csvText,saveBlob,fileName} from './report.js';

// Only the active person's explicitly selected report enters this archive.
// No workspace, authentication state, attachments, or other profiles are read.
export function analysisFiles(model,sections,config,anchor){
  const profile=Object.fromEntries(['name','date','time','place','lat','lon','tz','utcOffset','accuracy'].filter(k=>model.profile[k]!=null).map(k=>[k,model.profile[k]]));
  const manifest={schemaVersion:1,appVersion:APP_CONFIG.version,exportedAt:new Date().toISOString(),referenceDate:anchor,profile,birthUTC:model.birth,instantEpochMilliseconds:model.instant,ephemeris:model.ephemeris,verification:verificationData(model,config),annualSettings:{mode:config.annualMode||'tropical',years:config.annualYears||[],location:config.annualLocation||{},muntha:config.annualMuntha||'varga',referenceTimesEnabled:!!config.annualUseReferenceTimes,referenceTimes:config.annualReferenceTimes||{}},sectionCount:sections.length};
  const files={},text=(path,value)=>files[path]=strToU8(value),json=(path,value)=>text(path,JSON.stringify(value,null,2));
  json('manifest.json',manifest);
  json('report-data.json',{manifest,sections});
  json('natal-calculations.json',{profile,birthUTC:model.birth,instantEpochMilliseconds:model.instant,calculation:model.calculation,natalTables:natalTables(model),planets:model.planets,vargas:model.vargas,points:model.points,strengths:model.strengths,ashtakavarga:model.ashtakavarga,dashas:model.dashas,kpCusps:model.kpCusps,overrides:model.overrides});
  text('report.html',reportHTML(model,sections,config,anchor));
  for(const [index,section]of sections.entries())if(section.rows?.length){const id=String(section.id).replace(/[^a-z0-9_-]/gi,'_');text(`tables/${String(index+1).padStart(3,'0')}-${id}.csv`,csvText([section.columns||[],...section.rows]));}
  const charts=new Map(Object.entries(model.vargas).map(([id,chart])=>['natal-D-'+id,chart]));
  for(const section of sections)if(section.chart)charts.set(section.id,section.chart);
  for(const [id,chart]of charts)for(const style of ['north','south'])text(`charts/${id.replace(/[^a-z0-9_-]/gi,'_')}-${style}.svg`,chartSVG(chart,{style}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
  for(const tab of ['houses','kp'])if(sections.some(s=>s.id==='natal-'+tab))for(const style of ['north','south'])text(`charts/natal-${tab}-${style}.svg`,natalSheetSVG(model,tab,style));
  text('READ-ME.txt','Ascreports analysis bundle\n\nOpen report.html for visual charts and tables; Print / Save PDF is available there.\nUpload report.html or its printed PDF for visual analysis. Include manifest.json and report-data.json when the receiving tool accepts structured files. Individual chart SVGs and table CSVs are included.\n\nmanifest.json records exact birth time, time zone, coordinates, ephemeris, calculation options, annual settings, app version and verification limits. These inputs must agree with the reference before comparing results.\n\nJHora comparison is partial. Drekkana follows the selected D3 relationship and matches all 21 public captured values. Captured zero-war Shadbala totals and Cheshta agree at displayed precision; nonzero planetary-war and remaining dasha timing are unresolved. Vimsopaka covers nine planets and retains full weighted precision. Parasara rashmi/phala is exported separately from Raman Ishta/Kashta. A calculated value or a passing software test is not proof of JHora agreement. Supplied overrides are identified and included for provenance; they are not automatic calculations.\n\nNo reference fixture values are used by the live calculator. The public synthetic comparison page is available under Methods > View actual vs JHora values. JHora itself is not accessed or changed by this export.\n\nThis archive contains private birth data for the active person. Share it only with the analysis service or person you choose. It contains no login credentials or other saved people.\n');
  return files;
}
export async function downloadAnalysis(model,sections,config,anchor){
  await new Promise(resolve=>setTimeout(resolve,30));
  const bytes=zipSync(analysisFiles(model,sections,config,anchor),{level:6});
  saveBlob(new Blob([bytes],{type:'application/zip'}),fileName(model.profile.name,'analysis.zip'));
}
