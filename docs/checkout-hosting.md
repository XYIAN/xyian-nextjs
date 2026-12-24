# Where to run the checkout server

A comparison for [#73](https://github.com/XYIAN/xyian-nextjs/issues/73). Prices and limits were read from
each provider's own pages in December 2026. Nothing has been deployed yet.

**Recommendation: Railway Hobby, kept always on.** It costs $5 a month, is always awake for customers and for
Stripe, needs one small code change, and can't affect the website.
**Runner-up: Netlify Server on its own Netlify site,** once it leaves Early Access on 7 January 2027.

## What the server needs

[`server/`](../server) is a small Express app that Node 26 runs without a build. It will see little traffic at first. It needs:

- **One long-running copy.** Its rate limits are counted in memory, so they reset on sleep and don't add up across copies.
- **The untouched request body** on the webhook route, to check Stripe's signature.
- **A quick answer to Stripe.** After payment, Stripe waits up to [10 seconds](https://docs.stripe.com/checkout/fulfillment) for the webhook before it sends the customer back. Failed deliveries are retried for up to [three days](https://docs.stripe.com/webhooks) in live mode, and only a few times over a few hours in a sandbox.

## Comparison

| | Railway Hobby | Netlify Server | Render, smallest paid plan | Google Cloud Run |
|---|---|---|---|---|
| Monthly cost | [$5](https://docs.railway.com/reference/pricing/plans), includes $5 of usage | Uses the [plan's credits](https://docs.netlify.com/build/server/); likely no extra at this traffic | [$7](https://render.com/pricing) | About $0 inside the [free tier](https://cloud.google.com/run/pricing); needs a billing account |
| When idle | Stays on | [Stops after 5 minutes](https://docs.netlify.com/build/server/limits/) | Stays on | Stops |
| First request after idle | No delay | Length not published; must answer within 20 seconds | No delay | Length not published |
| Secrets | Per service; can be sealed | Environment variables, with write-only secrets | Per service | Secret Manager, access per secret |
| Webhooks | Fit as they are | Fit, but may wait for a wake-up | Fit as they are | Fit, but may wait for a wake-up |
| Code changes | Read the visitor's address from `X-Real-IP` | An entry file, and a change to how it shuts down | Probably none | Probably none; limit it to one copy |
| Main risk | One more account to look after | Shares credits with the website: at zero, [every site on the account pauses](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/) | Costs most for the same result | Most setup, and the most to learn |

**Ruled out**

- **Netlify Functions:** the most code changes. The routes would need rewriting, and the rate limits replacing.
- **Free tiers that sleep:** Render's takes [about a minute](https://render.com/docs/free) to wake, far beyond Stripe's 10 seconds. A sleeping Railway service may [answer its first request with an error](https://docs.railway.com/deployments/serverless).

Fly.io and Cloudflare Workers were not researched.

## To check when we deploy

- That the chosen plan really stays awake (Railway and Render)
- How many proxies sit in front of the server (`TRUST_PROXY_HOPS`), so rate limits count real visitors. Production needs this setting even if the code reads `X-Real-IP`
- One test-mode order and one webhook against the hosted server

## Needed on any host

Paid orders must be stored somewhere permanent, because the webhook only writes a log line today. That is separate work: [#92](https://github.com/XYIAN/xyian-nextjs/issues/92).
