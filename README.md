# Savannah

A beverage stock-ordering web app — bulk case ordering by SKU with live
stock-level gauges, an order cart, and card checkout via Yoco.

## What's included

```
savannah/
├── public/
│   ├── index.html     # the app itself
│   ├── style.css
│   ├── app.js          # catalog, cart, Yoco checkout logic
│   └── logo.svg        # original brand mark
├── server/
│   ├── server.js       # completes Yoco charges server-side
│   ├── .env.example
│   └── package.json
└── README.md
```

## Running it locally

Frontend only (browsing the catalog, adding to cart):
just open `public/index.html` in a browser. No build step.

For real payments, you also need the order server running:

```
cd server
npm install
cp .env.example .env      # then paste in your real Yoco secret key
npm start
```

The frontend calls `/api/charge` on the same origin it's served from, so
in production you'd serve `public/` and `server/` from the same domain
(or update the fetch URL in `app.js` to point at wherever the server lives).

## Connecting this to your real bank account

This is the part that has to happen on Yoco's side, not in code:

1. Create (or log into) your Yoco merchant account at yoco.com.
2. Complete Yoco's business verification (this is required before they'll
   pay out real money to you).
3. In your Yoco dashboard, go to **Settings → Settlement account** and add
   your business bank account. Yoco pays out charges into that account on
   their standard settlement schedule.
4. In your Yoco dashboard, go to **Settings → API keys** and copy your
   **public key** (starts `pk_test_...` / `pk_live_...`) and **secret key**
   (starts `sk_test_...` / `sk_live_...`).
5. Put the public key in `public/app.js` (`YOCO_PUBLIC_KEY`).
6. Put the secret key in `server/.env` (`YOCO_SECRET_KEY`). Never put the
   secret key in `app.js` or anywhere else that ships to the browser —
   it grants the ability to charge cards and move money.
7. Start with `test` keys and Yoco's test card numbers until a full order
   goes through end-to-end, then switch to `live` keys.

I can't complete steps 1–4 for you — they involve your actual business
details and banking information, which only you can provide directly to
Yoco.

## About the branding

The logo is an original mark I designed for this app (a bottle silhouette
cut from a sun disc, over a savanna grass line) rather than any existing
alcohol brand's logo — using a real brand's trademarked logo wouldn't be
something I can do, and it'd also create legal problems for you if this
app isn't affiliated with that brand. Colors, type, and the "pour gauge"
stock-level element are all part of that same original identity, defined
in `style.css` under `:root`. If you have a specific look in mind (or an
existing brand style guide), send it over and I can adjust the palette,
type, or the logo itself.

## Editing the catalog

Products live in a plain array at the top of `public/app.js`
(`PRODUCTS`) — id, category, unit size, price, stock, and capacity. Add,
remove, or edit entries there; the catalog, filters, and stock gauges all
render from that list.
