/**
 * Movies
 * Movies with today's and tomorrow's showtimes. Each time links straight to the seat map.
 */
import type { EventDetail, EventSummary } from '@fairseat/contracts';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AllInNote, Badge, Card, cn, Rating, formatDate, formatInr, formatMinutes, formatTime, Loading, PageHeader, Poster } from '@fairseat/ui';
import { api } from '../../lib/api';
import { useCity } from '../../lib/city';

const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export function MoviesPage() {
  const { city } = useCity();
  const q = encodeURIComponent(city);
  const { data: list, isLoading } = useQuery({ queryKey: ['events', 'MOVIE', city], queryFn: () => api.get<EventSummary[]>(`/events?category=MOVIE&city=${q}`) });
  const details = useQueries({
    queries: (list ?? []).map((m) => ({ queryKey: ['event', m.slug, city], queryFn: () => api.get<EventDetail>(`/events/${m.slug}?city=${q}`) })),
  });
  const movies = details.map((d) => d.data).filter((d): d is EventDetail => !!d);
  const days = [...new Set(movies.flatMap((m) => m.shows.map((s) => dayKey(s.startsAt))))].sort().slice(0, 4);
  const [day, setDay] = useState<string | null>(null);
  const active = day ?? days[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader title={`Movies in ${city}`} subtitle={<>{list?.length ?? 0} movies now showing. Pick a showtime to choose your seats. <AllInNote className="ml-1" /></>} />
      {isLoading || (list?.length && !movies.length) ? (
        <Loading />
      ) : (
        <>
          <div className="mb-6 flex gap-2 overflow-x-auto">
            {days.map((d) => (
              <button key={d} onClick={() => setDay(d)} className={cn('rounded-xl px-4 py-2 text-sm font-semibold ring-1 ring-inset', d === active ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50')}>
                {formatDate(`${d}T12:00:00+05:30`)}
              </button>
            ))}
          </div>
          <div className="space-y-4">
            {movies.filter((m) => m.shows.some((s) => dayKey(s.startsAt) === active)).length === 0 && (
              <Card className="p-8 text-center text-slate-500">No more shows on this day — pick another date above.</Card>
            )}
            {movies.filter((m) => m.shows.some((s) => dayKey(s.startsAt) === active)).map((m) => {
              const shows = m.shows.filter((s) => dayKey(s.startsAt) === active);
              return (
                <Card key={m.id} className="flex gap-5 p-4">
                  <Link to={`/events/${m.slug}`} className="shrink-0">
                    <Poster title={m.title} hue={m.posterHue} src={m.posterUrl} size="sm" className="h-36 w-24" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/events/${m.slug}`} className="text-lg font-bold text-ink hover:text-brand-700">{m.title}</Link>
                      {m.certificate && <Badge>{m.certificate}</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 text-sm text-slate-600">
                      <span>{[m.language, formatMinutes(m.durationMin), ...m.genres.slice(0, 2)].filter(Boolean).join(' · ')}</span>
                      <Rating value={m.rating} />
                    </div>
                    <div className="mt-1 text-sm text-slate-500">{[...new Set(m.shows.filter((s) => dayKey(s.startsAt) === active).map((s) => s.venue.name))].join(' · ') || m.venueName}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {shows.length ? (
                        shows.map((s) => (
                          <Link key={s.id} to={`/shows/${s.id}/seats`} title={`${s.venue.name} · ${s.layoutName}`} className="group rounded-lg px-3 py-2 text-center ring-1 ring-inset ring-brand-300 hover:bg-brand-700 hover:ring-brand-700">
                            <div className="text-sm font-bold text-brand-800 group-hover:text-white">{formatTime(s.startsAt)}</div>
                            <div className="text-[10px] text-slate-500 group-hover:text-brand-100">{s.venue.name.replace('Starline Cinemas, ', '')} · {s.layoutName}</div>
                            <div className="text-[11px] text-slate-500 group-hover:text-brand-100">from {formatInr(s.fromAllInPaise)}</div>
                          </Link>
                        ))
                      ) : (
                        null
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
