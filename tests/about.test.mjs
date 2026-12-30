import test from 'node:test';
import assert from 'node:assert/strict';
import {authView} from '../web/account-view.js';
import {aboutButton,aboutView} from '../web/about-view.js';

test('licence and source access is available without signing in, behind About',()=>{
 const signin=authView({authMode:'signin',busy:false,user:null},true);
 assert.match(signin,/data-action="about-app"/);
 assert.doesNotMatch(signin,/source\/ascreports-source\.zip|App source code/);
 assert.match(aboutButton(),/<button type="button".*data-action="about-app"/);
 const about=aboutView({version:'2.1.0'});
 assert.match(about,/ASCREPORTS · 2\.1\.0/);
 assert.match(about,/Swiss Ephemeris/);
 assert.match(about,/href="\.\/source\/ascreports-source\.zip" download/);
 assert.match(about,/GNU Affero General Public License/);
});

test('About does not require chart data and escapes display values',()=>{
 assert.match(aboutView(),/Download app source/);
 const about=aboutView({version:'<img src=x onerror=alert(1)>'});
 assert.doesNotMatch(about,/<img/);
 assert.match(about,/&lt;img/);
});
