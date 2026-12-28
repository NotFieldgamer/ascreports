import {angleDiff, dignity, EXALTATION_SIGNS, grahaTargets, houseFrom, LORDS, norm, PLANETS, SIGNS, signOf} from './engine.js';
import {calculationLabel} from './calculations.js';
import {naturalRelation} from './strengths.js';
import {nabhasaYogas} from './nabhasa.js';

const classical = PLANETS.slice(0, 7);
const visible = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const beneficTrio = ['Mercury', 'Jupiter', 'Venus'];
const kendras = [1, 4, 7, 10];
const trines = [1, 5, 9];
const anglesAndTrines = [1, 4, 5, 7, 9, 10];
const dusthanas = [6, 8, 12];
const upachayas = [3, 6, 10, 11];
export const MAHAPURUSHA_YOGAS = [
  {name:'Bhadra',planet:'Mercury',signs:'Gemini or Virgo'},
  {name:'Shasha (Sasa)',planet:'Saturn',signs:'Capricorn, Aquarius or Libra'},
  {name:'Ruchaka',planet:'Mars',signs:'Aries, Scorpio or Capricorn'},
  {name:'Malavya',planet:'Venus',signs:'Taurus, Libra or Pisces'},
  {name:'Hamsa',planet:'Jupiter',signs:'Sagittarius, Pisces or Cancer'},
];
const combustionLimits = {Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15]};

function combustion(model, planet) {
  const [direct, retrograde] = combustionLimits[planet];
  const signs = model.vargas[1].signs;
  const {longitude, retrograde: motion} = model.planets[planet];
  const sun = model.planets.Sun.longitude;
  if (!Number.isFinite(longitude) || !Number.isFinite(sun) || signOf(longitude) !== signs[planet] || signOf(sun) !== signs.Sun) return null;
  const separation = Math.abs(angleDiff(longitude, sun));
  if (motion == null && separation > retrograde && separation <= direct) return null;
  return {separation, isCombust: separation <= (motion ? retrograde : direct)};
}

function yogaContext(model) {
  const signs = model.vargas[1].signs;
  const house = (p, from = 'Ascendant') => houseFrom(signs[p], signs[from]);
  const lord = h => LORDS[norm(signs.Ascendant + h - 1, 12)];
  const placement = (p, from) => `${p} ${SIGNS[signs[p]]} (H${house(p, from)})`;
  const occupants = (houses, from, planets = PLANETS) => planets.filter(p => houses.includes(house(p, from)));
  const aspect = (a, b) => grahaTargets(a, signs[a]).includes(signs[b]);
  const state = p => dignity(p, signs[p]);
  const dignified = p => ['Own sign', 'Exalted'].includes(state(p));
  const brightMoon = Math.abs(angleDiff(model.planets.Moon.longitude, model.planets.Sun.longitude)) > 90;
  const malefics = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu', ...(brightMoon ? [] : ['Moon'])];
  const benefics = PLANETS.filter(p => !malefics.includes(p) && (p !== 'Mercury' || !malefics.some(q => signs[q] === signs.Mercury)));
  const isBenefic = p => benefics.includes(p);
  const angles = p => [['Ascendant', 'Lagna'], ['Moon', 'Moon']]
    .filter(([from]) => kendras.includes(house(p, from)))
    .map(([from, label]) => `H${house(p, from)} from ${label}`);
  const combust = Object.fromEntries(visible.map(p => [p, combustion(model, p)]));
  const bala = new Map(model.strengths.shadbala.map(row => [row.name, row]));
  const vimsopaka = new Map(model.strengths.vimsopaka.map(row => [row.name, row]));
  return {signs, house, lord, placement, occupants, aspect, state, dignified, isBenefic, angles, combust, bala, vimsopaka};
}

