begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  slug text not null,
  business_type text not null default 'restaurant'
    check (business_type in ('restaurant', 'cafe', 'retail', 'service', 'other')),
  description text check (description is null or char_length(description) <= 500),
  logo_path text,
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  address text check (address is null or char_length(address) <= 400),
  timezone text not null default 'Asia/Bangkok'
    check (char_length(timezone) between 3 and 80),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint businesses_slug_format check (
    slug = lower(slug)
    and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and char_length(slug) between 3 and 48
  )
);

create unique index businesses_slug_uidx on public.businesses (slug);
create table public.business_memberships (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  role text not null check (role in ('owner', 'manager', 'staff')),
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

create index business_memberships_user_id_idx
  on public.business_memberships (user_id, business_id);

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id)
);

create unique index product_categories_name_uidx
  on public.product_categories (business_id, lower(name));
create index product_categories_sort_idx
  on public.product_categories (business_id, sort_order);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text check (description is null or char_length(description) <= 500),
  sku text check (sku is null or char_length(sku) between 1 and 64),
  price numeric(12, 2) not null check (price >= 0),
  image_path text,
  is_available boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_business_id_id_unique unique (business_id, id),
  constraint products_category_same_business_fk
    foreign key (business_id, category_id)
    references public.product_categories (business_id, id)
    on delete restrict
);

create table public.product_costs (
  business_id uuid not null,
  product_id uuid not null,
  cost_amount numeric(12, 2) not null check (cost_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (business_id, product_id),
  constraint product_costs_product_same_business_fk
    foreign key (business_id, product_id)
    references public.products (business_id, id)
    on delete cascade
);

create index products_store_listing_idx
  on public.products (business_id, is_available, sort_order);
create unique index products_business_sku_uidx
  on public.products (business_id, sku)
  where sku is not null;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger businesses_set_updated_at
before update on public.businesses
for each row execute function private.set_updated_at();

create trigger product_categories_set_updated_at
before update on public.product_categories
for each row execute function private.set_updated_at();

create trigger products_set_updated_at
before update on public.products
for each row execute function private.set_updated_at();

create trigger product_costs_set_updated_at
before update on public.product_costs
for each row execute function private.set_updated_at();

create or replace function private.has_business_role(
  p_business_id uuid,
  p_allowed_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_memberships as membership
    where membership.business_id = p_business_id
      and membership.user_id = (select auth.uid())
      and membership.role = any(p_allowed_roles)
  );
$$;

revoke all on function private.has_business_role(uuid, text[]) from public, anon;
grant execute on function private.has_business_role(uuid, text[]) to authenticated;

create or replace function public.create_business(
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

revoke all on function public.create_business(text, text, text) from public, anon;
grant execute on function public.create_business(text, text, text) to authenticated;

revoke all on table
  public.businesses,
  public.business_memberships,
  public.product_categories,
  public.products,
  public.product_costs
from anon, authenticated;

grant select on public.businesses, public.product_categories, public.products
  to anon, authenticated;
grant select, insert, update, delete on public.product_costs to authenticated;
grant select on public.business_memberships to authenticated;

grant update (
  name,
  business_type,
  description,
  logo_path,
  contact_phone,
  address,
  timezone,
  is_published
) on public.businesses to authenticated;

grant insert, update, delete on public.product_categories, public.products
  to authenticated;

alter table public.businesses enable row level security;
alter table public.business_memberships enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_costs enable row level security;

create policy businesses_public_read
on public.businesses
for select
to anon, authenticated
using (is_published = true);

create policy businesses_member_read
on public.businesses
for select
to authenticated
using (
  (select private.has_business_role(
    id,
    array['owner', 'manager', 'staff']::text[]
  ))
);

create policy businesses_owner_update
on public.businesses
for update
to authenticated
using (
  (select private.has_business_role(id, array['owner']::text[]))
)
with check (
  (select private.has_business_role(id, array['owner']::text[]))
);

create policy memberships_self_or_manager_read
on public.business_memberships
for select
to authenticated
using (
  user_id = (select auth.uid())
  or (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy categories_public_read
on public.product_categories
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.businesses as business
    where business.id = product_categories.business_id
      and business.is_published = true
  )
);

create policy categories_member_read
on public.product_categories
for select
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager', 'staff']::text[]
  ))
);

create policy categories_manager_insert
on public.product_categories
for insert
to authenticated
with check (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy categories_manager_update
on public.product_categories
for update
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
)
with check (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy categories_manager_delete
on public.product_categories
for delete
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy product_costs_manager_read
on public.product_costs
for select
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy product_costs_manager_insert
on public.product_costs
for insert
to authenticated
with check (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy product_costs_manager_update
on public.product_costs
for update
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
)
with check (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy product_costs_manager_delete
on public.product_costs
for delete
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy products_public_read
on public.products
for select
to anon, authenticated
using (
  is_available = true
  and exists (
    select 1
    from public.businesses as business
    where business.id = products.business_id
      and business.is_published = true
  )
);

create policy products_member_read
on public.products
for select
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager', 'staff']::text[]
  ))
);

create policy products_manager_insert
on public.products
for insert
to authenticated
with check (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy products_manager_update
on public.products
for update
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
)
with check (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

create policy products_manager_delete
on public.products
for delete
to authenticated
using (
  (select private.has_business_role(
    business_id,
    array['owner', 'manager']::text[]
  ))
);

comment on table public.businesses is
  'Merchant-owned stores. Public visibility is controlled by is_published.';
comment on table public.business_memberships is
  'User-to-business roles; memberships are created through controlled workflows.';
comment on table public.product_categories is
  'Categories scoped to a single business.';
comment on table public.products is
  'Products scoped to a single business; public storefront fields only.';
comment on table public.product_costs is
  'Private per-product cost data visible only to business owners and managers.';

commit;
