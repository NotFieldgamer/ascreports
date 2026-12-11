import {Planet} from 'astronomia/planetposition';
import earthData from 'astronomia/data/vsop87Bearth';
import {apparentVSOP87} from 'astronomia/solar';
import {deltaT} from 'astronomia/deltat';
import {ephemeris} from './ephemeris.js';

const earth=new Planet(earthData),configured=new WeakSet(),DAY=86400000;
export function deltaTSeconds(date){
  if(ephemeris())return ephemeris().deltaTSeconds(date);
  const d=new Date(date),year=d.getUTCFullYear(),start=new Date(0),end=new Date(0);
  start.setUTCFullYear(year,0,1);start.setUTCHours(0,0,0,0);end.setUTCFullYear(year+1,0,1);end.setUTCHours(0,0,0,0);
  return deltaT(year+(+d-start)/(end-start));
}
export function configureAstronomy(a){
  if(!configured.has(a)){a.SetDeltaTFunction(ut=>deltaTSeconds(new Date((ut+10957.5)*DAY)));configured.add(a);}
  return a;
}
export function apparentSolarLongitude(date){
  const d=new Date(date),jde=+d/DAY+2440587.5+deltaTSeconds(d)/86400;
  return apparentVSOP87(earth,jde).lon*180/Math.PI;
}