function principalYogas(c, add) {
  for (const {name,planet} of MAHAPURUSHA_YOGAS) {
    const angles = c.angles(planet), dignity = c.state(planet);
    const fromLagna = kendras.includes(c.house(planet));
    const fromMoon = kendras.includes(c.house(planet, 'Moon'));
    const status = !c.dignified(planet) ? 'Absent' : fromLagna ? 'Formed' : fromMoon ? 'Moon variant' : 'Absent';
    add(`${name} · Mahapurusha`, `${c.placement(planet)}. ${dignity === '—' ? 'Other sign dignity' : dignity}. ${angles.join(', ') || 'Outside the kendras from Lagna and Moon'}.`, status);
  }

  const references = [['Ascendant', 'Lagna'], ['Moon', 'Moon']];
  const vasumati = references.map(([from, label]) => ({
    label, from, met: c.occupants(upachayas, from, beneficTrio).length === beneficTrio.length,
    evidence: `${label}: ${beneficTrio.map(p => c.placement(p, from)).join(', ')}`,
  }));
  const formed = vasumati.filter(row => row.met);
  const vasumatiEvidence = (formed.length ? formed : vasumati).map(row => {
    const other = c.occupants(upachayas, row.from).filter(p => !c.isBenefic(p));
    return row.evidence + (row.met && other.length ? `. Malefic occupants: ${other.join(', ')}` : '');
  });
  const trioStatus = c.isBenefic('Mercury') ? 'Formed' : 'Placement only';
  add('Vasumati (Vasumat)', `H3/H6/H10/H11 from one reference. ${vasumatiEvidence.join(' / ')}.`, formed.length ? trioStatus : 'Absent');

  const jupiterAngles = c.angles('Jupiter');
  if (jupiterAngles.length) {
    const support = PLANETS.filter(p => p !== 'Jupiter' && c.isBenefic(p) && (c.signs[p] === c.signs.Jupiter || c.aspect(p, 'Jupiter')));
    const restrictions = [];
    if (!support.length) restrictions.push('No benefic conjunction or full aspect');
    if (c.state('Jupiter') === 'Debilitated') restrictions.push('Jupiter debilitated');
    if (naturalRelation('Jupiter', LORDS[c.signs.Jupiter]) < 0) restrictions.push('Jupiter in a natural enemy sign');
    if (c.combust.Jupiter?.isCombust) restrictions.push('Jupiter combust');
    if (!c.combust.Jupiter) restrictions.push('Jupiter combustion unresolved');
    const evidence = [`Jupiter ${jupiterAngles.join(', ')}`, support.length ? `Benefic contact from ${support.join(', ')}` : '', ...restrictions].filter(Boolean);
    add('Gajakesari', evidence.join('. ') + '.', restrictions.length ? 'Placement only' : 'Formed');
    if (restrictions.length && kendras.includes(c.house('Jupiter', 'Moon'))) {
      add('Kesari (Phaladeepika)', `Jupiter is H${c.house('Jupiter', 'Moon')} from the Moon.`);
    }
  } else {
    add('Gajakesari', `${c.placement('Jupiter')}. Jupiter is H${c.house('Jupiter','Moon')} from Moon, outside the kendras from both references.`, 'Absent');
  }

  for (const [from, label] of references) {
    const tenth = c.occupants([10], from);
    if (tenth.length && tenth.every(c.isBenefic)) add('Amala', `Only benefics in H10 from ${label}: ${tenth.join(', ')}.`);
    const adhiHouses = [6, 7, 8];
    if (c.occupants(adhiHouses, from, beneficTrio).length === beneficTrio.length) {
      const malefics = c.occupants(adhiHouses, from).filter(p => !c.isBenefic(p));
      add(`${from === 'Moon' ? 'Chandra' : 'Lagna'} Adhi`, `${beneficTrio.map(p => c.placement(p, from)).join(', ')} from ${label}.${malefics.length ? ` Malefic occupants: ${malefics.join(', ')}.` : ''}`, trioStatus);
    }
  }

  const jupiterFriendly = c.dignified('Jupiter') || naturalRelation('Jupiter', LORDS[c.signs.Jupiter]) > 0;
  if (jupiterFriendly && c.occupants([...anglesAndTrines, 2], 'Ascendant', beneficTrio).length === beneficTrio.length) {
    add('Saraswati', `${beneficTrio.map(p => c.placement(p)).join(', ')}. Jupiter is in an own, exaltation or naturally friendly sign.`);
  }
  const lakshmi = [...new Set([c.lord(9), 'Venus'])];
  if (lakshmi.every(p => c.dignified(p) && anglesAndTrines.includes(c.house(p)))) {
    add('Lakshmi (Phaladeepika)', `H9 lord ${c.lord(9)} and Venus meet the own or exalted sign and angle or trine rule. ${lakshmi.map(p => c.placement(p)).join(', ')}.`);
  }
  const lagnaLord = c.lord(1), lagnaBala = c.bala.get(lagnaLord), ninthLord = c.lord(9);
  const strongLagnaLord = lagnaBala?.rupas != null && lagnaBala.minimum > 0 && lagnaBala.rupas >= lagnaBala.minimum;
  if (c.dignified(ninthLord) && kendras.includes(c.house(ninthLord)) && strongLagnaLord) {
    add('Lakshmi (Parashara)', `H9 lord ${c.placement(ninthLord)} in own or exaltation sign. Lagna lord ${lagnaLord} meets its Shadbala minimum.`);
  }
  if (c.dignified('Moon') && anglesAndTrines.includes(c.house('Moon')) && c.aspect('Jupiter', 'Moon')) {
    add('Gauri', `${c.placement('Moon')} is ${c.state('Moon').toLowerCase()} and receives Jupiter's full aspect.`);
  }
  const angles = c.occupants(kendras);
  if (angles.length && angles.every(c.isBenefic) && c.occupants([8]).every(c.isBenefic)) {
    add('Parvata (Parashara)', `Only benefics in occupied angles: ${angles.map(p => c.placement(p)).join(', ')}. H8 ${c.occupants([8]).join(', ') || 'empty'}.`);
  }
  const fourthLord = c.lord(4), tenthLord = c.lord(10);
  if (fourthLord !== 'Jupiter' && kendras.includes(c.house(fourthLord, 'Jupiter')) && strongLagnaLord) {
    add('Kahala (Parashara)', `H4 lord ${c.placement(fourthLord)} and ${c.placement('Jupiter')} are in mutual kendras. Lagna lord ${lagnaLord} meets its Shadbala minimum.`);
  } else if (fourthLord !== tenthLord && c.dignified(fourthLord) && c.signs[fourthLord] === c.signs[tenthLord]) {
    add('Kahala (Parashara)', `H4 lord ${c.placement(fourthLord)} is in own or exaltation sign and joined by H10 lord ${tenthLord}.`);
  }
}

