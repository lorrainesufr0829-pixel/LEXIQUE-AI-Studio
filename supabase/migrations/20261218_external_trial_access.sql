-- LEXIQUE AI Studio access control objects in the shared LEXIQUE Supabase project.
-- These tables and the private bucket are separate from production vocabulary/progress data.
create table if not exists public.lexique_ai_access_control (
  id integer primary key check (id = 1),
  password_salt text not null,
  password_hash text not null,
  token_version bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.lexique_ai_access_control enable row level security;
revoke all on table public.lexique_ai_access_control from anon, authenticated;
grant all on table public.lexique_ai_access_control to service_role;

create table if not exists public.lexique_ai_access_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  attempted_at timestamptz not null default now()
);
alter table public.lexique_ai_access_attempts enable row level security;
revoke all on table public.lexique_ai_access_attempts from anon, authenticated;
grant all on table public.lexique_ai_access_attempts to service_role;
create index if not exists lexique_ai_access_attempts_ip_time_idx
  on public.lexique_ai_access_attempts (ip_hash, attempted_at);
create index if not exists lexique_ai_access_attempts_time_idx
  on public.lexique_ai_access_attempts (attempted_at);

-- Private bucket for administrator-only Skill modules and documentation.
insert into storage.buckets (id, name, public)
values ('lexique-ai-skills', 'lexique-ai-skills', false)
on conflict (id) do update set public = false;
