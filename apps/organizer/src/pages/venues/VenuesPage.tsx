/**
 * Venues & seat maps
 * Venue layouts with their sections and capacity, including accessible seats.
 * (A drag-and-drop seat-map editor is planned for P1; layouts are onboarded by the FairSeat team today.)
 */
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Card, Loading, PageHeader } from '@fairseat/ui';
import { api } from '../../lib/api';
import type { Venue } from '../../lib/types';

export function VenuesPage() {
  const { data, isLoading } = useQuery({ queryKey: ['venues'], queryFn: () => api.get<Venue[]>('/organizer/venues') });
  return (
    <>
      <PageHeader title="Venues & seat maps" subtitle="Layouts you can sell. Each section becomes a price tier when you add a show." />
      <Alert tone="info" className="mb-6" title="Seat-map editor · P1">Self-serve drawing of sections, rows and accessible spaces is coming in the next release. New venues are onboarded by our team today.</Alert>
      {isLoading ? (
        <Loading />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data?.map((v) => (
            <Card key={v.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{v.name}</div>
                  <div className="text-sm text-slate-500">{v.city}</div>
                </div>
                <Badge>{v.kind.toLowerCase()}</Badge>
              </div>
              {v.layouts.map((l) => (
                <div key={l.id} className="mt-4 rounded-xl bg-slate-50 p-3">
                  <div className="flex justify-between text-sm"><b>{l.name}</b><span className="tabular-nums text-slate-600">{l.capacity} seats</span></div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {l.sections.map((s) => <span key={s.name} className="rounded-md bg-white px-2 py-1 text-xs ring-1 ring-slate-200">{s.name} · {s.seats}</span>)}
                  </div>
                </div>
              ))}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