function additionalClassicalYogas(model, c, add) {
  const lagnaLord=c.lord(1), ninthLord=c.lord(9), tenthLord=c.lord(10);
  const strong=planet=>{
    const row=c.bala.get(planet);
    return Number.isFinite(row?.rupas) && row.minimum>0 && row.rupas>=row.minimum;
  };
  const sameOrAspect=(a,b)=>c.signs[a]===c.signs[b] || c.aspect(a,b);
  const joinedBenefics=[7,9,10].flatMap(h=>{
    const planets=c.occupants([h],'Ascendant',classical).filter(c.isBenefic);
    return planets.length>=2 ? [`H${h}: ${planets.join(', ')}`] : [];
  });
  if ((c.state(lagnaLord)==='Exalted' && kendras.includes(c.house(lagnaLord)) && c.aspect('Jupiter',lagnaLord)) || joinedBenefics.length) {
    add('Chamara', joinedBenefics.length ? `At least two benefics share an eligible house. ${joinedBenefics.join('; ')}.` : `Exalted Lagna lord ${c.placement(lagnaLord)} receives Jupiter's full aspect.`);
  }
  const fifthLord=c.lord(5),sixthLord=c.lord(6);
  if (strong(lagnaLord) && fifthLord!==sixthLord && kendras.includes(c.house(fifthLord,sixthLord))) {
    add('Shankha', `H5 lord ${c.placement(fifthLord)} and H6 lord ${c.placement(sixthLord)} are in mutual kendras. Lagna lord ${lagnaLord} meets its Shadbala minimum.`);
  } else if (strong(ninthLord) && c.signs[lagnaLord]===c.signs[tenthLord] && c.signs[lagnaLord]%3===0) {
    add('Shankha', `Lagna lord ${lagnaLord} and H10 lord ${tenthLord} share movable ${SIGNS[c.signs[lagnaLord]]}. H9 lord ${ninthLord} meets its Shadbala minimum.`);
  }
  const bheriOccupants=[1,2,7,12].every(h=>c.occupants([h],'Ascendant',classical).length);
  const bheriPlanets=[...new Set(['Jupiter','Venus',lagnaLord])];
  if (strong(ninthLord) && (bheriOccupants || bheriPlanets.every(a=>bheriPlanets.every(b=>kendras.includes(c.house(a,b)))))) {
    add('Bheri', `${bheriOccupants ? 'Classical planets occupy H1, H2, H7 and H12' : 'Jupiter, Venus and Lagna lord occupy mutual kendras'}. H9 lord ${ninthLord} meets its Shadbala minimum.`);
  }
  const mridanga=classical.filter(p=>c.dignified(p) && anglesAndTrines.includes(c.house(p)));
  if (strong(lagnaLord) && mridanga.length) add('Mridanga', `Own-sign or exalted planets in kendras or trines: ${mridanga.map(p=>c.placement(p)).join(', ')}. Lagna lord ${lagnaLord} meets its Shadbala minimum.`);
  const seventhLord=c.lord(7);
  if (c.state(seventhLord)==='Exalted' && c.house(seventhLord)===10 && c.signs[ninthLord]===c.signs[tenthLord]) {
    add('Srinatha', `Exalted H7 lord ${c.placement(seventhLord)}. H9 lord ${ninthLord} and H10 lord ${tenthLord} share ${SIGNS[c.signs[ninthLord]]}.`);
  }
  if ([2,5].includes(c.house('Jupiter')) && ['Mercury','Venus'].every(p=>sameOrAspect(p,'Jupiter'))) {
    add('Kalanidhi', `${c.placement('Jupiter')} has conjunction or full aspect from both Mercury and Venus.`);
  }
  const dispositor=LORDS[c.signs[lagnaLord]];
  const chain=[lagnaLord,dispositor,LORDS[c.signs[dispositor]],LORDS[model.vargas[9].signs[dispositor]]];
  if (chain.every(p=>anglesAndTrines.includes(c.house(p)) || c.state(p)==='Exalted')) {
    add('Kalpadruma (Parijata)', `Lagna lord, its D-1 dispositor, and that planet's D-1/D-9 dispositors: ${chain.join(' → ')}. Each occupies a D-1 kendra, trine or exaltation sign.`);
  }
  const moonCompanions=c.occupants([c.house('Moon')],'Ascendant',classical).filter(p=>p!=='Moon'&&c.isBenefic(p));
  if (c.signs.Ascendant%3===1 && kendras.includes(c.house('Venus')) && trines.includes(c.house('Moon')) && moonCompanions.length && c.house('Saturn')===10) {
    add('Kusuma', `Fixed Lagna, angular Venus, Moon in a trine joined by ${moonCompanions.join(', ')}, and Saturn in H10.`);
  }
  const occupiedBy=(h,benefic,check=()=>true)=>c.occupants([h],'Ascendant',classical).some(p=>c.isBenefic(p)===benefic&&check(p));
  if ([1,9].every(h=>occupiedBy(h,true)) && c.occupants([5],'Ascendant',classical).length && [4,8].every(h=>occupiedBy(h,false))) {
    add('Matsya', 'Benefics occupy H1 and H9; classical planets occupy H5; malefics occupy H4 and H8.');
  }
  const friendly=p=>c.dignified(p)||naturalRelation(p,LORDS[c.signs[p]])>0;
  if ([5,6,7].every(h=>occupiedBy(h,true,friendly)) && [1,3,11].every(h=>occupiedBy(h,false,c.dignified))) {
    add('Kurma', 'Dignified or friendly-sign benefics occupy H5/H6/H7; own-sign or exalted malefics occupy H1/H3/H11.');
  }
}

