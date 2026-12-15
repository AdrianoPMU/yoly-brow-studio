# Yoly Brow Studio · Ombré landing

4 questions, then pay the $75 deposit online (Square) or book a free call with Sol.

- Page: https://yolybrowstudio.com/promo/ (EN at /promo/en/). Not deployed yet.
- Cloudflare Worker `yoly-ombre`. Books through Agenda Llena funnel `reserva`, studio `yoly-brow-studio`.
- **Before the first deploy** run `agenda-llena.sql` in Supabase: it gives her `reserva` funnel the right content (no voucher).

## Same funnel on every studio
`public/app.js` and `public/styles.css` are identical in `beauty-spot-by-jami`, `brows-by-lexxi`, `yoly-brow-studio`, `ali-beauty-lounge`, `beauty-by-adriana` and `beauty-by-alix` (all under `site/ombre`), so change them together. Per studio: `public/config.js` (names, prices, funnel), `public/theme.css` (colors, photo layout), the HTML copy and photos, `wrangler.toml` and `src/worker.js`.

When a script or stylesheet changes, bump `?v=` in the HTML pages.

## Local
```bash
cd ~/Developer/yoly-brow-studio/site/ombre
npm run dev   # http://127.0.0.1:8793/promo/
```

## Deploy
```bash
cd ~/Developer/yoly-brow-studio/site/ombre && npx wrangler deploy
```

## Open items
- Confirm the street address: her `sitio` page says 552 Abrego St, Monterey; Sol texted leads 552 Alvarado St on Dec 7. The page shows only "Monterey, CA".
- Her ads and voucher page say Salinas and Monterey; Sol wrote that brows are done in Monterey.
- No client reviews yet.
- Touch-up price: her `invierno` page says $195, `reserva` says it is given in the consult. The page states no price.
- `antes-despues-ombre-1.jpg` (also in Ali’s media as result-4) and `-2` are left out until Yoly confirms they are her work.

## Deposit inside the page (2026-12-15, fix round 1 2026-12-15)
The deposit is paid on the page itself with the Square Web Payments SDK (wallets on top: Apple Pay, Google Pay, Afterpay, each only when Square says it is available; then the card form; then "Pagar $X"). `app.js` holds it all (same file in the four studio repos). Flow:
- Opening the payment screen only MOUNTS the form: `GET /api/funnel/payconfig` gives the public SDK ids and the deposit. Nothing is held.
- Her FIRST payment tap holds her time and fires InitiateCheckout (`POST /api/funnel/book`, which also returns `checkoutUrl` as before plus a `square` block with the payment id). A new tap after she changed her time or details holds the new time; the server releases her earlier unpaid hold.
- `POST /api/funnel/pay` charges the deposit it holds (never an amount from the page), then she lands on the app's thank-you page like she did after Square's hosted page.
- A 202 "unconfirmed" answer (no clear answer from Square) is shown as "confirmando tu pago, no pagues otra vez", never as paid. The page checks `/api/funnel/confirm` for two minutes, and "Revisar mi pago" resends the same card token.
- If the SDK can't load or start, or the server says so, the hosted Square link (`checkoutUrl`) is the fallback. It also charges exactly the deposit, no tax.
- Her place and hold are kept in localStorage for 42 minutes (so a trip to another app and back doesn't lose them).
- Cash App Pay is OFF. Set `cashAppPay: true` in `config.js` only after testing it on a real phone (it returns to `/promo/?pago=cashapp`).
Alix is call-only (`deposit: 0`): she never reaches this screen.
Apple Pay needs `/.well-known/apple-developer-merchantid-domain-association` on the domain: the worker serves it from `public/apple-pay/` (Square's file, subject to change: re-download from https://app.squareup.com/digital-wallets/apple-pay/apple-developer-merchantid-domain-association now and then) and the domain is registered with Square once with `scripts/register-apple-pay-domains.mjs` in agenda-llena.
