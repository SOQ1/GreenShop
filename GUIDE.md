# Setup guides

## A. Deploy to GitHub Pages (free)
1. github.com -> New repository `greenshop` (Public; Pages on free plans needs public).
2. Upload `index.html`, `terms.html`, `img/qpay.webp` (Add file > Upload files).
3. Settings > Pages > Source: `main` / root > Save. Site: `https://<you>.github.io/greenshop/`.
Note: everything in the repo is public, including your QPay QR. Never commit keys or your Gmail address.

## B. Hidden email + Google Sheet backend
The Gmail address must live ONLY in Apps Script, never in the website files.
1. sheets.new -> tabs `Orders`, `Favs`. Orders row 1:
   Code | CreatedAt | Email | Name | Phone | Kind | Items | Total | Status | PaidClaimAt | ConfirmedAt | Terms
2. Extensions > Apps Script, paste `backend/Code.gs`.
3. Project Settings > Script properties > add `ADMIN_EMAIL` = your Gmail.
4. Deploy > New deployment > Web app: Execute as *Me*, Access *Anyone* -> copy URL into `CONFIG.API_URL`.
5. Triggers (clock icon) > Add: function `onStatusEdit`, event "From spreadsheet / On edit".
6. Status column: Data > Data validation > dropdown PENDING, CLAIMED, PAID, ORDERED, DELIVERED, CANCELLED.
The sheet itself is private (only you). Visitors only ever talk to the web-app URL.

## B2. Points by phone (tiers)
Add a third tab `Points` with row 1: `Phone | Points | Note`. Add a row (or add to an existing one) whenever a customer buys; several rows for one phone are summed. Re-deploy the Apps Script (Deploy > Manage deployments > edit > New version). At 1,000 total points the customer sees price = your Herbalife price + 10%; at 2,500 the second tier (`TIER2_MARKUP` in `CONFIG`, placeholder 5%) applies. Until `API_URL` is set, points only exist in the visitor's own browser (demo).

## C. QPay merchant API (how to get it; verify details on QPay's current docs)
Your current QR is a personal bank QR: it has no fixed amount and nothing tells the bank which order was paid,
so you match codes by eye. The merchant API fixes that:
1. Apply for a **QPay merchant account** (qpay.mn -> merchant / "Байгууллага холбогдох", or through your bank's QPay desk).
   You need a registered business or sole proprietor (ХХК / ӨМЧ / ИТХ-аар бүртгэлтэй хувь хүн), bank account, ID. Ask for **API access** (they email `username` and `password` + sandbox).
2. Docs: developer.qpay.mn. The flow:
   - `POST /v2/auth/token` (Basic auth with username/password) -> access token
   - `POST /v2/invoice` with `invoice_code`, `sender_invoice_no` = your order code, `amount`, `callback_url`, description = order code -> returns QR image/text + bank deep links
   - QPay calls your `callback_url` when paid; you confirm with `POST /v2/payment/check`
3. Put credentials in Apps Script *Script properties* (`QPAY_USER`, `QPAY_PASS`). Never in the website.
4. In `Code.gs` `createOrder`: call token + invoice, return `qr_image` to the page; in `doGet` with `?qpay=1&code=` call `payment/check` first, then `setStatus(code,"PAID")`.
5. Result: each order gets its own exact-amount QR; payment flips the Sheet to PAID automatically and the Gmail goes out. No eyeballing.
I can write steps 4's code as soon as you have sandbox credentials. Until then the static QR works.

## D. Later: Firebase (accounts) + Firestore (orders)
1. console.firebase.google.com -> Add project -> Build > Authentication > Sign-in method: Email/Password + Google.
2. Build > Firestore Database > production mode. Collections: `users/{uid}` (name, phone, member, points{month,value}), `orders/{code}` (items,total,status,uid,termsVersion), `favs` inside users.
3. Add the web SDK (CDN `firebase@10` modular) to `index.html`; replace the demo `openAuth`/`LS` user code with `createUserWithEmailAndPassword` / `signInWithEmailAndPassword`; replace `api()` with `setDoc/getDocs`.
4. Security rules (important): a user can read/write only their own `users/{uid}` and read only their own orders; members flag, order status and points can be written only by you (use the Admin SDK / a Cloud Function, or the Apps Script path). Never let the browser set `member:true` or `status:"paid"`.
5. Free (Spark) limits: 50k reads, 20k writes/day, 1GiB. Plenty for years of a small shop.
Supabase alternative: supabase.com -> new project -> Authentication + Postgres tables `profiles`, `orders`, with Row Level Security policies mirroring the rules above; free tier 500MB DB, 50k MAU. Use it if you prefer SQL and CSV export of transaction reports.
IMPORTANT: right now member status and points live in the browser (demo). Anyone can edit them. Before real launch, member/points/paid must be set server-side (Sheet or Firebase), not in the page.

## E. Visual style (for ComfyUI backgrounds)
"Trust + health": soft botanical, warm cream background (#fbfcf8), fresh green (#2f7d32) + lime accent, natural morning light, shallow depth of field, clean flat-lay of leaves, citrus, oats, water; no people, no before/after, no product packaging, no medical imagery, generous empty space for text.
Prompt seed: `minimal botanical backdrop, soft morning window light, cream paper texture, fresh green leaves and citrus slices, airy negative space, shallow depth of field, clean commercial photography, no text`.

## F. Accounts, member status and points live in the Sheet (server-side)
- New tab **Users** is created automatically on the first registration (Email, Name, Phone, Salt, Hash, Member, MemberSince, Token, TokenExp, CreatedAt, Terms). Passwords are stored only as salted hashes — never share or edit the Salt/Hash/Token columns.
- **Member** (col F) turns to `YES` automatically when a membership order is set to PAID. You can also type `YES` / clear it by hand to grant or remove membership.
- **Orders** gets a 15th column **Note** (header `Note`). A row with Status `REVIEW` means the total was lower than the lowest legitimate price: check it before marking PAID. Add `REVIEW` to the Status dropdown.
- **Points**: PAID shop orders add an `auto GS-…` row (phone + points). Add manual points as before. Lifetime points drive the 1,000 / 2,500 tiers; this month's PAID points drive the monthly +5%.
- The site refreshes the customer's status every minute and when they open the account page, so a PAID order shows up for them without logging in again.
- After changing prices or points in `products.js`, run `node build_backend.js` and paste the new `backend/Code.gs` again (the script keeps its own copy of the price/points table).
- Known limits: one phone number per account (first to register keeps it); membership has no expiry date yet; customers can't reset a forgotten password themselves (reset by deleting their row in Users so they can register again).
