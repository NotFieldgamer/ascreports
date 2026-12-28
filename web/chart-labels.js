import {ABBR, chartPlanetStatus, norm, POINTS, SIGN_SHORT} from './engine.js';

const northCenters = [[200,111],[110,61],[61,110],[110,200],[61,290],[110,339],[200,290],[290,339],[339,290],[290,200],[339,110],[290,61]];
const southCells = [[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]];
const ink = {
  Ascendant:'#383b81', Sun:'#93420f', Moon:'#365488', Mars:'#a02f31', Mercury:'#146145',
  Jupiter:'#79500c', Venus:'#863763', Saturn:'#5b4582', Rahu:'#155c68', Ketu:'#674834',
};

function rows(planets, capacities, x, y, columnGap, rowGap) {
  let next = 0;
  return capacities.flatMap((capacity, row) => {
    const line = planets.slice(next, next + capacity);
    next += line.length;
    return line.map((planet, col) => ({planet, x:x + (col - (line.length - 1) / 2) * columnGap, y:y + row * rowGap}));
  });
}

function southHouse(planets, index) {
  const [col,row] = southCells[index];
  const x = 20 + col * 90, y = 20 + row * 90;
  const columns = planets.length > 6 ? 3 : 2;
  const size = planets.length > 6 ? 13.5 : planets.length > 4 ? 17 : 19;
  const count = Math.ceil(planets.length / columns);
  const baseline = count === 4 ? 33 : count === 3 ? 37 : 42;
  const step = count === 4 ? 17 : count === 3 ? 21 : 24;
  return {cell:{x,y}, sign:{x:x+8,y:y+14,align:'start'}, labels:rows(planets,Array(count).fill(columns),x+45,y+baseline,columns===3?30:43,step), size};
}

function northHouse(planets, index) {
  const [x,y] = northCenters[index];
  if (index % 3 === 0) {
    const size = planets.length > 6 ? 16 : planets.length > 4 ? 19 : 21;
    const count = Math.ceil(planets.length / 3), step = planets.length > 6 ? 20 : 24;
    return {sign:{x,y:y-52,align:'middle'}, labels:rows(planets,Array(count).fill(3),x,y+7-(count-1)*step/2,planets.length>6?37:46,step), size};
  }

  if ([1,5,7,11].includes(index)) {
    const bottom = index === 5 || index === 7;
    const crowded = planets.length > 4;
    const size = crowded ? 13.5 : planets.length > 2 ? 18 : 20;
    const labels = crowded ? rows(planets,[4,3,2,1],x,46,31,16)
      : rows(planets,[2,2],x,planets.length <= 2 ? 61 : 49,42,21);
    return {sign:{x,y:bottom?374:34,align:'middle'}, labels:bottom?labels.map(l=>({...l,y:400-l.y+size*.65})):labels, size};
  }

  const right = index === 8 || index === 10;
  const count = planets.length;
  const size = count > 4 ? 14 : count > 2 ? 17 : 20;
  // The wider columns sit near the outside of the triangular house.
  const columns = count > 4 ? [[37,5],[65,4],[88,1]] : count > 2 ? [[37,2],[73,2]] : [[60,2]];
  let next = 0;
  const mirror = value => right ? 400 - value : value;
  const labels = columns.flatMap(([column,capacity]) => {
    const line = planets.slice(next,next+capacity);
    next += line.length;
    return line.map((planet,row) => ({planet,x:mirror(column),y:y+size*.33+(row-(line.length-1)/2)*(count>4?17:24)}));
  });
  return {sign:{x:mirror(33),y:y-54,align:'middle'}, labels, size};
}

export function chartHouses(chart, style, reference = 'Ascendant') {
  const base = chart.signs[reference] ?? chart.signs.Ascendant;
  const south = style === 'south';
  return Array.from({length:12}, (_, index) => {
    const sign = south ? index : norm(base + index,12);
    const planets = POINTS.filter(planet => chart.signs[planet] === sign);
    const house = south ? southHouse(planets,index) : northHouse(planets,index);
    return {...house, highlighted:sign===base, sign:{...house.sign,text:south?SIGN_SHORT[sign]:String(sign+1)},
      labels:house.labels.map(({planet,...position}) => ({...position, text:ABBR[planet], color:ink[planet], status:chartPlanetStatus(chart,planet).code}))};
  });
}
