/**
 * Add show
 * Date, venue layout, on-sale time, waiting room, per-person limit and fixed price tiers.
 * Tiers are published the moment the show is created; the sale may open no sooner than 24 h later.
 */
import { allInPrice, DEFAULT_FEE_POLICY } from '@fairseat/pricing';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, errorMessage, Field, formatInr, Input, Loading, PageHeader, Select } from '@fairseat/ui';
import { api } from '../../lib/api';
import type { Venue } from '../../lib/types';

const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function CreateShowPage() {
  const { eventId = '' } = useParams();
  const navigate = useNavigate();
  const { data: venues, isLoading } = useQuery({ queryKey: ['venues'], queryFn: () => api.get<Venue[]>('/organizer/venues') });
  const layouts = useMemo(() => venues?.flatMap((v) => v.layouts.map((l) => ({ ...l, venue: v }))) ?? [], [venues]);
  const [layoutId, setLayoutId] = useState('');
  const layout = layouts.find((l) => l.id === layoutId) ?? layouts[0];
  const [startsAt, setStartsAt] = useState(local(new Date(Date.now() + 14 * 86400_000)));
  const [onSaleAt, setOnSaleAt] = useState(local(new Date(Date.now() + 2 * 86400_000)));
  const [usesWaitingRoom, setWR] = useState(false);
  const [maxPerUser, setMax] = useState(6);
  const [prices, setPrices] = useState<Record<string, number>>({});

  const tooSoon = new Date(onSaleAt).getTime() - Date.now() < 24 * 3600_000;
  const m = useMutation({
    mutationFn: () =>
      api.post('/organizer/events/' + eventId + '/shows', {
        layoutId: layout!.id,
        startsAt: new Date(startsAt).toISOString(),
        onSaleAt: new Date(onSaleAt).toISOString(),
        usesWaitingRoom,
        maxPerUser,
        admitPerSecond: 50,
        tiers: layout!.sections.map((s) => ({ name: s.name, basePaise: Math.round((prices[s.name] ?? 500) * 100), sections: [s.name] })),
      }),
    onSuccess: () => navigate(`/events/${eventId}`),
  });

  if (isLoading || !layout) return <Loading />;

  return (
    <>
      <PageHeader title="Add a show" subtitle="Step 2 of 2. Choose where and when, and set fixed price tiers." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="space-y-6 p-6">
          <Field label="Venue & seat map" htmlFor="layout">
            <Select id="layout" value={layout.id} onChange={(e) => setLayoutId(e.target.value)}>
              {layouts.map((l) => <option key={l.id} value={l.id}>{l.venue.name} — {l.name} ({l.capacity} seats)</option>)}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Show starts" htmlFor="start"><Input id="start" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></Field>
            <Field label="Sale opens" htmlFor="sale" error={tooSoon ? 'Must be at least 24 hours from now — fans see every tier before the sale.' : undefined}><Input id="sale" type="datetime-local" value={onSaleAt} onChange={(e) => setOnSaleAt(e.target.value)} /></Field>
          </div>

          <div>
            <div className="mb-2 text-sm font-medium">Price tiers <span className="font-normal text-slate-500">— one per section, fixed for the whole sale</span></div>
            <div className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
              {layout.sections.map((s) => {
                const rupees = prices[s.name] ?? 500;
                return (
                  <div key={s.name} className="flex flex-wrap items-center gap-4 px-4 py-3">
                    <div className="min-w-32 flex-1"><div className="font-semibold">{s.name}</div><div className="text-xs text-slate-500">{s.seats} seats</div></div>
                    <label className="flex items-center gap-2 text-sm">Ticket price ₹<Input type="number" min={0} className="w-28" value={rupees} onChange={(e) => setPrices({ ...prices, [s.name]: Number(e.target.value) })} /></label>
                    <div className="w-36 text-right text-sm">Fans pay <b className="tabular-nums">{formatInr(allInPrice(Math.round(rupees * 100), DEFAULT_FEE_POLICY).allInPaise)}</b></div>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">“Fans pay” is the all-in price shown everywhere — ticket + GST + FairSeat fee + GST on fee.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tickets per person" htmlFor="max" hint="Enforced at seat hold and again at payment."><Input id="max" type="number" min={1} max={10} value={maxPerUser} onChange={(e) => setMax(Number(e.target.value))} /></Field>
            <label className="flex items-start gap-3 rounded-xl p-3 ring-1 ring-slate-200">
              <input type="checkbox" className="mt-1 size-4 accent-brand-700" checked={usesWaitingRoom} onChange={(e) => setWR(e.target.checked)} />
              <span className="text-sm"><b>Use the fair waiting room</b><br /><span className="text-slate-500">For high-demand sales: random queue order, bot shield, steady admission.</span></span>
            </label>
          </div>
          {m.error && <Alert tone="danger">{errorMessage(m.error)}</Alert>}
          <div className="flex justify-end"><Button size="lg" disabled={tooSoon} loading={m.isPending} onClick={() => m.mutate()}>Publish show &amp; tiers</Button></div>
        </Card>
        <div className="space-y-4">
          <Alert tone="info" title="Why tiers are locked">Fans must see every tier and how many seats it holds before the sale starts. Prices can’t change during the sale, and there is no surge pricing.</Alert>
          <Alert tone="success" title="Resale is handled for you">If fans can’t go, they return tickets to a face-value waiting list. You can see its size to decide on extra shows.</Alert>
        </div>
      </div>
    </>
  );
}
