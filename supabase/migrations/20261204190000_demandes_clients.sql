-- Rénov'IA : lien de demande client
-- Chaque artisan a une adresse publique (/demande/<slug>) où ses clients déposent photos et souhaits
-- sans créer de compte. La demande arrive dans « Demandes reçues » ; l'artisan décide de la transformer
-- en projet (ce qui consomme alors un crédit projet).

alter table public.companies add column if not exists slug text unique;
alter table public.companies add column if not exists requests_enabled boolean not null default true;

create table if not exists public.client_requests (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users(id) on delete cascade,
  status        text not null default 'nouvelle' check (status in ('nouvelle','convertie','archivee')),
  client_name   text not null,
  client_email  text,
  client_phone  text,
  description   text not null,
  keep_elements text,
  dimensions    text,
  budget        text,
  photo_paths   text[] not null default '{}',
  consent       boolean not null default false,
  project_id    uuid references public.projects(id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists client_requests_owner_idx on public.client_requests(owner_id, created_at desc);

alter table public.client_requests enable row level security;
drop policy if exists "own requests" on public.client_requests;
create policy "own requests" on public.client_requests
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
grant select, update, delete on public.client_requests to authenticated;
revoke all on public.client_requests from anon;

-- Infos publiques d'un artisan (nom uniquement) pour afficher la page de demande.
create or replace function public.public_company(p_slug text)
returns json language sql security definer set search_path = public stable as $$
  select json_build_object('name', name, 'contact_name', contact_name)
  from public.companies where slug = p_slug and requests_enabled and name <> '' limit 1;
$$;

-- Dépôt d'une demande par un visiteur. Limite : 20 demandes par jour et par artisan.
create or replace function public.submit_client_request(
  p_slug text, p_client_name text, p_client_email text, p_client_phone text, p_description text,
  p_keep text, p_dimensions text, p_budget text, p_consent boolean
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_id uuid;
begin
  select owner_id into v_owner from public.companies where slug = p_slug and requests_enabled;
  if v_owner is null then raise exception 'unknown_artisan'; end if;
  if not coalesce(p_consent, false) then raise exception 'consent_required'; end if;
  if coalesce(length(trim(p_client_name)), 0) = 0 or coalesce(length(trim(p_description)), 0) = 0 then
    raise exception 'missing_fields';
  end if;
  if coalesce(length(trim(p_client_email)), 0) = 0 and coalesce(length(trim(p_client_phone)), 0) = 0 then
    raise exception 'contact_required';
  end if;
  if (select count(*) from public.client_requests where owner_id = v_owner and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too_many_requests';
  end if;
  insert into public.client_requests (owner_id, client_name, client_email, client_phone, description, keep_elements, dimensions, budget, consent)
  values (v_owner, left(trim(p_client_name), 120), left(nullif(trim(p_client_email), ''), 200), left(nullif(trim(p_client_phone), ''), 40),
          left(trim(p_description), 4000), left(nullif(trim(p_keep), ''), 1000), left(nullif(trim(p_dimensions), ''), 300),
          left(nullif(trim(p_budget), ''), 100), true)
  returning id into v_id;
  return v_id;
end; $$;

-- Rattache les photos envoyées (dans l'heure qui suit la demande, 6 maximum).
create or replace function public.attach_request_photos(p_id uuid, p_paths text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.client_requests
  set photo_paths = (select array_agg(p) from (select unnest(p_paths) p limit 6) s where p like p_id::text || '/%' and p not like '%..%')
  where id = p_id and created_at > now() - interval '1 hour' and cardinality(photo_paths) = 0;
end; $$;

-- Une photo de demande peut être déposée seulement dans le dossier d'une demande récente.
create or replace function public.request_upload_allowed(p_name text)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.client_requests r
    where r.id::text = split_part(p_name, '/', 1) and r.created_at > now() - interval '1 hour'
      and cardinality(r.photo_paths) = 0
  ) and (select count(*) from storage.objects o where o.bucket_id = 'requests' and o.name like split_part(p_name, '/', 1) || '/%') < 6;
$$;

-- L'artisan peut lire / supprimer les photos des demandes qui lui sont adressées.
create or replace function public.owns_request_file(p_name text)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.client_requests r where r.id::text = split_part(p_name, '/', 1) and r.owner_id = auth.uid());
$$;

grant execute on function public.public_company(text) to anon, authenticated;
grant execute on function public.submit_client_request(text, text, text, text, text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.attach_request_photos(uuid, text[]) to anon, authenticated;
grant execute on function public.request_upload_allowed(text) to anon, authenticated;
grant execute on function public.owns_request_file(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('requests', 'requests', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "request photo upload" on storage.objects;
create policy "request photo upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'requests' and public.request_upload_allowed(name));
drop policy if exists "request photo read" on storage.objects;
create policy "request photo read" on storage.objects for select to authenticated
  using (bucket_id = 'requests' and public.owns_request_file(name));
drop policy if exists "request photo delete" on storage.objects;
create policy "request photo delete" on storage.objects for delete to authenticated
  using (bucket_id = 'requests' and public.owns_request_file(name));
