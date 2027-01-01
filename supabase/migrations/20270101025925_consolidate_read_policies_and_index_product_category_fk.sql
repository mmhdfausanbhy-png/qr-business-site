begin;

drop policy if exists businesses_public_read on public.businesses;
drop policy if exists businesses_member_read on public.businesses;

create policy businesses_public_read
on public.businesses
for select
to anon
using (is_published = true);

create policy businesses_authenticated_read
on public.businesses
for select
to authenticated
using (
  is_published = true
  or (select private.has_business_role(
    id,
    array['owner', 'manager', 'staff']::text[]
  ))
);

drop policy if exists categories_public_read on public.product_categories;
drop policy if exists categories_member_read on public.product_categories;

create policy categories_public_read
on public.product_categories
for select
to anon
using (
  exists (
    select 1
    from public.businesses as business
    where business.id = product_categories.business_id
      and business.is_published = true
  )
);

create policy categories_authenticated_read
on public.product_categories
for select
to authenticated
using (
  exists (
    select 1
    from public.businesses as business
    where business.id = product_categories.business_id
      and business.is_published = true
  )
  or (select private.has_business_role(
    business_id,
    array['owner', 'manager', 'staff']::text[]
  ))
);

drop policy if exists products_public_read on public.products;
drop policy if exists products_member_read on public.products;

create policy products_public_read
on public.products
for select
to anon
using (
  is_available = true
  and exists (
    select 1
    from public.businesses as business
    where business.id = products.business_id
      and business.is_published = true
  )
);

create policy products_authenticated_read
on public.products
for select
to authenticated
using (
  (
    is_available = true
    and exists (
      select 1
      from public.businesses as business
      where business.id = products.business_id
        and business.is_published = true
    )
  )
  or (select private.has_business_role(
    business_id,
    array['owner', 'manager', 'staff']::text[]
  ))
);

create index if not exists products_business_category_idx
  on public.products (business_id, category_id);

commit;
