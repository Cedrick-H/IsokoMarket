-- =====================================================================
-- ISOKO FRESH MARKET — Supabase / PostgreSQL schema
-- Run this whole file once in: Supabase Dashboard -> SQL Editor -> New query.
-- It is safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE where possible).
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- 1. GENERIC HELPERS
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 2. TABLES
-- ---------------------------------------------------------------------

-- 2.1 profiles (one per auth user)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  preferred_language text not null default 'en' check (preferred_language in ('en','rw','fr')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 user_roles (customer | staff | admin). Only admins can write here.
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('customer','staff','admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index if not exists user_roles_user_idx on public.user_roles(user_id);

-- 2.3 categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.4 products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  slug text not null unique,
  description text,
  category_id uuid references public.categories(id) on delete restrict,
  image_path text,
  thumb_path text,
  price_rwf integer not null check (price_rwf >= 0),
  discount_price_rwf integer check (discount_price_rwf is null or (discount_price_rwf >= 0)),
  unit text not null default 'piece' check (unit in ('kg','g','l','ml','piece','pack','bottle','box')),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  effective_price_rwf integer generated always as (coalesce(discount_price_rwf, price_rwf)) stored,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_discount_lt_price check (discount_price_rwf is null or discount_price_rwf < price_rwf)
);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(is_active, created_at desc);
create index if not exists products_price_idx on public.products(effective_price_rwf);
create index if not exists products_featured_idx on public.products(is_featured) where is_featured;
create index if not exists products_name_trgm on public.products using gin (name gin_trgm_ops);
create index if not exists products_desc_trgm on public.products using gin (description gin_trgm_ops);

-- 2.5 product_images (additional images)
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path text not null,
  thumb_path text,
  alt text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images(product_id, sort_order);

-- 2.6 delivery_zones
create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  district text not null,
  sector text,
  fee_rwf integer not null default 0 check (fee_rwf >= 0),
  estimated_time text,
  min_order_rwf integer not null default 0 check (min_order_rwf >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists delivery_zones_area_uq
  on public.delivery_zones (lower(district), lower(coalesce(sector, '')));

-- 2.7 coupons
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  description text,
  discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value integer not null check (discount_value > 0),
  min_purchase_rwf integer not null default 0 check (min_purchase_rwf >= 0),
  max_discount_rwf integer check (max_discount_rwf is null or max_discount_rwf > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  per_user_limit integer not null default 1 check (per_user_limit > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_percent_range check (discount_type <> 'percent' or discount_value <= 100)
);

-- 2.8 orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  guest_token uuid not null default gen_random_uuid(),
  idempotency_key text unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  district text not null,
  sector text,
  cell text,
  village text,
  address_details text not null,
  delivery_instructions text,
  delivery_zone_id uuid references public.delivery_zones(id) on delete set null,
  delivery_zone_name text,
  subtotal_rwf integer not null check (subtotal_rwf >= 0),
  discount_rwf integer not null default 0 check (discount_rwf >= 0),
  delivery_fee_rwf integer not null default 0 check (delivery_fee_rwf >= 0),
  total_rwf integer not null check (total_rwf >= 0),
  coupon_code text,
  order_status text not null default 'pending_payment' check (order_status in
    ('pending_payment','payment_verification','confirmed','processing','ready_for_delivery','out_for_delivery','delivered','cancelled')),
  payment_status text not null default 'pending_payment' check (payment_status in
    ('pending_payment','submitted','paid','rejected','refunded')),
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_total_consistent check (total_rwf = subtotal_rwf - discount_rwf + delivery_fee_rwf)
);
create index if not exists orders_user_idx on public.orders(user_id, created_at desc);
create index if not exists orders_status_idx on public.orders(order_status, created_at desc);
create index if not exists orders_payment_idx on public.orders(payment_status);
create index if not exists orders_phone_idx on public.orders(customer_phone);
create index if not exists orders_created_idx on public.orders(created_at desc);

-- 2.9 order_items (price snapshot at purchase time)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  image_path text,
  unit text,
  unit_price_rwf integer not null check (unit_price_rwf >= 0),
  regular_price_rwf integer not null check (regular_price_rwf >= 0),
  quantity integer not null check (quantity > 0),
  line_total_rwf integer not null check (line_total_rwf >= 0)
);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists order_items_product_idx on public.order_items(product_id);

-- 2.10 payments (one per order)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  method text not null default 'momo_manual' check (method in ('momo_manual','momo_api')),
  merchant_code text,
  amount_rwf integer not null check (amount_rwf >= 0),
  status text not null default 'pending_payment' check (status in
    ('pending_payment','submitted','paid','rejected','refunded')),
  provider_reference text,
  paid_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  refunded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.11 payment_submissions (customer-entered MoMo proof; verified by an admin)
create table if not exists public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete cascade,
  phone text not null,
  transaction_ref text not null,
  amount_paid_rwf integer not null check (amount_paid_rwf > 0),
  screenshot_path text,
  status text not null default 'submitted' check (status in ('submitted','approved','rejected')),
  rejection_reason text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  submitted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists payment_submissions_order_idx on public.payment_submissions(order_id);
create index if not exists payment_submissions_status_idx on public.payment_submissions(status, created_at desc);
-- A transaction reference can only be used once (unless the earlier submission was rejected)
create unique index if not exists payment_submissions_ref_uq
  on public.payment_submissions (upper(transaction_ref)) where status <> 'rejected';

-- 2.12 deliveries
create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  zone_id uuid references public.delivery_zones(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','assigned','out_for_delivery','delivered')),
  driver_name text,
  driver_phone text,
  notes text,
  assigned_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists deliveries_status_idx on public.deliveries(status);

-- 2.13 addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  full_name text,
  phone text,
  district text not null,
  sector text,
  cell text,
  village text,
  details text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses(user_id);

-- 2.14 wishlists + 2.15 wishlist_items
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (wishlist_id, product_id)
);

-- 2.16 coupon_usage
create table if not exists public.coupon_usage (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  order_id uuid not null references public.orders(id) on delete cascade,
  discount_rwf integer not null check (discount_rwf >= 0),
  created_at timestamptz not null default now()
);
create index if not exists coupon_usage_coupon_idx on public.coupon_usage(coupon_id, user_id);

-- 2.17 reviews (only buyers of delivered orders can review; admin approves)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  title text,
  comment text,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index if not exists reviews_product_idx on public.reviews(product_id) where is_approved;

-- 2.18 newsletter_subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists newsletter_email_uq on public.newsletter_subscribers (lower(email));

-- 2.19 inventory_movements
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  change integer not null check (change <> 0),
  quantity_after integer not null check (quantity_after >= 0),
  reason text not null check (reason in ('initial','order','cancellation','restock','adjustment','correction','return')),
  order_id uuid references public.orders(id) on delete set null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists inventory_movements_product_idx on public.inventory_movements(product_id, created_at desc);

-- 2.20 store_settings (key / jsonb value)
create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Supporting tables (not in the 20 required, but needed by the features)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  message text,
  order_id uuid references public.orders(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_status_history_order_idx on public.order_status_history(order_id, created_at);

create table if not exists public.order_counters (
  day date primary key,
  last_value integer not null default 0
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  subject text,
  message text not null,
  is_handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles','categories','products','delivery_zones','coupons','orders','payments','deliveries','addresses']
  loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$s', t);
    execute format('create trigger trg_%1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 3. ROLE HELPERS (security definer so RLS policies can call them)
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','staff'));
$$;

create or replace function public.current_role_name()
returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then 'admin'
    when exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'staff') then 'staff'
    when auth.uid() is not null then 'customer'
    else null end;
$$;

-- New auth user -> profile + customer role. Admin/staff roles can NEVER be self-assigned:
-- they are granted only by running SQL as the project owner (see README).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (new.id,
          nullif(btrim(coalesce(new.raw_user_meta_data->>'full_name','')), ''),
          nullif(btrim(coalesce(new.raw_user_meta_data->>'phone','')), ''),
          new.email)
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'customer') on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Log opening stock when a product is created
create or replace function public.log_initial_stock()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stock_quantity > 0 then
    insert into public.inventory_movements (product_id, change, quantity_after, reason, note, created_by)
    values (new.id, new.stock_quantity, new.stock_quantity, 'initial', 'Opening stock', auth.uid());
  end if;
  return new;
end $$;
drop trigger if exists trg_products_initial_stock on public.products;
create trigger trg_products_initial_stock after insert on public.products
  for each row execute function public.log_initial_stock();

-- ---------------------------------------------------------------------
-- 4. INTERNAL HELPERS
-- ---------------------------------------------------------------------
create or replace function public._notify(p_user uuid, p_type text, p_title text, p_message text, p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_user is null then return; end if;
  insert into public.notifications (user_id, type, title, message, order_id)
  values (p_user, p_type, p_title, p_message, p_order);
end $$;

create or replace function public._log_status(p_order uuid, p_status text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.order_status_history (order_id, status, note, created_by)
  values (p_order, p_status, p_note, auth.uid());
end $$;

create or replace function public.next_order_number()
returns text language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'Africa/Kigali')::date;
  n integer;
begin
  insert into public.order_counters as oc (day, last_value) values (d, 1)
  on conflict (day) do update set last_value = oc.last_value + 1
  returning oc.last_value into n;
  return 'ISOKO-' || to_char(d, 'YYYYMMDD') || '-' || lpad(n::text, 4, '0');
end $$;

-- Coupon evaluation (used by preview + order creation)
create or replace function public.evaluate_coupon(p_code text, p_subtotal integer, p_uid uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c public.coupons%rowtype;
  v_disc integer;
  v_used integer;
begin
  if p_code is null or btrim(p_code) = '' then
    return jsonb_build_object('valid', false, 'message', 'Enter a coupon code');
  end if;
  select * into c from public.coupons where code = upper(btrim(p_code)) and is_active for update;
  if not found then return jsonb_build_object('valid', false, 'message', 'This coupon code is not valid'); end if;
  if c.starts_at is not null and c.starts_at > now() then
    return jsonb_build_object('valid', false, 'message', 'This coupon is not active yet');
  end if;
  if c.ends_at is not null and c.ends_at < now() then
    return jsonb_build_object('valid', false, 'message', 'This coupon has expired');
  end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then
    return jsonb_build_object('valid', false, 'message', 'This coupon has reached its usage limit');
  end if;
  if p_subtotal < c.min_purchase_rwf then
    return jsonb_build_object('valid', false, 'message', 'Minimum purchase for this coupon is RWF ' || c.min_purchase_rwf);
  end if;
  if p_uid is not null then
    select count(*) into v_used from public.coupon_usage where coupon_id = c.id and user_id = p_uid;
    if v_used >= c.per_user_limit then
      return jsonb_build_object('valid', false, 'message', 'You have already used this coupon');
    end if;
  end if;
  if c.discount_type = 'percent' then
    v_disc := floor(p_subtotal * c.discount_value / 100.0);
    if c.max_discount_rwf is not null then v_disc := least(v_disc, c.max_discount_rwf); end if;
  else
    v_disc := c.discount_value;
  end if;
  v_disc := least(v_disc, p_subtotal);
  return jsonb_build_object('valid', true, 'message', 'Coupon applied', 'coupon_id', c.id, 'code', c.code, 'discount', v_disc);
end $$;

create or replace function public.validate_coupon(p_code text, p_subtotal integer)
returns jsonb language sql security definer set search_path = public as $$
  select public.evaluate_coupon(p_code, p_subtotal, auth.uid());
$$;

-- ---------------------------------------------------------------------
-- 5. ORDER CREATION (atomic, server-side pricing, safe stock reservation)
-- ---------------------------------------------------------------------
create or replace function public.create_order(
  p_items jsonb,
  p_customer jsonb,
  p_zone_id uuid,
  p_coupon_code text,
  p_idempotency_key text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.orders%rowtype;
  v_name text := btrim(coalesce(p_customer->>'full_name', ''));
  v_phone text := regexp_replace(coalesce(p_customer->>'phone', ''), '[\s\-]', '', 'g');
  v_email text := nullif(btrim(coalesce(p_customer->>'email', '')), '');
  v_details text := btrim(coalesce(p_customer->>'address_details', ''));
  r record;
  p public.products%rowtype;
  z public.delivery_zones%rowtype;
  v_lines jsonb := '[]'::jsonb;
  v_line jsonb;
  v_unit integer;
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_coupon jsonb;
  v_coupon_id uuid;
  v_coupon_code text;
  v_total integer;
  v_order public.orders%rowtype;
  v_number text;
  v_merchant text;
begin
  if p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'Invalid request. Please refresh and try again.';
  end if;

  -- Repeated submission -> return the order that was already created
  select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.user_id is distinct from v_uid then raise exception 'Invalid request.'; end if;
    return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
      'guest_token', v_existing.guest_token, 'total_rwf', v_existing.total_rwf, 'duplicate', true);
  end if;

  begin
    -- validate customer
    if length(v_name) < 2 then raise exception 'Please enter your full name'; end if;
    if v_phone !~ '^(\+?250|0)?7[0-9]{8}$' then raise exception 'Please enter a valid Rwandan phone number (e.g. 0788 123 456)'; end if;
    if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please enter a valid email address'; end if;
    if length(v_details) < 3 then raise exception 'Please enter your delivery address details'; end if;
    if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
      raise exception 'Your cart is empty';
    end if;
    if jsonb_array_length(p_items) > 100 then raise exception 'Too many items in one order'; end if;

    select * into z from public.delivery_zones where id = p_zone_id and is_active;
    if not found then raise exception 'Delivery is not available for the selected area'; end if;

    -- lock + price every product (sorted by id -> no deadlocks)
    for r in
      select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::integer) as qty
      from jsonb_array_elements(p_items) e
      group by 1 order by 1
    loop
      if r.qty is null or r.qty <= 0 or r.qty > 500 then raise exception 'Invalid quantity in your cart'; end if;
      select * into p from public.products where id = r.product_id for update;
      if not found or not p.is_active then
        raise exception 'A product in your cart is no longer available';
      end if;
      if p.stock_quantity < r.qty then
        raise exception 'Only % available for "%". Please reduce the quantity.', p.stock_quantity, p.name;
      end if;
      v_unit := coalesce(p.discount_price_rwf, p.price_rwf);
      v_subtotal := v_subtotal + v_unit * r.qty;
      v_lines := v_lines || jsonb_build_array(jsonb_build_object(
        'product_id', p.id, 'name', p.name, 'sku', p.sku, 'image', coalesce(p.thumb_path, p.image_path),
        'unit', p.unit, 'unit_price', v_unit, 'regular_price', p.price_rwf, 'qty', r.qty));
    end loop;

    if v_subtotal < z.min_order_rwf then
      raise exception 'The minimum order for this area is RWF %', z.min_order_rwf;
    end if;

    -- coupon
    if p_coupon_code is not null and btrim(p_coupon_code) <> '' then
      v_coupon := public.evaluate_coupon(p_coupon_code, v_subtotal, v_uid);
      if not (v_coupon->>'valid')::boolean then raise exception '%', v_coupon->>'message'; end if;
      v_discount := (v_coupon->>'discount')::integer;
      v_coupon_id := (v_coupon->>'coupon_id')::uuid;
      v_coupon_code := v_coupon->>'code';
    end if;

    v_total := v_subtotal - v_discount + z.fee_rwf;
    v_number := public.next_order_number();

    insert into public.orders (
      order_number, user_id, idempotency_key, customer_name, customer_phone, customer_email,
      district, sector, cell, village, address_details, delivery_instructions,
      delivery_zone_id, delivery_zone_name, subtotal_rwf, discount_rwf, delivery_fee_rwf, total_rwf, coupon_code)
    values (
      v_number, v_uid, p_idempotency_key, v_name, v_phone, v_email,
      z.district,
      coalesce(nullif(btrim(coalesce(p_customer->>'sector','')), ''), z.sector),
      nullif(btrim(coalesce(p_customer->>'cell','')), ''),
      nullif(btrim(coalesce(p_customer->>'village','')), ''),
      v_details,
      nullif(btrim(coalesce(p_customer->>'delivery_instructions','')), ''),
      z.id, z.name, v_subtotal, v_discount, z.fee_rwf, v_total, v_coupon_code)
    returning * into v_order;

    for v_line in select * from jsonb_array_elements(v_lines) loop
      insert into public.order_items (order_id, product_id, product_name, sku, image_path, unit,
                                      unit_price_rwf, regular_price_rwf, quantity, line_total_rwf)
      values (v_order.id, (v_line->>'product_id')::uuid, v_line->>'name', v_line->>'sku', v_line->>'image',
              v_line->>'unit', (v_line->>'unit_price')::integer, (v_line->>'regular_price')::integer,
              (v_line->>'qty')::integer, (v_line->>'unit_price')::integer * (v_line->>'qty')::integer);

      update public.products set stock_quantity = stock_quantity - (v_line->>'qty')::integer
       where id = (v_line->>'product_id')::uuid;

      insert into public.inventory_movements (product_id, change, quantity_after, reason, order_id, note, created_by)
      select p2.id, -(v_line->>'qty')::integer, p2.stock_quantity, 'order', v_order.id, v_order.order_number, v_uid
        from public.products p2 where p2.id = (v_line->>'product_id')::uuid;
    end loop;

    select coalesce(value #>> '{}', '003080') into v_merchant from public.store_settings where key = 'momo_merchant_code';
    insert into public.payments (order_id, method, merchant_code, amount_rwf, status)
    values (v_order.id, 'momo_manual', coalesce(v_merchant, '003080'), v_total, 'pending_payment');

    insert into public.deliveries (order_id, zone_id, status) values (v_order.id, z.id, 'pending');

    if v_coupon_id is not null then
      insert into public.coupon_usage (coupon_id, user_id, order_id, discount_rwf)
      values (v_coupon_id, v_uid, v_order.id, v_discount);
      update public.coupons set used_count = used_count + 1 where id = v_coupon_id;
    end if;

    insert into public.order_status_history (order_id, status, note, created_by)
    values (v_order.id, 'pending_payment', 'Order placed', v_uid);

    perform public._notify(v_uid, 'order_received', 'Order received',
      'We received order ' || v_order.order_number || '. Please pay RWF ' || v_total || ' via MTN MoMoPay to complete it.', v_order.id);

    return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
      'guest_token', v_order.guest_token, 'total_rwf', v_order.total_rwf, 'duplicate', false);
  exception when unique_violation then
    -- two identical submissions raced: hand back the one that won
    select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
    if found and v_existing.user_id is not distinct from v_uid then
      return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
        'guest_token', v_existing.guest_token, 'total_rwf', v_existing.total_rwf, 'duplicate', true);
    end if;
    raise;
  end;
end $$;

-- ---------------------------------------------------------------------
-- 6. ORDER ACCESS FOR CUSTOMERS + GUESTS
-- ---------------------------------------------------------------------
create or replace function public._order_authorized(o public.orders, p_token uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff()
      or (auth.uid() is not null and o.user_id = auth.uid())
      or (p_token is not null and o.guest_token = p_token);
$$;

create or replace function public.get_order_details(p_order_number text, p_token uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o public.orders%rowtype;
begin
  select * into o from public.orders where order_number = upper(btrim(p_order_number));
  if not found then return null; end if;
  if not public._order_authorized(o, p_token) then return null; end if;
  return jsonb_build_object(
    'order', to_jsonb(o) - 'guest_token' - 'idempotency_key',
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.product_name) from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'payment', (select to_jsonb(pm) from public.payments pm where pm.order_id = o.id),
    'submissions', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at desc) from public.payment_submissions s where s.order_id = o.id), '[]'::jsonb),
    'delivery', (select to_jsonb(d) from public.deliveries d where d.order_id = o.id),
    'history', coalesce((select jsonb_agg(jsonb_build_object('status', h.status, 'note', h.note, 'created_at', h.created_at) order by h.created_at)
                         from public.order_status_history h where h.order_id = o.id), '[]'::jsonb)
  );
