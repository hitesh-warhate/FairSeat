import type { EventSummary } from '@fairseat/contracts';
import { Link } from 'react-router-dom';
import { Badge, formatDate, formatTime, Poster, Price, Rating } from '@fairseat/ui';

export function EventCard({ e }: { e: EventSummary }) {
  return (
    <Link to={`/events/${e.slug}`} className="group block">
      <Poster title={e.title} hue={e.posterHue} src={e.posterUrl} category={e.category} className="aspect-[3/4] w-full shadow-card transition group-hover:-translate-y-0.5 group-hover:shadow-lift" />
      <div className="mt-3 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug text-ink group-hover:text-brand-700">{e.title}</h3>
          {e.certificate && <Badge>{e.certificate}</Badge>}
        </div>
        {(e.rating || e.genres.length > 0) && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Rating value={e.rating} />
            <span className="truncate">{e.genres.slice(0, 2).join(' · ')}</span>
          </div>
        )}
        <div className="text-sm text-slate-600">
          {[e.language, e.nextShowAt && `${formatDate(e.nextShowAt)} · ${formatTime(e.nextShowAt)}`].filter(Boolean).join(' · ')}
        </div>
        <div className="truncate text-sm text-slate-500">{e.venueName}</div>
        <div className="flex items-center justify-between pt-1">
          {e.fromAllInPaise !== null && <Price paise={e.fromAllInPaise} from size="sm" />}
          {e.usesWaitingRoom && <Badge tone="warning">Fair queue</Badge>}
        </div>
      </div>
    </Link>
  );
}
