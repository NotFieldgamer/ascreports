import {formatDate} from './engine.js';
import {esc,chartSVG} from './ui.js';
import {chartHouses} from './chart-labels.js';
import {chakraSVG} from './chakra.js';
import {reportBlocks,displayTable} from './report-layout.js';
import {isNativeAndroid,saveNativeBlob,nativeExportError} from './native-android.js';
export function saveBlob(blob,name) {
  if(isNativeAndroid()){void saveNativeBlob(blob,name).catch(nativeExportError);return;}
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function fileName(name,suffix) {return (name.trim().replace(/[^\p{L}\p{N} _-]/gu,'').replace(/\s+/g,'-')||'kundali')+'-'+suffix;}
export function downloadJSON(value,name) {saveBlob(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),name);}
export function csvText(rows) {return '\uFEFF'+rows.map(row=>row.map(v=>{let text=String(v??'');if(/^[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');}
export function downloadCSV(rows,name) {saveBlob(new Blob([csvText(rows)],{type:'text/csv;charset=utf-8'}),name);}
export function reportBodyHTML(sections,config,{prefix=''}={}){
  const sectionHTML=section=>{const table=displayTable(section),heading=prefix?'h3':'h2';return `<section class="report-section ${section.layout||'flow'}" id="${esc(prefix+section.id)}"><${heading}>${esc(section.title)}</${heading}>${(section.paragraphs||[]).map(p=>`<p class="report-note">${esc(p)}</p>`).join('')}${section.chakra?`<div class="sbc-chart">${chakraSVG(section.chakra)}</div>`:''}${section.chart?`<div class="chart-wrap">${chartSVG(section.chart,{style:config.chartStyle||'north'})}</div>`:''}${table.rows.length?`<div class="report-table-wrap"><table class="${section.detailGrid?'dasha-detail':table.columns.length>8?'wide':''}"${section.detailGrid?' style="white-space:pre-line"':''}><thead><tr>${table.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row=>`<tr>${row.map(value=>`<td>${esc(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}</section>`;};
  return reportBlocks(sections).map(block=>block.layout==='flow'?sectionHTML(block.sections[0]):`<div class="report-grid ${block.layout}-grid">${block.sections.map(sectionHTML).join('')}</div>`).join('');
}
export function reportHTML(model,sections,config,anchor){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(model.profile.name)} · Kundali Tables</title><style>
  *{box-sizing:border-box}body{font:14px/1.45 Arial,sans-serif;color:#292d40;margin:0;background:#f1f3f8}main{max-width:1100px;margin:auto;background:white;padding:36px}h1,h2,h3{line-height:1.25}h1{font-size:29px;margin:8px 0}h2{font-size:18px;color:#584d8a;margin:0 0 9px}header{padding:0 0 18px;border-bottom:2px solid #6457a1;margin-bottom:18px}.eyebrow{color:#6457a1;font-size:11px;letter-spacing:1.5px;text-transform:uppercase}.meta{font-size:12px;color:#667085;margin:7px 0}section{padding:10px 0;margin:0 0 12px;break-inside:auto}.report-note{font-size:11px;line-height:1.4;color:#647087;margin:5px 0 8px}table{width:100%;border-collapse:collapse;font-size:11px;line-height:1.3}th,td{border:1px solid #e0e4ed;padding:5px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f1eef8;color:#514777}.wide{font-size:10px}.chart-wrap{max-width:330px;margin:8px auto}.kundali-svg{width:100%;display:block}.sbc-chart{max-width:620px;margin:12px auto}.report-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-bottom:16px}.report-grid section{min-width:0;border:1px solid #e1e5ef;border-radius:8px;padding:12px;margin:0}.report-grid h2{font-size:15px}.chart-grid .chart-wrap{max-width:285px}.report-grid table{font-size:10px}.periods-grid td{white-space:pre-line}.periods-grid .report-note{font-size:10px}footer{font-size:10px;color:#667085;border-top:1px solid #e0e4ed;padding-top:12px}.print-button{position:fixed;right:18px;top:18px;background:#6457a1;color:white;border:0;border-radius:8px;padding:12px 18px;cursor:pointer}@media(max-width:650px){main{padding:20px}.report-grid{grid-template-columns:1fr}.report-table-wrap{overflow:auto}table{min-width:460px}.report-grid table{min-width:0}.print-button{position:static;margin:12px}}
  @media print{body{background:white;font-size:9pt}main{max-width:none;padding:0}.print-button{display:none}header{padding-bottom:4mm;margin-bottom:4mm}h1{font-size:20pt}h2{font-size:11pt;break-after:avoid}.meta{font-size:8pt}.report-note{font-size:7.6pt;margin:1mm 0 2mm}section{padding:1mm 0;margin-bottom:3mm}table{font-size:7.8pt;min-width:0;line-height:1.2}table.wide{font-size:7.1pt}th,td{padding:1.2mm}.report-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm;margin-bottom:4mm;break-inside:avoid}.report-grid section{padding:2mm;border-radius:1.5mm;break-inside:avoid}.report-grid h2{font-size:10pt}.report-grid table{font-size:7.5pt}.report-grid th,.report-grid td{padding:.8mm}.report-grid .report-note{font-size:7.2pt}.chart-grid .chart-wrap{width:76mm;max-width:100%;margin:1mm auto}.chart-wrap{max-width:88mm}.sbc-chart{max-width:155mm;break-inside:avoid}thead{display:table-header-group}tr{break-inside:avoid}.report-table-wrap{overflow:visible}.periods-grid td{white-space:pre-line}@page{size:A4;margin:12mm}}
  </style></head><body><button class="print-button" onclick="window.print()">Print / Save PDF</button><main><header><div class="eyebrow">${esc(config.practitioner||'Ascreports')} · Charts &amp; calculation tables</div><h1>${esc(model.profile.name)}</h1><p class="meta">${esc(model.profile.date)} · ${esc(model.profile.time)} · ${esc(model.profile.place)}<br>Reference: ${esc(formatDate(anchor))} · ${config.reviewed?'Practitioner reviewed':'Draft · review pending'}</p></header>${reportBodyHTML(sections,config)}<footer>Ascreports · Compact data report. Chart systems and period calendars remain separately labeled. Calculated and supplied sources are identified in the tables. Generated ${esc(new Date().toISOString())}.<br>Astronomy Engine: <a href="https://github.com/cosinekitty/astronomy">documentation</a>.</footer></main></body></html>`;
}
export function downloadHTML(model,sections,config,anchor) {saveBlob(new Blob([reportHTML(model,sections,config,anchor)],{type:'text/html;charset=utf-8'}),fileName(model.profile.name,'kundali-report.html'));}
function pdfText(value) {return String(value??'').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—−]/g,'-').replace(/[→]/g,' > ').replace(/′/g,"'").replace(/″/g,'"').replace(/[♈-♓]/g,'').replace(/…/g,'...').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g,'');}
function rgb(hex) {return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function drawPDFChakra(doc,data,x,y,size){
  const side=size/9;
  for(const cell of data.cells){const px=x+cell.x*side,py=y+cell.y*side;
    doc.setFillColor(...(cell.active?[240,234,249]:cell.kind==='star'?[249,247,252]:[255,255,255]));doc.setDrawColor(201,190,220);doc.setLineWidth(.15);doc.rect(px,py,side,side,'FD');
    doc.setFont('helvetica','normal');doc.setFontSize(cell.kind==='centre'?5.7:6.5);doc.setTextColor(89,72,120);
    const labels=cell.kind==='star'?cell.name.split(' '):cell.label,lines=[...labels,...(cell.occupants.length?[cell.occupants.join(' / ')]:[])].flatMap(line=>doc.splitTextToSize(pdfText(line),side-1.5)),lineHeight=2.5;
    lines.forEach((line,i)=>doc.text(line,px+side/2,py+side/2-(lines.length-1)*lineHeight/2+i*lineHeight,{align:'center'}));
  }
}
function drawPDFChart(doc,chart,x,y,size,style) {
  const f=size/400, pointSize=f*72/25.4, south=style==='south';
  const line=(a,b,c,d)=>doc.line(x+a*f,y+b*f,x+c*f,y+d*f);
  doc.setFont('helvetica','normal');doc.setFontSize(5.5);doc.setTextColor(98,93,115);
  doc.text('R Retrograde  E Exalted  D Debilitated',x+size/2,y+size*.989,{align:'center'});
  doc.setDrawColor(181,170,207);doc.setLineWidth(.25);
  if (!south) {
    doc.rect(x+20*f,y+20*f,360*f,360*f);
    for (const l of [[200,20,380,200],[380,200,200,380],[200,380,20,200],[20,200,200,20],[20,20,380,380],[20,380,380,20]]) line(...l);
  }
  for (const {cell,sign,labels,size:labelSize} of chartHouses(chart,style)) {
    if (cell) doc.rect(x+cell.x*f,y+cell.y*f,90*f,90*f);
    doc.setFont('helvetica','normal');doc.setFontSize(12*pointSize);doc.setTextColor(83,94,120);
    doc.text(sign.text,x+sign.x*f,y+sign.y*f,{align:sign.align==='middle'?'center':'left'});
    doc.setFont('helvetica','bold');
    const mainSize=labelSize*pointSize, markerSize=Math.max(6.5,labelSize*.46)*pointSize;
    for (const label of labels) {
      doc.setTextColor(...rgb(label.color));doc.setFontSize(mainSize);
      const center=x+label.x*f, baseline=y+label.y*f;
      if (!label.status) {doc.text(label.text,center,baseline,{align:'center'});continue;}
      const mainWidth=doc.getTextWidth(label.text), gap=.75*f;
      doc.setFontSize(markerSize);
      const left=center-(mainWidth+gap+doc.getTextWidth(label.status))/2;
      doc.text(label.status,left+mainWidth+gap,baseline-labelSize*.34*f);
      doc.setFontSize(mainSize);doc.text(label.text,left,baseline);
    }
  }
  if (south) {
    doc.setFont('helvetica','normal');doc.setTextColor(93,79,144);doc.setFontSize(25*pointSize);
    doc.text('D-'+chart.id,x+size/2,y+size/2,{align:'center'});
  }
}
export async function createPDFDocument(model,sections,config,anchor){
  if(!globalThis.jspdf?.jsPDF)throw new Error('PDF library unavailable. Download HTML and use Print / Save PDF.');
  if(/[^\x00-\xFF\u2000-\u206F\u2192]/.test(JSON.stringify({name:model.profile.name,practitioner:config.practitioner,sections})))throw new Error('This report contains characters outside the built-in PDF font. Download HTML, then use its Print / Save PDF button to preserve the original lettering.');
  const doc=new globalThis.jspdf.jsPDF({unit:'mm',format:'a4',compress:true}),margin=12,gap=6,width=186,column=(width-gap)/2,purple=[83,73,130],ink=[45,48,64],top=19,bottom=279;let y=top;
  doc.setProperties({title:model.profile.name+' - Kundali tables',subject:'Charts, dasha calendars, strengths and calculation tables',author:config.practitioner||'Ascreports',creator:'Ascreports'});
  const newPage=()=>{doc.addPage('a4','portrait');y=top;};
  const ensure=height=>{if(y+height>bottom&&y>top)newPage();};
  const split=(value,w,fontSize=8,bold=false)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(fontSize);return doc.splitTextToSize(pdfText(value),w);};
  const paragraphHeight=(section,w,fontSize=7.6)=>((section.paragraphs||[]).reduce((n,p)=>n+split(p,w,fontSize).length*3.2+1.2,0));
  function heading(section,x,w,start,fontSize=11){const lines=split(section.title,w,fontSize,true);doc.setTextColor(...purple);doc.text(lines,x,start+3.7);return start+lines.length*4.4+2;}
  function paragraphs(section,x,w,start,fontSize=7.6){doc.setTextColor(99,106,124);for(const p of section.paragraphs||[]){const lines=split(p,w,fontSize);for(const line of lines){if(start+3.2>bottom){newPage();start=y;}doc.text(line,x,start+2.6);start+=3.2;}start+=1.2;}return start;}
  const detailWidths=[.045,.045,.125,.125,.165,.165,.165,.165];
  function tableOptions(table,x,w,start,{compact=false,periods=false,detail=false}={}){
    const columnStyles=detail?Object.fromEntries(detailWidths.map((n,i)=>[i,{cellWidth:w*n}])):periods?(table.columns[0]==='Level'?{0:{cellWidth:w*.1},1:{cellWidth:w*.23},2:{cellWidth:w*.335},3:{cellWidth:w*.335}}:{0:{cellWidth:w*.2},1:{cellWidth:w*.32},2:{cellWidth:w*.32},3:{cellWidth:w*.16}}):{};
    return {head:[table.columns.map(pdfText)],body:table.rows.map(row=>row.map(pdfText)),startY:start,tableWidth:w,margin:{left:x,right:210-x-w,top,bottom:18},theme:'grid',styles:{font:'helvetica',fontSize:detail?7:compact?7.3:table.columns.length>8?7.2:8,cellPadding:detail?.65:compact?1:1.5,lineColor:[224,226,236],lineWidth:.12,overflow:'linebreak',textColor:ink},headStyles:{fillColor:[241,238,248],textColor:purple,fontStyle:'bold'},alternateRowStyles:{fillColor:[250,250,253]},columnStyles,rowPageBreak:'avoid',horizontalPageBreak:false};
  }
  function tableHeight(table,w,{compact=false,periods=false,detail=false}={}){
    if(!table.rows.length)return 0;const fs=detail?7:compact?7.3:table.columns.length>8?7.2:8,pad=detail?.65:compact?1:1.5,weights=detail?detailWidths:periods?(table.columns[0]==='Level'?[.1,.23,.335,.335]:[.2,.32,.32,.16]):null;
    const widths=weights?weights.map(n=>n*w):table.columns.map(()=>w/table.columns.length);
    const rowHeight=(row,bold=false)=>Math.max(...row.map((cell,i)=>split(cell,Math.max(4,widths[i]-pad*2-.5),fs,bold).length))*fs*.352778*1.15+pad*2;
    return rowHeight(table.columns,true)+table.rows.reduce((n,row)=>n+rowHeight(row),0)+2;
  }
  function cardHeight(section,layout){const table=displayTable(section);return split(section.title,column-4,10,true).length*4.4+2+paragraphHeight(section,column-4,7.2)+(layout==='chart'?75:0)+tableHeight(table,column-4,{compact:true,periods:layout==='periods'})+6;}
  function drawCard(section,layout,x,start,height){let cy=heading(section,x+2,column-4,start+1,10);cy=paragraphs(section,x+2,column-4,cy,7.2);if(layout==='chart'){drawPDFChart(doc,section.chart,x+(column-73)/2,cy,73,config.chartStyle||'north');cy+=75;}const table=displayTable(section);if(table.rows.length)doc.autoTable({...tableOptions(table,x+2,column-4,cy,{compact:true,periods:layout==='periods'}),pageBreak:'avoid'});doc.setDrawColor(215,219,231);doc.setLineWidth(.2);doc.roundedRect(x,start,column,height,1.5,1.5);}
  doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(...purple);doc.text(pdfText((config.practitioner||'Ascreports').toUpperCase())+' | CHARTS & CALCULATION TABLES',margin,y);y+=8;
  const nameLines=split(model.profile.name,width,18,true);doc.setTextColor(...ink);doc.text(nameLines,margin,y);y+=nameLines.length*7+2;
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(99,106,124);const birth=split(model.profile.date+' | '+model.profile.time+' | '+model.profile.place,width,8.5);doc.text(birth,margin,y);y+=birth.length*4+2;doc.text(pdfText('Reference: '+formatDate(anchor)+' | '+(config.reviewed?'Practitioner reviewed':'Draft - review pending')),margin,y);y+=7;
  const blocks=reportBlocks(sections);
  for(let blockIndex=0;blockIndex<blocks.length;blockIndex++){
    const block=blocks[blockIndex];
    if(block.layout==='periods'){
      const cards=[...block.sections];while(blocks[blockIndex+1]?.layout==='periods')cards.push(...blocks[++blockIndex].sections);
      let cursors=[y,y];
      for(const section of cards){const height=cardHeight(section,'periods');let col=cursors[0]<=cursors[1]?0:1;if(cursors[col]+height>bottom){const other=1-col;if(cursors[other]+height<=bottom)col=other;else{newPage();cursors=[top,top];col=0;}}drawCard(section,'periods',margin+col*(column+gap),cursors[col],height);cursors[col]+=height+4;}
      y=Math.max(...cursors);
    }else if(block.layout==='chart'||block.layout==='strength'){
      const height=Math.max(...block.sections.map(section=>cardHeight(section,block.layout)));ensure(height+4);block.sections.forEach((section,i)=>drawCard(section,block.layout,margin+i*(column+gap),y,height));y+=height+4;
    }else{
      const section=block.sections[0],table=displayTable(section),compact=section.compact===true,detail=section.detailGrid===true,imageHeight=section.chakra?159:section.chart?93:0,titleHeight=split(section.title,width,11,true).length*4.4+2,bodyHeight=paragraphHeight(section,width),estimated=titleHeight+bodyHeight+imageHeight+tableHeight(table,width,{compact,detail})+4;
      ensure(imageHeight||estimated<90?Math.min(estimated,bottom-top):titleHeight+bodyHeight+20);y=heading(section,margin,width,y);y=paragraphs(section,margin,width,y);
      if(section.chart){ensure(93);drawPDFChart(doc,section.chart,(210-90)/2,y,90,config.chartStyle||'north');y+=93;}
      if(section.chakra){ensure(159);drawPDFChakra(doc,section.chakra,(210-155)/2,y,155);y+=159;}
      if(table.rows.length){const firstPage=doc.getNumberOfPages();doc.autoTable({...tableOptions(table,margin,width,y,{compact,detail}),didDrawPage:()=>{if(doc.internal.getCurrentPageInfo().pageNumber!==firstPage){doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(...purple);doc.text(split(section.title+' (continued)',width,7)[0],margin,15);}}});y=doc.lastAutoTable.finalY+5;}else y+=4;
    }
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  const pages=doc.getNumberOfPages();
  for(let i=1;i<=pages;i++){doc.setPage(i);doc.setDrawColor(222,225,235);doc.setLineWidth(.15);doc.line(margin,284,198,284);doc.setFont('helvetica','normal');doc.setFontSize(7.3);doc.setTextColor(112,119,137);doc.text('ASCREPORTS | '+split(model.profile.name,145,7.3)[0],margin,289);doc.text(i+' / '+pages,198,289,{align:'right'});if(i>1){doc.setFontSize(7);doc.text('CHARTS / DASHA CALENDARS / STRENGTH TABLES',margin,10);}}
  return doc;
}
export async function downloadPDF(model,sections,config,anchor,suffix='kundali-report.pdf'){const doc=await createPDFDocument(model,sections,config,anchor),pages=doc.getNumberOfPages();if(isNativeAndroid())await saveNativeBlob(doc.output('blob'),fileName(model.profile.name,suffix));else doc.save(fileName(model.profile.name,suffix));return pages;}
