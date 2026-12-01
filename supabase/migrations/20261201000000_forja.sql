-- Forja: perfis, assinatura, rotina, treinos e peso. Cada pessoa só enxerga e
-- altera as próprias linhas (RLS). O plano só muda pelo teste gratuito
-- (função start_trial) ou pelo administrador no painel.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  avatar text check (avatar is null or char_length(avatar) <= 200000),
  birth_year int check (birth_year is null or birth_year between 1900 and 2030),
  height_cm numeric check (height_cm is null or height_cm between 80 and 260),
  weight_kg numeric check (weight_kg is null or weight_kg between 20 and 400),
  goal text check (goal is null or goal in ('emagrecer','hipertrofia','forca','condicionamento','saude')),
  level text check (level is null or level in ('iniciante','intermediario','avancado')),
  days int[] not null default '{}' check (cardinality(days) <= 7),
  minutes int not null default 40 check (minutes between 10 and 180),
  place text check (place is null or place in ('casa','academia','ar_livre')),
  equipment text[] not null default '{}' check (cardinality(equipment) <= 12),
  prefs text[] not null default '{}' check (cardinality(prefs) <= 6),
  restrictions text[] not null default '{}' check (cardinality(restrictions) <= 10),
  notes text not null default '' check (char_length(notes) <= 1000),
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tier text not null default 'free' check (tier in ('free','premium')),
  trial_ends_at timestamptz,
  trial_used boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.routines (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  data jsonb not null check (pg_column_size(data) <= 200000)
);
create index routines_user_idx on public.routines (user_id, created_at desc);

create table public.sessions (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  started_at timestamptz not null,
  data jsonb not null check (pg_column_size(data) <= 100000)
);
create index sessions_user_idx on public.sessions (user_id, started_at desc);

create table public.body_entries (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  date date not null,
  weight_kg numeric not null check (weight_kg between 20 and 400)
);
create index body_user_idx on public.body_entries (user_id, date);

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.routines enable row level security;
alter table public.sessions enable row level security;
alter table public.body_entries enable row level security;

create policy "perfil proprio: ler" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "perfil proprio: criar" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "perfil proprio: alterar" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "assinatura propria: ler" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));

create policy "rotina propria" on public.routines for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "treino proprio" on public.sessions for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "peso proprio" on public.body_entries for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.profiles, public.subscriptions, public.routines, public.sessions, public.body_entries from anon;
revoke insert, update, delete on public.subscriptions from authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.routines, public.sessions, public.body_entries to authenticated;

-- Nova conta: cria perfil e assinatura gratuita.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80));
  insert into public.subscriptions (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Teste premium de 7 dias, uma vez por conta.
create function public.start_trial() returns public.subscriptions
language plpgsql security definer set search_path = '' as $$
declare r public.subscriptions;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update public.subscriptions
     set trial_used = true, trial_ends_at = now() + interval '7 days', updated_at = now()
   where user_id = auth.uid() and trial_used = false
  returning * into r;
  if r.user_id is null then raise exception 'trial already used'; end if;
  return r;
end $$;

-- Excluir a própria conta e todos os dados (cascata).
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.start_trial(), public.delete_my_account(), public.handle_new_user() from public, anon;
grant execute on function public.start_trial(), public.delete_my_account() to authenticated;
