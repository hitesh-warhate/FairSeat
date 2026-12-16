/**
 * Payouts (P1 preview)
 * Estimated settlement per show from live sales. Automated T+1 bank payouts arrive in P1.
 */
import { useQuery } from '@tanstack/react-query';
import { Alert, Card, formatDateTime, formatInr, Loading, PageHeader, Table, Td } from '@fairseat/ui';
import { api } from '../../lib/api';
import type { Overview } from '../../lib/types';

export function PayoutsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['overview'], queryFn: () => api.get<Overview>('/organizer/overview') });
  return (
    <>
      <PageHeader eyebrow="Preview · P1" title="Payouts" subtitle="What you’ll receive for each show: gross sales minus FairSeat fees and refunds." />
      <Alert tone="info" className="mb-6">Automated T+1 bank settlement is part of the next release. Figures below are live estimates.</Alert>
      {isLoading || !data ? (
        <Loading />
      ) : (
        <Card>
          <Table head={['Show', 'Gross (all-in)', 'FairSeat fees + GST', 'Refunds', 'Estimated payout']}>
            {data.upcoming.map(({ show, eventTitle, stats }) => (
              <tr key={show.id}>
                <Td><div className="font-semibold">{eventTitle}</div><div className="text-xs text-slate-500">{formatDateTime(show.startsAt)}</div></Td>
                <Td className="tabular-nums">{formatInr(stats.grossPaise)}</Td>
                <Td className="tabular-nums text-slate-600">− {formatInr(stats.feesPaise)}</Td>
                <Td className="tabular-nums text-slate-600">− {formatInr(stats.refundedPaise)}</Td>
                <Td className="font-bold tabular-nums">{formatInr(Math.max(0, stats.grossPaise - stats.feesPaise - stats.refundedPaise))}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  );
}
