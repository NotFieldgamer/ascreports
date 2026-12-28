import {Body,Equator,Horizon,Observer,SearchAltitude} from 'astronomy-engine';

const DAY=86400000, periods=new Map();

// Isolated annual-publication compatibility model, not a weather forecast or
// a general naked-eye visibility guarantee. The shared geometric thresholds
// are inferred from 2027 calendar comparisons; no city/date table is used.
// Geometric centre crossings intentionally omit refraction and limb radius.
export function vivahVisibility2027(place, localMidnight) {
  const key=`${place.lat}/${place.lon}/${place.tz}`;
  if(periods.has(key))return periods.get(key);
  const dates=new Intl.DateTimeFormat('en-GB',{
    timeZone:place.tz,year:'numeric',month:'numeric',day:'numeric',
  });
  const observer=new Observer(place.lat,place.lon,0);
  const civilStamp=instant=>{
    const fields=Object.fromEntries(dates.formatToParts(instant)
      .filter(part=>part.type!=='literal').map(part=>[part.type,Number(part.value)]));
    return Date.UTC(fields.year,fields.month-1,fields.day);
  };
  const crossing=(stamp,direction)=>{
    const start=localMidnight(stamp),end=localMidnight(stamp+DAY);
    if(end<=start)return null;
    const at=SearchAltitude(Body.Venus,observer,direction,new Date(start),(end-start)/DAY,0);
    if(!at || +at.date>=end)return null;
    const sun=Equator(Body.Sun,at,observer,true,true);
    return {instant:+at.date,sunAltitude:Horizon(at,observer,sun.ra,sun.dec).altitude};
  };
  let loss=null,gain=null;
  for(let stamp=Date.UTC(2027,0,1);stamp<Date.UTC(2028,0,1);stamp+=DAY){
    if(!loss){
      const event=crossing(stamp,1);
      if(event && event.sunAltitude> -5.9)loss=event;
    } else {
      const event=crossing(stamp,-1);
      if(event && event.sunAltitude< -5.7){gain=event;break;}
    }
  }
  // A loss at a negative solar altitude is before sunrise, and belongs to
  // the preceding Panchang date. Include three Vriddhatva dates before it
  // and three Shishutva dates after the evening reappearance.
  const result=loss && gain && loss.sunAltitude<0 ? {
    from:new Date(civilStamp(loss.instant)-4*DAY).toISOString().slice(0,10),
    until:new Date(civilStamp(gain.instant)+3*DAY).toISOString().slice(0,10),
    loss:loss.instant,gain:gain.instant,
  } : null;
  if(periods.size>=64)periods.clear();
  periods.set(key,result);
  return result;
}
