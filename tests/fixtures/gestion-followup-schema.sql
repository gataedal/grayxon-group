create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,owner_id text,created_at timestamptz default now(),metadata jsonb);
alter table storage.objects enable row level security;
grant select on storage.objects to authenticated;
create function storage.foldername(text) returns text[] language sql immutable as $$
 select string_to_array($1,'/')
$$;
create table public.managers(id uuid primary key,user_id uuid,active boolean default true);
create table public.teams(id uuid primary key);
create table public.profiles(id uuid primary key,role text not null,active boolean not null default true,manager_id uuid,team_id uuid,username text);
create function public.current_manager_id() returns uuid language sql stable security definer set search_path=public as $$
 select id from public.managers where user_id=auth.uid() and active limit 1
$$;
create function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and active)
$$;

grant usage on schema auth,storage,public to authenticated;
grant execute on function auth.uid() to authenticated;
grant select on public.profiles,public.managers,public.teams to authenticated;

create table public.profile_details(user_id uuid primary key,phone text,updated_at timestamptz default now());
grant select on public.profile_details to authenticated;

-- Minimal dependency for the existing manager self-assigned-task policy migration.
create table public.manager_tasks(id uuid primary key default gen_random_uuid(),manager_id uuid,assigned_by uuid);
