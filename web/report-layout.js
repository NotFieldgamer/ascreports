// Split long calendars for pagination, retaining every source row and UTC instant.
export function reportBlocks(sections){
 const blocks=[];
 for(let i=0;i<sections.length;){
  const layout=sections[i].layout;
  if(layout==='chart'||layout==='periods'||layout==='strength'){
   const cards=[];
   while(i<sections.length&&sections[i].layout===layout){const section=sections[i++];if(layout==='periods'&&section.rows?.length>26){for(let start=0;start<section.rows.length;start+=26)cards.push({...section,id:start?section.id+'-part-'+(start/26+1):section.id,title:section.title+(start?' (continued)':''),paragraphs:start?[]:section.paragraphs,rows:section.rows.slice(start,start+26)});}else cards.push(section);}
   for(let j=0;j<cards.length;j+=2)blocks.push({layout,sections:cards.slice(j,j+2)});
  }else blocks.push({layout:'flow',sections:[sections[i++]]});
 }
 return blocks;
}
export function displayTable(section){
 if(section.layout==='chart'&&section.rows?.length===1&&section.columns?.length>7){const names=section.columns.slice(1),signs=section.rows[0].slice(1),half=Math.ceil(names.length/2);return {columns:['Point','Sign','Point','Sign'],rows:names.slice(0,half).map((name,i)=>[name,signs[i],names[i+half]||'',signs[i+half]||''])};}
 if(section.layout==='periods')return {columns:section.columns,rows:(section.rows||[]).map(row=>row.map(value=>value==='Antardasha'?'AD':value==='Pratyantardasha'?'PD':typeof value==='string'&&/^\d{4}-\d\d-\d\dT.*Z$/.test(value)?value.replace('T','\n').replace(/Z$/,''):value))};
 return {columns:section.columns||[],rows:section.rows||[]};
}
