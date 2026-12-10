-- Run in the Supabase SQL editor as the project owner after the Clerk migration.
-- Exercises the live database as authenticated/anon roles. All fixture changes roll back.
begin;
do $$
begin
 if exists (select 1 from public.ascreports_workspaces
   where user_id in ('user_AscreportsPrivacyQA1','user_AscreportsPrivacyQA2')) then
  raise exception 'Verification fixture IDs already exist; no data was changed';
 end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"user_AscreportsPrivacyQA1","role":"authenticated"}', true);
select public.save_ascreports_workspace(
 '{"version":1,"profiles":[{"name":"Privacy fixture one"},{"name":"Privacy fixture two"}],"settings":{"chartStyle":"south"}}', 0);
do $$
begin
 if (select count(*) from public.ascreports_workspaces) <> 1
   or (select jsonb_array_length(payload->'profiles') from public.ascreports_workspaces) <> 2 then
  raise exception 'Multiple private profiles were not saved for account A';
 end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"user_AscreportsPrivacyQA2","role":"authenticated"}', true);
do $$
declare affected bigint;
begin
 if exists (select 1 from public.ascreports_workspaces) then
  raise exception 'Account B can read another account workspace';
 end if;
 update public.ascreports_workspaces set payload='{"profiles":[]}'
  where user_id='user_AscreportsPrivacyQA1';
 get diagnostics affected = row_count;
 if affected <> 0 then raise exception 'Cross-account update was allowed'; end if;
 delete from public.ascreports_workspaces where user_id='user_AscreportsPrivacyQA1';
 get diagnostics affected = row_count;
 if affected <> 0 then raise exception 'Cross-account deletion was allowed'; end if;
 begin
  insert into public.ascreports_workspaces(user_id,payload)
   values('user_AscreportsPrivacyQA1','{"profiles":[]}');
  raise exception 'Cross-account insert was allowed';
 exception when insufficient_privilege then null;
 end;
end $$;
select public.save_ascreports_workspace('{"version":1,"profiles":[{"name":"Account B fixture"}],"settings":{}}',0);
do $$
begin
 if (select count(*) from public.ascreports_workspaces) <> 1
   or (select user_id from public.ascreports_workspaces) <> 'user_AscreportsPrivacyQA2' then
  raise exception 'Account B cannot restore only its own workspace';
 end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"user_AscreportsPrivacyQA1","role":"authenticated"}', true);
do $$
begin
 if (select jsonb_array_length(payload->'profiles') from public.ascreports_workspaces) <> 2 then
  raise exception 'Account A lost its two private profiles';
 end if;
 begin
  perform public.save_ascreports_workspace('{"profiles":[]}',0);
  raise exception 'A stale workspace revision was accepted';
 exception when others then
  if sqlerrm <> 'workspace_conflict' then raise; end if;
 end;
end $$;

reset role;
set local role anon;
select set_config('request.jwt.claims', '{}', true);
do $$
declare found_count bigint;
begin
 begin
  select count(*) into found_count from public.ascreports_workspaces;
  raise exception 'Anonymous workspace reads were allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  perform public.save_ascreports_workspace('{"profiles":[]}',0);
  raise exception 'Anonymous workspace saves were allowed';
 exception when insufficient_privilege then null;
 end;
end $$;

reset role;
do $$
begin
 if not exists (select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relname='ascreports_workspaces' and c.relrowsecurity) then
  raise exception 'Workspace row level security is disabled';
 end if;
 if not exists (select 1 from storage.buckets where id='ascreports-evidence' and not public) then
  raise exception 'Private screenshot bucket is missing or public';
 end if;
end $$;
rollback;
select 'PASS: multiple people; account isolation for reads/inserts/updates/deletes; stale revisions; anonymous denial; private bucket. Fixtures rolled back.' as verification;
