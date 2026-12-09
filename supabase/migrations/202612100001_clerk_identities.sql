-- Clerk identities for fresh setups and upgrades. Run as the project owner.
begin;
create table if not exists public.ascreports_workspaces (
 user_id text primary key,
 payload jsonb not null default '{"version":1,"profiles":[],"settings":{}}'::jsonb,
 revision bigint not null default 0 check (revision >= 0),
 updated_at timestamptz not null default now(),
 constraint workspace_shape check (jsonb_typeof(payload) is not distinct from 'object' and jsonb_typeof(payload->'profiles') is not distinct from 'array')
);
alter table public.ascreports_workspaces enable row level security;
revoke all on public.ascreports_workspaces from anon;
grant select,insert,update,delete on public.ascreports_workspaces to authenticated;
drop policy if exists own_workspace_select on public.ascreports_workspaces;
drop policy if exists own_workspace_insert on public.ascreports_workspaces;
drop policy if exists own_workspace_update on public.ascreports_workspaces;
drop policy if exists own_workspace_delete on public.ascreports_workspaces;
alter table public.ascreports_workspaces drop constraint if exists ascreports_workspaces_user_id_fkey;
alter table public.ascreports_workspaces alter column user_id type text using user_id::text;
create policy own_workspace_select on public.ascreports_workspaces for select to authenticated using ((select auth.jwt()->>'sub')=user_id);
create policy own_workspace_insert on public.ascreports_workspaces for insert to authenticated with check ((select auth.jwt()->>'sub')=user_id);
create policy own_workspace_update on public.ascreports_workspaces for update to authenticated using ((select auth.jwt()->>'sub')=user_id) with check ((select auth.jwt()->>'sub')=user_id);
create policy own_workspace_delete on public.ascreports_workspaces for delete to authenticated using ((select auth.jwt()->>'sub')=user_id);

create or replace function public.save_ascreports_workspace(workspace_payload jsonb,expected_revision bigint)
returns bigint language plpgsql security invoker set search_path=public,pg_temp as $$
declare current_revision bigint; next_revision bigint; account_id text := auth.jwt()->>'sub';
begin
 if account_id is null or account_id !~ '^user_[A-Za-z0-9]+$' then raise exception 'authentication_required'; end if;
 if expected_revision is null or expected_revision<0
   or jsonb_typeof(workspace_payload) is distinct from 'object'
   or jsonb_typeof(workspace_payload->'profiles') is distinct from 'array'
   or jsonb_array_length(workspace_payload->'profiles')>500
   or octet_length(workspace_payload::text)>10485760 then raise exception 'invalid_workspace_payload'; end if;
 perform pg_advisory_xact_lock(hashtextextended(account_id::text,0));
 select revision into current_revision from public.ascreports_workspaces where user_id=account_id for update;
 if not found then
  if expected_revision <> 0 then raise exception 'workspace_conflict'; end if;
  next_revision:=1;
  insert into public.ascreports_workspaces(user_id,payload,revision) values(account_id,workspace_payload,next_revision);
 else
  if current_revision <> expected_revision then raise exception 'workspace_conflict'; end if;
  next_revision:=current_revision+1;
  update public.ascreports_workspaces set payload=workspace_payload,revision=next_revision,updated_at=now() where user_id=account_id;
 end if;
 return next_revision;
end;
$$;
revoke all on function public.save_ascreports_workspace(jsonb,bigint) from public,anon;
grant execute on function public.save_ascreports_workspace(jsonb,bigint) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('ascreports-evidence','ascreports-evidence',false,6291456,array['image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists ascreports_evidence_select on storage.objects;
create policy ascreports_evidence_select on storage.objects for select to authenticated
using (bucket_id='ascreports-evidence' and (storage.foldername(name))[1]=(select auth.jwt()->>'sub'));
drop policy if exists ascreports_evidence_insert on storage.objects;
create policy ascreports_evidence_insert on storage.objects for insert to authenticated
with check (bucket_id='ascreports-evidence' and (storage.foldername(name))[1]=(select auth.jwt()->>'sub'));
drop policy if exists ascreports_evidence_delete on storage.objects;
create policy ascreports_evidence_delete on storage.objects for delete to authenticated
using (bucket_id='ascreports-evidence' and (storage.foldername(name))[1]=(select auth.jwt()->>'sub'));

commit;
