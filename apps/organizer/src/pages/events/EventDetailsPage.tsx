/**
 * Event
 * Shows, prices, sales and waiting-list size for one event.
 */
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { Badge, Card, CATEGORY_LABEL, EmptyState, formatDateTime, formatInr, Loading, PageHeader, Poster, ProgressBar } from '@fairseat/ui';
import { api } from '../../lib/api';
import type { OrgEventDetail } from '../../lib/types';

export function EventDetailsPage() {
  const { eventId = '' } = useParams();
  const { data: e, isLoading } = useQuery({ queryKey: ['org-event', eventId], queryFn: () => api.get<OrgEventDetail>(`/organizer/events/${eventId}`) });
  if (isLoading || !e) return <Loading />;

  return (
    <>
      <Link to="/events" className="text-sm font-semibold text-brand-700 hover:underline">← Events</Link>
      <div className="mt-3 flex flex-wrap items-start gap-5">
        <Poster title={e.title} hue={e.posterHue} size="sm" className="h-32 w-24" />
        <div className="flex-1">
          <PageHeader
            eyebrow={`${CATEGORY_LABEL[e.category]} · ${e.organizerName}`}
            title={e.title}
            subtitle={e.description}
            actions={<Link to={`/events/${e.id}/shows/new`} className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">＋ Add show</Link>}
          />
        </div>
      </div>
      {e.shows.length ? (
        <div className="space-y-4">
          {e.shows.map((s) => {
            const cap = s.tiers.reduce((t, x) => t + x.seatCount, 0);
            return (
              <Card key={s.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold">{formatDateTime(s.startsAt)}</div>
                    <div className="text-sm text-slate-600">{s.venue.name} · {s.layoutName} · sale opens {formatDateTime(s.onSaleAt)}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {s.usesWaitingRoom && <Badge tone="info">Waiting room</Badge>}
                    <Badge>Max {s.maxPerUser}/person</Badge>
                    <Badge tone={s.saleState === 'ON_SALE' ? 'success' : s.saleState === 'UPCOMING' ? 'warning' : 'neutral'}>{s.saleState.replace('_', ' ').toLowerCase()}</Badge>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
                  <div>
                    <div className="mb-1 text-xs tabular-nums text-slate-600">{s.stats.sold} / {cap} sold · {formatInr(s.stats.grossPaise)} gross · {s.stats.waitlist} on waiting list</div>
                    <ProgressBar value={s.stats.sold / Math.max(1, cap)} />
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      {s.tiers.map((t) => <span key={t.id} className="rounded-md bg-slate-100 px-2 py-1">{t.name}: <b>{formatInr(t.allInPaise)}</b> · {t.available}/{t.seatCount} left</span>)}
                    </div>
                  </div>
                  <Link to={`/shows/${s.id}/live`} className="self-center rounded-lg px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">Live control room →</Link>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No shows yet" action={<Link to={`/events/${e.id}/shows/new`} className="font-semibold text-brand-700">Add the first show</Link>} />
      )}
    </>
  );
}
