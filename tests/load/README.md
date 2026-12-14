# Load tests (k6)

Scale targets from the research brief — all must pass before the first big on-sale.

| Script | Target |
|---|---|
| `queue-arrivals.js` | 13 million arrivals in the first minutes, served by the CDN queue page |
| `booking-path.js` | 500,000 concurrent requests on the booking path after admission |
| `seat-contention.js` | Many fans racing for the same seats → **zero double bookings** |
| `payment-chaos.js` | Payment webhooks delayed / duplicated / lost → **zero lost payments** |
