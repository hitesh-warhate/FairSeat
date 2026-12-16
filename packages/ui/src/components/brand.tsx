import { type ReactNode, useState } from 'react';
import { cn } from '../lib/cn';
import { CATEGORY_LABEL, formatInr } from '../lib/format';

/** The FairSeat wordmark: a seat inside a balanced ticket notch. */
export function Logo({ className, product, light }: { className?: string; product?: string; light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" className={light ? 'fill-white' : 'fill-brand-700'} />
        <path d="M9 11.5a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 23 11.5V17H9v-5.5Z" className={light ? 'fill-brand-700' : 'fill-white'} />
        <rect x="7" y="16" width="18" height="4" rx="2" className="fill-accent-400" />
        <rect x="9.5" y="20" width="2.5" height="4" rx="1" className={light ? 'fill-brand-700' : 'fill-white'} />
        <rect x="20" y="20" width="2.5" height="4" rx="1" className={light ? 'fill-brand-700' : 'fill-white'} />
      </svg>
      <span className={cn('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-ink')}>
        Fair<span className={light ? 'text-brand-200' : 'text-brand-600'}>Seat</span>
        {product && <span className={cn('ml-2 rounded-md px-1.5 py-0.5 align-middle text-xs font-semibold', light ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600')}>{product}</span>}
      </span>
    </span>
  );
}

/** Generated poster art — no copyrighted imagery. Hue comes from the event. */
export function Poster({ title, hue, category, className, size = 'md', src }: { title: string; hue: number; category?: string; className?: string; size?: 'sm' | 'md' | 'lg'; src?: string | null }) {
  const [failed, setFailed] = useState(false);
  const words = title.split(/[\s—:]+/).filter(Boolean);
  if (src && !failed)
    return (
      <div className={cn('relative overflow-hidden rounded-xl bg-slate-200', className)}>
        <img src={src} alt={`${title} poster`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(true)} />
        {category && <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">{CATEGORY_LABEL[category] ?? category}</span>}
      </div>
    );
  return (
    <div
      className={cn('relative overflow-hidden rounded-xl text-white', className)}
      style={{ background: `radial-gradient(120% 90% at 20% 10%, hsl(${hue} 80% 62%), hsl(${(hue + 40) % 360} 70% 32%) 55%, hsl(${(hue + 70) % 360} 65% 14%))` }}
      aria-label={`${title} poster`}
    >
      <svg className="absolute inset-0 h-full w-full opacity-25 mix-blend-overlay" viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden>
        <circle cx="80" cy="30" r="38" fill="white" />
        <circle cx="10" cy="130" r="45" fill="white" opacity="0.6" />
        <path d="M0 95 Q50 70 100 100 L100 150 L0 150Z" fill="black" opacity="0.5" />
      </svg>
      <div className="relative flex h-full flex-col justify-between p-3">
        {category && <span className="self-start rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm">{CATEGORY_LABEL[category] ?? category}</span>}
        <div className={cn('font-black uppercase leading-[0.95] tracking-tight drop-shadow', size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-sm' : 'text-xl')}>
          {words.slice(0, 4).map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Audience rating out of 10 (from the live catalogue source). */
export function Rating({ value, className }: { value: number | null | undefined; className?: string }) {
  if (!value) return null;
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-amber-600', className)} title="Audience rating from TMDB">
      ★ {value.toFixed(1)}<span className="font-normal text-slate-400">/10</span>
    </span>
  );
}

/** The all-in price: the only number a fan ever sees as "the price". */
export function Price({ paise, from, className, size = 'md' }: { paise: number; from?: boolean; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={cn('font-bold tabular-nums text-ink', size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-base', className)}>
      {from && <span className="mr-1 text-xs font-medium text-slate-500">from</span>}
      {formatInr(paise)}
    </span>
  );
}

export function AllInNote({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium text-emerald-700', className)}>
      <svg viewBox="0 0 20 20" className="size-3.5" fill="currentColor" aria-hidden><path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" /></svg>
      All-in price · fees &amp; GST included
    </span>
  );
}

export function Promise({ icon, title, children }: { icon: ReactNode; title: ReactNode; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl text-brand-700">{icon}</div>
      <div>
        <div className="font-semibold text-ink">{title}</div>
        <div className="text-sm text-slate-600">{children}</div>
      </div>
    </div>
  );
}
