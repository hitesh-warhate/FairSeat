/**
 * Home
 * Positioning, the four promises, now-showing movies, the next big fair on-sale and live events.
 */
import type { EventSummary } from '@fairseat/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Badge, Loading, Poster, Price, Promise as PromiseItem, Section, formatDateTime } from '@fairseat/ui';
import { EventCard } from '../../components/EventCard';
import { api } from '../../lib/api';
import { useCity } from '../../lib/city';

export function HomePage() {
  const { city } = useCity();
  const { data: events, isLoading } = useQuery({ queryKey: ['events', 'all', city], queryFn: () => api.get<EventSummary[]>(`/events?city=${encodeURIComponent(city)}`) });
  const movies = events?.filter((e) => e.category === 'MOVIE') ?? [];
  const live = events?.filter((e) => e.category !== 'MOVIE') ?? [];
  const bigSale = live.find((e) => e.usesWaitingRoom);

  return (
    <>
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <div className="absolute inset-0 opacity-40" style={{ background: 'radial-gradient(60% 80% at 85% 20%, #1c807b 0%, transparent 60%), radial-gradient(40% 60% at 10% 100%, #ea580c55 0%, transparent 60%)' }} />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.2fr_1fr] md:py-20">
          <div>
            <span className="inline-flex rounded-full bg-accent-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-100 ring-1 ring-inset ring-accent-400/40">Fair tickets for India</span>
            <h1 className="mt-4 text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl">
              The price you see is <span className="text-accent-400">the price you pay.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-brand-100">
              Movies, concerts, comedy and theatre — with real fans ahead of bots, tickets nobody can fake, and face-value resale if you can’t go.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/movies" className="rounded-xl bg-white px-5 py-3 font-semibold text-brand-900 hover:bg-brand-50">Book a movie</Link>
              <Link to="/events" className="rounded-xl bg-white/10 px-5 py-3 font-semibold text-white ring-1 ring-white/25 hover:bg-white/15">Explore live events</Link>
            </div>
          </div>
          <div className="grid gap-3 self-center rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 backdrop-blur-sm">
            {[
              ['₹', 'All-in prices', 'Fees and GST are inside every price, from the first screen.'],
              ['⏳', 'Fair waiting room', 'Arrive early or late, refresh or not — everyone before the sale gets a random place.'],
              ['🔒', 'Unfakeable tickets', 'Named, tied to your phone, QR changes every 20 seconds.'],
              ['↺', 'Face-value resale', 'Can’t go? The next fan on the waiting list buys it at what you paid.'],
            ].map(([icon, t, d]) => (
              <div key={t} className="flex gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-lg">{icon}</div>
                <div>
                  <div className="font-semibold">{t}</div>
                  <div className="text-sm text-brand-200">{d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10">
        {isLoading ? (
          <Loading />
        ) : (
          <>
            {bigSale && (
              <Link to={`/events/${bigSale.slug}`} className="mb-10 grid overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-200 transition hover:shadow-lift sm:grid-cols-[220px_1fr]">
                <Poster title={bigSale.title} hue={bigSale.posterHue} src={bigSale.posterUrl} category={bigSale.category} className="aspect-[3/2] rounded-none sm:aspect-auto" />
                <div className="flex flex-col justify-center gap-2 p-6">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="warning">Big on-sale</Badge>
                    <Badge tone="info">Fair waiting room</Badge>
                  </div>
                  <h2 className="text-2xl font-bold text-ink">{bigSale.title}</h2>
                  <p className="text-slate-600">{bigSale.venueName}{bigSale.nextShowAt && ` · ${formatDateTime(bigSale.nextShowAt)}`}</p>
                  <p className="text-sm text-slate-600">No bot advantage, every tier published in advance, 4 tickets per person, face-value resale only.</p>
                  {bigSale.fromAllInPaise !== null && <Price paise={bigSale.fromAllInPaise} from />}
                </div>
              </Link>
            )}

            <Section title={`Now showing in ${city}`} action={<Link to="/movies" className="text-sm font-semibold text-brand-700 hover:underline">All movies →</Link>}>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
                {movies.slice(0, 10).map((e) => <EventCard key={e.id} e={e} />)}
              </div>
            </Section>

            <Section title={`Live events in ${city}`} action={<Link to="/events" className="text-sm font-semibold text-brand-700 hover:underline">All events →</Link>}>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
                {live.map((e) => <EventCard key={e.id} e={e} />)}
                {!live.length && <p className="col-span-full text-sm text-slate-500">No live events in {city} yet — try Mumbai or Pune.</p>}
              </div>
            </Section>

            <section className="grid gap-6 rounded-2xl bg-white p-6 shadow-card ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
              <PromiseItem icon="✓" title="No surprise fees">Our fee rate is published. No pre-ticked donations or add-ons, ever.</PromiseItem>
              <PromiseItem icon="⚖" title="No surge pricing">Tiers and seat counts are published 24 hours before a sale and never change.</PromiseItem>
              <PromiseItem icon="🛡" title="Verify before you trust">Paste any ticket code on our verify page to check it is genuine.</PromiseItem>
              <PromiseItem icon="👥" title="Send to a friend, free">Transfers are free and instantly re-issue the ticket in your friend’s name.</PromiseItem>
            </section>
          </>
        )}
      </div>
    </>
  );
}
