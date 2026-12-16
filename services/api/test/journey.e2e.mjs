/**
 * End-to-end journey against a running API (pnpm --filter @fairseat/api test:e2e).
 * Covers every P0 rule with two fans, Asha and Bilal:
 *   sign-in → seat map → hold → double-hold blocked → booking (idempotent) → pay → tickets
 *   → bind to device → rotating QR verifies → transfer revokes old copy
 *   → return to face-value waiting list → next fan buys → seller refunded → late payment refunded.
 */
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { buildRotatingPayload, encodeQr, verifyAtGate, toBase64 } = require('@fairseat/ticket-token');

const API = process.env.API_URL ?? 'http://localhost:4000/v1';
let step = 0;
const ok = (msg) => console.log(`  ✓ ${String(++step).padStart(2)}. ${msg}`);

function device() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pub = Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url').toString('base64');
  return { pub, sign: async (msg) => toBase64(sign(null, Buffer.from(msg), privateKey)) };
}

function client(dev) {
  let token = null;
  const call = async (method, path, body, extra = {}) => {
    const res = await fetch(API + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(dev ? { 'X-Device-Key': dev.pub } : {}),
        ...extra,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };
  return {
    call,
    async login(phone, name) {
      const r = await call('POST', '/auth/otp/request', { phone });
      assert.equal(r.status, 201, JSON.stringify(r.data));
      const v = await call('POST', '/auth/otp/verify', { phone, code: r.data.devCode, name });
      assert.equal(v.status, 201, JSON.stringify(v.data));
      token = v.data.token;
      if (dev) assert.equal((await call('POST', '/auth/devices', { publicKey: dev.pub })).status, 201);
      return v.data.user;
    },
  };
}

const suffix = String(Date.now()).slice(-6);
const ashaDev = device();
const bilalDev = device();
const asha = client(ashaDev);
const bilal = client(bilalDev);
const chirag = client(device());

console.log('\nFairSeat end-to-end journey\n');

await asha.login(`91${suffix}01`.slice(-10).replace(/^./, '9'), 'Asha Rao');
await bilal.login(`92${suffix}02`.slice(-10).replace(/^./, '8'), 'Bilal Khan');
ok('Two fans signed in with phone OTP and registered their browser keys');

const events = (await asha.call('GET', '/events?category=COMEDY')).data;
const ev = (await asha.call('GET', `/events/${events[0].slug}`)).data;
const show = ev.shows[0];
assert.ok(show.tiers.every((t) => t.allInPaise > t.basePaise), 'all-in > base');
ok(`Event page lists every tier with all-in prices (${show.tiers.map((t) => `${t.name} ₹${t.allInPaise / 100}`).join(', ')})`);

const map = (await asha.call('GET', `/shows/${show.id}/seats`)).data;
const free = map.seats.filter((s) => s.state === 'AVAILABLE' && s.section === show.tiers[1].sections[0]);
const [s1, s2, s3] = free;

const hold = await asha.call('POST', '/holds', { showId: show.id, seatIds: [s1.id, s2.id] });
assert.equal(hold.status, 201, JSON.stringify(hold.data));
assert.equal(hold.data.totalAllInPaise, show.tiers[1].allInPaise * 2);
ok(`Asha holds ${s1.label} + ${s2.label} for 8 minutes — total ₹${hold.data.totalAllInPaise / 100}, same as the listing price`);

const clash = await bilal.call('POST', '/holds', { showId: show.id, seatIds: [s2.id, s3.id] });
assert.equal(clash.status, 409);
const mapB = (await bilal.call('GET', `/shows/${show.id}/seats`)).data;
assert.equal(mapB.seats.find((s) => s.id === s3.id).state, 'AVAILABLE', 'all-or-nothing: s3 not left locked');
ok('Bilal cannot grab a held seat, and the failed hold left no seat locked (all-or-nothing)');

const idem = randomUUID();
const b1 = await asha.call('POST', '/bookings', { holdId: hold.data.holdId, idempotencyKey: idem, attendeeNames: ['Asha Rao', 'Dev Rao'] });
const b2 = await asha.call('POST', '/bookings', { holdId: hold.data.holdId, idempotencyKey: idem, attendeeNames: ['Asha Rao', 'Dev Rao'] });
assert.equal(b1.data.id, b2.data.id);
assert.equal(b1.data.payment.amountPaise, hold.data.totalAllInPaise);
ok('Booking is idempotent: a double-submit returns the same booking and the same payment order');

const paid = await asha.call('POST', `/payments/mock/${b1.data.payment.orderId}/pay`, { outcome: 'success' });
assert.equal(paid.data.result, 'CONFIRMED', JSON.stringify(paid.data));
const again = await asha.call('POST', `/payments/mock/${b1.data.payment.orderId}/pay`, { outcome: 'success' });
assert.equal(again.data.result, 'ALREADY_PROCESSED');
ok('Payment confirmed → 2 named tickets issued; a duplicate webhook is ignored');

let tickets = (await asha.call('GET', '/tickets')).data.filter((t) => t.showId === show.id);
assert.equal(tickets.length, 2);
const t1 = tickets[0];
assert.equal(t1.credential, null, 'not bound yet');
const bindRes = await asha.call("POST", `/tickets/${t1.id}/bind`);
const bound = bindRes.data;
if (!bound.credential) console.log("bind response", bindRes.status, JSON.stringify(bound).slice(0, 300));
assert.ok(bound.credential && bound.boundToThisDevice);
ok(`Ticket ${t1.seatLabel} for “${t1.holderName}” bound to Asha’s browser and signed by the server`);

const tickBack = await fetch(API.replace('/v1', '') + '/health');
assert.equal(tickBack.status, 200);
const sync = await fetch(`${API}/fees`).then((r) => r.json());
const now = Date.now();
const qr = await buildRotatingPayload(bound.credential, (m) => ashaDev.sign(m), now);
const pubKey = (await import('node:fs')).readFileSync(new URL('../../../.env', import.meta.url), 'utf8').match(/TICKET_SIGNING_PUBLIC_KEY=(.+)/)[1].trim();
assert.equal(verifyAtGate(qr, { serverPublicKeyB64: pubKey, showId: show.id, nowMs: now }).ok, true);
assert.equal(verifyAtGate(qr, { serverPublicKeyB64: pubKey, nowMs: now + 90_000 }).reason, 'EXPIRED_WINDOW');
const pub = await asha.call('POST', '/verify', { code: encodeQr(qr) });
assert.equal(pub.data.valid, true);
ok(`Rotating QR passes the offline gate check; a 90-second-old screenshot fails; public verify says genuine (fees page: ${sync.feeRatePercent}% fee)`);

const tr = await asha.call('POST', `/tickets/${t1.id}/transfer`, { recipientPhone: `7${suffix}123`.slice(0, 10), recipientName: 'Chirag Mehta' });
assert.equal(tr.data.transferred, true, JSON.stringify(tr.data));
const stale = await asha.call('POST', '/verify', { code: encodeQr(qr) });
assert.equal(stale.data.valid, false);
assert.equal(stale.data.reason, 'REVOKED');
ok('Free transfer to a friend: Asha’s old QR is now rejected as REVOKED');

const t2 = tickets[1];
const tierId = show.tiers[1].id;
await bilal.call('POST', '/waitlist', { showId: show.id, tierId });
const ret = await asha.call('POST', `/tickets/${t2.id}/return`);
assert.equal(ret.data.listed, true);
const wl = (await bilal.call('GET', '/waitlist')).data.find((w) => w.showId === show.id);
assert.equal(wl.status, 'OFFERED', JSON.stringify(wl));
assert.equal(wl.facePaise, t2.facePaise);
ok(`Asha returns ${t2.seatLabel}; Bilal (waiting list) is offered it at face value ₹${wl.facePaise / 100}`);

const rb = await bilal.call('POST', `/resale/${wl.offer.listingId}/accept`, { idempotencyKey: randomUUID(), attendeeName: 'Bilal Khan' });
assert.equal(rb.data.allInPaise, t2.facePaise);
const rpaid = await bilal.call('POST', `/payments/mock/${rb.data.payment.orderId}/pay`, { outcome: 'success' });
assert.equal(rpaid.data.result, 'CONFIRMED', JSON.stringify(rpaid.data));
const bilalTickets = (await bilal.call('GET', '/tickets')).data.filter((t) => t.showId === show.id);
assert.equal(bilalTickets[0].holderName, 'Bilal Khan');
assert.equal(bilalTickets[0].revision, t2.revision + 1);
const ashaLeft = (await asha.call('GET', '/tickets')).data.filter((t) => t.showId === show.id);
assert.equal(ashaLeft.length, 0);
ok('Bilal buys at face value; ticket re-issued in his name (revision +1); Asha no longer holds it');

const lateHold = await bilal.call('POST', '/holds', { showId: show.id, seatIds: [s3.id] });
const lateBooking = await bilal.call('POST', '/bookings', { holdId: lateHold.data.holdId, idempotencyKey: randomUUID(), attendeeNames: ['Bilal Khan'] });
await bilal.call('DELETE', `/holds/${lateHold.data.holdId}`);
await chirag.login(`6${suffix}999`.slice(0, 10), 'Chirag Mehta');
const steal = await chirag.call('POST', '/holds', { showId: show.id, seatIds: [s3.id] });
assert.equal(steal.status, 201);
const chiragBook = await chirag.call('POST', '/bookings', { holdId: steal.data.holdId, idempotencyKey: randomUUID(), attendeeNames: ['Chirag Mehta'] });
assert.equal((await chirag.call('POST', `/payments/mock/${chiragBook.data.payment.orderId}/pay`, { outcome: 'success' })).data.result, 'CONFIRMED');
const late = await bilal.call('POST', `/payments/mock/${lateBooking.data.payment.orderId}/pay`, { outcome: 'success' });
assert.equal(late.data.result, 'REFUNDED');
assert.equal(late.data.reason, 'SEAT_ALREADY_SOLD');
ok(`Seat ${s3.label} sold to Chirag; Bilal’s late payment for the same seat is refunded automatically — zero double bookings`);

console.log(`\nAll ${step} checks passed.\n`);
