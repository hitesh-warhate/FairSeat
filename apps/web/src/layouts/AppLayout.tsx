import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom';
import { cn, Logo, useAuth } from '@fairseat/ui';
import { CityPicker } from '../components/CityPicker';

const nav = [
  { to: '/movies', label: 'Movies' },
  { to: '/events', label: 'Events' },
  { to: '/verify', label: 'Verify a ticket' },
  { to: '/fees', label: 'Our fees' },
];

/** Shared header, navigation and footer around every fan page. */
export function AppLayout() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link to="/" aria-label="FairSeat home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('rounded-lg px-3 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:text-ink')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <CityPicker />
            {user ? (
              <>
                <NavLink to="/waitlist" className={({ isActive }) => cn('hidden rounded-lg px-3 py-2 text-sm font-medium sm:block', isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:text-ink')}>Waiting lists</NavLink>
                <NavLink to="/tickets" className={({ isActive }) => cn('rounded-lg px-3 py-2 text-sm font-semibold', isActive ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-800 hover:bg-brand-100')}>My tickets</NavLink>
                <Link to="/account" className="flex size-9 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-white" title="Account">
                  {(user.name ?? 'F').slice(0, 1).toUpperCase()}
                </Link>
              </>
            ) : (
              <Link to="/login" className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Sign in</Link>
            )}
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-1.5 md:hidden">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('whitespace-nowrap rounded-md px-2.5 py-1 text-sm', isActive ? 'bg-brand-50 font-semibold text-brand-800' : 'text-slate-600')}>{n.label}</NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 bg-brand-950 text-brand-100">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-3 text-sm text-brand-200">Fair tickets for India. Movies, concerts, sports, comedy and theatre.</p>
          </div>
          <FooterList title="Our promise" items={['The price you see is the price you pay', 'Real fans get in before bots', 'Every ticket is verifiable', 'Can’t go? Another fan buys it at face value']} />
          <FooterList title="Help" links={[['/verify', 'Verify a ticket'], ['/verify#report', 'Report a fake site'], ['/fees', 'Our fees']]} />
          <div className="text-sm text-brand-200">
            <div className="mb-2 font-semibold text-white">Only buy on FairSeat</div>
            Tickets change hands only through FairSeat transfer or the face-value waiting list. Anyone selling screenshots, PDFs or “confirmed passes” elsewhere is not genuine.
          </div>
        </div>
        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-brand-300">
          © {new Date().getFullYear()} FairSeat · Demo build · Live events and venues shown are fictional.
          <br />Movie titles, posters and ratings come from <a className="underline hover:text-white" href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB.
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}

function FooterList({ title, items, links }: { title: string; items?: string[]; links?: Array<[string, string]> }) {
  return (
    <div>
      <div className="mb-2 text-sm font-semibold text-white">{title}</div>
      <ul className="space-y-1.5 text-sm text-brand-200">
        {items?.map((i) => <li key={i}>✓ {i}</li>)}
        {links?.map(([to, label]) => (
          <li key={to}><Link className="hover:text-white" to={to}>{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
