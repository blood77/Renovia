-- Rénov'IA : schéma initial du MVP
-- Chaque entreprise (= un compte artisan) ne voit QUE ses propres données (Row Level Security).

-- ---------------------------------------------------------------
-- Profil de l'entreprise
-- ---------------------------------------------------------------
create table public.companies (
  owner_id      uuid primary key references auth.users(id) on delete cascade,
  name          text not null default '',
  trade         text not null default 'mobilier',
  contact_name  text,
  phone         text,
  email         text,
  address       text,
  siret         text,
  logo_path     text,
  hourly_rate   numeric(10,2) not null default 45,
  travel_fee    numeric(10,2) not null default 0,
  margin_pct    numeric(5,2)  not null default 30,
  vat_pct       numeric(5,2)  not null default 20,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Projets
-- ---------------------------------------------------------------
create table public.projects (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title           text not null,
  category        text not null default 'mobilier',
  status          text not null default 'brouillon'
                  check (status in ('brouillon','analyse','propositions','envoye','accepte','refuse','termine')),
  client_name     text,
  client_email    text,
  client_phone    text,
  description     text,
  dimensions      text,
  budget_min      numeric(10,2),
  budget_max      numeric(10,2),
  keep_elements   text,
  constraints     text,
  photo_consent   boolean not null default false,
  analysis        jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index projects_owner_idx on public.projects(owner_id, created_at desc);

-- Photos (originales et générées). Les fichiers sont dans le stockage privé « photos ».
create table public.project_photos (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('original','generated')),
  path        text not null,
  idea_id     uuid,
  instruction text,
  created_at  timestamptz not null default now()
);
create index project_photos_project_idx on public.project_photos(project_id);

-- Idées de transformation proposées par l'IA
create table public.ideas (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  position    int  not null default 0,
  data        jsonb not null,
  selected    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index ideas_project_idx on public.ideas(project_id);

-- Estimations (calculateur) : une par idée
create table public.estimates (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects(id) on delete cascade,
  idea_id      uuid not null references public.ideas(id) on delete cascade,
  owner_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lines        jsonb not null default '[]'::jsonb,
  final_price  numeric(10,2),
  delay_text   text,
  updated_at   timestamptz not null default now(),
  unique (idea_id)
);

-- ---------------------------------------------------------------
-- Quotas (crédits) : modifiables uniquement via consume_credit()
-- ---------------------------------------------------------------
create table public.quotas (
  owner_id        uuid primary key references auth.users(id) on delete cascade,
  -- Offre gratuite : 3 projets maximum par artisan, au total (pas de remise à zéro mensuelle).
  -- Les offres payantes (plus tard) auront des quotas mensuels.
  plan            text not null default 'gratuit',
  period_start    date not null default date_trunc('month', now())::date,
  projects_used   int not null default 0,
  analyses_used   int not null default 0,
  images_used     int not null default 0,
  projects_limit  int not null default 3,
  analyses_limit  int not null default 9,
  images_limit    int not null default 18
);

-- ---------------------------------------------------------------
-- Sécurité : Row Level Security
-- ---------------------------------------------------------------
alter table public.companies      enable row level security;
alter table public.projects       enable row level security;
alter table public.project_photos enable row level security;
alter table public.ideas          enable row level security;
alter table public.estimates      enable row level security;
alter table public.quotas         enable row level security;

create policy "own company" on public.companies
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own projects" on public.projects
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own photos" on public.project_photos
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own ideas" on public.ideas
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own estimates" on public.estimates
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
-- Quotas : lecture seule pour l'utilisateur
create policy "read own quota" on public.quotas
  for select using (owner_id = auth.uid());

-- Droits d'accès explicites (fonctionne même si l'option « exposer automatiquement les tables » est désactivée).
-- Les règles RLS ci-dessus limitent ensuite chaque utilisateur à ses propres lignes.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.companies, public.projects, public.project_photos,
  public.ideas, public.estimates to authenticated;
grant select on public.quotas to authenticated;
revoke all on public.companies, public.projects, public.project_photos, public.ideas, public.estimates,
  public.quotas from anon;

-- ---------------------------------------------------------------
-- Création automatique du profil et des quotas à l'inscription
-- ---------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.companies (owner_id, email) values (new.id, new.email);
  insert into public.quotas (owner_id) values (new.id);
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------
-- Consommation d'un crédit (appelée par le serveur AVANT chaque appel IA)
-- kind = 'analysis' ou 'image'. Lève une erreur si le quota est atteint.
-- ---------------------------------------------------------------
create or replace function public.consume_credit(kind text)
returns json language plpgsql security definer set search_path = public as $$
declare
  q public.quotas;
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into q from public.quotas where owner_id = uid for update;
  if not found then
    insert into public.quotas (owner_id) values (uid) returning * into q;
  end if;
  if q.plan <> 'gratuit' and q.period_start < date_trunc('month', now())::date then
    update public.quotas set period_start = date_trunc('month', now())::date,
      projects_used = 0, analyses_used = 0, images_used = 0 where owner_id = uid returning * into q;
  end if;
  if kind = 'project' then
    if q.projects_used >= q.projects_limit then raise exception 'quota_exceeded'; end if;
    update public.quotas set projects_used = projects_used + 1 where owner_id = uid returning * into q;
  elsif kind = 'analysis' then
    if q.analyses_used >= q.analyses_limit then raise exception 'quota_exceeded'; end if;
    update public.quotas set analyses_used = analyses_used + 1 where owner_id = uid returning * into q;
  elsif kind = 'image' then
    if q.images_used >= q.images_limit then raise exception 'quota_exceeded'; end if;
    update public.quotas set images_used = images_used + 1 where owner_id = uid returning * into q;
  else
    raise exception 'unknown_kind';
  end if;
  return json_build_object('projects_used', q.projects_used, 'projects_limit', q.projects_limit,
                           'analyses_used', q.analyses_used, 'analyses_limit', q.analyses_limit,
                           'images_used', q.images_used, 'images_limit', q.images_limit);
end; $$;

-- Rembourse un crédit si l'appel IA a échoué
create or replace function public.refund_credit(kind text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if kind = 'project' then
    update public.quotas set projects_used = greatest(projects_used - 1, 0) where owner_id = auth.uid();
  elsif kind = 'analysis' then
    update public.quotas set analyses_used = greatest(analyses_used - 1, 0) where owner_id = auth.uid();
  elsif kind = 'image' then
    update public.quotas set images_used = greatest(images_used - 1, 0) where owner_id = auth.uid();
  end if;
end; $$;

-- Chaque création de projet consomme un crédit « projet » (bloque au-delà du quota).
-- Supprimer un projet ne rend pas le crédit : l'offre gratuite = 3 projets au total.
create or replace function public.before_project_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.consume_credit('project');
  return new;
end; $$;
create trigger projects_quota before insert on public.projects
  for each row execute function public.before_project_insert();

grant execute on function public.consume_credit(text) to authenticated;
grant execute on function public.refund_credit(text) to authenticated;
revoke execute on function public.consume_credit(text) from public, anon;
revoke execute on function public.refund_credit(text) from public;
revoke execute on function public.refund_credit(text) from anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.before_project_insert() from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Stockage privé des photos : chemin = <owner_id>/<project_id>/<fichier>
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "own photo files select" on storage.objects for select
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photo files insert" on storage.objects for insert
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photo files update" on storage.objects for update
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photo files delete" on storage.objects for delete
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