end $$;

create or replace function public.submit_payment(
  p_order_number text, p_token uuid, p_phone text, p_ref text, p_amount integer, p_screenshot text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o public.orders%rowtype;
  pm public.payments%rowtype;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s\-]', '', 'g');
  v_ref text := upper(btrim(coalesce(p_ref, '')));
begin
  select * into o from public.orders where order_number = upper(btrim(p_order_number)) for update;
  if not found or not public._order_authorized(o, p_token) then raise exception 'Order not found'; end if;
  if o.order_status = 'cancelled' then raise exception 'This order was cancelled'; end if;
  if o.payment_status = 'paid' then raise exception 'This order is already paid'; end if;
  if o.payment_status = 'submitted' then raise exception 'Your payment is already awaiting verification'; end if;
  if o.payment_status = 'refunded' then raise exception 'This order was refunded'; end if;
  if v_phone !~ '^(\+?250|0)?7[0-9]{8}$' then raise exception 'Please enter the MTN phone number you paid from'; end if;
  if v_ref !~ '^[A-Z0-9\-\.]{6,32}$' then raise exception 'Please enter a valid MoMo transaction ID (6-32 letters/numbers)'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Please enter the amount you paid'; end if;
  if p_screenshot is not null and p_screenshot not like (o.id::text || '/%') then raise exception 'Invalid screenshot'; end if;

  select * into pm from public.payments where order_id = o.id for update;

  begin
    insert into public.payment_submissions (order_id, payment_id, phone, transaction_ref, amount_paid_rwf, screenshot_path, submitted_by)
    values (o.id, pm.id, v_phone, v_ref, p_amount, p_screenshot, auth.uid());
  exception when unique_violation then
    raise exception 'This transaction reference has already been submitted';
  end;

  update public.payments set status = 'submitted' where id = pm.id;
  update public.orders set payment_status = 'submitted', order_status = 'payment_verification' where id = o.id;
  insert into public.order_status_history (order_id, status, note, created_by)
  values (o.id, 'payment_verification', 'Payment reference submitted by customer', auth.uid());
  perform public._notify(o.user_id, 'payment_submitted', 'Payment submitted',
    'We received your MoMo reference for ' || o.order_number || '. We will verify it shortly.', o.id);

  return jsonb_build_object('ok', true, 'order_number', o.order_number);
