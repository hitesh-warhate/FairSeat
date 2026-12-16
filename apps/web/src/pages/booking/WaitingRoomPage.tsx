/**
 * Waiting room
 * Fair queue for high-demand on-sales. Join once; everyone who arrived before the sale gets a
 * random place. Shows the real position and wait time, then hands over a signed admission token.
 */
import type { QueueStatusView, SeatMapView } from '@fairseat/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Card, errorMessage, formatDateTime, formatDuration, Loading, ProgressBar, useSecondsUntil } from '@fairseat/ui';
import { RequireAuth } from '../../components/RequireAuth';
import { admission, api } from '../../lib/api';

export function WaitingRoomPage() {
  return (
    <RequireAuth>
      <WaitingRoom />
    </RequireAuth>
  );
}

function WaitingRoom() {
  const { showId = '' } = useParams();
  const navigate = useNavigate();
  const show = useQuery({ queryKey: ['seatmap-lite', showId], queryFn: () => api.get<SeatMapView>(`/shows/${showId}/seats`) });
  const join = useMutation({ mutationFn: () => api.post<QueueStatusView>(`/queue/${showId}/join`, {}) });
  const status = useQuery({
    queryKey: ['queue', showId],
    queryFn: () => api.get<QueueStatusView>(`/queue/${showId}/status`),
    enabled: join.isSuccess,
    refetchInterval: 2000,
  });

  useEffect(() => {
    join.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showId]);

  const s = status.data ?? join.data;
  useEffect(() => {
    if (s?.state === 'ADMITTED' && s.admissionToken) {
      admission.set(showId, s.admissionToken);
      const t = setTimeout(() => navigate(`/shows/${showId}/seats`, { replace: true }), 1500);
      return () => clearTimeout(t);
    }
    if (s?.state === 'NOT_REQUIRED') navigate(`/shows/${showId}/seats`, { replace: true });
  }, [s, showId, navigate]);

  const untilOpen = useSecondsUntil(s?.onSaleAt);
  const title = show.data?.show.eventTitle ?? 'Waiting room';

  return (
    <div className="min-h-[70vh] bg-gradient-to-b from-brand-950 to-brand-800 px-4 py-12 text-white">
      <div className="mx-auto max-w-xl">
        <div className="text-center">
          <div className="text-sm font-semibold uppercase tracking-widest text-brand-200">Fair waiting room</div>
          <h1 className="mt-2 text-3xl font-black">{title}</h1>
          {show.data && <p className="mt-1 text-brand-200">{show.data.show.venue.name} · {formatDateTime(show.data.show.startsAt)}</p>}
        </div>

        <Card className="mt-8 p-8 text-center text-ink">
          {join.error ? (
            <Alert tone="danger">{errorMessage(join.error)}</Alert>
          ) : !s ? (
            <Loading label="Joining the queue…" />
          ) : s.state === 'WAITING_FOR_START' ? (
            <>
              <Pulse />
              <div className="mt-4 text-sm font-semibold uppercase tracking-wider text-slate-500">You’re in the waiting room</div>
              <div className="mt-2 text-5xl font-black tabular-nums text-brand-800">{formatDuration(untilOpen)}</div>
              <div className="mt-1 text-sm text-slate-500">until the sale opens at {formatDateTime(s.onSaleAt)}</div>
              <div className="mt-6 rounded-xl bg-brand-50 p-4 text-left text-sm text-brand-900">
                <b>{s.totalInQueue.toLocaleString('en-IN')}</b> fans are waiting. When the sale opens, everyone here gets a <b>random</b> place in line — so there’s no need to refresh, and arriving earlier doesn’t change your chances. You can leave this tab open.
              </div>
            </>
          ) : s.state === 'IN_QUEUE' && s.position ? (
            <>
              <div className="text-sm font-semibold uppercase tracking-wider text-slate-500">Your place in line</div>
              <div className="mt-1 text-6xl font-black tabular-nums text-brand-800">{s.position.toLocaleString('en-IN')}</div>
              <div className="mt-1 text-sm text-slate-500">of {s.totalInQueue.toLocaleString('en-IN')} fans</div>
              <ProgressBar className="mt-6" value={1 - (s.aheadOfYou ?? 0) / Math.max(1, s.position)} />
              <div className="mt-4 grid grid-cols-2 gap-3 text-left">
                <Card className="p-3">
                  <div className="text-xs text-slate-500">Fans ahead of you</div>
                  <div className="text-xl font-bold tabular-nums">{(s.aheadOfYou ?? 0).toLocaleString('en-IN')}</div>
                </Card>
                <Card className="p-3">
                  <div className="text-xs text-slate-500">Estimated wait</div>
                  <div className="text-xl font-bold tabular-nums">{formatDuration(s.estimatedWaitSeconds ?? 0)}</div>
                </Card>
              </div>
              <p className="mt-4 text-xs text-slate-500">We let in {s.admitPerSecond} fans per second so the site never falls over. Keep this tab open — you’ll be taken to seat selection automatically.</p>
            </>
          ) : s.state === 'ADMITTED' ? (
            <>
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-3xl">✓</div>
              <div className="mt-4 text-2xl font-bold">It’s your turn!</div>
              <div className="mt-1 text-slate-600">Taking you to seat selection…</div>
            </>
          ) : (
            <Loading />
          )}
        </Card>
        <div className="mt-6 text-center text-sm text-brand-200">
          Only real, verified fans get a place. <Link to="/fees" className="underline">See our fees</Link> — the price you see is the price you pay.
        </div>
      </div>
    </div>
  );
}

function Pulse() {
  return (
    <div className="relative mx-auto size-14">
      <span className="absolute inset-0 rounded-full bg-brand-400" style={{ animation: 'fs-pulse-ring 1.6s ease-out infinite' }} />
      <span className="absolute inset-2 flex items-center justify-center rounded-full bg-brand-700 text-xl text-white">⏳</span>
    </div>
  );
}
