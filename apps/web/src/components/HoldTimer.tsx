import { cn, formatDuration, useSecondsUntil } from '@fairseat/ui';

/**
 * Seat-hold countdown. It reads the hold's real expiry from the server (no fake urgency):
 * when it reaches zero, the seats really are released for other fans.
 */
export function HoldTimer({ expiresAt, className }: { expiresAt: string; className?: string }) {
  const left = useSecondsUntil(expiresAt);
  const urgent = left <= 60;
  return (
    <div className={cn('flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ring-1 ring-inset', urgent ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-brand-50 text-brand-800 ring-brand-200', className)} role="timer" aria-live="off">
      <svg viewBox="0 0 20 20" className="size-4" fill="currentColor" aria-hidden><path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-12.25a.75.75 0 0 0-1.5 0V10c0 .2.08.39.22.53l2.5 2.5a.75.75 0 1 0 1.06-1.06l-2.28-2.28V5.75Z" clipRule="evenodd" /></svg>
      {left > 0 ? <>Seats held for <span className="tabular-nums">{formatDuration(left)}</span></> : 'Hold expired — seats released'}
    </div>
  );
}
