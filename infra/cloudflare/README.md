# Cloudflare

- Waiting-room Worker and static queue page (`apps/queue-edge`) — served from the CDN,
  never touches the API (13 M arrival target).
- Turnstile site for the bot shield.
- WAF rules and rate limits in front of `api.fairseat.in`.
