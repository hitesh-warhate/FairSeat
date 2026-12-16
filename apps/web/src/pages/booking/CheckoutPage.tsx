/**
 * Checkout
 * All-in total, named attendees, UPI payment. No pre-ticked add-ons; the hold timer is the real one.
 */
import type { BookingView, HoldView } from '@fairseat/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, errorMessage, Field, formatInr, Input, Loading, useAuth, useSecondsUntil } from '@fairseat/ui';
import { HoldTimer } from '../../components/HoldTimer';
import { PayModal, type PayResult } from '../../components/PayModal';
import { RequireAuth } from '../../components/RequireAuth';
import { api } from '../../lib/api';

export function CheckoutPage() {
  return (
    <RequireAuth>
      <Checkout />
    </RequireAuth>
  );
}

function Checkout() {
  const { holdId = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: hold, isLoading, error } = useQuery({ queryKey: ['hold', holdId], queryFn: () => api.get<HoldView>(`/holds/${holdId}`), retry: false });
  const [names, setNames] = useState<string[] | null>(null);
  const [idem] = useState(() => crypto.randomUUID());
  const [payOpen, setPayOpen] = useState(false);
  const [outcome, setOutcome] = useState<PayResult | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const left = useSecondsUntil(hold?.expiresAt);

  const attendeeNames = names ?? hold?.seats.map((_, i) => (i === 0 ? user?.name ?? '' : '')) ?? [];
  const booking = useMutation({
    mutationFn: () => api.post<BookingView>('/bookings', { holdId, idempotencyKey: idem, attendeeNames: attendeeNames.map((n) => n.trim()) }),
    onSuccess: () => setPayOpen(true),
  });

  const onResult = (r: PayResult) => {
    setOutcome(r);
    if (r.result === 'CONFIRMED' || r.result === 'ALREADY_PROCESSED') {
      setPayOpen(false);
      navigate(`/tickets?booked=${r.bookingId}`);
    } else if (r.result === 'REFUNDED') setPayOpen(false);
  };

  if (isLoading) return <Loading />;
  if (error || !hold)
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Alert tone="warning" title="This seat hold has ended">Holds last 8 minutes so seats go back to other fans. Please choose your seats again.</Alert>
        <Button className="mt-4" onClick={() => navigate(-1)}>Back to seats</Button>
      </div>
    );

  const valid = attendeeNames.every((n) => n.trim().length >= 2);
  const b = hold.breakdown;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Checkout</h1>
        <HoldTimer expiresAt={hold.expiresAt} />
      </div>

      {outcome?.result === 'REFUNDED' && (
        <Alert tone="warning" className="mb-4" title="Payment refunded automatically">
          {outcome.reason === 'HOLD_EXPIRED' ? 'Your payment arrived after the seat hold ended.' : 'One of these seats was sold before your payment completed.'} The full amount has been refunded to you. Please pick seats again.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="p-6">
          <h2 className="font-bold">Who’s going?</h2>
          <p className="mt-1 text-sm text-slate-600">Every ticket is issued in the attendee’s name, so it can’t be resold by touts. You can transfer a ticket to a friend for free later.</p>
          <div className="mt-5 space-y-4">
            {hold.seats.map((s, i) => (
              <Field key={s.id} label={`Seat ${s.label} · ${s.tierName}`} htmlFor={`n${i}`}>
                <Input id={`n${i}`} placeholder="Full name as on ID" value={attendeeNames[i] ?? ''} onChange={(e) => setNames(attendeeNames.map((n, j) => (j === i ? e.target.value : n)))} />
              </Field>
            ))}
          </div>
          <div className="mt-6 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
            <b>Nothing else is added.</b> No donations, insurance or add-ons are pre-selected — FairSeat doesn’t sell them at all.
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-bold">Order summary</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {hold.seats.map((s) => (
                <li key={s.id} className="flex justify-between"><span>{s.label} · {s.tierName}</span><span className="tabular-nums">{formatInr(s.allInPaise)}</span></li>
              ))}
            </ul>
            <button className="mt-3 text-xs font-semibold text-brand-700 hover:underline" onClick={() => setShowBreakdown((v) => !v)}>
              {showBreakdown ? 'Hide' : 'How is this price made?'}
            </button>
            {showBreakdown && (
              <dl className="mt-2 space-y-1 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                <Row k="Ticket price (organizer)" v={b.basePaise} />
                <Row k="GST on ticket" v={b.ticketTaxPaise} />
                <Row k="FairSeat fee" v={b.feePaise} />
                <Row k="GST on fee" v={b.feeTaxPaise} />
              </dl>
            )}
            <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-4">
              <span className="font-semibold">Total</span>
              <span className="text-2xl font-bold tabular-nums">{formatInr(hold.totalAllInPaise)}</span>
            </div>
            <p className="mt-1 text-right text-xs text-emerald-700">Same as the price you saw on the seat map</p>
            {booking.error && <Alert tone="danger" className="mt-3">{errorMessage(booking.error)}</Alert>}
            <Button block size="lg" className="mt-4" disabled={!valid || left === 0} loading={booking.isPending} onClick={() => (booking.data ? setPayOpen(true) : booking.mutate())}>
              Pay {formatInr(hold.totalAllInPaise)}
            </Button>
          </Card>
        </div>
      </div>

      {booking.data?.payment && <PayModal open={payOpen} intent={booking.data.payment} onClose={() => setPayOpen(false)} onResult={onResult} />}
    </div>
  );
}

function Row({ k, v }: { k: string; v: number }) {
  return (
    <div className="flex justify-between"><dt>{k}</dt><dd className="tabular-nums">{formatInr(v)}</dd></div>
  );
}
