import type { SeatView, TierView } from '@fairseat/contracts';
import { cn, formatInr } from '@fairseat/ui';

/** Tier colours: one per tier in order (cheapest last). */
export const TIER_COLORS = ['#0e6a66', '#7c3aed', '#ea580c', '#0284c7', '#be185d'];

/**
 * Seat map rendered from the layout's x/y grid. States: available (tier colour), held by others,
 * sold, selected by you. Accessible seats carry a ♿ marker. Keyboard and screen-reader friendly.
 */
export function SeatMap({ seats, tiers, selected, onToggle, screenLabel = 'SCREEN', disabled }: {
  seats: SeatView[];
  tiers: TierView[];
  selected: Set<string>;
  onToggle: (seat: SeatView) => void;
  screenLabel?: string;
  disabled?: boolean;
}) {
  const maxX = Math.max(...seats.map((s) => s.x)) + 1;
  const maxY = Math.max(...seats.map((s) => s.y)) + 1;
  const tierIndex = new Map(tiers.map((t, i) => [t.id, i]));
  const rows = new Map<number, string>();
  for (const s of seats) rows.set(s.y, s.row);
  const cell = 26;

  // Section labels at the first row of each section
  const sectionStarts = new Map<string, number>();
  for (const s of seats) if (!sectionStarts.has(s.section) || s.y < sectionStarts.get(s.section)!) sectionStarts.set(s.section, s.y);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="mx-auto" style={{ width: (maxX + 2) * cell }}>
        <div className="mx-auto mb-6 h-2 w-3/4 rounded-full bg-gradient-to-r from-transparent via-slate-400 to-transparent" />
        <div className="-mt-5 mb-4 text-center text-[11px] font-semibold tracking-[0.3em] text-slate-400">{screenLabel}</div>
        <div className="relative" style={{ height: maxY * cell }}>
          {[...sectionStarts].map(([section, y]) => {
            const tier = tiers.find((t) => t.sections.includes(section));
            return (
              <div key={section} className="absolute left-0 right-0 -translate-y-full pb-0.5 text-center text-[11px] font-semibold text-slate-500" style={{ top: y * cell }}>
                {section}{tier ? ` · ${formatInr(tier.allInPaise)}` : ''}
              </div>
            );
          })}
          {[...rows].map(([y, row]) => (
            <div key={y} className="absolute left-0 flex items-center text-[10px] font-semibold text-slate-400" style={{ top: y * cell, height: cell - 4 }}>
              {row}
            </div>
          ))}
          {seats.map((s) => {
            const isSel = selected.has(s.id);
            const available = s.state === 'AVAILABLE' || s.state === 'MINE';
            const color = TIER_COLORS[(tierIndex.get(s.tierId ?? '') ?? 0) % TIER_COLORS.length];
            return (
              <button
                key={s.id}
                type="button"
                disabled={!available || disabled}
                onClick={() => onToggle(s)}
                title={`${s.label} · ${s.section}${s.isAccessible ? ' · wheelchair accessible' : ''}${available ? '' : s.state === 'SOLD' ? ' · sold' : ' · held'}`}
                aria-label={`Seat ${s.label}, ${s.section}${s.isAccessible ? ', wheelchair accessible' : ''}, ${isSel ? 'selected' : available ? 'available' : 'unavailable'}`}
                aria-pressed={isSel}
                className={cn(
                  'absolute flex items-center justify-center rounded-t-md rounded-b-sm text-[9px] font-bold transition',
                  isSel ? 'text-white shadow-md' : available ? 'border-2 bg-white hover:text-white' : 'cursor-not-allowed bg-slate-200 text-slate-400',
                )}
                style={{
                  left: (s.x + 1) * cell,
                  top: s.y * cell,
                  width: cell - 4,
                  height: cell - 4,
                  ...(isSel ? { background: color } : available ? { borderColor: color, color } : {}),
                }}
                onMouseEnter={(e) => available && !isSel && (e.currentTarget.style.background = color!)}
                onMouseLeave={(e) => available && !isSel && (e.currentTarget.style.background = 'white')}
              >
                {s.isAccessible ? '♿' : s.state === 'SOLD' ? '' : s.number}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SeatLegend({ tiers }: { tiers: TierView[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
      {tiers.map((t, i) => (
        <span key={t.id} className="flex items-center gap-1.5">
          <span className="size-3.5 rounded-sm border-2 bg-white" style={{ borderColor: TIER_COLORS[i % TIER_COLORS.length] }} />
          {t.name} <b className="text-ink">{formatInr(t.allInPaise)}</b>
        </span>
      ))}
      <span className="flex items-center gap-1.5"><span className="size-3.5 rounded-sm bg-brand-600" /> Selected</span>
      <span className="flex items-center gap-1.5"><span className="size-3.5 rounded-sm bg-slate-200" /> Sold / held</span>
      <span className="flex items-center gap-1.5">♿ Wheelchair accessible</span>
    </div>
  );
}
