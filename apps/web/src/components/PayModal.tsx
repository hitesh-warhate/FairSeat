import type { PaymentIntentView } from '@fairseat/contracts';
import { useState } from 'react';
import { Alert, Button, errorMessage, formatInr, Modal } from '@fairseat/ui';
import { api } from '../lib/api';

export type PayResult = { result: 'CONFIRMED' | 'REFUNDED' | 'ALREADY_PROCESSED' | 'FAILED'; reason?: string; bookingId: string };

/**
 * Payment step. With the development (mock) gateway this simulates a UPI app so the whole flow can
 * be tested end to end; with Razorpay configured, the same step opens Razorpay Checkout instead.
 */
export function PayModal({ intent, open, onClose, onResult }: { intent: PaymentIntentView; open: boolean; onClose: () => void; onResult: (r: PayResult) => void }) {
  const [busy, setBusy] = useState<'success' | 'failure' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pay(outcome: 'success' | 'failure') {
    setBusy(outcome);
    setError(null);
    try {
      onResult(await api.post<PayResult>(`/payments/mock/${intent.orderId}/pay`, { outcome }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Pay with UPI" size="sm">
      {intent.provider === 'mock' ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-gradient-to-br from-brand-800 to-brand-950 p-5 text-white">
            <div className="text-xs uppercase tracking-wider text-brand-200">Paying FairSeat</div>
            <div className="mt-1 text-3xl font-bold tabular-nums">{formatInr(intent.amountPaise)}</div>
            <div className="mt-3 text-xs text-brand-200">Order {intent.orderId}</div>
          </div>
          <Alert tone="warning" title="Test payment">This is the development payment gateway. No money moves. Choose an outcome to continue.</Alert>
          {error && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-2">
            <Button size="lg" onClick={() => pay('success')} loading={busy === 'success'} disabled={!!busy}>Approve payment</Button>
            <Button variant="secondary" onClick={() => pay('failure')} loading={busy === 'failure'} disabled={!!busy}>Simulate a failed payment</Button>
          </div>
        </div>
      ) : (
        <Alert tone="info">Opening Razorpay Checkout for order {intent.orderId}…</Alert>
      )}
    </Modal>
  );
}
