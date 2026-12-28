import {natalTableSection} from './natal-tables.js';
import {natalYogaSections} from './natal-yogas.js';
import {yogaOverview} from './yoga-view.js';

export function natalView({state,model,heading,btn,safeTable,chartSVG,esc,standalone=false}){
 const tabs=[['houses','Houses'],['kp','KP · six levels'],['yogas','Yogas']];
 const tab=tabs.some(([id])=>id===state.natalTab)?state.natalTab:'houses';
 const yogas=tab==='yogas',sections=yogas?natalYogaSections(model).filter(section=>section.id!=='natal-yoga-pancha'):[natalTableSection(model,tab)];
 const downloads=yogas?btn('Yoga PDF','natal-pdf','download','primary')
  :btn('Chart PNG','natal-png','download','primary')+btn('Chart SVG','natal-svg','download')+btn('PDF','natal-pdf','file')+btn('CSV','natal-csv','download');
 return heading(standalone?'Kundali yogas':'Natal chart',standalone?'Yogas and planetary strengths in this chart.':'Houses, KP lords and yogas.',downloads)+
  (standalone?'':`<div class="tabs" role="tablist" aria-label="Natal calculation tables">${tabs.map(([id,label])=>`<button id="natal-tab-${id}" role="tab" aria-controls="natal-panel" aria-selected="${tab===id}" class="tab ${tab===id?'active':''}" data-action="natal-tab" data-id="${id}">${label}</button>`).join('')}</div>`)+
  `<div id="natal-panel" ${standalone?'':`role="tabpanel" aria-labelledby="natal-tab-${tab}"`}>${yogas?yogaOverview(model):''}${sections.map((section,index)=>{
    const content=`<section class="card natal-table mb-20"><div class="card-head"><div><h2>${esc(section.title)}</h2>${yogas?'':section.paragraphs.map(text=>`<p class="card-sub">${esc(text)}</p>`).join('')}</div></div>${safeTable(section.columns,section.rows)}</section>`;
    return yogas&&index===0?`<details class="yoga-review card"><summary>Yoga details</summary>${content}</details>`:content;
  }).join('')}</div>`+
  `<details class="card natal-preview"><summary>View natal Rasi chart</summary><div class="chart-wrap">${chartSVG(model.vargas[1],{style:state.settings.chartStyle})}</div></details>`;
}
