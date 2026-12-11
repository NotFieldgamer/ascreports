import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const epochs=['0001-06-03','1000-06-03','1801-03-04','1900-02-28','1924-02-29','1950-06-01','1975-11-16','1992-08-15','2000-01-01','2026-12-11','2055-07-19','2100-11-16','2401-06-09','9998-06-03'];
const locations=[[51.5,-0.12],[-33.87,151.21],[28.61,77.21],[-0.18,-78.47]],cases=[];
for(let i=0;i<epochs.length;i++){
 const date=epochs[i]+'T12:34:56Z',jd=Date.parse(date)/86400000+2440587.5,[lat,lon]=locations[i%locations.length];
 const output=spawnSync(process.env.SWISS_ORACLE||'test-output/SwissOracle.exe',[String(jd),'338',String(lat),String(lon)],{encoding:'utf8'});
 if(output.status)throw Error(output.stderr||output.stdout);
 const rows=Object.fromEntries(output.stdout.trim().split(/\r?\n/).map(l=>{const [key,...v]=l.split(',');return[key,v]}));
 cases.push({date,lat,lon,deltaTSeconds:+rows.version[2],ayanamsa:+rows.Spica[0]-180,lahiri:+rows.Aya1[0],kp:+rows.Aya5[0],tropicalAscendant:+rows.Ascendant[0],positions:Object.fromEntries(['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','TrueNode','MeanNode'].map(p=>[p,{longitude:+rows[p][0],latitude:+rows[p][1],speed:+rows[p][3]}]))});
}
writeFileSync('tests/fixtures/swiss-native.json',JSON.stringify({oracle:'Installed JHora Swiss Ephemeris 2.02.01, DE431; synthetic epochs and public city coordinates. No personal charts.',flags:'SWIEPH | SPEED | TRUEPOS | NONUT',cases},null,2)+'\n');console.log('Native oracle fixtures generated:',cases.length);
