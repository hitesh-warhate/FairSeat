/**
 * Pre-register (P1 — planned)
 * Verified-fan pre-registration for big shows: OTP + device check, lottery draw, time-boxed codes.
 */
import { Alert, PageHeader } from '@fairseat/ui';

export function PresaleRegistrationPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <PageHeader eyebrow="Coming soon · P1" title="Verified-fan presale" subtitle="For the biggest shows, fans will register days ahead and be invited in batches by lottery." />
      <Alert tone="info">This feature is planned for the release after launch. Today, big on-sales use the fair waiting room.</Alert>
    </div>
  );
}
