/**
 * GreenShop backend — Google Apps Script bound to a Google Sheet.
 * Setup:
 *  1. Create a Sheet with tabs: Orders, Favs. Row 1 of Orders:
 *     Code | CreatedAt | Email | Name | Phone | Kind | Items | Total | Status | PaidClaimAt | ConfirmedAt
 *  2. Extensions > Apps Script, paste this file.
 *  3. Project Settings > Script properties: ADMIN_EMAIL (your Gmail).
 *  4. Deploy > New deployment > Web app > Execute as: Me, Access: Anyone. Copy URL into CONFIG.API_URL.
 *  5. Add an installable trigger: onEdit -> onStatusEdit (for the Status dropdown).
 *  6. In the Status column add a dropdown: PENDING, CLAIMED, PAID, ORDERED, DELIVERED, CANCELLED.
 * Later (QPay merchant API): put QPAY_USER / QPAY_PASS in Script properties, create invoices in
 * action "order", and verify payments server-side with QPay's payment/check API before marking PAID.
 */
// Points per unit for each SKU (generated from products.js). Points are computed HERE, never trusted from the browser.
const PV = {"1636":20.15,"1800":13.55,"1819":13.55,"2273":9.5,"2793":23.95,"2864":22.95,"4462":23.95,"4465":23.95,"4466":23.95,"4467":23.95,"4468":23.95,"4470":23.95,"4472":14,"4473":14,"149K":7.55,"150K":7.55,"528K":20,"0260":7.7,"0242":17.95,"110K":38.91,"141K":11.75,"142K":11.75,"172K":31.45,"395K":23.95,"403K":43,"236K":29.5,"179K":34.95,"180K":19.95,"182K":19.95,"178K":19.95,"530K":19.95,"0111":15.75,"0102":14.75,"0043":19.4,"0006":24.95,"0050":30.95,"0020":10.25,"076K":37.1,"0036":75,"0757":24.95,"282K":37.45,"0765":16.75,"0767":12.7,"0770":26.35,"0773":14.2,"0830":32.65,"0828":32.65,"0827":32.65,"0829":43.35};
// Lowest price any customer can legitimately pay per unit (cost +5%). An order below this is flagged REVIEW.
const FLOOR = {"1636":96800,"1800":59500,"1819":59500,"2273":50000,"2793":115200,"2864":107700,"4462":115200,"4465":115200,"4466":115200,"4467":115200,"4468":115200,"4470":115200,"4472":66000,"4473":66000,"149K":73200,"150K":73200,"528K":99600,"0260":74600,"0242":98200,"110K":196100,"141K":70000,"142K":70000,"172K":131600,"395K":115200,"403K":200100,"236K":147400,"179K":155800,"180K":83500,"182K":83500,"178K":83500,"530K":83500,"0111":77800,"0102":61000,"0043":76700,"0006":104400,"0050":135900,"0020":45200,"076K":158800,"0036":259000,"0757":104400,"282K":154400,"0765":67400,"0767":51100,"0770":106000,"0773":57200,"0830":131400,"0828":131400,"0827":131400,"0829":174500};
function floorTotal(o) {
  if (o.kind !== "shop" || !o.cart) return 0;
  let n = 0;
  Object.keys(o.cart).forEach(id => { const q = Math.min(Math.max(parseInt(o.cart[id]) || 0, 0), 99); n += (FLOOR[id] || 0) * q; });
  return n;
}
function calcPts(o) {
  if (o.kind !== "shop" || !o.cart) return 0;
  let n = 0;
  Object.keys(o.cart).forEach(id => { const q = Math.min(Math.max(parseInt(o.cart[id]) || 0, 0), 99); n += (PV[id] || 0) * q; });
  return Math.round(n * 100) / 100;
}
const SH = () => SpreadsheetApp.getActive();
const ORD = () => SH().getSheetByName("Orders");

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);                       // serialises writes: codes stay unique
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === "order") return out(createOrder(d.order));
    if (d.action === "claimPaid") return out(setCell(d.code, 10, new Date(), "CLAIMED"));
    if (d.action === "points") return out(getPoints(d.phone));
    if (d.action === "fav") return out(saveFavs(d.email, d.favs));
    return out({ ok: false, error: "unknown action" });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// QPay payment callback (GET) — verify with QPay payment/check API before trusting in production
function doGet(e) {
  // NOTE: no unauthenticated "mark PAID" endpoint. When the QPay merchant API is added, verify
  // the payment with QPay's payment/check API server-side before calling setStatus(code, "PAID").
  return out({ ok: true, service: "greenshop" });
}

function codes() {
  const s = ORD(), n = s.getLastRow();
  return n < 2 ? [] : s.getRange(2, 1, n - 1, 1).getValues().flat();
}

