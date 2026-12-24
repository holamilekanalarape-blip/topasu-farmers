# Topasu

Topasu is a mobile-first web app for farmers. Farmers can apply for a farm loan and buy seed. Buyers can order produce listed by farmers in the United States. US farmers can create a seller profile and list products. Topasu staff can approve or reject loan applications and review revenue from paid orders.

Sample farms, seeds, listings, and loans are labelled **Sample data** in the app.

## What you can do

- **Farm loans.** A farmer submits the amount, purpose, and farm details, then follows the status. An admin reviews the queue and approves or rejects each application. Approved loans are handled with a lending partner. Topasu does not promise funding and does not collect loan payments.
- **Seed shop.** Browse crop varieties with price and stock, add bags to a cart, and pay Topasu with Stripe Checkout in US dollars. The order stays awaiting payment until a verified Stripe webhook marks it paid.
- **US farm market.** Browse produce listed by US farmers. A buyer pays one farm at a time with Stripe Checkout. The payment uses a destination charge: Topasu keeps the platform fee, and the rest goes to the seller's Stripe Express account.
- **Seller payouts.** A US farmer finishes Stripe-hosted Express onboarding from the seller desk. Paid listings can be published only after Stripe sets `charges_enabled`. Sellers can open the Stripe Express dashboard to see payout status.
- **Accounts.** Farmers, buyers, and sellers sign up and log in. Sessions and orders are stored in Postgres.
- **Farm contacts.** Farmers and sellers can add a cell phone and optional WhatsApp, Facebook, Instagram, X, and TikTok links. Buyers see those contacts on the public farm profile and listing pages.
- **Ask Topasu.** A floating assistant and the `/assistant` page answer questions about US crops, seeds, planting seasons, the seed shop, the marketplace, and loan applications. Replies stream from the server and can recommend current catalogue items. Loan answers always say applications are reviewed with licensed lending partners and never promise approval.

## Run locally

You need Node.js 20 or newer and Postgres.

```bash
npm install
export DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/topasu
npm run db:setup
npm run dev
```

Open http://localhost:3000.

`npm run db:setup` applies `migrations/` and loads sample data only when the users table is empty. `npm run test:auth-origin` checks that login still works when the browser Origin is the published host and the request reaches the app through a proxy. For a production-style run, use `npm run build` and `npm start`. The app listens on `0.0.0.0` and uses the `PORT` environment variable when the host sets one.

Do not commit a `.env` file. Set `DATABASE_URL` in the environment. Ask Topasu uses `OPENAI_API_KEY` on the server. If that key is missing, the assistant shows an unavailable message and the rest of the app still works.

If Stripe keys are missing, the app still builds and runs. Checkout shows **Payments coming soon** and does not create a charge.

## Accounts

Create a farmer or US seller account from the sign-up page. Sample farms, seeds, listings, and loans stay in the catalogue so the app is not empty, but those sample accounts do not have published passwords.

Staff review of loan applications uses an admin account. Set `TOPASU_ADMIN_PASSWORD` in the host environment before build or seed. The password is not stored in this repository. If that value is unset, the seed step does not leave a staff account with a known password.

## Stripe test payments

This version accepts **Stripe test keys only** (`sk_test_...`, `pk_test_...`, and `whsec_...`). Live keys are rejected. When a test secret key is active, the app shows **Test mode — no real charges**.

The owner adds these values in the published app's Secrets card, or under Apps > App Secrets. Do not paste secret keys into chat or commit them.

1. Create a Stripe account at https://dashboard.stripe.com and stay in **Test mode**.
2. Enable **Connect** and choose **Express** accounts.
3. Copy the test **secret key**, **publishable key**, and later the webhook **signing secret**.
4. Set:
   - `STRIPE_SECRET_KEY` — server key used to create Checkout sessions and Connect accounts.
   - `STRIPE_PUBLISHABLE_KEY` — publishable key for the Stripe account. Hosted Checkout does not need it in the browser, but keep it with the other Stripe keys.
   - `STRIPE_WEBHOOK_SECRET` — signing secret for the webhook endpoint below.
5. In Stripe Dashboard, switch to **Test mode**, then open Developers > Webhooks and add an endpoint:
   - URL: `https://topasufarmer.apps.grok.bot/api/stripe/webhook`
   - Events: `checkout.session.completed`, `checkout.session.expired`, `account.updated`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`. Do not paste it into chat.
6. For local webhook tests, use the Stripe CLI to forward events to `http://localhost:3000/api/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET` to the CLI signing secret.

The platform fee defaults to 10%. An admin can change it from 0% to 30% on the revenue page. Each market order stores the fee that applied when the buyer checked out.

Amounts are calculated on the server from database prices. The webhook handler verifies the Stripe signature and ignores a repeated event id.

To go live later, replace the test keys with live keys only after a separate review. This deployment currently refuses live secret keys.

## Limitations

- Checkout needs Stripe test keys and a webhook secret. Without them, the catalogue still works and checkout stays closed.
- Sample seller accounts are not connected to Stripe, so those sample listings cannot take a payment until a real seller finishes Express onboarding.
- Loan approval records a decision only. Funding, if any, is handled with a lending partner.
- There is no shipping integration or email notification.
- Sample catalogue rows, listings, and loans are demonstration data, not live offers.

## Hosting

`cursor-app.json` asks the host for Postgres. The host injects `DATABASE_URL`. `npm run build` compiles the app, applies migrations, and loads sample data only when the database is empty. Each seed run also replaces passwords on the sample farmer and seller accounts, and sets the staff password from `TOPASU_ADMIN_PASSWORD` when that value is present.
