import {norm} from './engine.js';

const angular = [1, 4, 7, 10];
const circle = (start, length) => Array.from({length}, (_, i) => norm(start - 1 + i, 12) + 1);
const spread = houses => `The seven classical planets occupy ${houses.map(h => 'H' + h).join(', ')} from Lagna.`;
const sankhya = ['Gola', 'Yuga', 'Shula', 'Kedara', 'Pasha', 'Dama', 'Veena'];

export function nabhasaYogas(planets, signs, house, isBenefic) {
  const results = [];
  const add = (name, evidence) => results.push({name: `${name} (Nabhasa)`, status: 'Formed', evidence});
  const occupied = new Set(planets.map(planet => house(planet)));
  const exact = houses => occupied.size === houses.length && houses.every(h => occupied.has(h));
  const matchesShape = (name, houses) => { if (exact(houses)) add(name, spread(houses)); };

  const modality = signs[planets[0]] % 3;
  if (planets.every(planet => signs[planet] % 3 === modality)) {
    add(['Rajju', 'Musala', 'Nala'][modality], `All seven classical planets are in ${['movable', 'fixed', 'dual'][modality]} signs.`);
  }

  for (const [name, benefic] of [['Mala', true], ['Sarpa', false]]) {
    const inAngles = planets.filter(p => angular.includes(house(p)));
    const matching = new Set(inAngles.filter(p => isBenefic(p) === benefic).map(p => house(p)));
    if (matching.size >= 3) {
      const type = benefic ? 'Benefics' : 'Malefics';
      const mixed = inAngles.some(p => isBenefic(p) !== benefic) ? ' Other planets also occupy angles.' : '';
      add(name, `${type} occupy ${[...matching].sort((a,b) => a-b).map(h => 'H' + h).join(', ')} from Lagna.${mixed}`);
    }
  }

  for (const [index, h] of angular.entries()) matchesShape('Gada', [h, angular[(index + 1) % 4]]);
  matchesShape('Shakata', [1, 7]);
  matchesShape('Vihanga', [4, 10]);
  matchesShape('Shringataka', [1, 5, 9]);
  for (const start of [2, 3, 4]) matchesShape('Hala', [start, start + 4, start + 8]);
  if (exact(angular)) {
    add('Kamala', spread(angular));
    const horizontal = p => [1, 7].includes(house(p));
    if (planets.every(p => isBenefic(p) === horizontal(p))) add('Vajra', 'Benefics in H1/H7 and malefics in H4/H10.');
    if (planets.every(p => isBenefic(p) !== horizontal(p))) add('Yava', 'Malefics in H1/H7 and benefics in H4/H10.');
  }
  for (const houses of [[2, 5, 8, 11], [3, 6, 9, 12]]) matchesShape('Vapi', houses);

  const fourHouses = ['Yupa', 'Shara', 'Shakti', 'Danda'];
  const sevenHouses = ['Nauka', 'Kuta', 'Chatra', 'Chapa'];
  for (const [index, start] of angular.entries()) {
    matchesShape(fourHouses[index], circle(start, 4));
    matchesShape(sevenHouses[index], circle(start, 7));
  }
  for (let start = 1; start <= 12; start++) {
    if (!angular.includes(start)) matchesShape('Ardha Chandra', circle(start, 7));
  }
  matchesShape('Chakra', [1, 3, 5, 7, 9, 11]);
  matchesShape('Samudra', [2, 4, 6, 8, 10, 12]);

  if (!results.length) add(sankhya[occupied.size - 1], spread([...occupied].sort((a,b) => a-b)));
  return results;
}
