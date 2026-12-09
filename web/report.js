import {SIGNS,POINTS,PLANETS,ABBR,COLORS,norm,formatDate,signOf} from './engine.js';
import {esc,chartSVG,NORTH_CENTERS,SOUTH_CELLS} from './ui.js';
import {chakraSVG} from './chakra.js';
export function saveBlob(blob,name) {
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function fileName(name,suffix) {return (name.trim().replace(/[^\p{L}\p{N} _-]/gu,'').replace(/\s+/g,'-')||'kundali')+'-'+suffix;}
export function downloadJSON(value,name) {saveBlob(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),name);}
export function csvText(rows) {return '\uFEFF'+rows.map(row=>row.map(v=>{let text=String(v??'');if(/^[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');}
export function downloadCSV(rows,name) {saveBlob(new Blob([csvText(rows)],{type:'text/csv;charset=utf-8'}),name);}
export function reportHTML(model,sections,config,anchor) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(model.profile.name)} · Kundali Report</title><style>
  *{box-sizing:border-box}body{font:15px/1.65 Arial,sans-serif;color:#29273a;margin:0;background:#f4f3f7}main{max-width:1050px;margin:auto;background:white;padding:55px}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.25}h1{font-size:48px}h2{font-size:27px;color:#584d8a}h3{font-size:19px}p{max-width:90ch}header{padding:40px 0 60px;border-bottom:2px solid #6457a1}.eyebrow{color:#756996;font-size:12px;letter-spacing:2px;text-transform:uppercase}.meta{color:#777285}section{padding:30px 0;border-bottom:1px solid #e6e2ed;break-inside:auto}table{width:100%;border-collapse:collapse;font-size:12px;line-height:1.5}th,td{border:1px solid #e2ddea;padding:9px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f1eef7;color:#514777}table.wide{font-size:10px}.chart{max-width:420px;margin:15px auto}.kundali-svg{width:100%}nav{columns:2;padding:25px 0}nav a{display:block;color:#584d8a;font-size:13px;text-decoration:none;margin:5px}footer{font-size:12px;color:#777285;padding-top:30px}.print-button{position:fixed;right:20px;top:20px;background:#6457a1;color:white;border:0;border-radius:8px;padding:12px 20px;cursor:pointer}@media(max-width:650px){main{padding:25px}h1{font-size:36px}table{font-size:10px}th,td{padding:5px}section{overflow:auto}}@media print{body{background:white}main{max-width:none;padding:0}.print-button{display:none}header{break-after:page}nav{display:none}h2{break-after:avoid}thead{display:table-header-group}tr{break-inside:avoid}.chart{break-inside:avoid}section{overflow:visible}@page{size:A4;margin:16mm}}
  </style></head><body><button class="print-button" onclick="window.print()">Print / Save PDF</button><main><header><div class="eyebrow">${esc(config.practitioner||'Ascreports')} · Practitioner Studio</div><h1>A map of your<br>celestial story.</h1><h2>${esc(model.profile.name)}</h2><p class="meta">${esc(model.profile.date)} · ${esc(model.profile.time)} · ${esc(model.profile.place)}<br>Reference date: ${esc(formatDate(anchor))}<br>${config.reviewed?'Practitioner marked reviewed':'Draft · practitioner review pending'}</p></header><nav>${sections.map(s=>`<a href="#${esc(s.id)}">${esc(s.title)}</a>`).join('')}</nav>${sections.map(s=>`<section id="${esc(s.id)}"><h2>${esc(s.title)}</h2>${s.paragraphs?.map(p=>`<p>${esc(p)}</p>`).join('')||''}${s.chakra?`<div class="chakra" style="max-width:680px;margin:20px auto;break-inside:avoid">${chakraSVG(s.chakra)}</div>`:''}${s.chart?`<div class="chart">${chartSVG(s.chart,{style:config.chartStyle||'north'})}</div>`:''}${s.rows?.length?`<table class="${s.columns.length>7?'wide':''}"><thead><tr>${s.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:''}</section>`).join('')}<footer>Ascreports · Calculated and imported sources are distinguished throughout. Interpretations require practitioner review. Generated ${esc(new Date().toISOString())}.<br>Astronomy Engine: <a href="https://github.com/cosinekitty/astronomy">documentation</a>. The user’s supplied multi-system specification governs the report structure.</footer></main></body></html>`;
}
export function downloadHTML(model,sections,config,anchor) {saveBlob(new Blob([reportHTML(model,sections,config,anchor)],{type:'text/html;charset=utf-8'}),fileName(model.profile.name,'kundali-report.html'));}
function pdfText(value) {return String(value??'').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—−]/g,'-').replace(/[→]/g,' > ').replace(/′/g,"'").replace(/″/g,'"').replace(/[♈-♓]/g,'').replace(/…/g,'...').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g,'');}
function rgb(hex) {return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function drawPDFChakra(doc,data,x,y,size){
  const side=size/9;
  for(const cell of data.cells){const px=x+cell.x*side,py=y+cell.y*side;
    doc.setFillColor(...(cell.active?[240,234,249]:cell.kind==='star'?[249,247,252]:[255,255,255]));doc.setDrawColor(201,190,220);doc.setLineWidth(.15);doc.rect(px,py,side,side,'FD');
    doc.setFont('helvetica','normal');doc.setFontSize(cell.kind==='centre'?5.5:6.4);doc.setTextColor(89,72,120);
    const labels=cell.kind==='star'?cell.name.split(' '):cell.label,lines=[...labels,...(cell.occupants.length?[cell.occupants.join(' / ')]:[])],lineHeight=3;
    lines.forEach((line,i)=>doc.text(pdfText(line),px+side/2,py+side/2-(lines.length-1)*lineHeight/2+i*lineHeight,{align:'center'}));
  }
}
function drawPDFChart(doc,chart,x,y,size,style) {
  const f=size/400, line=(a,b,c,d)=>doc.line(x+a*f,y+b*f,x+c*f,y+d*f);
  doc.setDrawColor(181,170,207);doc.setLineWidth(.25);doc.setFont('helvetica','normal');
  if(style==='south') {
    for(let s=0;s<12;s++){const [cx,cy]=SOUTH_CELLS[s],px=20+cx*90,py=20+cy*90;doc.rect(x+px*f,y+py*f,90*f,90*f);doc.setTextColor(125,112,148);doc.setFontSize(8);doc.text(SIGNS[s].slice(0,3),x+(px+7)*f,y+(py+17)*f);const names=POINTS.filter(p=>chart.signs[p]===s);names.forEach((p,j)=>{doc.setTextColor(...rgb(COLORS[p]));doc.setFontSize(9);doc.text(ABBR[p],x+(px+25+j%2*38)*f,y+(py+42+Math.floor(j/2)*18)*f,{align:'center'});});}
    doc.setTextColor(93,79,144);doc.setFontSize(19);doc.text('D-'+chart.id,x+size/2,y+size/2,{align:'center'});
  }else{
    doc.rect(x+20*f,y+20*f,360*f,360*f);for(const l of [[200,20,380,200],[380,200,200,380],[200,380,20,200],[20,200,200,20],[20,20,380,380],[20,380,380,20]])line(...l);
    NORTH_CENTERS.forEach(([cx,cy],i)=>{const s=norm(chart.signs.Ascendant+i,12),names=POINTS.filter(p=>chart.signs[p]===s),small=[1,2,4,5,7,8,10,11].includes(i),cols=small?2:3;doc.setTextColor(145,132,168);doc.setFontSize(8);doc.text(''+(s+1),x+cx*f,y+(cy-(small?14:27))*f,{align:'center'});const rows=Math.ceil(names.length/cols);names.forEach((p,j)=>{const row=Math.floor(j/cols),count=Math.min(cols,names.length-row*cols),col=j%cols;doc.setTextColor(...rgb(COLORS[p]));doc.setFontSize(9.5);doc.text(ABBR[p],x+(cx-(count-1)*14+col*28)*f,y+(cy+5+row*18-(rows-1)*6)*f,{align:'center'});});});
  }
}
export async function downloadPDF(model,sections,config,anchor) {
  if(!globalThis.jspdf?.jsPDF)throw new Error('PDF library unavailable. Download HTML and use Print / Save PDF.');
  if(/[^\x00-\xFF\u2000-\u206F\u2192]/.test(JSON.stringify({name:model.profile.name,practitioner:config.practitioner,sections})))throw new Error('This report contains characters outside the built-in PDF font. Download HTML, then use its Print / Save PDF button to preserve the original lettering.');
  const doc=new globalThis.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  const margin=16, purple=[93,79,144],ink=[45,42,61];let y=22;
  doc.setProperties({title:model.profile.name+' - Kundali report',subject:'Practitioner multi-system kundali report',author:config.practitioner||'Ascreports',creator:'Ascreports'});
  doc.setTextColor(...purple);doc.setFontSize(11);doc.text(pdfText((config.practitioner||'ASCREPORTS').toUpperCase()),margin,y);y+=30;
  doc.setFont('times','normal');doc.setFontSize(36);doc.text('A map of your',margin,y);y+=15;doc.text('celestial story.',margin,y);y+=24;
  doc.setFontSize(26);const nameLines=doc.splitTextToSize(pdfText(model.profile.name),178);doc.text(nameLines,margin,y);y+=nameLines.length*11+2;doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(110,103,124);
  for(const line of [model.profile.date+' | '+model.profile.time,model.profile.place,'Reference: '+formatDate(anchor),config.reviewed?'Practitioner marked reviewed':'Draft - practitioner review pending']){doc.text(pdfText(line),margin,y);y+=7;}
  drawPDFChart(doc,model.vargas[1],48,y+7,115,config.chartStyle||'north');
  const newPage=(orientation='portrait')=>{doc.addPage('a4',orientation);y=20;};
  newPage();doc.setFont('times','normal');doc.setFontSize(24);doc.setTextColor(...purple);doc.text('Inside this report',margin,y);y+=12;
  doc.setFont('helvetica','normal');doc.setFontSize(9);
  for(const s of sections){if(y>274)newPage();doc.setTextColor(...ink);const line=doc.splitTextToSize(pdfText(s.title),176);doc.text(line,margin,y);y+=line.length*4.5+2;}
  for(const section of sections){
    const wide=section.id==='years', orientation=wide?'landscape':'portrait';newPage(orientation);const pageWidth=doc.internal.pageSize.getWidth(),width=pageWidth-margin*2;
    doc.setFont('times','normal');doc.setFontSize(22);doc.setTextColor(...purple);const titleLines=doc.splitTextToSize(pdfText(section.title),width);doc.text(titleLines,margin,y);y+=titleLines.length*9+5;
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(...ink);
    for(const p of section.paragraphs||[]){const lines=doc.splitTextToSize(pdfText(p),width);for(const line of lines){if(y>doc.internal.pageSize.getHeight()-23)newPage(orientation);doc.text(line,margin,y);y+=4.8;}y+=4;}
    if(section.chart){if(y+140>274)newPage();drawPDFChart(doc,section.chart,(210-132)/2,y,132,config.chartStyle||'north');y+=139;}
    if(section.chakra){if(y+174>274)newPage();drawPDFChakra(doc,section.chakra,20,y,170);y+=178;}
    if(section.rows?.length){doc.autoTable({head:[section.columns.map(pdfText)],body:section.rows.map(r=>r.map(pdfText)),startY:y,margin:{left:margin,right:margin,top:18,bottom:20},theme:'grid',styles:{font:'helvetica',fontSize:wide?7:section.columns.length>8?6.7:8.5,cellPadding:2.6,lineColor:[230,225,238],lineWidth:.15,overflow:'linebreak',textColor:ink},headStyles:{fillColor:[242,238,249],textColor:purple,fontStyle:'bold'},alternateRowStyles:{fillColor:[250,249,252]},rowPageBreak:'avoid',horizontalPageBreak:false});y=doc.lastAutoTable.finalY+8;}
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  const pages=doc.getNumberOfPages();
  for(let i=1;i<=pages;i++){doc.setPage(i);const h=doc.internal.pageSize.getHeight(),w=doc.internal.pageSize.getWidth();doc.setDrawColor(225,220,235);doc.line(margin,h-15,w-margin,h-15);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(130,123,143);doc.text('ASCREPORTS | '+pdfText(model.profile.name),margin,h-10);doc.text(i+' / '+pages,w-margin,h-10,{align:'right'});}
  doc.save(fileName(model.profile.name,'kundali-report.pdf'));return pages;
}
