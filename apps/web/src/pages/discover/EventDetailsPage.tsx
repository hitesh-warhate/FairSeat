/**
 * Event details
 * Event page: every price tier and seat count shown before sale; waiting-room notice.
 */
import type { EventDetail } from '@fairseat/contracts';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { AllInNote, Alert, Badge, CATEGORY_LABEL, EmptyState, formatMinutes, Loading, Poster, Rating } from '@fairseat/ui';
import { ShowCard } from '../../components/ShowCard';
import { api } from '../../lib/api';
import { useCity } from '../../lib/city';

export function EventDetailsPage() {
  const { slug } = useParams();
  const { city } = useCity();
  const { data: e, isLoading, error } = useQuery({ queryKey: ['event', slug, city], queryFn: () => api.get<EventDetail>(`/events/${slug}?city=${encodeURIComponent(city)}`), refetchInterval: 15_000 });

  if (isLoading) return <Loading />;
  if (error || !e) return <div className="mx-auto max-w-3xl px-4 py-16"><EmptyState icon="🔎" title="Event not found" /></div>;

  return (
    <div>
      <div className="relative overflow-hidden bg-slate-900">
        {e.backdropUrl ? (
          <>
            <img src={e.backdropUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-slate-950/30" />
          </>
        ) : (
          <div className="absolute inset-0 opacity-60" style={{ background: `linear-gradient(110deg, hsl(${e.posterHue} 70% 25%), hsl(${(e.posterHue + 50) % 360} 60% 12%))` }} />
        )}
        <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-end">
          <Poster title={e.title} hue={e.posterHue} src={e.posterUrl} category={e.category} size="lg" className="aspect-[3/4] w-44 shrink-0 shadow-2xl ring-1 ring-white/20" />
          <div className="text-white">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-white/10 text-white ring-white/20">{CATEGORY_LABEL[e.category]}</Badge>
              {e.certificate && <Badge className="bg-white/10 text-white ring-white/20">{e.certificate}</Badge>}
              {e.usesWaitingRoom && <Badge tone="warning">Fair waiting room</Badge>}
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{e.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-white/80">
              <span>{[e.language, formatMinutes(e.durationMin), ...e.genres].filter(Boolean).join(' · ')}</span>
              <Rating value={e.rating} className="text-amber-300" />
            </p>
            <p className="mt-3 max-w-2xl text-white/85">{e.description}</p>
            {e.castNames.length > 0 && <p className="mt-3 text-sm text-white/75"><span className="text-white/50">Cast:</span> {e.castNames.join(', ')}</p>}
            <p className="mt-3 text-sm text-white/60">Presented by {e.organizerName}{e.source === 'TMDB' && ' · Movie details from TMDB'}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Shows &amp; prices in {city}</h2>
            <AllInNote />
          </div>
          {e.shows.length ? e.shows.map((s) => <ShowCard key={s.id} show={s} />) : <EmptyState title={`No shows in ${city}`}>Pick another city from the 📍 menu at the top.</EmptyState>}
        </div>
        <aside className="space-y-4">
          {e.usesWaitingRoom && (
            <Alert tone="info" title="How the fair waiting room works">
              Everyone who joins before the sale opens gets a <b>random</b> place — arriving early or refreshing gives no advantage, and neither does running bots. You’ll see your real position and wait time.
            </Alert>
          )}
          <Alert tone="success" title="Face-value only">
            If you can’t go, return your ticket from <b>My tickets</b>. The next fan on the waiting list buys it at exactly what you paid. No scalper markups.
          </Alert>
          <Alert tone="neutral" title="Named tickets">
            Each ticket carries the attendee’s name and a QR that refreshes every 20 seconds. Screenshots don’t work at the gate.
          </Alert>
        </aside>
      </div>
    </div>
  );
}
