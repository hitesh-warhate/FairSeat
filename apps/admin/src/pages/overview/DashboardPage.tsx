/**
 * Dashboard
 * Platform health: sales, refunds, resale activity, fraud signals and compliance status.
 */
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Card, formatInr, Loading, PageHeader, Stat } from '@fairseat/ui';
import { api } from '../../lib/api';

interface Overview {
  users: number;
  confirmedBookings: number;
  tickets: number;
  pendingBookings: number;
  grossPaise: number;
  platformFeesPaise: number;
  refunds: { count: number; paise: number };
  resaleListings: number;
  waitlist: number;
  openBrandReports: number;
  riskyAccounts: number;
  compliance: { pass: number; fail: number; manual: number };
}

export function DashboardPage() {
  const { data: o, isLoading } = useQuery({ queryKey: ['admin-overview'], queryFn: () => api.get<Overview>('/admin/overview'), refetchInterval: 10_000 });
  if (isLoading || !o) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="FairSeat trust & safety" title="Platform dashboard" subtitle="Live view of sales, money movements and risk." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Gross sales" value={formatInr(o.grossPaise)} hint={`${o.confirmedBookings} confirmed bookings`} />
        <Stat label="Platform fees" value={formatInr(o.platformFeesPaise)} hint="incl. GST on fee" />
        <Stat label="Active tickets" value={o.tickets} hint={`${o.users} accounts`} />
        <Stat label="Refunded" value={formatInr(o.refunds.paise)} hint={`${o.refunds.count} payment(s) — automatic`} />
        <Stat label="Resale listings" value={o.resaleListings} hint={`${o.waitlist} fans waiting`} />
        <Stat label="Checkouts in progress" value={o.pendingBookings} />
        <Stat label="High-risk accounts" value={o.riskyAccounts} tone={o.riskyAccounts ? 'danger' : undefined} hint={<Link className="text-brand-700 underline" to="/fraud">Review</Link>} />
        <Stat label="Open fake-site reports" value={o.openBrandReports} tone={o.openBrandReports ? 'warning' : undefined} hint={<Link className="text-brand-700 underline" to="/brand-abuse">Triage</Link>} />
      </div>
      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="font-bold">Dark-pattern self-audit</div>
          <div className="text-sm text-slate-600">India CCPA guidelines (2023) — live checks plus manual reviews.</div>
        </div>
        <div className="flex gap-6 text-center text-sm">
          <div><div className="text-2xl font-bold text-emerald-700">{o.compliance.pass}</div>passing</div>
          <div><div className={`text-2xl font-bold ${o.compliance.fail ? 'text-red-700' : 'text-slate-400'}`}>{o.compliance.fail}</div>failing</div>
          <div><div className="text-2xl font-bold text-amber-700">{o.compliance.manual}</div>to review</div>
        </div>
        <Link to="/compliance" className="font-semibold text-brand-700 hover:underline">Open audit →</Link>
      </Card>
    </>
  );
}
