export { formatInr } from '@fairseat/pricing';

const tz = 'Asia/Kolkata';

export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = {}) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz, ...opts }).format(new Date(iso));

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz }).format(new Date(iso));

export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

export const formatMinutes = (min: number | null) => (min ? `${Math.floor(min / 60)}h ${min % 60}m` : '');

export const CATEGORY_LABEL: Record<string, string> = {
  MOVIE: 'Movie', CONCERT: 'Concert', SPORTS: 'Sports', COMEDY: 'Comedy', THEATRE: 'Theatre', WORKSHOP: 'Workshop', OTHER: 'Event',
};
