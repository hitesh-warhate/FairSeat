/**
 * Every page of the admin (trust & safety) console and its URL.
 * Pages live in src/pages/<section>/.
 */
import type { RouteObject } from 'react-router-dom';
import { ConsoleShell } from '@fairseat/ui';
import { DashboardPage } from './pages/overview/DashboardPage';
import { FraudReviewPage } from './pages/trust-safety/FraudReviewPage';
import { BrandAbusePage } from './pages/trust-safety/BrandAbusePage';
import { RefundsPage } from './pages/operations/RefundsPage';
import { OrganizersPage } from './pages/operations/OrganizersPage';
import { CompliancePage } from './pages/compliance/CompliancePage';
import { LiveCataloguePage } from './pages/catalog/LiveCataloguePage';

const nav = [
  { items: [{ to: '/', label: 'Dashboard', icon: '◧', end: true }] },
  { section: 'Trust & safety', items: [{ to: '/fraud', label: 'Fraud review', icon: '🛡' }, { to: '/brand-abuse', label: 'Fake sites & sellers', icon: '⚠' }] },
  { section: 'Catalogue', items: [{ to: '/catalogue', label: 'Live catalogue', icon: '🎬' }] },
  { section: 'Operations', items: [{ to: '/refunds', label: 'Payments & refunds', icon: '₹' }, { to: '/organizers', label: 'Organizers', icon: '🏢' }] },
  { section: 'Compliance', items: [{ to: '/compliance', label: 'Dark-pattern audit', icon: '✓' }] },
];

export const routes: RouteObject[] = [
  {
    element: (
      <ConsoleShell
        product="Admin"
        nav={nav}
        allow={(u) => u.role === 'ADMIN'}
        deniedMessage="This console is for FairSeat staff only."
        loginHint={<>Demo admin: <b>9000000000</b>. The OTP is shown on screen.</>}
      />
    ),
    children: [
      // ── Overview ──
      { path: '/', element: <DashboardPage /> },

      // ── Trust & safety ──
      { path: '/fraud', element: <FraudReviewPage /> },
      { path: '/brand-abuse', element: <BrandAbusePage /> },

      // ── Catalogue ──
      { path: '/catalogue', element: <LiveCataloguePage /> },

      // ── Operations ──
      { path: '/refunds', element: <RefundsPage /> },
      { path: '/organizers', element: <OrganizersPage /> },

      // ── Compliance ──
      { path: '/compliance', element: <CompliancePage /> },
    ],
  },
];
