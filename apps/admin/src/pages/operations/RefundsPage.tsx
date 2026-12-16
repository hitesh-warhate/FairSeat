/**
 * Payments & refunds
 * Every payment order and every refund, with the reason. Zero lost payments is auditable here.
 */
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, formatDateTime, formatInr, Loading, PageHeader, Table, Td } from '@fairseat/ui';
import { api } from '../../lib/api';

interface Payment { id: string; orderId: string; provider: string; status: string; amountPaise: number; refundedPaise: number; refundReason: string | null; bookingStatus: string; bookingKind: string; eventTitle: string; createdAt: string }
const TONE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = { CAPTURED: 'success', CREATED: 'warning', REFUNDED: 'danger', FAILED: 'neutral' };
const REASON: Record<string, string> = {
  HOLD_EXPIRED: 'Paid after the seat hold ended',
  SEAT_ALREADY_SOLD: 'Seat sold before payment completed',
  RESOLD_AT_FACE_VALUE: 'Ticket resold to waiting list (seller payout)',
  TICKET_LIMIT: 'Over per-person ticket limit',
  OFFER_NO_LONGER_VALID: 'Resale offer had expired',
};

export function RefundsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['payments'], queryFn: () => api.get<Payment[]>('/admin/payments'), refetchInterval: 10_000 });
  if (isLoading || !data) return <Loading />;
  return (
    <>
      <PageHeader title="Payments & refunds" subtitle="Refunds are automatic when a payment can’t become a valid ticket. Each one is recorded with its reason." />
      <Card>
        <Table head={['When', 'Event', 'Type', 'Amount', 'Payment', 'Refunded', 'Reason']}>
          {data.map((p) => (
            <tr key={p.id}>
              <Td className="whitespace-nowrap">{formatDateTime(p.createdAt)}</Td>
              <Td><div className="font-medium">{p.eventTitle}</div><div className="font-mono text-[11px] text-slate-400">{p.orderId}</div></Td>
              <Td>{p.bookingKind === 'RESALE' ? <Badge tone="info">Resale</Badge> : 'Primary'}</Td>
              <Td className="tabular-nums">{formatInr(p.amountPaise)}</Td>
              <Td><Badge tone={TONE[p.status] ?? 'neutral'}>{p.status.toLowerCase()}</Badge></Td>
              <Td className="tabular-nums">{p.refundedPaise ? formatInr(p.refundedPaise) : '—'}</Td>
              <Td className="text-slate-600">{p.refundReason ? REASON[p.refundReason] ?? p.refundReason : '—'}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
