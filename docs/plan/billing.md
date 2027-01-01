# Billing for the client portal: a plan

**A plan only. Nothing here is built, and no Stripe setting is changed.** It adds to
[the portal's server plan](../client-portal-server.md); a "customer" here is what that plan calls a
company.

The owner, 2026-12-31 to 2027-01-01: the ideal setup would "have invoices and subscriptions potentially",
as "a monthly or yearly subscription where we can customize and adjust the rates etc per customer and
invoice as needed using stripe".

Every price below was read from Stripe's own pages on 2027-01-01, for a business in the United States
charging in US dollars. Stripe can change them; they are read again before the first real charge.

## In short

- **No monthly fee and no setup fee.** Stripe takes a share of each payment, and nothing when nothing is
  paid.
- **A rate of its own for each customer is ordinary in Stripe,** monthly or yearly, and it can be changed.
- **Card details never touch this site.** Customers pay, and change their card, on pages Stripe hosts.
- **The first step needs no code.** The owner can subscribe and invoice customers from Stripe's
  Dashboard, and the portal only links to Stripe's page for customers.

## What it costs

| What | Fee | Source |
|---|---|---|
| A Stripe account | No setup fee, no monthly fee | [Pricing](https://stripe.com/pricing) |
| A card payment | 2.9% + $0.30. Add 1.5% for a card from another country, 1% if the currency is converted, 0.5% for a card typed in by hand | [Payments pricing](https://stripe.com/payments/pricing) |
| A US bank payment (ACH) | 0.8%, at most $5.00. $4.00 if it fails. $15.00 if it is disputed. $1.50 when an account is verified instantly | [Payment method pricing](https://stripe.com/pricing/local-payment-methods) |
| A subscription | 0.7% of what is billed through subscriptions, on top of the payment fee. No fee for each subscription | [Billing pricing](https://stripe.com/billing/subscriptions/pricing) |
| A one-off invoice | 0.4% of a paid invoice ("Starter"), on top of the payment fee. Nothing for one that is not paid | [Invoicing pricing](https://stripe.com/invoicing/pricing), [help page](https://support.stripe.com/questions/stripe-invoicing-pricing) |
| Stripe's page for customers and its invoice pages | Included | [Billing pricing](https://stripe.com/billing/subscriptions/pricing), [Invoicing pricing](https://stripe.com/invoicing/pricing) |
| Checkout, Stripe's payment page | Included with the payment fee | [Pricing](https://stripe.com/pricing) |
| A card dispute | $15.00 when it arrives, and $15.00 more if answered by hand, returned if won | [Payments pricing](https://stripe.com/payments/pricing) |
| A refund | Nothing to give one by card. The fees of the first payment are not returned | [Pricing](https://stripe.com/pricing) |
| Money to the owner's bank | Free on the standard schedule. Instant: 1.5%, at least $0.50 | [Payments pricing](https://stripe.com/payments/pricing) |
| Fraud screening for cards | Included on standard pricing | [Radar pricing](https://stripe.com/radar/pricing) |

- **A one-off invoice does not also pay the 0.7%,** and a subscription's invoice does not also pay the
  0.4%: Stripe's [help page](https://support.stripe.com/questions/stripe-invoicing-pricing) says the
  invoicing fee is for one-time invoices and subscription invoices belong to Billing.
- **Not needed at this size:** Billing's monthly plan (from $620 a month, on a one-year contract).
- **Only if sales tax has to be collected:** Stripe Tax, from 0.5% a transaction
  ([Pricing](https://stripe.com/pricing)). Whether any is owed is a question for a professional.
- **At Netlify and Neon:** nothing new. The link is a link, and the later option adds a few calls to the
  function the portal already plans.

### An example month, one customer on a monthly subscription

My arithmetic from the fees above, for a US card or a US bank account.

| Rate | Paid by | Payment fee | Subscription fee | All fees | The owner receives |
|---|---|---|---|---|---|
| $50 | Card | $1.75 | $0.35 | $2.10 | $47.90 |
| $50 | Bank | $0.40 | $0.35 | $0.75 | $49.25 |
| $200 | Card | $6.10 | $1.40 | $7.50 | $192.50 |
| $200 | Bank | $1.60 | $1.40 | $3.00 | $197.00 |

A one-off invoice of the same size costs $1.95 by card or $0.60 by bank at $50, and $6.90 or $2.40 at
$200.

**Yearly instead of monthly** saves little by card: at twelve times the monthly rate, $3.30 a year, which
is the $0.30 charged once and not twelve times. By bank at $200 a month it saves more, $14.20 a year,
because one $2,400 payment reaches the $5.00 limit.

## Which Stripe parts fit

| Stripe part | What it does here | Fits |
|---|---|---|
| **Billing subscriptions** | Charges a customer every month or year, retries a failed charge, keeps the history | Yes: the subscription |
| **A price for each customer** | Every customer gets a price of their own, made in the Dashboard under one product, or [inline](https://docs.stripe.com/products-prices/manage-prices) through the API. An inline price cannot be edited; a new rate is a new price | Yes: the rate |
| **Invoicing** | An invoice made and sent whenever needed, [from the Dashboard](https://docs.stripe.com/invoicing/dashboard), paid on a [page Stripe hosts](https://docs.stripe.com/invoicing/hosted-invoice-page) | Yes: the one-off work |
| **Customer portal** (Stripe's page for customers) | The customer updates their card, sees and pays invoices, and cancels if allowed. [Needs no code](https://docs.stripe.com/customer-management/activate-no-code-customer-portal): a link, and Stripe emails them their way in | Yes: what the customer sees |
| **Checkout** | Stripe's payment page, for starting a subscription from a button | Only once the portal starts subscriptions itself |

**Changing a rate.** The subscription is moved to the new price
([change a price](https://docs.stripe.com/billing/subscriptions/change-price)). By default Stripe
[prorates](https://docs.stripe.com/billing/subscriptions/prorations): the difference for the part of the
period already begun lands on the next invoice. It can be turned off for that change, so the new rate
starts with the next period. Tell the customer before either.

**One setting that matters for privacy.** In Stripe's page for customers, switching plans stays **off**.
On, it offers a customer a list of prices, and here every price belongs to somebody else.

## What the customer sees

| They want | Where it is |
|---|---|
| Their current plan and rate | Stripe's page for customers; later also in the portal |
| The next charge | The same. Stripe's documents show how to [preview the next invoice](https://docs.stripe.com/api/invoices/create_preview) for the later option |
| Past invoices and receipts | The same, with a download |
| To pay an open invoice | Stripe's hosted invoice page, from the email or from that page |
| To change their card | Stripe's page for customers. Stripe's [list of limits](https://docs.stripe.com/customer-management) says a new bank account cannot be typed in there by hand |

- A link to an invoice page [expires](https://docs.stripe.com/invoicing/hosted-invoice-page): 30 days
  after the due date, and never more than 120 days. Stripe's page for customers lists invoices after that.
- Stripe's page for customers cannot be shown inside another page, so the portal opens it.
- Invoices and reminders are emails from Stripe, once turned on. The customer's address is kept at
  Stripe. The portal still keeps no address and sends no mail.

## What the owner sees

- **In Stripe's Dashboard:** every customer, their rate, what is paid, open or failed, disputes, and the
  money on its way to the bank. He makes customers, prices, subscriptions and invoices there
  ([create a subscription](https://docs.stripe.com/no-code/subscriptions)).
- **In the portal,** in the later option: for each company its plan, its rate, whether it is paid up, and
  a link to that customer in Stripe.

## Three sizes of it

| | A: a link | B: the portal shows it | C: the portal runs it |
|---|---|---|---|
| The portal | One "Billing" link to Stripe's page | Plan, next charge and past invoices, read from Stripe when the page opens; a button into Stripe's page | Also: the owner sets rates and sends invoices from his dashboard |
| A Stripe key on the server | None | A [restricted key](https://docs.stripe.com/keys/restricted-api-keys): read subscriptions and invoices, open a customer page | A key that can create charges |
| Messages from Stripe (webhooks) | No | No | Yes |
| New settings at Netlify | None | One | Two |
| Work | One small pull request | Two pull requests | Several, and the most to get wrong |

**Proposed: A first, B when more than a customer or two is billed.** Nothing done for A is thrown away.

### What B would need

- `portal_company` gains one value: the Stripe customer's id. It is not a secret. Only the owner sets it.
- One address, `billing`, that finds the customer **from the session's company and never from the
  request**, asks Stripe, and returns only what the page shows.
- A button that has the server make a short-lived link to Stripe's page for that same customer.
- Only a company's admin sees billing. *Proposed.*
- Tests that fail first: company A never receives company B's plan, invoice or link; a teammate who is not
  the admin reads "not found"; with no key or no id the page says so and asks Stripe nothing; no card
  number or bank number is ever in the database or a log.
- The independent read every server change gets.

## The owner's steps, after his yes

Only he does these. No agent makes a Stripe account, or reads, types or stores a key.

1. Use the Stripe account the store's checklist speaks of, and finish activating it for real payments
   ([store-launch.md](../store-launch.md)). Check the business name customers will see.
2. Turn on the link to [the page for customers](https://docs.stripe.com/customer-management/activate-no-code-customer-portal),
   with switching plans off and cancelling as he decides below.
3. Turn on the invoice and failed-payment emails.
4. Try it once in a [sandbox](https://docs.stripe.com/sandboxes), which moves no money, before a real
   customer.
5. For each customer: add them with their billing email; have them save a card or bank account through
   that link; make their price; subscribe them.

## Not settled here

- **Not tried.** Nothing was run in Stripe. That a customer can save a card through the link before any
  subscription exists, that the page shows the next charge's date and amount, and that the Dashboard offers to turn
  proration off for a change, are to be tried in the sandbox.
- **Words a customer agrees to** (rate, notice of a change, cancelling, refunds) and the privacy page's
  paragraph about Stripe are needed before the first real charge. No lawyer's or accountant's advice is
  in this file.
- **Sales tax,** as above.
- **Where it comes in the order:** after the first real sign-in. Billing through Stripe's Dashboard alone
  does not wait for the portal.

## Questions for the owner

1. **How far should billing go at first?**
   - **A, a link (recommended):** nearly no work and no key on the server; the customer sees their plan on
     Stripe's page, not in the portal.
   - **B, shown in the portal:** one restricted key at Netlify and two pull requests.
   - **C, run from the portal:** rates and invoices from your dashboard; the most work, and a key on the
     server that can charge people.
2. **How may a customer pay?**
   - **Card or US bank account (recommended):** at $200 a month a bank payment saves $4.50 each time; it
     takes
     [up to 4 business days](https://docs.stripe.com/payments/ach-direct-debit) and a failed one costs $4.
   - **Card only:** simpler and quicker to confirm, at the higher fee.
   - **Bank only:** cheapest, and some customers will not want it.
3. **How is a subscription collected?**
   - **Charged automatically (recommended):** nobody has to remember; Stripe retries a failed charge.
   - **An invoice each period, paid by hand:** nothing leaves their account without them, and late
     payments are yours to chase.
4. **May a customer cancel by themselves?**
   - **Yes, at the end of the period they have paid (recommended):** no surprise charge and no refund to
     work out.
   - **No, they ask you:** you cancel in Stripe; check first what the law where they live requires.
   - **Yes, at once:** you decide each time whether anything is paid back.
