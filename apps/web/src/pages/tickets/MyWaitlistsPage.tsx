/**
 * My waiting lists
 * Shows the fan is waiting on. When a ticket is returned, the first fan gets a 10-minute offer
 * to buy it at face value.
 */
import type { BookingView, WaitlistView } from '@fairseat/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Badge, Button, Card, EmptyState, errorMessage, Field, formatDateTime, formatDuration, formatInr, Input, Loading, PageHeader, useAuth, useSecondsUntil } from '@fairseat/ui';
import { PayModal, type PayResult } from '../../components/PayModal';
import { RequireAuth } from '../../components/RequireAuth';
import { api } from '../../lib/api';

export function MyWaitlistsPage() {
  return (
    <RequireAuth>
      <Waitlists />
    </RequireAuth>
  );
}

function Waitlists() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['waitlist'], queryFn: () => api.get<WaitlistView[]>('/waitlist'), refetchInterval: 5000 });
  const leave = useMutation({ mutationFn: (id: string) => api.del(`/waitlist/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['waitlist'] }) });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="My waiting lists" subtitle="When a fan returns a ticket, the longest-waiting fan gets it at face value. No bidding, no markups." />
      {isLoading ? (
        <Loading />
      ) : !data?.length ? (
        <EmptyState icon="⏳" title="You’re not on any waiting list" action={<Link to="/events"><Button>Browse events</Button></Link>}>
          On an event page, tap “Waiting list” next to a tier to join.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {data.map((w) =>
            w.offer ? (
              <OfferCard key={w.id} w={w} />
            ) : (
              <Card key={w.id} className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <Link to={`/events/${w.eventSlug}`} className="font-bold hover:text-brand-700">{w.eventTitle}</Link>
                  <div className="text-sm text-slate-600">{formatDateTime(w.startsAt)} · {w.tierName} · face value {formatInr(w.facePaise)}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-slate-500">Your position</div>
                  <div className="text-2xl font-bold tabular-nums text-brand-800">#{w.position}</div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => leave.mutate(w.id)} loading={leave.isPending && leave.variables === w.id}>Leave</Button>
              </Card>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function OfferCard({ w }: { w: WaitlistView }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const left = useSecondsUntil(w.offer!.expiresAt);
  const [name, setName] = useState(user?.name ?? '');
  const [idem] = useState(() => crypto.randomUUID());
  const [payOpen, setPayOpen] = useState(false);
  const accept = useMutation({
    mutationFn: () => api.post<BookingView>(`/resale/${w.offer!.listingId}/accept`, { idempotencyKey: idem, attendeeName: name.trim() }),
    onSuccess: () => setPayOpen(true),
  });
  const onResult = (r: PayResult) => {
    if (r.result === 'CONFIRMED') navigate(`/tickets?booked=${r.bookingId}`);
    else setPayOpen(false);
  };

  return (
    <Card className="overflow-hidden ring-2 ring-accent-400">
      <div className="flex items-center justify-between bg-accent-50 px-5 py-3">
        <Badge tone="warning">A ticket is yours to buy</Badge>
        <span className="text-sm font-semibold tabular-nums text-accent-600">Offer ends in {formatDuration(left)}</span>
      </div>
      <div className="space-y-4 p-5">
        <div>
          <div className="text-lg font-bold">{w.eventTitle}</div>
          <div className="text-sm text-slate-600">{formatDateTime(w.startsAt)} · Seat <b>{w.offer!.seatLabel}</b> · {w.tierName}</div>
        </div>
        <Field label="Name on the ticket" htmlFor={`n-${w.id}`}><Input id={`n-${w.id}`} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {accept.error && <Alert tone="danger">{errorMessage(accept.error)}</Alert>}
        <Button block size="lg" variant="accent" disabled={left === 0 || name.trim().length < 2} loading={accept.isPending} onClick={() => (accept.data ? setPayOpen(true) : accept.mutate())}>
          Buy at face value · {formatInr(w.facePaise)}
        </Button>
        <p className="text-xs text-slate-500">You pay exactly what the original fan paid. The ticket is re-issued in your name and the previous holder’s copy stops working.</p>
      </div>
      {accept.data?.payment && <PayModal open={payOpen} intent={accept.data.payment} onClose={() => setPayOpen(false)} onResult={onResult} />}
    </Card>
  );
}
