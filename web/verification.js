import {calculationSettings,calculationRows} from './calculations.js';

// The recipe recorded with the original comparison captures. Keep it explicit:
// changing app defaults must never silently change the meaning of old evidence.
export const CAPTURE_RECIPE=Object.freeze({ayanamsa:'Spica',positionMode:'true',dashaYear:'true-tropical',annualDashaSeed:'annual-chart',nodes:'true',d2:'us',d3:'us',d7:'reverse',d10:'reverse',d16:'revised',d24:'revised',d60:'aries-reverse',sunrise:'centre',specialSun:'instant',arudhas:'longitude',arudhaNodes:'stronger'});
export const VERIFICATION_LIMIT='JHora comparison is partial. Sample agreement does not certify this person, this year, or every calculation. Nonzero planetary war, remaining point digits and dasha timing still need further verification.';
export function verificationData(model,config={}){
  const recipe=calculationSettings(model.calculation),differences=Object.keys(CAPTURE_RECIPE).filter(k=>recipe[k]!==CAPTURE_RECIPE[k]);
  const supplied=Object.keys(model.overrides||{}).length>0,manualReturn=!!config.annualUseReferenceTimes&&Object.values(config.annualReferenceTimes||{}).some(Boolean);
  const natalScope=!differences.length&&!supplied,annualScope=natalScope&&(config.annualMode||'tropical')==='tropical'&&!manualReturn;
  const sample=(scope,description)=>scope?description:'Outside captured recipe / automatic-source scope';
  const groups=[
    ['Astronomy engine','Engine comparison available','Pinned Swiss 2.02.01 versus the native Swiss DLL; this does not validate all JHora formulas.'],
    ['Annual return; D7, D10, D16',sample(annualScope,'Two captured annual samples'),'1992 → 2026 and 2012 → 2030, Jaipur. Rounded return time < 1 s; 60 sign placements agree. Other vargas are not certified.'],
    ['Saptavargaja',sample(natalScope,'Three captured natal samples'),'21 values agree to displayed 0.01 virupa with the captured divisional recipe.'],
    ['Naisargika',sample(natalScope,'Captured native table agrees'),'Seven published decimal constants match the captured JHora column. Constants apply to every calculation instant.'],
    ['Ayana, Drik, Nathonnatha, Paksha, Abda, Masa, Hora',sample(natalScope,'Three captured natal samples'),'21 values per component compared to displayed 0.01 virupa. This does not certify Shadbala totals.'],
    ['Cheshta',sample(natalScope,'Three captured natal samples'),'Continuous historical mean elements and packed civil time; all 21 displayed values agree.'],
    ['Drekkana',sample(natalScope,'Three captured natal samples'),'All 21 values agree exactly. Strength follows the selected D3 sign relative to Rasi; traditional D3 reduces to the published ten-degree rule.'],
    ['planetary war; Shadbala totals','Unresolved','War uses Raman arts.76–77: lower longitude wins, all pre-Ayana factors and fixed disc differences. A nonzero native capture is pending. Captured zero-war Shadbala totals agree at displayed precision; this does not certify all births.'],
    ['Panchavargiya; Sahams',sample(annualScope,'Two captured annual samples'),'14 displayed strengths agree; 72 Sahams differ by less than 2 arcseconds.'],
    ['Varshesh','Not independently verified','Textbook example tested; no independent native Varshesh fixture.'],
    ['Mudda; Patyayini','Known timing differences','Captured timestamp residuals: Mudda up to about 70 s; Patyayini up to about 4.3 min. Regression limits are 90 s / 5 min, not exact parity.'],
    ['Other dashas; remaining D-charts; special points','Not fully verified','Selected comparisons and invariants exist; no comprehensive independent JHora coverage.'],
    ['Harsha','Published example checked','Reproduces PVR textbook example 119. Venus joy house corrected to 5; independent native coverage remains incomplete.'],
    ['Bhava bala','Published formula checked','Raman sign-class directional steps and full positive Jupiter/Mercury aspects; other aspects weighted by one quarter. Equal bhava centres. Complete universal JHora parity is not established.'],
    ['Vimsopaka','Nine planets calculated','All four schemes retain exact weighted scores and unrounded percentages. The fixed nodal friendship convention matches private natal/annual captures to their recorded 0.005-point precision; it is separate from automatic nodal ownership.'],
    ['Parasara rashmi / phala','Published formula checked','Separate ray scaling and arithmetic-mean phala, alongside Raman geometric-mean Ishta/Kashta. Captured natal/annual values agree at recorded precision after the mean-motion correction; broader coverage remains incomplete.'],
    ['KP','Not fully verified','No comprehensive independent JHora coverage.']
  ].map(([area,status,limits])=>({area,status,limits}));
  return {schemaVersion:1,reference:'JHora 8 captures dated 2026-12-11',scope:'Synthetic Jaipur fixtures only; no reference values enter live calculations.',notice:VERIFICATION_LIMIT,calculation:recipe,annualMode:config.annualMode||'tropical',capturedCalculation:CAPTURE_RECIPE,capturedAnnualMode:'tropical',recipeDifferences:differences,suppliedValuesPresent:supplied,manualReturnEnabled:manualReturn,groups};
}
export function verificationSection(model,config={},id='verification',title='JHora comparison status'){
  const v=verificationData(model,config);
  return {id,title,paragraphs:[v.notice,v.scope,`Current recipe: ${v.recipeDifferences.length?v.recipeDifferences.join(', ')+' differ from captured settings':'same calculation options as captured samples'}. Annual timing: ${v.annualMode}. Supplied data: ${v.suppliedValuesPresent?'present; sample evidence does not validate overrides':'none'}.`],columns:['Calculation','Comparison status','Limits / remaining differences'],rows:v.groups.map(r=>[r.area,r.status,r.limits])};
}
export function capturedRecipeRows(){return [...calculationRows(CAPTURE_RECIPE),['Annual return timing','Tropical']];}