function createOrder(o) {
  const used = new Set(codes());
  let code = o.code;
  const A = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  while (!code || used.has(code)) {
    let s = "";
    for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * 32)];
    let k = 0;
    for (let i = 0; i < 6; i++) k += A.indexOf(s[i]) * (i + 1);
    code = "GS-" + s + A[k % 32];
  }
  // col 12 = terms version + acceptance time (evidence the customer accepted the Terms)
  ORD().appendRow([code, new Date(), o.email, o.name, o.phone, o.kind, o.items, o.total, (o.kind === "shop" && Number(o.total) < floorTotal(o) * 0.98) ? "REVIEW" : "PENDING", "", "",
    o.terms ? o.terms.v + " @ " + o.terms.at : "NOT RECORDED", calcPts(o), ""]);
  return { ok: true, code };
}

function rowOf(code) {
  const i = codes().indexOf(code);
  return i < 0 ? -1 : i + 2;
}
function setCell(code, col, val, status) {
  const r = rowOf(code);
  if (r < 0) return { ok: false };
  const cur = ORD().getRange(r, 9).getValue();
  if (cur === "PAID" || cur === "DELIVERED" || cur === "ORDERED") return { ok: true };  // never downgrade
  ORD().getRange(r, col).setValue(val);
  if (status) ORD().getRange(r, 9).setValue(status);
  return { ok: true };
}
function setStatus(code, status) {
  const r = rowOf(code);
  if (r < 0) return;
  ORD().getRange(r, 9).setValue(status);
  if (status === "PAID") ORD().getRange(r, 11).setValue(new Date());
  if (status === "PAID") awardPoints(r);
  notify(r, status);
}

// installable onEdit trigger: when you change Status to PAID the emails go out
function onStatusEdit(e) {
  const s = e.range.getSheet();
  if (s.getName() !== "Orders" || e.range.getColumn() !== 9 || e.range.getRow() < 2) return;
  if (e.value === "PAID") s.getRange(e.range.getRow(), 11).setValue(new Date());
  if (e.value === "PAID") awardPoints(e.range.getRow());
  notify(e.range.getRow(), e.value);
}

// Orders cols: 5 Phone, 6 Kind, 13 Points (set when the order is created), 14 Awarded flag.
// When an order turns PAID the points are appended to the Points tab once (membership payments give 0).
function awardPoints(row) {
  const o = ORD(), v = o.getRange(row, 1, 1, 14).getValues()[0];
  const [code, , , , phone, kind] = v, pts = Number(v[12]) || 0;
  if (v[13] || !pts || kind === "member" || !phone) return;
  SH().getSheetByName("Points").appendRow([phone, pts, "auto " + code]);
  o.getRange(row, 14).setValue("YES");
}

function notify(row, status) {
  if (status !== "PAID" && status !== "DELIVERED") return;
  const v = ORD().getRange(row, 1, 1, 9).getValues()[0];
  const [code, , email, name, , kind, items, total] = v;
  const admin = PropertiesService.getScriptProperties().getProperty("ADMIN_EMAIL");
  const body = `Code: ${code}\nName: ${name}\nKind: ${kind}\nItems: ${items}\nTotal: ${total}₮\nStatus: ${status}`;
  if (status === "PAID") {
    if (admin) MailApp.sendEmail(admin, `New PAID order ${code}`, body);
    if (email) MailApp.sendEmail(email, `GreenShop — payment received (${code})`, `Thank you ${name}!\n\n${body}`);
  } else if (email) {
    MailApp.sendEmail(email, `GreenShop — order delivered (${code})`, body);
  }
}

function saveFavs(email, favs) {
  if (!email) return { ok: false };
  const s = SH().getSheetByName("Favs"), n = s.getLastRow();
  const emails = n < 1 ? [] : s.getRange(1, 1, n, 1).getValues().flat();
  const i = emails.indexOf(email);
  const row = i < 0 ? n + 1 : i + 1;
  s.getRange(row, 1, 1, 2).setValues([[email, JSON.stringify(favs)]]);
  return { ok: true };
}

/**
 * Lifetime points per phone number. You maintain the "Points" tab by hand:
 *   Phone | Points | Note        (Phone = the 8-digit number the customer registered with)
 * The site asks for the total by phone and unlocks the 1,000 / 2,500 point price tiers.
 * Only the total is returned, never other customers' data.
 */
function getPoints(phone) {
  const norm = x => String(x || "").replace(/\D/g, "").slice(-8);
  const p = norm(phone);
  if (p.length < 8) return { ok: false, error: "bad phone" };
  const s = SH().getSheetByName("Points");
  if (!s || s.getLastRow() < 2) return { ok: true, points: 0 };
  const rows = s.getRange(2, 1, s.getLastRow() - 1, 2).getValues();
  let sum = 0;
  rows.forEach(r => { if (norm(r[0]) === p) sum += Number(r[1]) || 0; });
  return { ok: true, points: sum };
}