function solarAndLunarYogas(c, add) {
  for (const [from, label, names] of [
    ['Sun', 'Sun', ['Vesi', 'Vasi', 'Ubhayachari']],
    ['Moon', 'Moon', ['Sunapha', 'Anapha', 'Durudhara']],
  ]) {
    const second = c.occupants([2], from, visible), twelfth = c.occupants([12], from, visible);
    if (second.length || twelfth.length) {
      const index = second.length && twelfth.length ? 2 : second.length ? 0 : 1;
      const placements = [...second, ...twelfth].map(p => c.placement(p, from)).join(', ');
      add(names[index], `${placements} from the ${label}.`);
    } else if (from === 'Moon') {
      const angular = c.occupants(kendras, 'Ascendant', [...visible, 'Sun']);
      const companions = c.occupants(kendras, 'Moon', visible);
      const protections = [angular.length ? `other planets angular from Lagna (${angular.join(', ')})` : '', companions.length ? `planets conjunct or angular from Moon (${companions.join(', ')})` : ''].filter(Boolean);
      add('Kemadruma', `No eligible planets in H2 or H12 from Moon.${protections.length ? ` Cancellation checks: ${protections.join(' and ')}.` : ''}`, protections.length ? 'Cancellation indicated' : 'Formed by tested rule');
    }
  }
  if (c.signs.Sun === c.signs.Mercury) add('Budhaditya (Nipuna)', `Sun and Mercury share ${SIGNS[c.signs.Sun]} (H${c.house('Sun')}). See Mercury's solar separation below.`);
  if (c.signs.Moon === c.signs.Mars) add('Chandra Mangala', `Moon and Mars share ${SIGNS[c.signs.Moon]} (H${c.house('Moon')}).`);
  const guruMangala = c.house('Mars', 'Jupiter');
  if ([1, 7].includes(guruMangala)) add('Guru Mangala', `${c.placement('Jupiter')} and ${c.placement('Mars')} are ${guruMangala === 1 ? 'conjunct by sign' : 'opposite by sign'}.`);
  if (dusthanas.includes(c.house('Jupiter', 'Moon'))) {
    add('Shakata (Moon/Jupiter)', `Jupiter is H${c.house('Jupiter', 'Moon')} from Moon.`, 'Placement rule');
  }

  const flanks = [c.occupants([12]), c.occupants([2])];
  for (const [name, benefic] of [['Shubha Kartari', true], ['Papa Kartari', false]]) {
    if (flanks.every(side => side.length && side.every(p => c.isBenefic(p) === benefic))) {
      add(name, `Lagna is flanked by ${benefic ? 'benefics' : 'malefics'}. H12: ${flanks[0].join(', ')}. H2: ${flanks[1].join(', ')}.`);
    }
  }
}

