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
| ☐ | The payment page shows the right business name and only tested payment methods | Stripe settings | [#75](https://github.com/XYIAN/xyian-nextjs/issues/75) |
| ☐ | Privacy page says what an order stores and who handles payment | Build | [#91](https://github.com/XYIAN/xyian-nextjs/issues/91) |

## Launch day

Tracked in [#93](https://github.com/XYIAN/xyian-nextjs/issues/93).

1. The owner activates the live Stripe account and puts the live keys in the host's secret settings. They never go in this repo.
2. Deploy the checkout server with those keys and check `/healthz`.
3. Set `NEXT_PUBLIC_CHECKOUT_API_URL` on the site and deploy it.
4. Place one real order, check that it arrives, then refund it.

**To switch the store off:** remove `NEXT_PUBLIC_CHECKOUT_API_URL` and redeploy the site. `/store` goes back to its placeholder.

## Suggested order

Products first ([#90](https://github.com/XYIAN/xyian-nextjs/issues/90)): shipping, tax and returns all depend on what is sold. Then hosting, webhooks and orders, in that order. If the products stay undecided, the rest can wait at no cost.
