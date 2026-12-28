import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

// Build the current workspace, including recent local website changes. Never merge
// over uncommitted work or package private environment files / signing material.
await import('./build.mjs');
const bundle=await readFile('dist/app.js');
const androidVersion=(await readFile('android/app/build.gradle','utf8')).match(/versionName\s+'([^']+)'/)?.[1];
if(!androidVersion)throw new Error('The Android release version is missing.');
const google=JSON.parse(await readFile('dist/android-auth.json','utf8'));
const build={app:'Ascreports',androidVersion,builtAt:new Date().toISOString(),
 gitCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 includesWorkspaceChanges:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),
 bundleSHA256:createHash('sha256').update(bundle).digest('hex'),
 runtime:'Bundled Android WebView',startPath:'/native/index.html?app=android',
 googleSignIn:{implementation:'Android Credential Manager + Clerk',configured:!!google.googleWebClientId,configurationURL:'https://ascreports.vercel.app/android-auth.json'}};
await writeFile('dist/native-build.json',JSON.stringify(build,null,2)+'\n');
console.log('Android assets prepared from the latest workspace · '+build.bundleSHA256.slice(0,12));
