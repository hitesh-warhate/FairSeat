/**
 * Fake sites & sellers
 * Reports from fans and the brand monitor; track each through to takedown.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Card, formatDateTime, Loading, PageHeader, Select, Table, Td } from '@fairseat/ui';
import { api } from '../../lib/api';

interface Report { id: string; url: string; note: string | null; source: string; status: string; createdAt: string }
const TONE: Record<string, 'danger' | 'warning' | 'success' | 'neutral'> = { OPEN: 'danger', TAKEDOWN_REQUESTED: 'warning', TAKEN_DOWN: 'success', DISMISSED: 'neutral' };

export function BrandAbusePage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['brand'], queryFn: () => api.get<Report[]>('/admin/brand-abuse') });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/admin/brand-abuse/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brand'] }),
  });
  if (isLoading || !data) return <Loading />;
  return (
    <>
      <PageHeader title="Fake sites & sellers" subtitle="Cloned checkout pages and screenshot sellers hurt fans. Every report is tracked to takedown." />
      <Card>
        <Table head={['Reported', 'Link', 'Details', 'Source', 'Status']}>
          {data.map((r) => (
            <tr key={r.id}>
              <Td className="whitespace-nowrap">{formatDateTime(r.createdAt)}</Td>
              <Td className="max-w-64 truncate font-mono text-xs">{r.url}</Td>
              <Td className="max-w-72 text-slate-600">{r.note ?? '—'}</Td>
              <Td><Badge tone={r.source === 'MONITOR' ? 'info' : 'neutral'}>{r.source === 'MONITOR' ? 'Monitor' : 'Fan report'}</Badge></Td>
              <Td>
                <div className="flex items-center gap-2">
                  <Badge tone={TONE[r.status] ?? 'neutral'}>{r.status.replace('_', ' ').toLowerCase()}</Badge>
                  <Select aria-label="Change status" className="w-44 py-1.5 text-xs" value={r.status} onChange={(e) => update.mutate({ id: r.id, status: e.target.value })}>
                    <option value="OPEN">Open</option>
                    <option value="TAKEDOWN_REQUESTED">Takedown requested</option>
                    <option value="TAKEN_DOWN">Taken down</option>
                    <option value="DISMISSED">Dismissed</option>
                  </Select>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