end $$;

-- cancel helper (restores stock + coupon)
create or replace function public._cancel_order(p_order_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  o public.orders%rowtype;
  i record;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if o.order_status = 'cancelled' then raise exception 'Order is already cancelled'; end if;
  if o.order_status = 'delivered' then raise exception 'A delivered order cannot be cancelled'; end if;

  for i in select product_id, quantity from public.order_items where order_id = o.id and product_id is not null order by product_id loop
    update public.products set stock_quantity = stock_quantity + i.quantity where id = i.product_id;
    insert into public.inventory_movements (product_id, change, quantity_after, reason, order_id, note, created_by)
    select p.id, i.quantity, p.stock_quantity, 'cancellation', o.id, 'Order ' || o.order_number || ' cancelled', auth.uid()
      from public.products p where p.id = i.product_id;
  end loop;

  update public.payment_submissions set status = 'rejected', rejection_reason = 'Order cancelled',
         reviewed_at = now(), reviewed_by = auth.uid()
   where order_id = o.id and status = 'submitted';

  update public.coupons set used_count = greatest(used_count - 1, 0)
   where id in (select coupon_id from public.coupon_usage where order_id = o.id);
  delete from public.coupon_usage where order_id = o.id;

  update public.orders set order_status = 'cancelled', cancel_reason = nullif(btrim(coalesce(p_reason,'')), '') where id = o.id;
  update public.deliveries set status = 'pending' where order_id = o.id and status <> 'delivered';
  perform public._log_status(o.id, 'cancelled', coalesce(nullif(btrim(coalesce(p_reason,'')), ''), 'Order cancelled'));
  perform public._notify(o.user_id, 'order_cancelled', 'Order cancelled',
    'Order ' || o.order_number || ' was cancelled.' || case when coalesce(p_reason,'') <> '' then ' Reason: ' || p_reason else '' end, o.id);
end $$;

create or replace function public.cancel_my_order(p_order_number text, p_token uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype;
begin
  select * into o from public.orders where order_number = upper(btrim(p_order_number));
  if not found or not public._order_authorized(o, p_token) then raise exception 'Order not found'; end if;
  if o.order_status <> 'pending_payment' or o.payment_status not in ('pending_payment','rejected') then
    raise exception 'This order can no longer be cancelled online. Please contact support.';
  end if;
  perform public._cancel_order(o.id, 'Cancelled by customer');
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 7. ADMIN / STAFF OPERATIONS (permissions verified inside each function)
-- ---------------------------------------------------------------------
create or replace function public.admin_review_payment(p_submission_id uuid, p_approve boolean, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.payment_submissions%rowtype;
  o public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into s from public.payment_submissions where id = p_submission_id for update;
  if not found then raise exception 'Submission not found'; end if;
  if s.status <> 'submitted' then raise exception 'This submission was already reviewed'; end if;
  select * into o from public.orders where id = s.order_id for update;
  if o.order_status = 'cancelled' then raise exception 'The order is cancelled'; end if;

  if p_approve then
    update public.payment_submissions set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now() where id = s.id;
    update public.payments set status = 'paid', paid_at = now(), verified_by = auth.uid() where order_id = o.id;
    update public.orders set payment_status = 'paid', order_status = 'confirmed' where id = o.id;
    perform public._log_status(o.id, 'confirmed', 'Payment verified (ref ' || s.transaction_ref || ')');
    perform public._notify(o.user_id, 'payment_approved', 'Payment approved',
      'Your payment for ' || o.order_number || ' was verified. Your order is confirmed.', o.id);
    perform public._notify(o.user_id, 'order_confirmed', 'Order confirmed',
      'Order ' || o.order_number || ' is confirmed and will be prepared soon.', o.id);
  else
    if p_reason is null or btrim(p_reason) = '' then raise exception 'Please give a rejection reason'; end if;
    update public.payment_submissions set status = 'rejected', rejection_reason = btrim(p_reason),
           reviewed_by = auth.uid(), reviewed_at = now() where id = s.id;
    update public.payments set status = 'rejected' where order_id = o.id;
    update public.orders set payment_status = 'rejected', order_status = 'pending_payment' where id = o.id;
    perform public._log_status(o.id, 'pending_payment', 'Payment rejected: ' || btrim(p_reason));
    perform public._notify(o.user_id, 'payment_rejected', 'Payment rejected',
      'We could not verify your payment for ' || o.order_number || '. Reason: ' || btrim(p_reason) || '. Please submit the correct details.', o.id);
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_refund_payment(p_order_id uuid, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if o.payment_status <> 'paid' then raise exception 'Only paid orders can be marked as refunded'; end if;
  update public.payments set status = 'refunded', refunded_at = now() where order_id = o.id;
  update public.orders set payment_status = 'refunded' where id = o.id;
  perform public._log_status(o.id, o.order_status, 'Payment marked as refunded' || coalesce(': ' || nullif(btrim(p_note), ''), ''));
  perform public._notify(o.user_id, 'payment_refunded', 'Payment refunded',
    'Your payment for ' || o.order_number || ' was marked as refunded.', o.id);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_update_order_status(p_order_id uuid, p_status text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o public.orders%rowtype;
  v_title text;
  v_msg text;
  v_type text;
begin
  if not public.is_staff() then raise exception 'Not authorized'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if p_status not in ('confirmed','processing','ready_for_delivery','out_for_delivery','delivered','cancelled') then
    raise exception 'Invalid status';
  end if;
  if p_status = 'cancelled' then
    perform public._cancel_order(o.id, p_note);
    return jsonb_build_object('ok', true);
  end if;
  if o.order_status in ('cancelled','delivered') then raise exception 'This order is already closed'; end if;
  if o.payment_status <> 'paid' then raise exception 'Payment must be verified before the order can progress'; end if;

  update public.orders set order_status = p_status where id = o.id;
  if p_status = 'out_for_delivery' then
    update public.deliveries set status = 'out_for_delivery' where order_id = o.id;
  elsif p_status = 'delivered' then
    update public.deliveries set status = 'delivered', delivered_at = now() where order_id = o.id;
  end if;
  perform public._log_status(o.id, p_status, nullif(btrim(coalesce(p_note, '')), ''));

  v_type := 'order_' || p_status;
  v_title := case p_status
    when 'confirmed' then 'Order confirmed'
    when 'processing' then 'Order processing'
    when 'ready_for_delivery' then 'Ready for delivery'
    when 'out_for_delivery' then 'Out for delivery'
    when 'delivered' then 'Order delivered' end;
  v_msg := case p_status
    when 'confirmed' then 'Order ' || o.order_number || ' is confirmed.'
    when 'processing' then 'We are preparing order ' || o.order_number || '.'
    when 'ready_for_delivery' then 'Order ' || o.order_number || ' is packed and ready for delivery.'
    when 'out_for_delivery' then 'Order ' || o.order_number || ' is on its way to you.'
    when 'delivered' then 'Order ' || o.order_number || ' was delivered. Enjoy!' end;
  perform public._notify(o.user_id, v_type, v_title, v_msg, o.id);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_adjust_stock(p_product_id uuid, p_delta integer, p_reason text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.products%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if p_delta = 0 then raise exception 'Enter a quantity other than zero'; end if;
  if p_reason not in ('restock','adjustment','correction','return') then raise exception 'Invalid reason'; end if;
  select * into p from public.products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;
  if p.stock_quantity + p_delta < 0 then raise exception 'Stock cannot go below zero (current stock: %)', p.stock_quantity; end if;
  update public.products set stock_quantity = stock_quantity + p_delta where id = p.id;
  insert into public.inventory_movements (product_id, change, quantity_after, reason, note, created_by)
  values (p.id, p_delta, p.stock_quantity + p_delta, p_reason, nullif(btrim(coalesce(p_note,'')), ''), auth.uid());
  return jsonb_build_object('ok', true, 'stock', p.stock_quantity + p_delta);
end $$;

-- Free stock held by unpaid orders (run manually from admin, or schedule with pg_cron — see README)
create or replace function public.release_expired_orders(p_hours integer default 24)
returns integer language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  if not (public.is_admin() or session_user = 'postgres') then raise exception 'Not authorized'; end if;
  for r in select id from public.orders
            where order_status = 'pending_payment' and payment_status in ('pending_payment','rejected')
              and created_at < now() - make_interval(hours => greatest(p_hours, 1))
  loop
    perform public._cancel_order(r.id, 'Payment not received in time');
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------------
-- 8. ANALYTICS + REPORTING (admin only)
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return jsonb_build_object(
    'total_revenue', coalesce((select sum(total_rwf) from public.orders where payment_status = 'paid' and order_status <> 'cancelled'), 0),
    'total_orders', (select count(*) from public.orders),
    'total_customers', (select count(*) from public.user_roles where role = 'customer'),
    'total_products', (select count(*) from public.products where is_active),
    'pending_orders', (select count(*) from public.orders where order_status in
        ('pending_payment','payment_verification','confirmed','processing','ready_for_delivery','out_for_delivery')),
    'pending_payments', (select count(*) from public.payment_submissions where status = 'submitted'),
    'completed_deliveries', (select count(*) from public.orders where order_status = 'delivered'),
    'low_stock', (select count(*) from public.products where is_active and stock_quantity <= low_stock_threshold)
  );
end $$;

create or replace function public.admin_sales_series(p_period text, p_days integer)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if p_period not in ('day','week','month') then raise exception 'Invalid period'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('bucket', b, 'revenue', rev, 'orders', cnt) order by b)
    from (
      select date_trunc(p_period, created_at at time zone 'Africa/Kigali')::date as b,
             sum(total_rwf) as rev, count(*) as cnt
        from public.orders
       where payment_status = 'paid' and order_status <> 'cancelled'
         and created_at >= now() - make_interval(days => greatest(p_days, 1))
       group by 1
    ) t), '[]'::jsonb);
end $$;

create or replace function public.admin_sales_by_category(p_days integer default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('category', cat, 'revenue', rev) order by rev desc)
    from (
      select coalesce(c.name, 'Uncategorised') as cat, sum(oi.line_total_rwf) as rev
        from public.order_items oi
        join public.orders o on o.id = oi.order_id
        left join public.products p on p.id = oi.product_id
        left join public.categories c on c.id = p.category_id
       where o.payment_status = 'paid' and o.order_status <> 'cancelled'
         and o.created_at >= now() - make_interval(days => greatest(p_days, 1))
       group by 1
    ) t), '[]'::jsonb);
end $$;

create or replace function public.admin_top_products(p_days integer default 30, p_limit integer default 8)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('name', nm, 'quantity', q, 'revenue', rev) order by q desc)
    from (
      select oi.product_name as nm, sum(oi.quantity) as q, sum(oi.line_total_rwf) as rev
        from public.order_items oi join public.orders o on o.id = oi.order_id
       where o.payment_status = 'paid' and o.order_status <> 'cancelled'
         and o.created_at >= now() - make_interval(days => greatest(p_days, 1))
       group by oi.product_name order by sum(oi.quantity) desc limit greatest(p_limit, 1)
    ) t), '[]'::jsonb);
