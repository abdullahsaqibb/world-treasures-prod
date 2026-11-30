# World Treasures — Commerce activation and incident runbook

## Public release status (30 November 2026)

- Public storefront: LIVE and browseable at https://www.worldtreasures.co.za
- Catalog: 15 published verified products at the last checked production query
- Customer email-link accounts: enabled; valid-link login/logout acceptance test still outstanding
- Door-to-door and locker-to-locker UI/admin configurations: deployed
- Active courier rate tables / locker locations: NOT confirmed
- Verified PayFast ITN callback / paid checkout: NOT IMPLEMENTED/ENABLED
- Real order creation: BLOCKED intentionally
- Inventory reservation helper / notification infrastructure / operational admin order status
  actions: deployed; actual paid-order lifecycle has not yet been exercised
- Production notifications cron: authorized endpoint scheduled daily in vercel.json;
  first scheduled execution and real-order messages must be observed separately.

## Safeguards that must remain in place

1. Never mark an order PAID/REFUNDED through an ordinary admin button;
   confirm PayFast payment and refund events with an authenticated, server-side
   provider callback and trustworthy amount/reference matching.
2. Do not accept inventory from client-supplied price/stock, only from verified
   ProductVariant and Inventory records in a single transactional order flow.
3. Atomic onHand/reserved updates must roll back if any order item is unavailable.
4. Do not quote or accept delivery without an active, dated, courier-confirmed rate.
   Locker delivery must also select a real, courier-matching active locker.
5. Retain storefront product, cart and homepage design approved by the client.
6. Never store magic-link bearer tokens in NotificationOutbox or error logs.
7. Do not emit order-paid, shipped, or delivered emails from browser redirects.
8. After code/database changes, inspect Preview and deploy to Production only if
   tests, typechecks and server smoke checks pass. Keep recovery branch.

## Customer-account acceptance checklist

- Request a link using a designated test mailbox; verify delivery and expiry
  within 15 minutes and same-site HTTPS origin.
- Open the link in a browser and POST explicit confirmation. Check the
  HttpOnly/Secure/SameSite cookie attributes without copying it into logs.
- Verify authenticated /account, logout, expired cookie, and reused-link
  failure. Verify account and order pages never reveal another user's orders.
- Confirm generic response under nonexistent/invalid email requests; verify
  rate limits and blocked cross-origin POST requests.

## Courier onboarding checklist — separately per service

- Record legal courier name, service agreement, pickup/origin, coverage regions,
  pricing by weight and city/zone, VAT/surcharges, insurance, declared-value
  limits, proof-of-delivery, returns and claims procedures.
- For door-to-door: confirm parcel pickup, tracking URL pattern and fee schedule.
- For locker-to-locker: obtain a courier-maintained official locker ID/address
  list, active status, size/weight limits, collection window, sender handoff,
  returns and failure/expiry rules.
- Add courier rates and approved locations in /admin/delivery. Start all new
  rates inactive; publish only after the business verifies them.
- Recheck frontend quote results and checkout preflight for each service.

## PayFast acceptance checklist (before enabling real checkout)

- Securely configure merchant ID/key/passphrase in Vercel environment variables;
  never commit or paste secrets into messages.
- Verify ITN signature/passphrase, source, unique provider reference, merchant ID,
  expected amount and currency against a persisted server-side order record.
- Handle retries and duplicate ITNs idempotently; reject mismatched amounts
  without changing stock or payment state.
- Persist order/items and reserve stock transactionally, reconcile success/failure,
  expiry/cancel/refund transitions, and implement secure payment returns.
- Test one authorized low-value transaction and refund with the client and
  provider; reconcile database, email, order status, stock and merchant statement.
- Confirm actual courier bookings before treating SHIPPED as fulfilled.

## Operations and fault handling

- /admin/email/queue: monitor PENDING, FAILED, SENT and stuck PROCESSING.
  Stuck PROCESSING emails require provider reconciliation to avoid double sends.
- /admin/inventory: monitor onHand, reserved and low-stock alerts. Record
  physical stock corrections with reasons; check recent audit entries.
- /admin/readiness: read release gate indicators. A check being configured does
  not prove customer-facing end-to-end functionality.
- Account sign-in challenges, sessions and throttle records older than their
  retention thresholds are cleaned in bounded batches by the authorized cron.
- If login/email provider is unavailable, disable customer delivery flag to
  prevent failed link sends while maintaining a browse-only storefront.
- If a newly deployed revision causes a serious regression, use the verified
  earlier Vercel deployment and Neon recovery branch; never roll back the DB
  without verifying data produced after the backup was taken.

## Launch completion criterion

Operational ecommerce is not "100% live" until the courier coverage and pricing,
PayFast integration, policies, owner-approved stock/product content, valid-link
sign-in, an actual completed paid checkout and a verified fulfilled order all pass
end-to-end checks. Code passing unit tests alone is not sufficient.
