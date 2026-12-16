/**
 * Every page of this app and its URL — the single place to see the app's map.
 * Pages live in src/pages/<section>/.
 */
import type { RouteObject } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { HomePage } from './pages/discover/HomePage';
import { MoviesPage } from './pages/discover/MoviesPage';
import { EventsPage } from './pages/discover/EventsPage';
import { EventDetailsPage } from './pages/discover/EventDetailsPage';
import { WaitingRoomPage } from './pages/booking/WaitingRoomPage';
import { PresaleRegistrationPage } from './pages/booking/PresaleRegistrationPage';
import { SeatSelectionPage } from './pages/booking/SeatSelectionPage';
import { CheckoutPage } from './pages/booking/CheckoutPage';
import { GroupBookingPage } from './pages/booking/GroupBookingPage';
import { MyTicketsPage } from './pages/tickets/MyTicketsPage';
import { TicketDetailsPage } from './pages/tickets/TicketDetailsPage';
import { MyWaitlistsPage } from './pages/tickets/MyWaitlistsPage';
import { VerifyTicketPage } from './pages/trust/VerifyTicketPage';
import { FeesPage } from './pages/trust/FeesPage';
import { LoginPage } from './pages/account/LoginPage';
import { AccountPage } from './pages/account/AccountPage';

function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <div className="text-5xl">🎭</div>
      <h1 className="mt-4 text-2xl font-bold">This page isn’t on the bill</h1>
      <a href="/" className="mt-4 inline-block font-semibold text-brand-700">Back to home</a>
    </div>
  );
}

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      // ── Discover ──
      { path: '/', element: <HomePage /> },
      { path: '/movies', element: <MoviesPage /> },
      { path: '/events', element: <EventsPage /> },
      { path: '/events/:slug', element: <EventDetailsPage /> },

      // ── Booking ──
      { path: '/queue/:showId', element: <WaitingRoomPage /> },
      { path: '/shows/:showId/presale', element: <PresaleRegistrationPage /> },
      { path: '/shows/:showId/seats', element: <SeatSelectionPage /> },
      { path: '/checkout/:holdId', element: <CheckoutPage /> },
      { path: '/groups/:groupId', element: <GroupBookingPage /> },

      // ── Tickets ──
      { path: '/tickets', element: <MyTicketsPage /> },
      { path: '/tickets/:ticketId', element: <TicketDetailsPage /> },
      { path: '/waitlist', element: <MyWaitlistsPage /> },

      // ── Trust (public) ──
      { path: '/verify', element: <VerifyTicketPage /> },
      { path: '/fees', element: <FeesPage /> },

      // ── Account ──
      { path: '/login', element: <LoginPage /> },
      { path: '/account', element: <AccountPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