end $$;

create or replace function public.admin_customers()
returns table (id uuid, full_name text, email text, phone text, created_at timestamptz, orders_count bigint, total_spent bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return query
    select p.id, p.full_name, p.email, p.phone, p.created_at,
           count(o.id) filter (where o.order_status <> 'cancelled'),
           coalesce(sum(o.total_rwf) filter (where o.payment_status = 'paid' and o.order_status <> 'cancelled'), 0)::bigint
      from public.profiles p
      left join public.orders o on o.user_id = p.id
     group by p.id
     order by p.created_at desc;
end $$;

-- Public aggregate: best sellers from REAL sales (no private data exposed)
create or replace function public.get_best_sellers(p_limit integer default 8)
returns table (product_id uuid, qty_sold bigint)
language sql stable security definer set search_path = public as $$
  select oi.product_id, sum(oi.quantity)::bigint
    from public.order_items oi join public.orders o on o.id = oi.order_id
   where oi.product_id is not null and o.payment_status = 'paid' and o.order_status <> 'cancelled'
   group by oi.product_id order by sum(oi.quantity) desc limit greatest(p_limit, 1);
$$;

-- Public rating summary (so product cards can show stars without exposing reviews table writes)
create or replace function public.has_purchased(p_product uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
     where oi.product_id = p_product and o.user_id = auth.uid() and o.order_status = 'delivered');
$$;

-- Newsletter + contact form (anonymous-safe RPCs; tables stay closed)
create or replace function public.subscribe_newsletter(p_email text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v text := lower(btrim(coalesce(p_email, '')));
begin
  if v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v) > 200 then raise exception 'Please enter a valid email address'; end if;
  insert into public.newsletter_subscribers (email) values (v)
  on conflict (lower(email)) do update set is_active = true;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.send_contact_message(p_name text, p_email text, p_phone text, p_subject text, p_message text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'Please enter your name'; end if;
  if length(btrim(coalesce(p_message, ''))) < 5 then raise exception 'Please write your message'; end if;
  if length(p_message) > 3000 then raise exception 'Message is too long'; end if;
  if coalesce(btrim(p_email), '') = '' and coalesce(btrim(p_phone), '') = '' then
    raise exception 'Please give an email or phone number so we can reply';
  end if;
  insert into public.contact_messages (name, email, phone, subject, message)
  values (btrim(p_name), nullif(btrim(coalesce(p_email,'')), ''), nullif(btrim(coalesce(p_phone,'')), ''),
          nullif(btrim(coalesce(p_subject,'')), ''), btrim(p_message));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 9. FUTURE: official MTN MoMo API -> only the server (service_role) may call this
--    Used by the Edge Function after it has verified the transaction with MTN.
-- ---------------------------------------------------------------------
create or replace function public.system_mark_paid(p_order_id uuid, p_provider_ref text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if o.payment_status = 'paid' then return jsonb_build_object('ok', true, 'already', true); end if;
  if o.order_status = 'cancelled' then raise exception 'Order is cancelled'; end if;
  update public.payments set status = 'paid', paid_at = now(), provider_reference = p_provider_ref, method = 'momo_api'
   where order_id = o.id;
  update public.orders set payment_status = 'paid', order_status = 'confirmed' where id = o.id;
  insert into public.order_status_history (order_id, status, note) values (o.id, 'confirmed', 'Payment confirmed by MTN MoMo API');
  perform public._notify(o.user_id, 'payment_approved', 'Payment approved', 'Your payment for ' || o.order_number || ' was confirmed.', o.id);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.payment_submissions enable row level security;
alter table public.deliveries enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.coupon_usage enable row level security;
alter table public.reviews enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.store_settings enable row level security;
alter table public.notifications enable row level security;
alter table public.order_status_history enable row level security;
alter table public.order_counters enable row level security;
alter table public.contact_messages enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_staff());
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- user_roles: users may read their own roles; only admins can change roles
drop policy if exists user_roles_select on public.user_roles;
create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists user_roles_admin_write on public.user_roles;
create policy user_roles_admin_write on public.user_roles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- categories
drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories for select to anon, authenticated
  using (is_active or public.is_admin());
drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- products
drop policy if exists products_select on public.products;
create policy products_select on public.products for select to anon, authenticated
  using (is_active or public.is_admin());
drop policy if exists products_admin_write on public.products;
create policy products_admin_write on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- product_images
drop policy if exists product_images_select on public.product_images;
create policy product_images_select on public.product_images for select to anon, authenticated using (true);
drop policy if exists product_images_admin_write on public.product_images;
create policy product_images_admin_write on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- delivery_zones
drop policy if exists delivery_zones_select on public.delivery_zones;
create policy delivery_zones_select on public.delivery_zones for select to anon, authenticated
  using (is_active or public.is_staff());
drop policy if exists delivery_zones_admin_write on public.delivery_zones;
create policy delivery_zones_admin_write on public.delivery_zones for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- coupons: admin only (customers use validate_coupon RPC)
drop policy if exists coupons_admin on public.coupons;
create policy coupons_admin on public.coupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- orders: read-only for owners; ALL writes go through security-definer functions
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_staff())));

drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_staff())));

drop policy if exists payment_submissions_select on public.payment_submissions;
create policy payment_submissions_select on public.payment_submissions for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_staff())));

drop policy if exists order_history_select on public.order_status_history;
create policy order_history_select on public.order_status_history for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_staff())));

-- deliveries: owners read; staff read + update (assign driver)
drop policy if exists deliveries_select on public.deliveries;
create policy deliveries_select on public.deliveries for select to authenticated
  using (public.is_staff() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
drop policy if exists deliveries_staff_update on public.deliveries;
create policy deliveries_staff_update on public.deliveries for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- addresses
drop policy if exists addresses_own on public.addresses;
create policy addresses_own on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- wishlists
drop policy if exists wishlists_own on public.wishlists;
create policy wishlists_own on public.wishlists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists wishlist_items_own on public.wishlist_items;
create policy wishlist_items_own on public.wishlist_items for all to authenticated
  using (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())))
  with check (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())));

-- coupon_usage
drop policy if exists coupon_usage_select on public.coupon_usage;
create policy coupon_usage_select on public.coupon_usage for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- reviews
drop policy if exists reviews_select on public.reviews;
create policy reviews_select on public.reviews for select to anon, authenticated
  using (is_approved or user_id = (select auth.uid()) or public.is_admin());
drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and is_approved = false and public.has_purchased(product_id));
drop policy if exists reviews_update_admin on public.reviews;
create policy reviews_update_admin on public.reviews for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists reviews_delete on public.reviews;
create policy reviews_delete on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- newsletter / contact: admin read only (inserts happen through RPCs)
drop policy if exists newsletter_admin on public.newsletter_subscribers;
create policy newsletter_admin on public.newsletter_subscribers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists contact_admin on public.contact_messages;
create policy contact_admin on public.contact_messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- inventory movements: staff can read; writes only through functions
drop policy if exists inventory_select on public.inventory_movements;
create policy inventory_select on public.inventory_movements for select to authenticated
  using (public.is_staff());

-- store settings: public read (contact details, payment instructions); admin write
drop policy if exists store_settings_select on public.store_settings;
create policy store_settings_select on public.store_settings for select to anon, authenticated using (true);
drop policy if exists store_settings_admin on public.store_settings;
create policy store_settings_admin on public.store_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- notifications
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

-- order_counters: no policies at all => no direct access (functions bypass via security definer)

-- Customers must not be able to edit anything except is_read on notifications
revoke update on public.notifications from authenticated;
grant update (is_read) on public.notifications to authenticated;

-- ---------------------------------------------------------------------
-- 11. FUNCTION PERMISSIONS (lock everything, then open only what's needed)
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.current_role_name() to authenticated;
grant execute on function public.has_purchased(uuid) to authenticated;

grant execute on function public.validate_coupon(text, integer) to anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb, uuid, text, text) to anon, authenticated;
grant execute on function public.get_order_details(text, uuid) to anon, authenticated;
grant execute on function public.submit_payment(text, uuid, text, text, integer, text) to anon, authenticated;
grant execute on function public.cancel_my_order(text, uuid) to anon, authenticated;
grant execute on function public.get_best_sellers(integer) to anon, authenticated;
grant execute on function public.subscribe_newsletter(text) to anon, authenticated;
grant execute on function public.send_contact_message(text, text, text, text, text) to anon, authenticated;

