import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ephemeris} from '../web/ephemeris.js';
import {positions,siderealLongitude,angleDiff,norm} from '../web/engine.js';
const fixtures=JSON.parse(await readFile(new URL('./fixtures/swiss-native.json',import.meta.url),'utf8'));
const near=(a,b,tolerance,label)=>assert.ok(Math.abs(angleDiff(a,b))<tolerance,`${label}: ${a} != ${b}`);
test('pinned WASM matches the independently installed native library across fourteen epochs',()=>{
 const e=ephemeris();assert.equal(e.version,'2.02.01');
 for(const f of fixtures.cases){
  assert.ok(Math.abs(e.deltaTSeconds(f.date)-f.deltaTSeconds)<1e-8,f.date+' Delta-T');
  near(e.ayanamsa(f.date),f.ayanamsa,1e-8,f.date+' Spica');
  for(const [mode,key]of [['Lahiri','lahiri'],['KP','kp']])near(e.ayanamsa(f.date,mode),f[key],1e-8,mode);
  near(e.houses(f.date,f.lat,f.lon).ascendant,norm(f.tropicalAscendant-f.ayanamsa),1e-8,'Ascendant');
  for(const [name,p]of Object.entries(f.positions)){
   const planet=name.endsWith('Node')?'Rahu':name,nodes=name==='MeanNode'?'mean':'true',actual=e.position(planet,f.date,'Spica',nodes);
   near(actual.longitude,norm(p.longitude-f.ayanamsa),0.001/3600,f.date+' '+name);
   assert.ok(Math.abs(actual.latitude-p.latitude)<0.001/3600,name+' latitude');
   assert.ok(Math.abs(actual.speed-p.speed)<1e-6,name+' velocity');
  }
 }
});
test('sidereal positions, transit helpers and node oppositions share the same frame',()=>{
 for(const date of ['1901-03-04','2026-12-11','2099-07-19'])for(const mode of ['Spica','Lahiri','KP'])for(const motion of ['true','apparent']){
  const p=positions(date,mode,true,'true',motion);
  for(const [name,v]of Object.entries(p))near(v.longitude,siderealLongitude(name,date,mode,'true',motion),1e-12,name);
  near(p.Ketu.longitude,norm(p.Rahu.longitude+180),1e-12,'Ketu');
 }
});
