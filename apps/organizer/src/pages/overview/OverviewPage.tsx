/**
 * Overview
 * Today's sales, upcoming on-sales, waiting-list sizes across shows.
 */
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Badge, Card, EmptyState, formatDateTime, formatInr, Loading, PageHeader, ProgressBar, Stat, Table, Td, useAuth } from '@fairseat/ui';
import { api } from '../../lib/api';
import type { Overview } from '../../lib/types';

export function OverviewPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['overview'], queryFn: () => api.get<Overview>('/organizer/overview'), refetchInterval: 10_000 });
  if (isLoading || !data) return <Loading />;

  return (
    <>
      <PageHeader eyebrow={user?.organizers.map((o) => o.name).join(' · ')} title={`Hello, ${user?.name?.split(' ')[0] ?? 'there'}`} subtitle="Live numbers across all your upcoming shows." actions={<Link to="/events/new" className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">＋ Create event</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Tickets sold" value={data.totals.sold.toLocaleString('en-IN')} hint="Upcoming shows" />
        <Stat label="Gross sales" value={formatInr(data.totals.grossPaise)} hint="All-in, incl. GST & fees" />
        <Stat label="Fans on waiting lists" value={data.totals.waitlist.toLocaleString('en-IN')} hint="Demand signal — consider adding shows" tone={data.totals.waitlist ? 'warning' : undefined} />
        <Stat label="In waiting rooms now" value={data.totals.queue.toLocaleString('en-IN')} />
      </div>

      {data.onSaleSoon.length > 0 && (
        <Card className="mt-8 border-l-4 border-l-accent-500 p-5">
          <div className="font-bold">On sale soon</div>
          <ul className="mt-2 space-y-2 text-sm">
            {data.onSaleSoon.map((r) => (
              <li key={r.show.id} className="flex flex-wrap items-center justify-between gap-2">
                <span><b>{r.eventTitle}</b> · {formatDateTime(r.show.startsAt)} · sale opens {formatDateTime(r.show.onSaleAt)}</span>
                <Link to={`/shows/${r.show.id}/live`} className="font-semibold text-brand-700 hover:underline">Open control room →</Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <h2 className="mb-3 mt-8 text-lg font-bold">Upcoming shows</h2>
      {data.upcoming.length ? (
        <Card>
          <Table head={['Show', 'When', 'Status', 'Sold', 'Gross', 'Waiting list', '']}>
            {data.upcoming.map(({ show, eventTitle, stats }) => {
              const cap = show.tiers.reduce((t, x) => t + x.seatCount, 0);
              return (
                <tr key={show.id} className="hover:bg-slate-50">
                  <Td><div className="font-semibold">{eventTitle}</div><div className="text-xs text-slate-500">{show.venue.name}</div></Td>
                  <Td className="whitespace-nowrap">{formatDateTime(show.startsAt)}</Td>
                  <Td><Badge tone={show.saleState === 'ON_SALE' ? 'success' : show.saleState === 'UPCOMING' ? 'warning' : 'neutral'}>{show.saleState.replace('_', ' ').toLowerCase()}</Badge></Td>
                  <Td className="min-w-36"><div className="mb-1 text-xs tabular-nums">{stats.sold} / {cap}</div><ProgressBar value={stats.sold / Math.max(1, cap)} /></Td>
                  <Td className="tabular-nums">{formatInr(stats.grossPaise)}</Td>
                  <Td className="tabular-nums">{stats.waitlist}</Td>
                  <Td><Link to={`/shows/${show.id}/live`} className="font-semibold text-brand-700 hover:underline">Live →</Link></Td>
                </tr>
              );
            })}
          </Table>
        </Card>
      ) : (
        <EmptyState title="No upcoming shows" action={<Link to="/events/new" className="font-semibold text-brand-700">Create your first event</Link>} />
      )}
    </>
  );
}
