/**
 * Every page of the organizer dashboard and its URL — the single place to see the app's map.
 * Pages live in src/pages/<section>/.
 */
import type { RouteObject } from 'react-router-dom';
import { ConsoleShell } from '@fairseat/ui';
import { OverviewPage } from './pages/overview/OverviewPage';
import { EventsPage } from './pages/events/EventsPage';
import { CreateEventPage } from './pages/events/CreateEventPage';
import { EventDetailsPage } from './pages/events/EventDetailsPage';
import { CreateShowPage } from './pages/events/CreateShowPage';
import { LiveSalesPage } from './pages/events/LiveSalesPage';
import { VenuesPage } from './pages/venues/VenuesPage';
import { GateScannersPage } from './pages/operations/GateScannersPage';
import { PayoutsPage } from './pages/operations/PayoutsPage';
import { SettingsPage } from './pages/operations/SettingsPage';

const nav = [
  { items: [{ to: '/', label: 'Overview', icon: '◧', end: true }] },
  {
    section: 'Events',
    items: [
      { to: '/events', label: 'Events & shows', icon: '🎫' },
      { to: '/events/new', label: 'Create event', icon: '＋' },
      { to: '/venues', label: 'Venues & seat maps', icon: '🏟' },
    ],
  },
  {
    section: 'Operations',
    items: [
      { to: '/scanners', label: 'Gate scanners', icon: '📷' },
      { to: '/payouts', label: 'Payouts', icon: '₹', badge: 'P1' },
      { to: '/settings', label: 'Settings', icon: '⚙' },
    ],
  },
];

export const routes: RouteObject[] = [
  {
    element: (
      <ConsoleShell
        product="Organizer"
        nav={nav}
        allow={(u) => u.organizers.length > 0}
        deniedMessage="This number isn’t a member of any organizer. Ask your organizer’s owner to invite you."
        loginHint={<>Demo organizer: <b>9000000001</b>. The OTP is shown on screen.</>}
      />
    ),
    children: [
      // ── Overview ──
      { path: '/', element: <OverviewPage /> },

      // ── Events ──
      { path: '/events', element: <EventsPage /> },
      { path: '/events/new', element: <CreateEventPage /> },
      { path: '/events/:eventId', element: <EventDetailsPage /> },
      { path: '/events/:eventId/shows/new', element: <CreateShowPage /> },
      { path: '/shows/:showId/live', element: <LiveSalesPage /> },
      { path: '/venues', element: <VenuesPage /> },

      // ── Operations ──
      { path: '/scanners', element: <GateScannersPage /> },
      { path: '/payouts', element: <PayoutsPage /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
];
