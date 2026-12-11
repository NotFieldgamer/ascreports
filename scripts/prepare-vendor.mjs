import { copyFile, mkdir } from 'node:fs/promises';
await mkdir('dist/vendor',{recursive:true});
for (const [from,to] of [
  ['node_modules/astronomy-engine/astronomy.browser.min.js','astronomy.min.js'],
  ['node_modules/jspdf/dist/jspdf.umd.min.js','jspdf.min.js'],
  ['node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js','autotable.min.js'],
  ['node_modules/jspdf/LICENSE','jspdf-LICENSE.txt'],
  ['node_modules/astronomia/LICENSE','astronomia-LICENSE.txt'],
  ['node_modules/jspdf-autotable/LICENSE.txt','autotable-LICENSE.txt']
]) { await copyFile(from,'dist/vendor/'+to); }
console.log('Self-contained browser assets prepared.');
