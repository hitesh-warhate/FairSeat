/**
 * Fraud review
 * Accounts with risk signals (rate-limit hits, limit-evasion attempts) and the platform audit trail.
 */
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, EmptyState, formatDateTime, Loading, PageHeader, Table, Td } from '@fairseat/ui';
import { api } from '../../lib/api';

interface Fraud {
  accounts: Array<{ id: string; name: string | null; phoneMasked: string; riskScore: number; tickets: number; devices: number; createdAt: string }>;
  activity: Array<{ id: string; action: string; entity: string; entityId: string; createdAt: string }>;
}

export function FraudReviewPage() {
  const { data, isLoading } = useQuery({ queryKey: ['fraud'], queryFn: () => api.get<Fraud>('/admin/fraud'), refetchInterval: 10_000 });
  if (isLoading || !data) return <Loading />;
  return (
    <>
      <PageHeader title="Fraud review" subtitle="Risk rises when an account hits rate limits or tries to exceed per-person ticket limits." />
      <Card className="mb-6">
        <div className="border-b border-slate-100 px-4 py-3 font-bold">Accounts with risk signals</div>
        {data.accounts.length ? (
          <Table head={['Account', 'Risk score', 'Tickets', 'Devices', 'Joined']}>
            {data.accounts.map((a) => (
              <tr key={a.id}>
                <Td><div className="font-semibold">{a.name ?? 'Unnamed'}</div><div className="text-xs text-slate-500">{a.phoneMasked}</div></Td>
                <Td><Badge tone={a.riskScore >= 10 ? 'danger' : 'warning'}>{a.riskScore}</Badge></Td>
                <Td className="tabular-nums">{a.tickets}</Td>
                <Td className="tabular-nums">{a.devices}</Td>
                <Td>{formatDateTime(a.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        ) : (
          <div className="p-4"><EmptyState icon="✓" title="No risky accounts right now" /></div>
        )}
      </Card>
      <Card>
        <div className="border-b border-slate-100 px-4 py-3 font-bold">Audit trail</div>
        <Table head={['When', 'Action', 'Entity']}>
          {data.activity.map((a) => (
            <tr key={a.id}>
              <Td className="whitespace-nowrap">{formatDateTime(a.createdAt)}</Td>
              <Td><Badge tone="info">{a.action.replaceAll('_', ' ').toLowerCase()}</Badge></Td>
              <Td className="font-mono text-xs">{a.entity} · {a.entityId.slice(-8)}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
