-- Plusieurs métiers : la page publique de demande affiche les textes du métier de l'artisan.
create or replace function public.public_company(p_slug text)
returns json language sql security definer set search_path = public stable as $$
  select json_build_object('name', name, 'contact_name', contact_name, 'trade', trade)
  from public.companies where slug = p_slug and requests_enabled and name <> '' limit 1;
$$;
grant execute on function public.public_company(text) to anon, authenticated;
