-- Run these in the Supabase SQL editor to prove the security rules hold.
-- Each block simulates a role. Expected results are in the comments.
-- (The editor runs as the owner, so we switch role inside a transaction and roll back.)

-- 1) Anonymous visitors cannot read orders, payments or submissions  -> 0 rows each
begin; set local role anon;
select count(*) as orders_visible from public.orders;                       -- expect 0
select count(*) as submissions_visible from public.payment_submissions;     -- expect 0
rollback;

-- 2) Anonymous visitors cannot write prices, orders or payments        -> each statement fails / affects 0 rows
begin; set local role anon;
update public.products set price_rwf = 1;                                   -- expect 0 rows updated (RLS)
rollback;

-- 3) Customers cannot approve payments or change order status          -> error "Not authorized"
--    (replace the uuid with a real customer's auth.users id)
-- begin;
-- set local role authenticated;
-- select set_config('request.jwt.claims', '{"sub":"<CUSTOMER-UUID>","role":"authenticated"}', true);
-- select public.admin_review_payment('00000000-0000-0000-0000-000000000000', true, null);  -- expect: Not authorized
-- select public.admin_update_order_status('00000000-0000-0000-0000-000000000000', 'delivered', null); -- expect: Not authorized
-- rollback;

-- 4) A customer cannot make themselves admin                           -> permission denied / 0 rows
-- begin;
-- set local role authenticated;
-- select set_config('request.jwt.claims', '{"sub":"<CUSTOMER-UUID>","role":"authenticated"}', true);
-- insert into public.user_roles (user_id, role) values ('<CUSTOMER-UUID>', 'admin');  -- expect: RLS violation
-- rollback;

-- 5) Stock can never go negative (constraint)                          -> check constraint violation
-- begin; update public.products set stock_quantity = -1 where id = (select id from public.products limit 1); rollback;

-- 6) Total consistency constraint on orders                            -> verified by orders_total_consistent
select conname from pg_constraint where conname in ('orders_total_consistent','products_discount_lt_price');

-- 7) RLS enabled everywhere                                            -> every row should show rls = true
select tablename, rowsecurity as rls from pg_tables where schemaname = 'public' order by 1;
