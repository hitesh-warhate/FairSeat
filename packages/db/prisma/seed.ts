/**
 * Demo data for local development. All venues, artists and films are fictional.
 *
 * Sign-in phones (OTP code is shown on screen in dev):
 *   9000000000  → admin console
 *   9000000001  → organizer dashboard + gate scanner
 *   any other   → fan
 */
import { PrismaClient, type EventCategory } from '@prisma/client';

const db = new PrismaClient();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const now = Date.now();
const rupees = (r: number) => r * 100;

type SeatSpec = { label: string; row: string; number: number; section: string; x: number; y: number; isAccessible?: boolean };

function grid(rows: string[], perRow: number, section: string, y0: number, opts: { aisles?: number[]; accessible?: string[]; prefix?: string } = {}): SeatSpec[] {
  const seats: SeatSpec[] = [];
  rows.forEach((row, ri) => {
    let x = 0;
    for (let n = 1; n <= perRow; n++) {
      if (opts.aisles?.includes(n)) x++;
      const label = `${opts.prefix ?? ''}${row}-${n}`;
      seats.push({ label, row: `${opts.prefix ?? ''}${row}`, number: n, section, x, y: y0 + ri, isAccessible: opts.accessible?.includes(label) });
      x++;
    }
  });
  return seats;
}

function centre(seats: SeatSpec[], width: number): SeatSpec[] {
  const byRow = new Map<number, SeatSpec[]>();
  for (const s of seats) byRow.set(s.y, [...(byRow.get(s.y) ?? []), s]);
  for (const row of byRow.values()) {
    const w = Math.max(...row.map((s) => s.x)) + 1;
    const off = Math.floor((width - w) / 2);
    row.forEach((s) => (s.x += off));
  }
  return seats;
}

async function layout(venueId: string, name: string, seats: SeatSpec[]) {
  const l = await db.seatLayout.create({ data: { venueId, name } });
  await db.seat.createMany({ data: seats.map((s) => ({ ...s, isAccessible: !!s.isAccessible, layoutId: l.id })) });
  return l;
}

