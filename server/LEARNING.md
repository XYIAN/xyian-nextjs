# Building a checkout API the safe way

The first version of this server was about 30 lines: take `lineItems` from the browser, pass them to Stripe, and return a client secret. It worked, but it had the problems most first payment integrations have. This rewrite fixes each one. Here is what changed and why, roughly in order of how much it matters.

## 1. Never let the client set the price

**Before:** the browser sent `line_items` straight through to Stripe, so anyone could `curl` the endpoint with `unit_amount: 1` and buy a hoodie for a cent.

**Now:** the client sends only *what* it wants (`{ id, quantity }`), and the server looks up the price in `src/catalog.ts`. The request schema is `.strict()`, so a request that even includes a price field is rejected rather than silently ignored. Rejecting it makes tampering visible in logs and tests.

*Next step when the store is real:* create Products/Prices in Stripe and keep only `price_…` ids in the catalog, so prices are managed in one place (the Stripe dashboard) and reports group sales by product.

## 2. Money is an integer

`55_00` means $55.00. Stripe takes amounts in the currency's minor unit (cents) because floating point can't represent most decimal fractions exactly (`0.1 + 0.2 === 0.30000000000000004`). The old store data used `17.76`; the catalog now stores `17_76`.

## 3. Validate at the edge, with types that match

`zod` schemas check every request body and the environment. Benefits:
- Bad input becomes a `400` with field-level messages, never a crash or a confusing Stripe error.
- Limits are explicit: 1–10 per item, ≤ 20 line items, no duplicate products, 10 kB max body.
- The parsed value is fully typed, so the handler can't accidentally use an unvalidated field.

Configuration is validated **once at startup** (`src/config.ts`). A missing key, a publishable key in place of a secret one, or a malformed URL stops the process with every problem listed, instead of failing on the first customer's request.

## 4. Guard rails around keys

- Live keys (`sk_live_`/`rk_live_`) are refused unless `NODE_ENV=production`, so a developer can't take real payments from a laptop by accident.
- Prefer a **restricted key** (`rk_…`) that can only write Checkout Sessions. If it leaks, the blast radius is "someone can create checkout pages", not "someone can refund and transfer money".
- Keys live in `.env` (git-ignored) or the host's secret store; `.env.example` documents them. Logs redact `Authorization`, cookies and `Stripe-Signature`.
- The original repo committed a real test key; it was removed from tracking, and the lesson is in this list.

## 5. Webhooks are the source of truth, and they must be verified

The browser coming back to `success_url` does **not** prove payment: users close tabs, and anyone can open that URL. Stripe tells the server about payments by POSTing events to `/api/webhooks/stripe`. Since anyone can POST there too, every event is checked with `stripe.webhooks.constructEvent`, which verifies an HMAC signature over the **exact raw bytes** using the endpoint's `whsec_` secret.

That's why the route uses `express.raw()` and is registered **before** `express.json()`: once JSON is parsed and re-serialised, the bytes (and the signature check) no longer match. The tests sign real payloads with Stripe's own helper and prove that forged and tampered events are rejected.

Stripe retries deliveries, so fulfillment must be **idempotent**: keyed by event or session id, so processing the same event twice does nothing the second time.

## 6. Idempotency for the browser too

A double-click or a retry on a flaky connection shouldn't create two sessions. The endpoint accepts an `Idempotency-Key` header, and Stripe returns the original result for a repeated key. The SDK is configured with `maxNetworkRetries: 2`, and it reuses one key across its own retries.

The client's key is **not** forwarded as-is. Stripe keys are account-wide, and a replay returns the original response, the checkout URL included, for 24 hours. A short or predictable key would let one visitor fetch another's session. So the browser must send a random UUID (`crypto.randomUUID()`), and the server sends Stripe `sha256(key, client IP, cart)` instead. An identical retry still maps to the same session. Another visitor, or the same key with a different cart, gets a different one. If Stripe still reports an idempotency conflict, the API answers `409`, not `502`: it's a client retry problem, not an outage.

## 7. Don't leak internals in errors

**Before:** `res.status(500).json({ error: error.message })` could echo Stripe messages, request ids or worse to any caller.

**Now:** one error handler maps validation errors to `400`, Stripe/provider failures to `502 "Payment provider unavailable"`, and anything else to `500 "Internal server error"`. The details go to the server log, not to the response. Express 5 sends rejected promises from `async` handlers to this handler automatically; Express 4 needed a wrapper for that.

## 8. Defence-in-depth middleware

- **CORS allowlist** (`CORS_ORIGINS`, default = the site's origin), not `*`. CORS isn't an authentication mechanism, but it stops other websites from driving a visitor's browser against the API.
- **Rate limiting** on checkout (20 / 15 min / IP) and, generously, on the webhook (600 / min / IP: Stripe sends bursts, but an anonymous caller shouldn't get unlimited signature checks), with `TRUST_PROXY_HOPS` so the limiter sees the real client IP behind a proxy instead of the proxy's. It's required in production: a wrong 0 behind a proxy would put every visitor in one bucket, so one person could block checkout for everyone.
- **helmet** for standard security headers (and no `X-Powered-By`).
- **Body size limits** (10 kB JSON, 1 MB webhooks).

## 9. Design for testing: ports and adapters

Routes depend on a tiny `PaymentsPort` interface (`createCheckoutSession`, `verifyWebhook`), not on the Stripe SDK. `createApp(deps)` takes its dependencies as arguments and does no I/O at import time. Together, that means:
- Tests run the real Express app with Supertest and a fake port: fast, deterministic, and no network or API key needed.
- Swapping providers, or adding a second one, touches one file.

## 10. Operational basics

- `GET /healthz` for load balancers/uptime checks.
- Structured JSON logs (pino) with a request id on every line.
- Graceful shutdown on `SIGTERM`: stop accepting connections and let in-flight requests finish (with a 10 s cap). Hosts send `SIGTERM` on every deploy.

## 11. Modern Node, no build step

Node 26 runs TypeScript directly by stripping types, so `npm start` runs `src/server.ts` as is. `tsc --noEmit` is used purely as a type checker. `tsconfig.json` enables `erasableSyntaxOnly` (no enums, namespaces or parameter properties, which can't be stripped) and `verbatimModuleSyntax` (explicit `import type`). Node's built-in `--env-file-if-exists` replaces `dotenv`, and `--watch` replaces `nodemon`.

## What's deliberately not here (yet)

- **Deployment.** When the store opens, this can run as a small container or service. Alternatively, the same `app.ts` logic can move into Next.js route handlers so it deploys with the site on Netlify.
- **Order storage / fulfillment.** The webhook handler logs paid sessions. A real store would persist orders, keyed by session id, and trigger fulfillment from there.
- **Stripe Tax, shipping and inventory**, all configurable on the Checkout Session when needed.
