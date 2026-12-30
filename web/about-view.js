import {esc} from './ui.js';

export function aboutButton(){
 return '<button type="button" class="text-btn about-button" data-action="about-app">About &amp; licences</button>';
}

export function aboutView({version=''}={}){
 return `<div class="modal-body about-app"><p class="eyebrow">ASCREPORTS${version?` · ${esc(version)}`:''}</p><p>Your personal chart studio for saved people, charts and reports.</p><h3>Licences</h3><p>Ascreports and its Swiss Ephemeris integration are distributed under the GNU Affero General Public License, version 3 or later. The corresponding source archive includes licence notices, dependencies and build instructions.</p><p><a class="btn" href="./source/ascreports-source.zip" download>Download app source (AGPL)</a></p><p class="field-help">This archive contains application code. Your saved charts, birth details, account credentials and signing keys are excluded.</p></div>`;
}