async function main() {
  console.log('Resetting data…');
  await db.$transaction([
    db.scan.deleteMany(), db.resaleListing.deleteMany(), db.waitlistEntry.deleteMany(), db.ticket.deleteMany(),
    db.payment.deleteMany(), db.seatSale.deleteMany(), db.bookingItem.deleteMany(), db.booking.deleteMany(),
    db.priceTier.deleteMany(), db.show.deleteMany(), db.event.deleteMany(), db.seat.deleteMany(),
    db.seatLayout.deleteMany(), db.venue.deleteMany(), db.organizerMember.deleteMany(), db.organizer.deleteMany(),
    db.device.deleteMany(), db.brandAbuseReport.deleteMany(), db.auditLog.deleteMany(), db.rateCard.deleteMany(), db.user.deleteMany(),
  ]);

  // ── People ──
  await db.user.create({ data: { phone: '9000000000', name: 'FairSeat Admin', role: 'ADMIN' } });
  const orgUser = await db.user.create({ data: { phone: '9000000001', name: 'Riya Organizer' } });

  const skyline = await db.organizer.create({ data: { name: 'Skyline Live Entertainment', gstin: '27AAAAA0000A1Z5' } });
  const starline = await db.organizer.create({ data: { name: 'Starline Cinemas', gstin: '27BBBBB0000B1Z5' } });
  await db.organizerMember.createMany({ data: [
    { organizerId: skyline.id, userId: orgUser.id, role: 'OWNER' },
    { organizerId: starline.id, userId: orgUser.id, role: 'OWNER' },
  ] });

  // ── Venues & layouts ──
  // Cinema screens. Movies synced live from TMDB are scheduled across every CINEMA layout.
  const audiSeats = () => centre([
    ...grid(['A', 'B', 'C'], 16, 'Classic', 0, { aisles: [5, 13], accessible: ['A-1', 'A-2'] }),
    ...grid(['D', 'E', 'F', 'G', 'H'], 16, 'Prime', 4, { aisles: [5, 13] }),
    ...grid(['J', 'K'], 10, 'Recliner', 10, { aisles: [6] }),
  ], 18);
  const cinema = await db.venue.create({ data: { name: 'Starline Cinemas, Andheri West', city: 'Mumbai', kind: 'CINEMA' } });
  const audi = await layout(cinema.id, 'Audi 1', audiSeats());
  await layout(cinema.id, 'Audi 2', audiSeats());
  // The rest of the (fictional) Starline cinema network: 8 cities, 20 screens in total.
  const network: Array<[string, string, number]> = [
    ['Starline Cinemas, Lower Parel', 'Mumbai', 3],
    ['Starline Cinemas, Koregaon Park', 'Pune', 2],
    ['Starline Cinemas, Saket', 'Delhi NCR', 3],
    ['Starline Cinemas, Indiranagar', 'Bengaluru', 3],
    ['Starline Cinemas, Banjara Hills', 'Hyderabad', 2],
    ['Starline Cinemas, T. Nagar', 'Chennai', 2],
    ['Starline Cinemas, Salt Lake', 'Kolkata', 2],
  ];
  for (const [name, city, screens] of network) {
    const v = await db.venue.create({ data: { name, city, kind: 'CINEMA' } });
    for (let i = 1; i <= screens; i++) await layout(v.id, `Audi ${i}`, audiSeats());
  }

  const arena = await db.venue.create({ data: { name: 'Harbour Arena, Navi Mumbai', city: 'Mumbai', kind: 'ARENA' } });
  const arenaLayout = await layout(arena.id, 'Seated concert', centre([
    ...grid(['1', '2', '3', '4'], 18, 'Gold Circle', 0, { prefix: 'G', aisles: [10], accessible: ['G1-1', 'G1-18'] }),
    ...grid(['1', '2', '3', '4', '5'], 24, 'Silver', 5, { prefix: 'S', aisles: [7, 19] }),
    ...grid(['1', '2', '3', '4', '5'], 28, 'Bronze', 11, { prefix: 'B', aisles: [8, 22] }),
  ], 30));

  const theatre = await db.venue.create({ data: { name: 'Kala Theatre, Koregaon Park', city: 'Pune', kind: 'THEATRE' } });
  const theatreLayout = await layout(theatre.id, 'Main hall', centre([
    ...grid(['A', 'B', 'C'], 14, 'Front', 0, { aisles: [8] }),
    ...grid(['D', 'E', 'F', 'G', 'H'], 14, 'Standard', 4, { aisles: [8], accessible: ['H-1'] }),
  ], 15));

  // ── Events ──
  const published = new Date(now - 3 * DAY);
  const at = (dayOffset: number, hour: number, minute = 0) => {
    const d = new Date(now + dayOffset * DAY);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  async function event(organizerId: string, data: { title: string; slug: string; category: EventCategory; description: string; language?: string; durationMin?: number; certificate?: string; posterHue: number }) {
    // Demo movies are marked SEED so a live TMDB sync can replace them in the catalogue.
    return db.event.create({ data: { organizerId, ...data, source: data.category === 'MOVIE' ? 'SEED' : 'FAIRSEAT' } });
  }

  async function show(eventId: string, layoutId: string, startsAt: Date, tiers: Array<[string, number, string[]]>, opts: Partial<{ onSaleAt: Date; usesWaitingRoom: boolean; admitPerSecond: number; maxPerUser: number }> = {}) {
    return db.show.create({
      data: {
        eventId, layoutId, startsAt,
        onSaleAt: opts.onSaleAt ?? new Date(now - 2 * DAY),
        tiersPublishedAt: published,
        usesWaitingRoom: opts.usesWaitingRoom ?? false,
        admitPerSecond: opts.admitPerSecond ?? 5,
        maxPerUser: opts.maxPerUser ?? 6,
        tiers: { create: tiers.map(([name, r, sections], i) => ({ name, basePaise: rupees(r), sections, sortOrder: i })) },
      },
    });
  }

  const movieTiers: Array<[string, number, string[]]> = [['Classic', 180, ['Classic']], ['Prime', 240, ['Prime']], ['Recliner', 450, ['Recliner']]];
  // Starline's public rate card — used for every movie show, including ones synced live from TMDB.
  await db.rateCard.create({
    data: {
      organizerId: starline.id,
      name: 'Starline standard',
      publishedAt: published,
      tiers: movieTiers.map(([name, r, sections]) => ({ name, basePaise: rupees(r), sections })),
    },
  });

  const monsoon = await event(starline.id, {
    title: 'The Last Monsoon', slug: 'the-last-monsoon', category: 'MOVIE', language: 'Hindi', durationMin: 148, certificate: 'UA', posterHue: 205,
    description: 'A fisherman and his estranged daughter race a cyclone to save their village on the Konkan coast.',
  });
  const circuit = await event(starline.id, {
    title: 'Circuit Breaker', slug: 'circuit-breaker', category: 'MOVIE', language: 'English', durationMin: 131, certificate: 'UA', posterHue: 280,
    description: 'A Bengaluru engineer discovers the city grid has a mind of its own.',
  });
  const gully = await event(starline.id, {
    title: 'Gully Cricket Club', slug: 'gully-cricket-club', category: 'MOVIE', language: 'Marathi', durationMin: 122, certificate: 'U', posterHue: 32,
    description: 'Eleven kids, one tennis ball and a summer that changes a Pune chawl forever.',
  });
  for (const [e, times] of [[monsoon, [[0, 13], [0, 18, 30], [1, 21]]], [circuit, [[0, 15, 45], [1, 19]]], [gully, [[0, 11], [1, 16, 15]]]] as const) {
    for (const [d, h, m] of times as ReadonlyArray<readonly number[]>) await show(e.id, audi.id, at(d!, h!, m ?? 0), movieTiers);
  }

  const neon = await event(skyline.id, {
    title: 'Neon Skies — Live in Mumbai', slug: 'neon-skies-live-mumbai', category: 'CONCERT', durationMin: 180, posterHue: 320,
    description: 'The synth-pop headliners bring their arena tour to Mumbai for one night only. High-demand on-sale: fair waiting room, 4 tickets per person, face-value resale only.',
  });
  await show(neon.id, arenaLayout.id, at(30, 19), [['Gold Circle', 7500, ['Gold Circle']], ['Silver', 3500, ['Silver']], ['Bronze', 1800, ['Bronze']]], {
    onSaleAt: new Date(now + 3 * MIN), usesWaitingRoom: true, admitPerSecond: 2, maxPerUser: 4,
  });

  const raag = await event(skyline.id, {
    title: 'Raag Electric: Indie Night', slug: 'raag-electric-indie-night', category: 'CONCERT', durationMin: 150, posterHue: 165,
    description: 'Four independent bands blending Hindustani classical with electronica.',
  });
  await show(raag.id, arenaLayout.id, at(9, 20), [['Gold Circle', 2500, ['Gold Circle']], ['Silver', 1500, ['Silver']], ['Bronze', 799, ['Bronze']]]);

  const standup = await event(skyline.id, {
    title: 'Sunday Stand-up Special', slug: 'sunday-standup-special', category: 'COMEDY', durationMin: 90, language: 'Hinglish', posterHue: 48,
    description: 'Five comics, one mic, zero filter. 16+.',
  });
  await show(standup.id, theatreLayout.id, at(5, 19, 30), [['Front', 999, ['Front']], ['Standard', 599, ['Standard']]], { maxPerUser: 6 });

  const play = await event(skyline.id, {
    title: 'Chai & Chekhov', slug: 'chai-and-chekhov', category: 'THEATRE', durationMin: 110, language: 'English', posterHue: 12,
    description: 'Three short Chekhov plays reimagined in a Pune Irani café.',
  });
  await show(play.id, theatreLayout.id, at(12, 18), [['Front', 700, ['Front']], ['Standard', 450, ['Standard']]]);

  await db.brandAbuseReport.createMany({ data: [
    { url: 'https://fairseat-tickets-offer.example', note: 'Clone of checkout page selling Neon Skies tickets', source: 'MONITOR' },
    { url: 'https://instagram.example/neonskies_resale_cheap', note: 'Fan report: seller asking UPI transfer for screenshots', source: 'FAN_REPORT' },
  ] });

  const counts = { events: await db.event.count(), shows: await db.show.count(), seats: await db.seat.count() };
  console.log('Seeded', counts);
  console.log('Neon Skies on-sale opens at', new Date(now + 3 * MIN).toLocaleTimeString());
}

main().finally(() => db.$disconnect());
