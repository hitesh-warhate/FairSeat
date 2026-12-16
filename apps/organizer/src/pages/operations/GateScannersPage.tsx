/**
 * Gate scanners
 * How door staff check tickets: the FairSeat Gate web app works offline on any phone.
 */
import { Card, PageHeader, Promise as Step } from '@fairseat/ui';

const GATE_URL = import.meta.env.VITE_GATE_URL ?? 'http://localhost:3003';

export function GateScannersPage() {
  return (
    <>
      <PageHeader title="Gate scanners" subtitle="Door staff use the FairSeat Gate web app on any phone. It checks tickets fully offline." />
      <Card className="grid gap-6 p-6 md:grid-cols-2">
        <div className="space-y-5">
          <Step icon="1" title="Open FairSeat Gate">On each door phone, open <a className="font-semibold text-brand-700 underline" href={GATE_URL} target="_blank" rel="noreferrer">{GATE_URL.replace(/^https?:\/\//, '')}</a> and sign in with a team member’s number.</Step>
          <Step icon="2" title="Sync before doors open">Pick the show and tap <b>Sync</b>. The phone downloads our signing key and every ticket’s current version.</Step>
          <Step icon="3" title="Scan — no signal needed">Each fan shows a QR that changes every 20 seconds. Screenshots, forged PDFs and tickets that were transferred or resold are rejected.</Step>
          <Step icon="4" title="Upload when back online">Scans are stored on the phone and uploaded automatically, so a ticket can’t be used twice at different gates.</Step>
        </div>
        <div className="rounded-2xl bg-brand-950 p-6 text-brand-100">
          <div className="text-sm font-semibold uppercase tracking-wider text-brand-300">What the gate checks</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li>✓ Issued and signed by FairSeat (Ed25519)</li>
            <li>✓ For this show</li>
            <li>✓ The latest version — not a transferred or resold copy</li>
            <li>✓ Live code from the bound phone, not a screenshot</li>
            <li>✓ Not already used</li>
          </ul>
        </div>
      </Card>
    </>
  );
}