-- admin/staff functions: callable by logged-in users, but each one re-checks the role internally
grant execute on function public.admin_review_payment(uuid, boolean, text) to authenticated;
grant execute on function public.admin_refund_payment(uuid, text) to authenticated;
grant execute on function public.admin_update_order_status(uuid, text, text) to authenticated;
grant execute on function public.admin_adjust_stock(uuid, integer, text, text) to authenticated;
grant execute on function public.release_expired_orders(integer) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_sales_series(text, integer) to authenticated;
grant execute on function public.admin_sales_by_category(integer) to authenticated;
grant execute on function public.admin_top_products(integer, integer) to authenticated;
grant execute on function public.admin_customers() to authenticated;

-- server-only (Edge Functions using the service role)
grant execute on function public.system_mark_paid(uuid, text) to service_role;

-- ---------------------------------------------------------------------
-- 12. STORAGE BUCKETS + POLICIES
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images',  'product-images',  true,  3145728, array['image/jpeg','image/png','image/webp']),
  ('category-images', 'category-images', true,  3145728, array['image/jpeg','image/png','image/webp']),
  ('banners',         'banners',         true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('payment-screenshots', 'payment-screenshots', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- helpers for the private screenshots bucket (path = <order_id>/<file>)
create or replace function public.can_upload_payment_proof(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.orders o
     where o.id::text = (storage.foldername(p_name))[1]
       and o.order_status in ('pending_payment')
       and (o.user_id is null or o.user_id = auth.uid()));
$$;
create or replace function public.owns_payment_proof(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.orders o
     where o.id::text = (storage.foldername(p_name))[1] and o.user_id = auth.uid());
$$;
grant execute on function public.can_upload_payment_proof(text) to anon, authenticated;
grant execute on function public.owns_payment_proof(text) to anon, authenticated;

drop policy if exists "public read store images" on storage.objects;
create policy "public read store images" on storage.objects for select to anon, authenticated
  using (bucket_id in ('product-images','category-images','banners'));

drop policy if exists "admin write store images" on storage.objects;
create policy "admin write store images" on storage.objects for insert to authenticated
  with check (bucket_id in ('product-images','category-images','banners') and public.is_admin());
drop policy if exists "admin update store images" on storage.objects;
create policy "admin update store images" on storage.objects for update to authenticated
  using (bucket_id in ('product-images','category-images','banners') and public.is_admin());
drop policy if exists "admin delete store images" on storage.objects;
create policy "admin delete store images" on storage.objects for delete to authenticated
  using (bucket_id in ('product-images','category-images','banners') and public.is_admin());

drop policy if exists "upload payment proof" on storage.objects;
create policy "upload payment proof" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'payment-screenshots' and public.can_upload_payment_proof(name));
drop policy if exists "read payment proof" on storage.objects;
create policy "read payment proof" on storage.objects for select to authenticated
  using (bucket_id = 'payment-screenshots' and (public.is_staff() or public.owns_payment_proof(name)));
drop policy if exists "admin delete payment proof" on storage.objects;
create policy "admin delete payment proof" on storage.objects for delete to authenticated
  using (bucket_id = 'payment-screenshots' and public.is_admin());

-- ---------------------------------------------------------------------
-- 13. SEED DATA (categories, settings, starter delivery zones)
-- ---------------------------------------------------------------------
insert into public.categories (name, slug, sort_order) values
  ('Fresh Fruits',        'fresh-fruits',        1),
  ('Fresh Vegetables',    'fresh-vegetables',    2),
  ('Meat & Poultry',      'meat-poultry',        3),
  ('Fish & Seafood',      'fish-seafood',        4),
  ('Dairy Products',      'dairy-products',      5),
  ('Bakery Products',     'bakery-products',     6),
  ('Beverages',           'beverages',           7),
  ('Grains & Cereals',    'grains-cereals',      8),
  ('Cooking Essentials',  'cooking-essentials',  9),
  ('Packaged Foods',      'packaged-foods',     10),
  ('Snacks',              'snacks',             11),
  ('Household Essentials','household-essentials',12)
on conflict (slug) do nothing;

insert into public.store_settings (key, value) values
  ('store_name',          '"ISOKO FRESH MARKET"'),
  ('tagline',             '"Freshness Delivered to Your Door."'),
  ('contact_email',       '"drickhabby@gmail.com"'),
  ('contact_phone',       '"+250 737 699 012"'),
  ('whatsapp_number',     '"250737699012"'),
  ('business_address',    '"Kigali, Rwanda"'),
  ('opening_hours',       '"Mon - Sun: 7:00 AM - 8:00 PM"'),
  ('announcement',        '"Free fresh produce quality check on every order. Pay securely with MTN MoMoPay."'),
  ('social_links',        '{"facebook":"","instagram":"","twitter":"","tiktok":""}'),
  ('momo_merchant_code',  '"003080"'),
  ('momo_merchant_name',  '"ISOKO FRESH MARKET"'),
  ('payment_instructions','["Open MTN Mobile Money on your phone.","Select the merchant payment option.","Enter merchant code: 003080.","Enter the exact order amount.","Confirm the payment using your MTN MoMo PIN.","Return to ISOKO FRESH MARKET.","Enter the transaction reference in the payment confirmation form."]'),
  ('delivery_info',       '"We deliver across the areas listed at checkout. Delivery fees and estimated times depend on your area."'),
  ('unpaid_order_hours',  '24')
on conflict (key) do nothing;

-- Starter zones (PLACEHOLDER fees - edit in Admin > Delivery before going live)
insert into public.delivery_zones (name, district, sector, fee_rwf, estimated_time, sort_order) values
  ('Gasabo',     'Gasabo',     null, 2000, 'Same day (2-4 hours)', 1),
  ('Kicukiro',   'Kicukiro',   null, 2000, 'Same day (2-4 hours)', 2),
  ('Nyarugenge', 'Nyarugenge', null, 2000, 'Same day (2-4 hours)', 3)
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 14. CREATE YOUR FIRST ADMIN (run manually, AFTER that person has registered on the site)
--     Replace the e-mail, then run this single statement in the SQL editor:
--
--   insert into public.user_roles (user_id, role)
--   select id, 'admin' from auth.users where email = 'you@example.com'
--   on conflict do nothing;
--
-- Staff (orders + deliveries only) use role 'staff' in the same way.
-- ---------------------------------------------------------------------
