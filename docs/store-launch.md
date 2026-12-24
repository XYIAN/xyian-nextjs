# Store launch checklist

What must be true before the store takes real money. The store works in test mode and is off on xyian.com.
Tracked in [#72](https://github.com/XYIAN/xyian-nextjs/issues/72). "Decision" means the owner answers first.

## Works today, in test mode

- Product grid, a cart saved in the browser, Stripe's payment page and a confirmation page
- Prices come from the server, never from the browser
- A declined card and a paid order were both tried in Stripe's sandbox on 2026-12-23

## Before launch

| | What | Kind | Issue |
|---|---|---|---|
| ☐ | Real products: names, prices, photos, sizes, stock | Decision | [#90](https://github.com/XYIAN/xyian-nextjs/issues/90) |
| ☐ | Shipping area, cost and time; the payment page asks for an address | Decision | [#91](https://github.com/XYIAN/xyian-nextjs/issues/91) |
| ☐ | Sales tax set up, or confirmed by a professional as not needed yet | Decision | [#91](https://github.com/XYIAN/xyian-nextjs/issues/91) |
| ☐ | Shipping and returns pages, linked from the cart | Decision, then build | [#91](https://github.com/XYIAN/xyian-nextjs/issues/91) |
| ☐ | A host for the checkout server | Decision, then build | [#73](https://github.com/XYIAN/xyian-nextjs/issues/73), [comparison](checkout-hosting.md) |
| ☐ | Stripe's payment messages (webhooks) arrive and are proven in test mode | Build | [#74](https://github.com/XYIAN/xyian-nextjs/issues/74) |
| ☐ | Every paid order is stored once and someone ships it | Build | [#92](https://github.com/XYIAN/xyian-nextjs/issues/92) |
| ☐ | The live Stripe account shows the name "XYIAN Software" and has Apple Pay on. The test account does | Stripe settings | [#93](https://github.com/XYIAN/xyian-nextjs/issues/93) |
| ☐ | Apple Pay has paid a real order on an iPhone. Stripe's test cards can't be added to Apple Pay | Check | [#93](https://github.com/XYIAN/xyian-nextjs/issues/93) |
| ☐ | The site accepts live payments: remove the live-mode guard in `src/lib/checkoutApi.ts` and the "Test store" notice together | Build | [#93](https://github.com/XYIAN/xyian-nextjs/issues/93) |
| ☐ | Privacy page says what an order stores and who handles payment | Build | [#91](https://github.com/XYIAN/xyian-nextjs/issues/91) |

**Apple Pay and the domain:** nothing to register while customers pay on Stripe's own page, as they do now. If the payment form ever moves onto xyian.com, [register the domain with Stripe](https://docs.stripe.com/payments/payment-methods/pmd-registration) first.

## Launch day

Tracked in [#93](https://github.com/XYIAN/xyian-nextjs/issues/93).

1. The owner activates the live Stripe account, adds a live webhook endpoint for the checkout server, and puts both secrets in the host's settings. They never go in this repo.
2. Deploy the checkout server with every setting below. It refuses to start if one is missing. `/healthz` shows that it is running, not that the values are right.
3. Set `NEXT_PUBLIC_CHECKOUT_API_URL` on the site and deploy it.
4. Place one real order, check that it arrives, then refund it.

**To switch the store off:** remove `NEXT_PUBLIC_CHECKOUT_API_URL` and redeploy the site. `/store` goes back to its placeholder.

| Server setting | Value on launch day |
|---|---|
| `NODE_ENV` | `production`; a live key is refused without it |
| `STRIPE_SECRET_KEY` | The live key |
| `STRIPE_WEBHOOK_SECRET` | From the live webhook endpoint |
| `SITE_URL` | `https://xyian.com` |
| `TRUST_PROXY_HOPS` | The number of proxies in front of the server on that host |

## Suggested order

Products first ([#90](https://github.com/XYIAN/xyian-nextjs/issues/90)): shipping, tax and returns all depend on what is sold. Then hosting, webhooks and orders, in that order. If the products stay undecided, the rest can wait at no cost.