function lordshipYogas(c, add) {
  const exchange = (a, b) => c.lord(a) !== c.lord(b) && c.house(c.lord(a)) === b && c.house(c.lord(b)) === a;
  function links(pairs, requireAngularConjunction = false) {
    const found = new Map();
    for (const [a, b] of pairs) {
      const p = c.lord(a), q = c.lord(b);
      if (a === b || p === q) continue;
      let condition = '';
      if (exchange(a, b)) condition = 'exchange';
      else if (c.signs[p] === c.signs[q]) {
        if (!requireAngularConjunction || anglesAndTrines.includes(c.house(p))) condition = 'conjunction';
      } else if (c.aspect(p, q) && c.aspect(q, p)) condition = 'mutual full aspect';
      if (!condition) continue;
      const key = [p, q].sort().join('/') + '/' + condition;
      if (!found.has(key)) found.set(key, {label: `${c.placement(p)} + ${c.placement(q)} (${condition})`, houses: new Set()});
      found.get(key).houses.add([a, b].sort((x,y) => x-y).map(h => 'H' + h).join('/'));
    }
    return [...found.values()].map(({label, houses}) => `${label}. Lords of ${[...houses].join(', ')}.`);
  }

  for (let a = 1; a < 12; a++) for (let b = a + 1; b <= 12; b++) {
    if (!exchange(a, b)) continue;
    const variant = [a, b].some(h => dusthanas.includes(h)) ? 'Dainya' : [a,b].includes(3) ? 'Khala' : 'Maha';
    add(`Parivartana (${variant})`, `H${a} lord ${c.placement(c.lord(a))} exchanges signs with H${b} lord ${c.placement(c.lord(b))}.`);
  }
  const rajaPairs = kendras.flatMap(a => trines.map(b => [a, b]));
  for (const evidence of links(rajaPairs.filter(([a,b]) => a !== 10 || b !== 9), true)) add('Raja yoga (angle/trine lords)', evidence);
  for (const evidence of links([[10, 9]], true)) add('Dharma-Karmadhipati', evidence);
  for (const evidence of links([[2, 11], [2, 5], [2, 9], [5, 9], [5, 11], [9, 11]])) add('Dhana yoga (lord link)', evidence);

  for (const a of [4, 7, 10]) for (const b of [5, 9]) {
    if (c.lord(a) === c.lord(b)) add('Yogakaraka', `${c.placement(c.lord(a))} owns both angular H${a} and trinal H${b}.`, 'Lordship');
  }
  if (exchange(2, 9) && anglesAndTrines.includes(c.house(c.lord(1)))) {
    add('Khadga', `H2 and H9 lords exchange signs. Lagna lord ${c.placement(c.lord(1))} is in an angle or trine.`);
  }

  for (const [h, name] of [[6, 'Harsha'], [8, 'Sarala'], [12, 'Vimala']]) {
    const planet = c.lord(h), occupied = c.house(planet);
    if (dusthanas.includes(occupied)) {
      add(occupied === h ? `${name} (own dusthana)` : `${name} (Viparita Raja pattern)`, `H${h} lord ${c.placement(planet)} is in ${occupied === h ? 'its own dusthana' : 'another dusthana'}.`);
    }
  }

  for (const planet of classical.filter(p => c.state(p) === 'Debilitated')) {
    const fallLord = LORDS[c.signs[planet]], exaltLord = LORDS[EXALTATION_SIGNS[planet]];
    const evidence = [...new Set([fallLord, exaltLord])].filter(p => c.angles(p).length).map(p => {
      const role = p === fallLord && p === exaltLord ? 'lord of both signs' : p === fallLord ? 'lord of debilitation sign' : 'lord of exaltation sign';
      return `${p}, ${role}, is ${c.angles(p).join(' and ')}`;
    });
    if (fallLord !== exaltLord && kendras.includes(c.house(fallLord, exaltLord))) evidence.push(`${fallLord} and ${exaltLord} in mutual kendras`);
    if (evidence.length) add('Neecha Bhanga', `${c.placement(planet)} is debilitated. ${evidence.join('. ')}.`, 'Cancellation indicated');
  }
}

