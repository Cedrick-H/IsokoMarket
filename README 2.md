# ISOKO FRESH MARKET

A real online supermarket for Rwanda: React + Vite + Tailwind front end, Supabase (PostgreSQL, Auth, Storage, Edge Functions) back end, manual **MTN MoMoPay** payments (merchant code **003080**) verified by an administrator, and a full admin dashboard.

> **Status:** the code was written and statically checked (syntax + import/export consistency) but **could not be installed, built or run** in the environment it was generated in (no network). Work through the [testing checklist](#testing-checklist) on your machine before taking real orders.

---

## 1. What you get

| Area | Features |
|---|---|
| Storefront | Home, Shop (search, category/price/stock/discount/best-seller filters, sort, pagination), Product details + reviews, Categories, Special offers, Cart (persisted), Checkout, Payment, Order confirmation, Order tracking, Wishlist, Account (profile, addresses, password), Notifications, About, Contact, FAQ, Privacy, Terms |
| Payments | Manual MoMoPay flow with merchant code `003080`, payment confirmation form (+ optional screenshot), **admin approval/rejection**, rejection reasons, resubmission, refund marking |
| Admin (`/admin`) | Dashboard + charts, Products (images, discounts, featured), Categories (reorder), Orders (filters, statuses, cancel with stock restore, print receipt), Payments, Customers, Inventory (movement history), Promotions (coupons), Delivery (zones, fees, drivers), Reviews/Messages/Newsletter, Store settings |
| Security | RLS on every table, role system (`customer` / `staff` / `admin`), all money/stock changes done in database functions, private screenshot bucket, admin role can never be self-assigned |
| Future | Edge Functions for the official MTN MoMo API (Request to Pay, status check, callback) — disabled until you onboard with MTN |

### Important design decisions
* **Prices are never trusted from the browser.** Checkout sends only product IDs + quantities; the `create_order` database function locks products, checks stock, prices everything, applies the coupon and delivery fee, creates order/items/payment/delivery and deducts stock **in one transaction**.
* **Duplicate submissions** are blocked with an idempotency key (unique column + race handling).
* **Stock cannot go negative** (row locks + `CHECK (stock_quantity >= 0)`).
* **A customer submitting a MoMo reference never marks an order as paid.** Status becomes *Submitted for Verification*; only an admin (verified inside the database function) can approve.
* **Notifications are in-app only.** Nothing pretends an email/WhatsApp was sent.
* **Guest orders** get a private tracking token (stored in the guest's browser and in the order link). Anyone with that link can view the order, so tell guests to keep it private.

---

## 2. Local setup

Requirements: Node.js 18+ and a free [Supabase](https://supabase.com) account.

```bash
npm install
cp .env.example .env      # then fill in the two values below
npm run dev
```

### 2.1 Create the Supabase project
1. Supabase dashboard → **New project** (free plan).
2. **Project Settings → API**: copy the *Project URL* and the *publishable* key (or legacy *anon* key) into `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_xxx
   ```
   Never put a `service_role` / secret key in a `VITE_` variable.
3. **SQL Editor → New query**: paste the entire `schema.sql` and **Run**. It creates all tables, indexes, constraints, RLS policies, functions, storage buckets + policies, the 12 default categories and default store settings. (A copy is in `supabase/migrations/0001_init.sql`.)

### 2.2 Authentication settings
**Authentication → URL Configuration**
* Site URL: `http://localhost:5173` (later your live domain)
* Redirect URLs: add `http://localhost:5173/**` and `https://YOUR-DOMAIN/**`

**Authentication → Providers → Email**: leave enabled. *Confirm email* is your choice: with it on, new customers must click an email link (the built-in free mailer is rate-limited; configure custom SMTP for production). For quick testing you can turn it off.

### 2.3 Create your first administrator
Public sign-up can only ever create customers. To make an admin:
1. Register on the site normally with the admin's email.
2. In the SQL editor run (change the email):
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'you@example.com'
   on conflict do nothing;
   ```
3. Log in again → the account menu now shows **Admin dashboard** (`/admin`).

Use role `'staff'` the same way for people who should only manage Orders and Deliveries (they cannot approve payments, change products or see settings: enforced in the database).

### 2.4 First-time store configuration (do this before launch)
1. **Admin → Store Settings**: check your contact details, WhatsApp number, social links, and the **registered MoMo merchant name** (customers are told to verify it on their phone). Merchant code is preset to `003080`.
2. **Admin → Delivery**: the schema seeds three **placeholder** Kigali districts at **RWF 2,000**. Edit the fees/areas/ETAs to your real ones. With no active zone, customers cannot check out.
3. **Admin → Products**: add products (the shop has no demo data). Upload photos, set stock, discounts and flags.
4. **Admin → Categories**: upload category images (until then the supplied photos are used for a few default categories).

---

## 3. The MoMoPay workflow

1. Customer checks out → order `ISOKO-YYYYMMDD-NNNN` is created, stock is reserved, payment record = *Pending Payment*.
2. Payment page shows merchant code **003080**, merchant name, exact amount, order number and the 7 steps (editable in Store Settings), with a warning to verify merchant name and amount.
3. Customer pays in the MTN MoMo app, then submits: phone, **transaction ID**, amount, optional screenshot → status *Submitted for Verification*.
4. Admin opens **Payments**, compares the transaction with the MTN merchant statement, then **Approve** (→ *Paid*, order *Confirmed*, customer notified) or **Reject** with a reason (customer notified, can resubmit).
5. Order moves: Processing → Ready for Delivery → Out for Delivery → Delivered. Each step notifies the customer.
6. Transaction IDs are unique: the same reference cannot be reused unless the earlier submission was rejected.

Unpaid orders hold stock. **Admin → Orders → Release unpaid orders** cancels orders unpaid for more than N hours (setting in Store Settings) and returns stock. To automate, enable the `pg_cron` extension and schedule:
```sql
select cron.schedule('release-unpaid', '0 * * * *', $$ select public.release_expired_orders(24) $$);
```

### Official MTN MoMo API later
Functions live in `supabase/functions/` (`momo-request-to-pay`, `momo-check-status`, `momo-callback`). They are **inactive** and the website does not call them. After MTN approves your merchant onboarding (the merchant code 003080 is *not* an API credential):
```bash
supabase login && supabase link --project-ref YOUR-REF
supabase secrets set MOMO_API_ENABLED=true MOMO_BASE_URL=... MOMO_TARGET_ENV=... \
  MOMO_SUBSCRIPTION_KEY=... MOMO_API_USER=... MOMO_API_KEY=... MOMO_CURRENCY=RWF \
  MOMO_CALLBACK_SECRET=<long-random> MOMO_CALLBACK_URL="https://YOUR-REF.supabase.co/functions/v1/momo-callback?secret=<same-secret>"
supabase functions deploy momo-request-to-pay
supabase functions deploy momo-check-status
supabase functions deploy momo-callback --no-verify-jwt
```
The functions verify every payment directly with MTN (never trusting a callback body) and mark orders paid only through `system_mark_paid`, which only the service role can execute. You will also need to add a "Pay with MoMo prompt" button in `src/pages/Payment.jsx` that calls `momo-request-to-pay`.

---

## 4. Deployment
Any static host works (Netlify, Vercel, Cloudflare Pages: all free tiers).
* Build command `npm run build`, output `dist/`.
* Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment settings.
* Add an SPA fallback so deep links work: Netlify `public/_redirects` → `/* /index.html 200`; Vercel `vercel.json` → `{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}`.
* Add your live URL to Supabase **Auth → URL Configuration**.
* Generate the sitemap against your live catalogue and replace `YOUR-DOMAIN.com` in `public/robots.txt`:
  `SITE_URL=https://yourdomain.com VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... npm run sitemap`

Free-plan notes: Supabase pauses inactive free projects after about a week and has storage/bandwidth limits. Images are compressed in the browser to WebP (1200px + 400px thumbnails) to stay well within them. Consider the Pro plan once you have real traffic.

---

## 5. Project structure
```
schema.sql                 full database (tables, RLS, functions, storage, seed)
supabase/migrations/       same schema as a migration
supabase/functions/        future MTN MoMo API Edge Functions
supabase/tests/            SQL security checks
src/
  components/{common,layout,products,cart,checkout,admin}
  pages/                   storefront pages   (Static.jsx = About/Contact/FAQ/Privacy/Terms/404)
  admin/                   admin pages (lazy-loaded)
  context/                 Auth, Cart, Wishlist, Settings, Toast
  services/                all Supabase calls (catalog, orders, account, admin, settings)
  hooks/  lib/  utils/
```
Language readiness: user-facing strings are in components (English). To add Kinyarwanda/French later, introduce an i18n library (e.g. `react-i18next`) and extract strings; `profiles.preferred_language` already exists.

---

## 6. Testing checklist
Run each item against your Supabase project (use two browsers/profiles for customer vs admin).

**Customer**
- [ ] Browse, search (try a category name and a word from a description), filter by price/stock/discount, sort, paginate
- [ ] Add to cart, change quantities, cannot exceed stock, cart survives refresh
- [ ] Register, log in/out, forgot/reset password, edit profile, change password, save an address
- [ ] Guest checkout and logged-in checkout; order number format `ISOKO-YYYYMMDD-0001`
- [ ] Payment page shows `003080`, order number, name, phone, exact amount, 7 steps and the verify warning
- [ ] Submit a MoMo reference (with and without screenshot) → status *Submitted for Verification*, order NOT paid
- [ ] Order history, tracking timeline, notifications list, wishlist, coupon at checkout

**Admin**
- [ ] Log in as admin; add/edit product, upload main + extra images, change discount, feature it
- [ ] Add/edit/reorder/delete category (deleting one with products is refused)
- [ ] Inventory: add/remove/set stock; movement history shows it
- [ ] Payments: view screenshot, approve one, reject another with reason; customer sees both
- [ ] Orders: filter by number/phone/date/status; move through statuses; cancel (stock returns); print receipt
- [ ] Delivery: edit zone fee/ETA, disable a zone (disappears at checkout), assign driver, mark delivered
- [ ] Promotions: create coupon with min purchase + dates; test valid/expired
- [ ] Dashboard figures and charts match your test orders; Customers list; Store settings save and appear on the site

**Security** (also see `supabase/tests/security-checks.sql`)
- [ ] Customer visiting `/admin` is redirected; calling `admin_review_payment` as a customer fails with *Not authorized*
- [ ] Customer cannot read another customer's order (try the REST API with their JWT)
- [ ] Editing prices in the browser's DevTools/local storage does not change the charged total
- [ ] Payment screenshot URLs are not publicly accessible
- [ ] Double-click "Place order" creates one order; two browsers buying the last unit: one succeeds, one gets an out-of-stock message
- [ ] Public sign-up cannot create an admin

---

## 7. Things to review before going live
* **Privacy Policy / Terms** are general templates: have them reviewed legally.
* **No rate limiting** on guest endpoints (checkout, contact, newsletter) beyond Supabase defaults. Add Cloudflare Turnstile/hCaptcha and Supabase rate limits if abused.
* **Email/WhatsApp notifications** are not implemented (in-app only). Add them through an authorised provider via an Edge Function triggered by new `notifications` rows.
* Payment verification is manual by design. Always match transaction ID and amount against your MTN merchant statement.
