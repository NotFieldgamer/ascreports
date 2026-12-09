import test from 'node:test';
import assert from 'node:assert/strict';
import {clerkFrontendDomain,normalizeClerkUser,clerkAccessToken} from '../web/auth-identity.js';
const key=(domain,kind='test')=>'pk_'+kind+'_'+Buffer.from(domain+'$').toString('base64');
const user={id:'user_alice123',fullName:'Alice Example',primaryEmailAddress:{emailAddress:'alice@example.com'},privateMetadata:{secret:'not-exported'}};
const session=()=>({id:'sess_alice123',status:'active',getToken:async(...args)=>{assert.equal(args.length,0);return 'native-session-token';}});

test('Clerk publishes only a validated hostname from a publishable key',()=>{
 assert.equal(clerkFrontendDomain(key('example.clerk.accounts.dev')),'example.clerk.accounts.dev');assert.equal(clerkFrontendDomain(key('clerk.example.com','live')),'clerk.example.com');
 for(const value of ['sk_live_secret','pk_test_!broken',key('example.com/path'),key('user:pass@example.com'),key('-bad.example.com')])assert.throws(()=>clerkFrontendDomain(value));
});
test('only an active Clerk session exposes a minimal account identity',()=>{
 assert.equal(normalizeClerkUser(null,session()),null);assert.equal(normalizeClerkUser(user,null),null);assert.equal(normalizeClerkUser(user,{...session(),status:'pending'}),null);
 assert.deepEqual(normalizeClerkUser(user,session()),{id:user.id,sessionId:'sess_alice123',email:'alice@example.com',user_metadata:{display_name:'Alice Example'}});
 assert.throws(()=>normalizeClerkUser({...user,id:'wrong-id'},session()),/invalid account/);
});
test('Supabase receives the native Clerk token for the bound user and session',async()=>{
 assert.equal(await clerkAccessToken({user,session:session()},user.id,'sess_alice123'),'native-session-token');
});
test('a queued request cannot use a different account or session',async()=>{
 for(const state of [{user:{id:'user_bob456'},session:session()},{user,session:{...session(),id:'sess_other'}},{user,session:null},{user,session:{...session(),status:'pending'}}])await assert.rejects(clerkAccessToken(state,user.id,'sess_alice123'),/account changed/);
});
test('switching accounts while a token resolves cannot save the old workspace under the new account',async()=>{
 let resolve;const clerk={user,session:{...session(),getToken:()=>new Promise(r=>{resolve=r;})}};const token=clerkAccessToken(clerk,user.id,'sess_alice123');clerk.user={id:'user_bob456'};clerk.session={id:'sess_bob456'};resolve('old-token');await assert.rejects(token,/account changed/);
});
test('an expired Clerk session fails instead of falling back to anonymous access',async()=>{
 await assert.rejects(clerkAccessToken({user,session:{...session(),getToken:async()=>null}},user.id,'sess_alice123'),/expired/);
});
