// Historical mean elements: Raman arts.94-107; epoch 1 January 1900.
// The civil-clock packing used in JHora's bala arithmetic is documented at:
// https://github.com/whym3/jhora-ai/blob/9ed359ea1ac826a56a1adcf0e53845468c437304/src/core/shadbala.ts
// These are general model constants and arithmetic conventions, not fitted rows.
import {localParts,utcDate} from './points.js';
const norm=x=>((x%360)+360)%360;
const ELEMENTS=[
 [257.4568,.98560265,0,0],null,[270.22,.524019,0,0],
 [164,4.092318,6.67,-.00133],[220.04,.083096,-3.33,-.0067],
 [328.51,1.602146,-5,-.001],[236.74,.033439,5,.001]
];
// dd.mm / hh.mm with fractional minutes retained (seconds are not rounded).
export function balaPacked(value){
 const magnitude=Math.abs(value),units=Math.floor(magnitude);
 return Math.sign(value)*(units+(magnitude-units)*.6);
}
export function balaMeanContext(instant,profile){
 if(!profile||!Number.isFinite(+profile.lon))throw new Error('Cheshta needs the chart place and civil clock.');
 const epoch=typeof instant==='number'?instant:+new Date(instant),p=localParts(epoch,profile.tz);
 // The profile preserves a supplied civil UTC offset; derived charts instead
 // use their own resolved local date/time. Neither changes the astronomy UTC.
 const date=profile.date?.split('-').map(Number),clock=profile.time?.split(':').map(Number);
 const year=date?.[0]??p.year,month=date?.[1]??p.month,day=date?.[2]??p.day;
 const hour=clock?.[0]??p.hour,minute=clock?.[1]??p.minute,second=clock?.[2]??p.second;
 const fraction=((epoch%1000)+1000)%1000/1000;
 const hours=hour+minute/60+(second+(Number.isInteger(second)?fraction:0))/3600;
 const civilDays=(+utcDate(year,month-1,day)-+utcDate(1900))/86400000;
 return {days:civilDays+(balaPacked(hours)+(76-balaPacked(+profile.lon))/15)/24,years:year-1900};
}
export function balaMeanLongitude(index,instant,profile){
 const elements=ELEMENTS[index];if(!elements)throw new Error('No classical mean element for this planet.');
 const t=balaMeanContext(instant,profile);
 return norm(elements[0]+elements[1]*t.days+elements[2]+elements[3]*t.years);
}
export function classicalCheshta(planet,instant,trueLongitude,profile){
 const index=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'].indexOf(planet);
 if(index<2)throw new Error('Use luminary arc strengths for Sun and Moon.');
 const sun=balaMeanLongitude(0,instant,profile),mean=balaMeanLongitude(index,instant,profile);
 const inner=planet==='Mercury'||planet==='Venus';
 const kendra=(inner?mean:sun)-(trueLongitude+(inner?sun:mean))/2;
 return Math.abs(norm(kendra+180)-180)/3;
}
