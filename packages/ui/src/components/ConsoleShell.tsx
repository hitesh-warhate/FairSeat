import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { LoginCard } from '../auth/LoginCard';
import { cn } from '../lib/cn';
import { Logo } from './brand';
import { Alert, Button, Loading } from './primitives';

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
  badge?: string;
}

/**
 * Sidebar layout for the organizer dashboard and admin console, with a sign-in gate.
 * `allow` decides whether the signed-in user may use this console.
 */
export function ConsoleShell({ product, nav, allow, deniedMessage, loginHint }: {
  product: string;
  nav: Array<{ section?: string; items: NavItem[] }>;
  allow: (user: NonNullable<ReturnType<typeof useAuth>['user']>) => boolean;
  deniedMessage: ReactNode;
  loginHint?: ReactNode;
}) {
  const { user, ready, signOut } = useAuth();
  if (!ready) return <Loading />;
  if (!user)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-100 px-4">
        <Logo product={product} />
        <LoginCard title={`Sign in to ${product}`} subtitle="Use your registered mobile number." demoHint={loginHint} />
      </div>
    );
  if (!allow(user))
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-100 px-4">
        <Logo product={product} />
        <Alert tone="warning" title="No access" className="max-w-md">{deniedMessage}</Alert>
        <Button variant="secondary" onClick={() => void signOut()}>Sign in with another number</Button>
      </div>
    );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="px-5 py-5">
          <Logo product={product} />
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {nav.map((g, i) => (
            <div key={i}>
              {g.section && <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{g.section}</div>}
              <div className="space-y-0.5">
                {g.items.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) => cn('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-50 hover:text-ink')}
                  >
                    <span className="w-5 text-center">{n.icon}</span>
                    <span className="flex-1">{n.label}</span>
                    {n.badge && <span className="rounded bg-slate-100 px-1.5 text-[10px] font-semibold text-slate-500">{n.badge}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-4">
          <div className="text-sm font-semibold text-ink">{user.name}</div>
          <div className="text-xs text-slate-500">******{user.phone.slice(-4)}</div>
          <button className="mt-2 text-xs font-semibold text-brand-700 hover:underline" onClick={() => void signOut()}>Sign out</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 md:hidden">
          {nav.flatMap((g) => g.items).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('whitespace-nowrap rounded-md px-2.5 py-1 text-sm', isActive ? 'bg-brand-50 font-semibold text-brand-800' : 'text-slate-600')}>{n.label}</NavLink>
          ))}
        </div>
        <main className="mx-auto max-w-6xl px-6 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
