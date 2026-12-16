/**
 * Live control room
 * Real-time sales, queue length, admission rate, sales and waiting list by tier, recent bookings.
 * Demo controls (development only) restart the on-sale and add a simulated crowd to the queue.
 */
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, errorMessage, formatDateTime, formatDuration, formatInr, formatTime, Input, Loading, PageHeader, ProgressBar, Stat, Table, Td, useSecondsUntil } from '@fairseat/ui';
import { api } from '../../lib/api';
import type { LiveShow } from '../../lib/types';

const STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = { CONFIRMED: 'success', REFUNDED: 'danger', EXPIRED: 'neutral' };

export function LiveSalesPage() {
  const { showId = '' } = useParams();
  const { data, isLoading, refetch } = useQuery({ queryKey: ['live', showId], queryFn: () => api.get<LiveShow>(`/organizer/shows/${showId}/live`), refetchInterval: 3000 });
  const untilSale = useSecondsUntil(data?.show.saleState === 'UPCOMING' ? data.show.onSaleAt : null);
  const [minutes, setMinutes] = useState(2);
  const [crowd, setCrowd] = useState(500);
  const restart = useMutation({ mutationFn: () => api.post(`/organizer/shows/${showId}/demo/restart-onsale`, { minutes }), onSuccess: () => refetch() });
  const simulate = useMutation({ mutationFn: () => api.post<{ total: number }>(`/organizer/shows/${showId}/demo/simulate-crowd`, { count: crowd }), onSuccess: () => refetch() });

  if (isLoading || !data) return <Loading />;
  const { show, stats, tiers, recent } = data;
  const cap = tiers.reduce((t, x) => t + x.seatCount, 0);

  return (
    <>
      <Link to={`/events/${show.eventId}`} className="text-sm font-semibold text-brand-700 hover:underline">← {show.eventTitle}</Link>
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5"><span className="size-2 animate-pulse rounded-full bg-emerald-500" /> Live · updates every 3 s</span>}
        title={show.eventTitle}
        subtitle={`${formatDateTime(show.startsAt)} · ${show.venue.name}`}
        actions={<>{show.usesWaitingRoom && <Badge tone="info">Waiting room on</Badge>}<Badge tone={show.saleState === 'ON_SALE' ? 'success' : 'warning'}>{show.saleState === 'UPCOMING' ? `Opens in ${formatDuration(untilSale)}` : show.saleState.replace('_', ' ').toLowerCase()}</Badge></>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Sold" value={`${stats.sold} / ${cap}`} hint={<ProgressBar className="mt-2" value={stats.sold / Math.max(1, cap)} />} />
        <Stat label="Gross" value={formatInr(stats.grossPaise)} hint={`Platform fees ${formatInr(stats.feesPaise)}`} />
        <Stat label="In waiting room" value={stats.queueLength.toLocaleString('en-IN')} hint={show.usesWaitingRoom ? 'Admitted at a steady rate' : 'Not used for this show'} />
        <Stat label="Waiting list" value={stats.waitlist} hint={`${stats.resaleListings} returned ticket(s) in resale`} tone={stats.waitlist ? 'warning' : undefined} />
        <Stat label="Refunded" value={formatInr(stats.refundedPaise)} hint="Expired holds, resales" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <div className="border-b border-slate-100 px-4 py-3 font-bold">By tier</div>
            <Table head={['Tier', 'Fans pay', 'Sold', 'Waiting list']}>
              {tiers.map((t) => (
                <tr key={t.id}>
                  <Td className="font-semibold">{t.name}</Td>
                  <Td className="tabular-nums">{formatInr(t.allInPaise)}</Td>
                  <Td className="min-w-40"><div className="mb-1 text-xs tabular-nums">{t.sold} / {t.seatCount}</div><ProgressBar value={t.sold / Math.max(1, t.seatCount)} /></Td>
                  <Td className="tabular-nums">{t.waiting}</Td>
                </tr>
              ))}
            </Table>
          </Card>
          <Card>
            <div className="border-b border-slate-100 px-4 py-3 font-bold">Recent bookings</div>
            {recent.length ? (
              <Table head={['Time', 'Type', 'Seats', 'Amount', 'Status']}>
                {recent.map((b) => (
                  <tr key={b.id}>
                    <Td className="tabular-nums">{formatTime(b.createdAt)}</Td>
                    <Td>{b.kind === 'RESALE' ? <Badge tone="info">Face-value resale</Badge> : 'Primary'}</Td>
                    <Td>{b.seats.join(', ')}</Td>
                    <Td className="tabular-nums">{formatInr(b.allInPaise)}</Td>
                    <Td><Badge tone={STATUS_TONE[b.status] ?? 'neutral'}>{b.status.toLowerCase()}</Badge></Td>
                  </tr>
                ))}
              </Table>
            ) : (
              <div className="px-4 py-8 text-center text-sm text-slate-500">No bookings yet.</div>
            )}
          </Card>
        </div>

        {import.meta.env.DEV && (
          <Card className="space-y-4 self-start border-2 border-dashed border-amber-300 p-5">
            <div>
              <Badge tone="warning">Demo controls · development only</Badge>
              <p className="mt-2 text-xs text-slate-600">Rehearse an on-sale: reopen the sale shortly and fill the waiting room with simulated fans, then join from the fan site to see your random place.</p>
            </div>
            <div className="flex items-end gap-2">
              <label className="flex-1 text-xs font-medium">Sale opens in (min)<Input type="number" min={1} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
              <Button size="md" variant="secondary" loading={restart.isPending} onClick={() => restart.mutate()}>Restart on-sale</Button>
            </div>
            <div className="flex items-end gap-2">
              <label className="flex-1 text-xs font-medium">Simulated fans<Input type="number" min={1} value={crowd} onChange={(e) => setCrowd(Number(e.target.value))} /></label>
              <Button size="md" variant="secondary" loading={simulate.isPending} onClick={() => simulate.mutate()}>Add to queue</Button>
            </div>
            {(restart.error || simulate.error) && <Alert tone="danger">{errorMessage(restart.error ?? simulate.error)}</Alert>}
            {simulate.data && <Alert tone="success">Waiting room now holds {simulate.data.total.toLocaleString('en-IN')} fans.</Alert>}
          </Card>
        )}
      </div>
    </>
  );
}
