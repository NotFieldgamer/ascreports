import {chartPlanetStatus,PLANET_STATUS_LEGEND,SIGNS,SIGN_SHORT,POINTS,PLANETS,ABBR,COLORS,norm,houseFrom} from './engine.js';
export function esc(value='') {return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const paths={
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  birth:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a7 7 0 0 1 14 0v2 M19 8h4 M21 6v4',
  chart:'M3 3h18v18H3z M12 3l9 9-9 9-9-9z M3 3l18 18 M3 21L21 3',
  layers:'M12 3L2 8l10 5 10-5-10-5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  clock:'M12 3a9 9 0 1 0 .01 0 M12 7v5l3 2',
  orbit:'M9 3a9 9 0 1 0 12 12 M16 3a3 3 0 1 0 .01 0 M3 17l6-6 4 2 6-7',
  spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2z M20 2v4 M18 4h4',
  bars:'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
  file:'M14 2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9l-7-7z M14 2v7h7 M7 13h10 M7 17h7',
  folder:'M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
  settings:'M12 8a4 4 0 1 0 .01 0 M9 2h6l1 3 3 1 3 3-2 3 2 3-3 3-3 1-1 3H9l-1-3-3-1-3-3 2-3-2-3 3-3 3-1 1-3z',
  plus:'M12 5v14 M5 12h14',download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
  upload:'M12 16V4 M7 9l5-5 5 5 M4 16v5h16v-5',search:'M10 3a7 7 0 1 0 .01 0 M15 15l6 6',
  chevron:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',check:'M5 12l4 4L20 5',close:'M6 6l12 12 M6 18L18 6',
  info:'M12 3a9 9 0 1 0 .01 0 M12 11v6 M12 7v.5',external:'M14 3h7v7 M21 3L10 14 M10 3H3v18h18v-7',
  edit:'M15 4l5 5 M3 21l5-1L21 7l-5-5L3 16v5z',trash:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  menu:'M3 6h18 M3 12h18 M3 18h18',moon:'M21 13A9 9 0 0 1 11 3 9 9 0 1 0 21 13z',sun:'M12 8a4 4 0 1 0 .01 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M5 19l1-1 M18 6l1-1',
  shield:'M12 2l9 4v6c0 6-9 10-9 10S3 18 3 12V6l9-4z M8 12l3 3 5-6',calendar:'M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h3 M14 14h3',
  copy:'M8 8h13v13H8z M4 16H2V2h14v2',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 .01 0',
  lock:'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3',heart:'M12 21L3 12C-3 5 7-1 12 6c5-7 15-1 9 6l-9 9z',
  refresh:'M20 8a9 9 0 1 0 1 8 M20 2v6h-6',list:'M8 6h13 M8 12h13 M8 18h13 M3 6h.1 M3 12h.1 M3 18h.1',
  note:'M4 3h16v18H4z M8 7h8 M8 11h8 M8 15h5',print:'M6 8V2h12v6 M6 17H3V8h18v9h-3 M6 14h12v8H6z',
  help:'M12 3a9 9 0 1 0 .01 0 M9 8a3 3 0 0 1 6 1c0 2-3 2-3 5 M12 17h.01'
};
export function icon(name,size=20,cls='') {return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.spark}"/></svg>`;}
export function logo() {return `<svg viewBox="0 0 48 48" class="brand-mark" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="13"/><path d="M24 1v46M1 24h46M8 8l32 32M8 40L40 8M24 7l17 17-17 17L7 24z"/><circle cx="24" cy="24" r="3" fill="currentColor"/></svg>`;}
export const NORTH_CENTERS=[[200,111],[110,61],[61,110],[110,200],[61,290],[110,339],[200,290],[290,339],[339,290],[290,200],[339,110],[290,61]];
export const SOUTH_CELLS=[[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]];
export function chartSVG(chart,{style='north',reference='Ascendant',label='',compact=false}={}) {
  const base=chart.signs[reference]??chart.signs.Ascendant;
  const title=`D-${chart.id} ${label}. ${reference} reference. ${style==='north'?'North':'South'} Indian chart. `+POINTS.map(p=>`${p} ${SIGNS[chart.signs[p]]} ${chartPlanetStatus(chart,p).text}`).join(', ');
  let svg=`<svg class="kundali-svg ${compact?'compact':''}" viewBox="0 0 400 400" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>`;
  if(style==='north') {
    svg+=`<path d="M200 20l90 90-90 90-90-90z" fill="#f1eef9"/><path d="M20 20h360v360H20z M200 20l180 180-180 180L20 200z M20 20l360 360M20 380L380 20" fill="none" stroke="#c6bedb" stroke-width="1.25"/>`;
    NORTH_CENTERS.forEach(([x,y],i)=>{const sign=norm(base+i,12),names=POINTS.filter(p=>chart.signs[p]===sign),small=[1,2,4,5,7,8,10,11].includes(i),crowded=small&&names.length>6,cols=crowded?3:small?2:3;const sy=y-(crowded?30:small?14:27);svg+=`<text x="${x}" y="${sy}" text-anchor="middle" fill="#9184a8" font-size="11" font-family="Arial,sans-serif">${sign+1}</text>`;
      const lines=[];for(let j=0;j<names.length;j+=cols)lines.push(names.slice(j,j+cols));
      lines.forEach((line,j)=>{const start=x-(line.length-1)*(crowded?11:14);line.forEach((p,k)=>{svg+=`<text x="${start+k*(crowded?22:28)}" y="${y+(crowded?1:5)+j*(crowded?14:18)-(lines.length-1)*6}" text-anchor="middle" fill="${COLORS[p]}" font-size="${compact?13:14}" font-weight="600" font-family="Arial,sans-serif">${ABBR[p]}${chartPlanetStatus(chart,p).code?`<tspan font-size="8" dy="-5">${chartPlanetStatus(chart,p).code}</tspan>`:''}</text>`;});});
    });
  } else {
    SOUTH_CELLS.forEach(([x,y],s)=>{const px=20+x*90,py=20+y*90,names=POINTS.filter(p=>chart.signs[p]===s),cols=names.length>6?3:2,rows=Math.ceil(names.length/cols),step=Math.min(18,48/Math.max(1,rows-1));svg+=`<rect x="${px}" y="${py}" width="90" height="90" fill="${s===base?'#f1eef9':'transparent'}" stroke="#c6bedb" stroke-width="1.25"/><text x="${px+9}" y="${py+18}" fill="#9184a8" font-size="11" font-family="Arial,sans-serif">${SIGN_SHORT[s]}</text>`;names.forEach((p,j)=>{svg+=`<text x="${px+(cols===3?17:24)+(j%cols)*(cols===3?28:36)}" y="${py+35+Math.floor(j/cols)*step}" text-anchor="middle" fill="${COLORS[p]}" font-size="13" font-weight="600" font-family="Arial,sans-serif">${ABBR[p]}${chartPlanetStatus(chart,p).code?`<tspan font-size="8" dy="-5">${chartPlanetStatus(chart,p).code}</tspan>`:''}</text>`;});});
    svg+=`<text x="200" y="193" text-anchor="middle" fill="#6457a1" font-size="26" font-family="Georgia,serif">D-${chart.id}</text><text x="200" y="217" text-anchor="middle" fill="#9184a8" font-size="12" font-family="Arial,sans-serif">${esc(reference==='Ascendant'?'Lagna':reference)} reference</text>`;
  }
  return svg+`<text x="200" y="395" text-anchor="middle" fill="#625d73" font-size="9" font-family="Arial,sans-serif">R Retrograde · E Exalted · D Debilitated</text></svg>`;
}
export function table(columns,rows,{cls='',empty='No data supplied yet.'}={}) {
  if(!rows?.length)return `<div class="empty-inline">${icon('info')}<span>${esc(empty)}</span></div>`;
  return `<div class="table-scroll ${cls}" tabindex="0" role="region" aria-label="Scrollable data table"><table><thead><tr>${columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell??'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
export function pill(text,type='neutral') {return `<span class="pill ${type}">${esc(text)}</span>`;}
export function emptyState(title,text,action='') {return `<div class="empty-state"><div class="empty-icon">${icon('folder',30)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;}
