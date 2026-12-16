/**
 * Events
 * Concerts, sports, comedy and theatre with category filters and search.
 */
import type { EventSummary } from '@fairseat/contracts';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { AllInNote, cn, EmptyState, Input, Loading, PageHeader } from '@fairseat/ui';
import { EventCard } from '../../components/EventCard';
import { api } from '../../lib/api';
import { useCity } from '../../lib/city';

const CATS = [
  ['', 'All'],
  ['CONCERT', 'Concerts'],
  ['COMEDY', 'Comedy'],
  ['THEATRE', 'Theatre'],
  ['SPORTS', 'Sports'],
] as const;

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const q = params.get('q') ?? '';
  const { city } = useCity();
  const { data, isLoading } = useQuery({
    queryKey: ['events', category, q, city],
    queryFn: () => api.get<EventSummary[]>(`/events?${new URLSearchParams({ city, ...(category ? { category } : {}), ...(q ? { q } : {}) })}`),
  });
  const events = (data ?? []).filter((e) => category || e.category !== 'MOVIE');

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader title={`Live events in ${city}`} subtitle={<>Concerts, comedy, theatre and sports. <AllInNote className="ml-1" /></>} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {CATS.map(([v, label]) => (
            <button key={v} onClick={() => set('category', v)} className={cn('rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ring-inset', category === v ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50')}>
              {label}
            </button>
          ))}
        </div>
        <Input type="search" placeholder="Search events" defaultValue={q} onChange={(e) => set('q', e.target.value)} className="ml-auto max-w-xs" aria-label="Search events" />
      </div>
      {isLoading ? (
        <Loading />
      ) : events.length ? (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {events.map((e) => <EventCard key={e.id} e={e} />)}
        </div>
      ) : (
        <EmptyState icon="🎟" title="No events match">Try another category or search.</EmptyState>
      )}
    </div>
  );
}
