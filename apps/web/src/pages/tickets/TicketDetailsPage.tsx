/**
 * Ticket
 * Named ticket with the live rotating QR, free transfer to a friend, and face-value return.
 */
import type { TicketView } from '@fairseat/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, errorMessage, Field, formatDateTime, formatInr, Input, Loading, Modal, Poster } from '@fairseat/ui';
import { RequireAuth } from '../../components/RequireAuth';
import { RotatingQr } from '../../features/tickets/RotatingQr';
import { api } from '../../lib/api';
import { STATUS_BADGE } from './MyTicketsPage';

export function TicketDetailsPage() {
  return (
    <RequireAuth>
      <TicketDetails />
    </RequireAuth>
  );
}

function TicketDetails() {
  const { ticketId = '' } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const key = ['ticket', ticketId];
  const { data: t, isLoading, error } = useQuery({ queryKey: key, queryFn: () => api.get<TicketView>(`/tickets/${ticketId}`) });
  const [modal, setModal] = useState<'transfer' | 'return' | null>(null);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);

  const bind = useMutation({
    mutationFn: () => api.post<TicketView>(`/tickets/${ticketId}/bind`),
    onSuccess: (v) => qc.setQueryData(key, v),
  });

  // First open on a device binds the ticket to it automatically.
  useEffect(() => {
    if (t && t.boundToThisDevice === null && t.status !== 'USED' && !bind.isPending && !bind.isSuccess) bind.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  const cancelReturn = useMutation({
    mutationFn: () => api.del(`/tickets/${ticketId}/return`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  if (isLoading) return <Loading />;
  if (error || !t) return <div className="mx-auto max-w-lg px-4 py-16"><Alert tone="warning" title="Ticket not available">It may have been transferred or resold. <Link className="underline" to="/tickets">Back to my tickets</Link></Alert></div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link to="/tickets" className="text-sm font-semibold text-brand-700 hover:underline">← My tickets</Link>
      <div className="mt-4 grid gap-6 md:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <div className="relative p-6 text-white" style={{ background: `linear-gradient(120deg, hsl(${t.posterHue} 65% 28%), hsl(${(t.posterHue + 50) % 360} 60% 14%))` }}>
            <div className="flex items-start gap-4">
              <Poster title={t.eventTitle} hue={t.posterHue} src={t.posterUrl} size="sm" className="h-24 w-16 shrink-0 ring-1 ring-white/30" />
              <div>
                <div className="text-xl font-bold">{t.eventTitle}</div>
                <div className="text-white/80">{formatDateTime(t.startsAt)}</div>
                <div className="text-sm text-white/70">{t.venueName}</div>
              </div>
            </div>
          </div>
          <div className="relative border-t-2 border-dashed border-slate-200 p-6">
            <div className="absolute -left-3 -top-3 size-6 rounded-full bg-[#f7f9fa]" />
            <div className="absolute -right-3 -top-3 size-6 rounded-full bg-[#f7f9fa]" />
            <div className="grid grid-cols-3 gap-4 text-sm">
              <Info k="Name" v={t.holderName} />
              <Info k="Seat" v={t.seatLabel} />
              <Info k="Tier" v={t.tierName} />
            </div>
            <div className="mt-6 flex justify-center">
              {t.status === 'USED' ? (
                <Alert tone="neutral" title="Used for entry">This ticket has been scanned at the gate.</Alert>
              ) : t.credential ? (
                <RotatingQr credential={t.credential} onCode={setCode} />
              ) : t.boundToThisDevice === false ? (
                <div className="max-w-sm space-y-3 text-center">
                  <Alert tone="warning" title="This ticket is on another device">For security, a ticket shows its live code on one phone only. Move it here to use it on this device — the copy on the other device will stop working.</Alert>
                  {bind.error && <Alert tone="danger">{errorMessage(bind.error)}</Alert>}
                  <Button onClick={() => bind.mutate()} loading={bind.isPending}>Move ticket to this device</Button>
                  {(bind.error as { code?: string } | null)?.code === 'REVERIFY_REQUIRED' && (
                    <p className="text-xs text-slate-500">Sign out and sign in again with an OTP, then try again.</p>
                  )}
                </div>
              ) : (
                <Loading label="Securing your ticket to this device…" />
              )}
            </div>
            <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
              <span>Ticket {t.id.slice(-8).toUpperCase()} · revision {t.revision}</span>
              <Badge tone={STATUS_BADGE[t.status].tone}>{STATUS_BADGE[t.status].label}</Badge>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          {t.status === 'ACTIVE' && (
            <Card className="space-y-3 p-5">
              <h2 className="font-bold">Can’t make it?</h2>
              <Button block variant="secondary" onClick={() => setModal('transfer')}>Send to a friend · free</Button>
              <Button block variant="secondary" onClick={() => setModal('return')}>Return to the waiting list</Button>
              <p className="text-xs text-slate-500">Tickets can only change hands here. Selling screenshots elsewhere won’t work — the code changes every 20 seconds.</p>
            </Card>
          )}
          {t.status === 'LISTED' && t.resale && (
            <Card className="space-y-3 p-5">
              <h2 className="font-bold">Returned for resale</h2>
              <p className="text-sm text-slate-600">
                {t.resale.status === 'OFFERED' ? 'A fan from the waiting list is buying it right now.' : 'Waiting for the next fan on the waiting list.'} When it sells you get{' '}
                <b>{formatInr(t.facePaise - t.resale.sellerFeePaise)}</b> back.
              </p>
              <p className="text-xs text-slate-500">Until it sells, your ticket stays valid.</p>
              {t.resale.status === 'OPEN' && (
                <Button block variant="secondary" loading={cancelReturn.isPending} onClick={() => cancelReturn.mutate()}>Keep my ticket</Button>
              )}
            </Card>
          )}
          {import.meta.env.DEV && code && (
            <Card className="space-y-2 p-5">
              <h2 className="text-sm font-bold">Testing on one computer?</h2>
              <p className="text-xs text-slate-500">Copy the live code and paste it into the gate scanner (localhost:3003) or the public verify page.</p>
              <textarea readOnly rows={3} value={code} aria-label="Live ticket code" data-testid="live-code" onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg bg-slate-50 p-2 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200" />
              <Button size="sm" variant="ghost" onClick={async () => { await navigator.clipboard.writeText(code).catch(() => undefined); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                {copied ? 'Copied ✓' : 'Copy live code'}
              </Button>
            </Card>
          )}
        </div>
      </div>

      <TransferModal open={modal === 'transfer'} ticket={t} onClose={() => setModal(null)} onDone={() => navigate('/tickets')} />
      <ReturnModal open={modal === 'return'} ticket={t} onClose={() => setModal(null)} onDone={() => { setModal(null); void qc.invalidateQueries({ queryKey: key }); }} />
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-slate-500">{k}</div>
      <div className="font-bold text-ink">{v}</div>
    </div>
  );
}

function TransferModal({ open, ticket, onClose, onDone }: { open: boolean; ticket: TicketView; onClose: () => void; onDone: () => void }) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const m = useMutation({ mutationFn: () => api.post(`/tickets/${ticket.id}/transfer`, { recipientPhone: phone, recipientName: name }), onSuccess: onDone });
  return (
    <Modal open={open} onClose={onClose} title="Send ticket to a friend" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={m.isPending} disabled={phone.length !== 10 || name.trim().length < 2} onClick={() => m.mutate()}>Send ticket</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Seat <b>{ticket.seatLabel}</b> will be re-issued in your friend’s name. Your copy stops working immediately. Transfers are always free.</p>
        <Field label="Friend’s mobile number" htmlFor="tp"><Input id="tp" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit number" /></Field>
        <Field label="Friend’s full name" htmlFor="tn" hint="This name is printed on the ticket."><Input id="tn" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {m.error && <Alert tone="danger">{errorMessage(m.error)}</Alert>}
      </div>
    </Modal>
  );
}

function ReturnModal({ open, ticket, onClose, onDone }: { open: boolean; ticket: TicketView; onClose: () => void; onDone: () => void }) {
  const fee = Math.min(Math.round(ticket.facePaise * 0.05), 100_00);
  const m = useMutation({ mutationFn: () => api.post(`/tickets/${ticket.id}/return`), onSuccess: onDone });
  return (
    <Modal open={open} onClose={onClose} title="Return to the face-value waiting list" footer={<><Button variant="secondary" onClick={onClose}>Keep ticket</Button><Button loading={m.isPending} onClick={() => m.mutate()}>Return ticket</Button></>}>
      <div className="space-y-4 text-sm">
        <p className="text-slate-600">We’ll offer seat <b>{ticket.seatLabel}</b> to the next fan on the waiting list at exactly what you paid. You keep the ticket until it sells.</p>
        <dl className="space-y-1.5 rounded-xl bg-slate-50 p-4">
          <div className="flex justify-between"><dt>Face value</dt><dd className="tabular-nums">{formatInr(ticket.facePaise)}</dd></div>
          <div className="flex justify-between text-slate-500"><dt>Resale fee (5%, max ₹100)</dt><dd className="tabular-nums">− {formatInr(fee)}</dd></div>
          <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold"><dt>You get back</dt><dd className="tabular-nums">{formatInr(ticket.facePaise - fee)}</dd></div>
        </dl>
        {m.error && <Alert tone="danger">{errorMessage(m.error)}</Alert>}
      </div>
    </Modal>
  );
}
