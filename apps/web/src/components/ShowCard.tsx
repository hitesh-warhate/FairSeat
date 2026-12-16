import type { ShowView } from '@fairseat/contracts';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, cn, errorMessage, formatDate, formatDateTime, formatDuration, formatInr, formatTime, useAuth, useSecondsUntil } from '@fairseat/ui';
import { api } from '../lib/api';
import { TIER_COLORS } from './SeatMap';

const STATE: Record<ShowView['saleState'], { label: string; tone: 'success' | 'warning' | 'neutral' | 'danger' }> = {
  ON_SALE: { label: 'On sale', tone: 'success' },
  UPCOMING: { label: 'Sale not open yet', tone: 'warning' },
  SOLD_OUT: { label: 'Sold out', tone: 'danger' },
  ENDED: { label: 'Ended', tone: 'neutral' },
  NOT_PUBLISHED: { label: 'Prices not published', tone: 'neutral' },
};

/**
 * One show: date, venue, every price tier with its all-in price and seats left (published before
 * the sale), and the right call to action — seats, waiting room, or face-value waiting list.
 */
export function ShowCard({ show }: { show: ShowView }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const untilSale = useSecondsUntil(show.saleState === 'UPCOMING' ? show.onSaleAt : null);
  const state = untilSale === 0 && show.saleState === 'UPCOMING' ? 'ON_SALE' : show.saleState;
  const join = useMutation({
    mutationFn: (tierId: string) => api.post('/waitlist', { showId: show.id, tierId }),
    onSuccess: () => navigate('/waitlist'),
  });

  const go = () => navigate(show.usesWaitingRoom ? `/queue/${show.id}` : `/shows/${show.id}/seats`);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <div className="text-base font-bold text-ink">{formatDate(show.startsAt, { weekday: 'long' })} · {formatTime(show.startsAt)}</div>
          <div className="text-sm text-slate-600">{show.venue.name} · {show.layoutName}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={STATE[state].tone}>{STATE[state].label}</Badge>
          {show.usesWaitingRoom && <Badge tone="info">Fair waiting room</Badge>}
          <Badge>Max {show.maxPerUser} per person</Badge>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {show.tiers.map((t, i) => (
          <div key={t.id} className="flex items-center gap-4 px-5 py-3">
            <span className="size-3 shrink-0 rounded-full" style={{ background: TIER_COLORS[i % TIER_COLORS.length] }} />
            <div className="min-w-0 flex-1">
              <div className="font-medium text-ink">{t.name}</div>
              <div className="text-xs text-slate-500">{t.seatCount} seats in this tier · {t.available} left</div>
            </div>
            <div className="text-right">
              <div className="font-bold tabular-nums text-ink">{formatInr(t.allInPaise)}</div>
              <div className="text-[11px] text-emerald-700">all-in</div>
            </div>
            {user && (state === 'SOLD_OUT' || t.available === 0 || show.usesWaitingRoom) && (
              <Button size="sm" variant="ghost" onClick={() => join.mutate(t.id)} loading={join.isPending && join.variables === t.id} title="If a fan returns a ticket in this tier, you’ll be offered it at face value">
                Waiting list
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className={cn('flex flex-wrap items-center justify-between gap-3 px-5 py-4', state === 'UPCOMING' ? 'bg-amber-50' : 'bg-slate-50')}>
        <div className="text-xs text-slate-600">
          {show.tiersPublishedAt && <>Tiers & seat counts published {formatDateTime(show.tiersPublishedAt)} — they won’t change. </>}
          {state === 'UPCOMING' && <b className="text-amber-800">Sale opens {formatDateTime(show.onSaleAt)}</b>}
        </div>
        {state === 'UPCOMING' ? (
          show.usesWaitingRoom ? (
            <Button variant="accent" onClick={go}>Join the waiting room · opens in {formatDuration(untilSale)}</Button>
          ) : (
            <Button disabled>Opens in {formatDuration(untilSale)}</Button>
          )
        ) : state === 'ON_SALE' ? (
          <Button variant={show.usesWaitingRoom ? 'accent' : 'primary'} onClick={go}>
            {show.usesWaitingRoom ? 'Enter the waiting room' : 'Select seats'}
          </Button>
        ) : state === 'SOLD_OUT' ? (
          user ? <span className="text-sm text-slate-600">Join a tier’s waiting list above</span> : <Link to="/login" className="text-sm font-semibold text-brand-700">Sign in to join the waiting list</Link>
        ) : null}
      </div>
      {join.error && <div className="px-5 pb-3 text-sm text-red-700">{errorMessage(join.error)}</div>}
    </Card>
  );
}
