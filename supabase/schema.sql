-- ============================================================================
-- Esquema de base de datos para Gestión de Fútbol Amateur (Supabase PostgreSQL)
-- Ejecutar completo en el SQL Editor de Supabase.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Configuración general del grupo (sin secretos ni contraseñas)
create table if not exists public.group_settings (
  id text primary key default 'default',
  group_name text not null default 'La Fecha FC',
  min_matches_for_auto_rating integer not null default 10 check (min_matches_for_auto_rating >= 1),
  updated_at timestamptz not null default now()
);

-- 2. Canchas / Sedes
create table if not exists public.venues (
  id text primary key,
  name text not null,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

-- 3. Jugadores
create table if not exists public.players (
  id text primary key,
  name text not null,
  nickname text,
  avatar_url text,
  positions text[] not null default '{MED}' check (
    positions <@ array['ARQ', 'DEF', 'MED', 'DEL']::text[]
    and cardinality(positions) >= 1
  ),
  base_rating numeric(3, 1) not null default 7.0 check (base_rating >= 1 and base_rating <= 10),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Partidos
create table if not exists public.matches (
  id text primary key,
  date date not null,
  venue_id text references public.venues(id) on delete set null,
  format smallint not null check (format in (5, 7)),
  status text not null check (status in ('pending', 'finished')),
  result text check (result in ('A', 'B', 'DRAW')),
  notes text,
  created_at timestamptz not null default now()
);

-- 5. Participaciones y notas por partido
create table if not exists public.match_entries (
  id uuid primary key default gen_random_uuid(),
  match_id text not null references public.matches(id) on delete cascade,
  player_id text not null references public.players(id) on delete cascade,
  team text not null check (team in ('A', 'B')),
  score numeric(3, 1) not null default 7.0 check (score >= 1 and score <= 10),
  goals integer check (goals is null or goals >= 0),
  assists integer check (assists is null or assists >= 0),
  is_mvp boolean not null default false,
  unique (match_id, player_id)
);

-- Índices para consultas rápidas
create index if not exists idx_matches_date_desc on public.matches (date desc);
create index if not exists idx_matches_status on public.matches (status);
create index if not exists idx_match_entries_match_id on public.match_entries (match_id);
create index if not exists idx_match_entries_player_id on public.match_entries (player_id);

-- Fila por defecto para group_settings
insert into public.group_settings (id, group_name, min_matches_for_auto_rating)
values ('default', 'La Fecha FC', 10)
on conflict (id) do nothing;

-- ============================================================================
-- Permisos SQL base (GRANT) para roles de API de Supabase
-- En PostgreSQL, RLS requiere que los roles tengan GRANT en schema/tablas.
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select on table
  public.group_settings,
  public.venues,
  public.players,
  public.matches,
  public.match_entries
to anon, authenticated;

grant insert, update, delete on table
  public.group_settings,
  public.venues,
  public.players,
  public.matches,
  public.match_entries
to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- Lectura pública para todo el grupo (anon + authenticated).
-- Escritura exclusiva para administradores autenticados.
-- ============================================================================

alter table public.group_settings enable row level security;
alter table public.venues enable row level security;
alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.match_entries enable row level security;

-- Políticas de lectura pública (SELECT)
drop policy if exists "Public read group_settings" on public.group_settings;
create policy "Public read group_settings"
  on public.group_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read venues" on public.venues;
create policy "Public read venues"
  on public.venues for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read players" on public.players;
create policy "Public read players"
  on public.players for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read matches" on public.matches;
create policy "Public read matches"
  on public.matches for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read match_entries" on public.match_entries;
create policy "Public read match_entries"
  on public.match_entries for select
  to anon, authenticated
  using (true);

-- Políticas de escritura exclusivas para usuarios autenticados (INSERT / UPDATE / DELETE)

-- group_settings
drop policy if exists "Admin insert group_settings" on public.group_settings;
create policy "Admin insert group_settings"
  on public.group_settings for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin update group_settings" on public.group_settings;
create policy "Admin update group_settings"
  on public.group_settings for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin delete group_settings" on public.group_settings;
create policy "Admin delete group_settings"
  on public.group_settings for delete
  to authenticated
  using (auth.role() = 'authenticated');

-- venues
drop policy if exists "Admin insert venues" on public.venues;
create policy "Admin insert venues"
  on public.venues for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin update venues" on public.venues;
create policy "Admin update venues"
  on public.venues for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin delete venues" on public.venues;
create policy "Admin delete venues"
  on public.venues for delete
  to authenticated
  using (auth.role() = 'authenticated');

-- players
drop policy if exists "Admin insert players" on public.players;
create policy "Admin insert players"
  on public.players for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin update players" on public.players;
create policy "Admin update players"
  on public.players for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin delete players" on public.players;
create policy "Admin delete players"
  on public.players for delete
  to authenticated
  using (auth.role() = 'authenticated');

-- matches
drop policy if exists "Admin insert matches" on public.matches;
create policy "Admin insert matches"
  on public.matches for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin update matches" on public.matches;
create policy "Admin update matches"
  on public.matches for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin delete matches" on public.matches;
create policy "Admin delete matches"
  on public.matches for delete
  to authenticated
  using (auth.role() = 'authenticated');

-- match_entries
drop policy if exists "Admin insert match_entries" on public.match_entries;
create policy "Admin insert match_entries"
  on public.match_entries for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin update match_entries" on public.match_entries;
create policy "Admin update match_entries"
  on public.match_entries for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin delete match_entries" on public.match_entries;
create policy "Admin delete match_entries"
  on public.match_entries for delete
  to authenticated
  using (auth.role() = 'authenticated');
