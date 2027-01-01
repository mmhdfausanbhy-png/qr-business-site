begin;

select plan(32);

select has_table('public', 'businesses', 'merchant stores table exists');
select has_table('public', 'business_memberships', 'merchant memberships table exists');
select has_table('public', 'product_categories', 'product categories table exists');
select has_table('public', 'products', 'products table exists');
select has_table('public', 'product_costs', 'private product costs table exists');

select ok((select relrowsecurity from pg_class where oid = 'public.businesses'::regclass), 'businesses has RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.business_memberships'::regclass), 'memberships has RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.product_categories'::regclass), 'categories has RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.products'::regclass), 'products has RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.product_costs'::regclass), 'product costs has RLS enabled');

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'owner-a@example.test', '', now(), now(), now()),
  ('00000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'owner-b@example.test', '', now(), now(), now()),
  ('00000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'owner-c@example.test', '', now(), now(), now()),
  ('00000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'staff-a@example.test', '', now(), now(), now())
on conflict (id) do nothing;

insert into public.businesses (id, name, slug, business_type, is_published)
values
  ('10000000-0000-0000-0000-00000000000a', 'Private Shop A', 'private-shop-a', 'restaurant', false),
  ('10000000-0000-0000-0000-00000000000b', 'Private Shop B', 'private-shop-b', 'retail', false),
  ('10000000-0000-0000-0000-00000000000c', 'Public Shop C', 'public-shop-c', 'cafe', true);

insert into public.business_memberships (business_id, user_id, role)
values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'owner'),
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d', 'staff'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'owner'),
  ('10000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000c', 'owner');

insert into public.product_categories (id, business_id, name)
values
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'Food A'),
  ('20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b', 'Retail B'),
  ('20000000-0000-0000-0000-00000000000c', '10000000-0000-0000-0000-00000000000c', 'Cafe C');

insert into public.products (id, business_id, category_id, name, price)
values
  ('30000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'Product A', 55.00),
  ('30000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'Product B', 35.00),
  ('30000000-0000-0000-0000-00000000000c', '10000000-0000-0000-0000-00000000000c', '20000000-0000-0000-0000-00000000000c', 'Product C', 45.00);

insert into public.product_costs (business_id, product_id, cost_amount)
values ('10000000-0000-0000-0000-00000000000a', '30000000-0000-0000-0000-00000000000a', 25.00);

select throws_ok(
  'insert into public.products (business_id, category_id, name, price) values (''10000000-0000-0000-0000-00000000000a'', ''20000000-0000-0000-0000-00000000000b'', ''Wrong category'', 9.00);',
  '23503',
  null,
  'a product cannot use a category owned by another store'
);

select ok(
  not has_table_privilege('authenticated', 'public.business_memberships', 'INSERT'),
  'authenticated users cannot write memberships directly'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

select is(
  (select count(*)::integer from public.businesses where id = '10000000-0000-0000-0000-00000000000a'),
  1,
  'owner can read their own private store'
);
select is(
  (select count(*)::integer from public.businesses where id = '10000000-0000-0000-0000-00000000000b'),
  0,
  'owner cannot read another private store'
);
select is(
  (select count(*)::integer from public.products where business_id = '10000000-0000-0000-0000-00000000000a'),
  1,
  'owner can read their own products'
);
select is(
  (select count(*)::integer from public.products where business_id = '10000000-0000-0000-0000-00000000000b'),
  0,
  'owner cannot read another private store products'
);
select is(
  (select count(*)::integer from public.product_costs where business_id = '10000000-0000-0000-0000-00000000000a'),
  1,
  'owner can read their own private cost data'
);
select throws_ok(
  'insert into public.products (business_id, name, price) values (''10000000-0000-0000-0000-00000000000b'', ''Cross-tenant attempt'', 12.00);',
  '42501',
  null,
  'owner cannot write products into another store'
);

select lives_ok(
  'update public.products set name = ''Changed by Store A'' where id = ''30000000-0000-0000-0000-00000000000b'';',
  'cross-tenant update is safely filtered by RLS'
);
select lives_ok(
  'delete from public.products where id = ''30000000-0000-0000-0000-00000000000b'';',
  'cross-tenant delete is safely filtered by RLS'
);
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select is(
  (select count(*)::integer
   from public.products
   where id = '30000000-0000-0000-0000-00000000000b'
     and name = 'Product B'),
  1,
  'store B owner confirms its product remains unchanged after store A cross-tenant attempts'
);

set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

select ok(
  public.create_business('Second Shop A', 'second-shop-a', 'retail') is not null,
  'create_business returns the new store ID'
);
select is(
  (select count(*)::integer from public.businesses where slug = 'second-shop-a'),
  1,
  'create_business creates a store for the authenticated caller'
);
select is(
  (select count(*)::integer
   from public.business_memberships as membership
   join public.businesses as business on business.id = membership.business_id
   where business.slug = 'second-shop-a'
     and membership.user_id = '00000000-0000-0000-0000-00000000000a'
     and membership.role = 'owner'),
  1,
  'create_business atomically assigns the caller as owner'
);

set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select is(
  (select count(*)::integer from public.products where business_id = '10000000-0000-0000-0000-00000000000a'),
  1,
  'staff can read storefront products for their assigned store'
);
select is(
  (select count(*)::integer from public.product_costs where business_id = '10000000-0000-0000-0000-00000000000a'),
  0,
  'staff cannot read private product cost data'
);
select throws_ok(
  'insert into public.product_costs (business_id, product_id, cost_amount) values (''10000000-0000-0000-0000-00000000000a'', ''30000000-0000-0000-0000-00000000000a'', 20.00);',
  '42501',
  null,
  'staff cannot write private product cost data'
);

set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select is(
  (select count(*)::integer from public.businesses where id = '10000000-0000-0000-0000-00000000000b'),
  1,
  'second owner can read their own private store'
);

reset role;
set local role anon;
set local request.jwt.claim.sub = '';
select is(
  (select count(*)::integer from public.businesses where id = '10000000-0000-0000-0000-00000000000c'),
  1,
  'anonymous visitors can read a published store'
);
select is(
  (select count(*)::integer from public.businesses where id = '10000000-0000-0000-0000-00000000000a'),
  0,
  'anonymous visitors cannot read an unpublished store'
);
select is(
  (select count(*)::integer from public.products where business_id = '10000000-0000-0000-0000-00000000000c'),
  1,
  'anonymous visitors can read available products in a published store'
);
select is(
  (select count(*)::integer from public.products where business_id = '10000000-0000-0000-0000-00000000000a'),
  0,
  'anonymous visitors cannot read products in an unpublished store'
);

select * from finish();
rollback;
