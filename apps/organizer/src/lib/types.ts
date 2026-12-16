import type { Category, ShowView, TierView } from '@fairseat/contracts';

/** Response shapes of the /organizer API. */
export interface ShowStats {
  sold: number;
  grossPaise: number;
  feesPaise: number;
  refundedPaise: number;
  waitlist: number;
  resaleListings: number;
  queueLength: number;
}

export interface Overview {
  totals: { sold: number; grossPaise: number; waitlist: number; queue: number };
  upcoming: Array<{ show: ShowView; eventTitle: string; eventId: string; stats: ShowStats }>;
  onSaleSoon: Array<{ show: ShowView; eventTitle: string; eventId: string; stats: ShowStats }>;
}

export interface OrgEvent {
  id: string;
  slug: string;
  title: string;
  category: Category;
  posterHue: number;
  organizerName: string;
  showCount: number;
  nextShowAt: string | null;
  sold: number;
  capacity: number;
}

export interface OrgEventDetail {
  id: string;
  slug: string;
  title: string;
  category: Category;
  description: string;
  language: string | null;
  durationMin: number | null;
  posterHue: number;
  organizerName: string;
  shows: Array<ShowView & { stats: ShowStats }>;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  kind: string;
  layouts: Array<{ id: string; name: string; capacity: number; sections: Array<{ name: string; seats: number }> }>;
}

export interface LiveShow {
  show: ShowView & { eventTitle: string; eventId: string };
  stats: ShowStats;
  tiers: Array<TierView & { sold: number; waiting: number }>;
  recent: Array<{ id: string; status: string; kind: string; createdAt: string; allInPaise: number; seats: string[]; tickets: number }>;
}
