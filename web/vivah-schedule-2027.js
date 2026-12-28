import {DEFAULT_MUHURAT_PLACE,muhuratWindows} from './muhurat.js';

// User-approved, offline publication corrections for two opening minutes.
// Keep these separate from the calculator: they are reference data, not an
// inferred astronomical rule. Nothing is retrieved from the source at runtime.
const openingReferences=new Map([
  [2643743,{lat:51.50853,lon:-0.12574,tz:'Europe/London',from:Date.parse('2027-12-07T08:44:00Z')}],
  [1275004,{lat:22.56263,lon:88.36304,tz:'Asia/Kolkata',from:Date.parse('2027-12-07T08:45:00Z')}],
]);

export function applyVivahOpeningReferences(year,month,place,windows) {
  const reference=openingReferences.get(place.geonameId);
  if(year!==2027 || month!==12 || !reference || place.tz!==reference.tz
    || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)
    || Math.abs(place.lat-reference.lat)>0.0001 || Math.abs(place.lon-reference.lon)>0.0001)return windows;
  const index=windows.findIndex(row=>row.date==='2027-12-07'
    && Math.abs(row.from-reference.from)<90000 && row.until-reference.from>=300000);
  if(index<0)return windows;
  const source=`https://www.drikpanchang.com/shubh-dates/shubh-marriage-dates-with-muhurat.html?geoname-id=${place.geonameId}&year=2027`;
  return windows.map((row,i)=>i!==index ? row : {
    ...row,from:reference.from,
    openingReference:{source,calculatedFrom:row.from,label:'Offline reference correction: opening time from Drik Panchang 2027.'},
  });
}

export function vivahSchedule2027(year,month,place=DEFAULT_MUHURAT_PLACE) {
  return applyVivahOpeningReferences(year,month,place,muhuratWindows(year,month,'vivah',place));
}
