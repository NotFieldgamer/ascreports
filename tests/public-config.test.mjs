import test from 'node:test';
import assert from 'node:assert/strict';
import {publicConfig} from '../scripts/public-config.mjs';
const token=role=>'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.fixture';
test('the browser configuration explicitly allowlists only public Supabase values',()=>{
 const config=publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co',PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',PRIVATE_DATABASE_PASSWORD:'must-not-be-bundled',VERCEL_OIDC_TOKEN:'must-not-be-bundled'});assert.deepEqual(Object.keys(config),['supabaseUrl','supabaseKey']);assert.ok(!JSON.stringify(config).includes('must-not-be-bundled'));
});
test('secret and service-role keys are rejected before a browser bundle is built',()=>{
 for(const key of ['sb_secret_fixture',token('service_role')])assert.throws(()=>publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co',PUBLIC_SUPABASE_PUBLISHABLE_KEY:key}),/secret key|service-role/);
 assert.equal(publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co',PUBLIC_SUPABASE_ANON_KEY:token('anon')}).supabaseKey,token('anon'));
});
test('missing cloud configuration enables local mode while partial settings fail clearly',()=>{
 assert.deepEqual(publicConfig({}),{supabaseUrl:'',supabaseKey:''});assert.throws(()=>publicConfig({PUBLIC_SUPABASE_URL:'https://example.supabase.co'}),/both/);assert.throws(()=>publicConfig({PUBLIC_SUPABASE_URL:'http://example.supabase.co',PUBLIC_SUPABASE_PUBLISHABLE_KEY:'public-fixture'}),/HTTPS/);
});
