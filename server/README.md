# Checkout server

A small Express 5 + TypeScript API that creates [Stripe Checkout](https://docs.stripe.com/payments/checkout) sessions (Stripe-hosted page) for the xyian.com store and receives Stripe webhooks.

> **Status:** not deployed and not yet called by the site. The store page is still "coming soon". It is built to production standards so it can be wired in when the store opens. [`LEARNING.md`](LEARNING.md) walks through why each piece is the way it is.

## API

| Method & path | Purpose |
| --- | --- |
| `GET /healthz` | Liveness check: `{ "status": "ok" }` |
| `POST /api/checkout/sessions` | Body `{ "items": [{ "id": "xys-drone-tee", "quantity": 1 }] }`, optional `Idempotency-Key` header (a UUID per checkout attempt; the server hashes it with the caller's IP and cart before it reaches Stripe). Returns `201 { id, url }`; send the customer to `url`. Prices come from `src/catalog.ts`, never from the client. |
| `GET /api/checkout/sessions/:id` | `{ status, paid }` for the confirmation page, nothing else about the order. `404` if unknown. |
| `POST /api/webhooks/stripe` | Stripe → server. Signature-verified; handles `checkout.session.completed` / `async_payment_succeeded`. |

Errors are JSON: `400` (with per-field `issues`), `404`, `413`, `429`, `502` (payment provider unavailable), `503` (webhooks not configured), `500`. Error responses never include internal or Stripe error messages.

## Run it

Requires Node.js ≥ 24.11. Node runs the TypeScript directly (type stripping), so there is no build step.

```bash
cd server
npm ci
cp .env.example .env      # add a Stripe TEST key
npm run dev               # http://localhost:3001, restarts on change
```

No Stripe account yet? `PAYMENTS_PROVIDER=fake npm run dev` needs no key: every order is marked paid instantly, in memory. It is refused when `NODE_ENV=production` or when `SITE_URL` is not localhost.

To receive webhooks locally, use the [Stripe CLI](https://docs.stripe.com/stripe-cli): `stripe listen --forward-to localhost:3001/api/webhooks/stripe`, then put the `whsec_…` it prints in `.env`.

| Script | |
| --- | --- |
| `npm run dev` / `npm start` | Run with/without file watching (`.env` loaded if present) |
| `npm run typecheck` | `tsc --noEmit` (strict, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) |
| `npm test` / `npm run test:coverage` | Vitest + Supertest against the real app with a fake payments port; no network |

## Layout

```
src/
├── server.ts    # Entry: load config, wire dependencies, listen, graceful shutdown
├── app.ts       # createApp(deps): middleware, routes, error handling (no I/O at import time)
├── config.ts    # Env parsing + validation (zod)
├── catalog.ts   # Server-side price list (integer cents)
├── payments.ts  # PaymentsPort interface + Stripe adapter
├── fakePayments.ts  # In-memory stand-in for demos and e2e tests
└── logger.ts    # pino, with credential redaction
test/            # app, config and Stripe adapter tests
```
