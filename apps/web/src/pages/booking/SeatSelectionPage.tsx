/**
 * Pick seats
 * Seat map with all-in prices and accessible seats; creates an 8-minute seat hold.
 */
import type { HoldView, SeatMapView, SeatView } from '@fairseat/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AllInNote, Alert, Button, Card, errorMessage, formatDateTime, formatInr, Loading, useAuth } from '@fairseat/ui';
import { HoldTimer } from '../../components/HoldTimer';
import { SeatLegend, SeatMap } from '../../components/SeatMap';
import { admission, api } from '../../lib/api';

export function SeatSelectionPage() {
  const { showId = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['seatmap', showId, !!user],
    queryFn: () => api.get<SeatMapView>(`/shows/${showId}/seats`),
    refetchInterval: 5000,
  });

  const hold = useMutation({
    mutationFn: () => {
      const token = admission.get(showId);
      return api.post<HoldView>('/holds', { showId, seatIds: [...selected] }, token ? { 'X-Admission-Token': token } : {});
    },
    onSuccess: (h) => navigate(`/checkout/${h.holdId}`),
    onError: (e: Error & { code?: string }) => {
      if (e.code === 'NEEDS_ADMISSION') navigate(`/queue/${showId}`);
      void qc.invalidateQueries({ queryKey: ['seatmap', showId] });
      setSelected(new Set());
    },
  });

  const seatsById = useMemo(() => new Map(data?.seats.map((s) => [s.id, s]) ?? []), [data]);
  const remaining = data ? data.show.maxPerUser - data.ticketsYouOwn : 0;

  if (isLoading || !data) return <Loading />;
  const { show } = data;
  const isMovie = show.layoutName.toLowerCase().includes('audi');
  const tierById = new Map(show.tiers.map((t) => [t.id, t]));
  const picked = [...selected].map((id) => seatsById.get(id)).filter((s): s is SeatView => !!s);
  const total = picked.reduce((t, s) => t + (tierById.get(s.tierId ?? '')?.allInPaise ?? 0), 0);

  const toggle = (s: SeatView) => {
    setNotice(null);
    const next = new Set(selected);
    if (next.has(s.id)) next.delete(s.id);
    else if (next.size >= remaining) return setNotice(`This show allows ${show.maxPerUser} tickets per person${data.ticketsYouOwn ? ` — you already have ${data.ticketsYouOwn}` : ''}.`);
    else next.add(s.id);
    setSelected(next);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to={`/events/${show.eventSlug}`} className="text-sm font-semibold text-brand-700 hover:underline">← {show.eventTitle}</Link>
          <h1 className="mt-1 text-2xl font-bold">Choose your seats</h1>
          <p className="text-slate-600">{show.venue.name} · {show.layoutName} · {formatDateTime(show.startsAt)}</p>
        </div>
        <AllInNote />
      </div>

      {data.yourHold && (
        <Alert tone="info" className="mb-4" title="You already have seats on hold">
          <div className="mt-1 flex flex-wrap items-center gap-3">
            {data.yourHold.seats.map((s) => s.label).join(', ')} · {formatInr(data.yourHold.totalAllInPaise)}
            <HoldTimer expiresAt={data.yourHold.expiresAt} className="py-1" />
            <Button size="sm" onClick={() => navigate(`/checkout/${data.yourHold!.holdId}`)}>Continue to checkout</Button>
          </div>
        </Alert>
      )}
      {show.saleState === 'UPCOMING' && <Alert tone="warning" className="mb-4" title="Sale not open yet">Tickets go on sale {formatDateTime(show.onSaleAt)}.</Alert>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="min-w-0 p-5">
          <SeatMap seats={data.seats} tiers={show.tiers} selected={selected} onToggle={toggle} screenLabel={isMovie ? 'SCREEN THIS WAY' : 'STAGE'} disabled={show.saleState !== 'ON_SALE'} />
          <div className="mt-4 border-t border-slate-100 pt-4">
            <SeatLegend tiers={show.tiers} />
          </div>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <h2 className="font-bold">Your selection</h2>
            {picked.length ? (
              <ul className="mt-3 space-y-2 text-sm">
                {picked.map((s) => (
                  <li key={s.id} className="flex justify-between">
                    <span>Seat <b>{s.label}</b> · {tierById.get(s.tierId ?? '')?.name}</span>
                    <span className="tabular-nums">{formatInr(tierById.get(s.tierId ?? '')?.allInPaise ?? 0)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Tap seats on the map. Up to {Math.max(0, remaining)} more for this show.</p>
            )}
            <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-4">
              <span className="text-sm text-slate-600">Total you pay</span>
              <span className="text-2xl font-bold tabular-nums">{formatInr(total)}</span>
            </div>
            {notice && <Alert tone="warning" className="mt-3">{notice}</Alert>}
            {hold.error && <Alert tone="danger" className="mt-3">{errorMessage(hold.error)}</Alert>}
            {user ? (
              <Button block size="lg" className="mt-4" disabled={!picked.length || show.saleState !== 'ON_SALE'} loading={hold.isPending} onClick={() => hold.mutate()}>
                Hold seats &amp; continue
              </Button>
            ) : (
              <Link to={`/login?next=/shows/${showId}/seats`} className="mt-4 block rounded-lg bg-brand-700 px-4 py-3 text-center font-semibold text-white">Sign in to book</Link>
            )}
            <p className="mt-3 text-xs text-slate-500">Seats are held for you for 8 minutes while you check out. No one else can take them during that time.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