export function natalYogaFindings(model, c = yogaContext(model)) {
  const results = [];
  const add = (name, evidence, status = 'Formed') => results.push({name, status, evidence});
  principalYogas(c, add);
  additionalClassicalYogas(model, c, add);
  solarAndLunarYogas(c, add);
  lordshipYogas(c, add);
  return results.concat(nabhasaYogas(classical, c.signs, c.house, c.isBenefic));
}

export function natalYogaSummary(model, findings = natalYogaFindings(model)) {
  // Several references or lord-pairs may form the same named yoga. Count a
  // name once and keep conditional placements/cancellations out of that total.
  const groups=new Map();
  for (const row of findings) {
    const name=row.name.startsWith('Lakshmi (')?'Lakshmi'
      :row.name==='Chandra Adhi'||row.name==='Lagna Adhi'?'Adhi'
      :row.name.startsWith('Parivartana (')?'Parivartana':row.name;
    if (!groups.has(name)) groups.set(name,[]);
    groups.get(name).push(row);
  }
  const grouped=[...groups].map(([name,rows])=>({name,rows}));
  const isFormed=row=>row.status==='Formed'||row.status==='Formed by tested rule';
  const formed=grouped.filter(group=>group.rows.some(isFormed));
  const cancellations=grouped.filter(group=>!group.rows.some(isFormed)&&group.rows.some(row=>row.status==='Cancellation indicated'));
  const conditional=grouped.filter(group=>!group.rows.some(isFormed)&&!cancellations.includes(group)&&group.rows.some(row=>row.status!=='Absent'));
  const absent=grouped.filter(group=>group.rows.every(row=>row.status==='Absent'));
  const pancha=MAHAPURUSHA_YOGAS.map(yoga=>({...yoga,...findings.find(row=>row.name===`${yoga.name} · Mahapurusha`),title:yoga.name}));
  const principal=['Gajakesari','Vasumati (Vasumat)'].map(name=>findings.find(row=>row.name===name));
  return {findings,formed,conditional,cancellations,absent,pancha,principal,formedCount:formed.length,mahapurushaCount:pancha.filter(isFormed).length};
}

function strengthText(value, row) {
  if (!Number.isFinite(value)) return 'Unavailable';
  return `${value.toFixed(2)}${row.source?.startsWith('JHora') ? ' [supplied/mixed]' : ''}`;
}

