import {natalTableSection,NATAL_ABBR} from './natal-tables.js';
import {chartSVG,esc} from './ui.js';
import {calculationLabel} from './calculations.js';

// Self-contained vector sheet: no remote fonts, reference images or account data.
export function natalSheetSVG(model,tab,style='north'){
 const section=natalTableSection(model,tab),width=1460,rowHeight=32,tableX=520,tableWidth=900,top=190;
 const height=Math.max(880,top+(section.rows.length+1)*rowHeight+100);
 const weights=tab==='kp'?[180,120,120,120,120,120,120]:[70,190,190,190,260];
 const scale=tableWidth/weights.reduce((a,b)=>a+b,0),sizes=weights.map(n=>n*scale);
 const text=(x,y,value,size=15,color='#283951',bold=false)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}"${bold?' font-weight="600"':''}>${esc(value)}</text>`;
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="sheet-title"><title id="sheet-title">${esc(model.profile.name+' · '+section.title)}</title><rect width="100%" height="100%" fill="white"/><g font-family="Arial,sans-serif">`;
 svg+=text(40,48,'ASCREPORTS · NATAL CALCULATIONS',15,'#6156a6',true)+text(40,88,model.profile.name,30,'#283951',true);
 svg+=text(40,118,`${model.profile.date} · ${model.profile.time} · ${model.profile.place}`);
 svg+=text(40,144,`Birth UTC: ${new Date(model.birth).toISOString()} · ${model.profile.lat}°, ${model.profile.lon}°`);
 svg+=text(40,173,section.title,20,'#6156a6',true);
 svg+=chartSVG(model.vargas[1],{style,label:'Natal'}).replace('<svg ','<svg x="40" y="195" width="440" height="440" ');
 svg+=text(40,665,'R Retrograde · E Exalted · D Debilitated',13);
 const legend=Object.entries(NATAL_ABBR).map(([name,abbr])=>`${abbr} ${name}`);
 for(let i=0;i<legend.length;i+=3)svg+=text(40,693+i/3*20,legend.slice(i,i+3).join(' · '),12);
 [section.columns,...section.rows].forEach((row,i)=>{
  const y=top+i*rowHeight;svg+=`<rect x="${tableX}" y="${y}" width="${tableWidth}" height="${rowHeight}" fill="${i===0?'#eeeffa':i%2?'#fafbfe':'#fff'}" stroke="#e0e5ef"/>`;
  let x=tableX;row.forEach((cell,j)=>{svg+=text(x+9,y+21,cell,i===0?14:15,'#283951',i===0);x+=sizes[j];});
 });
 const noteY=Math.max(820,top+(section.rows.length+1)*rowHeight+28);
 // Short fixed lines keep the recipe readable in every export size.
 svg+=text(tableX,noteY,`${calculationLabel('ayanamsa',model.calculation.ayanamsa)} · ${model.calculation.nodes} nodes`,14);
 svg+=text(tableX,noteY+23,'Equal 30° houses; Lagna at centre. Starts included; ends excluded.',14);
 if(tab==='kp')svg+=text(tableX,noteY+46,'Six nested Vimshottari lord levels; saved chart ayanamsa.',14);
 if(Object.keys(model.overrides?.longitudes||{}).length||Object.keys(model.overrides?.vargas||{}).length)svg+=text(40,807,'Supplied chart / longitude overrides are active.',13);
 return svg+'</g></svg>';
}

export async function natalSheetPNG(svg){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{
  const image=new Image();image.src=url;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth*2;canvas.height=image.naturalHeight*2;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image export is unavailable in this browser. Download SVG instead.');
  ctx.scale(2,2);ctx.drawImage(image,0,0);
  return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Unable to create the chart image.')),'image/png'));
 }finally{URL.revokeObjectURL(url);}
}
