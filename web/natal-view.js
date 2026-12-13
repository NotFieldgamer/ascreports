import {natalTableSection} from './natal-tables.js';

export function natalView({state,model,heading,btn,safeTable,chartSVG,esc}){
 const tab=state.natalTab==='kp'?'kp':'houses',section=natalTableSection(model,tab);
 return heading('Natal calculation tables.','House boundaries and six levels of KP lords, calculated from this person’s saved settings.',
  btn('Chart PNG','natal-png','download','primary')+btn('Chart SVG','natal-svg','download')+btn('PDF','natal-pdf','file')+btn('CSV','natal-csv','download'))+
  `<div class="tabs" role="tablist" aria-label="Natal calculation tables">${[['houses','Houses'],['kp','KP · six levels']].map(([id,label])=>`<button id="natal-tab-${id}" role="tab" aria-controls="natal-panel" aria-selected="${tab===id}" class="tab ${tab===id?'active':''}" data-action="natal-tab" data-id="${id}">${label}</button>`).join('')}</div>`+
  `<section id="natal-panel" role="tabpanel" aria-labelledby="natal-tab-${tab}" class="card natal-table"><div class="card-head"><div><h2>${esc(section.title)}</h2><p class="card-sub">${esc(section.paragraphs.join(' '))}</p></div></div>${safeTable(section.columns,section.rows)}</section>`+
  `<details class="card natal-preview"><summary>View natal Rasi chart</summary><div class="chart-wrap">${chartSVG(model.vargas[1],{style:state.settings.chartStyle})}</div></details>`+
  `<p class="field-help">Chart images include the full selected table. Report builder: select Planetary positions for Houses and KP for the six-level table. Outer planets appear in these tables; the Rasi drawing uses the usual nine planets.</p>`;
}
