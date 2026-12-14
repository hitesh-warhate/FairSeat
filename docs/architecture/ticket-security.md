# Ticket security

Goal: screenshots, forged PDFs and cloned-site tickets fail at the gate. Everything runs in the browser — no native app.

1. **Named** — every ticket carries the holder's name (optional DigiLocker check for high-demand shows).
2. **Device-bound** — on first sign-in the fan website creates an Ed25519 key with WebCrypto as
   *non-extractable* and keeps it in IndexedDB. The server credential includes its public key, so the
   ticket only works in that browser. Moving to a new phone = "transfer to my new device".
3. **Rotating** — every 20 s the browser signs `(ticketId, revision, window)`. Old screenshots are rejected.
4. **Works with weak signal** — the fan website is an installable PWA; the service worker caches tickets.
5. **Offline at the gate** — the scanner web app holds only the server public key and a revocation
   list in IndexedDB (`scanner-sync`), and reads QR codes through the phone camera in the browser.
6. **Transfer / resale** bumps `revision`, revoking the old credential.
7. **Public verify page** (`/verify`) lets anyone check a ticket is genuine before paying a stranger.

Implementation: `packages/ticket-token`, `apps/web/src/features/tickets`, `apps/web/src/features/security`,
`apps/scanner/src/offline`.
