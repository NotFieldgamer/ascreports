import {DAY,YEAR,norm,angleDiff,tropicalLongitude} from './engine.js';
const cache=new Map();
export function solarClock(model){return {kind:'true-tropical',anchor:+new Date(model.birth),sun:tropicalLongitude('Sun',model.birth,model.calculation.nodes,model.calculation.positionMode),nodes:model.calculation.nodes,positionMode:model.calculation.positionMode};}
export function clockTime(clock,years){
  if(years===0)return clock.anchor;
  const key=JSON.stringify([clock.anchor,clock.sun,clock.nodes,clock.positionMode,years]);if(cache.has(key))return cache.get(key);
  const target=norm(clock.sun+years*360),sun=ms=>tropicalLongitude('Sun',new Date(ms),clock.nodes,clock.positionMode);let time=clock.anchor+years*YEAR,error=Infinity;
  for(let i=0;i<18;i++){error=angleDiff(sun(time),target);if(Math.abs(error)<1e-8)break;const speed=angleDiff(sun(time+DAY/2),sun(time-DAY/2));time-=error/speed*DAY;}
  if(Math.abs(error)>1e-6||!Number.isFinite(time))throw Error('The true solar-year dasha boundary did not converge.');
  const result=Math.round(time);if(cache.size>15000)cache.clear();cache.set(key,result);return result;
}
export function clockPeriods(rows,clock){return rows.map(p=>{
  const startYear=(p.start-clock.anchor)/YEAR,endYear=(p.end-clock.anchor)/YEAR;
  return {...p,start:clockTime(clock,startYear),end:clockTime(clock,endYear),clock:{...clock,startYear,endYear},source:p.source.includes('true tropical solar years')?p.source:p.source+' · true tropical solar years'};
});}
export function clockSubperiods(parent,subdivide){
  const clock=parent.clock,nominal={...parent,start:clock.anchor+clock.startYear*YEAR,end:clock.anchor+clock.endYear*YEAR,clock:null};
  const rows=clockPeriods(subdivide(nominal),clock);if(rows.length){rows[0].start=parent.start;rows.at(-1).end=parent.end;}return rows;
}
