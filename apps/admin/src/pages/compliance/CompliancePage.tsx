/**
 * Dark-pattern audit
 * India CCPA dark-pattern guidelines (2023): live checks against the database plus manual reviews.
 */
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, Loading, PageHeader, Table, Td } from '@fairseat/ui';
import { api } from '../../lib/api';

interface Check { id: string; pattern: string; control: string; status: 'PASS' | 'FAIL' | 'MANUAL'; detail: string }
const TONE = { PASS: 'success', FAIL: 'danger', MANUAL: 'warning' } as const;

export function CompliancePage() {
  const { data, isLoading } = useQuery({ queryKey: ['compliance'], queryFn: () => api.get<Check[]>('/admin/compliance') });
  if (isLoading || !data) return <Loading />;
  return (
    <>
      <PageHeader title="Dark-pattern self-audit" subtitle="Run before launch and before every checkout change. Live checks query real data; manual items need a reviewer’s sign-off." />
      <Card>
        <Table head={['Pattern', 'FairSeat control', 'Result', 'Evidence']}>
          {data.map((c) => (
            <tr key={c.id}>
              <Td className="font-semibold">{c.pattern}</Td>
              <Td className="text-slate-600">{c.control}</Td>
              <Td><Badge tone={TONE[c.status]}>{c.status === 'MANUAL' ? 'Review' : c.status.toLowerCase()}</Badge></Td>
              <Td className="text-slate-600">{c.detail}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
