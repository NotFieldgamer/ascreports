import {readFile,readdir,stat,mkdir,writeFile} from 'node:fs/promises';
import {zipSync,strToU8} from 'fflate';
const files={};
async function add(path){const info=await stat(path);if(info.isDirectory()){for(const name of await readdir(path))await add(path+'/'+name);}else files['ascreports/'+path]=new Uint8Array(await readFile(path));}
// Explicit allowlist. Never include .env.local, .git, account data, downloaded
// screenshots, local oracle outputs, tokens, node_modules, or test-output.
for(const path of ['web','scripts','tests','vendor','supabase','package.json','package-lock.json','README.md','CALCULATIONS.md','MUHURAT-2027-VALIDATION.md','LICENSE','vercel.json','.vercelignore','.gitattributes','.env.example'])await add(path);
for(const path of ['android/app/src','android/app/build.gradle','android/settings.gradle','android/gradle.properties','android/README.md','android/GOOGLE_SIGN_IN_SETUP.md','android/preview.html','android/sign-release.ps1','android/release-certificate.sha256'])await add(path);
files['ascreports/SOURCE-README.txt']=strToU8('Ascreports corresponding source, AGPL-3.0-or-later.\nRun npm ci, then npm run build. No keys are needed for local charts.\nOptional Clerk and Supabase configuration is described in .env.example.\nAll scientific ephemeris assets and the pinned C/WASM engine source are included.\nThe private GitHub repository and personal chart data are not part of this download.\n');
await mkdir('dist/source',{recursive:true});await writeFile('dist/source/ascreports-source.zip',zipSync(files,{level:6}));await writeFile('dist/source/LICENSE.txt',await readFile('LICENSE'));
console.log('Application source download built from an explicit file allowlist.');
