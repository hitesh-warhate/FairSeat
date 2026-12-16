/**
 * Our fees
 * Published fee rate and a worked example. The price you see is the price you pay.
 */
import type { FeesView } from '@fairseat/contracts';
import { useQuery } from '@tanstack/react-query';
import { Card, formatInr, Loading, PageHeader, Promise as PromiseItem } from '@fairseat/ui';
import { api } from '../../lib/api';

export function FeesPage() {
  const { data: f, isLoading } = useQuery({ queryKey: ['fees'], queryFn: () => api.get<FeesView>('/fees') });
  if (isLoading || !f) return <Loading />;
  const e = f.example;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader title="Our fees, in public" subtitle="Most ticketing sites don’t publish their fee rates. We do — and every price you see on FairSeat already includes them." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><div className="text-xs font-semibold uppercase tracking-wider text-slate-500">FairSeat fee</div><div className="mt-1 text-3xl font-bold">{f.feeRatePercent}%</div><div className="text-sm text-slate-600">of the ticket price{f.feeFixedPaise ? ` + ${formatInr(f.feeFixedPaise)}` : ''}</div></Card>
        <Card className="p-5"><div className="text-xs font-semibold uppercase tracking-wider text-slate-500">GST</div><div className="mt-1 text-3xl font-bold">{f.ticketTaxPercent}%</div><div className="text-sm text-slate-600">on tickets and on our fee, as required by law</div></Card>
        <Card className="p-5"><div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Resale fee</div><div className="mt-1 text-3xl font-bold">{f.resaleFeePercent}%</div><div className="text-sm text-slate-600">capped at {formatInr(f.resaleFeeCapPaise)}, paid by the seller only</div></Card>
      </div>

      <Card className="mt-6 p-6">
        <h2 className="text-lg font-bold">Worked example: a {formatInr(e.basePaise)} ticket</h2>
        <dl className="mt-4 max-w-md space-y-2 text-sm">
          <Row k="Ticket price set by the organizer" v={e.basePaise} />
          <Row k={`GST on ticket (${f.ticketTaxPercent}%)`} v={e.ticketTaxPaise} />
          <Row k={`FairSeat fee (${f.feeRatePercent}%, rounded down in your favour)`} v={e.feePaise} />
          <Row k={`GST on fee (${f.feeTaxPercent}%)`} v={e.feeTaxPaise} />
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold"><dt>Price you see and pay</dt><dd className="tabular-nums">{formatInr(e.allInPaise)}</dd></div>
        </dl>
      </Card>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <PromiseItem icon="1" title="One price, everywhere">Listing, seat map, checkout and receipt use the same pricing function. Nothing is added later.</PromiseItem>
        <PromiseItem icon="2" title="No pre-ticked extras">No donations, insurance or add-ons are ever pre-selected. We don’t sell them.</PromiseItem>
        <PromiseItem icon="3" title="No surge pricing">Prices come from fixed tiers published with seat counts 24 hours before a sale.</PromiseItem>
        <PromiseItem icon="4" title="Changes announced">Any change to this page will be announced in advance, never applied silently.</PromiseItem>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: number }) {
  return <div className="flex justify-between text-slate-700"><dt>{k}</dt><dd className="tabular-nums">{formatInr(v)}</dd></div>;
}
