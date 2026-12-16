/**
 * Account
 * Profile, this device's ticket key, and sign out.
 */
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, PageHeader, useAuth } from '@fairseat/ui';
import { RequireAuth } from '../../components/RequireAuth';
import { fingerprint, getDeviceKey } from '../../features/security/device-key';

export function AccountPage() {
  return (
    <RequireAuth>
      <Account />
    </RequireAuth>
  );
}

function Account() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { data: key } = useQuery({ queryKey: ['device-key'], queryFn: getDeviceKey });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader title="Account" />
      <Card className="divide-y divide-slate-100">
        <Row k="Name" v={user?.name ?? '—'} />
        <Row k="Mobile" v={`+91 ******${user?.phone.slice(-4)}`} />
        <Row k="This device’s ticket key" v={<span className="font-mono">{key ? fingerprint(key.publicKeyB64) : '…'}</span>} extra={key && <Badge tone={key.kind === 'webcrypto' ? 'success' : 'warning'}>{key.kind === 'webcrypto' ? 'Hardware-backed, cannot be copied' : 'Software key'}</Badge>} />
      </Card>
      <p className="mt-3 text-sm text-slate-500">Tickets you open on this device are bound to this key. If you change phones, open the ticket on the new phone and choose “Move ticket to this device”.</p>
      <Button variant="danger" className="mt-6" onClick={async () => { await signOut(); navigate('/'); }}>Sign out</Button>
    </div>
  );
}

function Row({ k, v, extra }: { k: string; v: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
      <div className="text-sm text-slate-500">{k}</div>
      <div className="flex items-center gap-2 font-semibold">{v}{extra}</div>
    </div>
  );
}
