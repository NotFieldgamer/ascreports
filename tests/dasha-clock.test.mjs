import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as Astronomy from 'astronomy-engine';
globalThis.Astronomy=Astronomy;
const E=await import('../web/engine.js'),fixture=JSON.parse(await readFile(new URL('./fixtures/jhora-synthetic.json',import.meta.url),'utf8'));
test('true-solar Vimshottari MD and AD boundaries match the live synthetic JHora chart',()=>{
 const m=E.createModel(fixture.profile),md=m.dashas.vimshottari.slice(0,9),ad=E.subPeriods(md[1]);
 for(const [actual,expected]of [[md,fixture.mahadashaLocal],[ad,fixture.jupiterAntardashaLocal]]){
  for(let i=0;i<expected.length;i++){assert.equal(actual[i].lord,expected[i][0]);const reference=Date.parse(expected[i][1]+'+05:30');assert.ok(Math.abs(actual[i].start-reference)<1500,`${expected[i][0]} differs by ${(actual[i].start-reference)/1000}s`);}
 }
 assert.equal(E.subPeriods(ad[0]).at(-1).end,ad[0].end);
 const fixed=E.createModel({...fixture.profile,calculation:{dashaYear:'mean-tropical'}});assert.ok(Math.abs(fixed.dashas.vimshottari[1].start-md[1].start)>6*3600000);
 assert.equal(fixed.dashas.vimshottari[0].clock,undefined);
});
test('the unruled eighth after Saturn is retained when weekday portions wrap',()=>{
 const m=E.createModel(fixture.profile),s=m.points.solar;
 assert.equal(s.weekday,6);
 const part=(s.end-s.start)/8;
 assert.ok(Math.abs(Date.parse(m.points.events.Kaala)-(s.start+2.5*part))<2);
 assert.ok(Math.abs(Date.parse(m.points.events['Yama Ghantaka'])-(s.start+6.5*part))<2);
});
test('equal-house directional strength and undoubled lunar motion agree with JHora',()=>{
 const m=E.createModel(fixture.profile);
 for(const row of m.strengths.shadbala)assert.ok(Math.abs(row.dig-fixture.shadbalaPending[row.name][3])<=.01,row.name+' Dig Bala');
 assert.ok(Math.abs(m.strengths.shadbala.find(p=>p.name==='Moon').cheshta-54.15)<=.01);
});
test('stored reference return times remain inactive unless explicitly enabled',async()=>{
 const A=await import('../web/annual.js'),config={annualReferenceTimes:{2030:'2030-08-15T01:02:03Z'}};
 assert.equal(A.annualOptions(config,2030).referenceUTC,'');
 assert.equal(A.annualOptions({...config,annualUseReferenceTimes:true},2030).referenceUTC,config.annualReferenceTimes[2030]);
});
