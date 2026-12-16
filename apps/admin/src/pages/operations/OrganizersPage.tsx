/**
 * Organizers
 * Every organizer on the platform: team, events, shows and tickets sold.
 */
import { useQuery } from '@tanstack/react-query';
import { Card, formatDateTime, Loading, PageHeader, Table, Td } from '@fairseat/ui';
import { api } from '../../lib/api';

interface Org { id: string; name: string; gstin: string | null; createdAt: string; events: number; shows: number; ticketsSold: number; members: Array<{ name: string | null; role: string }> }

export function OrganizersPage() {
  const { data, isLoading } = useQuery({ queryKey: ['orgs'], queryFn: () => api.get<Org[]>('/admin/organizers') });
  if (isLoading || !data) return <Loading />;
  return (
    <>
      <PageHeader title="Organizers" subtitle="Self-serve organizers and cinema partners selling on FairSeat." />
      <Card>
        <Table head={['Organizer', 'GSTIN', 'Team', 'Events', 'Shows', 'Tickets sold', 'Joined']}>
          {data.map((o) => (
            <tr key={o.id}>
              <Td className="font-semibold">{o.name}</Td>
              <Td className="font-mono text-xs">{o.gstin ?? '—'}</Td>
              <Td className="text-slate-600">{o.members.map((m) => `${m.name ?? '—'} (${m.role.toLowerCase()})`).join(', ')}</Td>
              <Td className="tabular-nums">{o.events}</Td>
              <Td className="tabular-nums">{o.shows}</Td>
              <Td className="tabular-nums">{o.ticketsSold}</Td>
              <Td className="whitespace-nowrap">{formatDateTime(o.createdAt)}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
