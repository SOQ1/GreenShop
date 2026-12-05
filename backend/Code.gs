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
 * action "order", and point QPay's callback URL at this web app (?qpay=1&code=...).
 */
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
  if (e.parameter.qpay && e.parameter.code) {
    setStatus(e.parameter.code, "PAID");
    return out({ ok: true });
  }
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
  ORD().appendRow([code, new Date(), o.email, o.name, o.phone, o.kind, o.items, o.total, "PENDING", "", "",
    o.terms ? o.terms.v + " @ " + o.terms.at : "NOT RECORDED", Number(o.pts) || 0, ""]);
  return { ok: true, code };
}

function rowOf(code) {
  const i = codes().indexOf(code);
  return i < 0 ? -1 : i + 2;
}
function setCell(code, col, val, status) {
  const r = rowOf(code);
  if (r < 0) return { ok: false };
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
