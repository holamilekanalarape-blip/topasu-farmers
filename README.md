# Topasu

Topasu is a mobile-first web app for farmers. Farmers can apply for a farm loan and buy seed. Buyers can order produce listed by farmers in the United States. US farmers can create a seller profile and list products. Topasu staff can approve or reject loan applications.

This is the first working version. Sample farms, seeds, listings, and loans are labelled **Sample data** in the app.

## What you can do

- **Farm loans.** A farmer submits the amount, purpose, and farm details, then follows the status. An admin reviews the queue and approves or rejects each application.
- **Seed shop.** Browse crop varieties with price and stock, add bags to a cart, and place an order. Prices are in Nigerian naira.
- **US farm market.** Browse produce listed by US farmers and place an order. Prices are in US dollars. A US farmer can sign up as a seller, save a farm profile, list products, and see incoming orders.
- **Accounts.** Farmers, buyers, and sellers sign up and log in. Sessions and orders are stored in Postgres.

## Run locally

You need Node.js 20 or newer and Postgres.

```bash
npm install
export DATABASE_URL=postgres://topasu:topasu@127.0.0.1:5432/topasu
npm run db:setup
npm run dev
```

Open http://localhost:3000.

`npm run db:setup` applies `migrations/` and loads sample data only when the users table is empty. For a production-style run, use `npm run build` and `npm start`. The app listens on `0.0.0.0` and uses the `PORT` environment variable when the host sets one.

Do not commit a `.env` file. Set `DATABASE_URL` in the environment.

## Test logins

These accounts are sample data for trying the app. They are not real people.

| Role | Email | Password |
| --- | --- | --- |
| Farmer | amina@topasu.demo | AminaFarmer1 |
| US seller | james@topasu.demo | IowaSeller1 |
| Admin | admin@topasu.demo | TopasuAdmin1 |

The farmer account can apply for a loan and order seed. The seller account is Whitaker Family Farm in Ames, Iowa, and can manage listings and seller orders. The admin account opens the loan review queue.

You can also create a new farmer or seller account from the sign-up page.

## Limitations

- Card payment is a placeholder. Confirming checkout places the order and does not charge a card.
- Loan approval records a decision only. It does not send money.
- There is no shipping, inventory sync with real farms, or email notification.
- Sample catalogue rows, listings, and loans are demonstration data, not live offers.
- Admin accounts are seeded for this version. Public sign-up creates a farmer or a US seller.

## Hosting

`cursor-app.json` asks the host for Postgres. The host injects `DATABASE_URL`. `npm run build` compiles the app, applies migrations, and loads sample data only when the database is empty.
