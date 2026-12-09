import {readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
for(const directory of ['web','scripts','tests'])for(const file of await readdir(directory)){if(!/\.(js|mjs)$/.test(file))continue;const r=spawnSync(process.execPath,['--check',directory+'/'+file],{stdio:'inherit'});if(r.status)process.exit(r.status);}
console.log('All JavaScript syntax checks passed.');
