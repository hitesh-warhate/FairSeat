# @fairseat/ticket-token

**P0 · Named, device-bound, rotating QR tickets.**

Two layers, both verifiable **offline** at the gate:

1. **Credential** — signed by the FairSeat server (Ed25519). Contains ticket id, show id,
   seat, holder name and the public key of the fan's browser. Re-issued on transfer/resale,
   which cancels the old one.
2. **Rotating proof** — every 20 s the browser signs `(ticketId, timeWindow)` with its
   browser device key (WebCrypto, non-extractable, stored in IndexedDB). A screenshot is stale within 20 s.

The gate scanner holds only the server public key plus a revocation list synced before doors.
Why not NFT / blockchain: see `docs/adr/0003-rotating-qr-not-nft.md`.
