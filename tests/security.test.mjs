import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite(),A='user_alice123',B='user_bob456',legacy='11111111-1111-4111-8111-111111111111';
await db.exec(`
 create role anon; create role authenticated;
 create schema auth; create table auth.users(id uuid primary key);
 insert into auth.users values('${legacy}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('sub',nullif(current_setting('request.jwt.claim.sub',true),'')) $$;
 grant usage on schema auth to authenticated,anon;grant execute on function auth.uid(),auth.jwt() to authenticated,anon;
 create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key,bucket_id text references storage.buckets(id),name text);
 alter table storage.objects enable row level security;
 create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
 grant usage on schema storage to authenticated,anon;grant select,insert,delete on storage.objects to authenticated;
`);
await db.exec(await readFile(new URL('../supabase/migrations/202612090001_private_workspaces.sql',import.meta.url),'utf8'));
await db.query('insert into public.ascreports_workspaces(user_id,payload) values($1,$2::jsonb)',[legacy,JSON.stringify({version:1,profiles:[{name:'Legacy account chart'}],settings:{}})]);
const clerkMigration=await readFile(new URL('../supabase/migrations/202612100001_clerk_identities.sql',import.meta.url),'utf8');
await db.exec(clerkMigration);
after(()=>db.close());
async function asUser(id,role='authenticated'){await db.exec(`reset role; set "request.jwt.claim.sub"='${id||''}'; set role ${role};`);}
const payload=name=>JSON.stringify({version:1,profiles:[{name}],settings:{}});

test('the actual PostgreSQL policies keep two Clerk accounts’ workspaces private',async()=>{
 await asUser(A);const saved=await db.query('select public.save_ascreports_workspace($1::jsonb,0) as revision',[payload('Alice private chart')]);assert.equal(Number(saved.rows[0].revision),1);
 await asUser(B);assert.equal((await db.query('select * from public.ascreports_workspaces')).rows.length,0);
 assert.equal((await db.query('update public.ascreports_workspaces set payload=$1::jsonb where user_id=$2 returning user_id',[payload('Intrusion'),A])).rows.length,0);
 assert.equal((await db.query('delete from public.ascreports_workspaces where user_id=$1 returning user_id',[A])).rows.length,0);
 await assert.rejects(db.query('insert into public.ascreports_workspaces(user_id,payload) values($1,$2::jsonb)',[A,payload('Intrusion')]),/row-level security/);
 await db.query('select public.save_ascreports_workspace($1::jsonb,0)',[payload('Bob private chart')]);const own=await db.query('select user_id,payload from public.ascreports_workspaces');assert.equal(own.rows.length,1);assert.equal(own.rows[0].user_id,B);assert.equal(own.rows[0].payload.profiles[0].name,'Bob private chart');
 await assert.rejects(db.query('update public.ascreports_workspaces set user_id=$1 where user_id=$2',[A,B]),/row-level security/);
 await asUser(A);assert.equal((await db.query('select payload from public.ascreports_workspaces')).rows[0].payload.profiles[0].name,'Alice private chart');
});
test('the Clerk migration preserves legacy rows without assigning them to a new identity',async()=>{
 await db.exec('reset role');const row=(await db.query('select user_id,payload from public.ascreports_workspaces where user_id=$1',[legacy])).rows[0];assert.equal(row.user_id,legacy);assert.equal(row.payload.profiles[0].name,'Legacy account chart');
 await asUser(A);assert.equal((await db.query('select user_id from public.ascreports_workspaces where user_id=$1',[legacy])).rows.length,0);
});
test('the latest migration also supports a fresh project and can be reapplied',async()=>{
 const fresh=new PGlite();
 try{await fresh.exec(`create role anon;create role authenticated;create schema auth;create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('sub','${A}') $$;grant usage on schema auth to authenticated;grant execute on function auth.jwt() to authenticated;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key,bucket_id text,name text);alter table storage.objects enable row level security;create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:1] $$;`);await fresh.exec(clerkMigration);await fresh.exec(clerkMigration);await fresh.exec('set role authenticated');await fresh.query('select public.save_ascreports_workspace($1::jsonb,0)',[payload('Fresh Clerk account')]);assert.equal((await fresh.query('select user_id from public.ascreports_workspaces')).rows[0].user_id,A);}finally{await fresh.close();}
});
test('anonymous sessions cannot read workspaces or call the save function',async()=>{
 await asUser('', 'anon');await assert.rejects(db.query('select * from public.ascreports_workspaces'),/permission denied/);await assert.rejects(db.query('select public.save_ascreports_workspace($1::jsonb,0)',[payload('Anon')]),/permission denied/);
});
test('the database rejects stale revisions and malformed workspace payloads',async()=>{
 await asUser(A);await assert.rejects(db.query('select public.save_ascreports_workspace($1::jsonb,0)',[payload('Stale')]),/workspace_conflict/);
 await assert.rejects(db.query('select public.save_ascreports_workspace($1::jsonb,1)',[JSON.stringify({invalid:true})]),/invalid_workspace_payload/);
 const saved=await db.query('select public.save_ascreports_workspace($1::jsonb,1) as revision',[payload('Alice updated')]);assert.equal(Number(saved.rows[0].revision),2);
});
test('private screenshot policies reject cross-account reads, uploads and deletions',async()=>{
 await asUser(A);await db.query('insert into storage.objects(id,bucket_id,name) values($1,$2,$3)',['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','ascreports-evidence',A+'/screenshot-a']);
 await asUser(B);assert.equal((await db.query('select * from storage.objects')).rows.length,0);assert.equal((await db.query('delete from storage.objects where name=$1 returning id',[A+'/screenshot-a'])).rows.length,0);
 await assert.rejects(db.query('insert into storage.objects(id,bucket_id,name) values($1,$2,$3)',['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','ascreports-evidence',A+'/screenshot-intrusion']),/row-level security/);
 await db.query('insert into storage.objects(id,bucket_id,name) values($1,$2,$3)',['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','ascreports-evidence',B+'/screenshot-b']);assert.equal((await db.query('select name from storage.objects')).rows[0].name,B+'/screenshot-b');
 await asUser(A);assert.equal((await db.query('select name from storage.objects')).rows[0].name,A+'/screenshot-a');
});
