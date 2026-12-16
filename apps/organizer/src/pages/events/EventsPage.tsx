/**
 * Events
 * All events for this organizer with sales progress.
 */
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Card, CATEGORY_LABEL, EmptyState, formatDateTime, Loading, PageHeader, Poster, ProgressBar } from '@fairseat/ui';
import { api } from '../../lib/api';
import type { OrgEvent } from '../../lib/types';

export function EventsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['org-events'], queryFn: () => api.get<OrgEvent[]>('/organizer/events') });
  return (
    <>
      <PageHeader title="Events & shows" subtitle="Everything you’re selling on FairSeat." actions={<Link to="/events/new" className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">＋ Create event</Link>} />
      {isLoading ? (
        <Loading />
      ) : !data?.length ? (
        <EmptyState title="No events yet" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((e) => (
            <Link key={e.id} to={`/events/${e.id}`}>
              <Card className="flex gap-4 p-4 transition hover:shadow-lift">
                <Poster title={e.title} hue={e.posterHue} size="sm" className="h-28 w-20 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{CATEGORY_LABEL[e.category]} · {e.organizerName}</div>
                  <div className="mt-0.5 font-bold text-ink">{e.title}</div>
                  <div className="text-sm text-slate-600">{e.showCount} show{e.showCount === 1 ? '' : 's'}{e.nextShowAt && ` · next ${formatDateTime(e.nextShowAt)}`}</div>
                  <div className="mt-3 text-xs tabular-nums text-slate-600">{e.sold} of {e.capacity} seats sold</div>
                  <ProgressBar className="mt-1" value={e.sold / Math.max(1, e.capacity)} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
