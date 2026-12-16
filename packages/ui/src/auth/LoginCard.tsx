import type { SessionView } from '@fairseat/contracts';
import { type FormEvent, type ReactNode, useState } from 'react';
import { errorMessage } from '../lib/api';
import { Alert, Button, Card, Field, Input } from '../components/primitives';
import { useAuth } from './AuthProvider';

/**
 * Phone OTP sign-in. In development the API returns the code and it is shown on screen;
 * in production it arrives by SMS / WhatsApp.
 */
export function LoginCard({ title = 'Sign in', subtitle, demoHint, onDone }: { title?: ReactNode; subtitle?: ReactNode; demoHint?: ReactNode; onDone?: () => void }) {
  const { api, signIn } = useAuth();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function requestCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ isNewUser: boolean; devCode?: string }>('/auth/otp/request', { phone });
      setIsNew(r.isNewUser);
      setDevCode(r.devCode ?? null);
      setStep('code');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const s = await api.post<SessionView>('/auth/otp/verify', { phone, code, ...(isNew && name ? { name } : {}) });
      await signIn(s);
      onDone?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      <h1 className="text-xl font-bold text-ink">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}

      {step === 'phone' ? (
        <form onSubmit={requestCode} className="mt-6 space-y-4">
          <Field label="Mobile number" htmlFor="phone" hint="We’ll send a 6-digit code. One verified number per account keeps bots out.">
            <div className="flex">
              <span className="inline-flex items-center rounded-l-lg bg-slate-100 px-3 text-sm text-slate-600 ring-1 ring-inset ring-slate-300">+91</span>
              <Input id="phone" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" className="rounded-l-none" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} required autoFocus />
            </div>
          </Field>
          {error && <Alert tone="danger">{error}</Alert>}
          <Button type="submit" block size="lg" loading={busy} disabled={phone.length !== 10}>Send code</Button>
          {demoHint && <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{demoHint}</div>}
        </form>
      ) : (
        <form onSubmit={verify} className="mt-6 space-y-4">
          <p className="text-sm text-slate-600">
            Code sent to <span className="font-semibold text-ink">+91 {phone}</span>.{' '}
            <button type="button" className="font-semibold text-brand-700 hover:underline" onClick={() => setStep('phone')}>Change</button>
          </p>
          {devCode && (
            <Alert tone="warning" title="Development mode">
              Your code is <button type="button" className="font-mono font-bold underline" onClick={() => setCode(devCode)}>{devCode}</button> — tap to fill. In production it arrives by SMS.
            </Alert>
          )}
          <Field label="6-digit code" htmlFor="code">
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" className="text-center font-mono text-lg tracking-[0.5em]" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required autoFocus />
          </Field>
          {isNew && (
            <Field label="Your full name" htmlFor="name" hint="Tickets are issued in your name and checked at the gate.">
              <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
          )}
          {error && <Alert tone="danger">{error}</Alert>}
          <Button type="submit" block size="lg" loading={busy} disabled={code.length !== 6 || (isNew && name.trim().length < 2)}>Verify &amp; continue</Button>
        </form>
      )}
    </Card>
  );
}
