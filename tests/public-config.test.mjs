import test from 'node:test';
import assert from 'node:assert/strict';
import {publicConfig} from '../scripts/public-config.mjs';
const token=role=>'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.fixture';
test('the browser configuration explicitly allowlists public Clerk and Supabase values',()=>{
 const config=publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co',PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',CLERK_SECRET_KEY:'must-not-be-bundled',PRIVATE_DATABASE_PASSWORD:'must-not-be-bundled',VERCEL_OIDC_TOKEN:'must-not-be-bundled'});assert.deepEqual(Object.keys(config),['clerkKey','supabaseUrl','supabaseKey']);assert.ok(!JSON.stringify(config).includes('must-not-be-bundled'));
});
test('secret and service-role keys are rejected before a browser bundle is built',()=>{
 for(const key of ['sb_secret_fixture',token('service_role')])assert.throws(()=>publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co',PUBLIC_SUPABASE_PUBLISHABLE_KEY:key}),/secret key|service-role/);
 assert.equal(publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co',PUBLIC_SUPABASE_ANON_KEY:token('anon')}).supabaseKey,token('anon'));
});
test('missing cloud configuration enables local mode while partial settings fail clearly',()=>{
 assert.deepEqual(publicConfig({}),{clerkKey:'',supabaseUrl:'',supabaseKey:''});assert.throws(()=>publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co'}),/both/);assert.throws(()=>publicConfig({PUBLIC_SUPABASE_URL:'http://example.supabase.co',PUBLIC_SUPABASE_PUBLISHABLE_KEY:'public-fixture'}),/HTTPS/);
});
test('Clerk can be configured before database setup, and secret Clerk keys are rejected',()=>{
 const key='pk_test_'+Buffer.from('clerk.example.com$').toString('base64');assert.deepEqual(publicConfig({PUBLIC_CLERK_PUBLISHABLE_KEY:key}),{clerkKey:key,supabaseUrl:'',supabaseKey:''});assert.throws(()=>publicConfig({PUBLIC_CLERK_PUBLISHABLE_KEY:'sk_test_secret'}),/Publishable Key/);
});
