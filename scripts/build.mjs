import {publicConfig} from './public-config.mjs';
import {clerkFrontendDomain} from '../web/auth-identity.js';
import {build} from 'esbuild';
import {copyFile,mkdir,readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
try{process.loadEnvFile('.env.local');}catch(error){if(error.code!=='ENOENT')throw error;}
const publicSettings=publicConfig(process.env),{clerkKey,supabaseUrl:url,supabaseKey:key}=publicSettings;
const hash=createHash('sha256');for(const root of ['web','scripts','tests/fixtures'])for(const f of (await readdir(root,{recursive:true})).sort()){const p=join(root,f);if((await stat(p)).isFile()&&!f.startsWith('vendor'))hash.update(p).update(await readFile(p));}hash.update(await readFile('vendor/ephemeris/manifest.json'));hash.update(await readFile('vendor/swiss/wasm/swiss.wasm'));hash.update(clerkKey+url+key+(publicSettings.googleWebClientId||''));const version=hash.digest('hex').slice(0,12);
await mkdir('dist',{recursive:true});
for(const name of ['index.html','styles.css','modern.css','layout.css','clerk.css','android.css','appearance.css','calendar.css','favicon.svg','manifest.webmanifest'])await copyFile('web/'+name,'dist/'+name);
await mkdir('dist/icons',{recursive:true});for(const name of await readdir('web/icons'))await copyFile('web/icons/'+name,'dist/icons/'+name);
await mkdir('dist/fonts',{recursive:true});await copyFile('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','dist/fonts/manrope.woff2');await copyFile('node_modules/@fontsource-variable/manrope/LICENSE','dist/fonts/LICENSE.txt');
await copyFile('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2','dist/fonts/inter.woff2');
await copyFile('node_modules/@fontsource-variable/inter/LICENSE','dist/fonts/Inter-LICENSE.txt');
await import('./prepare-vendor.mjs');
await mkdir('dist/ephemeris',{recursive:true});for(const f of await readdir('vendor/ephemeris'))await copyFile('vendor/ephemeris/'+f,'dist/ephemeris/'+f);
await copyFile('vendor/swiss/wasm/swiss.wasm','dist/swiss.wasm');
await build({entryPoints:['web/app.js'],outfile:'dist/app.js',bundle:true,format:'esm',minify:true,platform:'browser',external:['node:*','module'],target:['es2022'],define:{__ASCREPORTS_CONFIG__:JSON.stringify({...publicSettings,version})},legalComments:'linked'});
await writeFile('dist/android-auth.json',JSON.stringify({schemaVersion:1,clerkDomain:clerkKey?clerkFrontendDomain(clerkKey):'',googleWebClientId:publicSettings.googleWebClientId||''})+'\n');
const sw=(await readFile('web/sw.js','utf8')).replaceAll('__APP_VERSION__',version);await writeFile('dist/sw.js',sw);
console.log('Ascreports built · '+(clerkKey?'Clerk configured'+(url?'; private database configured':'; database pending'):'local workspace; Clerk configuration pending')+' · '+version);

await import('./source-download.mjs');
const {writeAndroidAssetLinks}=await import('./android-links.mjs');
const androidCertificate=process.env.ASCREPORTS_ANDROID_CERT_SHA256??await readFile('android/release-certificate.sha256','utf8');
await writeAndroidAssetLinks(androidCertificate);
const {writeJhoraComparison}=await import('./jhora-comparison.mjs');await writeJhoraComparison('dist/verification',version);
