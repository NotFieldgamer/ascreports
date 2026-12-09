import {POINTS,ABBR,SIGNS} from './engine.js';
import {esc} from './ui.js';

// Conventional 9 x 9 Sarvatobhadra layout. Romanized syllables preserve portable PDF output.
const LAYOUT=[
  ['ii','@Dhanishta','@Shatabhisha','@Purva Bhadrapada','@Uttara Bhadrapada','@Revati','@Ashwini','@Bharani','a'],
  ['@Shravana','rii','ga','sa','da','cha','la','u','@Krittika'],
  ['@Abhijit','kha','ai','#Aquarius','#Pisces','#Aries','lri','a','@Rohini'],
  ['@Uttara Ashadha','ja','#Capricorn','ah','!Rikta','o','#Taurus','va','@Mrigashira'],
  ['@Purva Ashadha','bha','#Sagittarius','!Jaya','!Purna','!Nanda','#Gemini','ka','@Ardra'],
  ['@Mula','ya','#Scorpio','am','!Bhadra','au','#Cancer','ha','@Punarvasu'],
  ['@Jyeshtha','na','e','#Libra','#Virgo','#Leo','lrii','da','@Pushya'],
  ['@Anuradha','ri','ta','ra','pa','tha','ma','uu','@Ashlesha'],
  ['i','@Vishakha','@Swati','@Chitra','@Hasta','@Uttara Phalguni','@Purva Phalguni','@Magha','aa']
];
const CENTRE={Nanda:{numbers:[1,6,11],days:['Sun','Mars']},Bhadra:{numbers:[2,7,12],days:['Moon','Mercury']},Jaya:{numbers:[3,8,13],days:['Jupiter']},Rikta:{numbers:[4,9,14],days:['Venus']},Purna:{numbers:[5,10,15],days:['Saturn']}};
export function chakraStar(planet){return planet.longitude>=276+2/3&&planet.longitude<280+8/9?'Abhijit':planet.nakshatraName;}
export function chakraData(annual){
  const model=annual.model,tithi=((model.panchang.tithi-1)%15)+1,day=model.points.solar.dayLord||'',lagna=SIGNS[model.vargas[1].signs.Ascendant];
  const cells=LAYOUT.flatMap((row,y)=>row.map((token,x)=>{
    const kind=token.startsWith('@')?'star':token.startsWith('#')?'sign':token.startsWith('!')?'centre':'letter',name=kind==='letter'?token:token.slice(1),group=CENTRE[name];
    const occupants=kind==='star'?POINTS.filter(p=>chakraStar(model.planets[p])===name).map(p=>ABBR[p]):kind==='sign'&&name===lagna?['As']:[];
    const active=!!occupants.length||(kind==='centre'&&(group.numbers.includes(tithi)||group.days.includes(day)));
    const label=kind==='centre'?[name,group.numbers.join('/'),group.days.join(' / ')]:[name];
    return {x,y,kind,name,label,occupants,active};
  }));
  const at=(x,y)=>cells[y*9+x],ray=(cell,dx,dy)=>{let x=cell.x+dx,y=cell.y+dy;while(x>0&&x<8&&y>0&&y<8){x+=dx;y+=dy;}return at(x,y).name;};
  const vedhas=POINTS.map(point=>{const star=chakraStar(model.planets[point]),cell=cells.find(c=>c.kind==='star'&&c.name===star),top=cell.y===0,bottom=cell.y===8,left=cell.x===0;
    const [fx,fy]=top?[1,1]:bottom?[-1,-1]:left?[1,-1]:[-1,1], [bx,by]=top?[-1,1]:bottom?[1,-1]:left?[1,1]:[-1,-1];
    const forward=ray(cell,fx,fy),backward=ray(cell,bx,by),opposite=top||bottom?at(cell.x,8-cell.y).name:at(8-cell.x,cell.y).name;
    return {point,star,forward,opposite,backward};
  });
  return {year:annual.year,tithi:model.panchang.tithi,day,lagna,cells,vedhas};
}
export function chakraHTML(data){return `<div class="sbc-grid" role="img" aria-label="Annual ${data.year} Sarvatobhadra Chakra with 28 stars, signs, syllables, tithis and weekdays">${data.cells.map(c=>`<div class="sbc-cell ${c.kind} ${c.active?'occupied':''}"><span>${c.label.map(esc).join('<br>')}</span>${c.occupants.length?`<strong>${c.occupants.map(esc).join(' · ')}</strong>`:''}</div>`).join('')}</div>`;}
export function chakraSVG(data){const size=900,cell=100;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Annual ${data.year} Sarvatobhadra Chakra"><title>Annual ${data.year} Sarvatobhadra Chakra</title><rect width="900" height="900" fill="white"/>${data.cells.map(c=>{const words=c.kind==='star'?c.name.split(' '):c.label,x=c.x*cell,y=c.y*cell,lines=[...words,...(c.occupants.length?[c.occupants.join(' / ')]:[])];return `<g><rect x="${x}" y="${y}" width="100" height="100" fill="${c.active?'#f0eaf9':c.kind==='star'?'#f8f6fc':'#fff'}" stroke="#c9bedc"/><text x="${x+50}" y="${y+50-(lines.length-1)*10}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${c.kind==='centre'?12:14}" fill="#594878">${lines.map((line,i)=>`<tspan x="${x+50}" dy="${i?20:0}">${esc(line)}</tspan>`).join('')}</text></g>`;}).join('')}</svg>`;}
