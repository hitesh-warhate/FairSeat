/**
 * Group booking (P1 — planned)
 * Friends pick seats together and each pays their share by UPI within a 10-minute hold.
 */
import { Alert, PageHeader } from '@fairseat/ui';

export function GroupBookingPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <PageHeader eyebrow="Coming soon · P1" title="Group booking with split UPI" subtitle="Pick seats together, and each friend pays their own share by UPI." />
      <Alert tone="info">This feature is planned for the release after launch.</Alert>
    </div>
  );
}
