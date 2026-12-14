# Booking flow

```mermaid
sequenceDiagram
    participant F as Fan
    participant E as queue-edge (CDN)
    participant A as API
    participant R as Redis
    participant P as Postgres
    participant Z as Razorpay

    F->>E: Arrive before on-sale (Turnstile)
    E->>R: Random position (ZSET)
    E-->>F: Real position + wait
    E-->>F: Admitted → signed admission token
    F->>A: Hold seats (token, bot-shield)
    A->>R: SET NX seat keys, TTL 8 min (Lua, all-or-nothing)
    A-->>F: holdId + all-in total (from @fairseat/pricing)
    F->>A: Create booking (Idempotency-Key, attendee names)
    A->>P: Booking PENDING_PAYMENT, per-ID limit check
    A->>Z: Create order
    F->>Z: Pay (UPI / card)
    Z->>A: Webhook payment.captured
    alt hold still valid
        A->>P: CONFIRMED + tickets issued (one transaction)
    else hold expired
        A->>Z: Automatic refund
    end
```

Safety nets in `services/worker`: `seat-hold-expiry`, `payment-reconciliation`, `auto-refund`.
