import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

// Build the current workspace, including recent local website changes. Never merge
// over uncommitted work or package private environment files / signing material.
await import('./build.mjs');
const bundle=await readFile('dist/app.js');
const build={app:'Ascreports',androidVersion:'2.0.0',builtAt:new Date().toISOString(),
 gitCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 includesWorkspaceChanges:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),
 bundleSHA256:createHash('sha256').update(bundle).digest('hex'),
 runtime:'Bundled Android WebView',startPath:'/native/index.html?app=android'};
await writeFile('dist/native-build.json',JSON.stringify(build,null,2)+'\n');
console.log('Android assets prepared from the latest workspace · '+build.bundleSHA256.slice(0,12));
