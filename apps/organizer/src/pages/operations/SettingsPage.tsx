/**
 * Settings
 * Organizations you belong to and the published FairSeat fee rate.
 */
import type { FeesView } from '@fairseat/contracts';
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, formatInr, PageHeader, useAuth } from '@fairseat/ui';
import { api } from '../../lib/api';

export function SettingsPage() {
  const { user } = useAuth();
  const { data: f } = useQuery({ queryKey: ['fees'], queryFn: () => api.get<FeesView>('/fees') });
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <div className="font-bold">Your organizations</div>
          <ul className="mt-3 space-y-2">
            {user?.organizers.map((o) => (
              <li key={o.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"><span className="font-medium">{o.name}</span><Badge>{o.role.toLowerCase()}</Badge></li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <div className="font-bold">FairSeat fee rate (published)</div>
          {f && (
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Platform fee</dt><dd className="font-semibold">{f.feeRatePercent}% of ticket price</dd></div>
              <div className="flex justify-between"><dt>GST on fee</dt><dd className="font-semibold">{f.feeTaxPercent}%</dd></div>
              <div className="flex justify-between"><dt>Resale fee (seller)</dt><dd className="font-semibold">{f.resaleFeePercent}%, max {formatInr(f.resaleFeeCapPaise)}</dd></div>
            </dl>
          )}
          <p className="mt-3 text-xs text-slate-500">The same rates are public at fairseat.in/fees. Fans always see the all-in price.</p>
        </Card>
      </div>
    </>
  );
}
