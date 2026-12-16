/**
 * Select show
 * Pick the show this gate is checking. Sync happens on the next screen.
 */
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { formatDateTime, Loading } from '@fairseat/ui';
import { api } from '../lib/api';

interface GateShow { id: string; eventTitle: string; startsAt: string; venueName: string; ticketCount: number }

export function SelectShowPage() {
  const { data, isLoading } = useQuery({ queryKey: ['gate-shows'], queryFn: () => api.get<GateShow[]>('/scanner/shows') });
  if (isLoading) return <Loading />;
  return (
    <>
      <h1 className="text-xl font-bold">Which show are you checking?</h1>
      <p className="mt-1 text-sm text-slate-400">Sync the show before doors open — after that, scanning works with no signal.</p>
      <ul className="mt-5 space-y-3">
        {data?.map((s) => (
          <li key={s.id}>
            <Link to={`/shows/${s.id}`} className="block rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 hover:bg-white/10">
              <div className="font-semibold">{s.eventTitle}</div>
              <div className="text-sm text-slate-400">{formatDateTime(s.startsAt)} · {s.venueName}</div>
              <div className="mt-1 text-xs text-brand-300">{s.ticketCount} ticket{s.ticketCount === 1 ? '' : 's'} issued</div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