export function natalYogaSections(model) {
  const c = yogaContext(model), navamsa = model.vargas[9].signs;
  const summary=natalYogaSummary(model,natalYogaFindings(model,c));
  const ayanamsa = calculationLabel('ayanamsa', model.calculation.ayanamsa);
  return [{
    id: 'natal-yogas', title: 'Natal yogas and formation evidence', compact: true,
    paragraphs: [
      `${model.profile?.name || 'This person'}: ${summary.formedCount} distinct yogas formed by the tested rules, including ${summary.mahapurushaCount} of the five Pancha Mahapurusha yogas. ${summary.conditional.length} other named patterns or qualified cases; ${summary.cancellations.length} cancellation checks. Repeated references and lord-pairs count once per yoga name.`,
      `Pancha Mahapurusha: ${summary.pancha.map(row=>`${row.title} (${row.planet}) — ${row.status}`).join('; ')}.`,
      `${ayanamsa} D-1 Rasi, whole-sign houses. H refers to houses from Lagna unless another reference is named. D-1 sign source: ${model.vargas[1].source}.`,
      ...(Object.keys(model.overrides.longitudes || {}).length ? ['This chart uses supplied longitudes where available.'] : []),
      'Pancha Mahapurusha is tested from Lagna, with Moon-only cases labeled separately. Gajakesari uses the stated Lagna-or-Moon reference variant with benefic support and condition checks. Vasumati and Adhi use Mercury, Jupiter and Venus. Mercury joined by a malefic makes the trio a placement-only result. The Moon counts as bright beyond 90 degrees from the Sun. Solar, lunar flank and Nabhasa rules exclude the nodes.',
      'Rules requiring a strong house lord use the planet\'s stated Shadbala minimum. Conditional placements, Moon-only Mahapurusha variants, lordship indicators and cancellation checks are listed separately from the formed-yoga count. The count describes combinations, not a strength score or guaranteed outcome.',
      'Rules: Brihat Parashara Hora Shastra 34-38 and 75; Phaladeepika 6 and 7; P.V.R. Narasimha Rao, Vedic Astrology: An Integrated Approach, chapter 11.',
    ],
    columns: ['Yoga', 'Result', 'Natal chart evidence'],
    rows: [...summary.formed,...summary.conditional,...summary.cancellations,...summary.absent].flatMap(group=>group.rows.map(row=>[row.name,row.status,row.evidence])),
  }, {
    id:'natal-yoga-pancha',title:`Pancha Mahapurusha Yogas · ${summary.mahapurushaCount} of 5 formed`,compact:true,
    paragraphs:['These five checks use the natal Lagna. A Moon-only variant has a separate label and is excluded from the five-yoga total.'],
    columns:['Mahapurusha yoga','Planet','Result','Chart evidence'],
    rows:summary.pancha.map(row=>[row.title,row.planet,row.status,row.evidence]),
  }, {
    id: 'natal-yoga-strengths', title: 'Planetary strength and dignity for yoga review', compact: true,
    paragraphs: [
      `D-9 sign source: ${model.vargas[9].source}. Use Shadbala and Vimsopaka alongside the chart evidence to assess the planets involved.`,
      'Shadbala shows rupas and the required minimum. Vimsopaka shows Shodasavarga out of 20. Solar separation is measured from the natal longitudes. Vargottama means the same sign in D-1 and D-9.',
    ],
    columns: ['Planet', 'D-1 sign / house', 'D-9 sign', 'Shadbala / required', 'Vimsopaka / 20', 'Placement and condition'],
    rows: PLANETS.map(planet => {
      const bala = c.bala.get(planet), vim = c.vimsopaka.get(planet), solar = c.combust[planet];
      const condition = [
        c.state(planet) !== '—' ? 'D-1 ' + c.state(planet) : '',
        ...(['Exalted', 'Own sign', 'Debilitated'].includes(dignity(planet, navamsa[planet])) ? ['D-9 ' + dignity(planet, navamsa[planet])] : []),
        c.signs[planet] === navamsa[planet] ? 'Vargottama' : '',
        model.planets[planet].retrograde ? 'Retrograde' : '',
        ...(Object.hasOwn(combustionLimits, planet) ? [solar ? `${solar.isCombust ? 'Combust' : 'Solar separation'} ${solar.separation.toFixed(2)}°` : 'Combustion unresolved'] : []),
      ].filter(Boolean);
      const shadbala = bala && Number.isFinite(bala.rupas) ? `${strengthText(bala.rupas, bala)} / ${bala.minimum?.toFixed(2) ?? 'Unavailable'}` : 'Unavailable';
      return [planet, `${SIGNS[c.signs[planet]]} / H${c.house(planet)}`, SIGNS[navamsa[planet]], shadbala, strengthText(vim?.shodasavarga, vim), condition.join(', ') || 'Ordinary'];
    }),
  }];
}
