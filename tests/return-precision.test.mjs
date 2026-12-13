import test from 'node:test';
import assert from 'node:assert/strict';
import * as Astronomy from 'astronomy-engine';
import {returnBracket} from '../web/return-search.js';
import {balaPacked,balaMeanContext,balaMeanLongitude} from '../web/bala-motion.js';
import {ephemeris} from '../web/ephemeris.js';
import {createModel,angleDiff,DAY} from '../web/engine.js';
import {solarReturn} from '../web/annual.js';
globalThis.Astronomy=Astronomy;
const JD0=2440587.5,profile={name:'Precision fixture',date:'1992-08-15',time:'06:35:00',place:'Jaipur',lat:26.9124,lon:75.7873,tz:'Asia/Kolkata'};

test('the compatibility crossing encloses an independently known root and returns its later edge',()=>{
 const root=Date.parse('2025-03-21T12:34:56Z')+.375,rootJD=root/DAY+JD0;
 for(const speed of [.95,1,1.02])for(const target of [0,90,359.9]){
  const longitude=t=>((target+(t-root)/DAY*speed)%360+360)%360;
  const r=returnBracket(longitude,target,rootJD+29.95);
  assert.ok(r.bracketMilliseconds<=1000&&r.bracketMilliseconds>0);
  assert.ok(r.bracketStart<=root+.1&&r.bracketEnd>=root-.1);
  assert.equal(r.instant,r.bracketEnd);assert.ok(r.instant-root<=1000);
 }
 assert.throws(()=>returnBracket(()=>10,0,rootJD),/bracketed/);
});

test('bala uses continuous mean elements and the documented sexagesimal civil clock',()=>{
 assert.equal(balaPacked(12.5),12.3);assert.equal(balaPacked(-77.25),-77.15);
 const p={date:'1900-01-01',time:'12:30:00',lon:76,tz:'UTC'},t=Date.parse('1900-01-01T12:30:00Z');
 assert.ok(Math.abs(balaMeanContext(t,p).days-.5125)<1e-12);
 assert.ok(Math.abs(balaMeanLongitude(2,t,p)-(270.22+.524019*.5125))<1e-10);
 for(const [year,days]of [[1900,1],[2000,2]]){
  const context=date=>balaMeanContext(Date.parse(date+'T12:30:00Z'),{...p,date}).days;
  assert.equal(context(year+'-03-01')-context(year+'-02-28'),days);
 }
 assert.throws(()=>balaMeanContext(t),/place/);
});

test('fractional milliseconds survive the ephemeris cache and derived chart calculation',()=>{
 const t=Date.parse('2026-03-21T12:00:00Z'),e=ephemeris(),first=e.houses(t+.1,12,77).ascendant,last=e.houses(t+.8,12,77).ascendant;
 assert.notEqual(first,last,'Fractional instants must not share a truncated cache key');
 const m=createModel(profile,{}, {instant:t+.8});assert.equal(m.instant,t+.8);
 assert.equal(m.planets.Ascendant.longitude,e.houses(t+.8,profile.lat,profile.lon,m.calculation.ayanamsa).ascendant);
 assert.equal(createModel(profile,{}, {instant:0}).birth,'1970-01-01T00:00:00.000Z');
});

test('annual compatibility remains within one second of the exact root across years and zodiacs',()=>{
 for(const date of ['1950-10-24','1992-08-15','2012-02-17'])for(const ayanamsa of ['Spica','Lahiri','KP']){
  const n=createModel({...profile,date,calculation:{ayanamsa}});
  for(const year of [1900,2025,2026,2027,2030,2100])for(const mode of ['tropical','sidereal']){
   const r=solarReturn(n,year,mode);
   assert.ok(r.instant-r.rootInstant>=-.1&&r.instant-r.rootInstant<=1000.1);
   assert.ok(r.bracketMilliseconds<=1000);
   assert.ok(r.rootErrorDegrees<1e-7);
  }
 }
 const distant=solarReturn(createModel(profile),9998,'sidereal');
 assert.equal(new Date(distant.instant).getUTCFullYear(),9998);
 assert.ok(Math.abs(distant.instant-distant.rootInstant)<=1001);
});
