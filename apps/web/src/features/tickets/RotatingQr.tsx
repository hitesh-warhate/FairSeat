/**
 * Rotating, screenshot-proof ticket QR (P0).
 * Every 20 seconds this browser signs (ticket, revision, time window) with its non-extractable
 * device key and redraws the QR. A screenshot is stale within seconds.
 */
import { buildRotatingPayload, encodeQr, secondsLeftInWindow, type SignedCredential, ROTATION_SECONDS } from '@fairseat/ticket-token';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useNow } from '@fairseat/ui';
import { getDeviceKey } from '../security/device-key';

export function RotatingQr({ credential, onCode }: { credential: SignedCredential; onCode?: (code: string) => void }) {
  const now = useNow(1000);
  const window = Math.floor(now / 1000 / ROTATION_SECONDS);
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const key = await getDeviceKey();
      const payload = await buildRotatingPayload(credential, (m) => key.sign(m));
      const code = encodeQr(payload);
      const out = await QRCode.toString(code, { type: 'svg', errorCorrectionLevel: 'M', margin: 1, color: { dark: '#0b3b3d', light: '#ffffff' } });
      if (!cancelled) {
        setSvg(out);
        onCode?.(code);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credential, window]);

  const left = secondsLeftInWindow(now);
  const r = 15;
  const c = 2 * Math.PI * r;

  return (
    <div className="flex flex-col items-center">
      <div className="relative rounded-2xl bg-white p-3 shadow-inner ring-1 ring-slate-200">
        {svg ? <div className="size-56 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="size-56 animate-pulse rounded-lg bg-slate-100" />}
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-600">
        <svg viewBox="0 0 36 36" className="size-6 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r={r} fill="none" stroke="#e2e8f0" strokeWidth="4" />
          <circle cx="18" cy="18" r={r} fill="none" stroke="#0e6a66" strokeWidth="4" strokeDasharray={c} strokeDashoffset={c * (1 - left / ROTATION_SECONDS)} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s linear' }} />
        </svg>
        Live code · refreshes in {left}s · screenshots won’t work
      </div>
    </div>
  );
}
