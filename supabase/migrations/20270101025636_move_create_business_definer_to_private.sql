begin;

create or replace function private.create_business(
  p_name text,
  p_slug text,
  p_business_type text default 'restaurant'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_business_id uuid;
  v_name text := btrim(coalesce(p_name, ''));
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_business_type text := lower(btrim(coalesce(p_business_type, 'restaurant')));
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Business name must be between 2 and 100 characters'
      using errcode = '22023';
  end if;

  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or char_length(v_slug) < 3
     or char_length(v_slug) > 48 then
    raise exception 'Invalid store slug' using errcode = '22023';
  end if;

  if v_business_type not in ('restaurant', 'cafe', 'retail', 'service', 'other') then
    raise exception 'Invalid business type' using errcode = '22023';
  end if;

  insert into public.businesses (name, slug, business_type)
  values (v_name, v_slug, v_business_type)
  returning id into v_business_id;

  insert into public.business_memberships (business_id, user_id, role)
  values (v_business_id, v_user_id, 'owner');

  return v_business_id;
end;
$$;

revoke all on function private.create_business(text, text, text) from public, anon;
grant execute on function private.create_business(text, text, text) to authenticated;

create or replace function public.create_business(
  p_name text,
  p_slug text,
  p_business_type text default 'restaurant'
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_business(p_name, p_slug, p_business_type);
$$;

revoke all on function public.create_business(text, text, text) from public, anon;
grant execute on function public.create_business(text, text, text) to authenticated;

commit;
