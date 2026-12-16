/**
 * My tickets
 * Every ticket held by the signed-in fan, grouped by show. Open one to show the live QR.
 */
import type { TicketView } from '@fairseat/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, EmptyState, formatDateTime, Loading, PageHeader, Poster } from '@fairseat/ui';
import { RequireAuth } from '../../components/RequireAuth';
import { api } from '../../lib/api';

export const STATUS_BADGE: Record<TicketView['status'], { label: string; tone: 'success' | 'warning' | 'neutral' | 'danger' | 'info' }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  LISTED: { label: 'On waiting list for resale', tone: 'warning' },
  USED: { label: 'Used', tone: 'neutral' },
  TRANSFERRED: { label: 'Transferred', tone: 'neutral' },
  RESOLD: { label: 'Resold', tone: 'neutral' },
  REVOKED: { label: 'Revoked', tone: 'danger' },
};

export function MyTicketsPage() {
  return (
    <RequireAuth>
      <MyTickets />
    </RequireAuth>
  );
}

function MyTickets() {
  const [params] = useSearchParams();
  const { data, isLoading } = useQuery({ queryKey: ['tickets'], queryFn: () => api.get<TicketView[]>('/tickets') });

  const groups = new Map<string, TicketView[]>();
  for (const t of data ?? []) groups.set(t.showId, [...(groups.get(t.showId) ?? []), t]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader title="My tickets" subtitle="Your tickets live on this device. Open one at the gate to show its live QR." />
      {params.get('booked') && (
        <Alert tone="success" className="mb-6" title="You’re booked! 🎉">Your tickets are below, each in the attendee’s name. Open a ticket to bind it to this phone and see the live entry code.</Alert>
      )}
      {isLoading ? (
        <Loading />
      ) : !data?.length ? (
        <EmptyState icon="🎟" title="No tickets yet" action={<Link to="/events"><Button>Find something to see</Button></Link>}>
          Book a movie or an event and your tickets will appear here.
        </EmptyState>
      ) : (
        <div className="space-y-5">
          {[...groups.values()].map((tickets) => {
            const t0 = tickets[0]!;
            return (
              <Card key={t0.showId} className="overflow-hidden">
                <div className="flex gap-4 border-b border-slate-100 p-4">
                  <Poster title={t0.eventTitle} hue={t0.posterHue} src={t0.posterUrl} size="sm" className="h-24 w-16 shrink-0" />
                  <div>
                    <div className="text-lg font-bold">{t0.eventTitle}</div>
                    <div className="text-sm text-slate-600">{formatDateTime(t0.startsAt)}</div>
                    <div className="text-sm text-slate-500">{t0.venueName}</div>
                  </div>
                </div>
                <ul className="divide-y divide-slate-100">
                  {tickets.map((t) => (
                    <li key={t.id}>
                      <Link to={`/tickets/${t.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50">
                        <div className="flex size-11 items-center justify-center rounded-lg bg-brand-50 text-sm font-bold text-brand-800">{t.seatLabel}</div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">{t.holderName}</div>
                          <div className="text-xs text-slate-500">{t.tierName}</div>
                        </div>
                        <Badge tone={STATUS_BADGE[t.status].tone}>{STATUS_BADGE[t.status].label}</Badge>
                        <span className="text-slate-400">›</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
