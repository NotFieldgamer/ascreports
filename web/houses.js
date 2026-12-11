import {norm,angleDiff,ayanamsa,ascendant,kpChain,DAY} from './engine.js';
import {midheaven} from './points.js';
import {ephemeris} from './ephemeris.js';

// Placidus: trisect the diurnal/nocturnal semi-arcs in right ascension.
// This is a numerical ecliptic/meridian calculation, not whole-sign cusps relabelled as KP.
export function placidusCusps(model){
  const date=new Date(model.birth),lat=+model.profile.lat,lon=+model.profile.lon;if(Math.abs(lat)>=66.5)return [];
  if(ephemeris()){const result=ephemeris().houses(date,lat,lon,'KP','P');return result?result.cusps.map((longitude,i)=>({house:i+1,longitude,...kpChain(longitude),source:'Calculated · Swiss Placidus / KP'})):[];}
  const rad=Math.PI/180,A=globalThis.Astronomy,T=(+date-Date.UTC(2000,0,1,12))/(36525*DAY),eps=(23.4392911-.0130042*T)*rad,theta=norm(A.SiderealTime(date)*15+lon),aya=ayanamsa(date,'KP');
  const residual=(lambda,base,factor)=>{
    const l=lambda*rad,ra=norm(Math.atan2(Math.sin(l)*Math.cos(eps),Math.cos(l))/rad),dec=Math.asin(Math.sin(l)*Math.sin(eps)),v=-Math.tan(lat*rad)*Math.tan(dec);
    if(Math.abs(v)>1)return NaN;const semi=Math.acos(v)/rad;return angleDiff(ra,theta+base+factor*semi);
  };
  const solve=(base,factor,guess)=>{let x=guess;for(let i=0;i<70;i++){const y=residual(x,base,factor);if(!Number.isFinite(y))return null;if(Math.abs(y)<1e-8)return norm(x-aya);const derivative=angleDiff(residual(x+.005,base,factor),residual(x-.005,base,factor))/.01;if(Math.abs(derivative)<.05)return null;x-=Math.max(-20,Math.min(20,y/derivative));}return null;};
  const natalAsc=ascendant(date,lat,lon,'KP'),mc=norm(midheaven(date,lon,'KP')),cusps={1:natalAsc,10:mc,4:norm(mc+180),7:norm(natalAsc+180)};
  for(const [h,base,factor,seed]of [[11,0,1/3,theta+30],[12,0,2/3,theta+60],[2,60,2/3,theta+120],[3,120,1/3,theta+150]]){const result=solve(base,factor,seed);if(result==null)return [];cusps[h]=result;cusps[(h+5)%12+1]=norm(result+180);}
  const result=Array.from({length:12},(_,i)=>({house:i+1,longitude:cusps[i+1],...kpChain(cusps[i+1]),source:'Calculated · Placidus / KP approximation'}));
  if(result.some(c=>!Number.isFinite(c.longitude)))return [];
  const sweep=result.reduce((sum,row,i)=>sum+norm(result[(i+1)%12].longitude-row.longitude),0);return Math.abs(sweep-360)<.001?result:[];
}
