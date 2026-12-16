/**
 * Verify a ticket
 * Public page: paste or scan a FairSeat code to check it is genuine before paying a stranger.
 * Also lets fans report fake websites or sellers (brand-abuse monitoring).
 */
import type { VerifyView } from '@fairseat/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Button, Card, errorMessage, Field, formatDateTime, Input, PageHeader, Textarea } from '@fairseat/ui';
import { api } from '../../lib/api';

export function VerifyTicketPage() {
  const [code, setCode] = useState('');
  const check = useMutation({ mutationFn: () => api.post<VerifyView>('/verify', { code: code.trim() }) });
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const report = useMutation({ mutationFn: () => api.post('/verify/report-fake-site', { url, note: note || undefined }) });
  const r = check.data;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Verify a ticket" subtitle="Someone offering you a ticket? Check it here first. Genuine FairSeat tickets can only change hands through FairSeat — never by screenshot or PDF." />

      <Card className="p-6">
        <Field label="Ticket code" htmlFor="code" hint="Ask the seller to open their ticket and copy the live code, or paste the text from a scanned QR.">
          <Textarea id="code" rows={4} value={code} onChange={(e) => setCode(e.target.value)} placeholder="FS1.eyJ…" />
        </Field>
        <Button className="mt-4" onClick={() => check.mutate()} loading={check.isPending} disabled={code.trim().length < 10}>Check ticket</Button>
        {check.error && <Alert tone="danger" className="mt-4">{errorMessage(check.error)}</Alert>}
        {r && (
          <div className={`mt-5 rounded-2xl p-5 ring-1 ring-inset ${r.valid ? 'bg-emerald-50 ring-emerald-200' : 'bg-red-50 ring-red-200'}`}>
            <div className="flex items-center gap-3">
              <div className={`flex size-11 items-center justify-center rounded-full text-xl font-bold text-white ${r.valid ? 'bg-emerald-600' : 'bg-red-600'}`}>{r.valid ? '✓' : '✕'}</div>
              <div>
                <div className={`text-lg font-bold ${r.valid ? 'text-emerald-800' : 'text-red-800'}`}>{r.valid ? 'Genuine ticket' : 'Do not buy this ticket'}</div>
                <div className="text-sm text-slate-700">{r.message}</div>
              </div>
            </div>
            {r.ticket && (
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-slate-500">Event</dt><dd className="font-semibold">{r.ticket.eventTitle}</dd></div>
                <div><dt className="text-xs text-slate-500">When</dt><dd className="font-semibold">{formatDateTime(r.ticket.startsAt)}</dd></div>
                <div><dt className="text-xs text-slate-500">Seat</dt><dd className="font-semibold">{r.ticket.seatLabel}</dd></div>
                <div><dt className="text-xs text-slate-500">Holder</dt><dd className="font-semibold">{r.ticket.holderNameMasked}</dd></div>
              </dl>
            )}
          </div>
        )}
      </Card>

      <Card id="report" className="mt-8 p-6">
        <h2 className="text-lg font-bold">Report a fake site or seller</h2>
        <p className="mt-1 text-sm text-slate-600">Seen a website copying FairSeat, or someone selling “confirmed passes”? Tell us and our team will request a takedown.</p>
        {report.isSuccess ? (
          <Alert tone="success" className="mt-4" title="Thank you">Our trust &amp; safety team will review this report.</Alert>
        ) : (
          <div className="mt-4 space-y-4">
            <Field label="Website or profile link" htmlFor="url"><Input id="url" type="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
            <Field label="What happened? (optional)" htmlFor="note"><Input id="note" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            {report.error && <Alert tone="danger">{errorMessage(report.error)}</Alert>}
            <Button variant="secondary" onClick={() => report.mutate()} loading={report.isPending} disabled={!url.startsWith('http')}>Send report</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
