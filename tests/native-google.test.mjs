import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveGoogleClientId,completeGoogleClerkSignIn,validGoogleClientId} from '../web/native-google.js';
import {createNativeChannel} from '../web/native-channel.js';
import {publicConfig} from '../scripts/public-config.mjs';
import {normalizeClerkUser,clerkAccessToken} from '../web/auth-identity.js';
const client='1234567890-web_client.apps.googleusercontent.com';
const key='pk_test_'+Buffer.from('clerk.example.com$').toString('base64');

test('only a public Google client ID can enter a browser/Android configuration',()=>{
 assert.equal(publicConfig({PUBLIC_GOOGLE_WEB_CLIENT_ID:client,GOOGLE_CLIENT_SECRET:'do-not-bundle'}).googleWebClientId,client);
 assert.ok(!JSON.stringify(publicConfig({PUBLIC_GOOGLE_WEB_CLIENT_ID:client,GOOGLE_CLIENT_SECRET:'do-not-bundle'})).includes('do-not-bundle'));
 for(const invalid of ['secret-value','https://example.com',client+'.evil.example']){
  assert.equal(validGoogleClientId(invalid),false);assert.throws(()=>publicConfig({PUBLIC_GOOGLE_WEB_CLIENT_ID:invalid}),/public Google OAuth/);
 }
});
test('a configured public client ID avoids a network dependency during native sign-in',async()=>{
 assert.equal(await resolveGoogleClientId({googleWebClientId:client},{fetch:()=>assert.fail('must not fetch')}),client);
});
test('remote Google setup is accepted only for the same Clerk instance',async()=>{
 let options;
 const fetch=async(url,opts)=>{assert.equal(url,'https://ascreports.vercel.app/android-auth.json');options=opts;return {ok:true,json:async()=>({schemaVersion:1,clerkDomain:'clerk.example.com',googleWebClientId:client})};};
 assert.equal(await resolveGoogleClientId({clerkKey:key},{fetch}),client);
 assert.equal(options.credentials,'omit');assert.equal(options.cache,'no-store');
 await assert.rejects(resolveGoogleClientId({clerkKey:key},{fetch:async()=>({ok:true,json:async()=>({schemaVersion:1,clerkDomain:'other.example.com',googleWebClientId:client})})}),/awaiting/);
});
test('missing or unreachable OAuth setup fails clearly without inventing a client',async()=>{
 await assert.rejects(resolveGoogleClientId({clerkKey:key},{fetch:async()=>{throw new Error('offline');}}),{code:'GOOGLE_SETUP_REQUIRED'});
});
test('Google credentials reach Clerk and are cleared before the session callback',async()=>{
 const credential={token:'synthetic-google-credential'},seen=[],flow={status:'complete'};
 const urls={signInUrl:'/native/index.html?auth=signin',signUpUrl:'/native/index.html?auth=signup'};
 const clerk={authenticateWithGoogleOneTap:async value=>{seen.push(value.token);return flow;},handleGoogleOneTapCallback:async(value,opts)=>{assert.equal(value,flow);assert.equal(opts,urls);assert.equal(credential.token,'');}};
 await completeGoogleClerkSignIn(clerk,credential,urls);assert.deepEqual(seen,['synthetic-google-credential']);assert.equal(credential.token,'');
});
test('a native Google response cannot replace an existing active Clerk user',async()=>{
 const credential={token:'must-be-cleared'},clerk={user:{id:'user_other'},session:{status:'active'},authenticateWithGoogleOneTap:()=>assert.fail('must not switch')};
 await assert.rejects(completeGoogleClerkSignIn(clerk,credential,{}),/could not complete/);assert.equal(credential.token,'');
});
test('Google or Clerk rejection never includes an authentication request in the displayed error',async()=>{
 const credential={token:'private-token'},clerk={authenticateWithGoogleOneTap:async()=>{throw new Error('request token=private-token');},handleGoogleOneTapCallback:async()=>assert.fail('must not finalize')};
 await assert.rejects(completeGoogleClerkSignIn(clerk,credential,{}),error=>!error.message.includes('private-token'));
 assert.equal(credential.token,'');
});
test('Google and file messages share a channel without consuming each other’s responses',async()=>{
 const sent=[],bridge={postMessage:raw=>sent.push(JSON.parse(raw))},channel=createNativeChannel(bridge);
 const file=channel.request({id:'file',type:'finish'}),google=channel.request({id:'google',type:'google-sign-in'});
 bridge.onmessage({data:JSON.stringify({id:'google',status:'google-token',token:'fixture'})});
 bridge.onmessage({data:JSON.stringify({id:'unknown',status:'saved'})});
 bridge.onmessage({data:JSON.stringify({id:'file',status:'saved'})});
 assert.equal((await google).token,'fixture');assert.equal((await file).status,'saved');assert.equal(sent.length,2);
});
test('Supabase receives the resulting Clerk session token, never the Google credential',async()=>{
 const credential={token:'google-provider-token'};
 const clerk={authenticateWithGoogleOneTap:async value=>{assert.deepEqual(value,{token:'google-provider-token'});return {status:'complete'};},
  handleGoogleOneTapCallback:async()=>{clerk.user={id:'user_existingChartOwner',primaryEmailAddress:{emailAddress:'owner@example.com'}};clerk.session={id:'sess_nativeGoogle',status:'active',getToken:async()=> 'clerk-token-for-supabase'};}};
 await completeGoogleClerkSignIn(clerk,credential,{});
 const user=normalizeClerkUser(clerk.user,clerk.session);
 assert.equal(user.id,'user_existingChartOwner');
 assert.equal(await clerkAccessToken(clerk,user.id,user.sessionId),'clerk-token-for-supabase');
 assert.equal(credential.token,'');
});
