# Payments setup (Lemon Squeezy + Neon)

PsychoTech Prep uses **Lemon Squeezy** as Merchant of Record (VAT/invoices) and **Neon** to store entitlements after webhooks.

## 1. Create products in Lemon Squeezy

Name products/variants so the webhook parser can map them (see `server/entitlements.ts` → `planFromProductName`).

| SKU | Suggested product name | Variant | Type | Price |
|-----|------------------------|---------|------|-------|
| Plus monthly | `Plus subscription` | exam name e.g. `Psychotech` / `SAT` | Subscription | ₪39/mo |
| Plus yearly | `Plus subscription` | same + yearly | Subscription | ₪149/yr |
| Pro monthly | `Pro all exams` | `Pro` | Subscription | ₪59/mo |
| Pro yearly | `Pro all exams` | `Pro yearly` | Subscription | ₪249/yr |
| Exam pass | `Exam pass` | `SAT` / `Psychometric` / `Psychotech`… | License / one-time | ₪99 |
| Energy S/M/L | `Energy pack` | `15` / `Medium 40` / `Large 100` | One-time | ₪9 / ₪19 / ₪39 |
| Org 10/25/50 | `Organization Team` | `10 seats` / `25 seats` / `50 seats` | One-time or yearly | ₪1,190 / ₪2,490 / ₪4,490 |

**Rules the code understands**

- `pro` / `bundle` / `כל המבחנים` → Pro (all exams)
- `org` / `team` / `ארגון` + `10|25|50` → Org seats
- `energy` / `אנרגיה` / `חיים` + size → energy credit
- Exam words (`SAT`, `GMAT`, `Psychometric`, `פסיכוטכני`, `משטרה`, `צו ראשון`…) → Plus scoped to that exam

Enable **license keys** on one-time exam passes so buyers can paste a key on `/upgrade` without an account. Subscriptions should include the buyer email so the Neon webhook can grant access after they register with the same email.

## 2. Webhook

1. Lemon Dashboard → Settings → Webhooks  
2. URL: `https://YOUR_DOMAIN/api/webhooks/lemonsqueezy`  
3. Secret → `LEMONSQUEEZY_WEBHOOK_SECRET` (Vercel + local `.env.local`)  
4. Events: `order_created`, `license_key_created`, `subscription_created`, `subscription_payment_success`

Run schema if needed: `npm run db:migrate`.

## 3. Vercel / Vite env

Copy from `.env.example`. Minimum to go live:

```
VITE_PAYWALL=on
VITE_CHECKOUT_URL_PLUS_MONTHLY=https://...
VITE_CHECKOUT_URL_PLUS_YEARLY=https://...
VITE_CHECKOUT_URL_PRO_MONTHLY=https://...
VITE_CHECKOUT_URL_PRO_YEARLY=https://...
VITE_CHECKOUT_URL=https://...   # one-time exam pass fallback
LEMONSQUEEZY_WEBHOOK_SECRET=...
DATABASE_URL=...
AUTH_SECRET=...
```

Optional: energy + org checkout URLs, per-exam `VITE_CHECKOUT_URL_SAT`, etc.

## 4. Buyer flow

1. Free user hits energy/limit → `/upgrade`  
2. Pays on Lemon → email + optional license key  
3. Registers/logs in with **same email** → webhook writes `entitlements` (or energy / org)  
4. Or pastes license key on `/upgrade` for offline-style activation  
5. Org members: owner gets invite code → `POST /api/org/redeem` from Settings/Upgrade  

## 5. Go-live checklist

- [ ] Products + variants named as above  
- [ ] Checkout URLs pasted into Vercel env  
- [ ] Webhook returns 200 on a test event  
- [ ] Test buy with Lemon test mode → `/api/auth/me` shows `plus`/`pro`/`org`  
- [ ] `VITE_PAYWALL=on` on production  
- [ ] Custom domain DNS pointed at Vercel  
