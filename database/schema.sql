create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.design_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  room_type text not null check (room_type in ('bedroom','living room','kitchen','bathroom','dining room','office')),
  room_length numeric(7,2) not null check (room_length between 1 and 100),
  room_width numeric(7,2) not null check (room_width between 1 and 100),
  measurement_unit text not null check (measurement_unit in ('m','ft')),
  style text not null check (char_length(style) between 1 and 80),
  palette text not null check (char_length(palette) between 1 and 160),
  budget bigint not null check (budget between 1000 and 100000000),
  requirements text not null default '' check (char_length(requirements) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.design_results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.design_projects(id) on delete cascade,
  recommendations jsonb not null check (jsonb_typeof(recommendations) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.design_results drop constraint if exists design_results_project_id_key;
create index if not exists design_projects_user_updated_idx on public.design_projects(user_id, updated_at desc);
create index if not exists design_results_project_history_idx on public.design_results(project_id, created_at desc);
create index if not exists design_results_recommendations_idx on public.design_results using gin(recommendations);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do update
  set full_name = excluded.full_name, email = excluded.email, updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists design_projects_set_updated_at on public.design_projects;
create trigger design_projects_set_updated_at before update on public.design_projects
  for each row execute function public.set_updated_at();
drop trigger if exists design_results_set_updated_at on public.design_results;
create trigger design_results_set_updated_at before update on public.design_results
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.design_projects enable row level security;
alter table public.design_results enable row level security;

drop policy if exists "Users read their own profile" on public.profiles;
create policy "Users read their own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Users manage their own projects" on public.design_projects;
create policy "Users manage their own projects" on public.design_projects for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users read results for their own projects" on public.design_results;
create policy "Users read results for their own projects" on public.design_results for select to authenticated
  using (exists (select 1 from public.design_projects p where p.id = project_id and p.user_id = (select auth.uid())));
drop policy if exists "Users add results to their own projects" on public.design_results;
create policy "Users add results to their own projects" on public.design_results for insert to authenticated
  with check (exists (select 1 from public.design_projects p where p.id = project_id and p.user_id = (select auth.uid())));
drop policy if exists "Users update results for their own projects" on public.design_results;
create policy "Users update results for their own projects" on public.design_results for update to authenticated
  using (exists (select 1 from public.design_projects p where p.id = project_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.design_projects p where p.id = project_id and p.user_id = (select auth.uid())));
drop policy if exists "Users delete results for their own projects" on public.design_results;
create policy "Users delete results for their own projects" on public.design_results for delete to authenticated
  using (exists (select 1 from public.design_projects p where p.id = project_id and p.user_id = (select auth.uid())));

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.design_projects to authenticated;
grant select, insert, update, delete on public.design_results to authenticated;
