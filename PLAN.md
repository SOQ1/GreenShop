# Wellness Shop (Mongolia) — Plan

Working name: **GreenShop** (placeholder). Do not use the Herbalife name/logo as your brand; put
"Independent Herbalife distributor" in the footer. Check your distributor agreement: many
restrict price changes, "membership" sold outside the company, and online resale. Ask first.

## 1. Structure
```
/ Home        hero, weekly deals, bestsellers, goals, how-it-works, membership teaser
/shop         grid + category chips + search + sort
/product/:id  gallery, usage, benefits, price (guest / member), favorite, add to cart
/deals        weekly highlights (free-games style)
/membership   benefits, 178,000₮ price, progress, pay
/account      login/register, favorites, orders, points progress
/cart         drawer -> /checkout (QPay)
/order/:code  status: pending -> paid -> ordered -> delivered
/admin        (hidden, Google Sheet is the admin at first)
```

## 2. Motion system (from the motion skills)
Tokens: ease `cubic-bezier(.22,1,.36,1)`, durations 180 / 400 / 800 ms, stagger 60 ms.
| Moment | Motion |
|---|---|
| Load | Logo draw-in, hero text masked rise, floating leaf shapes (slow loop) |
| Scroll | Section reveal, card stagger, number count-up (motion-effects: masked type, count) |
| Cards | Lift + image zoom, price swap guest -> member (chart-morph style) |
| Add to cart | Dot flies to cart icon, badge bounce, drawer slides in |
| Favorite | Heart pop + burst |
| Points bar | Fill animates on view, milestone ticks pulse (milestone-reveal) |
| Weekly deal | Countdown with digit roll (countdown-video skill) |
| Language switch | Text cross-fade, pill slider |
| Checkout | Code reveals char by char, copy button check morph |
| Respect | `prefers-reduced-motion` disables all of the above |
Promo videos later: milestone-reveal for "100 customers", loop-cover for weekly deals, reel-export for Instagram/TikTok.
Use the ComfyUI MCP for hero/product-mood imagery (leaf, smoothie, morning-light) — only for backgrounds, never fake product photos or health claims.

## 3. Pricing — IMPORTANT, check your math
Let R = official Mongolian retail price, cost C = 0.75·R (your 25% distributor discount).
- Guest price = R × 1.10 (your 10% markup). Profit = 0.35R (≈ 32% of price).
- Member price = guest × 0.70 = 0.77R. **Profit = 0.02R — almost nothing**, and below zero once
  you add QPay fee, delivery, or the weekly-deal discounts.
- A 30% member discount only works if your real cost is lower than 0.75R (e.g. you hold a higher
  Herbalife level, 35–42%). Options: member 20–25% off; or discount applies to R not guest price
  with a 5% bonus tier; or membership fee covers the thin margin (178k ≈ 8% of a 2.2M order year).
- Weekly deals (20–30% off) for guests: guest 1.10R × 0.75 = 0.825R > C, fine. Members get the
  better of (member price, deal price) — never stack.
All numbers live in `CONFIG` at the top of `index.html` so you can tune them in one place.

Points bar: each product has `pv` (volume points). Monthly goal 2500 pts -> extra tier discount
(configurable, default +5%) next month. Only paid orders add points.

## 4. Orders + QPay + unique codes
Flow: cart -> checkout -> server creates order with code `GS-XXXXXX-C` (6 chars from a no-ambiguity
alphabet + 1 check char; the server rejects duplicates) -> QPay invoice/QR with the code in the
description -> user pays -> confirmation.
- **Best:** QPay merchant API (invoice create + payment callback). Callback hits your Apps Script
  URL, order flips to PAID automatically, Gmail sent. No manual checking. Needs a QPay merchant account.
- **Fallback (works now):** your static QPay QR image + the code in the transfer note; customer
  presses "I paid"; you match the code in your bank statement / Sheet and tick "Confirmed".
  The Sheet has a Status dropdown and a `MailApp` trigger on change.

## 5. Hosting (free, long run)
GitHub Pages and Blogspot are static; neither can store orders or accounts. Blogspot also can't run
a real login/cart app well. So split it:
| Part | Free service | Limit |
|---|---|---|
| Website | GitHub Pages or Cloudflare Pages | fine |
| Accounts | Firebase Auth (email/Google) | 50k MAU free |
| Orders / log / favorites / points | Google Sheet via Apps Script web app | 10M cells; ~1 sheet-year per ~100k orders |
| Emails | Apps Script `MailApp` (Gmail) | ~100/day free Gmail, 1500 Workspace |
| Images | Cloudinary free, or repo `/img` (compressed WebP) | |
Long run: when orders pass ~50/day, move to Firebase Firestore (50k reads, 20k writes/day free) or
Supabase free tier; the frontend API layer (`api()`) is the only thing you swap. Export the Sheet
monthly to CSV as the "transaction report".
Never put QPay keys in the website — only in Apps Script (Script Properties).

## 6. Ideas for max sales
1. Weekly deal like free games: 1 "bestseller" hook + 2 slow movers, with countdown and "only N left" (use real stock).
2. Starter bundles: "7-day start" with 5–8% bundle discount; bundles raise average order.
3. Free registration wall: show member price greyed next to guest price ("You'd save 62,000₮ as a member").
4. Membership payback calculator: "After ~3 orders membership paid for itself".
5. Points bar + streaks: "Add 480 more pts to unlock +5%".
6. Referral code: friend gets 10,000₮ off first order, you get 10,000₮ credit (pay out in credit, not cash).
7. Reorder reminders by email/SMS at day 25 of a 30-day pack; one-tap "Reorder".
8. Free-shipping threshold bar in cart (e.g. 150,000₮).
9. Favorites price-drop email ("your bookmarked item is on deal").
10. Reviews/photos/before-after from customers (with consent) — more trust than any copy.
11. Share cards: auto-generated Instagram/TikTok vertical clips for weekly deal (reel-export).
12. Mongolian-first SEO + Facebook/Instagram pixel; Messenger "Order via chat" button.
13. Cohort challenge ("30-day challenge", group chat) — retention.
14. Gift cards, Tsagaan Sar / Naadam / New Year campaigns, flash 24h deals.
15. Compliance: no disease/weight-loss guarantees. Use official wording only; add usage disclaimer.

## 7. Build order
1. Static shop + localStorage prototype (done: `index.html`)
2. Apps Script backend + Sheet (`backend/Code.gs`), connect `CONFIG.API_URL`
3. Firebase Auth + real favorites/orders per user
4. Real products (send data: name, R, pv, category, usage, benefits, image)
5. QPay merchant API callback
6. Promo videos and weekly-deal automation (Sheet-driven)
