import { Link, Outlet } from 'react-router-dom';
import { Alert, Badge, Button, Loading, LoginCard, Logo, useAuth, useOnline } from '@fairseat/ui';

/** Mobile-first frame for door staff, with sign-in and an online/offline indicator. */
export function GateShell() {
  const { user, ready, signOut } = useAuth();
  const online = useOnline();
  if (!ready) return <Loading />;
  if (!user)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-900 px-4">
        <Logo product="Gate" light />
        <LoginCard title="Door staff sign-in" subtitle="Use the number your organizer registered." demoHint={<>Demo door staff: <b>9000000001</b>. OTP shown on screen.</>} />
      </div>
    );
  if (!user.organizers.length)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-900 px-4">
        <Alert tone="warning" title="Not a door team member" className="max-w-sm">Ask the organizer to add your number to their team.</Alert>
        <Button variant="secondary" onClick={() => void signOut()}>Use another number</Button>
      </div>
    );
  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <Link to="/"><Logo product="Gate" light /></Link>
        <div className="flex items-center gap-3">
          <Badge tone={online ? 'success' : 'warning'}>{online ? 'Online' : 'Offline — still scanning'}</Badge>
          <button className="text-xs text-slate-400 hover:text-white" onClick={() => void signOut()}>Sign out</button>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
