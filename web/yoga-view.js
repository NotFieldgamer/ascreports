import {natalYogaSummary} from './natal-yogas.js';
import {esc} from './ui.js';

const statusName=status=>({Absent:'Not formed','Placement only':'Conditional','Moon variant':'Moon-based','Cancellation indicated':'Cancellation indicated','Formed by tested rule':'Formed','Lordship':'Lordship indicator','Placement rule':'Placement pattern'}[status]||status);
const statusClass=status=>status==='Absent'?'absent':status.startsWith('Formed')?'formed':status==='Cancellation indicated'?'cancellation':'conditional';
function yogaCard(row,heading='h3') {
  return `<article class="yoga-card yoga-${statusClass(row.status)}" data-yoga-name="${esc(row.title||row.name)}" data-yoga-status="${statusClass(row.status)}">
    <div class="yoga-card-top"><${heading}>${esc(row.title||row.name)}</${heading}><span class="yoga-status">${esc(statusName(row.status))}</span></div>
    ${row.planet?`<p class="yoga-planet">${esc(row.planet)} · ${esc(row.signs)}</p>`:''}
    <p class="yoga-evidence">${esc(row.evidence)}</p></article>`;
}
function groupCard(group) {
  return yogaCard({...group.rows[0],name:group.name,evidence:group.rows.map(row=>(group.rows.length>1&&row.name!==group.name?row.name+': ':'')+row.evidence).join(' ')});
}

export function yogaOverview(model) {
  const summary=natalYogaSummary(model);
  const coreNames=new Set([...summary.pancha,...summary.principal].map(row=>row.name));
  const others=summary.formed.filter(group=>!coreNames.has(group.name));
  return `<div class="yoga-overview" data-yoga-overview>
    <section class="yoga-summary card" aria-label="Personal yoga counts">
      <div><p class="eyebrow">${esc(model.profile?.name||'Selected person')} · Natal kundali</p><h2>Your yoga summary</h2></div>
      <dl class="yoga-counts"><div><dt>Yogas formed</dt><dd data-yoga-count="formed">${summary.formedCount}</dd></div><div><dt>Pancha Mahapurusha</dt><dd data-yoga-count="mahapurusha">${summary.mahapurushaCount}<small> / 5</small></dd></div><div><dt>Conditional yogas</dt><dd data-yoga-count="conditional">${summary.conditional.length}</dd></div><div><dt>Cancellations</dt><dd data-yoga-count="cancellations">${summary.cancellations.length}</dd></div></dl>

    </section>
    <section class="yoga-feature" aria-labelledby="pancha-title"><div class="yoga-section-heading"><div><p class="eyebrow">Five major planetary yogas</p><h2 id="pancha-title">Pancha Mahapurusha Yogas</h2></div><span class="yoga-total">${summary.mahapurushaCount} of 5 formed</span></div>

      <div class="yoga-pancha-grid">${summary.pancha.map(row=>yogaCard(row)).join('')}</div>
    </section>
    <section aria-labelledby="yoga-principal-title"><div class="yoga-section-heading"><h2 id="yoga-principal-title">Gajakesari &amp; Vasumati</h2></div><div class="yoga-cards">${summary.principal.map(row=>yogaCard(row)).join('')}</div></section>
    <section aria-labelledby="yoga-formed-title"><div class="yoga-section-heading"><h2 id="yoga-formed-title">Other yogas formed in this kundali</h2><span class="yoga-total">${others.length} yogas</span></div><div class="yoga-cards">${others.map(groupCard).join('')||'<p class="field-help">No other yogas found in this chart.</p>'}</div></section>
    ${summary.conditional.length?`<details class="yoga-review card"><summary>Conditional yogas (${summary.conditional.length})</summary><div class="yoga-cards">${summary.conditional.map(groupCard).join('')}</div></details>`:''}
    ${summary.cancellations.length?`<details class="yoga-review card"><summary>Cancellations (${summary.cancellations.length})</summary><div class="yoga-cards">${summary.cancellations.map(groupCard).join('')}</div></details>`:''}
  </div>`;
}
